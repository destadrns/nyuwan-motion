"""Pure-stdlib procedural SFX synthesizer for Clip Studio (9 studio cues)."""
import math
import random
import struct
import wave
from pathlib import Path

SR = 44100
OUT_DIR = Path(__file__).resolve().parent.parent / "public" / "sfx"


def write_wav(name: str, samples: list[float]) -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    peak = max((abs(s) for s in samples), default=1.0) or 1.0
    scale = 0.88 / peak if peak > 0.88 else 1.0
    data = bytearray()
    for s in samples:
        v = max(-1.0, min(1.0, s * scale))
        data.extend(struct.pack("<h", int(v * 32767)))
    with wave.open(str(OUT_DIR / f"{name}.wav"), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(data)


def gen_whoosh() -> list[float]:
    dur = 0.36
    n = int(SR * dur)
    rng = random.Random(42)
    out, prev = [], 0.0
    for i in range(n):
        t = i / SR
        env = math.sin(math.pi * (t / dur)) ** 1.6
        cutoff = 0.04 + 0.28 * math.sin(math.pi * (t / dur))
        noise = rng.uniform(-1.0, 1.0)
        prev = prev + cutoff * (noise - prev)
        tone = math.sin(2 * math.pi * (140 + 420 * (t / dur)) * t) * 0.16
        out.append((prev * 0.85 + tone) * env)
    return out


def gen_pop() -> list[float]:
    dur = 0.14
    n = int(SR * dur)
    phase = 0.0
    out = []
    for i in range(n):
        t = i / SR
        freq = 220 + 620 * math.exp(-t * 26)
        phase += 2 * math.pi * freq / SR
        env = math.exp(-t * 28) * min(1.0, t / 0.004)
        out.append(math.sin(phase) * env)
    return out


def gen_click() -> list[float]:
    dur = 0.055
    n = int(SR * dur)
    rng = random.Random(7)
    return [
        (math.sin(2 * math.pi * 1900 * (i / SR)) * 0.6 + rng.uniform(-0.35, 0.35))
        * math.exp(-(i / SR) * 95)
        for i in range(n)
    ]


def gen_tick() -> list[float]:
    dur = 0.04
    n = int(SR * dur)
    return [
        math.sin(2 * math.pi * 2800 * (i / SR)) * math.exp(-(i / SR) * 120)
        for i in range(n)
    ]


def gen_thud() -> list[float]:
    dur = 0.28
    n = int(SR * dur)
    phase = 0.0
    out = []
    for i in range(n):
        t = i / SR
        freq = 54 + 130 * math.exp(-t * 24)
        phase += 2 * math.pi * freq / SR
        env = math.exp(-t * 14) * min(1.0, t / 0.005)
        out.append(math.tanh(math.sin(phase) * 1.6) * env)
    return out


def gen_chime() -> list[float]:
    dur = 0.65
    n = int(SR * dur)
    freqs = (523.25, 659.25, 783.99, 1046.5)
    out = []
    for i in range(n):
        t = i / SR
        env = math.exp(-t * 5.2) * min(1.0, t / 0.008)
        sig = sum(math.sin(2 * math.pi * f * t) / (idx + 1) for idx, f in enumerate(freqs))
        out.append(sig * 0.42 * env)
    return out


def gen_glitch() -> list[float]:
    dur = 0.18
    n = int(SR * dur)
    rng = random.Random(99)
    out = []
    for i in range(n):
        t = i / SR
        gate = 1.0 if (int(t * 55) % 2 == 0) else 0.2
        sq = 1.0 if math.sin(2 * math.pi * (380 + (i % 7) * 90) * t) >= 0 else -1.0
        env = math.exp(-t * 14) * gate
        out.append((sq * 0.45 + rng.uniform(-0.4, 0.4)) * env)
    return out


def gen_sparkle() -> list[float]:
    dur = 0.42
    n = int(SR * dur)
    notes = (1046.5, 1318.5, 1568.0, 2093.0)
    out = []
    for i in range(n):
        t = i / SR
        sig = 0.0
        for idx, f in enumerate(notes):
            dt = t - idx * 0.045
            if dt >= 0:
                sig += math.sin(2 * math.pi * f * dt) * math.exp(-dt * 14) * 0.35
        out.append(sig)
    return out


def gen_keystroke() -> list[float]:
    dur = 0.045
    n = int(SR * dur)
    rng = random.Random(19)
    return [
        (math.sin(2 * math.pi * 1150 * (i / SR)) * 0.45 + rng.uniform(-0.55, 0.55))
        * math.exp(-(i / SR) * 110)
        for i in range(n)
    ]


def gen_heartbeat() -> list[float]:
    dur = 0.55
    n = int(SR * dur)
    out = []
    for i in range(n):
        t = i / SR
        s = 0.0
        for offset, amp in ((0.0, 1.0), (0.16, 0.72)):
            dt = t - offset
            if dt >= 0:
                s += math.sin(2 * math.pi * (48 + 42 * math.exp(-dt * 28)) * dt) * math.exp(-dt * 18) * amp
        out.append(math.tanh(s * 1.8))
    return out


def gen_flatline() -> list[float]:
    dur = 0.85
    n = int(SR * dur)
    out = []
    for i in range(n):
        t = i / SR
        env = min(1.0, t / 0.015) * (1.0 - max(0.0, (t - 0.65) / 0.2))
        out.append(math.sin(2 * math.pi * 980 * t) * 0.42 * env)
    return out


def gen_riser() -> list[float]:
    dur = 0.75
    n = int(SR * dur)
    rng = random.Random(77)
    out, prev = [], 0.0
    for i in range(n):
        t = i / SR
        p = t / dur
        cutoff = 0.02 + 0.35 * (p ** 2)
        prev += cutoff * (rng.uniform(-1.0, 1.0) - prev)
        sub = math.sin(2 * math.pi * (65 + 240 * (p ** 2)) * t) * 0.35
        env = (p ** 1.8) * (1.0 if p < 0.94 else (1.0 - p) / 0.06)
        out.append((prev * 0.7 + sub) * env)
    return out


def gen_slam() -> list[float]:
    dur = 0.48
    n = int(SR * dur)
    rng = random.Random(101)
    phase = 0.0
    out = []
    for i in range(n):
        t = i / SR
        freq = 38 + 180 * math.exp(-t * 32)
        phase += 2 * math.pi * freq / SR
        impact = rng.uniform(-1.0, 1.0) * math.exp(-t * 48) * 0.6
        sub = math.tanh(math.sin(phase) * 2.2) * math.exp(-t * 8.5)
        out.append((sub * 0.85 + impact) * min(1.0, t / 0.003))
    return out


def main() -> None:
    generators = {
        "whoosh": gen_whoosh,
        "pop": gen_pop,
        "click": gen_click,
        "tick": gen_tick,
        "thud": gen_thud,
        "chime": gen_chime,
        "glitch": gen_glitch,
        "sparkle": gen_sparkle,
        "keystroke": gen_keystroke,
        "heartbeat": gen_heartbeat,
        "flatline": gen_flatline,
        "riser": gen_riser,
        "slam": gen_slam,
    }
    for name, fn in generators.items():
        write_wav(name, fn())
    print(f"Generated {len(generators)} SFX files in {OUT_DIR}")


if __name__ == "__main__":
    main()
