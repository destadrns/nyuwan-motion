"""RRQ motion studies. Render a single isolated scene from a new working directory."""

import argparse
from functools import lru_cache
from math import cos, sin
from pathlib import Path
from tempfile import TemporaryDirectory

import cv2 as cv
import numpy as np
from PIL import Image
from PIL import ImageDraw as D
from scene_examples.materials import X as x
from scene_examples.materials import Y as y
from scene_examples.materials import txt
from scene_studio import film, smooth


def tx(im, x, y, s, z, col, b=True):
    txt(im, x, y, s, z, col, "display" if b else "sans")


@lru_cache(maxsize=3)
def bg(c, a):
    noise = np.random.default_rng(321).normal(0, 3.5, y.shape).astype("f")
    glow = np.exp(-(((x - 422) / 616) ** 2) - ((y - 865) / 800) ** 2)
    return Image.fromarray(
        np.clip(
            np.stack([k + g * glow + noise for k, g in zip(c, a)], 2), 0, 255
        ).astype("uint8")
    )


gold = "#ffcd71"
white = "#fff4d7"
ink = "#1b1e20"
mint = "#8aefe5"


def rumor(t, pen=None):
    im = bg((227, 209, 177), (27, 33, 37)).copy()
    dr = D.Draw(im)
    for j in range(6):
        f = smooth((t - 0.09 * j) / 0.46)
        ty = 298 + j * 210 - round(90 * t)
        tx(
            im,
            540 + (1 - f) * 1250 * (-1) ** j,
            ty,
            "KIBOY KE RRQ?",
            149,
            ink if j == 2 else "#b0a086",
        )
        dr.line((54, ty + 100, 1026, ty + 100), fill="#aa9571", width=2)
    sheet = Image.new("RGBA", (760, 199))
    tx(sheet, 380, 101, "R U M O R", 135, "#ac3120")
    D.Draw(sheet).rectangle((12, 10, 748, 190), outline="#ac3120", width=8)
    sheet = sheet.rotate(9, expand=True, resample=Image.Resampling.BICUBIC)
    f = smooth((t - 0.55) / 0.32)
    if f:
        sheet = sheet.resize(
            (
                int(sheet.width * (1.28 - 0.28 * f)),
                int(sheet.height * (1.28 - 0.28 * f)),
            )
        )
        sheet.putalpha(sheet.getchannel("A").point(lambda p: p * f))
        im.paste(sheet, (540 - sheet.width // 2, 945 - sheet.height // 2), sheet)
    if pen is not None:
        off = round(2180 * (1 - smooth((t - 1.28) / 0.68)))
        if off < 1920:
            im.paste(pen, (0, off))
            if t > 1.93:
                d = D.Draw(im, "RGBA")
                f = smooth((t - 1.93) / 0.36)
                for q in range(490):
                    d.line(
                        (0, q, 1080, q),
                        fill=(12, 9, 7, int(f * 200 * (1 - smooth((q - 200) / 290)))),
                    )
                tx(
                    im,
                    540,
                    210 + 40 * (1 - f),
                    "BELUM DITEKEN",
                    99,
                    (255, 244, 215, round(f * 255)),
                )
    return im


def field(t, u):
    im = bg((3, 13, 24), (11, 51, 56)).copy()
    dr = D.Draw(im, "RGBA")
    for q in range(-1000, 2100, 55):
        for sign in (-1, 1):
            dr.line((q, 0, q + sign * 1920, 1920), fill=(112, 200, 190, 28), width=2)
    tx(im, 540, 289, "L A T I H A N   T I M", 38, mint, False)
    tx(im, 540, 449, "SCRIM", 231, white)
    a = 334 + round(41 * smooth(t / 3))
    b = 955

    def point(x, y):
        return (round(540 + (x - y) * a), round(b + (x + y) * a))

    def line(coords, c, w):
        dr.line([point(x, y) for x, y in coords], fill=c, width=w, joint="curve")

    for r in [1, 0.91]:
        line([(-r, 0), (0, -r), (r, 0), (0, r), (-r, 0)], (100, 215, 220, 165), 4)
    line([(-0.97, 0), (0.97, 0)], (145, 241, 245, 140), 12)
    line([(0, -0.97), (0, 0.97)], (245, 235, 215, 115), 4)
    for side, col in [(1, mint), (-1, gold)]:
        for j in range(-2, 3):

            def pt(u):
                return point(
                    side * (0.79 - 0.52 * u - 0.09 * cos(j)),
                    side * (j * 0.06 + sin(u * 1.7) * j * 0.14),
                )

            u = smooth(t / (1.4 + 0.18 * j))
            dr.line([pt(u * m / 32) for m in range(33)], fill=col, width=4)
            X, Y = pt(u)
            dr.ellipse(
                (X - 20, Y - 20, X + 20, Y + 20), fill="#102533", outline=col, width=3
            )
            dr.ellipse((X - 11, Y - 11, X + 11, Y + 11), fill=col)
    for j in range(6):
        f = smooth((t - 1.15 - j * 0.095) / 0.51)
        if not f:
            continue
        w = round(1010 * f)
        x = 35 if not j % 2 else 1045 - w
        y = 582 + j * 126
        for m in range(0, 152, 3):
            s = 9 * sin(m * 87 + j) + 6 * sin(m * 3)
            dr.line(
                (x + s, y + m + 22, x + w - s, y + m - 20),
                fill=(3, 10, 17, 244 if 5 < m < 144 else 110),
                width=4,
            )
    f = smooth((t - 1.96) / 0.45)
    if f:
        tx(im, 540, 929 + 42 * (1 - f), "RAHASIA", int(166 * f) + 1, mint)
    return im


def duo(t, u):
    im = bg((8, 9, 23), (30, 24, 41)).copy()
    dr = D.Draw(im, "RGBA")
    for j in range(64, 1080, 56):
        for l in range(265, 1600, 56):
            dr.point((j, l), fill=(255, 248, 230, 155))
    f = smooth((t - 1.62) / 1.5)
    tx(im, 540, 262, "K E C O C O K A N", 37, gold, False)
    tx(im, 540, 394, "DI SCRIM", 174, white)
    for s, color in [(-1, "#96d7ff"), (1, gold)]:

        def wave(k):
            phase = t * 3.4 - k * 0.019
            return (
                k,
                round(
                    866
                    + s * (110 - 63 * f)
                    + (1 - f) * 76 * sin(phase * s + k * 0.003)
                    + f * 84 * sin(phase)
                ),
            )

        end = round(88 + 904 * smooth((t - 0.23 * (s + 1)) / 2.51))
        pts = [wave(k) for k in range(86, end + 1, 2)]
        for width, alpha in [(55, 12), (33, 19), (19, 30), (7, 230)]:
            dr.line(pts, fill=tuple(bytes.fromhex(color[1:])) + (alpha,), width=width)
        X, Y = pts[-1]
        for r, alpha in [(43, 20), (27, 45), (15, 255)]:
            dr.ellipse(
                (X - r, Y - r, X + r, Y + r),
                fill=tuple(bytes.fromhex(color[1:])) + (alpha,),
            )
        if s == -1 or t > 2.66:
            z = smooth((t - (0.2 if s == -1 else 2.66)) / 0.48)
            tx(
                im,
                540,
                866 + s * 253 + 34 * (1 - z),
                "RINZ" if s == -1 else "DEMONKITE",
                int(85 * z) + 1,
                color,
            )
    return im


def render(name):
    target = Path(name + ".mp4")
    if name == "rahasia":
        return film(target, 125 / 30, field)
    if name == "duet":
        return film(target, 145 / 30, duo)
    if name != "rumor":
        raise ValueError(name)
    from stage3d import render as render_pen

    with TemporaryDirectory() as tmp:
        path = Path(tmp) / "pen.mp4"
        render_pen(Path(__file__).with_name("pen.glsl"), path, 132 / 30)
        cap = cv.VideoCapture(str(path))

        def draw(t, u):
            if round(t * 30) < 26:
                return rumor(t)
            ok, pixels = cap.read()
            if not ok:
                raise ValueError("Incomplete pen shot")
            return rumor(t, Image.fromarray(pixels[:, :, ::-1]))

        try:
            return film(target, 158 / 30, draw)
        finally:
            cap.release()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("scene", choices=["rumor", "rahasia", "duet"])
    render(parser.parse_args().scene)
