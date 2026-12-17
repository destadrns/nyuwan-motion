"""Run from the repository root with python examples/sports_podcast/check.py."""

import numpy as np
from framing import camera, stacked
from scenes import DURATIONS, paint

faces = {
    0: [[300, 100, 200, 200]],
    3: [[306, 100, 200, 200]],
    5: [[1400, 100, 200, 200]],
}
track = camera(faces, [0, 5, 10, 15], [400, 1500, None, 900], 20)
assert np.all(track[:5] == 403) and np.all(track[5:10] == 1500)
assert np.isnan(track[10:15]).all() and np.all(track[15:] == 900)
for close in (True, False):
    frame = stacked(np.zeros((1080, 1920, 3), np.uint8), close)
    assert frame.shape == (1920, 1080, 3)
for i, d in enumerate(DURATIONS, 1):
    for t in (0.25, d / 2, d - 0.25):
        frame.fill(0)
        paint(i, t, d, frame)
        assert frame.any()
print("5 scenes, locked shots, hard cut, missing faces and both split layouts OK")
