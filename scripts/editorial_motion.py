"""Borderless editorial inserts. Each reveal is timed by the editor in clip seconds."""
import math
import cv2 as cv
import numpy as np
from PIL import Image, ImageDraw

from v2_captions import subtitle_font

PALETTES = {
    "night": ("#101d2c", "#fff6df", "#f1b750"),
    "print": ("#f4e8d2", "#202225", "#a73526"),
    "forest": ("#0e302b", "#f9f5e5", "#92dfa4"),
}
COUNTS = {"ink-trail": (2, 3, 4), "relay": (2, 3), "wipe": (2,), "fork": (3,)}


def validate_editorial(e):
    style = e.get("style")
    steps = e.get("steps")
    if not isinstance(style, str) or style not in COUNTS or e.get("palette", "night") not in PALETTES:
        raise ValueError("Unknown editorial style or palette")
    if not isinstance(steps, list) or len(steps) not in COUNTS[style]:
        raise ValueError("Step count must match the editorial composition")
    if not 1 <= e["end"] - e["start"] <= 4.5:
        raise ValueError("Keep editorial inserts between 1 and 4.5 seconds")
    previous = None
    for step in steps:
        if not isinstance(step, dict) or not {"at", "label"} <= step.keys():
            raise ValueError("Each step needs at and label")
        at, label = step["at"], step["label"]
        earliest = previous + .5 if previous is not None else e["start"]
        if type(at) not in (int, float) or not earliest <= at <= e["end"] - .5:
            raise ValueError("Separate spoken anchors by at least half a second")
        if not isinstance(label, str) or not label.strip() or not label.isprintable() or len(label) > 24:
            raise ValueError("Use a short single-line label")
        if subtitle_font(56).getlength(label) > (370 if style == "fork" else 660):
            raise ValueError("Label too wide for this composition")
        previous = at
    if steps[0]["at"] - e["start"] > .25:
        raise ValueError("Start near the first spoken anchor")


def editorial(e, now):
    bg, fg, accent = PALETTES[e.get("palette", "night")]
    steps, style = e["steps"], e["style"]
    im = Image.new("RGB", (1080, 1920), bg)
    draw = ImageDraw.Draw(im)
    font = subtitle_font(56)

    def reveal(at, length=.32):
        u = min(1, max(0, (now - at) / length))
        return u * u * (3 - 2 * u)

    def label(i, x, y, color):
        step = steps[i]
        u = reveal(step["at"], .21)
        if u:
            draw.text((x, y + 18 * (1-u)), step["label"], font=font, anchor="mm", fill=color)

    def trace(points, u, width=7):
        # Follow the path, not its bounding rectangle.
        lengths = [math.dist(a,b) for a,b in zip(points, points[1:])]
        distance = u * sum(lengths)
        for j, length in enumerate(lengths):
            if distance <= length or j == len(lengths)-1:
                break
            distance -= length
        tip = tuple(a+(b-a)*distance/max(length,1e-9) for a,b in zip(points[j], points[j+1]))
        draw.line(points[:j+1]+[tip], fill=accent, width=width, joint="curve")
        x,y = tip
        draw.ellipse((x-11,y-11,x+11,y+11), fill=accent)

    if style == "wipe":
        u = reveal(steps[1]["at"]-.3, .34)
        y = 1230 - 440*u
        draw.polygon([(0,y+84),(1080,y-84),(1080,y+220),(0,y+388)], fill=accent)
        label(0, 503, 679-100*u, fg)
        label(1, 503, 959+52*(1-u), bg)
    elif style == "fork":
        label(0, 500, 482, fg)
        for i,x in enumerate((290,710),1):
            u = reveal(steps[i]["at"]-.25, .36)
            if u:
                trace([(500+(x-500)*q*q*(3-2*q),566+344*q)
                       for q in np.linspace(0,1,33)], u)
                label(i, x, 985, fg)
    else:
        distance = 556/(len(steps)-1)
        for i,step in enumerate(steps):
            y = 480+i*distance
            if i:
                u = reveal(step["at"]-.34, .37)
                if u:
                    if style == "relay":
                        trace([(500,y-distance+61),(500,y-62)],u,10)
                        if u == 1:
                            draw.polygon([(477,y-84),(523,y-84),(500,y-50)],fill=accent)
                    else:
                        trace([(166-38*math.sin(math.pi*j/30), y-distance+40+(distance-80)*j/30)
                               for j in range(31)],u)
            if style == "ink-trail":
                if now >= step["at"]:
                    draw.text((166,y),f"{i+1:02}",font=font,anchor="mm",fill=accent)
                label(i, 555, y, fg)
            else:
                label(i, 500, y, accent if i == len(steps)-1 else fg)
    return cv.cvtColor(np.asarray(im), cv.COLOR_RGB2BGR)
