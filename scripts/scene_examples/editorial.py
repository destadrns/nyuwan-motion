"""Original editorial studies. Call from scene_studio.film with a dialogue-specific cue.
Coordinates are 1080 x 1920, leaving the lower third for live captions.
"""

from functools import lru_cache
from math import cos, sin, pi
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scene_examples.materials import stock, dot, txt
from scene_studio import smooth, font
from scene_examples.optics import clock as dial, rim, halo


@lru_cache(maxsize=5)
def paper(base, light):
    return stock(base, light, 3)


def trace(draw, points, u, color, width):
    n = int((len(points) - 1) * max(0, min(1, u)))
    if n:
        draw.line(points[: n + 1], color, width, joint="curve")
    return points[n]


def divergence(t, u, *, turn=0.42, word):
    """Two coincident signals separate on the spoken correction. No numerical scale."""
    im = paper((10, 14, 24), (24, 38, 47)).copy()
    d = ImageDraw.Draw(im)
    reveal = smooth((u - turn) / 0.23)
    for j in range(13):
        y = 370 + j * 92
        for x in range(34, 1080, 46):
            dot(d, x, y, 1, "#65717b")
    for sign, c in [(-1, "#ffd49a"), (1, "#77d8d0")]:
        wave = []
        for x in range(-20, 1110, 3):
            z = (x - 248) / 570
            y = (
                796
                + sign * (44 + 145 * reveal) * smooth(z * 1.85)
                + 17 * sin(x / 110 - 4 * u)
            )
            wave.append((x, y))
        end = 0.94 * smooth(u / 0.72)
        x, y = trace(d, wave, end, c, 5)
        halo(im, x, y, 66, (*bytes.fromhex(c[1:]), 155))
        dot(d, x, y, 12, c)
    if reveal > 0.002:
        label = Image.new("RGBA", (820, 240))
        txt(label, 410, 118, word, 145, "#fff1d5", "book")
        w = int(820 * reveal)
        seg = label.crop((0, 0, w, 240))
        im.paste(seg, (244, 667 + int(20 * (1 - reveal))), seg)
    return im


def branches(t, u, *, origin, left, right, second=0.56):
    """Two replies traced at separate cues. Labels are editorial, never transcript screenshots."""
    im = paper((207, 196, 167), (43, 46, 49)).copy()
    d = ImageDraw.Draw(im)
    ink = "#28353a"
    for i in range(0, 1080, 18):
        d.line((i, 800, i + 3, 800), "#928c7b", 2)
    txt(im, 540, 539, origin, 78, ink, "book")
    dot(d, 540, 635, 10, ink)
    for j, (name, c) in enumerate(((left, "#255360"), (right, "#a34029"))):
        k = smooth((u - (0.06 if not j else second)) / 0.255)
        if not k:
            continue
        path = [
            (540 + (2 * j - 1) * 250 * smooth(v / 100), 635 + 310 * v / 100)
            for v in range(101)
        ]
        x, y = trace(d, path, k, c, 7)
        dot(d, x, y, 13, c)
        if k > 0.75:
            txt(im, x, 1020 + int((1 - k) * 72), name, 56, c)
    return im


def aperture(t, u, *, phrase):
    """The negative space in a real rotating iris reveals the spoken phrase."""
    im = paper((11, 15, 20), (29, 35, 40)).copy()
    x, y = 540, 795
    d = ImageDraw.Draw(im)
    open_ = smooth((u - 0.04) / 0.36) - 0.23 * smooth((u - 0.8) / 0.22)
    radius = 40 + 349 * open_
    halo(im, 502, 739, 312, (231, 163, 98, 144))
    opacity = smooth((open_ - 0.83) / 0.17) * (1 - smooth((u - 0.54) / 0.07))
    if opacity:
        ImageDraw.Draw(im, "RGBA").text(
            (540, 783),
            phrase,
            font=font(78, "book"),
            anchor="mm",
            fill=(255, 244, 226, round(255 * opacity)),
        )
    # A shared edge at each radius keeps adjacent blades closed throughout.
    for j in range(10):
        points = []
        for edge in (j, j + 1):
            curve = []
            for i in range(61):
                v = i / 60
                a = edge * pi / 5 + 0.58 * v + 0.51 * open_
                r = radius + (1250 - radius) * v
                curve.append((x + r * cos(a), y + r * sin(a)))
            points += curve if edge == j else curve[::-1]
        shade = 0.72 + 0.28 * cos(j * pi / 5 + 0.51 * open_ + 2.2)
        d.polygon(points, tuple(round(v * shade) for v in (46, 58, 70)))
        d.line([(px + 3, py + 5) for px, py in points[:61]], "#0c1723", 7)
        d.line(points[:61], "#526069", 3)
    rim(im, x, y, 521)
    for r in [598, 622, 735]:
        d.ellipse(
            (x - r, y - r, x + r, y + r), outline="#111c27", width=12 if r == 598 else 4
        )
    for i in range(180):
        a = i * pi / 90 + 0.12 * open_
        r = 557 if i % 5 else 536
        d.line(
            (x + r * cos(a), y + r * sin(a), x + 577 * cos(a), y + 577 * sin(a)),
            "#b89d79",
            3,
        )
    return im


@lru_cache(1)
def fabric():
    """Static twill in garment coordinates. Patterns stay fixed during the reveal."""
    y, x = np.ogrid[0:1220, 0:1080]
    warp = 0.08 * np.sin((x + y) * 1.12) + 0.04 * np.sin((x - y) * 1.67)
    dist = np.abs(x - 540)
    fold = 0.17 * np.cos((dist - 0.13 * y) / 38) + 0.10 * np.cos((dist + 0.06 * y) / 18)
    return (1.02 + warp + fold + (540 - x) / 3400).astype("f")


