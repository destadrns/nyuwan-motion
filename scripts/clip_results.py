"""Keep the real numbers of uploaded clips, so the next moments are chosen with them.

python scripts/clip_results.py add wsoalFsDNWk parkir --views 120000 --watch 68
python scripts/clip_results.py                     what did well, and how the ratings shift

watch is the average percentage watched. The clip is matched to its ratings in candidates.json by a word from its
title. rank_moments.py reads the file by itself. Below 8 clips with numbers the ratings keep their normal weight.
"""
import argparse
import json
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
RESULTS = ROOT / "projects" / "hasil-tayang.json"
ENOUGH = 8


def load(path=RESULTS):
    return json.loads(path.read_text(encoding="utf-8")) if path.is_file() else []


def order(values):
    """Ranks from 0 to 1, ties shared, so one viral clip cannot outweigh all the others."""
    v = np.asarray(values, float)
    return np.array([(np.sum(v < x) + 0.5 * (np.sum(v == x) - 1)) / max(1, len(v) - 1) for x in v])


def learned(weights, rows):
    """Weights moved at most half way up or down by how each rating followed the real numbers."""
    rows = [r for r in rows if weights.keys() <= r["scores"].keys()]
    if len(rows) < ENOUGH:
        return dict(weights)
    reach = order([r["views"] for r in rows])
    watched = [r.get("watch") for r in rows]
    if all(w is not None for w in watched):
        reach = (reach + order(watched)) / 2
    trust = len(rows) / (len(rows) + 10)
    out = {}
    for key, weight in weights.items():
        rating = order([r["scores"][key] for r in rows])
        follows = np.corrcoef(rating, reach)[0, 1] if rating.std() > 0 and reach.std() > 0 else 0
        out[key] = weight * (1 + 0.5 * trust * follows)
    scale = sum(weights.values()) / sum(out.values())
    return {k: round(v * scale, 2) for k, v in out.items()}


def find(video, word):
    for base in (ROOT / "projects", ROOT / "projects" / "arsip-gaya"):
        path = base / video / "render-work" / "candidates.json"
        if path.is_file():
            hits = [c for c in json.loads(path.read_text(encoding="utf-8-sig")) if word.lower() in c["story"].lower()]
            if len(hits) == 1:
                return hits[0]
            raise SystemExit(f"{len(hits)} moments match '{word}': {[c['story'] for c in hits]}. Use a more exact word.")
    raise SystemExit(f"No candidates.json for {video}")


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = p.add_subparsers(dest="step")
    a = sub.add_parser("add")
    a.add_argument("video")
    a.add_argument("word", help="a word from the moment's title")
    a.add_argument("--views", type=int, required=True)
    a.add_argument("--watch", type=float)
    args = p.parse_args()
    rows = load()
    if args.step == "add":
        if args.views < 0 or args.watch is not None and not 0 <= args.watch <= 200:
            p.error("Expected views from 0 and a watched percentage from 0 to 200")
        moment = find(args.video, args.word)
        rows = [r for r in rows if (r["video"], r["story"]) != (args.video, moment["story"])]
        rows.append(dict(video=args.video, story=moment["story"], seconds=round(moment["end"] - moment["start"]), views=args.views,
                         watch=args.watch, scores=moment["scores"]))
        RESULTS.write_text(json.dumps(rows, ensure_ascii=False, indent=1), encoding="utf-8")
    for r in sorted(rows, key=lambda r: -r["views"]):
        print(f"{r['views']:>9,}  {'-' if r['watch'] is None else str(r['watch']) + '%':>6}  {r['seconds']:>4}s  {r['story']} ({r['video']})")
    from rank_moments import EDITORIAL
    print(f"{len(rows)} clips with numbers, {max(0, ENOUGH - len(rows))} more needed." if len(rows) < ENOUGH
          else f"Rating weights now: {learned(EDITORIAL, rows)}")


if __name__ == "__main__":
    main()
