import sys, unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch
import numpy as np
import cv2 as cv

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import asset_catalog as catalog
import visual_audit as audit
from scene_examples.studies import paint, PAINTERS


class AssetTests(unittest.TestCase):
    def test_inventory_excludes_private_material(self):
        with TemporaryDirectory() as d:
            root = Path(d)
            for file in [
                "media/user.mp4",
                "assets/watermark.png",
                "props/book.svg",
                "models/body.glb",
            ]:
                p = root / "public" / file
                p.parent.mkdir(parents=True, exist_ok=True)
                p.touch()
            rows = list(catalog.inventory(root))
            self.assertEqual(
                {r["kind"] for r in rows}, {"study", "surround", "vector", "model"}
            )
            self.assertIn(
                "public/props/book.svg",
                [r.get("src") for r in catalog.rank(rows, "skripsi")],
            )
            self.assertIn(
                "binding", [r.get("name") for r in catalog.rank(rows, "skripsi")]
            )

    @patch("asset_catalog.find_public", return_value=None)
    def test_search(self, search):
        with TemporaryDirectory() as d:
            rows = [dict(text="Rahasia dokter pasta buku bandara")]
            catalog.shortlist(dict(online=False), rows, Path(d), [])
            search.assert_not_called()
            custom = catalog.shortlist(
                dict(assetQueries=["loom"], online=False), [], Path(d), []
            )
            self.assertEqual(custom[0]["query"], "loom")
            search.assert_not_called()
            clip = dict(scenes=[dict(assetQuery="wind turbine")])
            catalog.shortlist(clip, rows, Path(d), [])
            self.assertEqual(search.call_count, 3)
            self.assertEqual(search.call_args_list[0].args[0], "wind turbine")
            for call in search.call_args_list:
                self.assertNotIn("rahasia", call.args[0])
            with self.assertRaises(ValueError):
                catalog.shortlist(
                    dict(scenes=[dict(assetQuery="https://private")]), rows, Path(d), []
                )

    def test_preserve_old_and_custom(self):
        self.assertTrue(
            {"dial", "aperture", "fork", "mutual", "terminal"} <= PAINTERS.keys()
        )
        paint(dict(name="mutual", left="Jirayut", right="dr. Tirta"))
        paint(dict(name="terminal", sign="TIRTA"))
        with self.assertRaises(ValueError):
            paint(dict(name="terminal", sign="M" * 18))

    def test_flat_panel_and_repeat(self):
        frame = np.zeros((160, 90, 3), np.uint8)
        cv.rectangle(frame, (17, 30), (73, 105), (240, 240, 240), -1)
        metrics = audit.features([frame] * 7)
        batch = [
            dict(
                name=n,
                blockers=[],
                insertReview=[dict(at=1, reason="", metrics=metrics)],
            )
            for n in ["a", "b"]
        ]
        audit.enforce(batch)
        self.assertTrue(batch[0]["blockers"])
        self.assertTrue(any("Repeated" in b for b in batch[1]["blockers"]))
        batch[0]["insertReview"][0][
            "reason"
        ] = "Camera holds an actual sign for reading"
        batch[0]["blockers"] = []
        audit.enforce(batch[:1])
        self.assertFalse(batch[0]["blockers"])
        self.assertTrue(batch[0]["insertReview"][0]["findings"])
