import sys
import tempfile
import unittest
from pathlib import Path

import cv2 as cv
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import podcast_direction
import production_v2


class PlateInlineTests(unittest.TestCase):
    def _write_plate(self, path, color=(80, 120, 180)):
        img = np.full((360, 202, 3), color, dtype=np.uint8)
        cv.circle(img, (101, 140), 42, (230, 210, 170), -1)
        cv.imwrite(str(path), img)

    def test_events_validates_inline_plate_and_composition_marks_cutaway(self):
        with tempfile.TemporaryDirectory() as td:
            base = Path(td)
            self._write_plate(base / "p.jpg")
            clip = {
                "scenes": [
                    {
                        "effect": "plate",
                        "src": "p.jpg",
                        "preset": "spotlight",
                        "start": 1.0,
                        "end": 2.0,
                        "beats": [0.4],
                        "reason": "Show venue discussed by speaker.",
                    }
                ]
            }
            tbl = production_v2.events(clip, 90, base)
            self.assertEqual(tbl[30][2]["effect"], "plate")
            self.assertEqual(tbl[30][2]["src"], base / "p.jpg")

            comp = podcast_direction.composition({"beats": []}, clip["scenes"], 3.0)
            self.assertEqual(comp[0]["kind"], "cutaway")

            bad = {"scenes": [{**clip["scenes"][0], "preset": "nope"}]}
            with self.assertRaises(ValueError):
                production_v2.events(bad, 90, base)

            bad_beat = {"scenes": [{**clip["scenes"][0], "beats": [2.5]}]}
            with self.assertRaises(ValueError):
                production_v2.events(bad_beat, 90, base)

    def test_prepare_plates_renders_cached_no_fade_video_and_sfx_cues(self):
        with tempfile.TemporaryDirectory() as td:
            base = Path(td)
            work = base / "work"
            work.mkdir()
            self._write_plate(base / "room.jpg", (90, 130, 170))
            clip = {
                "scenes": [
                    {
                        "effect": "plate",
                        "src": "room.jpg",
                        "preset": "impact-beats",
                        "start": 0.0,
                        "end": 0.6,
                        "beats": [0.25],
                        "reason": "Illustrate numeric beat.",
                    }
                ]
            }
            tbl = production_v2.events(clip, 30, base)
            out1 = production_v2.prepare_plates(tbl, work, {"accent": "#E85A34"})
            mp4 = out1[0][2]["src"]
            self.assertEqual(out1[0][2]["effect"], "video")
            self.assertEqual(out1[0][2]["join"], "blur")
            self.assertTrue(mp4.is_file())
            mtime1 = mp4.stat().st_mtime_ns

            # Second call hits cache without re-encoding
            out2 = production_v2.prepare_plates(tbl, work, {"accent": "#E85A34"})
            self.assertEqual(out2[0][2]["src"], mp4)
            self.assertEqual(mp4.stat().st_mtime_ns, mtime1)

            cap = cv.VideoCapture(str(mp4))
            self.assertEqual(int(cap.get(cv.CAP_PROP_FRAME_COUNT)), 18)
            ok, first = cap.read()
            cap.release()
            self.assertTrue(ok)
            # fade=False keeps frame 0 bright for clean join_shot crossfades
            self.assertGreater(float(first.mean()), 40.0)

            cues = production_v2.plate_cues(clip["scenes"], enabled=True)
            self.assertEqual([c["sound"] for c in cues], ["whoosh", "sub"])
            self.assertEqual(production_v2.plate_cues(clip["scenes"], enabled=False), [])


if __name__ == "__main__":
    unittest.main()
