import sys
import unittest
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from adaptive import SPORTS, choose_scene, compose, readable, stack
from production_v2 import inset_crop, events
from v2_captions import align


class AdaptiveTest(unittest.TestCase):
    def test_short_reply_and_kick(self):
        words = [
            dict(word=w, startSec=i * 0.32, endSec=(i + 1) * 0.32)
            for i, w in enumerate(
                "Sekali. Wow. Dia menang KO spinning kick ke sini.".split()
            )
        ]
        rows = readable(align(words, None), words, 4)
        self.assertEqual(rows[0]["text"], "Sekali. Wow.")
        self.assertTrue(any("spinning kick" in row["text"] for row in rows))

    def test_short_context(self):
        for text, name in [
            ("Ayah aku di corner", "ringside"),
            ("Combat sports in Asia bawa bendera Indonesia", "flag-walk"),
            ("Back kick lalu dia menang KO spinning kick", "spinning-kick"),
        ]:
            words = [
                dict(word=w, startSec=i * 0.45) for i, w in enumerate(text.split())
            ]
            chosen = choose_scene(words, 10, set())[0]
            self.assertEqual(chosen["effect"], name)
            if name == "spinning-kick":
                self.assertGreater(chosen["start"], 2)

    def test_fast_opening(self):
        rows = [
            dict(text="the heart and hub", times=[0.16, 0.32, 0.52, 0.68], end=0.75),
            dict(
                text="of combat sports in Asia.",
                times=[0.75, 1.0, 1.3, 1.5, 1.7],
                end=1.91,
            ),
        ]
        combined = readable(rows, [], 3)
        self.assertEqual(len(combined), 1)
        self.assertEqual(combined[0]["times"], rows[0]["times"] + rows[1]["times"])

    def test_selection_and_batch(self):
        cues = [
            "spinning kick",
            "ayah di corner UFC",
            "boxing di gym",
            "dikasih mic BYON",
            "bendera Indonesia UFC",
        ]
        for cue, expected in zip(cues, SPORTS):
            words = [dict(word=w, startSec=i * 0.3) for i, w in enumerate(cue.split())]
            scene = choose_scene(words, 5, set())
            self.assertEqual(scene[0]["effect"], expected)
            self.assertTrue(events({"scenes": scene}, 150, Path(".")))
            self.assertFalse(choose_scene(words, 5, {expected}))
        self.assertFalse(choose_scene([dict(word="mikrofon", startSec=0.5)], 10, set()))

    def test_speaker_boundary(self):
        rows = [
            dict(text="Apa", times=[0], end=0.25),
            dict(text="itu", times=[0.25], end=0.6),
        ]
        self.assertEqual(len(readable(rows, [], 2)), 1)
        words = [dict(startSec=0, speaker=1), dict(startSec=0.25, speaker=2)]
        self.assertEqual(len(readable(rows, words, 2)), 2)
        self.assertEqual(readable(rows, words, 2)[0]["end"], 0.25)

    def test_frame_and_cuts(self):
        t = dict(width=1920, height=1080, cropWidth=608, cuts=[0, 30], faceSamples={})
        for i in range(0, 60, 3):
            t["faceSamples"][str(i)] = (
                [[400 + i, 300, 110, 148]]
                if i < 30
                else [[350, 300, 120, 140], [1430, 295, 134, 150]]
            )
        poses = np.ones((60, 3))
        manual = np.zeros(60, bool)
        panels = compose(t, poses, manual)
        self.assertAlmostEqual(np.ptp(poses[:30, 0]), 0)
        self.assertEqual(set(panels), set(range(30, 60)))
        im = np.zeros((1080, 1920, 3), np.uint8)
        self.assertEqual(stack(im, panels[30]).shape, (1920, 1080, 3))
        self.assertEqual(inset_crop(im, 0.5).shape, (1920, 1080, 3))
        manual[:] = True
        poses[:] = 1
        self.assertFalse(compose(t, poses, manual))
        self.assertTrue(np.all(poses == 1))

    def test_moving_face(self):
        t = dict(
            width=1920,
            height=1080,
            cropWidth=608,
            cuts=[0],
            faceSamples={
                str(i): [[360 + i * 13, 280, 210, 260]] for i in range(0, 60, 3)
            },
        )
        poses = np.ones((60, 3))
        compose(t, poses, np.zeros(60, bool))
        self.assertTrue(np.all(np.diff(poses[:, 0]) >= 0))
        self.assertGreater(np.ptp(poses[:, 0]), 0.29)
