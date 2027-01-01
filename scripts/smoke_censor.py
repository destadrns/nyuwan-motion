"""Take cigarettes out of a vertical clip. Only the cigarette is painted over; hand and face stay sharp.

python scripts/smoke_censor.py scan clip.mp4 hands.json sheet.jpg [--cuts track.json]
python scripts/smoke_censor.py look clip.mp4 hands.json look.jpg --at 26.3 38.4,130,1690
python scripts/smoke_censor.py apply clip.mp4 out.mp4 hands.json --hands 4 11 [--marks 26.3,217,1657,262,1687]

scan follows every hand and draws one row of pictures per hand, with a green box where it sees a cigarette.
Pass the numbers of the hands whose boxes sit on a cigarette. Where a cigarette shows without a box, or the box
sits on something else, leave that hand out, run look on a sharp moment and read both ends of the cigarette from
the rulers: --marks time,x1,y1,x2,y2. One mark is carried through the whole camera shot; add a second one only
where the trail is lost. Two cigarettes in one shot get a sixth value, 1 or 2. --add time,x,y,radius points blur a moving spot for things that are no stick.
"""
import argparse
import json
import subprocess
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import cv2 as cv
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
STEP = 3  # frames between hand readings
TIPS = [7, 8, 11, 12]
FINGERS = [6, 7, 8, 10, 11, 12]
BONES = [[2, 3], [3, 4], [5, 6], [6, 7], [7, 8], [9, 10], [10, 11], [11, 12], [13, 14], [14, 15], [15, 16]]
TURNS = np.arange(12) * np.pi / 12
SHAPES = [(13, 5), (13, 8), (21, 5), (21, 8), (33, 5), (33, 8)]  # bar length and width when a hand is 50 pixels
BRIDGE = 2.5  # seconds a fast hand may vanish and still count as the same one
LEAP = 10  # longest run of pictures closed between two known places
HALF = 0.5  # following runs on half-size pictures


def paper(image):
    """How much each pixel looks like cigarette paper, 0 to 1. Skin and nails keep too much red."""
    blue, green, red = cv.split(image.astype(np.float32))
    low, high = cv.min(cv.min(blue, green), red), cv.max(cv.max(blue, green), red)
    return np.clip((low - 85) / 75, 0, 1) * np.clip((78 - high + low) / 40, 0, 1)


def bars(look):
    """Best bar through every pixel: its score and number in BARS. Both long sides must be darker."""
    h, w = look.shape
    edge = int(np.hypot(h, w)) + 2
    best, kind = np.zeros((h, w), np.float32), np.zeros((h, w), np.float32)
    for n, turn in enumerate(TURNS):  # the picture turns, so plain box filters do the work
        m = cv.getRotationMatrix2D((w / 2, h / 2), np.rad2deg(turn), 1) + np.array([[0, 0, (edge - w) / 2], [0, 0, (edge - h) / 2]])
        flat = cv.warpAffine(look, m, (edge, edge), borderMode=cv.BORDER_REPLICATE)
        top, shape = np.zeros_like(flat), np.zeros_like(flat)
        for j, (long, wide) in enumerate(SHAPES):
            if not j % 2:
                line = cv.blur(flat, (long, 1))
                side = cv.blur(line, (1, 4))
            off = wide // 2 + 3
            darker = cv.max(cv.warpAffine(side, np.float32([[1, 0, 0], [0, 1, off]]), (edge, edge), flags=cv.INTER_NEAREST),
                            cv.warpAffine(side, np.float32([[1, 0, 0], [0, 1, -off]]), (edge, edge), flags=cv.INTER_NEAREST))
            score = cv.addWeighted(cv.blur(line, (1, wide)), 0.82 + long / 180, darker, -0.82 - long / 180, 0)
            shape = cv.copyTo(np.full_like(flat, n * len(SHAPES) + j), cv.compare(score, top, cv.CMP_GT), shape)
            top = cv.max(top, score)
        top = cv.warpAffine(top, m, (w, h), flags=cv.INTER_LINEAR | cv.WARP_INVERSE_MAP)
        shape = cv.warpAffine(shape, m, (w, h), flags=cv.INTER_NEAREST | cv.WARP_INVERSE_MAP)
        kind = cv.copyTo(shape, cv.compare(top, best, cv.CMP_GT), kind)
        best = cv.max(best, top)
    return best, kind


