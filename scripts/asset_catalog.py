"""Offline inventory and bounded searches using public object names only."""

from pathlib import Path
import argparse, json, os, re, shutil
from public_images import find_public

ROOT = Path(__file__).resolve().parents[1]
IMAGE_PROVIDERS = ("auto", "openai", "fal", "comfyui", "none")
_PROVIDER_ENV = {"openai": "OPENAI_API_KEY", "fal": "FAL_KEY", "comfyui": "COMFYUI_URL"}
KINDS = {
    ".png": "image",
    ".jpg": "image",
    ".jpeg": "image",
    ".webp": "image",
    ".svg": "vector",
    ".gltf": "model",
    ".glb": "model",
    ".obj": "model",
    ".fbx": "model",
    ".lottie": "lottie",
    ".mp4": "video",
    ".webm": "video",
}
TOPICS = {
    "stethoscope": "stetoskop dokter periksa konsultasi medis stethoscope",
    "spaghetti": "spageti spaghetti pasta makanan garpu fork",
    "book": "buku skripsi tesis halaman book binding",
    "airport terminal": "eskalator bandara airport terminal",
    "paper plane": "follow mengikuti timbal balik mutual pesan paper plane",
    "bike": "sepeda cycling bike",
    "clock": "jam stopwatch clock",
    "brain": "otak psikologi brain",
    "lungs": "paru lungs",
    "dove": "dara merpati dove",
    "trophy": "menang juara piala penghargaan trophy",
    "camera": "kamera camera aperture",
    "tea": "teh teacup tea",
}
TAGS = {
    "ink-tree": "stethoscope",
    "fork": "spaghetti",
    "binding": "book",
    "terminal": "airport terminal",
    "mutual": "paper plane",
    "laurel": "trophy",
    "synapse": "brain",
    "pulse": "stethoscope",
    "ascent": "airport terminal",
    "dove": "dove",
}


def tokens(s):
    return set(re.findall("[a-z0-9]+", s.casefold())) - {
        "the",
        "dan",
        "itu",
        "yang",
        "ini",
        "untuk",
    }


def assets_dir():
    raw = os.environ.get("NYUWANLEX_ASSETS_DIR", "").strip()
    return Path(raw) if raw else (Path.home() / ".nyuwanlex-assets")


def cache_asset(asset, query, dest_dir=None):
    """Save a verified downloaded/generated image + sidecar JSON to reusable cache outside Git."""
    src = Path(asset.get("src", ""))
    if not src.is_file():
        return None
    target_dir = Path(dest_dir) if dest_dir else (assets_dir() / "plates")
    target_dir.mkdir(parents=True, exist_ok=True)
    digest = str(asset.get("sha256") or src.stem)[:20]
    out = target_dir / f"{digest}{src.suffix.lower() or '.jpg'}"
    if not out.is_file():
        shutil.copy2(src, out)
    sidecar = out.with_suffix(".json")
    meta = {
        "query": query,
        "tags": sorted(tokens(str(query) + " " + str(asset.get("title", "")))),
        "origin": asset.get("origin", "cache"),
        "license": asset.get("license", "verify"),
        "license_url": asset.get("license_url"),
        "creator": asset.get("creator"),
        "foreign_landing_url": asset.get("foreign_landing_url"),
        "title": asset.get("title"),
        "sha256": asset.get("sha256"),
    }
    sidecar.write_text(json.dumps(meta, indent=2, ensure_ascii=False), encoding="utf8")
    return out


def generation_policy(clip, config=None):
    """Provider-agnostic AI generation policy & budget (never leaks secret values)."""
    cfg = config or {}
    provider = str(clip.get("imageProvider", cfg.get("imageProvider", "auto"))).strip().lower()
    if provider not in IMAGE_PROVIDERS:
        raise ValueError(f"imageProvider must be one of {IMAGE_PROVIDERS}")
    budget = clip.get("maxGeneratedPerBatch", cfg.get("maxGeneratedPerBatch", 2))
    if isinstance(budget, bool) or not isinstance(budget, int) or budget < 0:
        raise ValueError("maxGeneratedPerBatch must be a non-negative integer")
    detected = {k: bool(os.environ.get(env, "").strip()) for k, env in _PROVIDER_ENV.items()}
    if provider == "none":
        tiers = ["onfootage", "cache", "stock", "remotion"]
        allow, note = False, "imageProvider=none; pakai on-footage, cache lokal, stok berlisensi, atau Remotion."
    elif provider == "auto":
        tiers = ["onfootage", "cache", "stock", "generated", "remotion"]
        allow = budget > 0
        note = "Pakai on-footage/stok dulu; sisihkan kuota AI hanya untuk adegan naratif/atmosferik."
    else:
        avail = detected[provider]
        tiers = ["onfootage", "cache", "stock", "generated", "remotion"] if avail else ["onfootage", "cache", "stock", "remotion"]
        allow = budget > 0 and avail
        note = (
            f"Provider {provider} siap (maks {budget}/batch)."
            if avail
            else f"{_PROVIDER_ENV[provider]} belum diset; otomatis fallback ke stok/on-footage/Remotion."
        )
    return dict(
        imageProvider=provider,
        maxGeneratedPerBatch=budget,
        allowGenerated=allow,
        configuredEnv=detected,
        tiers=tiers,
        note=note,
        banPrimitivePil=True,
    )


