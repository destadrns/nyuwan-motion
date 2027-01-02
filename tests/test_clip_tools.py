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

    @staticmethod
    def picture(x, y, turn=0.5):
        """A brown hand with a white stick on a dark textured room."""
        import cv2 as cv
        image = np.random.default_rng(1).integers(20, 60, (600, 600, 3)).astype(np.uint8)
        cv.circle(image, (round(x), round(y) + 60), 55, (90, 130, 190), -1)
        for k in range(8):  # marks on the skin, so the hand can be followed
            cv.circle(image, (round(x) - 35 + 10 * k, round(y) + 50 + 13 * (k % 3)), 3, (40, 70, 120), -1)
        cv.fillPoly(image, [np.int32(cv.boxPoints(((x, y), (80, 18), np.rad2deg(turn))))], (235, 235, 240))
        return image

    def test_stick_is_found_with_its_direction(self):
        p = np.tile([300.0, 300.0], (21, 1))
        best = min(smoke_censor.sticks(self.picture(300, 280), p, 150.0))
        self.assertLess(np.hypot(best[1] - 300, best[2] - 280), 12)
        self.assertAlmostEqual(best[3], 0.5, delta=0.15)
        bare = np.full((600, 600, 3), (90, 130, 190), np.uint8)
        self.assertEqual(smoke_censor.sticks(bare, p, 150.0), [])

    def test_only_the_cigarette_is_painted_over(self):
        before = self.picture(300, 280)
        after = smoke_censor.heal(before.copy(), [300, 280, 0.5, 60, 12])  # smaller than the real one on purpose
        self.assertLess(smoke_censor.paper(after).max(), 0.3)
        self.assertTrue((after[345:] == before[345:]).all() and (after[:220] == before[:220]).all())
        self.assertTrue((after[:, :230] == before[:, :230]).all() and (after[:, 370:] == before[:, 370:]).all())

    def test_one_mark_follows_the_moving_hand_and_stops_when_it_leaves(self):
        import cv2 as cv
        shot = [self.picture(200 + 4 * k, 280 + 2 * k) for k in range(20)] + [self.picture(-300, -300)] * 5
        small = [cv.resize(f, None, fx=0.5, fy=0.5, interpolation=cv.INTER_AREA) for f in shot]
        looks = [(smoke_censor.paper(f) * 255).astype(np.uint8) for f in small]
        trail = smoke_censor.track([cv.cvtColor(f, cv.COLOR_BGR2GRAY) for f in small], looks, {5: [110, 145, 0.5, 40, 9]})
        self.assertEqual(sorted(trail), list(range(20)))
        for k in (0, 19):
            self.assertLess(np.hypot(trail[k][0] * 2 - 200 - 4 * k, trail[k][1] * 2 - 280 - 2 * k), 8)

    def test_warm_studio_light_finds_paper_without_matching_light_skin(self):
        warm_paper = np.full((10, 10, 3), (140, 195, 220), np.uint8)
        light_skin = np.full((10, 10, 3), (145, 175, 220), np.uint8)
        med_skin = np.full((10, 10, 3), (90, 130, 190), np.uint8)
        self.assertGreater(smoke_censor.paper(warm_paper).mean(), 0.35)
        self.assertEqual(smoke_censor.paper(light_skin).max(), 0.0)
        self.assertEqual(smoke_censor.paper(med_skin).max(), 0.0)

    def test_dark_vape_mark_tracks_without_white_paper_and_survives_blur(self):
        import cv2 as cv

        def dark_frame(x, y):
            img = np.random.default_rng(2).integers(120, 170, (600, 600, 3)).astype(np.uint8)
            cv.circle(img, (round(x), round(y) + 60), 55, (90, 130, 190), -1)
            for k in range(8):
                cv.circle(img, (round(x) - 35 + 10 * k, round(y) + 50 + 13 * (k % 3)), 3, (40, 70, 120), -1)
            cv.fillPoly(img, [np.int32(cv.boxPoints(((x, y), (80, 18), np.rad2deg(0.5))))], (22, 24, 28))
            return img

        shot = [dark_frame(200 + 4 * k, 280 + 2 * k) for k in range(20)] + [dark_frame(-300, -300)] * 5
        shot[10] = cv.GaussianBlur(shot[10], (31, 31), 9)  # sudden motion blur mid-shot
        small = [cv.resize(f, None, fx=0.5, fy=0.5, interpolation=cv.INTER_AREA) for f in shot]
        looks = [(smoke_censor.paper(f) * 255).astype(np.uint8) for f in small]
        trail = smoke_censor.track([cv.cvtColor(f, cv.COLOR_BGR2GRAY) for f in small], looks, {5: [110, 145, 0.5, 40, 9]})
        self.assertEqual(sorted(trail), list(range(20)))
        self.assertLess(np.hypot(trail[19][0] * 2 - 276, trail[19][1] * 2 - 318), 10)

    def test_hand_anchors_bridge_fast_gap_and_audit_flags_missing_frames(self):
        import cv2 as cv
        shot = [self.picture(200 + 4 * k, 280 + 2 * k) for k in range(20)]
        # Wipe frames 8..13 to featureless black so LK optical flow fails mid-shot
        for f in range(8, 14):
            shot[f] = np.zeros_like(shot[f])
        small = [cv.resize(f, None, fx=0.5, fy=0.5, interpolation=cv.INTER_AREA) for f in shot]
        looks = [(smoke_censor.paper(f) * 255).astype(np.uint8) for f in small]
        anchors = {k: (100 + 2 * k, 170 + k, 0.0, 50.0) for k in range(0, 20, 3)}
        trail = smoke_censor.track([cv.cvtColor(f, cv.COLOR_BGR2GRAY) for f in small], looks, {0: [100, 140, 0.5, 40, 9]}, anchors=anchors)
        self.assertIn(9, trail)
        self.assertIn(12, trail)
        data = dict(fps=30.0, frames=30, cuts=[], kinds=["hand", "mouth"],
                    hands=[[[0, 200, 280, 100, [200, 280, 0.5, 80, 18], 0.0], [15, 260, 310, 100, [260, 310, 0.5, 80, 18], 0.0]],
                           [[5, 500, 400, 120, None, 0.0], [10, 500, 400, 120, None, 0.0]]])
        rep = smoke_censor.audit("missing.mp4", data, {0: [], 1: [], 2: [], 12: [], 13: [], 14: [], 15: []}, hands=[1])
        self.assertEqual(rep["gaps"], [[0.1, 0.37, 1]])
        self.assertEqual(len(rep["suspects"]), 1)
        self.assertEqual(rep["suspects"][0][1], "mouth")


