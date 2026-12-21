import sys, unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
from story_coverage import coverage
from scene_examples.studies import paint, materialize, composite, PAINTERS
from production_v2 import events
import numpy as np


class CoverageTests(unittest.TestCase):
    def setUp(self):
        self.rows = [
            dict(text="dari pagi", times=[1, 2]),
            dict(text="empat jam", times=[48, 49]),
        ]
        self.brief = dict(art={"motion": "beautiful"}, beats=[], quiet=[[47, 50]])
        self.clip = dict(
            direction=self.brief, scenes=[dict(effect="video", start=1, end=4)]
        )
        self.story = [
            dict(
                scene=0,
                quote="dari pagi",
                choice="Jam berubah",
                alternative="Matahari naik",
            ),
            dict(quiet=0, quote="empat jam", choice="Reaksi", alternative="Angka"),
        ]

    def test_legacy_sparse_plans(self):
        for beats in ([], ["ink"], ["echo"], ["ink", "ink"]):
            self.brief.update(restraint="quiet", beats=[dict(kind=b) for b in beats])
            self.assertTrue(coverage(self.clip, self.rows))
        self.assertFalse(coverage(self.clip, self.rows[:1]))

    def test_specific_evidence(self):
        self.brief["story"] = self.story
        self.assertFalse(coverage(self.clip, self.rows))
        self.story[0]["quote"] = "empat jam"
        self.assertTrue(coverage(self.clip, self.rows))
        self.story[0]["quote"] = "dari pagi"
        self.clip["scenes"] = []
        self.assertTrue(coverage(self.clip, self.rows))
        self.story[0].pop("scene")
        self.story[0]["beat"] = 0
        self.brief["beats"] = [dict(kind="ink", start=1, end=4)]
        self.assertTrue(coverage(self.clip, self.rows))

    def test_deliberate_quiet(self):
        self.story[0].pop("scene")
        self.story[0]["quiet"] = 1
        self.brief.update(story=self.story, restraint="Personal disclosure")
        self.brief["quiet"] = [[47, 50], [1, 4]]
        self.clip["scenes"] = []
        self.assertFalse(coverage(self.clip, self.rows))

    def test_study_path_independent_of_plan(self):
        with TemporaryDirectory() as tmp:
            work = Path(tmp).resolve() / "render-work"
            work.mkdir()
            src = dict(
                effect="video",
                study=dict(name="dial", start=8, end=10),
                reason="duration",
                start=0,
                end=1,
            )
            with patch(
                "scene_examples.studies.film",
                side_effect=lambda path, *args: path.touch(),
            ):
                ready = materialize([src], work)
            table = events(dict(scenes=ready), 30, Path(tmp))
            self.assertEqual(table[0][2]["src"], work / "study-0.mp4")
            self.assertNotIn("src", src)

    def test_renderers(self):
        for name in PAINTERS:
            options = dict(
                branches=dict(origin="A", left="B", right="C"),
                commute=dict(origin="A"),
                divergence=dict(word="beda"),
                aperture=dict(phrase="di balik layar"),
                dial=dict(start=7, end=11),
            ).get(name, {})
            draw = paint(dict(name=name, **options))
            start = np.asarray(draw(0, 0))
            mid = np.asarray(draw(2, 0.66))
            self.assertEqual(start.shape, (1920, 1080, 3))
            self.assertFalse(np.array_equal(start, mid), name)
        for args in [dict(name="unknown"), dict(name="dial", start=18, end=7)]:
            with self.assertRaises(ValueError):
                paint(args)
        self.assertTrue(
            np.array_equal(composite(start, mid, "lower", 0.5)[:480], start[:480])
        )
        self.assertTrue(np.array_equal(composite(start, mid, "iris", 1), start))
