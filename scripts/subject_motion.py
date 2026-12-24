"""Stage graphics in the negative space of a live 1080x1920 portrait."""

from math import pi, cos, sin
import cv2 as cv
import numpy as np
from PIL import Image, ImageDraw, ImageColor
from scene_studio import font, smooth
import gesture_light
from scene_examples import accents

HEIGHT = 1080
MODES = {"split", "daylight", "thread", "return", "focus", "sunrise"} | accents.MODES


def validate(beat):
    if "gesture" in beat and beat["gesture"] != "auto":
        gesture_light.validate(beat)
    if beat.get("mode") == "object":
        if (
            not isinstance(beat.get("prop"), str)
            or not beat["prop"].lower().endswith(".png")
            or "gesture" not in beat
        ):
            raise ValueError("Use a transparent local PNG prop and a measured gesture")
        if (
            type(beat.get("turn", 0)) not in (float, int)
            or not -180 <= beat.get("turn", 0) <= 180
        ):
            raise ValueError("turn must be in degrees within +/-180")
    elif "prop" in beat or "turn" in beat:
        raise ValueError("Use object mode for a gesture-driven prop")
    if beat.get("mode") not in MODES | {"object"} or beat.get("behind") is not True:
        raise ValueError("Surround needs a supported mode and behind=true")
    if beat["end"] - beat["start"] < 1.2 or any(
        k in beat for k in ("photo", "layout", "kicker")
    ):
        raise ValueError("Allow at least 1.2 s for an independent surround beat")
    label = beat.get("label", "")
    if label and (
        not isinstance(label, str)
        or beat["mode"] not in ("split", "return")
        or len(label.splitlines()) != 1
        or not label.strip()
        or len(label) > 14
    ):
        raise ValueError("Use a short spoken label only for split or return")


def track(masks, mode, label, cuts):
    """Lock the side over a shot. Follow sustained travel, ignore head jitter."""
    points = []
    for i, packed in masks.items():
        if points and i in cuts:
            raise ValueError("End surround before the camera cut")
        a = (
            cv.resize(
                cv.imdecode(packed, cv.IMREAD_GRAYSCALE),
                (180, 320),
                interpolation=cv.INTER_AREA,
            )
            > 100
        )
        rows = np.flatnonzero(a.sum(axis=1) >= 5)
        if not len(rows):
            raise ValueError("No foreground")
        top = rows[0]
        band = a[top + 10 : min(top + 84, 137)]
        cols = np.flatnonzero(band.mean(axis=0) > 0.2) if len(band) else []
        if len(cols) < 18:
            raise ValueError("No readable portrait silhouette")
        points.append([cols[0] * 6, (cols[-1] + 1) * 6, top * 6])
    if not points:
        raise ValueError("Missing speaker track")
    p = np.asarray(points, dtype="f")
    left, right = np.percentile(p[:, 0], 10), 1080 - np.percentile(p[:, 1], 90)
    side = 1 if right >= left else -1
    if max(left, right) < 144 or (
        mode in ("split", "return") and min(left, right) < 88
    ):
        raise ValueError("Insufficient side space, reframe or choose another shot")
    if label and p[:, 2].min() < 154:
        raise ValueError("Remove label or choose more headroom")
    center = np.median(p, axis=0)
    slow = cv.GaussianBlur(p, (1, 15), 0, sigmaY=3, borderType=cv.BORDER_REPLICATE)
    delta = slow - center
    path = center + np.sign(delta) * np.maximum(0, np.abs(delta) - 12) * 0.74
    info = dict(
        side="right" if side > 0 else "left",
        minimumSideSpace=round(float(max(left, right))),
        travel=round(float(np.ptp(path[:, :2].mean(axis=1)))),
        mode=mode,
    )
    return (
        dict(zip(masks, [(float(a), float(b), float(y), side) for a, b, y in path])),
        info,
    )


def stroke(d, points, k, ink, width=5):
    n = round(min(max(0, k), 1) * (len(points) - 1))
    if n:
        d.line(points[: n + 1], ink, width, joint="curve")
    return points[n]


def circle(d, x, y, r, c):
    d.ellipse((x - r, y - r, x + r, y + r), fill=c)


