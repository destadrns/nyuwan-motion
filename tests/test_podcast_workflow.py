import json
import numpy as np
import re
import sys
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/"scripts"))
from motion_review import blockers, review_batch
from podcast_direction import apply_art
from production_v2 import run, MotionRequired


class WorkflowTests(unittest.TestCase):
    def test_offline_models(self):
        import hashlib
        from setup_bins import ensure_model
        with TemporaryDirectory() as temp, patch("pooch.retrieve") as download:
            path = Path(temp)/"test.onnx"
            digest = hashlib.sha256(b"valid").hexdigest()
            for data in (None, b"invalid", b"valid"):
                if data:
                    path.write_bytes(data)
                if data == b"valid":
                    ensure_model(path, "", digest, False, "setup")
                else:
                    with self.assertRaisesRegex(FileNotFoundError, "setup"):
                        ensure_model(path, "", digest, False, "setup")
            download.assert_not_called()

    def test_entry_points_and_mirrors(self):
        workflow = ROOT/"skill/references/podcast-workflow.md"
        entries = [*ROOT.glob("skill/**/SKILL.md"),*ROOT.glob("animations/styles/*/SKILL.md")]
        self.assertTrue(workflow.is_file())
        def body(path):
            return path.read_text(encoding="utf-8-sig")
        for path in entries:
            match = re.search(r"\]\(([^)]+podcast-workflow\.md)\)",body(path))
            self.assertIsNotNone(match,str(path))
            self.assertEqual((path.parent/match[1]).resolve(),workflow)
        for path in ROOT.glob("animations/styles/*/SKILL.md"):
            mirror = ROOT/"skill/animation-skills"/path.parent.name/"SKILL.md"
            self.assertEqual(body(path).replace("../../../skill/references/","../../references/"),body(mirror))
        for path in workflow.parent.glob("*.md"):
            if path!=workflow:
                self.assertIn("podcast-workflow.md",body(path),str(path))

    def test_runtime_defaults_and_overrides(self):
        clip = dict(direction=dict(art=dict(typeStyle="masked",videoJoin="mist"),
                    beats=[dict(kind="headline"),dict(kind="echo",display=False)]),
                    scenes=[dict(effect="video"),dict(effect="video",join="cut")])
        plan = apply_art(clip)
        self.assertTrue(plan["direction"]["beats"][0]["behind"])
        self.assertFalse(plan["direction"]["beats"][1]["display"])
        self.assertEqual([s["join"] for s in plan["scenes"]],["mist","cut"])
        self.assertNotIn("join",clip["scenes"][0])

    def test_five_separate_repetitive_plans_stop_before_encoding(self):
        with TemporaryDirectory() as tmp:
            root = Path(tmp)
            paths = []
            for i in range(5):
                c = dict(name=f"clip-{i}",direction=dict(beats=[
                    dict(kind="ink",start=1,end=2),dict(kind="ink",start=8,end=9)]),
                    scenes=[] if i==1 else [dict(effect="video",style=str(i),start=4,end=6)])
                paths.append(root/f"{i}.json")
                paths[-1].write_text(json.dumps(dict(watermark=None,clips=[c])))
            review = review_batch(paths)
            self.assertTrue(all(r["blockers"] for r in review))
            self.assertIn("same composition",review[-1]["compare"][0]["reasons"])
            with patch("production_v2.render") as render, self.assertRaises(MotionRequired):
                run(paths[0],root/"out",peers=paths[1:])
            render.assert_not_called()
            self.assertTrue((root/"out/revision-required.json").is_file())
            self.assertFalse(list((root/"out").glob("*.mp4")))

    def test_deliberate_reaction_and_no_silent_batch_override(self):
        b = dict(beats=[dict(kind="ink")]*2,quiet=[[4,7]],restraint="Protect the unspoken reaction")
        shape = [dict(kind="ink")]*2
        self.assertFalse(blockers(b,shape,[]))
        # Consistent style with different timing/rhythm is allowed; copy-paste sequence+rhythm is blocked
        self.assertFalse(blockers(b,shape,[dict(clip="other",reasons=["same composition"])]))
        self.assertTrue(blockers(b,shape,[dict(clip="other",reasons=["same composition","same rhythm"])]))

    def test_same_onfootage_mode_different_rhythm_passes(self):
        from story_coverage import coverage
        rows = [dict(text="bawa bendera Indonesia di sini", times=[1.0, 1.4, 1.8, 2.2, 2.6], end=3.0),
                dict(text="lalu penutup cerita selesai juga", times=[34.0, 34.4, 34.8, 35.2, 35.6], end=36.0)]
        clip = dict(scenes=[], direction=dict(
            beats=[dict(kind="onfootage", mode="behind-stack", start=1.0, end=3.0, behind=True, bottom="TES")],
            quiet=[[33.5, 36.0]],
            story=[
                dict(quote="bendera Indonesia", beat=0, choice="Depth-mask", alternative="Plain"),
                dict(quote="penutup cerita", quiet=0, choice="Keep face", alternative="Overlay"),
            ],
        ))
        self.assertEqual(coverage(clip, rows), [])

    def test_no_partial_release_after_matte_fallback(self):
        with TemporaryDirectory() as tmp:
            root = Path(tmp)
            plan = root/"plan.json"
            plan.write_text(json.dumps(dict(watermark=None,clips=[dict(name="one"),dict(name="two")])))
            def fake(clip,base,work,*args):
                work.mkdir()
                (work/"render.mp4").write_bytes(b"test")
                return dict(name=clip["name"],direction=None,composition=[],effects=[],motionCandidates=[],
                            visuals=[],motionStyles=[],matteReview=[dict(start=0,issues=["bad"] if clip["name"]=="two" else [])]), np.zeros((2,1))
            with patch("production_v2.render",side_effect=fake),self.assertRaises(MotionRequired):
                run(plan,root/"out")
            self.assertFalse(list((root/"out").glob("*.mp4")))
            self.assertTrue((root/"out/one/render.mp4").exists())
