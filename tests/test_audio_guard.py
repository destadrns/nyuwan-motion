"""Guard against duplicate/double audio tracks across Remotion compositions."""
from pathlib import Path
import re
import unittest

SRC = Path(__file__).resolve().parents[1] / "src"


class TestAudioGuard(unittest.TestCase):
    def test_no_unmuted_secondary_offthread_video(self):
        offenders = []
        for p in sorted(SRC.rglob("*.tsx")):
            txt = p.read_text(encoding="utf-8", errors="ignore")
            tags = [
                (txt[: m.start()].count("\n") + 1, m.group(0))
                for m in re.finditer(r"<(?:OffthreadVideo|Video)\b[^>]*>", txt, re.S)
            ]
            has_audio = bool(re.search(r"<Audio\b", txt))
            unmuted = [(ln, tag) for ln, tag in tags if "muted" not in tag]
            # Multiple unmuted videos in one file always double audio;
            # any unmuted video in a file that also mounts a separate <Audio> track must guard with muted={...}
            if len(unmuted) > 1:
                offenders.append(f"{p.name}: {len(unmuted)} unmuted video tags ({[ln for ln, _ in unmuted]})")
            for ln, tag in unmuted:
                if "startFrom=" in tag and has_audio:
                    offenders.append(f"{p.name}:{ln}: secondary startFrom video missing muted")
        self.assertEqual(offenders, [], f"Duplicate audio risk found:\n" + "\n".join(offenders))

    def test_talking_head_mutes_video_when_separate_audio_present(self):
        txt = (SRC / "compositions/TalkingHead.tsx").read_text(encoding="utf-8")
        self.assertIn("muted={Boolean(resolvedAudio)}", txt)


if __name__ == "__main__":
    unittest.main()
