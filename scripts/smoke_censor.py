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
LEAP = 18  # longest run of pictures closed between two known places
HALF = 0.5  # following runs on half-size pictures
YUNET = ROOT / "bin" / "models" / "face_detection_yunet_2023mar.onnx"


def paper(image):
    """How much each pixel looks like cigarette paper, 0 to 1. Handles warm studio light while rejecting skin."""
    blue, green, red = cv.split(image.astype(np.float32))
    low, high = cv.min(cv.min(blue, green), red), cv.max(cv.max(blue, green), red)
    sat = (high - low) / np.maximum(high, 1.0)
    skin_red = np.maximum(0.0, red - green) / np.maximum(red, 1.0)
    return (np.clip((high - 95.0) / 80.0, 0.0, 1.0)
            * np.clip((low - 65.0) / 55.0, 0.0, 1.0)
            * np.clip((0.46 - sat) / 0.18, 0.0, 1.0)
            * np.clip((0.18 - skin_red) / 0.08, 0.0, 1.0))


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


def sticks_at(frame, cx, cy, size, segs):
    """Thin white bars near anchor segments segs (N, 2, 2) as [cost, x, y, angle, length, width] in clip pixels."""
    r = int(1.5 * size)
    x0, y0 = max(0, int(cx) - r), max(0, int(cy) - r)
    roi = frame[y0:max(0, int(cy) + r), x0:max(0, int(cx) + r)]
    if min(roi.shape[:2]) < 12:
        return []
    k = 50 / max(size, 12.0)  # every hand/mouth is measured at the same scale
    look = paper(cv.resize(roi, None, fx=k, fy=k, interpolation=cv.INTER_AREA if k < 1 else cv.INTER_LINEAR))
    bones = (segs - (x0, y0)) * k
    best, kind = bars(look)
    found = []
    while len(found) < 6:
        v, u = np.unravel_index(best.argmax(), best.shape)
        score = float(best[v, u])
        if score < 0.28:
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


def sticks(frame, p, size):
    """Thin white bars near the fingers as [cost, x, y, angle, length, width], all in clip pixels."""
    cx, cy = p[FINGERS].mean(0)
    return sticks_at(frame, cx, cy, size, p[BONES])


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


def local(c, cx, cy, turn, size):
    """A shape seen from the hand/mouth anchor, so a cigarette that moves with it stays put."""
    d = (np.array(c[1:3]) - (cx, cy)) / max(size, 1.0)
    return np.array([d[0] * np.cos(turn) + d[1] * np.sin(turn), d[1] * np.cos(turn) - d[0] * np.sin(turn), c[3] - turn, c[4] / max(size, 1.0)])


def from_local(rel, cx, cy, turn, size):
    """Invert local(): predict [x, y, angle, length, width] from a hand/mouth anchor."""
    x = cx + (rel[0] * np.cos(turn) - rel[1] * np.sin(turn)) * size
    y = cy + (rel[0] * np.sin(turn) + rel[1] * np.cos(turn)) * size
    return [float(x), float(y), float(turn + rel[2]), float(rel[3] * size), float(rel[4] * size)]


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


def patch(gray, c):
    """Small rotated grayscale patch around a stick or vape, for non-white appearance matching."""
    w, h = max(12, min(48, round(c[3] * 1.15))), max(8, min(28, round(c[4] * 1.6)))
    flat = cv.getRotationMatrix2D((c[0], c[1]), np.rad2deg(c[2]), 1) + np.array([[0, 0, w / 2 - c[0]], [0, 0, h / 2 - c[1]]])
    return cv.warpAffine(gray, flat, (w, h)).astype(np.float32)


def ncc(a, b):
    """Normalized cross-correlation between two same-size patches, -1 to 1."""
    if a is None or b is None or a.shape != b.shape or a.size < 16:
        return 0.0
    da, db = a - a.mean(), b - b.mean()
    denom = float(np.linalg.norm(da) * np.linalg.norm(db))
    return float((da * db).sum() / denom) if denom > 1e-3 else 0.0


