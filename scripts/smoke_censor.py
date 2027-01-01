"""Blur cigarettes in a vertical clip by following the hand that holds them.

python scripts/smoke_censor.py scan clip.mp4 hands.json sheet.jpg [--cuts track.json]
python scripts/smoke_censor.py apply clip.mp4 out.mp4 hands.json --hands 1 3 [--add 12.0,540,900,120 13.5,560,880,120]

scan follows every hand and draws one row of pictures per hand. Look at the sheet and pass the numbers of
the hands that hold a cigarette. "?" marks hands with a thin white shape near the fingers; it misses short butts
and sometimes points at nails, so the picture decides. --add covers what no hand holds (a cigarette between the
lips or in the ashtray): time,x,y,radius points in clip pixels, joined into one moving spot.
"""
import argparse
import json
import subprocess
from pathlib import Path

import cv2 as cv
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
STEP = 3  # frames between hand readings
TIPS = [7, 8, 11, 12]
REACH = 0.85  # blur radius in hand sizes; covers a cigarette held between the first two fingers
BRIDGE = 2.5  # seconds a fast hand may vanish and still count as the same one
TAIL = 0.4  # seconds kept blurred before the first and after the last sighting


def stick(frame, p, size):
    """Longest thin white shape next to the fingertips, as four corner points."""
    cx, cy = p[TIPS].mean(0)
    r = int(1.3 * size)
    x, y = max(0, int(cx) - r), max(0, int(cy) - r)
    roi = frame[y:int(cy) + r, x:int(cx) + r]
    if min(roi.shape[:2]) < 8:
        return None
    hsv = cv.cvtColor(roi, cv.COLOR_BGR2HSV)
    white = ((hsv[..., 1] < 75) & (hsv[..., 2] > 140)).astype(np.uint8)
    count, label, stats, _ = cv.connectedComponentsWithStats(white)
    best = None
    for j in range(1, count):
        if stats[j, 4] < 0.004 * size * size:
            continue
        ys, xs = np.where(label == j)
        rect = cv.minAreaRect(np.c_[xs, ys].astype(np.float32))
        long, short = max(rect[1]) + 1, min(rect[1]) + 1
        near = min(np.hypot(xs + x - u[0], ys + y - u[1]).min() for u in p[[4, 6, 7, 8, 10, 11, 12]])
        if (long / short > 2.6 and 0.22 * size < long < 1.5 * size and 0.03 * size < short < 0.28 * size
                and stats[j, 4] > 0.5 * long * short and near < 0.35 * size and (best is None or long > best[0])):
            best = (long, cv.boxPoints(rect) + (x, y))
    return None if best is None else best[1].round(1).tolist()


def follow(seen, cuts, fps):
    """Join sightings [(frame, x, y, size, stick)] into hands. A camera cut always ends a hand."""
    hands = []
    for s in sorted(seen, key=lambda s: s[0]):
        options = []
        for h in hands:
            last = h[-1]
            gap = s[0] - last[0]
            if gap <= 0 or gap > BRIDGE * fps or any(last[0] < c <= s[0] for c in cuts):
                continue
            far = np.hypot(s[1] - last[1], s[2] - last[2]) / max(s[3], last[3])
            if far < 1 + 2 * gap / fps and 0.5 < s[3] / last[3] < 2:
                options.append((far + gap / fps, h))
        if options:
            min(options, key=lambda o: o[0])[1].append(s)
        else:
            hands.append([s])
    return [h for h in hands if len(h) > 1]


def spots(hand, cuts, fps, frames):
    """Per frame: circle centre and radius plus the white shape last seen close to that moment."""
    f = np.array([s[0] for s in hand], float)
    left = max([c for c in cuts if c <= f[0]], default=0)
    right = min([c for c in cuts if c > f[-1]], default=frames)
    a, b = max(left, int(f[0] - TAIL * fps)), min(right, frames, int(f[-1] + TAIL * fps) + 1)
    at = np.arange(a, b)
    x, y, size = (np.interp(at, f, [s[k] for s in hand]) for k in (1, 2, 3))
    shapes = [(s[0], s[4]) for s in hand if s[4]]
    for i, n in enumerate(at):
        near = [q for m, q in shapes if abs(m - n) <= STEP]
        yield int(n), (x[i], y[i], REACH * size[i]), near


