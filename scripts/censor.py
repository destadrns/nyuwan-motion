"""Censor rude words: mask them in the captions, bleep them in the finished MP4.

  censor.py captions.json                          mask subtitles in place (run before rendering)
  censor.py captions.json --clip a --audio in out  bleep the same words, video stream copied

Reads both caption shapes: {words: [{text, at}], end} and {text, times, end}.
`spoken` keeps the original line, so caption_check.py still compares the real speech.
"""
import argparse
import json
import re
import shutil
import subprocess
from pathlib import Path

# Only words that are rude in every context. Leave out ones with an innocent meaning (babi, tai, monyet).
ROOTS = ("anjing goblok goblog tolol idiot bego bangsat bajingan brengsek kontol memek ngentot jancok jancuk "
         "pepek perek lonte fuck shit bitch asshole").split()


PAD = 0.1  # word times are off by up to a tenth of a second; a leaked first letter gives the word away


def mask_root(root):
    return re.sub(r"(?<=.)[aiueo]", "*", root, count=1)


RUDE = re.compile(r"\b(?:se|nge|ke|di)?(" + "|".join(re.escape(r) for root in ROOTS for r in (root, mask_root(root)))
                  + r")(?=nya\b|in\b|lu\b|ing\b|-|\W|$)", re.I)


def rude(word, keep=()):
    found = RUDE.search(word)
    return bool(found) and found[1].lower() not in keep


def mask(text, keep=()):
    def star(m):
        return m[0] if m[1].lower() in keep or "*" in m[1] else m[0][:m.start(1) - m.start()] + mask_root(m[1])
    return RUDE.sub(star, text)


def rows(node):
    """Every caption row anywhere in a captions file or a plan."""
    if isinstance(node, dict):
        if "end" in node and ("times" in node or node.get("words") and "at" in node["words"][0]):
            yield node
        else:
            for child in node.values():
                yield from rows(child)
    elif isinstance(node, list):
        for child in node:
            yield from rows(child)


def parts(row):
    if "times" in row:
        return row["text"].split(), row["times"]
    return [w["text"] for w in row["words"]], [w["at"] for w in row["words"]]


def bleeps(node, keep=()):
    out = []
    for row in rows(node):
        shown, times = parts(row)
        voice = row.get("spoken", " ".join(shown)).split()
        if len(voice) != len(shown):  # translated line: spread the original words over the same span
            step = (row["end"] - times[0]) / len(voice)
            times = [times[0] + i * step for i in range(len(voice))]
        for word, start, end in zip(voice, times, [*times[1:], row["end"]]):
            if rude(word, keep):
                end = min(end, start + 0.35 + 0.05 * len(word))
                out.append((round(max(0, start - PAD), 3), round(end + PAD, 3)))
    return out


def mask_rows(node, keep=()):
    for row in rows(node):
        shown, _ = parts(row)
        if any(rude(w, keep) for w in shown):
            row.setdefault("spoken", " ".join(shown))
            if "times" in row:
                row["text"] = mask(row["text"], keep)
            else:
                for w in row["words"]:
                    w["text"] = mask(w["text"], keep)


def bleep(source, target, spans):
    if not spans:
        shutil.copyfile(source, target)
        return
    on = "+".join(f"between(t,{a},{b})" for a, b in spans)
    graph = (f"[0:a]volume=0:enable='{on}'[v];sine=f=1000:r=48000,volume=1.6,"
             f"volume=0:enable='not({on})',aformat=channel_layouts=stereo[s];"
             "[v][s]amix=2:duration=first:normalize=0[a]")
    subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-i", str(source), "-filter_complex", graph,
                    "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "320k", "-ar", "48000",
                    "-movflags", "+faststart", str(target)], check=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("captions", type=Path)
    parser.add_argument("--clip", help="clip key inside the captions file")
    parser.add_argument("--audio", nargs=2, metavar=("IN", "OUT"), type=Path)
    parser.add_argument("--keep", nargs="*", default=[], help="roots used innocently here, for example anjing as a pet")
    args = parser.parse_args()
    keep = {k.lower() for k in args.keep}
    data = json.loads(args.captions.read_text(encoding="utf-8-sig"))
    node = data[args.clip] if args.clip else data
    if args.audio:
        source, target = args.audio
        if source.resolve() == target.resolve():
            parser.error("IN and OUT must differ")
        if isinstance(data, dict) and not args.clip:
            parser.error("Choose --clip for a file with several clips")
        spans = bleeps(node, keep)
        bleep(source, target, spans)
        print(len(spans), "bleeps", spans)
    else:
        mask_rows(node, keep)
        args.captions.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
        print(len(bleeps(node, keep)), "rude words masked")


if __name__ == "__main__":
    main()
