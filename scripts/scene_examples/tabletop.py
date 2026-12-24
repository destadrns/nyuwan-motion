"""Procedural illustration kit. Shared paths, contact shadows, ink, paper and metal."""

from functools import lru_cache
from math import pi, sin, cos
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
import cv2 as cv
from scene_studio import ROOT, font, smooth, film


@lru_cache(4)
def plate(n):
    with Image.open(
        ROOT / "public/assets/editorial/desk-food-study-terminal.png"
    ) as atlas:
        w, h = atlas.width // 2, atlas.height // 2
        x, y = n % 2 * w, n // 2 * h
        return (
            atlas.crop((x + 3, y + 3, x + w - 3, y + h - 3))
            .convert("RGB")
            .resize((1080, 1080), Image.Resampling.LANCZOS)
        )


@lru_cache(8)
def setpiece(n):
    if n == 4:
        y, x = np.mgrid[:1920, :1080].astype("f")
        a = np.exp(-((x - 420) ** 2 + (y - 815) ** 2) / 480000)
        return Image.fromarray(np.uint8([13, 9, 35] + a[:, :, None] * [31, 30, 57]))
    p = plate(n)
    img = p.resize((1080, 1920)).filter(ImageFilter.GaussianBlur(42))
    img.paste(
        p,
        (0, 230),
        Image.fromarray(
            np.uint8(
                np.clip(np.minimum(np.arange(1080), 1079 - np.arange(1080)) / 115, 0, 1)
                * 255
            )[:, None].repeat(1080, 1)
        ),
    )
    shade = np.clip((np.arange(1920) - 1050) / 450, 0, 0.86) + np.clip(
        (300 - np.arange(1920)) / 530, 0, 0.55
    )
    return Image.fromarray(np.uint8(np.array(img) * (1 - shade[:, None, None])))


def place(frame, obj, x, y, angle=0, depth=15):
    if angle:
        obj = obj.rotate(angle, Image.Resampling.BICUBIC, expand=True)
    pos = (round(x - obj.width / 2), round(y - obj.height / 2))
    alpha = obj.getchannel("A")
    if depth:
        mask = Image.new("L", (obj.width + 100, obj.height + 100))
        mask.paste(alpha, (50, 50))
        frame.paste(
            (9, 6, 10),
            (
                pos[0] - 50 + int(depth * 0.45),
                pos[1] - 50 + int(depth),
                pos[0] + obj.width + 50 + int(depth * 0.45),
                pos[1] + obj.height + 50 + int(depth),
            ),
            mask.filter(ImageFilter.GaussianBlur(depth * 0.75)).point(
                lambda v: v * 0.56
            ),
        )
    frame.paste(obj, pos, alpha)


def words(draw, x, y, s, size, ink, face="book"):
    draw.text((x, y), s, ink, font=font(size, face), anchor="mm")


def curve(p, q, r, n=90):
    return [
        tuple(
            (1 - u) ** 2 * np.array(p)
            + 2 * u * (1 - u) * np.array(q)
            + u * u * np.array(r)
        )
        for u in np.linspace(0, 1, n)
    ]


def trail(d, path, t, color, width):
    i = round(smooth(t) * (len(path) - 1))
    if i:
        d.line(path[: i + 1], fill=color, width=width, joint="curve")
    return path[i]


def orbit(d, x, y, r, color, w=4):
    d.ellipse((x - r, y - r, x + r, y + r), outline=color, width=w)


@lru_cache(1)
def paper():
    a = np.random.default_rng(11).normal(0, 3, (710, 695, 1))
    im = Image.fromarray(np.uint8(np.clip(a + [250, 240, 214], 0, 255))).convert("RGBA")
    d = ImageDraw.Draw(im)
    for y in range(65, 700, 37):
        d.line((0, y, 695, y), "#d3d6c4", 1)
    d.line((58, 0, 58, 710), "#d6a588", 2)
    for y in range(28, 700, 48):
        d.ellipse((12, y, 33, y + 20), fill=(0, 0, 0, 0))
    return im


def choices(t, u):
    im = setpiece(0).copy()
    p = paper().copy()
    d = ImageDraw.Draw(p)
    ink = "#123b40"
    # A freehand diagnostic tree on ruled paper. No invented prescriptions.
    words(d, 355, 124, "Alternatif", 72, ink)
    trail(d, curve((185, 178), (335, 165), (528, 181)), (u - 0.14) * 7, "#cb6946", 6)
    for j, x in enumerate((150, 353, 552)):
        z = (u - 0.23 - j * 0.112) * 4.8
        path = curve((353, 219), (350, 320), (x, 355)) + curve(
            (x, 355), (x - 14, 392), (x, 435)
        )
        trail(d, path, z, ink, 6)
        if z > 0.9:
            points = [
                (x + 57 * cos(v) + 3 * sin(v * 3), 517 + 57 * sin(v))
                for v in np.linspace(-1.6, 5, 85)
            ]
            trail(d, points, (z - 0.9) * 2, ink, 5)
            words(d, x, 516, "ABC"[j], 51, ink)
    if u > 0.64:
        trail(
            d,
            [
                (352 + 85 * cos(v), 521 + 76 * sin(v) + v)
                for v in np.linspace(0.2, 7.5, 105)
            ],
            (u - 0.64) * 5,
            "#d04b31",
            10,
        )
    place(im, p, 539, 790 + 420 * (1 - smooth(u * 6)), -6 + 5 * smooth(u * 3), 17)
    return im


