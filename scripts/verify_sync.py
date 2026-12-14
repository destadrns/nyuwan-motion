#!/usr/bin/env python3
"""
Nyuwanlex — Word-Locked Sync, Calm-Caption, Hook-Quality & Anti-Slop Batch Auditor (`scripts/verify_sync.py`)

Single-clip mode:
  python scripts/verify_sync.py projects/<slug>/project.json

Multi-clip Anti-Slop Batch mode (shared identity, varied editing):
  python scripts/verify_sync.py --batch projects/c1/project.json projects/c2/project.json ...
"""
import argparse
from collections import Counter
from itertools import combinations
import json
import sys
from pathlib import Path

FULL_STAGE = {
    "living-search-scan",
    "living-rule-breaker",
    "living-lottie-stage",
    "scene-sleepy-cup", "scene-cafe-order", "scene-donut-clock",
    "anim-ultraman-timer", "anim-lactic-flush",
    "world-cycling-collapse", "world-warm-tea", "world-oxygen-drain",
    "world-xray-scanner", "world-marathon-tape", "cinema-road-story",
    "cinema-torn-quote", "cinema-rack-gauge", "cinema-radiology-verdict",
    "cinema-victory-track", "keynote-prop-stage", "cursor-verdict",
    "victory-pip-stage", "quote-highlight", "stat-slam", "xray-vs-spiro",
    "stopwatch-victory", "verdict-scale", "growth-chart", "timeline-journey",
    "bento-compare", "cutaway-card",
    "living-chat-convo",
    "living-news-reel",
    "living-score-race",
    "living-mind-map",
    "narrative-journey-path",
    "narrative-morph-shift",
    "narrative-doc-annotate",
    "kinetic-word-flash",
    "kinetic-rack-focus",
    "kinetic-editorial-roll",
    "studio-broll-kinetic",
    "studio-fluid-clay",
    "studio-editorial-collage",
    "adaptive-myth-buster",
    "adaptive-stat-impact",
    "adaptive-story-quote",
    "adaptive-process-flow",
    "adaptive-meter-shift",
    "adaptive-duel-compare",
    "adaptive-clip-cutaway",
    "adaptive-editorial-stage",
    "editorial-paper-quote",
    "editorial-elevation",
    "editorial-rack-dial",
    "editorial-xray-film",
    "editorial-victory-chrono",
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
    "anim-earth-bed",
    "anim-dystopia-books",
    "anim-iqra-timeline",
    "anim-cake-lab",
    "anim-cake-why",
    "anim-gobekli-pillar",
    "anim-archaeology-timeline",
}

WEAK_FILLER_STARTS = (
    "iya kan",
    "jadi gini",
    "nah jadi",
    "kembalikan",
    "mencar",
    "itu atau saya",
)

HANGING_END_WORDS = {
    "dan",
    "yang",
    "tapi",
    "tetapi",
    "karena",
    "sehingga",
    "kalau",
    "jika",
    "atau",
    "untuk",
    "di",
    "ke",
    "dari",
    "dengan",
    "adalah",
    "yaitu",
    "dalam",
    "urusan",
    "gara-gara",
    "gara",
    "terus",
    "lalu",
    "padahal",
    "sementara",
    "ketika",
    "saat",
}

CALM_CAPTION_STYLES = {"auto", "calm-clean", "calm-serif", "calm-underline", "editorial-serif", "kinetic-minimal", "glass-pill"}

BANNED_CARD_OVERLAYS = {
    "cutaway-card", "bento-compare", "progress-card", "health-bar", "ios-toggle",
    "notif-stack", "toast", "floating-stamp", "timeline-journey", "living-mind-map",
    "living-rule-breaker", "living-score-race", "ecg-collapse", "xray-vs-spiro", "broken-habit",
}
CONTEXT_UI = {"living-chat-convo", "living-search-scan"}
BANNED_FLOATING_SPOTLIGHT_OVERLAYS = {"prop-float", "keynote-prop-stage"}


