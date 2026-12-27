"""Shot-local recurrent matting (CUDA FP16 TorchScript fast path + CPU ONNX fallback)."""
import argparse
from functools import lru_cache
import os
from pathlib import Path
import subprocess

import cv2 as cv
import numpy as np

MODELS_DIR = Path(__file__).resolve().parents[1] / "bin/models"
MODEL = MODELS_DIR / "rvm_mobilenetv3_fp32.onnx"
URL = "https://github.com/PeterL1n/RobustVideoMatting/releases/download/v1.0.0/" + MODEL.name
DIGEST = "88d4531297118f595bf2fd60f6f566aec2e559393802d1f436c380f0cbbd2828"

MODEL_TS = MODELS_DIR / "rvm_mobilenetv3_fp16.torchscript"
URL_TS = "https://github.com/PeterL1n/RobustVideoMatting/releases/download/v1.0.0/" + MODEL_TS.name
DIGEST_TS = "847a8b5139498afbf7abde9cc347b41030540f6498db593a0e3d9dde1eccdd96"


class _TorchRvm:
    """Fast CUDA FP16 TorchScript adapter matching the ONNX recurrent call pattern."""

    def __init__(self, module, torch_mod):
        self.module = module
        self.torch = torch_mod
        self.backend = "cuda-fp16"

    def init_state(self):
        return [None] * 4

    def step(self, rgb_u8, state, ratio: float):
        t = self.torch
        src = t.from_numpy(rgb_u8[:, :, ::-1].copy()).to("cuda", non_blocking=True)
        src = src.permute(2, 0, 1).unsqueeze(0).to(t.float16).div_(255.0)
        with t.no_grad():
            _, alpha, *nxt = self.module(src, *state, downsample_ratio=float(ratio))
        return alpha[0, 0].float().cpu().numpy(), nxt


@lru_cache(1)
def session(online=True):
    # Prefer official 8 MB TorchScript CUDA FP16 (~20x faster on RTX GPUs, zero onnxruntime-gpu conflicts)
    if os.environ.get("NYUWANLEX_RVM_CPU", "") != "1":
        try:
            import torch
            if torch.cuda.is_available():
                from setup_bins import ensure_model
                ensure_model(MODEL_TS, URL_TS, DIGEST_TS, online, "python scripts/video_matte.py")
                mod = torch.jit.load(str(MODEL_TS), map_location="cuda").eval()
                return _TorchRvm(mod, torch)
        except Exception:
            pass
    import onnxruntime as ort
    from setup_bins import ensure_model
    ensure_model(MODEL, URL, DIGEST, online, "python scripts/video_matte.py")
    options = ort.SessionOptions()
    options.intra_op_num_threads = min(8, os.cpu_count() or 4)
    return ort.InferenceSession(str(MODEL), options, providers=["CPUExecutionProvider"])


def stability(gray, matte, previous):
    """Measure matte changes where the underlying shot barely moved."""
    if previous is None:
        return 0.
    old, alpha = previous
    stable = cv.blur(cv.absdiff(old, gray), (5, 5)) < 5
    return float(np.mean(stable & (cv.absdiff(alpha, matte) > 64)))


