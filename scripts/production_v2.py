"""Nyuwanlex V4. Render approved edits, preserving the smart-crop timeline."""

import argparse
from functools import lru_cache
import hashlib
import itertools
import json
import math
import os
import re
import shutil
import subprocess as sp
from pathlib import Path

import cv2 as cv
import numpy as np
import ai_detail
import video_matte
import subject_motion
import gesture_light
import gesture_review
import asset_catalog
import visual_audit
import caption_check
import kinetic
import on_footage
import kinetic_rig
import plate_motion
import stagecraft
import shot_type
import motion_proof
import creative_render
from photo_editorial import paint_photo, paint_type, prepare_photo
from adaptive import SPORTS, compose, readable, stack
from motion_director import MotionRequired, direct
from motion_review import opportunities, blockers, review_batch
from editorial_motion import editorial, validate_editorial
from story_motion import ACTIONS, scene, translation_only, validate_layers
from sports_scenes import DURATIONS, paint
from media_prep import cmd_smart_crop, check_work_path
import screen_share
from v2_captions import (
    align,
    caption,
    layout,
    norm,
    put,
    put_subtitle,
    timed_captions,
    watermark,
)
from v2_motion import EFFECTS, crop, effect
from illustrated_motion import ILLUSTRATIONS, illustrate
import podcast_direction as direction
from podcast_overlay import caption_shade, paint as paint_accent

FPS = 30


def save(path, data):
    path.write_text(
        json.dumps(data, indent=2, ensure_ascii=False, allow_nan=False), encoding="utf8"
    )


