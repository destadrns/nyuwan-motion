"""Prepare an editorial review, then release only the reviewed MP4s."""
import argparse
import hashlib
import json
import math
import re
import shutil
import subprocess
import uuid
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def digest(path):
    with path.open("rb") as stream:
        checksum = hashlib.sha256()
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            checksum.update(chunk)
    return checksum.hexdigest()


def batch(folder):
    if folder.parent.name != "render-work" or folder.parent.parent.parent != ROOT / "projects":
        raise ValueError("Expected projects/<video-slug>/render-work/<run>")
    if any((folder / name).exists() for name in ("pending.json", "revision-required.json")):
        raise ValueError("Finish revisions before review")
    files = {p.stem: p for p in folder.glob("*.mp4")}
    if not files or any(p.resolve() != p or not re.fullmatch("[A-Za-z0-9_-]+", p.stem)
                        for p in files.values()):
        raise ValueError("Expected named master MP4s in the run directory")
    report = folder / "review.json"
    if report.exists():
        data = json.loads(report.read_text(encoding="utf-8"))
        if data["preview"] or {c["name"] for c in data["clips"]} != files.keys():
            raise ValueError("Preview or incomplete batch")
        return {c["name"]: c["boundaryReview"]["cuts"] for c in data["clips"]}
    return dict.fromkeys(files, [])


def prepare_review(folder):
    entries = {}
    for name, cuts in batch(folder).items():
        entries[name] = dict(sha256=digest(folder / (name + ".mp4")), cuts=cuts,
                             sourceOffset=0, sourceHook=None, sourcePayoffEnd=None,
                             mp4Hook=None, mp4PayoffEnd=None, hook="", payoff="",
                             observedEnding="", watchedWithAudio=False, resolved=False)
    with (folder / "payoff.json").open("x", encoding="utf-8") as stream:
        json.dump(entries, stream, indent=2)


def validate(row, duration, cuts):
    if row["watchedWithAudio"] is not True or row["resolved"] is not True:
        raise ValueError("Watch the encoded MP4 with audio and verify the resolution")
    for key in ("hook", "payoff", "observedEnding"):
        if not isinstance(row[key], str) or not row[key].strip():
            raise ValueError("Missing evidence: " + key)
    for key in ("sourceOffset", "sourceHook", "sourcePayoffEnd", "mp4Hook", "mp4PayoffEnd"):
        if type(row[key]) not in (int, float) or not math.isfinite(row[key]) or row[key] < 0:
            raise ValueError("Invalid seconds: " + key)
    if not row["sourceHook"] < row["sourcePayoffEnd"] or not row["mp4Hook"] < row["mp4PayoffEnd"] <= duration:
        raise ValueError("Hook and complete payoff must be in order and inside the MP4")
    if cuts and row["cuts"] != cuts:
        raise ValueError("Timeline differs from render")
    spans = row["cuts"] or [[0, duration]]
    for source, edit in (("sourceHook", "mp4Hook"), ("sourcePayoffEnd", "mp4PayoffEnd")):
        elapsed = 0
        position = row[source] - row["sourceOffset"]
        for start, end in spans:
            if not 0 <= start < end or not math.isfinite(end):
                raise ValueError("Invalid source span")
            if start <= position <= end and abs(elapsed + position - start - row[edit]) <= 0.05:
                break
            elapsed += round((end - start) * 30) / 30
        else:
            raise ValueError(source + " missing from edit or mapped to wrong time")


def check_master(path, row, cuts):
    if digest(path) != row["sha256"]:
        raise ValueError("MP4 changed since review preparation")
    info = json.loads(subprocess.check_output([
        "ffprobe", "-v", "error", "-show_streams", "-of", "json", path]))
    streams = {s["codec_type"]: s for s in info["streams"]}
    video = streams["video"]
    duration = float(video["duration"])
    if (video["width"], video["height"]) != (1080, 1920) or round(
            abs(duration - float(streams["audio"]["duration"])), 4) > 0.1:
        raise ValueError("Expected full resolution and matching audio")
    validate(row, min(duration, float(streams["audio"]["duration"])), cuts)
    subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-xerror", "-i", path,
                    "-map", "0:v:0", "-map", "0:a:0", "-f", "null", "-"], check=True)


def publish(folder):
    clips = batch(folder)
    rows = json.loads((folder / "payoff.json").read_text(encoding="utf-8-sig"))
    if rows.keys() != clips.keys():
        raise ValueError("Review all clips in this run")
    project = folder.parent.parent
    target = ROOT / "output" / project.name
    if target.resolve() != target:
        raise ValueError("Refusing redirected output")
    staged = folder / (".stage-" + uuid.uuid4().hex)
    staged.mkdir()
    try:
        for name, cuts in clips.items():
            copy = staged / (name + ".mp4")
            shutil.copyfile(folder / copy.name, copy)
            check_master(copy, rows[name], cuts)
        lock = project / "render-work" / ".publishing"
        lock.mkdir()
        changed = []
        try:
            target.mkdir(parents=True, exist_ok=True)
            archive = folder / ("previous-" + staged.name)
            for copy in staged.glob("*.mp4"):
                dest = target / copy.name
                backup = archive / copy.name
                if dest.exists():
                    archive.mkdir(exist_ok=True)
                    shutil.copyfile(dest, backup)
                copy.replace(dest)
                changed.append((dest, backup))
            ranges = [dict(name=name, start=row["sourceHook"], end=row["sourcePayoffEnd"])
                      for name, row in rows.items()]
            receipt = staged / "published.json"
            receipt.write_text(json.dumps(ranges, indent=2), encoding="utf-8")
            receipt.replace(folder / receipt.name)
        except BaseException:
            for dest, backup in reversed(changed):
                if backup.exists():
                    backup.replace(dest)
                else:
                    dest.unlink()
            raise
        finally:
            lock.rmdir()
    finally:
        shutil.rmtree(staged, ignore_errors=True)
    print(target)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("run", type=Path)
    parser.add_argument("--prepare", action="store_true")
    args = parser.parse_args()
    try:
        (prepare_review if args.prepare else publish)(args.run.resolve())
    except (ValueError, KeyError, OSError, subprocess.CalledProcessError) as error:
        parser.exit(2, f"Review required: {error}\n")