def words_in_range(words: list[dict], start: float, end: float) -> str:
    hits = [w.get("word") or w.get("text") or "" for w in words if float(w["endSec"]) >= start and float(w["startSec"]) <= end]
    return " ".join(hits)


def world_family(otype: str) -> str:
    if otype.startswith(("scene-", "world-", "anim-", "cinema-")):
        return otype
    if otype == "studio-broll-kinetic":
        return "cinema-broll"
    if otype == "studio-fluid-clay":
        return "fluid-clay-3d"
    if otype == "studio-editorial-collage":
        return "editorial-collage-35mm"
    if otype == "living-lottie-stage":
        return "lottie-pro-stage"
    if otype.startswith("living-") and otype != "living-lottie-badge":
        return "living-ui"
    if otype.startswith("narrative-"):
        return "narrative-path"
    if otype in ("kinetic-word-flash", "kinetic-rack-focus", "kinetic-editorial-roll"):
        return "kinetic-typography"
    if otype.startswith("editorial-"):
        return "editorial-doc"
    if otype == "adaptive-clip-cutaway":
        return "bespoke-2d3d"
    if otype == "adaptive-editorial-stage":
        return "editorial-doc"
    if otype.startswith("adaptive-"):
        return "adaptive-infographic"
    return "kinetic-live"


