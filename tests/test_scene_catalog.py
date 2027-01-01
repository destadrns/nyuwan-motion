import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from scene_catalog import scenes, similar

ART = """export const Scene: React.FC = () => null;
/** Parking coin travels from the rider to the owner. */
export const Coin: React.FC<{ dur: number }> = () => <Scene><svg /></Scene>;
export const Bare: React.FC = () => <svg />;
"""


class SceneCatalog(unittest.TestCase):
    def test_reads_scenes_and_finds_repeats(self):
        with tempfile.TemporaryDirectory() as tmp:
            art = Path(tmp) / "art.tsx"
            art.write_text(ART, encoding="utf-8")
            coin, bare = scenes(art)
        self.assertEqual((coin["name"], coin["line"], coin["full"]), ("Coin", 3, True))
        self.assertEqual((bare["about"], bare["full"]), ("", False))
        repeat = dict(coin, name="Uang", about="A rider hands the parking coin to the shop owner.")
        self.assertEqual([s["name"] for _, s in similar(repeat, [coin, bare])], ["Coin"])
        self.assertEqual(similar(dict(coin, name="Rain", about="Rain fills a boat."), [coin, bare]), [])


if __name__ == "__main__":
    unittest.main()
