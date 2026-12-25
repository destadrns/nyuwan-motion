import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import on_footage


class TornPaperEngineTests(unittest.TestCase):
    def test_cached_paper_tape_brush_and_offline_sticker_fallback(self):
        p1 = on_footage._torn_paper_strip(220, 80, on_footage.CREAM_PAPER, 7, -2)
        p2 = on_footage._torn_paper_strip(220, 80, on_footage.CREAM_PAPER, 7, -2)
        self.assertIs(p1, p2)  # LRU cache hit
        self.assertEqual(p1.mode, "RGBA")

        t1 = on_footage._masking_tape(80, 24, 3, -12)
        self.assertEqual(t1.mode, "RGBA")

        b1 = on_footage._brush_swipe(280, 60, (232, 90, 52), 9, -2)
        self.assertEqual(b1.mode, "RGBA")

        # Offline fallback with empty temp cache must never crash or hit network
        with tempfile.TemporaryDirectory() as td, patch.dict(
            "os.environ", {"NYUWANLEX_ASSETS_DIR": td}
        ), patch("on_footage.http.urlopen") as net:
            on_footage._die_cut_sticker.cache_clear()
            st = on_footage._die_cut_sticker("bolt", 72, 6, 0, online=False)
            net.assert_not_called()
            self.assertEqual(st.mode, "RGBA")
            self.assertGreater(np.asarray(st)[:, :, 3].max(), 200)

    def test_all_six_modes_render_offline_without_cards(self):
        base = np.full((1920, 1080, 3), 26, dtype=np.uint8)
        matte = np.zeros((1920, 1080), dtype=np.uint8)
        matte[390:1100, 420:660] = 255
        beats = [
            dict(mode="lapis-judul", start=0.0, end=2.0, behind=True, pill="Catatan", top="DUA LAPANGAN", bottom="MODAL 3M", mood="kunyit"),
            dict(mode="busur-kompas", start=0.0, end=2.0, nodes=[{"icon": "clock", "label": "Rp100rb/jam"}, {"icon": "bolt", "label": "1,2jt/hari"}, {"icon": "spark", "label": "36jt/bln"}], mood="kunyit"),
            dict(mode="tanda-tunjuk", start=0.0, end=2.0, title="DJ PANDA", sub="3 bulan", mood="pandan"),
            dict(mode="strip-suara", start=0.0, end=2.0, items=[{"icon": "alert", "label": "BEP 100 Bulan"}, {"icon": "flame", "label": "Sewa 5 Thn"}], mood="bara"),
            dict(mode="susun-tipografi", start=0.0, end=2.0, lead="sewa cuma 5 tahun", punch="RUGI WAKTU", mood="bara"),
            dict(mode="bilah-rana", start=0.0, end=1.0, label="KONTRAKTOR", mood="kunyit"),
        ]
        for b in beats:
            on_footage._reset_anchor_cache()
            fr = base.copy()
            on_footage.paint(fr, b, 0.72, "#E2AF34", matte=matte if b.get("behind") else None, online=False)
            self.assertGreater(int(np.abs(fr.astype(int) - base.astype(int)).sum()), 1500, b["mode"])


if __name__ == "__main__":
    unittest.main()
