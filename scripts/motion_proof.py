"""Small, comparable motion signatures taken before captions or branding."""

import cv2 as cv
import numpy as np


def capture(frame, source=None):
    small = cv.resize(frame, (108, 192), interpolation=cv.INTER_AREA)
    if source is None:
        gray = cv.cvtColor(small, cv.COLOR_BGR2GRAY)
        shape = cv.Canny(gray, 29, 85)
    else:
        shape = cv.absdiff(small, source).max(axis=2)
        shape[shape < 24] = 0
    return dict(
        shape=cv.resize(shape, (9, 16), interpolation=cv.INTER_AREA).flatten().tolist(),
        color=cv.resize(small, (3, 4), interpolation=cv.INTER_AREA).flatten().tolist(),
    )


def compare(left, right):
    def distance(a, b):
        return float(np.abs(a - b).mean())

    def array(seq, key):
        return np.asarray([s[key] for s in seq], dtype="f")

    results = []
    for a in left:
        for b in right:
            if a["type"] != b["type"] or min(len(a["samples"]), len(b["samples"])) < 3:
                continue
            x, y = (array(s["samples"], "shape") for s in (a, b))
            n = min(len(x), len(y))
            x, y = x[:n], y[:n]
            if min(x.max(), y.max()) < 4:
                continue
            silhouette = float((x * y).sum() / (np.linalg.norm(x) * np.linalg.norm(y)))
            palette = distance(*(array(s["samples"], "color")[:n] for s in (a, b)))
            motion = distance(np.diff(x, axis=0), np.diff(y, axis=0))
            if silhouette > 0.82:
                duplicate = (
                    silhouette > 0.94
                    and motion < 2.5
                    and (a["type"] == "type" or palette < 10)
                )
                results.append(
                    dict(
                        seconds=[a["start"], b["start"]],
                        overlap=round(silhouette, 3),
                        colorDelta=round(palette, 2),
                        motionDelta=round(motion, 2),
                        block=duplicate,
                    )
                )
    return results


class Proof:
    def __init__(self, beats, scenes):
        self.frames = {}
        self.log = []
        self.tiles = []
        self.composites = []
        for e in sorted(beats + scenes, key=lambda e: e["start"]):
            if e.get("kind") == "ink":
                continue
            entry = dict(
                type="type" if e.get("kind") in ("headline", "echo", "surround", "onfootage") else "scene",
                start=e["start"],
                samples=[],
            )
            self.log.append(entry)
            start, end = round(e["start"] * 30), round(e["end"] * 30)
            for t in (0.06, 0.25, 0.50, 0.75, 0.94):
                self.frames[start + round((end - start - 1) * t)] = entry

    def record(self, i, frame, source):
        entry = self.frames.get(i)
        if entry:
            entry["samples"].append(capture(frame, source))
            self.tiles.append(cv.resize(frame, (135, 240), interpolation=cv.INTER_AREA))

    def record_composite(self, i, frame):
        if i in self.frames:
            self.composites.append(
                cv.resize(frame, (225, 400), interpolation=cv.INTER_AREA)
            )

    def sheet(self, path, composite=False):
        tiles = self.composites if composite else self.tiles
        if tiles:
            tiles = tiles + [np.zeros_like(tiles[0]) for _ in range(-len(tiles) % 5)]
            rows = [np.hstack(tiles[j : j + 5]) for j in range(0, len(tiles), 5)]
            if not cv.imwrite(str(path), np.vstack(rows)):
                raise OSError(f"Could not write proof sheet {path}")


def audit_reports(paths):
    import json
    from pathlib import Path
    from itertools import combinations

    clips = [
        item
        for p in paths
        for item in json.loads(Path(p).read_text(encoding="utf-8-sig"))["clips"]
    ]
    names = [item["name"] for item in clips]
    if not clips or len(set(names)) != len(clips):
        raise ValueError("Provide distinct reviewed clips")
    pairs = []
    for left, right in combinations(clips, 2):
        matches = compare(left["visualProof"], right["visualProof"])
        pairs.append(dict(pair=[left["name"], right["name"]], matches=matches))
    return pairs


if __name__ == "__main__":
    import argparse, json

    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("reports", nargs="+")
    results = audit_reports(parser.parse_args().reports)
    print(json.dumps(results, indent=2))
    if any(hit["block"] for pair in results for hit in pair["matches"]):
        raise SystemExit(2)
