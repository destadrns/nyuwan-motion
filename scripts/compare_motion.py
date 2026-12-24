"""Create a synchronized A/B reel from two batches sharing an edit timeline."""

import argparse, json, re, subprocess, tempfile
from pathlib import Path


def compare(plan, before, after, output):
    with tempfile.TemporaryDirectory(dir=output.parent) as tmp:
        parts = []
        for c in json.loads(plan.read_text(encoding="utf-8-sig"))["clips"]:
            name = c["name"]
            if not re.fullmatch("[A-Za-z0-9_-]+", name):
                raise ValueError(name)
            beats = (c.get("direction") or {}).get("beats", [])
            events = sorted([*beats, *c.get("scenes", [])], key=lambda b: b["start"])
            until = 0
            for b in events:
                start = max(until, b["start"] - 0.18)
                end = b["end"] + 0.16
                if end - start < 0.2:
                    continue
                until = end
                part = f"p{len(parts)}.mp4"
                parts.append("file " + part)
                args = ["ffmpeg", "-nostdin", "-v", "error"]
                for folder in (before, after):
                    args += ["-ss", str(start), "-i", folder / (name + ".mp4")]
                graph = ";".join(
                    f"[{i}:v]fps=30,scale=540:960,setsar=1,pad=540:1024:0:64:color=0x101318,drawtext=text={label}:fontsize=25:fontcolor=white:x=(w-text_w)/2:y=18[v{i}]"
                    for i, label in enumerate(("AWAL", "REVISI"))
                )
                subprocess.run(
                    args
                    + [
                        "-filter_complex",
                        graph + ";[v0][v1]hstack=shortest=1[out]",
                        "-map",
                        "[out]",
                        "-map",
                        "1:a:0",
                        "-t",
                        str(end - start),
                        "-c:v",
                        "libx264",
                        "-preset",
                        "veryfast",
                        "-crf",
                        "17",
                        "-c:a",
                        "aac",
                        "-b:a",
                        "160k",
                        Path(tmp) / part,
                    ],
                    check=True,
                )
        if not parts:
            raise ValueError("No timed motion in plan")
        index = Path(tmp) / "list.txt"
        index.write_text("\n".join(parts), encoding="ascii")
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
                index,
                "-c",
                "copy",
                "-movflags",
                "+faststart",
                output,
            ],
            check=True,
        )


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    for key in ["plan", "before", "after", "output"]:
        p.add_argument(key, type=Path)
    compare(**vars(p.parse_args()))