def read(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def ffmpeg(*args):
    sp.run(["ffmpeg", "-nostdin", "-loglevel", "error", "-y", *args], check=True)


def prepare(clip, base, edit):
    src = base / clip["source"]
    cuts = clip.get("cuts")
    # Do not let apad hide a truncated download at the end of a source.
    if cuts:
        audio = json.loads(
            sp.check_output(
                [
                    "ffprobe",
                    "-v",
                    "error",
                    "-select_streams",
                    "a:0",
                    "-show_entries",
                    "stream=start_time,duration",
                    "-of",
                    "json",
                    src,
                ]
            )
        )["streams"]
        if not audio:
            raise ValueError("Source has no audio")
        if "duration" in audio[0]:
            start = float(audio[0].get("start_time", 0))
            end = start + float(audio[0]["duration"])
            if any(a < start - 0.1 or b > end + 0.1 for a, b in cuts):
                raise ValueError("Incomplete source audio for selected cuts")
        source_words = clip.get("sourceWords", [])
        if isinstance(source_words, str):
            source_words = read(base / source_words)["words"]
        for a, b in cuts:
            for word in source_words:
                if any(
                    word["startSec"] + 0.03 < edge < word["endSec"] - 0.03
                    for edge in (a, b)
                ):
                    raise ValueError(
                        f"Cut {a}-{b} splits a source word: {word['word']}"
                    )
    if not cuts:
        ffmpeg(
            "-i",
            src,
            "-map",
            "0:v:0",
            "-map",
            "0:a:0",
            "-vf",
            "fps=30",
            "-ar",
            "48000",
            "-c:v",
            "libx264",
            "-preset",
            "veryfast",
            "-crf",
            "12",
            "-c:a",
            "aac",
            "-b:a",
            "256k",
            edit,
        )
        return
    args = []
    filters = []
    for i, (start, end) in enumerate(cuts):
        if not 0 <= start < end or not math.isfinite(end):
            raise ValueError("Invalid cut")
        n = round((end - start) * FPS)
        if n < 1:
            raise ValueError("Empty cut")
        args += ["-ss", str(start), "-t", str(n / FPS), "-i", src]
        filters.extend(
            [
                f"[{i}:v]fps=30,trim=end_frame={n},setpts=PTS-STARTPTS[v{i}]",
                f"[{i}:a]aresample=48000,apad,atrim=end_sample={n * 1600},asetpts=PTS-STARTPTS[a{i}]",
            ]
        )
    filters.append(
        "".join(f"[v{i}][a{i}]" for i in range(len(cuts)))
        + f"concat=n={len(cuts)}:v=1:a=1[v][a]"
    )
    ffmpeg(
        *args,
        "-filter_complex",
        ";".join(filters),
        "-map",
        "[v]",
        "-map",
        "[a]",
        "-c:v",
        "libx264",
        "-preset",
        "veryfast",
        "-crf",
        "12",
        "-c:a",
        "aac",
        "-b:a",
        "256k",
        edit,
    )


def intervals(items, n):
    previous = 0
    for e in items:
        a, b = [round(e[s] * FPS) for s in ("start", "end")]
        if not previous <= a < b <= n:
            raise ValueError(f"Out-of-order, overlapping or out-of-range interval: {e}")
        previous = b
        yield a, b, e


def planned_panels(track, overrides):
    """Fit a deliberately chosen speaker and reaction into the existing split layout."""
    w, h = track["width"], track["height"]
    panels = {}
    for a, b, entry in intervals(overrides, track["frames"]):
        tiles = entry.get("tiles")
        if not entry.get("reason") or not isinstance(tiles, list) or len(tiles) != 2:
            raise ValueError("Panel interval needs a reason and two tiles")
        boxes = []
        for tile in tiles:
            if (
                not isinstance(tile, list)
                or len(tile) != 3
                or any(type(v) not in (float, int) or not 0 <= v <= 1 for v in tile)
            ):
                raise ValueError("Panel tile needs normalized [centerX, centerY, height]")
            x, y, size = tile
            height = round(size * h)
            width = round(height * 1080 / 960)
            if not (2 <= height <= h and 2 <= width <= w):
                raise ValueError("Panel crop does not fit the source")
            left = min(w - width, max(0, round(x * w - width / 2)))
            top = min(h - height, max(0, round(y * h - height / 2)))
            boxes.append((left, top, width, height))
        panels.update(dict.fromkeys(range(a, b), boxes))
    return panels


def camera(track, overrides):
    n = track["frames"]
    w = track["width"]
    if (
        len(track["centerX"]) != n
        or track["fps"] != FPS
        or not track["activeSpeakerEnabled"]
    ):
        raise ValueError("Tracking does not match the edit")
    x = np.array(track["centerX"], dtype=float) / w
    if not np.isfinite(x).all():
        raise ValueError("Invalid center")
    half = track["cropWidth"] / w / 2
    x = np.clip(x, half, 1 - half)
    cuts = sorted({0, *track["cuts"], *track.get("speakerCuts", []), n})
    locked = []
    # A rapid transition or crowd can be misread as dozens of cuts.
    # Hold the previous shot across clusters of sub-200ms detections.
    start = None
    for a, b in itertools.pairwise(cuts):
        if b - a < 6:
            if start is None:
                start = a
        elif start is not None:
            if a - start >= 6:
                x[start:a] = x[start - 1] if start else x[a]
                locked.append(start)
            start = None
    for a, b in itertools.pairwise(cuts):
        section = x[a:b]
        if len(section) < 2:
            continue
        if np.ptp(section) < 0.16 * half or np.max(abs(np.diff(section))) > 0.28 * half:
            section[:] = np.median(section)
            locked.append(a)
    y = np.full(n, 0.5)
    zoom = np.ones(n)
    for a, b, e in intervals(overrides, n):
        if not e.get("reason"):
            raise ValueError("Add reason for camera override")
        if e.get("snap", False):
            a, b = [
                min(cuts, key=lambda c: abs(c - f))
                if min(abs(c - f) for c in cuts) <= 2
                else f
                for f in (a, b)
            ]
            if b <= a:
                raise ValueError("Camera interval collapsed after snapping")
        for j, k in enumerate((x, y, zoom)):
            key = ("x", "y", "zoom")[j]
            if key not in e:
                continue
            first = e[key]
            last = e.get(key + "End", first)
            if not all((1 <= v <= 4 if j == 2 else 0 <= v <= 1) for v in (first, last)):
                raise ValueError(f"Invalid {key}")
            u = np.linspace(0, 1, b - a)
            k[a:b] = first + (last - first) * u * u * (3 - 2 * u)
    poses = np.column_stack((x, y, zoom))
    jumps = [
        int(i + 1)
        for i in np.flatnonzero(np.max(np.abs(np.diff(poses, axis=0)), axis=1) > 0.055)
        if i + 1 not in cuts
    ]
    return poses, locked, jumps


def suspected_text(img):
    # Conservative candidate regions for review, not OCR. Look for aligned, outlined glyphs.
    g = cv.cvtColor(cv.resize(img, (480, 270)), cv.COLOR_BGR2GRAY)[145:261]
    bright = cv.threshold(g, 193, 255, cv.THRESH_BINARY)[1]
    boxes = [
        cv.boundingRect(c)
        for c in cv.findContours(bright, cv.RETR_EXTERNAL, cv.CHAIN_APPROX_SIMPLE)[0]
    ]
    rows = [
        y + h
        for x, y, w, h in boxes
        if 4 <= h <= 22 and 1 <= w <= 25 and 0.16 < w / h < 2.3
    ]
    return any(sum(abs(y - z) < 2 for z in rows) >= 10 for y in rows)


def validate_pose(values):
    x, y, z = values
    if not (0 <= x <= 1 and 0 <= y <= 1 and 1 <= z <= 4):
        raise ValueError("Invalid insert focus or zoom")


def insert_index(event, offset, length, count):
    """Preserve live footage cadence. Fit designed animation endpoints to the cut."""
    mode = event.get("playback", "complete" if event.get("style") else "trim")
    if mode == "trim":
        return offset
    if count < 1:
        raise ValueError("Missing animation frame count")
    return round(offset * (count - 1) / max(1, length - 1))


def events(clip, n, base):
    table = {}
    for a, b, e in intervals(clip.get("scenes", []), n):
        e = e.copy()
        kind = e["effect"]
        if "playback" in e and (kind != "video" or e["playback"] not in ("complete", "trim")):
            raise ValueError("Use complete or trim on a video insert")
        if kind == "plate":
            preset = e.get("preset", "dolly")
            if preset not in plate_motion.PRESETS:
                raise ValueError(f"Choose plate preset from {plate_motion.PRESETS}")
            if not e.get("src"):
                raise ValueError("Plate insert needs src")
            if "after" in e:
                e["after"] = base / e["after"]
                if not e["after"].is_file():
                    raise FileNotFoundError(e["after"])
            span = e["end"] - e["start"]
            if any(not (0 <= float(t) <= span) for t in e.get("beats", ())):
                raise ValueError("Plate beat timestamps must be relative within the scene span")
            if "caption" in e and not isinstance(e["caption"], str):
                raise ValueError("Plate caption must be a string")
        elif kind == "editorial":
            validate_editorial(e)
        elif kind not in EFFECTS and kind not in SPORTS and kind not in ACTIONS and kind not in ILLUSTRATIONS:
            raise ValueError("Unknown effect")
        if not e.get("reason"):
            raise ValueError("Unknown effect or missing reason")
        if kind == "custom":
            validate_layers(e.get("layers"))
        if kind in ("video", "photo") and not e.get("src"):
            raise ValueError("Insert needs src")
        if "region" in e:
            x, y, right, bottom = e["region"]
            if (
                kind != "plaster"
                or not e.get("src")
                or not (0 <= x < right <= 1 and 0 <= y < bottom <= 1)
            ):
                raise ValueError(
                    "Use region [left,top,right,bottom] on a plaster texture"
                )
        if "src" in e:
            e["src"] = base / e["src"]
            if not e["src"].is_file():
                raise FileNotFoundError(e["src"])
        for key in ("from", "to"):
            if key in e:
                validate_pose(e[key])
        if kind == "annotate":
            x, y, rx, ry = e["ellipse"]
            if not (0 < rx <= min(x, 1 - x) and 0 < ry <= min(y, 1 - y)):
                raise ValueError("Ellipse outside canvas")
        for i in range(a, b):
            table[i] = (a, b, e)
    return table


@lru_cache(1)
def detect_encoder():
    """Return h264_nvenc when a working NVIDIA encoder is available, else libx264."""
    probe = [
        "ffmpeg", "-nostdin", "-loglevel", "error", "-f", "lavfi",
        "-i", "color=c=black:s=256x256:d=0.1", "-c:v", "h264_nvenc", "-f", "null", "-",
    ]
    try:
        res = sp.run(probe, stdout=sp.DEVNULL, stderr=sp.DEVNULL, timeout=5)
        return "h264_nvenc" if res.returncode == 0 else "libx264"
    except (OSError, sp.SubprocessError):
        return "libx264"


def beat_shot_issues(brief, track, panels, n):
    """Catch behind-matte beats crossing shot cuts or split-screen panels BEFORE encoding."""
    issues = []
    cuts = set(track.get("cuts", [])) | set(track.get("speakerCuts", []))
    for b in (brief or {}).get("beats", []):
        if not b.get("behind") or b.get("kind") not in ("onfootage", "kinetic"):
            continue
        a, end = max(0, round(b["start"] * FPS)), min(n, round(b["end"] * FPS))
        if any(j in panels for j in range(a, end)):
            issues.append(f"{b.get('mode', b['kind'])} [{b['start']:.2f}..{b['end']:.2f}s] hits split-screen panel; move to single shot.")
        crossed = [c for c in cuts if a < c < end]
        if crossed:
            issues.append(f"{b.get('mode', b['kind'])} [{b['start']:.2f}..{b['end']:.2f}s] crosses shot cut at {min(crossed)/FPS:.2f}s; trim before cut.")
    return issues


def plate_cues(scenes, enabled=True):
    """Add subtle synced whoosh/sub cues for inline 2.5D plate inserts unless silenced."""
    if not enabled:
        return []
    out = []
    for s in scenes:
        if s.get("effect") != "plate" or s.get("sfx") is False or s.get("cues"):
            continue
        start, end = float(s["start"]), float(s["end"])
        out.append(dict(start=start, end=min(end, start + 0.38), sound="whoosh"))
        if s.get("preset") == "impact-beats":
            for bt in s.get("beats", ()):
                t = start + float(bt)
                if start <= t < end:
                    out.append(dict(start=t, end=min(end, t + 0.28), sound="sub"))
    return out


def prepare_plates(table, work, profile=None, fallback_accent="#E85A34"):
    """Render inline effect='plate' scenes once into cached 2.5D MP4s and expose them as video inserts."""
    accent_default = (profile or {}).get("accent") or fallback_accent
    resolved = {}
    out = {}
    for i, (a, b, e) in table.items():
        if e["effect"] != "plate":
            out[i] = (a, b, e)
            continue
        if a not in resolved:
            src = Path(e["src"])
            st = src.stat()
            after = Path(e["after"]) if "after" in e else None
            aft_meta = (str(after), after.stat().st_size, after.stat().st_mtime_ns) if after else None
            preset = e.get("preset", "dolly")
            accent = e.get("accent", accent_default)
            caption = e.get("caption")
            beats = tuple(float(t) for t in e.get("beats", ()))
            surge = bool(e.get("surge", False))
            seed = int(e.get("seed", 42))
            frames = max(1, b - a)
            key = hashlib.sha1(
                json.dumps(
                    [str(src), st.st_size, st.st_mtime_ns, aft_meta, preset, frames, accent, caption, beats, surge, seed],
                    sort_keys=True,
                ).encode("utf-8")
            ).hexdigest()[:12]
            mp4 = work / f"plate-{key}.mp4"
            if not mp4.is_file():
                plate_motion.render_plate(
                    src,
                    mp4,
                    preset=preset,
                    duration=frames / FPS,
                    plate_after=after,
                    beats=beats,
                    caption=caption,
                    accent=accent,
                    surge=surge,
                    seed=seed,
                    fade=False,
                )
            resolved[a] = {**e, "effect": "video", "src": mp4, "playback": "complete", "join": e.get("join", "blur")}
        out[i] = (a, b, resolved[a])
    return out


def build_audio_filter(mixes):
    """Build FFmpeg audio filter graph with optional speech sidechain ducking (duck=true)."""
    filters = []
    ducked = [j for j, m in enumerate(mixes, 2) if m.get("duck")]
    voice_label = "[1:a]"
    if ducked:
        splits = "".join(f"[sc{k}]" for k in range(len(ducked)))
        filters.append(f"[1:a]asplit={len(ducked) + 1}[vmain]{splits}")
        voice_label = "[vmain]"
    sc_i = 0
    labels = []
    for j, mix in enumerate(mixes, 2):
        start = float(mix.get("at", 0))
        vol = float(mix.get("gain", 0.09))
        if not 0 <= start < 86400 or not 0 <= vol <= 1:
            raise ValueError("Audio mix out of range")
        lbl = f"[m{j}]"
        filters.append(f"[{j}:a]volume={vol},adelay={round(start * 1000)}:all=1{lbl}")
        if mix.get("duck"):
            dlbl = f"[md{j}]"
            filters.append(
                f"{lbl}[sc{sc_i}]sidechaincompress=threshold=0.04:ratio=6:attack=25:release=320{dlbl}"
            )
            lbl = dlbl
            sc_i += 1
        labels.append(lbl)
    chain = voice_label + "".join(labels)
    if labels:
        chain += f"amix=inputs={len(labels) + 1}:duration=first:normalize=0,"
    # Keep audio timestamps continuous after loudnorm to avoid delaying the last words.
    filters.append(chain + "loudnorm=I=-14:TP=-1.5:LRA=9,aresample=48000,asetpts=N/SR/TB[a]")
    return ";".join(filters)


def encoder(edit, path, clip, base, codec, preview):
    if codec == "auto":
        codec = detect_encoder()
    args = [
        "ffmpeg",
        "-y",
        "-loglevel",
        "error",
        "-f",
        "rawvideo",
        "-pixel_format",
        "bgr24",
        "-s",
        "1080x1920",
        "-r",
        "30",
        "-i",
        "pipe:0",
        "-i",
        edit,
    ]
    mixes = clip.get("mix", [])
    for mix in mixes:
        args += ["-i", str(base / mix["src"])]
    args += [
        "-filter_complex",
        build_audio_filter(mixes),
        "-map",
        "0:v",
        "-map",
        "[a]",
        "-c:a",
        "aac",
        "-b:a",
        "256k",
        "-ar",
        "48000",
        "-ac",
        "2",
        "-c:v",
        codec,
    ]
    args += (
        ["-preset", "veryfast" if preview else "fast", "-crf", "18" if preview else "16"]
        if codec == "libx264"
        else ["-preset", "p5", "-cq", "21" if preview else "19", "-b:v", "0"]
    )
    if preview:
        args += ["-vf", "scale=540:960"]
    return sp.Popen(
        [
            *args,
            "-color_primaries",
            "bt709",
            "-color_trc",
            "bt709",
            "-colorspace",
            "bt709",
            "-bsf:v",
            "h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1",
            "-pix_fmt",
            "yuv420p",
            "-movflags",
            "+faststart",
            path,
        ],
        stdin=sp.PIPE,
    )


def spoken_check(clip, edit, subs, work, strict):
    """Compare the captions with the edited voice before anything is drawn."""
    try:
        words = caption_check.listen(edit, clip.get("listenLang", "auto"), clip.get("listenModel", "small"),
                                     cache=work.parent.parent)
    except (ImportError, OSError) as err:
        save(work / "caption-check.json", dict(manual=str(err), review="Compare every caption with the voice by hand."))
        print(f"Caption check unavailable. Listen by hand: {err}", flush=True)
        return
    issues = caption_check.check(subs, words)
    bad = caption_check.blocking(issues, clip.get("captionReview", []))
    save(work / "caption-check.json", dict(issues=issues, blocking=bad, heard=words))
    for x in issues:
        print("Caption", caption_check.tell(x), flush=True)
    if bad and strict:
        raise MotionRequired(
            f"{len(bad)} captions do not match the voice. Correct the words, retime with caption_check.py --fix, "
            f"or explain a checked row in captionReview. See {work / 'caption-check.json'}. First: "
            + caption_check.tell(bad[0]))


def render(clip, base, work, logo, codec, preview, used, library, scout=False):
    work.mkdir(parents=True, exist_ok=True)
    edit = work / "edit.mp4"
    track_path = work / "track.json"
    from setup_bins import ensure_yunet
    ensure_yunet(clip.get("online", True))
    src_path = (base / clip["source"]).resolve()
    stat = src_path.stat()
    pkey = hashlib.sha256(
        json.dumps([str(src_path), stat.st_size, int(stat.st_mtime), clip.get("cuts"), bool(clip.get("cleanScreenShare", True))]).encode()
    ).hexdigest()[:16]
    prep_dir = work.parent.parent / f"prep-{pkey}"
    cached_edit = prep_dir / "edit.mp4"
    cached_track = prep_dir / "track.json"
    if cached_edit.is_file() and cached_track.is_file():
        shutil.copy2(cached_edit, edit)
        shutil.copy2(cached_track, track_path)
    else:
        prepare(clip, base, edit)
        cmd_smart_crop(
            argparse.Namespace(
                input=edit,
                output=work / "unused.mp4",
                stride=3,
                focus="auto",
                focus_map="",
                dry_run=True,
                track_json=track_path,
                clean_screen=clip.get("cleanScreenShare", True),
            )
        )
        prep_dir.mkdir(parents=True, exist_ok=True)
        shutil.copy2(edit, cached_edit)
        shutil.copy2(track_path, cached_track)
    track = read(track_path)
    n = track["frames"]
    if (
        clip.get("cuts")
        and abs(n - sum(round((b - a) * FPS) for a, b in clip["cuts"])) > 1
    ):
        raise ValueError("Truncated input cut")
    poses, _, _ = camera(track, clip.get("camera", []))
    manual = np.zeros(n, dtype=bool)
    for a, b, _ in intervals(clip.get("camera", []), n):
        manual[a:b] = True
    panel_ranges = clip.get("panels", [])
    for a, b, _ in intervals(panel_ranges, n):
        manual[a:b] = True
    panels = compose(track, poses, manual, clip.get("autoSplit", True))
    panels.update(planned_panels(track, panel_ranges))
    boundaries = sorted({0, n, *track["cuts"], *track.get("speakerCuts", [])})
    locked = [
        a
        for a, b in itertools.pairwise(boundaries)
        if a not in panels and np.max(np.ptp(poses[a:b], axis=0)) < 1e-6
    ]
    jumps = [
        int(k + 1)
        for k in np.flatnonzero(np.max(np.abs(np.diff(poses, axis=0)), axis=1) > 0.055)
        if k + 1 not in boundaries and k + 1 not in panels
    ]
    if (clip.get("direction") or {}).get("camera") == "drift":
        rows = clip.get("captions")
        rows = read(base / rows) if isinstance(rows, str) else rows
        poses = kinetic.drift(poses, boundaries, panels, rows)
    panes, fades = screen_share.constrain(track, poses, panels)
    save(work / "screen-share.json", dict(panes=panes, fades=fades))
    for pane in panes:
        manual[pane["start"]:pane["end"]] = True
    save(work / "panels.json", panels)
    words = clip.get("words", [])
    if isinstance(words, str):
        words = read(base / words)["words"]
    if words and words[-1]["endSec"] > n / FPS + 0.12:
        raise ValueError("Use word times relative to the edit")
    if "captions" in clip:
        if "phrases" in clip:
            raise ValueError("Choose captions or phrases")
        rows = clip["captions"]
        subs = timed_captions(
            read(base / rows) if isinstance(rows, str) else rows, n / FPS
        )
    else:
        subs = align(words, clip.get("phrases"))
        if clip.get("autoCaptions", True):
            subs = readable(subs, words, n / FPS)
    save(work / "captions.json", subs)
    if subs:
        spoken_check(clip, edit, subs, work, strict=not (preview or scout))
    asset_catalog.shortlist(clip,subs,work)
    hands=[]
    if scout or subs:
        try:
            gkey = hashlib.sha256(
                json.dumps([clip.get("source"), clip.get("cuts"), n, sorted(panels.keys())]).encode()
                + poses.round(3).tobytes()
            ).hexdigest()[:16]
            gcache = work.parent.parent / f"gestures-{gkey}.json"
            if not scout and gcache.is_file():
                hands = read(gcache)
            else:
                hands = gesture_review.scan(edit, poses, panels, set(boundaries), subs, work, clip.get("online", True))
                save(gcache, hands)
        except (ImportError,FileNotFoundError) as err:
            if scout or any(b.get("gesture")=="auto" for b in (clip.get("direction") or {}).get("beats",[])):
                raise MotionRequired(f"Install requirements-v2.txt and run --scout online once. {err}") from err
            save(work/"manual-hand-review.json",dict(reason=str(err),review="Check hand action on the final crop manually."))
            print(f"Hand detector unavailable. Inspect crop manually: {err}",flush=True)
        save(work/"gestures.json",hands)
        if scout:
            print(f"{work}: {len(hands)} hand tracks. Review gestures.json and hands.jpg when present.")
            return
    proposals = direction.propose(subs, used)
    dialogue = words or [
        dict(word=word, startSec=t, endSec=end)
        for row in subs
        for word, t, end in zip(row["text"].split(), row["times"], row["times"][1:] + [row["end"]])
    ]
    brief = clip.get("direction")
    if brief is None:
        brief = direction.automatic(clip, proposals, dialogue, used)
    if "scenes" not in clip:
        scenes = [] if brief is not None and "visuals" not in clip else direct(
            clip, dialogue, n / FPS, used, base, work, library
        )
        clip = dict(clip, scenes=scenes)
    if brief is not None:
        gesture_review.resolve(brief,hands)
        direction.validate(brief, subs, n/FPS, clip["scenes"])
        clip = dict(clip, direction=brief)
    critique=gesture_review.critique(brief or {},clip["scenes"],hands)
    beats = (brief or {}).get("beats", [])
    if any(b["kind"]=="kinetic" for b in beats):
        beats = kinetic.link(beats, brief, stagecraft.delivery(stagecraft.audio(edit), subs))
    lanes = gesture_review.caption_lanes(subs,beats)
    critique["raisedCaptionRows"]=sorted(lanes)
    if not scout and not preview:
        shot_probs = beat_shot_issues(brief, track, panels, n)
        if shot_probs:
            critique["issues"].extend(shot_probs)
    save(work/"combination.json",critique)
    if critique["issues"] and not preview:
        raise MotionRequired(" ".join(critique["issues"])+f" See {work}")
    if any("study" in s for s in clip["scenes"]):
        from scene_examples.studies import materialize
        clip = dict(clip, scenes=materialize(clip["scenes"],work))
    save(work / "scenes.json", clip["scenes"])
    table = events(clip, n, base)
    review = opportunities(words, subs, clip["scenes"], used)
    review.update(proposals=proposals, direction=brief)
    props={b["start"]:subject_motion.load_prop(base/b["prop"]) for b in beats if b.get("mode")=="object" and b["kind"]=="surround"}
    # A title keeps one timing reference even if a caption changes underneath it.
    cue_rows = {b["start"]: next((row for row in subs if
                row["times"][0] - 0.02 <= b["start"] < row["end"]), None)
                for b in beats if b["kind"] in ("headline", "echo")}
    art = (brief or {}).get("art")
    mixed = bool(clip.get("mix"))
    profile = clip.get("_profile") or {}
    table = prepare_plates(table, work, profile, (brief or {}).get("accent", "#E85A34"))
    foley = creative_render.soundbed(
        beats
        + creative_render.insert_cues(clip["scenes"])
        + kinetic.cues(beats, subs)
        + on_footage.cues(beats, enabled=bool(profile.get("autoSfx", True)))
        + kinetic_rig.rig_cues(beats, subs, enabled=bool(profile.get("autoSfx", True)))
        + plate_cues(clip["scenes"], enabled=bool(profile.get("autoSfx", True))),
        work / "foley.wav",
    )
    if foley:
        clip = dict(clip,mix=[*clip.get("mix",[]),foley])
    rms_env = on_footage.audio_rms(edit, n, FPS) if any(b["kind"] == "onfootage" and on_footage.canonical_mode(b.get("mode")) == "strip-suara" for b in beats) else None
    edge_det = face_edge_detector()
    photos = {b["start"]:prepare_photo(base,b) for b in beats if "photo" in b}
    accents = {i:e for a,b,e in intervals(beats,n) for i in range(a,b)}
    save(work / "direction.json", brief)
    save(work / "motion-review.json", review)
    title = clip.get("title", "")
    title_y = clip.get("titleY", 228)
    if type(title_y) is not int or not 64 <= title_y <= 1000:
        raise ValueError("titleY must be an integer between 64 and 1000")
    for s in subs:
        layout(s["text"], max_size=60)
    keys = frozenset(
        norm(w) for word in clip.get("highlight", []) for w in word.split()
    )
    head = caption(title, keys, title=True) if title else None
    save(work / "camera.json", poses.round(6).tolist())
    ai = ai_detail.prepare(edit, work, track, poses, panels, table,
                           "off" if preview else clip.get("aiUpscale", "auto"),
                           clip.get("aiGpu"))
    save(work / "ai-frames.json", ai)

    def encode(path, retry):
        proof = motion_proof.Proof(beats,clip["scenes"])
        placements = {}
        previous = None
        matte_review = []
        masks = {}
        clearance = 0
        region = None
        v = cv.VideoCapture(str(edit))
        extra = None
        backdrop = None
        idx = -1
        flags = []
        proc = encoder(edit, path, clip, base, codec, preview)
        try:
            portraits = screen_share.portraits(v, poses, fades, crop)
            for i, (x, y, z) in enumerate(poses):
                im, transition = next(portraits)
                if i % 15 == 0 and suspected_text(im):
                    flags.append(i)
                split = i in panels
                frame = transition if transition is not None else stack(im, panels[i]) if split else crop(im, x, y, z)
                if transition is None and retry and wider[i]:
                    frame = recenter_crop(im, x, y, z, edge_det)
                elif transition is None and i in ai:
                    ai_detail.blend(frame, im.shape, poses[i], work, i, ai[i])
                if art:
                    creative_render.grade(frame,art)
                if i in table:
                    a, b, e = table[i]
                    asset = None
                    if e["effect"] == "video":
                        if i == a:
                            extra = cv.VideoCapture(str(e["src"]))
                            if abs(extra.get(cv.CAP_PROP_FPS) - FPS) > 0.01:
                                raise ValueError("Convert B-roll to 30fps")
                            count = int(extra.get(cv.CAP_PROP_FRAME_COUNT))
                            pos = -1
                        target = insert_index(e, i-a, b-a, count)
                        while pos < target:
                            ok, held = extra.read()
                            if not ok:
                                raise ValueError("B-roll too short")
                            pos += 1
                        asset = held.copy()
                        if i == b - 1:
                            extra.release()
                            extra = None
                    if e["effect"] in ILLUSTRATIONS:
                        frame = illustrate(e["effect"], (i-a)/max(1,b-a-1))
                        split = False
                    elif e["effect"] == "editorial":
                        frame = editorial(e, i / FPS)
                        split = False
                    elif e["effect"] in ACTIONS:
                        frame = scene(e, (i - a) / max(1, b - a - 1), frame)
                        if e["effect"] != "custom":
                            split = False
                    elif e["effect"] in SPORTS:
                        index = SPORTS.index(e["effect"])
                        d = DURATIONS[index]
                        paint(index + 1, d * (i - a) / max(1, b - a - 1), d, frame)
                        if index != 3:
                            split = False
                    else:
                        original = frame
                        frame = effect(e, (i - a) / max(1, b - a - 1), frame, asset)
                        if e["effect"]=="video":
                            if e.get("composite"):
                                from scene_examples.studies import composite
                                frame = composite(original,frame,e["composite"],(i-a)/max(1,b-a-1))
                            mode = e.get("join","develop" if "study" in e and b-a>=30 else "blur" if art and b-a>=30 else "cut")
                            # A returning iris has already revealed the source.
                            exiting = e.get("composite")=="iris" and (i-a)/max(1,b-a-1)>.61
                            frame = creative_render.join_shot(original,frame,mode,(i-a)/FPS,
                                                              (b-1-i)/FPS if b<n and not exiting else 1.)
                        if e["effect"] in ("photo", "video"):
                            split = False
                t = i / FPS
                beat = accents.get(i)
                matte = None
                if beat and beat.get("behind"):
                    if i == round(beat["start"]*FPS):
                        end = round(beat["end"]*FPS)
                        reader = cv.VideoCapture(str(edit))
                        def shots():
                            reader.set(cv.CAP_PROP_POS_FRAMES,i)
                            for j in range(i,end):
                                ok,raw = reader.read()
                                if not ok:
                                    raise ValueError(f"Missing matte frame {j}")
                                yield j, crop(raw,*poses[j])
                        try:
                            if any(j in panels or (retry and wider[j]) for j in range(i,end)):
                                raise ValueError("preserve split or wider framing")
                            height = 1320 if "photo" in beat else (1920 if beat.get("plate") else 1200) if beat["kind"]=="kinetic" else (1200 if on_footage.canonical_mode(beat.get("mode"))=="lapis-judul" else 860) if beat["kind"]=="onfootage" else 760 if beat.get("display") else 615
                            # A camera set by hand may ignore the tracker, so only a real jump of the frame counts.
                            cuts = set(track["cuts"]) | {c for c in range(max(1,i),end) if abs(poses[c][0]-poses[c-1][0]) > .03}
                            live = beat["kind"]=="surround"
                            crossed = [c for c in cuts if i < c < end]
                            if beat["kind"] in ("kinetic","onfootage") and crossed:
                                raise ValueError(f"the beat would jump to another shot, end the beat by {min(crossed)/FPS:.2f}s")
                            gesture = beat.get("gesture")
                            hand_window = (round(gesture[0][0]*FPS),round(gesture[-1][0]*FPS)+3) if gesture else None
                            masks, quality = video_matte.check(
                                shots(), cuts, model=video_matte.session(clip.get("online", True)),
                                height=subject_motion.HEIGHT if live else height,hand_window=hand_window,
                                min_headroom=0 if live else 285 if beat["kind"]=="kinetic" else 150 if beat["kind"]=="onfootage" else 198)
                            if live and not quality["issues"]:
                                trajectory, info = subject_motion.track(masks,beat["mode"],beat.get("label"),cuts)
                                if "gesture" in beat:
                                    gesture_light.verify(masks,beat["gesture"])
                                    info["gestureSamples"]=len(beat["gesture"])
                                quality["placement"]=info
                        except Exception as error:
                            quality = dict(issues=[[i,str(error)]])
                        finally:
                            reader.release()
                        matte_review.append(dict(start=i,**quality))
                        if quality["issues"]:
                            masks = {}
                        clearance = quality.get("headroom",0)
                    if i in masks:
                        matte = video_matte.refine(frame,masks.pop(i),beat.get("keep"))
                    else:
                        # Keep the spoken caption, never expose an unmasked title over a face.
                        beat = None
                if brief and subs and i not in table:
                    caption_shade(frame,split)
                while idx + 1 < len(subs) and subs[idx + 1]["times"][0] <= t + 0.02:
                    idx += 1
                baseline = None
                if i in proof.frames and proof.frames[i]["type"]=="type":
                    baseline = cv.resize(frame,(108,192),interpolation=cv.INTER_AREA)
                if beat:
                    active = subs[idx]["text"] if idx >= 0 and t < subs[idx]["end"] else ""
                    color = beat.get("accent",brief.get("accent","#ffcc53"))
                    if beat["kind"]=="surround":
                        if baseline is not None:
                            original_live=frame.copy()
                        subject_motion.paint(frame,beat,t,matte,trajectory[i],color,props.get(beat["start"]))
                        if baseline is not None:
                            check=gesture_review.evidence(original_live,frame,matte)
                            matte_review[-1].setdefault("visibility",[]).append(dict(frame=i,**check))
                    elif beat["kind"]=="onfootage":
                        rig_style = kinetic_rig.resolve_rig_style(beat, active)
                        if rig_style and rig_style != "kolase-tangan":
                            kinetic_rig.paint_rig(frame, {**beat, "rigStyle": rig_style}, t, color, matte, clearance, subs=subs)
                        else:
                            on_footage.paint(
                                frame, beat, t, color, matte,
                                rms_env[i] if rms_env is not None else 0.35, clearance,
                                dim=float(profile.get("dimOnBehind", 0.0)),
                                zoom_pulse=float(profile.get("zoomPulse", 0.0)),
                                online=bool(clip.get("online", True)),
                            )
                    elif beat["kind"]=="kinetic":
                        background = None
                        if beat.get("backdrop","").startswith("scene:"):
                            background = stagecraft.place(beat["backdrop"][6:],t-beat["start"],color)
                        elif "backdrop" in beat:
                            if i == round(beat["start"]*FPS):
                                if backdrop is not None:
                                    backdrop.release()
                                src = (base / beat["backdrop"]).resolve()
                                if not src.is_file():
                                    raise FileNotFoundError(src)
                                backdrop = cv.VideoCapture(str(src))
                                if abs(backdrop.get(cv.CAP_PROP_FPS)-FPS) > .01:
                                    raise ValueError("Motion backdrop must be 30 fps")
                            ok, background = backdrop.read()
                            if not ok or background.shape != frame.shape:
                                raise ValueError("Supply a full length 1080x1920 motion backdrop")
                        if beat["stage"]=="card" and i == round(beat["start"]*FPS):
                            region = kinetic.head(frame)
                        kinetic.paint(frame,beat,subs,t,color,matte,clearance,region,
                                      1060 if logo and 1000 < logo[1] < 1400 else 1380, background)
                    elif "photo" in beat:
                        paint_photo(frame,beat,t,color,photos[beat["start"]],matte,clearance)
                    elif beat["kind"] in ("headline","echo"):
                        key = (beat["start"],split)
                        if key not in placements:
                            placements[key] = shot_type.stage(frame,beat,split,clearance,matte,previous)
                            if split and norm(active)!=norm(beat.get("kicker","")+beat.get("label",beat["anchor"])):
                                placements[key].update(y=732,height=104)
                        paint_type(frame,beat,t,color,split,matte,clearance,placements[key],
                                   row=cue_rows[beat["start"]])
                    else:
                        paint_accent(frame,beat,t,color,split,active,matte)
                proof.record(i,frame,baseline)
                if i+1 in accents and i not in accents:
                    previous = frame.copy()
                spelled = beat and ((beat["kind"]=="kinetic" and beat["stage"]!="behind") or kinetic_rig.replaces_subtitle(beat, active))
                if idx >= 0 and t < subs[idx]["end"] and not spelled and not (
                    beat and beat["kind"] in ("echo","headline","location")
                    and norm(subs[idx]["text"]) in (
                        norm(beat.get("kicker","")+beat.get("label",beat["anchor"])),
                        norm(beat.get("label",beat["anchor"])+beat.get("kicker","")) if "photo" in beat else None)
                ):
                    put_subtitle(
                        frame,
                        subs,
                        idx,
                        t,
                        keys,
                        x=66,
                        y=845 if split else lanes.get(idx,1190),
                        max_size=60,
                    )
                if head and not split and t < 2.35:
                    put(frame, 36, title_y, head)
                if logo:
                    put(frame, *logo)
                proof.record_composite(i,frame)
                proc.stdin.write(frame.data)
        finally:
            v.release()
            if backdrop is not None:
                backdrop.release()
            if extra is not None:
                extra.release()
            proc.stdin.close()
            code = proc.wait()
        if code:
            raise RuntimeError(f"Encoder failed: {code}")
        result, signature = audit(path, track, clip, locked, jumps, flags, subs, preview)
        proof.sheet(work/("retry-design.jpg" if retry else "design.jpg"))
        proof.sheet(work/("retry-composite.jpg" if retry else "composite.jpg"), composite=True)
        result["visualProof"] = proof.log
        result["aiDetailFrames"] = sum(not retry or not wider[i] for i in ai)
        result["placements"] = list(placements.values())
        for check in matte_review:
            if "placement" in check:
                check["issues"].extend([check["start"],msg] for msg in gesture_review.inspect(check.get("visibility",[])))
        result["matteReview"] = matte_review
        result["combination"]=critique
        return result, signature

    path = work / "render.mp4"
    report, sig = encode(path, False)
    report["visuals"] = [
        {
            key: e[key]
            for key in (
                "effect",
                "style",
                "palette",
                "subject",
                "reason",
                "credit",
                "origin",
                "artwork",
                "fingerprint",
            )
            if key in e
        }
        for e in clip["scenes"]
    ]
    report["splitFrames"] = len(panels)
    report["captionMaxSize"] = 60
    report["boundaryReview"] = {
        "first": subs[0]["text"] if subs else None,
        "last": subs[-1]["text"] if subs else None,
        "tightEnd": bool(words and n / FPS - words[-1]["endSec"] < 0.12),
        "cuts": clip.get("cuts", []),
    }
    edges = retry_edge_frames(report["inspectFaceEdges"], (brief or {}).get("quiet") or [])
    if edges and clip.get("retryEdges", False):
        wider = np.zeros(n, dtype=bool)
        cuts = sorted({0, n, *track["cuts"], *track.get("speakerCuts", [])})
        for a, b in itertools.pairwise(cuts):
            if (
                not manual[a:b].any()
                and a not in panels
                and any(a <= k < b and k not in table for k in edges)
            ):
                wider[a:b] = True
        if wider.any():
            backup = work / "first-review.jpg"
            (work / "review.jpg").replace(backup)
            candidate = work / "retry.mp4"
            new, new_sig = encode(candidate, True)
            if new["inspectFaceEdges"] is not None and set(
                new["inspectFaceEdges"]
            ) < set(edges):
                candidate.replace(path)
                if (work / "retry-design.jpg").exists():
                    (work / "retry-design.jpg").replace(work / "design.jpg")
                    (work / "retry-composite.jpg").replace(work / "composite.jpg")
                if (work / "retry-motion.jpg").exists():
                    (work / "retry-motion.jpg").replace(work / "motion-review.jpg")
                backup.unlink()
                new.update(
                    visuals=report["visuals"],
                    splitFrames=len(panels),
                    captionMaxSize=60,
                    boundaryReview=report["boundaryReview"],
                )
                report, sig = new, new_sig
                report["widerFrames"] = int(wider.sum())
            else:
                backup.replace(work / "review.jpg")
                candidate.unlink()
                (work / "retry-motion.jpg").unlink(missing_ok=True)
            report["initialFaceEdges"] = edges
    # Retain coordinates for review, but release large tiles after any retry.
    for index in ai:
        (work / "ai-detail" / f"{index:06}.png").unlink(missing_ok=True)
    report["motionCandidates"] = len(review["candidates"])
    report["insertReview"] = visual_audit.inspect(clip["scenes"], base)
    report["direction"] = brief
    report["composition"] = direction.composition(brief or {}, clip["scenes"], n/FPS)
    report["creativeReview"] = creative_render.review(brief,report,clip["scenes"],mixed)
    report["inspectTranslation"] = [
        e["start"] for e in clip["scenes"]
        if e["effect"] == "custom" and translation_only(e["layers"])
    ]
    report["motionStyles"] = [v.get("style") or v["effect"] for v in report["visuals"]]
    return report, sig


def retry_edge_frames(edges, quiet):
    """Ignore edge flags inside protected quiet ranges to avoid useless full re-encodes."""
    return [k for k in (edges or []) if not any(a <= k / FPS < b for a, b in quiet)]


def recenter_crop(frame, x, y, z, detector=None):
    """Keep full-bleed 1080x1920 by shifting horizontally toward the face and easing zoom (no blurred letterbox)."""
    h, w = frame.shape[:2]
    if detector is not None:
        _, faces = detector.detect(cv.resize(frame, (288, 512)))
        if faces is not None and len(faces):
            fx_b, fy_b, fw_b, fh_b = max(faces[:, :4], key=lambda f: f[2] * f[3])
            fx = float(fx_b + fw_b / 2) / 288.0
            if abs(fx - x) < 0.30:
                x = float(np.clip(fx, 0.16, 0.84))
            # Relax excess zoom slightly when the face sits tight vertically
            if fy_b < 0.12 * fh_b or fy_b + fh_b > 512 - 0.12 * fh_b:
                z = max(1.0, z * 0.92)
    return crop(frame, x, y, max(1.0, z))


def inset_crop(frame, x):
    """Recover horizontal space without stretching the subject."""
    h, w = frame.shape[:2]
    width = min(w, round(h * 0.72))
    left = int(np.clip(x * w - width / 2, 0, w - width))
    tile = cv.resize(frame[:, left : left + width], (1080, round(1080 * h / width)), interpolation=cv.INTER_CUBIC)
    if len(tile) >= 1920:
        return crop(frame, x, 0.5, 1)
    canvas = cv.resize(
        cv.GaussianBlur(cv.resize(tile, (27, 48)), (11, 11), 0), (1080, 1920)
    )
    canvas //= 2
    offset = (1920 - len(tile)) // 2
    canvas[offset : offset + len(tile)] = tile
    return canvas


def face_edge_detector():
    model = (
        Path(__file__).resolve().parents[1]
        / "bin/models/face_detection_yunet_2023mar.onnx"
    )
    if not model.exists() or not hasattr(cv, "FaceDetectorYN"):
        return None
    return cv.FaceDetectorYN.create(str(model), "", (288, 512), 0.65, 0.3, 10)


def near_edge(detector, frame):
    """Flag tight portrait crops for visual review, including stacked shots."""
    _, faces = detector.detect(cv.resize(frame, (288, 512)))
    if faces is None:
        return False
    return any(
        w >= 38 and min(x, 288 - x - w, y, 512 - y - h) < 0.08 * w
        for x, y, w, h in faces[:, :4]
    )


def motion_check(row, motion):
    """Advisory only. Deliberate holds and dialogue cuts require editorial judgement."""
    crops = [motion[j][48:194, 8:172] for j in row]
    changes = [
        round(float(np.mean(cv.absdiff(a, b).max(axis=2) > 20)), 4)
        for a, b in itertools.pairwise(crops)
    ]
    return dict(startFrame=row[0], endFrame=row[-1], changedArea=changes,
                inspectHold=sum(x < .01 for x in changes) >= 4,
                inspectEnding=changes[-1] > .25)


def audit(path, track, clip, locked, jumps, flags, subs, preview):
    streams = json.loads(
        sp.check_output(
            ["ffprobe", "-v", "error", "-show_streams", "-of", "json", path]
        )
    )["streams"]
    video, audio = streams
    width, height = (540, 960) if preview else (1080, 1920)
    if (
        video["width"],
        video["height"],
        video["avg_frame_rate"],
        audio["codec_type"],
    ) != (width, height, "30/1", "audio") or abs(
        float(video["duration"]) - float(audio["duration"])
    ) > 0.1:
        raise ValueError(f"Invalid video/audio streams in {path}")
    detector = face_edge_detector()
    edges = []
    v = cv.VideoCapture(str(path))
    n = track["frames"]
    last = None
    frames = []
    flashes = []
    i = 0
    sample = set(np.linspace(0, n - 1, 6, dtype=int))
    for i_cut in set(track.get("speakerCuts", [])) | set(track.get("cuts", [])):
        sample.update([i_cut - 1, i_cut, i_cut + 1])
    shots = []
    for a, b, _ in intervals((clip.get("direction") or {}).get("beats", []), n):
        shots.append(np.linspace(a, b-1, 7, dtype=int).tolist())
    for a, b, e in intervals(clip.get("scenes", []), n):
        shots.append(np.linspace(a, b-1, 7, dtype=int).tolist())
        sample.update([a, (a + b) // 2, b - 1])
    motion = dict.fromkeys(i for row in shots for i in row)
    signature = []
    try:
        while True:
            ok, im = v.read()
            if not ok:
                break
            small = cv.resize(im, (54, 96), interpolation=cv.INTER_AREA)
            if last is not None and cv.absdiff(last, small).mean() > 48:
                flashes.append(i)
            last = small
            if (
                detector is not None
                and (i in sample or i % 10 == 0)
                and near_edge(detector, im)
            ):
                if not edges or i - edges[-1] >= FPS:
                    edges.append(i)
                    sample.add(i)
            if i in motion:
                motion[i] = cv.resize(im, (180,320), interpolation=cv.INTER_AREA)
            if i in sample:
                cell = cv.resize(im, (180, 320), interpolation=cv.INTER_AREA)
                cv.putText(
                    cell, str(i), (6, 310), cv.FONT_HERSHEY_SIMPLEX, 0.42, (0, 255, 255)
                )
                frames.append(cell)
            if i % 15 == 0:
                signature.append(cv.resize(small, (8, 12)).astype("f"))
            i += 1
    finally:
        v.release()
    if i != n:
        raise ValueError(f"Expected {n} frames, decoded {i}")
    if shots and not cv.imwrite(str(path.with_name("motion-review.jpg" if path.name != "retry.mp4" else "retry-motion.jpg")),
                               np.vstack([np.hstack([motion[j] for j in row]) for row in shots])):
        raise OSError("Cannot write motion review")
    while len(frames) % 5:
        frames.append(np.zeros_like(frames[0]))
    if not cv.imwrite(
        str(path.with_name("review.jpg")),
        np.vstack([np.hstack(frames[j : j + 5]) for j in range(0, len(frames), 5)]),
    ):
        raise OSError("Cannot write review sheet")
    return {
        "name": clip["name"],
        "motionReviewFrames": shots,
        "motionReview": [motion_check(row, motion) for row in shots],
        "frames": n,
        "compareFrames": sorted(
            {
                n // 2,
                *track.get("speakerCuts", []),
                *jumps,
                *[(a + b) // 2 for a, b, _ in intervals(clip.get("scenes", []), n)],
            }
        ),
        "audioSeconds": float(audio["duration"]),
        "lockedFrames": locked,
        "speakerCuts": track.get("speakerCuts", []),
        "inspectCamera": jumps,
        "inspectSourceText": flags,
        "inspectTransitions": flashes,
        "inspectFaceEdges": edges if detector is not None else None,
        "inspectFastCaptions": [
            s["text"]
            for s in subs
            if s["end"] - s["times"][0] < max(0.65, len(s["text"]) / 25)
        ],
        "effects": [e["effect"] for e in clip.get("scenes", [])],
    }, np.array(signature)


def apply_style_profile(config, clip):
    """Apply an optional channel-level styleProfile without overriding explicit clip choices."""
    raw = clip.get("styleProfile", config.get("styleProfile"))
    profile = on_footage.resolve_profile(raw)
    if not profile:
        return clip
    out = dict(clip, _profile=profile)
    brief = out.get("direction")
    if isinstance(brief, dict):
        brief = dict(brief)
        brief.setdefault("accent", profile["accent"])
        if isinstance(brief.get("art"), dict):
            art = dict(brief["art"])
            art.setdefault("shadow", profile["shadow"])
            art.setdefault("vignette", profile["vignette"])
            brief["art"] = art
        if isinstance(brief.get("beats"), list):
            brief["beats"] = [
                {**b, "mood": b.get("mood", profile["mood"])} if b.get("kind") == "onfootage" else b
                for b in brief["beats"]
            ]
        out["direction"] = brief
    return out


def podcast_layout(config, clip):
    """A four-person episode may show only one pair in each source shot."""
    if config.get("speakerCount") == 4:
        return {**clip, "autoSplit": False, "panels": []}
    return clip


def run(plan, output, codec="auto", preview=False, peers=(), scout=False, no_retry=False):
    output = output.resolve()
    check_work_path(output)
    projects = Path(__file__).resolve().parents[1] / "projects"
    if output.is_relative_to(projects) and (
        output.parent.name != "render-work" or output.parent.parent.parent != projects
    ):
        raise ValueError("Expected projects/<video-slug>/render-work/<run>")
    plan = plan.resolve()
    base = plan.parent
    config = read(plan)
    if "watermark" not in config:
        raise ValueError("Ask the user for watermark src, text, or explicit null")
    logo = watermark(config["watermark"], base)
    clips = [podcast_layout(config, clip) for clip in config["clips"]]
    if not 1 <= len(clips) <= 5:
        raise ValueError("Expected 1 to 5 clips")
    for clip in clips:
        if "upload" in clip:
            upload = clip["upload"]
            if not all(
                isinstance(upload.get(k), str) and upload[k].strip()
                for k in ("title", "description")
            ):
                raise ValueError("Upload requires title and description")
    names = [c["name"].lower() for c in clips]
    if len(set(names)) != len(names) or not all(
        re.fullmatch("[a-z0-9][a-z0-9_-]{0,79}", s) for s in names
    ):
        raise ValueError("Choose distinct, safe clip names")
    output.mkdir(parents=True, exist_ok=False)
    if scout:
        for clip in clips:
            clip.setdefault("online",config.get("online",True))
            render(clip,base,output/clip["name"],logo,codec,False,set(),None,scout=True)
        return
    group = list(dict.fromkeys([*(p.resolve() for p in peers),plan]))
    preflight = review_batch(group)
    save(output / "preflight.json",preflight)
    revisions = {}
    for row in preflight:
        issues = list(row["blockers"]) + [f["detail"] for f in row["slop"] if not f.get("reason")]
        if issues:
            revisions[row["name"]] = issues
    if revisions and not preview:
        save(output / "revision-required.json",revisions)
        raise MotionRequired(f"Revise motion before encoding. See {output / 'revision-required.json'}")
    report = {"preview": preview, "clips": [], "reviewPairs": []}
    fingerprints = []
    rendered_inserts = []
    used = set()
    library = plan.with_suffix(".motion")
    pending = []
    for clip in clips:
        name = clip["name"]
        work = output / name
        clip = direction.apply_art(apply_style_profile(config, dict(clip)))
        for key in ("online", "library", "imageProvider", "maxGeneratedPerBatch"):
            if key in config:
                clip.setdefault(key, config[key])
        if not isinstance(clip.get("online", True), bool):
            raise ValueError("online must be boolean")
        try:
            item, sig = render(
                dict(clip, retryEdges=False) if no_retry else clip,
                base, work, logo, codec, preview, used, library,
            )
        except MotionRequired as exc:
            pending.append(str(exc))
            save(output / "pending.json", pending)
            continue
        if item["direction"]:
            used.update(map(direction.design, item["direction"]["beats"]))
        elif not item["effects"] and item["motionCandidates"]:
            item["visualReview"] = "Check motion-review.json for missed relationships or document the face-only choice."
        elif not item["effects"] and "scenes" not in clip:
            item["visualReview"] = (
                "Review sensitive, short or uncaptioned footage before delivery."
            )
        for visual in item["visuals"]:
            if visual.get("style"):
                used.add(visual["style"])
            if visual.get("fingerprint"):
                used.add(visual["fingerprint"])
            if visual.get("subject"):
                used.add(visual["subject"])
            credit = visual.get("credit", {})
            for key in ("src", "sha256", "url"):
                if credit.get(key):
                    used.add(credit[key])
        used.update(item["effects"])
        duplicates = []
        for prev, other in zip(report["clips"], fingerprints):
            matches = motion_proof.compare(prev.get("visualProof",[]),item.get("visualProof",[]))
            if matches:
                item.setdefault("designReview",[]).append(dict(other=prev["name"],matches=matches))
                if any(m["block"] for m in matches):
                    duplicates.append("Repeated rendered design with "+prev["name"])
            length = min(len(other), len(sig))
            same_pattern = bool(item["effects"]) and item["motionStyles"] == prev["motionStyles"]
            similar = float(np.mean(abs(sig[:length] - other[:length]))) < 12
            repeated = direction.repetition(prev["composition"],item["composition"])
            if same_pattern or similar or repeated:
                report["reviewPairs"].append(
                    {
                        "pair": [prev["name"], name],
                        "sameEffects": same_pattern,
                        "repeatedDirection": repeated,
                        "similarFrames": similar,
                    }
                )
        fingerprints.append(sig)
        report["clips"].append(item)
        for check in item.get("matteReview", []):
            if check["issues"]:
                print(f"Review {name} frame {check['start']}: kept footage, {check['issues'][:3]}",flush=True)
        comparisons = [dict(clip=p["pair"][0],reasons=p["repeatedDirection"])
                       for p in report["reviewPairs"] if p["pair"][1]==name]
        # Generated studies have no pixels to inspect during preflight.
        entry = dict(name=name, blockers=[], insertReview=item.get("insertReview", []))
        visual_audit.enforce([entry], rendered_inserts)
        rendered_inserts.append(entry)
        problems = duplicates + entry["blockers"] + blockers(item["direction"] or {},item["composition"],comparisons)
        if any(m["issues"] for m in item.get("matteReview",[])):
            problems.append("Foreground mask skipped. Repair framing or replace the affected beat.")
        if problems:
            revisions[name] = problems
        save(output / "review.json", report)
        credits = [
            dict(clip=c["name"], **v["credit"])
            for c in report["clips"]
            for v in c["visuals"]
            if "credit" in v
        ]
        if credits:
            save(output / "credits.json", credits)
    if pending:
        raise MotionRequired("\n".join(pending))
    if revisions:
        save(output / "revision-required.json",revisions)
        if not preview:
            raise MotionRequired(f"Keep renders in work folders for revision. See {output / 'revision-required.json'}")
    for clip in clips:
        name = clip["name"]
        (output / name / "render.mp4").replace(output / (name + ".mp4"))
        if "upload" in clip and not preview:
            upload = clip["upload"]
            (output / (name + ".txt")).write_text(
                upload["title"].strip() + "\n\n" + upload["description"].strip() + "\n",
                encoding="utf8",
            )
        print("Preview" if preview else "Encoded; review visuals and audio",name,flush=True)
    if not preview and output.parent.name == "render-work":
        for item in report["clips"]:
            if item["direction"]:
                stagecraft.remember(item["name"], item["direction"], output.parents[2] / "motion-memory.json")
        from publish import prepare_review
        prepare_review(output)
    return report


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("plan", type=Path)
    parser.add_argument("--scout",action="store_true",help="Measure hands on cropped footage before authoring scenes")
    parser.add_argument("--peers",type=Path,nargs="+",default=[],help="Other plans from this batch")
    parser.add_argument(
        "output", type=Path, help="New directory for outputs and review files"
    )
    parser.add_argument(
        "--encoder", choices=["auto", "libx264", "h264_nvenc"], default="auto"
    )
    parser.add_argument(
        "--preview", action="store_true", help="Encode 540x960 review copies"
    )
    parser.add_argument(
        "--no-retry", action="store_true", help="Skip automatic second full encode for edge-frame retries"
    )
    args = parser.parse_args()
    if args.output.resolve().parent.name != "render-work" or (
        args.output.resolve().parent.parent.parent != Path(__file__).resolve().parents[1] / "projects"
    ):
        parser.error("Use projects/<video-slug>/render-work/<run> for renders and audits")
    try:
        run(args.plan, args.output, args.encoder, args.preview, args.peers, args.scout, args.no_retry)
    except MotionRequired as error:
        parser.exit(2, f"{error}\n")
