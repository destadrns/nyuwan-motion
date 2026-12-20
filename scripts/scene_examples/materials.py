import cv2 as cv
import numpy as np
from PIL import Image, ImageDraw
from scene_studio import font

cv.setNumThreads(2)
rng = np.random.default_rng(786)
Y, X = np.mgrid[:1920, :1080].astype("f")


def stock(col, light, grain=4):
    v = np.exp(-(((X - 310) / 890) ** 2) - ((Y - 610) / 1024) ** 2)
    n = rng.normal(0, grain, v.shape).astype("f")
    return Image.fromarray(
        np.clip(
            np.stack([k + q * v + n for k, q in zip(col, light)], 2), 0, 255
        ).astype("uint8")
    )


def txt(im, x, y, label, size, color, fam="sans", anchor="mm"):
    ImageDraw.Draw(im).text(
        (int(x), int(y)), label, font=font(size, fam), anchor=anchor, fill=color
    )


def dot(d, x, y, r, col):
    d.ellipse((x - r, y - r, x + r, y + r), fill=col)