class Kit(unittest.TestCase):
    def test_only_the_clip_that_changed_needs_a_new_preview(self):
        import json
        import tempfile
        with tempfile.TemporaryDirectory() as folder:
            kit = clip_kit.Project.__new__(clip_kit.Project)
            kit.id, kit.dir = "no-such-video", Path(folder)
            kit.work = kit.dir / "render-work"
            kit.cut = kit.work / "cut"
            for name in ("render-work/bundle/index.html", "render-work/cut/a-916.mp4", "render-work/cut/b-916.mp4", "data/captions.json"):
                (kit.dir / name).parent.mkdir(parents=True, exist_ok=True)
                (kit.dir / name).write_text("{}", encoding="utf-8")
            (kit.dir / "Batch.tsx").write_text("".join(
                f'export const Klip{k}: React.FC = () => <A.Base src="{k}"><A.Kartu{k} /></A.Base>;\n' for k in "ab"), encoding="utf-8")
            art = "const warna = 'merah';\nexport const Kartua = () => <i style={{ color: warna }} />;\n/** b */\nexport const Kartub = () => <b>1</b>;\n"
            (kit.dir / "art.tsx").write_text(art, encoding="utf-8")
            self.assertTrue(kit.stale("a"))
            (kit.work / "previews.json").write_text(json.dumps({k: dict(signature=kit.signature(k), notes="") for k in "ab"}), encoding="utf-8")
            self.assertEqual([kit.stale(k) for k in "ab"], [False, False])
            (kit.dir / "art.tsx").write_text(art.replace("<b>1", "<b>2"), encoding="utf-8")
            self.assertEqual([kit.stale(k) for k in "ab"], [False, True])
            (kit.dir / "art.tsx").write_text(art.replace("merah", "biru"), encoding="utf-8")
            self.assertEqual([kit.stale(k) for k in "ab"], [True, False])
            (kit.dir / "art.tsx").write_text(art, encoding="utf-8")
            (kit.cut / "b-916.mp4").write_text("recut", encoding="utf-8")
            self.assertEqual([kit.stale(k) for k in "ab"], [False, True])

    def test_crop_shows_the_one_who_talks_and_obeys_who(self):
        import crop_4k
        # two people for six seconds: the left one talks first, then the right one; a cut at four seconds leaves only the left one
        faces = []
        for i in range(180):
            left, right = (0.5, 0.1) if i < 60 else (0.1, 0.5)
            both = [(400, 300, 200, 250, left), (1300, 300, 200, 250, right)]
            faces.append([] if i % 2 else both[:1] if i >= 120 else both)
        change = [0.0] * 180
        change[120] = 40.0
        shots = crop_4k.plan(change, faces, [[10.0, 16.0]], [])
        self.assertEqual([(a, b) for a, b, _ in shots], [(0, 60), (60, 120), (120, 180)])
        self.assertEqual([x for *_, x in shots], [500, 1400, 500])
        told = crop_4k.plan(change, faces, [[10.0, 16.0]], [[10.0, 0.73], [13.0, 0.26]])
        self.assertEqual([(a, x) for a, _, x in told], [(0, 1400), (90, 500), (120, 500)])
        box = crop_4k.camera(faces, shots)
        self.assertTrue((box[:60] == box[0]).all() and (box[:, 2] <= 1080).all())

    def test_words_behind_the_speaker_do_not_hide_the_face(self):
        clear = np.full((1920, 1080, 3), 200, np.uint8)
        clear[500:850, 400:660] = 120
        face, word = (400, 500, 660, 850), {"text": "130", "box": [460, 190, 915, 590]}
        behind = (clear * 0.3).astype(np.uint8)
        behind[500:850, 400:660] = 120
        front = behind.copy()
        front[500:590, 460:915:2] = 255
        self.assertEqual(clip_kit.in_front([word], behind, clear, face), [])
        self.assertEqual(clip_kit.in_front([word], front, clear, face), [word])

    def test_batch_audit_checks_itself(self):
        import style_router
        style_router._self_check()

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
