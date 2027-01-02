"""Sharp 9:16 crop with one speaker per picture, from the 4K source when it is there.

clip_kit.py cut uses it for a clip that has "who" in clips.json:
  "who": []                              whoever moves their mouth is shown. Right about three times in four, so a first draft only
  "who": [[411.2, 0.66], [475.8, 0.28]]  from that source second on, show the face at that share of the source width
An entry holds until the next one. In a shot with one face, that face is shown whatever the entry says.
render-work/seats-<clip>.jpg shows every shot with the share of each face, in red the one that was picked.
The 4K video goes in raw/<id>/v4k.mp4, without sound. Without it the crop comes from source.mp4.
"""
import subprocess as sp
from pathlib import Path

import cv2 as cv
import numpy as np

FPS = 30
YUNET = Path(__file__).resolve().parents[1] / "bin" / "models" / "face_detection_yunet_2023mar.onnx"
W, H = 1920, 1080  # every measurement below is in these pixels, whatever the source size


def calm(gray, x, y, w, h):
    """Small picture around a point of the face, with its brightness evened out."""
    patch = gray[max(0, int(y - h * 0.13)):int(y + h * 0.2), max(0, int(x - w * 0.25)):int(x + w * 0.25)]
    if not patch.size:
        return None
    patch = cv.resize(patch, (40, 26), interpolation=cv.INTER_AREA).astype(float)
    return (patch - patch.mean()) / (patch.std() + 1)


def look(flat):
    """Cuts by picture change, and per even frame the faces as (x, y, w, h, mouth movement)."""
    video = cv.VideoCapture(str(flat))
    find = cv.FaceDetectorYN.create(str(YUNET), "", (960, 540), 0.75, 0.3, 20)  # leaves and hands score up to 0.7, faces from 0.85
    change, faces, before, mouths = [], [], None, []
    while True:
        ok, image = video.read()
        if not ok:
            break
        small = cv.resize(image, (960, 540), interpolation=cv.INTER_AREA)
        tiny = cv.resize(cv.cvtColor(small, cv.COLOR_BGR2GRAY), (160, 90), interpolation=cv.INTER_AREA).astype(float)
        change.append(0 if before is None else abs(tiny - before).mean())
        before = tiny
        if (len(change) - 1) % 2:
            faces.append([])
            continue
        gray = cv.cvtColor(cv.resize(image, (W, H)) if image.shape[1] != W else image, cv.COLOR_BGR2GRAY)
        found, now = find.detect(small)[1], []
        row = []
        for q in found if found is not None else []:
            x, y, w, h = (float(v) * 2 for v in q[:4])
            if h < 45 or y < -h / 3:
                continue
            mouth = calm(gray, q[10] + q[12], q[11] + q[13], w, h)
            if mouth is None:
                continue
            last = min(mouths, key=lambda m: abs(m[0] - x), default=None)
            moved = abs(mouth - last[1]).mean() if last and abs(last[0] - x) < w / 2 else np.nan
            now.append((x, mouth))
            row.append((x, y, w, h, moved))
        mouths = now
        faces.append(row)
    return change, faces


def cuts(change, joins):
    """First frames of the shots, and the end. Joins between kept parts always count."""
    n = len(change)
    hard = {0, n, *joins} | {i for i in range(1, n) if change[i] > 12 and change[i] == max(change[max(0, i - 3):i + 4])}
    out = []
    for i in sorted(hard):
        if i in (0, n) or i in joins or i - out[-1] > 2:
            out.append(i)
    return out


