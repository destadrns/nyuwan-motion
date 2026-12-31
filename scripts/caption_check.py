"""Listen to the edited audio again and compare it with the captions that will be burned in.

python scripts/caption_check.py RUN/CLIP                          a production_v2 work folder
python scripts/caption_check.py final.mp4 project.json            a Remotion project or a captions.json
python scripts/caption_check.py RUN/CLIP --fix captions-fixed.json    also move late rows onto the voice
"""

import argparse
import hashlib
import json
import re
import subprocess as sp
import sys
import tempfile
from difflib import SequenceMatcher
from functools import lru_cache
from pathlib import Path

import numpy as np

from v2_captions import norm, timed_captions

LATE = 0.3  # seconds a caption may lead or trail the voice before viewers notice
SAME = {
    "nggak": "gak", "enggak": "gak", "engga": "gak", "ngga": "gak", "ga": "gak", "ndak": "gak", "tidak": "gak",
    "gua": "gue", "gw": "gue", "lu": "lo", "elo": "lo", "elu": "lo", "loe": "lo", "kalo": "kalau", "kalok": "kalau",
    "aja": "saja", "udah": "sudah", "dah": "sudah", "gitu": "begitu", "gini": "begini", "kayak": "seperti",
    "kaya": "seperti", "gimana": "bagaimana", "emang": "memang", "pake": "pakai", "sampe": "sampai", "tau": "tahu",
    "ama": "sama", "ntar": "nanti", "abis": "habis", "bener": "benar", "temen": "teman", "cuman": "cuma",
    "satu": "1", "dua": "2", "tiga": "3", "empat": "4", "lima": "5", "enam": "6", "tujuh": "7", "delapan": "8",
    "sembilan": "9", "sepuluh": "10", "persen": "%",
}


def canon(word):
    word = norm(word)
    return SAME.get(word, word)


@lru_cache(65536)
def alike(a, b):
    return 1.0 if a == b else SequenceMatcher(None, a, b, autojunk=False).ratio()


def offset(at, word):
    """Whisper stretches a word into the pause before it, so any onset inside a long word is on time."""
    start, end = word[1], word[2]
    return at - start if at < start else max(0.0, at - max(start, end - 0.3))


def tokens(rows):
    """A translated row carries the original line in spoken. That line is what the voice must match."""
    out = []
    for i, row in enumerate(rows):
        words, times = row["text"].split(), row["times"]
        if "spoken" in row:
            words = str(row["spoken"]).split()
            times = np.linspace(times[0], row["end"], len(words), endpoint=False).tolist()
        out += [(i, j, canon(w), t) for j, (w, t) in enumerate(zip(words, times, strict=True)) if canon(w)]
    return out


def match(said, heard, reach=3.0):
    """Global alignment in spoken order. Similar words within reach seconds may pair up."""
    n, m = len(said), len(heard)
    best = [[0.0] * (m + 1) for _ in range(n + 1)]
    for i in range(n - 1, -1, -1):
        for j in range(m - 1, -1, -1):
            gap, score = abs(said[i][3] - heard[j][1]), 0
            if gap <= reach:
                score = alike(said[i][2], heard[j][0])
                score = score - 0.05 * gap if score >= 0.6 else 0
            best[i][j] = max(best[i + 1][j], best[i][j + 1], best[i + 1][j + 1] + score if score else 0)
    pairs, i, j = {}, 0, 0
    while i < n and j < m:
        if best[i][j] == best[i + 1][j]:
            i += 1
        elif best[i][j] == best[i][j + 1]:
            j += 1
        else:
            pairs[i] = j
            i, j = i + 1, j + 1
    return pairs


def hear(words):
    heard = [
        (canon(w["word"]), float(w["startSec"]), float(w["endSec"]), w["word"].strip(), w.get("sure", 1.0))
        for w in words
    ]
    return [h for h in heard if h[0]]


