"""Keep a portrait camera beside a letterboxed screen share inside its pane."""
import itertools

import cv2 as cv
import numpy as np


def sample(frame):
    h, w = frame.shape[:2]
    if h < 24 or w <= h:
        return 0, 0, 0
    # A shared desktop has black rails above and below, but content between.
    rails = frame[[h//24, h//14, h-h//14, h-h//24], :, 1]
    level = int(rails[:, w//2::16].mean()), int(rails[:, :w//2:16].mean())
    for side in (1, -1):
        if level[0 if side == 1 else 1] > 3:
            continue
        bright = np.flatnonzero(rails[:, ::side].max(axis=0) > 12)
        if not len(bright):
            continue
        edge = int(bright[-1]) + 1
        if not .38*h <= edge <= min(.85*h, .48*w):
            continue
        view = frame[:, ::side, 1]
        if view[h//6:-h//6:10, edge+8::10].std() < 12:
            continue
        return side*edge, *level
    return 0, *level


def constrain(track, poses, panels):
    """Require a persistent seam and a real face on the camera side."""
    samples = track.get("screenSamples", [])
    w, h = track["width"], track["height"]
    spans, fades = [], {}
    for side, group in itertools.groupby(range(len(samples)), lambda i: np.sign(samples[i][0])):
        frames = list(group)
        if not side or len(frames) < 9 or any(i in panels for i in frames):
            continue
        edges = [abs(samples[i][0]) for i in frames]
        if max(edges)-min(edges) > 6:
            continue
        width = min(edges)-5
        lo = 0 if side > 0 else w-width
        hits = sum(any(lo < x+b/2 < lo+width for x, _, b, _ in
                       track["faceSamples"].get(str(i), [])) for i in frames)
        if hits < 2:
            continue
        a, b = frames[0], frames[-1]+1
        shot = poses[a:b]
        shot[:, 2] = np.maximum(shot[:, 2], h*9/16 / width)
        half = h*9/32 / shot[:, 2]
        shot[:, 0] = np.clip(shot[:, 0]*w, lo+half, lo+width-half)/w
        spans.append(dict(start=a, end=b, left=lo, right=lo+width))
        # Rebuild short source dissolves from the clean portraits at both ends.
        # A hard cut, or a level change unrelated to a dissolve, stays intact.
        for end, step in ((a,-1), (b-1,1)):
            col = 1 if side > 0 else 2
            levels = [samples[i][col] for i in range(end,end+step*13,step)
                      if 0 <= i < len(samples)]
            for k in range(1,len(levels)-1):
                if levels[k]-levels[k-1] < 3:
                    break
                if k >= 3 and abs(levels[k+1]-levels[k]) <= 2:
                    first, last = sorted((end, end+step*k))
                    fades[first] = last
                    break
    return spans, fades


def portraits(reader, poses, fades, crop):
    """Read each source frame once. Only buffer the two clean dissolve endpoints."""
    skip = 0
    for i, pose in enumerate(poses):
        if i < skip:
            continue
        ok, raw = reader.read()
        if not ok:
            raise ValueError(f"Missing frame {i}")
        if i in fades:
            last = fades[i]
            skip = last+1
            first = crop(raw, *pose)
            for _ in range(last-i):
                ok, tail = reader.read()
                if not ok:
                    raise ValueError("Incomplete screen transition")
            final = crop(tail, *poses[last])
            # Watermark and captions are painted in-place by the caller.
            yield raw, first.copy()
            for j in range(i+1, last):
                u = (j-i)/(last-i)
                yield raw, cv.addWeighted(first, 1-u, final, u, 0)
            yield tail, final
        else:
            yield raw, None