def load_prop(path):
    with Image.open(path, formats=["PNG"]) as im:
        if (
            max(im.size) > 4096
            or im.mode != "RGBA"
            or im.getchannel("A").getextrema() != (0, 255)
        ):
            raise ValueError(
                "Prop needs transparent background and opaque detail, up to 4096px"
            )
        im.thumbnail((600, 600), Image.Resampling.LANCZOS)
        return im.copy()


def paint(frame, beat, t, matte, pose, color, prop=None):
    if matte is None:
        raise ValueError("Never draw over an unsegmented subject")
    l, r, top, side = pose
    cx = (l + r) * 0.5
    cy = top + 292
    x0 = (1080 + r) / 2 if side > 0 else l / 2
    mode = beat["mode"]
    dt = t - beat["start"]
    u = dt / (beat["end"] - beat["start"])
    strength = smooth(dt / 0.28) * smooth((beat["end"] - t) / 0.34)
    if not strength:
        return
    ink = ImageColor.getrgb(color)
    white = (255, 248, 226)
    image = Image.new("RGBA", (1080, HEIGHT))
    d = ImageDraw.Draw(image)
    accent = ink
    lift = smooth(u / 0.8)
    pulse = 0
    if "gesture" in beat:
        tip, lift, pulse = gesture_light.sample(beat["gesture"], t)
        gesture_light.spill(frame, matte, tip, pulse, ink, strength)
    if mode in accents.MODES:
        accents.paint(d,mode,x0,cy,side,u,ink,lift)
    elif mode == "object":
        size = int(
            min(388, 1.84 * min(x0, 1080 - x0)) * (0.89 + 0.11 * smooth(u / 0.26))
        )
        sprite = prop.rotate(
            -lift * beat.get("turn", 0), Image.Resampling.BICUBIC, expand=True
        )
        scale = size / max(prop.size)
        sprite = sprite.resize(
            tuple(max(1, round(s * scale)) for s in sprite.size),
            Image.Resampling.LANCZOS,
        )
        x = x0 - side * 32 * (1 - smooth(u / 0.31))
        y = max(350, cy) + 78 * (1 - lift)
        image.alpha_composite(
            sprite, (round(x - sprite.width / 2), round(y - sprite.height / 2))
        )
    elif mode == "sunrise":
        x = x0 - side * 32 * (1 - smooth(u / 0.6))
        y = 534 - 145 * smooth(u / 0.54) - 112 * lift
        radius = min(97, min(x, 1080 - x) * 0.56)
        gesture_light.dawn(d, x, y, radius, side, u, lift, ink)
    elif mode == "daylight":
        # A low morning sun rises from behind the hair into the larger opening.
        k = smooth(u / 0.78)
        x = cx + (x0 - cx) * (0.36 + 0.64 * k)
        y = cy + 100 - 305 * k
        rad = min(90, abs(x0 - (1080 if side > 0 else 0)) * 0.58)
        for i in range(20):
            a = i * pi / 10 + 0.46 * u
            length = (53 if i % 2 else 84) * smooth(u / 0.35)
            d.line(
                [
                    (x + cos(a) * s, y + sin(a) * s)
                    for s in (rad + 16, rad + 16 + length)
                ],
                (*ink, 205),
                5,
            )
        for j in range(int(rad), 0, -2):
            circle(d, x, y, j, tuple(round(v + (255 - v) * (1 - j / rad)) for v in ink))
        for j in range(12):
            circle(
                d,
                x + side * 105 * sin(j * 7 + u),
                y + 190 + (j * 61 - 120 * u) % 430,
                2 + j % 4,
                (*white, 140),
            )
    elif mode == "thread":
        # A moving needle pulls the free end through a curved running stitch.
        path = []
        for v in np.linspace(0, 1, 251):
            angle = pi * (1.13 - 1.95 * v)
            path.append(
                (
                    cx + side * ((r - l) / 2 + 137) * cos(angle),
                    cy + 382 * sin(angle) + 250 * v,
                )
            )
        n = int(250 * smooth(u / 0.86))
        for j in range(0, n, 5):
            d.line(path[j : min(n, j + 3) + 1], white, 5)
        x, y = path[n]
        a, b = path[max(0, n - 1)]
        theta = np.arctan2(y - b, x - a)
        d.line((x, y, x + 88 * cos(theta), y + 88 * sin(theta)), ink, 8)
        circle(d, x, y, 9, ink)
        circle(d, x, y, 4, (72, 27, 42))
        for j in range(4):
            yy = cy + 55 * j
            xx = x0 + side * 52
            d.line((xx, yy, xx - side * (56 if j % 3 == 0 else 26), yy), (*ink, 195), 4)
    elif mode == "focus":
        # The four corners settle around the subject, never on the eyes.
        pad = 45 + 88 * (1 - smooth(u / 0.37))
        for sign in [-1, 1]:
            x = np.clip((r if sign > 0 else l) + sign * pad, 48, 1032)
            for vert in [-1, 1]:
                y = cy + vert * (244 + pad * 0.5)
                d.line([(x - sign * 65, y), (x, y), (x, y - vert * 65)], ink, 7)
        circle(d, x0, cy, 13 + 3 * sin(u * 9), ink)
        circle(d, x0, cy, 6, white)
    elif mode == "return":
        # The far arc passes behind the speaker. Only the two ends are visible.
        path = [
            (cx + ((r - l) / 2 + 110) * cos(a), cy + 236 * sin(a) + 65 * cos(a))
            for a in np.linspace(pi, 2 * pi, 241)
        ]
        for j in range(0, 240, 6):
            d.line(path[j : j + 3], (*white, 172), 4)
        k = smooth(u / 0.47) - smooth((u - 0.52) / 0.44)
        x, y = stroke(d, path, k, ink, 7)
        for xx, yy in (path[0], path[-1]):
            d.ellipse((xx - 29, yy - 29, xx + 29, yy + 29), outline=ink, width=4)
        circle(d, x, y, 17, white)
    else:
        for sign, c in [(-1, ink), (1, (130, 232, 220))]:
            for j in range(2):
                path = [
                    (
                        cx + sign * v * 600,
                        cy + 62 + j * 32 + sign * 142 * smooth(v) * sin(v * 4 + u * 3),
                    )
                    for v in np.linspace(0, 1, 171)
                ]
                x, y = stroke(
                    d, path, smooth((u - j * 0.045) / 0.55), c, 6 if not j else 2
                )
                circle(d, x, y, 10 if not j else 4, white)
    if beat.get("label"):
        label = beat["label"].upper()
        face = font(
            min(210, int(69600 / font(100, "display").getlength(label))), "display"
        )
        y = max(115, min(top - 43, 235)) + 75 * (1 - smooth(dt / 0.42))
        # Reserve the top left for the channel mark, including longer place names.
        x = max(np.clip(cx, 504, 576), 220 + face.getlength(label) / 2)
        d.text((x, y), label, font=face, fill=white, anchor="mm", stroke_width=1)
    pix = np.asarray(image)
    a = pix[:, :, 3].astype("f") / 255
    if mode == "sunrise":
        a *= np.clip((825 - np.arange(HEIGHT, dtype="f")) / 182, 0, 1)[:, None]
        a *= np.clip((330 - np.abs(np.arange(1080, dtype="f") - x)) / 108, 0, 1)
    # Diffuse light on the set only. Preserve the speaker, including fine hair.
    glow = cv.GaussianBlur(
        cv.resize(a, (180, 180), interpolation=cv.INTER_AREA), (0, 0), 4
    )
    glow = cv.resize(glow, (1080, HEIGHT))[:, :, None]
    roi = frame[:HEIGHT]
    depth = np.clip((HEIGHT - np.arange(HEIGHT, dtype="f")) / 290, 0, 1)[:, None, None]
    alpha = (1 - matte[:HEIGHT, :, None]) * depth * strength
    base = roi.astype("f")
    soft = cv.resize(
        cv.GaussianBlur(cv.resize(roi, (270, 270)), (0, 0), 2), (1080, HEIGHT)
    )
    bg = (
        soft * 0.34
        + base * 0.14
        + np.array([15, 10, 8], dtype="f")
        + glow * np.array(accent[::-1], dtype="f") * 0.85
    )
    if mode == "sunrise":
        bg += gesture_light.sunlight(x, y, lift) * np.array([38, 112, 212], dtype="f")
    if pulse:
        bg += glow * np.array(ink[::-1], dtype="f") * pulse
    bg = bg * (1 - a[:, :, None]) + pix[:, :, 2::-1] * a[:, :, None]
    roi[:] = np.clip(base + (bg - base) * alpha, 0, 255).astype("uint8")
