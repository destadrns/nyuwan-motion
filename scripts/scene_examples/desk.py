"""Editable example. Change the choreography and artwork for the new story."""

from math import cos, pi, sin

from PIL import Image, ImageDraw
from scene_examples.materials import dot, rng, stock, txt
from scene_studio import film, smooth

paper = stock([197, 180, 147], [58, 64, 74], 6)
ink = "#272622"
rust = "#982e19"
pts = [(545, 744)]
for i in range(14):
    a = i * pi / 7
    pts.append((540 + 371 * cos(a), 759 + 202 * sin(a)))
for i in range(61):
    a = i * pi * 2 / 61
    pts.append(
        (
            540 + float(rng.uniform(470, 560)) * cos(a),
            759 + float(rng.uniform(340, 417)) * sin(a),
        )
    )


def draw(t, u):
    im = paper.copy()
    d = ImageDraw.Draw(im)
    # progressively expose a broader section of one printed page
    shift = round(466 * smooth((t - 1.68) / 1.33))
    d.line((68, 291 - shift, 1012, 291 - shift), ink, 6)
    d.line((68, 303 - shift, 1012, 303 - shift), ink, 2)
    txt(im, 73, 245 - shift, "BURSA TRANSFER", 44, ink, "sans", "lm")
    txt(im, 1002, 245 - shift, "Rumor", 48, rust, "book", "rm")
    for i, p in enumerate(pts[1:], 1):
        x, y = p
        y -= shift
        xx, yy = pts[0 if i <= 14 else 1 + int((i - 15) * 14 / 61 + 0.5) % 14]
        yy -= shift
        f = smooth((t - (0 if i <= 14 else 0.48) - (i * 13 % 17) / 27) / 0.57)
        if f:
            d.line((xx, yy, xx + (x - xx) * f, yy + (y - yy) * f), rust, 3)
            dot(
                d,
                xx + (x - xx) * f,
                yy + (y - yy) * f,
                round((11 if i <= 14 else 6) * f),
                rust,
            )
    # centre headline interrupts printer's lines
    d.rectangle((0, 619 - shift, 1080, 860 - shift), fill=None)
    tile = paper.crop((70, 620, 1010, 864))
    im.paste(tile, (70, 620 - shift))
    txt(im, 540, 731 - shift, "KIBOY KE RRQ?", 144, ink, "display")
    y = 1230 - shift
    if t > 1.95:
        d.line((70, y, 1010, y), ink, 3)
    if t > 2.69:
        txt(im, 76, y + 91, "Tanda tangan", 68, ink, "book", "lm")
    if t > 2.83:
        d.line((80, y + 275, 995, y + 275), ink, 3)
    if t > 3.24:
        txt(im, 76, y + 344, "Harga", 53, ink, "book", "lm")
    txt(
        im,
        990,
        y + 344,
        "Belum sepakat"[: round(13 * smooth((t - 4.0) / 0.64))],
        51,
        rust,
        "sans",
        "rm",
    )
    # macro fountain pen with textured metallic nib, stops short
    x = 497 + int(620 * (1 - smooth((t - 2) / 1.04))) + 6 * sin(4 * t)
    tip = y + 211 + 16 * sin(3 * t)
    nib = Image.new("RGBA", (340, 1170))
    g = ImageDraw.Draw(nib)
    g.rounded_rectangle((66, 0, 274, 922), radius=59, fill="#1a1e23")
    for j in range(81):
        l = int(30 + 58 * sin(pi * j / 81) ** 3)
        g.line((82 + j, 0, 82 + j, 865), fill=(l, l + 5, l + 9))
    for j in [767, 779, 839]:
        g.rectangle((65, j, 275, j + 9), fill="#daa154")
    g.polygon(
        [(89, 884), (251, 884), (274, 982), (170, 1160), (66, 982)], fill="#ad7337"
    )
    g.polygon(
        [(110, 884), (212, 884), (224, 984), (170, 1160), (77, 980)], fill="#f7cf80"
    )
    g.polygon(
        [(110, 884), (138, 884), (145, 984), (170, 1160), (77, 980)], fill="#fff2c2"
    )
    g.line((170, 969, 170, 1164), fill=ink, width=5)
    dot(g, 170, 969, 12, ink)

    layer = Image.new("RGBA", (1600, 2200))
    layer.paste(nib, (int(x - 170), int(tip - 1160)))
    layer = layer.rotate(-38, center=(x, tip), resample=Image.Resampling.BILINEAR).crop(
        (0, 0, 1080, 1920)
    )
    from PIL import ImageFilter

    sh = (
        layer.getchannel("A")
        .resize((108, 192))
        .filter(ImageFilter.GaussianBlur(2))
        .resize(im.size)
        .point(lambda v: v * 0.33)
    )
    im.paste("#423321", (38, 48, 1118, 1968), sh)
    im.paste(layer, (0, 0), layer)
    return im


if __name__ == "__main__":
    film("desk.mp4", 5.5, draw)
