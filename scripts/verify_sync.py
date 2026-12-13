#!/usr/bin/env python3
"""
Nyuwanlex — Word-Locked Overlay & SFX Timing Validator (`scripts/verify_sync.py`)

Prints the exact spoken words from `words.json` that fall inside every overlay's
[startSec..endSec] window (plus 1.5s lead-in context) and flags timing mismatches:
  - Cutaway duration > 4.5s (violates 2.5-4.5s punchy cutaway rule)
  - Total full-screen cutaway ratio > 30% (violates 70-80% live speaker face rule)
  - Overlay with zero overlapping spoken words (floating on dead silence)
  - Overlapping top-zone overlays (`editorial-ticker` + `editorial-pointer`)
"""
import argparse
import json
import sys
from pathlib import Path

FULL_STAGE = {
    "living-search-scan",
    "living-rule-breaker",
    "living-lottie-kinetic",
    "living-broll-kinetic",
    "adaptive-myth-buster",
    "adaptive-stat-impact",
    "adaptive-story-quote",
    "adaptive-process-flow",
    "adaptive-meter-shift",
    "adaptive-duel-compare",
    "adaptive-clip-cutaway",
    "adaptive-editorial-stage",
    "anim-dan-koe",
    "anim-minimal-steps",
    "anim-minimal-graph",
    "anim-exploded-breakdown",
    "anim-kurzgesagt",
    "anim-life-milestone",
    "anim-hourglass-meaning",
    "anim-digital-shelf",
    "anim-stomach-acid",
    "anim-meal-clock",
    "anim-audience-stage",
}


def words_in_range(words: list[dict], start: float, end: float) -> str:
    hits = [w["word"] for w in words if float(w["endSec"]) >= start and float(w["startSec"]) <= end]
    return " ".join(hits)


def main() -> None:
    p = argparse.ArgumentParser(description="Verify word-level sync of overlays in project.json.")
    p.add_argument("project_json", help="Path to projects/<slug>/project.json")
    p.add_argument("--words", help="Optional path to words.json (defaults to captions inside project.json)")
    args = p.parse_args()

    proj = json.loads(Path(args.project_json).read_text(encoding="utf-8"))
    words: list[dict] = []
    if args.words:
        words = json.loads(Path(args.words).read_text(encoding="utf-8")).get("words", [])
    else:
        for cap in proj.get("captions", []):
            words.extend(cap.get("words", []))

    dur = float(proj.get("durationSec", 0) or 1)
    overlays = proj.get("overlays", [])
    cutaway_sec = 0.0
    warnings: list[str] = []

    print(f"=== SYNC AUDIT: {args.project_json} ({dur:.2f}s, {len(overlays)} overlays, {len(words)} words) ===\n")
    for i, ov in enumerate(overlays):
        s = float(ov["startSec"])
        e = float(ov["endSec"])
        span = e - s
        otype = ov.get("type", "?")
        is_full = otype in FULL_STAGE
        if is_full:
            cutaway_sec += span

        before = words_in_range(words, max(0.0, s - 1.5), s - 0.05)
        during = words_in_range(words, s, e)
        after = words_in_range(words, e + 0.05, e + 1.5)
        label = ov.get("title") or ov.get("highlightPhrase") or ov.get("tag") or ""

        print(f"[{i+1}] {otype} ({s:.2f}s-{e:.2f}s | {span:.2f}s) :: {label}")
        print(f"    BEFORE : {before or '(silence)'}")
        print(f"    DURING : {during or '(NO SPOKEN WORDS!)'}")
        print(f"    AFTER  : {after or '(end)'}")

        if is_full and span > 4.6:
            warnings.append(f"Overlay #{i+1} ({otype}) duration {span:.2f}s exceeds 4.5s max cutaway rule")
        if is_full and not during.strip():
            warnings.append(f"Overlay #{i+1} ({otype}) has ZERO spoken words during [{s:.2f}-{e:.2f}s]")

    # Check ticker + pointer collision
    top_ov = [o for o in overlays if o.get("type") in ("editorial-ticker", "editorial-pointer")]
    for a_idx in range(len(top_ov)):
        for b_idx in range(a_idx + 1, len(top_ov)):
            a, b = top_ov[a_idx], top_ov[b_idx]
            if float(a["startSec"]) < float(b["endSec"]) and float(b["startSec"]) < float(a["endSec"]):
                warnings.append(f"Top-zone collision: {a['type']} & {b['type']} overlap")

    ratio = (cutaway_sec / dur) * 100.0
    print(f"\nLIVE SPEAKER RATIO: {100.0 - ratio:.1f}% live | {ratio:.1f}% cutaway ({cutaway_sec:.2f}s / {dur:.2f}s)")
    if ratio > 30.0:
        warnings.append(f"Cutaway ratio {ratio:.1f}% > 30% (speaker face should be >= 70%)")

    if warnings:
        print("\nWARNINGS:")
        for w in warnings:
            print(f"  - {w}")
        sys.exit(2)
    else:
        print("\nSYNC AUDIT PASSED (0 warnings).")


if __name__ == "__main__":
    main()
