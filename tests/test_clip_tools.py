import sys
import unittest
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import caption_build
import clip_kit
import music_bed
import smoke_censor
from clip_results import learned
from rank_moments import EDITORIAL, rank


def heard(*words):
    return [dict(word=w, startSec=a, endSec=b) for w, a, b in words]


class Captions(unittest.TestCase):
    VOICE = heard(("Gua", 1.0, 1.2), ("beli", 1.3, 1.6), ("jimat", 2.0, 2.5), ("terus", 4.0, 4.3), ("bocor", 4.5, 5.0))

    def test_lines_follow_the_voice_and_unheard_words_are_reported(self):
        rows, notes = caption_build.build(["Gue beli jimat,", "entah apa", "terus bocor."], self.VOICE)
        at = [[w["at"] for w in r["words"]] for r in rows]
        self.assertEqual(at[0], [1.0, 1.3, 2.0])
        self.assertEqual(at[2], [4.0, 4.5])
        self.assertTrue(2.0 < at[1][0] < at[1][1] < 4.0)
        self.assertEqual(len(notes), 1)
        self.assertTrue(all(a["end"] <= b["start"] for a, b in zip(rows, rows[1:])))

    def test_translation_keeps_the_original_line(self):
        rows, _ = caption_build.build(["Aku membelinya kemarin|Gua beli jimat"], self.VOICE)
        self.assertEqual(rows[0]["spoken"], "Gua beli jimat")
        self.assertEqual([w["text"] for w in rows[0]["words"]], ["Aku", "membelinya", "kemarin"])
        self.assertEqual(rows[0]["words"][0]["at"], 1.0)

    def test_one_wrong_match_does_not_move_its_neighbours(self):
        self.assertEqual(caption_build.rising([1, 9, 2, 3]), [1, None, 2, 3])

    def test_word_in_silence_waits_for_the_sound(self):
        sound = np.zeros(16000 * 6, np.float32)
        sound[int(16000 * 1.5):] = 0.3
        rows, _ = caption_build.build(["Gua"], heard(("Gua", 1.0, 1.6)), sound=sound)
        self.assertAlmostEqual(rows[0]["words"][0]["at"], 1.5, delta=0.051)

    def test_draft_and_parse_agree(self):
        lines = caption_build.draft(heard(("abang", 0, 0.3), ("-abangan", 0.3, 0.9)) + self.VOICE)
        self.assertTrue(lines[0].startswith("abang-abangan"))
        self.assertEqual(caption_build.parse("== a\n" + "\n".join(lines) + "\n== b\nx\n"), {"a": lines, "b": ["x"]})


class Smoke(unittest.TestCase):
    def test_hand_survives_a_short_gap_but_not_a_camera_cut(self):
        seen = [[f, 500 + f, 800, 100, None] for f in (0, 3, 6, 30, 33)]
        self.assertEqual(len(smoke_censor.follow(seen, [], 30)), 1)
        self.assertEqual([len(h) for h in smoke_censor.follow(seen, [20], 30)], [3, 2])

    def test_blur_stays_inside_the_shot_and_on_the_hand(self):
        hand = [[30, 500, 800, 100, None], [60, 560, 800, 100, None]]
        spots = {f: c for f, c, _ in smoke_censor.spots(hand, [25, 65], 30, 300)}
        self.assertEqual((min(spots), max(spots)), (25, 64))
        self.assertAlmostEqual(spots[45][0], 530)
        noise = np.random.default_rng(1).integers(0, 255, (1920, 1080, 3), np.uint8)
        out = smoke_censor.cover(noise.copy(), [spots[45]], [])
        self.assertLess(out[780:820, 510:550].std(), noise.std() / 3)
        self.assertTrue((out[1200:] == noise[1200:]).all())


