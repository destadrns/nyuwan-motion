import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

SCRIPTS = Path(__file__).resolve().parents[1] / "scripts"
sys.path.insert(0, str(SCRIPTS))
from slop_gate import slop_flags

WORDS = [
    dict(word="pinggang", startSec=10.0),
    dict(word="master", startSec=10.4),
    dict(word="cuma", startSec=10.8),
    dict(word="dua", startSec=11.2),
    dict(word="sembilan", startSec=11.6),
]


def flags(scenes, signatures=None):
    return [f["flag"] for f in slop_flags(
        scenes, WORDS, [], set() if signatures is None else signatures)]


class SlopGate(unittest.TestCase):
    def test_generic_panel_flagged(self):
        self.assertIn("generic-panel", flags(
            [dict(effect="kinetic-card", start=1, end=3)]))

    def test_translation_only_flagged_but_rail_allowed(self):
        self.assertIn("translation-only", flags(
            [dict(effect="prop", start=1, end=3, mechanism="slide")]))
        self.assertNotIn("translation-only", flags(
            [dict(effect="prop", start=1, end=3, mechanism="rail",
                  linearReason="rel kereta memang lurus")]))

    def test_linear_easing_flagged(self):
        self.assertIn("linear-easing", flags(
            [dict(effect="prop", start=1, end=3, easing="linear")]))

    def test_prop_without_contact_shadow_flagged(self):
        self.assertIn("no-contact-shadow", flags(
            [dict(effect="tape", start=1, end=3, prop="meteran", anchor="lower")]))
        self.assertNotIn("no-contact-shadow", flags(
            [dict(effect="tape", start=1, end=3, prop="meteran", anchor="lower",
                  contactShadow=True)]))

    def test_caption_repeat_flagged(self):
        self.assertIn("caption-repeat", flags(
            [dict(effect="stat", start=10, end=12,
                  title="Pinggang master cuma dua sembilan")]))

    def test_same_composition_across_batch_flagged(self):
        signatures = set()
        scene = dict(effect="stat", start=1, end=3,
                     composition="lower-prop", anchorZone="lower-center")
        self.assertNotIn("same-composition", flags([scene], signatures))
        self.assertIn("same-composition", flags([dict(scene)], signatures))

    def test_check_blocks_until_reason_is_recorded(self):
        with tempfile.TemporaryDirectory() as folder:
            plan = Path(folder) / "plan.json"
            for reason, code in ((None, 2), ("  ", 2), ("Papan skor asli di lokasi", 0)):
                scene = dict(effect="video", src="a.mp4", style="score-panel", start=1, end=3)
                if reason is not None:
                    scene["slopReason"] = reason
                plan.write_text(json.dumps(dict(clips=[dict(name="a", scenes=[scene])])))
                result = subprocess.run([sys.executable, str(SCRIPTS / "motion_review.py"),
                                         "--check", str(plan)], capture_output=True)
                self.assertEqual(result.returncode, code, result.stderr)

    def test_organic_scene_passes(self):
        scene = dict(
            effect="waist-tape-arc", start=10, end=14, prop="meteran kain",
            anchor="lower", contactShadow=True, mechanism="arc-wrap",
            easing="spring-cloth", composition="waist-wrap",
            anchorZone="lower-center", title="29",
        )
        self.assertEqual(flags([scene]), [])

    def test_static_hold_and_asset_dup_flagged(self):
        long_scene = dict(effect="stat", start=1, end=6.5, src="track.jpg")
        seen_assets = set()
        f1 = [f["flag"] for f in slop_flags([long_scene], WORDS, [], set(), seen_assets)]
        self.assertIn("static-hold", f1)
        self.assertNotIn("asset-dup", f1)
        f2 = [f["flag"] for f in slop_flags([dict(long_scene, end=3.5, multiPhase=True)], WORDS, [], set(), seen_assets)]
        self.assertNotIn("static-hold", f2)
        self.assertIn("asset-dup", f2)


if __name__ == "__main__":
    unittest.main()
