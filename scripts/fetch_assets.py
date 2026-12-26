#!/usr/bin/env python3
"""
Nyuwanlex — Multi-Source Open Asset Fetcher
Abundant, zero-cost, up-to-date visual assets for ANY clip topic:
  1. iconify  : 200,000+ crisp vector SVGs (Phosphor, Tabler, Solar, HealthIcons, Hugeicons, Lucide)
  2. photo    : Free commercial-safe high-res documentary photography via Wikimedia Commons / Openverse
  3. pexels   : Free 4K/1080p stock B-roll videos & photos (if PEXELS_API_KEY env var is set)
  4. pixabay  : Free stock B-roll videos, SFX & illustrations (if PIXABAY_API_KEY env var is set)
  5. lottie   : Download & cache any open Lottie JSON animation into public/assets/lottie/
  6. noto     : Search/download from 881 Google Noto Animated Lottie JSONs (CC BY 4.0, no API key)
  7. useanim  : Search/download from 302 MIT useAnimations Lottie UI micro-interactions (no API key)
  8. bgm      : Search/download from 1,111+ CC0-1.0 real recorded BGM tracks (SoundSafari/CC0-1.0-Music)
  9. video    : Search/download real moving CC0/open B-roll videos via Wikimedia Commons (no API key)
 10. sfx      : Search/download real recorded CC0/open foley & SFX via Wikimedia Commons (48kHz stereo WAV)
 11. fluent3d   : Search/download from 1,500+ MIT Pixar/Clay 3D sculpted objects (microsoft/fluentui-emoji, no API key)
 12. mixkit     : Search/download real 1080p slow-mo stock B-roll MP4s via Mixkit/Coverr (no API key)
 13. lottiefiles: Search/download pro multi-layer After Effects .lottie -> .json via LottieFiles (no API key)
 14. 3dicons    : Search/download 211 CC0-1.0 Blender-rendered 3D icons via 3dicons.co (no API key)
 15. soundza    : Search/download 225 CC0-1.0 real recorded SFX & syncMs via soundza/soundkit (no API key)
"""
import argparse
import io
import json
import os
import pathlib
import re
import shutil
import ssl
import subprocess
import tempfile
import urllib.parse
import urllib.request
import zipfile

UA = {"User-Agent": "Nyuwanlex/2.0 (local-video-studio)"}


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


def _ssl_context() -> ssl.SSLContext:
    try:
        import certifi
        return ssl.create_default_context(cafile=certifi.where())
    except ImportError:
        return ssl.create_default_context()


def _get_json(url: str, headers: dict | None = None) -> dict:
    req = urllib.request.Request(url, headers={**UA, **(headers or {})})
    with urllib.request.urlopen(req, timeout=25, context=_ssl_context()) as resp:
        return json.loads(resp.read().decode("utf-8"))


def _download(url: str, dest: pathlib.Path, headers: dict | None = None) -> pathlib.Path:
    dest.parent.mkdir(parents=True, exist_ok=True)
    req = urllib.request.Request(url, headers={**UA, **(headers or {})})
    with urllib.request.urlopen(req, timeout=45, context=_ssl_context()) as resp:
        dest.write_bytes(resp.read())
    return dest


def cmd_iconify(args: argparse.Namespace) -> None:
    if args.icon:
        prefix, name = args.icon.split(":", 1)
        url = f"https://api.iconify.design/{prefix}/{name}.svg"
        if args.color:
            url += f"?color={urllib.parse.quote(args.color)}"
        out = pathlib.Path(args.out or f"public/assets/icons/{prefix}-{name}.svg")
        _download(url, out)
        print(f"OK {out}")
        return
    q = urllib.parse.quote(args.query)
    data = _get_json(f"https://api.iconify.design/search?query={q}&limit={args.limit}")
    print(json.dumps(data.get("icons", []), indent=2))


def cmd_photo(args: argparse.Namespace) -> None:
    q = urllib.parse.quote(args.query)
    url = (
        "https://commons.wikimedia.org/w/api.php?action=query&generator=search"
        f"&gsrnamespace=6&gsrsearch={q}&gsrlimit={args.limit}"
        "&prop=imageinfo&iiprop=url|size|mime&iiurlwidth=1200&format=json"
    )
    data = _get_json(url)
    pages = list((data.get("query") or {}).get("pages", {}).values())
    results = []
    for p in pages:
        ii = (p.get("imageinfo") or [{}])[0]
        if str(ii.get("mime", "")).startswith("image/"):
            results.append({
                "title": p.get("title"),
                "url": ii.get("thumburl") or ii.get("url"),
                "width": ii.get("width"),
                "height": ii.get("height"),
            })
    if args.download_first and results:
        out = pathlib.Path(args.out or "public/assets/backdrops/fetched.jpg")
        _download(results[0]["url"], out)
        print(f"OK {out} <- {results[0]['title']}")
    else:
        print(json.dumps(results, indent=2))


