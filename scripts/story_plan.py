"""Topic selection is separate from drawing. Never submit transcript text to a search service."""

from pathlib import Path
from PIL import Image
import re
import math
from public_images import find_public, picture
from adaptive import choose_scene
from story_motion import ACTIONS, validate_layers

ROOT = Path(__file__).resolve().parents[1] / "public/assets/backdrops"
BACKDROPS = {
    "cycling": "cycling-dawn.jpg",
    "marathon": "marathon-sunrise.jpg",
    "radiology": "radiology-room.jpg",
}
# Indonesian and English cues. Public queries are deliberately independent of the transcript.
RULES = [
    (
        "driving",
        "mobil|kendaraan|nyetir|menyetir|car ride|mengemudi|sedan|minibus|mobilnya|beli mobil",
        "drive",
    ),
    ("volcano", "gunung meletus|erupsi|lava|volcano|letusan gunung", "eruption"),
    (
        "mountain",
        "pendakian|pendaki|mendaki|naik gunung|puncak gunung|hiking",
        "summit",
    ),
    (
        "coffee",
        "secangkir kopi|nyeduh kopi|kopi panas|kopi|coffee|espresso|latte",
        "brew",
    ),
    (
        "saving money",
        "tabungan|nabung|menabung|uang receh|koin|saving money|celengan",
        "save",
    ),
    ("plant", "menanam|tunas|bibit|berkecambah|tumbuhnya|seedling|berkebun", "grow"),
    (
        "solar system",
        "planet|tata surya|orbit|antariksa|astronomi|solar system|luar angkasa",
        "orbit",
    ),
    ("airplane", "pesawat|terbang ke|naik pesawat|airplane|flight", "flight"),
    ("sea waves", "gelombang laut|ombak|laut|pantai|samudra|ocean|pesisir", "tide"),
    (
        "books",
        "baca buku|membaca|buku|perpustakaan|reading|belajar|pelajaran|sekolah",
        "pages",
    ),
    (
        "computer network",
        "server|internet|algoritma|kecerdasan buatan|jaringan komputer|machine learning|teknologi|data center",
        "network",
    ),
    ("music", "lagu|nyanyi|bernyanyi|musik|gitar|konser|rekaman suara|music", "sound"),
    (
        "time",
        "tenggat|deadline|jam tangan|menit lagi|detik lagi|waktu habis|menunggu|clock",
        "clock",
    ),
    ("rain", "hujan deras|hujan lebat|kehujanan|turun hujan|rainfall", "rain"),
    ("fog", "kabut tebal|berkabut|kabut|foggy", "mist"),
    ("origami", "origami|melipat kertas", "fold"),
    ("cycling", "sepeda|bersepeda|gowes|cycling", None),
    ("marathon", "maraton|marathon", None),
    ("radiology", "radiologi|rontgen|radiology", None),
]
# Literal subjects for stock search, not claims about named people or events.
for row in """
rice field:sawah|padi
hospital:rumah sakit|hospital
microscope:mikroskop|microscope
stethoscope:stetoskop
train:kereta api|naik kereta|stasiun kereta
motorcycle:sepeda motor|naik motor|motorcycle
camera:kamera|fotografi|photography
smartphone:ponsel|smartphone|handphone|iphone
drone:drone
library:ruang baca
baking bread:roti|adonan
kitchen:dapur|memasak|masak
pizza:pizza
chocolate:cokelat|coklat
tea:teh panas|minum teh
guitar:gitar akustik
violin:biola
piano:piano
mosque:masjid
church:gereja
temple:candi
factory:pabrik
architecture:arsitektur
forest:hutan|forest
waterfall:air terjun
desert:gurun pasir
glacier:gletser
coral reef:terumbu karang
elephant:gajah
cat:kucing
dog:anjing
bird:burung
honey bee:lebah
butterfly:kupu kupu
fish:ikan
sunflower:bunga matahari
robot:robot|robotika
satellite:satelit
wind turbine:turbin angin
solar panel:panel surya
battery:baterai
telescope:teleskop
chess:catur
wedding rings:cincin kawin|cincin nikah
courtroom:ruang sidang|pengadilan
ballot box:kotak suara|pemilu
museum:museum
ancient ruins:reruntuhan
stock exchange:bursa saham
gold bars:emas batangan
sewing machine:mesin jahit
pottery:gerabah|tembikar
paint brush:kuas cat|melukis
basketball:bola basket
soccer stadium:stadion sepak bola
swimming pool:kolam renang
""".strip().splitlines():
    q, cue = row.split(":")
    RULES.append((q, cue, None))

SENSITIVE = re.compile(
    r"\b(?:jenazah|korban|meninggal|duka|bunuh diri|pemerkosaan|pembunuhan|trauma|wafat|suicide|murder|died|killed)\b"
)