def audit_single(project_path: Path, words_path: str | None = None, verbose: bool = True) -> tuple[list[str], dict]:
    proj = json.loads(project_path.read_text(encoding="utf-8"))
    words: list[dict] = []
    if words_path:
        words = json.loads(Path(words_path).read_text(encoding="utf-8")).get("words", [])
    else:
        for cap in proj.get("captions", []):
            words.extend(cap.get("words", []))

    dur = float(proj.get("durationSec", 0) or 1)
    overlays = proj.get("overlays", [])
    cutaway_sec = 0.0
    warnings: list[str] = []

    if verbose:
        print(f"=== SYNC AUDIT: {project_path} ({dur:.2f}s, {len(overlays)} overlays, {len(words)} words) ===\n")

    # 1. Hook 0.0s filler guard & Complete Topic Ending (Anti-Nanggung) guard
    opening = " ".join((w.get("word") or w.get("text") or "") for w in words[:5]).strip()
    closing = " ".join((w.get("word") or w.get("text") or "") for w in words[-7:]).strip()
    tail_margin = dur - float(words[-1]["endSec"]) if words else 0.0
    if verbose:
        print(f"OPENING (0.0s) : {opening or '(empty)'}")
        print(f"CLOSING (end)  : {closing or '(empty)'}  [tail margin: {tail_margin:.2f}s]\n")
    if any(opening.lower().startswith(f) for f in WEAK_FILLER_STARTS):
        warnings.append(f"Weak filler hook at 0.0s ('{opening}') — trim startSec directly to topic-start hook word")
    if words:
        last_tok_raw = (words[-1].get("word") or words[-1].get("text") or "").strip()
        last_tok_clean = last_tok_raw.strip(".,!?\"'- ").lower()
        if last_tok_clean in HANGING_END_WORDS:
            warnings.append(f"Incomplete/hanging ending ('...{closing}') — extend cut until topic finishes or switches!")
        elif tail_margin < 0.18:
            warnings.append(f"Abrupt cut at end (tail margin {tail_margin:.2f}s < 0.18s) — add 0.4-0.8s breathing room after topic concludes")

    # 2. Calm caption guard
    cap_style = str(proj.get("captionStyle", "auto"))
    theme = str(proj.get("theme", ""))
    if cap_style == "pixel-arcade" and theme != "arcade-pixel":
        warnings.append(f"Harsh captionStyle 'pixel-arcade' on non-gaming theme '{theme}' — use calm-clean / calm-serif / calm-underline")

    # 3. Per-overlay word-lock & duration audit
    primary_worlds: list[str] = []
    lotties: list[str] = []
    bg_assets: list[str] = []
    for i, ov in enumerate(overlays):
        s = float(ov["startSec"])
        e = float(ov["endSec"])
        span = e - s
        otype = ov.get("type", "?")
        if otype in {"anim-exploded-breakdown", "anim-kurzgesagt", "timeline-journey", "ios-toggle", "progress-card", "bento-compare"}:
            items = ov.get("items")
            if not isinstance(items, list) or not items or any(
                not isinstance(item, dict) or not isinstance(item.get("label"), str) or not item["label"].strip()
                for item in items
            ):
                warnings.append(f"Overlay #{i+1} ({otype}) needs items with nonempty labels")
        if otype == "adaptive-clip-cutaway" and not (ov.get("clipSrc") or ov.get("bgSrc")):
            warnings.append(f"Overlay #{i+1} ({otype}) needs a video source")
        if not 0 <= s < e <= dur + 0.001:
            warnings.append(f"Overlay #{i+1} outside timeline or reversed: {s}–{e}")
        cue = ov.get("cueSec")
        if "cueSec" in ov and (type(cue) not in (int, float) or not 0 <= cue < span):
            warnings.append(f"Overlay #{i+1} cueSec must be local to the overlay")
        elif otype in {"scene-donut-clock", "scene-sleepy-cup", "scene-cafe-order"}:
            if cue is None:
                warnings.append(f"Overlay #{i+1} needs cueSec from the spoken trigger")
            elif words and not words_in_range(words, s + cue - .12, s + cue + .12):
                warnings.append(f"Overlay #{i+1} cue lands in silence at {s+cue:.2f}s")
        if otype == "narrative-morph-shift" and not (isinstance(ov.get("contextReason"), str) and ov["contextReason"].strip()):
            warnings.append(f"Overlay #{i+1} needs contextReason for an abstract contrast. For physical changes animate the same object at the spoken cue.")
        if otype in CONTEXT_UI and not (isinstance(ov.get("contextReason"), str) and ov["contextReason"].strip()):
            warnings.append(f"Overlay #{i+1} ({otype}) needs contextReason explaining the actual chat/search in the story")
        is_full = otype in FULL_STAGE
        if is_full:
            cutaway_sec += span
            primary_worlds.append(world_family(otype))
        if ov.get("lottieSrc"):
            lotties.append(ov["lottieSrc"])
        for key in ("bgSrc", "clipSrc", "propSrc"):
            if ov.get(key):
                bg_assets.append(ov[key])

        before = words_in_range(words, max(0.0, s - 1.5), s - 0.05)
        during = words_in_range(words, s, e)
        after = words_in_range(words, e + 0.05, e + 1.5)
        label = ov.get("title") or ov.get("highlightPhrase") or ov.get("tag") or ""

        if verbose:
            print(f"[{i+1}] {otype} ({s:.2f}s-{e:.2f}s | {span:.2f}s) :: {label}")
            print(f"    BEFORE : {before or '(silence)'}")
            print(f"    DURING : {during or '(NO SPOKEN WORDS!)'}")
            print(f"    AFTER  : {after or '(end)'}")

        if otype in BANNED_CARD_OVERLAYS:
            warnings.append(f"Overlay #{i+1} uses banned SaaS card-slop '{otype}' — replace with borderless kinetic/editorial/physical motion (studio-broll-kinetic, studio-fluid-clay, studio-editorial-collage, verdict-scale, narrative-journey-path)")
        if otype in BANNED_FLOATING_SPOTLIGHT_OVERLAYS:
            warnings.append(f"Overlay #{i+1} uses permanently banned floating-3D-spotlight '{otype}' — replace with studio-broll-kinetic, studio-fluid-clay, studio-editorial-collage, or living-lottie-stage")
        if is_full and span > 4.50001:
            warnings.append(f"Overlay #{i+1} ({otype}) duration {span:.2f}s exceeds 4.5s max cutaway rule")
        if is_full and not during.strip():
            warnings.append(f"Overlay #{i+1} ({otype}) has ZERO spoken words during [{s:.2f}-{e:.2f}s]")

    # 4. Top-zone collision check
    top_ov = [o for o in overlays if o.get("type") in ("editorial-ticker", "editorial-pointer", "living-lottie-badge")]
    for a_idx in range(len(top_ov)):
        for b_idx in range(a_idx + 1, len(top_ov)):
            a, b = top_ov[a_idx], top_ov[b_idx]
            if float(a["startSec"]) < float(b["endSec"]) and float(b["startSec"]) < float(a["endSec"]):
                warnings.append(f"Top-zone collision: {a['type']} & {b['type']} overlap")

    ratio = (cutaway_sec / dur) * 100.0
    if verbose:
        print(f"\nLIVE SPEAKER RATIO: {100.0 - ratio:.1f}% live | {ratio:.1f}% cutaway ({cutaway_sec:.2f}s / {dur:.2f}s)")
    if ratio > 30.0:
        warnings.append(f"Cutaway ratio {ratio:.1f}% > 30% (speaker face should be >= 70%)")

    audio_id = None
    if isinstance(proj.get("bgm"), dict) and proj["bgm"].get("src"):
        audio_id = proj["bgm"]["src"]
    elif isinstance(proj.get("bgBed"), dict) and proj["bgBed"].get("kind"):
        audio_id = proj["bgBed"]["kind"]

    meta = {
        "slug": project_path.parent.name,
        "theme": theme,
        "captionStyle": cap_style,
        "audio": audio_id,
        "dominantWorld": Counter(primary_worlds).most_common(1)[0][0] if primary_worlds else "kinetic-live",
        "lotties": lotties,
        "bgAssets": bg_assets,
        "watermark": proj.get("watermark") or {},
        "beats": [(float(o["startSec"]) / max(dur, .001), float(o["endSec"]) - float(o["startSec"]),
                   o.get("type"), o.get("transition", ""), o.get("type") in FULL_STAGE)
                  for o in sorted(overlays, key=lambda x: float(x["startSec"]))],
        "camera": [(c.get("mode"), float(c["startSec"]) / max(dur, .001))
                   for c in sorted(proj.get("cameraBeats", []), key=lambda c: float(c["startSec"]))],
        "sounds": [c.get("kind") for c in sorted(proj.get("sfx", []), key=lambda x: x.get("sec", 0))],
    }
    return warnings, meta


