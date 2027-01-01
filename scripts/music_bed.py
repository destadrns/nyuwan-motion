"""Background music that stays under the voice, stops for a punchline and runs on when the clip repeats.

python scripts/music_bed.py VIDEO OUT.wav bgm_comedy_banter [--quiet 31.2,33.0 ...] [--start 12.5]

Tracks live in public/sfx (python scripts/sync_asset_packs.py --bgm-only). clip_kit.py calls mix() from finish.
"""
import argparse
import subprocess as sp
import sys
import wave
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
RATE = 48000
STEP = RATE // 50  # 20 ms
UNDER_TALK, IN_PAUSE = -22.0, -16.0  # dB against the voice
REST = 0.8  # seconds without notes that sound like the music dropped out
SEAM = 0.6  # seconds that blend the last music into what precedes the first


def decode(media):
    raw = sp.run(["ffmpeg", "-nostdin", "-v", "error", "-i", str(media), "-vn", "-ac", "2", "-ar", str(RATE), "-f", "f32le", "-"],
                 stdout=sp.PIPE, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2)


def level(x):
    """dB of every 20 ms."""
    mono = x.mean(1)
    mono = np.pad(mono, (0, -len(mono) % STEP)).reshape(-1, STEP)
    return 10 * np.log10(np.mean(np.square(mono), 1) + 1e-10)


def talking(db):
    """Steps with speech. Gaps under half a second count as speech, so the music does not pump between words."""
    on = db > max(np.percentile(db, 90) - 20, -55)
    at = np.flatnonzero(on)
    for a, b in zip(at, at[1:]):
        if b - a < 25:
            on[a:b] = True
    return on


def gain(on, quiet):
    """Music level per step, before it is matched to the voice."""
    wanted = np.where(on, 10 ** (UNDER_TALK / 20), 10 ** (IN_PAUSE / 20))
    smooth = np.hanning(27)[1:-1]
    curve = np.convolve(np.pad(wanted, 12, mode="edge"), smooth / smooth.sum(), "valid")
    t = np.arange(len(on)) * STEP / RATE
    for a, b in quiet:
        if not 0 <= a < b:
            raise ValueError(f"Quiet range {a}..{b} runs backwards")
        curve = curve * np.where(t < b, np.clip((a - t) / 0.12, 0, 1), np.clip((t - b) / 0.5, 0, 1))
    return curve


def rests(db):
    """(start, seconds) of every stretch without notes, longest first."""
    loud = 10 * np.log10(np.convolve(10 ** (db / 10), np.ones(25) / 25, "same"))
    low = np.r_[False, loud < np.median(loud) - 14, False]
    edge = np.flatnonzero(low[1:] != low[:-1]).reshape(-1, 2) * STEP / RATE
    return sorted(((float(a), float(b - a)) for a, b in edge), key=lambda r: -r[1])


def begin(db, length):
    """Second to start from: past a soft intro, and on the first stretch without a rest when the track has one.

    A stretch shorter than the clip repeats, so late starts need 20 seconds of track."""
    second = np.convolve(10 ** (db / 10), np.ones(50) / 50, "valid")
    first = np.flatnonzero(second > second.max() * 0.2)[0] * STEP / RATE
    last = len(db) * STEP / RATE - min(length, 20)
    starts = [first, *np.arange(first + 2, last, 2)]
    worst = [max((r[1] for r in rests(db) if r[0] + r[1] > s and r[0] < s + length), default=0) for s in starts]
    return float(next((s for s, w in zip(starts, worst) if w < REST), starts[int(np.argmin(worst))]))


def stretch(track, length, start=None):
    """length samples of the track whose end blends into the moment before its beginning."""
    seam = round(SEAM * RATE)
    if start is None:
        start = begin(level(track), length / RATE)
    at = max(seam, round(start * RATE))
    if at + RATE > len(track):
        raise ValueError(f"The track is only {len(track) / RATE:.1f}s long")
    fade = np.linspace(0, np.pi / 2, seam)[:, None]
    out, used = track[at:at + length].copy(), at
    while len(out) < length:  # the track ran out: go back to the same beginning with the same blend
        out[-seam:] = out[-seam:] * np.cos(fade) + track[used - seam:used] * np.sin(fade)
        out = np.concatenate([out, track[at:at + length - len(out)]])
    out[-seam:] = out[-seam:] * np.cos(fade) + track[at - seam:at] * np.sin(fade)
    return out


def mix(video, out, track, quiet=(), start=None):
    """Write the full soundtrack as WAV. Returns how far the music sits under the voice in dB, and its longest rest in seconds."""
    source = ROOT / "public" / "sfx" / f"{track}.mp3"
    if not source.is_file():
        raise FileNotFoundError(f"{source.relative_to(ROOT)} is missing: run python scripts/sync_asset_packs.py --bgm-only")
    voice = decode(video)
    db = level(voice)
    on = talking(db)
    if not on.any():
        raise ValueError(f"No voice in {video}")
    speech = 10 * np.log10(np.mean(10 ** (db[on] / 10)))
    music = stretch(decode(source), len(voice), start)
    rest = max((r[1] for r in rests(level(music))), default=0.0)
    music = music * 10 ** ((speech - 10 * np.log10(np.mean(np.square(music.mean(1))) + 1e-10)) / 20)
    curve = gain(on, quiet)
    music = music * np.interp(np.arange(len(voice)), (np.arange(len(curve)) + 0.5) * STEP, curve)[:, None]
    both = voice + music
    both = both / max(1.0, abs(both).max())
    with wave.open(str(out), "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(RATE)
        w.writeframes((both * 32767).round().astype("<i2").tobytes())
    return float(speech - 10 * np.log10(np.mean(10 ** (level(music)[on] / 10)))), rest


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("video")
    p.add_argument("out")
    p.add_argument("track")
    p.add_argument("--quiet", nargs="*", default=[], type=lambda s: tuple(map(float, s.split(","))))
    p.add_argument("--start", type=float)
    a = p.parse_args()
    under, rest = mix(a.video, a.out, a.track, a.quiet, a.start)
    print(f"music {under:.0f} dB under the voice, longest rest {rest:.1f}s")


if __name__ == "__main__":
    sys.exit(main())
