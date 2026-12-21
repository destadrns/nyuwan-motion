import json
import sys
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from discover_moments import discover, transcript
from rank_moments import EDITORIAL, audience, load_history, rank


class DiscoveryTests(unittest.TestCase):
    def test_quiet_disclosure_and_context_without_old_clips(self):
        rows = [[t, t + 5, f"Kalimat {t}"] for t in range(0, 240, 5)]
        rows[25][2] = "Kenapa saya takut minta tolong?"
        rows[29][2] = "Ternyata ada yang kasih ruang."
        picks = discover(rows, {}, [dict(start=0, end=65)], [], 4)
        self.assertTrue(picks[0]["start"] <= 125 < 145 < picks[0]["end"])
        self.assertFalse(picks[0]["resolved"])
        self.assertTrue(picks[0]["after"])
        self.assertEqual(len(picks[0]["openings"]), 2)

    def test_rolling_vtt_and_timestamp_formats(self):
        with TemporaryDirectory() as tmp:
            path = Path(tmp) / "source.vtt"
            path.write_text("WEBVTT\n\n00:01.000 --> 00:03.000\nKenapa?\n\n"
                            "00:03.000 --> 00:04.000\nKenapa?\nKarena <c>ini.</c>\n")
            self.assertEqual(transcript(path), [[1, 3, "Kenapa?"], [3, 4, "Karena ini."]])
            path = path.with_suffix(".txt")
            path.write_text("[01:15:01] Halo\n[75:03.50 - 75:06.00] Iya.")
            self.assertEqual(transcript(path)[0], [4501, 4503.5, "Halo"])
            path = path.with_suffix(".json")
            path.write_text(json.dumps(dict(words=[dict(word="Hai", startSec=2, endSec=3)])))
            self.assertEqual(transcript(path), [[2, 3, "Hai"]])

    def test_replay_comments_and_publication_history(self):
        scan = dict(heatmap=[dict(start_time=90, end_time=120, value=1)], commentTimes=[95, 101, 104])
        rows = []
        for start in (0, 90):
            rows.append(dict(story=str(start), start=start, hookAt=start+1, payoffEnd=start+40,
                             end=start+50, hook="Why?", payoff="Answer", whyShare="Insight",
                             contextChecked=True, resolved=True, scores=dict.fromkeys(EDITORIAL, 3),
                             **audience(scan, start, start+50)))
        result = rank(rows, 1)
        self.assertEqual(result["selected"][0]["points"], 100)
        self.assertEqual(result["reserves"][0]["points"], 95)
        with TemporaryDirectory() as tmp:
            folder = Path(tmp) / "final-01"
            folder.mkdir()
            (folder / "published.json").write_text('[{"start": 90, "end": 140}]')
            result = rank(rows, 2, load_history(folder.parent, []))
            self.assertEqual(result["shortfall"], 1)
            self.assertEqual(result["selected"][0]["start"], 0)
