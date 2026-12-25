import sys, unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch
import io, json
from PIL import Image
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from story_plan import plan_visuals
from story_motion import ACTIONS, scene, validate_layers
from demo_topics import pinwheel, LINES
from public_images import find_public, fetch


class Topics(unittest.TestCase):
    def setUp(self):
        tmp = TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.base = Path(tmp.name)

    def plan(self, line, used=(), **cfg):
        words = [
            dict(word=w, startSec=0.2 + i * 0.45) for i, w in enumerate(line.split())
        ]
        return plan_visuals(cfg, words, 12, set(used), self.base, self.base)

    def test_auto(self):
        for line, expected in zip(
            LINES,
            [
                "drive",
                "eruption",
                "brew",
                "save",
                "grow",
                "orbit",
                "flight",
                "tide",
                "pages",
                "network",
                "sound",
                "clock",
                "summit",
                "photo",
            ],
        ):
            self.assertEqual(self.plan(line, online=False)[0]["effect"], expected, line)
        self.assertFalse(self.plan("mobil")[0]["jump"])
        self.assertTrue(self.plan("mobil itu meloncat")[0]["jump"])
        self.assertFalse(self.plan("kopi", used=["brew"]))
        self.assertFalse(self.plan("bukan kopi"))
        self.assertFalse(self.plan("korban erupsi meninggal"))

    def test_motion(self):
        frame = np.full((1920, 1080, 3), 87, np.uint8)
        for name in ACTIONS:
            ev = dict(effect=name, layers=pinwheel())
            start = scene(ev, 0.2, frame)
            self.assertEqual(start.shape, frame.shape)
            self.assertFalse(np.array_equal(start, scene(ev, 0.72, frame)), name)
        self.assertTrue((frame == 87).all())

    def test_open_brief(self):
        layers = pinwheel()
        self.assertEqual(
            self.plan("festival", visuals=[dict(at=2, layers=layers)])[0]["effect"],
            "custom",
        )
        layers[0]["keys"] = [[0, 0, 0, 1, 0], [0, 2, 2, 1, 1]]
        with self.assertRaises(ValueError):
            validate_layers(layers)
        with self.assertRaises(ValueError):
            self.plan("x", visuals=[dict(at=1, query="spindle")], online=False)

    def test_no_raw_speech(self):
        with patch("story_plan.find_public", return_value=None) as query:
            self.plan("Rahasia pribadi saya tentang biola")
            self.assertEqual(query.call_args.args[0], "violin")
            query.reset_mock()
            self.plan("biola", online=False)
            query.assert_not_called()

    def test_local(self):
        with patch("story_plan.find_public", return_value=None) as query:
            cfg = dict(
                library=[
                    dict(src="bad.jpg", tags=["coffee"]),
                    dict(src="good.jpg", tags=["coffee"]),
                ],
                visuals=[dict(query="coffee", at=1, action="brew")],
            )
            (self.base / "bad.jpg").write_bytes(b"broken")
            im = Image.new("RGB", (600, 800))
            im.paste("white", (40, 40, 200, 400))
            im.save(self.base / "good.jpg")
            self.assertEqual(self.plan("x", **cfg)[0]["credit"]["origin"], "local")
            query.assert_not_called()
            self.assertEqual(
                self.plan("x", used=[str((self.base / "good.jpg").resolve())], **cfg)[
                    0
                ]["effect"],
                "brew",
            )
            query.assert_called_once()

    def test_online(self):
        hit = dict(
            title="Coffee cup",
            license="cc0",
            mature=False,
            url="https://live.staticflickr.com/123/a.jpg",
        )
        im = Image.new("RGB", (600, 800))
        im.paste("white", (40, 40, 200, 400))
        buf = io.BytesIO()
        im.save(buf, "JPEG")
        with patch(
            "public_images.fetch",
            side_effect=[
                json.dumps(
                    dict(
                        results=[
                            dict(hit, license="by-nc"),
                            dict(hit, title="Car"),
                            hit,
                        ]
                    )
                ),
                buf.getvalue(),
            ],
        ) as get:
            self.assertEqual(find_public("coffee", self.base, set())["license"], "cc0")
            self.assertEqual(get.call_count, 2)
        with patch("public_images.fetch", side_effect=TimeoutError()):
            self.assertEqual(
                self.plan("x", visuals=[dict(query="coffee", at=1, action="brew")])[0][
                    "effect"
                ],
                "brew",
            )
        for uri in [
            "http://upload.wikimedia.org/a.jpg",
            "https://localhost/a",
            "https://upload.wikimedia.org.fake/",
        ]:
            with self.assertRaises(ValueError):
                fetch(uri, 50)

    def test_unknown_topic_drawn_on_failure(self):
        with patch("story_plan.find_public", return_value=None) as fetch_asset:
            brief = dict(at=1, query="paper pinwheel", fallbackLayers=pinwheel())
            event = self.plan("festival desa", visuals=[brief])[0]
            self.assertEqual(event["effect"], "custom")
            fetch_asset.assert_called_once()
            fetch_asset.reset_mock()
            self.assertFalse(
                self.plan(
                    "angklung", library=[dict(src="missing.png", tags=["angklung"])]
                )
            )
            fetch_asset.assert_not_called()

    def test_private_library_and_multiple_beats(self):
        im = Image.new("RGB", (600, 800))
        im.paste("white", (40, 40, 200, 400))
        im.save(self.base / "instrument.png")
        with patch("story_plan.find_public") as fetch_asset:
            event = self.plan(
                "memainkan angklung",
                library=[dict(src="instrument.png", tags=["angklung"])],
            )[0]
            self.assertEqual(event["credit"]["origin"], "local")
            fetch_asset.assert_not_called()
        result = plan_visuals(
            dict(online=False),
            [dict(word="mobil", startSec=4), dict(word="pesawat", startSec=33)],
            60,
            set(),
            self.base,
            self.base,
        )
        self.assertEqual([e["effect"] for e in result], ["drive", "flight"])
        with self.assertRaises(ValueError):
            self.plan(
                "x", visuals=[dict(at=1, action="tide"), dict(at=2, action="save")]
            )

    def test_incidental_titles_never_download(self):
        results = [
            dict(
                title=t,
                license="cc0",
                mature=False,
                url="https://live.staticflickr.com/incidental.jpg",
            )
            for t in (
                "A Cup of Coffee, a Sandwich and You (Explore)",
                "Coffee and tea and film",
                "Postcard: Junction Coffee Counter",
                "Coffee Shop",
            )
        ]
        with patch(
            "public_images.fetch", return_value=json.dumps(dict(results=results))
        ) as req:
            self.assertIsNone(find_public("coffee", self.base, set()))
            self.assertTrue(
                all("incidental.jpg" not in c.args[0] for c in req.call_args_list)
            )