def snap_patch(gray, c, ref):
    """Small position nudge maximizing patch correlation, for dark vapes or warm-lit sticks."""
    if ref is None:
        return c
    best, kept = ncc(patch(gray, c), ref), c
    for dx in (-2, -1, 0, 1, 2):
        for dy in (-2, -1, 0, 1, 2):
            if not dx and not dy:
                continue
            q = [c[0] + dx, c[1] + dy, *c[2:]]
            score = ncc(patch(gray, q), ref) - 0.015 * np.hypot(dx, dy)
            if score > best:
                best, kept = score, q
    return kept if best > 0.35 else c


def _step_lk(gray_a, gray_b, now):
    """Single LK affine step from gray_a to gray_b; returns updated shape or None."""
    area = np.int32(box(now, 1.2 * now[3]))
    x, y = np.maximum(area.min(0) - 4, 0)
    part = gray_a[y:max(0, area[:, 1].max() + 4), x:max(0, area[:, 0].max() + 4)]
    if min(part.shape) < 8:
        return None
    mask = cv.fillPoly(np.zeros_like(part), [area - np.int32((x, y))], 255)
    old = cv.goodFeaturesToTrack(part, 70, 0.008, 3, mask=mask)
    if old is None or len(old) < 6:
        return None
    old += np.float32((x, y))
    flow = dict(winSize=(21, 21), maxLevel=4)
    new, ok, _ = cv.calcOpticalFlowPyrLK(gray_a, gray_b, old, None, **flow)
    again, ok2, _ = cv.calcOpticalFlowPyrLK(gray_b, gray_a, new, None, **flow)
    good = (ok[:, 0] & ok2[:, 0]).astype(bool) & (np.linalg.norm(old - again, axis=2)[:, 0] < 1.8)
    if good.sum() < 6:
        return None
    m, kept = cv.estimateAffinePartial2D(old[good], new[good], ransacReprojThreshold=2.2)
    if m is None or kept.sum() < 0.38 * good.sum() or not 0.78 < np.hypot(m[0, 0], m[1, 0]) < 1.28:
        return None
    nx, ny = m @ (now[0], now[1], 1)
    h, w = gray_b.shape
    if not (-now[3] * 0.3 <= nx <= w + now[3] * 0.3 and -now[3] * 0.3 <= ny <= h + now[3] * 0.3):
        return None
    return [float(nx), float(ny), now[2] + float(np.arctan2(m[1, 0], m[0, 0])), now[3], now[4]]


def walk(grays, looks, c, steps, use_paper=True, ref=None):
    """Carry one shape from picture to picture; steps back 1-2 frames if motion blur breaks LK features."""
    trail, hist, i = {}, {0: list(c)}, 0
    while i < len(steps) - 1:
        jumped = None
        for back in (0, 1, 2):
            src_i = i - back
            if src_i not in hist:
                continue
            src_f, src_c = steps[src_i], hist[src_i]
            for skip in (1, 2, 3):
                tgt_i = i + skip
                if tgt_i >= len(steps) or tgt_i - src_i > 4:
                    break
                b = steps[tgt_i]
                moved = _step_lk(grays[src_f], grays[b], src_c)
                if moved is None:
                    continue
                cand = snap(looks[b], moved) if use_paper else snap_patch(grays[b], moved, ref)
                if use_paper and white(looks[b], cand) < 0.06 and ncc(patch(grays[b], cand), ref) < 0.4:
                    continue
                if not use_paper and ref is not None and ncc(patch(grays[b], cand), ref) < 0.32:
                    continue
                span = tgt_i - src_i
                for mid in range(1, span):
                    mf = steps[src_i + mid]
                    trail[mf] = hist[src_i + mid] = between(src_c, cand, mid / span)
                trail[b] = hist[tgt_i] = cand
                i = tgt_i
                jumped = b
                break
            if jumped is not None:
                break
        if jumped is None:
            break
    return trail


def between(p, q, w):
    bend = (q[2] - p[2] + np.pi / 2) % np.pi - np.pi / 2
    return [p[0] + w * (q[0] - p[0]), p[1] + w * (q[1] - p[1]), p[2] + w * bend, p[3] + w * (q[3] - p[3]), p[4] + w * (q[4] - p[4])]


