#!/usr/bin/env python3
"""
Nyuwanlex — Context-Aware Real CC0 SFX Director.
Maps (visualStyle, animationAction) to real recorded CC0-1.0 foley from
`public/sfx/real/manifest.json` (soundza/soundkit), pre-shifting `startSec`
early by `syncMs` so the transient peak lands on the exact cut/impact frame.
"""
from __future__ import annotations

import argparse
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[1]
MANIFEST_PATH = ROOT / "public" / "sfx" / "real" / "manifest.json"

# Maps (style, action) -> (sound_id, speech_safe_volume)
# Volumes are calibrated against measured RMS dB so dialogue stays dominant.
STYLE_ACTION_MAP: dict[tuple[str, str], tuple[str, float]] = {
    # Shared fallback / cross-style beats (short transients; whip_zoom 2.13s retired from default whip to stop spam!)
    ("shared", "transition"):  ("air_whoosh",     0.20),
    ("shared", "whip"):        ("cloth_swish",    0.20),
    ("shared", "verdict"):     ("deep_sub_drop",  0.24),
    ("shared", "thump"):       ("bass_thump",     0.24),
    ("shared", "accent-snap"): ("finger_snap",    0.26),

    # Style 31 — editorial-collage (tight foley, zero long sweeping tails overlapping speech)
    ("editorial-collage", "transition"): ("cloth_swish", 0.20),
    ("editorial-collage", "whip"):       ("air_whoosh",  0.18),
    ("editorial-collage", "card-enter"): ("key_clack",   0.18),
    ("editorial-collage", "stamp-slam"): ("brutal_hit",  0.32),
    ("editorial-collage", "verdict"):    ("bass_thump",  0.26),

    # Style A — liquid-glass (airy, smooth, crystalline)
    ("liquid-glass", "transition"):  ("glass_sweep", 0.24),
    ("liquid-glass", "card-enter"):  ("glass_swipe", 0.20),
    ("liquid-glass", "ui-tap"):      ("glass_tap",   0.15),
    ("liquid-glass", "notif-pop"):   ("glass_notif", 0.15),
    ("liquid-glass", "metric-lock"): ("glass_chime", 0.34),

    # Style B — halftone-riso (dry paper, cloth, mechanical print/camera)
    ("halftone-riso", "transition"): ("cloth_swish",    0.22),
    ("halftone-riso", "card-enter"): ("paper_flip",     0.24),
    ("halftone-riso", "rip"):        ("paper_tear",     0.26),
    ("halftone-riso", "snapshot"):   ("camera_shutter", 0.26),
    ("halftone-riso", "tab-tick"):   ("key_clack",      0.28),

    # Style C — neo-brutal (sharp punch, dry hit, wall switch)
    ("neo-brutal", "transition"): ("brutal_punch", 0.30),
    ("neo-brutal", "card-enter"): ("switch_click", 0.24),
    ("neo-brutal", "clock-tick"): ("switch_click", 0.22),
    ("neo-brutal", "stamp-slam"): ("brutal_hit",   0.44),

    # Style D — cinema-mono (restrained A24 obsidian: airy whoosh, warm bass boom)
    ("cinema-mono", "transition"): ("air_whoosh",    0.24),
    ("cinema-mono", "clock-tick"): ("key_clack",     0.14),
    ("cinema-mono", "stamp-slam"): ("bass_thump",    0.30),
    ("cinema-mono", "verdict"):    ("deep_sub_drop", 0.32),

    # Literal on-screen props (use ONLY when the actual object appears)
    ("prop", "money"):       ("money_jingle",  0.20),
    ("prop", "checkout"):    ("register_shut", 0.22),
    ("prop", "accent-snap"): ("finger_snap",   0.34),
    ("prop", "clap"): ("crowd_clap", 0.27),
    ("prop", "cheer"): ("stadium_cheer", 0.12),
    ("prop", "joke"): ("ba_dum_tss", 0.32),
    ("prop", "crumple"): ("paper_crumple", 0.32),
    ("prop", "record-scratch"): ("vinyl_scratch", 0.10),
    ("prop", "rewind"): ("vinyl_rewind", 0.11),
    ("prop", "fail"): ("fail_horn", 0.14),
    ("prop", "wrong"): ("wrong_buzzer", 0.05),
    ("prop", "celebrate"): ("cork_pop", 0.16),
    ("prop", "pop"): ("mouth_pop", 0.13),
    ("prop", "burst"): ("balloon_pop", 0.32),
    ("prop", "line-done"): ("typewriter_ding", 0.31),
    ("prop", "done"): ("oven_ding", 0.32),
    ("prop", "unlock"): ("padlock_open", 0.32),
    ("prop", "suspense"): ("snare_roll", 0.11),
    ("prop", "type"): ("space_key", 0.32),
    ("prop", "vanish"): ("magic_poof", 0.11),
    ("prop", "swing"): ("bamboo_swoosh", 0.23),
}