def cmd_pexels(args: argparse.Namespace) -> None:
    key = os.environ.get("PEXELS_API_KEY", "").strip()
    if not key:
        raise SystemExit("Set PEXELS_API_KEY env var for Pexels stock B-roll video search (free at pexels.com/api).")
    q = urllib.parse.quote(args.query)
    endpoint = (
        f"https://api.pexels.com/videos/search?query={q}&orientation=portrait&per_page={args.limit}"
        if args.kind == "video"
        else f"https://api.pexels.com/v1/search?query={q}&orientation=portrait&per_page={args.limit}"
    )
    data = _get_json(endpoint, headers={"Authorization": key})
    if args.kind == "video":
        vids = []
        for v in data.get("videos", []):
            files = sorted(v.get("video_files", []), key=lambda x: abs((x.get("height") or 0) - 1920))
            if files:
                vids.append({"id": v["id"], "duration": v["duration"], "url": files[0]["link"], "w": files[0]["width"], "h": files[0]["height"]})
        if args.download_first and vids:
            out = pathlib.Path(args.out or f"public/assets/broll/pexels-{vids[0]['id']}.mp4")
            _download(vids[0]["url"], out)
            print(f"OK {out}")
        else:
            print(json.dumps(vids, indent=2))
    else:
        photos = [{"id": p["id"], "url": p["src"]["large2x"], "alt": p.get("alt")} for p in data.get("photos", [])]
        if args.download_first and photos:
            out = pathlib.Path(args.out or f"public/assets/backdrops/pexels-{photos[0]['id']}.jpg")
            _download(photos[0]["url"], out)
            print(f"OK {out}")
        else:
            print(json.dumps(photos, indent=2))


def cmd_lottie(args: argparse.Namespace) -> None:
    out = pathlib.Path(args.out or f"public/assets/lottie/{pathlib.Path(urllib.parse.urlparse(args.url).path).name or 'anim.json'}")
    _download(args.url, out)
    json.loads(out.read_text(encoding="utf-8"))
    print(f"OK {out} ({out.stat().st_size} bytes)")


def cmd_noto(args: argparse.Namespace) -> None:
    """Search & download from 881 official Google Noto Animated Lottie JSONs (zero API key, CC BY 4.0)."""
    q = args.query.strip().lower()
    # Direct hex codepoint shortcut (e.g., 1f525 or 1f440)
    if all(c in "0123456789abcdef_" for c in q) and len(q) >= 4:
        code = q
        url = f"https://fonts.gstatic.com/s/e/notoemoji/latest/{code}/lottie.json"
        out = pathlib.Path(args.out or f"public/assets/lottie/noto-{code}.json")
        _download(url, out)
        json.loads(out.read_text(encoding="utf-8"))
        print(f"OK {out} ({out.stat().st_size} bytes) <- {url}")
        return

    catalog = _get_json("https://googlefonts.github.io/noto-emoji-animation/data/api.json")
    icons = catalog.get("icons", [])
    tokens = [t for t in q.replace("-", " ").split() if t]
    matches = []
    for item in icons:
        tags = " ".join(item.get("tags") or []).lower()
        code = str(item.get("codepoint", "")).lower()
        if all(t in tags for t in tokens):
            matches.append({
                "codepoint": code,
                "tags": item.get("tags") or [],
                "url": f"https://fonts.gstatic.com/s/e/notoemoji/latest/{code}/lottie.json",
            })
    if not matches and tokens:
        for item in icons:
            tags = " ".join(item.get("tags") or []).lower()
            code = str(item.get("codepoint", "")).lower()
            if any(t in tags for t in tokens):
                matches.append({
                    "codepoint": code,
                    "tags": item.get("tags") or [],
                    "url": f"https://fonts.gstatic.com/s/e/notoemoji/latest/{code}/lottie.json",
                })
    matches = matches[: args.limit]
    if args.download_first and matches:
        pick = matches[0]
        safe = "".join(c if c.isalnum() or c in "-_" else "_" for c in q).strip("_") or pick["codepoint"]
        out = pathlib.Path(args.out or f"public/assets/lottie/noto-{safe}.json")
        _download(pick["url"], out)
        json.loads(out.read_text(encoding="utf-8"))
        print(f"OK {out} ({out.stat().st_size} bytes) <- {pick['codepoint']} {pick['tags'][:3]}")
    else:
        print(json.dumps(matches, indent=2))


def cmd_useanim(args: argparse.Namespace) -> None:
    """Search & download from 302 MIT-licensed useAnimations Lottie JSON icons (no API key)."""
    q = args.query.strip().lower()
    listing = _get_json("https://api.github.com/repos/useAnimations/react-useanimations/contents/icons")
    matches = []
    for item in listing:
        name = str(item.get("name", ""))
        if not name.endswith(".json"):
            continue
        stem = name[:-5]
        if not q or q in stem.lower():
            matches.append({
                "name": stem,
                "url": item.get("download_url") or f"https://raw.githubusercontent.com/useAnimations/react-useanimations/master/icons/{name}",
            })
    matches = matches[: args.limit]
    if args.download_first and matches:
        pick = matches[0]
        out = pathlib.Path(args.out or f"public/assets/lottie/ua-{pick['name']}.json")
        _download(pick["url"], out)
        json.loads(out.read_text(encoding="utf-8"))
        print(f"OK {out} ({out.stat().st_size} bytes) <- useAnimations/{pick['name']}")
    else:
        print(json.dumps(matches, indent=2))


