"""Render a single source's Remotion list into a fresh review directory."""
import argparse
import re
import shutil
import subprocess
import tempfile
from pathlib import Path

from publish import ROOT, prepare_review


def render_list(slug):
    names = [s.strip() for s in (ROOT / "render-list.txt").read_text(
        encoding="utf-8-sig").splitlines() if s.strip()]
    if not names or len(names) > 5 or len({name.lower() for name in names}) != len(names):
        raise ValueError("Expected 1–5 distinct clip names")
    if any(not re.fullmatch("[a-zA-Z0-9_-]+", s) for s in [slug, *names]):
        raise ValueError("Invalid slug or clip name")
    work = ROOT / "projects" / slug / "render-work"
    work.mkdir(parents=True, exist_ok=True)
    run = Path(tempfile.mkdtemp(prefix="remotion-", dir=work))
    (run / "preview").mkdir()
    ffmpeg = ROOT / "bin" / "ffmpeg.exe"
    for name in names:
        master = run / (name + ".mp4")
        props = ROOT / "projects" / name / "project.json"
        subprocess.run([shutil.which("npx") or "npx", "remotion", "render", "src/index.ts",
                        "TalkingHead", master, f"--props={props}", "--gl=angle",
                        "--color-space=bt709", "--crf=16"], check=True, cwd=ROOT)
        subprocess.run([ffmpeg if ffmpeg.exists() else "ffmpeg", "-v", "error", "-i", master,
                        "-vf", "scale=540:960", "-c:v", "libx264", "-preset", "veryfast",
                        "-crf", "28", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "96k",
                        "-movflags", "+faststart", run / "preview" / master.name], check=True)
    prepare_review(run)
    print("Review MP4s and complete payoff.json:", run)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("video_slug")
    render_list(parser.parse_args().video_slug)