def tailoring(t, u):
    """Pattern paper, chalk construction and a moving seam on an original jacket."""
    im = paper((202, 184, 151), (49, 48, 43)).copy()
    d = ImageDraw.Draw(im)
    for x in range(-40, 1120, 54):
        d.line((x, 0, x, 1920), "#c7baa2", 1)
    for y in range(0, 1920, 54):
        d.line((0, y, 1080, y), "#c7baa2", 1)
    for y in (488, 740, 1037):
        d.line((60, y, 1020, y), "#92765f", 2)
        for x in (127, 953):
            d.line((x - 8, y + 8, x + 8, y - 8), "#684b40", 3)
    reveal = smooth((u - 0.12) / 0.57)
    d.arc((451, 255, 629, 427), 160, 447, "#5a3928", 10)
    d.line((540, 425, 540, 476), "#5a3928", 9)
    for sign in (-1, 1):

        def shape(points):
            return [(540 + sign * x, y) for x, y in points]

        body = shape(
            [
                (0, 462),
                (109, 429),
                (320, 523),
                (448, 1113),
                (322, 1132),
                (248, 787),
                (285, 1195),
                (42, 1195),
                (0, 1142),
            ]
        )
        d.line(body + [body[0]], "#66483d", 4)
        cloth = Image.new("RGBA", im.size)
        q = ImageDraw.Draw(cloth)
        q.polygon(body, "#693036" if sign == 1 else "#843d41")
        q.polygon(shape([(320, 523), (248, 787), (322, 1132), (327, 778)]), "#522430")
        q.polygon(shape([(0, 462), (110, 429), (0, 893)]), "#f9e4bd")
        q.polygon(
            shape([(110, 429), (183, 544), (116, 565), (186, 606), (0, 893)]), "#aa5450"
        )
        q.line(shape([(244, 978), (81, 989)]), "#411e2a", 15)
        q.line(shape([(240, 967), (84, 978)]), "#b77966", 3)
        q.line(shape([(179, 545), (112, 566), (180, 608), (0, 893)]), "#d7796b", 3)
        cut = int(417 + 803 * reveal)
        left = 540 if sign > 0 else 90
        box = (left, 420, left + 450, max(421, cut))
        panel = np.array(cloth.crop(box))
        light = fabric()[420 : box[3], left : left + 450, None]
        panel[:, :, :3] = np.minimum(panel[:, :, :3] * light, 255)
        panel = Image.fromarray(panel)
        shade = (
            panel.getchannel("A")
            .filter(ImageFilter.GaussianBlur(12))
            .point(lambda x: x * 0.34)
        )
        im.paste("#361d1a", (left + 7, 435, left + 457, box[3] + 15), shade)
        im.paste(panel, box, panel)
        path = shape([(110 - 105 * v / 100, 438 + 445 * v / 100) for v in range(101)])
        for j in range(0, int(98 * smooth((u - 0.29) / 0.44)), 4):
            d.line(path[j : j + 3], "#f0b48f", 3)
    for j in range(3):
        k = smooth((u - 0.60 - 0.067 * j) / 0.12)
        if k:
            dot(d, 540, 909 + j * 84, k * 19, "#43232a")
            dot(d, 540, 904 + j * 84, k * 16, "#d5a96e")
    if 0 < reveal < 1:
        d.line((167, cut, 933, cut), "#fff0ca", 3)
    return im


@lru_cache(1)
def terrain():
    """Schematic shaded relief. No invented physical route or destination."""
    y, x = np.ogrid[-1:1:2016j, -1:1:1176j]
    h = (
        np.sin(7 * y + 2 * np.cos(3 * x))
        + np.cos(5 * x - 3 * y)
        + 0.35 * np.cos(11 * x + 6 * y)
    )
    for n in (15, 29, 51):
        h += 1.3 / n * np.sin(n * x + 1.5 * np.sin(n * y * 0.43))
    dy, dx = np.gradient(h)
    contours = np.exp(-(((h * 6 - np.round(h * 6)) / 0.08) ** 2))
    v = np.clip(0.41 + 21 * dy + 13 * dx + 0.24 * contours, 0, 1)
    return Image.fromarray(
        (np.array([8, 22, 30]) + v[:, :, None] * [42, 85, 79]).astype("uint8")
    )


def commute(t, u, *, origin):
    """A return journey. An open destination avoids inventing a geographic endpoint."""
    dx = round(88 * smooth(u))
    dy = round(76 * (1 - smooth(u)))
    im = terrain().crop((dx, dy, dx + 1080, dy + 1920))
    d = ImageDraw.Draw(im)
    path = [
        (228 - dx + 810 * v / 100, 964 - dy - 294 * v / 100 + 98 * sin(v * pi / 49))
        for v in range(101)
    ]
    txt(im, 306 - dx, 862 - dy, origin, 63, "#fff2d1", "book")
    for j in range(0, 100, 3):
        d.line(path[j : j + 2], "#bfcbbc", 4)
    k = smooth(u / 0.51) - smooth((u - 0.53) / 0.41)
    x, y = trace(d, path, k, "#fdb059", 10)
    dot(d, *path[0], 17, "#fff2d1")
    halo(im, x, y, 93, (255, 182, 90, 169))
    dot(d, x, y, 22, "#fbbb69")
    dot(d, x, y, 12, "#fff5d7")
    return im
