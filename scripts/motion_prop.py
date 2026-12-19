"""Build an articulated prop from physical attributes. No topic or transcript matching."""

import math
import re

INK = "#182130"
LIGHT = "#fff3d6"


def build(prop):
    color = prop["color"]
    if not re.fullmatch("#[0-9a-fA-F]{6}", color):
        raise ValueError("Use a six-digit hex color")

    def tint(target, weight):
        return "#" + "".join(
            f"{round(int(color[i : i + 2], 16) * (1 - weight) + target * weight):02x}"
            for i in (1, 3, 5)
        )

    low, high = tint(20, 0.40), tint(255, 0.48)
    motion, body, joint = prop["motion"], prop["body"], prop["attachment"]
    if motion == "rise" and joint in ("cord-above", "string-below") and body == "disc":
        body = "oval"
    w, h = {
        "round": (72, 72),
        "oval": (66, 84),
        "disc": (88, 36),
        "drop": (58, 74),
        "diamond": (68, 78),
        "box": (80, 55),
        "cylinder": (57, 77),
    }[body]
    material = prop["material"]
    if material not in ("wooden", "matte", "metallic", "glossy"):
        raise ValueError("Unknown material")
    if joint == "cord-above" and motion != "swing":
        joint = "string-below" if motion == "rise" else "none"

    # Sample damped arcs and free fall at equal time intervals.
    def pose(t):
        x, y, s, a = 270, 433, 1, 0
        if motion == "swing":
            y = 282
            a = 35 * math.cos(t * math.pi * 3) * math.exp(-0.35 * t)
        elif motion == "rise":
            x += 34 * math.sin(2 * math.pi * t - 1)
            y = 484 - 155 * t
            a = 7 * math.sin(t * math.pi * 2)
        elif motion == "fall":
            drop = min(1, t / .6875)
            y = 302 + 248 * drop**2
            a = 9 * math.sin(math.pi * drop)
        elif motion == "bounce":
            # Contacts coincide with sampled keys; each rebound loses energy.
            y = 352 + 198 * min(1, t / .375)**2
            for start, duration, height in ((.375,.375,49.5),(.75,.1875,12.375)):
                phase = max(0, min(1, (t-start)/duration))
                y -= 4*height*phase*(1-phase)
        elif motion in ("slide-left", "slide-right", "roll"):
            direction = -1 if motion == "slide-left" else 1
            phase = min(1, t / .875)
            x += direction * 135 * (1 - 2*(1-phase)**3*(1+3*phase))
            if motion == "roll":
                a = math.degrees((x - 135) / w)
        elif motion == "spin":
            a = 360 * t
        elif motion == "tilt":
            a = -27 * math.cos(3 * math.pi * t) * (1 - t)
        elif motion == "expand":
            s = 0.54 + 0.74 * math.sin(t * math.pi * 0.6)
        else:
            raise ValueError("Unknown motion")
        return [t, round(x, 2), round(y, 2), round(s, 3), round(a, 2)]

    keys = [pose(i / 32) for i in range(33)]
    offset = 220 if motion == "swing" else 0
    parts = []
    groups = []

    def paint(c, *coords, stroke=0):
        parts.append(
            [
                c,
                stroke,
                [
                    v + offset
                    if i % 2 and not (len(coords) == 4 and not stroke and i == 3)
                    else v
                    for i, v in enumerate(coords)
                ],
            ]
        )

    if offset:
        paint(INK, 0, -offset, 0, -h + 8, stroke=11)
        paint(LIGHT, 0, -offset, 0, -h + 8, stroke=4)
        paint(INK, 0, -offset, 14, 14)
        paint("#edb45d", 0, -offset, 9, 9)
        paint(INK, 0, -h, 15, 12)
    if joint == "string-below":
        # Keep the root welded to the moving knot, let the free end lag.
        tail = []
        for t, x, y, s, a in keys:
            r = math.radians(a)
            tail.append(
                [
                    t,
                    x - (h + 10) * math.sin(r),
                    y + (h + 10) * math.cos(r),
                    1,
                    a + 12 * math.sin(t * math.tau - 1),
                ]
            )
        line = [z for j in range(16) for z in (round(7 * math.sin(j * 0.39)), j * 5)]
        groups.append(
            dict(keys=tail, linear=True, shapes=[[INK, 6, line], [LIGHT, 2, line]])
        )
    elif joint == "stem":
        paint("#485e3b", 0, -h + 10, 8, -h - 29, stroke=9)
        paint("#8bc974", 26, -h - 20, 23, 10)
    elif joint in ("handle", "ring"):
        dx, dy = (w, 0) if joint == "handle" else (0, -h)
        loop = [
            z
            for j in range(25)
            for z in (
                round(dx + 30 * math.cos(j * math.pi / 12)),
                round(dy + 30 * math.sin(j * math.pi / 12)),
            )
        ]
        paint(INK, *loop, stroke=17)
        paint(high, *loop, stroke=8)
    elif joint == "wheels":
        for sign in (-1, 1):
            paint(INK, sign * 48, h, 25, 25)
            paint(LIGHT, sign * 48, h, 12, 12)
            paint(low, sign * 48, h, 6, 6)
    elif joint == "fins":
        for sign in (-1, 1):
            paint(low, sign * w, 0, sign * (w + 26), h + 9, 0, h - 15)
    elif joint not in ("none", "cord-above"):
        raise ValueError("Unknown attachment")

    if body == "diamond":
        paint(INK, -w, 0, 0, -h, w, 0, 0, h)
        paint(color, -w + 8, 0, 0, -h + 8, w - 8, 0, 0, h - 8)
        paint(high, -w + 8, 0, 0, -h + 8, 0, 0)
        paint(low, 0, 0, w - 8, 0, 0, h - 8)
    elif body in ("box", "cylinder"):
        for d, c in [(5, INK), (0, color)]:
            paint(c, -w - d, -h - d, w + d, -h - d, w + d, h + d, -w - d, h + d)
            if body == "cylinder":
                paint(c, 0, h, w + d, 16 + d)
                paint(c, 0, -h, w + d, 16 + d)
        paint(low, w - 22, -h, w, -h, w, h, w - 22, h)
        paint(high, -w + 12, -h + 4, -w + 12, h - 7, stroke=8)
        if body == "cylinder":
            paint(INK, 0, -h, w + 4, 18)
            paint(high, 0, -h, w, 13)
    else:
        for d, c in [(5, INK), (0, low), (-4, color)]:
            if body == "drop":
                paint(c, 0, -h - d, -w - d, 17, w + d, 17)
                paint(c, 0, 17, w + d, h - 17 + d)
            else:
                paint(c, 0, min(0, d), w + d, h + d)
        paint(high, -w // 3, -h // 5, w // 5, h // 5)
        paint(LIGHT, -w // 3 - 3, -h // 5 - 3, w // 10, h // 10)
        if material in ("metallic", "glossy"):
            paint(high, w // 2, h // 3, 6, 6)
            arc = [
                v
                for j in range(12)
                for v in (
                    round(0.83 * w * math.cos(0.5 + j * 0.08)),
                    round(0.81 * h * math.sin(0.5 + j * 0.08)),
                )
            ]
            paint(high, *arc, stroke=4)
    if joint == "string-below":
        paint(INK, -14, h + 17, 0, h - 7, 14, h + 17)
        paint(color, -8, h + 13, 0, h, 8, h + 13)
    groups.append(dict(keys=keys, shapes=parts, linear=True))
    return groups
