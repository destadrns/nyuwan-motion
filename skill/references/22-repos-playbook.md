# 22-Repo Clipping Factory Technical Playbook (RTX 4060 / Windows / Python 3.12)

Untuk podcast, ikuti [alur produksi dan pemeriksaan batch](podcast-workflow.md) sebelum menerapkan teknik di sini.

Distilled from deep source-code inspection of all 22 open-source repositories referenced in `@coolerwave`'s clipping stack, adapted specifically for this workstation (**RTX 4060 Laptop 8 GB VRAM**, **CUDA 12.8/13.5**, **FFmpeg 9.0.2 with NVENC + libass**, **Node 24**, **Python 3.12**).

---

## Stage 1: GRAB (Ingest VODs, Streams, Gameplay + Facecam)

1. **`yt-dlp` (`yt-dlp/yt-dlp`)** — Installed via `pip`.
   - Use via `python scripts/media_prep.py download "<url>" public/media/raw`.
   - Format rule: `bestvideo[height<=1080][ext=mp4]+bestaudio[ext=m4a]/best` with `--merge-output-format mp4`.
2. **`OBS Studio` (`obsproject/obs-studio`)** — Standalone C++ desktop recorder (installable via `winget install OBSProject.OBSStudio`).
   - Best practice for clipping: record `.mkv` (crash-safe, auto-remux to `.mp4`) with **split audio tracks** (Track 1: Mic only, Track 2: Game/Desktop audio) so you never need heavy stem splitting on your own recordings, and optionally record a `3840x1080` side-by-side canvas (left `1920x1080` gameplay + right `1920x1080` clean facecam) for split-screen 9:16 Shorts.

---

## Stage 2: FIND THE MOMENT (Transcribe, Align, Diarize, Score Viral Hooks)

3. **`AI-Youtube-Shorts-Generator` (`Anil-matcha/AI-Youtube-Shorts-Generator`)** — Cloned in `vendor/AI-Youtube-Shorts-Generator`.
   - **What to steal**: Virality prompt rubric in `shorts_generator/highlights.py` (8 hook signals: Hook moments, Emotional peaks, Opinion bombs, Revelations, Conflict/tension, Quotable one-liners, Story peaks, Practical value; targets 45-90s clips) + `dedupe_highlights()` (>50% overlap drop).
   - **Source bugs NOT to run directly**:
     - `highlights.py:199,239,309` clamps absolute chunk-2+ timestamps against chunk duration `1200s`, silently dropping highlights from long videos!
     - `local/clipper.py` writes legacy `mp4v` codec, places `-ss` after `-i` (slow decode), doesn't scale to `1080x1920`, has zero captions, and uses jittery Haar EMA. Use `<NYUWANLEX_ROOT>/scripts/media_prep.py smart-crop` instead.
4. **`Whisper` (`openai/whisper`)** & **`faster-whisper`** — Installed with CUDA PyTorch + CTranslate2.
   - Primary engine: `faster-whisper` (`float16` on RTX 4060, `BatchedInferencePipeline` with `batch_size=16` is 2-4x faster than vanilla Whisper on long podcasts).
5. **`whisper.cpp` (`ggml-org/whisper.cpp`)** — Cloned in `vendor/whisper.cpp`.
   - C/C++ zero-Python offline engine (`ggml-large-v3-turbo-q5_0.bin` uses only ~0.8 GB VRAM, supports `-dtw large.v3.turbo --vad -ojf`). Keep as zero-Python/low-VRAM fallback; `faster-whisper` + `stable-ts` is stronger for Remotion word-synced Shorts.
6. **`stable-ts` (`jianfch/stable-ts`)** — Cloned in `vendor/stable-ts` & installed.
   - Wired directly into `scripts/transcribe.py` via `stable_whisper.load_faster_whisper(...)`.
   - Adds Silero VAD post-hoc timestamp snapping (`vad=True, suppress_silence=True`), Shorts-tuned regrouping DSL (`isp_cm_sp=.* /。/?/？_sg=.4_sl=24+4_cm`), and **forced acoustic alignment** (`model.align(audio, script)`) when user provides exact script/lyrics.
   - Note: `stable-ts`'s built-in `to_ass()` hardcodes `PlayResX: 384, PlayResY: 288`; our `transcribe.py --ass` uses `pysubs2` with true `1080x1920` resolution instead.