def cover(frame, circles, shapes):
    mask = np.zeros(frame.shape[:2], np.uint8)
    for x, y, r in circles:
        cv.circle(mask, (round(x), round(y)), max(8, round(r)), 255, -1)
    for q, r in shapes:
        cv.polylines(mask, [np.int32(q)], True, 255, max(6, round(r * 0.5)))
        cv.fillPoly(mask, [np.int32(q)], 255)
    x, y, w, h = cv.boundingRect(mask)
    if not w:
        return frame
    pad = 24
    x0, y0, x1, y1 = max(0, x - pad), max(0, y - pad), min(frame.shape[1], x + w + pad), min(frame.shape[0], y + h + pad)
    part = frame[y0:y1, x0:x1]
    strength = max(14, max([r for *_, r in circles], default=60) * 0.3)
    small = cv.resize(part, None, fx=0.125, fy=0.125, interpolation=cv.INTER_AREA)
    soft = cv.resize(cv.GaussianBlur(small, (0, 0), strength / 8), (x1 - x0, y1 - y0), interpolation=cv.INTER_CUBIC)
    m = cv.GaussianBlur(cv.dilate(mask[y0:y1, x0:x1], np.ones((9, 9), np.uint8)), (0, 0), 7)[..., None] / 255
    frame[y0:y1, x0:x1] = (part * (1 - m) + soft * m).round().astype(np.uint8)
    return frame


def scan(clip, cuts=()):
    import mediapipe as mp
    from mediapipe.tasks.python import vision

    model = ROOT / "bin" / "models" / "hand_landmarker.task"
    options = vision.HandLandmarkerOptions(
        base_options=mp.tasks.BaseOptions(model_asset_buffer=model.read_bytes()), num_hands=4,
        min_hand_detection_confidence=0.3, min_hand_presence_confidence=0.3)
    video = cv.VideoCapture(str(clip))
    fps, width, height = video.get(cv.CAP_PROP_FPS), video.get(3), video.get(4)
    seen, views, i = [], {}, 0
    with vision.HandLandmarker.create_from_options(options) as detector:
        while video.grab():
            if i % STEP == 0:
                frame = video.retrieve()[1]
                image = mp.Image(image_format=mp.ImageFormat.SRGB, data=cv.cvtColor(frame, cv.COLOR_BGR2RGB))
                for hand in detector.detect(image).hand_landmarks:
                    p = np.array([(q.x * width, q.y * height) for q in hand])
                    size = max(np.linalg.norm(p[0] - p[9]), 1.3 * np.linalg.norm(p[5] - p[17]))
                    x, y = p[TIPS].mean(0)
                    row = [i, round(float(x), 1), round(float(y), 1), round(float(size), 1), stick(frame, p, size)]
                    seen.append(row)
                    r = int(1.4 * size)
                    edge = cv.copyMakeBorder(frame, r, r, r, r, cv.BORDER_CONSTANT)
                    u, v = int(min(max(x, 0), width - 1)), int(min(max(y, 0), height - 1))
                    views[i, row[1], row[2]] = cv.resize(edge[v:v + 2 * r, u:u + 2 * r], (190, 190))
            i += 1
    video.release()
    return dict(fps=fps, frames=i, cuts=sorted(cuts), hands=follow(seen, cuts, fps)), views


