#!/usr/bin/env bash
# Nyuwanlex One-Click Installer & Updater for macOS / Linux
# Usage:
#   ./scripts/install.sh
#   ./scripts/install.sh --update
#   ./scripts/install.sh --target all --cpu-only
set -euo pipefail

TARGET="antigravity"
UPDATE=0
CPU_ONLY=0
SKIP_BINS=0
SKIP_ANIMATIONS=0

while [[ $# -gt 0 ]]; do
  case "$1" in
    --target) TARGET="$2"; shift 2 ;;
    --update) UPDATE=1; shift ;;
    --cpu-only) CPU_ONLY=1; shift ;;
    --skip-bins) SKIP_BINS=1; shift ;;
    --skip-animations) SKIP_ANIMATIONS=1; shift ;;
    *) echo "Unknown flag: $1"; exit 1 ;;
  esac
done

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SKILL_SRC="$REPO_ROOT/skill"

echo "=== Nyuwanlex Installer ($REPO_ROOT) ==="

for cmd in python3 node npm ffmpeg; do
  command -v "$cmd" >/dev/null 2>&1 || { echo "Missing required tool: $cmd"; exit 1; }
done

if [[ "$UPDATE" -eq 1 && -d "$REPO_ROOT/.git" ]]; then
  echo "[1/6] Pulling latest updates..."
  git -C "$REPO_ROOT" pull --ff-only
fi

if [[ "$UPDATE" -eq 0 ]]; then
  if [[ "$CPU_ONLY" -eq 0 ]] && command -v nvidia-smi >/dev/null 2>&1; then
    echo "[2/6] NVIDIA GPU detected — installing CUDA PyTorch..."
    python3 -m pip install --upgrade pip
    python3 -m pip install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cu128
  else
    echo "[2/6] Installing PyTorch..."
    python3 -m pip install --upgrade pip
    python3 -m pip install torch torchvision torchaudio
  fi
fi
python3 -m pip install -r "$REPO_ROOT/requirements.txt"

echo "[3/6] Installing Remotion & Node packages..."
(cd "$REPO_ROOT" && npm install)

if [[ "$SKIP_BINS" -eq 0 ]]; then
  echo "[4/6] Downloading standalone binaries (YuNet, DeepFilterNet3, Real-ESRGAN, RIFE)..."
  python3 "$REPO_ROOT/scripts/setup_bins.py"
fi

echo "[5/6] Verifying real CC0 studio SFX pack (public/sfx/real/) & fallback beds..."
python3 "$REPO_ROOT/scripts/sfx_director.py" --sync-missing
python3 "$REPO_ROOT/scripts/generate_sfx.py"

if [[ "$SKIP_ANIMATIONS" -eq 0 && -f "$REPO_ROOT/animations/kit/setup.sh" ]]; then
  echo "[5b/6] Setting up Animation Styles Pack (three.js, GSAP, Playwright, HyperFrames)..."
  bash "$REPO_ROOT/animations/kit/setup.sh"
fi

printf '%s' "$REPO_ROOT" > "$HOME/.nyuwanlex-root"

echo "[6/6] Symlinking global 'nyuwanlex' skill..."
link_skill() {
  local dst="$1"
  mkdir -p "$(dirname "$dst")"
  rm -rf "$dst"
  ln -s "$SKILL_SRC" "$dst"
  echo "  [LINKED] $dst -> $SKILL_SRC"
}

if [[ "$TARGET" == "antigravity" || "$TARGET" == "all" ]]; then link_skill "$HOME/.gemini/config/skills/nyuwanlex"; fi
if [[ "$TARGET" == "claude"      || "$TARGET" == "all" ]]; then link_skill "$HOME/.claude/skills/nyuwanlex"; fi
if [[ "$TARGET" == "codex"       || "$TARGET" == "all" ]]; then link_skill "$HOME/.codex/skills/nyuwanlex"; fi
if [[ "$TARGET" == "cursor"      || "$TARGET" == "all" ]]; then link_skill "$HOME/.cursor/skills/nyuwanlex"; fi
link_skill "$REPO_ROOT/.agents/skills/nyuwanlex"

python3 "$REPO_ROOT/scripts/verify_stack.py"
echo "Nyuwanlex ready!"
