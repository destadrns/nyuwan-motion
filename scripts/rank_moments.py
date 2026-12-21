"""Rank reviewed story arcs, retaining the evidence and reasons for exclusions."""
import argparse
import json
import math
from pathlib import Path

WEIGHTS = {"hook": 3, "payoff": 3, "surprise": 2, "reaction": 1, "share": 1}


def rank(candidates, count):
    eligible, rejected, chosen = [], [], []
    for raw in candidates:
        item = dict(raw)
        start, hook, payoff, end = (item[k] for k in ("start", "hookAt", "payoffEnd", "end"))
        if not all(type(t) in (int, float) and math.isfinite(t) for t in (start, hook, payoff, end)):
            raise ValueError("Expected source timestamps in seconds")
        scores = item["scores"]
        if any(type(scores[k]) is not int or not 0 <= scores[k] <= 3 for k in WEIGHTS):
            raise ValueError("Expected ratings from 0 to 3")
        item["points"] = sum(scores[k] * weight for k, weight in WEIGHTS.items())
        reason = None
        if not 0 <= start <= hook < payoff <= end or hook - start > 3:
            reason = "Periksa batas cerita dan tiga detik pertama"
        elif item.get("contextChecked") is not True or item.get("resolved") is not True:
            reason = "Konteks atau penutup belum terverifikasi"
        elif any(not isinstance(item.get(k), str) or not item[k].strip()
                 for k in ["story", "hook", "payoff", "whyShare"]):
            reason = "Bukti momen belum lengkap"
        elif min(scores["hook"], scores["payoff"]) < 2 or item["points"] < 21:
            reason = "Pembuka, payoff, atau daya tarik keseluruhan kurang kuat"
        if reason:
            rejected.append(dict(item, reason=reason))
        else:
            eligible.append(item)
    eligible.sort(key=lambda x: (x["points"], x["scores"]["payoff"], x["scores"]["hook"]), reverse=True)
    for item in eligible:
        for prior in chosen:
            overlap = min(item["end"], prior["end"]) - max(item["start"], prior["start"])
            shorter = min(c["end"] - c["start"] for c in (item, prior))
            if item["story"].strip().casefold() == prior["story"].strip().casefold() or overlap >= shorter / 2:
                rejected.append(dict(item, reason="Cerita atau rentang berulang", duplicateOf=prior["story"]))
                break
        else:
            chosen.append(item)
    return dict(selected=chosen[:count], reserves=chosen[count:], rejected=rejected,
                shortfall=max(0, count - len(chosen)))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("candidates", type=Path)
    parser.add_argument("--scan", type=Path, help="Optional scan JSON for replay context")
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
            values = [point["value"] for point in scan.get("heatmap", [])
                      if point["start_time"] < item["end"] and point["end_time"] > item["start"]]
            item["replayPeak"] = max(values, default=None)
    result = rank(candidates, args.count)
    directory = args.candidates.resolve().parent
    if directory.name == "render-work":
        (directory / "ranking.json").write_text(json.dumps(result, indent=2, ensure_ascii=False),
                                                encoding="utf-8")
    print(json.dumps(result, indent=2, ensure_ascii=False))
