import json
import sys
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
from motion_review import review_batch
from motion_proof import Proof, compare
from shot_type import paint, stage
from scene_studio import film


class DesignTests(unittest.TestCase):
    def test_scene_examples_without_project_assets(self):
        from scene_examples import arena, atlas, desk, veil

        for scene in (arena, atlas, desk, veil):
            with self.subTest(scene=scene.__name__):
                self.assertEqual(scene.draw(2.2, 0.5).size, (1080, 1920))

    def test_rrq_regression(self):
        clips = []
        for i, name in enumerate(["KONTRAK", "VYN", "SCRIM", "RINZ?", "KIBOY"]):
            title = dict(
                kind="headline",
                anchor=name,
                label=name,
                start=i + 1,
                end=i + 3,
                kicker="context",
            )
            clips.append(
                dict(
                    name=name,
                    direction=dict(beats=[title], art=dict(typeStyle="masked")),
                    scenes=[
                        dict(effect="video", start=10 + i, end=13 + i, style=str(i))
                    ]
                    if i
                    else [],
                )
            )
        with TemporaryDirectory() as td:
            file = Path(td) / "plan.json"
            file.write_text(json.dumps(dict(clips=clips)))
            rows = review_batch([file])
            self.assertEqual(len(rows), 5)
            for r in rows:
                self.assertTrue(any("Repeated title" in b for b in r["blockers"]))

    def test_stage_avoids_busy_area_and_logo(self):
        img = np.zeros((1920, 1080, 3), np.uint8)
        img[:560, :360] = 230
        b = dict(kind="headline", anchor="contoh", start=1, end=3)
        p = stage(img, b, False, 380)
        self.assertEqual(p["side"], "right")
        before = img.copy()
        paint(img, b, 1.8, "#ff8822", False, clearance=380, placement=p)
        self.assertTrue(np.array_equal(img[:164], before[:164]))
        self.assertFalse(np.array_equal(img, before))
        self.assertTrue(np.array_equal(img[420:], before[420:]))

    def test_silhouette_ignores_copy_and_filename(self):
        def proof(y):
            sample = Proof([dict(kind="headline", start=0, end=2)], [])
            frame = np.zeros((1920, 1080, 3), np.uint8)
            frame[y : y + 140, 100:850] = 218
            for i in sample.frames:
                sample.record(i, frame, np.zeros((192, 108, 3), np.uint8))
            return sample.log

        self.assertTrue(compare(proof(240), proof(240))[0]["block"])
        self.assertFalse(compare(proof(240), proof(1110)))

    def test_new_scene_and_proof(self):
        with TemporaryDirectory() as td:
            file = Path(td) / "original.mp4"

            def paint(t, u):
                frame = np.zeros((1920, 1080, 3), np.uint8)
                frame[: int(900 * u)] = 170
                return frame

            self.assertEqual(film(file, 0.3, paint)["playback"], "complete")
            self.assertTrue(file.with_suffix(".proof.jpg").is_file())
            with self.assertRaises(ValueError):
                film(file, 0.3, paint)
