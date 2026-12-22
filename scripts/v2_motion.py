"""Frame-based effects with normalized time, no channel or project dependencies."""

import os
import random
import sys
from functools import lru_cache
from math import cos, pi, sin
from pathlib import Path

import cv2 as cv
import numpy as np


def ease(t):
    t = min(1, max(0, t))
    return t * t * (3 - 2 * t)


@lru_cache(1)
def gl_context():
    import moderngl as gl

    options = (
        {"backend": "egl"}
        if sys.platform.startswith("linux") and not os.environ.get("DISPLAY")
        else {}
    )
    return gl.create_standalone_context(require=330, **options)


@lru_cache(1)
def setup():
    ctx = gl_context()
    prog = ctx.program(
        vertex_shader="#version 330\nvoid main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}",
        fragment_shader=Path(__file__)
        .with_name("mercury.frag")
        .read_text(encoding="utf8"),
    )
    vao = ctx.vertex_array(prog, [])
    buf = ctx.simple_framebuffer((720, 1280))
    buf.use()
    return ctx, prog, vao, buf


def mercury(t):
    _ctx, pr, vao, buf = setup()
    buf.use()
    pr["t"] = t
    vao.render(vertices=3)
    return cv.resize(
        np.frombuffer(buf.read(), np.uint8).reshape(1280, 720, 3)[::-1, :, ::-1],
        (1080, 1920),
    )


def mist(t, frame):
    # Reveal the source through mist and rippling reflections.
    a = cv.resize(frame, (720, 1280))
    y, u = np.mgrid[0:1280:2, 0:720:2].astype("f")
    ripple = np.clip((y - 771) / 215, 0, 1)
    m = cv.resize(
        np.dstack(
            [
                u + np.sin(y * 0.21 + t * 18) * ripple * 6,
                y + np.sin(y * 0.13 + t * 16 + u * 0.01) * ripple * 8,
            ]
        ),
        (720, 1280),
    )
    a = cv.remap(a, m, None, cv.INTER_LINEAR, borderMode=cv.BORDER_REFLECT)
    g = cv.cvtColor(a, cv.COLOR_BGR2GRAY)
    lut = np.array(
        [
            [min(255, 18 + 1.06 * i), min(255, 12 + 1.04 * i), min(255, 4 + 0.95 * i)]
            for i in range(256)
        ],
        np.uint8,
    )
    a = lut[g]
    cloud = cv.resize(fog, (1100, 1440), interpolation=cv.INTER_CUBIC)[
        :1280, int(350 * t) : int(350 * t) + 720
    ]
    alpha = (
        cloud
        * np.exp(-(((np.arange(1280)[:, None] - 780 + 180 * t) / 202) ** 2))
        * 0.68
    )
    return cv.resize(
        np.uint8(a * (1 - alpha[:, :, None]) + alpha[:, :, None] * [209, 204, 179]),
        (1080, 1920),
    )


rng = np.random.default_rng(377)
fog = rng.uniform(0, 1, (32, 14)).astype("f")
paper = rng.normal(0, 4, (1280, 720)).astype("f")