def track(grays, looks, marks, anchors=None):
    """Every picture of one shot between and around the known places of a cigarette or vape.

    anchors: optional {frame: (cx, cy, turn, size)} from MediaPipe hand/mouth tracking to bridge fast waves.
    """
    use_paper = bool(marks) and float(np.median([white(looks[f], c) for f, c in marks.items()])) > 0.14
    marks = {f: (snap(looks[f], c) if use_paper else list(c)) for f, c in sorted(marks.items())}
    refs = {f: patch(grays[f], c) for f, c in marks.items()}
    known, last = list(marks), len(grays) - 1
    out = dict(marks)
    for a, b in zip([None] + known, known + [None]):
        start, end = 0 if a is None else a, last if b is None else b
        ahead = {} if a is None else walk(grays, looks, marks[a], list(range(a, end + 1)), use_paper, refs[a])
        back = {} if b is None else walk(grays, looks, marks[b], list(range(b, start - 1, -1)), use_paper, refs[b])
        for f in range(start, end + 1):
            if f in marks:
                continue
            p, q = ahead.get(f), back.get(f)
            if p and q:
                mid = between(p, q, (f - a) / (b - a))
                out[f] = snap(looks[f], mid) if use_paper else snap_patch(grays[f], mid, refs[a])
            elif p or q:
                out[f] = p or q
    # Bridge missing frames inside a tracked hand using its finger-local cigarette offset.
    if anchors and marks:
        rels = []
        for f, c in marks.items():
            if f in anchors:
                cx, cy, turn, size = anchors[f]
                r = local([0, *c], cx, cy, turn, size)
                rels.append([r[0], r[1], r[2], c[3] / max(size, 1.0), c[4] / max(size, 1.0)])
        if rels:
            med = np.median(rels, axis=0)
            a_min, a_max = min(anchors), max(anchors)
            for f, (cx, cy, turn, size) in sorted(anchors.items()):
                if f in out or not (a_min <= f <= a_max):
                    continue
                pred = from_local(med, cx, cy, turn, size)
                out[f] = snap(looks[f], pred) if (use_paper and white(looks[f], pred) > 0.08) else pred
    nearest_ref = lambda f: refs[min(known, key=lambda k: abs(k - f))]  # noqa: E731
    if use_paper:
        out = {f: c for f, c in out.items() if f in marks or white(looks[f], c) > 0.08
               or (anchors and f in anchors) or ncc(patch(grays[f], c), nearest_ref(f)) > 0.55}
    else:
        out = {f: c for f, c in out.items() if f in marks or ncc(patch(grays[f], c), nearest_ref(f)) > 0.34
               or (anchors and f in anchors)}
    known = sorted(out)
    for a, b in zip(known, known[1:]):
        for f in range(a + 1, b if b - a <= LEAP else a):  # a fast hand smears past the trail for a few pictures
            c = between(out[a], out[b], (f - a) / (b - a))
            reach = 0.6 * c[3] + 0.3 * float(np.hypot(out[b][0] - out[a][0], out[b][1] - out[a][1]))
            tries = [[c[0] + x, c[1] + y, *c[2:]] for x in np.linspace(-reach, reach, 9) for y in np.linspace(-reach, reach, 9)]
            if use_paper:
                out[f] = max([c, *tries], key=lambda t: white(looks[f], t) - 0.1 * np.hypot(t[0] - c[0], t[1] - c[1]) / max(reach, 1.0))
            else:
                ref = nearest_ref(f)
                out[f] = max([c, *tries], key=lambda t: ncc(patch(grays[f], t), ref) - 0.12 * np.hypot(t[0] - c[0], t[1] - c[1]) / max(reach, 1.0))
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
        box([*c[:3], c[3] + 2 * c[4], 2 * c[4]], 16), box(c, 12)))
    # the paper (plus tan filter/ember touching the stick ends) decides the real width
    b_ch, g_ch, r_ch = cv.split(part.astype(np.float32))
    ember = ((r_ch > 135) & ((r_ch - b_ch) > 40) & (g_ch > 65) & (g_ch < r_ch - 12))
    tip_zone = cv.fillPoly(np.zeros(part.shape[:2], np.uint8), [np.int32(box([*c[:3], c[3] + 1.8 * c[4], c[4] * 1.15], 8))], 255)
    body = ((paper(part) > 0.22) & (near > 0)) | (ember & (tip_zone > 0))
    count, label = cv.connectedComponents(body.astype(np.uint8))
    touch = np.unique(label[hole > 0])
    rest = np.isin(label, touch[touch > 0]).astype(np.uint8) * 255
    hole |= cv.dilate(rest, cv.getStructuringElement(cv.MORPH_ELLIPSE, (11, 11)))
    fill = cv.GaussianBlur(cv.inpaint(part, hole, 7, cv.INPAINT_TELEA), (0, 0), 2.0)
    soft = cv.GaussianBlur(cv.dilate(hole, np.ones((3, 3), np.uint8)), (0, 0), 2.2)[..., None] / 255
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
    """Hands, mouth puff windows, possible cigarettes and a small picture of each, for one stretch of the clip."""
    clip, start, end = job
    import mediapipe as mp
    from mediapipe.tasks.python import vision

    cv.setNumThreads(2)
    model = ROOT / "bin" / "models" / "hand_landmarker.task"
    options = vision.HandLandmarkerOptions(
        base_options=mp.tasks.BaseOptions(model_asset_buffer=model.read_bytes()), num_hands=4,
        min_hand_detection_confidence=0.25, min_hand_presence_confidence=0.25)
    video = cv.VideoCapture(str(clip))
    video.set(cv.CAP_PROP_POS_FRAMES, start)
    width, height = video.get(3), video.get(4)
    fw, fh = max(160, round(width / 3)), max(160, round(height / 3))
    face_det = cv.FaceDetectorYN.create(str(YUNET), "", (fw, fh), 0.72, 0.3, 4) if YUNET.is_file() else None
    seen, mouths = [], []
    with vision.HandLandmarker.create_from_options(options) as detector:
        for i in range(start, end):
            if not video.grab():
                break
            if i % STEP:
                continue
            frame = video.retrieve()[1]
            image = mp.Image(image_format=mp.ImageFormat.SRGB, data=cv.cvtColor(frame, cv.COLOR_BGR2RGB))
            hand_pts = []
            for hand in detector.detect(image).hand_landmarks:
                p = np.array([(q.x * width, q.y * height) for q in hand])
                size = float(max(np.linalg.norm(p[0] - p[9]), 1.3 * np.linalg.norm(p[5] - p[17])))
                x, y = p[TIPS].mean(0).tolist()
                turn = float(np.arctan2(*(p[9] - p[0])[::-1]))
                hand_pts.append((x, y))
                found = sticks(frame, p, size)
                r = int(1.4 * size)
                edge = cv.copyMakeBorder(frame, r, r, r, r, cv.BORDER_CONSTANT)
                u, v = int(min(max(x, 0), width - 1)), int(min(max(y, 0), height - 1))
                seen.append((i, x, y, size, turn, found, cv.resize(edge[v:v + 2 * r, u:u + 2 * r], (190, 190)), (u - r, v - r, 95 / r)))
            if face_det is not None:
                small = cv.resize(frame, (fw, fh), interpolation=cv.INTER_AREA)
                faces = face_det.detect(small)[1]
                sx, sy = width / fw, height / fh
                for q in faces if faces is not None else []:
                    if q[2] * sx < 90:
                        continue
                    ml, mr = (float(q[10] * sx), float(q[11] * sy)), (float(q[12] * sx), float(q[13] * sy))
                    mx, my = (ml[0] + mr[0]) / 2, (ml[1] + mr[1]) / 2
                    msize = float(max(q[2] * sx, q[3] * sy) * 0.55)
                    mturn = float(np.arctan2(mr[1] - ml[1], mr[0] - ml[0]))
                    mfound = sticks_at(frame, mx, my, msize, np.array([[ml, mr]], dtype=np.float32))
                    near_hand = any(np.hypot(hx - mx, hy - my) < 1.35 * msize for hx, hy in hand_pts)
                    if mfound or near_hand:
                        r = int(1.35 * msize)
                        edge = cv.copyMakeBorder(frame, r, r, r, r, cv.BORDER_CONSTANT)
                        u, v = int(min(max(mx, 0), width - 1)), int(min(max(my, 0), height - 1))
                        mouths.append((i, mx, my, msize, mturn, mfound, cv.resize(edge[v:v + 2 * r, u:u + 2 * r], (190, 190)), (u - r, v - r, 95 / r)))
    video.release()
    return seen, mouths


