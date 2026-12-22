"""Compose words against the current shot. No banners or global darkening."""

from functools import lru_cache
import cv2 as cv
import numpy as np
from PIL import Image, ImageColor, ImageDraw, ImageFont
from podcast_overlay import ROOT, ease, WHITE
from v2_captions import norm

FACES = {
    "aside": "animations/styles/stick-figure/engine/template/web/fonts/Lora-Variable.ttf",
    "press": "public/fonts/anton/Anton-Regular.ttf",
    "focus": "public/fonts/dm-sans/DM-Sans.ttf",
    "dialogue": "public/fonts/dm-sans/DM-Sans.ttf",
}


def treatment(b):
    if b.get("layout"):
        return b["layout"]
    if b["kind"] == "echo":
        return "dialogue"
    if b.get("relation") in ("scale", "delay"):
        return "press"
    return "focus" if len(b["anchor"]) < 12 else "aside"


@lru_cache(64)
def font(kind, size):
    f = ImageFont.truetype(str(ROOT / FACES[kind]), size)
    if kind in ("focus", "dialogue"):
        f.set_variation_by_axes([32, 820 if kind == "focus" else 620])
    return f


def stage(frame, beat, split, clearance=0, matte=None, previous=None):
    """Compare candidates once, lock through the beat. Avoid faces, logo and subtitles."""
    kind = treatment(beat)
    band = (
        (862, 1058)
        if split
        else (181, min(clearance - 10, 460)) if clearance else (1050, 1188)
    )
    low, high = band
    if high - low < 74:
        low, high = 1050, 1185
    gray = cv.cvtColor(frame[low:high], cv.COLOR_BGR2GRAY)
    motion = (
        cv.absdiff(gray, cv.cvtColor(previous[low:high], cv.COLOR_BGR2GRAY))
        if previous is not None
        else None
    )
    candidates = []
    for side, x in (("left", 84), ("right", 996)):
        a, b = (84, 700) if side == "left" else (380, 996)
        roi = gray[:, a:b]
        score = roi.std() + roi.mean() * 0.18
        if matte is not None and high <= len(matte):
            score += 120 * matte[low:high, a:b].mean()
        if motion is not None:
            score += motion[:, a:b].mean()
        candidates.append((float(score), side, x))
    _, side, x = min(candidates)
    if split or kind == "dialogue":
        x, side = 540, "center"
    return dict(layout=kind, side=side, x=x, y=(low + high) // 2, height=high - low)


def cue_timing(beat, words, row=None):
    """Budget the reveal inside the cue, reserving a readable hold and exit."""
    span = beat["end"] - beat["start"]
    enter = min(0.47 if treatment(beat) == "aside" else 0.28, span * 0.28)
    exit_time = min(0.21, span * 0.19)
    budget = min(0.48, span * 0.24)
    times = row.get("times", []) if row else []
    if (
        len(times) == len(words)
        and len(times) > 1
        and times[-1] > times[0]
        and [norm(w) for w in words] == [norm(w) for w in row["text"].split()]
    ):
        scale = min(1, budget / (times[-1] - times[0]))
        offsets = [(at - times[0]) * scale for at in times]
    else:
        step = min(0.083, budget / max(1, len(words) - 1))
        offsets = [i * step for i in range(len(words))]
    return enter, exit_time, offsets


def phrase(frame, beat, row, now, color, placement):
    """Use the caption's own space. Reveal the stressed words at their actual onset."""
    words = row["text"].split()
    stress = beat.get("emphasis", words[-1]).split()
    if not 1 <= len(stress) < len(words) <= 7:
        return False
    at = row["times"][-len(stress)]
    if at < beat["start"] or beat["end"] - at < 0.42:
        return False
    kind = placement["layout"]
    align = placement["side"]
    x = placement["x"]
    tail = ease((beat["end"] - now) / 0.14)
    label = " ".join(words[-len(stress) :])
    lead = " ".join(words[: -len(stress)])
    if kind == "press":
        label = label.upper()
    layer = Image.new("RGBA", (1080, 470))
    d = ImageDraw.Draw(layer)
    for j, (text, style, y, size, offset) in enumerate(
        [
            (lead, "dialogue", 107, 71, beat["start"]),
            (label, kind, 262, 168 if kind == "press" else 150, at),
        ]
    ):
        if now < offset:
            continue
        size = min(size, int(86500 / max(1, font(style, 100).getlength(text))))
        face = font(style, size)
        width = face.getlength(text)
        left = round(x - width * {"left": 0, "center": 0.5, "right": 1}[align])
        u = ease((now - offset) / (0.25 if j else 0.16))
        # The setup yields to the answer without changing the locked anchor.
        y += round((1 - u) * (26 if j else 12))
        if not j:
            y += round(66 * (1 - ease((now - at) / 0.24)))
        ink = ImageColor.getrgb(color if j else WHITE)
        d.text(
            (left, y), text, font=face, anchor="lm", fill=(*ink, round(255 * u * tail))
        )
    pixels = np.asarray(layer)
    a = pixels[:, :, 3].astype("f") / 255
    small = cv.resize(a, (270, 118), interpolation=cv.INTER_AREA)
    shadow = cv.GaussianBlur(cv.dilate(small, np.ones((7, 7), "uint8")), (0, 0), 5)
    shadow = cv.resize(shadow, (1080, 470))[:, :, None]
    roi = frame[960:1430]
    mask = a[:, :, None]
    roi[:] = roi * (1 - 0.76 * shadow) * (1 - mask) + pixels[:, :, 2::-1] * mask
    return True


def paint(
    frame, beat, now, color, split, matte=None, clearance=0, placement=None, row=None
):
    p = placement or stage(frame, beat, split, clearance, matte)
    kind = p["layout"]
    label = beat.get("label", beat["anchor"])
    prefix = beat.get("kicker", "").strip()
    if (
        beat["kind"] == "echo"
        and beat.get("display", True)
        and not split
        and not prefix
        and matte is None
        and row
        and not clearance
        and row["text"] == label
        and abs(beat["start"] - row["times"][0]) < 0.04
        and abs(beat["end"] - row["end"]) < 0.04
        and now < row["end"]
        and beat["end"] - beat["start"] >= 0.95
        and ("emphasis" in beat or len(label.split()) == 2)
        and phrase(frame, beat, row, now, color, p)
    ):
        return
    # Keep phrases on a single baseline with natural capitalization.
    if prefix:
        label = prefix.capitalize() + " " + label
    scale = {"press": 155, "focus": 119, "aside": 93, "dialogue": 83}[kind]
    width = 900 if p["side"] == "center" else 811
    size = max(
        12,
        int(
            min(
                scale,
                p["height"] * 0.92,
                100 * width / max(1, font(kind, 100).getlength(label)),
            )
        ),
    )
    f = font(kind, size)
    left = round(
        p["x"] - f.getlength(label) * {"left": 0, "center": 0.5, "right": 1}[p["side"]]
    )
    t, tail = now - beat["start"], beat["end"] - now
    words = label.split()
    if not words:
        return
    enter, exit_time, offsets = cue_timing(beat, words, row)
    alpha = ease(t / min(0.18, enter)) * ease(tail / exit_time)
    im = Image.new("RGBA", (1080, 252))
    d = ImageDraw.Draw(im)
    for j, w in enumerate(words):
        start = f.getlength(" ".join(words[:j]) + (" " if j else ""))
        u = ease((t - offsets[j]) / enter)
        x = left + start
        y = 126 + (1 - u) * (6 if kind == "aside" else 24)
        if kind == "press":
            x -= (1 - u) * 27
        if u:
            ink = WHITE if kind == "aside" or j < len(words) - 1 else color
            opacity = round(255 * u)
            d.text(
                (x, y),
                w,
                font=f,
                fill=(*ImageColor.getrgb(ink), opacity),
                anchor="lm",
                stroke_width=1,
                stroke_fill=(24, 22, 25, opacity),
            )
    top = p["y"] - 126
    pixels = np.asarray(im)
    a = pixels[:, :, 3].astype("f") / 255
    if kind == "press":
        a[:, int(left + (width + 90) * ease(t / min(0.39, enter + offsets[-1]))) :] = 0
    shadow = cv.GaussianBlur(cv.dilate(a, np.ones((13, 13), "uint8")), (0, 0), 10)
    if matte is not None and top + 252 <= len(matte):
        alpha *= 1 - matte[top : top + 252]
    if not split and top > 650:
        shadow[: max(0, 1030 - top)] = 0
        a[: max(0, 1030 - top)] = 0
    a = (alpha * a)[:, :, None]
    roi = frame[top : top + 252]
    roi[:] = (
        roi * (1 - (alpha * shadow * 0.56)[:, :, None]) * (1 - a)
        + pixels[:, :, 2::-1] * a
    )