def inventory(root=ROOT, extra_dir=None):
    folder = root / "public"
    catalog = folder / "assets/lottie/catalog.json"
    meta = (
        {e["src"]: e for e in json.loads(catalog.read_text(encoding="utf8"))}
        if catalog.is_file()
        else {}
    )
    for sub in ("assets", "props", "models"):
        for path in sorted((folder / sub).rglob("*")):
            if (
                path.is_symlink()
                or not path.is_file()
                or not path.resolve().is_relative_to((folder / sub).resolve())
            ):
                continue
            rel = path.relative_to(folder).as_posix()
            if re.search(r"watermark|logo[-_ ]?bd|^assets/editorial/", rel, re.I):
                continue
            kind = KINDS.get(path.suffix.lower())
            if path.suffix.lower() == ".json" and (
                "lottie/" in rel and path.name != "catalog.json" or rel in meta
            ):
                kind = "lottie"
            if not kind:
                continue
            e = meta.get(rel, {})
            yield dict(
                src="public/" + rel,
                kind=kind,
                tags=sorted(tokens(path.stem + " " + " ".join(e.get("tags", [])))),
                license=e.get("license", "verify"),
            )
    cache = assets_dir() if extra_dir is None and root == ROOT else extra_dir
    if cache and Path(cache).is_dir():
        cache_root = Path(cache).resolve()
        for path in sorted(cache_root.rglob("*")):
            if (
                path.is_symlink()
                or not path.is_file()
                or not path.resolve().is_relative_to(cache_root)
            ):
                continue
            rel = path.relative_to(cache_root).as_posix()
            if re.search(r"watermark|logo[-_ ]?bd", rel, re.I):
                continue
            kind = KINDS.get(path.suffix.lower())
            if not kind:
                continue
            sidecar = path.with_suffix(".json")
            info = json.loads(sidecar.read_text(encoding="utf8")) if sidecar.is_file() else {}
            tag_src = " ".join([path.stem, path.parent.name, info.get("query", ""), " ".join(info.get("tags", []))])
            yield dict(
                src=str(path.resolve()),
                origin="cache",
                kind=kind,
                tags=sorted(tokens(tag_src)),
                license=info.get("license", "verify"),
            )
    from scene_examples.studies import PAINTERS
    from subject_motion import MODES

    for kind, keys in [("study", PAINTERS), ("surround", MODES)]:
        for key in sorted(keys):
            yield dict(
                kind=kind,
                name=key,
                tags=sorted(tokens(key + " " + TOPICS.get(TAGS.get(key), ""))),
            )


def rank(items, query):
    terms = tokens(query)
    expanded = set(terms)
    for key, s in TOPICS.items():
        if terms & tokens(s):
            expanded.update(tokens(key))

    def score(item):
        tags = set(item["tags"])
        return 3 * len(terms & tags) + len(expanded & tags)

    return sorted([item for item in items if score(item)], key=score, reverse=True)


def shortlist(clip, rows, work, items=None, config=None):
    items = list(inventory()) if items is None else items
    policy = generation_policy(clip, config)
    dialogue = " ".join(r["text"] for r in rows)
    cues = tokens(dialogue)
    queries = [q for q, s in TOPICS.items() if cues & tokens(s)]
    explicit = clip.get("assetQueries", [])
    if not isinstance(explicit, list):
        raise ValueError("assetQueries must be a list of public object names")
    public = explicit + [
        s["assetQuery"] for s in clip.get("scenes", []) if "assetQuery" in s
    ]
    if not isinstance(clip.get("online", True), bool):
        raise ValueError("online must be boolean")
    for q in public:
        if not isinstance(q, str) or not re.fullmatch("[a-z0-9][a-z0-9 -]{1,63}", q):
            raise ValueError("assetQuery needs a short, public English object name")
    result = []
    tries = 0
    seen = set()
    for q in dict.fromkeys(public + queries):
        matches = rank(items, q)[:8]
        cached_hit = any(
            m.get("origin") == "cache" and m.get("license") not in (None, "verify", "")
            for m in matches
        )
        ready = cached_hit or any(m.get("license") not in (None, "verify", "") for m in matches)
        choice = dict(
            query=q,
            local=matches,
            remote="cache" if cached_hit else ("offline" if not clip.get("online", True) else "local"),
        )
        need_remote = (not ready) or (q in public and (not cached_hit or clip.get("refreshCache", False)))
        if clip.get("online", True) and need_remote:
            choice["remote"] = "budget"
            if tries < 3:
                tries += 1
                asset = find_public(q, work, seen)
                if asset:
                    for key in ("sha256", "url"):
                        if asset.get(key):
                            seen.add(asset[key])
                choice["remote"] = asset or "no verified match"
                if asset and clip.get("cacheAssets", True):
                    cache_asset(asset, q)
        choice["next"] = (
            "Compare silhouette, action, material and license. Use inline effect='plate' in plan.json (or plate_motion.py) on verified photo/plate or Remotion; never primitive PIL shapes."
        )
        result.append(choice)
    payload = dict(generationPolicy=policy, cacheDir=str(assets_dir()), candidates=result)
    (work / "asset-review.json").write_text(
        json.dumps(payload, indent=2, ensure_ascii=False), encoding="utf8"
    )
    return result


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("query", nargs="?")
    args = parser.parse_args()
    catalog = list(inventory())
    print(json.dumps(rank(catalog, args.query) if args.query else catalog, indent=2))