def scan(clip, cuts=()):
    video = cv.VideoCapture(str(clip))
    fps, count = video.get(cv.CAP_PROP_FPS), int(video.get(cv.CAP_PROP_FRAME_COUNT))
    video.release()
    edges = [round(count * k / 8) for k in range(9)]
    with ProcessPoolExecutor(4) as pool:
        parts = list(pool.map(read_hands, [(clip, a, b) for a, b in zip(edges, edges[1:])]))
    seen = [s for a, _ in parts for s in a]
    mouths = [m for _, b in parts for m in b]
    hands, kinds, tiles = [], [], []
    for kind, group in (("hand", seen), ("mouth", mouths)):
        for track_rows in follow(group, cuts, fps):
            options = [[(c, local(c, s[1], s[2], s[4], s[3])) for c in s[5]] for s in track_rows]
            rows = []
            for s, j, found in zip(track_rows, path(options), options):
                stick = None if j is None else [round(float(q), 2) for q in found[j][0][1:]]
                if stick:
                    u, v, k = s[7]
                    corners = (box(stick, 6) - (u, v)) * k
                    cv.polylines(s[6], [np.int32(corners)], True, (0, 255, 0), 1, cv.LINE_AA)
                rows.append([s[0], round(s[1], 1), round(s[2], 1), round(s[3], 1), stick, round(s[4], 3)])
            hands.append(rows)
            kinds.append(kind)
            tiles.append([s[6] for s in track_rows])
    return dict(version=3, fps=fps, frames=count, cuts=sorted(cuts), kinds=kinds, hands=hands), tiles