def sticks(frame, p, size):
    """Thin white bars near the fingers as [cost, x, y, angle, length, width], all in clip pixels."""
    cx, cy = p[FINGERS].mean(0)
    r = int(1.5 * size)
    x0, y0 = max(0, int(cx) - r), max(0, int(cy) - r)
    roi = frame[y0:max(0, int(cy) + r), x0:max(0, int(cx) + r)]
    if min(roi.shape[:2]) < 12:
        return []
    k = 50 / size  # every hand is measured at the same scale
    look = paper(cv.resize(roi, None, fx=k, fy=k, interpolation=cv.INTER_AREA if k < 1 else cv.INTER_LINEAR))
    bones = (p[BONES] - (x0, y0)) * k
    best, kind = bars(look)
    found = []
    while len(found) < 6:
        v, u = np.unravel_index(best.argmax(), best.shape)
        score = float(best[v, u])
        if score < 0.3:
            break
        n, j = divmod(int(kind[v, u]), len(SHAPES))
        turn, (long, wide) = TURNS[n], SHAPES[j]
        cv.circle(best, (int(u), int(v)), 8, 0, -1)
        a, d = bones[:, 0], bones[:, 1] - bones[:, 0]
        q = np.clip((((u, v) - a) * d).sum(1) / ((d * d).sum(1) + 1e-6), 0, 1)
        far = np.hypot(*(a + q[:, None] * d - (u, v)).T).min() - long / 2
        if far < 16:
            found.append([0.42 - score + max(0, far) / 60, u / k + x0, v / k + y0, float(turn), long / k, wide / k])
    return found


def follow(seen, cuts, fps):
    """Join sightings [frame, x, y, size, ...] into hands. A camera cut always ends a hand."""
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


def local(c, p, size):
    """A shape seen from the hand, so a cigarette that moves with the fingers stays put."""
    turn = np.arctan2(*(p[9] - p[0])[::-1])
    d = (np.array(c[1:3]) - p[FINGERS].mean(0)) / size
    return np.array([d[0] * np.cos(turn) + d[1] * np.sin(turn), d[1] * np.cos(turn) - d[0] * np.sin(turn), c[3] - turn, c[4] / size])


def path(options):
    """The one shape per frame that keeps its place in the hand, or None where no cigarette shows."""
    back, cost, prev = [], [0.0], [None]
    for rows in options:
        now = [None] + [q for _, q in rows]
        own = [0.0] + [c[0] for c, _ in rows]
        step = np.zeros((len(prev), len(now)))
        for i, a in enumerate(prev):
            for j, b in enumerate(now):
                if (a is None) != (b is None):
                    step[i, j] = 0.3
                elif a is not None:
                    bend = abs((a[2] - b[2] + np.pi / 2) % np.pi - np.pi / 2)
                    step[i, j] = 1.5 * np.hypot(*(a[:2] - b[:2])) + 0.2 * bend + 0.2 * abs(a[3] - b[3])
        total = np.array(cost)[:, None] + step
        back.append(total.argmin(0))
        cost, prev = (total.min(0) + own).tolist(), now
    j, chosen = int(np.argmin(cost)), []
    for b in back[::-1]:
        chosen.append(j - 1 if j else None)
        j = b[j]
    return chosen[::-1]


def box(c, wide=0.0):
    return cv.boxPoints(((c[0], c[1]), (c[3] + wide, c[4] + wide), np.rad2deg(c[2])))


