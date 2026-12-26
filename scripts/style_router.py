#!/usr/bin/env python3
"""Adaptive 30-style visual-language router for Nyuwanlex clips.

Recommends ranked styles from the 30 approved languages using transcript
keywords and speaker count (solo vs multi-speaker).
"""
from __future__ import annotations

import argparse
import json
import re
from pathlib import Path

STYLES: list[tuple[int, str, str, str, str]] = [
    (1, "liquid-glass", "any", "live", r"\b(hook|angka|rupiah|profit|omset|modal|gaji|teknologi|finansial)\b"),
    (2, "halftone-riso", "any", "light", r"\b(opini|budaya|studi kasus|esai|kritik)\b"),
    (3, "cinema-mono", "any", "dark", r"\b(klimaks|refleksi|jujur|intinya|kunci|verdict|akhirnya)\b"),
    (4, "talk-show-hud", "multi", "live", r"\b(podcast|host|tamu|obrolan|interview)\b"),
    (5, "chat-banter", "multi", "live", r"\b(lucu|ngakak|canda|balas|kode|chat|dm|wa|bilang)\b"),
    (6, "evidence-pip", "multi", "light", r"\b(bukti|repost|postingan|tweet|screenshot|kutipan|fakta)\b"),
    (7, "versus-scoreboard", "multi", "live", r"\b(versus|vs|kubu|debat|banding|setuju|lawan|skor)\b"),
    (8, "micro-accent", "any", "live", r"\b(poin|singkat|tips|taktik|art|nyambung)\b"),
    (9, "story-insert", "any", "light", r"\b(viral|fyp|trending|beranda|sosmed|instagram|tiktok)\b"),
    (10, "atlas-route-map", "any", "light", r"\b(kota|negara|jakarta|tokyo|bali|surabaya|rute|terbang|jarak|peta|perjalanan)\b"),
    (11, "timeline-reel", "any", "live", r"\b(tahun|sejak|dulu|awal|fase|kronologi|sejarah|20\d{2}|19\d{2})\b"),
    (12, "studio-spec-sheet", "any", "dark", r"\b(proses|sistem|cara kerja|input|output|tahap|metrik|filter)\b"),
    (13, "terminal-stream", "any", "dark", r"\b(kode|coding|ai|software|server|developer|python|algoritma|bug|log)\b"),
    (14, "mood-waveform", "any", "dark", r"\b(diam|diem|sedih|emosi|takut|hening|pengakuan|curhat|capek)\b"),
    (15, "polaroid-memory", "any", "light", r"\b(kenangan|nostalgia|foto|masa kecil|waktu itu|ingat)\b"),
    (16, "market-wave", "any", "dark", r"\b(grafik|naik|turun|persen|%|saham|crypto|tumbuh|rug[i]|untung)\b"),
    (17, "breaking-chyron", "multi", "live", r"\b(intro|hook|topik|pembuka|klarifikasi|berita|kabar|isu|heboh|nasional|resmi|terkini|trending)\b"),
    (18, "social-thread", "any", "dark", r"\b(komentar|netizen|komen|thread|orang-orang|reaksi)\b"),
    (19, "match-stat", "any", "dark", r"\b(bola|sepak|gol|menang|kalah|babak|statistik|xg|tembakan)\b"),
    (20, "thermal-receipt", "any", "light", r"\b(harga|biaya|kopi|ongkir|jajan|struk|bayar|pengeluaran|total|ribu|rb)\b"),
    (21, "magazine-cover", "any", "live", r"\b(figur|artis|sosok|tokoh|keputusan|rahasia)\b"),
    (22, "quiz-poll", "any", "dark", r"\b(pilih|menurut kamu|tebak|kenapa|apa yang|paling cepat)\b"),
    (23, "chapter-card", "any", "dark", r"\b(babak|bagian|titik balik|mulai dari|chapter)\b"),
    (24, "phone-call-ui", "any", "dark", r"\b(telepon|telpon|panggilan|ditelpon|dering|halo)\b"),
    (25, "habit-heatmap", "any", "dark", r"\b(hari|rutin|kebiasaan|streak|konsisten|tiap hari|beruntun)\b"),
    (26, "kinetic-index", "any", "light", r"\b(daftar|langkah|ringkasan|pertama|kedua|ketiga|cara|kunci)\b"),
    (27, "archival-press", "any", "light", r"\b(arsip|kasus|koran|tertutup|dokumen|penyelidikan|lama)\b"),
    (28, "ticket-pass", "any", "dark", r"\b(tiket|boarding|gate|pesawat|konser|event|jadwal)\b"),
    (29, "kinetic-fork", "any", "dark", r"\b(pivot|cabang|risiko|gas|scale|antara|pilihan berat)\b"),
    (30, "depth-wash-quote", "any", "dark", r"\b(quote|pesan|tenang|arah|hikmah|kalimat terakhir)\b"),
]


def recommend(text: str, speakers: int = 1, limit: int = 5) -> list[dict]:
    low = (text or "").lower()
    mode = "multi" if speakers > 1 else "solo"
    scored: list[tuple[int, dict]] = []
    for sid, key, smode, surface, pat in STYLES:
        hits = len(re.findall(pat, low))
        bonus = 1 if (mode == "multi" and smode == "multi") else 0
        if hits or bonus:
            scored.append((hits * 3 + bonus, {
                "id": sid,
                "key": key,
                "speakerMode": smode,
                "surface": surface,
                "hits": hits,
                "score": hits * 3 + bonus,
            }))
    scored.sort(key=lambda x: (-x[0], x[1]["id"]))
    if not scored:
        defaults = [4, 5, 8] if mode == "multi" else [1, 2, 3]
        return [{"id": sid, "key": key, "speakerMode": smode, "surface": surface, "hits": 0, "score": 0}
                for sid, key, smode, surface, _ in STYLES if sid in defaults]
    return [row for _, row in scored[:max(1, limit)]]


def _self_check() -> None:
    assert len(STYLES) == 30
    assert recommend("terbang dari jakarta ke tokyo jarak jauh")[0]["key"] == "atlas-route-map"
    assert recommend("kopi susu 28 ribu ongkir total pengeluaran")[0]["key"] == "thermal-receipt"
    assert recommend("arsip kasus lama dokumen koran")[0]["key"] == "archival-press"
    assert recommend("topik pembuka klarifikasi isu viral", speakers=2)[0]["key"] == "breaking-chyron"
    assert any(r["key"] == "talk-show-hud" for r in recommend("obrolan lucu podcast", speakers=2))
    print("OK style_router self-check (30 styles)")


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("input", nargs="?", help="Caption JSON or transcript text file")
    ap.add_argument("--speakers", type=int, default=1)
    ap.add_argument("--limit", type=int, default=5)
    ap.add_argument("--self-check", action="store_true")
    args = ap.parse_args()
    if args.self_check:
        _self_check()
        return
    if not args.input:
        ap.error("Provide input file or --self-check")
    p = Path(args.input)
    raw = p.read_text(encoding="utf-8") if p.exists() else args.input
    if p.exists() and p.suffix.lower() == ".json":
        obj = json.loads(raw)
        if isinstance(obj, list):
            raw = " ".join(str(x.get("text", x)) if isinstance(x, dict) else str(x) for x in obj)
        elif isinstance(obj, dict):
            raw = json.dumps(obj, ensure_ascii=False)
    print(json.dumps(recommend(raw, speakers=args.speakers, limit=args.limit), indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
