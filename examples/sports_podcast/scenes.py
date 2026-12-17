"""Compatibility import for the standalone example."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "scripts"))
from sports_scenes import DURATIONS, paint
