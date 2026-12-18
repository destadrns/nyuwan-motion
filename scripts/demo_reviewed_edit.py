"""Render two original motion examples and an edit plan without external media."""

import argparse
import json
from math import sin, cos, exp, pi, degrees
from pathlib import Path

import cv2 as cv
import numpy as np
from PIL import Image, ImageDraw

from demo_v2 import generate
from v2_captions import font


def C(hex_value):
    return tuple(bytes.fromhex(hex_value)[::-1])


ink = C("112033")
cream = C("f7e6c7")
gold = C("eead52")
teal = C("6aaca2")
rust = C("a85043")
Y, X = np.mgrid[:960, :540]
vignette = np.clip(1 - ((X - 270) ** 2 + ((Y - 380) * 0.72) ** 2) / 390000, 0.61, 1)[
    ..., None
]
grain = np.random.default_rng(9).normal(0, 1.5, (960, 540, 1)).astype("float32")


def bg(a, b):
    global canvas
    canvas = np.repeat(
        np.linspace(C(a), C(b), 960, dtype=np.uint8)[:, None, :], 540, axis=1
    )


def line(x, y, a, b, c, w=2):
    cv.line(canvas, (round(x), round(y)), (round(a), round(b)), c, w, cv.LINE_AA)


def poly(points, color):
    cv.fillPoly(canvas, [np.int32(points)], color, cv.LINE_AA)


def disc(x, y, r, c, w=-1):
    cv.circle(canvas, (round(x), round(y)), round(r), c, w, cv.LINE_AA)


def ease(u):
    return 0.5 - 0.5 * cos(pi * min(1, max(0, u)))


def label(text, x, y):
    target = Image.fromarray(canvas)
    ImageDraw.Draw(target).text(
        (x, y),
        text,
        font=font(42),
        fill=cream,
        anchor="mm",
        stroke_width=2,
        stroke_fill=ink,
    )
    canvas[:] = np.asarray(target)


def oval(x, y, w, h, col, angle=0, thick=-1):
    cv.ellipse(
        canvas,
        (round(x), round(y)),
        (round(w), round(h)),
        angle,
        0,
        360,
        col,
        thick,
        cv.LINE_AA,
    )


def rod(x, y, a, b, w, c):
    line(x, y, a, b, c, w)
    disc(x, y, w / 2, c)
    disc(a, b, w / 2, c)


