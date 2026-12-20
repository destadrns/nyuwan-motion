import sys
from pathlib import Path
from types import SimpleNamespace
import unittest

import numpy as np

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"scripts"))
from video_matte import check, refine
from photo_editorial import transition


class FakeModel:
    def __init__(self, masks):
        self.masks = iter(masks)
        self.history = []

    def get_inputs(self):
        return [SimpleNamespace(name=str(i)) for i in range(6)]

    def run(self, _, inputs):
        self.history.append(inputs["1"].item())
        return [None,next(self.masks)[None,None],*([inputs["1"]+1]*4)]


class TestMatte(unittest.TestCase):
    def setUp(self):
        self.frame = np.zeros((1920,1080,3),"uint8")
        self.mask = np.zeros((320,180),"f")
        self.mask[50:,50:130] = 1

    def test_cut_and_clearance(self):
        model = FakeModel([self.mask]*3)
        masks,report = check(enumerate([self.frame]*3),{2},model)
        self.assertEqual(model.history,[0,1,0])
        self.assertEqual(report["headroom"],300)
        self.assertFalse(report["issues"])
        full = refine(self.frame,masks[0])
        self.assertEqual(full.shape,(1920,1080))
        self.assertGreater(full[500,540],.99)
        self.assertLess(full[100,540],.01)

    def test_reject_unstable_or_empty(self):
        for mask in (np.zeros_like(self.mask),np.ones_like(self.mask),
                     np.roll(self.mask,20,axis=1),self.mask*np.nan):
            _,report = check(enumerate([self.frame]*2),set(),FakeModel([self.mask,mask]))
            self.assertTrue(report["issues"])

    def test_transition(self):
        self.assertFalse(transition(100,0,1).any())
        self.assertFalse(transition(100,1,0).any())
        self.assertTrue((transition(100,.5,.5)==1).all())
        self.assertTrue((np.diff(transition(100,.15,1),axis=0)<=0).all())
