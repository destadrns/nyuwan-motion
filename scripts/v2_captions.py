"""Word timings, phrase boundaries and reusable transparent overlays."""

import re
from difflib import SequenceMatcher
from functools import lru_cache
from math import isfinite
from pathlib import Path

import cv2 as cv
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

FONT = (
    Path(__file__).resolve().parents[1]
    / "animations/styles/stick-figure/engine/template/web/fonts/Poppins-Bold.ttf"
)
JOIN = {
    "di",
    "ke",
    "dari",
    "yang",
    "dengan",
    "dan",
    "atau",
    "tidak",
    "bukan",
    "belum",
    "enggak",
    "untuk",
    "sama",
    "karena",
    "saat",
    "pada",
}
UNITS = {
    "km",
    "km²",
    "kg",
    "meter",
    "tahun",
    "detik",
    "jam",
    "menit",
    "persen",
    "juta",
    "ribu",
    "miliar",
    "hari",
    "%",
    "km2",
    "cm",
    "liter",
}


def norm(s):
    return re.sub(r"[^\w%]", "", s.casefold())


def timed_captions(rows, duration):
    """Load reviewed caption rows without regrouping or changing word onsets."""
    if not isinstance(rows, list):
        raise ValueError("Captions must be an array of timed rows")
    previous_end = 0
    for row in rows:
        if not isinstance(row, dict):
            raise ValueError("Captions must be objects")
        text, times, end = row.get("text"), row.get("times"), row.get("end")
        if (
            not isinstance(text, str)
            or not text.split()
            or not isinstance(times, list)
            or len(times) != len(text.split())
            or type(end) not in (float, int)
            or not previous_end <= end <= duration
            or any(
                type(t) not in (float, int) or not previous_end <= t < end
                for t in times
            )
            or times != sorted(times)
        ):
            raise ValueError("Invalid or overlapping caption timing")
        previous_end = end
    return rows


def protected(a, b):
    return (
        norm(a) in JOIN
        or (any(i.isdigit() for i in a) and norm(b) in UNITS)
        or (norm(a), norm(b)) in {
            ("apa", "aja"), ("apa", "saja"), ("spinning", "kick"),
            ("back", "kick"), ("merah", "putih"), ("front", "row"),
        }
        or (a.istitle() and b.istitle() and a[-1] not in ".?!")
    )


def align(words, phrases):
    """Anchor corrected captions on matching transcript words, interpolate edited spans."""
    if not words:
        if phrases:
            raise ValueError("Edited phrases need word timestamps")
        return []
    starts = [float(w["startSec"]) for w in words]
    ends = [float(w["endSec"]) for w in words]
    if (
        any(not isfinite(t) or t < 0 for t in starts + ends)
        or starts != sorted(starts)
        or any(b < a for a, b in zip(starts, ends))
    ):
        raise ValueError("Invalid transcript timing")
    raw = [w["word"].strip() for w in words]
    if any(not w for w in raw):
        raise ValueError("Empty transcript token")
    automatic = phrases is None
    if automatic:
        phrases = []
        block = []
        for i, w in enumerate(raw):
            if block:
                stop = (
                    starts[i] - ends[i - 1] > 0.45
                    or raw[i - 1][-1] in ".?!"
                    or words[i - 1].get("speaker") != words[i].get("speaker")
                )
                if stop or (
                    (len(block) >= 4 or len(" ".join(block + [w])) > 27)
                    and not protected(raw[i - 1], w)
                ):
                    phrases.append(" ".join(block))
                    block = []
            block.append(w)
        phrases.append(" ".join(block))
    tokens = " ".join(phrases).split()
    if not phrases or any(not s.strip() for s in phrases):
        raise ValueError("Empty caption phrase")
    anchors = {0: starts[0], len(tokens): ends[-1]}
    matches = SequenceMatcher(
        None, list(map(norm, raw)), list(map(norm, tokens)), autojunk=False
    )
    if matches.ratio() < 0.42:
        raise ValueError(
            "Too few timing anchors. Check transcript or realign the edit."
        )
    for x, y, n in matches.get_matching_blocks():
        for j in range(n):
            anchors[y + j] = starts[x + j]
    ix = sorted(anchors)
    times = np.interp(range(len(tokens)), ix, [anchors[j] for j in ix]).tolist()
    out = []
    i = 0
    for phrase in phrases:
        n = len(phrase.split())
        end = times[i + n] if i + n < len(times) else ends[-1]
        end = min(
            end,
            max(
                ends[
                    min(
                        len(ends) - 1,
                        int(np.searchsorted(starts, times[i + n - 1], side="right"))
                        - 1,
                    )
                ]
                + 0.18,
                times[i + n - 1] + 0.36,
            ),
        )
        row = {"text": phrase, "times": times[i : i + n], "end": end}
        # Avoid flashing a short continuation. Preserve explicit edits and pauses.
        if automatic and out and end - times[i] < 0.45:
            prev = out[-1]
            combined = prev["text"] + " " + phrase
            if (starts[i] - ends[i - 1] <= 0.25 and len(combined) <= 38
                    and prev["text"][-1] not in "?!"
                    and words[i - 1].get("speaker") == words[i].get("speaker")):
                row["text"] = combined
                row["times"] = prev["times"] + row["times"]
                out.pop()
        out.append(row)
        i += n
    return out


