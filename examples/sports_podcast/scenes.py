"""Original sports cutaways. Render sequentially; the drawing canvas is shared."""

import cv2 as c, numpy as np, math
from math import sin, cos, pi
from functools import lru_cache

DURATIONS = (2.85, 3.73, 4.4, 2.91, 4.99)
Y, X = np.mgrid[:960, :540].astype("float32")
grain = np.random.default_rng(31).normal(0, 3, (960, 540, 1)).astype("int16")
black = (22, 18, 21)
rust = (44, 50, 205)
white = (219, 236, 248)
skin = (67, 116, 184)
shadow = (42, 64, 111)
gold = (96, 179, 238)


def ease(a):
    return 0.5 - 0.5 * cos(pi * min(1, max(0, a)))


def p(x, y):
    return np.array((x, y), float)


def pt(a):
    return tuple(map(int, a))


def line(a, b, col, w=2):
    c.line(g, pt(a), pt(b), col, w, c.LINE_AA)


def dot(a, z, col):
    c.circle(g, pt(a), int(z), col, -1, c.LINE_AA)


def oval(a, x, y, col, rot=0):
    c.ellipse(g, pt(a), (int(x), int(y)), rot, 0, 360, col, -1, c.LINE_AA)


def poly(points, col):
    c.fillPoly(g, [np.int32(points)], col, c.LINE_AA)


def limb(a, b, r, q, col):
    v = b - a
    v = p(-v[1], v[0]) / max(1, np.linalg.norm(v))
    poly([a + v * r, b + v * q, b - v * q, a - v * r], col)
    dot(a, r, col)
    dot(b, q, col)


def glove(a, col):
    oval(a, 22, 25, black)
    oval(a + [0, -1], 20, 22, col)
    oval(a + [-6, -12], 9, 4, white, -22)
    dot(a + [13, 8], 9, col)
    line(a + [-13, 17], a + [10, 17], black, 6)


def head(a, s=1):
    oval(a, 25, 32, shadow)
    oval(a + [4 * s, 1], 22, 30, skin)
    poly(
        [
            a + [-24 * s, 3],
            a + [-27 * s, -24],
            a + [-14 * s, -35],
            a + [14 * s, -35],
            a + [26 * s, -23],
            a + [5 * s, -16],
            a + [-12 * s, 2],
        ],
        black,
    )
    dot(a + [-13 * s, 3], 6, skin)
    line(a + [8 * s, -4], a + [20 * s, -1], black, 4)
    dot(a + [15 * s, 3], 2, black)
    poly([a + [20 * s, -2], a + [27 * s, 11], a + [17 * s, 11]], skin)
    line(a + [10 * s, 17], a + [20 * s, 16], shadow, 2)


def body(h, n, col):
    limb(h, n, 26, 41, shadow)
    poly([n + [-31, -20], n + [29, -15], h + [12, 0], h + [-21, -5]], skin)
    limb(n, n + [0, -31], 16, 14, skin)
    poly([h + [-32, -14], h + [31, -15], h + [42, 40], h + [-35, 42]], col)
    line(h + [-30, -12], h + [29, -13], white, 7)


