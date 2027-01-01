"""Catalogue of every scene drawn by hand for earlier podcasts (projects/arsip-gaya/<id>/art.tsx).

python scripts/scene_catalog.py                     write projects/arsip-gaya/KATALOG.md
python scripts/scene_catalog.py --find parkir koin  look for a scene to reuse
python scripts/scene_catalog.py --check projects/<id>/art.tsx   new scenes that resemble old ones
"""
from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path

ARCHIVE = Path(__file__).resolve().parents[1] / "projects" / "arsip-gaya"
HELPERS = {"Base", "Fg", "Scene", "Big"}
COMMON = set("""the and for with that from into then his her its their him them out one two three back only every each own over while
until after before who what when where are was not but this off all does get gets goes get comes same whole still real small big left right
hand side line once again first last next never turns turn has have had will just like than down stays away""".split())


def scenes(art: Path) -> list[dict]:
    source = art.read_text(encoding="utf-8")
    found = []
    pattern = r"(?:^/\*\*((?:(?!\*/).)*)\*/\s*\n)?^export const ([A-Z]\w+): React\.FC.*?(?=^/\*\*|^export |\Z)"
    for m in re.finditer(pattern, source, re.M | re.S):
        if m[2] in HELPERS:
            continue
        about = re.sub(r"\s*\n\s*\*?\s*", " ", m[1] or "").strip()
        line = source[:m.start(2)].count("\n") + 1
        found.append({"name": m[2], "about": about, "podcast": art.parent.name, "line": line, "full": bool(re.search(r"<Scene\b", m[0]))})
    return found


def archived(skip: str = "") -> list[dict]:
    return [s for art in sorted(ARCHIVE.glob("*/art.tsx")) if art.parent.name != skip for s in scenes(art)]


def words(scene: dict) -> set[str]:
    name = re.sub(r"(?<=[a-z])(?=[A-Z])", " ", scene["name"])
    return {w[:5] for w in re.findall(r"[a-z]{3,}", f"{name} {scene['about']}".lower()) if w not in COMMON}


def similar(new: dict, old: list[dict]) -> list[tuple[float, dict]]:
    mine = words(new)
    scored = []
    for s in old:
        theirs = words(s)
        score = len(mine & theirs) / max(1, min(len(mine), len(theirs)))
        same_name = s["name"].lower() == new["name"].lower()
        if same_name or (score >= 0.4 and len(mine & theirs) >= 2):
            scored.append((score, s))
    return sorted(scored, key=lambda x: -x[0])[:3]


def label(s: dict) -> str:
    return f"{s['name']} ({s['podcast']}): {s['about'] or '-'}"


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--find", nargs="+")
    ap.add_argument("--check", type=Path)
    args = ap.parse_args()
    sys.stdout.reconfigure(encoding="utf-8")
    if args.find:
        keys = [k.lower() for k in args.find]
        for s in archived():
            if any(k in f"{s['name']} {s['about']}".lower() for k in keys):
                print(label(s), f"-> {ARCHIVE.name}/{s['podcast']}/art.tsx:{s['line']}")
        return
    if args.check:
        old = archived(skip=args.check.resolve().parent.name)
        hits = 0
        for new in scenes(args.check):
            for score, s in similar(new, old):
                hits += 1
                print(f"{new['name']} mirip {score:.0%} dengan {label(s)}")
        print(f"{hits} kemiripan terhadap {len(old)} adegan lama. Buka yang mirip, lalu ubah idenya atau pakai ulang dengan sengaja.")
        return
    rows = archived()
    if not rows:
        sys.exit("Belum ada adegan di projects/arsip-gaya")
    out = ["# Katalog adegan gambar sendiri", "", f"{len(rows)} adegan. Dibuat oleh `scripts/scene_catalog.py`, jangan diedit manual.", ""]
    for podcast in sorted({s["podcast"] for s in rows}):
        out += [f"## {podcast}", "", "| Adegan | Isi | Tempat |", "|---|---|---|"]
        out += [f"| [{s['name']}]({podcast}/art.tsx#L{s['line']}) | {s['about'].replace('|', '/') or '-'} | {'layar penuh' if s['full'] else 'di atas video'} |" for s in rows if s["podcast"] == podcast]
        out.append("")
    (ARCHIVE / "KATALOG.md").write_text("\n".join(out), encoding="utf-8")
    print(f"{len(rows)} adegan -> {ARCHIVE / 'KATALOG.md'}")


if __name__ == "__main__":
    main()