def fold(t):
    # Project scored paper triangles with moving creases, then open the wings around the body.
    faces = []
    bg = np.empty((1280, 720, 3), np.uint8)
    bg[:] = (204, 226, 241)

    def add(pts, color):
        faces.append((np.array(pts, dtype=float), color))

    red = (55, 52, 190)
    coral = (79, 88, 238)
    wine = (36, 29, 132)
    iv = (204, 239, 255)
    u = ease(t / 0.28)
    turn = 0.73 - 0.85 * ease(t) + 0.24 * sin(t * 5)
    if t < 0.31:
        a = pi * u
        A = (-1, 0, 0)
        B = (1, 0, 0)
        C = (0, 1, 0)
        D = (0, -cos(a), sin(a))
        add([A, B, C], coral)
        add([A, B, D], iv if u < 0.5 else red)
    else:
        v = ease((t - 0.31) / 0.27)
        s = ease((t - 0.55) / 0.28)
        q = ease((t - 0.68) / 0.27)
        A = (-1, 0, 0)
        B = (1, 0, 0)
        C = (0, 1 - v, 0.01 + v * 0.32)
        H = (0, 0, -0.21 * v)
        for side in [-1, 1]:
            r = side * 0.23 * v
            J = (0, r, 0.05 * v)
            add([A, J, H], red if side > 0 else wine)
            add([H, B, J], coral)
            tip = (
                0.31 * v,
                (1 - v) + side * 1.36 * sin(q * 1.21) * v,
                v * (0.91 + 0.33 * cos(q * 1.81)),
            )
            add([(-0.42, r, 0), tip, J], coral if side > 0 else iv)
            add([(0.44, r, 0), tip, J], red if side > 0 else wine)
            if v < 1:
                add([A, B, C], red)
        head = (-1.03 + 0.22 * s, 0, 0.78 * s)
        beak = (-1.31 + 0.17 * s, 0, 0.6 * s)
        add([(-0.39, -0.16, 0), head, (-0.62, 0.12, 0)], wine)
        add([(-0.39, -0.16, 0), head, (-0.52, -0.06, 0.15)], coral)
        add([head, beak, (-0.75, 0, 0.56 * s)], red)
        add([(0.2, 0, -0.14), (1.22, 0, 0.55 * s), (0.24, 0.13, 0.13)], iv)
    polys = []
    for pts, col in faces:
        x, y, z = pts.T
        X = x * cos(turn) - y * sin(turn)
        Y = y * cos(turn) + x * sin(turn)
        proj = np.array(
            [350 + X * 233, 605 + Y * 134 - z * 184 + 65 * ease(t)]
        ).T.astype("i")
        polys.append((np.mean(Y + z * 0.5), proj, col))
    mask = np.zeros((1280, 720), np.uint8)
    for _, pts, col in polys:
        cv.fillConvexPoly(mask, pts + [8, 37], 90)
    bg = cv.subtract(
        bg, cv.cvtColor(cv.GaussianBlur(mask, (0, 0), 19), cv.COLOR_GRAY2BGR)
    )
    for _, pts, col in sorted(polys, key=lambda x: x[0]):
        cv.fillConvexPoly(bg, pts, col, cv.LINE_AA)
        cv.polylines(bg, [pts], True, (139, 163, 235), 1, cv.LINE_AA)
    bg = cv.add(bg, cv.cvtColor(paper, cv.COLOR_GRAY2BGR), dtype=cv.CV_8U)
    return cv.resize(bg, (1080, 1920))


def rain(t, frame):
    a = frame
    # irregular runoff paths and wet earth
    b = cv.convertScaleAbs(a, alpha=0.69)
    b[:, :, 0] = cv.add(b[:, :, 0], 22)
    a = cv.addWeighted(a, 1 - ease(t * 3), b, ease(t * 3), 0)
    layer = a.copy()
    r = random.Random(52)
    for j in range(525):
        x = r.randrange(1180)
        y = int((r.randrange(2000) + t * r.randint(3000, 6400)) % 2000)
        cv.line(
            layer,
            (x, y),
            (x - 8, y + 39),
            (255, 239, 221),
            r.randrange(1, 4),
            cv.LINE_AA,
        )
    for j in range(40):
        x = r.randrange(1080)
        y = 850 + int((r.randrange(840) + 790 * t) % 840)
        cv.ellipse(layer, (x, y), (4, 9), 7, 0, 360, (255, 248, 230), -1)
    return cv.addWeighted(a, 0.76, layer, 0.24, 0)


