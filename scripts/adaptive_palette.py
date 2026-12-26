#!/usr/bin/env python3
"""Adaptive editorial color-palette selector for Nyuwanlex clips.

Picks one cohesive Light+Dark dual-surface palette from transcript keywords
(Indonesian + English), optionally nudging the dark backdrop slightly toward
the live footage's ambient studio hue without sacrificing contrast.
"""
from __future__ import annotations

import argparse
import json
import re
from pathlib import Path

PALETTES: dict[str, dict[str, str]] = {
    "finansial-editorial": {
        "name": "finansial-editorial",
        "lightBg": "#F4F1EA",
        "darkBg": "#0B1612",
        "surface": "#13221D",
        "inkOnLight": "#111A16",
        "inkOnDark": "#F5F2EB",
        "accent": "#0E8A63",
        "accentBright": "#27C492",
        "accent2": "#D9A441",
    },
    "kriminal-arsip": {
        "name": "kriminal-arsip",
        "lightBg": "#EEEAE1",
        "darkBg": "#0F0D10",
        "surface": "#1B171D",
        "inkOnLight": "#141114",
        "inkOnDark": "#F4F0E8",
        "accent": "#C8282B",
        "accentBright": "#EC484B",
        "accent2": "#D4A359",
    },
    "teknologi-sinyal": {
        "name": "teknologi-sinyal",
        "lightBg": "#EFF4FA",
        "darkBg": "#0A101D",
        "surface": "#121C30",
        "inkOnLight": "#0F172A",
        "inkOnDark": "#F3F6FB",
        "accent": "#2563EB",
        "accentBright": "#5B93FF",
        "accent2": "#14B8A6",
    },
    "olahraga-arena": {
        "name": "olahraga-arena",
        "lightBg": "#F3F3EE",
        "darkBg": "#0D0E12",
        "surface": "#181B22",
        "inkOnLight": "#121318",
        "inkOnDark": "#F7F7F2",
        "accent": "#E12D39",
        "accentBright": "#F4505C",
        "accent2": "#A3E635",
    },
    "psikologi-tenang": {
        "name": "psikologi-tenang",
        "lightBg": "#F5EFE6",
        "darkBg": "#0E1815",
        "surface": "#162420",
        "inkOnLight": "#17201C",
        "inkOnDark": "#F6F2EA",
        "accent": "#3E8B6E",
        "accentBright": "#64B998",
        "accent2": "#D47A53",
    },
    "hiburan-pop": {
        "name": "hiburan-pop",
        "lightBg": "#FAF6F1",
        "darkBg": "#16101D",
        "surface": "#231A2D",
        "inkOnLight": "#1B1421",
        "inkOnDark": "#FCF8F3",
        "accent": "#E03A5C",
        "accentBright": "#FF5B7D",
        "accent2": "#F0C429",
    },
    "politik-pers": {
        "name": "politik-pers",
        "lightBg": "#F2EEE5",
        "darkBg": "#0D131F",
        "surface": "#172133",
        "inkOnLight": "#141821",
        "inkOnDark": "#F5F2EB",
        "accent": "#B91C1C",
        "accentBright": "#E24646",
        "accent2": "#D9A426",
    },
    "senja-bara": {
        "name": "senja-bara",
        "lightBg": "#F5EDE1",
        "darkBg": "#0F1116",
        "surface": "#1A1D24",
        "inkOnLight": "#141110",
        "inkOnDark": "#FBF5EC",
        "accent": "#E85A34",
        "accentBright": "#F37855",
        "accent2": "#E6B33E",
    },
}

KEYWORDS: dict[str, str] = {
    "finansial-editorial": r"\b(duit|uang|miskin|kaya|investasi|saham|crypto|bisnis|untung|rugi|modal|gaji|harga|diskon|rupiah|juta|miliar|omset|penghasilan|belanja|voucher|shopee|jual|customer|ekonomi|hemat|utang|money|finance|profit)\b",
    "kriminal-arsip": r"\b(pembunuhan|kasus|polisi|penjara|misteri|horor|hantu|konspirasi|sejarah|kriminal|hilang|rahasia|korban|tragedi|penyelidikan|crime|murder|mystery)\b",
    "teknologi-sinyal": r"\b(ai|coding|kode|program|software|aplikasi|startup|server|algoritma|robot|teknologi|gadget|data|internet|model|developer|chip|python|tech)\b",
    "olahraga-arena": r"\b(bola|sepak|mu|madrid|barca|persib|mma|tinju|ufc|lari|marathon|gym|otot|sepeda|gol|pelatih|stadion|menang|kalah|juara|pertandingan|football|boxing)\b",
    "psikologi-tenang": r"\b(hati|ikhlas|sabar|doa|keluarga|ibu|ayah|anak|mental|depresi|stress|tidur|sehat|hidup|refleksi|syukur|maaf|tenang|emosi|hubungan|cinta|healing|mindfulness)\b",
    "hiburan-pop": r"\b(game|gaming|ml|mobile legends|gta|film|musik|lagu|konser|gosip|lucu|ngakak|komedi|prank|meme|artis|tiktok|youtuber|streamer|viral)\b",
    "politik-pers": r"\b(politik|presiden|menteri|hukum|undang|dpr|pemerintah|isu|berita|negara|pajak|kebijakan|demo|pilpres|debat|korupsi|jaksa|hakim)\b",
}


