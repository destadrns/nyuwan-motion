"""Time hand-checked caption lines on the voice of a cut clip. Used by clip_kit.py captions.

A line in caps.txt is shown as written. Foreign speech is "shown translation|original words".
"""
import re
from difflib import SequenceMatcher

import numpy as np

from caption_check import canon, match

STEP = 0.05  # seconds per loudness reading
LOUD = 0.03


def parse(text):
    """caps.txt: '== key' opens a clip, then one caption per line."""
    clips = {}
    for block in re.split(r"^== *", text, flags=re.M)[1:]:
        key, _, body = block.partition("\n")
        clips[key.strip()] = [line.strip() for line in body.splitlines() if line.strip()]
    return clips


def whole(words):
    """The listener splits abang-abangan into two words; put them back together."""
    out = []
    for w in words:
        if out and w["word"].startswith("-"):
            out[-1] = dict(out[-1], word=out[-1]["word"] + w["word"], endSec=w["endSec"])
        else:
            out.append(w)
    return out


def draft(words, most=26):
    """First version of the lines from the heard words, to be corrected by listening and reading."""
    words = whole(words)
    lines, line = [], []
    for w, after in zip(words, [*words[1:], None]):
        line.append(w["word"].strip())
        pause = after is None or after["startSec"] - w["endSec"] > 0.45
        if pause or line[-1][-1:] in ".?!" or len(" ".join(line + [after["word"].strip()])) > most:
            lines.append(" ".join(line))
            line = []
    return lines


def voiced(sound, rate=16000):
    n = int(rate * STEP)
    return np.array([np.sqrt(np.mean(np.square(sound[i:i + n]))) for i in range(0, len(sound) - n, n)]) > LOUD


def fill(times):
    """Words nobody heard sit evenly between their neighbours."""
    known = [i for i, t in enumerate(times) if t is not None]
    if not known:
        raise ValueError("None of these lines are spoken in this clip")
    out = list(np.interp(range(len(times)), known, [times[i] for i in known]))
    for i in range(len(times)):
        if i < known[0]:
            out[i] = max(0.0, times[known[0]] - 0.18 * (known[0] - i))
        elif i > known[-1]:
            out[i] = times[known[-1]] + 0.2 * (i - known[-1])
    return out


def rising(times):
    """Drop the fewest times that run backwards, so one wrong match cannot drag its neighbours along."""
    idx = [i for i, t in enumerate(times) if t is not None]
    best = {}
    for n, i in enumerate(idx):
        before = [best[j] for j in idx[:n] if times[j] <= times[i] + 0.02]
        best[i] = max(before, key=len, default=[]) + [i]
    keep = set(max(best.values(), key=len, default=[]))
    return [t if i in keep else None for i, t in enumerate(times)]


def locate(said, source):
    """Time per spoken word. source: [(word, start, end)]. Exact words first, then similar ones near their place."""
    times = [None] * len(said)
    names = [canon(w[0]) for w in source]
    for a, b, size in SequenceMatcher(None, said, names, autojunk=False).get_matching_blocks():
        for k in range(size):
            times[a + k] = source[b + k][1]
    if not any(t is not None for t in times):
        return times
    rough = fill(rising(times))
    pairs = match([(0, i, w, rough[i]) for i, w in enumerate(said)], [(n, w[1], w[2]) for n, w in zip(names, source)], reach=2.0)
    return [max(source[pairs[i]][1], source[pairs[i]][2] - 0.6) if i in pairs else None for i in range(len(said))]


def build(lines, heard, second=(), sound=None, length=None):
    """Rows {start,end,spoken,words:[{text,at}]} and notes on lines whose timing is a guess.

    heard: [{word,startSec,endSec}] from the cut clip. second: [(word, time)] from the platform subtitles.
    """
    heard = whole(heard)
    rows = []
    for line in lines:
        shown, _, spoken = line.partition("|")
        rows.append((shown.split(), (spoken or shown).split(), bool(spoken)))
    said = [canon(w) for _, words, _ in rows for w in words]
    first = locate(said, [(w["word"], w["startSec"], w["endSec"]) for w in heard])
    other = locate(said, [(w, t, t) for w, t in second]) if second else [None] * len(said)
    at = [b if a is None else a for a, b in zip(first, other)]
    at = rising(at)
    guessed = [t is None for t in at]
    at = fill(at)
    if sound is not None:
        loud = voiced(sound)
        for i, t in enumerate(at):
            k = int(t / STEP)
            if loud[max(0, k - 1):k + 4].any():
                continue
            on = next((q * STEP for q in range(k, min(len(loud) - 1, k + 20)) if loud[q:q + 2].all()), None)
            if on is not None:
                at[i] = min(on, at[i + 1] - 0.08) if i + 1 < len(at) and at[i + 1] > t else on
    at = np.maximum.accumulate(at)
    out, notes, p = [], [], 0
    for shown, words, foreign in rows:
        t, unsure = at[p:p + len(words)], guessed[p:p + len(words)]
        p += len(words)
        last = next((w["endSec"] for w in heard if abs(w["startSec"] - t[-1]) < 0.12), t[-1] + 0.35)
        last = max(t[-1] + 0.2, min(last, t[-1] + 1.0))
        if foreign:
            t = [t[0] + (last - t[0]) * k / len(shown) for k in range(len(shown))]
        out.append(dict(start=max(0.0, t[0] - 0.06), end=last + 0.28, spoken=" ".join(words),
                        words=[dict(text=w, at=round(float(x), 2)) for w, x in zip(shown, t, strict=True)]))
        if sum(unsure) * 2 >= len(unsure):
            notes.append(f"{t[0]:.2f}s guessed timing: {' '.join(shown)}")
    for a, b in zip(out, out[1:]):
        b["start"] = max(b["start"], a["words"][-1]["at"] + 0.05) if b["start"] < a["words"][-1]["at"] + 0.05 else b["start"]
        b["start"] = min(b["start"], b["words"][0]["at"])
        if b["start"] - a["end"] < 0.5:
            a["end"] = b["start"]
    if length:
        out[-1]["end"] = min(out[-1]["end"], length)
    for row in out:
        row["start"] = round(float(row["start"]), 2)
        row["end"] = round(float(max(row["end"], row["start"] + 0.2)), 2)
    return out, notes
