from scene_studio import smooth
from scene_examples.editorial import halo as glow
from scene_examples.materials import dot as circle
from PIL import Image, ImageDraw, ImageFilter
import numpy as np, math
from math import sin, cos, pi


def grad(a, b):
    return Image.fromarray(np.linspace(a, b, 1920).astype("uint8")[:, None, :]).resize(
        (1080, 1920)
    )


def finish(im, u):
    # A slow optical push ties the foreground shadow to the distant background.
    pad = round(24 * smooth(u))
    return im.crop((pad, 2 * pad, 1080 - pad, 1920 - 2 * pad)).resize(
        im.size, Image.Resampling.LANCZOS
    )


def morning(t, u):
    im = grad([95, 152, 167], [255, 227, 176])
    d = ImageDraw.Draw(im)
    x = 622 + 177 * u
    y = 715 - 285 * u
    glow(im, x, y, 355, (255, 225, 155, 255))
    circle(d, x, y, 111, "#fffbd4")
    for i, col in enumerate(["#a4b7a6", "#7f9e91", "#566f68"]):
        d.polygon(
            [
                (
                    x,
                    840
                    + 116 * i
                    + sin(x / 191 + i * 3 - u * 0.3) * 98
                    + sin(x / 80) * 18,
                )
                for x in range(0, 1100, 4)
            ]
            + [(1100, 1930), (0, 1930)],
            col,
        )
    im = im.filter(ImageFilter.GaussianBlur(11))
    d = ImageDraw.Draw(im)
    for x in (90, 906):
        d.rectangle((x, 0, x + 74, 1300), "#5d4037")
        d.rectangle((x, 0, x + 12, 1300), "#ffe5b3")
    d.rectangle((0, 256, 1080, 307), "#452f2e")
    d.rectangle((0, 1225, 1080, 1920), "#cd875b")
    d.rectangle((0, 1218, 1080, 1245), "#ffe6ac")
    d.polygon(
        [(660, 1239), (900, 1239), (568 - 360 * u, 1920), (-120, 1920)], "#f7c880"
    )
    d.polygon([(314, 1278), (644, 1278), (193, 1920), (0, 1920), (0, 1600)], "#764739")
    d.rounded_rectangle((307, 651, 648, 1285), 57, "#2a1c27", "#ffdb97", 6)
    d.rounded_rectangle((320, 660, 638, 1274), 51, "#362b33", "#191925", 6)
    d.rounded_rectangle((341, 684, 489, 828), 38, "#171620")
    for x, y in [(383, 727), (445, 782), (383, 786)]:
        for r, c in [(30, "#998178"), (26, "#101223"), (15, "#233447"), (9, "#091221")]:
            circle(d, x, y, r, c)
        circle(d, x - 7, y - 7, 4, "#94d3df")
    circle(d, 450, 723, 14, "#ffeacc")
    for j, (xx, yy) in enumerate(
        [
            (16, 794),
            (107, 732),
            (241, 865),
            (163, 891),
            (-48, 900),
            (249, 1004),
            (73, 976),
        ]
    ):
        xx += 6 * sin(t + j)
        base = 78 + 9 * j
        d.line((base, 1180, xx, yy), "#324541", 6)
        leaf = Image.new("RGBA", (196, 250))
        ld = ImageDraw.Draw(leaf)
        for side, color in [(1, "#507354"), (-1, "#2e5746")]:
            ld.polygon(
                [
                    (96 + side * 49 * sin(pi * i / 49) ** 0.8, 24 + 4 * i)
                    for i in range(50)
                ],
                color,
            )
        ld.line((96, 59, 96, 221), "#96a765", 3)
        leaf = leaf.rotate(
            -math.degrees(math.atan2(xx - base, 1070 - yy)) * 1.65,
            resample=Image.Resampling.BICUBIC,
        )
        im.paste(leaf, (int(xx - 96), yy - 124), leaf)
    d.rounded_rectangle((-51, 1101, 196, 1292), 34, "#b75b38")
    glow(im, 681 + 150 * u, 624 - 130 * u, 194, (255, 193, 83, 185))
    for j in range(20):
        circle(
            d,
            (j * 139 + 30 * t) % 1080,
            600 + (j * 179 - 35 * t) % 800,
            2 + j % 3,
            "#ffe3ac",
        )
    return finish(im, u)


