import sys
import unittest
from pathlib import Path
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from production_v2 import insert_index, motion_check, events
from illustrated_motion import ILLUSTRATIONS, illustrate
from story_plan import plan_visuals
from story_motion import pose_at, translation_only
from motion_prop import build


class Illustrated(unittest.TestCase):
    def test_velocity_and_hold(self):
        keys = np.array([[0,0,50,1,0],[.3,30,20,1,0],[.8,80,50,1,0],[1,80,50,1,0]],float)
        left, mid, right = [pose_at(keys,t) for t in (.29999,.3,.30001)]
        self.assertAlmostEqual((right[0]-left[0])/.00002,100,places=2)
        self.assertGreaterEqual(min(left[1],right[1]),mid[1])
        np.testing.assert_allclose(pose_at(keys,.9), keys[-1,1:])
        self.assertEqual(pose_at(keys,.15,True)[0],15)

    def test_slide_review(self):
        slide = dict(keys=[[0,10,20,1,0],[1,210,20,1,0]])
        self.assertTrue(translation_only([slide,slide]))
        arc = dict(keys=[slide["keys"][0],[.5,110,110,1,0],slide["keys"][1]])
        self.assertFalse(translation_only([arc]))
        self.assertFalse(translation_only([slide,dict(keys=[[0,0,0,1,0],[1,20,0,1,0]])]))

    def test_ball_contacts(self):
        keys = build(dict(motion="bounce",body="round",attachment="none",
                          color="#FFE122",material="matte"))[-1]["keys"]
        heights = [550-key[2] for key in keys]
        self.assertGreaterEqual(min(heights),0)
        self.assertEqual([heights[i] for i in (12,24,30,32)],[0]*4)
        self.assertGreater(heights[18],heights[27])

    def test_illustrations(self):
        for key in ILLUSTRATIONS:
            with self.subTest(key=key):
                frames = [illustrate(key, t) for t in (0, .42, 1)]
                for frame in frames:
                    self.assertEqual(frame.shape, (1920, 1080, 3))
                for a,b in zip(frames, frames[1:]):
                    self.assertFalse(np.array_equal(a,b))

    def test_select(self):
        for text, action in [
            ("CoC aku diundang apa ini penipuan", "coc-invite"),
            ("Maxwell CoC temanku juga diundang ikut lomba", "coc-pair"),
            ("bangsal jaga jam tiga sore sampai jam tujuh pagi", "koas-15-07"),
            ("andai bukan manusia mau jadi apa", "wild-question"),
            ("sawit tumbuh tumbuh tumbuh", "oil-palm"),
            ("belalang sembah kabur nempel di mobilnya", "mantis-ride"),
            ("ilmu jembatan bagi dosen-dosen", "knowledge-crossing"),
            ("spesialis s2 dulu phd kerja dulu ngonten", "study-studio")
        ]:
            with self.subTest(text=text):
                words = [dict(word=w,startSec=i*.25) for i,w in enumerate(text.split())]
                args = words, 12, set(), Path("."), Path(".")
                result = plan_visuals(dict(online=False), *args)
                self.assertEqual(result[0]["effect"],action)
                self.assertEqual(plan_visuals(dict(visuals=[]), *args),[])
                words.append(dict(word="duka",startSec=9))
                self.assertEqual(plan_visuals({}, *args),[])

    def test_endpoints(self):
        for size in (88, 180):
            indices = [insert_index(dict(style="ink"), i, size, 144) for i in range(size)]
            self.assertEqual(indices, sorted(indices))
            self.assertEqual((indices[0], indices[-1]), (0,143))
        self.assertEqual(insert_index({}, 87, 88, 144), 87)
        self.assertEqual(insert_index(dict(style="film",playback="trim"), 87, 88, 144),87)
        with self.assertRaises(ValueError):
            events(dict(scenes=[dict(start=0,end=1,effect="video",playback="bad")]),60,Path("."))

    def test_motion_review(self):
        cells = np.zeros((7,320,180,3),dtype=np.uint8)
        cells[:,220:] = np.arange(7)[:,None,None,None]*35
        self.assertTrue(motion_check(range(7),cells)["inspectHold"])
        cells[-1] = 255
        self.assertTrue(motion_check(range(7),cells)["inspectEnding"])
