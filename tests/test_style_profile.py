import sys
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory

import numpy as np
import soundfile

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import creative_render
import on_footage
from production_v2 import apply_style_profile


class StyleProfileTests(unittest.TestCase):
    def test_presets_fill_defaults_without_overriding_explicit_fields(self):
        for preset in on_footage.PROFILES:
            prof = on_footage.resolve_profile(preset)
            self.assertIn(prof["mood"], on_footage.MOODS)
            clip = dict(
                direction=dict(
                    accent="#123456",
                    art=dict(shadow="#000000"),
                    beats=[dict(kind="onfootage", mode="lapis-judul", start=1, end=3)],
                )
            )
            styled = apply_style_profile({"styleProfile": preset}, clip)
            self.assertEqual(styled["direction"]["accent"], "#123456")
            self.assertEqual(styled["direction"]["art"]["shadow"], "#000000")
            self.assertEqual(styled["direction"]["art"]["vignette"], prof["vignette"])
            self.assertEqual(styled["direction"]["beats"][0]["mood"], prof["mood"])
        # Empty/absent profile leaves legacy clips untouched
        raw = dict(name="plain")
        self.assertIs(apply_style_profile({}, raw), raw)

    def test_auto_sfx_cues_and_soundbed_synthesis(self):
        beats = [
            dict(kind="onfootage", mode="lapis-judul", start=0.0, end=1.2),
            dict(kind="onfootage", mode="bilah-rana", start=1.5, end=2.2),
            dict(kind="onfootage", mode="busur-kompas", start=2.5, end=4.0, nodes=[{"label": "A"}, {"label": "B"}]),
            dict(kind="onfootage", mode="tanda-tunjuk", start=4.2, end=5.2, sfx=False),
        ]
        self.assertEqual(on_footage.cues(beats, enabled=False), [])
        generated = on_footage.cues(beats, enabled=True)
        sounds = {c["sound"] for c in generated}
        self.assertTrue({"sub", "air", "whoosh", "click"} <= sounds)
        self.assertFalse(any(c["start"] >= 4.2 for c in generated))
        with TemporaryDirectory() as td:
            wav = Path(td) / "bed.wav"
            res = creative_render.soundbed(generated, wav)
            self.assertIsNotNone(res)
            audio, sr = soundfile.read(wav)
            self.assertEqual(sr, 48000)
            self.assertEqual(audio.shape[1], 2)
            self.assertTrue(np.isfinite(audio).all())
            self.assertGreater(float(np.abs(audio).max()), 0.01)

    def test_vignette_darkens_corners_and_behind_dim_protects_subject(self):
        frame = np.full((1920, 1080, 3), 180, dtype=np.uint8)
        graded = frame.copy()
        creative_render.grade(graded, {"shadow": "#101014", "vignette": 0.35})
        self.assertLess(float(graded[:60, :60].mean()), float(graded[760:860, 490:590].mean()))

        matte = np.zeros((1920, 1080), dtype=np.uint8)
        matte[320:1100, 380:700] = 255
        lit = frame.copy()
        beat = dict(mode="lapis-judul", start=0, end=2, bottom="TES", behind=True, mood="bara")
        on_footage.paint(lit, beat, 0.8, "#E85A34", matte, 0.5, 320, dim=0.30, zoom_pulse=0.0)
        # Background outside matte dims noticeably; interior face stays untouched
        self.assertLess(float(lit[600:700, 60:140].mean()), float(frame[600:700, 60:140].mean()) - 15.0)
        self.assertTrue(np.array_equal(lit[600:700, 480:600], frame[600:700, 480:600]))


if __name__ == "__main__":
    unittest.main()