# Maps legacy editorial style names to the 3 primary Nyuwanlex kinetic styles
STYLE_ALIASES: dict[str, str] = {
    "A": "liquid-glass",
    "B": "halftone-riso",
    "C": "neo-brutal",
    "D": "cinema-mono",
    "glass": "liquid-glass",
    "riso": "halftone-riso",
    "editorial": "halftone-riso",
    "brutal": "neo-brutal",
    "zine": "neo-brutal",
    "cinema": "cinema-mono",
    "mono": "cinema-mono",
    "collage": "editorial-collage",
    "tech": "liquid-glass",
    "drama": "shared",
}


def load_manifest(path: pathlib.Path = MANIFEST_PATH) -> dict[str, dict]:
    data = json.loads(path.read_text(encoding="utf-8"))
    return {s["id"]: s for s in data.get("sounds", [])}


def resolve_cue(
    style: str,
    action: str,
    hit_sec: float,
    manifest: dict[str, dict] | None = None,
    volume: float | None = None,
) -> dict:
    """Resolve one context-matched real CC0 SFX cue aligned to `hit_sec` via `syncMs`."""
    cat = manifest if manifest is not None else load_manifest()
    norm_style = STYLE_ALIASES.get(style, style)
    key = (norm_style, action)
    if key not in STYLE_ACTION_MAP:
        if ("prop", action) in STYLE_ACTION_MAP:
            key = ("prop", action)
        elif ("shared", action) in STYLE_ACTION_MAP:
            key = ("shared", action)
        else:
            key = ("shared", "transition")
    sound_id, default_vol = STYLE_ACTION_MAP[key]
    entry = cat[sound_id]
    sync_ms = int(entry.get("syncMs", 0))
    start_sec = round(max(0.0, hit_sec - sync_ms / 1000.0), 3)
    return {
        "style": norm_style,
        "action": action,
        "id": sound_id,
        "src": entry["src"],
        "hitSec": round(hit_sec, 3),
        "startSec": start_sec,
        "syncMs": sync_ms,
        "durationMs": entry["durationMs"],
        "volume": round(default_vol if volume is None else volume, 3),
        "why": entry["why"],
    }


def guard_cues(
    cues: list[dict],
    min_gap_sec: float = 1.2,
    max_per_15s: int = 6,
    max_vol: float = 0.35,
    max_dur_sec: float = 0.55,
) -> list[dict]:
    """Filter overlapping, spammy, loud, or overly long SFX cues so voice stays dominant."""
    ordered = sorted(cues, key=lambda c: float(c.get("startSec", c.get("at", 0.0))))
    kept: list[dict] = []
    for c in ordered:
        start = float(c.get("startSec", c.get("at", 0.0)))
        dur = min(max_dur_sec, float(c.get("durationMs", 260)) / 1000.0)
        vol = min(max_vol, float(c.get("volume", c.get("vol", 0.2))))
        if kept and start - float(kept[-1]["_start"]) < min_gap_sec:
            continue
        window = [k for k in kept if start - float(k["_start"]) < 15.0]
        if len(window) >= max_per_15s:
            continue
        row = dict(c)
        row["volume" if "volume" in row else "vol"] = round(vol, 3)
        row["_start"] = start
        row["_end"] = start + dur
        kept.append(row)
    for row in kept:
        row.pop("_start", None)
        row.pop("_end", None)
    return kept