def repetition(a, b):
    """Compare editorial decisions independently of palette, font and watermark."""
    x, y = a["beats"], b["beats"]
    if len(x) == len(y) == 1:
        u, v = x[0], y[0]
        if u[4] and u[2:] == v[2:] and abs(u[0]-v[0]) < .04 and abs(u[1]-v[1]) < .25:
            return "same cutaway type, transition, timing and duration"
    matches = []
    if len(x) == len(y) and len(x) >= 2:
        pairs = list(zip(x, y))
        if all(abs(u[0]-v[0]) <= .09 for u, v in pairs):
            matches.append("timing")
        if all(abs(u[1]-v[1]) <= .5 for u, v in pairs):
            matches.append("duration")
        if all(u[2] == v[2] for u, v in pairs):
            matches.append("engines")
        if all(u[3] and u[3] == v[3] for u, v in pairs):
            matches.append("transitions")
        if all(u[4] == v[4] for u, v in pairs):
            matches.append("framing")
    ca, cb = a["camera"], b["camera"]
    if len(ca) == len(cb) >= 2 and all(u == v and abs(t-r) <= .08 for (u,t),(v,r) in zip(ca,cb)):
        matches.append("camera")
    if len(a["sounds"]) >= 3 and a["sounds"] == b["sounds"]:
        matches.append("SFX")
    if len(matches) >= 3 or {"camera","SFX"} <= set(matches):
        return ", ".join(matches)
    return ""


