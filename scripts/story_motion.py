"""Deterministic vector scenes in a 540x960 drawing space, no cards or labels."""

import math
from math import pi, cos, sin
import numpy as np
import cv2 as cv

ACTIONS = {
    "drive",
    "eruption",
    "summit",
    "brew",
    "save",
    "grow",
    "orbit",
    "flight",
    "tide",
    "pages",
    "network",
    "sound",
    "clock",
    "custom",
}
INK = (39, 29, 20)
CREAM = (211, 235, 249)
GOLD = (58, 179, 250)
RUST = (53, 79, 222)
MINT = (166, 216, 110)
NOISE = np.random.default_rng(6).normal(0, 2.6, (960, 540, 1)).astype(np.int16)


def pt(x, y):
    return round(x), round(y)


def ease(v):
    return 0.5 - 0.5 * cos(pi * min(1, max(v, 0)))


def color(s):
    if not isinstance(s, str) or len(s) != 7 or not s.startswith("#"):
        raise ValueError("Expected #rrggbb")
    return tuple(int(s[k : k + 2], 16) for k in (5, 3, 1))


def validate_layers(layers):
    if not isinstance(layers, list) or not 1 <= len(layers) <= 96:
        raise ValueError("Expected 1–96 vector layers")
    for obj in layers:
        color(obj["color"])
        path = np.asarray(obj["keys"], float)
        if (
            path.ndim != 2
            or path.shape[1] != 5
            or not 1 <= len(path) <= 64
            or not np.isfinite(path).all()
            or not (0 <= path[0, 0] <= path[-1, 0] <= 1)
            or np.any(np.diff(path[:, 0]) <= 0)
            or np.max(abs(path[:, 1:])) > 5000
            or not np.all((0 <= path[:, 3]) & (path[:, 3] <= 12))
        ):
            raise ValueError("Keys must be ordered [progress,x,y,scale,angle]")
        points = np.asarray(obj["points"], float)
        if (
            points.ndim != 2
            or points.shape[1] != 2
            or not 2 <= len(points) <= 256
            or not np.isfinite(points).all()
            or np.max(abs(points)) > 3000
        ):
            raise ValueError("Invalid polygon")
        if not 0 <= int(obj.get("stroke", 0)) <= 80:
            raise ValueError("Invalid stroke")


def pose_at(keys, u, linear=False):
    """Pass through intermediate poses without a stop or overshooting a hold."""
    i = np.searchsorted(keys[:, 0], u)
    if i == 0 or i == len(keys):
        return keys[0 if i == 0 else -1, 1:]
    a, b = keys[i-1:i+1]
    span = b[0] - a[0]
    t = (u-a[0])/span
    delta = b[1:] - a[1:]
    if linear:
        return a[1:] + delta*t

    def tangent(j):
        if j == 0 or j == len(keys)-1:
            return 0
        left, mid, right = keys[j-1:j+2]
        p = (mid[1:] - left[1:]) / (mid[0] - left[0])
        q = (right[1:] - mid[1:]) / (right[0] - mid[0])
        # Limited cubic Hermite slopes. A reversal or repeated value stays put.
        return span*np.divide(2*p*q, p+q, out=np.zeros_like(p), where=p*q > 0)

    return (a[1:] + delta*t*t*(3-2*t)
            + t*(1-t)*((1-t)*tangent(i-1) - t*tangent(i)))


def translation_only(layers):
    """Flag a single straight slide shared by all moving parts. Ignore static scenery."""
    reference = None
    for obj in layers:
        keys = np.asarray(obj["keys"], float)
        if np.ptp(keys[:, 3]) > .02 or np.ptp(keys[:, 4]) > 2:
            return False
        path = np.array([pose_at(keys, u, obj.get("linear"))[:2]
                         for u in np.linspace(0, 1, 21)])
        path -= path[0].copy()
        axis = path[np.argmax(np.linalg.norm(path, axis=1))]
        distance = np.linalg.norm(axis)
        if distance < 3:
            continue
        if np.max(np.abs(path @ [-axis[1], axis[0]])) > 3 * distance:
            return False
        if reference is not None and not np.allclose(path, reference, atol=3):
            return False
        reference = path
    return reference is not None


def draw_layers(g, layers, u):
    for obj in layers:
        keys = np.asarray(obj["keys"], float)
        x, y, z, a = pose_at(keys, u, obj.get("linear"))
        if z <= 0:
            continue
        a = math.radians(a)
        points = np.asarray(obj["points"]) @ np.array(
            [[cos(a), sin(a)], [-sin(a), cos(a)]]
        ) * z + [x, y]
        points = np.rint(points * 16).astype("int32")
        stroke = int(obj.get("stroke", 0))
        if stroke:
            cv.polylines(g, [points], False, color(obj["color"]), stroke, cv.LINE_AA, shift=4)
        else:
            cv.fillPoly(g, [points], color(obj["color"]), cv.LINE_AA, shift=4)