def white(look, c):
    """Paper inside the shape minus paper beside it. Near zero means the cigarette is hidden or gone."""
    flat = cv.getRotationMatrix2D((c[0], c[1]), np.rad2deg(c[2]), 1) + np.array([[0, 0, 40 - c[0]], [0, 0, 20 - c[1]]])
    part = cv.warpAffine(look, flat, (80, 40)).astype(np.float32) / 255
    long, half = max(2, int(min(c[3], 76) * 0.4)), max(1, round(c[4] * 0.35))
    line = part[:, 40 - long:41 + long].mean(1)
    off = min(18, half + 4)
    return float(line[20 - half:21 + half].mean() - min(line[20 - off:22 - off].mean(), line[19 + off:21 + off].mean()))


def snap(look, c):
    """Small correction onto the white bar, so tracking errors never add up."""
    best, kept = -1.0, c
    for turn in (-0.12, 0, 0.12):
        for across in (-2, -1, 0, 1, 2):
            n = c[2] + turn
            q = [c[0] - across * np.sin(n), c[1] + across * np.cos(n), n, c[3], c[4]]
            score = white(look, q) - 0.015 * abs(across) - 0.1 * abs(turn)
            if score > best:
                best, kept = score, q
    return kept if best > 0.15 else c


def walk(grays, looks, c, steps):
    """Carry one shape from picture to picture with the skin and paper around it; stops when the trail is lost."""
    trail, now = {}, list(c)
    for a, b in zip(steps, steps[1:]):
        area = np.int32(box(now, 1.1 * now[3]))
        x, y = np.maximum(area.min(0) - 4, 0)
        part = grays[a][y:max(0, area[:, 1].max() + 4), x:max(0, area[:, 0].max() + 4)]
        if min(part.shape) < 8:
            break
        mask = cv.fillPoly(np.zeros_like(part), [area - np.int32((x, y))], 255)
        old = cv.goodFeaturesToTrack(part, 60, 0.01, 3, mask=mask)
        if old is None or len(old) < 6:
            break
        old += np.float32((x, y))
        flow = dict(winSize=(21, 21), maxLevel=4)
        new, ok, _ = cv.calcOpticalFlowPyrLK(grays[a], grays[b], old, None, **flow)
        again, ok2, _ = cv.calcOpticalFlowPyrLK(grays[b], grays[a], new, None, **flow)
        good = (ok[:, 0] & ok2[:, 0]).astype(bool) & (np.linalg.norm(old - again, axis=2)[:, 0] < 1.5)
        if good.sum() < 6:
            break
        m, kept = cv.estimateAffinePartial2D(old[good], new[good], ransacReprojThreshold=2)
        if m is None or kept.sum() < 0.4 * good.sum() or not 0.8 < np.hypot(m[0, 0], m[1, 0]) < 1.25:
            break
        x, y = m @ (now[0], now[1], 1)
        now = snap(looks[b], [x, y, now[2] + np.arctan2(m[1, 0], m[0, 0]), now[3], now[4]])
        trail[b] = now
    return trail


def between(p, q, w):
    bend = (q[2] - p[2] + np.pi / 2) % np.pi - np.pi / 2
    return [p[0] + w * (q[0] - p[0]), p[1] + w * (q[1] - p[1]), p[2] + w * bend, p[3] + w * (q[3] - p[3]), p[4] + w * (q[4] - p[4])]


