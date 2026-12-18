import json
import os
import sys
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from motion_director import direct, MotionRequired, proof, compile_art
from motion_prop import build


PROP = dict(
    subject="pendulum",
    anchor="Bandul",
    motion="swing",
    body="round",
    material="metallic",
    color="#D09A37",
    attachment="cord-above",
)


class Director(unittest.TestCase):
    def setUp(self):
        tmp = TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.base = Path(tmp.name)
        self.words = [
            dict(word="Bandul,", startSec=2),
            dict(word="bergerak", startSec=3),
        ]
        self.lib = self.base / "plan.motion"
        self.env = patch.dict(os.environ, NYUWANLEX_MOTION_PORT="")
        self.env.start()
        self.addCleanup(self.env.stop)

    def run_clip(self, used=(), **options):
        return direct(
            dict(name="clip", online=False, **options),
            self.words,
            7,
            used,
            self.base,
            self.base,
            self.lib,
        )

    def test_agent_resumes_offline_with_original_geometry(self):
        with self.assertRaises(MotionRequired):
            self.run_clip()
        req = json.loads((self.base / "motion-request.json").read_text())
        path = Path(req["write"])
        art = dict(
            subject="brass weight",
            anchor="bandul",
            groups=[
                dict(
                    keys=[[0, 270, 300, 1, -30], [1, 270, 300, 1, 30]],
                    shapes=[
                        ["#ffeecc", 7, [0, 0, 0, 200]],
                        ["#ffd151", 0, [0, 200, 65, 65]],
                    ],
                )
            ],
        )
        path.write_text(json.dumps(art))
        (event,) = self.run_clip()
        self.assertEqual(event["origin"], "agent")
        self.assertEqual(event["start"], 1.75)
        self.assertTrue((self.base / "motion.png").is_file())
        with self.assertRaises(MotionRequired):
            self.run_clip([event["fingerprint"]])
        self.words[1]["word"] = "jatuh"
        with self.assertRaises(MotionRequired):
            self.run_clip()

    @patch("motion_director.ask")
    def test_retry_then_reuse(self, ask):
        os.environ["NYUWANLEX_MOTION_PORT"] = "1234"
        ask.side_effect = [dict(PROP, anchor="unspoken"), PROP]
        (event,) = self.run_clip()
        self.assertIn("spoken", ask.call_args.args[-1])
        self.assertEqual(event, self.run_clip()[0])
        self.assertEqual(ask.call_count, 2)
        with self.assertRaises(MotionRequired):
            self.run_clip(used=["pendulum"])

    @patch("motion_director.ask")
    def test_no_model_on_protected_or_known_dialogue(self, ask):
        os.environ["NYUWANLEX_MOTION_PORT"] = "1234"
        self.words[0]["word"] = "duka"
        self.assertFalse(self.run_clip())
        self.words[0]["word"] = "kopi"
        self.assertEqual(self.run_clip()[0]["effect"], "brew")
        with self.assertRaises(MotionRequired):
            self.run_clip(original=True)
        ask.assert_not_called()

    def test_invalid_geometry(self):
        for keys in (
            [[0, 270, 450, 1, 0]],
            [[0, 40, 400, 1, 0], [1, 220, 400, 1, 0]],
            [[0, 210, 420, 1, float("nan")]],
        ):
            with self.assertRaises(ValueError):
                proof(
                    compile_art(
                        dict(
                            groups=[
                                dict(keys=keys, shapes=[["#dddddd", 0, [0, 0, 66, 66]]])
                            ]
                        )
                    )
                )

    def test_rising_body_does_not_swing(self):
        group = build(dict(PROP, motion="rise"))[-1]
        self.assertGreater(group["keys"][0][2], group["keys"][-1][2])
        proof(compile_art({"groups": [group]}))