def cues(words, library=()):
    text = ""
    offsets = []
    for w in words:
        token = re.sub(r"[^\w]+", " ", w["word"].casefold()).strip()
        if token:
            offsets.append((len(text), float(w["startSec"])))
            text += token + " "
    if SENSITIVE.search(text):
        return []
    options = []
    tags = {t.strip().casefold() for item in library for t in item["tags"] if t.strip()}
    rules = [(tag, re.escape(tag), None, True) for tag in sorted(tags)]
    rules.extend((*rule, False) for rule in RULES)
    for query, pattern, action, local in rules:
        for match in re.finditer(r"\b(?:" + pattern + r")\b", text):
            if re.search(
                r"\b(?:bukan|tidak|tanpa|bukan soal|not|no)\s+$", text[: match.start()]
            ):
                continue
            at = next(t for pos, t in reversed(offsets) if pos <= match.start())
            options.append(
                dict(
                    at=at,
                    query=query,
                    action=action,
                    cue=match.group(),
                    localOnly=local,
                )
            )
            break
    return sorted(options, key=lambda e: (-len(e["cue"].split()), e["at"]))


def local_image(query, base, library, used):
    paths = [
        base / item["src"]
        for item in library
        if query in [t.strip().casefold() for t in item["tags"]]
    ]
    if query in BACKDROPS:
        paths.append(ROOT / BACKDROPS[query])
    for path in paths:
        if str(path.resolve()) in used:
            continue
        try:
            if not path.is_file() or path.stat().st_size > 16000000:
                continue
            picture(path.read_bytes())
        except (ValueError, OSError, SyntaxError, Image.DecompressionBombError):
            continue
        return dict(src=str(path.resolve()), origin="local", query=query)


def plan_visuals(clip, words, seconds, used, base, work):
    explicit = "visuals" in clip
    candidates = (
        clip.get("visuals") if explicit else cues(words, clip.get("library", []))
    )
    if not explicit:
        if SENSITIVE.search(" ".join(w["word"].casefold() for w in words)):
            return []
        sport = choose_scene(words, seconds, used)
        if sport:
            return sport
    if seconds < 2 and not explicit:
        return []
    chosen = []
    reserved = set(used)
    searches = 0
    for spec in candidates:
        q = spec.get("query", "").strip().casefold()
        action = spec.get("action")
        layers = spec.get("layers")
        fallback = spec.get("fallbackLayers")
        if fallback is not None:
            validate_layers(fallback)
        if layers:
            validate_layers(layers)
            action = "custom"
        if action and action not in ACTIONS | {"mist", "rain", "fold"}:
            raise ValueError(f"Unknown visual action: {action}")
        if not q and not action:
            raise ValueError("Visual needs query, action or layers")
        if action == "custom" and not layers:
            raise ValueError("Custom action needs layers")
        at = float(spec["at"])
        requested = float(spec.get("duration", 3.8))
        if not math.isfinite(requested) or not 1 <= requested <= 12:
            raise ValueError("Visual duration must be 1–12 seconds")
        d = min(seconds - 0.3, requested)
        if not (0 <= at < seconds and 1 <= d <= 12):
            raise ValueError("Invalid visual timing")
        start = max(0.1, min(seconds - d - 0.1, at - 0.25))
        if not explicit and at - start > d * 0.85:
            continue
        gap = 0.1 if explicit else 10
        if any(start < e["end"] + gap and start + d + gap > e["start"] for e in chosen):
            if explicit:
                raise ValueError("Separate visual cues or shorten their durations")
            continue
        if not explicit and (q in reserved or action and action in reserved):
            continue
        asset = (
            local_image(q, base, clip.get("library", []), reserved)
            if q and not layers
            else None
        )
        if (
            not asset
            and q
            and not layers
            and not spec.get("localOnly")
            and clip.get("online", True)
            and (not action or explicit)
            and searches < 3
        ):
            asset = find_public(q, work, reserved)
            searches += 1
        if not asset and not layers and fallback:
            action = "custom"
            layers = fallback
        if not asset and not action:
            if explicit:
                raise ValueError(
                    "No usable asset. Supply action, layers or original local insert for "
                    + q
                )
            continue
        kind = "photo" if asset else action
        event = dict(
            effect=kind,
            start=start,
            end=start + d,
            reason=spec.get("cue") or q or action,
            automatic=True,
            subject=q,
        )
        if asset:
            event.update(
                src=asset["src"],
                credit=asset,
                **{"from": [0.5, 0.48, 1.02], "to": [0.5, 0.51, 1.14]},
            )
            reserved.update([asset["src"], asset.get("sha256"), asset.get("url")])
        if kind == "drive":
            nearby = " ".join(
                w["word"].lower() for w in words if abs(w["startSec"] - at) <= 3
            )
            event["jump"] = spec.get(
                "jump",
                bool(
                    re.search(
                        r"\b(meloncat|loncat|melompat|terpental|jumped|jumping)\b",
                        nearby,
                    )
                ),
            )
        if layers:
            event["layers"] = layers
        reserved.update([q, kind])
        chosen.append(event)
        if not explicit and len(chosen) >= min(3, 1 + int(seconds // 48)):
            break
    return sorted(chosen, key=lambda e: e["start"])
