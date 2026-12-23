import unittest
from unittest.mock import Mock

import numpy as np

from scripts import screen_share as screen


class ScreenShare(unittest.TestCase):
    def setUp(self):
        self.frame = np.zeros((360, 640, 3), np.uint8)
        self.frame[:, :180] = 100
        self.frame[100:260, 180:] = 200
        self.poses = np.tile([.5, .5, 1.], (15, 1))
        self.track = dict(width=640, height=360,
                          faceSamples={"0": [[50, 120, 80, 90]], "3": [[60, 120, 80, 90]]},
                          screenSamples=[screen.sample(self.frame)]*15)

    def test_left_and_right_keep_entire_crop_in_pane(self):
        for side in (1, -1):
            track = self.track.copy()
            track["screenSamples"] = [screen.sample(self.frame[:, ::side])]*15
            if side < 0:
                track["faceSamples"] = {str(i): [[490,120,80,90]] for i in (0,3)}
            poses = self.poses.copy()
            poses[-1, 2] = 2
            spans, fades = screen.constrain(track, poses, {})
            self.assertEqual(len(spans), 1)
            self.assertEqual(fades, {})
            self.assertEqual(poses[-1, 2], 2)
            edge = poses[:,0]*640 + side*360*9/32/poses[:,2]
            self.assertTrue(np.all(edge < 180 if side == 1 else edge > 460))

    def test_no_change_without_evidence_or_with_panels(self):
        for frame in (np.full_like(self.frame, 120), self.frame*0):
            self.assertEqual(screen.sample(frame)[0], 0)
        self.frame[:,180:] = 0
        self.assertEqual(screen.sample(self.frame)[0], 0)
        for changes, panels in [({"faceSamples": {}}, {}), ({}, {3:True}),
                                ({"screenSamples":[]}, {}), ({"screenSamples":self.track["screenSamples"][:8]}, {})]:
            poses = self.poses.copy()
            self.assertEqual(screen.constrain({**self.track, **changes}, poses, panels), ([], {}))
            np.testing.assert_array_equal(poses, self.poses)

    def test_rebuild_dissolve_without_chart_or_timing_change(self):
        self.track["screenSamples"][10:] = [(0,x,50) for x in (10,20,30,30,30)]
        _, fades = screen.constrain(self.track, self.poses, {})
        self.assertEqual(fades, {9:12})
        reader = Mock()
        reader.read.side_effect = [(True, np.array([[255 if i in (10,11) else i]],np.uint8)) for i in range(15)]
        values = []
        for raw, portrait in screen.portraits(reader, self.poses, fades, lambda im,*pose: im):
            values.append(int((raw if portrait is None else portrait).item()))
            if portrait is not None:
                portrait[:] = 255
        self.assertEqual(values, list(range(15)))
        self.assertEqual(reader.read.call_count, 15)
