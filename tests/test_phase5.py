import subprocess as sp
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import asset_catalog
import creative_render
import production_v2


class Phase5Tests(unittest.TestCase):
    def test_shortlist_reuses_cache_before_network_and_dedups_queries(self):
        with tempfile.TemporaryDirectory() as td:
            work = Path(td) / "work"
            work.mkdir()
            cache_items = [
                dict(src="cached.jpg", origin="cache", kind="image", tags=["padel", "court"], license="cc0")
            ]
            with patch("asset_catalog.find_public") as search:
                res = asset_catalog.shortlist(
                    dict(assetQueries=["padel court"], online=True), [], work, cache_items
                )
            self.assertEqual(res[0]["remote"], "cache")
            search.assert_not_called()

            img_path = Path(td) / "hit.jpg"
            Image.new("RGB", (600, 600), (120, 90, 60)).save(img_path)
            fake_hit = dict(
                src=str(img_path),
                sha256="abcdef0123456789abcd",
                url="https://example.org/a.jpg",
                origin="wikimedia",
                license="cc0",
            )
            with patch("asset_catalog.find_public", side_effect=[fake_hit, None]) as search, patch(
                "asset_catalog.cache_asset"
            ) as save_cache:
                asset_catalog.shortlist(
                    dict(assetQueries=["drum kit", "snare drum"], online=True), [], work, []
                )
                # Shared seen set receives sha256/url on the second query
                self.assertIn("abcdef0123456789abcd", search.call_args_list[1].args[2])
                self.assertIn("https://example.org/a.jpg", search.call_args_list[1].args[2])
                # Auto-cache runs by default without needing cacheAssets=true
                save_cache.assert_called_once()

    def test_audio_filter_sidechain_ducking_runs_in_ffmpeg(self):
        plain = production_v2.build_audio_filter([dict(src="a.wav", gain=0.1)])
        self.assertNotIn("sidechaincompress", plain)
        duck = production_v2.build_audio_filter(
            [dict(src="foley.wav", gain=0.16), dict(src="bgm.wav", gain=0.14, duck=True)]
        )
        self.assertIn("asplit=2[vmain][sc0]", duck)
        self.assertIn("sidechaincompress", duck)

        with tempfile.TemporaryDirectory() as td:
            out = Path(td) / "mixed.wav"
            cmd = [
                "ffmpeg", "-y", "-loglevel", "error",
                "-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo:d=1.2",
                "-f", "lavfi", "-i", "sine=f=440:r=48000:d=1.2",
                "-f", "lavfi", "-i", "sine=f=220:r=48000:d=0.7",
                "-f", "lavfi", "-i", "sine=f=180:r=48000:d=1.2",
                "-filter_complex", duck,
                "-map", "[a]", str(out),
            ]
            res = sp.run(cmd, capture_output=True, text=True)
            self.assertEqual(res.returncode, 0, res.stderr)
            self.assertTrue(out.is_file())
            self.assertGreater(out.stat().st_size, 10_000)

    def test_creative_review_handles_inline_plate(self):
        notes = creative_render.review(
            {"beats": [], "art": {"shadow": "#140b09"}},
            {"motionReview": [], "matteReview": []},
            scenes=[{"effect": "plate", "start": 2.0, "end": 5.0, "join": "cut"}],
        )["inspect"]
        self.assertFalse(any("no sound design" in n for n in notes))
        self.assertTrue(any("inspect material" in n for n in notes))
        self.assertTrue(any("hard cut motivation" in n for n in notes))


if __name__ == "__main__":
    unittest.main()
