import json
import sys
import tempfile
import unittest
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import kinetic
from motion_review import review
from podcast_direction import design, validate


def row(text, start, end):
    words = text.split()
    return dict(text=text, times=np.linspace(start, end - 0.9, len(words)).tolist(), end=end)


def held(text, start, end, pause=1.5):
    """A row whose last word is followed by a pause."""
    return dict(row(text, start, end - pause + 0.9), end=end)


ROWS = [row("Masalahnya bukan malas,", 0, 1.5), held("tapi kamu butuh sistem.", 1.5, 4.4)]


def beat(**extra):
    return {**dict(kind="kinetic", stage="world", start=0, end=4.4, punch="sistem",
                   anchor="Masalahnya", reason="Koreksi penyebab"), **extra}


def direction(b, **extra):
    return dict(intent="a", tone="b", protect="c", beats=[b], **extra)


class Kinetic(unittest.TestCase):
    def test_motion_backdrop_preserves_live_edges_and_spoken_type(self):
        b = beat(backdrop="assets/motion.mp4")
        kinetic.validate(b, ROWS)
        with self.assertRaises(ValueError):
            kinetic.validate(beat(stage="behind", behind=True, backdrop="motion.mp4"), ROWS)
        frame = np.zeros((1920,1080,3), dtype=np.uint8)
        backdrop = np.full_like(frame, 47)
        kinetic.paint(frame, b, ROWS, 0, "#ffee00", backdrop=backdrop)
        self.assertEqual(frame.max(), 0)
        kinetic.paint(frame, b, ROWS, 3.8, "#ffee00", backdrop=backdrop)
        self.assertEqual(frame[0,0,0], 47)
        self.assertGreater(frame.max(), 100)
        self.assertEqual(backdrop.max(), 47)

    def test_lines_keep_every_spoken_word_and_onset(self):
        lines = kinetic.compose(ROWS, beat())
        words = [w for line in lines for w in line["words"]]
        self.assertEqual(words, ["Masalahnya", "bukan", "malas", "tapi", "kamu", "butuh", "sistem"])
        self.assertEqual([t for line in lines for t in line["at"]], ROWS[0]["times"] + ROWS[1]["times"])
        self.assertEqual(lines[-1]["voice"], "loud")
        self.assertLessEqual(len({line["voice"] for line in lines}), 3)

    def test_meaning_chooses_the_movement(self):
        def act(text, punch):
            rows = [row(text, 0, 3)]
            return kinetic.compose(rows, beat(end=3, punch=punch))[-1]["act"]

        self.assertEqual(act("Omzetnya langsung anjlok", "anjlok"), "fall")
        self.assertEqual(act("Modalnya cuma 25 juta", "25 juta"), "count")
        self.assertEqual(act("Itu namanya bukan malas", "malas"), "strike")
        self.assertEqual(act("Kamu cuma butuh sistem", "sistem"), "set")
        # The denied claim is crossed out only after it has been said.
        claim = next(line for line in kinetic.compose(ROWS, beat()) if line["voice"] == "claim")
        self.assertEqual(claim["words"], ["malas"])
        self.assertGreater(claim["strike"], claim["at"][0] + 0.3)

    def test_negation_stays_with_its_word(self):
        rows = [held("Tapi ternyata kamu nggak punya sistem", 0, 4)]
        lines = kinetic.compose(rows, beat(end=4))
        self.assertIn(["nggak", "punya"], [line["words"] for line in lines])

    def test_contract(self):
        validate(direction(beat(), camera="drift"), ROWS, 6, [])
        for bad in (dict(punch="juara"), dict(end=3.4), dict(stage="poster"), dict(behind=True),
                    dict(plate=True), dict(act="explode"), dict(stage="behind")):
            with self.subTest(bad), self.assertRaises(ValueError):
                validate(direction(beat(**bad)), ROWS, 6, [])
        with self.assertRaises(ValueError):
            validate(direction(beat(), camera="spin"), ROWS, 6, [])
        self.assertEqual(design(beat(stage="card")), "kinetic-card")

    def test_word_is_hidden_until_spoken_and_stays_above_the_watermark(self):
        # No denied claim here, because its pen stroke shares the accent color.
        rows = [row("Masalahnya sudah jelas,", 0, 1.5), ROWS[1]]

        def frame(t):
            image = np.full((1920, 1080, 3), 90, "uint8")
            kinetic.paint(image, beat(), rows, t, "#ff4030", bottom=1060)
            return image.astype("i2")

        def punch(image):
            return np.count_nonzero((image[:, :, 2] > 200) & (image[:, :, 1] < 110))

        at = ROWS[1]["times"][-1]
        self.assertEqual(punch(frame(at - 0.05)), 0)
        after = frame(at + 0.3)
        self.assertGreater(punch(after), 4000)
        self.assertLess(after[1100:1380].max(), 90)

    def test_behind_never_touches_the_speaker(self):
        matte = np.zeros((1920, 1080), "f")
        matte[320:, 300:780] = 1
        image = np.full((1920, 1080, 3), 90, "uint8")
        b = beat(stage="behind", behind=True, plate=True)
        validate(direction(b), ROWS, 6, [])
        kinetic.paint(image, b, ROWS, 3.8, "#ff4030", matte, 320)
        self.assertTrue((image[320:, 300:780] == 90).all())
        self.assertTrue((image[1300:, :250] != 90).any())

    def test_drift_is_smooth_inside_a_shot_and_skips_panels(self):
        poses = np.tile([0.4, 0.5, 1.0], (300, 1))
        out = kinetic.drift(poses, [0, 100, 200, 300], {250: None})
        self.assertTrue((out[200:] == poses[200:]).all())
        self.assertLess(np.abs(np.diff(out[:100, 2])).max(), 0.002)
        self.assertGreater(out[99, 2], 1.03)
        self.assertGreaterEqual(out[:, 2].min(), 1)

    def test_draft_is_valid_sparse_and_respects_choices(self):
        texts = ["Kamu harus berani mulai sekarang!", "Terus gimana caranya dong?", "Itu cuma alasan kamu.",
                 "Ternyata biayanya 20 juta.", "Jangan pernah menyerah."]
        rows = [row(texts[i % 5], 4 * i, 4 * i + 2.6) for i in range(15)]
        picks = kinetic.suggest(rows, busy=[(0, 5)])
        self.assertGreater(len(picks), 1)
        self.assertLessEqual(sum(p["end"] - p["start"] for p in picks if p["stage"] != "behind"), 0.2 * rows[-1]["end"])
        self.assertTrue(all(p["start"] > 5 and "?" not in p["reason"] for p in picks))
        self.assertTrue(all(a["stage"] != b["stage"] or a["stage"] == "behind" for a, b in zip(picks, picks[1:])))
        self.assertLess(picks[-1]["end"], rows[-1]["end"] - 5)
        validate(dict(direction(picks[0]), beats=picks), rows, 60, [])
        self.assertEqual(kinetic.suggest([row("Korban itu harus pulang sekarang!", 0, 3)] + rows), [])

    def test_punch_is_short_and_stands_still(self):
        rows = [held("Kita dituntut profesionalisme", 0, 4)]
        with self.assertRaisesRegex(ValueError, "short concrete"):
            kinetic.validate(beat(end=4, punch="profesionalisme"), rows)
        self.assertNotIn("profesionalisme", [p["punch"] for p in kinetic.suggest(rows + [row("Iya.", 30, 32)])])
        with self.assertRaisesRegex(ValueError, "stands still"):
            kinetic.validate(beat(end=2, punch="berteman"), [row("Kami tetap berteman", 0, 2)])

    def test_head_covers_only_the_feet_of_the_letters(self):
        matte = np.zeros((1920, 1080), "f")
        matte[400:] = 1
        image = np.full((1920, 1080, 3), 90, "uint8")
        rows = [held("Oh, tega", 0, 3)]
        kinetic.paint(image, beat(stage="behind", behind=True, end=3, punch="tega"), rows, 2.3, "#ffd640", matte, 400)
        inked = np.flatnonzero((np.abs(image.astype("i2") - 90).max(axis=2) > 60).sum(axis=1) > 20)
        self.assertEqual(inked[-1], 399)
        size = kinetic.fit("TEGA", 420, kinetic.LOUD, 940)
        self.assertGreater(400 - inked[0], 0.8 * 0.72 * min(size, (400 - 178) / 0.88 / 0.72))

    def test_weak_opening_finds_the_question_and_teaser_moves_the_timeline(self):
        rows = [row("Ini kan kalian teman.", 0, 2.4), row("Terus gimana?", 5, 6.5),
                row("Tega nggak mukulin?", 8, 9.5), row("Oh, tega banget.", 9.5, 12), row("Santai saja.", 13, 15)]
        found = kinetic.opening(rows)
        self.assertTrue(found["weak"])
        self.assertEqual(found["questions"][0]["text"], "Tega nggak mukulin?")
        self.assertFalse(kinetic.opening([row("Tega nggak mukulin?", 0, 1.5)] + rows[3:])["weak"])
        clip = dict(name="a", cuts=[[10, 17], [20, 28]], captions=rows, scenes=[],
                    camera=[dict(start=7, end=15, x=0.4, xEnd=0.5, reason="x")],
                    direction=dict(beats=[beat(start=9.5, end=12)], quiet=[[13, 15]]))
        out = kinetic.teaser(clip, 8, 9.5)
        self.assertEqual(out["cuts"], [[21, 22.5], [10, 17], [20, 28]])
        self.assertEqual([r["text"] for r in out["captions"][:2]], ["Tega nggak mukulin?", "Ini kan kalian teman."])
        self.assertAlmostEqual(out["captions"][4]["times"][0], 11)
        self.assertEqual(out["direction"]["beats"][0]["start"], 11)
        self.assertEqual(out["direction"]["quiet"], [[14.5, 16.5]])
        self.assertEqual((out["camera"][0]["start"], out["camera"][0]["end"], out["camera"][1]["start"]), (0, 1.5, 8.5))
        self.assertEqual(clip["captions"][0]["times"][0], 0)
        for bad in ((8, 12), (6.5, 7.5), (5, 9.5)):
            with self.subTest(bad), self.assertRaises(ValueError):
                kinetic.teaser(clip, *bad)

    def test_drafted_plan_passes_through_review(self):
        rows = [row("Kamu harus berani mulai sekarang!", 0, 2.6), row("Iya, aku setuju.", 19, 21)]
        plan = dict(clips=[dict(name="a", captions=rows)])
        kinetic.draft(plan, Path("."))
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "plan.json"
            path.write_text(json.dumps(plan))
            result = review(path)[0]
        self.assertTrue(result["styles"][0].startswith("kinetic-"))


if __name__ == "__main__":
    unittest.main()
