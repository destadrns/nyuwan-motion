"""Offline editorial review. Mark relationships for the editor, never infer facts."""
import argparse
import json
import re
from pathlib import Path

from v2_captions import norm
from story_plan import SENSITIVE
from story_coverage import coverage
from podcast_direction import apply_art, propose, composition, design, repetition
from slop_gate import slop_flags
import visual_audit
from on_footage import canonical_mode, resolve_variant

_CUTAWAY_CUE = re.compile(
    r"\b(juta|miliar|ribu|persen|tahun|bulan|modal|sewa|harga|turun|naik|bep|siklus|dampak|proses|awal|akhir)\b",
    re.I,
)


def _batch_craft_advisories(batch):
    """Warn agents against autopilot 'lapis-judul' openers and missed contextual cutaways."""
    openers = []
    for row in batch:
        beats = (row.get("direction") or {}).get("beats", [])
        if any(
            b.get("kind") == "onfootage"
            and canonical_mode(b.get("mode")) == "lapis-judul"
            and float(b.get("start", 99)) <= 5.0
            for b in beats
        ):
            openers.append(row)
    limit = max(1, int(len(batch) * 0.4))
    if len(batch) >= 3 and len(openers) > limit:
        for row in openers:
            msg = (
                f"Opening variety: {len(openers)}/{len(batch)} clips open with lapis-judul (<= 5s). "
                "Rotate openers with cold-open face, 2.5D cutaway, side typography, or data hook."
            )
            if msg not in row.setdefault("advisories", []):
                row["advisories"].append(msg)
    for row in batch:
        comp = row.get("composition") or []
        has_cutaway = any(c.get("kind") == "cutaway" for c in comp)
        if has_cutaway:
            continue
        quotes = " ".join(
            [str(s.get("quote", "")) for s in (row.get("direction") or {}).get("story", [])]
            + [str(c.get("context", "")) for c in row.get("candidates", [])]
        )
        hits = len(set(m.group(0).casefold() for m in _CUTAWAY_CUE.finditer(quotes)))
        if hits >= 2:
            msg = (
                f"Contextual cutaway cue: {hits} numeric/process terms with 0 cutaway scenes. "
                "Consider plate_motion.py or Remotion visual where helpful (keep face if emotion-led)."
            )
            if msg not in row.setdefault("advisories", []):
                row["advisories"].append(msg)
    # Anti-homogenization: prevent slapping torn-paper cards across every beat or cloning one title variant.
    title_variants = []
    for row in batch:
        beats = (row.get("direction") or {}).get("beats", [])
        paper_beats = [
            b for b in beats
            if b.get("kind") == "onfootage" and resolve_variant(b) == "paper"
        ]
        if len(paper_beats) > 1:
            msg = (
                f"Paper monotony: {len(paper_beats)} beats use torn-paper backing in one clip. "
                "Keep paper for max 1 accent beat (e.g. busur-kompas) and mix bare/stabilo/poster/editorial/brush/bar/stickers."
            )
            if msg not in row.setdefault("advisories", []):
                row["advisories"].append(msg)
        rig_families = sorted({
            str(b.get("rigStyle")).strip().lower()
            for b in beats
            if b.get("kind") == "onfootage"
            and b.get("rigStyle")
            and str(b.get("rigStyle")).strip().lower() not in ("auto", "kolase-tangan")
        })
        if len(rig_families) > 2:
            msg = (
                f"Rig style cohesion: {len(rig_families)} distinct rigStyle families in one clip ({', '.join(rig_families)}). "
                "Keep 1-2 dominant styles per clip so it feels art-directed, not like a template showcase."
            )
            if msg not in row.setdefault("advisories", []):
                row["advisories"].append(msg)
        for b in beats:
            if b.get("kind") == "onfootage" and canonical_mode(b.get("mode")) == "lapis-judul":
                title_variants.append((row, resolve_variant(b)))
    if len(batch) >= 3 and len(title_variants) >= 3:
        counts = {}
        for _, v in title_variants:
            counts[v] = counts.get(v, 0) + 1
        top_v, top_n = max(counts.items(), key=lambda kv: kv[1])
        if top_n > max(1, int(len(title_variants) * 0.6)):
            msg = (
                f"Title variant variety: {top_n}/{len(title_variants)} lapis-judul beats use variant='{top_v}'. "
                "Rotate between bare, stabilo, poster, and paper so openings look varied."
            )
            for row, v in title_variants:
                if v == top_v and msg not in row.setdefault("advisories", []):
                    row["advisories"].append(msg)