def audit_batch(paths: list[Path], history=(), varied_brand=False) -> list[str]:
    warnings: list[str] = []
    if len(paths) > 5:
        warnings.append(f"Batch size {len(paths)} exceeds MAX 5 CLIPS PER WAVE (split into <= 5 clips to prevent factory slop)")

    batch = []
    seen_audio: dict[str, str] = {}
    seen_lotties: dict[str, str] = {}
    seen_bg: dict[str, str] = {}

    print(f"=== ANTI-SLOP BATCH AUDIT ({len(paths)} clips) ===\n")
    for p in paths:
        w, m = audit_single(p, verbose=False)
        slug = m["slug"]
        print(f"  - {slug:30s} | world={m['dominantWorld']:20s} | theme={m['theme']:18s} | cap={m['captionStyle']:15s} | audio={m['audio']}")
        for item in w:
            warnings.append(f"[{slug}] {item}")

        if batch and not varied_brand:
            for key in ("theme", "captionStyle", "watermark"):
                if m[key] != batch[0][key]:
                    warnings.append(f"[{slug}] {key} differs from {batch[0]['slug']} — preserve channel identity")
        batch.append(m)

        if m["audio"]:
            if m["audio"] in seen_audio:
                warnings.append(f"Duplicate BGM/bed '{m['audio']}' in {seen_audio[m['audio']]} & {slug}")
            else:
                seen_audio[m["audio"]] = slug

        for lt in set(m["lotties"]):
            if lt in seen_lotties:
                warnings.append(f"Recycled Lottie asset '{lt}' in {seen_lotties[lt]} & {slug} — pick a fresh asset via scripts/asset_picker.py")
            else:
                seen_lotties[lt] = slug

        for bg in set(m["bgAssets"]):
            if bg in seen_bg:
                warnings.append(f"Recycled visual asset '{bg}' in {seen_bg[bg]} & {slug}")
            else:
                seen_bg[bg] = slug

    past = [audit_single(p, verbose=False)[1] for p in history if p not in paths]
    for a, b in combinations(batch, 2):
        reason = repetition(a, b)
        if reason:
            warnings.append(f"Repeated edit {a['slug']} / {b['slug']}: {reason}. Reconsider which words need visuals.")
    for a in batch:
        for b in past:
            reason = repetition(a, b)
            if reason:
                warnings.append(f"Matches history {a['slug']} / {b['slug']}: {reason}")
    # Catch a production quota even if individual starts were shuffled.
    for count, freq in Counter(len(m["beats"]) for m in batch).items():
        if count < 2 or freq < 3:
            continue
        spans = sorted(o[1] for m in batch if len(m["beats"]) == count for o in m["beats"])
        size = (len(spans)*4 + 4)//5
        for start, end in zip(spans, spans[size-1:]):
            if end-start <= .65:
                warnings.append(f"Uniform pacing: {freq} clips × {count} overlays, {size}/{len(spans)} within {start:.2f}–{end:.2f}s. Review story beats.")
                break

    return warnings


def main() -> None:
    p = argparse.ArgumentParser(description="Verify word-level sync & multi-clip creative direction rules.")
    p.add_argument("projects", nargs="+", help="Path(s) to projects/<slug>/project.json")
    p.add_argument("--words", help="Optional path to words.json (single-clip mode)")
    p.add_argument("--batch", action="store_true", help="Run multi-clip Anti-Slop & Anti-Duplicate Asset audit across all passed project.json files")
    p.add_argument("--history", type=Path, nargs="+", default=[], help="Previous project.json files to compare without counting them in the batch")
    p.add_argument("--varied-brand", action="store_true", help="Use only for intentionally different channel identities")
    args = p.parse_args()

    paths = [Path(x) for x in args.projects]
    if args.batch or len(paths) > 1 or args.history:
        warnings = audit_batch(paths, args.history, args.varied_brand)
    else:
        warnings, _ = audit_single(paths[0], words_path=args.words, verbose=True)

    if warnings:
        print("\nWARNINGS:")
        for w in warnings:
            print(f"  - {w}")
        sys.exit(2)
    else:
        print("\nAUDIT PASSED (0 warnings).")


if __name__ == "__main__":
    main()
