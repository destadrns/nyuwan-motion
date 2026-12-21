import sys
import unittest
from pathlib import Path
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from creative_render import insert_cues, join_shot
from podcast_direction import validate
from shot_type import paint
from scene_examples.studies import composite, paint as study


class MotionFinishTests(unittest.TestCase):
    def test_develop_endpoints_preserve_detail(self):
        src = np.random.default_rng(95).integers(0, 255, (320, 180, 3), dtype="uint8")
        target = 255 - src
        self.assertEqual(insert_cues([{"join": "develop"}]), [])
        for a, b, want in [(0, 1, src), (1, 0, src), (0.42, 0.32, target)]:
            np.testing.assert_array_equal(join_shot(src, target, "develop", a, b), want)
        # At 180ms even pure white at the top is below the reveal threshold.
        out = join_shot(src, target, "develop", 0.18, 1)
        np.testing.assert_array_equal(out[:15], src[:15])
        self.assertFalse(np.array_equal(out[-15:], src[-15:]))
        later = join_shot(src, target, "develop", 0.31, 1)
        self.assertTrue(
            np.all(
                np.abs(later.astype(int) - target) <= np.abs(out.astype(int) - target)
            )
        )

    def test_emphasis_is_the_spoken_suffix(self):
        row = dict(text="sekitar empat jam", times=[0, 0.55, 0.88], end=1.5)
        beat = dict(
            kind="echo",
            anchor=row["text"],
            start=0,
            end=1.5,
            reason="duration",
            emphasis="empat jam",
        )
        direction = dict(intent="time", tone="quiet", protect="outro", beats=[beat])
        validate(direction, [row], 2, [])
        for invalid in ("tiga jam", "empat", True):
            with self.assertRaises(ValueError):
                validate(
                    dict(direction, beats=[dict(beat, emphasis=invalid)]), [row], 2, []
                )

        def frame(t):
            image = np.zeros((1920, 1080, 3), dtype="uint8")
            paint(image, beat, t, "#ffd077", False, row=row)
            return image

        before, after = frame(0.4), frame(1.1)
        self.assertFalse(before[1190:].any())
        self.assertTrue(after[1190:].any())
        self.assertFalse(after[:960].any())
        self.assertFalse(after[1430:].any())

    def test_iris_returns_clean_and_lower_keeps_face(self):
        source = np.full((1920, 1080, 3), 80, dtype="uint8")
        insert = np.full_like(source, 240)
        np.testing.assert_array_equal(composite(source, insert, "iris", 1), source)
        np.testing.assert_array_equal(
            composite(source, insert, "lower", 0.5)[:582], source[:582]
        )

    def test_reproducible_material(self):
        for key in ("tailoring", "commute", "dial", "aperture"):
            config = {
                "name": key,
                **{
                    "commute": {"origin": "Malang"},
                    "dial": {"start": 5, "end": 9},
                    "aperture": {"phrase": "buka"},
                }.get(key, {}),
            }
            draw = study(config)
            a = np.asarray(draw(2, 0.5))
            draw(3, 0.75)
            np.testing.assert_array_equal(a, np.asarray(draw(2, 0.5)))
