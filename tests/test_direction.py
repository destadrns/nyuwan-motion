"""Run from repo root with python -m unittest discover -s tests."""
import io
import json
import re
import tempfile
import unittest
from contextlib import redirect_stdout
from pathlib import Path
from unittest.mock import patch

from scripts import asset_picker as picker
from scripts import verify_sync as audit


class Direction(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)

    def project(self, name, **changes):
        path = self.root / name / "project.json"
        path.parent.mkdir(exist_ok=True)
        data = dict(durationSec=60, theme="swiss-amber", captionStyle="calm-clean",
                    captions=[{"words": [{"word": "kopi", "startSec": t, "endSec": t+.2}
                                         for t in range(60)]}])
        path.write_text(json.dumps({**data, **changes}), encoding="utf8")
        return path

    def batch(self, paths, **options):
        with redirect_stdout(io.StringIO()):
            return audit.audit_batch(paths, **options)

    def test_borderless_timeline(self):
        source = Path("src/components/AssetLibrary.tsx").read_text(encoding="utf8")
        timeline = source.split("export const TimelineJourneyScene", 1)[1].split("</SceneTransition>", 1)[0]
        self.assertNotIn("background: mood.cardBg", timeline)
        self.assertNotIn("timeline-journey", audit.BANNED_CARD_OVERLAYS)

    def test_check_caption_override(self):
        path = self.project("legacy", captionStyle="bold-pop")
        warnings, _ = audit.audit_single(path, verbose=False)
        self.assertTrue(any("DM Sans 550" in warning for warning in warnings))

    def test_scene_coverage(self):
        src = Path("src/compositions/TalkingHead.tsx").read_text(encoding="utf8")
        stages = src.split("const FULL_STAGE_OVERLAYS =")[1].split("([", 1)[1].split("]);")[0]
        self.assertEqual(set(re.findall(r"'([a-z-]+)'", stages)), audit.FULL_STAGE)
        for _, engines, _ in picker.VISUAL_WORLDS:
            self.assertFalse(set(engines) & (audit.BANNED_CARD_OVERLAYS | audit.CONTEXT_UI))

    def test_brand_and_silence(self):
        paths = [self.project(str(i)) for i in range(5)]
        self.assertEqual(self.batch(paths), [])
        b = self.project("b", theme="noir-crimson")
        self.assertIn("theme differs", str(self.batch([paths[0], b])))
        self.assertEqual(self.batch([paths[0], b], varied_brand=True), [])

    def test_repetition_and_history(self):
        beats = [dict(type="kinetic-word-flash", startSec=i, endSec=i+4) for i in (4,25,49)]
        a, b, c = [self.project(n, overlays=beats) for n in "abc"]
        warnings = str(self.batch([a,b,c]))
        self.assertIn("Repeated edit", warnings)
        self.assertIn("Uniform pacing", warnings)
        self.assertIn("Matches history", str(self.batch([a], history=[b])))
        self.assertEqual(self.batch([a,self.project("live")]), [])

    def test_context_and_cues(self):
        def check(kind, **kwargs):
            beat = dict(type=kind, startSec=15, endSec=18, **kwargs)
            return str(self.batch([self.project("a", overlays=[beat])]))
        for kind in audit.BANNED_CARD_OVERLAYS:
            self.assertIn("banned", check(kind))
        self.assertIn("contextReason", check("living-chat-convo"))
        self.assertEqual(check("living-chat-convo", contextReason="pesan yang dibacakan"), "[]")
        self.assertIn("cueSec", check("scene-cafe-order", cueSec=16))
        self.assertIn("silence", check("scene-cafe-order", cueSec=1.6))
        self.assertEqual(check("scene-cafe-order", cueSec=1), "[]")

    def test_missing_visual_routes(self):
        folder = self.root / "public/assets/lottie"
        folder.mkdir(parents=True)
        (folder / "cup.json").touch()
        entry = dict(id="cup", tags=["kopi"], src="assets/lottie/cup.json", source="test")
        (folder / "catalog.json").write_text(json.dumps([entry]))
        for intent, step in [("action", "create_original_scene"),
                             ("illustration", "search_licensed_assets_then_create"),
                             ("evidence", "search_verified_source_or_keep_speaker")]:
            out = io.StringIO()
            args = ["picker", "--topic", "koper tersangkut", "--intent", intent]
            with patch.object(picker, "ROOT", self.root), patch("sys.argv", args), redirect_stdout(out):
                picker.main()
            data = json.loads(out.getvalue())
            self.assertEqual(data["nextStep"], step)
            self.assertEqual(data["recommendedLotties"], [])
            for command in data["onDemandFetchHints"].values():
                self.assertNotIn("--download-first", command)
                self.assertEqual(command[-1], "koper tersangkut")

    def test_local_catalog(self):
        project = self.project("a")
        folder = self.root / "projects" / "custom"
        folder.mkdir(parents=True)
        media = self.root / "public" / "media"
        media.mkdir(parents=True)
        (media / "van.mp4").touch()
        entry = dict(action="Van", license="Original", tags=["van"])
        sources = ["media/van.mp4", "media/missing.mp4", "media/../../a/project.json"]
        (folder / "motion.json").write_text(json.dumps([dict(entry, clipSrc=s) for s in sources]))
        out = io.StringIO()
        args = ["picker", "--topic", "van ngantuk", "--exclude-from", str(project)]
        with patch.object(picker, "ROOT", self.root), patch("sys.argv", args), redirect_stdout(out):
            picker.main()
        data = json.loads(out.getvalue())
        self.assertEqual(data["nextStep"], "review_candidates")
        self.assertEqual([e["clipSrc"] for e in data["localScenes"]], ["media/van.mp4"])
        self.assertEqual(data["recommendedThemes"], ["swiss-amber"])
        self.assertIn("scene-sleepy-cup", data["recommendedVisualWorlds"][0]["engines"])
