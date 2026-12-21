"""Find review windows in a complete timestamped transcript, before editorial selection."""
import argparse
from collections import Counter
import html
import json
import math
import re
from bisect import bisect_left
from pathlib import Path

from rank_moments import audience, load_history, overlaps

CUES = {
    "personal": r"\b(?:aku|gue|gua|saya|i)\b.{0,45}\b(?:pernah|takut|iri|butuh|sendiri|sendirian|sedih|kehilangan|jujur|malu|nyesel|regret|afraid|lost|needed)\b",
    "question": r"\b(?:kenapa|kok bisa|gimana|mengapa|siapa|why|how come|what happened)\b|\?",
    "contrast": r"\b(?:ternyata|padahal|justru|malah|sebenarnya|enggak begitu|kebalikannya|instead|actually|turns out)\b",
    "consequence": r"\b(?:akhirnya|sejak itu|dari situ|karena|makanya|sampai akhirnya|supaya|jadinya|because|ever since|finally)\b",
    "reaction": r"\[(?:tertawa|berteriak|tepuk tangan|menghela napas|laughter|laughs|applause)\]|\b(?:haha|wkwk)\w*",
    "stakes": r"\b(?:gagal|jatuh|hancur|utang|ngutang|rugi|berhenti|ditolak|kehilangan|tanggung jawab|menyerah|failed|quit|debt)\b",
    "detail": r"\b\d+(?:[.,]\d+)?\s*(?:jam|hari|tahun|bulan|juta|miliar|kilo|persen|hours?|days?|years?)\b",
    "care": r"\b(?:kasih ruang|kasih waktu|minta tolong|menemukan diri|saling bantu|ngingetin|mendampingi|mendukung|helped me)\b",
}
PATTERNS = {key: re.compile(pattern, re.I) for key, pattern in CUES.items()}


def seconds(stamp):
    return sum(float(part) * 60**i for i, part in enumerate(reversed(stamp.replace(",", ".").split(":"))))


def transcript(path):
    raw = path.read_text(encoding="utf-8-sig")
    rows = []
    if path.suffix.lower() == ".json":
        data = json.loads(raw)
        for word in data["words"]:
            start, end = float(word["startSec"]), float(word["endSec"])
            if rows and end - rows[-1][0] <= 4 and start - rows[-1][1] < 1:
                rows[-1][1] = end
                rows[-1][2] += " " + word["word"]
            else:
                rows.append([start, end, word["word"]])
    elif "-->" in raw:
        previous = []
        for block in re.split(r"\n\s*\n", raw):
            match = re.search(r"^([\d:.,]+)\s+-->\s+([\d:.,]+).*\n", block, re.M)
            if not match:
                continue
            start, end = map(seconds, match.groups())
            lines = [html.unescape(re.sub("<[^>]*>", "", line)).strip()
                     for line in block[match.end():].splitlines() if line.strip()]
            fresh = lines
            if rows and start <= rows[-1][1] + .2:
                for size in range(min(len(previous), len(lines)), 0, -1):
                    if previous[-size:] == lines[:size]:
                        fresh = lines[size:]
                        break
            if fresh:
                rows.append([start, end, " ".join(fresh)])
            previous = lines
    else:
        for start, end, line in re.findall(r"^\[([\d:.]+)(?:\s*-\s*([\d:.]+))?\]\s*(.+)$", raw, re.M):
            rows.append([seconds(start), seconds(end) if end else None, line])
        for i, row in enumerate(rows):
            if row[1] is None:
                row[1] = rows[i+1][0] if i+1 < len(rows) else row[0] + 1
    if not rows or any(not 0 <= a <= b or not math.isfinite(b) or
                       (i and a < rows[i-1][0]) for i, (a, b, _) in enumerate(rows)):
        raise ValueError("Expected ordered VTT, SRT, timestamped TXT or words JSON")
    return rows