def road(t, u):
    im = grad([77, 147, 176], [255, 229, 161])
    d = ImageDraw.Draw(im)
    circle(d, 799 - 28 * u, 489, 142, "#ffedb4")
    for i, col in enumerate(["#94afb0", "#719693", "#446f69", "#234d47"]):
        d.polygon(
            [
                (
                    x,
                    665
                    + 112 * i
                    + sin(x / 198 + i * 2 + u * (0.23 + i * 0.5)) * 121
                    + sin(x / 56 + u * i) * 14,
                )
                for x in range(0, 1100, 4)
            ]
            + [(1100, 1930), (0, 1930)],
            col,
        )
    for j in range(8):
        x = (j * 279 - 570 * t) % 1920 - 150
        y = 963 + 58 * sin(j * 3)
        d.rectangle((x - 8, y - 155, x + 8, 1240), "#383d38")
        for l in range(3):
            d.polygon(
                [
                    (x, y - 331 + 72 * l),
                    (x - 81, y - 129 + 72 * l),
                    (x + 81, y - 129 + 72 * l),
                ],
                ["#285451", "#224746", "#193c39"][l],
            )

    def h(x):
        s = x + 710 * t
        return (
            1190
            + 18 * sin(s / 119)
            + 11 * sin(s / 52)
            - 62 * math.exp(-(((s - 1830) / 92) ** 2))
            - 49 * math.exp(-(((s - 2570) / 106) ** 2))
        )

    for offset, col in [
        (0, "#efc07e"),
        (19, "#b17650"),
        (95, "#583e36"),
        (231, "#322f32"),
    ]:
        d.polygon(
            [(x, h(x) + offset) for x in range(0, 1090, 3)] + [(1090, 1920), (0, 1920)],
            col,
        )
    for j in range(70):
        x = (j * 137 - t * 710) % 1210 - 65
        y = h(x) + 31 + 43 * sin(j) ** 2
        d.ellipse((x, y, x + 12 + j % 30, y + 8), "#855344")
    x = int(436 + 204 * smooth(u))
    a, b = h(x - 192) - 76, h(x + 192) - 76
    y = int((a + b) / 2 + 6 * sin(t * 11))
    angle = -math.degrees(math.atan2(b - a, 384))
    car = Image.new("RGBA", (740, 500))
    q = ImageDraw.Draw(car)
    q.rounded_rectangle((57, 161, 684, 347), 43, "#a53e2a")
    q.polygon(
        [
            (63, 211),
            (107, 66),
            (142, 54),
            (440, 54),
            (552, 177),
            (659, 186),
            (680, 222),
            (680, 294),
            (65, 294),
        ],
        "#ee803d",
    )
    q.polygon([(107, 70), (135, 50), (452, 50), (492, 94), (99, 94)], "#ffde91")
    for poly in [
        [(115, 103), (239, 103), (239, 190), (95, 190)],
        [(252, 103), (359, 103), (359, 190), (252, 190)],
        [(373, 103), (456, 103), (535, 190), (373, 190)],
    ]:
        q.polygon(poly, "#182e3d")
    q.line((379, 111, 451, 111, 513, 181), "#68949e", 8)
    for i in (244, 365, 502):
        q.line((i, 195, i, 313), "#ac4a32", 3)
        q.rounded_rectangle((i + 7, 215, i + 42, 222), 3, "#4a3530")
    q.rectangle((56, 231, 89, 269), "#bc251e")
    q.rectangle((635, 218, 682, 254), "#ffeda0")
    q.rounded_rectangle((39, 313, 699, 351), 12, "#242731")
    for i in (178, 562):
        circle(q, i, 348, 92, "#191d24")
    car = car.rotate(angle, center=(370, 348), resample=Image.Resampling.BICUBIC)
    im.paste(car, (x - 370, y - 348), car)
    for xx, yy in [(x - 192, a), (x + 192, b)]:
        for r, col in [
            (76, "#141c25"),
            (62, "#30353b"),
            (47, "#c4b396"),
            (35, "#484852"),
            (15, "#e6debf"),
        ]:
            circle(d, xx, yy, r, col)
        for i in range(5):
            r = (t * 710 + x - 436) / 76 + 2 * pi * i / 5
            d.line((xx, yy, xx + 42 * cos(r), yy + 42 * sin(r)), "#d7c8ac", 10)
    for i in range(15):
        v = (t * 1.7 + i * 0.131) % 1
        circle(
            d,
            x - 240 - v * 358,
            a + 48 - v * (88 + 45 * sin(i)),
            (1 - v) * 19,
            "#dca26c",
        )
    return finish(im, u)
