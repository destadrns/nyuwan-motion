#!/usr/bin/env python3
"""
Nyuwanlex — Open-Source Living Asset Pack Sync (`scripts/sync_asset_packs.py`)

Downloads & verifies abundant, zero-copyright, zero-API-key living assets so ANY future clip
never has to fall back to static image wobbling:
  1. 36 Curated Living Vector Lottie JSONs (24 Google Noto Animated CC BY 4.0 + 12 useAnimations MIT)
     saved into `public/assets/lottie/` + searchable index `public/assets/lottie/catalog.json`
  2. 8 Curated Real Recorded CC0-1.0 BGM Tracks from `SoundSafari/CC0-1.0-Music` (FreePD / Pixabay / Chosic)
     normalized to -18 LUFS 48kHz stereo MP3 into `public/sfx/bgm_*.mp3` + `public/sfx/bgm_catalog.json`
"""
import argparse
import json
import os
import pathlib
import shutil
import subprocess
import tempfile
import urllib.parse
import urllib.request

UA = {"User-Agent": "Nyuwanlex/2.0 (open-asset-sync)"}


def _find_ffmpeg() -> str:
    found = shutil.which("ffmpeg")
    if found:
        return found
    local_app = os.environ.get("LOCALAPPDATA", "")
    candidates = [
        pathlib.Path("bin/ffmpeg.exe"),
        pathlib.Path("C:/ffmpeg/bin/ffmpeg.exe"),
    ]
    if local_app:
        candidates.append(pathlib.Path(local_app) / "Microsoft/WinGet/Links/ffmpeg.exe")
        winget_pkgs = pathlib.Path(local_app) / "Microsoft/WinGet/Packages"
        if winget_pkgs.exists():
            candidates.extend(winget_pkgs.glob("Gyan.FFmpeg*/**/bin/ffmpeg.exe"))
    for c in candidates:
        if c.exists():
            return str(c)
    return "ffmpeg"

# 24 Curated Google Noto Animated Lottie JSONs (881 total available on demand via fetch_assets.py noto)
NOTO_PACK = [
    ("noto-fire", "1f525", "energy,roast,hot,viral,passion"),
    ("noto-monocle", "1f9d0", "search,inspect,factcheck,investigate"),
    ("noto-target", "1f3af", "goal,focus,bullseye,accurate"),
    ("noto-rocket", "1f680", "growth,startup,launch,fast,success"),
    ("noto-lightbulb", "1f4a1", "idea,insight,mindset,aha"),
    ("noto-laugh", "1f602", "comedy,funny,joke,banter"),
    ("noto-mindblown", "1f92f", "shock,plot-twist,mindblown,wow"),
    ("noto-money-wings", "1f4b8", "finance,spending,cost,business"),
    ("noto-heart-red", "2764_fe0f", "love,family,health,care"),
    ("noto-warning", "26a0_fe0f", "danger,alert,myth,caution"),
    ("noto-check", "2705", "verified,truth,approve,correct"),
    ("noto-cross", "274c", "wrong,myth,reject,false"),
    ("noto-clap", "1f44f", "applause,respect,achievement,stage"),
    ("noto-sparkles", "2728", "magic,highlight,polish,clean"),
    ("noto-eyes", "1f440", "watch,notice,secret,curious"),
    ("noto-clock", "23f0", "time,deadline,history,routine"),
    ("noto-trophy", "1f3c6", "victory,champion,award,milestone"),
    ("noto-brain", "1f9e0", "psychology,mental,smart,science"),
    ("noto-lightning", "26a1", "speed,impact,energy,breakthrough"),
    ("noto-star", "1f31f", "celebrity,star,spotlight,quality"),
    ("noto-megaphone", "1f4e3", "news,breaking,announcement,podcast"),
    ("noto-crown", "1f451", "king,legend,leader,top"),
    ("noto-100", "1f4af", "facts,perfect,agree,real"),
    ("noto-thinking", "1f914", "question,doubt,debate,analyze"),
]

# 12 Curated MIT useAnimations Lottie UI Micro-Interactions (302 total via fetch_assets.py useanim)
USEANIM_PACK = [
    ("ua-activity", "activity", "pulse,health,ecg,signal,live"),
    ("ua-alert-triangle", "alertTriangle", "warning,danger,caution"),
    ("ua-alert-octagon", "alertOctagon", "stop,myth,blocked"),
    ("ua-aperture", "aperture", "camera,cinema,focus,lens"),
    ("ua-checkbox", "checkBox", "checklist,done,habit,approve"),
    ("ua-heart", "heart", "like,love,care,favorite"),
    ("ua-infinity", "infinity", "loop,consistency,forever,process"),
    ("ua-lock", "lock", "privacy,secret,rule,security"),
    ("ua-microphone", "microphone", "podcast,voice,stage,comedy"),
    ("ua-search-x", "searchToX", "search,scan,not-found,investigate"),
    ("ua-settings", "settings", "system,mechanism,tech,engine"),
    ("ua-thumbs-up", "thumbUp", "agree,approve,positive,win"),
]

