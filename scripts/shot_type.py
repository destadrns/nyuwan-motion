"""Compose words against the current shot. No banners or global darkening."""

from functools import lru_cache
import cv2 as cv
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from podcast_overlay import ROOT, ease, WHITE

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
        else (181, min(clearance - 10, 460))
        if clearance
        else (1050, 1188)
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


def paint(frame, beat, now, color, split, matte=None, clearance=0, placement=None):
    p = placement or stage(frame, beat, split, clearance, matte)
    kind = p["layout"]
    label = beat.get("label", beat["anchor"])
    prefix = beat.get("kicker", "").strip()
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
    alpha = ease(t / 0.18) * ease(tail / 0.21)
    im = Image.new("RGBA", (1080, 252))
    d = ImageDraw.Draw(im)
    for j, w in enumerate(label.split()):
        start = f.getlength(" ".join(label.split()[:j]) + (" " if j else ""))
        u = ease((t - min(j * 0.083, 0.25)) / (0.47 if kind == "aside" else 0.28))
        x = left + start
        y = 126 + (1 - u) * (6 if kind == "aside" else 24)
        if kind == "press":
            x -= (1 - u) * 27
        if u:
            d.text(
                (x, y),
                w,
                font=f,
                fill=(
                    WHITE if kind == "aside" or j < len(label.split()) - 1 else color
                ),
                anchor="lm",
                stroke_width=1,
                stroke_fill="#181619",
            )
    top = p["y"] - 126
    pixels = np.asarray(im)
    a = pixels[:, :, 3].astype("f") / 255
    if kind == "press":
        a[:, int(left + (width + 90) * ease(t / 0.39)) :] = 0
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