def track(grays, looks, marks):
    """Every picture of one shot between and around the known places of a cigarette."""
    marks = {f: snap(looks[f], c) for f, c in sorted(marks.items())}
    known, last = list(marks), len(grays) - 1
    out = dict(marks)
    for a, b in zip([None] + known, known + [None]):
        start, end = 0 if a is None else a, last if b is None else b
        ahead = {} if a is None else walk(grays, looks, marks[a], list(range(a, end + 1)))
        back = {} if b is None else walk(grays, looks, marks[b], list(range(b, start - 1, -1)))
        for f in range(start, end + 1):
            if f in marks:
                continue
            p, q = ahead.get(f), back.get(f)
            if p and q:
                out[f] = snap(looks[f], between(p, q, (f - a) / (b - a)))
            elif p or q:
                out[f] = p or q
    out = {f: c for f, c in out.items() if f in marks or white(looks[f], c) > 0.1}
    known = sorted(out)
    for a, b in zip(known, known[1:]):
        for f in range(a + 1, b if b - a <= LEAP else a):  # a fast hand smears past the trail for a few pictures
            c = between(out[a], out[b], (f - a) / (b - a))
            reach = 0.6 * c[3] + 0.3 * float(np.hypot(out[b][0] - out[a][0], out[b][1] - out[a][1]))
            tries = [[c[0] + x, c[1] + y, *c[2:]] for x in np.linspace(-reach, reach, 9) for y in np.linspace(-reach, reach, 9)]
            out[f] = max([c, *tries], key=lambda t: white(looks[f], t) - 0.1 * np.hypot(t[0] - c[0], t[1] - c[1]) / reach)
    return out


def grow(look, c):
    """Stretch a found bar to the full length of the paper, plus the ash at its ends."""
    along = np.array([np.cos(c[2]), np.sin(c[2])])
    x, y = np.clip(np.int32(c[:2]), 1, (look.shape[1] - 2, look.shape[0] - 2))
    least, ends = max(90, 0.7 * look[y - 1:y + 2, x - 1:x + 2].mean()), []  # a pale wall is less white than paper
    for way in (-1, 1):
        far = 0.3 * c[3]
        while far < 1.6 * c[3]:
            x, y = np.int32(np.array(c[:2]) + way * (far + 1) * along)
            if not (1 <= x < look.shape[1] - 1 and 1 <= y < look.shape[0] - 1) or look[y - 1:y + 2, x - 1:x + 2].mean() < least:
                break
            far += 1
        ends.append(way * (far + 0.7 * c[4]))
    middle = np.array(c[:2]) + sum(ends) / 2 * along
    return [float(middle[0]), float(middle[1]), c[2], ends[1] - ends[0], c[4]]


def heal(frame, c):
    """Paint the cigarette over with what surrounds it."""
    c = [float(q) for q in c]
    r = int(c[3] / 2 + 60)
    x, y = max(0, int(c[0]) - r), max(0, int(c[1]) - r)
    part = frame[y:max(0, int(c[1]) + r), x:max(0, int(c[0]) + r)]
    if min(part.shape[:2]) < 4:
        return frame
    c[:2] = c[0] - x, c[1] - y
    near, hole = (cv.fillPoly(np.zeros(part.shape[:2], np.uint8), [np.int32(shape)], 255) for shape in (
        box([*c[:3], c[3] + 2 * c[4], 2 * c[4]], 16), box(c, 10)))
    # the paper decides the real width: everything white that touches the shape goes too
    count, label = cv.connectedComponents(((paper(part) > 0.25) & (near > 0)).astype(np.uint8))
    touch = np.unique(label[hole > 0])
    rest = np.isin(label, touch[touch > 0]).astype(np.uint8) * 255
    hole |= cv.dilate(rest, cv.getStructuringElement(cv.MORPH_ELLIPSE, (11, 11)))
    fill = cv.GaussianBlur(cv.inpaint(part, hole, 7, cv.INPAINT_TELEA), (0, 0), 2.2)
    soft = cv.GaussianBlur(cv.dilate(hole, np.ones((3, 3), np.uint8)), (0, 0), 2.5)[..., None] / 255
    part[:] = (part * (1 - soft) + fill * soft).round().astype(np.uint8)
    return frame


def blur(frame, x, y, r):
    mask = cv.circle(np.zeros(frame.shape[:2], np.uint8), (round(x), round(y)), max(8, round(r)), 255, -1)
    u, v, w, h = cv.boundingRect(mask)
    if w:
        part = frame[v:v + h, u:u + w]
        soft = cv.GaussianBlur(mask[v:v + h, u:u + w], (0, 0), 7)[..., None] / 255
        part[:] = (part * (1 - soft) + cv.GaussianBlur(part, (0, 0), max(6, r * 0.3)) * soft).round().astype(np.uint8)
    return frame