7. **`pyannote-audio` (`pyannote/pyannote-audio`)** — Cloned in `vendor/pyannote-audio` & installed.
   - Wired into `scripts/transcribe.py --diarize` (requires accepting gated model license on HuggingFace + setting `HF_TOKEN`).
   - Recommended model: `pyannote/speaker-diarization-community-1` (single gated repo, VBxClustering, better DER than `3.1`).
   - **Critical Windows fix already applied in `transcribe.py`**: passes in-memory 16kHz float32 waveform dict via PyAV (`{"waveform": tensor, "sample_rate": 16000}`) to bypass `torchcodec` DLL breakage, sets `PYANNOTE_METRICS_ENABLED=0`, sets `segmentation_batch_size=32, embedding_batch_size=32`, and reads `output.exclusive_speaker_diarization` (non-overlapping turns).

---

## Stage 3: TRACK + CROP (Jitter-Free 9:16 Face Lock)

8. **`OpenCV` (`opencv/opencv`)** — Installed (`opencv-python 5.1.0`). Note: OpenCV 5.1 removed legacy `cv2.CascadeClassifier`; use **`cv2.FaceDetectorYN`** with `bin/models/face_detection_yunet_2023mar.onnx` (230 KB YuNet neural face detector, far better on side profiles & low light) plus HSV histogram scene-cut detection.
9. **`Supervision` (`roboflow/supervision`)** — Cloned in `vendor/supervision` & installed (`0.33.0`).
   - Standard `sv.Detections` format + 24 annotators (`BlurAnnotator`, `BackgroundOverlayAnnotator`, `HaloAnnotator`, `BoxCornerAnnotator`) + threaded `sv.process_video(..., preserve_audio=True)`.
   - **v0.33 breaking change**: `sv.ByteTrack` was removed (moved to `trackers` package), and `sv.utils.video` is deprecated in favor of `sv.video.*`.
10. **`Norfair` (`tryolabs/norfair`)** — Cloned in `vendor/norfair` & installed (`2.3.0`).
    - Wired directly into `scripts/media_prep.py smart-crop`!
    - Uses `OptimizedKalmanFilterFactory(R=80.0, Q=0.01, pos_variance=5.0, vel_variance=0.05)` + deadzone hysteresis (`4%` frame width) + hold-on-miss occlusion freeze + HSV scene-cut reset so the 9:16 speaker crop stays rock-steady without jitter or drifting across cuts.

---

## Stage 4: AUDIO (Studio Voice Clarity & Vocal Stem Isolation)

11. **`DeepFilterNet` (`Rikorose/DeepFilterNet`)** — Cloned in `vendor/DeepFilterNet` + standalone Rust GPU/CPU binary installed at `bin/deep-filter.exe`.
    - Native sample rate: **48,000 Hz** (`DeepFilterNet3_onnx.tar.gz` bundled in `vendor/DeepFilterNet/models/`).
    - **Why standalone `deep-filter.exe`**: PyPI `deepfilterlib` lacks Windows Python 3.12 wheels without Rust/Cargo; the official MSVC binary runs in milliseconds with zero Python conflict!
    - Wired into `scripts/media_prep.py denoise <in> <out> --atten-lim 18` (`-D` delay compensation enabled, capped attenuation keeps voice natural).
12. **`Demucs` (`facebookresearch/demucs`)** — Cloned in `vendor/demucs` & installed on CUDA PyTorch (`--no-deps` to bypass stale `torchaudio<2.1` pin on Python 3.12!).
    - Wired into `scripts/media_prep.py vocals <in> <out_dir>` (`htdemucs` on RTX 4060 uses ~3-4 GB VRAM, saves `vocals.wav` + `no_vocals.wav` via `soundfile` to avoid `torchaudio.save` breakage).
    - Ideal for separating vocals before transcribing noisy gameplay/music clips or building ultra-accurate `CodeLyric` song timing.

---

## Stage 5: CAPTIONS (Fast Burn-In Track vs Remotion Motion Track)

13. **`pysubs2` (`tkarabela/pysubs2`)** — Cloned in `vendor/pysubs2` & installed (`1.9.1`).
    - Wired into `scripts/transcribe.py --ass <out.ass>`. Generates `1080x1920` ASS scripts with inverted alpha (`a=0` opaque), safe-zone `MarginV=380`, `MarginR=150`, and per-word active scale-pop (`\fscx112\fscy112\t(0,80,\fscx100\fscy100)`).
