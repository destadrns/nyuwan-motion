"""Shot-space hand cues and layered light, measured on the final crop."""

import math
import numpy as np
import cv2 as cv


def validate(beat):
    points = beat["gesture"]
    if not isinstance(points, list) or not 2 <= len(points) <= 64:
        raise ValueError("Trace the same fingertip in at least two frames")
    previous = None
    for point in points:
        if (
            not isinstance(point, list)
            or len(point) != 3
            or not all(type(v) in (int, float) and math.isfinite(v) for v in point)
        ):
            raise ValueError("Each gesture sample needs edit seconds, x, y")
        t, x, y = point
        if not (beat["start"] <= t < beat["end"] and 0 <= x < 1080 and 0 <= y < 1920):
            raise ValueError("Gesture outside shot")
        if previous is not None and not 1 <= round(t * 30) - round(previous * 30) <= 12:
            raise ValueError("Sample hand movement every 1 to 12 frames")
        previous = t
    if np.linalg.norm(np.ptp(np.array(points)[:, 1:], axis=0)) < 42:
        raise ValueError("Protect a resting hand from decorative tracking")


def verify(masks, points):
    for t, x, y in points:
        i = round(t * 30)
        if i not in masks:
            raise ValueError("Gesture sample missing from shot")
        alpha = cv.imdecode(masks[i], cv.IMREAD_GRAYSCALE)
        col, row = int(x * alpha.shape[1] / 1080), int(y * alpha.shape[0] / 1920)
        if alpha[max(0, row - 12) : row + 13, max(0, col - 12) : col + 13].max() < 100:
            raise ValueError(f"Hand cue misses foreground at {t}s. Recheck final crop.")


def sample(points, t):
    times, x, y = np.array(points).T

    def xy(s):
        return np.array([np.interp(s, times, x), np.interp(s, times, y)])

    # A short trailing exposure softens changes in direction without moving the contact.
    tip = xy(t)
    lag = xy(t - 0.09)
    travel = np.linalg.norm(tip - lag)
    amount = np.clip(
        np.linalg.norm(lag - xy(times[0])) / np.linalg.norm(np.ptp([x, y], axis=1)),
        0,
        1,
    )
    return tip, amount, min(1.0, travel / 85)


def spill(frame, matte, tip, pulse, color, strength):
    # Keep the caption band clear. Only illuminate negative space beside the hand.
    if pulse <= 0:
        return
    x, y = tip
    x1, x2 = max(0, int(x) - 200), min(1080, int(x) + 201)
    y1, y2 = max(0, int(y) - 220), min(1920, int(y) + 201)
    yy, xx = np.ogrid[y1:y2, x1:x2]
    lane = np.maximum(np.abs(xx - 540) - 355, np.abs(yy - 1310) - 195)
    weight = np.exp(-((xx - x) ** 2 + (yy - y + 25) ** 2) / 9800) * np.clip(
        lane / 55, 0, 1
    )
    view = frame[y1:y2, x1:x2]
    light = weight * (1 - matte[y1:y2, x1:x2]) * strength * pulse
    view[:] = np.clip(view + light[:, :, None] * np.array(color[::-1]) * 0.76, 0, 255)