def seats(faces, a, b):
    """The people in one shot: [x middle, {second: mouth movement}], without small faces in the background."""
    seen = [(i, q) for i in range(a, b) for q in faces[i]]
    if not seen:
        return []
    big = max(q[3] for _, q in seen)
    together = [i for i in range(a, b) if sum(q[3] >= 0.4 * big for q in faces[i]) > 1]
    if len(together) < 0.2 * len({i for i, _ in seen}):  # one person who leans about
        return [[float(np.median([q[0] + q[2] / 2 for _, q in seen])), {}]]
    people = []
    for i, q in seen:
        if q[3] < 0.4 * big:
            continue
        x = q[0] + q[2] / 2
        seat = next((s for s in people if abs(s[0] - x) < max(140, q[2] * 0.8)), None)
        if seat is None:
            people.append(seat := [x, {}, 0])
        seat[0] += (x - seat[0]) * 0.1
        seat[2] += 1
        if not np.isnan(q[4]):
            seat[1].setdefault((i - a) // FPS, []).append(q[4])
    return [s[:2] for s in people if s[2] > 0.25 * max(p[2] for p in people)]


def talkers(people, a, b):
    """[(first frame, seat)] by mouth movement over three seconds. Nobody is shown for less than two."""
    if len(people) < 2:
        return [(a, 0)] if people else []
    length = max(1, -(-(b - a) // FPS))
    move = np.array([[np.mean(s[1].get(t, [0])) for t in range(length)] for s in people])
    wide = np.array([np.convolve(np.pad(m, 1, "edge"), np.ones(3) / 3, "valid") for m in move])
    turns = []
    for t, seat in enumerate(np.argmax(wide, 0)):
        if not turns or seat != turns[-1][1]:
            turns.append([t, int(seat)])
    i = 1
    while i < len(turns):  # a short turn stays with the one before
        end = turns[i + 1][0] if i + 1 < len(turns) else length
        if end - turns[i][0] < 2 or turns[i][1] == turns[i - 1][1]:
            del turns[i]
        else:
            i += 1
    if len(turns) > 1 and turns[1][0] < 2:
        turns[1][0] = 0
        del turns[0]
    return [(a + t * FPS, s) for t, s in turns]


def plan(change, faces, segments, who):
    """[(first frame, end, x of the face in source pixels)] for the whole clip."""
    source = [a + j / FPS for a, b in segments for j in range(round((b - a) * FPS))]
    joins, at = [], 0
    for a, b in segments:
        joins.append(at)
        at += round((b - a) * FPS)
    edges, out = cuts(change, joins), []
    wanted = lambda i: next((x for s, x in reversed(who) if s <= source[i] + 0.03), None)  # noqa: E731
    for a, b in zip(edges, edges[1:]):
        people = seats(faces, a, b)
        turns = [(f, people[s][0]) for f, s in talkers(people, a, b)]
        if len(people) > 1 and who:
            marks = [a, *(i for i in range(a + 1, b) if wanted(i) != wanted(i - 1) and min(i - a, b - i) > 5)]
            asked = [(i, wanted(min(i + 1, b - 1))) for i in marks]
            turns = [(i, min((p[0] for p in people), key=lambda x: abs(x - share * W))) for i, share in asked if share is not None] or turns
        turns = turns or [(a, out[-1][2] if out else W / 2)]
        turns[0] = (a, turns[0][1])
        out += [(f, end, x) for (f, x), end in zip(turns, [f for f, _ in turns[1:]] + [b])]
    return out


def camera(faces, shots):
    """Crop box per frame as left, top and height. A still seat gets a still camera."""
    box = np.zeros((shots[-1][1], 3))
    for a, b, x0 in shots:
        got = [(i, min(faces[i], key=lambda q: abs(q[0] + q[2] / 2 - x0))) for i in range(a, b) if faces[i]]
        got = [(i, q) for i, q in got if abs(q[0] + q[2] / 2 - x0) < 260] or [(a, (x0 - 100, 250, 200, 280, 0))]
        at = [i for i, _ in got]
        tall = np.median([q[3] for _, q in got])
        h = float(np.clip(H * tall / (145 if tall < 130 else 205), 500 if tall < 130 else 700, H))
        w = h * 9 / 16

        def follow(values, slack):
            z = np.interp(np.arange(a, b), at, values)
            middle = np.median(z)
            if np.percentile(abs(z - middle), 95) < slack:
                return np.full(b - a, middle)
            s = min(45, max(3, (b - a) // 4))
            kernel = np.hanning(2 * s + 1)
            return np.convolve(np.pad(z, (s, s), "edge"), kernel / kernel.sum(), "valid")

        box[a:b, 0] = np.clip(follow([q[0] + q[2] / 2 for _, q in got], 0.07 * w) - w / 2, 0, W - w)
        box[a:b, 1] = np.clip(follow([q[1] + q[3] / 2 for _, q in got], 0.05 * h) - 0.37 * h, 0, H - h)
        box[a:b, 2] = h
    return box


def seat_sheet(flat, faces, shots, segments, wide=5):
    """The uncropped picture of every shot with its source second and the share of each face."""
    source = [a + j / FPS for a, b in segments for j in range(round((b - a) * FPS))]
    video, views = cv.VideoCapture(str(flat)), []
    for a, b, x0 in shots:
        i = max(range(a + a % 2, b, 2), key=lambda i: (len(faces[i]), -abs(i - (a + b) / 2)), default=a)
        video.set(cv.CAP_PROP_POS_FRAMES, i)
        view = cv.resize(video.read()[1], (480, 270), interpolation=cv.INTER_AREA)
        for x, y, w, h, _ in faces[i]:
            color = (0, 0, 255) if abs(x + w / 2 - x0) < 140 else (0, 255, 255)
            cv.rectangle(view, (int(x / 4), int(y / 4)), (int((x + w) / 4), int((y + h) / 4)), color, 2)
            cv.putText(view, f"{(x + w / 2) / W:.2f}", (int(x / 4), int(y / 4) - 5), 0, 0.6, color, 2)
        cv.putText(view, f"{source[a]:.1f}", (6, 262), 0, 0.7, (255, 255, 255), 2)
        views.append(view)
    views += [np.zeros_like(views[0])] * (-len(views) % wide)
    return cv.vconcat([cv.hconcat(views[i:i + wide]) for i in range(0, len(views), wide)])


def scrap(shots):
    """Frames at the start that belong to the shot before the cut. The cover would show them."""
    return shots[0][1] if len(shots) > 1 and shots[0][1] < 10 else 0


def draw(source, flat, segments, box, out, skip=0):
    """Cut the boxes out of the source and take the sound from flat. The first skip frames show the one after them."""
    probe = cv.VideoCapture(str(source))
    width, height = int(probe.get(cv.CAP_PROP_FRAME_WIDTH)), int(probe.get(cv.CAP_PROP_FRAME_HEIGHT))
    inputs, graph = [], ""
    for i, (a, b) in enumerate(segments):
        inputs += ["-ss", str(a), "-t", f"{b - a + 0.1:.3f}", "-i", str(source)]
        graph += f"[{i}:v]fps={FPS},trim=end_frame={round((b - a) * FPS)},setpts=PTS-STARTPTS[v{i}];"
    graph += "".join(f"[v{i}]" for i in range(len(segments))) + f"concat=n={len(segments)}:v=1[v]"
    reader = sp.Popen(["ffmpeg", "-nostdin", "-v", "error", "-threads", "3", *inputs, "-filter_complex", graph, "-map", "[v]",
                       "-f", "rawvideo", "-pix_fmt", "bgr24", "-"], stdout=sp.PIPE)
    writer = sp.Popen(["ffmpeg", "-nostdin", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", "1080x1920", "-r", str(FPS), "-i", "-",
                       "-i", str(flat), "-map", "0:v", "-map", "1:a", "-c:a", "copy", "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p",
                       "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-c:v", "libx264", "-preset", "veryfast", "-crf", "14",
                       "-movflags", "+faststart", str(out)], stdin=sp.PIPE)
    size, done = width * height * 3, 0
    for x, y, h in box * (width / W):
        raw = reader.stdout.read(size)
        if len(raw) < size:
            break
        done += 1
        if done <= skip:
            continue
        image = np.frombuffer(raw, np.uint8).reshape(height, width, 3)
        picture = (cv.warpAffine(image, np.array([[h / 1920, 0, x], [0, h / 1920, y]]), (1080, 1920),
                                         flags=cv.INTER_CUBIC | cv.WARP_INVERSE_MAP, borderMode=cv.BORDER_REPLICATE).tobytes())
        for _ in range(skip + 1 if done == skip + 1 else 1):
            writer.stdin.write(picture)
    writer.stdin.close()
    reader.stdout.close()
    reader.wait()
    if writer.wait() or done != len(box):
        raise OSError(f"Crop stopped after {done} of {len(box)} frames")
