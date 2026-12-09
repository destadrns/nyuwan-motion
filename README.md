# Nyuwanlex

**Nyuwanlex** adalah satu repositori utuh berisi **AI Agent Skill + Engine Video Clipping & Motion Graphics Lokal (9:16, 1080×1920, 60fps, -14 LUFS)** untuk YouTube Shorts, TikTok, dan Facebook/Instagram Reels.

Dirancang agar siapa saja bisa menjalankan seluruh alur produksi video pendek secara **100% lokal, gratis, tanpa watermark, dan mudah di-update bareng lewat `git pull`**.

---

## Apa yang Bisa Dilakukan Nyuwanlex?

Nyuwanlex menggabungkan pipeline pemrosesan video/audio open-source (CUDA/Vulkan GPU maupun CPU) dengan engine motion graphics berbasis **Remotion 4 + React + SVG + `@remotion/motion-blur` + `@remotion/noise`**.

### 1. Lima Mode Produksi Utama
| Mode | Sumber Input | Hasil |
| :--- | :--- | :--- |
| **`TalkingHead`** | Link YouTube / VOD / rekaman `.mp4` | Klip 9:16 60fps dengan smooth gimbal tracking, motion blur, transisi broadcast (`SceneTransition`), 7 dunia adaptif + cutaway 3D/vektor, overlay editorial Vox/Johnny Harris, behind-head occlusion full-FPS, caption elastis tersinkron kata, dan SFX otomatis. |
| **`Animation Styles Studio`** | Topik / angka / skrip (tanpa footage!) | 10 gaya animasi 2D/3D warna-warni via GSAP & Three.js (`kurzgesagt`, `map-route`, `breakdown`, `graph`, `low-poly`, `minecraft`, `dan-koe`, `minimalistic-graphics`, `stick-figure`, `zach-d-films`) — bisa standalone reel atau disisipkan sebagai cutaway di `TalkingHead` (`adaptive-clip-cutaway`). |
| **`FacelessExplainer`** | Voice-over `.mp3` / `.wav` / `.m4a` | Video edukasi/explainer 9:16 60fps dengan 5 preset warna WCAG AA (atau 2 warna kustom + preview kontras 1-frame), spotlight stage, 8 layout diagram/perbandingan/terminal, dan caption aman safe-zone. |
| **`CodeLyric`** | Potongan lagu / audio vokal | Video lirik kode 3D OLED dengan 6 tema OLED gelap, 5 syntax highlighter (`TypeScript`, `Python`, `Rust`, `C++`, `Swift`), kursor tersinkron vokal, pill diagnostik, dan refleksi layar. |
| **`Fast ASS Burn-In`** | Video bicara cepat tanpa animasi berat | Klip 9:16 face-locked + burn-in subtitle viral 1080×1920 berkecepatan tinggi lewat `pysubs2` + FFmpeg `libass` + NVENC. |

### 2. Pipeline Video, Audio & Vision Bawaan
- **Ingest YouTube/VOD:** Download otomatis via `yt-dlp` ke folder `raw/` (terpisah dari `public/` agar bundle tetap ringan).
- **Transkripsi & Alignment Presisi Per Kata:** `faster-whisper` (CUDA `float16` / CPU) + `stable-ts` Silero VAD + forced alignment `--script` + opsi diarization multi-pembicara (`pyannote.audio`).
- **Gimbal Face-Tracking + Motion Blur (`smart-crop`):** Deteksi wajah neural **YuNet ONNX** (`OpenCV`) + **Norfair Kalman filter** + zero-phase Savitzky-Golay/Gaussian smoothing per-shot + directional horizontal motion blur + reset otomatis saat ganti sudut kamera.
- **True 60fps Optical Flow:** Interpolasi video 24/25/30fps menjadi **real-time 60fps mulus** menggunakan **RIFE Vulkan** (`rife-v4.6`) tanpa mengubah durasi/sinkronisasi audio.
- **Pembersihan Audio Studio:** **DeepFilterNet3** (48kHz native) + normalisasi loudness `-14 LUFS` stereo siap upload Shorts/Reels/TikTok, plus opsi pemisah vokal **Demucs** (`htdemucs`).
- **AI Upscale & Behind-Head Cutout:** Upscale 2x via **Real-ESRGAN Vulkan**, segmentasi subjek full-FPS via `rembg` + edge feathering + green-spill suppression, serta ekstraktor prop transparan `scripts/make_prop.py`.