def blockers(brief, structure, comparisons):
    """Block unmotivated ink-only spam or identical copy-paste templates (same sequence + rhythm)."""
    kinds = [s["kind"] for s in structure]
    beats = brief.get("beats", [])
    problems = []
    restrained = (brief.get("quiet") and isinstance(brief.get("restraint"),str)
                  and brief["restraint"].strip())
    if (len(beats)>1 and all(b["kind"]=="ink" for b in beats) and not restrained):
        problems.append("Repeated ink only. Redesign around the spoken change or document a protected reaction.")
    for other in comparisons:
        flags = other["reasons"]
        if len(kinds)>1 and "same composition" in flags and "same rhythm" in flags:
            problems.append(f"Copy-paste template with {other['clip']} (same sequence and rhythm): {', '.join(kinds)}")
    return problems


def review_batch(plans):
    used, history, signatures, assets = set(), [], set(), set()
    from shot_type import treatment
    batch = [row for path in plans for row in review(path, used, history, signatures=signatures, assets=assets)]
    seen = {}
    for row in batch:
        row.setdefault("advisories", [])
        for other in row.get("compare", []):
            flags = other["reasons"]
            if ("shared sequence" in flags or "same composition" in flags) and "same rhythm" not in flags:
                msg = f"Shared sequence with {other['clip']}. Keep only if dialogue context calls for it."
                if msg not in row["advisories"]:
                    row["advisories"].append(msg)
        for b in row["direction"].get("beats", []):
            if b["kind"]=="surround":
                design = ("surround",b["mode"],b.get("prop"))
                label = "speaker motion"
            elif b["kind"]=="onfootage":
                design = ("onfootage",b["mode"])
                label = "on-footage motion"
            elif b["kind"] in ("headline","echo"):
                design = (treatment(b),bool(b.get("behind")),bool(b.get("kicker")))
                label = "title treatment"
            else:
                continue
            prior = seen.setdefault(design,row)
            if prior is not row:
                for one,other in ((prior,row),(row,prior)):
                    message = f"Shared {label} with {other['name']}. Confirm dialogue context warrants reuse."
                    if message not in one.setdefault("advisories", []):
                        one["advisories"].append(message)
    _batch_craft_advisories(batch)
    visual_audit.enforce(batch)
    return batch

# Ordered anchors. Require both sides, not a standalone noun.
CUES = {
    "sequence": (r"pertama|awalnya|mulai|first", r"kedua|ketiga|keempat|kemudian|selanjutnya|lalu|akhirnya|terakhir|next|finally"),
    "contrast": (r"dulu|tadinya|sebelumnya|jarang|before", r"sekarang|setelah|kini|balik|now"),
    "cause": (r"karena|garagara|akibat|because|sebab", r"makanya|akhirnya|jadinya|sehingga|jadi|akibatnya"),
    "branch": (r"pilih|antara|pilihan|apakah|mending|either", r"atau|ataukah|or"),
    "quantity": (r"dari|naik|turun|sekitar", r"persen|juta|ribu|miliar|kali|tahun|%|[0-9]+%"),
    "route": (r"berangkat|pergi|terbang|pindah", r"lewat|menuju|sampai|tiba"),
    "correction": (r"katanya|dikira|kira|kirain|katamu", r"sebenarnya|ternyata|bukan|nggak|enggak"),
    "roles": (r"partner|tim|tugas|peran", r"bidang|bagian|tanggung|ngurus|teknis|tugas"),
}
STYLES = {
    "sequence": ["ink-trail", "match-cut", "stop-motion"],
    "contrast": ["wipe", "double-exposure", "parallel-action"],
    "cause": ["relay", "mechanical-chain", "cross-section"],
    "branch": ["fork", "parallel-endings", "decision-map"],
    "quantity": ["unit-count", "scale-shift", "data-trace"],
    "route": ["map-route", "moving-landscape", "parallax"],
    "correction": ["kinetic-type", "focus-pull", "reverse-reveal"],
    "roles": ["choreography", "exploded-view", "handoff"],
}


