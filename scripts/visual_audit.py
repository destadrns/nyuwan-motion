"""Compare locally rendered inserts by appearance, independently of plan labels."""

from pathlib import Path
import cv2 as cv
import numpy as np


def features(frames):
    stack = np.stack(
        [cv.resize(f, (90, 160), interpolation=cv.INTER_AREA) for f in frames]
    )
    gray = [cv.cvtColor(f, cv.COLOR_BGR2GRAY) for f in stack]
    edges = np.stack([cv.Canny(g, 32, 85) for g in gray])
    # Average over multiple phases to avoid measuring a transitional frame.
    flat = np.mean([cv.absdiff(g, cv.blur(g, (5, 5))) < 3 for g in gray])
    changes = (np.abs(np.diff(stack.astype("i2"), axis=0)).max(axis=3) > 20).mean(
        axis=(1, 2)
    )
    border = np.concatenate((stack[:, :23], stack[:, -23:]), axis=1)
    mid = stack[len(stack) // 2]
    panels = []
    for contour in cv.findContours(
        cv.Canny(mid, 40, 95), cv.RETR_LIST, cv.CHAIN_APPROX_SIMPLE
    )[0]:
        x, y, w, h = cv.boundingRect(contour)
        if (
            0.10 * 14400 < w * h < 0.85 * 14400
            and cv.contourArea(contour) > 0.89 * w * h
        ):
            panels.append([x, y, w, h])
    return dict(
        flat=round(float(flat), 3),
        panel=bool(panels),
        motion=changes.round(4).tolist(),
        border=cv.resize(np.mean(border, axis=0), (3, 4))
        .round()
        .astype(int)
        .flatten()
        .tolist(),
        palette=cv.resize(np.mean(stack, axis=0), (5, 8))
        .round()
        .astype(int)
        .flatten()
        .tolist(),
        edges=cv.resize(np.mean(edges, axis=0), (6, 10), interpolation=cv.INTER_AREA)
        .round()
        .astype(int)
        .flatten()
        .tolist(),
    )


def sample(path):
    cap = cv.VideoCapture(str(path))
    try:
        n = int(cap.get(cv.CAP_PROP_FRAME_COUNT))
        if n < 7:
            return None
        frames = []
        for idx in np.linspace(0.10, 0.90, 7):
            cap.set(cv.CAP_PROP_POS_FRAMES, round((n - 1) * idx))
            ok, frame = cap.read()
            if not ok:
                return None
            frames.append(frame)
        return features(frames)
    finally:
        cap.release()


def compare(a, b):
    def delta(key):
        return float(np.mean(np.abs(np.array(a[key]) - np.array(b[key]))))

    similar = delta("border") < 9 and delta("palette") < 28
    still = max(np.median(a["motion"]), np.median(b["motion"])) < 0.065
    simple = min(a["flat"], b["flat"]) > 0.8
    same = delta("palette") < 4 and delta("edges") < 3 and delta("motion") < 0.04
    if same:
        return "Repeated insert with matching layout, color and timing"
    if similar and simple and still:
        return "Same flat backdrop and low-action composition"
    return None


def inspect(scenes, base):
    result = []
    for scene in scenes:
        if scene.get("effect") != "video" or not scene.get("src"):
            continue
        path = base / scene["src"]
        if (
            str(path).startswith(("//", chr(92) * 2))
            or not path.is_file()
            or path.suffix.lower() not in (".mp4", ".mov", ".mkv", ".webm")
        ):
            continue
        data = sample(path)
        if data:
            result.append(
                dict(
                    at=scene["start"], reason=scene.get("slopReason", ""), metrics=data
                )
            )
    return result


def enforce(batch, prior=()):
    history = [(row, item) for row in prior for item in row.get("insertReview", [])]
    for row in batch:
        for current in row.get("insertReview", []):
            metrics = current["metrics"]
            problems = []
            if (
                metrics["flat"] > 0.8
                and metrics["panel"]
                and np.median(metrics["motion"]) < 0.035
            ):
                problems.append(
                    "Nearly static flat rectangle. Show the action on a real object"
                )
            for previous, other in history:
                if previous is row:
                    continue
                issue = compare(metrics, other["metrics"])
                if issue:
                    problems.append(issue + " with " + previous["name"])
            current["findings"] = problems
            if not isinstance(current["reason"], str) or not current["reason"].strip():
                row["blockers"].extend(f"{current['at']}s: {p}" for p in problems)
            history.append((row, current))
