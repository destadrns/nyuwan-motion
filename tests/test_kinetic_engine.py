import sys
import unittest
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import on_footage


class KineticEngineTests(unittest.TestCase):
    def test_motion_blur_identity_at_rest_and_streaks_on_velocity(self):
        im = Image.new("RGBA", (120, 80), (0, 0, 0, 0))
        ImageDraw.Draw(im).rectangle((45, 25, 75, 55), fill=(251, 245, 236, 255))
        rest = on_footage._motion_blur_rgba(im, 0.2, -0.3)
        self.assertIs(rest, im)

        fast = on_footage._motion_blur_rgba(im, 0.0, -18.0)
        a_rest = np.asarray(im)[:, :, 3]
        a_fast = np.asarray(fast)[:, :, 3]
        # Vertical blur spreads alpha above/below original rectangle without dark RGB halo.
        self.assertGreater(int((a_fast > 0).sum()), int((a_rest > 0).sum()))
        self.assertGreater(int(a_fast[20, 60]), 0)
        self.assertEqual(int(a_rest[20, 60]), 0)

    def test_word_reveal_staggers_and_clips_below_baseline(self):
        f = on_footage._font("display", 72, 800)
        early = Image.new("RGBA", (1080, 1920), (0, 0, 0, 0))
        mid = Image.new("RGBA", (1080, 1920), (0, 0, 0, 0))
        late = Image.new("RGBA", (1080, 1920), (0, 0, 0, 0))
        on_footage._word_reveal_line(early, 100, 400, "SATU DUA TIGA", f, on_footage.IVORY, 0.05, 2.5, "bara", 7)
        on_footage._word_reveal_line(mid, 100, 400, "SATU DUA TIGA", f, on_footage.IVORY, 0.14, 2.5, "bara", 7)
        on_footage._word_reveal_line(late, 100, 400, "SATU DUA TIGA", f, on_footage.IVORY, 0.90, 2.5, "bara", 7)

        asc, desc = f.getmetrics()
        mask_bot = 400 + asc + desc + 6
        # Below baseline mask remains completely transparent during rise.
        self.assertEqual(int(np.asarray(early)[mask_bot:, :, 3].max()), 0)
        # Rightmost word ("TIGA") has not entered at t=0.05, clearly visible by t=0.90.
        x_tiga = int(100 + f.getlength("SATU DUA "))
        self.assertGreater(int(np.asarray(late)[:, x_tiga:, 3].sum()), 5000)
        self.assertEqual(int(np.asarray(early)[:, x_tiga:, 3].sum()), 0)
        # Progressive stagger shows increasing alpha coverage.
        self.assertGreater(int(np.asarray(mid)[:, :, 3].sum()), int(np.asarray(early)[:, :, 3].sum()))

    def test_living_drift_prevents_frozen_hold_across_kinetic_defaults(self):
        d1 = on_footage._living_drift(0.8, 13)
        d2 = on_footage._living_drift(1.5, 13)
        self.assertNotEqual(d1, d2)

        base = np.full((1920, 1080, 3), 26, dtype=np.uint8)
        matte = np.zeros((1920, 1080), dtype=np.uint8)
        matte[420:1100, 420:660] = 255
        beat = dict(mode="lapis-judul", start=0.0, end=2.5, behind=True, pill="Catatan", top="GERAK HIDUP", bottom="TIDAK BEKU", mood="bara")
        f_a = base.copy()
        f_b = base.copy()
        on_footage._reset_anchor_cache()
        on_footage.paint(f_a, beat, 0.95, "#E85A34", matte=matte, online=False)
        on_footage.paint(f_b, beat, 1.55, "#E85A34", matte=matte, online=False)
        self.assertFalse(np.array_equal(f_a, f_b))

    def test_replace_caption_hook_wired_in_production_v2(self):
        src = (Path(__file__).resolve().parents[1] / "scripts/production_v2.py").read_text(encoding="utf-8")
        self.assertIn("kinetic_rig.replaces_subtitle(beat, active)", src)


if __name__ == "__main__":
    unittest.main()