def cmd_bgm(args: argparse.Namespace) -> None:
    """Search & download from 1,111+ CC0-1.0 real recorded BGM tracks (SoundSafari/CC0-1.0-Music, no API key)."""
    q = args.query.strip().lower()
    sources = ["freepd.com", "pixbay.com", "chosic.com"] if args.source == "all" else [f"{args.source}.com"]
    tokens = [t for t in q.replace("-", " ").split() if t]
    matches = []
    for folder in sources:
        try:
            listing = _get_json(f"https://api.github.com/repos/SoundSafari/CC0-1.0-Music/contents/{folder}")
        except Exception:
            continue
        for item in listing:
            name = str(item.get("name", ""))
            if not name.lower().endswith((".mp3", ".wav", ".ogg")):
                continue
            low = name.lower()
            if not tokens or all(t in low for t in tokens):
                matches.append({
                    "source": folder,
                    "title": name,
                    "sizeKB": round((item.get("size") or 0) / 1024),
                    "url": item.get("download_url"),
                })
    if not matches and tokens:
        for folder in sources:
            try:
                listing = _get_json(f"https://api.github.com/repos/SoundSafari/CC0-1.0-Music/contents/{folder}")
            except Exception:
                continue
            for item in listing:
                name = str(item.get("name", ""))
                if not name.lower().endswith((".mp3", ".wav", ".ogg")):
                    continue
                if any(t in name.lower() for t in tokens):
                    matches.append({
                        "source": folder,
                        "title": name,
                        "sizeKB": round((item.get("size") or 0) / 1024),
                        "url": item.get("download_url"),
                    })
    matches = matches[: args.limit]
    if args.download_first and matches:
        pick = matches[0]
        safe = "".join(c if c.isalnum() or c in "-_" else "_" for c in (q or pick["title"].rsplit(".", 1)[0]).lower()).strip("_") or "track"
        out = pathlib.Path(args.out or f"public/sfx/bgm_{safe}.mp3")
        out.parent.mkdir(parents=True, exist_ok=True)
        with tempfile.TemporaryDirectory(prefix="nyuwan_bgm_") as td:
            raw = pathlib.Path(td) / "raw_bgm"
            _download(pick["url"], raw)
            cmd = [
                _find_ffmpeg(), "-y", "-v", "error", "-i", str(raw),
                "-t", str(args.max_sec),
                "-ar", "48000", "-ac", "2",
                "-af", f"loudnorm=I=-18:TP=-1.5:LRA=11,afade=t=in:st=0:d=1.2,afade=t=out:st={max(1.0, args.max_sec - 2.0)}:d=2.0",
                "-b:a", "128k",
                str(out),
            ]
            subprocess.run(cmd, check=True)
        print(f"OK {out} (CC0-1.0, {out.stat().st_size // 1024} KB) <- {pick['source']}/{pick['title']}")
    else:
        print(json.dumps(matches, indent=2))


def cmd_video(args: argparse.Namespace) -> None:
    """Search & download real moving CC0/open-license B-roll videos from Wikimedia Commons (no API key)."""
    q = urllib.parse.quote(f"{args.query} filetype:video")
    url = (
        "https://commons.wikimedia.org/w/api.php?action=query&generator=search"
        f"&gsrnamespace=6&gsrsearch={q}&gsrlimit={args.limit}"
        "&prop=imageinfo&iiprop=url|size|mime|extmetadata&format=json"
    )
    data = _get_json(url)
    pages = list((data.get("query") or {}).get("pages", {}).values())
    results = []
    for p in pages:
        ii = (p.get("imageinfo") or [{}])[0]
        mime = str(ii.get("mime", ""))
        if mime.startswith("video/"):
            meta = ii.get("extmetadata") or {}
            lic = (meta.get("LicenseShortName") or {}).get("value", "open")
            results.append({
                "title": p.get("title"),
                "url": ii.get("url"),
                "mime": mime,
                "size": ii.get("size"),
                "license": lic,
            })
    if args.download_first and results:
        safe = "".join(c if c.isalnum() or c in "-_" else "_" for c in args.query.lower()).strip("_") or "broll"
        out = pathlib.Path(args.out or f"public/media/broll-{safe}.mp4")
        out.parent.mkdir(parents=True, exist_ok=True)
        with tempfile.TemporaryDirectory(prefix="nyuwan_vid_") as td:
            raw = pathlib.Path(td) / "raw_video"
            _download(results[0]["url"], raw)
            cmd = [
                _find_ffmpeg(), "-y", "-v", "error", "-i", str(raw),
                "-t", str(args.max_sec),
                "-vf", "scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,fps=30",
                "-an", "-c:v", "libx264", "-preset", "fast", "-crf", "20",
                "-pix_fmt", "yuv420p", "-colorspace", "bt709",
                str(out),
            ]
            subprocess.run(cmd, check=True)
        print(f"OK {out} ({results[0]['license']}) <- {results[0]['title']}")
    else:
        print(json.dumps(results, indent=2))


