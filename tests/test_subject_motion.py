import sys, unittest
from pathlib import Path
import numpy as np
import cv2 as cv

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import subject_motion as sm
from motion_review import review_batch
from unittest.mock import patch


def mask(x=55, y=29):
    image = np.zeros((320, 180), np.uint8)
    image[y:, x : x + 65] = 255
    return cv.imencode(".png", image)[1]


class SpeakerMotion(unittest.TestCase):
    def test_shared_mode_warns_advisory_without_blocking(self):
        rows = [
            dict(
                name=str(i),
                blockers=[],
                direction=dict(accent=color, beats=[dict(kind="surround", mode=mode)]),
            )
            for i, (color, mode) in enumerate(
                [("#ff0000", "focus"), ("#ff0000", "thread"), ("#ffffff", "focus")]
            )
        ]
        with patch("motion_review.review", return_value=rows):
            results = review_batch([Path("batch.json")])
        # Same mode is allowed across clips when context fits; advisory prompts review
        self.assertEqual([bool(r["blockers"]) for r in results], [False, False, False])
        self.assertEqual([bool(r["advisories"]) for r in results], [True, False, True])

    def test_lock_and_travel(self):
        pose, report = sm.track(
            {i: mask(40 + i % 2) for i in range(15)}, "focus", "", set()
        )
        self.assertEqual(report["travel"], 0)
        self.assertEqual(report["side"], "right")
        pose, report = sm.track(
            {i: mask(40 + i) for i in range(34)}, "thread", "", set()
        )
        self.assertGreater(report["travel"], 80)
        self.assertEqual(len(set(p[3] for p in pose.values())), 1)

    def test_clearance_and_cuts(self):
        masks = {0: mask(y=8), 1: mask(y=8)}
        sm.track(masks, "daylight", "", set())
        with self.assertRaises(ValueError):
            sm.track(masks, "split", "beda", set())
        with self.assertRaises(ValueError):
            sm.track(masks, "focus", "", {1})
        with self.assertRaises(ValueError):
            sm.track({0: mask(y=320)}, "thread", "", set())

    def test_layers(self):
        matte = np.zeros((1920, 1080), np.float32)
        matte[190:, 330:720] = 1
        for mode in sm.MODES:
            with self.subTest(mode=mode):
                frame = np.full((1920, 1080, 3), 110, np.uint8)
                beat = dict(mode=mode, behind=True, start=0, end=3)
                sm.validate(beat)
                sm.paint(frame, beat, 1.5, matte, (330, 720, 190, 1), "#ffd690")
                self.assertTrue((frame[190:, 330:720] == 110).all())
                self.assertTrue((frame[1080:] == 110).all())
                self.assertGreater(np.count_nonzero(frame[:1080] > 155), 200)

    def test_no_unmasked_or_unrelated_label(self):
        for mode, behind in [("daylight", True), ("split", False), ("missing", True)]:
            with self.assertRaises(ValueError):
                sm.validate(
                    dict(start=0, end=3, behind=behind, mode=mode, label="beda")
                )