def sheet(data, views, path):
    rows = []
    for n, hand in enumerate(data["hands"], 1):
        pick = [hand[round(k)] for k in np.linspace(0, len(hand) - 1, min(8, len(hand)))]
        hint = sum(bool(s[4]) for s in hand) / len(hand) >= 0.25
        tiles = [views[s[0], s[1], s[2]].copy() for s in pick]
        for tile, s in zip(tiles, pick):
            cv.putText(tile, f"{s[0] / data['fps']:.1f}", (6, 184), 0, 0.55, (0, 255, 255), 2)
        cv.putText(tiles[0], f"{n}{'?' if hint else ''}", (6, 34), 0, 1.1, (0, 255, 0), 3)
        tiles += [np.zeros((190, 190, 3), np.uint8)] * (8 - len(tiles))
        rows.append(cv.hconcat(tiles))
    blank = np.zeros((190, 1520, 3), np.uint8)
    for page in range(0, max(1, len(rows)), 18):  # two columns of nine hands stay readable
        part = rows[page:page + 18] or [blank]
        part += [blank] * (-len(part) % 9 if len(part) > 9 else 0)
        name = path if not page else path.with_stem(f"{path.stem}-{page // 18 + 1}")
        cv.imwrite(str(name), cv.hconcat([cv.vconcat(part[k:k + 9]) for k in range(0, len(part), 9)]))


def apply(clip, out, data, hands=(), add=()):
    plan = {}
    for n in hands:
        for f, circle, near in spots(data["hands"][n - 1], data["cuts"], data["fps"], data["frames"]):
            circles, shapes = plan.setdefault(f, ([], []))
            circles.append(circle)
            shapes += [(q, circle[2] * 0.4) for q in near]
    if add:
        t = np.array([a[0] for a in add]) * data["fps"]
        for f in range(int(t[0]), int(t[-1]) + 1):
            plan.setdefault(f, ([], []))[0].append(tuple(float(np.interp(f, t, [a[k] for a in add])) for k in (1, 2, 3)))
    video = cv.VideoCapture(str(clip))
    size = f"{int(video.get(3))}x{int(video.get(4))}"
    writer = subprocess.Popen(
        ["ffmpeg", "-nostdin", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", size, "-r", str(data["fps"]),
         "-i", "-", "-i", str(clip), "-map", "0:v", "-map", "1:a?", "-vf", "scale=out_color_matrix=bt709:out_range=tv",
         "-c:v", "libx264", "-preset", "veryfast", "-crf", "15", "-pix_fmt", "yuv420p", "-colorspace", "bt709",
         "-color_primaries", "bt709", "-color_trc", "bt709", "-c:a", "copy", "-movflags", "+faststart", str(out)],
        stdin=subprocess.PIPE)
    i = 0
    while True:
        ok, frame = video.read()
        if not ok:
            break
        writer.stdin.write((cover(frame, *plan[i]) if i in plan else frame).tobytes())
        i += 1
    writer.stdin.close()
    if writer.wait() or i != data["frames"]:
        raise OSError(f"Blurred clip is incomplete: {i} of {data['frames']} frames")
    return len(plan)


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("mode", choices=["scan", "apply"])
    p.add_argument("paths", nargs=3, type=Path)
    p.add_argument("--cuts", type=Path, help="track JSON from smart-crop")
    p.add_argument("--hands", nargs="*", type=int, default=[])
    p.add_argument("--add", nargs="*", default=[])
    a = p.parse_args()
    if a.mode == "scan":
        track = json.loads(a.cuts.read_text(encoding="utf-8")) if a.cuts else {}
        data, views = scan(a.paths[0], track.get("cuts", []) + track.get("speakerCuts", []))
        a.paths[1].write_text(json.dumps(data), encoding="utf-8")
        sheet(data, views, a.paths[2])
        print(len(data["hands"]), "hands,", a.paths[2])
    else:
        data = json.loads(a.paths[2].read_text(encoding="utf-8"))
        add = [tuple(map(float, x.split(","))) for x in a.add]
        print(apply(a.paths[0], a.paths[1], data, a.hands, add), "frames blurred")


if __name__ == "__main__":
    main()
