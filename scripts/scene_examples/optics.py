"""Lit circular materials, generated at final size. RGB in and out."""

from functools import lru_cache
from math import pi, cos, sin
import cv2 as cv
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scene_examples.materials import dot, txt
from scene_studio import smooth


def halo(im, x, y, r, color):
    glow = Image.new("RGBA", (270, 480))
    dot(ImageDraw.Draw(glow), x / 4, y / 4, r / 4, color)
    glow = glow.filter(ImageFilter.GaussianBlur(r / 7)).resize(im.size)
    im.paste(glow, mask=glow)


@lru_cache(2)
def metal(radius, lens):
    # Static precision rings use a continuous radial profile, including the
    # underside of each bevel. The light is above and to the left.
    y, x = np.ogrid[-radius:radius, -radius:radius]
    x = x.astype("f")
    y = y.astype("f")
    r = np.hypot(x, y)
    a = np.arctan2(y, x)
    face = radius - 67
    highlight = np.cos(a + 2.26)
    stripe = np.exp(-(((x + y * 0.48 + radius * 0.42) / (radius * 0.36)) ** 2))
    relief = 0.52 + 0.32 * highlight + 0.09 * np.cos(a * 6) + 0.07 * np.sin(r * 2.1)
    base = np.array([116, 141, 158] if lens else [250, 189, 113], dtype="f")
    inner = np.array([24, 34, 42] if lens else [33, 24, 31], dtype="f")
    rgb = inner + (0.07 + stripe * 0.10 + (1 - r / radius) * 0.07)[..., None] * base
    for lo, hi, metallic in [
        (0, 3, 0.94),
        (3, 12, 0.18),
        (12, 17, 0.67),
        (17, 29, 0.1),
        (29, 35, 1.08),
        (35, 56, 0.38),
        (56, 61, 1.22),
        (61, 67, 0.16),
    ]:
        mask = (r >= face + lo) & (r < face + hi)
        rgb[mask] = base * (relief[mask, None] * metallic + 0.05) + inner * 0.29
    knurl = (r > face + 17) & (r < face + 29)
    rgb[knurl] += 20 * np.maximum(0, np.cos(360 * a[knurl, None]))
    rgb += np.random.default_rng(18).normal(0, 1.8, r.shape).astype("f")[..., None]
    im = Image.fromarray(np.clip(rgb, 0, 255).astype("uint8"))
    alpha = Image.fromarray(np.clip((radius - r) * 255, 0, 255).astype("uint8"))
    if lens:
        alpha = Image.fromarray(
            np.minimum(np.asarray(alpha), np.clip((r - face) * 255, 0, 255)).astype(
                "uint8"
            )
        )
    return im, alpha


def rim(im, x, y, r, lens=True):
    surface, mask = metal(r, lens)
    im.paste(surface, (x - r, y - r), mask)


@lru_cache(1)
def clockface():
    from scene_examples.materials import stock

    im = stock((18, 14, 23), (62, 34, 23), 2)
    x, y = 540, 772
    d = ImageDraw.Draw(im)
    for r in (582, 634, 738, 905):
        d.ellipse((x - r, y - r, x + r, y + r), outline="#4c302d", width=2)
    rim(im, x, y, 493, False)
    for i in range(120):
        a = i * pi / 60
        h = 27 if i % 10 == 0 else 11 if i % 2 == 0 else 5
        d.line(
            [(x + sin(a) * r, y - cos(a) * r) for r in (394, 394 - h)],
            "#dfbf8a" if i % 10 == 0 else "#a8896a",
            6 if i % 10 == 0 else 2,
        )
    for j in range(1, 13):
        txt(
            im,
            x + sin(j * pi / 6) * 318,
            y - cos(j * pi / 6) * 318,
            str(j),
            49,
            "#fce8c4",
            "book",
        )
    return im


def clock(t, u, *, start, end, turn=0.39, settle=0.78):
    im = clockface().copy()
    d = ImageDraw.Draw(im)
    x, y = 540, 772
    k = smooth((u - turn) / (settle - turn))
    hour = start + (end - start) * k

    def point(h, r, side=0):
        a = h * pi / 6
        return x + sin(a) * r + cos(a) * side, y - cos(a) * r + sin(a) * side

    # The trace never runs ahead of the moving hand.
    if k > 0:
        rect = (x - 411, y - 411, x + 411, y + 411)
        d.arc(rect, start * 30 - 90, hour * 30 - 90, "#ffb450", 11)

    halo(im, *point(hour, 407), 114, (255, 154, 53, 184))
    dot(d, *point(hour, 407), 9, "#fff0cb")
    # Integrate the fast minute hand across a half-frame exposure.
    previous = start + (end - start) * smooth(
        (u - u / max(1, 60 * t) - turn) / (settle - turn)
    )
    if abs(hour - previous) > 0.005:
        trail = ImageDraw.Draw(im, "RGBA")
        for i in range(1, 13):
            h = 12 * (hour + (previous - hour) * i / 12)
            trail.line([point(h, 0), point(h, 269)], (255, 212, 152, 48 - 3 * i), 10)
    # Cast separate shadows and retain a bright facet on each hand.
    for h, length, w in [(hour, 215, 16), (hour * 12, 273, 8)]:
        path = [
            point(h, -49, -w * 0.6),
            point(h, 49, -w),
            point(h, length),
            point(h, 49, w),
            point(h, -49, w * 0.6),
        ]
        d.polygon([(px + 6, py + 12) for px, py in path], "#17141a")
        d.polygon(path, "#e4a055")
        d.polygon([path[0], path[1], path[2], point(h, -49)], "#fff1d0")
    for r, c in ((26, "#573323"), (21, "#f4c37e"), (12, "#83532c"), (7, "#fff2bd")):
        dot(d, x, y, r, c)
    # Keep the readout still while the lens eases in.
    zoom = 1 + 0.046 * smooth(u)
    pixels = cv.warpAffine(
        np.asarray(im),
        cv.getRotationMatrix2D((x, y), 0, zoom),
        im.size,
        flags=cv.INTER_CUBIC,
    )
    im = Image.fromarray(pixels)
    if k in (0, 1):
        txt(im, 540, 207, f"{round(hour):02d}.00", 91, "#f8d9b2")
    return im
