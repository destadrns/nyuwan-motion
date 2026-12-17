"""Default production policies. No project paths, identities or channel assets."""

import re
import numpy as np
import cv2 as cv
from scipy.ndimage import gaussian_filter1d
from sports_scenes import DURATIONS

SPORTS = ("spinning-kick", "ringside", "punch-bag", "hand-mic", "flag-walk")
CUES = (
    r"\b(?:spinning|back) kick\b|\btendangan (?:memutar|berputar)\b",
    r"\b(?:ayah|bapak|dad|father)\b.{0,50}\b(?:corner|ring|front row|bertanding|octagon)\b",
    r"\b(?:samsak|punching bag|latihan tinju|boxing|tinju|gulat|kalah)\b.{0,65}\b(?:gym|samsak|punching bag)\b|\b(?:samsak|punching bag)\b",
    r"\b(?:dikasih|pegang|kasih|ambil|handed|grab) (?:the |a )?(?:mic|mikrofon|microphone)\b",
    r"\b(?:bendera (?:indonesia|merah putih)|indonesian flag|merah putih)\b",
)


def choose_scene(words, seconds, used):
    tokens = [re.sub(r"[^\w]+", " ", w["word"].lower()).strip() for w in words]
    text = " ".join(tokens)
    if not re.search(
        r"\b(ufc|mma|boxing|tinju|tanding|bertanding|fighter|octagon|petarung|byon|spinning kick|samsak|kickboxing|combat sports?|taekwondo|di corner|in my corner)\b",
        text,
    ):
        return []
    offsets = np.cumsum([len(token) + 1 for token in tokens])
    candidates = []
    for idx, pattern in enumerate(CUES):
        match = re.search(pattern, text)
        if idx == 0:
            match = re.search(r"\bspinning kick\b", text) or match
        if not match or SPORTS[idx] in used:
            continue
        anchor = int(np.searchsorted(offsets, match.start(), side="right"))
        duration = min(DURATIONS[idx], seconds - 0.4)
        if duration < 1.6:
            continue
        at = float(words[anchor]["startSec"])
        start = max(0.15, min(at - 0.28, seconds - duration - 0.2))
        if at - start > duration * 0.85:
            continue
        candidates.append((idx == 3, start, idx, duration, match.group()))
    if not candidates:
        return []
    _, start, idx, duration, cue = min(candidates)
    return [
        dict(
            effect=SPORTS[idx],
            start=start,
            end=start + duration,
            reason="Transcript: " + cue,
            automatic=True,
        )
    ]


def readable(rows, words, seconds):
    speakers = {round(float(w["startSec"]), 4): w.get("speaker") for w in words}
    out = []
    for row in rows:
        row = dict(row)
        if out:
            prev = out[-1]
            joined = prev["text"] + " " + row["text"]
            if (
                row["times"][0] - prev["end"] <= 0.22
                and len(joined) <= 46
                and not prev["text"].endswith(("?", "!"))
                and (not prev["text"].endswith(".") or len(prev["times"]) == 1)
                and any(
                    r["end"] - r["times"][0] < max(0.65, len(r["text"]) / 25)
                    for r in (prev, row)
                )
                and speakers.get(round(prev["times"][-1], 4))
                == speakers.get(round(row["times"][0], 4))
            ):
                row.update(text=joined, times=prev["times"] + row["times"])
                out.pop()
        out.append(row)
    for j, row in enumerate(out):
        limit = out[j + 1]["times"][0] if j + 1 < len(out) else seconds
        start = row["times"][0]
        row["end"] = min(
            limit,
            max(
                row["end"],
                min(start + max(0.7, len(row["text"]) / 23), row["end"] + 0.32),
            ),
        )
    return out


def compose(track, poses, manual, split=True):
    """Lock safe shots, constrain unsafe excursions and fit stable pairs separately."""
    w, h = track["width"], track["height"]
    n = len(poses)
    panels = {}
    if w <= h:
        return panels
    samples = {
        int(k): sorted(boxes)
        for k, boxes in track.get("faceSamples", {}).items()
        if boxes
    }
    cuts = sorted({0, n, *track["cuts"], *track.get("speakerCuts", [])})
    width = track["cropWidth"]
    for a, b in zip(cuts, cuts[1:]):
        if manual[a:b].any():
            continue
        seen = [(k, samples[k]) for k in range(a, b) if k in samples]
        if not seen or len(seen) * 3 < (b - a) * 0.5:
            continue
        pairs = [
            (k, r)
            for k, r in seen
            if len(r) == 2
            and r[1][0] - r[0][0] > 0.32 * w
            and min(x[2] for x in r) > 0.42 * max(x[2] for x in r)
        ]
        if split and b - a >= 15 and len(pairs) >= 0.8 * len(seen):
            boxes = np.array([pair for _, pair in pairs])
            tiles = []
            for side in range(2):
                x, y, bw, bh = boxes[:, side, :].T
                size = int(
                    min(
                        h,
                        w / 2.25,
                        max(
                            0.55 * h, max(bh) * 2.45, np.ptp(x + bw / 2) + max(bw) * 1.4
                        ),
                    )
                )
                tw = round(size * 1.125)
                left = int(np.clip(np.median(x + bw / 2) - tw / 2, 0, w - tw))
                top = int(
                    np.clip(
                        min(np.median(y + bh / 2) - size * 0.42, min(y - 0.22 * bh)),
                        0,
                        h - size,
                    )
                )
                if min(x) < left or max(x + bw) > left + tw or max(y + bh) > top + size:
                    break
                tiles.append((left, top, tw, size))
            if len(tiles) == 2:
                panels.update(dict.fromkeys(range(a, b), tiles))
                continue
        if any(len(r) != 1 for _, r in seen):
            continue
        keys = np.array([k for k, _ in seen])
        x, y, bw, bh = np.array([r[0] for _, r in seen]).T
        centers = x + bw / 2
        mid = np.median(centers)
        if max(abs(centers - mid) + bw / 2) < width * 0.40:
            path = mid
        else:
            frames = np.arange(a, b)
            raw = np.interp(frames, keys, centers)
            margin = np.maximum(0, width * 0.42 - np.interp(frames, keys, bw) / 2)
            path = np.clip(
                gaussian_filter1d(raw, 8, mode="nearest"), raw - margin, raw + margin
            )
        poses[a:b, 0] = np.clip(path, width / 2, w - width / 2) / w
    return panels


def stack(frame, tiles):
    return np.vstack(
        [cv.resize(frame[y : y + h, x : x + w], (1080, 960)) for x, y, w, h in tiles]
    )
