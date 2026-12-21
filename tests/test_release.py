import json
import sys
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from types import SimpleNamespace
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import media_prep
import publish
from rank_moments import rank


class ReleaseTests(unittest.TestCase):
    def test_late_answer_after_detour(self):
        row = dict(sourceOffset=100, sourceHook=101, sourcePayoffEnd=142,
                   mp4Hook=1, mp4PayoffEnd=7, hook="Kenapa?", payoff="Banjir.",
                   observedEnding="Air masuk rumah.", watchedWithAudio=True,
                   resolved=True, cuts=[[0, 5], [40, 43]])
        publish.validate(row, 8, row["cuts"])
        for change in [dict(resolved=False), dict(watchedWithAudio=False),
                       dict(sourcePayoffEnd=144), dict(mp4PayoffEnd=4),
                       dict(observedEnding=""), dict(mp4PayoffEnd=8.1)]:
            with self.assertRaises(ValueError):
                publish.validate(dict(row, **change), 8, row["cuts"])

    def test_preview_and_changed_master_block_release(self):
        with TemporaryDirectory() as tmp, patch.object(publish, "ROOT", Path(tmp).resolve()):
            run = publish.ROOT / "projects/video/render-work/run"
            run.mkdir(parents=True)
            master = run / "sample.mp4"
            master.write_bytes(b"initial")
            review = run / "review.json"
            review.write_text(json.dumps(dict(preview=True)))
            with self.assertRaisesRegex(ValueError, "Preview"):
                publish.prepare_review(run)
            review.unlink()
            publish.prepare_review(run)
            master.write_bytes(b"replacement")
            with self.assertRaisesRegex(ValueError, "changed"):
                publish.publish(run)
            self.assertFalse((publish.ROOT / "output").exists())

    def test_cleanup_is_scoped(self):
        with TemporaryDirectory() as tmp, patch.object(media_prep, "ROOT", Path(tmp).resolve()):
            for slug in ("first", "other"):
                folder = media_prep.ROOT / "raw" / slug
                folder.mkdir(parents=True)
                (folder / "part.m4a").touch()
            media_prep.cmd_cleanup(SimpleNamespace(video_slug="first", raw=True, all_raw=False))
            self.assertTrue((folder / "part.m4a").exists())
            self.assertFalse((media_prep.ROOT / "raw/first/part.m4a").exists())
            with self.assertRaises(ValueError):
                media_prep.check_work_path(media_prep.ROOT / "output/bypass")

    def test_strongest_distinct_resolved_stories_only(self):
        scores = dict(hook=3, payoff=3, surprise=3, reaction=2, share=3)
        best = dict(story="banjir", start=0, end=60, hookAt=1, payoffEnd=57,
                    hook="kenapa?", payoff="banjir", whyShare="peringatan warga",
                    contextChecked=True, resolved=True, scores=scores)
        result = rank([dict(best, scores=dict(scores, reaction=1)), best,
                       dict(best, story="b", resolved=False), dict(best, story="c"),
                       dict(best, story="d", scores=dict(scores, payoff=1))], 3)
        self.assertEqual(result["selected"], [dict(best, points=29)])
        self.assertEqual(result["shortfall"], 2)
        self.assertEqual(len(result["rejected"]), 4)
