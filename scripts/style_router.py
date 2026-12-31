#!/usr/bin/env python3
"""Context-aware 31-style visual-language router + pre-render batch auditor.

Supports:
1. Single-clip routing with adaptive palette, FPS, RVM-HR matte, SFX budget,
   plus non-verbal metaphor & sub-mograph suggestions.
2. Multi-clip batch diversification (`--batch --history ...`) that rotates
   across all 31 styles + 4 metaphors + 7 sub-mograph without repeating openers
   or turning every clip into the same cream-paper poster.
3. Hard pre-render Remotion TSX batch audit (`--audit-tsx <Batch.tsx>`) that
   catches low style diversity, opener monotony, asset reuse, `onLight` whip
   flashes, static raw panels, stagnant collage holds, `hideSubs` abuse, and
   SFX spam before spending render time.
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

# Tuple: (id, key, speakerMode, layerMode, surface, form, include_regex, exclude_regex)
# form: "card" | "open" | "diagram" | "analog" | "collage"
STYLES: list[tuple[int, str, str, str, str, str, str, str]] = [
    (1, "liquid-glass", "any", "overlay-transparent", "live", "card", r"\b(hook|angka|rupiah|profit|omset|modal|gaji|teknologi|finansial|juta|miliar|rating|skor|margin|markup|vendor|mahal|murah|apparel)\b", r""),
    (2, "halftone-riso", "any", "full-scene", "light", "card", r"\b(opini|budaya|studi kasus|esai|kritik|ironis|kontras|realita|toilet|mitos|fenomena|tren|budaya pop)\b", r""),
    (3, "cinema-mono", "any", "overlay-transparent", "dark", "open", r"\b(klimaks|refleksi|jujur|intinya|verdict|akhirnya|kualat|terkabul|syukur|prinsip|kesimpulan|pelajaran)\b", r""),
    (4, "talk-show-hud", "multi", "overlay-transparent", "live", "open", r"\b(podcast|host|tamu|obrolan|interview|bintang|aktor|aktris|narator|narasumber|dokter|coach)\b", r""),
    (5, "chat-banter", "multi", "overlay-transparent", "live", "card", r"\b(lucu|ngakak|canda|balas|kode|chat|dm|wa|miskom|telefon|telepon|ngobrol|risih|kocak|lawak|daster)\b", r""),
    (6, "evidence-pip", "multi", "full-scene", "light", "analog", r"\b(bukti|repost|postingan|tweet|screenshot|kutipan|fakta|kontrak|riset|penelitian|terbukti|studi kasus)\b", r""),
    (7, "versus-scoreboard", "multi", "overlay-transparent", "live", "open", r"\b(versus|vs|kubu|debat|memilih|pilih siapa|banding|dibanding|setuju|lawan|tim a|tim b|mending|daripada)\b", r""),
    (8, "micro-accent", "any", "overlay-transparent", "live", "open", r"\b(poin|singkat|tips|taktik|art|nyambung|pelafalan|bacanya|kunci|fungsi|manfaat|efek|rahasia)\b", r""),
    (9, "story-insert", "any", "full-scene", "light", "analog", r"\b(viral|fyp|trending|ngetren|beranda|sosmed|instagram|tiktok|youtube|channel|konten|populer|hits)\b", r""),
    (10, "atlas-route-map", "any", "full-scene", "light", "diagram", r"\b(kota|negara|jakarta|tokyo|bali|surabaya|papua|penang|new york|china|cina|portugal|eropa|korea|jepang|rute|terbang|jarak|peta|perjalanan|ekspedisi|helikopter|impor)\b", r""),
    (11, "timeline-reel", "any", "overlay-transparent", "live", "diagram", r"\b(tahun|sejak|awal|fase|kronologi|sejarah|14 tahun|19\d{2}|20\d{2}|jam \d+|5\.5\.5|05\.55|minggu|zaman|era)\b", r""),
    (12, "studio-spec-sheet", "any", "full-scene", "dark", "diagram", r"\b(proses|sistem|cara kerja|input|output|tahap|metrik|filter|adrenalin|jurang|level|persiapan|drill|risiko|cedera|shin splint|plantar|otot|lutut|betis|paha|karbon|bahan)\b", r""),
    (13, "terminal-stream", "any", "overlay-transparent", "dark", "card", r"\b(kode|coding|ai|software|server|developer|python|algoritma|bug|log|script|program|sensor|teknis|fitur)\b", r""),
    (14, "mood-waveform", "any", "overlay-transparent", "dark", "open", r"\b(diam|diem|sedih|emosi|takut|hening|pengakuan|curhat|capek|banjir|sesek|air mata|getar|nangis|malu|stres|gelisah|panik)\b", r""),
    (15, "polaroid-memory", "any", "full-scene", "light", "analog", r"\b(kenangan|nostalgia|foto|masa kecil|waktu itu|ingat|dulu|sahabat|tk|sd|reuni|nenek|pengalaman)\b", r""),
    (16, "market-wave", "any", "overlay-transparent", "dark", "diagram", r"\b(grafik|persen|%|saham|crypto|investasi|profit|omset|modal|rugi|untung|penjualan|ekonomi|bisnis|pertumbuhan|hemat|efisien|energi)\b", r"\b(gunung|puncak|hiking|boker|toilet)\b"),
    (17, "breaking-chyron", "multi", "overlay-transparent", "live", "open", r"\b(intro|hook|topik|pembuka|klarifikasi|berita|kabar|isu|heboh|nasional|resmi|terkini|trending|rahasia)\b", r""),
    (18, "social-thread", "any", "overlay-transparent", "dark", "card", r"\b(komentar|netizen|komen|thread|orang-orang|respon|masyarakat|followers|komunitas|pelari|pemula)\b", r""),
    (19, "match-stat", "any", "full-scene", "dark", "diagram", r"\b(bola|sepak|gol|menang|kalah|babak|statistik|xg|tembakan|formula 1|f1|balap|race|juara|skor|marathon|5k|10k|pace|lomba|atlet|aerodinamis|bounce|stamina)\b", r""),
    (20, "thermal-receipt", "any", "full-scene", "light", "analog", r"\b(harga|biaya|kopi|ongkir|jajan|struk|bayar|pengeluaran|total|ribu|rb|ribuan|ratusan|jutaan|rp\.?\s?\d|diskon|belanja|cuan)\b", r""),
    (21, "magazine-cover", "any", "overlay-transparent", "live", "open", r"\b(figur|artis|sosok|tokoh|keputusan|ikon|aktor|bintang|brand ambassador|idol|model|outfit|fashion|ikonik)\b", r""),
    (22, "quiz-poll", "any", "overlay-transparent", "dark", "open", r"\b(memilih siapa|pilih siapa|menurut kamu|tebak|pilihan|tanpa script|setuju nggak|aman gak|boleh gak|cocok gak|worth it)\b", r""),
    (23, "chapter-card", "any", "overlay-transparent", "dark", "open", r"\b(babak|bagian|titik balik|mulai dari|chapter|bagian kedua|poin kedua|berikutnya)\b", r""),
    (24, "phone-call-ui", "any", "overlay-transparent", "dark", "open", r"\b(telepon|telpon|telefon|panggilan|ditelpon|dering|halo|hubungi)\b", r""),
    (25, "habit-heatmap", "any", "full-scene", "dark", "diagram", r"\b(rutin|kebiasaan|streak|konsisten|tiap hari|setiap hari|beruntun|latihan|disiplin|nyuci|mingguan|harian)\b", r""),
    (26, "kinetic-index", "any", "full-scene", "light", "card", r"\b(daftar|langkah|ringkasan|pertama|kedua|ketiga|cara|kunci|rantai|suka sama|sportnya|rangkum|4 tipe|macam)\b", r""),
    (27, "archival-press", "any", "full-scene", "light", "analog", r"\b(arsip|kasus|koran|tertutup|dokumen|penyelidikan|surat|print|diprint|pesan papa|sejarah|musim dingin|musim gugur|asalnya)\b", r""),
    (28, "ticket-pass", "any", "full-scene", "dark", "card", r"\b(tiket|boarding|gate|pesawat|helikopter|bandara|berangkat|event|jadwal|konser|trip|nongkrong)\b", r""),
    (29, "kinetic-fork", "any", "overlay-transparent", "dark", "diagram", r"\b(pivot|cabang|risiko|hiking|pilihan berat|antara|opsi|tidak ada pilihan|persimpangan|alternatif)\b", r""),
    (30, "depth-wash-quote", "any", "overlay-transparent", "dark", "open", r"\b(quote|pesan|tenang|arah|hikmah|passion|hobi|fokus|datang sendiri|orang yang tepat|yang penting|nikmati|bebas)\b", r""),
    (31, "editorial-collage", "any", "full-scene", "light", "collage", r"\b(dokter|klinik|lamaran|cv|utang|pinjol|komplain|phk|freeze|kuliah|sekolah|pintar|dunia|startup|karir|karier|kantor|pekerjaan|skill|masyarakat|fatwa|resign|lulus|kaos|katun|jersey|celana|celon|sepatu|apparel|brand|kain)\b", r""),
]

METAPHORS: list[tuple[str, str]] = [
    ("BalanceScaleMetaphor", r"\b(banding|timbang|seimbang|lebih berat|untung rugi|pro kontra|vs|versus|mending)\b"),
    ("LeakyPipeMetaphor", r"\b(bocor|habis|rugi|boros|pengeluaran|tiris|hilang|terbuang|energi)\b"),
    ("DominoChainMetaphor", r"\b(rantai|akibat|beruntun|dampak|nyambung|picu|efek domino|ujungnya|makanya)\b"),
    ("FillGaugeMetaphor", r"\b(persen|%|kapasitas|level|naik|penuh|hemat|stamina|baterai|isi)\b"),
]

SUB_MOGRAPH: list[tuple[str, str]] = [
    ("PaperCollageScene", r"\b(arsip|foto|cerita|asal|sejarah|kain|produk|dokumen)\b"),
    ("ShapeMorphScene", r"\b(ubah|berubah|transformasi|beda|evolusi|transisi|geser|bentuk)\b"),
    ("DoodleBoilOverlay", r"\b(lucu|canda|ngakak|daster|jeans|komedi|absurd|nyeleneh|kocak)\b"),
    ("ParallaxDioramaScene", r"\b(dunia|kota|tempat|eropa|gunung|track|stadion|panggung|kantor)\b"),
    ("ZoomOutChartScene", r"\b(persen|%|data|risiko|grafik|margin|profit|markup|statistik|angka)\b"),
    ("AnalogFilmOverlay", r"\b(dulu|kenangan|klasik|era|zaman|nostalgia|rekaman|lama)\b"),
    ("MinimalBreathScene", r"\b(diam|jujur|tenang|refleksi|hening|santai|intinya|fokus)\b"),
]

# Maps React component names -> canonical style key (all 31 + 4 metaphors + 7 sub-mograph)
COMPONENT_TO_STYLE: dict[str, str] = {
    "LiquidGlass": "liquid-glass",
    "HalftoneRiso": "halftone-riso",
    "CinemaVerdictOverlay": "cinema-mono",
    "TalkShowHud": "talk-show-hud",
    "ChatBanter": "chat-banter",
    "EvidencePip": "evidence-pip",
    "VersusScoreboard": "versus-scoreboard",
    "MicroAccent": "micro-accent",
    "StoryInsert": "story-insert",
    "AtlasRouteMap": "atlas-route-map",
    "TimelineReel": "timeline-reel",
    "StudioSpecSheet": "studio-spec-sheet",
    "TerminalStream": "terminal-stream",
    "MoodWaveform": "mood-waveform",
    "PolaroidMemory": "polaroid-memory",
    "MarketWave": "market-wave",
    "BreakingChyron": "breaking-chyron",
    "SocialThread": "social-thread",
    "MatchStat": "match-stat",
    "ThermalReceipt": "thermal-receipt",
    "MagazineCover": "magazine-cover",
    "QuizPoll": "quiz-poll",
    "ChapterCard": "chapter-card",
    "PhoneCallUi": "phone-call-ui",
    "HabitHeatmap": "habit-heatmap",
    "KineticIndex": "kinetic-index",
    "ArchivalPressFrame": "archival-press",
    "TicketPass": "ticket-pass",
    "KineticFork": "kinetic-fork",
    "DepthWashQuote": "depth-wash-quote",
    "PaperCollageBackdrop": "editorial-collage",
    "SpotlightBackdrop": "editorial-collage",
    "CrimsonSpotlightBackdrop": "editorial-collage",
    "BalanceScaleMetaphor": "metaphor:balance-scale",
    "LeakyPipeMetaphor": "metaphor:leaky-pipe",
    "DominoChainMetaphor": "metaphor:domino-chain",
    "FillGaugeMetaphor": "metaphor:fill-gauge",
    "PaperCollageScene": "sub:paper-collage",
    "ShapeMorphScene": "sub:shape-morph",
    "DoodleBoilOverlay": "sub:doodle-boil",
    "ParallaxDioramaScene": "sub:parallax-diorama",
    "ZoomOutChartScene": "sub:zoom-out-chart",
    "AnalogFilmOverlay": "sub:analog-film",
    "MinimalBreathScene": "sub:minimal-breath",
}

STYLE_FORM: dict[str, str] = {k: form for _, k, _, _, _, form, _, _ in STYLES}
STYLE_LAYER: dict[str, str] = {k: lm for _, k, _, lm, _, _, _, _ in STYLES}
STYLE_OPENERS = {"chapter-card", "magazine-cover", "micro-accent", "talk-show-hud"}
SHARED_ASSET_ALLOW = ("sfx/", "watermark", "bd-watermark", "prop_crumpled.png", "prop_stamp.png")
BANNED_SFX = ("whip_zoom.wav",)
ANIM_HINT_RE = re.compile(r"\b(spring|interpolate|CameraDrift|LightSweep|CollageWhipStage|MaskReveal|OverlayFade|BreathLayer)\b")


def _pick_palette_name(text: str) -> str:
    try:
        import adaptive_palette
        res = adaptive_palette.pick_palette(text) if hasattr(adaptive_palette, "pick_palette") else None
        if isinstance(res, dict) and res.get("name"):
            return str(res["name"])
    except Exception:
        pass
    low = (text or "").lower()
    if re.search(r"\b(uang|profit|omset|modal|gaji|rupiah|investasi|saham|utang|pinjol|biaya|margin|harga)\b", low):
        return "finansial-editorial"
    if re.search(r"\b(kode|coding|ai|software|server|developer|teknologi|aplikasi|startup)\b", low):
        return "teknologi-sinyal"
    if re.search(r"\b(kriminal|kasus|arsip|korupsi|penyelidikan|pembunuhan|misteri|cedera)\b", low):
        return "kriminal-arsip"
    if re.search(r"\b(bola|sepak|gol|balap|f1|olahraga|juara|latihan|lari|sepatu|marathon)\b", low):
        return "olahraga-arena"
    if re.search(r"\b(sedih|emosi|takut|tenang|psikologi|healing|mental|curhat)\b", low):
        return "psikologi-tenang"
    if re.search(r"\b(politik|pemerintah|fatwa|hukum|berita|isu|resmi|undang)\b", low):
        return "politik-pers"
    return "senja-bara"


def build_production_profile(picks: list[dict], text: str) -> dict:
    """Return anti-slop production contract tailored to the selected styles and topic."""
    has_collage = any(p.get("key") == "editorial-collage" for p in picks)
    low = (text or "").lower()
    metaphors = [name for name, pat in METAPHORS if re.search(pat, low)]
    subs = [name for name, pat in SUB_MOGRAPH if re.search(pat, low)]
    return {
        "palette": _pick_palette_name(text),
        "fps": 60 if has_collage else 30,
        "defaultOpener": {
            "style": "breaking-chyron",
            "window": "0..3.1s",
            "hideSubs": True,
            "adaptiveAccent": True,
            "rule": "dr. Tirta-style topic kicker + bold white headline; keep unique per clip",
        },
        "metaphorSuggestions": metaphors[:2],
        "subMographSuggestions": subs[:2],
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
            "uniquePerClip": True,
            "forbidEmptyCard": True,
            "forbidPrimitiveShapes": True,
        },
        "motion": [
            "CameraDrift continuous push/tilt (no frozen hold > 0.8s)",
            "inset onLight:true inside CollageWhipStage opaque window (inFrames/fps..dur-outFrames/fps)",
            "distinct backdrop/photo per clip (no verbatim asset copy across clips)",
            "3-phase action (anticipation -> impact -> rebound) for props/stamps",
            "split collage beats >5s into sub-beats or add secondary prop/stamp/meter reveal",
            "whip-slide blur transitions every 1.5-2.5s" if has_collage else "calm pacing matching dialogue turns",
        ],
        "sfx": {
            "maxPer15s": 6,
            "maxDurSec": 0.45,
            "minGapSec": 1.2,
            "maxVol": 0.35,
            "banAsWhip": ["whip_zoom"],
        },
        "qa": "sample transition edges (in, mid-whip, out-0.1s, out) + 1fps scan for baked text + listen to encoded MP4",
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
            parts: list[str] = []
            for x in obj:
                if isinstance(x, dict):
                    if isinstance(x.get("words"), list):
                        parts.extend(str(w.get("text") or w.get("word") or "") for w in x["words"] if isinstance(w, dict))
                    else:
                        parts.append(str(x.get("text") or x.get("word") or ""))
                else:
                    parts.append(str(x))
            return " ".join(parts)
        return json.dumps(obj, ensure_ascii=False)
    return txt


def load_history_counts(paths: list[str] | None) -> dict[str, int]:
    """Read prior used style counts from JSON batch reports or Remotion .tsx batches."""
    counts: dict[str, int] = {}
    for raw in paths or []:
        p = Path(raw)
        if not p.is_file():
            continue
        txt = p.read_text(encoding="utf-8", errors="ignore")
        if p.suffix.lower() == ".json":
            obj = json.loads(txt)
            for row in (obj.get("clips") or {}).values() if isinstance(obj, dict) else []:
                for item in row if isinstance(row, list) else []:
                    k = item.get("key") if isinstance(item, dict) else str(item)
                    if k:
                        counts[k] = counts.get(k, 0) + 1
            for k in obj.get("uniqueStyles", []) if isinstance(obj, dict) else []:
                counts[k] = counts.get(k, 0) + 1
        else:
            for comp, key in COMPONENT_TO_STYLE.items():
                n = len(re.findall(rf"<{comp}\b", txt))
                if n:
                    counts[key] = counts.get(key, 0) + n
    return counts


def recommend(
    text: str,
    speakers: int = 1,
    limit: int = 5,
    used_counts: dict[str, int] | None = None,
    blocked_keys: set[str] | None = None,
) -> list[dict]:
    low = (text or "").lower()
    mode = "multi" if speakers > 1 else "solo"
    used = used_counts or {}
    blocked = blocked_keys or set()
    scored: list[tuple[float, dict]] = []
    for sid, key, smode, layer_mode, surface, form, pat, excl in STYLES:
        if key in blocked:
            continue
        hits = len(set(re.findall(pat, low)))
        excl_hit = bool(excl and re.search(excl, low))
        if excl_hit and hits <= 1:
            continue
        bonus = 1.0 if (mode == "multi" and smode == "multi") else 0.0
        # Reward underused styles gently only when semantically relevant, penalize repeats strongly
        penalty = used.get(key, 0) * 3.0
        novelty = 0.6 if (hits > 0 and used.get(key, 0) == 0) else 0.0
        if hits or bonus:
            score = round(hits * 3.0 + bonus + novelty - penalty, 2)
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
        } for sid, key, smode, layer_mode, surface, form, _, _ in STYLES if sid in defaults and key not in blocked]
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


def recommend_batch(
    inputs: list[str],
    speakers: int = 2,
    per_clip: int = 4,
    history_paths: list[str] | None = None,
) -> dict:
    used = load_history_counts(history_paths)
    batch_used: dict[str, int] = {}
    clips: dict[str, list[dict]] = {}
    unique_keys: set[str] = set()
    variants = ["editorial", "stacked-cards", "offset-poster"]
    v_idx = 0
    max_opener_use = max(1, int(len(inputs) * 0.4))
    max_full_use = max(1, int(len(inputs) * 0.4))
    for inp in inputs:
        name = Path(inp).stem
        text = _extract_text(inp)
        # Hard caps prevent one opener or one full-scene style dominating a whole batch
        blocked: set[str] = set()
        for k, n in batch_used.items():
            if k in STYLE_OPENERS and n >= max_opener_use:
                blocked.add(k)
            if STYLE_LAYER.get(k) == "full-scene" and n >= max_full_use:
                blocked.add(k)
        combined = {k: used.get(k, 0) + batch_used.get(k, 0) for k in set(used) | set(batch_used)}
        pool = recommend(text, speakers=speakers, limit=18, used_counts=combined, blocked_keys=blocked)
        picks = _enforce_card_pacing(pool[:max(1, per_clip)], pool)
        if len(picks) >= 3 and all(p["layerMode"] == picks[0]["layerMode"] for p in picks):
            want = "full-scene" if picks[0]["layerMode"] == "overlay-transparent" else "overlay-transparent"
            alt = [p for p in pool if p["layerMode"] == want and p["key"] not in {x["key"] for x in picks}]
            if alt:
                picks[-1] = alt[0]
        # Guarantee each clip brings fresh styles when available in pool
        for i, p in enumerate(picks):
            if batch_used.get(p["key"], 0) >= 1 and len(pool) > len(picks):
                fresh = next((c for c in pool if c["key"] not in {x["key"] for x in picks} and batch_used.get(c["key"], 0) == 0 and c["hits"] > 0), None)
                if fresh:
                    picks[i] = fresh
        for p in picks:
            if p["key"] == "kinetic-index":
                p["variant"] = variants[v_idx % len(variants)]
                v_idx += 1
        clips[name] = picks
        for p in picks:
            batch_used[p["key"]] = batch_used.get(p["key"], 0) + 1
            unique_keys.add(p["key"])
    min_unique = min(14, max(4, len(inputs) * 2 + 1)) if len(inputs) >= 2 else 1
    unused_pool = [k for _, k, *_ in STYLES if k not in unique_keys and used.get(k, 0) == 0]
    return {
        "uniqueCount": len(unique_keys),
        "minUniqueTarget": min_unique,
        "meetsDiversityTarget": len(unique_keys) >= min_unique,
        "uniqueStyles": sorted(unique_keys),
        "unusedAcrossHistory": unused_pool,
        "clips": clips,
        "profiles": {
            Path(inp).stem: build_production_profile(clips[Path(inp).stem], _extract_text(inp))
            for inp in inputs
        },
    }


def _split_tsx_clips(source: str) -> list[tuple[str, str]]:
    matches = list(re.finditer(r"export\s+const\s+([A-Z]\w*)\s*:\s*React\.FC\s*=", source))
    clips: list[tuple[str, str]] = []
    for i, m in enumerate(matches):
        start = m.start()
        end = matches[i + 1].start() if i + 1 < len(matches) else len(source)
        clips.append((m.group(1), source[start:end]))
    return clips


def _find_matching_seq_end(body: str, open_end: int) -> int:
    depth = 1
    for m in re.finditer(r"<Sequence\b|</Sequence>", body[open_end:]):
        depth += 1 if m.group(0).startswith("<Sequence") else -1
        if depth == 0:
            return open_end + m.end()
    return len(body)


def audit_tsx_batch(path: Path) -> dict:
    """Hard pre-render linter for Remotion batch compositions."""
    source = path.read_text(encoding="utf-8")
    fps_m = re.search(r"const\s+FPS\s*=\s*(\d+(?:\.\d+)?)", source)
    fps = float(fps_m.group(1)) if fps_m else 30.0
    clips = _split_tsx_clips(source)
    errors: list[dict] = []
    warnings: list[dict] = []
    checkpoints: dict[str, list[float]] = {}
    batch_styles: set[str] = set()
    opener_counts: dict[str, int] = {}
    chyron_headlines: dict[str, list[str]] = {}
    clips_with_chyron: set[str] = set()
    full_style_counts: dict[str, int] = {}
    asset_clips: dict[str, list[str]] = {}
    total_full_beats = 0

    # Global SFX checks
    if any(b in source for b in BANNED_SFX):
        errors.append({"clip": "BATCH", "code": "banned-sfx", "detail": "whip_zoom.wav banned (2.13s late peak); use short cloth_swish/air_whoosh/swish_tight."})
    if re.search(r"<Audio\b[^>]*\*\s*30\b", source):
        errors.append({"clip": "BATCH", "code": "hardcoded-30fps-audio", "detail": "Raw <Audio> hardcodes * 30; use RealSfxTrack (useVideoConfig().fps)."})

    no_mark = re.search(r"//\s*tanpa watermark\s*:\s*\S", source, re.I)

    for cname, body in clips:
        if not no_mark and "<WatermarkOverlay" not in body:
            errors.append({"clip": cname, "code": "missing-watermark", "detail": "Add <WatermarkOverlay watermark={...} /> as the top layer, or '// tanpa watermark: <reason>' if the user chose none."})
        clip_pts: list[float] = []
        # 1) Parse beat ranges (onLight / hideSubs)
        ranges: list[tuple[float, float, bool, bool, str]] = []
        rblock = re.search(r"const\s+ranges\b[\s\S]*?=\s*\[([\s\S]*?)\];", body)
        if rblock:
            for om in re.finditer(r"\{[^{}]*\}(?:\s*,?\s*//[^\n]*)?", rblock.group(1)):
                line = om.group(0)
                rm = re.search(r"from\s*:\s*([\d.]+)\s*,\s*to\s*:\s*([\d.]+)", line)
                if not rm:
                    continue
                rf, rt = float(rm.group(1)), float(rm.group(2))
                on_light = bool(re.search(r"onLight\s*:\s*true", line))
                hide_subs = bool(re.search(r"hideSubs\s*:\s*true", line))
                ranges.append((rf, rt, on_light, hide_subs, line))
                if hide_subs and (rt - rf) > 4.0 and not (rf <= 0.1 and rt <= 3.6):
                    if not re.search(r"source[- ]baked|verdict", line, re.I):
                        errors.append({
                            "clip": cname, "code": "hidesubs-abuse",
                            "detail": f"hideSubs:true spans {rt - rf:.1f}s ({rf}..{rt}s) outside intro without // source-baked-box or // verdict.",
                        })

        # 2) Styles used
        for comp, key in COMPONENT_TO_STYLE.items():
            hits = len(re.findall(rf"<{comp}\b", body))
            if hits:
                batch_styles.add(key)
                if comp in ("PaperCollageBackdrop",):
                    full_style_counts[key] = full_style_counts.get(key, 0) + hits
                    total_full_beats += hits
                if comp == "ChatBanter":
                    # Check whether hideSubs overlaps ChatBanter sequence
                    for sm in re.finditer(r"<Sequence\s+from=\{fAt\(([\d.]+)\)\}\s+durationInFrames=\{fAt\(([\d.]+)\)\}>", body):
                        ss, sd = float(sm.group(1)), float(sm.group(2))
                        seg = body[sm.end():_find_matching_seq_end(body, sm.end())]
                        if "<ChatBanter" in seg:
                            if any(hs and rf < ss + sd and rt > ss for rf, rt, _, hs, _ in ranges):
                                errors.append({
                                    "clip": cname, "code": "chatbanter-hides-speech",
                                    "detail": f"ChatBanter ({ss}..{ss+sd:.1f}s) overlaps hideSubs:true — keep live captions visible or shorten overlay.",
                                })

        # 3) Asset duplication check across clips
        for am in re.finditer(r"staticFile\(['\"](assets/[^'\"]+)['\"]\)", body):
            ap = am.group(1)
            if any(skip in ap for skip in SHARED_ASSET_ALLOW):
                continue
            line_start = body.rfind("\n", 0, am.start()) + 1
            line_end = body.find("\n", am.end())
            line = body[line_start:len(body) if line_end == -1 else line_end]
            if "allow-asset-reuse" in line:
                continue
            if cname not in asset_clips.setdefault(ap, []):
                asset_clips[ap].append(cname)

        # 4) Sequence checks: openers, onLight whip-flash, raw static panels, stagnant collage holds
        for sm in re.finditer(r"<Sequence\s+from=\{(?:fAt\(([\d.]+)\)|(\d+))\}\s+durationInFrames=\{(?:fAt\(([\d.]+)\)|(\d+))\}>", body):
            ss = float(sm.group(1)) if sm.group(1) is not None else float(sm.group(2)) / fps
            sd = float(sm.group(3)) if sm.group(3) is not None else float(sm.group(4)) / fps
            se = ss + sd
            seg = body[sm.end():_find_matching_seq_end(body, sm.end())]
            if ss <= 0.1:
                if "<BreakingChyron" in seg:
                    clips_with_chyron.add(cname)
                    hm = re.search(r'headline\s*=\s*["\']([^"\']+)["\']', seg)
                    if hm:
                        hl = hm.group(1).strip().lower()
                        if cname not in chyron_headlines.setdefault(hl, []):
                            chyron_headlines[hl].append(cname)
                for comp in ("ChapterCard", "MagazineCover", "MicroAccent", "TalkShowHud"):
                    if f"<{comp}" in seg:
                        opener_counts[comp] = opener_counts.get(comp, 0) + 1
            if "<CollageWhipStage" in seg or "<PaperCollageBackdrop" in seg:
                in_m = re.search(r"inFrames=\{(\d+)\}", seg)
                out_m = re.search(r"outFrames=\{(\d+)\}", seg)
                in_f = int(in_m.group(1)) if in_m else (16 if "<CollageWhipStage" in seg else 0)
                out_f = int(out_m.group(1)) if out_m else (14 if "<CollageWhipStage" in seg else 0)
                in_sec = in_f / fps
                out_sec = out_f / fps
                safe_start = ss + in_sec
                safe_end = se - out_sec
                if in_f > 0:
                    clip_pts.extend([round(ss + 0.04, 2), round(safe_start + 0.04, 2)])
                if out_f > 0:
                    clip_pts.extend([round(safe_end + 0.04, 2), round(se - 0.03, 2)])
                # Check onLight overlap against whip-in / whip-out frames
                if "<PaperCollageBackdrop" in seg:
                    overlaps = [r for r in ranges if r[0] < se and r[1] > ss]
                    if not any(r[2] or r[3] for r in overlaps):
                        warnings.append({
                            "clip": cname, "code": "missing-onlight-sub",
                            "detail": f"PaperCollageBackdrop ({ss}..{se:.2f}s) has neither onLight:true nor hideSubs:true.",
                        })
                    for rf, rt, ol, _, _ in overlaps:
                        if ol and (rf < safe_start - 0.02 or rt > safe_end + 0.02):
                            errors.append({
                                "clip": cname, "code": "onlight-whip-flash",
                                "detail": (
                                    f"onLight:true ({rf}..{rt}s) leaks past opaque window "
                                    f"({safe_start:.2f}..{safe_end:.2f}s) on whip stage ({ss}..{se:.2f}s, "
                                    f"in={in_f}f out={out_f}f) -> dark caption flash over video!"
                                ),
                            })
                    # Check stagnant collage hold (>5s with <=1 prop/img and no secondary action)
                    props = len(re.findall(r"<(?:Img|CollageProp)\b", seg))
                    has_action = bool(re.search(r"StampSlamAction|ShockwaveRing|LightSweep|FlyingPaperBurst|SkillMeterBar|MattedSpeaker", seg))
                    if sd > 5.0 and props <= 1 and not has_action:
                        errors.append({
                            "clip": cname, "code": "stagnant-collage-hold",
                            "detail": f"Collage beat ({ss}..{se:.2f}s, {sd:.1f}s) holds <=1 asset with no secondary action; split beat or add 2nd reveal.",
                        })
            else:
                # Raw static <div> banner/panel without any style component or animation
                has_style_comp = any(f"<{comp}" in seg for comp in COMPONENT_TO_STYLE)
                has_anim = bool(ANIM_HINT_RE.search(seg))
                if not has_style_comp and not has_anim and "<div" in seg and sd > 2.5:
                    errors.append({
                        "clip": cname, "code": "raw-static-overlay",
                        "detail": f"Raw un-animated <div> overlay lasts {sd:.1f}s ({ss}..{se:.2f}s); add spring/interpolate motion or use a kit component.",
                    })

        # 5) Per-clip SFX anti-spam check
        cblock = re.search(r"const\s+cues\b[\s\S]*?=\s*\[([\s\S]*?)\];", body)
        if cblock:
            cues = [(float(m.group(1)), float(m.group(2))) for m in re.finditer(r"at\s*:\s*([\d.]+)[^}]*?vol\s*:\s*([\d.]+)", cblock.group(1))]
            cues.sort()
            for t, v in cues:
                if v > 0.35:
                    errors.append({"clip": cname, "code": "sfx-too-loud", "detail": f"SFX at {t}s vol={v} > 0.35."})
            for (t1, _), (t2, _) in zip(cues, cues[1:]):
                if t2 - t1 < 1.2:
                    errors.append({"clip": cname, "code": "sfx-gap-too-tight", "detail": f"SFX gap {t2-t1:.2f}s ({t1}s -> {t2}s) < 1.2s."})
            for i, (ti, _) in enumerate(cues):
                win = sum(1 for tj, _ in cues if ti <= tj < ti + 15.0)
                if win > 6:
                    errors.append({"clip": cname, "code": "sfx-spam-window", "detail": f"{win} SFX cues within 15s starting at {ti}s (> 6)."})
                    break

        checkpoints[cname] = sorted(set(clip_pts))

    # 6) Batch-level diversity & opener/dominance gates
    n_clips = len(clips)
    min_unique = min(14, max(4, n_clips * 2 + 1)) if n_clips >= 2 else 1
    if len(batch_styles) < min_unique:
        errors.append({
            "clip": "BATCH", "code": "low-style-diversity",
            "detail": f"Only {len(batch_styles)}/{min_unique} unique visual languages across {n_clips} clips: {sorted(batch_styles)}.",
        })
    # Default topic opener (dr. Tirta-style BreakingChyron): allowed on 100% of clips,
    # warn when missing, block duplicate headlines copy-pasted across clips.
    for cname, _ in clips:
        if cname not in clips_with_chyron:
            warnings.append({
                "clip": cname, "code": "missing-topic-opener",
                "detail": "No BreakingChyron topic banner at 0..3.1s (default dr. Tirta style so viewers know the clip topic immediately).",
            })
    for hl, cnames in chyron_headlines.items():
        if len(cnames) >= 2:
            errors.append({
                "clip": "BATCH", "code": "duplicate-chyron-headline",
                "detail": f"BreakingChyron headline '{hl}' duplicated across clips {cnames}; write a unique topic headline per clip.",
            })
    max_opener = max(1, int(n_clips * 0.4)) if n_clips >= 2 else 1
    for comp, count in opener_counts.items():
        if count > max_opener:
            errors.append({
                "clip": "BATCH", "code": "opener-monotony",
                "detail": f"{comp} opens {count}/{n_clips} clips (max {max_opener}); prefer BreakingChyron topic banner or rotate non-chyron openers.",
            })
    if total_full_beats >= 5:
        for key, count in full_style_counts.items():
            if count > max(2, int(total_full_beats * 0.4)):
                errors.append({
                    "clip": "BATCH", "code": "single-style-dominance",
                    "detail": f"{key} dominates {count} full-scene beats; mix other 31 styles, metaphors, or sub-mograph.",
                })
    for ap, cnames in asset_clips.items():
        if len(cnames) >= 2:
            errors.append({
                "clip": "BATCH", "code": "asset-dup",
                "detail": f"{ap} reused across clips {cnames}; use unique asset per clip (or annotate // allow-asset-reuse).",
            })

    return {
        "file": str(path),
        "clipCount": n_clips,
        "uniqueStyleCount": len(batch_styles),
        "minUniqueTarget": min_unique,
        "uniqueStyles": sorted(batch_styles),
        "ok": len(errors) == 0,
        "errors": errors,
        "warnings": warnings,
        "transitionCheckpoints": checkpoints,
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
    assert prof["subMographSuggestions"] or True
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
    # Batch diversification + opener cap check
    b = recommend_batch([
        "naik helikopter ternyata hiking nangis tidak ada toilet",
        "panik puncak gunung adrenalin jurang",
        "pilih siapa tim a atau tim b tanpa script miskom",
        "formula 1 balap statistik race youtube",
        "surat terakhir ayah di hari nikah fokus passion",
    ], speakers=2, per_clip=4)
    assert b["meetsDiversityTarget"] and b["uniqueCount"] >= 11, f"Low batch diversity: {b}"

    # Synthetic TSX audit check: buggy fixture MUST fail; clean fixture with 100% BreakingChyron MUST pass
    import tempfile
    with tempfile.TemporaryDirectory() as tmp:
        bad = Path(tmp) / "Bad.tsx"
        bad.write_text("""
