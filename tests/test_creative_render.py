import sys
import unittest
import tempfile
from pathlib import Path

import numpy as np
import soundfile

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"scripts"))
import creative_render as cr
import podcast_direction as pd


class TestDirection(unittest.TestCase):
    def test_video_insert_audit(self):
        scene = dict(effect="video",start=3,end=5,join="cut")
        report = dict(motionReview=[],matteReview=[])
        self.assertEqual(len(cr.review(None,report,[scene])["inspect"]),3)
        scene.update(craft="hinges",cutReason="speech pause",
                     cues=[dict(at=.3,length=.4,sound="click")])
        review = cr.review(None,report,[scene])
        self.assertEqual(review["inspect"],[])
        self.assertAlmostEqual(review["foley"][0]["start"],3.3)
        for cue in (dict(at=-.1,length=.3,sound="tap"),
                    dict(at=1.99,length=.4,sound="motor"),dict(at=.1,length=.3,sound="bad")):
            with self.assertRaises(ValueError):
                cr.insert_cues([dict(scene,cues=[cue])])

    def test_video_join(self):
        a = np.zeros((1920,1080,3),np.uint8)
        b = np.full_like(a,200)
        for mode in ("blur","mist"):
            self.assertFalse(cr.join_shot(a,b,mode,0,2).any())
            self.assertFalse(cr.join_shot(a,b,mode,2,0).any())
            self.assertTrue(np.array_equal(cr.join_shot(a,b,mode,1,1),b))
        self.assertIs(cr.join_shot(a,b,"cut",0,1),b)

    def test_partial_sequence(self):
        seq = [dict(kind=k, at=i/5,span=.1) for i,k in enumerate(("headline","echo","ink","location"))]
        self.assertIn("shared sequence",pd.repetition(seq,seq[1:]))
        self.assertFalse(pd.repetition(seq,seq[1:3]))

    def test_sound_timing(self):
        with tempfile.TemporaryDirectory() as d:
            path = Path(d)/"mix.wav"
            self.assertIsNone(cr.soundbed([],path))
            beat = dict(start=.1,end=1.5,takeoff=.6,sound="rotor")
            cr.soundbed([beat],path)
            samples,hz = soundfile.read(path)
            self.assertFalse(samples[:round(.6*hz)].any())
            self.assertGreater(np.abs(samples).max(),.01)
            self.assertLess(np.abs(samples).max(),1)
            self.assertEqual(len(samples),round(1.5*hz))

    def test_mist_and_grade(self):
        self.assertFalse(cr.drift(240,0,3).any())
        self.assertEqual(cr.drift(240,1,1),1)
        self.assertFalse(cr.drift(240,3,0).any())
        f = np.full((240,1080,3),64,"uint8")
        cr.grade(f,dict(shadow="#112244"))
        self.assertGreater(f[0,0,0],f[0,0,2])
        cr.mist(f,.5,1.35)
        self.assertGreater(f.std(),5)

    def test_art_contract(self):
        b = dict(kind="echo",start=0,end=1,anchor="ya",reason="response")
        rows = [dict(text="ya",times=[0],end=1)]
        brief = dict(intent="test",tone="test",protect="test",beats=[b])
        pd.validate(brief,rows,1,[])
        for props in (dict(sound="rotor"),dict(sound="unknown"),dict(camera="approach"),
                      dict(transition="mist"),dict(holdEnd=True)):
            with self.assertRaises(ValueError):
                pd.validate(dict(brief,beats=[dict(b,**props)]),rows,1,[])
        with self.assertRaises(ValueError):
            pd.validate(dict(brief,art={}),rows,1,[])
