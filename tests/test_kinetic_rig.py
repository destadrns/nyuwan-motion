import sys
import unittest
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import kinetic_rig as kr
import on_footage


class KineticRigTests(unittest.TestCase):
    def test_all_nine_rig_styles_render_and_protect_behind_matte(self):
        base = np.full((1920, 1080, 3), 26, dtype=np.uint8)
        matte = np.zeros((1920, 1080), dtype=np.uint8)
        matte[450:1100, 420:660] = 255
        for style in kr.RIG_STYLES:
            fr = base.copy()
            beat = {
                "kind": "onfootage",
                "mode": "lapis-judul",
                "behind": style not in ("terowong-kata", "lintas-sorot"),
                "stage": "world" if style in ("terowong-kata", "lintas-sorot") else "overlay",
                "rigStyle": style,
                "start": 0.0,
                "end": 2.0,
                "text": "KECEPATAN BUKAN SOLUSI",
            }
            on_footage.validate(beat)
            ok = kr.paint_rig(fr, beat, 1.15, "#E85A34", matte=matte)
            self.assertTrue(ok, style)
            self.assertGreater(int(np.abs(fr.astype(int) - base.astype(int)).sum()), 1200, style)
            if beat["behind"] and beat["stage"] != "world":
                self.assertTrue(np.array_equal(fr[540:600, 480:600], base[540:600, 480:600]), style)

    def test_split_flap_scramble_settles_exact(self):
        early = kr.scramble_text("100 BULAN", 0.2, step_seed=3)
        final = kr.scramble_text("100 BULAN", 1.0, step_seed=9)
        self.assertNotEqual(early, "100 BULAN")
        self.assertEqual(final, "100 BULAN")
        self.assertEqual(len(early), len("100 BULAN"))

    def test_adaptive_router_matches_dialog_context_deterministically(self):
        self.assertEqual(kr.pick_rig_style("MODAL 3M 100 BULAN"), "papan-balik")
        self.assertEqual(kr.pick_rig_style("TERNYATA RAHASIA TERPECAH"), "belah-bidang")
        self.assertEqual(kr.pick_rig_style("PERTAMA MULAI LALU SEKARANG"), "geser-rel")
        self.assertEqual(kr.pick_rig_style("MODAL DATA BIAYA BISNIS"), "susun-arsip")
        self.assertEqual(kr.pick_rig_style("GAS CEPAT", rate_wps=4.8, is_hook=True), "sorot-pukul")
        self.assertEqual(kr.pick_rig_style("HARUS SEMUA BERHENTI SEKARANG"), "terowong-kata")
        self.assertEqual(kr.pick_rig_style("WAKTU BERSAMA KELUARGA TENANG", rate_wps=2.0), "fokus-lensa")
        self.assertEqual(kr.pick_rig_style("SURAT BUKTI ARSIP LAMA"), "kolase-tangan")
        self.assertEqual(kr.pick_rig_style("KALIMAT PANJANG YANG PERLU DIBACA PENUH OLEH SEMUA PENONTON"), "lintas-sorot")

        with self.assertRaises(ValueError):
            kr.validate_rig({"rigStyle": "unknown-style"})

    def test_zero_card_containers_in_kinetic_rig(self):
        src = Path(kr.__file__).read_text(encoding="utf-8")
        self.assertNotIn("rounded_" + "rectangle", src)

    def test_word_timing_sync_hit_locked_sfx_and_no_duplicate_subtitle(self):
        subs = [
            {"text": "di-repost Rosé, udah?", "times": [2.62, 4.70, 5.14], "end": 5.50},
            {"text": "foto hitam putih", "times": [84.0, 84.8, 85.1], "end": 85.6},
        ]
        wt = kr.align_word_times(["DI-REPOST", "ROSÉ!"], subs, 1.60, 5.50)
        self.assertAlmostEqual(wt[0], 2.62, places=2)
        self.assertAlmostEqual(wt[1], 4.70, places=2)

        beat_rig = {
            "kind": "onfootage", "mode": "lapis-judul", "rigStyle": "hentak-panggung",
            "stage": "overlay", "behind": True, "start": 1.60, "end": 5.50, "text": "DI-REPOST ROSÉ!",
        }
        # on_footage.cues must skip rig beats so SFX never double-fire
        self.assertEqual(on_footage.cues([beat_rig], enabled=True), [])
        # rig_cues fires 'sub' on exact spoken hero onset (4.70s), not generic beat start (1.60s)
        cues = kr.rig_cues([beat_rig], subs=subs, enabled=True)
        subs_hits = [c for c in cues if c["sound"] == "sub"]
        self.assertTrue(subs_hits)
        self.assertAlmostEqual(subs_hits[0]["start"], 4.70, places=2)

        # World stage suppresses duplicate subtitle
        self.assertTrue(kr.replaces_subtitle({**beat_rig, "stage": "world"}, "apa saja"))
        # High token overlap suppresses duplicate subtitle
        beat_ov = {
            "kind": "onfootage", "mode": "lapis-judul", "rigStyle": "fokus-lensa",
            "stage": "overlay", "start": 83.8, "end": 86.0, "text": "foto hitam putih",
        }
        self.assertTrue(kr.replaces_subtitle(beat_ov, "foto hitam putih"))
        # Extra sentence context stays visible
        self.assertFalse(kr.replaces_subtitle(beat_ov, "soalnya kemarin dia sempat kirim foto hitam putih panjang banget"))
        # Explicit replaceCaption: false always wins
        self.assertFalse(kr.replaces_subtitle({**beat_ov, "replaceCaption": False}, "foto hitam putih"))

    def test_swiss_flush_left_axis_and_weight_morph(self):
        _, _, specs, decor = kr.build_choreography("susun-arsip", ["MODAL", "BIAYA", "UNTUNG"], 0.0, 2.0)
        labels = [s for s in specs if s["text"] in ("MODAL", "BIAYA", "UNTUNG")]
        self.assertTrue(all(s.get("align") == "left" for s in labels))
        self.assertEqual(len({s["x"] for s in labels}), 1)
        self.assertIsNotNone(decor)

        _, _, h_specs, _ = kr.build_choreography("hentak-panggung", ["DI-REPOST", "ROSÉ!"], 0.0, 2.0)
        hero = h_specs[-1]
        self.assertEqual(hero.get("weightFrom"), 500)
        self.assertEqual(hero.get("weight"), 800)

    def test_lead_room_offset_and_cohesion_advisory(self):
        left_m = np.zeros((1920, 1080), dtype=np.uint8)
        left_m[300:900, 120:360] = 255
        right_m = np.zeros((1920, 1080), dtype=np.uint8)
        right_m[300:900, 720:960] = 255
        center_m = np.zeros((1920, 1080), dtype=np.uint8)
        center_m[300:900, 420:660] = 255
        self.assertEqual(kr.lead_room_offset(left_m), 140)
        self.assertEqual(kr.lead_room_offset(right_m), -140)
        self.assertEqual(kr.lead_room_offset(center_m), 0)

        import motion_review
        batch = [{
            "name": "c1",
            "direction": {"beats": [
                {"kind": "onfootage", "mode": "lapis-judul", "rigStyle": "hentak-panggung", "start": 0, "end": 2},
                {"kind": "onfootage", "mode": "lapis-judul", "rigStyle": "belah-bidang", "start": 4, "end": 6},
                {"kind": "onfootage", "mode": "lapis-judul", "rigStyle": "susun-arsip", "start": 8, "end": 10},
            ], "story": []},
            "composition": [], "candidates": [], "advisories": [],
        }]
        motion_review._batch_craft_advisories(batch)
        self.assertTrue(any("Rig style cohesion" in a for a in batch[0]["advisories"]))


if __name__ == "__main__":
    unittest.main()