def scene(event, u, frame):
    k = event["effect"]
    rng = np.random.default_rng(73)
    palettes = {
        "brew": ((34, 46, 66), (115, 167, 218)),
        "save": ((47, 60, 22), (115, 150, 51)),
        "grow": ((174, 193, 133), (218, 238, 238)),
        "drive": ((145, 100, 63), (141, 209, 254)),
        "flight": ((139, 79, 28), (240, 243, 244)),
        "pages": ((34, 32, 57), (91, 108, 177)),
        "eruption": ((46, 31, 39), (56, 124, 237)),
        "summit": ((128, 75, 68), (164, 197, 247)),
        "tide": ((154, 80, 35), (179, 235, 255)),
    }
    top, bottom = palettes.get(k, ((33, 19, 14), (106, 66, 34)))
    g = np.repeat(
        np.linspace(top, bottom, 960, dtype=np.uint8)[:, None, :], 540, axis=1
    )

    def dot(x, y, r, col):
        cv.circle(g, pt(x, y), max(1, round(r)), col, -1, cv.LINE_AA)

    def oval(x, y, w, h, col, stroke=-1):
        cv.ellipse(
            g,
            pt(x, y),
            (max(1, round(w)), max(1, round(h))),
            0,
            0,
            360,
            col,
            stroke,
            cv.LINE_AA,
        )

    def line(x, y, a, b, col, w=2):
        cv.line(g, pt(x, y), pt(a, b), col, w, cv.LINE_AA)

    def poly(p, col):
        cv.fillPoly(g, [np.int32(p)], col, cv.LINE_AA)

    def ridge(base, phase, col):
        poly(
            [(0, 960)]
            + [
                (
                    x,
                    base
                    + 45 * sin(x / 104 + phase)
                    + 14 * sin(x / 29 + phase)
                    + 4 * cos(x / 7),
                )
                for x in range(0, 546, 4)
            ]
            + [(540, 960)],
            col,
        )

    if k == "custom":
        # Keep the original sharp outside the painted pixels.
        mask = np.zeros_like(g)
        draw_layers(mask, [dict(obj, color="#ffffff") for obj in event["layers"]], u)
        g.fill(0)
        draw_layers(g, event["layers"], u)
        a = min(1, u * 12, (1 - u) * 12)
        alpha = cv.resize(mask, (1080, 1920))
        return cv.add(
            cv.multiply(frame, 255 - cv.convertScaleAbs(alpha, alpha=a), scale=1 / 255),
            cv.convertScaleAbs(cv.resize(g, (1080, 1920)), alpha=a),
        )
    elif k in ("drive", "flight", "summit", "eruption", "tide"):
        dot(376 - 45 * u, 246, 76, CREAM)
        for j in range(12):
            x = (rng.integers(0, 860) - u * (60 + j * 12)) % 860 - 160
            oval(
                x,
                105 + 28 * j,
                65 + 4 * j,
                3 + j % 5,
                tuple(int(v) for v in np.mean([CREAM, bottom], axis=0)),
            )
        if k == "tide":
            for j in range(9):
                y = 369 + j * 66
                ridge(y, j - u * 7, CREAM)
                ridge(y + 6, j - u * 7, (155 - j * 9, 151 - j * 13, 57 - j * 5))
            for j in range(52):
                x = 352 + rng.normal() * 43
                y = 412 + (j * 19 + u * 64) % 300
                line(x, y, x + 18 + 9 * sin(j + u * 12), y, CREAM, 2)
        elif k == "flight":
            x = 44 + 450 * u
            y = 538 - 221 * u
            for z in [0, 12]:
                line(0, y + x * 0.49 + z, x, y + z, CREAM, 3)
            poly(
                [
                    (x - 100, y + 35),
                    (x - 85, y + 45),
                    (x + 102, y - 44),
                    (x + 114, y - 60),
                    (x + 74, y - 60),
                    (x - 66, y + 8),
                    (x - 113, y - 14),
                ],
                CREAM,
            )
            poly(
                [(x + 32, y - 22), (x - 25, y + 74), (x - 61, y + 84), (x - 26, y + 1)],
                INK,
            )
            poly(
                [(x + 32, y - 36), (x - 48, y - 68), (x - 76, y - 59), (x - 9, y - 17)],
                CREAM,
            )
            for j in range(13):
                dot(x - 50 + j * 10, y + 13 - j * 4.6, 3, INK)
            dot(x - 41, y + 77, 5, RUST)
        else:
            ridge(402, u * 0.6, (106, 103, 119))
            ridge(493, u, (86, 82, 82))
            if k == "drive":
                ridge(542, u * 3, (68, 91, 83))
                g[553:] = INK
                for j in range(6):
                    x = (j * 143 - u * 840) % 858 - 143
                    line(x, 605, x + 76, 605, CREAM, 6)
                x = round(27 + 174 * ease(u))
                a = sin(22 * u)
                lift = (
                    42 * max(0, 1 - ((u - 0.54) / 0.17) ** 2)
                    if event.get("jump")
                    else 0
                )
                y = round(503 + 2 * a - lift)
                oval(x + 143, 563, 138, 10, (14, 15, 14))
                poly(
                    [
                        (x, y + 19),
                        (x + 6, y - 105),
                        (x + 215, y - 105),
                        (x + 265, y - 48),
                        (x + 284, y - 27),
                        (x + 284, y + 29),
                        (x, y + 29),
                    ],
                    RUST,
                )
                for j in range(3):
                    l = x + 12 + 67 * j
                    poly(
                        [(l, y - 93), (l + 58, y - 93), (l + 58, y - 42), (l, y - 42)],
                        INK,
                    )
                    line(l + 18, y - 88, l + 7, y - 67, (88, 81, 68), 5)
                poly([(x + 214, y - 92), (x + 253, y - 43), (x + 214, y - 43)], INK)
                line(x, y - 13, x + 279, y - 13, CREAM, 7)
                line(x + 273, y - 4, x + 281, y - 4, GOLD, 12)
                for q in [x + 53, x + 224]:
                    dot(q, y + 26, 31, (20, 14, 11))
                    dot(q, y + 26, 17, CREAM)
                    dot(q, y + 26, 7, INK)
                    for j in range(5):
                        dot(
                            q + 11 * cos(40 * u + 1.256 * j),
                            y + 26 + 11 * sin(40 * u + 1.256 * j),
                            3,
                            INK,
                        )
            else:
                poly(
                    [
                        (0, 693),
                        (206, 376),
                        (259, 354),
                        (305, 374),
                        (540, 655),
                        (540, 960),
                        (0, 960),
                    ],
                    INK,
                )
                poly(
                    [
                        (259, 354),
                        (206, 376),
                        (0, 693),
                        (96, 578),
                        (170, 523),
                        (166, 489),
                    ],
                    (93, 93, 120),
                )
                if k == "eruption":
                    for j in range(90):
                        z = (u * 0.89 + j / 90) % 1
                        x = 260 + z * (92 + rng.normal() * 57)
                        y = 364 - 318 * z
                        value = round(40 + z * 53)
                        dot(x, y, 17 + 40 * z, (value + 4, value, value))
                    for j in range(44):
                        v = (u * 2 + j / 44) % 1
                        dot(
                            258 + rng.normal() * 136 * v,
                            356 - 430 * v * (1 - v) + 150 * v * v,
                            2,
                            GOLD,
                        )
                else:
                    x = 85 + 125 * u
                    y = 558 - 166 * u + 4 * sin(u * 29)
                    black = (17, 16, 18)
                    for s in [-1, 1]:
                        line(x, y, x + 17 * s * cos(17 * u), y + 33, black, 9)
                    line(x, y, x + 7, y - 42, black, 22)
                    dot(x + 11, y - 54, 12, black)
                    line(x - 12, y - 13, x - 10, y - 40, RUST, 15)
                    line(x + 23, y - 21, x + 31 + 9 * sin(17 * u), y + 34, CREAM, 3)
                    line(x, y - 35, x + 23, y - 21, black, 7)
    elif k == "brew":
        g[551:] = (49, 54, 83)
        oval(264, 558, 207, 37, INK)
        oval(264, 545, 189, 31, CREAM)
        oval(401, 435, 69, 64, CREAM, 21)
        poly(
            [(92, 367), (418, 367), (392, 504), (350, 548), (162, 548), (112, 504)],
            CREAM,
        )
        oval(255, 368, 164, 46, CREAM)
        oval(255, 371, 149, 35, (37, 51, 89))
        for j in range(4):
            oval(
                246,
                373,
                128 - (j * 19 + u * 94) % 95,
                27 - (j * 5 + u * 21) % 21,
                (83, 129, 187),
                2,
            )
        for j in range(3):
            pts = [
                (195 + 53 * j + 16 * sin(v * 0.055 + u * 10 + j) + v * 0.14, 344 - v)
                for v in range(0, 164, 3)
            ]
            cv.polylines(g, [np.int32(pts)], False, (167, 196, 224), 3, cv.LINE_AA)
    elif k == "save":
        oval(270, 572, 235, 45, INK)
        for j in range(3):
            for n in range(3 + j * 3 + round(u * 3)):
                x = 123 + j * 142
                y = 545 - 19 * n
                oval(x, y, 65, 19, (38, 97, 157))
                oval(x, y - 12, 65, 19, GOLD)
                oval(x, y - 12, 50, 13, CREAM, 2)
        v = (u * 3) % 1
        x = 407
        y = 111 + (358 - 57 * u - 111) * min(1, v / 0.74) ** 2
        if v > 0.74:
            y -= 20 * sin(pi * (v - 0.74) / 0.26)
        oval(x, y, 63, 15 + 35 * abs(sin(v * pi)), GOLD)
    elif k == "grow":
        ridge(585, 1, (49, 74, 88))
        y = 594 - 315 * ease(u)
        line(268, 600, 268, y, (52, 97, 47), 10)
        for j in range(6):
            z = ease((u - 0.12 - j * 0.09) / 0.34)
            s = (-1) ** j
            h = 553 - j * 43
            if z > 0:
                poly(
                    [
                        (268, h),
                        (268 + s * 55 * z, h - 60 * z),
                        (268 + s * 127 * z, h - 77 * z),
                        (268 + s * 92 * z, h - 18 * z),
                    ],
                    (54 + j * 6, 122 + j * 8, 43),
                )
                line(268, h, 268 + s * 113 * z, h - 69 * z, (64, 100, 56), 2)
        for j in range(7):
            a = j * 2 * pi / 7
            z = ease((u - 0.74) / 0.22)
            dot(268 + 36 * cos(a) * z, y + 36 * sin(a) * z, 23 * z, GOLD)
        dot(268, y, 23 * ease((u - 0.74) / 0.22), RUST)
    elif k in ("network", "orbit"):
        for j in range(135):
            dot(rng.integers(0, 540), rng.integers(0, 960), 1, CREAM)
        if k == "orbit":
            dot(270, 404, 58, GOLD)
            dot(263, 401, 49, CREAM)
            for j, col in enumerate([MINT, RUST, (235, 155, 81)]):
                r = 104 + 65 * j
                a = (3.2 - j * 0.85) * pi * u + j * 3
                oval(270, 404, r, r * 0.65, (134, 100, 66), 2)
                x = 270 + r * cos(a)
                y = 404 + r * 0.65 * sin(a)
                dot(x, y, 16 + 7 * j, col)
                dot(x - 4, y - 5, 6, CREAM)
        else:
            nodes = [(rng.integers(51, 489), rng.integers(181, 599)) for j in range(18)]
            for x, y in nodes:
                for a, b in nodes:
                    if 0 < x - a < 183 and abs(y - b) < 144:
                        line(x, y, a, b, (111, 71, 54), 2)
                        v = (u * 2 + x * 0.013) % 1
                        dot(x + (a - x) * v, y + (b - y) * v, 4, MINT)
                dot(x, y, 10, CREAM)
    elif k == "pages":
        for s in [-1, 1]:
            for j in range(6):
                y = 302 - j * 5
                poly(
                    [
                        (270, y + 27),
                        (270 + s * 204, y),
                        (270 + s * 212, y + 229),
                        (270, y + 257),
                    ],
                    (151 + j * 12, 164 + j * 13, 180 + j * 13),
                )
            for j in range(8):
                line(
                    270 + s * 25,
                    y + 64 + j * 19,
                    270 + s * 173,
                    y + 42 + j * 19,
                    (134, 132, 119),
                    3,
                )
        a = pi * ease((u - 0.1) / 0.8)
        x = 270 + 203 * cos(a)
        poly(
            [(270, 299), (x, 272 - 82 * sin(a)), (x, 499 - 86 * sin(a)), (270, 529)],
            CREAM,
        )
    elif k == "clock":
        dot(270, 409, 209, GOLD)
        dot(270, 409, 194, CREAM)
        for j in range(60):
            a = j * pi / 30
            r = 158 if j % 5 == 0 else 176
            line(
                270 + r * sin(a),
                409 - r * cos(a),
                270 + 183 * sin(a),
                409 - 183 * cos(a),
                INK,
                4,
            )
        for a, r, col in [(u * 6.28, 158, RUST), (1.13 + u * 0.53, 104, INK)]:
            line(270, 409, 270 + r * sin(a), 409 - r * cos(a), col, 10)
        dot(270, 409, 14, INK)
    elif k == "sound":
        for j in range(68):
            x = 3 + 8 * j
            v = math.exp(-(((x - 270) / 171) ** 2))
            h = 16 + v * 171 * abs(sin(x * 0.061 + u * 19) * cos(x * 0.011 - 11 * u))
            line(x, 409 - h, x, 409 + h, MINT if j % 3 else GOLD, 5)
    g = np.clip(g.astype(np.int16) + NOISE, 0, 255).astype(np.uint8)
    alpha = min(1, u * 12, (1 - u) * 12)
    return cv.addWeighted(frame, 1 - alpha, cv.resize(g, (1080, 1920)), alpha, 0)
