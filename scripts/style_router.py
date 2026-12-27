#!/usr/bin/env python3
"""Context-aware 30-style visual-language router for Nyuwanlex clips.

Supports single-clip routing, beat-level recommendations with layerMode
(`overlay-transparent` vs `full-scene`), and batch diversification across
up to 5 clips without blindly repeating the same style or triggering false
positives (e.g., 'naik gunung' will NOT match `market-wave`).
"""
from __future__ import annotations

import argparse
import json
import re
from pathlib import Path

# Tuple: (id, key, speakerMode, layerMode, surface, form, include_regex, exclude_regex)
# form: "card" | "open" | "diagram" | "analog" — router avoids >2 "card" styles in a row
STYLES: list[tuple[int, str, str, str, str, str, str, str]] = [
    (1, "liquid-glass", "any", "overlay-transparent", "live", "card", r"\b(hook|angka|rupiah|profit|omset|modal|gaji|teknologi|finansial|juta|miliar|rating|skor)\b", r""),
    (2, "halftone-riso", "any", "full-scene", "light", "card", r"\b(opini|budaya|studi kasus|esai|kritik|ironis|kontras|realita|toilet)\b", r""),
    (3, "cinema-mono", "any", "overlay-transparent", "dark", "open", r"\b(klimaks|refleksi|jujur|intinya|verdict|akhirnya|kualat|terkabul|syukur)\b", r""),
    (4, "talk-show-hud", "multi", "overlay-transparent", "live", "open", r"\b(podcast|host|tamu|obrolan|interview|bintang|aktor|aktris|narator|narasumber)\b", r""),
    (5, "chat-banter", "multi", "overlay-transparent", "live", "card", r"\b(lucu|ngakak|canda|balas|kode|chat|dm|wa|miskom|telefon|telepon|ngobrol)\b", r""),
    (6, "evidence-pip", "multi", "full-scene", "light", "analog", r"\b(bukti|repost|postingan|tweet|screenshot|kutipan|fakta|kontrak)\b", r""),
    (7, "versus-scoreboard", "multi", "overlay-transparent", "live", "open", r"\b(versus|vs|kubu|debat|memilih|pilih siapa|banding|setuju|lawan|tim a|tim b)\b", r""),
    (8, "micro-accent", "any", "overlay-transparent", "live", "open", r"\b(poin|singkat|tips|taktik|art|nyambung|pelafalan|bacanya|kunci)\b", r""),
    (9, "story-insert", "any", "full-scene", "light", "analog", r"\b(viral|fyp|trending|beranda|sosmed|instagram|tiktok|youtube|channel|konten)\b", r""),
    (10, "atlas-route-map", "any", "full-scene", "light", "diagram", r"\b(kota|negara|jakarta|tokyo|bali|surabaya|papua|penang|new york|rute|terbang|jarak|peta|perjalanan|ekspedisi|helikopter)\b", r""),
    (11, "timeline-reel", "any", "overlay-transparent", "live", "diagram", r"\b(tahun|sejak|awal|fase|kronologi|sejarah|14 tahun|19\d{2}|20\d{2}|jam \d+|5\.5\.5|05\.55)\b", r""),
    (12, "studio-spec-sheet", "any", "full-scene", "dark", "diagram", r"\b(proses|sistem|cara kerja|input|output|tahap|metrik|filter|adrenalin|jurang|level|persiapan|drill)\b", r""),
    (13, "terminal-stream", "any", "overlay-transparent", "dark", "card", r"\b(kode|coding|ai|software|server|developer|python|algoritma|bug|log|script|program)\b", r""),
    (14, "mood-waveform", "any", "overlay-transparent", "dark", "open", r"\b(diam|diem|sedih|emosi|takut|hening|pengakuan|curhat|capek|banjir|sesek|air mata|getar|nangis)\b", r""),
    (15, "polaroid-memory", "any", "full-scene", "light", "analog", r"\b(kenangan|nostalgia|foto|masa kecil|waktu itu|ingat|dulu|sahabat|tk|sd|reuni|nenek)\b", r""),
    (16, "market-wave", "any", "overlay-transparent", "dark", "diagram", r"\b(grafik|persen|%|saham|crypto|investasi|profit|omset|modal|rugi|untung|penjualan|ekonomi|bisnis|pertumbuhan)\b", r"\b(gunung|puncak|hiking|boker|toilet)\b"),
    (17, "breaking-chyron", "multi", "overlay-transparent", "live", "open", r"\b(intro|hook|topik|pembuka|klarifikasi|berita|kabar|isu|heboh|nasional|resmi|terkini|trending|rahasia)\b", r""),
    (18, "social-thread", "any", "overlay-transparent", "dark", "card", r"\b(komentar|netizen|komen|thread|orang-orang|respon|masyarakat)\b", r""),
    (19, "match-stat", "any", "full-scene", "dark", "diagram", r"\b(bola|sepak|gol|menang|kalah|babak|statistik|xg|tembakan|formula 1|f1|balap|race|juara|skor)\b", r""),
    (20, "thermal-receipt", "any", "full-scene", "light", "analog", r"\b(harga|biaya|kopi|ongkir|jajan|struk|bayar|pengeluaran|total|ribu|rb|rp\.?\s?\d|diskon|belanja)\b", r""),
    (21, "magazine-cover", "any", "overlay-transparent", "live", "open", r"\b(figur|artis|sosok|tokoh|keputusan|ikon|aktor|bintang|brand ambassador)\b", r""),
    (22, "quiz-poll", "any", "overlay-transparent", "dark", "open", r"\b(memilih siapa|pilih siapa|menurut kamu|tebak|pilihan|tanpa script|setuju nggak)\b", r""),
    (23, "chapter-card", "any", "overlay-transparent", "dark", "open", r"\b(babak|bagian|titik balik|mulai dari|chapter|bagian kedua)\b", r""),
    (24, "phone-call-ui", "any", "overlay-transparent", "dark", "open", r"\b(telepon|telpon|telefon|panggilan|ditelpon|dering|halo)\b", r""),
    (25, "habit-heatmap", "any", "full-scene", "dark", "diagram", r"\b(rutin|kebiasaan|streak|konsisten|tiap hari|setiap hari|beruntun|latihan|disiplin)\b", r""),
    (26, "kinetic-index", "any", "full-scene", "light", "card", r"\b(daftar|langkah|ringkasan|pertama|kedua|ketiga|cara|kunci|rantai|suka sama|sportnya)\b", r""),
    (27, "archival-press", "any", "full-scene", "light", "analog", r"\b(arsip|kasus|koran|tertutup|dokumen|penyelidikan|surat|print|diprint|pesan papa)\b", r""),
    (28, "ticket-pass", "any", "full-scene", "dark", "card", r"\b(tiket|boarding|gate|pesawat|helikopter|bandara|berangkat|event|jadwal|konser)\b", r""),
    (29, "kinetic-fork", "any", "overlay-transparent", "dark", "diagram", r"\b(pivot|cabang|risiko|hiking|pilihan berat|antara|opsi|tidak ada pilihan|persimpangan)\b", r""),
    (30, "depth-wash-quote", "any", "overlay-transparent", "dark", "open", r"\b(quote|pesan|tenang|arah|hikmah|passion|hobi|fokus|datang sendiri|orang yang tepat)\b", r""),
    (31, "editorial-collage", "any", "full-scene", "light", "collage", r"\b(dokter|klinik|lamaran|cv|utang|pinjol|komplain|phk|freeze|kuliah|sekolah|pintar|dunia|startup|karir|karier|kantor|pekerjaan|skill|masyarakat|fatwa|resign|lulus)\b", r""),
]


