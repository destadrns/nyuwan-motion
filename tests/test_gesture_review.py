import unittest, sys
from pathlib import Path
import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import gesture_review as g
import subject_motion as sm


class HandReview(unittest.TestCase):
    def test_caption_moves_by_phrase_only_when_clearer(self):
        rows = [dict(times=[0], end=.7), dict(times=[.7], end=1.5), dict(times=[1.5], end=2)]
        beat = dict(start=.6, end=1.3, gesture=[[.6,425,1430],[1.1,450,1300]])
        self.assertEqual(g.caption_lanes(rows,[beat]),{0:1004,1:1004})
        beat["gesture"] = [[.6,425,1000],[1.1,450,1140]]
        self.assertEqual(g.caption_lanes(rows,[beat]),{})

    def setUp(self):
        rows = [dict(text="Tarik seperti ini", times=[0.1, 0.3, 0.5], end=1)]
        self.samples = [(i, [(210 + i * 5, 930)]) for i in range(0, 36, 6)]
        self.tracks = g.group(self.samples, rows)
        self.b = dict(
            kind="surround",
            mode="object",
            gesture="auto",
            behind=True,
            turn=60,
            prop="dial.png",
            start=0,
            end=1.6,
        )
        self.d = dict(beats=[self.b])

    def test_action_not_covered_by_insert(self):
        self.assertTrue(g.critique({}, [{}], self.tracks)["issues"])
        self.assertFalse(g.critique(dict(quiet=[[0, 1]]), [], self.tracks)["issues"])
        self.assertFalse(
            g.critique(
                dict(
                    gestureReview=[
                        dict(at=0.1, reason="Kedua tangan tertutup benda saat kontak")
                    ]
                ),
                [],
                self.tracks,
            )["issues"]
        )
        g.resolve(self.d, self.tracks)
        self.assertTrue(g.critique(self.d, [], self.tracks)["issues"])
        self.assertFalse(g.critique(self.d, [{}], self.tracks)["issues"])

    def test_no_hallucination(self):
        self.assertFalse(g.group([(i, [(21, 32)]) for i in range(0, 120, 6)], []))
        self.assertFalse(
            g.group([(1, [(50, 20)]), (25, [(100, 20)]), (48, [(160, 20)])], [])
        )
        with self.assertRaises(ValueError):
            g.resolve(self.d, [])

    def test_real_layer(self):
        g.resolve(self.d, self.tracks)
        sm.validate(self.b)
        before = np.full((1920, 1080, 3), 95, np.uint8)
        matte = np.zeros(before.shape[:2], "f")
        matte[:, 300:810] = 1
        prop = Image.new("RGBA", (210, 72), "#ffd258")
        frames = []
        for t in (0.4, 0.9):
            after = before.copy()
            sm.paint(after, self.b, t, matte, (300, 810, 210, -1), "#ffca5a", prop)
            frames.append(g.evidence(before, after, matte))
        self.assertFalse(g.inspect(frames))
        self.assertTrue(g.inspect([g.evidence(before, before, matte)] * 5))
        after[:, 400:430] = 255
        self.assertTrue(g.inspect(frames + [g.evidence(before, after, matte)]))
