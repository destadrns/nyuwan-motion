"""Editable example. Change the choreography and artwork for the new story."""

from math import cos, sin

from PIL import ImageDraw
from scene_examples.materials import dot, stock, txt
from scene_studio import film, smooth

paper = stock([14, 31, 41], [17, 49, 57], 5)
silver = "#dbefe7"
red = "#ef673d"
teal = "#6af6ca"
cover = stock([18, 21, 23], [35, 40, 41], 8)
d = ImageDraw.Draw(cover)
for i in range(0, 1080, 7):
    d.line((i, 0, i, 1920), fill=(29, 34, 34), width=1)
for i in (42, 48, 1024, 1030):
    d.line((i, 0, i, 1920), fill="#756751", width=2)
txt(cover, 128, 768, "Internal", 177, "#f5ca86", "book", "lm")
txt(cover, 138, 930, "Hanya untuk tim.", 56, silver, "sans", "lm")


def draw(t, u):
    im = paper.copy()
    d = ImageDraw.Draw(im)
    for j in range(0, 1920, 60):
        d.line((0, j, 1080, j), fill="#41626a")
        d.line((j, 0, j, 1920), fill="#41626a")
    txt(im, 78, 330, "Catatan latihan", 89, silver, "book", "lm")
    d.line((82, 425, 980, 425), silver, 2)
    for j in range(3):
        y = 625 + j * 215
        d.arc((87, y - 98, 997, y + 95), 195, 353, fill="#9cbec4", width=3)
        for s, col in [(-1, teal), (1, "#ff9671")]:

            def route(i):
                return (
                    540 + s * (410 - i * (2.4 + j * 0.45)),
                    y + 58 * sin(0.043 * i + s + j),
                )

            stop = 2 + int(100 * smooth((t - 0.11 * j) / 1.57))
            d.line([route(i) for i in range(stop + 1)], fill=col, width=5)
            x, y0 = route(stop)
            dot(d, x, y0, 24, col)
            dot(d, x, y0, 13, "#152a37")
        f = smooth((t - 0.84 - j * 0.23) / 0.61)
        if f:
            for r in range(-74, 75, 3):
                d.line(
                    (
                        60 + 11 * sin(r),
                        y + r,
                        60 + 970 * f + 9 * cos(13 * r),
                        y + r - 21,
                    ),
                    fill="#09111a",
                    width=4,
                )
    w = round(1080 * smooth((t - 1.84) / 1.02))
    if w:
        for i in range(0, 115, 4):
            d.line(
                (w + i, 0, w + i, 1920),
                fill=(9 + i // 6, 16 + i // 5, 23 + i // 4),
                width=4,
            )
        im.paste(cover.crop((1080 - w, 0, 1080, 1920)), (0, 0))
        if w < 1080:
            d.line((w, 0, w, 1920), fill="#b19a74", width=7)
    return im


if __name__ == "__main__":
    film("veil.mp4", 4.2, draw)
