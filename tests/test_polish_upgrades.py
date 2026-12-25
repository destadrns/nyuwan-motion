import sys
import unittest
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import motion_review
import on_footage
import production_v2
import public_images


class PolishUpgradeTests(unittest.TestCase):
    def test_wikimedia_thumb_host_allowed(self):
        self.assertIn("thumb.wikimedia.org", public_images.HOSTS)

    def test_encoder_detect_and_pre_encode_shot_guard(self):
        self.assertIn(production_v2.detect_encoder(), ("libx264", "h264_nvenc"))
        brief = {
            "beats": [
                {"kind": "onfootage", "mode": "lapis-judul", "behind": True, "start": 0.2, "end": 2.6},
                {"kind": "onfootage", "mode": "busur-kompas", "behind": True, "start": 4.0, "end": 6.0},
            ]
        }
        track = {"cuts": [60], "speakerCuts": []}
        panels = {150: [(0, 0, 500, 500), (500, 0, 500, 500)]}
        issues = production_v2.beat_shot_issues(brief, track, panels, 300)
        self.assertEqual(len(issues), 2)
        self.assertTrue(any("cut" in m for m in issues))
        self.assertTrue(any("split-screen" in m for m in issues))

    def test_anchor_deadzone_prevents_jitter_and_snaps_on_shot_change(self):
        on_footage._reset_anchor_cache()
        beat = {"mode": "tanda-tunjuk", "start": 1.0, "end": 3.0}
        frame = np.zeros((1920, 1080, 3), np.uint8)
        m1 = np.zeros((1920, 1080), np.uint8)
        m1[400:1100, 420:660] = 255
        a1 = on_footage._lock_anchor(frame, beat, m1, 400)
        # Small 12px nod stays locked to a1 (zero jitter)
        m2 = np.zeros((1920, 1080), np.uint8)
        m2[412:1112, 428:668] = 255
        a2 = on_footage._lock_anchor(frame, beat, m2, 400)
        self.assertEqual(a1, a2)
        # Large >100px camera shift re-locks immediately
        m3 = np.zeros((1920, 1080), np.uint8)
        m3[540:1240, 200:440] = 255
        a3 = on_footage._lock_anchor(frame, beat, m3, 400)
        self.assertNotEqual(a1, a3)

    def test_rolling_counter_and_aa_badge_sprite_and_numbered_list(self):
        self.assertEqual(on_footage._format_count_label("100 BULAN", 0.0), "1 BULAN")
        mid = on_footage._format_count_label("100 BULAN", 0.4)
        self.assertTrue(mid.endswith("BULAN"))
        self.assertNotEqual(mid, "100 BULAN")
        self.assertEqual(on_footage._format_count_label("100 BULAN", 1.0), "100 BULAN")

        sprite = on_footage._aa_node_sprite(40, (232, 90, 52), "spark")
        self.assertEqual(sprite.mode, "RGBA")
        self.assertGreater(np.asarray(sprite)[:, :, 3].max(), 200)

        beat = {
            "mode": "strip-suara",
            "start": 0.0,
            "end": 3.0,
            "numbered": True,
            "items": [
                {"icon": "alert", "label": "100 BULAN", "at": 0.0},
                {"icon": "clock", "label": "10 TAHUN", "at": 1.0},
            ],
            "mood": "bara",
        }
        base = np.full((1920, 1080, 3), 24, dtype=np.uint8)
        f_early = base.copy()
        f_late = base.copy()
        on_footage.paint(f_early, beat, 0.35, "#E85A34")
        on_footage.paint(f_late, beat, 1.85, "#E85A34")
        self.assertFalse(np.array_equal(f_early, f_late))

    def test_batch_opening_variety_and_cutaway_advisories(self):
        batch = [
            {
                "name": f"c{i}",
                "direction": {
                    "beats": [{"kind": "onfootage", "mode": "lapis-judul", "start": 0.2, "end": 2.5}],
                    "story": [{"quote": "modal 3 juta sewa 5 tahun"}],
                },
                "composition": [{"kind": "onfootage-lapis-judul", "at": 0.01, "span": 0.05}],
                "candidates": [],
                "advisories": [],
            }
            for i in range(3)
        ]
        motion_review._batch_craft_advisories(batch)
        self.assertTrue(any("Opening variety" in a for a in batch[0]["advisories"]))
        self.assertTrue(any("Contextual cutaway" in a for a in batch[0]["advisories"]))


if __name__ == "__main__":
    unittest.main()
