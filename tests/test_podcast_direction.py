import json
from pathlib import Path
import sys
import tempfile
import unittest

import numpy as np

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"scripts"))
import podcast_direction as pd
from motion_review import review
from podcast_overlay import paint


def row(text):
    words = text.split()
    return dict(text=text, times=[i*.4 for i in range(len(words))], end=len(words)*.4+.8)


class Podcast(unittest.TestCase):
    def test_context_and_batch(self):
        used = set()
        for phrase, kind in [
            ("Kami terbang menuju Bandung tadi", "route"),
            ("Kirain mahal ternyata gratis", "ink"),
            ("Karena akses sulit perlu helikopter", "flight"),
            ("Rencana dua hari berubah menjadi lima hari", "headline"),
            ("Dulu jarang sekarang rajin", "echo"),
        ]:
            rows = [row(phrase)]
            proposal = pd.propose(rows, used)
            brief = pd.automatic({}, proposal, [], used)
            self.assertEqual(brief["beats"][0]["kind"],kind)
            pd.validate(brief,rows,rows[0]["end"],[])
            used.add(kind)
            self.assertIsNone(pd.automatic({}, proposal, [], used))

    def test_protected_or_unrelated_words(self):
        for text in ("heli", "dua hari dua hari", "dua hari lima jam",
                     "akses tanpa helikopter", "duka terbang menuju Bali"):
            self.assertFalse(pd.propose([row(text)]))
        props = pd.propose([row("awalnya sedikit sekarang banyak")])
        for clip in ({"scenes":[]},{"visuals":[]},{"original":True}):
            self.assertIsNone(pd.automatic(clip,props,[],set()))

    def test_reaction_and_anchor(self):
        rows = [row("Yang berat biaya")]
        beat = dict(start=.8,end=1.8,anchor="biaya",kind="echo",reason="Jawaban")
        brief = dict(intent="Biaya",tone="ringan",protect="tawa",beats=[beat])
        pd.validate(brief,rows,2,[])
        with self.assertRaises(ValueError):
            pd.validate(dict(brief, quiet=[[1,2]]),rows,2,[])
        with self.assertRaises(ValueError):
            pd.validate(brief,rows,2,[dict(start=0,end=1)])
        with self.assertRaises(ValueError):
            pd.validate(dict(brief,beats=[dict(beat,anchor="cuaca")]),rows,2,[])

    def test_photo_and_type(self):
        from photo_editorial import paint_photo, paint_type
        rows = [row("Yang berat biaya")]
        beat = dict(start=.8,end=1.8,anchor="biaya",kind="location",label="TEST",
                    reason="Test",photo=dict(src="test.jpg",credit="Photo",focus=[.4,.2]))
        brief = dict(intent="test",tone="test",protect="test",beats=[beat])
        pd.validate(brief,rows,2,[])
        for bad in (dict(credit=""),dict(focus=[0,.5]),dict(focus=[.2])):
            with self.assertRaises(ValueError):
                pd.validate(dict(brief,beats=[dict(beat,photo=dict(beat["photo"],**bad))]),rows,2,[])
        frame = np.zeros((1920,1080,3),dtype="uint8")
        paint_photo(frame,beat,1.4,"#ffaa00",np.full((180,300,3),180,dtype="uint8"))
        self.assertGreater(frame[350].max(),220)
        frame.fill(0)
        paint_type(frame,dict(beat,kind="echo"),1.4,"#ffaa00",True)
        self.assertGreater(frame[960].max(),220)
        self.assertFalse(frame[:650].any())

    def test_flight_entrance(self):
        from photo_editorial import paint_photo
        from unittest.mock import patch
        beat = dict(start=0,end=3,anchor="akses",kind="flight",takeoff=1,reason="Transport",
                    photo=dict(src="test.jpg",credit="Photo",focus=[.4,.2]))
        brief = dict(intent="test",tone="test",protect="test",beats=[beat])
        rows = [row("akses perlu helikopter")]
        pd.validate(brief,rows,3,[])
        with self.assertRaises(ValueError):
            pd.validate(dict(brief,beats=[dict(beat,takeoff=2.9)]),rows,3,[])
        src = np.full((180,300,3),120,dtype="uint8")
        frame = np.zeros((1920,1080,3),dtype="uint8")
        with patch("photo_editorial.air_taxi") as taxi:
            paint_photo(frame,beat,.75,"#ffaa00",src)
            taxi.assert_not_called()
        paint_photo(frame,beat,2,"#ffaa00",src)
        self.assertGreater(frame[:500].max(),220)
        self.assertFalse(frame[850:].any())

    def test_repetition_across_files(self):
        history = []
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp)/"demo.json"
            for name in ["jam","galon"]:
                clip = dict(name=name, captions=[row("ini contoh")],
                            scenes=[dict(effect="video",style=name,start=.4,end=1)])
                path.write_text(json.dumps(dict(clips=[clip])))
                result = review(path, set(), history)[0]
            self.assertIn("same composition", result["compare"][0]["reasons"])

    def test_ink_and_flight_are_local(self):
        for kind in pd.KINDS:
            beat = dict(kind=kind,anchor="akses",start=1,end=3)
            img = np.full((1920,1080,3),120,dtype=np.uint8)
            paint(img,beat,.9,"#ffab21",caption="karena akses")
            self.assertTrue(np.all(img==120))
            paint(img,beat,2,"#ffab21",caption="karena akses")
            self.assertFalse(np.all(img==120))
            self.assertTrue(np.all(img[650:1030]==120))
