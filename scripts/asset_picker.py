#!/usr/bin/env python3
"""
Nyuwanlex — Topic-Adaptive Open Asset Picker & Anti-Duplicate Selector (`scripts/asset_picker.py`)

Rank relevant scenes and assets. Keep channel identity from the first prior clip.
Local reusable animation manifests live under projects/<slug>/motion.json.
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
    ("senja-bara", "drama,mystery,warning,health,controversy,thriller,debate"),
    ("arsip-kertas", "archive,history,business,essay,news,journalism"),
    ("bahari-malam", "science,tech,growth,startup,finance,ocean"),
    ("kunyit-hangat", "comedy,roast,fun,banter,casual,podcast,energy"),
    ("pandan-tenang", "lifestyle,health,habit,fitness,positive,calm"),
    ("monochrome-ink", "reflection,philosophy,minimal,story,quote"),
    ("cartoon-pop", "storytelling,humor,pop,explainer"),
]

CALM_CAPTIONS = ["calm-clean"]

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
    ("sleepy-cup", ["scene-sleepy-cup"], "ngantuk,mengantuk,begadang,sleepy,drowsy"),
    ("cafe-order", ["scene-cafe-order"], "kafe,coffeeshop,nongkrong,makanan,cafe,food,pesanan"),
    ("donut-clock", ["scene-donut-clock"], "donat,donut,doughnut"),
    ("cinema-broll", ["studio-broll-kinetic"], "coffee,food,bread,business,cafe,fitness,running,lifestyle,city,travel,money,morning,craft,sport"),
    ("fluid-clay-3d", ["studio-fluid-clay"], "coffee,drink,food,bread,croissant,sleep,habit,health,brain,energy,routine,snack,morning,digest"),
    ("editorial-collage-35mm", ["studio-editorial-collage"], "business,margin,investigation,history,truth,fact,economy,strategy,case,documentary,brand,news"),
    ("lottie-pro-stage", ["living-lottie-stage"], "medical,stomach,health,anatomy,explainer,process,education,science,work,tech,workflow"),
    ("anatomy-3d-organ", ["anim-stomach-acid", "adaptive-clip-cutaway"], "stomach,acid,gerd,organ,lungs,heart,anatomy,medical,body,health,digest,muscle"),
    ("narrative-path", ["narrative-journey-path", "narrative-doc-annotate"], "story,journey,history,evolution,mindset,pivot,documentary"),
    ("kinetic-typography", ["kinetic-word-flash", "kinetic-rack-focus", "kinetic-editorial-roll"], "mindset,quote,punchline,bold,manifesto,philosophy,truth,hook"),
    ("documentary-archive", ["editorial-paper-quote", "editorial-elevation", "adaptive-editorial-stage", "editorial-ticker"], "history,archaeology,news,quote,research,fact"),
    ("adaptive-infographic", ["adaptive-process-flow", "adaptive-duel-compare", "adaptive-stat-impact", "adaptive-meter-shift", "verdict-scale"], "science,data,compare,health,business,steps"),
    ("kinetic-debate", ["kinetic-callout", "editorial-pointer", "adaptive-myth-buster"], "debate,controversy,myth,roast,logic,challenge"),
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
    p.add_argument("--exclude-from", nargs="*", default=[], help="Prior project.json paths in this batch whose brand is retained and assets excluded")
    p.add_argument("--intent", choices=("action", "evidence", "illustration"), default="illustration",
                   help="Choose how to resolve missing or unsuitable visual matches")
    p.add_argument("--top", type=int, default=4)
    args = p.parse_args()

    tokens = [t.strip().lower() for t in args.topic.replace(",", " ").split() if t.strip()]

    brand = {}
    if not tokens or args.top < 1:
        p.error("Supply a topic and a positive --top")
    used_clips: set[str] = set()
    used_audio: set[str] = set()
    used_lotties: set[str] = set()
    used_worlds: set[str] = set()

    for pj in args.exclude_from:
        path = Path(pj)
        if not path.exists():
            continue
        data = json.loads(path.read_text(encoding="utf-8"))
        if not brand:
            brand = {k: data[k] for k in ("theme", "captionStyle", "watermark") if data.get(k)}
        if isinstance(data.get("bgm"), dict) and data["bgm"].get("src"):
            used_audio.add(data["bgm"]["src"])
        if isinstance(data.get("bgBed"), dict) and data["bgBed"].get("kind"):
            used_audio.add(data["bgBed"]["kind"])
        for ov in data.get("overlays", []):
            if ov.get("clipSrc"):
                used_clips.add(ov["clipSrc"])
            if ov.get("lottieSrc"):
                used_lotties.add(ov["lottieSrc"])
            otype = ov.get("type", "")
            if otype and otype not in ("editorial-pointer", "editorial-ticker", "living-lottie-badge"):
                used_worlds.add(_world_of_overlay(otype))

    lottie_cat_path = ROOT / "public/assets/lottie/catalog.json"
    lottie_cat = json.loads(lottie_cat_path.read_text(encoding="utf-8")) if lottie_cat_path.exists() else []
    bgm_cat_path = ROOT / "public/sfx/bgm_catalog.json"
    bgm_cat = json.loads(bgm_cat_path.read_text(encoding="utf-8")) if bgm_cat_path.exists() else []

    fresh_lotties = [
        x for x in lottie_cat if x["src"] not in used_lotties
        and (ROOT / "public" / x["src"]).is_file()
        and set(tokens).intersection(tag.lower() for tag in x.get("tags", []) + x["id"].split("-"))
    ]
    fresh_lotties.sort(key=lambda x: (_score(tokens, x.get("tags", []) + [x["id"]]), x["source"] == "useAnimations"), reverse=True)

    fresh_bgm = [x for x in bgm_cat if x["src"] not in used_audio]
    fresh_bgm.sort(key=lambda x: _score(tokens, x.get("moods", []) + [x["id"]]), reverse=True)

    fresh_beds = [(k, m) for k, m in MOOD_BEDS if k not in used_audio]
    fresh_beds.sort(key=lambda x: _score(tokens, x[1].split(",")), reverse=True)

    fresh_themes = list(THEMES)
    fresh_themes.sort(key=lambda x: _score(tokens, x[1].split(",")), reverse=True)

    fresh_worlds = [w for w in VISUAL_WORLDS if w[0] not in used_worlds and set(tokens).intersection(w[2].split(","))]
    fresh_worlds.sort(key=lambda w: _score(tokens, w[2].split(",")), reverse=True)

    local = []
    media = (ROOT / "public/media").resolve()
    for manifest in sorted((ROOT / "projects").glob("*/motion.json")):
        try:
            entries = json.loads(manifest.read_text(encoding="utf-8-sig"))
        except (OSError, ValueError) as exc:
            p.error(f"{manifest}: {exc}")
        if not isinstance(entries, list):
            p.error(f"{manifest}: expected a list of motion assets")
        for item in entries:
            if (not isinstance(item, dict) or not isinstance(item.get("tags"), list)
                    or not all(isinstance(t, str) for t in item["tags"])
                    or not all(isinstance(item.get(k), str) and item[k].strip()
                               for k in ("action", "clipSrc", "license"))):
                p.error(f"{manifest}: expected action, clipSrc, license and a list of tags")
            src = item["clipSrc"]
            file = (ROOT / "public" / src).resolve()
            if (src.startswith("media/") and file.is_relative_to(media) and file.is_file()
                    and src not in used_clips and set(tokens).intersection(t.lower() for t in item["tags"])):
                local.append({"type": "adaptive-clip-cutaway", "clipSrc": src, "action": item["action"],
                              "manifest": str(manifest.relative_to(ROOT)), "license": item["license"]})

    # Keywords can suggest candidates, never prove the action or authenticity.
    fallback = {
        "action": "create_original_scene",
        "evidence": "search_verified_source_or_keep_speaker",
        "illustration": "search_licensed_assets_then_create",
    }[args.intent]
    out = {
        "topic": args.topic,
        "intent": args.intent,
        "nextStep": "review_candidates" if local or fresh_worlds or fresh_lotties else fallback,
        "ifUnsuitable": fallback,
        "guide": "skill/references/creative-direction.md",
        "excludedCounts": {
            "clips": len(used_clips),
            "audio": len(used_audio),
            "lotties": len(used_lotties),
            "worlds": len(used_worlds),
        },
        "recommendedVisualWorlds": [{"world": w[0], "engines": w[1]} for w in fresh_worlds[:3]],
        "channelIdentity": brand,
        "localScenes": local[:args.top],
        "recommendedThemes": [brand["theme"]] if "theme" in brand else [k for k, _ in fresh_themes[:3]],
        "recommendedCalmCaptions": [brand["captionStyle"]] if "captionStyle" in brand else CALM_CAPTIONS,
        "recommendedLotties": [{"id": x["id"], "src": x["src"], "source": x["source"], "license": x.get("license"), "tags": x["tags"]} for x in fresh_lotties[: args.top]],
        "recommendedRealBgm": [{"id": x["id"], "src": x["src"], "moods": x["moods"]} for x in fresh_bgm[:3]],
        "recommendedMoodBeds": [k for k, _ in fresh_beds[:3]],
        "onDemandFetchHints": {
            key: ["python", "scripts/fetch_assets.py", provider, args.topic]
            for key, provider in (
                ("video", "video"), ("photo", "photo"), ("mixkit1080p", "mixkit"),
                ("lottieFilesPro", "lottiefiles"), ("fluent3dClay", "fluent3d"),
                ("noto881", "noto"), ("useAnim302", "useanim"), ("bgm1111", "bgm"),
            )
        },
    }
    print(json.dumps(out, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
