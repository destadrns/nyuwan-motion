<#
.SYNOPSIS
    Nyuwanlex One-Click Installer & Updater for Windows (PowerShell 5.1+)
.DESCRIPTION
    Installs Python ML/CV/Audio stack (auto-detects NVIDIA CUDA GPU), Node/Remotion packages,
    standalone GPU/ONNX binaries (YuNet, DeepFilterNet3, Real-ESRGAN, RIFE), generates 13 SFX WAVs,
    and links the `nyuwanlex` global skill so `git pull` keeps everything updated automatically.
.EXAMPLE
    .\scripts\install.ps1
    .\scripts\install.ps1 -Update
    .\scripts\install.ps1 -Target all -CpuOnly
#>
param(
    [ValidateSet("antigravity", "claude", "codex", "cursor", "all")]
    [string]$Target = "antigravity",
    [switch]$Update,
    [switch]$CpuOnly,
    [switch]$SkipBins,
    [switch]$SkipAnimations
)

$ErrorActionPreference = "Stop"
$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$SkillSrc = Join-Path $RepoRoot "skill"

Write-Host "=== Nyuwanlex Installer ($RepoRoot) ===" -ForegroundColor Cyan

# 1. Verify prerequisites (Python, Node, FFmpeg)
foreach ($cmd in @("python", "node", "npm", "ffmpeg")) {
    if (-not (Get-Command $cmd -ErrorAction SilentlyContinue)) {
        Write-Error "Missing required tool '$cmd'. Install it first (see README.md)."
    }
}

# 2. Pull latest updates when -Update is specified
if ($Update) {
    if (Test-Path (Join-Path $RepoRoot ".git")) {
        Write-Host "[1/6] Pulling latest Nyuwanlex updates from Git..." -ForegroundColor Yellow
        git -C $RepoRoot pull --ff-only
    }
}

# 3. Install Python dependencies (auto-detect NVIDIA CUDA unless -CpuOnly)
if (-not $Update) {
    $hasNvidia = (-not $CpuOnly) -and (Get-Command "nvidia-smi" -ErrorAction SilentlyContinue)
    if ($hasNvidia) {
        Write-Host "[2/6] NVIDIA GPU detected — installing CUDA PyTorch + Python stack..." -ForegroundColor Yellow
        python -m pip install --upgrade pip
        python -m pip install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cu128
    } else {
        Write-Host "[2/6] Installing CPU PyTorch + Python stack..." -ForegroundColor Yellow
        python -m pip install --upgrade pip
        python -m pip install torch torchvision torchaudio
    }
}
python -m pip install -r (Join-Path $RepoRoot "requirements.txt")

# 4. Install Node / Remotion packages
Write-Host "[3/6] Installing Remotion & motion-graphics Node packages..." -ForegroundColor Yellow
Push-Location $RepoRoot
try {
    npm install
} finally {
    Pop-Location
}

# 5. Download standalone binaries & generate 13 studio SFX WAVs
if (-not $SkipBins) {
    Write-Host "[4/6] Verifying / downloading YuNet, DeepFilterNet3, Real-ESRGAN & RIFE binaries..." -ForegroundColor Yellow
    python (Join-Path $RepoRoot "scripts\setup_bins.py")
}
Write-Host "[5/6] Verifying real CC0 studio SFX pack (public/sfx/real/) & fallback beds..." -ForegroundColor Yellow
python (Join-Path $RepoRoot "scripts\sfx_director.py") --sync-missing
python (Join-Path $RepoRoot "scripts\generate_sfx.py")

if (-not $SkipAnimations -and (Test-Path (Join-Path $RepoRoot "animations\kit\setup.ps1"))) {
    Write-Host "[5b/6] Setting up Animation Styles Pack (three.js, GSAP, Playwright, HyperFrames)..." -ForegroundColor Yellow
    & powershell -ExecutionPolicy Bypass -File (Join-Path $RepoRoot "animations\kit\setup.ps1")
}

# 6. Write ~/.nyuwanlex-root pointer & link global skill (junction -> auto-updates on git pull!)
$RootPointer = Join-Path $HOME ".nyuwanlex-root"
Set-Content -Path $RootPointer -Value $RepoRoot -Encoding UTF8 -NoNewline

$TargetDirs = @()
if ($Target -eq "antigravity" -or $Target -eq "all") { $TargetDirs += (Join-Path $HOME ".gemini\config\skills\nyuwanlex") }
if ($Target -eq "claude"      -or $Target -eq "all") { $TargetDirs += (Join-Path $HOME ".claude\skills\nyuwanlex") }
if ($Target -eq "codex"       -or $Target -eq "all") { $TargetDirs += (Join-Path $HOME ".codex\skills\nyuwanlex") }
if ($Target -eq "cursor"      -or $Target -eq "all") { $TargetDirs += (Join-Path $HOME ".cursor\skills\nyuwanlex") }
$TargetDirs += (Join-Path $RepoRoot ".agents\skills\nyuwanlex")

Write-Host "[6/6] Linking global 'nyuwanlex' skill..." -ForegroundColor Yellow
foreach ($dst in $TargetDirs) {
    $parent = Split-Path $dst -Parent
    if (-not (Test-Path $parent)) { New-Item -ItemType Directory -Path $parent -Force | Out-Null }
    if (Test-Path $dst) {
        $item = Get-Item $dst -Force
        if ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) {
            cmd /c rmdir "$dst" | Out-Null
        } else {
            Remove-Item $dst -Recurse -Force
        }
    }
    try {
        New-Item -ItemType Junction -Path $dst -Target $SkillSrc | Out-Null
        Write-Host "  [LINKED] $dst -> $SkillSrc" -ForegroundColor Green
    } catch {
        Copy-Item -Path $SkillSrc -Destination $dst -Recurse -Force
        Write-Host "  [COPIED] $dst" -ForegroundColor Yellow
    }
}

Write-Host "`nRunning stack verification..." -ForegroundColor Cyan
python (Join-Path $RepoRoot "scripts\verify_stack.py")
Write-Host "`nNyuwanlex ready! Open any chat session and paste a YouTube/video link." -ForegroundColor Green