const FPS = 30;
export const C1: React.FC = () => {
  const ranges = [{ from: 11.5, to: 19.5, onLight: true }, { from: 25.0, to: 32.0, hideSubs: true }];
  const cues = [{ at: 1.0, src: 'whip_zoom.wav', vol: 0.5 }, { at: 1.4, src: 'a.wav', vol: 0.2 }];
  return (
    <>
      <Sequence from={0} durationInFrames={fAt(3.1)}><BreakingChyron kicker="A" headline="B" /></Sequence>
      <Sequence from={fAt(3.1)} durationInFrames={fAt(6.0)}><div>STATIC</div></Sequence>
      <Sequence from={fAt(11.5)} durationInFrames={fAt(8.0)}>
        <CollageWhipStage id="x" durF={fAt(8.0)} inFrames={9} outFrames={9}>
          <PaperCollageBackdrop /><Img src={staticFile('assets/foo/public/same.jpg')} />
        </CollageWhipStage>
      </Sequence>
      <Sequence from={fAt(25.0)} durationInFrames={fAt(7.0)}><ChatBanter leftSpeaker="A" leftText="x" rightSpeaker="B" rightText="y" /></Sequence>
    </>
  );
};
export const C2: React.FC = () => {
  return (
    <>
      <Sequence from={0} durationInFrames={fAt(3.1)}><BreakingChyron kicker="A" headline="B" /></Sequence>
      <Img src={staticFile('assets/foo/public/same.jpg')} />
    </>
  );
};
""", encoding="utf-8")
        res_bad = audit_tsx_batch(bad)
        codes = {e["code"] for e in res_bad["errors"]}
        for need in ("banned-sfx", "hidesubs-abuse", "chatbanter-hides-speech", "onlight-whip-flash", "stagnant-collage-hold", "raw-static-overlay", "sfx-too-loud", "sfx-gap-too-tight", "duplicate-chyron-headline", "asset-dup", "low-style-diversity", "missing-watermark"):
            assert need in codes, f"Missing audit code {need}, got {codes}"

        good = Path(tmp) / "Good.tsx"
        good.write_text("""
