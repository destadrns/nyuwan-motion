import cv2 as cv
import numpy as np
from scipy.ndimage import gaussian_filter1d


def camera(faces, cuts, poses, n):
    """Return pixel centers for 1920x1080 at 30 fps. None marks a split shot."""
    if (
        not cuts
        or cuts[0] != 0
        or len(cuts) != len(poses)
        or any(a >= b for a, b in zip(cuts, cuts[1:] + [n]))
    ):
        raise ValueError(
            "Supply one fallback per shot, with increasing frame starts from 0"
        )
    cam = np.full(n, np.nan)
    for start, end, p in zip(cuts, cuts[1:] + [n], poses):
        if p is None:
            continue
        pts = []
        for k in range(start, end):
            if not faces.get(k):
                continue
            x, y, w, h = max(faces[k], key=lambda r: r[2])
            pts.append((k, x + w / 2, w))
        if not pts:
            cam[start:end] = float(p)
            continue
        k, x, w = np.array(pts).T
        mid = np.median(x)
        if max(abs(x - mid) + w / 2) < 242:
            cam[start:end] = mid
        else:
            path = np.interp(np.arange(start, end), k, x)
            cam[start:end] = gaussian_filter1d(path, 8, mode="nearest")
    return cam


def stacked(frame, close=False):
    """Two seated speakers on opposite halves. Check the seam before delivery."""
    if frame.shape != (1080, 1920, 3):
        raise ValueError("Expected 1920x1080 BGR")
    tiles = []
    for half in np.hsplit(frame, 2):
        tile = half[:853] if close else half[155:795, 120:840]
        tiles.append(cv.resize(tile, (1080, 960)))
    return np.vstack(tiles)
