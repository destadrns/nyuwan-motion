import json
import sys
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from editorial_motion import editorial
from motion_review import opportunities, review
from production_v2 import events


def scene(style="ink-trail", labels=("Pilih", "Uji", "Revisi")):
    return dict(effect="editorial", style=style, start=1, end=4.5, reason="stages",
                steps=[dict(at=1+i, label=s) for i, s in enumerate(labels)])


class DirectionTests(unittest.TestCase):
    def test_words_and_reviewed_captions(self):
        for text, relation in [
            ("pertama pilih lalu uji", "sequence"),
            ("tadinya jarang sekarang rutin", "contrast"),
            ("karena hujan akhirnya batal", "cause"),
            ("pilih ini atau itu", "branch"),
            ("naik lima persen", "quantity"),
            ("berangkat pagi menuju Solo", "route"),
            ("katanya marah sebenarnya bercanda", "correction"),
            ("tim punya tugas", "roles"),
        ]:
            words = [dict(word=w, startSec=i) for i,w in enumerate(text.split())]
            rows = [dict(text=text, times=list(range(len(words))))]
            a = opportunities(words, [], [], set())
            self.assertEqual(a, opportunities([], rows, [], set()))
            self.assertIn(relation, [x["relation"] for x in a["candidates"]])

    def test_false_positive_and_sensitive(self):
        rows = [dict(text="anak pertama anak kedua", times=[1,2,3,4])]
        self.assertFalse(opportunities([], rows, [], set())["candidates"])
        self.assertTrue(opportunities([dict(word="duka", startSec=1)], [], [], set())["sensitive"])

    def test_follow_all_stages_without_mistaking_family_order(self):
        text = "yang pertama riset kedua uji ketiga revisi"
        rows = [dict(text=text, times=list(range(7)))]
        result = opportunities([], rows, [], set())
        self.assertEqual([x["anchors"] for x in result["candidates"]], [[1,3], [3,5]])
        rows = [dict(text="anak yang pertama anak yang kedua", times=list(range(6)))]
        self.assertFalse(opportunities([], rows, [], set())["candidates"])

    def test_batch_review_preserves_empty_override_and_varies_style(self):
        with TemporaryDirectory() as tmp:
            p = Path(tmp)/"plan.json"
            plan = dict(clips=[dict(name="one", scenes=[scene()]),
                               dict(name="two", scenes=[], captions="rows.json")])
            p.write_text(json.dumps(plan))
            (p.parent/"rows.json").write_text(json.dumps([dict(text="pertama lalu", times=[1,2])]))
            one,two = review(p)
            self.assertTrue(two["faceOnly"])
            self.assertEqual(two["candidates"][0]["styles"][-1], one["styles"][0])
            self.assertEqual(json.loads(p.read_text()), plan)

    def test_motion_and_layout(self):
        signatures = set()
        for style in ["ink-trail","wipe","relay","fork"]:
            e = scene(style, ("Dulu","Kini") if style=="wipe" else ("A","B","C"))
            table = events(dict(scenes=[e]), 150, Path("."))
            self.assertEqual((min(table),max(table)), (30,134))
            start = editorial(e,1.3)
            end = editorial(e,3.9)
            self.assertEqual(start.shape,(1920,1080,3))
            self.assertFalse(np.array_equal(start,end))
            self.assertTrue(np.array_equal(end,editorial(e,4.2)))
            signatures.add(end.tobytes()[::71])
        self.assertEqual(len(signatures),4)

    def test_invalid_editorial_input(self):
        for e in [scene("wipe"),scene("bad"),scene(labels=["A","B"*24]),
                  dict(scene(),end=6),dict(scene(),palette="missing"),
                  dict(scene(),steps=[dict(at=t,label="A") for t in (1,1.1)])]:
            with self.assertRaises(ValueError):
                events(dict(scenes=[e]), 200, Path("."))