def lele(t):
    bg("1b302e", "5a4336")
    # Wooden table lines recede into the same light as the plate.
    for j in range(15):
        y = 160 + j * 54
        line(0, y, 540, y + 20, C("594e40"), 1)
    x = 270 - 31 * (1 - ease(t * 3.8))
    y = 420 + 80 * (1 - ease(t * 3.4))
    oval(x + 9, y + 20, 201, 140, C("252b2b"), -6)
    for w, h, c in [
        (199, 139, ink),
        (192, 131, cream),
        (176, 114, C("aaab8b")),
        (166, 106, C("d8cca4")),
    ]:
        oval(x, y, w, h, c, -6)
    pts = [
        (x - 165, y + 40),
        (x - 111, y - 75),
        (x + 154, y - 55),
        (x + 151, y + 41),
        (x - 119, y + 73),
    ]
    poly(pts, C("34694d"))
    for j in range(8):
        line(x - 117 - j * 4, y - 54 + j * 16, x + 142, y - 48 + j * 12, C("6d975d"), 2)
    # Body profile, fried ridges, fins and whiskers.
    for k, c in [(6, ink), (0, C("a35b2c"))]:
        poly(
            [
                (x - 121 - k, y + 5),
                (x - 101, y - 30 - k),
                (x - 58, y - 44 - k),
                (x + 11, y - 39 - k),
                (x + 70, y - 12 - k),
                (x + 99, y - 8),
                (x + 140 + k, y - 50 - k),
                (x + 130, y - 9),
                (x + 144 + k, y + 26 + k),
                (x + 95, y + 10),
                (x + 53, y + 14),
                (x - 22, y + 28 + k),
                (x - 87, y + 30 + k),
                (x - 117 - k, y + 23),
            ],
            c,
        )
    for j in range(10):
        z = x - 84 + j * 17
        q = sin(j * 0.24) * 13
        line(z, y - 23 - q, z + 10, y + 13 - q, C("d29850"), 4)
    poly([(x - 23, y + 9), (x + 28, y + 10), (x - 18, y + 50)], C("7e4228"))
    disc(x - 104, y - 7, 5, ink)
    disc(x - 105, y - 9, 2, cream)
    for k in (-1, 1):
        line(x - 115, y + 6, x - 156, y + 12 + k * 18, C("352a23"), 3)
    for j in range(10):
        disc(
            x + 93 + (j % 4) * 12,
            y + 50 + (j // 4) * 7,
            6 + (j % 2),
            rust if j % 3 else C("d6643f"),
        )
    for j in range(4):
        disc(x + 79 + j * 9, y + 54 + j % 2 * 11, 2, cream)
    # Two distinct notes arrive on the offer. Keep the value prominent and legible.
    for j in range(2):
        u = ease((t - 0.12 - j * 0.085) * 4.9)
        if u <= 0:
            continue
        bx = 201 + 190 * (1 - u) + 111 * j
        by = 224 - 83 * (1 - u) + 18 * j
        a = [
            (bx - 91, by + 10),
            (bx + 67, by - 8),
            (bx + 78, by + 47),
            (bx - 82, by + 60),
        ]
        poly([(x + 5, y + 6) for x, y in a], C("1e2931"))
        poly(a, rust if j else C("83594c"))
        poly(
            [(x + (bx - x) * 0.08, y + (by + 26 - y) * 0.10) for x, y in a],
            C("d18265") if j else C("a87958"),
        )
        disc(bx - 52, by + 29, 13, cream, 2)
        line(bx + 22, by + 28, bx + 56, by + 24, cream, 3)
    if t >= 0.43:
        label("Rp200 ribu", 267, 291)


def kick(t):
    bg("142536", "435868")
    g = canvas
    # Mat and overhead light give the moving rig a stable reference.
    for j in range(14):
        line(0, 560 + j * 34, 540, 560 + j * 34, C("536568"), 1)
    oval(244, 656, 146, 24, C("293947"))
    oval(410, 654, 71, 14, C("303d49"))
    # Two distinct effort / contact / recovery cycles.
    contacts = (0.29, 0.68)
    active = max(contacts, key=lambda c: max(0, 1 - abs(t - c) * 7))
    delta = t - active
    load = ease((delta + 0.154) * 10) - ease((delta + 0.059) * 15)
    extend = ease((delta + 0.076) * 13) * (1 - ease((delta - 0.022) * 8))
    # Accumulate damped pendulum arcs starting just after the foot arrives.
    angle = sum(
        0.165 * exp(-6 * q) * sin(21 * q) for c in contacts if (q := t - c - 0.019) > 0
    )
    pivot = (407, 203)
    sn, cs = sin(angle), cos(angle)

    def gear(x, y):
        return pivot[0] + x * cs + y * sn, pivot[1] - x * sn + y * cs

    line(280, 164, 511, 164, ink, 11)
    rod(*pivot, 407, 164, 9, gold)
    bx, by = gear(0, 209)
    for sign in (-1, 1):
        line(*pivot, *gear(sign * 33, 135), ink, 7)
    oval(bx, by, 52, 105, ink, -degrees(angle))
    oval(bx, by, 46, 99, rust, -degrees(angle))
    oval(bx + 6, by - 14, 37, 75, C("b36d54"), -degrees(angle))
    line(*gear(-33, 240), *gear(32, 240), C("d79868"), 3)
    # The support foot stays planted. The other knee bends before extension.
    x = 219 + 17 * extend - 13 * load
    y = 458 - 17 * extend + 11 * load
    rod(x, y, 181, 555, 48, ink)
    rod(181, 555, 192, 624, 38, C("1d2c3c"))
    rod(180, 627, 211, 627, 16, teal)
    shoulder = (x - 31 - 17 * extend, y - 105)
    rod(x, y, *shoulder, 68, ink)
    rod(x - 4, y - 19, shoulder[0] - 1, shoulder[1] + 5, 54, teal)
    rod(*shoulder, shoulder[0] + 53, shoulder[1] + 18, 25, C("284a50"))
    rod(
        shoulder[0] + 53,
        shoulder[1] + 18,
        shoulder[0] + 75,
        shoulder[1] - 24,
        19,
        C("daaa7d"),
    )
    disc(shoulder[0] + 76, shoulder[1] - 25, 15, gold)
    hx, hy = shoulder[0] - 10, shoulder[1] - 50
    disc(hx, hy, 30, ink)
    disc(hx + 3, hy + 2, 25, C("d0a076"))
    poly(
        [
            (hx - 28, hy + 3),
            (hx - 24, hy - 22),
            (hx + 5, hy - 26),
            (hx + 25, hy - 11),
            (hx - 3, hy - 5),
        ],
        ink,
    )
    disc(hx + 13, hy, 2, ink)
    # Horizontal reach grows from a folded knee; keep ankle contact at the front of the bag.
    kx = x + 62 + 12 * extend + 13 * load
    ky = y + 52 - 85 * extend - 53 * load
    ax = x + 37 + 77 * extend + 4 * load
    ay = y + 144 - 168 * extend - 32 * load
    rod(x, y, kx, ky, 43, ink)
    rod(kx, ky, ax, ay, 30, C("26384a"))
    rod(ax - 8, ay + 5, ax + 19, ay + 4, 18, teal)
    for c in contacts:
        q = (t - c) / 0.072
        if 0 < q < 1:
            for a in (-0.67, 0, 0.62):
                line(359, 411, 359 + 22 * q * cos(a), 411 + 32 * q * sin(a), gold, 3)


def render(path, draw, seconds):
    frames = round(seconds * 30)
    writer = cv.VideoWriter(str(path), cv.VideoWriter_fourcc(*"mp4v"), 30, (540, 960))
    if not writer.isOpened():
        raise OSError(f"Cannot write {path}")
    try:
        for j in range(frames):
            draw(j / (frames - 1))
            writer.write(np.clip(canvas * vignette + grain, 0, 255).astype(np.uint8))
    finally:
        writer.release()


def demo(folder):
    generate(folder, False)
    clips = []
    for name, draw, lines in [
        ("contact", kick, ["Latih satu tendangan.", "Samsak bergerak setelah kontak."]),
        ("purchase", lele, ["Dua lembar uang.", "Totalnya Rp200 ribu."]),
    ]:
        asset = folder / f"{name}.mp4"
        render(asset, draw, 3)
        captions = [
            dict(
                text=line,
                times=[start + i * 0.22 for i in range(len(line.split()))],
                end=end,
            )
            for line, start, end in zip(lines, [0.25, 1.85], [1.68, 3.95])
        ]
        clips.append(
            dict(
                name=name,
                source="source.mp4",
                captions=captions,
                panels=[
                    dict(
                        start=0,
                        end=1.35,
                        tiles=[[0.29, 0.50, 0.72], [0.71, 0.50, 0.72]],
                        reason="Show both sides of synthetic source",
                    )
                ],
                scenes=[
                    dict(effect="video", start=1, end=4, src=asset.name, reason=name)
                ],
            )
        )
    (folder / "plan.json").write_text(
        json.dumps(dict(watermark=None, online=False, clips=clips), indent=2),
        encoding="utf8",
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=Path)
    args = parser.parse_args()
    demo(args.folder)
