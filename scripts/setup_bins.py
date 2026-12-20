#!/usr/bin/env python3
"""
Nyuwanlex — Automated Binary & Model Downloader
Downloads standalone GPU/ONNX runtime assets into bin/ on first install so the GitHub repo stays tiny:
  1. YuNet neural face detector ONNX (OpenCV 5.1 FaceDetectorYN)
  2. DeepFilterNet3 standalone 48kHz voice denoiser (Windows/Linux/macOS)
  3. Real-ESRGAN NCNN Vulkan AI upscaler (Windows/Linux/macOS)
  4. RIFE NCNN Vulkan 60fps optical-flow frame interpolator (Windows/Linux/macOS)
"""
import argparse
import hashlib
import os
import pathlib
import platform
import shutil
import stat
import sys
import tarfile
import urllib.request
import zipfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
BIN_DIR = ROOT / "bin"
UA = {"User-Agent": "Nyuwanlex-Setup/1.0"}

YUNET_URL = (
    "https://media.githubusercontent.com/media/opencv/opencv_zoo/main/models/face_detection_yunet/"
    "face_detection_yunet_2023mar.onnx"
)

YUNET = BIN_DIR / "models" / "face_detection_yunet_2023mar.onnx"
YUNET_HASH = "8f2383e4dd3cfbb4553ea8718107fc0423210dc964f9f4280604804ed2552fa4"


def valid_model(path, digest):
    return path.is_file() and hashlib.sha256(path.read_bytes()).hexdigest() == digest


def ensure_model(path, url, digest, online, command):
    if valid_model(path, digest):
        return
    if not online:
        raise FileNotFoundError(f"Missing or invalid {path.name}. Run online: {command}")
    import pooch
    pooch.retrieve(url, "sha256:" + digest, fname=path.name, path=path.parent)


def ensure_yunet(online=True):
    ensure_model(YUNET, YUNET_URL, YUNET_HASH, online, "python scripts/setup_bins.py --yunet-only")


PLATFORM_ASSETS = {
    "Windows": {
        "deep_filter": (
            "https://github.com/Rikorose/DeepFilterNet/releases/download/v0.5.6/"
            "deep-filter-0.5.6-x86_64-pc-windows-msvc.exe",
            BIN_DIR / "deep-filter.exe",
        ),
        "realesrgan": (
            "https://github.com/xinntao/Real-ESRGAN/releases/download/v0.2.5.0/"
            "realesrgan-ncnn-vulkan-20220424-windows.zip",
            BIN_DIR / "realesrgan",
        ),
        "rife": (
            "https://github.com/nihui/rife-ncnn-vulkan/releases/download/20221029/"
            "rife-ncnn-vulkan-20221029-windows.zip",
            BIN_DIR / "rife",
        ),
    },
    "Linux": {
        "deep_filter": (
            "https://github.com/Rikorose/DeepFilterNet/releases/download/v0.5.6/"
            "deep-filter-0.5.6-x86_64-unknown-linux-musl",
            BIN_DIR / "deep-filter",
        ),
        "realesrgan": (
            "https://github.com/xinntao/Real-ESRGAN/releases/download/v0.2.5.0/"
            "realesrgan-ncnn-vulkan-20220424-ubuntu.zip",
            BIN_DIR / "realesrgan",
        ),
        "rife": (
            "https://github.com/nihui/rife-ncnn-vulkan/releases/download/20221029/"
            "rife-ncnn-vulkan-20221029-ubuntu.zip",
            BIN_DIR / "rife",
        ),
    },
    "Darwin": {
        "deep_filter": (
            "https://github.com/Rikorose/DeepFilterNet/releases/download/v0.5.6/"
            "deep-filter-0.5.6-aarch64-apple-darwin",
            BIN_DIR / "deep-filter",
        ),
        "realesrgan": (
            "https://github.com/xinntao/Real-ESRGAN/releases/download/v0.2.5.0/"
            "realesrgan-ncnn-vulkan-20220424-macos.zip",
            BIN_DIR / "realesrgan",
        ),
        "rife": (
            "https://github.com/nihui/rife-ncnn-vulkan/releases/download/20221029/"
            "rife-ncnn-vulkan-20221029-macos.zip",
            BIN_DIR / "rife",
        ),
    },
}