@lru_cache(None)
def stage(i):
    global g
    r = np.random.default_rng(i)
    top, bottom = {
        1: ([27, 18, 28], [79, 61, 161]),
        2: ([58, 79, 155], [155, 212, 252]),
        3: ([50, 66, 41], [138, 171, 151]),
        5: ([31, 17, 13], [136, 79, 46]),
    }[i]
    g = np.tile(np.linspace(top, bottom, 960)[:, None, :], (1, 540, 1)).astype("uint8")
    if i == 3:
        for x in range(-60, 540, 170):
            c.rectangle(g, (x, 128), (x + 146, 457), (198, 211, 195), -1)
            for y in range(128, 460, 68):
                line((x, y), (x + 146, y), black, 3)
            line((x + 73, 128), (x + 73, 457), black, 4)
        for y in (483, 537, 591):
            line((0, y), (540, y), black, 9)
    else:
        for k in range(1900):
            x, y = r.integers(0, 540), r.integers(315, 563)
            dot((x, y), r.integers(1, 6), black if k % 6 else white)
        for x in (64, 476):
            for j in range(-2, 3):
                dot((x + j * 21, 148), 8, white)
        if i == 1:
            for y in [384, 461, 538]:
                line((0, y), (540, y), black, 9)
                line((0, y - 3), (540, y - 3), white, 1)
    g[633:] = np.linspace([68, 62, 63], black, 327)[:, None, :]
    for x in range(-600, 1200, 130):
        line((270 + (x - 270) * 0.3, 633), (x, 960), black, 1)
    return c.GaussianBlur(g, (9, 9), 2.4)


def fight(t):
    a = ease((t - 0.37) / 0.81) - ease((t - 1.47) / 0.76)
    b = ease((t - 0.78) / 0.42) - ease((t - 1.42) / 0.38)
    z = ease((t - 1.12) / 0.26) - ease((t - 1.52) / 0.58)
    h = p(389 + 9 * z, 467)
    n = h + [18 + 26 * z, -115]
    for s in [-1, 1]:
        k = h + [s * 50 - 14, 77]
        foot = p(390 + 75 * s, 637)
        limb(h, k, 25, 16, shadow)
        limb(k, foot, 17, 10, skin)
        limb(foot, foot + [-22, 6], 10, 6, skin)
    body(h, n, black)
    head(n + [-6 + 10 * z, -51], -1)
    for s in [-1, 1]:
        e = n + [s * 24 - 23, 60]
        hand = n + [s * 22 - 59, -25 + 11 * z]
        limb(n + [s * 24, 0], e, 18, 14, shadow)
        limb(e, hand, 14, 10, skin)
        glove(hand, rust)
    h = p(129 + 43 * a, 466 - 15 * a)
    n = h + [-79 * a, -111 + 39 * a]
    knee = p(160 - 23 * a, 548)
    foot = p(113, 636)
    limb(h, knee, 25, 15, shadow)
    limb(knee, foot, 16, 10, skin)
    limb(foot, foot + [23 - 44 * a, 5], 11, 7, skin)
    body(h, n, (136, 72, 26))
    head(n + [13, -53], 1)
    for s in [-1, 1]:
        e = n + [35 + s * 22 - 39 * a, 55]
        hand = e + [22 - 36 * a, -84 + 104 * a + (22 * s * a)]
        limb(n + [s * 22, 1], e, 17, 13, shadow)
        limb(e, hand, 14, 10, skin)
        glove(hand, (175, 108, 32))
    k = h + [54 + 37 * a, 79 - 146 * a]
    foot = k + [-70 + 159 * b, 68 - 126 * b]
    limb(h, k, 23, 15, skin)
    limb(k, foot, 16, 10, skin)
    limb(foot, foot + [14 * b, 21], 10, 6, skin)
    limb(h, h + (k - h) * 0.46, 28, 23, (136, 72, 26))
    if 0.9 < t < 1.43:
        c.ellipse(
            g, (164, 460), (191, 146), 0, 315, 368 - int(b * 38), white, 2, c.LINE_AA
        )


def paint(i, t, d, f):
    global g
    u = t / d
    if i != 4:
        g = stage(i).copy()
    if i == 1:
        fight(t)
    else:
        extra(i, t, u, f)
    g = np.clip(g.astype("int16") + grain, 0, 255).astype("uint8")
    a = min(1, t * 6, (d - t) * 6)
    c.addWeighted(f, 1 - a, c.resize(g, (1080, 1920)), a, 0, f)


