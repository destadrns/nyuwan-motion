"""Create private-data-free inputs for the V2 acceptance test."""

import argparse
import json
import subprocess
from pathlib import Path


def generate(
    folder,
    gpu,
    *,
    background="testsrc2=size=960x540:rate=30:duration=5",
    audio="sine=frequency=260:sample_rate=48000:duration=5",
):
    folder.mkdir(parents=True, exist_ok=False)
    subprocess.run(
        [
            "ffmpeg",
            "-v",
            "error",
            "-f",
            "lavfi",
            "-i",
            background,
            "-f",
            "lavfi",
            "-i",
            audio,
            "-af",
            "volume=0.25",
            "-c:v",
            "libx264",
            "-c:a",
            "aac",
            folder / "source.mp4",
        ],
        check=True,
    )
    subprocess.run(
        [
            "ffmpeg",
            "-v",
            "error",
            "-i",
            folder / "source.mp4",
            "-frames:v",
            "1",
            folder / "photo.png",
        ],
        check=True,
    )
    plan = {"watermark": None, "clips": []}
    for i, kind in enumerate(
        ["fold", "mercury" if gpu else "photo", "mist", "plaster", "rain"]
    ):
        scene = {
            "effect": kind,
            "start": 0.6,
            "end": 3.45,
            "reason": "Check motion and transition for " + kind,
        }
        if kind in ("rain", "photo", "mist"):
            scene.update(src="photo.png", to=[0.6, 0.5, 1.16])
        if kind == "plaster":
            scene.update(src="photo.png")
        words = [
            {"word": s, "startSec": 0.2 + j * 0.45, "endSec": 0.62 + j * 0.45}
            for j, s in enumerate(["Ini", "uji", "gerak", "selama", "4", "detik"])
        ]
        plan["clips"].append(
            {
                "name": f"test-{kind}",
                "source": "source.mp4",
                "title": kind.title(),
                "cuts": [[0, 2], [3, 5]],
                "scenes": [scene],
                "camera": [
                    {
                        "start": 0,
                        "end": 0.6,
                        "x": 0.42,
                        "y": 0.5,
                        "zoom": 1,
                        "zoomEnd": 1.05,
                        "reason": "test lock",
                    }
                ],
                "words": words,
                "phrases": ["Ini uji gerak", "selama 4 detik"],
                "highlight": ["gerak", "4 detik"],
            }
        )
    (folder / "plan.json").write_text(json.dumps(plan, indent=2), encoding="utf8")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=Path)
    parser.add_argument("--gpu", action="store_true")
    args = parser.parse_args()
    generate(args.folder, args.gpu)