def read_hands(job):
    """Hands, possible cigarettes and a small picture of each, for one stretch of the clip."""
    clip, start, end = job
    import mediapipe as mp
    from mediapipe.tasks.python import vision

    cv.setNumThreads(2)
    model = ROOT / "bin" / "models" / "hand_landmarker.task"
    options = vision.HandLandmarkerOptions(
        base_options=mp.tasks.BaseOptions(model_asset_buffer=model.read_bytes()), num_hands=4,
        min_hand_detection_confidence=0.3, min_hand_presence_confidence=0.3)
    video = cv.VideoCapture(str(clip))
    video.set(cv.CAP_PROP_POS_FRAMES, start)
    width, height = video.get(3), video.get(4)
    seen = []
    with vision.HandLandmarker.create_from_options(options) as detector:
        for i in range(start, end):
            if not video.grab():
                break
            if i % STEP:
                continue
            frame = video.retrieve()[1]
            image = mp.Image(image_format=mp.ImageFormat.SRGB, data=cv.cvtColor(frame, cv.COLOR_BGR2RGB))
            for hand in detector.detect(image).hand_landmarks:
                p = np.array([(q.x * width, q.y * height) for q in hand])
                size = float(max(np.linalg.norm(p[0] - p[9]), 1.3 * np.linalg.norm(p[5] - p[17])))
                x, y = p[TIPS].mean(0).tolist()
                found = sticks(frame, p, size)
                r = int(1.4 * size)
                edge = cv.copyMakeBorder(frame, r, r, r, r, cv.BORDER_CONSTANT)
                u, v = int(min(max(x, 0), width - 1)), int(min(max(y, 0), height - 1))
                seen.append((i, x, y, size, p, found, cv.resize(edge[v:v + 2 * r, u:u + 2 * r], (190, 190)), (u - r, v - r, 95 / r)))
    video.release()
    return seen


def scan(clip, cuts=()):
    video = cv.VideoCapture(str(clip))
    fps, count = video.get(cv.CAP_PROP_FPS), int(video.get(cv.CAP_PROP_FRAME_COUNT))
    video.release()
    edges = [round(count * k / 8) for k in range(9)]
    with ProcessPoolExecutor(4) as pool:
        seen = sum(pool.map(read_hands, [(clip, a, b) for a, b in zip(edges, edges[1:])]), [])
    hands, tiles = [], []
    for hand in follow(seen, cuts, fps):
        options = [[(c, local(c, s[4], s[3])) for c in s[5]] for s in hand]
        rows = []
        for s, j, found in zip(hand, path(options), options):
            stick = None if j is None else [round(float(q), 2) for q in found[j][0][1:]]
            if stick:
                u, v, k = s[7]
                corners = (box(stick, 6) - (u, v)) * k
                cv.polylines(s[6], [np.int32(corners)], True, (0, 255, 0), 1, cv.LINE_AA)
            rows.append([s[0], round(s[1], 1), round(s[2], 1), round(s[3], 1), stick])
        hands.append(rows)
        tiles.append([s[6] for s in hand])
    return dict(version=2, fps=fps, frames=count, cuts=sorted(cuts), hands=hands), tiles


