"""Import from an agent-authored scene. Never executes code supplied in a plan."""

import subprocess as sp
from pathlib import Path
import numpy as np
import cv2 as cv
from PIL import ImageFont
from functools import lru_cache

ROOT = Path(__file__).resolve().parents[1]


def smooth(t):
    t = max(0, min(t, 1))
    return t * t * (3 - 2 * t)


@lru_cache(64)
def _arc(points):
    xy = np.asarray(points, dtype=float)
    if xy.ndim != 2 or xy.shape[1] != 2 or len(xy) < 2 or not np.isfinite(xy).all():
        raise ValueError("Use at least two finite XY points")
    lengths = np.linalg.norm(np.diff(xy, axis=0), axis=1)
    keep = np.r_[True, lengths > 0]
    if not lengths.sum():
        raise ValueError("A path must cover some distance")
    return xy[keep], np.r_[0, np.cumsum(lengths)][keep] / lengths.sum()


def follow(points, progress):
    """Return x, y and tangent radians by travelled distance, independent of frame history."""
    xy, distance = _arc(tuple(map(tuple, points)))
    t = min(1, max(0, progress))
    before, center, after = np.array(
        [np.interp([t - 0.018, t, t + 0.018], distance, axis) for axis in xy.T]
    ).T
    dx, dy = after - before
    return float(center[0]), float(center[1]), float(np.arctan2(dy, dx))


@lru_cache(128)
def font(size, family="sans"):
    path = {
        "sans": "public/fonts/dm-sans/DM-Sans.ttf",
        "display": "public/fonts/anton/Anton-Regular.ttf",
        "book": "animations/styles/stick-figure/engine/template/web/fonts/Lora-Variable.ttf",
    }[family]
    face = ImageFont.truetype(str(ROOT / path), size)
    if family == "sans":
        face.set_variation_by_axes([32, 770])
    return face


def film(path, seconds, paint):
    """Render RGB frames and a five-phase proof. Return fields for a video scene."""
    path = Path(path)
    count = round(seconds * 30)
    if count < 5 or path.exists():
        raise ValueError("Use a new path and at least five frames")
    path.parent.mkdir(parents=True, exist_ok=True)
    proof = []
    with sp.Popen(
        [
            "ffmpeg",
            "-n",
            "-v",
            "error",
            "-f",
            "rawvideo",
            "-pix_fmt",
            "rgb24",
            "-s",
            "1080x1920",
            "-r",
            "30",
            "-i",
            "-",
            "-an",
            "-c:v",
            "libx264",
            "-threads",
            "4",
            "-preset",
            "veryfast",
            "-crf",
            "14",
            "-pix_fmt",
            "yuv420p",
            path,
        ],
        stdin=sp.PIPE,
    ) as encoder:
        for i in range(count):
            pixels = np.asarray(paint(i / 30, i / (count - 1)))
            if pixels.dtype != np.uint8 or pixels.shape != (1920, 1080, 3):
                raise ValueError("Expected 1080x1920 RGB uint8")
            if i in (0, count // 4, count // 2, count * 3 // 4, count - 1):
                proof.append(cv.resize(pixels, (180, 320), interpolation=cv.INTER_AREA))
            encoder.stdin.write(pixels.tobytes())
    if encoder.returncode:
        raise RuntimeError("Scene encoder failed")
    cv.imwrite(str(path.with_suffix(".proof.jpg")), np.hstack(proof)[:, :, ::-1])
    return dict(effect="video", src=path.name, playback="complete")
