import unittest

from scripts.media_prep import _smooth_shot_trajectory


class TrackingTest(unittest.TestCase):
    def test_small_speaker_movements_keep_camera_locked(self):
        self.assertEqual(_smooth_shot_trajectory([500, 510, 490] * 30, 30, 608), [500] * 90)

    def test_sustained_change_reframes_smoothly(self):
        x = _smooth_shot_trajectory([400] * 90 + [1200] * 90, 30, 608)
        self.assertLess(x[0], 460)
        self.assertGreater(x[-1], 1140)
        self.assertLess(max(abs(a - b) for a, b in zip(x, x[1:])), 60)