def _pick_palette_name(text: str) -> str:
    try:
        import adaptive_palette
        res = adaptive_palette.pick_palette(text) if hasattr(adaptive_palette, "pick_palette") else None
        if isinstance(res, dict) and res.get("name"):
            return str(res["name"])
    except Exception:
        pass
    low = (text or "").lower()
    if re.search(r"\b(uang|profit|omset|modal|gaji|rupiah|investasi|saham|utang|pinjol|biaya)\b", low):
        return "finansial-editorial"
    if re.search(r"\b(kode|coding|ai|software|server|developer|teknologi|aplikasi|startup)\b", low):
        return "teknologi-sinyal"
    if re.search(r"\b(kriminal|kasus|arsip|korupsi|penyelidikan|pembunuhan|misteri)\b", low):
        return "kriminal-arsip"
    if re.search(r"\b(bola|sepak|gol|balap|f1|olahraga|juara|latihan)\b", low):
        return "olahraga-arena"
    if re.search(r"\b(sedih|emosi|takut|tenang|psikologi|healing|mental|curhat)\b", low):
        return "psikologi-tenang"
    if re.search(r"\b(politik|pemerintah|fatwa|hukum|berita|isu|resmi|undang)\b", low):
        return "politik-pers"
    return "senja-bara"


def build_production_profile(picks: list[dict], text: str) -> dict:
    """Return anti-slop production contract tailored to the selected styles and topic."""
    has_collage = any(p.get("key") == "editorial-collage" for p in picks)
    return {
        "palette": _pick_palette_name(text),
        "fps": 60 if has_collage else 30,
        "matte": {
            "model": "rvm_mobilenetv3_fp32.onnx",
            "input": "1080x1920",
            "downsampleRatio": 0.5,
            "guidedRadius": 5,
            "alphaRamp": [0.22, 0.78],
            "erodePx": 1,
            "decontaminate": True,
            "rimGlow": True,
            "codec": "vp9-yuva420p",
            "bitrate": "10M",
            "cpuUsed": 3,
        } if has_collage else None,
        "assets": {
            "perCollageBeat": "3-6 real cutouts (public photo first -> AI prop cutout if cleaner)",
            "forbidEmptyCard": True,
            "forbidPrimitiveShapes": True,
        },
        "motion": [
            "CameraDrift continuous push/tilt (no frozen hold > 0.8s)",
            "distinct backdrop per speaker beat",
            "3-phase action (anticipation -> impact -> rebound) for props/stamps",
            "whip-slide blur transitions every 1.5-2.5s" if has_collage else "calm pacing matching dialogue turns",
        ],
        "sfx": {
            "maxPer15s": 6,
            "maxDurSec": 0.45,
            "minGapSec": 1.2,
            "maxVol": 0.35,
            "banAsWhip": ["whip_zoom"],
        },
        "qa": "watch and listen to encoded MP4 directly (audio + video), not still strip alone",
    }


