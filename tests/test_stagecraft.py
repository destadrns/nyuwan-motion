import sys
import tempfile
import unittest
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import creative_render
import kinetic
import stagecraft
from podcast_direction import design, validate


def row(text, start, end, pause=1.6):
    words = text.split()
    return dict(text=text, times=np.linspace(start, end - pause, len(words)).round(3).tolist(), end=end)


def beat(rows, punch, **extra):
    return {**dict(kind="kinetic", stage="world", start=rows[0]["times"][0], end=rows[-1]["end"], punch=punch,
                   anchor=rows[0]["text"].split()[0], reason="x"), **extra}


def brief(*beats, **extra):
    return dict(intent="a", tone="b", protect="c", beats=list(beats), **extra)


def painted(b, rows, now, matte=None):
    image = np.full((1920, 1080, 3), 90, "uint8")
    kinetic.paint(image, b, rows, now, "#ff4030", matte, 400)
    return image.astype("i2")


class Stagecraft(unittest.TestCase):
    def test_words_choose_mood_prop_and_set_but_denials_do_not(self):
        self.assertEqual(stagecraft.mood([row("Lucu banget, semua ngakak.", 0, 4)]), "playful")
        self.assertEqual(stagecraft.mood([row("Lucu banget tapi aku takut.", 0, 4)]), "neutral")
        self.assertEqual(stagecraft.prop_for("rugi", ["akhirnya", "gue", "rugi"]), dict(kind="wallet", state="empty"))
        self.assertIsNone(stagecraft.prop_for("rugi", ["gue", "nggak", "pernah", "rugi"]))
        self.assertIsNone(stagecraft.prop_for("sistem", ["dompet", "rugi", "sistem"]))
        self.assertEqual(stagecraft.place_for([row("Tinju itu ring dan petinju.", 0, 4)]), "ring")
        self.assertIsNone(stagecraft.place_for([row("Tinju itu seru.", 0, 4)]))

    def test_every_state_has_a_sound_and_unique_words(self):
        seen = {}
        for name, states in stagecraft.STATES.items():
            self.assertIn(name, stagecraft.PROPS)
            for state, (_, _, sound, stems) in states.items():
                self.assertTrue((stagecraft.ROOT / f"public/sfx/{sound}.wav").is_file(), sound)
                for word in stems.split():
                    self.assertNotIn(word, seen, f"{name} {state} and {seen.get(word)}")
                    seen[word] = (name, state)

    def test_contract(self):
        rows = [row("Akhirnya gue rugi.", 0, 4, 2)]
        good = beat(rows, "rugi", object=dict(kind="wallet", state="empty"), backdrop="scene:road", mood="tense", look="poster")
        validate(brief(good, mood="calm", look="edge"), rows, 5, [])
        self.assertEqual(design(good), "kinetic-world-wallet")
        for bad in (dict(object=dict(kind="wallet", state="fly")), dict(object=dict(kind="wallet", state="empty"), stage="card"),
                    dict(backdrop="scene:moon"), dict(mood="weird"), dict(look="x"), dict(force=2), dict(recall="yes"), dict(accent="biru")):
            with self.subTest(bad), self.assertRaises(ValueError):
                validate(brief(beat(rows, "rugi", **bad)), rows, 5, [])
        with self.assertRaises(ValueError):
            validate(brief(good, mood="weird"), rows, 5, [])

    def test_loud_and_quiet_words_are_measured_and_drawn_differently(self):
        rows = [row("satu dua tiga empat lima", 0, 3.5, 1)]
        t = np.arange(16000 * 4) / 16000
        sound = 0.05 * np.sin(1400 * t)
        a, b = rows[0]["times"][1], rows[0]["times"][3]
        sound[int(a * 16000) : int(a * 16000) + 8000] *= 8
        sound[int(b * 16000) : int(b * 16000) + 8000] *= 0.1
        power = stagecraft.delivery(sound, rows)
        self.assertGreater(power[round(a, 3)], 0.8)
        self.assertLess(power[round(b, 3)], -0.8)
        self.assertEqual(kinetic.force(dict(voices=power), a), power[round(a, 3)])

        def area(force):
            rows = [row("Itu cuma mimpi", 0, 4)]
            frame = painted(beat(rows, "mimpi", force=force), rows, 3.4)
            return np.count_nonzero((frame[:, :, 2] > 200) & (frame[:, :, 1] < 110))
        self.assertGreater(area(0), 1.5 * area(-1))
        self.assertGreater(area(1), area(0))

    def test_story_continues_from_the_earlier_beat(self):
        rows = [row("Awalnya cuma 5 juta.", 0, 4, 2), row("Sekarang jadi 80 juta.", 5, 9, 2), row("Itu 3 tahun.", 10, 14, 2)]
        spec = dict(kind="coins", state="gain")
        first, second = beat(rows[:1], "5 juta", object=spec), beat(rows[1:2], "80 juta", object=spec, recall=True)
        linked = kinetic.link([first, second], dict(mood="hype"))
        self.assertEqual(linked[1]["was"], dict(punch="5 juta", level=1))
        self.assertEqual(linked[1]["mood"], "hype")
        self.assertNotIn("was", second)
        with self.assertRaisesRegex(ValueError, "earlier"):
            kinetic.link([second], {})
        with self.assertRaisesRegex(ValueError, "units"):
            kinetic.link([first, beat(rows[2:], "3 tahun", recall=True)], {})
        self.assertEqual(kinetic.number("1.500 orang"), (1500, "orang"))

    def test_amount_starts_from_the_last_offer_in_the_same_unit(self):
        said = "Ya udah 2 jam 40 kilo".split()
        self.assertEqual(kinetic.offered(said, "30 kilo"), (40, "kilo"))
        self.assertIsNone(kinetic.offered(said, "30 menit"))
        self.assertIsNone(kinetic.offered(said, "5"))

    def test_earlier_word_waits_behind_the_speaker_then_leaves(self):
        matte = np.zeros((1920, 1080), "f")
        matte[400:] = 1
        rows = [row("Harus marah", 0, 3), row("Oh, tetap tega", 4, 8)]
        both = [beat(rows[:1], "marah", stage="behind", behind=True), beat(rows[1:], "tega", stage="behind", behind=True, recall=True)]
        b = kinetic.link(both, {})[1]
        plain = {k: v for k, v in b.items() if k != "was"}
        self.assertGreater(np.abs(painted(b, rows, 5, matte) - painted(plain, rows, 5, matte)).max(), 20)
        self.assertEqual(np.abs(painted(b, rows, 7.3, matte) - painted(plain, rows, 7.3, matte)).max(), 0)
        self.assertTrue((painted(b, rows, 5, matte)[400:] == 90).all())

    def test_every_mood_and_look_ends_readable_inside_the_page(self):
        rows = [row("Kita harus berani", 0, 4.5, 2)]
        for mood in stagecraft.MOODS:
            for look in stagecraft.LOOKS:
                with self.subTest(mood=mood, look=look):
                    b = beat(rows, "berani", mood=mood, look=look)
                    kinetic.validate(b, rows)
                    self.assertEqual(*[np.count_nonzero((painted(b, rows, t)[:, :, 2] > 235)[:, x]) for t, x in
                                       ((3.7, slice(0, 40)), (3.7, slice(1040, 1080)))])
                    hit = painted(b, rows, 3.7)
                    self.assertGreater(np.count_nonzero((hit[:, :, 2] > 200) & (hit[:, :, 1] < 110)), 20000)

    def test_draft_dresses_the_clip_and_varies_from_the_last(self):
        rows = [row("Akhirnya gue rugi.", 0, 3.4), row("Terus dia ngomong apa?", 14, 17), row("Ya biasa aja.", 30, 33)]
        picks, plan = kinetic.suggest(rows), {}
        kinetic.dress(picks, rows, plan, [dict(look="page")])
        self.assertEqual(picks[0]["object"], dict(kind="wallet", state="empty"))
        self.assertEqual(plan["look"], "poster")
        validate(brief(*picks, **plan), rows, 34, [])
        again = kinetic.suggest(rows)
        kinetic.dress(again, rows, {}, [dict(objects=["wallet"])])
        self.assertNotIn("object", again[0])

    def test_short_answer_that_returns_the_question_word_is_found(self):
        rows = [row("Terus kalian ke sana.", 0, 3), row("Tega nggak mukulin?", 4, 6, 0.6), row("Oh, tega banget.", 6.1, 8), row("Iya.", 20, 24)]
        self.assertEqual([p["punch"] for p in kinetic.suggest(rows)], ["tega"])

    def test_camera_rests_in_silence(self):
        rows = [dict(text="a", times=[0], end=2), dict(text="b", times=[8], end=10)]
        zoom = kinetic.drift(np.tile([0.4, 0.5, 1.0], (300, 1)), [0, 300], rows=rows)[:, 2]
        step = np.abs(np.diff(zoom))
        self.assertLess(step[120:180].max(), 0.2 * step[10:40].min())
        self.assertLess(np.abs(np.diff(step)).max(), 0.0002)

    def test_memory_keeps_one_row_per_clip_and_flags_a_twin(self):
        rows = [row("Akhirnya gue rugi.", 0, 4)]
        one = brief(beat(rows, "rugi", object=dict(kind="wallet", state="empty")), accent="#ff0000", look="edge")
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "memory.json"
            stagecraft.remember("a", one, path)
            stagecraft.remember("a", one, path)
            past = stagecraft.recent(path=path)
        self.assertEqual(len(past), 1)
        self.assertTrue(stagecraft.familiar("b", one, past))
        self.assertEqual(stagecraft.familiar("a", one, past), [])
        self.assertEqual(stagecraft.fresh(stagecraft.LOOKS, "look", past + [dict(look="page")]), "poster")

    def test_second_shrinking_face_in_one_clip_is_flagged(self):
        card = dict(kind="kinetic", stage="card", start=1, end=4, punch="a")
        self.assertEqual(stagecraft.familiar("a", dict(beats=[card]), []), [])
        self.assertIn("2 times", stagecraft.familiar("a", dict(beats=[card, {**card, "start": 9}]), [])[0])

    def test_recorded_sound_reaches_the_bed(self):
        import soundfile

        rows = [row("Akhirnya gue rugi.", 0, 4)]
        b = beat(rows, "rugi", object=dict(kind="wallet", state="empty"), foley=True)
        with tempfile.TemporaryDirectory() as tmp:
            creative_render.soundbed(kinetic.cues([b], rows), Path(tmp) / "f.wav")
            wave, rate = soundfile.read(Path(tmp) / "f.wav")
        at = int(rows[0]["times"][-1] * rate)
        self.assertGreater(np.abs(wave[at : at + rate // 2]).max(), 0.3)
        self.assertLess(np.abs(wave[at - rate // 4 : at]).max(), 0.05)


if __name__ == "__main__":
    unittest.main()
