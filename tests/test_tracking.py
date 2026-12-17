import unittest
from importlib.util import find_spec
from pathlib import Path
from tempfile import TemporaryDirectory

from scripts.transcribe import assign_speakers, export_ass, _ass_groups

from scripts.media_prep import _smooth_shot_trajectory, _speaker_cuts


class TrackingTest(unittest.TestCase):
    def test_cut_only_distant_confirmed_handoffs(self):
        switches = [dict(frame=10, fromX=600, toX=750),
                    dict(frame=40, fromX=1300, toX=650)]
        self.assertEqual(_speaker_cuts(switches, 608), {40})

    def test_unmatched_audio_does_not_invent_speaker(self):
        words = [{"startSec": i, "endSec": i + 0.25} for i in (0, 1, 4)]
        assign_speakers(words, [dict(start=0, end=0.7, speaker="A"),
                                dict(start=1, end=2, speaker="B")])
        self.assertEqual([w["speaker"] for w in words], ["A", "B", "UNKNOWN"])

    def test_ass_merge_stops_at_speaker_turn(self):
        phrases = [dict(words=[dict(word=w, startSec=i/5, endSec=(i+1)/5, speaker=spk)])
                   for i, (w, spk) in enumerate([("Apa", "A"), ("aja?", "A"), ("Iya", "B")])]
        self.assertEqual([len(g) for g in _ass_groups(phrases)], [2, 1])

    @unittest.skipUnless(find_spec("pysubs2"), "Full ASS dependencies required")
    def test_ass_uses_one_entrance_per_phrase_and_local_font(self):
        import pysubs2
        with TemporaryDirectory() as d:
            path = Path(d) / "captions.ass"
            export_ass([dict(words=[dict(word="Apa", startSec=0, endSec=0.25),
                                    dict(word="aja?", startSec=0.25, endSec=0.8)])], path)
            subs = pysubs2.load(str(path))
            self.assertEqual(len(subs), 1)
            self.assertEqual(subs[0].plaintext, "Apa aja?")
            self.assertEqual(subs.styles[subs[0].style].fontname, "DM Sans 550")
            self.assertIn(r"\move(", subs[0].text)
            self.assertIn(r"\fade(", subs[0].text)
            self.assertNotIn("fscx", subs[0].text)
            self.assertTrue(Path("public/fonts/dm-sans/DM-Sans-550.ttf").is_file())

    def test_small_speaker_movements_keep_camera_locked(self):
        self.assertEqual(_smooth_shot_trajectory([500, 510, 490] * 30, 30, 608), [500] * 90)

    def test_sustained_change_reframes_smoothly(self):
        x = _smooth_shot_trajectory([400] * 90 + [1200] * 90, 30, 608)
        self.assertLess(x[0], 460)
        self.assertGreater(x[-1], 1140)
        self.assertLess(max(abs(a - b) for a, b in zip(x, x[1:])), 60)