14. **`libass` (`libass/libass`)** — Already compiled into local `ffmpeg 9.0.2-full_build` (note: PyAV's bundled FFmpeg does NOT include `libass`, so ASS burn-in always uses system `ffmpeg`).
    - Wired into `scripts/media_prep.py burn-ass <video> <subs.ass> <out.mp4>` with proper Windows colon escaping (`d\:/...`) + `h264_nvenc`. Use this when you need ultra-fast talking-head captions without Remotion cards/animations.

---

## Stage 6: EDIT (Programmatic vs Timeline NLEs)

15. **`OpenCut` (`OpenCut-app/OpenCut`)** — Cloned in `vendor/OpenCut`.
    - Current `main` branch is an early rewrite shell (TanStack Start web `"Coming soon."` + Rust GPUI placeholder window; original working browser editor moved to `opencut-classic`). Monitor for future Rust `crates/media` + MCP server releases.
16. **`Editly` (`mifi/editly`)** — Cloned in `vendor/editly`.
    - **Not used for runtime**: `canvas@2` / `gl@8` break on Windows + Node 24 ABI 137, single-threaded raw pipe, and has a per-frame WebGL context leak (`src/index.ts:324`). Our **Remotion 4.0.240** engine replaces Editly completely with multi-tab rendering, full React/CSS/SVG/Google Fonts, springs, and live studio preview.
17. **`Kdenlive` (`KDE/kdenlive`)** & 18. **`Shotcut` (`mltframework/shotcut`)** — Standalone C++/Qt desktop NLEs (`winget install KDE.Kdenlive` / `winget install Meltytech.Shotcut`). Use only if manual keyframe tweaking on a visual timeline is desired after automated export.

---

## Stage 7: POLISH (AI Upscale & Smooth Slow-Mo on RTX 4060)

19. **`Real-ESRGAN` (`xinntao/Real-ESRGAN`)** — Cloned in `vendor/Real-ESRGAN` + Vulkan RTX 4060 binary installed in `bin/realesrgan/`.
    - **Why Vulkan binary**: Stock `inference_realesrgan_video.py` crashes on Python 3.12 (`basicsr` imports removed `torchvision.transforms.functional_tensor`) AND on FFmpeg 9.0.2 (`-async 1` removed in FFmpeg 7+).
    - Wired into `scripts/media_prep.py upscale <in> <out> --model realesr-animevideov3 --scale 2` (runs on RTX 4060 Vulkan + NVENC remux).
20. **`RIFE` (`hzwer/ECCV2022-RIFE`)** — Cloned in `vendor/ECCV2022-RIFE` + Vulkan RTX 4060 binary (`rife-v4.6`) installed in `bin/rife/`.
    - **Why Vulkan binary**: Stock `ECCV2022-RIFE/inference_video.py` crashes on NumPy >= 1.24 (`skvideo`), dead `moviepy.editor`, lacks `--multi`, buffers 6.2 GB RAM, and outputs `mp4v`.
    - Wired into `scripts/media_prep.py slowmo <in> <out> --factor 2 --fps 60` (runs on RTX 4060 Vulkan + NVENC remux; pre-cut single shots first so RIFE doesn't morph across hard cuts).

---

## Stage 8: EXPORT (In-Process Codec Pipeline & Hardware Acceleration)

21. **`PyAV` (`PyAV-Org/PyAV`)** — Cloned in `vendor/PyAV` & installed (`av 19.0.2`, NVENC + CUDA/D3D11VA hardware acceleration enabled).
    - Powers `media_prep.py probe`, `media_prep.py smart-crop` (single-pass crop + `h264_nvenc` + lossless audio remux), `transcribe.py` (in-memory 16kHz audio decode for pyannote), and `segment_person.py` (in-memory VP9 alpha matte with zero temp PNG files).
22. **`Mediabunny` (`Vanilagy/mediabunny`)** — Cloned in `vendor/mediabunny` (`v1.66.5`, zero-dependency pure TypeScript WebCodecs/ISOBMFF/Matroska demuxer/muxer, Gold-sponsored by Remotion).
    - Use if building a browser-based clip trimmer/previewer or zero-subprocess TypeScript media prober (`Input` + `FilePathSource` + `Conversion`).
