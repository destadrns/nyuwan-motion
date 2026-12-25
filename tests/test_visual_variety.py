import sys
import unittest
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import motion_review
import on_footage


class VisualVarietyTests(unittest.TestCase):
    def test_defaults_avoid_uniform_paper_and_all_variants_render(self):
        # All 6 modes default to pure kinetic typography; paper/stickers stay optional!
        self.assertEqual(on_footage.VARIANTS["lapis-judul"][0], "bare")
        self.assertEqual(on_footage.VARIANTS["busur-kompas"][0], "steps")
        self.assertEqual(on_footage.VARIANTS["tanda-tunjuk"][0], "arrow")
        self.assertEqual(on_footage.VARIANTS["strip-suara"][0], "editorial")
        self.assertEqual(on_footage.VARIANTS["susun-tipografi"][0], "brush")
        self.assertEqual(on_footage.VARIANTS["bilah-rana"][0], "wipe")

        base = np.full((1920, 1080, 3), 26, dtype=np.uint8)
        matte = np.zeros((1920, 1080), dtype=np.uint8)
        matte[400:1100, 420:660] = 255
        samples = [
            dict(mode="lapis-judul", start=0, end=2, behind=True, pill="Peringatan", top="KEMENANGAN ITU", bottom="BERHENTI"),
            dict(mode="busur-kompas", start=0, end=2, nodes=[{"icon": "clock", "label": "Rp100rb/jam"}, {"icon": "bolt", "label": "1,2jt/hari"}]),
            dict(mode="tanda-tunjuk", start=0, end=2, title="CUT LOSS", sub="berhenti"),
            dict(mode="strip-suara", start=0, end=2, items=[{"icon": "alert", "label": "BEP 100 Bulan"}, {"icon": "flame", "label": "Sewa 5 Thn"}]),
            dict(mode="susun-tipografi", start=0, end=2, lead="realita pahit", punch="RUGI WAKTU"),
            dict(mode="bilah-rana", start=0, end=1, label="DIBULLY"),
        ]
        for b in samples:
            for v in on_footage.VARIANTS[b["mode"]]:
                cand = {**b, "variant": v}
                on_footage.validate(cand)
                on_footage._reset_anchor_cache()
                fr = base.copy()
                on_footage.paint(fr, cand, 0.55, "#E85A34", matte=matte if b.get("behind") else None, online=False)
                self.assertGreater(int(np.abs(fr.astype(int) - base.astype(int)).sum()), 1200, (b["mode"], v))

        with self.assertRaises(ValueError):
            on_footage.validate({**samples[0], "variant": "invalid-style"})

    def test_motion_review_warns_on_paper_monotony_and_same_title_variant(self):
        batch = [
            {
                "name": f"c{i}",
                "direction": {
                    "beats": [
                        {"kind": "onfootage", "mode": "lapis-judul", "variant": "paper", "start": 0.2, "end": 2.4},
                        {"kind": "onfootage", "mode": "busur-kompas", "variant": "paper", "start": 8.0, "end": 11.0},
                    ],
                    "story": [],
                },
                "composition": [],
                "candidates": [],
                "advisories": [],
            }
            for i in range(3)
        ]
        motion_review._batch_craft_advisories(batch)
        self.assertTrue(any("Paper monotony" in a for a in batch[0]["advisories"]))
        self.assertTrue(any("Title variant variety" in a for a in batch[0]["advisories"]))


if __name__ == "__main__":
    unittest.main()
