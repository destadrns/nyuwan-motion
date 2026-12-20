"""Editable example. Change the choreography and artwork for the new story."""

# Natural Earth Admin 0, 1:110m, public domain.
# atlas-land.json contains country names and outer rings for this scene.
# https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_admin_0_countries.geojson
import json
from math import pi, sin
from pathlib import Path

import cv2 as cv
import numpy as np
from PIL import Image, ImageDraw
from scene_examples.materials import dot, stock
from scene_studio import film, font, smooth

with Path(__file__).with_name("atlas-land.json").open(encoding="utf8") as source:
    polys = [(name, np.array(points, dtype="f")) for name, points in json.load(source)]
paper = stock([193, 194, 153], [46, 45, 57], 7)
texture = np.asarray(paper).astype("int16") - 219


def draw(t, u):
    f = smooth((t - 2.16) / 1.12)
    z = 27 + 4 * u - 12 * sin(pi * f) ** 2
    loc = np.array([106 - 61 * f, 4 + 20 * f], dtype="f")

    def proj(points):
        return ((points - loc) * np.array([z, -z], dtype="f") + [540, 835]).astype(
            "int32"
        )

    im = np.full((1920, 1080, 3), [51, 115, 124], dtype="uint8")
    for x in range(-20, 180, 5):
        a, b = proj(np.array([x, x]))
        cv.line(im, (a, 0), (a, 1920), (71, 131, 136), 1)
        cv.line(im, (0, b), (1080, b), (71, 131, 136), 1)
    for key, pts in polys:
        active = (key == "Malaysia" and f < 0.48) or (
            key == "Saudi Arabia" and f > 0.48
        )
        p = proj(pts)
        cv.fillPoly(
            im, [p], (245, 160, 49) if active else (237, 229, 191), lineType=cv.LINE_AA
        )
        cv.polylines(im, [p], True, (101, 105, 79), 2, cv.LINE_AA)
    im = Image.fromarray(cv.add(im, texture, dtype=cv.CV_8U))
    d = ImageDraw.Draw(im)
    for x, y, n, l in [(102, 4, "Malaysia", 0), (45, 24, "Arab Saudi", 1)]:
        X, Y = map(int, proj(np.array([x, y])))
        v = (
            smooth((t - 0.16) / 0.52) * (1 - smooth((t - 2.01) / 0.38))
            if not l
            else smooth((t - 2.84) / 0.48)
        )
        if v <= 0:
            continue
        dot(d, X, Y, int(30 * v), "#fff6d8")
        dot(d, X, Y, int(18 * v), "#af3e1f")
        d.line((X, Y - 22, X, Y - 238 * v - 22), fill="#1b302d", width=5)
        if v > 0.5:
            ty = Y - 260 * v - 107
            for off in (1, 0):
                d.text(
                    (X, ty + off * 6),
                    n,
                    font=font(105, "book"),
                    anchor="mm",
                    fill="#fff2cf",
                    stroke_width=5,
                    stroke_fill="#193734",
                )
            d.text(
                (X, ty - 109),
                "OPSI MAIN",
                anchor="mm",
                font=font(35),
                fill="#173730",
                stroke_width=3,
                stroke_fill="#ffe9bc",
            )
    return im


if __name__ == "__main__":
    film("atlas.mp4", 4.7, draw)
