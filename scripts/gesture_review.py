"""Find hand actions on the actual portrait crop, before illustrations cover it."""

import re
import cv2 as cv
import numpy as np
from setup_bins import BIN_DIR, ensure_model
from v2_motion import crop

MODEL = BIN_DIR / "models" / "hand_landmarker.task"
URL = "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task"
SHA = "fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1"
ACTION = re.compile(
    r"\b(?:gini|begini|caranya|seperti ini|kayak ini|segini|putar\w*|angkat\w*|tekan\w*|tarik\w*|dorong\w*|geser\w*|buka\w*|lipat\w*|tunjuk\w*|pegang\w*|genggam\w*|balik\w*|like this|turn|twist|push|pull|lift|press)\b",
    re.I,
)


def group(samples, rows):
    runs = []
    for i, points in samples:
        unused = list(points)
        for run in reversed(runs):
            t, x, y = run[-1]
            if i - t > 12 or not unused:
                continue
            p = min(unused, key=lambda p: np.hypot(p[0] - x, p[1] - y))
            if np.hypot(p[0] - x, p[1] - y) < 300:
                run.append([i, *p])
                unused.remove(p)
        runs.extend([[[i, *p]] for p in unused])
    candidates = []
    for run in runs:
        if len(run) < 3:
            continue
        span = np.ptp(np.array(run)[:, 1:], axis=0)
        if np.linalg.norm(span) < 45:
            continue
        a, b = run[0][0] / 30, run[-1][0] / 30
        context = [
            row for row in rows if a - 0.65 < row["end"] and row["times"][0] < b + 0.65
        ]
        anchors = [
            max(a, row["times"][0]) for row in context if ACTION.search(row["text"])
        ]
        candidates.append(
            dict(
                start=a,
                end=b,
                quote=" ".join(row["text"] for row in context),
                action=anchors,
                travel=round(float(np.linalg.norm(span))),
                points=[[round(t / 30, 4), x, y] for t, x, y in run],
            )
        )
    return candidates


def scan(edit, poses, panels, boundaries, rows, work, online):
    import mediapipe as mp
    from mediapipe.tasks.python import vision

    ensure_model(MODEL, URL, SHA, online, "python scripts/production_v2.py")
    opts = vision.HandLandmarkerOptions(
        base_options=mp.tasks.BaseOptions(model_asset_buffer=MODEL.read_bytes()),
        num_hands=2,
        min_hand_detection_confidence=0.45,
        min_hand_presence_confidence=0.5,
    )
    reader = cv.VideoCapture(str(edit))
    found = []
    samples = []
    try:
        with vision.HandLandmarker.create_from_options(opts) as detector:
            for i, pose in enumerate(poses):
                if i in boundaries or i in panels:
                    found.extend(group(samples, rows))
                    samples = []
                if not reader.grab():
                    raise ValueError("Missing source frame for hand scan")
                if i % 6 or i in panels:
                    continue
                ok, raw = reader.retrieve()
                if not ok:
                    raise ValueError("Undecodable source during hand scan")
                frame = cv.resize(
                    crop(raw, *pose), (360, 640), interpolation=cv.INTER_AREA
                )
                result = detector.detect(
                    mp.Image(
                        image_format=mp.ImageFormat.SRGB,
                        data=cv.cvtColor(frame, cv.COLOR_BGR2RGB),
                    )
                )
                # Index knuckle is inside a closed fist as well as an open palm.
                points = [
                    (round(h[5].x * 1080), round(h[5].y * 1920))
                    for h in result.hand_landmarks
                    if 0.01 < h[5].x < 0.99 and 0.02 < h[5].y < 0.98
                ]
                samples.append((i, points))
        found.extend(group(samples, rows))
        tiles = []
        for event in sorted(
            found, key=lambda e: (bool(e["action"]), e["travel"]), reverse=True
        )[:8]:
            for point in np.linspace(0, len(event["points"]) - 1, 4, dtype=int):
                t, x, y = event["points"][point]
                i = round(t * 30)
                reader.set(cv.CAP_PROP_POS_FRAMES, i)
                ok, raw = reader.read()
                if not ok:
                    raise ValueError("Missing contact frame")
                img = cv.resize(crop(raw, *poses[i]), (162, 288))
                cv.circle(img, (round(x * 0.15), round(y * 0.15)), 10, (0, 230, 255), 2)
                cv.putText(
                    img,
                    f"{t:.2f}",
                    (5, 22),
                    cv.FONT_HERSHEY_SIMPLEX,
                    0.6,
                    (0, 230, 255),
                    2,
                )
                tiles.append(img)
        if tiles:
            cv.imwrite(
                str(work / "hands.jpg"),
                np.vstack(
                    [np.hstack(tiles[i : i + 4]) for i in range(0, len(tiles), 4)]
                ),
            )
        return found
    finally:
        reader.release()


