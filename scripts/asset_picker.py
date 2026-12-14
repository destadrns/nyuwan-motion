#!/usr/bin/env python3
"""
Nyuwanlex — Topic-Adaptive Open Asset Picker & Anti-Duplicate Selector (`scripts/asset_picker.py`)

Queries ALL synced local open-source catalogs (`public/assets/lottie/catalog.json`,
`public/sfx/bgm_catalog.json`, 12 procedural mood beds, 10 themes, 3 calm caption styles,
6 distinct visual worlds) and AUTOMATICALLY EXCLUDES assets/themes/worlds already used
by earlier clips in the same batch (`--exclude-from projects/clip1/project.json ...`).
"""
import argparse
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

THEMES = [
    ("editorial-ivory", "editorial,history,religion,philosophy,documentary,warm"),
    ("swiss-amber", "archaeology,documentary,history,news,journalism"),
    ("cobalt-studio", "science,tech,business,debate,education,logic"),
    ("kurzgesagt-cosmos", "cosmos,science,evolution,psychology,mindset,space"),
    ("noir-crimson", "drama,mystery,warning,health,controversy,thriller"),
    ("monochrome-ink", "reflection,philosophy,minimal,story,quote"),
    ("clean-citrus", "growth,startup,finance,energy,travel,sports"),
    ("cartoon-pop", "comedy,roast,fun,banter,casual,podcast"),
    ("fresh-bounce", "lifestyle,health,habit,fitness,positive"),
]

CALM_CAPTIONS = ["calm-clean", "calm-serif", "calm-underline"]

MOOD_BEDS = [
    ("bed_editorial_room", "editorial,documentary,news,archive"),
    ("bed_documentary_marimba", "science,data,explainer,education,research"),
    ("bed_comedy_pizzicato", "comedy,roast,banter,funny,casual"),
    ("bed_emotional_piano", "emotional,family,reflection,story,heart"),
    ("bed_cosmic_drone", "cosmos,space,psychology,philosophy,deep"),
    ("bed_tension_pulse", "investigation,myth,warning,debate"),
    ("bed_cyber_synth", "tech,ai,startup,system,future"),
    ("bed_cinematic_strings", "milestone,victory,history,heroic"),
    ("bed_jazz_cafe", "podcast,chill,night,conversation,casual"),
    ("bed_dark_thriller", "drama,danger,twist,crime,medical"),
    ("bed_lofi_warm", "warm,chill,lifestyle,casual,study"),
    ("bed_retro_chiptune", "gaming,retro,nostalgia,trivia"),
]

VISUAL_WORLDS = [
    ("cinema-broll", ["studio-broll-kinetic"], "coffee,food,bread,business,cafe,fitness,running,lifestyle,city,travel,money,morning,craft,sport"),
    ("fluid-clay-3d", ["studio-fluid-clay"], "coffee,drink,food,bread,croissant,sleep,habit,health,brain,energy,routine,snack,morning,digest"),
    ("editorial-collage-35mm", ["studio-editorial-collage"], "business,margin,investigation,history,truth,fact,economy,strategy,case,documentary,brand,news"),
    ("lottie-pro-stage", ["living-lottie-stage"], "medical,stomach,health,anatomy,explainer,process,education,science,work,tech,workflow"),
    ("anatomy-3d-organ", ["anim-stomach-acid", "adaptive-clip-cutaway"], "stomach,acid,gerd,organ,lungs,heart,anatomy,medical,body,health,digest,muscle"),
    ("narrative-path", ["narrative-journey-path", "narrative-morph-shift", "narrative-doc-annotate"], "story,journey,history,evolution,mindset,pivot,documentary"),
    ("kinetic-typography", ["kinetic-word-flash", "kinetic-rack-focus", "kinetic-editorial-roll"], "mindset,quote,punchline,bold,manifesto,philosophy,truth,hook"),
    ("documentary-archive", ["editorial-paper-quote", "editorial-elevation", "adaptive-editorial-stage", "editorial-ticker"], "history,archaeology,news,quote,research,fact"),
    ("adaptive-infographic", ["adaptive-process-flow", "adaptive-duel-compare", "adaptive-stat-impact", "adaptive-meter-shift", "verdict-scale"], "science,data,compare,health,business,steps"),
    ("kinetic-debate", ["kinetic-callout", "editorial-pointer", "adaptive-myth-buster"], "debate,controversy,myth,roast,logic,challenge"),
    ("living-interactive-ui", ["living-search-scan", "living-chat-convo", "living-rule-breaker", "living-score-race", "living-mind-map", "living-news-reel"], "search,chat,dialogue,social,factcheck,rules"),
    ("bespoke-2d3d-pack", ["adaptive-clip-cutaway"], "comedy,stick-figure,cosmos,map,3d,breakdown,kurzgesagt,explainer,storytime"),
]


def _score(tokens: list[str], tags: list[str]) -> int:
    blob = " ".join(tags).lower()
    return sum(2 if t in tags else (1 if t in blob else 0) for t in tokens)


def _world_of_overlay(otype: str) -> str:
    for wname, types, _ in VISUAL_WORLDS:
        if otype in types:
            return wname
    if otype.startswith("living-"):
        return "living-interactive-ui"
    if otype.startswith("narrative-"):
        return "narrative-path"
    if otype.startswith("anim-"):
        return "bespoke-2d3d-pack"
    if otype.startswith("editorial-"):
        return "documentary-archive"
    if otype.startswith("adaptive-"):
        return "adaptive-infographic"
    return "kinetic-debate"


