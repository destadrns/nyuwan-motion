"""Synthetic V4 test. No visual hints, drawings, user assets or catalog matches."""

import argparse
import json
from pathlib import Path

from demo_v2 import generate
from story_plan import cues


def sample(folder, lines):
    if not 1 <= len(lines) <= 5 or any(not line.strip() for line in lines):
        raise ValueError("Supply 1-5 non-empty lines")
    generate(
        folder,
        False,
        background="color=c=0x354F65:size=960x540:rate=30:duration=5",
        audio="anullsrc=r=48000:cl=stereo:d=5",
    )
    clips = []
    for i, line in enumerate(lines, 1):
        tokens = line.split()
        step = 4.4 / len(tokens)
        words = [
            dict(word=w, startSec=0.2 + j * step, endSec=0.2 + (j + 0.9) * step)
            for j, w in enumerate(tokens)
        ]
        if cues(words):
            raise ValueError("Choose a topic outside the catalog")
        clips.append(dict(name=f"sample-{i}", source="source.mp4", words=words))
    (folder / "plan.json").write_text(
        json.dumps(dict(watermark=None, online=False, clips=clips), indent=2),
        encoding="utf8",
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=Path)
    parser.add_argument(
        "lines",
        nargs="*",
        default=[
            "Bandul itu berayun dari kiri ke kanan",
            "Balon merah itu perlahan naik tertiup angin",
        ],
    )
    args = parser.parse_args()
    sample(args.folder, args.lines)