def pick_palette_name(text: str) -> str:
    """Return best-matching editorial palette key for the supplied transcript text."""
    s = (text or "").lower()
    best_name, best_score = "senja-bara", 0
    for name, pat in KEYWORDS.items():
        score = len(re.findall(pat, s))
        if score > best_score:
            best_name, best_score = name, score
    return best_name


def _hex_to_rgb(h: str) -> tuple[int, int, int]:
    h = h.lstrip("#")
    return int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16)


def _rgb_to_hex(r: float, g: float, b: float) -> str:
    return "#{:02X}{:02X}{:02X}".format(
        max(0, min(255, int(round(r)))),
        max(0, min(255, int(round(g)))),
        max(0, min(255, int(round(b)))),
    )


def tint_dark_from_frame(palette: dict[str, str], frame_path: str | Path, blend: float = 0.22) -> dict[str, str]:
    """Subtly harmonize darkBg toward a video frame's shadows while keeping darkness <= 18%."""
    try:
        from PIL import Image
        im = Image.open(frame_path).convert("RGB").resize((48, 48))
        px = list(im.getdata())
        darks = [p for p in px if (0.299 * p[0] + 0.587 * p[1] + 0.114 * p[2]) < 70]
        sample = darks or px
        sr = sum(p[0] for p in sample) / len(sample)
        sg = sum(p[1] for p in sample) / len(sample)
        sb = sum(p[2] for p in sample) / len(sample)
        # Keep studio shadow deep so contrast ratios stay high
        scale = min(1.0, 42.0 / max(1.0, max(sr, sg, sb)))
        sr, sg, sb = sr * scale, sg * scale, sb * scale
        br, bg, bb = _hex_to_rgb(palette["darkBg"])
        out = dict(palette)
        out["darkBg"] = _rgb_to_hex(br * (1 - blend) + sr * blend, bg * (1 - blend) + sg * blend, bb * (1 - blend) + sb * blend)
        return out
    except Exception:
        return dict(palette)


def select_palette(text: str, frame_path: str | Path | None = None) -> dict[str, str]:
    pal = dict(PALETTES[pick_palette_name(text)])
    if frame_path:
        pal = tint_dark_from_frame(pal, frame_path)
    return pal


def _self_check() -> None:
    assert pick_palette_name("beli barang diskon 27 ribu rupiah bisnis omset") == "finansial-editorial"
    assert pick_palette_name("kasus misteri polisi pembunuhan sejarah") == "kriminal-arsip"
    assert pick_palette_name("coding ai python startup server") == "teknologi-sinyal"
    assert pick_palette_name("sepak bola mu gol stadion juara") == "olahraga-arena"
    assert pick_palette_name("sabar ikhlas mental sehat doa ibu") == "psikologi-tenang"
    assert pick_palette_name("game mobile legends lucu komedi ngakak") == "hiburan-pop"
    assert pick_palette_name("politik presiden dpr hukum pajak") == "politik-pers"
    assert pick_palette_name("halo semuanya") == "senja-bara"


def main() -> None:
    ap = argparse.ArgumentParser(description="Select an adaptive editorial palette from clip text/transcript.")
    ap.add_argument("input", nargs="?", help="Text string or path to .txt/.json captions file")
    ap.add_argument("--frame", help="Optional footage frame JPG/PNG to subtly harmonize darkBg")
    ap.add_argument("--self-check", action="store_true")
    args = ap.parse_args()
    if args.self_check:
        _self_check()
        print("OK adaptive_palette self-check (8 palettes)")
        return
    if not args.input:
        print(json.dumps(PALETTES, indent=2))
        return
    p = Path(args.input)
    text = p.read_text(encoding="utf-8", errors="ignore") if p.is_file() else args.input
    print(json.dumps(select_palette(text, args.frame), indent=2))


if __name__ == "__main__":
    main()
