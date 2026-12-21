import sys, unittest
from pathlib import Path
import numpy as np
import cv2 as cv

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import gesture_light as light
from motion_review import retained_motion
from subject_motion import MODES, paint, validate
from scene_examples.studies import PAINTERS


class Gesture(unittest.TestCase):
    def test_existing_families_stay_available(self):
        self.assertTrue({"split", "daylight", "focus", "return", "thread", "sunrise"} <= MODES)
        self.assertTrue({"morning", "dial"} <= PAINTERS.keys())

    points = [[0.6, 925, 1000], [0.8, 920, 900], [1, 925, 790]]

    def test_response(self):
        beat = dict(
            kind="surround",
            mode="sunrise",
            behind=True,
            start=0,
            end=2,
            gesture=self.points,
        )
        validate(beat)
        self.assertEqual(light.sample(self.points, 0.4)[1], 0)
        self.assertGreater(light.sample(self.points, 0.8)[2], 0)
        self.assertGreater(light.sample(self.points, 1.1)[1], 0.95)
        self.assertEqual(light.sample(self.points, 1.2)[2], 0)
        for pts in [
            [],
            [[0.6, 10, 10], [0.6, 300, 300]],
            [[0.6, 10, 10], [0.8, 11, 14]],
            [[0.6, 10, 10], [0.8, 1100, 800]],
        ]:
            with self.assertRaises(ValueError):
                validate(dict(beat, gesture=pts))
        matte = np.zeros((1920, 1080), np.float32)
        matte[:, 300:750] = 1
        frame = np.full((1920, 1080, 3), 100, np.uint8)
        paint(frame, beat, 0.8, matte, (300, 750, 195, 1), "#ffcd75")
        self.assertTrue((frame[:, 300:750] == 100).all())
        self.assertTrue((frame[1200:] == 100).all())
        self.assertTrue((frame[:900, 750:] > 180).any())

    def test_missed_contact(self):
        alpha = np.zeros((320, 180), np.uint8)

        def check():
            light.verify(
                {
                    round(t * 30): cv.imencode(".png", alpha)[1]
                    for t, x, y in self.points
                },
                self.points,
            )

        with self.assertRaises(ValueError):
            check()
        alpha[:, 150:] = 255
        check()

    def test_revisions_can_add_not_erase(self):
        a = dict(kind="surround", mode="daylight", anchor="pagi")
        b = dict(effect="video", study={"name": "morning"})
        c = dict(
            retainMotion=[a, b],
            direction=dict(beats=[dict(a, start=1)]),
            scenes=[dict(effect="photo", start=3), dict(b, start=6)],
        )
        self.assertFalse(retained_motion(c))
        self.assertTrue(retained_motion(dict(c, scenes=[])))
        self.assertTrue(retained_motion(dict(c, direction={})))
        self.assertTrue(retained_motion(dict(c, retainMotion=[b, a])))