@lru_cache(64)
def font(size):
    return ImageFont.truetype(str(FONT), size)


def overlay(img):
    a = cv.cvtColor(np.asarray(img), cv.COLOR_RGBA2BGRA)
    alpha = cv.cvtColor(a[:, :, 3], cv.COLOR_GRAY2BGR)
    return cv.multiply(a[:, :, :3], alpha, scale=1 / 255), 255 - alpha


def put(img, x, y, obj):
    a, b = obj
    roi = img[y : y + len(a), x : x + a.shape[1]]
    cv.multiply(roi, b, roi, scale=1 / 255)
    cv.add(roi, a, roi)


@lru_cache(16)
def subtitle_font(size):
    path = Path(__file__).resolve().parents[1] / "public/fonts/dm-sans/DM-Sans.ttf"
    face = ImageFont.truetype(str(path), size)
    face.set_variation_by_axes([14, 550])  # optical size, weight
    return face


def layout(phrase, *, title=False, max_size=54):
    tokens = phrase.split()
    if not tokens:
        raise ValueError("Empty text")
    choices = [(tokens, [])] + [
        (tokens[:i], tokens[i:])
        for i in range(1, len(tokens))
        if not protected(tokens[i - 1], tokens[i])
    ]
    for size in range(64 if title else max_size, 35, -2):
        f = font(size) if title else subtitle_font(size)
        valid = [
            q for q in choices if max(f.getlength(" ".join(line)) for line in q) <= 810
        ]
        if valid:
            return size, min(
                valid,
                key=lambda q: (
                    bool(q[1]),
                    abs(len(" ".join(q[0])) - len(" ".join(q[1]))),
                ),
            )
    raise ValueError(f"Split long caption or title: {phrase}")


@lru_cache(32)
def caption(phrase, keys, *, title=False, emphasis=None, max_size=54):
    size, lines = layout(phrase, title=title, max_size=max_size)
    im = Image.new("RGBA", (948, 224))
    d = ImageDraw.Draw(im)
    f = font(size) if title else subtitle_font(size)
    accent, base = ("#ffdb43", "white") if title else ("#F5D08A", "#FCFAF5")
    gap = 78 if title else 72
    index = 0
    for row, line in enumerate(lines):
        x = (948 - f.getlength(" ".join(line))) / 2
        y = 112 if not lines[1] else 112 + (row - 0.5) * gap
        for word in line:
            color = accent if norm(word) in keys else base
            if emphasis is not None:
                level = emphasis[index]
                color = (252 - level, 250 - 6 * level, 245 - 15 * level)
            index += 1
            d.text(
                (x, y),
                word,
                anchor="lm",
                font=f,
                fill=color,
                stroke_fill="#101019",
                stroke_width=1 if title else 0,
            )
            x += f.getlength(word + " ")
    shade = Image.new("RGBA", im.size, (9, 8, 17, 0))
    a = (
        im.getchannel("A")
        .filter(ImageFilter.MaxFilter(7 if title else 5))
        .filter(ImageFilter.GaussianBlur(4 if title else 6))
    )
    shade.putalpha(a.point(lambda x: min(248, x * 1.55)))
    return overlay(Image.alpha_composite(shade, im))


