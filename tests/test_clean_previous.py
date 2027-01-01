"""A new podcast link removes the previous podcast and nothing else."""
import json
import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
NEW, OLD, SLUG = "aaaaaaaaaa1", "bbbbbbbbb_2", "tirta-micin"


@unittest.skipUnless(shutil.which("powershell"), "Windows only")
class CleanPrevious(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name).resolve()
        for name in (
            f"raw/{NEW}/source.mp4", f"raw/{OLD}/source.mp4", f"projects/{NEW}/plan.json", f"projects/{OLD}/plan.json",
            f"projects/{OLD}/render-work/a/x.mp4", f"projects/{OLD}/art.tsx", f"projects/{OLD}/render-work/cut.py", f"projects/{SLUG}/plan.json", "projects/motion-memory.json",
            f"public/media/{NEW}/a.mp4", f"public/media/{OLD}/a.mp4", "public/media/broll.mp4",
            f"output/{NEW}/a.mp4", f"output/{OLD}/a.mp4", f"output/{OLD}/note.txt", "shared/font.ttf",
        ):
            path = self.root / name
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(b"12345")
        for name in (NEW, OLD):
            (self.root / "raw" / name / f"{name}.scan.json").write_text(json.dumps({"id": name}))
        subprocess.run(["cmd", "/c", "mklink", "/J", str(self.root / "projects" / OLD / "link"),
                        str(self.root / "shared")], check=True, capture_output=True)
        (self.root / "scripts").mkdir()
        shutil.copy(ROOT / "scripts/clean_previous.ps1", self.root / "scripts")

    def run_it(self, *extra):
        return subprocess.run(["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File",
                               str(self.root / "scripts/clean_previous.ps1"), "-KeepId", NEW, *extra],
                              check=True, capture_output=True, text=True).stdout

    def files(self):
        return {p.relative_to(self.root).as_posix() for p in self.root.rglob("*") if p.is_file()}

    def test_dry_run_changes_nothing(self):
        before = self.files()
        self.assertIn(OLD, self.run_it("-IncludeFinal"))
        self.assertEqual(before, self.files())

    def test_old_podcast_goes_and_the_rest_stays(self):
        self.run_it("-IncludeFinal", "-Apply")
        for area in ("raw", "projects", "public/media", "output"):
            self.assertFalse((self.root / area / OLD).exists(), area)
            self.assertTrue((self.root / area / NEW).exists(), area)
        for name in (f"projects/{SLUG}/plan.json", "projects/motion-memory.json", "public/media/broll.mp4", "shared/font.ttf"):
            self.assertTrue((self.root / name).is_file(), name)
        for name in ("art.tsx", "render-work/cut.py"):
            self.assertTrue((self.root / "projects/arsip-gaya" / OLD / name).is_file(), name)
        self.run_it("-IncludeFinal", "-Apply")


if __name__ == "__main__":
    unittest.main()