def cmd_sfx(args: argparse.Namespace) -> None:
    """Search & download real recorded CC0/open-license SFX or foley via Wikimedia Commons (no API key needed)."""
    q = urllib.parse.quote(f"{args.query} filetype:audio")
    url = (
        "https://commons.wikimedia.org/w/api.php?action=query&generator=search"
        f"&gsrnamespace=6&gsrsearch={q}&gsrlimit={args.limit}"
        "&prop=imageinfo&iiprop=url|size|mime|extmetadata&format=json"
    )
    data = _get_json(url)
    pages = list((data.get("query") or {}).get("pages", {}).values())
    results = []
    for p in pages:
        ii = (p.get("imageinfo") or [{}])[0]
        mime = str(ii.get("mime", ""))
        if mime.startswith("audio/") or mime == "application/ogg":
            meta = ii.get("extmetadata") or {}
            lic = (meta.get("LicenseShortName") or {}).get("value", "unknown")
            results.append({
                "title": p.get("title"),
                "url": ii.get("url"),
                "mime": mime,
                "size": ii.get("size"),
                "license": lic,
            })
    if args.download_first and results:
        safe = "".join(c if c.isalnum() or c in "-_" else "_" for c in args.query.lower()).strip("_") or "fetched"
        out = pathlib.Path(args.out or f"public/sfx/custom_{safe}.wav")
        out.parent.mkdir(parents=True, exist_ok=True)
        with tempfile.TemporaryDirectory(prefix="nyuwan_sfx_") as td:
            raw = pathlib.Path(td) / "raw_audio"
            _download(results[0]["url"], raw)
            cmd = [
                _find_ffmpeg(), "-y", "-v", "error", "-i", str(raw),
                "-t", str(args.max_sec),
                "-ar", "48000", "-ac", "2",
                "-af", "loudnorm=I=-16:TP=-1.5:LRA=11",
                str(out),
            ]
            subprocess.run(cmd, check=True)
        print(f"OK {out} ({results[0]['license']}) <- {results[0]['title']}")
    else:
        print(json.dumps(results, indent=2))


FLUENT3D_SYNONYMS = {
    "coffee": ["hot_beverage", "teacup"],
    "tea": ["teacup", "beverage"],
    "sleep": ["bed", "sleeping", "moon"],
    "money": ["dollar", "money", "coin", "chart"],
    "health": ["heart", "pill", "stethoscope"],
    "stomach": ["heart", "lungs", "pill"],
    "body": ["anatomical", "lungs", "brain"],
    "phone": ["mobile", "telephone"],
    "work": ["laptop", "briefcase", "office"],
    "workout": ["running", "flexed", "biceps"],
    "food": ["croissant", "bread", "bowl", "plate"],
    "time": ["hourglass", "alarm", "stopwatch"],
}


def cmd_fluent3d(args: argparse.Namespace) -> None:
    """Search/download from 1,500+ MIT Pixar/Clay 3D sculpted assets (microsoft/fluentui-emoji)."""
    cache = pathlib.Path(tempfile.gettempdir()) / "nyuwanlex_fluent3d_tree.json"
    if cache.exists():
        entries = json.loads(cache.read_text(encoding="utf-8"))
    else:
        tree = _get_json("https://api.github.com/repos/microsoft/fluentui-emoji/git/trees/main?recursive=1")
        entries = [
            x["path"]
            for x in tree.get("tree", [])
            if x.get("path", "").startswith("assets/") and "/3D/" in x.get("path", "") and x["path"].endswith("_3d.png")
        ]
        cache.write_text(json.dumps(entries), encoding="utf-8")

    raw_toks = [t for t in args.query.lower().split() if t]
    q_toks = list(dict.fromkeys(raw_toks + [s for t in raw_toks for s in FLUENT3D_SYNONYMS.get(t, [])]))
    scored = []
    for path in entries:
        low = path.lower()
        score = sum(2 if f"/{t}" in low or f"_{t}" in low else (1 if t in low else 0) for t in q_toks)
        if not q_toks or score > 0:
            name = path.split("/")[1]
            url = "https://raw.githubusercontent.com/microsoft/fluentui-emoji/main/" + urllib.parse.quote(path)
            scored.append((score, {"name": name, "path": path, "url": url}))
    scored.sort(key=lambda x: (-x[0], x[1]["name"]))
    results = [x[1] for x in scored[: args.limit]]

    if args.download_first and results:
        first = results[0]
        slug = "".join(c if c.isalnum() else "-" for c in first["name"].lower()).strip("-")
        out = pathlib.Path(args.out or f"public/assets/3d-clay/{slug}.png")
        _download(first["url"], out)
        print(f"OK {out} (MIT 3D Clay) <- {first['name']}")
    else:
        print(json.dumps(results, indent=2))


def _get_text(url: str, headers: dict | None = None) -> str:
    hdrs = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        "Accept-Language": "en-US,en;q=0.9",
        **(headers or {}),
    }
    req = urllib.request.Request(url, headers=hdrs)
    with urllib.request.urlopen(req, timeout=25, context=_ssl_context()) as resp:
        return resp.read().decode("utf-8", errors="ignore")