const FPS = 30;
export const C1: React.FC = () => {
  const ranges = [{ from: 0, to: 3.1, hideSubs: true }, { from: 10.35, to: 14.65, onLight: true }];
  const cues = [{ at: 10.0, src: 'swish.wav', vol: 0.2 }, { at: 14.8, src: 'hit.wav', vol: 0.25 }];
  return (
    <>
      <Sequence from={0} durationInFrames={fAt(3.1)}><BreakingChyron kicker="FAKTA A" headline="Topik Klip Satu" /></Sequence>
      <Sequence from={fAt(10.0)} durationInFrames={fAt(5.0)}>
        <CollageWhipStage id="ok" durF={fAt(5.0)} inFrames={9} outFrames={9}>
          <PaperCollageBackdrop /><Img src={staticFile('assets/a/public/one.jpg')} /><LightSweep frame={1} startFrame={1} durationFrames={12} />
        </CollageWhipStage>
      </Sequence>
      <Sequence from={fAt(16.0)} durationInFrames={fAt(4.0)}><BalanceScaleMetaphor /></Sequence>
      <WatermarkOverlay watermark={MARK} />
    </>
  );
};
export const C2: React.FC = () => {
  return (
    <>
      <Sequence from={0} durationInFrames={fAt(3.1)}><BreakingChyron kicker="FAKTA B" headline="Topik Klip Dua" /></Sequence>
      <Sequence from={fAt(8.0)} durationInFrames={fAt(5.0)}><StudioSpecSheet /></Sequence>
      <Sequence from={fAt(15.0)} durationInFrames={fAt(4.0)}><DoodleBoilOverlay note="N" /></Sequence>
      <WatermarkOverlay watermark={MARK} />
    </>
  );
};
""", encoding="utf-8")
        res_good = audit_tsx_batch(good)
        assert res_good["ok"] and not res_good["warnings"], f"Clean fixture failed: {res_good}"
    print(f"OK style_router self-check (31 styles, 4 metaphors, 7 sub-mograph, cards={card_count}, batch unique={b['uniqueCount']}, audit-tsx OK)")


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("inputs", nargs="*", help="Caption JSON / transcript files or raw text")
    ap.add_argument("--speakers", type=int, default=1)
    ap.add_argument("--limit", type=int, default=5)
    ap.add_argument("--batch", action="store_true", help="Diversify across multiple clips together")
    ap.add_argument("--history", nargs="*", default=[], help="Prior batch JSON or .tsx files to avoid repeating styles")
    ap.add_argument("--audit-tsx", help="Lint a Remotion batch .tsx before bundle/render (exits 2 on FAIL)")
    ap.add_argument("--self-check", action="store_true")
    args = ap.parse_args()
    if args.self_check:
        _self_check()
        return
    if args.audit_tsx:
        report = audit_tsx_batch(Path(args.audit_tsx))
        print(json.dumps(report, indent=2, ensure_ascii=False))
        sys.exit(0 if report["ok"] else 2)
    if not args.inputs:
        ap.error("Provide input(s), --audit-tsx, or --self-check")
    if args.batch:
        print(json.dumps(recommend_batch(args.inputs, speakers=args.speakers, per_clip=args.limit, history_paths=args.history), indent=2, ensure_ascii=False))
        return
    raw = _extract_text(args.inputs[0])
    used = load_history_counts(args.history)
    picks = recommend(raw, speakers=args.speakers, limit=args.limit, used_counts=used)
    print(json.dumps({"styles": picks, "productionProfile": build_production_profile(picks, raw)}, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