def sheet(data, views, path):
    rows = []
    for n, (hand, pictures) in enumerate(zip(data["hands"], views), 1):
        pick = [round(k) for k in np.linspace(0, len(hand) - 1, min(8, len(hand)))]
        tiles = [pictures[k].copy() for k in pick]
        for tile, k in zip(tiles, pick):
            cv.putText(tile, f"{hand[k][0] / data['fps']:.1f}", (6, 184), 0, 0.55, (0, 255, 255), 2)
        hits = sum(bool(s[4]) for s in hand)
        cv.putText(tiles[0], f"{n}{'?' if hits > 1 else ''}", (6, 34), 0, 1.1, (0, 255, 0), 3)
        tiles += [np.zeros((190, 190, 3), np.uint8)] * (8 - len(tiles))
        rows.append(cv.hconcat(tiles))
    blank = np.zeros((190, 1520, 3), np.uint8)
    for page in range(0, max(1, len(rows)), 18):  # two columns of nine hands stay readable
        part = rows[page:page + 18] or [blank]
        part += [blank] * (-len(part) % 9 if len(part) > 9 else 0)
        name = path if not page else path.with_stem(f"{path.stem}-{page // 18 + 1}")
        cv.imwrite(str(name), cv.hconcat([cv.vconcat(part[k:k + 9]) for k in range(0, len(part), 9)]))


def rulers(clip, data, times, out):
    """Every hand around the asked moments, or the asked spot, at twice its size, with clip pixels written on the lines."""
    video, tiles = cv.VideoCapture(str(clip)), []
    for t, *spot in times:
        near = [min(h, key=lambda s: abs(s[0] - t * data["fps"])) for h in data["hands"]]
        near = [(f"hand {n}", s) for n, s in enumerate(near, 1) if abs(s[0] - t * data["fps"]) <= 2 * STEP]
        for name, s in [("", (round(t * data["fps"]), *spot))] if spot else near:
            video.set(cv.CAP_PROP_POS_FRAMES, s[0])
            frame = video.read()[1]
            x = int(np.clip(s[1] - 150, 0, frame.shape[1] - 300))
            y = int(np.clip(s[2] - 150, 0, frame.shape[0] - 300))
            tile = cv.resize(frame[y:y + 300, x:x + 300], (600, 600), interpolation=cv.INTER_CUBIC)
            for k in range(0, 300, 50):
                u, v = -x % 50 + k, -y % 50 + k
                cv.line(tile, (2 * u, 0), (2 * u, 600), (0, 255, 255), 1)
                cv.line(tile, (0, 2 * v), (600, 2 * v), (0, 255, 255), 1)
                cv.putText(tile, str(x + u), (2 * u + 2, 594), 0, 0.5, (0, 255, 0), 1, cv.LINE_AA)
                cv.putText(tile, str(y + v), (2, 2 * v - 4), 0, 0.5, (0, 255, 0), 1, cv.LINE_AA)
            cv.putText(tile, f"{name}  {s[0] / data['fps']:.2f}s", (60, 26), 0, 0.7, (0, 0, 255), 2, cv.LINE_AA)
            tiles.append(tile)
    if not tiles:
        raise SystemExit("No hand near those moments")
    tiles += [np.zeros_like(tiles[0])] * (-len(tiles) % 4 if len(tiles) > 4 else 0)
    wide = min(4, len(tiles))
    cv.imwrite(str(out), cv.vconcat([cv.hconcat(tiles[k:k + wide]) for k in range(0, len(tiles), wide)]))
    return len(tiles)


