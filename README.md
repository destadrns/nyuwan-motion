<div align="center">

<img src="./docs/hero-banner.png" alt="Nyuwanlex — Studio Klip & Motion Grafis Lokal 9:16" width="100%" />

<br />

[![Python](https://img.shields.io/badge/Python_3.10+-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://www.python.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Remotion](https://img.shields.io/badge/Remotion_4-0B84F3?style=for-the-badge&logo=remotion&logoColor=white)](https://www.remotion.dev/)
[![FFmpeg](https://img.shields.io/badge/FFmpeg-007808?style=for-the-badge&logo=ffmpeg&logoColor=white)](https://ffmpeg.org/)
[![MediaPipe](https://img.shields.io/badge/MediaPipe-0097A7?style=for-the-badge&logo=google&logoColor=white)](https://ai.google.dev/edge/mediapipe)
[![License: MIT](https://img.shields.io/badge/License-MIT-E2AF34?style=for-the-badge)](./LICENSE)

<br />

**AI Agent Skill & Studio Video Clipping / Motion Graphics Lokal (9:16 · 1080×1920 · 30 fps · bt709 · −14 LUFS)**  
untuk **YouTube Shorts**, **TikTok**, dan **Instagram / Facebook Reels**.

[Identitas Visual](#identitas-visual-kinetic-typography-core) · [Fitur Utama](#fitur-utama) · [Pipeline Aset 4-Tier](#pipeline-aset-4-tier-provider-agnostic) · [Instalasi](#cara-pemasangan) · [Penggunaan](#cara-penggunaan)

</div>

---

## Tentang Nyuwanlex

**Nyuwanlex** mengubah podcast panjang, video YouTube, voice-over, atau lirik lagu menjadi klip vertikal `1080×1920` tajam siap unggah secara lokal — tanpa API berbayar dan tanpa mengunci branding kanal siapa pun.

Saat intake, skill selalu menanyakan kebutuhan pengguna secara umum: sumber video/audio, jumlah klip (maks 5 per wave agar kualitas terjaga), preferensi durasi, serta **pilihan watermark** (pakai file PNG sendiri, teks handle, dibuatkan logo transparan, atau tanpa watermark).

---

## Identitas Visual: Kinetic Typography Core

Nyuwanlex adalah mesin **Kinetic Typography** asli (nol `rounded_rectangle` card, nol HUD neon/glow) dengan **mask-reveal per kata dari baseline tak terlihat**, **motion blur shutter 180° searah kecepatan** (0 px saat berhenti), **living hold drift** (nafas halus selama ditahan), **optical grain match**, dan opsi `"replaceCaption": true` saat beat kinetik menggantikan subtitle bawah. Elemen kolase (*sobekan kertas, selotip masking, stiker die-cut MIT Microsoft Fluent 3D*) tetap tersedia sebagai **aksen opsional** via `"variant"`.

<p align="center">
  <img src="./docs/modes-showcase.jpg" alt="6 mode on-footage Nyuwanlex: lapis-judul, busur-kompas, tanda-tunjuk, strip-suara, susun-tipografi, bilah-rana" width="100%" />
</p>

### 10 Koreografi Kinetic Camera Rig (`scripts/kinetic_rig.py`) — Adaptif Berbasis Konteks

Aktifkan `"rigStyle": "auto"` pada beat `onfootage` untuk memilih koreografi 2.5D CPU cepat sesuai isi ucapan (*bukan gilir acak*; nol kartu, nol glow neon):

<p align="center">
  <img src="./docs/rig-styles-showcase.jpg" alt="10 style kinetic camera rig Nyuwanlex: hentak-panggung, geser-rel, fokus-lensa, susun-arsip, sorot-pukul, belah-bidang, terowong-kata, papan-balik, lintas-sorot, kolase-tangan" width="100%" />
</p>

`hentak-panggung` (whip-pan + slam + shake) · `geser-rel` (pan datum horizontal) · `fokus-lensa` (slow-burn tracking) · `susun-arsip` (Swiss grid `01/02/03`) · `sorot-pukul` (hard-snap hook cepat) · `belah-bidang` (split-mask slicing) · `terowong-kata` (depth-zoom tunnel) · `papan-balik` (split-flap angka/tahun) · `lintas-sorot` (scroll highlight kalimat) · `kolase-tangan` (aksen sobekan kertas + 3D opsional maks `1×/klip`).

### 6 Mode On-Footage (`scripts/on_footage.py`) — Kinetic Default + Opsi Aksen

| Mode | Default Kinetik & Opsi `variant` | Cocok Untuk |
| :--- | :--- | :--- |
| **`lapis-judul`** | **`bare`** *(kinetik bersih di belakang kepala)* · `stabilo` · `poster` · `paper` | Pembuka hook, angka utama, judul bab |
| **`busur-kompas`** | **`steps`** *(angka serif `01/02/03` + garis progres)* · `stickers` · `paper` | Hitungan berurutan, 3 langkah, perbandingan |
| **`tanda-tunjuk`** | **`arrow`** *(teks kinetik + panah lengkung)* · `paper` | Penanda tokoh, lokasi, detail penting |
| **`strip-suara`** | **`editorial`** *(angka serif + stabilo aktif)* · `bar` · `paper` | Daftar angka, fakta singkat, penekanan suara |
| **`susun-tipografi`** | **`brush`** *(lead italic + kuas stabilo)* · `minimal` · `paper` | Punchline, kontras, frasa kunci |
| **`bilah-rana`** | **`wipe`** *(sapuan tinta blur horizontal + label)* · `paper` | Transisi tegas tanpa memutus shot |

*Alias mode lama (`behind-stack`, `halo-arc`, `callout-leader`, `hud-pill`, `type-cluster`, `wipe-bar`) tetap kompatibel.*

### 5 Profil Gaya Channel (`styleProfile`) & Tipografi Lokal

- **Preset warna & kurva gerak asli:** `senja-bara` (`#E85A34`), `arsip-kertas` (`#C97A2B`), `bahari-malam` (`#48A9A6`), `kunyit-hangat` (`#E2AF34`), `pandan-tenang` (`#5FA882`).
- **Font OFL lokal (`public/fonts/nyuwan/`):** **Bricolage Grotesque** (display), **Instrument Serif Italic** (catatan/nomor), **Space Mono** (indeks teknis). Subtitle dialog selalu kalem dan borderless memakai **DM Sans 550**.
- **Anti-autopilot batch:** pembuka `lapis-judul` dibatasi **maks 40%** untuk batch `>= 3` klip, jangkar terkunci per beat (deadzone 60 px agar tidak bergetar saat mengangguk), dan advisory cutaway muncul bila dialog memuat angka/proses.

---

## Fitur Utama

- **Tracking Pembicara Aktif & Anti-Poster (`smart-crop`):** YuNet ONNX + lip-motion ASD + audio RMS + filter Norfair + deteksi objek/poster diam. Shot podcast 4 orang otomatis satu pembicara penuh (`"speakerCount": 4`).
- **Ketuntasan Cerita Wajib (`discover_moments.py` + `rank_moments.py`):** mulai tepat di kalimat pembuka topik dan berakhir setelah jawaban, punchline, atau tawa tuntas. `scripts/publish.py` memeriksa `payoff.json` + sidik file + decode penuh sebelum menulis ke `output/<video-slug>/`.
- **Cutaway 2.5D Inline (`effect: "plate"`):** cantumkan foto/stok/pelat langsung di `clip.scenes`; `production_v2.py` otomatis merender ke durasi frame presisi (`dolly`, `spotlight`, `impact-beats`, `beam-reveal`), mewarisi `styleProfile.accent`, tanpa fade-to-black (`join: "blur"`/`"mist"`/`"develop"`/`"cut"`).
- **Audio Studio:** auto-SFX halus (`whoosh`, `sub`, `click`, `air`), normalisasi `-14 LUFS`, dan **sidechain BGM ducking** opsional (`"duck": true` di `clip.mix`) memakai FFmpeg `sidechaincompress`.
- **Render Cepat & Anti-Pecah:** deteksi otomatis **`h264_nvenc` (`CQ 19`)** dengan fallback **`libx264` (`CRF 16`)**, cache `prep-{pkey}` untuk `edit.mp4` + `track.json`, cache gestur tangan, LRU sprite cache untuk 30 fps, pre-encode guard untuk shot-cut/split-screen, serta tag warna **`bt709` lengkap**.
- **Sinkronisasi Ucapan Otomatis (`caption_check.py`):** mendengarkan ulang audio edit dan memverifikasi setiap baris subtitle (`--lang auto`; ucapan asing diterjemahkan ke Indonesia dengan teks asli di `spoken`).
- **5 Mode Produksi:** `TalkingHead` (Python V2 atau Remotion), `Animation Styles Studio` (10 gaya 2D/3D), `FacelessExplainer`, `CodeLyric`, dan `Fast ASS Burn-In`.
- **Paket Upload Netral 1× Copy:** judul (maks 60 karakter) + hashtag relevan tanpa mematenkan nama kanal tertentu.

---

## Pipeline Aset 4-Tier (Provider-Agnostic)

Berjalan konsisten lintas agen (**Claude Code, Codex, Cursor, Antigravity**) tanpa bergantung satu layanan berbayar:

1. **Tier 1 — On-Footage Lokal (`0` kuota AI):** 6 mode Sobekan Kertas, Selotip & 3D + stiker **MIT Microsoft Fluent 3D** (1.500+ PNG, di-cache otomatis ke `~/.nyuwanlex-assets/fluent3d/` dengan fallback vektor offline aman).
2. **Tier 2 — Stok Berlisensi Gratis + Cache-First:** `find_public()` mencari berurutan di **Openverse** (CC0/PDM), **Wikimedia Commons** (termasuk `thumb.wikimedia.org`, tanpa API key), lalu opsional **Pexels** (`PEXELS_API_KEY`) dan **Pixabay** (`PIXABAY_API_KEY`). Hasil terverifikasi otomatis tersimpan di `~/.nyuwanlex-assets/` (`NYUWANLEX_ASSETS_DIR`), dipakai ulang sebelum memanggil jaringan, dan didedup lintas query.
3. **Tier 3 — AI Image Provider Opsional:** atur `"imageProvider": "auto" | "openai" | "fal" | "comfyui" | "none"` dan `"maxGeneratedPerBatch": 2` lewat `scripts/image_providers.py` (stdlib HTTP tanpa paket tambahan; env opsional `OPENAI_API_KEY`, `FAL_KEY`, `COMFYUI_URL`).
4. **Tier 4 — Tipografi / Data / Remotion:** untuk perbandingan angka, alur, atau animasi khusus (`noto-*` / `ua-*` Lottie, Iconify 200k SVG, Mixkit/Coverr 1080p B-roll, SoundSafari 1.111+ BGM CC0).

> Dilarang mengganti adegan atmosferik/bercerita dengan gambar primitif `PIL.ImageDraw` polos.

---

## Prasyarat Sistem

- **Python 3.10 – 3.12** & **Node.js 20+**
- **FFmpeg + ffprobe** di `PATH` (disarankan build lengkap dengan `libass`)
- **Git**
- *(Opsional)* **GPU NVIDIA** (CUDA / NVENC / Vulkan) untuk percepatan Whisper, encoding `h264_nvenc`, dan Real-ESRGAN/RIFE. Mode CPU tetap berjalan penuh.

---

## Cara Pemasangan

### Windows (PowerShell)

```powershell
git clone https://github.com/destadrns/nyuwan-motion.git
cd nyuwan-motion
.\scripts\install.ps1
```

Opsi: `-Target all` (pasang ke semua agent: Antigravity, Claude Code, Codex, Cursor), `-Target claude`, `-CpuOnly`.

### macOS / Linux

```bash
git clone https://github.com/destadrns/nyuwan-motion.git
cd nyuwan-motion
chmod +x scripts/install.sh
./scripts/install.sh
```

Opsi: `--target all`, `--cpu-only`, `--skip-bins`.

### Cek Lingkungan & Update

```bash
# Cek dependensi renderer V2, mediapipe, font OFL lokal, hardware NVENC, dan flag env opsional
python scripts/verify_stack.py --profile v2

# Update repo + sinkronisasi skill (gunakan -Update / --update)
.\scripts\install.ps1 -Update     # Windows
./scripts/install.sh --update     # macOS / Linux
```

---

## Cara Penggunaan

### 1. Lewat AI Agent (Utama)

Setelah dipasang, skill **`nyuwanlex`** aktif global di sesi chat baru:

> *"Pakai skill nyuwanlex, buatkan 3 clip dari `https://youtu.be/VIDEO_ID` dengan subtitle Indonesia."*

> *"Pakai nyuwanlex mode FacelessExplainer untuk `voiceover.wav` ini."*

> *"Pakai nyuwanlex mode CodeLyric untuk `lagu.mp3` pakai sintaks TypeScript."*

### 2. Lewat CLI

```bash
# Preflight rencana podcast & deteksi pengulangan/variasi pembuka
python scripts/motion_review.py --check projects/<slug>/plan.json

# Scout awal (tracking + analisis tangan hands.jpg + aset)
python scripts/production_v2.py projects/<slug>/plan.json projects/<slug>/render-work/scout1 --scout

# Render final V2 (otomatis pilih h264_nvenc CQ 19 atau libx264 CRF 16)
python scripts/production_v2.py projects/<slug>/plan.json projects/<slug>/render-work/final-01

# Publikasi ke output/<slug>/ setelah tinjauan MP4 bersuara & payoff.json
python scripts/publish.py projects/<slug>/render-work/final-01

# Uji otomatis seluruh pipeline & TypeScript
python -m unittest discover -s tests -q
npm run typecheck
```

---

## Kontribusi & Lisensi

Pull Request terbuka untuk pengembangan gaya animasi baru, preset editorial, fetcher aset berlisensi gratis, dan peningkatan lintas OS.

- Aset 3D ikon diambil on-demand dari [microsoft/fluentui-emoji](https://github.com/microsoft/fluentui-emoji) (MIT License) dan disimpan di cache lokal pengguna (di luar Git).
- Paket gaya 2D/3D mengintegrasikan sebagian template dari [artemnovitckii/claude-animation-skills](https://github.com/artemnovitckii/claude-animation-skills) (MIT License).
- Font lokal `Bricolage Grotesque`, `Instrument Serif`, `Space Mono`, dan `DM Sans` berlisensi **SIL Open Font License (OFL)**.

Dirilis di bawah lisensi **MIT** — lihat [LICENSE](./LICENSE).