def cmd_mixkit(args: argparse.Namespace) -> None:
    """Search/download real 1080p cinema B-roll MP4s from Mixkit (with Coverr fallback, zero API key)."""
    slug_q = "-".join(t for t in re.split(r"[^a-z0-9]+", args.query.lower()) if t) or "coffee"
    results: list[dict] = []

    try:
        html = _get_text(f"https://mixkit.co/free-stock-video/{urllib.parse.quote(slug_q)}/")
        ids = list(dict.fromkeys(re.findall(r"https://assets\.mixkit\.co/videos/(\d+)/\1-(?:720|1080|preview)\.mp4", html)))
        for vid in ids[: args.limit]:
            results.append({
                "source": "mixkit",
                "id": vid,
                "url": f"https://assets.mixkit.co/videos/{vid}/{vid}-1080.mp4",
                "fallbackUrl": f"https://assets.mixkit.co/videos/{vid}/{vid}-720.mp4",
            })
    except Exception:
        pass

    if not results:
        try:
            html = _get_text(f"https://coverr.co/s?q={urllib.parse.quote(args.query)}")
            urls = list(dict.fromkeys(re.findall(r"https://cdn\.coverr\.co/videos/[^\"'\\s<>]+\.mp4", html)))
            for idx, u in enumerate(urls[: args.limit]):
                results.append({"source": "coverr", "id": f"coverr-{idx + 1}", "url": u})
        except Exception:
            pass

    if args.download_first and results:
        pick = results[min(args.pick, len(results) - 1)]
        out = pathlib.Path(args.out or f"public/media/broll-{slug_q}.mp4")
        out.parent.mkdir(parents=True, exist_ok=True)
        with tempfile.TemporaryDirectory(prefix="nyuwan_mixkit_") as td:
            raw = pathlib.Path(td) / "raw.mp4"
            try:
                _download(pick["url"], raw)
            except Exception:
                if pick.get("fallbackUrl"):
                    _download(pick["fallbackUrl"], raw)
                else:
                    raise
            cmd = [
                _find_ffmpeg(), "-y", "-v", "error", "-i", str(raw),
                "-t", str(args.max_sec),
                "-vf", f"scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,fps={args.fps}",
                "-an", "-c:v", "libx264", "-preset", "fast", "-crf", "18",
                "-pix_fmt", "yuv420p", "-colorspace", "bt709",
                str(out),
            ]
            subprocess.run(cmd, check=True)
        print(f"OK {out} ({pick['source']} 1080p, {out.stat().st_size // 1024} KB) <- {pick['url']}")
    else:
        print(json.dumps(results, indent=2))


def cmd_lottiefiles(args: argparse.Namespace) -> None:
    """Search/download free pro multi-layer After Effects animations from LottieFiles (.lottie ZIP -> pure .json)."""
    slug_q = "-".join(t for t in re.split(r"[^a-z0-9]+", args.query.lower()) if t) or "coffee"
    html = _get_text(f"https://lottiefiles.com/free-animations/{urllib.parse.quote(slug_q)}")
    raw_urls = list(dict.fromkeys(re.findall(r"https://assets-v2\.lottiefiles\.com/a/[a-zA-Z0-9_-]+/[a-zA-Z0-9_.-]+\.(?:lottie|json)", html)))
    results = [{"index": i, "url": u, "ext": pathlib.Path(urllib.parse.urlparse(u).path).suffix} for i, u in enumerate(raw_urls[: args.limit])]

    if args.download_first and results:
        pick = results[min(args.pick, len(results) - 1)]
        out = pathlib.Path(args.out or f"public/assets/lottie/lf-{slug_q}.json")
        out.parent.mkdir(parents=True, exist_ok=True)
        req = urllib.request.Request(pick["url"], headers=UA)
        with urllib.request.urlopen(req, timeout=35, context=_ssl_context()) as resp:
            blob = resp.read()
        if pick["ext"] == ".lottie" or blob[:2] == b"PK":
            with zipfile.ZipFile(io.BytesIO(blob)) as zf:
                anim_files = [n for n in zf.namelist() if n.startswith("animations/") and n.endswith(".json")]
                if not anim_files:
                    anim_files = [n for n in zf.namelist() if n.endswith(".json") and "manifest" not in n.lower()]
                if not anim_files:
                    raise SystemExit(f"No animation JSON inside .lottie archive: {pick['url']}")
                data = json.loads(zf.read(anim_files[0]).decode("utf-8"))
        else:
            data = json.loads(blob.decode("utf-8"))
        out.write_text(json.dumps(data, separators=(",", ":")), encoding="utf-8")
        print(f"OK {out} (LottieFiles Pro, {len(data.get('layers', []))} layers, {out.stat().st_size // 1024} KB) <- {pick['url']}")
    else:
        print(json.dumps(results, indent=2))