def resolve(brief, found):
    """Use the largest continuous displacement in the chosen beat, never invent a hand."""
    for beat in brief.get("beats", []):
        if beat.get("gesture") != "auto":
            continue
        paths = [
            [
                p
                for p in item["points"]
                if beat["start"] <= p[0] < beat["end"]
                and round(p[0] * 30) < round(beat["end"] * 30)
            ]
            for item in found
        ]
        good = [p for p in paths if 2 <= len(p) <= 64]
        travel = lambda path: float(
            np.linalg.norm(np.ptp(np.array(path)[:, 1:], axis=0))
        )
        best = max(good, key=travel, default=[])
        if not best or travel(best) < 42:
            raise ValueError(
                "No continuous moving hand inside beat. Inspect gestures.json and adjust the interval or measure points manually."
            )
        beat["gesture"] = best


def critique(brief, scenes, found):
    beats = brief.get("beats", [])
    live = [b for b in beats if b.get("kind") == "surround" and b.get("gesture")]
    issues = []
    notes = brief.get("gestureReview", [])
    if not isinstance(notes, list):
        raise ValueError("gestureReview must be a list")
    actions = sorted(set(round(t, 2) for e in found for t in e["action"]))
    for t in actions:
        if any(a <= t < b for a, b in brief.get("quiet", [])):
            continue
        if any(
            isinstance(note, dict)
            and type(note.get("at")) in (float, int)
            and abs(note["at"] - t) < 0.45
            and isinstance(note.get("reason"), str)
            and len(note["reason"].split()) >= 5
            for note in notes
        ):
            continue
        matches = [
            b
            for b in live
            if b["start"] - 0.45 <= t < b["end"]
            and any(abs(p[0] - t) < 1.1 for p in b["gesture"])
        ]
        if not matches:
            issues.append(
                f"Inspect hand action at {t}s in hands.jpg. Use a masked surround with gesture=auto, or record direction.gestureReview [{{at,reason}}] explaining this shot."
            )
        if not scenes and not any(b.get("photo") for b in beats):
            issues.append(
                f"Compare the result of the action at {t}s with a separate insert. Add one where useful or explain its omission in direction.gestureReview."
            )
    return dict(
        actions=actions,
        gestures=len(live),
        inserts=len(scenes),
        issues=list(dict.fromkeys(issues)),
    )


def caption_lanes(rows, beats):
    """Keep a whole phrase in one lane when a demonstrated hand crosses the text."""
    lanes = {}
    for beat in beats:
        hand = beat.get("gesture")
        if not hand:
            continue
        # Compare the two chest-level lanes. Keep the original on ties.
        def risk(top):
            return sum(1 for _, x, y in hand if 20 < x < 1060 and top-72 <= y <= top+264)
        if risk(1190) <= risk(1004):
            continue
        for index, row in enumerate(rows):
            if row["times"][0] < beat["end"] and row["end"] > beat["start"]:
                lanes[index] = 1004
    return lanes


def evidence(before, after, matte):
    """Count visible new bright marks outside the silhouette and changes inside it."""
    diff = cv.absdiff(before, after).max(axis=2)
    gained = after.astype("i2").max(axis=2) - before.max(axis=2)
    return dict(
        visible=int(np.count_nonzero((gained > 32) & (matte < 0.35))),
        covered=int(np.count_nonzero((diff > 8) & (matte > 0.99))),
    )


def inspect(samples):
    if sum(s["visible"] >= 120 for s in samples) < 2:
        return [
            "Overlay hidden or too faint. Inspect the composite and change the staging."
        ]
    if max(s["covered"] for s in samples) > 20:
        return ["Foreground changed under overlay. Repair the mask before delivery."]
    return []
