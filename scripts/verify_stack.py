"""Self-check for Nyuwanlex local stack (Python AI/CV libs, GPU/CPU, FFmpeg, standalone binaries)."""
import importlib
import platform
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CORE_MODULES = [
    "torch", "ctranslate2", "faster_whisper", "whisper", "stable_whisper",
    "cv2", "norfair", "pysubs2", "av", "rembg", "onnxruntime", "yt_dlp", "soundfile",
    "pooch", "moderngl", "scipy", "PIL",
]
OPT_MODULES = ["pyannote.audio", "demucs", "supervision"]


def main() -> None:
    failed = []
    for mod in CORE_MODULES:
        try:
            m = importlib.import_module(mod)
            ver = getattr(m, "__version__", "ok")
            print(f"[OK]  py:{mod:16s} {ver}")
        except Exception as exc:
            print(f"[ERR] py:{mod:16s} {exc}")
            failed.append(mod)

    for mod in OPT_MODULES:
        try:
            m = importlib.import_module(mod)
            ver = getattr(m, "__version__", "ok")
            print(f"[OK]  opt:{mod:15s} {ver}")
        except Exception:
            print(f"[OPT] opt:{mod:15s} not installed (optional)")

    if not failed:
        import ctranslate2  # type: ignore
        import torch  # type: ignore

        cuda_ok = torch.cuda.is_available()
        gpu_name = torch.cuda.get_device_name(0) if cuda_ok else "CPU mode"
        ct2_cuda = ctranslate2.get_cuda_device_count()
        print(f"[GPU] torch.cuda={cuda_ok} ({gpu_name}) | ctranslate2_gpus={ct2_cuda}")

    enc = subprocess.run(["ffmpeg", "-hide_banner", "-encoders"], capture_output=True, text=True).stdout
    flt = subprocess.run(["ffmpeg", "-hide_banner", "-filters"], capture_output=True, text=True).stdout
    nvenc_ok = "h264_nvenc" in enc
    ass_ok = " ass " in flt
    print(f"[FFM] h264_nvenc={nvenc_ok} | libass={ass_ok}")

    is_win = platform.system() == "Windows"
    bins = [
        ("yunet_onnx", ROOT / "bin" / "models" / "face_detection_yunet_2023mar.onnx", True),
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
