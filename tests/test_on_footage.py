import sys
import unittest
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import on_footage
from production_v2 import recenter_crop


class OnFootageTests(unittest.TestCase):
    def test_all_six_modes_render_and_respect_behind(self):
        base = np.full((1920, 1080, 3), 24, dtype=np.uint8)
        matte = np.zeros((1920, 1080), dtype=np.uint8)
        matte[380:1100, 420:660] = 255
        beats = [
            dict(mode="behind-stack", start=0, end=2, top="JANGAN PERNAH", bottom="KEPUTUSAN", pill="CATATAN", panel=True, behind=True, mood="acid"),
            dict(mode="halo-arc", start=0, end=2, nodes=[{"icon": "flame", "label": "Marah"}, {"icon": "heart", "label": "Senang"}, {"icon": "eye", "label": "Sedih"}], mood="noir"),
            dict(mode="callout-leader", start=0, end=2, title="CARI ILMU", sub="Fokus 20-25", target=[0.52, 0.25], viewfinder=True, mood="hud"),
            dict(mode="hud-pill", start=0, end=2, label="BEBAN OVERLOAD", waveform=True, mood="glass"),
            dict(mode="type-cluster", start=0, end=2, tag="MINDSET", lead="masih panjang", punch="EMAS", mood="noir"),
            dict(mode="wipe-bar", start=0, end=1.0, label="GASPOL", mood="bounce"),
        ]
        for beat in beats:
            on_footage.validate(beat)
            frame = base.copy()
            on_footage.paint(frame, beat, 0.5, "#84CC16", matte if beat.get("behind") else None, 0.72, 320)
            self.assertGreater(int(np.abs(frame.astype(int) - base.astype(int)).sum()), 1000, beat["mode"])
            if beat.get("behind"):
                # Subject face center stays untouched behind-stack
                self.assertTrue(np.array_equal(frame[500:540, 500:560], base[500:540, 500:560]))

    def test_expanding_chips_and_validation(self):
        beat = dict(mode="hud-pill", start=0, end=2, items=[{"icon": "bolt", "label": "Cepat"}, {"icon": "check", "label": "Rapi"}], mood="bounce")
        on_footage.validate(beat)
        base = np.full((1920, 1080, 3), 18, dtype=np.uint8)
        frame = base.copy()
        on_footage.paint(frame, beat, 0.9, "#4ADE80")
        self.assertGreater(int((frame != base).sum()), 1000)
        with self.assertRaises(ValueError):
            on_footage.validate(dict(mode="behind-stack", start=0, end=2, bottom="TES"))
        with self.assertRaises(ValueError):
            on_footage.validate(dict(mode="halo-arc", start=0, end=2, nodes=[{"label": "Satu"}]))

    def test_recenter_crop_always_full_bleed(self):
        src = np.full((1080, 1920, 3), 140, dtype=np.uint8)
        out = recenter_crop(src, 0.5, 0.5, 1.0)
        self.assertEqual(out.shape, (1920, 1080, 3))
        # No darkened top/bottom blurred letterbox bars
        self.assertGreater(float(out[:120].mean()), 130.0)
        self.assertGreater(float(out[-120:].mean()), 130.0)


if __name__ == "__main__":
    unittest.main()