CRAFT = {
    "sequence": "Ubah satu objek sepanjang proses. Sisakan jejak langkah sebelumnya.",
    "contrast": "Pertahankan sudut pandang dan ubah hanya hal yang dibandingkan.",
    "cause": "Tampilkan pemicu, kontak, lalu akibat sesuai jeda ucapan.",
    "branch": "Buka setiap pilihan saat disebut tanpa menentukan pemenang.",
    "quantity": "Pertahankan satuan, titik awal, dan skala yang benar.",
    "route": "Gunakan titik asal dan tujuan yang disebut dalam cerita.",
    "correction": "Simpan kejutan sampai kata koreksi. Kembali ke reaksi.",
    "roles": "Perlihatkan benda dan pemegangnya sebelum dan sesudah serah terima.",
}


def opportunities(words, rows, scenes, used):
    tokens = ([(w["startSec"], w["word"]) for w in words] if words else
              [(t, w) for row in rows for t, w in zip(row["times"], row["text"].split())])
    text = " ".join(w.casefold() for _, w in tokens)
    keys = [norm(w) for _, w in tokens]
    found = []
    for relation, (first, last) in CUES.items():
        start = None
        for j, (t, _) in enumerate(tokens):
            key = keys[j]
            prev = keys[j-1] if j else ""
            if key == "balik" and prev == "di":
                continue
            if relation == "sequence" and key in {"pertama", "kedua", "ketiga", "keempat"}:
                noun = keys[j-2] if prev == "yang" and j >= 2 else prev
                if noun in {"anak", "anakku", "anaknya", "tahun", "kali", "hari"}:
                    continue
            if relation == "cause" and key == "jadi" and start is not None and t - tokens[start][0] > 15:
                continue
            if start is not None and re.fullmatch(last, key) and .35 <= t - tokens[start][0] <= 35:
                a = tokens[start][0]
                options = STYLES[relation]
                found.append(dict(
                    relation=relation, anchors=[round(a, 3), round(t, 3)],
                    direction=CRAFT[relation],
                    context=" ".join(w for _, w in tokens[max(0, start-3):j+6]),
                    styles=sorted(options, key=lambda s: s in used),
                    overlaps=[e["effect"] for e in scenes if e["start"] <= t and e["end"] > a],
                ))
                start = j if relation == "sequence" and key not in {"akhirnya", "terakhir", "finally"} else None
            elif re.fullmatch(first, key):
                start = j
    return dict(sensitive=bool(SENSITIVE.search(text)), hasDialogue=bool(tokens),
                candidates=sorted(found, key=lambda c: c["anchors"]))


