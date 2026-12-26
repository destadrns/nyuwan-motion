"""Self-check for Nyuwanlex local stack (Python AI/CV libs, GPU/CPU, FFmpeg, standalone binaries)."""
import argparse
import importlib
import os
import platform
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CORE_MODULES = [
    "torch", "ctranslate2", "faster_whisper", "whisper", "stable_whisper",
    "cv2", "norfair", "pysubs2", "av", "onnxruntime", "yt_dlp", "soundfile",
    "pooch", "moderngl", "scipy", "PIL",
]
OPT_MODULES = ["pyannote.audio", "demucs", "supervision"]


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--profile", choices=["studio", "v2", "cutout"], default="studio")
    profile = parser.parse_args().profile
    modules = CORE_MODULES
    if profile == "v2":
        modules = ["av", "numpy", "scipy", "cv2", "mediapipe", "PIL", "moderngl", "onnxruntime", "pooch", "soundfile"]
    elif profile == "cutout":
        modules = [*modules, "rembg"]
    failed = []
    for mod in modules:
        try:
            m = importlib.import_module(mod)
            ver = getattr(m, "__version__", "ok")
            print(f"[OK]  py:{mod:16s} {ver}")
        except Exception as exc:
            print(f"[ERR] py:{mod:16s} {exc}")
            failed.append(mod)

    for mod in (OPT_MODULES if profile == "studio" else []):
        try:
            m = importlib.import_module(mod)
            ver = getattr(m, "__version__", "ok")
            print(f"[OK]  opt:{mod:15s} {ver}")
        except Exception:
            print(f"[OPT] opt:{mod:15s} not installed (optional)")

    if not failed and profile != "v2":
        import ctranslate2  # type: ignore
        import torch  # type: ignore

        cuda_ok = torch.cuda.is_available()
        gpu_name = torch.cuda.get_device_name(0) if cuda_ok else "CPU mode"
        ct2_cuda = ctranslate2.get_cuda_device_count()
        print(f"[GPU] torch.cuda={cuda_ok} ({gpu_name}) | ctranslate2_gpus={ct2_cuda}")

    subprocess.run(["ffprobe", "-version"], stdout=subprocess.DEVNULL, check=True)
    enc = subprocess.run(["ffmpeg", "-hide_banner", "-encoders"], capture_output=True, text=True).stdout
    flt = subprocess.run(["ffmpeg", "-hide_banner", "-filters"], capture_output=True, text=True).stdout
    nvenc_ok = "h264_nvenc" in enc
    nvenc_hw = False
    if nvenc_ok:
        probe = subprocess.run(
            ["ffmpeg", "-hide_banner", "-loglevel", "error", "-f", "lavfi", "-i",
             "color=c=black:s=256x256:d=0.1", "-frames:v", "1", "-c:v", "h264_nvenc", "-f", "null", "-"],
            capture_output=True,
        )
        nvenc_hw = probe.returncode == 0
    ass_ok = " ass " in flt
    print(f"[FFM] h264_nvenc={nvenc_ok} (hw_ready={nvenc_hw}) | libass={ass_ok}")

    opt_env = ("PEXELS_API_KEY", "PIXABAY_API_KEY", "OPENAI_API_KEY", "FAL_KEY", "COMFYUI_URL")
    env_flags = " | ".join(f"{k}={bool(os.environ.get(k, '').strip())}" for k in opt_env)
    print(f"[ENV] {env_flags}")

    is_win = platform.system() == "Windows"
    bins = [
        ("yunet_onnx", ROOT / "bin" / "models" / "face_detection_yunet_2023mar.onnx", True),
        ("font_display", ROOT / "public" / "fonts" / "nyuwan" / "BricolageGrotesque.ttf", True),
        ("font_serif", ROOT / "public" / "fonts" / "nyuwan" / "InstrumentSerif-Italic.ttf", True),
        ("font_mono", ROOT / "public" / "fonts" / "nyuwan" / "SpaceMono-Bold.ttf", True),
        ("font_sub", ROOT / "public" / "fonts" / "dm-sans" / "DM-Sans.ttf", True),
        ("sfx_manifest", ROOT / "public" / "sfx" / "real" / "manifest.json", True),
        ("sfx_director", ROOT / "scripts" / "sfx_director.py", True),
        ("palette_py", ROOT / "scripts" / "adaptive_palette.py", True),
        ("style_router", ROOT / "scripts" / "style_router.py", True),
        ("adaptive_kit", ROOT / "src" / "components" / "AdaptiveStyleKit.tsx", True),
        ("adaptive_kit_more", ROOT / "src" / "components" / "AdaptiveStyleKitMore.tsx", True),
        ("visual_metaphors", ROOT / "src" / "components" / "VisualMetaphors.tsx", True),
        ("sub_mograph_kit", ROOT / "src" / "components" / "SubMographKit.tsx", True),
        ("deep_filter", ROOT / "bin" / ("deep-filter.exe" if is_win else "deep-filter"), False),
        ("realesrgan", ROOT / "bin" / "realesrgan", False),
        ("rife", ROOT / "bin" / "rife", False),
    ]
    for name, path, required in bins:
        if path.is_dir():
            pattern = "*.exe" if is_win else "*vulkan*"
            found = list(path.rglob(pattern))
            ok = len(found) > 0
            label = str(found[0].relative_to(ROOT)) if ok else str(path.relative_to(ROOT))
        else:
            ok = path.exists()
            label = str(path.relative_to(ROOT))
        tag = "OK" if ok else ("ERR" if required else "OPT")
        print(f"[{tag:3s}] bin:{name:12s} {label}")
        if required and not ok:
            failed.append(name)

    if failed:
        print(f"\nFAILED (required): {failed}")
        sys.exit(1)
    print("\nALL REQUIRED CHECKS PASSED")


if __name__ == "__main__":
    main()
