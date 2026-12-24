"""Live accents in portrait coordinates, composited under the subject matte."""

from math import sin, cos, pi
from scene_studio import smooth
from scene_examples.tabletop import trail, curve, orbit

MODES = {"pulse", "dove", "laurel", "synapse", "ascent"}


def paint(d, mode, x, y, side, u, ink, lift):
    white = (255, 247, 214)
    y = max(328, min(y, 595))
    if mode == "pulse":
        pts = []
        for i in range(541):
            h = i % 128
            wave = (
                max(0, 1 - abs(h - 52) / 6) * -117
                + max(0, 1 - abs(h - 60) / 5) * 63
                + max(0, 1 - abs(h - 25) / 13) * -23
            )
            pts.append((2 * i, y + wave + 8 * sin(i * 0.06)))
        a, b = trail(d, pts, u * 1.25, ink, 7)
        for radius in (11, 24, 42):
            orbit(d, a, b, radius, white, 4)
    elif mode == "dove":
        # Paired articulated wings fold along a moving wrist. A slipstream fades behind.
        route = curve((-180, y + 204), (520, y - 364), (1260, y - 110), 240)
        if side < 0:
            route = [(1080 - a, b) for a, b in route]
        a, b = route[int(u * 239)]
        for j in range(3):
            pts = route[max(0, int(u * 239) - 50 - j * 7) : max(0, int(u * 239) - 14)]
            if len(pts) > 2:
                d.line([(p, q + 14 * j) for p, q in pts], (*ink, 146), 4)
        phase = sin(10 * pi * u)
        for k in (-1, 1):

            def pt(dx, dy):
                return (a + dx * side, b + dy)

            if k == 1:
                d.polygon(
                    [pt(-32, -7), pt(-141, -27), pt(-133, 12), pt(-18, 20)], "#c6d9e4"
                )
                d.ellipse((a - 77, b - 31, a + 74, b + 32), fill="#f3f4ef")
                d.ellipse(
                    (a + 61 * side - 32, b - 48, a + 61 * side + 32, b + 6),
                    fill="white",
                )
                d.polygon([pt(83, -30), pt(117, -17), pt(87, -12)], ink)
                d.ellipse(
                    (a + 70 * side - 5, b - 32, a + 70 * side + 5, b - 22),
                    fill="#313941",
                )
            for j in range(10):
                v = j / 9
                wrist = pt(-16 + 76 * v, -62 * phase - 18 * k)
                tip = pt(-158 + 169 * v, -phase * (112 + 62 * v) - 19 * k)
                d.polygon(
                    [
                        pt(-52 + 42 * v, 9),
                        wrist,
                        tip,
                        (tip[0] - side * 14, tip[1] + 18),
                    ],
                    fill=("#94aac0" if k < 0 else ("#cfdce5" if j < 5 else "#fefcf4")),
                )
                d.line([wrist, tip], ("#adb9ce" if k < 0 else "#fffdf5"), 3)
    elif mode == "laurel":
        for sign in (-1, 1):
            path = curve(
                (540 + sign * 132, y + 219),
                (540 + sign * 574, y + 50),
                (540 + sign * 298, y - 286),
            )
            trail(d, path, u * 1.55, ink, 6)
            for j in range(12):
                k = smooth((u - 0.043 * j) * 8)
                if not k:
                    continue
                a, b = path[5 + j * 7]
                for f in (-1, 1):
                    p = curve(
                        (a, b),
                        (a + sign * f * 14 * k, b - 45 * k),
                        (a + sign * f * 63 * k, b - 70 * k),
                        15,
                    )
                    q = curve(p[-1], (a + sign * f * 55 * k, b - 7 * k), (a, b), 15)
                    d.polygon(p + q, fill=white if (j + int(12 * u)) % 8 == 0 else ink)
                    d.line([p[0], p[-1]], "#b88330", 2)
    elif mode == "synapse":
        for j in range(8):
            a = j * pi / 4 + u * 0.26
            for sign in (-1, 1):

                def pt(t, r):
                    return x + cos(t) * r, y + sin(t) * r * 1.2

                p = curve((x, y), pt(a + 0.23, 74), pt(a, 132))
                p += curve(
                    p[-1],
                    pt(a + 0.21 * sign, 151),
                    pt(a + 0.24 * sign, 198 + 21 * sin(j * 3 + u * 5)),
                )
                c = white if j % 3 == 0 else ink
                A, B = trail(d, p, (u - j * 0.025) * 2, c, 4)
                orbit(d, A, B, 7, c, 4)
                a1, b1 = p[int(179 * ((u * 1.7 + j * 0.17) % 1))]
                if u > 0.49:
                    orbit(d, a1, b1, 9, white, 7)
        orbit(d, x, y, 24 + 6 * sin(u * 19), white, 7)
    elif mode == "ascent":
        # Independent step treads and an arrow respond to the speaker's sweep.
        for i in range(13):
            z = i + u * 5 + lift
            a = 1080 - (z * 78) % 1248
            b = y + (a - 540) * 0.46
            d.line([(a, b), (a + 78, b), (a + 78, b + 36)], ink, 6)
        a = x
        b = y + (a - 540) * 0.46 - 94 - 26 * lift
        d.line((a + 67, b + 30, a - 67, b - 30), white, 9)
        d.line([(a - 53, b + 12), (a - 67, b - 30), (a - 26, b - 47)], white, 10)