class Kit(unittest.TestCase):
    def test_sequences_belong_to_one_clip(self):
        layer = "<Sequence from={fAt(%s)} durationInFrames={fAt(2)}>"
        batch = f'<A.Base src="a">{layer % 1}</A.Base><A.Base src="b">{layer % 5}{layer % 9.5}</A.Base>'
        self.assertEqual(clip_kit.sequences(batch, "b"), [(5.0, 2.0), (9.5, 2.0)])
        with self.assertRaises(ValueError):
            clip_kit.sequences(batch, "c")


    def test_words_under_the_buttons_or_on_the_face_are_named(self):
        texts = [dict(text="KLIK", box=[700, 1000, 960, 1100]), dict(text="aman", box=[700, 400, 960, 500]), dict(text="tepi", box=[700, 1200, 900, 1300])]
        self.assertEqual(clip_kit.covered(texts, clip_kit.RAIL, 16), "KLIK")
        self.assertEqual(clip_kit.covered(texts, (600, 300, 900, 700), 48), "aman")

    def test_second_hearing_moves_a_late_line_only_when_the_first_allows_it(self):
        def rows():
            return [dict(start=s - 0.06, end=e, spoken=t, words=[dict(text=w, at=s + 0.3 * i) for i, w in enumerate(t.split())])
                    for s, e, t in ((1.0, 2.0, "gua beli jimat"), (5.0, 6.0, "terus bocor"))]
        again = heard(("gua", 1.0, 1.2), ("beli", 1.3, 1.5), ("jimat", 1.6, 1.9), ("terus", 4.5, 4.7), ("bocor", 4.8, 5.2))
        other = heard(("gua", 1.0, 1.2), ("beli", 1.3, 1.5), ("jimat", 1.6, 1.9), ("terus", 5.0, 5.2), ("bocor", 5.3, 5.7))
        late = rows()
        self.assertEqual(clip_kit.second_look(late, again, again), [])
        self.assertEqual([w["at"] for w in late[1]["words"]], [4.5, 4.8])
        self.assertTrue(late[0]["end"] <= late[1]["start"] <= 4.5)
        kept = rows()
        self.assertEqual(len(clip_kit.second_look(kept, again, other)), 1)
        self.assertEqual(kept, rows())


class Results(unittest.TestCase):
    def rows(self, n):
        return [dict(views=1000 * i, watch=40 + i, scores=dict.fromkeys(EDITORIAL, 2) | {"emotion": i % 4 if i < 4 else 3, "share": 3 - min(i, 3)})
                for i in range(n)]

    def test_weights_need_enough_clips_then_follow_the_numbers(self):
        self.assertEqual(learned(EDITORIAL, self.rows(7)), EDITORIAL)
        new = learned(EDITORIAL, self.rows(12))
        self.assertGreater(new["emotion"], EDITORIAL["emotion"])
        self.assertLess(new["share"], EDITORIAL["share"])
        self.assertAlmostEqual(sum(new.values()), sum(EDITORIAL.values()), delta=0.1)

    def test_ranking_uses_them(self):
        base = dict(start=0, hookAt=1, payoffEnd=29, end=30, contextChecked=True, resolved=True, hook="h", payoff="p", whyShare="w")
        a = dict(base, story="a", scores=dict.fromkeys(EDITORIAL, 3) | {"emotion": 2})
        b = dict(base, story="b", start=100, hookAt=101, payoffEnd=129, end=130, scores=dict.fromkeys(EDITORIAL, 3) | {"discussion": 1})
        plain, taught = rank([a, b], 2), rank([a, b], 2, results=self.rows(30))
        points = lambda r, s: next(x["points"] for x in r["selected"] if x["story"] == s)
        self.assertLess(points(taught, "a"), points(plain, "a"))


class Music(unittest.TestCase):
    def test_music_drops_under_talk_and_stops_for_the_punchline(self):
        on = np.r_[np.ones(200, bool), np.zeros(200, bool)]
        curve = music_bed.gain(on, [(2.0, 3.0)])
        self.assertEqual(curve[100:150].max(), 0)
        self.assertLess(curve[190], curve[-1])
        self.assertAlmostEqual(20 * np.log10(curve[-1]), music_bed.IN_PAUSE, 3)
        with self.assertRaises(ValueError):
            music_bed.gain(on, [(3.0, 2.0)])

    def test_short_gaps_between_words_do_not_bring_the_music_up(self):
        db = np.r_[np.full(50, -20.0), np.full(10, -70.0), np.full(50, -20.0), np.full(60, -70.0)]
        self.assertEqual(int(music_bed.talking(db).sum()), 110)

    def test_the_end_of_the_music_runs_into_its_beginning(self):
        t = np.arange(music_bed.RATE * 8) / music_bed.RATE
        track = np.repeat(np.sin(2 * np.pi * 50 * t)[:, None], 2, 1)
        for seconds in (3, 15):
            out = music_bed.stretch(track, music_bed.RATE * seconds, 1.0)
            self.assertEqual(len(out), music_bed.RATE * seconds)
            self.assertLess(abs(np.diff(np.r_[out, out[:1000]], axis=0)).max(), 0.02)

    def test_the_music_starts_where_it_does_not_drop_out(self):
        db = np.full(90 * 50, -20.0)
        db[37 * 50:39 * 50] = -80
        self.assertAlmostEqual(music_bed.rests(db)[0][1], 2, delta=0.5)
        self.assertEqual(music_bed.begin(db, 30), 0)
        for length in (45, 62):
            self.assertGreater(music_bed.begin(db, length), 38)


if __name__ == "__main__":
    unittest.main()
