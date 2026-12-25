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
    def test_title_revision_keeps_selected_inserts(self):
        from motion_review import preserved_scenes

        choices = {"rumor":"desk", "rahasia":"veil", "duet":"arena", "atlas":"globe"}
        for selected, replacement in choices.items():
            ref = dict(effect="video", style=selected, src=selected+".mp4")
            clip = dict(preserveScenes=[ref], scenes=[dict(ref, start=1, end=4)],
                        title="A different headline")
            self.assertFalse(preserved_scenes(clip))
            clip["scenes"][0]["style"] = replacement
            self.assertTrue(preserved_scenes(clip))
        self.assertFalse(preserved_scenes(dict(preserveScenes=[], scenes=[])))
        self.assertTrue(preserved_scenes(dict(preserveScenes=[], scenes=[ref])))

    def test_rrq_scenes_stay_available(self):
        from scene_examples import rrq

        for draw in (rrq.rumor, rrq.field, rrq.duo):
            self.assertEqual(draw(1, None).size, (1080, 1920))

    def test_speech_rhythm_and_short_cues(self):
        from shot_type import cue_timing

        words = "belum ada kabar juga".split()
        row = dict(text="Belum ada kabar juga?", times=[2, 2.1, 2.7, 3.0])
        beat = dict(kind="echo", layout="aside", start=2, end=2.31)
        enter, exit_time, delays = cue_timing(beat, words, row)
        self.assertAlmostEqual(delays[1] / delays[-1], 0.1)
        self.assertGreater(0.31 - enter - exit_time - delays[-1], 0.08)
        _, _, other = cue_timing(beat, words, dict(row, text="Ada empat kata lain"))
        self.assertAlmostEqual(other[1] * 3, other[-1])

    def test_path_distance_and_safe_area(self):
        from scene_studio import follow
        from podcast_direction import validate

        points = [[150, 300], [170, 300], [170, 300], [750, 300], [750, 450]]
        np.testing.assert_allclose(follow(points, 0.4), (450, 300, 0))
        self.assertAlmostEqual(follow(points, 1)[2], np.pi / 2)
        with self.assertRaises(ValueError):
            follow([[3, 4], [3, 4]], 0.5)
        b = dict(kind="route", start=0, end=1, anchor="jalan", reason="arah")
        row = dict(text="jalan", times=[0], end=2)
        for path in (points, [[300, 110], [320, 320]], [[150, 300]] * 2):
            brief = dict(
                intent="arah",
                tone="calm",
                protect="akhir",
                beats=[dict(b, trajectory=path)],
            )
            if path == points:
                validate(brief, [row], 2, [])
            else:
                with self.assertRaises(ValueError):
                    validate(brief, [row], 2, [])

    def test_composite_does_not_change_shape_signature(self):
        proof = Proof([dict(kind="echo", start=0, end=1)], [])
        image = np.zeros((1920, 1080, 3), np.uint8)
        for i in proof.frames:
            proof.record(i, image, None)
            proof.record_composite(i, 255 - image)
        self.assertEqual(len(proof.composites), 5)
        self.assertFalse(proof.tiles[0].any())
        self.assertTrue(proof.composites[0].all())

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
                self.assertFalse(any("Repeated title" in b for b in r["blockers"]))
                self.assertTrue(any("Shared title treatment" in a for a in r["advisories"]))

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
