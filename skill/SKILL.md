---
name: nyuwanlex
description: >-
  Nyuwanlex: Global RTX 4060 local short-form video clipping and editorial motion-graphics engine
  (1080x1920, 60fps, -14 LUFS) for YouTube Shorts, TikTok, and Facebook Reels. Use in ANY workspace
  or conversation when the user asks to clip YouTube/VOD streams, auto-reframe speakers with smooth
  gimbal tracking + directional motion blur, create full-FPS behind-head text occlusion, clean voice
  audio or separate song vocals, transcribe/align/diarize captions, burn fast ASS captions, upscale
  or slow-mo clips, or render broadcast-grade talking-head motion graphics, faceless explainers, or
  3D OLED code-lyric videos.
---

# Nyuwanlex (`nyuwanlex`)

Self-contained local short-form video clipping & living motion-graphics studio (CUDA/NVENC/Vulkan or CPU fallback + PyAV + Remotion 4 + FFmpeg).

> **Studio Root (`<NYUWANLEX_ROOT>`):** Read the path stored in `~/.nyuwanlex-root` (written automatically by `scripts/install.ps1` or `scripts/install.sh`), or resolve the parent folder of this skill directory when symlinked from a cloned repository. Run all `python scripts/...` and `npx remotion ...` commands from `<NYUWANLEX_ROOT>`.

## Reference Docs (Load on Demand)

- Motion Direction, Golden Safe Canvas, Homogenization & 12-Principles Physics: [motion-direction-masterclass.md](./references/motion-direction-masterclass.md)
- 8 Broadcast Palettes, Mood Arcs, 39 Visual Assets & JSON Schemas: [palettes-and-assets.md](./references/palettes-and-assets.md)
- Complete 22-Repo Open-Source Engineering Playbook & Gotchas: [22-repos-playbook.md](./references/22-repos-playbook.md)

---

## Core Modes

1. **`TalkingHead` (Adaptive Cinema Engine)** (raw `.mp4` / podcast / VOD clip): Scene-adaptive documentary cinema system using **RTX 4060 RIFE true-60fps optical-flow interpolation**, `@remotion/noise` continuous 3-plane parallax (zero frozen frames), `@remotion/motion-blur` optical shutter bursts + match-cut whip zooms, **31 visual storytelling assets** (5 full-bleed cinematic multi-plane scenes + 7 cardless 3D-cutout/L-pointer/rack-focus/HUD overlays + 19 documentary/telemetry assets), **200,000+ Iconify icons**, `@remotion/lottie`, `roughjs`, automatic caption suppression during cutaways, 8 palettes + emotional mood arcs, and 13 procedural SFX cues.
2. **`FacelessExplainer`** (voice-over `.mp3`/`.wav`/`.m4a`): 5 WCAG AA dark presets or custom 2-color palette with 1-frame HTML contrast preview, pendant spotlight stage, 8 data-driven layouts, and safe-zone captions.
3. **`CodeLyric`** (song clip): 6 OLED themes, 5 syntax highlighters (`typescript`, `python`, `rust`, `cpp`, `swift`), 3D perspective VS Code editor, vocal-synced cursor, diagnostic pills, OLED reflection, and terminal outro.
4. **Fast ASS Burn-In Track**: High-speed face-locked 9:16 + stylized viral captions via `pysubs2` + FFmpeg `libass` + `h264_nvenc` (250+ fps).

---

## Adaptive Cinema Director Protocol (Mandatory Before Editing Any Clip)

Synthesizes `impeccable` (`craft-floor`, `animate`) + `antislop` (dials `ENERGY 3 / RHYTHM 3 / MOTION 3` for viral shorts):