# 8 Real Recorded CC0-1.0 BGM Tracks from SoundSafari/CC0-1.0-Music (1,111+ available via fetch_assets.py bgm)
BGM_PACK = [
    ("bgm_comedy_banter", "freepd.com", "A Very Brady Special.mp3", "comedy,playful,banter,podcast"),
    ("bgm_doc_mystery", "freepd.com", "Abstract Anxiety.mp3", "documentary,investigation,suspense"),
    ("bgm_action_pulse", "freepd.com", "Action Strike.mp3", "sports,action,high-energy,debate"),
    ("bgm_warm_waltz", "freepd.com", "A Waltz For Naseem.mp3", "emotional,family,reflection,storytelling"),
    ("bgm_jazz_lounge", "freepd.com", "3 am West End.mp3", "late-night,podcast,chill,jazz"),
    ("bgm_adventure_upbeat", "freepd.com", "Adventure.mp3", "travel,motivation,milestone,growth"),
    ("bgm_guitar_chill", "pixbay.com", "guitar-mellow-beat-20221122-128596.mp3", "lofi,chill,lifestyle,casual"),
    ("bgm_dark_cinematic", "freepd.com", "After the End.mp3", "drama,warning,medical,twist"),
]


def download_bytes(url: str) -> bytes:
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=35) as resp:
        return resp.read()


def sync_lottie() -> None:
    out_dir = pathlib.Path("public/assets/lottie")
    out_dir.mkdir(parents=True, exist_ok=True)
    catalog = []

    for slug, code, tags in NOTO_PACK:
        dest = out_dir / f"{slug}.json"
        url = f"https://fonts.gstatic.com/s/e/notoemoji/latest/{code}/lottie.json"
        if not dest.exists():
            try:
                raw = download_bytes(url)
                json.loads(raw.decode("utf-8"))
                dest.write_bytes(raw)
                print(f"  + {dest} ({len(raw)//1024} KB)")
            except Exception as e:
                print(f"  ! skip {slug}: {e}")
                continue
        catalog.append({"id": slug, "src": f"assets/lottie/{slug}.json", "source": "google-noto", "license": "CC-BY-4.0", "tags": tags.split(",")})

    for slug, name, tags in USEANIM_PACK:
        dest = out_dir / f"{slug}.json"
        url = f"https://raw.githubusercontent.com/useAnimations/react-useanimations/master/icons/{name}.json"
        if not dest.exists():
            try:
                raw = download_bytes(url)
                json.loads(raw.decode("utf-8"))
                dest.write_bytes(raw)
                print(f"  + {dest} ({len(raw)//1024} KB)")
            except Exception as e:
                print(f"  ! skip {slug}: {e}")
                continue
        catalog.append({"id": slug, "src": f"assets/lottie/{slug}.json", "source": "useAnimations", "license": "MIT", "tags": tags.split(",")})

    cat_path = out_dir / "catalog.json"
    cat_path.write_text(json.dumps(catalog, indent=2), encoding="utf-8")
    print(f"LOTTIE PACK READY: {len(catalog)} living vector JSONs -> {cat_path}")


def sync_bgm(max_sec: float = 90.0) -> None:
    out_dir = pathlib.Path("public/sfx")
    out_dir.mkdir(parents=True, exist_ok=True)
    catalog = []
    ffmpeg_bin = _find_ffmpeg()
    for slug, folder, filename, moods in BGM_PACK:
        dest = out_dir / f"{slug}.mp3"
        encoded = urllib.parse.quote(filename)
        url = f"https://raw.githubusercontent.com/SoundSafari/CC0-1.0-Music/main/{folder}/{encoded}"
        if not dest.exists():
            try:
                raw = download_bytes(url)
                with tempfile.TemporaryDirectory(prefix="nyuwan_bgm_") as td:
                    tmp = pathlib.Path(td) / "src.mp3"
                    tmp.write_bytes(raw)
                    subprocess.run([
                        ffmpeg_bin, "-y", "-v", "error", "-i", str(tmp),
                        "-t", str(max_sec), "-ar", "48000", "-ac", "2",
                        "-af", f"loudnorm=I=-18:TP=-1.5:LRA=11,afade=t=in:st=0:d=1.2,afade=t=out:st={max(1.0, max_sec - 2.0)}:d=2.0",
                        "-b:a", "128k", str(dest),
                    ], check=True)
                print(f"  + {dest} ({dest.stat().st_size//1024} KB) <- {filename}")
            except Exception as e:
                print(f"  ! skip {slug} ({filename}): {e}")
                continue
        catalog.append({"id": slug, "src": f"sfx/{slug}.mp3", "source": f"SoundSafari/CC0-1.0-Music/{folder}/{filename}", "license": "CC0-1.0", "moods": moods.split(",")})

    cat_path = out_dir / "bgm_catalog.json"
    cat_path.write_text(json.dumps(catalog, indent=2), encoding="utf-8")
    print(f"CC0 BGM PACK READY: {len(catalog)} tracks -> {cat_path}")


def main() -> None:
    p = argparse.ArgumentParser(description="Sync Nyuwanlex open-source Lottie + CC0 BGM starter packs.")
    p.add_argument("--lottie-only", action="store_true")
    p.add_argument("--bgm-only", action="store_true")
    args = p.parse_args()
    if not args.bgm_only:
        sync_lottie()
    if not args.lottie_only:
        sync_bgm()


if __name__ == "__main__":
    main()
