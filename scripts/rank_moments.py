"""Rank reviewed story arcs, retaining the evidence and reasons for exclusions."""
import argparse
import json
import math
from pathlib import Path

from clip_results import learned, load

WEIGHTS = {"hook": 3, "payoff": 3, "surprise": 2, "reaction": 1, "share": 1}
EDITORIAL = dict(hook=20, emotion=15, payoff=15, surprise=10, share=10,
                 discussion=10, relatable=10, reaction=5)


def load_history(work, paths):
    history = []
    for path in [*paths, *work.glob("*/published.json")]:
        records = json.loads(path.read_text(encoding="utf-8-sig"))
        history.extend(records["selected"] if isinstance(records, dict) else records)
    return history


def overlaps(item, prior):
    overlap = min(item["end"], prior["end"]) - max(item["start"], prior["start"])
    return overlap >= min(c["end"] - c["start"] for c in (item, prior)) / 2


def audience(scan, start, end):
    values = [point["value"] for point in scan.get("heatmap", [])
              if point["start_time"] < end and point["end_time"] > start]
    if not scan.get("heatmap"):
        values = [p["score"] for p in scan.get("heatmapPeaks", [])
                  if start <= p["startSec"] < end]
    timestamps = scan.get("commentTimes") or []
    count = sum(start <= t < end for t in timestamps)
    signals = [max(0, min(1, max(values)))] if values else []
    if timestamps:
        signals.append(min(1, count / 3))
    if not signals:
        return {}
    return dict(replayPeak=max(values, default=None), commentHits=count,
                audienceSignal=sum(signals) / len(signals))


def rank(candidates, count, history=(), results=()):
    expanded = any(set(c["scores"]) & (EDITORIAL.keys() - WEIGHTS.keys()) for c in candidates)
    weights = learned(EDITORIAL if expanded else WEIGHTS, results)
    maximum = 100 if expanded else 30
    eligible, rejected, chosen = [], [], []
    for raw in candidates:
        item = dict(raw)
        start, hook, payoff, end = (item[k] for k in ("start", "hookAt", "payoffEnd", "end"))
        if not all(type(t) in (int, float) and math.isfinite(t) for t in (start, hook, payoff, end)):
            raise ValueError("Expected source timestamps in seconds")
        scores = item["scores"]
        if not weights.keys() <= scores.keys():
            raise ValueError("Use the same complete scoring rubric for all candidates")
        if any(type(scores[k]) is not int or not 0 <= scores[k] <= 3 for k in weights):
            raise ValueError("Expected ratings from 0 to 3")
        base = sum(scores[k] * weight for k, weight in weights.items()) / (3 * sum(weights.values()))
        signal = item.get("audienceSignal")
        if signal is not None:
            if not 0 <= signal <= 1:
                raise ValueError("Invalid audience signal")
            base = .95 * base + .05 * signal
        item["points"] = round(base * maximum, 2)
        reason = None
        if not 0 <= start <= hook < payoff <= end or hook - start > 3:
            reason = "Periksa batas cerita dan tiga detik pertama"
        elif item.get("contextChecked") is not True or item.get("resolved") is not True:
            reason = "Konteks atau penutup belum terverifikasi"
        elif any(not isinstance(item.get(k), str) or not item[k].strip()
                 for k in ["story", "hook", "payoff", "whyShare"]):
            reason = "Bukti momen belum lengkap"
        elif min(scores["hook"], scores["payoff"]) < 2 or item["points"] < maximum * .7:
            reason = "Pembuka, payoff, atau daya tarik keseluruhan kurang kuat"
        elif any(overlaps(item, old) for old in history):
            reason = "Sudah pernah diproduksi"
        if reason:
            rejected.append(dict(item, reason=reason))
        else:
            eligible.append(item)
    eligible.sort(key=lambda x: (x["points"], x["scores"]["payoff"], x["scores"]["hook"]), reverse=True)
    for item in eligible:
        for prior in chosen:
            if item["story"].strip().casefold() == prior["story"].strip().casefold() or overlaps(item, prior):
                rejected.append(dict(item, reason="Cerita atau rentang berulang", duplicateOf=prior["story"]))
                break
        else:
            chosen.append(item)
    return dict(maxPoints=maximum, selected=chosen[:count], reserves=chosen[count:], rejected=rejected,
                shortfall=max(0, count - len(chosen)))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("candidates", type=Path)
    parser.add_argument("--scan", type=Path, help="Optional scan JSON for replay context")
    parser.add_argument("--history", type=Path, action="append", default=[])
    parser.add_argument("--count", required=True, type=int)
    args = parser.parse_args()
    if args.count < 1:
        parser.error("Expected a positive clip count")
    candidates = json.loads(args.candidates.read_text(encoding="utf-8-sig"))
    if args.scan:
        scan = json.loads(args.scan.read_text(encoding="utf-8-sig"))
        for item in candidates:
            if scan.get("durationSec") and item["end"] > scan["durationSec"]:
                parser.error("Candidate exceeds source duration")
            item.update(audience(scan, item["start"], item["end"]))
    directory = args.candidates.resolve().parent
    history = load_history(directory, args.history)
    result = rank(candidates, args.count, history, load())
    if directory.name == "render-work":
        (directory / "ranking.json").write_text(json.dumps(result, indent=2, ensure_ascii=False),
                                                encoding="utf-8")
    print(json.dumps(result, indent=2, ensure_ascii=False))