def extra(i, t, u, f):
    global g
    if i == 2:
        # Ringside, viewed from behind, with an arm settling on the shoulder.
        dot((250, 242), 89, (178, 229, 255))
        for x in range(-30, 550, 65):
            line((250, 241), (x, 532), gold, 1)
        for y in [459, 514, 568]:
            line((0, y), (540, y), shadow, 10)
        a = ease((t - 0.55) / 1.15)
        for x, y, col in [(172, 317, (54, 44, 45)), (353, 356, (40, 53, 151))]:
            q = p(x, y + 4 * sin(3 * t + x))
            limb(q, q + [0, 95], 25, 28, shadow)
            oval(q, 47, 59, black)
            dot(q + [-44, 10], 10, shadow)
            dot(q + [44, 10], 10, shadow)
            if x == 172:
                oval(q + [0, -22], 48, 34, (98, 103, 115))
                oval(q + [0, -13], 45, 31, black)
            n = q + [0, 102]
            limb(n, n + [0, 637], 86, 72, col)
            c.ellipse(g, pt(n + [0, -79]), (38, 31), 0, 0, 180, gold, 5, c.LINE_AA)
            for s in [-1, 1]:
                if x == 172 and s == 1:
                    continue
                limb(n + [s * 66, -4], n + [s * 99, 227], 31, 22, col)
            line(n + [-69, 22], n + [-49, 204], shadow, 3)
        elbow = p(243, 581 - 166 * a)
        wrist = p(254 + 92 * a, 622 - 213 * a)
        limb(p(212, 400), elbow, 34, 28, (54, 44, 45))
        limb(elbow, wrist, 29, 21, (54, 44, 45))
        oval(wrist + [16, 1], 29, 15, skin, 12)
        for k in range(4):
            line(wrist + [18, k * 5 - 8], wrist + [44 - k * 3, k * 5 - 4], shadow, 2)
        g = c.warpAffine(
            g, c.getRotationMatrix2D((270, 380), 0, 1.05 + 0.12 * u), (540, 960)
        )
    elif i == 3:
        hits = [0.88, 1.62, 2.89]

        def swing(t):
            return sum(
                46 * sin(5 * (t - h)) * math.exp(-2.5 * (t - h)) for h in hits if h < t
            )

        dx = swing(t)
        x = 429 + dx
        for s in (-1, 1):
            for j in range(12):
                c.ellipse(
                    g,
                    (int(427 + j * (dx + 49 * s) / 12), j * 18),
                    (5, 11),
                    0,
                    0,
                    360,
                    black,
                    3,
                )
        limb(p(x, 241), p(x + dx * 0.4, 643), 83, 83, black)
        for z in range(60, 0, -3):
            line(
                (x - 19 - z, 229),
                (x - 19 - z + dx * 0.4, 640),
                (76 - z // 2, 69 - z // 2, 66 - z // 2),
                3,
            )
        for y in (274, 551):
            line((x - 82, y), (x + 80, y), rust, 13)
        a = max(ease((t - h + 0.29) / 0.29) - ease((t - h) / 0.34) for h in hits)
        h = p(104, 524 + 6 * cos(t * 5))
        n = h + [39 + 44 * a, -124 + 8 * a]
        for s in [-1, 1]:
            k = h + [60 * s, 95]
            limb(h, k, 29, 21, shadow)
            foot = k + [-18, 119]
            limb(k, foot, 19, 12, skin)
            limb(foot, foot + [39, 6], 14, 8, black)
            line(foot + [-10, 12], foot + [46, 12], white, 4)
        body(h, n, black)
        head(n + [16, -54])
        for j in [0, 1]:
            z = max(
                [
                    ease((t - hh + 0.29) / 0.29) - ease((t - hh) / 0.34)
                    for k, hh in enumerate(hits)
                    if k % 2 == j
                ]
            )
            b = n + [10 - 42 * j, 0]
            hand = p(219 + 30 * j + (113 - 30 * j) * z, 337 + 44 * j + 23 * z)
            e = (b + hand) / 2 + [0, 88 * (1 - z)]
            limb(b, e, 21, 16, shadow)
            limb(e, hand, 17, 11, skin)
            glove(hand, rust)
        for h in hits:
            if h < t < h + 0.27:
                for j in range(6):
                    dot(
                        (333 - (t - h) * j * 39, 343 + 16 * j - 160 * (t - h)), 2, white
                    )
    elif i == 4:
        # Handheld microphone rises over the actual studio shot.
        g = c.resize(f, (540, 960), interpolation=c.INTER_AREA)

        a = ease(t / 0.62) - ease((t - 2.33) / 0.57)
        x = int(403 + 21 * sin(3 * t))
        y = int(995 - 275 * a)
        line((552, y + 373), (x - 50, y + 153), shadow, 82)
        line((552, y + 356), (x - 46, y + 149), skin, 66)
        line((x - 84, y + 233), (x, y), black, 43)
        line((x - 68, y + 215), (x + 3, y + 21), (80, 75, 76), 5)
        oval((x - 51, y + 135), 40, 51, skin, 24)
        for k in range(4):
            line(
                (x - 91 - 3 * k, y + 101 + k * 16),
                (x - 46 - 4 * k, y + 114 + k * 16),
                shadow,
                11,
            )
        dot((x, y), 54, black)
        dot((x, y), 48, (158, 153, 146))
        for k in range(-42, 43, 6):
            r = math.sqrt(47**2 - k * k)
            line((x - r, y + k), (x + r, y + k), black, 2)
            line((x + k, y - r), (x + k, y + r), black, 1)
        line((x - 40, y + 38), (x + 7, y + 56), rust, 12)
        for j in range(3):
            if 0.63 < t < 2.38:
                c.ellipse(
                    g,
                    (x, y),
                    (66 + 13 * j, 66 + 13 * j),
                    0,
                    297,
                    344,
                    white,
                    3,
                    c.LINE_AA,
                )
    elif i == 5:
        # Rear walkout, hands gripping the moving top edge.
        a = ease(u)
        r = np.random.default_rng(77)
        for j in range(56):
            x, y = r.integers(0, 540), r.integers(320, 511)
            if sin(7 * t + j * 3.5) > 0.89:
                dot((x, y), 3, white)
        y = 317 + 8 * sin(6 * t)
        x = 270 + 9 * sin(3 * t)
        for j in [-1, 1]:
            foot = p(x + j * 49, 783 - 34 * max(0, sin(6 * t) * j))
            limb(p(x + j * 23, 548), foot, 32, 13, black)
            oval(foot, 19, 12, black)
            line(foot + [-14, 10], foot + [14, 10], white, 4)
        limb(p(x, y + 64), p(x, 564), 77, 51, black)
        oval((x, y), 40, 51, black)
        oval((x, y - 18), 37, 29, (39, 32, 29))
        for s in [-1, 1]:
            limb(p(x + s * 57, y + 76), p(x + s * 196, y + 18), 27, 16, skin)
        q = (X - x + 204) / 408
        v = (Y - y - 16 - 49 * np.sin(q * pi) - 7 * np.sin(q * 11 - t * 4)) / (
            235 + 20 * np.sin(q * 13 - t * 5)
        )
        m = (q >= 0) & (q < 1) & (v >= 0) & (v <= 1)
        light = (
            0.86
            + 0.14 * np.sin(q * 26 + t * 4 + v * 1.4)
            + 0.07 * np.cos(q * 41 - v * 3 - t * 2)
        )
        colors = np.where((v < 0.5)[:, :, None], [39, 39, 232], [239, 243, 249])
        g[m] = np.clip(colors * light[:, :, None], 0, 255)[m]
        for s in [-1, 1]:
            dot((x + s * 195, y + 19), 16, skin)
            line((x + s * 195 - 9, y + 16), (x + s * 195 + 9, y + 16), shadow, 3)
        g = c.warpAffine(
            g, c.getRotationMatrix2D((270, 414), 0, 1.16 - 0.14 * a), (540, 960)
        )