1. **NEVER Make Web Presentation Slides or Static-Wallpaper Paste-Overs:** Bare flat slides AND dead static `.jpg` photos with text slapped on top are FORBIDDEN. Every cutaway MUST be a **living, colorful animated world** (`LivingMotionWorlds.tsx` Kurzgesagt/Ordinary-Folk style with animated kinematics: spinning wheels, rippling liquid, falling rain, sweeping split-curtain scanners, snapping finish tape, celebration sparks, bridged by dual-ribbon `ColorSweepStage` + `<CameraMotionBlur>`) OR a live optical rack-focus (`editorial-rack-dial`) over moving video.
2. **Expressive Emotional Color Script (Never Muddy Dark Monotony):** Vary scene color scripts intentionally with the story's emotion (e.g., vibrant indigo-coral-gold sunset for endurance stakes -> cozy sunlit honey-amber for relief -> cobalt-to-coral liquid drain for loss -> cyan-vs-crimson split scanner for revelation -> radiant emerald-gold sunrise for triumph) while keeping each scene internally harmonious (`2-3 core colors + 1 accent`).
3. **True 60fps Video Smoothness + Living Camera (Zero Frozen Frames):**
   - Run `smart-crop` at native FPS, then upgrade 24/25/30fps footage to **real-time silky 60fps** on RTX 4060 via `python scripts/media_prep.py slowmo <in.mp4> <out-60fps.mp4> --fps 60 --realtime` (RIFE Vulkan optical flow preserving exact audio duration).
   - Every scene MUST stay alive continuously via `@remotion/noise` (`noise2D` multi-plane parallax + Ken Burns push + drifting cinema dust/steam/pulses) and lead into cutaways with `whip-blur` match-cut camera beats + `@remotion/motion-blur` (`CameraMotionBlur` on fast arrival/exit bursts).
4. **Zero Eyebrow Slop, Zero Card Fatigue, Zero Subtitle or Head Collisions:**
   - Do not slap generic uppercase eyebrow/kicker labels above headlines; let the display typography and visual scene carry weight.
   - Do not default to dark rounded rectangle boxes; float transparent 3D cutouts (`prop-float`), jagged torn archival paper (`cinema-torn-quote`), borderless ECG ribbons (`ecg-ribbon`), and L-shaped negative-space callouts (`kinetic-callout`).
   - Measure face x-bounds with YuNet before placing callouts/props so graphics dance into open negative space and NEVER collide with a moving head. Always set `"behindHead": []` and `"foregroundWindows": []` explicitly when unused so `defaultProps` never leak.
   - Full-stage scenes automatically suppress bottom `Captions` via `computeCaptionVisibility`; floating overlays stay above `y: 1200`.
5. **Zero Raw VOD Bloat in `public/` & Fast Visual Gate:**
   - Download raw VODs strictly into `<NYUWANLEX_ROOT>/raw/` (never `public/`).
   - Bundle once (`npx remotion bundle src/index.ts --out-dir=build-check`), render 5-8 stills from `build-check`, inspect every still via `read_file` against both visual craft and safe zones (`y: 170..1560`, `x: 64..910`), then render final 60fps MP4 directly from `build-check` and clean up temp files.

---

## End-to-End Production Commands (Run in `<NYUWANLEX_ROOT>`)

### 0. Stack Health & SFX Check
- `python scripts/verify_stack.py`
- `python scripts/generate_sfx.py` (ensures all 13 WAV cues exist in `public/sfx/`)

### 1. Ingest & Highlight Discovery
- **Download VOD (`yt-dlp` into `raw/`):**
  `python scripts/media_prep.py download "<url>" raw --max-height 1080`
- **Probe video/audio (`PyAV`):**
  `python scripts/media_prep.py probe "raw/<id>.mp4"`
- **Fast full-VOD scan (72min in ~45s on RTX 4060):** Extract 16kHz mono WAV, transcribe batched with `faster-whisper` (`float16`, `batch_size=16`, `vad_filter=True`), score top 35-55s viral moments using hook/story/revelation/quotability rubric.