def phrase_motion(duration, count, pause):
    """Seconds and pixels at 1080x1920. Keep short replies readable."""
    if duration < 0.45:
        return 0.0, 0
    pace = min(1.0, max(0.0, (duration / max(1, count) - 0.16) / 0.29))
    return min(duration * 0.2, 0.1 + pace * 0.1), round((6 if pause else 3) + 4 * pace)


def put_subtitle(frame, rows, index, t, keys, x=36, y=1170, *, max_size=54):
    row = rows[index]
    times = row["times"]
    start, end = times[0], row["end"]
    if t >= end:
        return
    pause = index == 0 or start - rows[index - 1]["end"] >= 0.18
    rest = index + 1 == len(rows) or rows[index + 1]["times"][0] - end >= 0.18
    duration, lift = phrase_motion(end - start, len(times), pause)
    u = min(1.0, max(0.0, (t - start) / duration)) if duration else 1.0
    remaining = (1.0 - u) ** 3
    opacity = 1.0 - (0.75 if pause else 0.25) * remaining
    if rest and duration:
        opacity = min(opacity, (end - t) / min(duration, 0.1))
    levels = tuple(
        round(7 * min(1.0, max(0.0, (t - onset) / 0.13))) if norm(word) in keys else 0
        for word, onset in zip(row["text"].split(), times, strict=True)
    )
    layer = caption(row["text"], keys, emphasis=levels, max_size=max_size)
    if opacity < 1.0:
        rgb, inv = layer
        layer = (cv.convertScaleAbs(rgb, alpha=opacity),
                 cv.convertScaleAbs(inv, alpha=opacity, beta=255 * (1 - opacity)))
    put(frame, x, y + round(lift * remaining), layer)


def watermark(spec, base):
    if spec is None:
        return None
    if bool(spec.get("src")) == bool(spec.get("text")):
        raise ValueError("Choose one watermark src or text")
    if spec.get("src"):
        with Image.open(base / spec["src"]) as logo:
            img = logo.convert("RGBA")
            width = spec.get("width", 200)
            if type(width) is not int or not 1 <= width <= 200:
                raise ValueError("Watermark width must be 1..200 pixels")
            img.thumbnail((width, 100), Image.Resampling.LANCZOS)
    else:
        size = int(spec.get("fontSize", 39))
        if not 8 <= size <= 200:
            raise ValueError("Invalid watermark fontSize")
        fnt = font(size)
        text_w = fnt.getlength(spec["text"])
        if text_w > 1000:
            raise ValueError("Watermark text too long")
        img = Image.new("RGBA", (int(text_w) + 16, size * 2 + 8))
        d = ImageDraw.Draw(img)
        d.text(
            (8, img.height // 2),
            spec["text"],
            font=fnt,
            fill="white",
            anchor="lm",
            stroke_width=2,
            stroke_fill="black",
        )
        img = img.crop(img.getbbox())
    opacity = float(spec.get("opacity", 0.5))
    if not 0 < opacity <= 1:
        raise ValueError("Invalid watermark opacity")
    img.putalpha(img.getchannel("A").point(lambda x: int(x * opacity)))
    x, y = {
        "top-left": (64, 92),
        "top-center": ((1080 - img.width) // 2, 92),
        "above-caption": ((1080 - img.width) // 2, 1150 - img.height),
        # Remotion WatermarkOverlay 'center': horizontally centered, top at
        # y=1085 on the 1080x1920 canvas (slightly below middle, above the
        # caption zone at y~1215-1375).
        "center": ((1080 - img.width) // 2, 1085),
    }[spec.get("position", "top-left")]
    return x, y, overlay(img)