def check(frames, cuts, model=None, height=1920, min_headroom=198, hand_window=None):
    model = session() if model is None else model
    is_cuda = isinstance(model, _TorchRvm)
    names = None if is_cuda else [i.name for i in model.get_inputs()]
    previous = None
    packed, issues = {}, []
    clearance = 1920
    worst = 0.
    for index, frame in frames:
        if previous is None or index in cuts:
            state = model.init_state() if is_cuda else [np.zeros((1, 1, 1, 1), "f")] * 4
            previous = None
        rgb = cv.resize(frame, (720, 1280), interpolation=cv.INTER_AREA)
        if is_cuda:
            a, state = model.step(rgb, state, 0.375)
        else:
            src = rgb[:, :, ::-1].transpose(2, 0, 1)[None].astype("f") / 255
            _, raw_a, *state = model.run(None, dict(zip(names, [src, *state, np.array([.375], "f")], strict=True)))
            a = raw_a[0, 0]
        if not np.isfinite(a).all():
            issues.append([index, "invalid alpha"])
            break
        alpha = cv.convertScaleAbs(np.clip(a, 0, 1), alpha=255)
        gray = cv.resize(cv.cvtColor(rgb, cv.COLOR_BGR2GRAY), (180, 320))
        small = cv.resize(alpha, (180, 320))
        limit = (height + 5) // 6
        prior = None if previous is None else (previous[0][:limit], previous[1][:limit])
        drift = stability(gray[:limit], small[:limit], prior)
        if hand_window and hand_window[0] <= index <= hand_window[1]:
            drift = max(drift, stability(gray, small, previous))
        previous = gray, small
        worst = max(worst, drift)
        rows = np.flatnonzero((small > 128).sum(axis=1) >= 5)
        if not len(rows) or not .025 < np.mean(small > 128) < .94:
            issues.append([index, "subject missing or mask saturated"])
        elif drift > .009:
            issues.append([index, "unstable stationary edges"])
        else:
            clearance = min(clearance, int(rows[0]) * 6)
        packed[index] = cv.imencode(".png", alpha, [cv.IMWRITE_PNG_COMPRESSION, 1])[1]
    if clearance < min_headroom:
        issues.append([None, "insufficient headroom"])
    return packed, dict(frames=len(packed), headroom=clearance, maxDrift=round(worst, 6), issues=issues)


def refine(frame, packed, keep=None):
    # Guided filter at output resolution follows real hair edges without a wide blur.
    mask = cv.resize(cv.imdecode(packed, cv.IMREAD_GRAYSCALE), (1080, 1920)).astype("f") / 255
    guide = cv.cvtColor(frame, cv.COLOR_BGR2GRAY).astype("f") / 255
    def avg(x):
        return cv.blur(x, (9, 9))
    x, y = avg(guide), avg(mask)
    slope = (avg(mask * guide) - x * y) / (avg(guide * guide) - x * x + .001)
    result = np.clip((avg(slope) * guide + avg(y - slope * x) - .035) / .94, 0, 1)
    if keep:
        prop = np.zeros(result.shape, "uint8")
        cv.fillPoly(prop, [np.int32(keep)], 255)
        np.maximum(result, cv.GaussianBlur(prop, (13, 13), 2.4) / 255, out=result)
    return result


def _hr_refine_and_decontam(bgr: np.ndarray, raw_alpha: np.ndarray) -> np.ndarray:
    """RVM-HR crisp edge recipe: guided (5,5), alpha ramp [0.22,0.78], erode 1px, decontaminate."""
    h, w = bgr.shape[:2]
    mask = cv.resize(raw_alpha, (w, h), interpolation=cv.INTER_LINEAR).astype("f")
    guide = cv.cvtColor(bgr, cv.COLOR_BGR2GRAY).astype("f") / 255.0
    x, y = cv.blur(guide, (5, 5)), cv.blur(mask, (5, 5))
    slope = (cv.blur(mask * guide, (5, 5)) - x * y) / (cv.blur(guide * guide, (5, 5)) - x * x + 0.001)
    a = np.clip((cv.blur(slope, (5, 5)) * guide + cv.blur(y - slope * x, (5, 5)) - 0.22) / 0.56, 0.0, 1.0)
    a = cv.erode(a, np.ones((3, 3), np.uint8), iterations=1)
    a_u8 = np.clip(a * 255.0, 0, 255).astype(np.uint8)
    # Fast vectorized edge color decontamination (~2ms/frame vs ~1000ms/frame cv.inpaint)
    out_bgr = bgr.copy()
    core = cv.erode((a_u8 > 220).astype(np.uint8), np.ones((5, 5), np.uint8), iterations=1)
    edge = (a_u8 > 0) & (a_u8 < 235) & (core == 0)
    if np.any(edge):
        fg_w = (a_u8 > 230).astype(np.float32)
        denom = cv.blur(fg_w, (13, 13))
        valid = edge & (denom > 0.05)
        if np.any(valid):
            denom_safe = denom + 1e-4
            bf = bgr.astype(np.float32)
            for c in range(3):
                bleed = cv.blur(bf[:, :, c] * fg_w, (13, 13)) / denom_safe
                out_bgr[:, :, c][valid] = np.clip(bleed[valid], 0, 255).astype(np.uint8)
    return np.dstack([out_bgr, a_u8])


