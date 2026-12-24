import sys
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory

import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from production_v2 import camera, events, intervals, planned_panels, run, suspected_text
from v2_captions import align, caption, layout, phrase_motion, put_subtitle, subtitle_font, timed_captions, watermark
from v2_motion import crop, effect


class ProductionTests(unittest.TestCase):
    def test_four_speakers_override_legacy_panels_only_for_that_episode(self):
        from production_v2 import podcast_layout, retry_edge_frames
        self.assertEqual(retry_edge_frames([90, 1728, 2100], [[47.5, 58.0]]), [90, 2100])
        self.assertEqual(retry_edge_frames(None, [[0, 10]]), [])
        clip = dict(autoSplit=True, panels=[{"start": 0}], camera=[{"x": .4}])
        single = podcast_layout({"speakerCount": 4}, clip)
        self.assertFalse(single["autoSplit"])
        self.assertEqual(single["panels"], [])
        self.assertEqual(single["camera"], clip["camera"])
        for config in ({}, {"speakerCount": 2}, {"speakerCount": 3}):
            self.assertEqual(podcast_layout(config, clip)["panels"], [{"start": 0}])

    def test_reviewed_panels_use_existing_split_geometry(self):
        track = dict(width=1920, height=1080, frames=60)
        interval = dict(start=0.5, end=1, tiles=[[0, 0, 0.6], [1, 1, 0.6]], reason="reaction")
        frames = planned_panels(track, [interval])
        self.assertEqual(list(frames), list(range(15, 30)))
        self.assertEqual(frames[15], [(0, 0, 729, 648), (1191, 432, 729, 648)])
        with self.assertRaises(ValueError):
            planned_panels(track, [dict(interval, tiles=[[0.2, 0.2, 0], interval["tiles"][1]])])

    def test_reviewed_captions_keep_corrected_words_and_timing(self):
        rows = [{"text": "Umur 40 tahun", "times": [0, 0.2, 0.4], "end": 0.8}]
        self.assertEqual(timed_captions(rows, 1), rows)
        with self.assertRaises(ValueError):
            timed_captions(rows + [{"text": "Iya", "times": [0.75], "end": 1}], 1)
        with self.assertRaises(ValueError):
            timed_captions([dict(rows[0], times=[0.2, 0.4])], 1)

    def test_subtitle_follows_cadence_and_holds_for_emphasis(self):
        self.assertEqual(phrase_motion(0.35, 1, True), (0, 0))
        self.assertLess(phrase_motion(1, 6, False)[0], phrase_motion(1, 2, False)[0])
        self.assertLess(phrase_motion(1, 2, False)[1], phrase_motion(1, 2, True)[1])
        rows = [dict(text="Ikut dong", times=[0, 0.6], end=1.3)]
        def sample(t):
            frame = np.zeros((1480, 1080, 3), np.uint8)
            put_subtitle(frame, rows, 0, t, frozenset({"dong"}))
            return frame[1170:1410]
        plain, accent = sample(0.5), sample(0.8)
        self.assertTrue(np.array_equal(plain[:, :485], accent[:, :485]))
        self.assertFalse(np.array_equal(plain, accent))
        self.assertTrue(np.array_equal(accent, sample(1.0)))
        self.assertLess(sample(0).max(), plain.max())
        self.assertLess(sample(1.28).max(), accent.max())

    def test_speaker_cut_survives_camera_lock(self):
        track = dict(width=1920, frames=60, fps=30, cropWidth=608, cuts=[],
                     activeSpeakerEnabled=True, speakerCuts=[30],
                     centerX=[650]*30 + [1320]*30)
        poses, locked, jumps = camera(track, [])
        self.assertEqual(locked, [0, 30])
        self.assertFalse(jumps)
        self.assertGreater(poses[30, 0] - poses[29, 0], 0.3)

    def test_short_continuations_respect_edits_and_speakers(self):
        words = [{"word": w, "startSec": i/4, "endSec": (i+1)/4}
                 for i, w in enumerate("Boleh. Lagi.".split())]
        self.assertEqual(len(align(words, None)), 1)
        self.assertEqual(len(align(words, ["Boleh.", "Lagi."])), 2)
        words[-1]["speaker"] = "B"
        self.assertEqual(len(align(words, None)), 2)

    def test_dm_sans_subtitles(self):
        phrase = "Kenapa gak mau banget disebut influencer sekarang?"
        size, lines = layout(phrase)
        self.assertEqual(size, 54)
        self.assertEqual(subtitle_font(size).getname()[0], "DM Sans")
        self.assertTrue(lines[1])
        layer, _ = caption(phrase, frozenset({"banget"}))
        self.assertTrue(layer.any())
        self.assertEqual(layout("Judul", title=True)[0], 64)

    def test_missing_watermark_is_not_consent(self):
        with TemporaryDirectory() as d:
            p = Path(d) / "plan.json"
            p.write_text('{"clips":[]}')
            with self.assertRaisesRegex(ValueError, "watermark"):
                run(p, Path(d) / "result")
            self.assertFalse((Path(d) / "result").exists())

    def test_watermark_inputs(self):
        with TemporaryDirectory() as d:
            base = Path(d)
            self.assertIsNone(watermark(None, base))
            Image.new("RGBA", (100, 60), (255, 0, 0, 255)).save(base / "mark.png")
            x, _y, (layer, _) = watermark(
                {"src": "mark.png", "position": "top-center"}, base
            )
            self.assertEqual(x, 490)
            self.assertGreater(layer.max(), 0)
            self.assertGreater(watermark({"text": "ABC"}, base)[2][0].max(), 0)
            with self.assertRaises(ValueError):
                watermark({"text": "a", "src": "mark.png"}, base)

    def test_camera_holds_jitter_and_preserves_cut(self):
        track = {
            "width": 1920,
            "frames": 60,
            "fps": 30,
            "centerX": [501, 499] * 15 + [1300] * 30,
            "cuts": [30],
            "activeSpeakerEnabled": True,
            "cropWidth": 608,
        }
        poses, _, jumps = camera(
            track,
            [
                {
                    "start": 0,
                    "end": 0.98,
                    "zoom": 1,
                    "zoomEnd": 1.2,
                    "snap": True,
                    "reason": "push",
                }
            ],
        )
        self.assertAlmostEqual(poses[29, 2], 1.2)
        self.assertAlmostEqual(poses[30, 2], 1.0)
        self.assertEqual(np.ptp(poses[:30, 0]), 0)
        self.assertGreater(poses[30, 0], poses[29, 0])
        self.assertFalse(jumps)
        track["frames"] = 59
        with self.assertRaises(ValueError):
            camera(track, [])

    def test_false_cut_burst(self):
        track = {
            "width": 1920,
            "frames": 40,
            "fps": 30,
            "centerX": [600] * 12 + [1500, 300] * 5 + [1300] * 18,
            "cuts": list(range(12, 23)),
            "activeSpeakerEnabled": True,
            "cropWidth": 608,
        }
        poses, _, _ = camera(track, [])
        self.assertEqual(np.ptp(poses[:22, 0]), 0)
        self.assertGreater(poses[-1, 0], 0.5)

    def test_caption_edit_and_units(self):
        words = [
            {"word": w, "startSec": i / 4, "endSec": (i + 1) / 4}
            for i, w in enumerate(["Luas", "makam", "itu", "56", "km²"])
        ]
        self.assertIn("56 km²", align(words, None)[0]["text"])
        self.assertEqual(
            align(words, ["Luas kompleks itu", "56 km²"])[1]["times"], [0.75, 1.0]
        )
        self.assertTrue(
            any(
                "56 km²" in " ".join(line)
                for line in layout("Luasnya sekitar 56 km²")[1]
            )
        )
        with self.assertRaises(ValueError):
            align(words[::-1], None)
        with self.assertRaises(ValueError):
            align([], ["tidak ada waktu"])

    def test_no_overlap_or_unknown_effect(self):
        with self.assertRaises(ValueError):
            list(intervals([{"start": 0, "end": 0.5}, {"start": 0.4, "end": 1}], 30))
        with self.assertRaises(ValueError):
            events(
                {
                    "scenes": [
                        {"effect": "unknown", "start": 0, "end": 1, "reason": "test"}
                    ]
                },
                30,
                Path("."),
            )

    def test_source_text_flag(self):
        im = np.zeros((270, 480, 3), np.uint8)
        self.assertFalse(suspected_text(im))
        for i in range(15):
            im[180:190, 50 + 10 * i : 55 + 10 * i] = 255
        self.assertTrue(suspected_text(im))

    def test_crop_and_motion(self):
        frame = crop(np.full((90, 160, 3), 175, np.uint8), 0.01, 0.97, 1.3)
        self.assertEqual(frame.shape, (1920, 1080, 3))
        self.assertEqual(frame.min(), 175)
        for kind in ("rain", "plaster", "fold", "mist"):
            a = effect({"effect": kind}, 0, frame)
            b = effect({"effect": kind}, 1, frame)
            self.assertEqual(a.shape, b.shape)
            self.assertFalse(np.array_equal(a, b), kind)