def _strip_white_bg_rgba(src_bytes: bytes, out_path: pathlib.Path, threshold: int = 242) -> pathlib.Path:
    """Convert an RGB image with solid white border background into a clean anti-aliased RGBA PNG."""
    from collections import deque
    import io
    from PIL import Image, ImageFilter

    im = Image.open(io.BytesIO(src_bytes)).convert("RGBA")
    if im.getpixel((0, 0))[3] == 0:
        out_path.parent.mkdir(parents=True, exist_ok=True)
        im.save(out_path, "PNG")
        return out_path
    w, h = im.size
    px = im.load()
    seen = bytearray(w * h)
    q: deque[tuple[int, int]] = deque()
    for x in range(w):
        for y in (0, h - 1):
            idx = y * w + x
            if not seen[idx]:
                seen[idx] = 1
                q.append((x, y))
    for y in range(h):
        for x in (0, w - 1):
            idx = y * w + x
            if not seen[idx]:
                seen[idx] = 1
                q.append((x, y))
    bg = bytearray(w * h)
    while q:
        x, y = q.popleft()
        r, g, b, _ = px[x, y]
        if r >= threshold and g >= threshold and b >= threshold and max(r, g, b) - min(r, g, b) <= 18:
            bg[y * w + x] = 1
            for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
                if 0 <= nx < w and 0 <= ny < h:
                    nidx = ny * w + nx
                    if not seen[nidx]:
                        seen[nidx] = 1
                        q.append((nx, ny))
    alpha = Image.new("L", (w, h), 255)
    apx = alpha.load()
    for y in range(h):
        row = y * w
        for x in range(w):
            if bg[row + x]:
                apx[x, y] = 0
    # Slight smooth feathering removes white fringe halos cleanly on dark surfaces
    alpha = alpha.filter(ImageFilter.GaussianBlur(0.8))
    im.putalpha(alpha)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    im.save(out_path, "PNG")
    return out_path


def cmd_3dicons(args: argparse.Namespace) -> None:
    """Search and download free CC0-1.0 Blender-rendered 3D icons from 3dicons.co (7-day local cache)."""
    import time
    cache_path = pathlib.Path.home() / ".nyuwanlex-assets" / "3dicons-catalog.json"
    if cache_path.is_file() and (time.time() - cache_path.stat().st_mtime) < 7 * 86400:
        data = json.loads(cache_path.read_text(encoding="utf-8"))
    else:
        data = _get_json("https://3dicons.co/api/icons")
        cache_path.parent.mkdir(parents=True, exist_ok=True)
        cache_path.write_text(json.dumps(data), encoding="utf-8")
    base = data.get("previewBaseUrl", "https://bvconuycpdvgzbvbkijl.supabase.co/storage/v1/object/public/sizes")
    icons = [x for x in (data.get("catalog") or {}).get("icons", []) if not x.get("pro")]
    q = (args.query or "").strip().lower()
    if q:
        scored = []
        for x in icons:
            nm = x.get("name", "").lower()
            sl = x.get("slug", "").lower()
            tg = [str(t).lower() for t in x.get("tags", [])]
            if nm == q:
                rank = 0
            elif q in nm:
                rank = 1
            elif q in sl:
                rank = 2
            elif any(q == t for t in tg):
                rank = 3
            elif any(q in t for t in tg):
                rank = 4
            else:
                continue
            scored.append((rank, len(nm), x))
        matches = [x for _, _, x in sorted(scored, key=lambda item: (item[0], item[1]))]
    else:
        matches = icons
    results = [
        {
            "name": x["name"],
            "slug": x["slug"],
            "tags": x.get("tags", []),
            "url": f"{base}/{x['slug']}/{args.angle}/{args.size}/{args.style}.webp",
            "license": "CC0-1.0",
        }
        for x in matches[: args.limit]
    ]
    if args.download_first and results:
        pick = results[min(args.pick, len(results) - 1)]
        safe_slug = re.sub(r"[^a-z0-9_-]+", "-", pick["slug"].lower()).strip("-")
        out = pathlib.Path(args.out or f"public/assets/3dicons/{safe_slug}-{args.style}.png")
        req = urllib.request.Request(pick["url"], headers=UA)
        with urllib.request.urlopen(req, timeout=30, context=_ssl_context()) as resp:
            raw = resp.read()
        if out.suffix.lower() == ".png":
            _strip_white_bg_rgba(raw, out)
        else:
            out.parent.mkdir(parents=True, exist_ok=True)
            out.write_bytes(raw)
        print(f"OK {out} ({pick['name']}, CC0-1.0, transparent={out.suffix.lower() == '.png'})")
    else:
        print(json.dumps(results, indent=2))


