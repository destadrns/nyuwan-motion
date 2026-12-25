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


if __name__ == "__main__":
    unittest.main()