def download_file(url: str, dest: pathlib.Path) -> None:
    dest.parent.mkdir(parents=True, exist_ok=True)
    tmp = dest.with_suffix(dest.suffix + ".part")
    print(f"Downloading {dest.name} ...")
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=120) as resp, open(tmp, "wb") as f:
        shutil.copyfileobj(resp, f)
    tmp.replace(dest)
    if platform.system() != "Windows" and dest.suffix in ("", ".sh"):
        dest.chmod(dest.stat().st_mode | stat.S_IXUSR | stat.S_IXGRP | stat.S_IXOTH)


def download_and_extract_zip(url: str, out_dir: pathlib.Path) -> None:
    out_dir.mkdir(parents=True, exist_ok=True)
    archive = out_dir.with_suffix(".zip")
    download_file(url, archive)
    print(f"Extracting -> {out_dir} ...")
    with zipfile.ZipFile(archive, "r") as zf:
        zf.extractall(out_dir)
    archive.unlink(missing_ok=True)


def check_status() -> dict[str, bool]:
    sys_name = platform.system()
    df_name = "deep-filter.exe" if sys_name == "Windows" else "deep-filter"
    esr_exe = "realesrgan-ncnn-vulkan.exe" if sys_name == "Windows" else "realesrgan-ncnn-vulkan"
    rife_exe = "rife-ncnn-vulkan.exe" if sys_name == "Windows" else "rife-ncnn-vulkan"
    return {
        "yunet_onnx": valid_model(YUNET, YUNET_HASH),
        "deep_filter": (BIN_DIR / df_name).exists(),
        "realesrgan": any((BIN_DIR / "realesrgan").rglob(esr_exe)) if (BIN_DIR / "realesrgan").exists() else False,
        "rife": any((BIN_DIR / "rife").rglob(rife_exe)) if (BIN_DIR / "rife").exists() else False,
    }


def main() -> None:
    p = argparse.ArgumentParser(description="Download Nyuwanlex GPU/ONNX runtime binaries into bin/.")
    p.add_argument("--check", action="store_true", help="Only report status without downloading")
    p.add_argument("--yunet-only", action="store_true", help="Install just the face detector for Production V2")
    p.add_argument("--skip-vulkan", action="store_true", help="Skip optional Real-ESRGAN and RIFE Vulkan downloads")
    args = p.parse_args()

    status = check_status()
    if args.check:
        if args.yunet_only:
            status = {"yunet_onnx": status["yunet_onnx"]}
        for k, ok in status.items():
            print(f"[{'OK' if ok else 'MISSING'}] {k}")
        sys.exit(0 if all(status.values()) else 1)

    if not status["yunet_onnx"]:
        ensure_yunet()
    else:
        print("[SKIP] yunet_onnx already present")
    if args.yunet_only:
        return

    sys_name = platform.system()
    assets = PLATFORM_ASSETS.get(sys_name)
    if not assets:
        print(f"Unsupported OS for auto-binary download: {sys_name}")
        return

    if not status["deep_filter"]:
        url, dst = assets["deep_filter"]
        download_file(url, dst)
    else:
        print("[SKIP] deep_filter already present")

    if not args.skip_vulkan:
        if not status["realesrgan"]:
            url, out_dir = assets["realesrgan"]
            download_and_extract_zip(url, out_dir)
        else:
            print("[SKIP] realesrgan already present")

        if not status["rife"]:
            url, out_dir = assets["rife"]
            download_and_extract_zip(url, out_dir)
        else:
            print("[SKIP] rife already present")

    final = check_status()
    print("\nBinary Status:")
    for k, ok in final.items():
        print(f"  [{'OK' if ok else 'MISSING'}] {k}")


if __name__ == "__main__":
    main()