def cmd_soundza(args: argparse.Namespace) -> None:
    """Search and download real recorded CC0-1.0 SFX with hit-frame syncMs from soundza/soundkit (7-day cache)."""
    import base64
    import time
    cache_path = pathlib.Path.home() / ".nyuwanlex-assets" / "soundza-registry.json"
    if cache_path.is_file() and (time.time() - cache_path.stat().st_mtime) < 7 * 86400:
        reg = json.loads(cache_path.read_text(encoding="utf-8"))
    else:
        reg = _get_json("https://raw.githubusercontent.com/soundza/soundkit/main/registry.json")
        cache_path.parent.mkdir(parents=True, exist_ok=True)
        cache_path.write_text(json.dumps(reg), encoding="utf-8")
    items = [
        x for x in (reg.get("items", reg) if isinstance(reg, dict) else reg)
        if isinstance(x, dict)
        and any(str(f.get("path", "")).startswith("registry/soundza/sounds/") for f in (x.get("files") or []))
    ]
    q = (args.query or "").strip().lower()
    if args.exact:
        matches = [x for x in items if x.get("name", "").lower() == args.exact.strip().lower()]
    elif q:
        tokens = [t for t in q.replace("-", " ").split() if t]
        scored = []
        for x in items:
            nm = x.get("name", "").lower()
            desc = x.get("description", "").lower()
            if nm == q:
                rank = 0
            elif all(t in nm for t in tokens):
                rank = 1
            elif all(t in f"{nm} {desc}" for t in tokens):
                rank = 2
            elif any(t in nm for t in tokens):
                rank = 3
            else:
                continue
            scored.append((rank, len(nm), x))
        matches = [x for _, _, x in sorted(scored, key=lambda item: (item[0], item[1]))]
    else:
        matches = items

    def _fetch_entry(name: str) -> dict:
        ts_url = f"https://raw.githubusercontent.com/soundza/soundkit/main/registry/soundza/sounds/{name}.ts"
        req = urllib.request.Request(ts_url, headers=UA)
        with urllib.request.urlopen(req, timeout=25, context=_ssl_context()) as resp:
            txt = resp.read().decode("utf-8", "ignore")
        b64_m = re.search(r'src:\s*"data:audio/[^;]+;base64,([^"]+)"', txt)
        dl_m = re.search(r'download:\s*"([^"]+)"', txt)
        dur_m = re.search(r"durationMs:\s*(\d+)", txt)
        sync_m = re.search(r"syncMs:\s*(\d+)", txt)
        title_m = re.search(r'title:\s*"([^"]+)"', txt)
        ai_m = re.search(r"ai:\s*(true|false)", txt)
        return {
            "name": name,
            "title": title_m.group(1) if title_m else name,
            "download": dl_m.group(1) if dl_m else "",
            "b64": b64_m.group(1) if b64_m else "",
            "durationMs": int(dur_m.group(1)) if dur_m else 0,
            "syncMs": int(sync_m.group(1)) if sync_m else 0,
            "ai": ai_m.group(1) == "true" if ai_m else False,
            "license": "CC0-1.0",
        }

    if (args.download_first or args.exact) and matches:
        pick = matches[min(args.pick, len(matches) - 1)]
        meta = _fetch_entry(pick["name"])
        safe = re.sub(r"[^a-z0-9_-]+", "_", meta["name"].lower()).strip("_")
        out = pathlib.Path(args.out or f"public/sfx/real/{safe}.wav")
        out.parent.mkdir(parents=True, exist_ok=True)
        with tempfile.NamedTemporaryFile(suffix=".audio", delete=False) as tf:
            tmp_raw = pathlib.Path(tf.name)
        try:
            got_raw = False
            if meta["download"] and not args.prefer_embedded:
                try:
                    _download(meta["download"], tmp_raw)
                    got_raw = tmp_raw.stat().st_size > 256
                except Exception:
                    got_raw = False
            if not got_raw:
                if not meta["b64"]:
                    raise RuntimeError(f"No audio payload found for soundza/{meta['name']}")
                tmp_raw.write_bytes(base64.b64decode(meta["b64"]))
            ff = _find_ffmpeg()
            cmd = [ff, "-y", "-v", "error", "-i", str(tmp_raw)]
            if args.max_sec > 0:
                cmd += ["-t", f"{args.max_sec:.3f}"]
            cmd += ["-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le", str(out)]
            subprocess.run(cmd, check=True)
        finally:
            tmp_raw.unlink(missing_ok=True)
        info = {k: meta[k] for k in ("name", "title", "durationMs", "syncMs", "ai", "license")}
        info["out"] = str(out).replace("\\", "/")
        print(json.dumps(info, indent=2))
    else:
        print(json.dumps([{"name": x["name"], "title": x.get("title"), "description": x.get("description", "")} for x in matches[: args.limit]], indent=2))