def main() -> None:
    p = argparse.ArgumentParser(description="Pick fresh, topic-matched, non-duplicate open assets for a clip.")
    p.add_argument("--topic", required=True, help="Keywords describing the clip topic & emotion (e.g. 'science history evolution mystery')")
    p.add_argument("--exclude-from", nargs="*", default=[], help="Prior project.json paths in this batch whose assets/themes/worlds must be excluded")
    p.add_argument("--top", type=int, default=4)
    args = p.parse_args()

    tokens = [t.strip().lower() for t in args.topic.replace(",", " ").split() if t.strip()]

    used_themes: set[str] = set()
    used_captions: set[str] = set()
    used_audio: set[str] = set()
    used_lotties: set[str] = set()
    used_worlds: set[str] = set()

    for pj in args.exclude_from:
        path = Path(pj)
        if not path.exists():
            continue
        data = json.loads(path.read_text(encoding="utf-8"))
        if data.get("theme"):
            used_themes.add(data["theme"])
        if data.get("captionStyle"):
            used_captions.add(data["captionStyle"])
        if isinstance(data.get("bgm"), dict) and data["bgm"].get("src"):
            used_audio.add(data["bgm"]["src"])
        if isinstance(data.get("bgBed"), dict) and data["bgBed"].get("kind"):
            used_audio.add(data["bgBed"]["kind"])
        for ov in data.get("overlays", []):
            if ov.get("lottieSrc"):
                used_lotties.add(ov["lottieSrc"])
            otype = ov.get("type", "")
            if otype and otype not in ("editorial-pointer", "editorial-ticker", "living-lottie-badge"):
                used_worlds.add(_world_of_overlay(otype))

    lottie_cat_path = ROOT / "public/assets/lottie/catalog.json"
    lottie_cat = json.loads(lottie_cat_path.read_text(encoding="utf-8")) if lottie_cat_path.exists() else []
    bgm_cat_path = ROOT / "public/sfx/bgm_catalog.json"
    bgm_cat = json.loads(bgm_cat_path.read_text(encoding="utf-8")) if bgm_cat_path.exists() else []

    fresh_lotties = [x for x in lottie_cat if x["src"] not in used_lotties]
    fresh_lotties.sort(key=lambda x: (_score(tokens, x.get("tags", []) + [x["id"]]), x["source"] == "useAnimations"), reverse=True)

    fresh_bgm = [x for x in bgm_cat if x["src"] not in used_audio]
    fresh_bgm.sort(key=lambda x: _score(tokens, x.get("moods", []) + [x["id"]]), reverse=True)

    fresh_beds = [(k, m) for k, m in MOOD_BEDS if k not in used_audio]
    fresh_beds.sort(key=lambda x: _score(tokens, x[1].split(",")), reverse=True)

    fresh_themes = [(k, m) for k, m in THEMES if k not in used_themes]
    fresh_themes.sort(key=lambda x: _score(tokens, x[1].split(",")), reverse=True)

    fresh_worlds = [w for w in VISUAL_WORLDS if w[0] not in used_worlds]
    fresh_worlds.sort(key=lambda w: _score(tokens, w[2].split(",")), reverse=True)

    fresh_caps = [c for c in CALM_CAPTIONS if c not in used_captions] or CALM_CAPTIONS

    out = {
        "topic": args.topic,
        "excludedCounts": {
            "themes": len(used_themes),
            "audio": len(used_audio),
            "lotties": len(used_lotties),
            "worlds": len(used_worlds),
        },
        "recommendedVisualWorlds": [{"world": w[0], "engines": w[1]} for w in fresh_worlds[:3]],
        "recommendedThemes": [k for k, _ in fresh_themes[:3]],
        "recommendedCalmCaptions": fresh_caps,
        "recommendedLotties": [{"id": x["id"], "src": x["src"], "source": x["source"], "tags": x["tags"]} for x in fresh_lotties[: args.top]],
        "recommendedRealBgm": [{"id": x["id"], "src": x["src"], "moods": x["moods"]} for x in fresh_bgm[:3]],
        "recommendedMoodBeds": [k for k, _ in fresh_beds[:3]],
        "onDemandFetchHints": {
            "mixkit1080p": f'python scripts/fetch_assets.py mixkit "{tokens[0] if tokens else "coffee"}" --download-first',
            "lottieFilesPro": f'python scripts/fetch_assets.py lottiefiles "{tokens[0] if tokens else "stomach"}" --download-first',
            "fluent3dClay": f'python scripts/fetch_assets.py fluent3d "{tokens[0] if tokens else "coffee"}" --download-first',
            "photo": f'python scripts/fetch_assets.py photo "{args.topic}" --download-first',
            "noto881": f'python scripts/fetch_assets.py noto "{tokens[0] if tokens else "idea"}" --download-first',
            "useAnim302": f'python scripts/fetch_assets.py useanim "{tokens[0] if tokens else "activity"}" --download-first',
            "bgm1111": f'python scripts/fetch_assets.py bgm "{tokens[0] if tokens else "piano"}" --download-first',
        },
    }
    print(json.dumps(out, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
