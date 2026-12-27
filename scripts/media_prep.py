"""Clip Studio Media Engine: PyAV + FFmpeg NVENC + yt-dlp + Norfair face-lock + DeepFilterNet + Demucs + libass + Real-ESRGAN + RIFE."""
import argparse
import functools
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BIN_DIR = ROOT / "bin"
VENDOR_DIR = ROOT / "vendor"


def run(cmd: list[str], capture: bool = False) -> str:
    res = subprocess.run(cmd, capture_output=capture, text=True)
    if res.returncode != 0:
        if capture and res.stderr:
            sys.stderr.write(res.stderr)
        sys.exit(res.returncode)
    return res.stdout if capture else ""


@functools.lru_cache(maxsize=1)
def has_nvenc() -> bool:
    """Probe actual h264_nvenc usability (handles NVIDIA driver/FFmpeg API mismatch cleanly)."""
    res = subprocess.run(
        [
            "ffmpeg", "-hide_banner", "-loglevel", "error",
            "-f", "lavfi", "-i", "color=black:s=256x256:d=0.04",
            "-frames:v", "1", "-c:v", "h264_nvenc", "-f", "null", "-",
        ],
        capture_output=True,
        text=True,
    )
    return res.returncode == 0


def video_enc_args(cpu: bool = False) -> list[str]:
    if not cpu and has_nvenc():
        return ["-c:v", "h264_nvenc", "-preset", "p5", "-rc", "vbr", "-cq", "18", "-pix_fmt", "yuv420p"]
    return ["-c:v", "libx264", "-preset", "fast", "-crf", "18", "-pix_fmt", "yuv420p"]


def cmd_probe(args: argparse.Namespace) -> None:
    try:
        import av  # type: ignore

        with av.open(Path(args.input)) as inp:
            v = inp.streams.video[0] if inp.streams.video else None
            a = inp.streams.audio[0] if inp.streams.audio else None
            dur = float(inp.duration / av.time_base) if inp.duration else 0.0
            summary = {
                "file": str(Path(args.input).resolve()),
                "durationSec": round(dur, 3),
                "video": {
                    "width": v.width,
                    "height": v.height,
                    "fps": str(v.average_rate),
                    "codec": v.codec_context.name,
                } if v else None,
                "audio": {
                    "codec": a.codec_context.name,
                    "sampleRate": a.rate,
                    "channels": a.channels,
                } if a else None,
            }
            print(json.dumps(summary, indent=2))
            return
    except Exception:
        pass

    out = run([
        "ffprobe", "-v", "quiet", "-print_format", "json",
        "-show_format", "-show_streams", args.input,
    ], capture=True)
    data = json.loads(out)
    v = next((s for s in data.get("streams", []) if s.get("codec_type") == "video"), None)
    a = next((s for s in data.get("streams", []) if s.get("codec_type") == "audio"), None)
    print(json.dumps({
        "file": str(Path(args.input).resolve()),
        "durationSec": round(float(data.get("format", {}).get("duration", 0)), 3),
        "video": {"width": v.get("width"), "height": v.get("height"), "fps": v.get("r_frame_rate"), "codec": v.get("codec_name")} if v else None,
        "audio": {"codec": a.get("codec_name"), "sampleRate": a.get("sample_rate"), "channels": a.get("channels")} if a else None,
    }, indent=2))