def load(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def preserved_scenes(clip):
    """Compare requested scene decisions independently of titles and captions."""
    if "preserveScenes" not in clip:
        return []
    expected = clip["preserveScenes"]
    scenes = clip.get("scenes")
    if not isinstance(expected, list) or any(
        not isinstance(item, dict) or not item.get("effect")
        or not (item.get("src") or item.get("style")) for item in expected
    ):
        raise ValueError("preserveScenes needs an effect and src or style for each scene")
    if not isinstance(scenes, list) or len(scenes) != len(expected):
        return ["Restore the selected scene count and order before changing the typography."]
    problems = []
    for i, (scene, reference) in enumerate(zip(scenes, expected), 1):
        changed = [key for key in reference if scene.get(key) != reference[key]]
        if changed:
            problems.append(f"Restore scene {i} from the selected revision ({', '.join(changed)}).")
    return problems


def retained_motion(clip):
    """Keep approved beats and inserts in story order, allowing new material between them."""
    expected = clip.get("retainMotion", [])
    if not isinstance(expected, list):
        raise ValueError("retainMotion needs a list of approved actions")
    events = clip.get("scenes", []) + (clip.get("direction") or {}).get("beats", [])
    remaining = iter(sorted(events, key=lambda event: event["start"]))
    for i, ref in enumerate(expected):
        if not isinstance(ref, dict) or not (
            ref.get("kind") and ref.get("anchor") and (ref["kind"]!="surround" or ref.get("mode"))
            or ref.get("effect") and (ref.get("src") or ref.get("style") or ref.get("study"))
        ):
            raise ValueError("Identify retained motion by kind and anchor or by effect and source/design")
        if not any(all(k in event and event[k]==v for k,v in ref.items()) for event in remaining):
            return [f"Restore approved motion {i+1} in story order before adding new motion."]
    return []


def review(plan, used=None, history=None, *, signatures=None, assets=None):
    used = set() if used is None else used
    history = [] if history is None else history
    signatures = set() if signatures is None else signatures
    assets = set() if assets is None else assets
    clips = []
    for raw in load(plan)["clips"]:
        clip = apply_art(raw)
        def field(key):
            value = clip.get(key, [])
            if isinstance(value, str):
                value = load(plan.parent / value)
                if key == "words":
                    value = value["words"]
            return value

        scenes = clip.get("scenes", [])
        styles = [e.get("style") or e["effect"] for e in scenes]
        words, rows = field("words"), field("captions")
        info = opportunities(words, rows, scenes, used)
        from kinetic import opening
        info["opening"] = opening(rows, (clip.get("direction") or {}).get("beats", []))
        import stagecraft
        past = stagecraft.recent()
        info["familiar"] = stagecraft.familiar(clip["name"], clip.get("direction") or {}, past)
        slop = slop_flags(scenes, words, rows, signatures, batch_assets=assets)
        brief = clip.get("direction") or {}
        beats = brief.get("beats", [])
        styles.extend(map(design, beats))
        occupied = [(e["start"],e["end"]) for e in scenes+beats] + list(brief.get("quiet",[]))
        for cue in info["candidates"]:
            cue["inspectOnSpeaker"] = [
                t for t in cue["anchors"] if not any(a<t+1.2 and b>t for a,b in occupied)
            ]
        info["liveReview"] = [b["mode"] for b in beats if b["kind"]=="surround"]
        from gesture_review import ACTION
        info["inspectGesture"] = [dict(at=r["times"][0],quote=r["text"]) for r in rows if ACTION.search(r["text"])]
        if not rows and words:
            rows = [dict(text=" ".join(w["word"] for w in words),
                         times=[w["startSec"] for w in words],
                         end=words[-1].get("endSec",words[-1]["startSec"]))]
        duration = max([r.get("end",r["times"][-1]) for r in rows] +
                       [e["end"] for e in scenes+brief.get("beats",[])] + [0])
        structure = composition(brief, scenes, duration)
        similar = [dict(clip=name, reasons=issues) for name, prior in history
                   if (issues := repetition(prior, structure))]
        history.append((clip["name"],structure))
        clips.append(dict(name=clip["name"], styles=styles,
                          blockers=preserved_scenes(clip)+retained_motion(clip)+blockers(brief,structure,similar)+coverage(clip,rows),
                          slop=slop,insertReview=visual_audit.inspect(scenes,plan.parent),
                          repeated=sorted(used.intersection(styles)),
                          faceOnly=not styles and clip.get("scenes", clip.get("visuals")) == [],
                          proposals=propose(rows,used), compare=similar,
                          composition=structure, direction=brief,
                          **info))
        used.update(styles)
    return clips


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("plans", type=Path, nargs="+")
    parser.add_argument("--check",action="store_true",help="Exit 2 on repetitive plans or unexplained slop flags")
    args = parser.parse_args()
    batch = review_batch(args.plans)
    print(json.dumps(batch, indent=2, ensure_ascii=False))
    if args.check and any(row["blockers"] or any("reason" not in f for f in row["slop"]) for row in batch):
        raise SystemExit(2)
