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
            dict(mode="lapis-judul", start=0, end=2, top="JANGAN PERNAH", bottom="KEPUTUSAN", pill="CATATAN", panel=True, behind=True, mood="bara"),
            dict(mode="busur-kompas", start=0, end=2, nodes=[{"icon": "flame", "label": "Marah"}, {"icon": "heart", "label": "Senang"}, {"icon": "eye", "label": "Sedih"}], mood="kertas"),
            dict(mode="tanda-tunjuk", start=0, end=2, title="CARI ILMU", sub="Fokus 20-25", target=[0.52, 0.25], viewfinder=True, mood="bahari"),
            dict(mode="strip-suara", start=0, end=2, label="BEBAN OVERLOAD", waveform=True, mood="kunyit"),
            dict(mode="susun-tipografi", start=0, end=2, tag="MINDSET", lead="masih panjang", punch="EMAS", mood="bara"),
            dict(mode="bilah-rana", start=0, end=1.0, label="GASPOL", mood="pandan"),
        ]
        for beat in beats:
            on_footage.validate(beat)
            frame = base.copy()
            on_footage.paint(frame, beat, 0.5, "#E85A34", matte if beat.get("behind") else None, 0.72, 320)
            self.assertGreater(int(np.abs(frame.astype(int) - base.astype(int)).sum()), 1000, beat["mode"])
            if beat.get("behind"):
                # Subject face center stays untouched behind-stack
                self.assertTrue(np.array_equal(frame[500:540, 500:560], base[500:540, 500:560]))

    def test_expanding_chips_and_validation(self):
        beat = dict(mode="strip-suara", start=0, end=2, items=[{"icon": "bolt", "label": "Cepat"}, {"icon": "check", "label": "Rapi"}], mood="kunyit")
        on_footage.validate(beat)
        base = np.full((1920, 1080, 3), 18, dtype=np.uint8)
        frame = base.copy()
        on_footage.paint(frame, beat, 0.9, "#E2AF34")
        self.assertGreater(int((frame != base).sum()), 1000)
        # Legacy aliases stay valid for older plans.
        on_footage.validate(dict(mode="behind-stack", start=0, end=2, behind=True, bottom="TES"))
        on_footage.validate(dict(mode="hud-pill", start=0, end=2, label="SUARA"))
        with self.assertRaises(ValueError):
            on_footage.validate(dict(mode="lapis-judul", start=0, end=2, bottom="TES"))
        with self.assertRaises(ValueError):
            on_footage.validate(dict(mode="busur-kompas", start=0, end=2, nodes=[{"label": "Satu"}]))

    def test_auto_adapts_across_different_speaker_heights_and_offsets(self):
        base = np.full((1920, 1080, 3), 24, dtype=np.uint8)
        for top_y, left_x, right_x in ((210, 260, 480), (540, 620, 860)):
            matte = np.zeros((1920, 1080), dtype=np.uint8)
            matte[top_y:top_y + 700, left_x:right_x] = 255
            # behind-stack scales & shifts cleanly without explicit y
            f1 = base.copy()
            b1 = dict(mode="lapis-judul", start=0, end=2, top="UJI", bottom="DINAMIS", panel=True, behind=True, mood="bara")
            on_footage.paint(f1, b1, 0.8, "#E85A34", matte, 0.5, top_y)
            above = int(np.any(f1[:top_y + 10] != base[:top_y + 10], axis=2).sum())
            total = int(np.any(f1 != base, axis=2).sum())
            self.assertGreater(above, 500, f"missing headroom render at {top_y}")
            # At least 70% of visible stack stays clearly unoccluded above the speaker crown
            self.assertGreater(above / max(total, 1), 0.70, f"stack buried behind head at top_y={top_y}")
            # Speaker head interior remains protected behind matte
            cx = (left_x + right_x) // 2
            self.assertTrue(np.array_equal(f1[top_y + 80:top_y + 120, cx - 20:cx + 20], base[top_y + 80:top_y + 120, cx - 20:cx + 20]))
            # busur-kompas adapts around matte centroid without explicit target
            f2 = base.copy()
            on_footage.paint(f2, dict(mode="busur-kompas", start=0, end=2, nodes=[{"icon": "bolt", "label": "A"}, {"icon": "eye", "label": "B"}], mood="kertas"), 0.9, "#C97A2B", matte, 0.5, top_y)
            self.assertGreater(int((f2 != base).sum()), 1000)

    def test_zero_card_containers_and_original_identity(self):
        src = Path(on_footage.__file__).read_text(encoding="utf-8")
        # Only tiny waveform/underline strokes allowed; zero card/panel/pill rounded_rectangle calls
        self.assertNotIn("rounded_rectangle", src)
        for copied in ("acid-kinetic", "noir-cinema", "clean-glass", "fresh-bounce", "pixel-hud"):
            self.assertNotIn(copied, on_footage.PROFILES)
        self.assertTrue(on_footage.DISPLAY.is_file())
        self.assertTrue(on_footage.SERIF.is_file())
        self.assertTrue(on_footage.MONO.is_file())

    def test_recenter_crop_always_full_bleed(self):
        src = np.full((1080, 1920, 3), 140, dtype=np.uint8)
        out = recenter_crop(src, 0.5, 0.5, 1.0)
        self.assertEqual(out.shape, (1920, 1080, 3))
        # No darkened top/bottom blurred letterbox bars
        self.assertGreater(float(out[:120].mean()), 130.0)
        self.assertGreater(float(out[-120:].mean()), 130.0)


if __name__ == "__main__":
    unittest.main()