def cmd_scan(args: argparse.Namespace) -> None:
    """Zero-video-download fast scan for long videos/livestreams: metadata, heatmap peaks, chapters, & subtitles."""
    out_dir = Path(args.output_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    cmd = [
        sys.executable, "-m", "yt_dlp",
        *(["--js-runtimes", "node"] if shutil.which("node") else []),
        "--skip-download", "--no-simulate",
        *(["--get-comments", "--extractor-args", "youtube:max_comments=200"] if getattr(args, "comments", False) else []),
        "--write-sub", "--write-auto-sub",
        "--sub-langs", args.sub_langs,
        "--sub-format", "vtt",
        "--dump-single-json",
        "-o", str(out_dir / "%(id)s.%(ext)s"),
        args.url,
    ]
    raw_json = run(cmd, capture=True)
    info = json.loads(raw_json)
    vid = info.get("id", "video")
    heatmap = info.get("heatmap") or []
    peaks: list[dict] = []
    for item in sorted(heatmap, key=lambda x: x.get("value", 0), reverse=True):
        st = float(item.get("start_time", 0))
        if all(abs(st - p["startSec"]) >= 60 for p in peaks):
            peaks.append({
                "startSec": round(st, 1),
                "endSec": round(float(item.get("end_time", st)), 1),
                "score": round(float(item.get("value", 0)), 3),
            })
        if len(peaks) >= 8:
            break
    subs = sorted(str(p) for p in out_dir.glob(f"{vid}*.vtt"))
    comment_times = []
    for comment in info.get("comments") or []:
        stamps = re.findall(r"(?<![\d:])(?:(\d{1,2}):)?(\d{1,3}):([0-5]\d)(?![\d:])", comment.get("text") or "")
        comment_times.extend(int(h or 0)*3600 + int(m)*60 + int(s) for h, m, s in set(stamps))
    summary = {
        "commentTimes": comment_times,
        "id": vid,
        "title": info.get("title"),
        "durationSec": info.get("duration"),
        "chapters": info.get("chapters") or [],
        "heatmapPeaks": peaks,
        "heatmap": heatmap,  # Keep adjacent peaks and quiet chapters for editorial review.
        "subtitles": subs,
    }
    scan_path = out_dir / f"{vid}.scan.json"
    scan_path.write_text(json.dumps(summary, indent=2, ensure_ascii=False), encoding="utf-8")
    print(json.dumps(summary, indent=2, ensure_ascii=False))


def cmd_download(args: argparse.Namespace) -> None:
    out_dir = Path(args.output_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    # Keep VP9/AV1 options when higher resolutions are unavailable in MP4.
    limit = f"[height<={args.max_height}]"
    fmt = f"bestvideo{limit}+bestaudio[ext=m4a]/bestvideo{limit}+bestaudio/best{limit}"
    out_tpl = str(out_dir / (f"{args.name}.%(ext)s" if args.name else "%(id)s.%(ext)s"))
    cmd = [
        sys.executable, "-m", "yt_dlp",
        *(["--js-runtimes", "node"] if shutil.which("node") else []),
        "-f", fmt,
        "--merge-output-format", "mp4",
        *(["--download-sections", f"*{args.section}"] if args.section else []),
        "-o", out_tpl,
        args.url,
    ]
    run(cmd)


def cmd_clip(args: argparse.Namespace) -> None:
    out_path = Path(args.output)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    cmd = ["ffmpeg", "-y"]
    if args.start:
        cmd += ["-ss", args.start]
    cmd += ["-i", args.input]
    if args.duration:
        cmd += ["-t", str(args.duration)]

    vf = "scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,setsar=1"
    af = "loudnorm=I=-14:TP=-1.5:LRA=11"
    cmd += [
        "-vf", vf,
        "-af", af,
        "-r", str(args.fps),
        *video_enc_args(cpu=args.cpu),
        "-c:a", "aac", "-b:a", "192k",
        "-movflags", "+faststart",
        str(out_path),
    ]
    run(cmd)
    print(f"Prepared 9:16 clip: {out_path}")


def _apply_directional_blur(img, vx: float, shutter: float = 0.85):
    """Apply real 1D horizontal directional motion blur proportional to camera pan velocity vx."""
    import cv2  # type: ignore
    import numpy as np  # type: ignore

    mag = abs(vx) * shutter
    if mag < 1.2:
        return img
    k = min(31, max(3, int(round(mag)) | 1))
    kernel = np.zeros((1, k), dtype=np.float32)
    kernel[0, :] = 1.0 / k
    return cv2.filter2D(img, -1, kernel)


def _smooth_shot_trajectory(vals: list[float], fps: float, crop_width: int) -> list[float]:
    """Lock small movements within a shot; ease only sustained reframing."""
    import numpy as np  # type: ignore
    from scipy.ndimage import gaussian_filter1d  # type: ignore
    from scipy.signal import savgol_filter  # type: ignore

    n = len(vals)
    arr = np.array(vals, dtype=np.float64)
    if not n:
        return []
    radius = crop_width * .065
    center = float(np.median(arr))
    if n < 7 or np.max(np.abs(arr - center)) <= radius:
        return [center] * n
    win = min(n if n % 2 == 1 else n - 1, max(7, int(round(fps * 1.1)) | 1))
    smooth = savgol_filter(arr, window_length=win, polyorder=min(3, win - 2), mode="interp")
    anchor = float(np.median(smooth[:max(1, round(.24 * fps))]))
    for i, target in enumerate(smooth):
        anchor = min(target + radius, max(target - radius, anchor))
        smooth[i] = anchor
    smooth = gaussian_filter1d(smooth, sigma=max(1.5, fps * 0.28), mode="nearest")
    return smooth.tolist()


def _extract_audio_rms(src: Path, fps: float) -> list[float]:
    """Extract normalized per-video-frame audio RMS envelope (0..1) via PyAV for Active Speaker Detection."""
    import av  # type: ignore
    import numpy as np  # type: ignore

    try:
        with av.open(src) as inp:
            if not inp.streams.audio:
                return []
            astream = inp.streams.audio[0]
            sr = int(astream.rate or 48000)
            chunks: list[np.ndarray] = []
            for af in inp.decode(astream):
                arr = af.to_ndarray()
                if arr.ndim == 2:
                    # Handle planar (C, N) vs interleaved (N, C)
                    if arr.shape[0] <= 8 and arr.shape[1] > arr.shape[0]:
                        arr = arr.mean(axis=0)
                    else:
                        arr = arr.mean(axis=1)
                arr = arr.astype(np.float32)
                if np.max(np.abs(arr)) > 2.0:
                    arr = arr / 32768.0
                chunks.append(arr)
            if not chunks:
                return []
            mono = np.concatenate(chunks)
            spf = max(1, int(round(sr / max(1.0, fps))))
            n_frames = max(1, len(mono) // spf)
            trimmed = mono[: n_frames * spf].reshape(n_frames, spf)
            rms = np.sqrt(np.mean(trimmed * trimmed, axis=1) + 1e-12)
            ref = float(np.percentile(rms, 95)) or 1.0
            norm = np.clip(rms / max(ref, 1e-6), 0.0, 1.5)
            return norm.tolist()
    except Exception:
        return []


def _extract_mouth_patch(gray_full, face, sx: float, sy: float):
    """Crop canonical 32x24 normalized mouth ROI around YuNet mouth landmarks (f[10..13])."""
    import cv2  # type: ignore
    import numpy as np  # type: ignore

    h, w = gray_full.shape[:2]
    fx, fy, fw, fh = float(face[0]) * sx, float(face[1]) * sy, float(face[2]) * sx, float(face[3]) * sy
    rx, ry = float(face[10]) * sx, float(face[11]) * sy
    lx, ly = float(face[12]) * sx, float(face[13]) * sy
    mx = (rx + lx) * 0.5
    my = (ry + ly) * 0.5
    mw = max(14.0, float(np.hypot(rx - lx, ry - ly)), fw * 0.34)
    # Guard against out-of-face landmark glitches
    if not (fx - fw * 0.2 <= mx <= fx + fw * 1.2 and fy <= my <= fy + fh * 1.2):
        mx = fx + fw * 0.5
        my = fy + fh * 0.74
    x1 = max(0, int(round(mx - mw * 0.85)))
    x2 = min(w, int(round(mx + mw * 0.85)))
    y1 = max(0, int(round(my - mw * 0.65)))
    y2 = min(h, int(round(my + mw * 0.75)))
    if x2 - x1 < 6 or y2 - y1 < 6:
        return None
    roi = cv2.resize(gray_full[y1:y2, x1:x2], (32, 24), interpolation=cv2.INTER_AREA)
    roi = cv2.GaussianBlur(roi, (3, 3), 0).astype(np.float32)
    mean, std = float(roi.mean()), float(roi.std())
    return (roi - mean) / max(std, 8.0)


def _extract_head_patch(gray_full, face, sx: float, sy: float):
    """Crop canonical 24x24 normalized full-head patch to distinguish living humans from static wall posters/props."""
    import cv2  # type: ignore
    import numpy as np  # type: ignore

    h, w = gray_full.shape[:2]
    fx, fy, fw, fh = float(face[0]) * sx, float(face[1]) * sy, float(face[2]) * sx, float(face[3]) * sy
    x1 = max(0, int(round(fx)))
    x2 = min(w, int(round(fx + fw)))
    y1 = max(0, int(round(fy)))
    y2 = min(h, int(round(fy + fh)))
    if x2 - x1 < 8 or y2 - y1 < 8:
        return None
    roi = cv2.resize(gray_full[y1:y2, x1:x2], (24, 24), interpolation=cv2.INTER_AREA)
    roi = cv2.GaussianBlur(roi, (3, 3), 0).astype(np.float32)
    return (roi - float(roi.mean())) / max(float(roi.std()), 8.0)


def _solve_shot_trajectory(
    shot_tracks: dict[int, dict],
    shot_len: int,
    shot_start: int,
    fps: float,
    w: int,
    focus: str,
    use_asd: bool,
    fallback_cx: float,
    speaker_switches: list[dict],
) -> tuple[list[float], int]:
    """Non-causal per-shot Active Speaker solver: purges static wall posters/props, uses lookahead frame-0 lock, and fills gaps bidirectionally."""
    import numpy as np  # type: ignore
    from scipy.ndimage import gaussian_filter1d  # type: ignore

    if shot_len <= 0:
        return [], 0
    if not shot_tracks:
        return [fallback_cx] * shot_len, 0

    # 1. Purge static background objects / wall posters / extreme-edge non-living props
    live_ids: list[int] = []
    purged_static = 0
    for tid, tr in shot_tracks.items():
        n_obs = len(tr["frames"])
        med_cx = float(np.median(tr["cxs"]))
        pos_jitter = float(np.std(tr["cxs"]) + np.std(tr["cys"])) if n_obs >= 3 else 5.0
        mean_head = float(np.mean(tr["head_diffs"])) if tr["head_diffs"] else 0.35
        mean_lip = float(np.mean(tr["lip_energies"])) if tr["lip_energies"] else 0.0
        is_extreme_edge = med_cx < w * 0.085 or med_cx > w * 0.915
        is_static_poster = (
            (n_obs >= 3 and mean_head < 0.14 and pos_jitter < 3.5 and mean_lip < 0.12)
            or (is_extreme_edge and (n_obs == 1 or (mean_head < 0.36 and pos_jitter < 10.0)))
        )
        if is_static_poster:
            purged_static += 1
        else:
            live_ids.append(tid)

    # If every detection in this shot was a static edge poster/prop, stay safely on fallback human zone (never snap onto wall!)
    if not live_ids:
        safe_cx = fallback_cx if (w * 0.15 <= fallback_cx <= w * 0.85) else (w * 0.5)
        return [safe_cx] * shot_len, purged_static

    # 2. Build dense per-frame position & centered smoothed speaking curve for every live human track
    t_axis = np.arange(shot_len, dtype=np.float64)
    pos_curves: dict[int, np.ndarray] = {}
    speak_curves: dict[int, np.ndarray] = {}
    med_cxs: dict[int, float] = {}
    live_scores: dict[int, float] = {}

    sigma_sp = max(1.8, fps * 0.24)
    for tid in live_ids:
        tr = shot_tracks[tid]
        f_rel = np.array([f - shot_start for f in tr["frames"]], dtype=np.float64)
        cxs = np.array(tr["cxs"], dtype=np.float64)
        lips = np.array(tr["lip_energies"], dtype=np.float64)
        pos_curves[tid] = np.interp(t_axis, f_rel, cxs)
        raw_sp = np.interp(t_axis, f_rel, lips)
        speak_curves[tid] = gaussian_filter1d(raw_sp, sigma=sigma_sp, mode="nearest") if shot_len >= 5 else raw_sp
        med_cxs[tid] = float(np.median(cxs))
        mean_head = float(np.mean(tr["head_diffs"])) if tr["head_diffs"] else 0.25
        mean_area = float(np.mean(tr["areas"])) if tr["areas"] else 1.0
        live_scores[tid] = float(np.mean(speak_curves[tid])) * 4.0 + mean_head + (mean_area ** 0.5) * 0.002

    # 3. Handle explicit focus overrides (left / right / center) or single live track
    if focus == "left":
        pick = min(live_ids, key=lambda t: med_cxs[t])
        return pos_curves[pick].tolist(), purged_static
    if focus == "right":
        pick = max(live_ids, key=lambda t: med_cxs[t])
        return pos_curves[pick].tolist(), purged_static
    if focus == "center":
        pick = min(live_ids, key=lambda t: abs(med_cxs[t] - w * 0.5))
        return pos_curves[pick].tolist(), purged_static
    if len(live_ids) == 1 or not use_asd:
        pick = max(live_ids, key=lambda t: live_scores[t])
        return pos_curves[pick].tolist(), purged_static

    # 4. Zero-lag Frame-0 speaker lock (look ahead first 0.8s!) + smooth anti-jitter hysteresis across shot
    lookahead = min(shot_len, max(5, int(round(fps * 0.85))))
    locked = max(live_ids, key=lambda t: (float(np.mean(speak_curves[t][:lookahead])), live_scores[t]))
    locked_since = 0
    challenger: int | None = None
    challenger_count = 0
    min_hold = max(12, int(round(fps * 1.25)))
    min_sustain = max(4, int(round(fps * 0.60)))

    # Track presence mask so we never stay locked on a track long after that person left the frame
    presence: dict[int, tuple[int, int]] = {
        tid: (shot_tracks[tid]["frames"][0] - shot_start, shot_tracks[tid]["frames"][-1] - shot_start)
        for tid in live_ids
    }

    out_cx: list[float] = []
    for k in range(shot_len):
        active_here = [tid for tid in live_ids if presence[tid][0] - int(fps * 0.5) <= k <= presence[tid][1] + int(fps * 0.5)]
        if not active_here:
            active_here = live_ids
        if locked not in active_here:
            locked = max(active_here, key=lambda t: speak_curves[t][k])
            locked_since = k
            challenger = None
            challenger_count = 0
        else:
            top = max(active_here, key=lambda t: speak_curves[t][k])
            cur_val = float(speak_curves[locked][k])
            top_val = float(speak_curves[top][k])
            if top != locked and top_val > max(cur_val * 1.55, 0.16) and (k - locked_since) >= min_hold:
                if challenger == top:
                    challenger_count += 1
                else:
                    challenger = top
                    challenger_count = 1
                if challenger_count >= min_sustain:
                    # Offline: center the move on the confirmed handoff, not the end of the vote.
                    onset = k - challenger_count + 1
                    out_cx[onset:k] = pos_curves[top][onset:k].tolist()
                    old_x = float(pos_curves[locked][k])
                    new_x = float(pos_curves[top][k])
                    if abs(new_x - old_x) > w * 0.08:
                        speaker_switches.append({
                            "frame": shot_start + onset,
                            "sec": round((shot_start + onset) / fps, 2),
                            "fromX": round(old_x),
                            "toX": round(new_x),
                            "side": "left" if new_x < w * 0.5 else "right",
                            "score": round(top_val, 3),
                        })
                    locked = top
                    locked_since = k
                    challenger = None
                    challenger_count = 0
            else:
                challenger = None
                challenger_count = 0
        out_cx.append(float(pos_curves[locked][k]))

    return out_cx, purged_static


def _speaker_cuts(switches, crop_width):
    """Separate confirmed handoffs when the two faces cannot share a safe crop."""
    return {s["frame"] for s in switches if abs(s["toX"] - s["fromX"]) >= 0.85 * crop_width}


def cmd_smart_crop(args: argparse.Namespace) -> None:
    """Cinema-gimbal smooth 9:16 Non-Causal Active-Speaker & Anti-Poster face-lock crop (PyAV + YuNet ASD + Zero-Phase Smoothing + Motion Blur)."""
    import av  # type: ignore
    import cv2  # type: ignore
    import numpy as np  # type: ignore

    src = Path(args.input)
    dst = Path(args.output)
    dry_run = bool(getattr(args, "dry_run", False))
    track_path = getattr(args, "track_json", None)
    if track_path:
        track_path = Path(track_path)
        if track_path.suffix.lower() != ".json" or track_path.resolve() in {src.resolve(), dst.resolve()}:
            raise ValueError("--track-json requires a separate .json file")
        track_path.parent.mkdir(parents=True, exist_ok=True)
    use_asd = not bool(getattr(args, "no_active_speaker", False))
    if not dry_run:
        dst.parent.mkdir(parents=True, exist_ok=True)

    yunet_path = BIN_DIR / "models" / "face_detection_yunet_2023mar.onnx"
    if not yunet_path.exists():
        sys.stderr.write(f"Missing YuNet model: {yunet_path}\n")
        sys.exit(2)

    # Pass 1: Collect per-shot multi-face spatial tracks + mouth lip-motion + head liveness + scene-cut boundaries
    centers_x: list[float] = []
    cut_frames: list[int] = [0]
    speaker_switches: list[dict] = []
    multi_face_frames = 0
    face_samples = {}
    screen_samples = []
    if getattr(args, "clean_screen", False):
        from screen_share import sample
    total_purged_static = 0

    with av.open(src) as inp:
        vstream = inp.streams.video[0]
        vstream.codec_context.thread_type = "AUTO"
        fps = float(vstream.average_rate or 30)
        w, h = vstream.width, vstream.height
        audio_rms = _extract_audio_rms(src, fps) if use_asd else []
        det_w = 320
        det_h = max(64, int(round(det_w * h / w)))
        detector = cv2.FaceDetectorYN.create(str(yunet_path), "", (det_w, det_h), 0.50, 0.3, 50)
        detector_fallback = cv2.FaceDetectorYN.create(str(yunet_path), "", (det_w, det_h), 0.36, 0.3, 50)
        prev_hist = None
        prev_gray = None
        last_valid_cx = w / 2.0
        stride = max(1, args.stride)
        focus_map: list[tuple[float, float, str]] = []
        if getattr(args, "focus_map", None):
            for part in args.focus_map.split(","):
                part = part.strip()
                if not part or ":" not in part:
                    continue
                rng, side = part.rsplit(":", 1)
                a_s, b_s = rng.split("-", 1)
                focus_map.append((float(a_s), float(b_s), side.strip()))

        prev_focus = getattr(args, "focus", "auto")
        shot_start = 0
        shot_focus = prev_focus
        shot_tracks: dict[int, dict] = {}
        next_tid = 1
        n_total = 0

        def _flush_shot(end_idx: int) -> None:
            nonlocal last_valid_cx, total_purged_static, shot_tracks
            shot_len = end_idx - shot_start
            if shot_len <= 0:
                shot_tracks = {}
                return
            solved, purged = _solve_shot_trajectory(
                shot_tracks, shot_len, shot_start, fps, w, shot_focus, use_asd, last_valid_cx, speaker_switches
            )
            total_purged_static += purged
            if solved:
                last_valid_cx = solved[-1]
            centers_x.extend(solved)
            shot_tracks = {}

        for idx, frame in enumerate(inp.decode(vstream)):
            n_total = idx + 1
            now_sec = idx / fps
            cur_focus = getattr(args, "focus", "auto")
            for a_s, b_s, side in focus_map:
                if a_s <= now_sec < b_s:
                    cur_focus = side
                    break

            use_clean_screen = bool(getattr(args, "clean_screen", False))
            small = frame.reformat(width=det_w, height=det_h, format="bgr24").to_ndarray()
            gray = cv2.cvtColor(small, cv2.COLOR_BGR2GRAY)
            hsv = cv2.cvtColor(small, cv2.COLOR_BGR2HSV)
            hist = cv2.calcHist([hsv], [0, 1], None, [16, 16], [0, 180, 0, 256])
            cv2.normalize(hist, hist)

            is_cut = False
            if cur_focus != prev_focus:
                is_cut = True
            elif prev_hist is not None and prev_gray is not None:
                hist_corr = cv2.compareHist(prev_hist, hist, cv2.HISTCMP_CORREL)
                mad = float(np.mean(np.abs(gray.astype(np.float32) - prev_gray.astype(np.float32))))
                if hist_corr < 0.65 or mad > 24.0:
                    is_cut = True

            if is_cut and idx > shot_start:
                _flush_shot(idx)
                cut_frames.append(idx)
                shot_start = idx
                shot_focus = cur_focus
            prev_focus = cur_focus
            prev_hist = hist
            prev_gray = gray

            bgr = frame.to_ndarray(format="bgr24") if (use_clean_screen or idx % stride == 0 or is_cut) else None
            if use_clean_screen and bgr is not None:
                screen_samples.append(sample(bgr))

            if (idx % stride == 0 or is_cut) and bgr is not None:
                _, faces = detector.detect(small)
                # Tier-2 fallback for side-profile speakers when primary threshold finds 0 faces
                if faces is None or len(faces) == 0:
                    _, faces = detector_fallback.detect(small)
                if faces is not None and len(faces) > 0:
                    # Reject low-confidence / tiny false-positive faces (e.g. knees/hands/tattoos) when a real face is present
                    if len(faces) >= 2:
                        max_area = max(float(f[2] * f[3]) for f in faces)
                        valid_f = [f for f in faces if float(f[14]) >= 0.72 and float(f[2] * f[3]) >= max_area * 0.35]
                        if valid_f:
                            faces = np.array(valid_f, dtype=faces.dtype)
                    sx = w / det_w
                    sy = h / det_h
                    if track_path:
                        face_samples[idx] = [
                            [round(float(v) * scale, 2) for v, scale in zip(f[:4], (sx, sy, sx, sy))]
                            for f in faces if f[14] >= .70 and f[2] >= det_w * .04
                        ]
                    if len(faces) >= 2:
                        multi_face_frames += 1
                    gray_full = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY)
                    rms_val = audio_rms[idx] if idx < len(audio_rms) else 0.5
                    speech_gate = 1.0 if rms_val > 0.10 else 0.12

                    used_tids: set[int] = set()
                    for f in faces:
                        fcx = float(f[0] + f[2] * 0.5) * sx
                        fcy = float(f[1] + f[3] * 0.5) * sy
                        area = float(f[2] * f[3]) * sx * sy
                        best_tid = None
                        best_dist = w * 0.13
                        for tid, tr in shot_tracks.items():
                            if tid in used_tids:
                                continue
                            if idx - tr["frames"][-1] > int(fps * 1.5):
                                continue
                            d = float(np.hypot(fcx - tr["cxs"][-1], fcy - tr["cys"][-1]))
                            if d < best_dist:
                                best_dist = d
                                best_tid = tid
                        if best_tid is None:
                            best_tid = next_tid
                            next_tid += 1
                            shot_tracks[best_tid] = {
                                "frames": [],
                                "cxs": [],
                                "cys": [],
                                "areas": [],
                                "lip_energies": [],
                                "head_diffs": [],
                                "prev_mouth": None,
                                "prev_head": None,
                            }
                        used_tids.add(best_tid)
                        tr = shot_tracks[best_tid]
                        m_patch = _extract_mouth_patch(gray_full, f, sx, sy)
                        h_patch = _extract_head_patch(gray_full, f, sx, sy)
                        lip_e = 0.0
                        if m_patch is not None and tr["prev_mouth"] is not None:
                            raw_d = float(np.mean(np.abs(m_patch - tr["prev_mouth"])))
                            g_cur = cv2.Sobel(m_patch, cv2.CV_32F, 0, 1, ksize=3)
                            g_prv = cv2.Sobel(tr["prev_mouth"], cv2.CV_32F, 0, 1, ksize=3)
                            jaw_d = float(np.mean(np.abs(g_cur - g_prv))) * 0.22
                            lip_e = (raw_d + jaw_d) * speech_gate
                        if h_patch is not None and tr["prev_head"] is not None:
                            tr["head_diffs"].append(float(np.mean(np.abs(h_patch - tr["prev_head"]))))
                        tr["prev_mouth"] = m_patch
                        tr["prev_head"] = h_patch
                        tr["frames"].append(idx)
                        tr["cxs"].append(fcx)
                        tr["cys"].append(fcy)
                        tr["areas"].append(area)
                        tr["lip_energies"].append(lip_e)

        _flush_shot(n_total)

    # Zero-phase per-shot gimbal smoothing (eliminates robotic stepping & causal lag)
    cut_frames.append(n_total)
    cut_set = set(cut_frames[1:-1])
    crop_w = min(w, int(round(h * 9 / 16)) // 2 * 2)
    speaker_cuts = _speaker_cuts(speaker_switches, crop_w) - cut_set
    cut_frames = sorted(set(cut_frames) | speaker_cuts)
    smooth_cx: list[float] = []
    for s_idx in range(len(cut_frames) - 1):
        a, b = cut_frames[s_idx], cut_frames[s_idx + 1]
        if b > a:
            smooth_cx.extend(_smooth_shot_trajectory(centers_x[a:b], fps, crop_w))

    if track_path:
        if len(smooth_cx) != n_total:
            raise ValueError("Incomplete tracking trajectory")
        track_path.write_text(json.dumps({
            "frames": n_total, "input": str(src),
            "fps": fps, "width": w, "height": h, "cropWidth": crop_w,
            "cuts": sorted(cut_set), "speakerCuts": sorted(speaker_cuts), "activeSpeakerEnabled": use_asd,
            "speakerSwitches": speaker_switches,
            "centerX": [round(float(x), 3) for x in smooth_cx],
            "faceSamples": face_samples,
            "screenSamples": screen_samples,
        }), encoding="utf-8")
    if dry_run:
        print(json.dumps({
            "input": str(src),
            "frames": n_total,
            "fps": round(fps, 3),
            "activeSpeakerEnabled": use_asd,
            "cuts": len(cut_set),
            "multiFaceDetections": multi_face_frames,
            "purgedStaticObjects": total_purged_static,
            "minCenterX": round(min(smooth_cx)) if smooth_cx else 0,
            "maxCenterX": round(max(smooth_cx)) if smooth_cx else 0,
            "speakerSwitches": speaker_switches,
        }, indent=2))
        return

    half_cw = crop_w / 2.0
    smoothed_x = [max(0, min(w - crop_w, cx - half_cw)) for cx in smooth_cx]

    # Pass 2: PyAV crop + velocity-driven directional motion blur + Lanczos 1080x1920 + NVENC + lossless audio remux
    use_nvenc = not args.cpu and has_nvenc()
    codec = "h264_nvenc" if use_nvenc else "libx264"
    enc_opts = {"preset": "p4", "cq": "18", "rc": "vbr"} if use_nvenc else {"preset": "faster", "crf": "18"}
    blur_shutter = 0.0 if args.no_motion_blur else args.motion_blur

    with av.open(src) as inp, av.open(dst, mode="w", container_options={"movflags": "faststart"}) as out:
        in_v = inp.streams.video[0]
        in_v.codec_context.thread_type = "AUTO"
        in_a = inp.streams.audio[0] if inp.streams.audio else None

        out_v = out.add_stream(codec, rate=in_v.average_rate or 30, options=enc_opts)
        out_v.width = 1080
        out_v.height = 1920
        out_v.pix_fmt = "yuv420p"
        out_a = out.add_stream_from_template(in_a) if in_a else None

        v_idx = 0

        def _encode_video_frame(frame) -> None:
            nonlocal v_idx
            bgr = frame.to_ndarray(format="bgr24")
            ci = min(v_idx, len(smoothed_x) - 1)
            x0 = smoothed_x[ci]
            prev_x0 = smoothed_x[max(0, ci - 1)]
            vx = 0.0 if ci in cut_set or ci in speaker_cuts else float(x0 - prev_x0)
            if x0 == int(x0):
                cropped = np.ascontiguousarray(bgr[:, int(x0) : int(x0) + crop_w])
            else:
                cropped = cv2.getRectSubPix(bgr, (crop_w, h), (x0 + (crop_w-1)/2, (h-1)/2))
            if blur_shutter > 0.0:
                cropped = _apply_directional_blur(cropped, vx, shutter=blur_shutter)
            if crop_w < 1080:
                cropped = cv2.resize(cropped, (1080, 1920), interpolation=cv2.INTER_LANCZOS4)
                cropped = cv2.addWeighted(cropped, 1.38, cv2.GaussianBlur(cropped, (0, 0), 1.4), -0.38, 0)
            vf = av.VideoFrame.from_ndarray(cropped, format="bgr24").reformat(
                width=1080, height=1920, format="yuv420p", interpolation=av.video.reformatter.Interpolation.LANCZOS
            )
            vf.pts = v_idx
            v_idx += 1
            for epkt in out_v.encode(vf):
                out.mux(epkt)

        for pkt in inp.demux([s for s in (in_v, in_a) if s is not None]):
            if pkt.size == 0:
                continue
            if pkt.stream == in_a and out_a is not None:
                pkt.stream = out_a
                out.mux(pkt)
            elif pkt.stream == in_v:
                for frame in pkt.decode():
                    _encode_video_frame(frame)

        # Flush buffered video frames from decoder before flushing encoder (prevents trailing frame drop)
        for frame in in_v.codec_context.decode(None):
            _encode_video_frame(frame)

        out.mux(out_v.encode(None))
    print(f"Smooth gimbal active-speaker 9:16 clip saved ({codec}, asd={use_asd}, switches={len(speaker_switches)}, blur={blur_shutter}): {dst}")


def cmd_trim_audio(args: argparse.Namespace) -> None:
    out_path = Path(args.output)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    cmd = ["ffmpeg", "-y"]
    if args.start:
        cmd += ["-ss", args.start]
    cmd += ["-i", args.input]
    if args.duration:
        cmd += ["-t", str(args.duration)]

    af = "loudnorm=I=-14:TP=-1.5:LRA=11"
    if args.fade > 0 and args.duration:
        fade_out_start = max(0.0, float(args.duration) - args.fade)
        af = f"{af},afade=t=in:st=0:d={args.fade},afade=t=out:st={fade_out_start:.2f}:d={args.fade}"

    cmd += ["-vn", "-af", af, "-c:a", "libmp3lame", "-q:a", "2", str(out_path)]
    run(cmd)
    print(f"Prepared audio: {out_path}")


def cmd_denoise(args: argparse.Namespace) -> None:
    """Neural 48kHz mic noise removal via standalone DeepFilterNet3 Rust binary."""
    exe = BIN_DIR / "deep-filter.exe"
    model = VENDOR_DIR / "DeepFilterNet" / "models" / "DeepFilterNet3_onnx.tar.gz"
    if not exe.exists():
        sys.stderr.write(f"Missing {exe}\n")
        sys.exit(2)

    src = Path(args.input)
    dst = Path(args.output)
    dst.parent.mkdir(parents=True, exist_ok=True)
    tmp = Path(tempfile.mkdtemp(prefix="clip_df_"))
    try:
        raw_wav = tmp / "in_48k.wav"
        clean_dir = tmp / "out"
        clean_dir.mkdir()
        run(["ffmpeg", "-y", "-i", str(src), "-vn", "-ar", "48000", "-ac", "1", "-c:a", "pcm_s16le", str(raw_wav)])
        cmd = [str(exe), "-D", "-a", str(args.atten_lim), "-o", str(clean_dir)]
        if model.exists():
            cmd += ["-m", str(model)]
        cmd.append(str(raw_wav))
        run(cmd)
        cleaned_wav = next(clean_dir.glob("*.wav"))
        if src.suffix.lower() in {".mp4", ".mov", ".mkv", ".webm"} and dst.suffix.lower() in {".mp4", ".mov", ".mkv"}:
            run([
                "ffmpeg", "-y", "-i", str(src), "-i", str(cleaned_wav),
                "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy",
                "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-ar", "48000", "-ac", "2", "-c:a", "aac", "-b:a", "192k", "-shortest", str(dst),
            ])
        else:
            run(["ffmpeg", "-y", "-i", str(cleaned_wav), "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", str(dst)])
        print(f"Denoised output saved: {dst}")
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


def cmd_vocals(args: argparse.Namespace) -> None:
    """Separate vocals from game/song BGM using Demucs htdemucs on CUDA."""
    out_dir = Path(args.output_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    try:
        import soundfile as sf  # type: ignore
        import torch  # type: ignore
        from demucs.api import Separator  # type: ignore
    except ImportError as exc:
        sys.stderr.write(f"Missing Demucs dependency ({exc.name}).\n")
        sys.exit(2)

    device = "cuda" if torch.cuda.is_available() and not args.cpu else "cpu"
    sep = Separator(model=args.model, device=device, shifts=1, overlap=0.25, progress=True)
    origin, stems = sep.separate_audio_file(Path(args.input))
    stem_dir = out_dir / Path(args.input).stem
    stem_dir.mkdir(parents=True, exist_ok=True)
    vocals = stems["vocals"].cpu().numpy().T
    no_vocals = (stems["drums"] + stems["bass"] + stems["other"]).cpu().numpy().T
    sf.write(stem_dir / "vocals.wav", vocals, sep.samplerate)
    sf.write(stem_dir / "no_vocals.wav", no_vocals, sep.samplerate)
    print(f"Separated stems ({device}, {args.model}) in {stem_dir}")


def cmd_burn_ass(args: argparse.Namespace) -> None:
    """Fast hardware-encoded ASS caption burn-in using system FFmpeg libass + NVENC."""
    ass_escaped = str(Path(args.ass).resolve()).replace("\\", "/").replace(":", r"\:").replace("'", r"\'")
    vf = f"ass=filename='{ass_escaped}'"
    if args.fonts_dir:
        f_esc = str(Path(args.fonts_dir).resolve()).replace("\\", "/").replace(":", r"\:").replace("'", r"\'")
        vf += f":fontsdir='{f_esc}'"
    out_path = Path(args.output)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    run([
        "ffmpeg", "-y", "-i", args.video, "-vf", vf,
        *video_enc_args(cpu=args.cpu), "-c:a", "copy", "-movflags", "+faststart", str(out_path),
    ])
    print(f"Burned ASS captions: {out_path}")


def cmd_upscale(args: argparse.Namespace) -> None:
    """AI video upscale via portable Vulkan Real-ESRGAN binary on RTX 4060."""
    exe = BIN_DIR / "realesrgan" / "realesrgan-ncnn-vulkan.exe"
    if not exe.exists():
        sys.stderr.write(f"Missing {exe}\n")
        sys.exit(2)
    src, dst = Path(args.input), Path(args.output)
    dst.parent.mkdir(parents=True, exist_ok=True)
    tmp = Path(tempfile.mkdtemp(prefix="clip_esrgan_"))
    try:
        in_d, out_d = tmp / "in", tmp / "out"
        in_d.mkdir()
        out_d.mkdir()
        run(["ffmpeg", "-y", "-i", str(src), "-qscale:v", "1", str(in_d / "frame_%06d.jpg")])
        run([str(exe), "-i", str(in_d), "-o", str(out_d), "-n", args.model, "-s", str(args.scale), "-f", "jpg"])
        fps = run([
            "ffprobe", "-v", "error", "-select_streams", "v:0",
            "-show_entries", "stream=r_frame_rate", "-of", "default=noprint_wrappers=1:nokey=1", str(src),
        ], capture=True).strip() or "60"
        run([
            "ffmpeg", "-y", "-framerate", fps, "-i", str(out_d / "frame_%06d.jpg"), "-i", str(src),
            "-map", "0:v:0", "-map", "1:a:0?",
            "-vf", "scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2",
            *video_enc_args(cpu=args.cpu), "-c:a", "copy", "-shortest", str(dst),
        ])
        print(f"Upscaled clip saved: {dst}")
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


def cmd_slowmo(args: argparse.Namespace) -> None:
    """Smooth AI frame interpolation (slow-mo or --realtime 60fps optical flow) via Vulkan RIFE on RTX 4060."""
    exe = next((BIN_DIR / "rife").rglob("rife-ncnn-vulkan.exe"), None)
    if not exe:
        sys.stderr.write("Missing bin/rife/**/rife-ncnn-vulkan.exe\n")
        sys.exit(2)
    src, dst = Path(args.input), Path(args.output)
    dst.parent.mkdir(parents=True, exist_ok=True)
    tmp = Path(tempfile.mkdtemp(prefix="clip_rife_"))
    try:
        in_d, out_d = tmp / "in", tmp / "out"
        in_d.mkdir()
        out_d.mkdir()
        run(["ffmpeg", "-y", "-i", str(src), "-qscale:v", "2", str(in_d / "%08d.jpg")])
        n_in = len(list(in_d.glob("*.jpg")))
        if args.fps < 1 or args.factor < 1 or n_in < 2:
            raise ValueError("RIFE needs positive fps and factor and at least two frames")
        probe = json.loads(run([
            "ffprobe", "-v", "error", "-select_streams", "v:0",
            "-show_entries", "stream=duration:format=duration", "-of", "json", str(src),
        ], capture=True))
        dur = float(probe["streams"][0].get("duration") or probe["format"]["duration"])
        factor = 1 if args.realtime else args.factor
        n_out = max(2, round(dur * args.fps * factor))
        audio = ["-c:a", "copy"]
        if factor > 1:
            # Each atempo stage must stay at or above 0.5.
            stages = []
            remaining = float(factor)
            while remaining > 2:
                stages.append("atempo=0.5")
                remaining /= 2
            stages.extend([f"atempo={1 / remaining}", "apad"])
            audio = ["-af", ",".join(stages), "-c:a", "aac"]
        model_dir = exe.parent / "rife-v4.6"
        cmd = [str(exe), "-i", str(in_d), "-o", str(out_d), "-n", str(n_out), "-f", "%08d.jpg", "-j", "4:4:4"]
        if model_dir.exists():
            cmd += ["-m", str(model_dir)]
        run(cmd)
        run([
            "ffmpeg", "-y", "-framerate", str(args.fps), "-i", str(out_d / "%08d.jpg"), "-i", str(src),
            "-map", "0:v:0", "-map", "1:a:0?",
            *video_enc_args(cpu=args.cpu), *audio, "-t", str(n_out / args.fps), str(dst),
        ])
        frames = int(run([
            "ffprobe", "-v", "error", "-select_streams", "v:0",
            "-show_entries", "stream=nb_read_packets", "-count_packets", "-of", "csv=p=0", str(dst),
        ], capture=True).strip())
        if frames != n_out:
            raise ValueError(f"Expected {n_out} RIFE frames, got {frames}")
        mode_str = f"realtime -> {args.fps}fps" if args.realtime else f"{args.factor}x -> {args.fps}fps"
        print(f"Interpolated clip ({mode_str}, {n_in} -> {n_out} frames) saved: {dst}")
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


def cmd_cleanup(args: argparse.Namespace) -> None:
    """Remove only disposable files belonging to one source."""
    slug = args.video_slug
    if not re.fullmatch(r"[a-zA-Z0-9][a-zA-Z0-9_-]*", slug):
        raise ValueError("Use a single video slug")
    raw = ROOT / "raw" / slug
    work = ROOT / "projects" / slug / "render-work"
    if raw.resolve() != raw or work.resolve() != work:
        raise ValueError("Refusing redirected project paths")
    removed = []
    freed = 0
    for folder in work.glob("build-*"):
        if folder.is_dir() and folder.resolve() == folder:
            freed += sum(f.stat().st_size for f in folder.rglob("*") if f.is_file())
            shutil.rmtree(folder)
            removed.append(str(folder.relative_to(ROOT)))
    if args.raw or args.all_raw or args.new_link:
        patterns = ["*.m4a", "*_raw.mp4", "*.pcm", "*.part"]
        if args.all_raw:
            patterns.extend(["*.mp4", "*.webm", "*.mkv"])
        for pattern in patterns:
            for file in raw.glob(pattern):
                if file.is_file() and file.resolve() == file:
                    freed += file.stat().st_size
                    file.unlink()
                    removed.append(str(file.relative_to(ROOT)))
    print(json.dumps({"removed": removed, "freedMB": round(freed / 1048576, 2)}))


def check_work_path(path):
    if Path(path).resolve().is_relative_to(ROOT / "output"):
        raise ValueError("Use projects/<video-slug>/render-work/<run> and publish.py after review")


def main() -> None:
    parser = argparse.ArgumentParser(description="Clip Studio Media Pipeline")
    sub = parser.add_subparsers(dest="cmd", required=True)

    p_probe = sub.add_parser("probe")
    p_probe.add_argument("input")
    p_probe.set_defaults(func=cmd_probe)

    p_scan = sub.add_parser("scan")
    p_scan.add_argument("url")
    p_scan.add_argument("output_dir", nargs="?", default="raw")
    p_scan.add_argument("--sub-langs", default="id,id-orig,en,en-orig")
    p_scan.add_argument("--comments", action="store_true", help="Collect public timestamp mentions")
    p_scan.set_defaults(func=cmd_scan)

    p_dl = sub.add_parser("download")
    p_dl.add_argument("url")
    p_dl.add_argument("output_dir", nargs="?", default="raw")
    p_dl.add_argument("--max-height", type=int, default=2160)
    p_dl.add_argument("--section", default=None, help="Download only a time range, e.g. 01:40:20-01:41:30")
    p_dl.add_argument("--name", default=None, help="Custom output basename without extension")
    p_dl.set_defaults(func=cmd_download)

    p_clip = sub.add_parser("clip")
    p_clip.add_argument("input")
    p_clip.add_argument("output")
    p_clip.add_argument("--start", default=None)
    p_clip.add_argument("--duration", type=float, default=None)
    p_clip.add_argument("--fps", type=int, default=30)
    p_clip.add_argument("--cpu", action="store_true")
    p_clip.set_defaults(func=cmd_clip)

    p_sc = sub.add_parser("smart-crop")
    p_sc.add_argument("input")
    p_sc.add_argument("output")
    p_sc.add_argument("--stride", type=int, default=3, help="Detect face every N frames (matches V2; Norfair interpolates between)")
    p_sc.add_argument("--focus", choices=["auto", "left", "right", "center"], default="auto", help="Lock onto left/right/center face in 2-person shots")
    p_sc.add_argument("--focus-map", default=None, help="Timestamp speaker switch map, e.g. 0-10:right,10-13:left,13-53:right")
    p_sc.add_argument("--motion-blur", type=float, default=0.85, help="Directional pan motion blur shutter scale (default: 0.85)")
    p_sc.add_argument("--no-motion-blur", action="store_true")
    p_sc.add_argument("--no-active-speaker", action="store_true", help="Disable automatic lip-motion + audio Active Speaker Detection in multi-person shots")
    p_sc.add_argument("--track-json", help="Export smoothed source-pixel centers and shot cuts for compositing")
    p_sc.add_argument("--dry-run", action="store_true", help="Run Pass-1 face + Active Speaker tracking analysis only (no video render)")
    p_sc.add_argument("--cpu", action="store_true")
    p_sc.set_defaults(func=cmd_smart_crop)

    p_audio = sub.add_parser("trim-audio")
    p_audio.add_argument("input")
    p_audio.add_argument("output")
    p_audio.add_argument("--start", default=None)
    p_audio.add_argument("--duration", type=float, default=None)
    p_audio.add_argument("--fade", type=float, default=0.4)
    p_audio.set_defaults(func=cmd_trim_audio)

    p_dn = sub.add_parser("denoise")
    p_dn.add_argument("input")
    p_dn.add_argument("output")
    p_dn.add_argument("--atten-lim", type=int, default=18, help="Max dB noise reduction (12-20 keeps natural voice)")
    p_dn.set_defaults(func=cmd_denoise)

    p_voc = sub.add_parser("vocals")
    p_voc.add_argument("input")
    p_voc.add_argument("output_dir", nargs="?", default="public/media/stems")
    p_voc.add_argument("--model", default="htdemucs")
    p_voc.add_argument("--cpu", action="store_true")
    p_voc.set_defaults(func=cmd_vocals)

    p_ass = sub.add_parser("burn-ass")
    p_ass.add_argument("video")
    p_ass.add_argument("ass")
    p_ass.add_argument("output")
    p_ass.add_argument("--fonts-dir", default=str(ROOT / "public/fonts/dm-sans"))
    p_ass.add_argument("--cpu", action="store_true")
    p_ass.set_defaults(func=cmd_burn_ass)

    p_up = sub.add_parser("upscale")
    p_up.add_argument("input")
    p_up.add_argument("output")
    p_up.add_argument("--model", default="realesr-animevideov3")
    p_up.add_argument("--scale", type=int, default=2)
    p_up.add_argument("--cpu", action="store_true")
    p_up.set_defaults(func=cmd_upscale)

    p_sm = sub.add_parser("slowmo")
    p_sm.add_argument("input")
    p_sm.add_argument("output")
    p_sm.add_argument("--factor", type=int, default=2)
    p_sm.add_argument("--fps", type=int, default=60)
    p_sm.add_argument("--realtime", action="store_true", help="Optical-flow real-time smooth upgrade to --fps preserving audio duration")
    p_sm.add_argument("--cpu", action="store_true")
    p_sm.set_defaults(func=cmd_slowmo)

    p_clean = sub.add_parser("cleanup")
    p_clean.add_argument("--video-slug", required=True)
    p_clean.add_argument("--raw", action="store_true", help="Remove temporary media for this source")
    p_clean.add_argument("--all-raw", action="store_true", help="Remove this source's raw media")
    p_clean.add_argument("--new-link", action="store_true", help="Same scoped cleanup as --raw")
    p_clean.set_defaults(func=cmd_cleanup)

    args = parser.parse_args()
    for field in ("output", "output_dir", "track_json"):
        if getattr(args, field, None):
            check_work_path(getattr(args, field))
    args.func(args)


if __name__ == "__main__":
    main()