def main() -> None:
    p = argparse.ArgumentParser(description="Fetch free modern visual assets for Nyuwanlex.")
    sub = p.add_subparsers(dest="cmd", required=True)

    pi = sub.add_parser("iconify", help="Search or download from 200k+ Iconify vector icons")
    pi.add_argument("query", nargs="?", default="heart")
    pi.add_argument("--icon", help="Exact icon id e.g. solar:lungs-bold-duotone")
    pi.add_argument("--color", help="Optional hex color e.g. #FF6A00")
    pi.add_argument("--limit", type=int, default=12)
    pi.add_argument("--out", help="Output SVG path")
    pi.set_defaults(func=cmd_iconify)

    pp = sub.add_parser("photo", help="Search/download free documentary photos via Wikimedia Commons")
    pp.add_argument("query")
    pp.add_argument("--limit", type=int, default=6)
    pp.add_argument("--download-first", action="store_true")
    pp.add_argument("--out")
    pp.set_defaults(func=cmd_photo)

    px = sub.add_parser("pexels", help="Search/download portrait B-roll videos or photos via Pexels API")
    px.add_argument("query")
    px.add_argument("--kind", choices=["video", "photo"], default="video")
    px.add_argument("--limit", type=int, default=5)
    px.add_argument("--download-first", action="store_true")
    px.add_argument("--out")
    px.set_defaults(func=cmd_pexels)

    pl = sub.add_parser("lottie", help="Download and validate an open Lottie JSON animation")
    pl.add_argument("url")
    pl.add_argument("--out")
    pl.set_defaults(func=cmd_lottie)

    pn = sub.add_parser("noto", help="Search/download from 881 Google Noto Animated Lottie JSONs (no API key)")
    pn.add_argument("query", help="Keyword (e.g. fire, search, laugh, rocket) or hex codepoint (e.g. 1f525)")
    pn.add_argument("--limit", type=int, default=10)
    pn.add_argument("--download-first", action="store_true")
    pn.add_argument("--out")
    pn.set_defaults(func=cmd_noto)

    pu = sub.add_parser("useanim", help="Search/download from 302 MIT useAnimations Lottie JSON icons (no API key)")
    pu.add_argument("query", nargs="?", default="", help="Keyword (e.g. alert, check, heart, lock, activity, search)")
    pu.add_argument("--limit", type=int, default=15)
    pu.add_argument("--download-first", action="store_true")
    pu.add_argument("--out")
    pu.set_defaults(func=cmd_useanim)

    pb = sub.add_parser("bgm", help="Search/download from 1,111+ CC0-1.0 real BGM tracks (SoundSafari/CC0-1.0-Music)")
    pb.add_argument("query", nargs="?", default="", help="Mood/genre keyword (e.g. jazz, chill, comedy, piano, suspense, action, guitar)")
    pb.add_argument("--source", choices=["all", "freepd", "chosic", "pixbay"], default="all")
    pb.add_argument("--limit", type=int, default=10)
    pb.add_argument("--download-first", action="store_true")
    pb.add_argument("--max-sec", type=float, default=90.0)
    pb.add_argument("--out")
    pb.set_defaults(func=cmd_bgm)

    pv = sub.add_parser("video", help="Search/download real moving CC0/open B-roll videos via Wikimedia Commons")
    pv.add_argument("query")
    pv.add_argument("--limit", type=int, default=6)
    pv.add_argument("--download-first", action="store_true")
    pv.add_argument("--max-sec", type=float, default=6.0)
    pv.add_argument("--out")
    pv.set_defaults(func=cmd_video)

    ps = sub.add_parser("sfx", help="Search/download real recorded CC0/open foley & SFX via Wikimedia Commons")
    ps.add_argument("query")
    ps.add_argument("--limit", type=int, default=8)
    ps.add_argument("--download-first", action="store_true")
    ps.add_argument("--max-sec", type=float, default=6.0)
    ps.add_argument("--out")
    ps.set_defaults(func=cmd_sfx)

    pf = sub.add_parser("fluent3d", help="Search/download from 1,500+ MIT Pixar/Clay 3D sculpted objects (no API key)")
    pf.add_argument("query", nargs="?", default="coffee")
    pf.add_argument("--limit", type=int, default=10)
    pf.add_argument("--download-first", action="store_true")
    pf.add_argument("--out")
    pf.set_defaults(func=cmd_fluent3d)

    pm = sub.add_parser("mixkit", help="Search/download real 1080p cinema B-roll MP4s via Mixkit/Coverr (no API key)")
    pm.add_argument("query", nargs="?", default="coffee")
    pm.add_argument("--limit", type=int, default=8)
    pm.add_argument("--pick", type=int, default=0, help="Index from search results to download")
    pm.add_argument("--max-sec", type=float, default=6.0)
    pm.add_argument("--fps", type=int, default=30)
    pm.add_argument("--download-first", action="store_true")
    pm.add_argument("--out")
    pm.set_defaults(func=cmd_mixkit)

    plf = sub.add_parser("lottiefiles", help="Search/download pro multi-layer After Effects animations via LottieFiles (no API key)")
    plf.add_argument("query", nargs="?", default="coffee")
    plf.add_argument("--limit", type=int, default=10)
    plf.add_argument("--pick", type=int, default=0, help="Index from search results to download")
    plf.add_argument("--download-first", action="store_true")
    plf.add_argument("--out")
    plf.set_defaults(func=cmd_lottiefiles)

    p3d = sub.add_parser("3dicons", help="Search/download 211 CC0-1.0 Blender-rendered 3D icons via 3dicons.co (no API key)")
    p3d.add_argument("query", nargs="?", default="")
    p3d.add_argument("--angle", choices=["dynamic", "front", "iso"], default="dynamic")
    p3d.add_argument("--style", choices=["color", "clay", "gradient", "premium"], default="color")
    p3d.add_argument("--size", choices=["200", "400", "500", "2400"], default="500")
    p3d.add_argument("--limit", type=int, default=10)
    p3d.add_argument("--pick", type=int, default=0)
    p3d.add_argument("--download-first", action="store_true")
    p3d.add_argument("--out")
    p3d.set_defaults(func=cmd_3dicons)

    psz = sub.add_parser("soundza", help="Search/download 225 CC0-1.0 real SFX with hit-frame syncMs from soundza/soundkit")
    psz.add_argument("query", nargs="?", default="", help="Keyword (e.g. paper flip, camera shutter, glass chime, punch)")
    psz.add_argument("--exact", help="Exact soundza sound slug e.g. book-page-flip")
    psz.add_argument("--limit", type=int, default=12)
    psz.add_argument("--pick", type=int, default=0)
    psz.add_argument("--max-sec", type=float, default=4.0)
    psz.add_argument("--prefer-embedded", action="store_true", help="Skip soundza.com WAV download and decode embedded GitHub MP3")
    psz.add_argument("--download-first", action="store_true")
    psz.add_argument("--out")
    psz.set_defaults(func=cmd_soundza)

    args = p.parse_args()
    args.func(args)


if __name__ == "__main__":
    main()