def sheet(data, views, path):
    rows, kinds = [], data.get("kinds") or ["hand"] * len(data["hands"])
    for n, (hand, kind, pictures) in enumerate(zip(data["hands"], kinds, views), 1):
        pick = [round(k) for k in np.linspace(0, len(hand) - 1, min(8, len(hand)))]
        tiles = [pictures[k].copy() for k in pick]
        for tile, k in zip(tiles, pick):
            cv.putText(tile, f"{hand[k][0] / data['fps']:.1f}", (6, 184), 0, 0.55, (0, 255, 255), 2)
        hits = sum(bool(s[4]) for s in hand)
        tag = f"{'M' if kind == 'mouth' else ''}{n}{'?' if hits > 1 else ''}"
        color = (255, 220, 0) if kind == "mouth" else (0, 255, 0)
        cv.putText(tiles[0], tag, (6, 34), 0, 1.1, color, 3)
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
    """Where the cigarette or vape is in every picture: {frame: [shape, ...]} in clip pixels."""
    fps, cuts = data["fps"], [0, *data["cuts"], data["frames"]]
    shots = {}
    for n in hands:
        track_rows = data["hands"][n - 1]
        rows = {s[0]: s[4] for s in track_rows if s[4]}
        anchors = {s[0]: (s[1], s[2], s[5] if len(s) > 5 else 0.0, s[3]) for s in track_rows}
        if rows:
            start = max(c for c in cuts if c <= min(rows))
            shots.setdefault(start, []).append((True, rows, anchors))
    by_shot = {}
    for t, x1, y1, x2, y2, *which in marks:
        f, long = min(round(t * fps), data["frames"] - 1), float(np.hypot(x2 - x1, y2 - y1))
        by_shot.setdefault((max(c for c in cuts if c <= f), *which), {})[f] = [(x1 + x2) / 2, (y1 + y2) / 2, float(np.arctan2(y2 - y1, x2 - x1)), long, max(12, 0.28 * long)]
    for (start, *_), rows in by_shot.items():
        shots.setdefault(start, []).append((False, rows, None))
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
        for found, rows, anchors in groups:
            small = {f - start: [c[0] * HALF, c[1] * HALF, c[2], c[3] * HALF, c[4] * HALF] for f, c in rows.items() if 0 <= f - start < len(grays)}
            small_anchors = ({f - start: (a[0] * HALF, a[1] * HALF, a[2], a[3] * HALF) for f, a in anchors.items() if 0 <= f - start < len(grays)}
                             if anchors else None)
            if found:
                small = {f: grow(looks[f], snap(looks[f], c)) for f, c in small.items()}
                long = float(np.median([c[3] for c in small.values()]))  # one length, so the patch does not pump
                small = {f: [*c[:3], long, c[4]] for f, c in small.items()}
            for f, c in track(grays, looks, small, anchors=small_anchors).items():
                out.setdefault(f + start, []).append([c[0] / HALF, c[1] / HALF, c[2], c[3] / HALF, c[4] / HALF])
    return out