def check(rows, words):
    """rows: caption rows. words: fresh [{word,startSec,endSec}] heard in the same edit."""
    said = tokens(rows)
    heard = hear(words)
    pairs = match(said, heard)
    issues = []
    for i, row in enumerate(rows):
        a, b = row["times"][0], row["end"]
        near = [h for h in heard if h[1] < b + 0.15 and h[2] > a - 0.15]
        note = dict(at=round(a, 2), text=row["text"], heard=" ".join(h[3] for h in near))
        # Shouting, laughter and overlaps confuse the listener. Report them, but never accuse the caption.
        if near and sum(h[4] for h in near) / len(near) < 0.5:
            note["unsure"] = True
        if not near:
            issues.append(dict(note, kind="silent"))
            continue
        mine = [k for k, s in enumerate(said) if s[0] == i]
        hit = [k for k in mine if k in pairs]
        # Whisper splits and joins words, so letters decide before a row counts as wrong.
        letters = alike("".join(said[k][2] for k in mine), "".join(h[0] for h in near))
        if not mine or len(hit) / len(mine) < 0.5 and letters < 0.6:
            issues.append(dict(note, kind="words"))
        elif len(hit) >= 1:
            late = sorted(offset(said[k][3], heard[pairs[k]]) for k in hit)
            # Only the first word of a translated row has a known onset. The rest are spread evenly.
            middle = offset(said[hit[0]][3], heard[pairs[hit[0]]]) if "spoken" in row else late[len(late) // 2]
            if abs(middle) > LATE:
                issues.append(dict(note, kind="timing", late=round(middle, 2)))
    gap = []
    used = set(pairs.values())
    for j, h in enumerate(heard + [None]):
        if h and j not in used and not any(r["times"][0] - 0.2 < (h[1] + h[2]) / 2 < r["end"] + 0.2 for r in rows):
            gap.append(h)
            continue
        if len(gap) >= 3:
            note = dict(at=round(gap[0][1], 2), kind="missing", text="", heard=" ".join(x[3] for x in gap))
            if sum(x[4] for x in gap) / len(gap) < 0.5:
                note["unsure"] = True
            issues.append(note)
        gap = []
    return sorted(issues, key=lambda x: x["at"])


def retime(rows, words):
    """Move rows that lead or trail the voice. Text never changes. Returns rows and the texts that could not move."""
    said, heard = tokens(rows), hear(words)
    pairs = match(said, heard)
    out, left = [dict(r) for r in rows], []
    length = max([r["end"] for r in rows] + [h[2] for h in heard]) + 0.2
    todo = []
    for x in check(rows, words):
        if x["kind"] == "timing" and not x.get("unsure"):
            todo.append(next(i for i, r in enumerate(rows) if round(r["times"][0], 2) == x["at"]))

    def move(i):
        spoken = {said[k][1]: heard[pairs[k]] for k in pairs if said[k][0] == i}
        old = rows[i]["times"]
        known = sorted(spoken)
        if "spoken" in rows[i]:
            first, last = spoken[known[0]], spoken[known[-1]]
            start = round(max(first[1], first[2] - 0.6), 3)
            end = round(max(last[2] + 0.15, start + 0.2 * len(old) + 0.2), 3)
            times = [round(start + (t - old[0]) * (end - start) / (rows[i]["end"] - old[0]), 3) for t in old]
        else:
            shift = [max(spoken[j][1], spoken[j][2] - 0.6) - old[j] for j in known]
            times = [round(t + float(np.interp(j, known, shift)), 3) for j, t in enumerate(old)]
            end = round(rows[i]["end"] + shift[-1], 3)
        trial = [dict(r) for r in out]
        if i:
            times[0] = max(times[0], round(trial[i - 1]["times"][-1] + 0.15, 3))
            trial[i - 1]["end"] = min(trial[i - 1]["end"], times[0])
        if i + 1 < len(out):
            end = min(end, trial[i + 1]["times"][0])
        trial[i].update(times=times, end=end)
        try:
            timed_captions(trial, length)
        except ValueError:
            return False
        out[:] = trial
        return end - times[-1] >= 0.15

    # Late rows move forward in order, early rows from the back, so each finds its neighbour already moved.
    for i in reversed([i for i in todo if not move(i)]):
        if not move(i):
            left.append(rows[i]["text"])
    return out, left[::-1]


def listen(media, lang="auto", model="small", cpu=False, cache=None):
    """Words actually spoken. auto follows speakers who switch language instead of translating them."""
    from stagecraft import audio as decode

    audio = decode(media)
    key = hashlib.sha1(audio.tobytes() + f"{lang}{model}".encode()).hexdigest()[:16]
    with tempfile.TemporaryDirectory() as tmp:
        saved = Path(cache or tmp) / f"heard-{key}.json"
        if not saved.is_file():
            # Torch loaded halfway through a render corrupts memory and ends it without a message,
            # so the listening model lives in its own process.
            sound = Path(tmp) / "sound.npy"
            np.save(sound, audio)
            done = sp.run([sys.executable, __file__, "--hear", str(sound), str(saved), lang, model, str(int(cpu))],
                          stderr=sp.PIPE, text=True, encoding="utf-8", errors="replace")
            if done.returncode or not saved.is_file():
                raise OSError(f"Listening failed with code {done.returncode}: {(done.stderr or '').strip()[-400:]}")
        return json.loads(saved.read_text(encoding="utf-8"))


def listen_apart(sound, saved, lang, model, cpu):
    """Child process of listen."""
    import transcribe  # registers the CUDA libraries
    from faster_whisper import WhisperModel

    cuda = cpu != "1" and transcribe.cuda_ready()
    engine = WhisperModel(model, device="cuda" if cuda else "cpu", compute_type="float16" if cuda else "int8")
    segments, _ = engine.transcribe(
        np.load(sound), language=None if lang == "auto" else lang, multilingual=lang == "auto",
        word_timestamps=True, vad_filter=True, beam_size=5, condition_on_previous_text=False,
    )
    words = [
        dict(word=w.word.strip(), startSec=round(float(w.start), 3), endSec=round(float(w.end), 3),
             sure=round(float(w.probability), 2))
        for s in segments for w in s.words or [] if w.word.strip()
    ]
    Path(saved).write_text(json.dumps(words, ensure_ascii=False), encoding="utf-8")


def blocking(issues, reviewed=()):
    """Issues that need a fix or a written reason. reviewed: [{at, reason}] on the clip as captionReview."""
    seen = [float(r["at"]) for r in reviewed if str(r.get("reason", "")).strip()]
    return [x for x in issues if not x.get("unsure") and not any(abs(x["at"] - t) <= 0.3 for t in seen)]


def tell(x):
    why = dict(words="different words (foreign speech? put the original line in spoken)", silent="nobody speaks", missing="spoken but not captioned",
               timing=f"{abs(x.get('late', 0)):.2f}s {'late' if x.get('late', 0) > 0 else 'early'}")[x["kind"]]
    return f"{x['at']:.2f}s {why}{' (unsure)' if x.get('unsure') else ''}: \"{x['text']}\" | heard: {x['heard'] or '-'}"


def load(path):
    data = json.loads(Path(path).read_text(encoding="utf-8-sig"))
    if isinstance(data, list):
        return data
    rows = []
    for cap in data["captions"]:
        words = cap.get("words") or []
        if words:
            rows.append(dict(text=" ".join((w.get("word") or w["text"]).strip().replace(" ", "") for w in words),
                             times=[float(w["startSec"]) for w in words], end=float(words[-1]["endSec"])))
        else:
            print("Not checked, no word timing:", " ".join(str(cap.get(k) or "") for k in ("setup", "highlight")).strip())
    return rows


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("media", type=Path)
    p.add_argument("captions", type=Path, nargs="?")
    p.add_argument("--fix", type=Path, help="Write rows with corrected timing here")
    p.add_argument("--lang", default="auto")
    p.add_argument("--model", default="small")
    a = p.parse_args()
    media, captions = a.media, a.captions
    if media.is_dir():
        media, captions = media / "edit.mp4", captions or media / "captions.json"
    if captions is None:
        p.error("Give the captions.json or project.json that belongs to this video")
    if a.fix and a.fix.exists():
        p.error(f"{a.fix} exists. Choose a new file")
    rows = load(captions)
    if not rows:
        p.error(f"{captions} has no timed words to compare. Give the captions or words that were burned in")
    words = listen(media, a.lang, a.model)
    if a.fix:
        rows, left = retime(rows, words)
        a.fix.write_text(json.dumps(rows, ensure_ascii=False, indent=1), encoding="utf-8")
        for text in left:
            print("Could not move, time it by hand:", text)
    issues = check(rows, words)
    for x in issues:
        print(tell(x))
    bad = blocking(issues)
    print(f"{len(rows)} rows, {len(bad)} to fix, {len(issues) - len(bad)} unsure")
    return 2 if bad else 0


if __name__ == "__main__":
    if sys.argv[1:2] == ["--hear"]:
        sys.exit(listen_apart(*sys.argv[2:]))
    sys.exit(main())
