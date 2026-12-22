"""Optional Real-ESRGAN detail pass on the speaking face before compositing."""

from pathlib import Path
import os
import subprocess
import tempfile

import cv2 as cv
import numpy as np

ROOT = Path(__file__).resolve().parents[1] / "bin/realesrgan"
MODEL = "realesr-general-x4v3"


def available():
    exe = ROOT / (
        "realesrgan-ncnn-vulkan.exe" if os.name == "nt" else "realesrgan-ncnn-vulkan"
    )
    return (
        exe
        if exe.is_file()
        and all(
            (ROOT / "models" / (MODEL + ext)).is_file() for ext in (".param", ".bin")
        )
        else None
    )


def region(shape, pose, boxes):
    h, w = shape[:2]
    x, y, zoom = pose
    scale = min(w / 1080, h / 1920) / zoom
    if scale >= 0.5 or min(h, w) < 320:
        return None
    left = np.clip(x * w - 540 * scale, 0, w - 1080 * scale)
    top = np.clip(y * h - 960 * scale, 0, h - 1920 * scale)
    for a, b, bw, bh in sorted(boxes, key=lambda box: abs(box[0] + box[2] / 2 - x * w)):
        cx, cy = a + bw / 2, b + bh / 2
        if (
            abs(cx - left - 540 * scale) > 215 * scale
            or abs(cy - top - 960 * scale) > 850 * scale
        ):
            continue
        ix = int(np.clip(round(cx) - 144, 0, w - 288))
        iy = int(np.clip(round(cy) - 160, 0, h - 320))
        return ix, iy
    return None


def prepare(edit, work, track, poses, panels, scenes, mode, gpu):
    if mode not in ("auto", "off", "on"):
        raise ValueError("aiUpscale must be auto, on or off")
    if mode == "off":
        return {}
    exe = available()
    if not exe:
        if mode == "on":
            raise FileNotFoundError(
                "Install NCNN and convert the general x4v3 weights first"
            )
        return {}
    ratio = min(track["width"] / 1080, track["height"] / 1920)
    if mode == "auto" and (
        len(panels) == len(poses) or all(ratio >= 0.5 * z for _, _, z in poses)
    ):
        return {}
    cache = work / "ai-detail"
    samples = track["faceSamples"]
    jobs = {}
    cap = cv.VideoCapture(str(edit))
    try:
        for start in range(0, len(poses), 120):
            with tempfile.TemporaryDirectory(dir=work) as tmp:
                src, dst = Path(tmp) / "in", Path(tmp) / "out"
                src.mkdir()
                dst.mkdir()
                batch = {}
                for i in range(start, min(start + 120, len(poses))):
                    ok, raw = cap.read()
                    if not ok:
                        raise ValueError(f"Missing AI input frame {i}")
                    if i in panels or i in scenes:
                        continue
                    boxes = samples.get(str(i - i % 3), [])
                    pos = region(raw.shape, poses[i], boxes)
                    if pos:
                        x, y = pos
                        if not cv.imwrite(
                            str(src / f"{i:06}.png"), raw[y : y + 320, x : x + 288]
                        ):
                            raise OSError("Cannot write AI input")
                        batch[i] = pos
                if not batch:
                    continue
                cache.mkdir(exist_ok=True)
                cmd = [
                    str(exe),
                    "-i",
                    str(src),
                    "-o",
                    str(dst),
                    "-n",
                    MODEL,
                    "-m",
                    str(ROOT / "models"),
                    "-s",
                    "4",
                    "-t",
                    "384",
                    "-j",
                    "2:2:2",
                    "-f",
                    "png",
                ]
                if gpu is not None:
                    cmd.extend(["-g", str(int(gpu))])
                with (work / "vulkan.log").open("ab") as log:
                    # The GPU driver can crash once in a long render. Retry this batch, last time with one worker.
                    for jobs_arg in ("2:2:2", "2:2:2", "1:1:1"):
                        cmd[cmd.index("-j") + 1] = jobs_arg
                        try:
                            subprocess.run(cmd, check=True, stdout=log, stderr=log)
                            break
                        except subprocess.CalledProcessError as error:
                            print("AI detail retry after exit", error.returncode, flush=True)
                            if jobs_arg == "1:1:1":
                                raise
                for i, pos in batch.items():
                    name = f"{i:06}.png"
                    detail = cv.imread(str(dst / name))
                    if detail is None or detail.shape[:2] != (1280, 1152):
                        raise ValueError(f"Invalid AI output {i}")
                    if not cv.imwrite(
                        str(cache / name),
                        cv.resize(detail, (576, 640), interpolation=cv.INTER_AREA),
                    ):
                        raise OSError("Cannot cache AI output")
                    jobs[i] = pos
                print("AI detail", len(jobs), "frames through", i, flush=True)
    finally:
        cap.release()
    if not jobs and mode == "on":
        raise ValueError("No eligible close-ups for AI detail")
    return jobs


def blend(frame, shape, pose, work, i, pos):
    h, w = shape[:2]
    x, y, z = pose
    scale = min(w / 1080, h / 1920) / z
    left = np.clip(x * w - 540 * scale, 0, w - 1080 * scale)
    top = np.clip(y * h - 960 * scale, 0, h - 1920 * scale)
    ix, iy = pos
    tile = cv.imread(str(work / "ai-detail" / f"{i:06}.png"))
    if tile is None or tile.shape[:2] != (640, 576):
        raise ValueError(f"Invalid cached AI frame {i}")
    x0, y0 = max(0, round((ix - left) / scale)), max(0, round((iy - top) / scale))
    x1, y1 = min(1080, round((ix + 288 - left) / scale)), min(
        1920, round((iy + 320 - top) / scale)
    )
    dx, dy = left + x0 * scale - ix, top + y0 * scale - iy
    patch = cv.warpAffine(
        tile,
        np.array([[2 * scale, 0, 2 * dx + 0.5], [0, 2 * scale, 2 * dy + 0.5]]),
        (x1 - x0, y1 - y0),
        flags=cv.INTER_LINEAR | cv.WARP_INVERSE_MAP,
        borderMode=cv.BORDER_REPLICATE,
    )
    yy, xx = np.ogrid[: y1 - y0, : x1 - x0]
    r = ((xx * scale + dx - 144) / 143) ** 2 + ((yy * scale + dy - 160) / 159) ** 2
    alpha = np.clip((1 - r) * 1.25, 0, 0.48).astype("f")
    area = frame[y0:y1, x0:x1]
    area[:] = cv.blendLinear(patch, area, alpha, 1 - alpha)
