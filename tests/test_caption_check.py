"""Captions must carry the words that are spoken, when they are spoken."""

import json
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
import caption_check as check
import production_v2


def voice(text, start, step=0.4, sure=0.9):
    return [dict(word=w, startSec=round(start + i * step, 3), endSec=round(start + i * step + 0.3, 3), sure=sure)
            for i, w in enumerate(text.split())]


def row(text, start, step=0.4):
    times = [round(start + i * step, 3) for i in range(len(text.split()))]
    return dict(text=text, times=times, end=round(times[-1] + 0.4, 3))


def kinds(rows, words):
    return [x["kind"] for x in check.blocking(check.check(rows, words))]


class CaptionCheck(unittest.TestCase):
    def test_spelling_variants_and_small_mishearings_pass(self):
        rows = [row("Gue nggak tahu, Bro.", 0), row("Enam juta doang?", 3)]
        self.assertEqual(kinds(rows, voice("gua enggak tau bro", 0) + voice("6 juta doank", 3)), [])

    def test_translation_must_carry_the_line_that_is_spoken(self):
        words = voice("we're friends nothing personal", 0)
        rows = [row("Kami berteman, nggak pribadi.", 0)]
        self.assertEqual(kinds(rows, words), ["words"])
        self.assertEqual(kinds([dict(rows[0], spoken="We're friends, nothing personal.")], words), [])
        for wrong in ("See you tomorrow at the gym", ""):
            self.assertEqual(kinds([dict(rows[0], spoken=wrong)], words), ["words"])

    def test_late_translation_moves_onto_the_original_line(self):
        words = voice("i mean we're friends nothing personal", 2)
        rows = [dict(row("Kami cuma berteman.", 3), spoken="I mean, we're friends, nothing personal.")]
        self.assertEqual(kinds(rows, words), ["timing"])
        fixed, left = check.retime(rows, words)
        self.assertEqual((kinds(fixed, words), left, fixed[0]["times"][0]), ([], [], 2))
        self.assertEqual(fixed[0]["spoken"], rows[0]["spoken"])

    def test_missing_speech_and_captions_in_silence(self):
        words = voice("kita mulai sekarang", 0) + voice("jangan lupa bawa air", 4)
        self.assertEqual(kinds([row("Kita mulai sekarang.", 0)], words), ["missing"])
        self.assertEqual(kinds([row("Kita mulai sekarang.", 0), row("Jangan lupa bawa air.", 4), row("Siap.", 9)], words),
                         ["silent"])

    def test_unsure_listener_never_blocks(self):
        self.assertEqual(kinds([row("Mukanya songong!", 0)], voice("apa itu", 0, sure=0.2)), [])

    def test_late_and_early_rows_move_without_changing_text(self):
        words = voice("satu kata lagi", 1) + voice("lalu kita pulang", 3) + voice("besok ketemu lagi", 6)
        for shift in (0.7, -0.7):
            rows = [row("Satu kata lagi", 1 + shift), row("lalu kita pulang.", 3 + shift), row("Besok ketemu lagi.", 6)]
            self.assertEqual(kinds(rows, words), ["timing", "timing"])
            fixed, left = check.retime(rows, words)
            self.assertEqual((kinds(fixed, words), left), ([], []))
            self.assertEqual([r["text"] for r in fixed], [r["text"] for r in rows])
            self.assertAlmostEqual(fixed[1]["times"][0], 3, places=2)
            self.assertEqual(fixed[2], rows[2])

    def test_final_render_stops_and_a_written_reason_passes(self):
        with tempfile.TemporaryDirectory() as tmp:
            work = Path(tmp) / "run" / "clip"
            work.mkdir(parents=True)
            rows = [row("Kami berteman saja.", 0)]
            with patch.object(check, "listen", return_value=voice("nothing personal bro", 0)), patch("builtins.print"):
                production_v2.spoken_check({}, "edit.mp4", rows, work, strict=False)
                self.assertEqual(len(json.loads((work / "caption-check.json").read_text("utf-8"))["blocking"]), 1)
                with self.assertRaisesRegex(production_v2.MotionRequired, "do not match the voice"):
                    production_v2.spoken_check({}, "edit.mp4", rows, work, strict=True)
                clip = dict(captionReview=[dict(at=0, reason="Sudah didengar, kata aslinya memang ini.")])
                production_v2.spoken_check(clip, "edit.mp4", rows, work, strict=True)
            with patch.object(check, "listen", side_effect=ImportError("no whisper")), patch("builtins.print"):
                production_v2.spoken_check({}, "edit.mp4", rows, work, strict=True)
            self.assertIn("manual", json.loads((work / "caption-check.json").read_text("utf-8")))


if __name__ == "__main__":
    unittest.main()
