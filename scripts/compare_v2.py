"""Compare matching revisions from two output directories, old left and new right."""

import argparse
import json
import subprocess
from pathlib import Path
from media_prep import check_work_path
from tempfile import TemporaryDirectory


def compare(before, after, destination):
    check_work_path(destination)
    if destination.exists():
        raise FileExistsError(destination)
    clips = json.loads((after / "review.json").read_text(encoding="utf8"))["clips"]
    with TemporaryDirectory() as tmp:
        root = Path(tmp)
        files = []
        for entry in clips:
            name = entry["name"]
            if (
                not name.isascii()
                or not name.replace("-", "").replace("_", "").isalnum()
            ):
                raise ValueError("Invalid clip name")
            src = name + ".mp4"
            duration = entry["frames"] / 30
            if not 0 < duration < 86400:
                raise ValueError("Invalid duration")
            for offset in sorted(
                {
                    max(0, min(duration - 4, frame / 30 - 2))
                    for frame in entry["compareFrames"]
                }
            ):
                part = root / f"pair{len(files)}.mp4"
                subprocess.run(
                    [
                        "ffmpeg",
                        "-nostdin",
                        "-v",
                        "error",
                        "-ss",
                        str(offset),
                        "-i",
                        before / src,
                        "-ss",
                        str(offset),
                        "-i",
                        after / src,
                        "-t",
                        "4",
                        "-filter_complex",
                        "[0:v]scale=540:960,setsar=1[l];[1:v]scale=540:960,setsar=1[r];[l][r]hstack=shortest=1[v]",
                        "-map",
                        "[v]",
                        "-map",
                        "1:a:0",
                        "-c:v",
                        "libx264",
                        "-preset",
                        "veryfast",
                        "-crf",
                        "17",
                        "-c:a",
                        "aac",
                        part,
                    ],
                    check=True,
                )
                files.append("file " + part.name)
        (root / "list.txt").write_text("\n".join(files), encoding="ascii")
        subprocess.run(
            [
                "ffmpeg",
                "-nostdin",
                "-v",
                "error",
                "-n",
                "-f",
                "concat",
                "-i",
                root / "list.txt",
                "-c",
                "copy",
                "-movflags",
                "+faststart",
                destination,
            ],
            check=True,
        )


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    for key in ["before", "after", "destination"]:
        p.add_argument(key, type=Path)
    a = p.parse_args()
    compare(a.before, a.after, a.destination)
