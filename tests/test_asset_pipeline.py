import base64
import io
import json
import os
import subprocess
import sys
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

import cv2 as cv
import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import asset_catalog as catalog
import image_providers
import plate_motion
import public_images


def _jpeg_bytes(w=640, h=800):
    im = Image.new("RGB", (w, h), (35, 42, 58))
    im.paste((220, 185, 110), (80, 120, w - 80, h - 160))
    buf = io.BytesIO()
    im.save(buf, "JPEG")
    return buf.getvalue()


class AssetPipelineTests(unittest.TestCase):
    def setUp(self):
        self.tmp = TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.base = Path(self.tmp.name)

    def test_multi_provider_fallback_wikimedia_pexels_pixabay(self):
        img_bytes = _jpeg_bytes()
        wm_resp = json.dumps({
            "query": {
                "pages": {
                    "1": {
                        "title": "File:Drum kit noncommercial.jpg",
                        "imageinfo": [{"mime": "image/jpeg", "thumburl": "https://upload.wikimedia.org/a_nc.jpg", "extmetadata": {"LicenseShortName": {"value": "CC BY-NC 4.0"}}}],
                    },
                    "2": {
                        "title": "File:Drum kit stage.jpg",
                        "imageinfo": [{"mime": "image/jpeg", "thumburl": "https://upload.wikimedia.org/drum.jpg", "descriptionurl": "https://commons.wikimedia.org/wiki/File:Drum_kit_stage.jpg", "extmetadata": {"LicenseShortName": {"value": "CC BY-SA 4.0"}, "Artist": {"value": "<a>Jane</a>"}}}],
                    },
                }
            }
        })
        with patch("public_images.fetch", side_effect=[json.dumps({"results": []}), wm_resp, img_bytes]):
            asset = public_images.find_public("drum kit", self.base / "wm", set())
        self.assertIsNotNone(asset)
        self.assertEqual(asset["origin"], "wikimedia")
        self.assertEqual(asset["creator"], "Jane")
        self.assertEqual(asset["license"], "CC BY-SA 4.0")

        pexels_resp = json.dumps({
            "photos": [{"src": {"large2x": "https://images.pexels.com/photos/1/boxing.jpg"}, "url": "https://pexels.com/1", "photographer": "Alex", "alt": "Boxing glove"}]
        })
        with patch.dict(os.environ, {"PEXELS_API_KEY": "dummy-key"}, clear=False):
            with patch("public_images.fetch", side_effect=[json.dumps({"results": []}), json.dumps({"query": {}}), pexels_resp, img_bytes]):
                asset = public_images.find_public("boxing glove", self.base / "px", set())
        self.assertIsNotNone(asset)
        self.assertEqual(asset["origin"], "pexels")
        self.assertEqual(asset["creator"], "Alex")

        pixabay_resp = json.dumps({
            "hits": [{"largeImageURL": "https://cdn.pixabay.com/photo/garage.jpg", "pageURL": "https://pixabay.com/1", "user": "Sam", "tags": "garage gym"}]
        })
        with patch.dict(os.environ, {"PEXELS_API_KEY": "", "PIXABAY_API_KEY": "dummy-pix"}, clear=False):
            with patch("public_images.fetch", side_effect=[json.dumps({"results": []}), json.dumps({"query": {}}), pixabay_resp, img_bytes]):
                asset = public_images.find_public("garage", self.base / "pb", set())
        self.assertIsNotNone(asset)
        self.assertEqual(asset["origin"], "pixabay")
        self.assertEqual(asset["creator"], "Sam")

    def test_global_cache_indexed_and_sidecar_loaded(self):
        cache_dir = self.base / "cache"
        src = self.base / "plate.jpg"
        src.write_bytes(_jpeg_bytes())
        with patch.dict(os.environ, {"NYUWANLEX_ASSETS_DIR": str(cache_dir)}, clear=False):
            saved = catalog.cache_asset(
                {"src": str(src), "sha256": "abc123def45678901234", "origin": "wikimedia", "license": "CC0", "title": "Vintage boxing ring"},
                "boxing ring",
            )
            self.assertTrue(saved.is_file())
            rows = list(catalog.inventory())
        hits = [r for r in rows if r.get("origin") == "cache"]
        self.assertEqual(len(hits), 1)
        self.assertEqual(hits[0]["license"], "CC0")
        self.assertIn("boxing", hits[0]["tags"])

    def test_generation_policy_and_secret_redaction(self):
        work = self.base / "work"
        work.mkdir()
        with patch.dict(os.environ, {"OPENAI_API_KEY": "sk-secret-value", "FAL_KEY": "", "COMFYUI_URL": ""}, clear=False):
            catalog.shortlist({"online": False, "imageProvider": "none", "maxGeneratedPerBatch": 0}, [], work, [])
            data = json.loads((work / "asset-review.json").read_text(encoding="utf8"))
            self.assertFalse(data["generationPolicy"]["allowGenerated"])
            self.assertNotIn("sk-secret-value", json.dumps(data))
            self.assertTrue(data["generationPolicy"]["configuredEnv"]["openai"])

            pol_fal = catalog.generation_policy({"imageProvider": "fal", "maxGeneratedPerBatch": 2})
            self.assertFalse(pol_fal["allowGenerated"])
            self.assertIn("FAL_KEY", pol_fal["note"])

            pol_oa = catalog.generation_policy({"imageProvider": "openai", "maxGeneratedPerBatch": 3})
            self.assertTrue(pol_oa["allowGenerated"])
            self.assertEqual(pol_oa["maxGeneratedPerBatch"], 3)

        with self.assertRaises(ValueError):
            catalog.generation_policy({"imageProvider": "unknown"})

    def test_image_provider_adapters_mocked_and_budgeted(self):
        img_bytes = _jpeg_bytes(480, 640)
        b64 = base64.b64encode(img_bytes).decode("ascii")
        # OpenAI adapter
        with patch.dict(os.environ, {"OPENAI_API_KEY": "sk-dummy"}, clear=False):
            with patch("image_providers._http_json", return_value={"data": [{"b64_json": b64}]}):
                res = image_providers.generate_image("editorial road", self.base / "oa.jpg", provider="openai", budget=2, used_count=0)
        self.assertEqual(res["origin"], "openai")
        self.assertTrue(Path(res["src"]).is_file())
        # Budget enforcement blocks over-limit call
        with patch.dict(os.environ, {"OPENAI_API_KEY": "sk-dummy"}, clear=False):
            with self.assertRaises(RuntimeError):
                image_providers.generate_image("x", self.base / "oa2.jpg", provider="openai", budget=2, used_count=2)
        # fal.ai adapter
        with patch.dict(os.environ, {"FAL_KEY": "fal-dummy"}, clear=False):
            with patch("image_providers._http_json", return_value={"images": [{"url": "https://fal.media/out.jpg"}]}), \
                 patch("image_providers._http_bytes", return_value=img_bytes):
                res = image_providers.generate_image("forest mist", self.base / "fal.jpg", provider="fal", budget=1)
        self.assertEqual(res["origin"], "fal")
        self.assertTrue(Path(res["src"]).is_file())
        # ComfyUI local adapter
        with patch.dict(os.environ, {"COMFYUI_URL": "http://127.0.0.1:8188"}, clear=False):
            with patch("image_providers._http_json", side_effect=[
                {"prompt_id": "job-1"},
                {"job-1": {"outputs": {"9": {"images": [{"filename": "a.png", "subfolder": "", "type": "output"}]}}}},
            ]), patch("image_providers._http_bytes", return_value=img_bytes):
                res = image_providers.generate_image("dark room", self.base / "cf.png", provider="comfyui", budget=1)
        self.assertEqual(res["origin"], "comfyui")
        self.assertTrue(Path(res["src"]).is_file())
        # None policy always blocks
        with self.assertRaises(RuntimeError):
            image_providers.generate_image("x", self.base / "none.jpg", provider="none")

    def test_plate_motion_renders_bt709_all_presets(self):
        # Landscape source proves cover_resize works cleanly without aspect distortion.
        rng = np.random.default_rng(7)
        base = np.zeros((720, 1280, 3), np.uint8)
        base[:] = (28, 34, 48)
        cv.rectangle(base, (360, 120), (920, 620), (95, 115, 150), -1)
        base = cv.add(base, rng.integers(0, 18, base.shape, dtype=np.uint8))
        after = np.clip(base.astype(np.int16) + 48, 0, 255).astype(np.uint8)
        cv.rectangle(after, (480, 80), (780, 360), (140, 210, 255), -1)
        p1, p2 = self.base / "p1.png", self.base / "p2.png"
        cv.imwrite(str(p1), base)
        cv.imwrite(str(p2), after)

        for preset, kw in [
            ("dolly", {}),
            ("beam-reveal", {"plate_after": p2, "surge": True}),
            ("impact-beats", {"beats": [0.35], "caption": "TES"}),
        ]:
            out = self.base / f"{preset}.mp4"
            plate_motion.render_plate(p1, out, preset=preset, duration=0.8, **kw)
            info = json.loads(subprocess.check_output([
                "ffprobe", "-v", "error", "-select_streams", "v:0",
                "-show_entries", "stream=width,height,r_frame_rate,color_primaries,color_transfer,color_space",
                "-of", "json", str(out),
            ]))["streams"][0]
            self.assertEqual((info["width"], info["height"], info["r_frame_rate"]), (1080, 1920, "30/1"))
            self.assertEqual(
                (info["color_primaries"], info["color_transfer"], info["color_space"]),
                ("bt709", "bt709", "bt709"),
            )
            cap = cv.VideoCapture(str(out))
            _, f0 = cap.read()
            cap.set(cv.CAP_PROP_POS_FRAMES, 12)
            _, f1 = cap.read()
            cap.release()
            self.assertGreater(float(np.abs(f1.astype(np.float32) - f0.astype(np.float32)).mean()), 4.0)


if __name__ == "__main__":
    unittest.main()