def audit(cleaned_clip, data, done, hands=(), marks=()):
    """Find leaks after apply: uncovered gaps inside selected hands, residual white sticks, and unselected suspects."""
    fps = data["fps"]
    done_frames = {int(f) for f in done}
    gaps, residual, suspects = [], [], []
    # 1) Uncovered gaps >= 3 frames inside any selected hand/mouth track
    for n in hands:
        track_rows = data["hands"][n - 1]
        if not track_rows:
            continue
        f0, f1 = track_rows[0][0], track_rows[-1][0]
        missing = [f for f in range(f0, f1 + 1) if f not in done_frames]
        run_start = prev = None
        for f in [*missing, None]:
            if f is not None and prev is not None and f == prev + 1:
                prev = f
                continue
            if run_start is not None and prev - run_start + 1 >= 3:
                gaps.append([round(run_start / fps, 2), round(prev / fps, 2), n])
            run_start = prev = f
    # 2) Residual stick check on the cleaned video around selected hands
    if hands and Path(cleaned_clip).is_file():
        video = cv.VideoCapture(str(cleaned_clip))
        for n in hands:
            for s in data["hands"][n - 1][::2]:
                f, x, y, size = s[0], s[1], s[2], s[3]
                if f not in done_frames:
                    continue
                video.set(cv.CAP_PROP_POS_FRAMES, f)
                ok, frame = video.read()
                if not ok:
                    continue
                found = sticks_at(frame, x, y, size, np.array([[[x - size * 0.3, y], [x + size * 0.3, y]]], dtype=np.float32))
                if found and min(found)[0] < 0.08:  # score > 0.34 right where the hand is
                    residual.append([round(f / fps, 2), n])
        video.release()
    # 3) Unselected tracks that looked like a cigarette (hits >= 2) or mouth puff window
    selected = set(hands)
    kinds = data.get("kinds") or ["hand"] * len(data["hands"])
    mark_shots = set()
    cuts = [0, *data["cuts"], data["frames"]]
    for m in marks:
        mf = min(round(m[0] * fps), data["frames"] - 1)
        mark_shots.add(max(c for c in cuts if c <= mf))
    for n, (track_rows, kind) in enumerate(zip(data["hands"], kinds), 1):
        if n in selected or not track_rows:
            continue
        hits = sum(bool(s[4]) for s in track_rows)
        shot_start = max(c for c in cuts if c <= track_rows[0][0])
        if (hits >= 2 or kind == "mouth") and shot_start not in mark_shots:
            suspects.append([n, kind, round(track_rows[0][0] / fps, 1), round(track_rows[-1][0] / fps, 1), hits])
    return dict(gaps=gaps, residual=residual, suspects=suspects)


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
        report = audit(a.paths[1], data, done, a.hands, marks)
        a.paths[1].with_name(f"{a.paths[1].stem}-audit.json").write_text(json.dumps(report, indent=1), encoding="utf-8")
        print(len(done), "frames cleaned")
        if report["gaps"]:
            print("LEAK gaps (s, hand):", report["gaps"])
        if report["residual"]:
            print("LEAK residual white sticks (s, hand):", report["residual"])
        if report["suspects"]:
            print("Check unselected tracks [id, kind, from_s, to_s, hits]:", report["suspects"])


if __name__ == "__main__":
    main()
