"""Create five synthetic inputs without explicit camera, motion or subtitle settings."""

import json
import sys
from pathlib import Path
from demo_v2 import generate


def generate_adaptive(folder):
    generate(folder, False)
    clips = []
    for i, text in enumerate(
        [
            "Petarung ini melakukan spinning kick di arena",
            "Ayah di corner saat debut UFC",
            "Latihan boxing di gym pukul samsak",
            "Dikasih mic setelah bertanding di BYON",
            "Bawa bendera Indonesia masuk arena UFC",
        ],
        1,
    ):
        words = [
            dict(word=w, startSec=0.18 + j * 0.55, endSec=0.68 + j * 0.55)
            for j, w in enumerate(text.split())
        ]
        clips.append(dict(name=f"auto-{i}", source="source.mp4", words=words))
    (folder / "adaptive.json").write_text(
        json.dumps(dict(watermark=None, clips=clips), indent=2), encoding="utf8"
    )


if __name__ == "__main__":
    generate_adaptive(Path(sys.argv[1]))