def dawn(d, x, y, r, side, u, lift, ink):
    """Engraved corona, atmospheric ridges and backlit clouds on separate planes."""
    ivory = (255, 248, 213)
    for j in range(48):
        theta = j * math.pi / 24 + 0.13 * u
        a = r + 14
        b = a + (26 if j % 2 else 64 if j % 6 else 100) * (0.54 + 0.46 * lift)

        def polar(rad, offset=0):
            return x + rad * math.cos(theta + offset), y + rad * math.sin(
                theta + offset
            )

        d.polygon([polar(a, -0.015), polar(b), polar(a, 0.015)], (*ink, 185))
    for radius in (r + 7, r + 11):
        d.ellipse(
            (x - radius, y - radius, x + radius, y + radius),
            outline=(*ivory, 160),
            width=2,
        )
    for j in range(int(r), 0, -1):
        f = (j / r) ** 2
        c = tuple(round(a * (1 - f) + b * f) for a, b in zip(ivory, (255, 168, 66)))
        d.ellipse((x - j, y - j, x + j, y + j), fill=c)
    # Clouds drift across the disc. Two unequal banks frame the rising sun.
    for j in range(2):
        a = x + side * ((j - 0.5) * 237 + (u - 0.5) * 68)
        b = y + 24 + j * 45 + lift * 42
        for dx, dy, rx in [(-55, 9, 43), (0, 0, 50), (43, 8, 31)]:
            d.ellipse(
                (a + dx - rx, b + dy - 16, a + dx + rx, b + 18),
                fill=(255, 225, 174, 225),
            )
        d.line((a - 128, b + 19, a + 99, b + 19), ivory, 3)
        d.line((a - 80, b + 28, a + 50, b + 28), (*ink, 190), 2)
    for j, c in enumerate([(211, 128, 76), (108, 78, 86), (35, 55, 70)]):
        edge = []
        for i in range(-34, 35):
            a = i * 10
            b = (
                515
                + 58 * j
                + 38 * math.sin(i * 0.18 + j * 2 + u * 0.5)
                + 16 * math.sin(i * 0.34 + j)
                + 6 * math.sin(i * 1.8 + j)
            )
            edge.append((x + a + side * (u - 0.5) * (j + 1) * 22, b))
        d.polygon(edge + [(edge[-1][0], 825), (edge[0][0], 825)], fill=(*c, 235))
        d.line(edge, (*ink, 170 - j * 45), 3)


def sunlight(x, y, lift):
    yy, xx = np.ogrid[:180, :180]
    dx, dy = xx - x / 6, yy - y / 6
    distance = dx**2 + dy**2
    rays = np.cos(12 * np.arctan2(dy, dx)) ** 8
    field = np.exp(-distance / 2550) * (0.52 + 0.26 * lift + 0.17 * rays)
    return cv.resize(field.astype("f"), (1080, 1080))[:, :, None]


def contact_sheet(video, start, step, output):
    """12 measured views of the final crop for the agent choosing hand contacts."""
    cap = cv.VideoCapture(video)
    try:
        if (
            not cap.isOpened()
            or abs(cap.get(cv.CAP_PROP_FPS) - 30) > 0.01
            or start < 0
            or not 1 <= step <= 12
        ):
            raise ValueError("Use a 30 fps portrait, nonnegative start and step 1..12")
        first = round(start * 30)
        cap.set(cv.CAP_PROP_POS_FRAMES, first)
        frames = []
        for i in range(11 * step + 1):
            ok, frame = cap.read()
            if not ok or frame.shape[:2] != (1920, 1080):
                raise ValueError("Need 12 samples of a 1080x1920 final crop")
            if i % step:
                continue
            tile = cv.resize(frame, (270, 480), interpolation=cv.INTER_AREA)
            for x in range(0, 270, 30):
                for y in range(0, 480, 30):
                    cv.circle(tile, (x, y), 1, (255, 255, 255), -1)
            cv.rectangle(tile, (0, 0), (269, 23), (15, 15, 15), -1)
            cv.putText(
                tile,
                f"{(i+first)/30:.3f}s   grid 120px",
                (6, 17),
                cv.FONT_HERSHEY_SIMPLEX,
                0.48,
                (255, 255, 255),
                1,
                cv.LINE_AA,
            )
            frames.append(tile)
        sheet = np.vstack([np.hstack(frames[i : i + 4]) for i in range(0, 12, 4)])
        if not cv.imwrite(output, sheet):
            raise ValueError("Cannot write contact sheet")
    finally:
        cap.release()


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser(description=contact_sheet.__doc__)
    parser.add_argument("video")
    parser.add_argument("start", type=float)
    parser.add_argument("step", type=int)
    parser.add_argument("output")
    contact_sheet(**vars(parser.parse_args()))