### 2. Slice, Gimbal Smart-Crop, Denoise & Align
- **Slice winning clip at native FPS (`h264_nvenc`):**
  `ffmpeg -y -ss <START> -i "raw/<id>.mp4" -t <DUR> -c:v h264_nvenc -preset p5 -cq 17 -c:a aac -b:a 192k "projects/<slug>/slice_16x9.mp4"`
- **Smooth gimbal 9:16 crop + directional motion blur (`PyAV` + `YuNet` + `Norfair` + `NVENC`):**
  `python scripts/media_prep.py smart-crop "projects/<slug>/slice_16x9.mp4" "projects/<slug>/slice_9x16.mp4" --stride 2 --motion-blur 1.0`
- **Clean voice audio (`DeepFilterNet3` 48kHz + `-14 LUFS` stereo):**
  `python scripts/media_prep.py denoise "projects/<slug>/slice_9x16.mp4" "public/media/<slug>.mp4" --atten-lim 14`
- **Optional vocal stem split (`Demucs htdemucs` CUDA):**
  `python scripts/media_prep.py vocals "public/media/<slug>.mp3" "public/media/stems"`
- **Precision word alignment (`stable-ts` + `faster-whisper` CUDA `float16` + Silero VAD):**
  `python scripts/transcribe.py "public/media/<slug>.mp4" -o "projects/<slug>/words.json" --lang id --model small --max-words 4 --max-chars 22`
  *(Add `--script "..."` for forced acoustic alignment; `--diarize` with `HF_TOKEN` for multi-speaker; `--ass "projects/<slug>/subs.ass"` for fast ASS track.)*

### 3. Topic-Adaptive Assets, True 60fps RIFE & Optional Polish
- **Real-time optical-flow 60fps smoothing (RTX 4060 Vulkan RIFE preserving audio duration):**
  `python scripts/media_prep.py slowmo "public/media/<slug>.mp4" "public/media/<slug>-60fps.mp4" --fps 60 --realtime`
- **Fetch free modern assets (`Iconify 200k+`, `Wikimedia Commons` documentary photos, `Pexels` B-roll, `Lottie` JSON):**
  - `python scripts/fetch_assets.py iconify "lungs" --limit 10`
  - `python scripts/fetch_assets.py photo "cycling mountain road" --download-first --out "public/assets/backdrops/road.jpg"`
  - `python scripts/fetch_assets.py pexels "marathon runner" --kind video --download-first`
  - `python scripts/fetch_assets.py lottie "<lottie-json-url>" --out "public/assets/lottie/<name>.json"`
- **Extract reusable transparent 3D/editorial cutout prop (`rembg isnet-general-use` + tight alpha trim):**
  `python scripts/make_prop.py "<raw-prop.jpg>" "public/assets/props/<name>.png"`
- **Full-FPS feathered behind-head matte (`rembg` + edge erosion + green despill):**
  `python scripts/segment_person.py "public/media/<slug>.mp4" "public/media/<slug>-fg.webm" --start <S> --duration <D> --stride 1`
- **AI Upscale (RTX 4060 Vulkan Real-ESRGAN):**
  `python scripts/media_prep.py upscale "<in.mp4>" "<out.mp4>" --model realesr-animevideov3 --scale 2`

### 4. Visual Gate & Final Render
- **Proofread** every caption in `projects/<slug>/project.json` (fix domain jargon/typos while keeping exact `stable-ts` timestamps).
- **Render verification stills:**
  `npx remotion still src/index.ts <CompositionId> output/check.png --props=projects/<slug>/project.json --frame=<F>`
- **Render production 1080x1920 60fps MP4:**
  `npx remotion render src/index.ts <CompositionId> output/<slug>.mp4 --props=projects/<slug>/project.json --concurrency=8`
- **Or burn fast ASS track (`libass` + `h264_nvenc`):**
  `python scripts/media_prep.py burn-ass "public/media/<slug>.mp4" "projects/<slug>/subs.ass" "output/<slug>-fast.mp4"`
- **Verify final output streams:**
  `python scripts/media_prep.py probe "output/<slug>.mp4"`