def export_webm_matte(src: Path, out: Path, start: float = 0.0, dur: float | None = None, ratio: float = 0.5) -> dict:
    """Export 1080x1920 RVM-HR VP9 yuva420p matte using CUDA FP16 when available."""
    model = session()
    is_cuda = isinstance(model, _TorchRvm)
    names = None if is_cuda else [i.name for i in model.get_inputs()]
    out.parent.mkdir(parents=True, exist_ok=True)
    cap = cv.VideoCapture(str(src))
    fps = cap.get(cv.CAP_PROP_FPS) or 30.0
    w = int(cap.get(cv.CAP_PROP_FRAME_WIDTH)) or 1080
    h = int(cap.get(cv.CAP_PROP_FRAME_HEIGHT)) or 1920
    if start > 0:
        cap.set(cv.CAP_PROP_POS_MSEC, start * 1000.0)
    max_frames = int(round(dur * fps)) if dur else None
    state = model.init_state() if is_cuda else [np.zeros((1, 1, 1, 1), "f")] * 4
    threads = str(min(8, os.cpu_count() or 4))
    proc = subprocess.Popen([
        "ffmpeg", "-y", "-nostdin", "-v", "error",
        "-f", "rawvideo", "-pix_fmt", "bgra", "-s", f"{w}x{h}", "-r", f"{fps:.6f}", "-i", "-",
        "-c:v", "libvpx-vp9", "-pix_fmt", "yuva420p", "-b:v", "10M",
        "-auto-alt-ref", "0", "-row-mt", "1", "-threads", threads, "-cpu-used", "4",
        "-an", str(out),
    ], stdin=subprocess.PIPE)
    count = 0
    try:
        while max_frames is None or count < max_frames:
            ok, bgr = cap.read()
            if not ok:
                break
            if is_cuda:
                raw_a, state = model.step(bgr, state, ratio)
            else:
                inp = bgr[:, :, ::-1].transpose(2, 0, 1)[None].astype("f") / 255.0
                _, ra, *state = model.run(None, dict(zip(names, [inp, *state, np.array([ratio], "f")], strict=True)))
                raw_a = ra[0, 0]
            bgra = _hr_refine_and_decontam(bgr, np.clip(raw_a, 0.0, 1.0))
            assert proc.stdin is not None
            proc.stdin.write(bgra.tobytes())
            count += 1
    finally:
        cap.release()
        if proc.stdin:
            proc.stdin.close()
        rc = proc.wait()
        if rc != 0:
            raise RuntimeError(f"ffmpeg VP9 matte failed (exit {rc})")
    return {"out": str(out), "frames": count, "backend": "cuda-fp16" if is_cuda else "onnx-cpu"}


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--src", help="Input MP4 for RVM-HR WebM alpha matte export")
    ap.add_argument("--out", help="Output .webm path (VP9 yuva420p)")
    ap.add_argument("--start", type=float, default=0.0)
    ap.add_argument("--dur", type=float, default=None)
    ap.add_argument("--ratio", type=float, default=0.5)
    args = ap.parse_args()
    if args.src and args.out:
        import json
        print(json.dumps(export_webm_matte(Path(args.src), Path(args.out), args.start, args.dur, args.ratio)))
    else:
        m = session()
        print("OK video_matte backend:", getattr(m, "backend", "onnx-cpu"))