def _extract_text(raw_or_path: str) -> str:
    p = Path(raw_or_path)
    if not p.exists():
        return raw_or_path
    txt = p.read_text(encoding="utf-8")
    if p.suffix.lower() == ".json":
        obj = json.loads(txt)
        if isinstance(obj, dict) and "segments" in obj:
            return " ".join(str(s.get("text", "")) for s in obj["segments"])
        if isinstance(obj, list):
            return " ".join(str(x.get("text", x)) if isinstance(x, dict) else str(x) for x in obj)
        return json.dumps(obj, ensure_ascii=False)
    return txt


def recommend(
    text: str,
    speakers: int = 1,
    limit: int = 5,
    used_counts: dict[str, int] | None = None,
) -> list[dict]:
    low = (text or "").lower()
    mode = "multi" if speakers > 1 else "solo"
    used = used_counts or {}
    scored: list[tuple[float, dict]] = []
    for sid, key, smode, layer_mode, surface, form, pat, excl in STYLES:
        hits = len(set(re.findall(pat, low)))
        blocked = bool(excl and re.search(excl, low))
        if blocked and hits <= 1:
            continue
        bonus = 1.0 if (mode == "multi" and smode == "multi") else 0.0
        penalty = used.get(key, 0) * 2.5
        if hits or bonus:
            score = round(hits * 3.0 + bonus - penalty, 2)
            scored.append((score, {
                "id": sid,
                "key": key,
                "speakerMode": smode,
                "layerMode": layer_mode,
                "surface": surface,
                "form": form,
                "hits": hits,
                "score": score,
            }))
    scored.sort(key=lambda x: (-x[0], -x[1]["hits"], x[1]["id"]))
    if not scored:
        defaults = [4, 5, 8] if mode == "multi" else [1, 2, 3]
        return [{
            "id": sid, "key": key, "speakerMode": smode, "layerMode": layer_mode,
            "surface": surface, "form": form, "hits": 0, "score": 0,
        } for sid, key, smode, layer_mode, surface, form, _, _ in STYLES if sid in defaults]
    return [row for _, row in scored[:max(1, limit)]]


def _enforce_card_pacing(picks: list[dict], pool: list[dict]) -> list[dict]:
    """Never stack >2 card-form styles back to back; swap the 3rd with open/diagram/analog."""
    out: list[dict] = []
    streak = 0
    chosen_keys: set[str] = set()
    for p in picks:
        if p.get("form") == "card" and streak >= 2:
            alt = next((c for c in pool if c.get("form") != "card" and c["key"] not in chosen_keys), None)
            if alt:
                out.append(alt)
                chosen_keys.add(alt["key"])
                streak = 0
                continue
        out.append(p)
        chosen_keys.add(p["key"])
        streak = streak + 1 if p.get("form") == "card" else 0
    return out


