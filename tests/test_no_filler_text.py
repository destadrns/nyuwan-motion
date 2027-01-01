"""Kit cards may only show words and numbers that were passed in from the dialogue."""
import re
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
from style_router import COMPONENT_TO_STYLE, TOPIC_OPENERS

# Words that name the object itself or flag invented shapes, never a claim about the story.
ALLOWED = {"VS", "TOTAL", "BOARDING PASS", "● PANGGILAN", "Ilustrasi", "KM", "0"}
CONFIG = {"variant", "enterKind", "exitKind", "inKind", "outKind", "justify", "mode", "kind", "vignette", "winner"}


def filler(source: str) -> list[str]:
    found = []
    for m in re.finditer(r"^export const (\w+)\b.*?(?=^export const |\Z)", source, re.M | re.S):
        if m[1] not in COMPONENT_TO_STYLE and m[1] not in TOPIC_OPENERS:
            continue
        body = re.sub(r"/\*.*?\*/|^\s*//[^\n]*", "", m[0], flags=re.S | re.M)
        for prop, text in re.findall(r"^\s*(?:\}> = \(\{ .*?)?\b(\w+) = '([^']*[A-Za-z]{3,}[^']*)'", body, re.M):
            if prop not in CONFIG and not re.match(r"#|rgba?\(|\d+px |Nyuwan|DM Sans", text):
                found.append(f"{m[1]}: {prop}='{text}'")
        for text in re.findall(r"(?<!=)>([^<>{}=;]*)[<{]", body):
            text = text.strip()
            if re.search(r"[A-Za-z]{2,}|\d", text) and not re.search(r"[()?:&|]", text) and text not in ALLOWED:
                found.append(f"{m[1]}: {text}")
    return found


class NoFillerText(unittest.TestCase):
    def test_kits_carry_no_copy_of_their_own(self):
        found = [hit for f in sorted((ROOT / "src/components").glob("*.tsx")) for hit in filler(f.read_text(encoding="utf-8"))]
        self.assertEqual(found, [])

    def test_detector_sees_both_forms(self):
        bad = "export const QuizPoll: React.FC = ({\n  kicker = 'TANPA SCRIPT',\n}) => <b>♥ 42K</b>;\n"
        self.assertEqual(len(filler(bad)), 2)


if __name__ == "__main__":
    unittest.main()
