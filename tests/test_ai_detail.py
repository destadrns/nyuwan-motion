"""Tests for the optional portrait detail pass. No GPU or model required."""

import sys
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

import cv2 as cv
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import ai_detail as ai


class DetailTests(unittest.TestCase):
    def test_only_low_resolution_closeups(self):
        pose = (0.5, 0.5, 1)
        boxes = [[400, 300, 160, 200], [875, 300, 170, 200]]
        self.assertIsNone(ai.region((960, 1920), pose, boxes))
        self.assertIsNone(ai.region((860, 1920), pose, boxes[:1]))
        self.assertEqual(ai.region((860, 1920), pose, boxes), (816, 240))
        self.assertIsNone(ai.region((240, 400), pose, boxes))

    @patch.object(ai, "available", return_value=None)
    def test_missing_model(self, available):
        args = (None, None, {}, [], {}, {})
        self.assertEqual(ai.prepare(*args, "off", None), {})
        available.assert_not_called()
        self.assertEqual(ai.prepare(*args, "auto", None), {})
        with self.assertRaises(FileNotFoundError):
            ai.prepare(*args, "on", None)

    def test_feathered_mix_does_not_touch_background(self):
        with TemporaryDirectory() as tmp:
            work = Path(tmp)
            (work / "ai-detail").mkdir()
            cv.imwrite(
                str(work / "ai-detail/000001.png"),
                np.full((640, 576, 3), 200, np.uint8),
            )
            frame = np.zeros((1920, 1080, 3), np.uint8)
            ai.blend(frame, (860, 1920), (0.5, 0.5, 1), work, 1, (816, 270))
            self.assertEqual(frame[960, 540, 0], 96)
            self.assertFalse(frame[:500].any())
            self.assertFalse(frame[:, :200].any())