def fork(t, u):
    im = setpiece(1).copy()
    d = ImageDraw.Draw(im, "RGBA")
    for j in range(9):
        pts = [
            (
                400 + j * 38 + 20 * sin(8 * a + j + t * 2.4),
                720 - a * 310 - 33 * sin(t * 2 + j),
            )
            for a in np.linspace(0, 1, 50)
        ]
        d.line(pts, (255, 250, 216, 36), 5)
    obj = Image.new("RGBA", (320, 1200))
    d = ImageDraw.Draw(obj)
    for j in range(4):
        x = 116 + 29 * j
        d.polygon(
            [(x, 130), (x + 11, 277), (x + 12, 310), (x - 5, 310)], fill="#d6dcdc"
        )
        d.line((x + 1, 153, x + 7, 290), "#fff9e1", 3)
    for j in range(120):
        c = int(117 + 85 * sin(j * 0.05) ** 2 + 38 * sin(j * 0.089) ** 8)
        d.line((102 + j, 290, 142 + j * 0.32, 429), (c, c + 3, c + 3), 2)
    for j in range(48):
        c = int(96 + 142 * sin(j * 0.083 + 0.7) ** 2)
        d.line((136 + j, 421, 126 + j * 1.42, 1198), (c, c + 6, c + 8), 2)
    for j in range(12):
        yy = 173 + j * 10
        pts = curve((67, yy), (145, yy + 54 + 8 * sin(t * 3 + j)), (244, yy - 8))
        d.line(pts, "#934620", 15)
        d.line(pts, "#f4b44a", 10)
        d.line(pts, "#ffe09c", 3)
    k = smooth(u * 2.2)
    z = smooth((u - 0.48) * 2.1)
    for j in range(3):
        pts = [
            (115 + j * 19 + sin(a * 8 + j + t * 5) * 28, 248 + a * (78 + 160 * k))
            for a in np.linspace(0, 1, 72)
        ]
        d.line(pts, "#bb5c18", 12)
        d.line(pts, "#ffd57a", 8)
    angle = 38 + 19 * k - 42 * z
    place(
        im,
        obj,
        734 - 90 * k + 820 * z,
        1180 - 182 * k - 400 * z,
        angle,
        19 + int(23 * k),
    )
    return im


def mutual(t, u, left="A", right="B"):
    im = setpiece(4).copy()
    d = ImageDraw.Draw(im, "RGBA")
    for j in range(90):
        x, y = (j * 281 % 1080), (j * 137 + 25 * sin(t + j)) % 1920
        d.ellipse((x, y, x + 3, y + 3), (222, 216, 252, 100))
    for j in range(2):
        x, y, c, name = [
            (320, 680, (255, 161, 76), left),
            (772, 940, (79, 227, 216), right),
        ][j]
        for r in range(176, 100, -3):
            orbit(d, x, y, r, (*c, round(17 * (1 - (r - 100) / 76))), 6)
        for r in range(101, 0, -1):
            f = 0.43 + 0.55 * (1 - r / 101)
            d.ellipse((x - r, y - r, x + r, y + r), tuple(int(v * f) for v in c))
        orbit(d, x, y, 103, (*c, 240), 5)
        words(d, x, y, name.strip().split()[-1][0].upper(), 98, "#fff6de", "display")
        words(d, x, y + 164, name, 49, "#f6efff", "sans")
        a, b, q = [
            ((413, 625), (862, 817), (736, 398)),
            ((663, 981), (209, 798), (360, 1180)),
        ][j]
        path = curve(a, q, b, 160)
        k = (t - 0.12 - 1.22 * j) / 1.16
        if k <= 0:
            continue
        for width, opacity in [(27, 18), (14, 45), (6, 236)]:
            x1, y1 = trail(d, path, k, (*c, opacity), width)
        i = round(159 * smooth(k))
        dx, dy = np.subtract(path[min(i + 1, 159)], path[max(i - 1, 0)])
        theta = np.arctan2(dy, dx)

        def pt(a, b):
            return x1 + a * cos(theta) - b * sin(theta), y1 + a * sin(theta) + b * cos(
                theta
            )

        d.polygon([pt(31, 0), pt(-25, -23), pt(-10, 0), pt(-25, 23)], fill=c)
        d.polygon([pt(31, 0), pt(-25, -23), pt(-10, 0)], fill="#fffcf7")
    return im


