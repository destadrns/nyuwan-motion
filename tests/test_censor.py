import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import censor


class CensorTest(unittest.TestCase):
    def test_masks_rude_words_only(self):
        for raw, shown in (("Goblok.", "G*blok."), ("anjing.", "anj*ng."), ("tolol-tolol", "t*lol-t*lol"),
                           ("Setolol", "Set*lol"), ("idiot", "id*ot"), ("gobloknya", "g*bloknya")):
            self.assertEqual(censor.mask(raw), shown)
            self.assertTrue(censor.rude(raw))
            self.assertTrue(censor.rude(shown))
            self.assertEqual(censor.mask(shown), shown)
        for clean in ("Anjay.", "anjingan", "begonia", "shitake", "babi", "bagus"):
            self.assertEqual(censor.mask(clean), clean)
        self.assertEqual(censor.mask("anjing", {"anjing"}), "anjing")

    def test_both_caption_shapes_keep_the_spoken_line_and_same_bleeps(self):
        data = {"a": [{"words": [{"text": "tim", "at": 1.0}, {"text": "goblok", "at": 1.4}], "end": 2.0}],
                "b": [{"text": "tim goblok", "times": [1.0, 1.4], "end": 2.0}]}
        before = censor.bleeps(data)
        censor.mask_rows(data)
        self.assertEqual(data["a"][0]["words"][1]["text"], "g*blok")
        self.assertEqual(data["b"][0]["text"], "tim g*blok")
        self.assertEqual({r[0]["spoken"] for r in data.values()}, {"tim goblok"})
        self.assertEqual(censor.bleeps(data), before)
        self.assertEqual(before, [(1.3, 2.1)] * 2)

    def test_voice_is_gone_inside_the_bleep_and_untouched_outside(self):
        with tempfile.TemporaryDirectory() as folder:
            src, out = Path(folder, "a.mp4"), Path(folder, "b.mp4")
            subprocess.run(["ffmpeg", "-v", "error", "-f", "lavfi", "-i", "color=s=64x64:d=3", "-f", "lavfi", "-i",
                            "sine=f=300:d=3", "-c:v", "libx264", "-c:a", "aac", "-ac", "2", str(src)], check=True)
            censor.bleep(src, out, [(1.0, 1.5)])
            raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(out), "-ac", "1", "-ar", "8000", "-f", "s16le", "-"],
                                 capture_output=True, check=True).stdout
            x = np.frombuffer(raw, "int16").astype(float)

            def tone(hz, at):
                w = x[int(at * 8000):int(at * 8000) + 1600]
                return abs(np.fft.rfft(w))[int(hz / 5)]
            self.assertGreater(tone(1000, 1.15), 50 * tone(300, 1.15))
            self.assertGreater(tone(300, 0.5), 50 * tone(1000, 0.5))


if __name__ == "__main__":
    unittest.main()
