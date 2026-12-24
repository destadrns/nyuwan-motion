"""Offline inventory and bounded searches using public object names only."""

from pathlib import Path
import json, re, argparse
from public_images import find_public

ROOT = Path(__file__).resolve().parents[1]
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


def inventory(root=ROOT):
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


def shortlist(clip, rows, work, items=None):
    items = list(inventory()) if items is None else items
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
    for q in dict.fromkeys(public + queries):
        matches = rank(items, q)[:8]
        choice = dict(
            query=q,
            local=matches,
            remote="offline" if not clip.get("online", True) else "local",
        )
        ready = any(m.get("license") not in (None, "verify", "") for m in matches)
        if clip.get("online", True) and (not ready or q in public):
            choice["remote"] = "budget"
            if tries < 3:
                tries += 1
                asset = find_public(q, work, set())
                choice["remote"] = asset or "no verified match"
        choice["next"] = (
            "Compare silhouette, action, material and license. Build original layers if unsuitable."
        )
        result.append(choice)
    (work / "asset-review.json").write_text(
        json.dumps(result, indent=2, ensure_ascii=False), encoding="utf8"
    )
    return result


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("query", nargs="?")
    args = parser.parse_args()
    catalog = list(inventory())
    print(json.dumps(rank(catalog, args.query) if args.query else catalog, indent=2))