def thesis(t, u, subject=""):
    im = setpiece(2).copy()
    obj = Image.new("RGBA", (860, 950))
    d = ImageDraw.Draw(obj)
    for j in range(20):
        d.rounded_rectangle(
            (96, 62 + j, 791, 904 + j), 16, fill="#b29a6d" if j % 2 else "#fff6ce"
        )
    d.rounded_rectangle((79, 57, 791, 901), 14, fill="#132c37")
    for j in range(87, 784, 4):
        d.line((j, 72, j, 890), "#19343e", 1)
    for j in range(51):
        v = 27 + int(25 * sin(j / 14) ** 2)
        d.line((87 + j, 65, 87 + j, 896), (v, v + 20, v + 28), 2)
    gold = "#efce80"
    d.rectangle((165, 102, 750, 856), outline=gold, width=3)
    d.rectangle((175, 112, 740, 846), outline="#aa8653", width=1)
    for i in range(24):
        a = pi * i / 12
        d.line(
            (
                456 + 47 * cos(a),
                280 + 47 * sin(a),
                456 + 83 * cos(a),
                280 + 83 * sin(a),
            ),
            gold,
            4,
        )
    d.arc((424, 243, 488, 293), 0, 180, gold, 5)
    d.line((456, 248, 456, 310), gold, 5)
    d.line((442, 310, 470, 310), gold, 4)
    words(d, 456, 475, "SKRIPSI", 104, gold)
    words(d, 456, 612, subject, 38, gold, "sans")
    k = smooth((u - 0.37) * 2.55)
    if k:
        # Curved front edge, the cover folds toward its binding.
        sheet = paper().resize((680, 838)).copy()
        s = ImageDraw.Draw(sheet)
        words(s, 358, 274, "Judul", 64, "#47382d")
        words(s, 357, 465, "?", 196, "#9c392e", "book")
        stop = int(680 * k)
        obj.paste(sheet.crop((680 - stop, 0, 680, 838)), (790 - stop, 59))
        edge = 790 - stop
        for j in range(42):
            v = round(130 + 103 * sin(j * pi / 43))
            d.line(
                (
                    edge - j,
                    60 + int((j - 22) ** 2 * 0.02),
                    edge - j,
                    898 - int((j - 22) ** 2 * 0.02),
                ),
                (v, v - 13, v - 39),
                1,
            )
    place(im, obj, 529, 755 + 48 * (1 - smooth(u * 3)), 8 - 6 * smooth(u), 22)
    return im


def terminal(t, u, sign=""):
    im = setpiece(3).copy()
    d = ImageDraw.Draw(im, "RGBA")
    d.polygon([(0, 1170), (1080, 744), (1080, 1920), (0, 1920)], fill="#172128")
    for i in range(-3, 14):
        x = 125 * i - (u * 750) % 125
        y = 1248 - 0.398 * x
        d.polygon(
            [(x, y), (x + 125, y), (x + 125, y + 130), (x, y + 130)], fill="#485358"
        )
        for k in range(4, 125, 7):
            d.line((x + k, y + 3, x + k, y + 105), "#1d252f", 3)
        d.line((x, y, x + 125, y), "#f6bb39", 7)
    for j in range(6):
        # Backlit portrait advertising lightboxes, with a diagonal rail in front.
        x = 532 + j * 448 - t * 520
        if x > 1320 or x < -240:
            continue
        y = 819 - x * 0.353
        d.line((x, y + 122, x, y + 475), "#3e474f", 23)
        for w, c in [(0, "#283236"), (6, "#a8b8b7"), (11, "#142133"), (21, "#006c73")]:
            d.rectangle((x - 171 + w, y - 211 + w, x + 171 - w, y + 211 - w), fill=c)
        for i in range(15):
            d.arc(
                (x - 163 + i * 7, y - 144, x + 100 + i * 4, y + 145),
                110,
                277,
                (80, 216, 194, 90),
                4,
            )
        words(d, x + 13, y - 34, sign, 85, "#fff1cf", "display")
        d.line((x - 82, y + 41, x + 104, y + 41), "#ff9935", 9)
        d.polygon(
            [
                (x - 142, y - 185),
                (x - 32, y - 185),
                (x + 126, y + 184),
                (x + 65, y + 184),
            ],
            (255, 255, 255, 28),
        )
    for w, c in [(80, "#14242a"), (66, "#86999c"), (58, "#283b46"), (35, "#17202a")]:
        d.line((0, 1083, 1080, 658), c, w)
    d.line((0, 1069, 1080, 644), "#e1e6df", 5)
    return im


PAINTERS = {
    "ink-tree": choices,
    "fork": fork,
    "mutual": mutual,
    "binding": thesis,
    "terminal": terminal,
}
if __name__ == "__main__":
    import sys
    from pathlib import Path

    out = Path(sys.argv[1])
    out.mkdir(exist_ok=True, parents=True)
    for (key, fn), dur in zip(PAINTERS.items(), [4.1, 3.5, 3.7, 3.4, 4.3]):
        film(out / (key + ".mp4"), dur, fn)