def discover(rows, scan, history, events, limit):
    starts = [r[0] for r in rows]
    end = rows[-1][1]
    signals = []
    for start, _, line in rows:
        for key, pattern in PATTERNS.items():
            match = pattern.search(line)
            if match:
                signals.append((start, key, match.group()))
    signals = sorted(signals + events)
    times = [s[0] for s in signals]
    options = []
    for tick in range(int(starts[0]), math.ceil(end), 10):
        left = bisect_left(starts, tick)
        right = bisect_left(starts, tick + 80)
        if left == right or rows[right-1][1] - starts[left] < min(35, end-starts[0]):
            continue
        a, b = starts[left], rows[right-1][1]
        if any(overlaps(dict(start=a, end=b), old) for old in history):
            continue
        repeats = Counter(r[2].casefold().strip() for r in rows[left:right])
        if max(repeats.values()) >= max(4, (right - left) / 2):
            continue
        evidence = {}
        nearby = signals[bisect_left(times, a):bisect_left(times, b)]
        for at, key, phrase in nearby:
            evidence.setdefault(key, dict(at=at, cue=phrase))
        public = audience(scan, a, b)
        if not evidence.keys() - {"pitch", "face"} and not public.get("audienceSignal"):
            continue
        strength = sum(2 if k in ("personal", "contrast", "stakes", "care") else 1 for k in evidence)
        if any(v["at"] <= a + 8 for v in evidence.values()):
            strength += 1
        if "question" in evidence and any(evidence[k]["at"] > evidence["question"]["at"]
                                          for k in ("contrast", "consequence") if k in evidence):
            strength += 2
        strength += 2 * (public.get("audienceSignal") or 0)
        options.append(dict(start=a, end=b, priority=round(strength, 2), evidence=evidence,
                            excerpt=" ".join(r[2] for r in rows[left:right]),
                            contextChecked=False, resolved=False, **public))
    options.sort(key=lambda c: -c["priority"])
    picks = []
    used_openings = set()
    for option in options:
        if any(overlaps(option, prior) for prior in picks):
            continue
        a, b = option["start"], option["end"]
        left, right = bisect_left(starts, a), bisect_left(starts, b)
        before = rows[bisect_left(starts, max(0, a-30)):left]
        after = rows[right:bisect_left(starts, b+45)]
        # Give the reviewer alternative original openings across the window.
        anchors = []
        for i in range(left, right):
            line = rows[i][2]
            cues = [key for key, pattern in PATTERNS.items() if pattern.search(line)]
            if not cues:
                continue
            first = i
            while first > left and starts[i] - starts[first-1] < 6 and not re.search(r"[.?!]$", rows[first-1][2]):
                first -= 1
            score = sum(2 if k in ("personal", "contrast", "stakes", "care") else 1 for k in cues)
            anchors.append((score, first))
        openings = []
        for _, first in sorted(anchors, key=lambda pair: -pair[0]):
            if first not in used_openings and all(abs(starts[first] - other["at"]) > 8 for other in openings):
                text = " ".join(r[2] for r in rows[first:min(first+4, right)])
                used_openings.add(first)
                openings.append(dict(at=starts[first], text=text))
                if len(openings) == 2:
                    break
        if anchors and not openings:
            continue
        option["openings"] = openings
        option["before"] = before
        option["after"] = after
        picks.append(option)
        if len(picks) == limit:
            break
    return picks


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("transcript", type=Path)
    parser.add_argument("work", type=Path)
    parser.add_argument("--scan", type=Path)
    parser.add_argument("--history", type=Path, action="append", default=[])
    parser.add_argument("--media", type=Path)
    parser.add_argument("--faces", action="store_true", help="Sample facial motion in --media")
    parser.add_argument("--limit", type=int)
    args = parser.parse_args()
    work = args.work.resolve()
    if work.name != "render-work" or (args.limit is not None and args.limit < 1):
        parser.error("Use a render-work directory and a positive limit")
    rows = transcript(args.transcript)
    scan = json.loads(args.scan.read_text(encoding="utf-8-sig")) if args.scan else {}
    history = load_history(work, args.history)
    events = []
    if args.faces and not args.media:
        parser.error("--faces requires --media")
    if args.media:
        from moment_signals import media_events
        events = media_events(args.media, args.faces)
    duration = rows[-1][1] - rows[0][0]
    limit = args.limit or max(1, math.ceil(duration / 75))
    windows = discover(rows, scan, history, events, limit)
    report = dict(transcript=str(args.transcript), first=rows[0][0], last=rows[-1][1],
                  rows=len(rows), historyRanges=len(history), mediaEvents=len(events),
                  windows=windows)
    work.mkdir(parents=True, exist_ok=True)
    path = work / "discovery.json"
    path.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"{len(windows)} review windows from {len(rows)} transcript rows: {path}")


if __name__ == "__main__":
    main()