def recommend_batch(inputs: list[str], speakers: int = 2, per_clip: int = 4) -> dict:
    used: dict[str, int] = {}
    clips: dict[str, list[dict]] = {}
    unique_keys: set[str] = set()
    # Assign distinct KineticIndex structural variants across clips so cards never clone one skeleton.
    variants = ["editorial", "stacked-cards", "offset-poster"]
    v_idx = 0
    for inp in inputs:
        name = Path(inp).stem
        text = _extract_text(inp)
        pool = recommend(text, speakers=speakers, limit=12, used_counts=used)
        picks = _enforce_card_pacing(pool[:max(1, per_clip)], pool)
        # Ensure balanced mix of overlay-transparent & full-scene inside each clip
        if len(picks) >= 3 and all(p["layerMode"] == picks[0]["layerMode"] for p in picks):
            want = "full-scene" if picks[0]["layerMode"] == "overlay-transparent" else "overlay-transparent"
            alt = [p for p in pool if p["layerMode"] == want and p["key"] not in {x["key"] for x in picks}]
            if alt:
                picks[-1] = alt[0]
        for p in picks:
            if p["key"] == "kinetic-index":
                p["variant"] = variants[v_idx % len(variants)]
                v_idx += 1
        clips[name] = picks
        for p in picks:
            used[p["key"]] = used.get(p["key"], 0) + 1
            unique_keys.add(p["key"])
    return {
        "uniqueCount": len(unique_keys),
        "uniqueStyles": sorted(unique_keys),
        "clips": clips,
        "profiles": {
            Path(inp).stem: build_production_profile(clips[Path(inp).stem], _extract_text(inp))
            for inp in inputs
        },
    }


def _self_check() -> None:
    assert len(STYLES) == 31
    assert len({s[1] for s in STYLES}) == 31
    assert all(s[5] in ("card", "open", "diagram", "analog", "collage") for s in STYLES)
    card_count = sum(1 for s in STYLES if s[5] == "card")
    assert card_count <= 8, f"Too many card styles left: {card_count}"
    assert recommend("terbang dari jakarta ke tokyo jarak jauh")[0]["key"] == "atlas-route-map"
    assert recommend("kopi susu 28 ribu ongkir total pengeluaran")[0]["key"] == "thermal-receipt"
    assert recommend("arsip kasus lama dokumen surat diprint")[0]["key"] == "archival-press"
    assert recommend("topik pembuka klarifikasi isu viral", speakers=2)[0]["key"] == "breaking-chyron"
    collage_picks = recommend("dokter klinik lamaran cv skill pekerjaan kantor")
    assert collage_picks[0]["key"] == "editorial-collage", collage_picks
    prof = build_production_profile(collage_picks, "dokter klinik utang pinjol")
    assert prof["fps"] == 60 and prof["matte"]["downsampleRatio"] == 0.5 and prof["palette"] == "finansial-editorial"
    calm_prof = build_production_profile([{"key": "depth-wash-quote"}], "tenang fokus")
    assert calm_prof["fps"] == 30 and calm_prof["matte"] is None
    # Regression: mountain hike context must NOT misroute to market-wave
    hike = [r["key"] for r in recommend("naik gunung ke puncak hiking boker tanpa toilet turun pasir", speakers=2, limit=4)]
    assert "market-wave" not in hike, f"Unexpected market-wave in hike: {hike}"
    # Every transparent overlay must declare overlay-transparent
    mode_map = {k: lm for _, k, _, lm, _, _, _, _ in STYLES}
    for k in ("depth-wash-quote", "mood-waveform", "quiz-poll", "chat-banter", "breaking-chyron", "kinetic-fork"):
        assert mode_map[k] == "overlay-transparent", k
    # Card-pacing guard check
    paced = _enforce_card_pacing(
        [{"key": "a", "form": "card"}, {"key": "b", "form": "card"}, {"key": "c", "form": "card"}],
        [{"key": "x", "form": "open"}],
    )
    assert [r["form"] for r in paced] == ["card", "card", "open"], paced
    # Batch diversification check
    b = recommend_batch([
        "naik helikopter ternyata hiking nangis tidak ada toilet",
        "panik puncak gunung adrenalin jurang",
        "pilih siapa tim a atau tim b tanpa script miskom",
        "formula 1 balap statistik race youtube",
        "surat terakhir ayah di hari nikah fokus passion",
    ], speakers=2, per_clip=4)
    assert b["uniqueCount"] >= 12, f"Low batch diversity: {b}"
    print(f"OK style_router self-check (31 styles, cards={card_count}, batch unique={b['uniqueCount']}, collage profile OK)")


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("inputs", nargs="*", help="Caption JSON / transcript files or raw text")
    ap.add_argument("--speakers", type=int, default=1)
    ap.add_argument("--limit", type=int, default=5)
    ap.add_argument("--batch", action="store_true", help="Diversify across multiple clips together")
    ap.add_argument("--self-check", action="store_true")
    args = ap.parse_args()
    if args.self_check:
        _self_check()
        return
    if not args.inputs:
        ap.error("Provide input(s) or --self-check")
    if args.batch:
        print(json.dumps(recommend_batch(args.inputs, speakers=args.speakers, per_clip=args.limit), indent=2, ensure_ascii=False))
        return
    raw = _extract_text(args.inputs[0])
    picks = recommend(raw, speakers=args.speakers, limit=args.limit)
    print(json.dumps({"styles": picks, "productionProfile": build_production_profile(picks, raw)}, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