@lru_cache(1)
def textures(texture, region):
    g = np.random.default_rng(77)
    if texture:
        image = read_image(texture)
        h, w = image.shape[:2]
        x, y, right, bottom = region
        patch = image[round(y * h) : round(bottom * h), round(x * w) : round(right * w)]
        if min(patch.shape[:2]) < 2:
            raise ValueError("Texture area too small")
        base = cv.resize(patch, (720, 1280))
    else:
        base = np.full((1280, 720, 3), (83, 144, 190), np.uint8)

    def noise(n):
        return cv.resize(
            g.normal(size=(n * 2, n)).astype("f"),
            (720, 1280),
            interpolation=cv.INTER_CUBIC,
        )

    rough = noise(112) * 5 + noise(480) * 12 + noise(11) * 11
    wall = np.clip(base.astype("f") + rough[:, :, None], 0, 255).astype("uint8")
    wood = np.uint8(wall * 0.28)
    for x in range(0, 760, 133):
        cv.line(wood, (x, 0), (x - 19, 1280), (32, 59, 89), 42)
    for j in range(32):
        u = 40 * j
        pts = np.array(
            [
                (x, int(u + 8 * sin(0.013 * x + j) + 4 * sin(x * 0.05)))
                for x in range(-20, 755, 4)
            ],
            "i",
        )
        for shift, w, c in [
            (6, 22, (15, 34, 52)),
            (1, 19, (66, 114, 161)),
            (-5, 6, (103, 165, 210)),
        ]:
            cv.polylines(wood, [pts + [0, shift]], False, c, w, cv.LINE_AA)
        for x in range(j % 2 * 133, 731, 266):
            xx = x - int(u * 0.015)
            cv.line(wood, (xx, u - 21), (xx - 1, u + 21), (44, 76, 109), 37)
            cv.line(wood, (xx - 7, u - 21), (xx - 8, u + 21), (86, 124, 162), 7)
    wood = np.clip(wood.astype("f") + rough[:, :, None], 0, 255).astype("uint8")
    y, x = np.mgrid[0:1280, 0:720]
    edge = x + noise(10) * 16 + noise(65) * 4 + 60 * np.sin(y * 0.009) + y * 0.15
    return wall, wood, edge


def plaster(t, texture=None, region=(0, 0, 1, 1)):
    wall, wood, edge = textures(texture, region)
    v = (1210 * ease(t * 1.14) - 160) - edge
    a = np.clip(v / 6, 0, 1).astype("f")
    layer = cv.blendLinear(wall, wood, a, 1 - a)
    layer = cv.multiply(
        layer,
        cv.cvtColor(
            (1 - 0.51 * np.exp(-(((v + 6) / 13) ** 2))).astype("f"), cv.COLOR_GRAY2BGR
        ),
        dtype=cv.CV_8U,
    )
    im = cv.resize(layer, (1080, 1920))

    return im


@lru_cache(3)
def read_image(path):
    im = cv.imread(str(path))
    if im is None:
        raise ValueError(f"Unreadable image: {path}")
    return im


def crop(frame, x=0.5, y=0.5, zoom=1):
    """Normalized focus in source coordinates; clamp at edges instead of adding bars."""
    h, w = frame.shape[:2]
    scale = min(w / 1080, h / 1920) / zoom
    left = max(0, min(w - 1080 * scale, x * w - 540 * scale))
    top = max(0, min(h - 1920 * scale, y * h - 960 * scale))
    tile = cv.warpAffine(
        frame,
        np.array([[scale, 0, left], [0, scale, top]]),
        (1080, 1920),
        flags=cv.INTER_CUBIC | cv.WARP_INVERSE_MAP,
        borderMode=cv.BORDER_REPLICATE,
    )
    # Restore local contrast only on enlarged footage, before text and graphics.
    if scale < 0.8:
        soft = cv.GaussianBlur(tile, (7, 7), min(2.0, 0.75 / scale))
        cv.addWeighted(tile, 1.42, soft, -0.42, 0, dst=tile)
    return tile


EFFECTS = {"fold", "mercury", "plaster", "mist", "rain", "annotate", "photo", "video"}


def effect(event, t, frame, asset=None):
    kind = event["effect"]
    if kind == "fold":
        return fold(t)
    if kind == "mercury":
        return mercury(t)
    if kind == "plaster":
        return plaster(t, event.get("src"), tuple(event.get("region", [0, 0, 1, 1])))
    if asset is None and event.get("src"):
        asset = read_image(event["src"])
    if asset is not None:
        x, y, z = event.get("from", [0.5, 0.5, 1])
        target = event.get("to", [x, y, z])
        frame = crop(asset, *[v + (w - v) * ease(t) for v, w in zip([x, y, z], target)])
    if kind == "mist":
        return mist(t, frame)
    if kind == "rain":
        return rain(t, frame)
    if kind == "annotate":
        x, y, rx, ry = event["ellipse"]
        cv.ellipse(
            frame,
            (round(1080 * x), round(1920 * y)),
            (round(1080 * rx), round(1920 * ry)),
            -10,
            0,
            round(354 * ease(t * 1.8)),
            (55, 205, 251),
            6,
            cv.LINE_AA,
        )
    return frame