def places(clip, data, hands=(), marks=()):
    """Where the cigarette is in every picture: {frame: [shape, ...]} in clip pixels."""
    fps, cuts = data["fps"], [0, *data["cuts"], data["frames"]]
    shots = {}
    for n in hands:
        rows = {s[0]: s[4] for s in data["hands"][n - 1] if s[4]}
        if rows:
            start = max(c for c in cuts if c <= min(rows))
            shots.setdefault(start, []).append((True, rows))
    by_shot = {}
    for t, x1, y1, x2, y2, *which in marks:
        f, long = min(round(t * fps), data["frames"] - 1), float(np.hypot(x2 - x1, y2 - y1))
        by_shot.setdefault((max(c for c in cuts if c <= f), *which), {})[f] = [(x1 + x2) / 2, (y1 + y2) / 2, float(np.arctan2(y2 - y1, x2 - x1)), long, max(12, 0.28 * long)]
    for (start, *_), rows in by_shot.items():
        shots.setdefault(start, []).append((False, rows))
    video, out = cv.VideoCapture(str(clip)), {}
    for start, groups in sorted(shots.items()):
        end = min(c for c in cuts if c > start)
        video.set(cv.CAP_PROP_POS_FRAMES, start)
        grays, looks = [], []
        for _ in range(start, end):
            ok, frame = video.read()
            if not ok:
                break
            small = cv.resize(frame, None, fx=HALF, fy=HALF, interpolation=cv.INTER_AREA)
            grays.append(cv.cvtColor(small, cv.COLOR_BGR2GRAY))
            looks.append((paper(small) * 255).astype(np.uint8))
        for found, rows in groups:
            small = {f - start: [c[0] * HALF, c[1] * HALF, c[2], c[3] * HALF, c[4] * HALF] for f, c in rows.items() if f - start < len(grays)}
            if found:
                small = {f: grow(looks[f], snap(looks[f], c)) for f, c in small.items()}
                long = float(np.median([c[3] for c in small.values()]))  # one length, so the patch does not pump
                small = {f: [*c[:3], long, c[4]] for f, c in small.items()}
            for f, c in track(grays, looks, small).items():
                out.setdefault(f + start, []).append([c[0] / HALF, c[1] / HALF, c[2], c[3] / HALF, c[4] / HALF])
    return out


def apply(clip, out, data, hands=(), marks=(), add=()):
    shapes, spots = places(clip, data, hands, marks), {}
    if add:
        t = np.array([a[0] for a in add]) * data["fps"]
        for f in range(int(t[0]), int(t[-1]) + 1):
            spots[f] = [float(np.interp(f, t, [a[k] for a in add])) for k in (1, 2, 3)]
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
        for c in shapes.get(i, []):
            heal(frame, c)
        if i in spots:
            blur(frame, *spots[i])
        writer.stdin.write(frame.tobytes())
        i += 1
    writer.stdin.close()
    if writer.wait() or i != data["frames"]:
        raise OSError(f"Cleaned clip is incomplete: {i} of {data['frames']} frames")
    return {f: shapes.get(f, [[*spots[f][:2], 0, 0, 0]] if f in spots else []) for f in sorted({*shapes, *spots})}


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("mode", choices=["scan", "look", "apply"])
    p.add_argument("paths", nargs=3, type=Path)
    p.add_argument("--cuts", type=Path, help="track JSON from smart-crop")
    p.add_argument("--at", nargs="*", default=[], help="seconds, or seconds,x,y for a spot without a hand")
    p.add_argument("--hands", nargs="*", type=int, default=[])
    p.add_argument("--marks", nargs="*", default=[])
    p.add_argument("--add", nargs="*", default=[])
    a = p.parse_args()
    if a.mode == "scan":
        cuts = json.loads(a.cuts.read_text(encoding="utf-8")) if a.cuts else {}
        data, views = scan(a.paths[0], cuts.get("cuts", []) + cuts.get("speakerCuts", []))
        a.paths[1].write_text(json.dumps(data), encoding="utf-8")
        sheet(data, views, a.paths[2])
        print(len(data["hands"]), "hands,", a.paths[2])
    elif a.mode == "look":
        print(rulers(a.paths[0], json.loads(a.paths[1].read_text(encoding="utf-8")), [tuple(map(float, t.split(","))) for t in a.at], a.paths[2]), "pictures,", a.paths[2])
    else:
        data = json.loads(a.paths[2].read_text(encoding="utf-8"))
        marks, add = ([tuple(map(float, x.split(","))) for x in q] for q in (a.marks, a.add))
        done = apply(a.paths[0], a.paths[1], data, a.hands, marks, add)
        a.paths[1].with_suffix(".json").write_text(json.dumps(done), encoding="utf-8")
        print(len(done), "frames cleaned")


if __name__ == "__main__":
    main()
