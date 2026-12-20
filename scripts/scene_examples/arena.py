"""Editable example. Change the choreography and artwork for the new story."""


from PIL import Image, ImageDraw
from scene_examples.materials import dot, rng, stock
from scene_studio import film, font, smooth

back = stock([11, 16, 30], [25, 24, 46], 3)
gold = "#ffd382"
ice = "#95e7f9"
d = ImageDraw.Draw(back)


def tile(x, y, r, depth, top, side, shade):
    p = [(x - r, y), (x, y - r * 0.56), (x + r, y), (x, y + r * 0.56)]
    d.polygon([p[0], p[3], (x, y + r * 0.56 + depth), (x - r, y + depth)], fill=side)
    d.polygon([p[2], p[3], (x, y + r * 0.56 + depth), (x + r, y + depth)], fill=shade)
    d.polygon(p, top, outline="#657087", width=2)


tile(540, 900, 735, 74, "#354462", "#18253b", "#131829")
for j in range(7):
    for i in range(7):
        x = 540 + 102 * (i - j)
        y = 900 + (i + j - 6) * 57
        h = 0 if abs(i - j) <= 1 else int(rng.uniform(8, 61))
        tile(x, y - h, 97, h + 12, "#525d77" if h else "#797884", "#2f3856", "#202841")
        if h > 14:
            for z in range(7):
                X = x + rng.integers(-40, 40)
                Y = y - h + rng.integers(-22, 24)
                d.polygon([(X - 8, Y), (X, Y - 33), (X + 9, Y)], fill="#26334a")
                d.polygon([(X - 8, Y), (X, Y - 33), (X, Y + 4)], fill="#435470")
for x, y in [(169, 881), (903, 882), (540, 578)]:
    for r, h in [(52, 23), (39, 82), (44, 18)]:
        tile(x, y - h, r, h, "#8a92a2", "#58617a", "#373f59")
        y -= h


def piece(im, x, y, base, col, light, role):
    d = ImageDraw.Draw(im, "RGBA")
    d.ellipse((x - 66, y - 17, x + 102, y + 46), fill=(8, 13, 33, 122))
    for z, r in [(0, 68), (12, 67), (21, 59), (34, 48)]:
        d.ellipse(
            (x - r, y - z - r * 0.38, x + r, y - z + r * 0.38),
            fill=base,
            outline=col,
            width=3,
        )
    for a in range(69):
        r = 25 + 24 * (a / 68) ** 2
        d.line((x - r, y - 105 + a, x + r, y - 105 + a), fill=base, width=3)
        d.line((x - r + 3, y - 105 + a, x - r * 0.24, y - 105 + a), fill=col, width=3)
    for h, r, c in [(102, 38, base), (111, 40, col), (119, 33, light)]:
        d.ellipse((x - r, y - h - 11, x + r, y - h + 12), fill=c)
    if role == 0:
        for j in range(42):
            v = j / 42
            p = tuple(
                int(a * (1 - v) + b * v)
                for a, b in zip(bytes.fromhex(base[1:]), bytes.fromhex(light[1:]))
            )
            dot(d, x - j * 0.31, y - 158 - j * 0.36, 43 - j, p)
    else:
        d.polygon(
            [
                (x - 48, y - 175),
                (x - 35, y - 122),
                (x + 34, y - 122),
                (x + 48, y - 175),
                (x + 20, y - 155),
                (x, y - 196),
                (x - 20, y - 155),
            ],
            fill=col,
            outline=light,
            width=3,
        )
        d.polygon([(x - 34, y - 131), (x, y - 175), (x + 34, y - 131)], fill=base)


def draw(t, u):
    im = back.copy()
    d = ImageDraw.Draw(im, "RGBA")
    a = smooth((t - 0.25) / 1.94)
    b = smooth((t - 1.23) / 1.57)
    f = smooth((t - 3.19) / 1.45)
    p = (252 + 184 * a + 88 * f, 952 - 85 * a - 74 * f)
    q = (810 - 161 * b + 88 * f, 1121 - 131 * b - 74 * f)
    for x, y, c, origin, v in [(*p, ice, (252, 952), a), (*q, gold, (810, 1121), b)]:
        d.line([origin, (x, y)], fill=c, width=7)
        dot(d, *origin, 10, c)
    if t > 2.4:
        for r in range(3):
            v = smooth((t - 2.42 - r * 0.16) / 1.15)
            X = 542 + f * 88
            Y = 933 - 74 * f
            d.arc(
                (X - 265 - r * 12, Y - 151 - r * 7, X + 265 + r * 12, Y + 151 + r * 7),
                135,
                135 + v * 360,
                fill=(255, 225, 151, 214 - r * 70),
                width=5 - r,
            )
    piece(im, *p, "#215581", "#50badd", ice, 0)
    piece(im, *q, "#93512b", "#e39b46", gold, 1)
    for (x, y), name, col, t0, off in [
        (p, "Rinz", ice, 0.13, 0),
        (q, "Demonkite", gold, 2.48, 110),
    ]:
        v = smooth((t - t0) / 0.4)
        if v:
            cy = y - 272 + 28 * (1 - v)
            d.text(
                (min(x + off, 795), cy),
                name,
                font=font(56),
                stroke_width=5,
                stroke_fill=(16, 21, 33, round(v * 222)),
                fill=tuple(bytes.fromhex(col[1:])) + (round(255 * v),),
                anchor="mm",
            )
    zoom = 1 + 0.088 * u
    return im.transform(
        im.size,
        Image.Transform.AFFINE,
        (1 / zoom, 0, 540 * (1 - 1 / zoom), 0, 1 / zoom, 880 * (1 - 1 / zoom)),
        Image.Resampling.BILINEAR,
    )


if __name__ == "__main__":
    film("arena.mp4", 5.2, draw)