### 3. Engine Motion Graphics (51 Aset Visual + 10 Gaya 2D/3D + 4 Transisi Broadcast + 10 Palet)
- **Universal Adaptive Living Worlds (`AdaptiveWorlds.tsx` + `SceneTransition.tsx`):** 7 dunia animasi hidup yang **100% adaptif lintas topik apa pun** (`adaptive-myth-buster`, `adaptive-stat-impact`, `adaptive-story-quote`, `adaptive-process-flow`, `adaptive-meter-shift`, `adaptive-duel-compare`, `adaptive-clip-cutaway`) dengan 200.000+ ikon Iconify/prop dinamis, **10 palet warna** (termasuk `kurzgesagt-cosmos` & `cartoon-pop`), dan 4 transisi broadcast ber-motion blur (`color-sweep`, `iris-portal`, `shutter-split`, `whip-slide`).
- **Animation Styles Pack (`animations/styles/`):** 10 gaya animasi warna-warni 2D/3D berbasis GSAP, Three.js, Playwright, & HyperFrames (`kurzgesagt`, `map-route`, `breakdown`, `graph`, `low-poly`, `minecraft`, `dan-koe`, `minimalistic-graphics`, `stick-figure`, `zach-d-films` / `zach-3d-films`) + font OFL self-hosted. Terintegrasi dari [artemnovitckii/claude-animation-skills](https://github.com/artemnovitckii/claude-animation-skills) (MIT License).
- **Editorial Cinema (`EditorialCinema.tsx`) & Showcase Worlds (`LivingMotionWorlds.tsx`):** Grafik elevasi dinamis Vox/Strava, kutipan kertas arsip, dial rack-focus bokeh langsung di atas video live, X-ray film lightbox, kronometer 60-tick dinamis, plus 5 showcase worlds khusus.
- **Alur Interaktif Tahap 1–4 & Hardening Pipeline (`SKILL.md` & `media_prep.py`):** Intake terpandu, daftar kandidat momen viral bernomor, probe NVENC aktual 1-frame (auto-fallback `libx264`), deteksi hard-cut ganda `HSV + grayscale MAD` + force YuNet, serta coretan `strikeText` satu baris presisi (`title` + `highlightPhrase`).
- **Fisika 12 Prinsip Animasi (`MotionPhysics.ts`):** Kurva After Effects Speed-Graph (`expoOut`, `dramaticS`, `overshoot`, `crispExit`), anticipation dip, overlapping stagger, dan **Golden Safe Canvas** ketat (`x: 88..920`, `y: 250..1390`, caption di `y: 1215`) agar aman 100% dari tombol kanan dan teks bawah TikTok/Reels/Shorts.
- **Aset Terbuka & Sound Design Adaptif Melimpah:** `@iconify/react` (200.000+ ikon vektor), `@remotion/lottie`, `roughjs`, **6 gaya caption distingtif (`captionStyle`)**, **48 stereo 48kHz SFX (6 profil: Editorial, Cartoon, Cosmic, Tech/Finance, Retro/Voxel, Drama) + 4 ambient mood bed** (`public/sfx/`), serta fetcher multi-sumber `scripts/fetch_assets.py` (Iconify, Wikimedia Commons foto & **real CC0 audio/foley `sfx`**, Pexels API, Lottie).
- **Anti-Slop Multi-Clip:** Saat membuat `>= 2 clip` dari 1 video yang sama, setiap clip otomatis dibedakan di 6 sumbu DNA (palet, `captionStyle`, engine cutaway, transisi, profil sound design, dan ritme kamera) agar tidak kembar.

---

## Prasyarat Sistem

Pastikan perangkat sudah terpasang:
1. **Python 3.10 – 3.12** (`python --version`)
2. **Node.js 20+** & **npm** (`node -v`)
3. **FFmpeg** (disarankan build lengkap dengan `libass`; NVIDIA NVENC otomatis dipakai jika ada GPU NVIDIA)
4. **Git** (`git --version`)
5. *(Opsional, sangat disarankan)* **GPU NVIDIA** (VRAM ≥ 6 GB) untuk akselerasi CUDA Whisper/PyTorch, NVENC encode, dan Vulkan RIFE/Real-ESRGAN. Tanpa GPU NVIDIA, seluruh pipeline tetap berjalan di mode CPU (`-CpuOnly` / `--cpu-only`).

---

## Cara Pemasangan

### Windows (PowerShell)
```powershell
git clone https://github.com/destadrns/nyuwan-motion.git
cd nyuwan-motion
.\scripts\install.ps1
```

Opsi tambahan:
- Pasang sekaligus untuk **semua AI agent** (Antigravity, Claude Code, Codex, Cursor):
  ```powershell
  .\scripts\install.ps1 -Target all
  ```
- Laptop tanpa GPU NVIDIA (mode CPU):
  ```powershell
  .\scripts\install.ps1 -CpuOnly
  ```
- Hanya untuk satu agent tertentu (`antigravity`, `claude`, `codex`, atau `cursor`):
  ```powershell
  .\scripts\install.ps1 -Target claude
  ```

### macOS / Linux
```bash
git clone https://github.com/destadrns/nyuwan-motion.git
cd nyuwan-motion
chmod +x scripts/install.sh
./scripts/install.sh
```
Opsi: `--target all`, `--cpu-only`, `--skip-bins`.

### Apa yang Otomatis Dikerjakan Installer?
1. Memasang dependensi Python (otomatis mendeteksi `nvidia-smi` untuk PyTorch CUDA 12.8 atau CPU) dari `requirements.txt`.
2. Memasang paket Node & Remotion (`npm install`).
3. Mengunduh binary/model runtime (`YuNet ONNX`, `DeepFilterNet3`, `Real-ESRGAN Vulkan`, `RIFE Vulkan`) ke folder lokal `bin/` via `scripts/setup_bins.py`.
4. Menghasilkan 13 file audio SFX prosedural ke `public/sfx/` via `scripts/generate_sfx.py`.
5. Menyimpan path repositori ke `~/.nyuwanlex-root` dan **menautkan (junction/symlink)** folder `skill/` langsung ke direktori skill global agent (`~/.gemini/config/skills/nyuwanlex`, dll.).
6. Menjalankan `python scripts/verify_stack.py` untuk memastikan seluruh stack sehat.

---

## Cara Penggunaan

### Cara 1: Langsung Lewat AI Agent (Paling Mudah)

Setelah pemasangan selesai, skill **`nyuwanlex`** aktif secara global di **semua workspace dan chat baru**. Cukup kirim instruksi di chat seperti:

- **Potong podcast/YouTube jadi klip 9:16 lengkap dengan motion graphic:**
  > *"Pakai skill nyuwanlex, ambil momen paling viral dari `https://youtu.be/XXXX`, buat klip 9:16 60fps dengan dunia animasi hidup dan subtitle bahasa Indonesia."*
- **Ubah gaya visual atau palet warna:**
  > *"Render ulang pakai tema `cobalt-studio` dan ganti bagian statistik jadi grafik elevasi."*
- **Buat video Faceless Explainer dari rekaman suara:**
  > *"Pakai nyuwanlex mode FacelessExplainer untuk file `voiceover.wav` ini, tema `midnight-amber`."*
- **Buat video lirik kode 3D OLED:**
  > *"Pakai nyuwanlex mode CodeLyric untuk `lagu.mp3` pakai sintaks TypeScript tema `emerald-terminal`."*

Agent akan otomatis membaca `SKILL.md` + panduan `references/` (safe-zone, 12 prinsip fisika animasi, palet, dan 50 aset adaptif), lalu menjalankan visual-gate PNG sebelum merender video final.

### Cara 2: Manual lewat CLI & Live Preview

Jalankan perintah berikut di dalam folder repositori `nyuwanlex`:

```bash
# 1. Cek kesehatan stack & typecheck
npm run verify
npm run typecheck

# 2. Preview interaktif di browser (Remotion Studio)
npm run studio

# 3. Render video demo bawaan (TalkingHead / FacelessExplainer / CodeLyric)
npm run render:talking
npm run render:explainer
npm run render:lyric
```

#### Alur Manual Klip YouTube End-to-End
```bash
# A. Download video sumber ke raw/
python scripts/media_prep.py download "https://youtu.be/VIDEO_ID" raw --max-height 1080

# B. Potong segmen pilihan (contoh: mulai 01:07:01 durasi 54 detik)
ffmpeg -y -ss 01:07:01 -i raw/VIDEO_ID.mp4 -t 54 -c:v h264_nvenc -preset p5 -cq 17 -c:a aac -b:a 192k projects/klip1/slice_16x9.mp4

# C. Reframe 9:16 smooth gimbal + directional motion blur
python scripts/media_prep.py smart-crop projects/klip1/slice_16x9.mp4 projects/klip1/slice_9x16.mp4 --stride 2 --motion-blur 1.0

# D. Bersihkan noise suara (DeepFilterNet3 48kHz + -14 LUFS)
python scripts/media_prep.py denoise projects/klip1/slice_9x16.mp4 public/media/klip1.mp4 --atten-lim 14

# E. (Opsional) Upgrade 24/25/30fps menjadi true 60fps mulus via RIFE Vulkan
python scripts/media_prep.py slowmo public/media/klip1.mp4 public/media/klip1-60fps.mp4 --fps 60 --realtime

# F. Transkripsi + timestamp per kata (Bahasa Indonesia)
python scripts/transcribe.py public/media/klip1.mp4 -o projects/klip1/words.json --lang id --model small --ass projects/klip1/subs.ass

# G. Render cepat jalur ASS (opsional, tanpa Remotion)
python scripts/media_prep.py burn-ass public/media/klip1.mp4 projects/klip1/subs.ass output/klip1-fast.mp4

# H. Atau render penuh 1080x1920 60fps dengan motion graphics Remotion
npx remotion render src/index.ts TalkingHead output/klip1.mp4 --props=projects/klip1/project.json --concurrency=8
```

#### Utilitas Aset Tambahan
```bash
# Cari / unduh 200.000+ ikon vektor Iconify
python scripts/fetch_assets.py iconify "lungs" --limit 10

# Unduh foto dokumenter CC0 Wikimedia Commons
python scripts/fetch_assets.py photo "mountain road dawn" --download-first --out public/assets/backdrops/road.jpg

# Ekstrak objek gambar menjadi PNG transparan ketat (rembg isnet-general-use)
python scripts/make_prop.py raw_prop.jpg public/assets/props/my-prop.png
```

---

## Cara Update untuk Semua Pengguna

Karena installer menautkan `skill/` secara live ke folder global agent, setiap kali repositori ini mendapat pembaruan (aset animasi baru, palet baru, perbaikan bug, atau aturan skill baru), cukup jalankan:

**Windows:**
```powershell
.\scripts\install.ps1 -Update
```

**macOS / Linux:**
```bash
./scripts/install.sh --update
```

Perintah tersebut otomatis menjalankan `git pull`, menyinkronkan dependensi baru jika ada, dan memperbarui skill global seketika tanpa perlu copy-paste manual.

---

## Struktur Repositori

```text
nyuwanlex/
├── README.md
├── LICENSE
├── package.json
├── requirements.txt
├── remotion.config.ts
├── tsconfig.json
├── skill/                                   # Sumber tunggal AI Agent Skill (ditautkan global)
│   ├── SKILL.md
│   └── references/
│       ├── animation-styles-pack.md         # Panduan 10 gaya animasi 2D/3D warna-warni & cutaway hybrid
│       ├── sound-design-pack.md             # 48 stereo SFX (6 profil), 4 ambient bed, & real CC0 foley fetcher
│       ├── motion-direction-masterclass.md  # Golden Safe Zone, 12 prinsip fisika, anti-slop
│       ├── palettes-and-assets.md           # 10 palet, 6 caption style, mood arc, katalog 51 aset visual adaptif
│       └── 22-repos-playbook.md             # Panduan teknis integrasi stack open-source
├── animations/                              # Pack 10 gaya animasi 2D/3D (MIT, Artem Novitckii)
│   ├── kit/                                 # anim.py, words.py, setup.ps1/sh, font OFL
│   └── styles/                              # kurzgesagt, map-route, breakdown, low-poly, minecraft, stick-figure, zach-d-films, dll.
├── scripts/
│   ├── install.ps1                          # Installer & updater 1-perintah Windows
│   ├── install.sh                           # Installer & updater 1-perintah macOS/Linux
│   ├── setup_bins.py                        # Auto-downloader YuNet, DeepFilterNet3, Real-ESRGAN, RIFE
│   ├── media_prep.py                        # Download, probe, smart-crop, denoise, vocals, slowmo, upscale, burn-ass
│   ├── transcribe.py                        # faster-whisper + stable-ts + pyannote + pysubs2 ASS
│   ├── segment_person.py                    # Segmentasi foreground alpha WebM full-FPS
│   ├── make_prop.py                         # Pemotong PNG transparan prop 3D/ilustrasi
│   ├── fetch_assets.py                      # Fetcher Iconify, Wikimedia, Pexels B-roll, Lottie
│   ├── generate_sfx.py                      # Generator 13 SFX studio prosedural (stdlib)
│   ├── theme_preview.py                     # Preview kontras WCAG AA 1-frame
│   └── verify_stack.py                      # Diagnosa kesehatan stack lokal
├── src/
│   ├── compositions/                        # TalkingHead, FacelessExplainer, CodeLyric
│   ├── components/                          # AdaptiveWorlds, SceneTransition, LivingMotionWorlds, EditorialCinema, MotionPhysics, Captions, dll.
│   ├── themes.ts                            # 8 palet TalkingHead, 5 preset Explainer, 6 tema OLED CodeLyric
│   └── types.ts
└── projects/demo/                           # Template JSON siap render untuk ketiga mode
```

---

## Kontribusi

Pull Request sangat terbuka untuk:
- Menambah adegan dunia animasi baru di `src/components/LivingMotionWorlds.tsx` atau `EditorialCinema.tsx`
- Menambah palet warna / tipografi baru di `src/themes.ts`
- Menambah adapter fetcher aset gratis baru di `scripts/fetch_assets.py`
- Memperbaiki kompatibilitas lintas OS / GPU di `scripts/`

Lisensi: **MIT** (lihat [LICENSE](./LICENSE)).