def _self_check() -> None:
    cat = load_manifest()
    assert len(cat) >= 18, f"expected >= 18 real SFX, got {len(cat)}"
    for sid, entry in cat.items():
        wav = ROOT / "public" / entry["src"]
        assert wav.is_file() and wav.stat().st_size > 1000, f"missing/empty WAV: {wav}"
        assert entry.get("license") == "CC0-1.0", f"non-CC0 sound: {sid}"
        assert entry.get("ai") is False, f"expected real recorded audio: {sid}"
        assert -12.0 <= entry.get("peakDb", -99.0) <= 0.0, f"bad peak {sid}: {entry.get('peakDb')}"

    for (st, act), (sid, vol) in STYLE_ACTION_MAP.items():
        assert sid in cat, f"map points to missing id: {st}/{act} -> {sid}"
        assert 0.05 <= vol <= 0.60, f"unsafe volume {st}/{act}: {vol}"

    # Verify peak-frame alignment via syncMs
    shutter = resolve_cue("halftone-riso", "snapshot", 17.05, cat)
    assert shutter["src"] == "sfx/real/camera_shutter.wav"
    assert abs(shutter["startSec"] - (17.05 - shutter["syncMs"] / 1000.0)) < 0.002

    sweep = resolve_cue("liquid-glass", "transition", 21.02, cat)
    assert sweep["startSec"] < 21.02, "glass_sweep must pre-roll by syncMs"

    slam = resolve_cue("neo-brutal", "stamp-slam", 14.90, cat)
    assert slam["src"] == "sfx/real/brutal_hit.wav"

    # Cross-check KineticMotionKit.tsx stays in sync with manifest IDs & syncMs
    kit = (ROOT / "src" / "components" / "KineticMotionKit.tsx").read_text(encoding="utf-8")
    for sid in ("glass_sweep", "paper_flip", "camera_shutter", "key_clack", "brutal_hit", "switch_click", "money_jingle", "deep_sub_drop"):
        assert sid in kit, f"KineticMotionKit.tsx missing real SFX id: {sid}"

    # Cross-check whip uses short cloth_swish (not 2.13s whip_zoom!) and guard_cues blocks spam
    whip = resolve_cue("shared", "whip", 1.60, cat)
    assert whip["id"] == "cloth_swish", whip
    for (st, act), (sid, _) in STYLE_ACTION_MAP.items():
        if st == "prop":
            assert f"'prop:{act}': {{ src: 'sfx/real/{sid}.wav', syncMs: {cat[sid]['syncMs']}," in kit, f"KineticMotionKit.tsx differs for prop:{act}"
    spam = [{"startSec": i * 0.4, "durationMs": 260, "volume": 0.5} for i in range(10)]
    guarded = guard_cues(spam)
    assert len(guarded) <= 4 and all(g["volume"] <= 0.35 for g in guarded), guarded
    print(f"OK sfx_director self-check ({len(cat)} real CC0 SFX, {len(STYLE_ACTION_MAP)} style/action routes, anti-spam guard OK)")


def sync_missing() -> None:
    """Download any missing WAVs listed in public/sfx/real/manifest.json via fetch_assets.py soundza."""
    import subprocess
    cat = load_manifest()
    missing = [entry for entry in cat.values() if not (ROOT / "public" / entry["src"]).is_file()]
    if not missing:
        print(f"OK all {len(cat)} real CC0 SFX already present in public/sfx/real/")
        return
    for entry in missing:
        slug = str(entry["source"]).split("soundza:", 1)[-1]
        out = ROOT / "public" / entry["src"]
        print(f"Fetching missing real SFX: {entry['id']} ({slug}) -> {out.name}")
        subprocess.run(
            [sys.executable, str(ROOT / "scripts" / "fetch_assets.py"), "soundza", "--exact", slug, "--max-sec", "2.6", "--out", str(out)],
            check=True,
        )
    print(f"OK restored {len(missing)} real CC0 SFX")


def main() -> None:
    ap = argparse.ArgumentParser(description="Resolve context-matched real CC0 SFX cues aligned via syncMs.")
    ap.add_argument("--style", help="liquid-glass | halftone-riso | neo-brutal | cinema-mono | prop | shared")
    ap.add_argument("--action", help="transition | card-enter | ui-tap | notif-pop | metric-lock | snapshot | tab-tick | clock-tick | stamp-slam | money | checkout | verdict")
    ap.add_argument("--at", type=float, default=0.0, help="Target visual hit timestamp in seconds")
    ap.add_argument("--list", action="store_true", help="List available style/action routes")
    ap.add_argument("--sync-missing", action="store_true", help="Download any missing real CC0 WAVs from manifest.json")
    ap.add_argument("--self-check", action="store_true", help="Validate manifest, WAV files, syncMs math, and TS map")
    args = ap.parse_args()

    if args.sync_missing:
        sync_missing()
        return
    if args.self_check:
        _self_check()
        return
    if args.list or (not args.style and not args.action):
        cat = load_manifest()
        rows = [
            {"style": st, "action": act, "id": sid, "src": cat[sid]["src"], "syncMs": cat[sid]["syncMs"], "vol": vol}
            for (st, act), (sid, vol) in STYLE_ACTION_MAP.items()
        ]
        print(json.dumps(rows, indent=2))
        return
    cue = resolve_cue(args.style or "shared", args.action or "transition", args.at)
    print(json.dumps(cue, indent=2))


if __name__ == "__main__":
    main()
