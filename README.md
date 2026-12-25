<div align="center">

<img src="./docs/hero-banner.svg" alt="Nyuwanlex — Local AI Video Clipping & Adaptive Motion Graphics Studio" width="100%" />

<br />

[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Python](https://img.shields.io/badge/Python_3.10+-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://www.python.org/)
[![React](https://img.shields.io/badge/React_19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev/)
[![Remotion](https://img.shields.io/badge/Remotion_4-0B84F3?style=for-the-badge&logo=remotion&logoColor=white)](https://www.remotion.dev/)
[![FFmpeg](https://img.shields.io/badge/FFmpeg-007808?style=for-the-badge&logo=ffmpeg&logoColor=white)](https://ffmpeg.org/)
[![Three.js](https://img.shields.io/badge/Three.js-000000?style=for-the-badge&logo=threedotjs&logoColor=white)](https://threejs.org/)
[![GSAP](https://img.shields.io/badge/GSAP-88CE02?style=for-the-badge&logo=greensock&logoColor=black)](https://gsap.com/)
[![Lottie](https://img.shields.io/badge/LottieFiles-00DDB3?style=for-the-badge&logo=lottiefiles&logoColor=black)](https://lottiefiles.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-F59E0B?style=for-the-badge)](./LICENSE)

<br />

**AI Agent Skill + Studio Video Clipping & Motion Graphics Lokal (9:16, 1080×1920, -14 LUFS)**  
untuk **YouTube Shorts**, **TikTok**, dan **Facebook / Instagram Reels**.

[Fitur Utama](#fitur-utama) · [7 Dunia Animasi Adaptif](#7-dunia-animasi-adaptif-zero-card-slop) · [Mode Produksi](#5-mode-produksi) · [Instalasi](#cara-pemasangan) · [Cara Penggunaan](#cara-penggunaan)

</div>

---

## Nyuwanlex — produksi adaptif

[Pemilihan aset dan uji dua versi](skill/references/asset-review.md) menjelaskan pipeline 4-tier (on-footage, fallback stok Openverse + Wikimedia Commons + opsional Pexels/Pixabay, cache lintas proyek `~/.nyuwanlex-assets/` cache-first dengan dedup query, kompositor 2.5D inline `"effect": "plate"` / `scripts/plate_motion.py`, serta `imageProvider` / `maxGeneratedPerBatch` opsional), mode luring, pembuatan gerak khusus dan perbandingan MP4.

Identitas visual asli Nyuwanlex mengusung bahasa **Sobekan Kertas, Selotip & 3D** (kertas sobek berserat, selotip masking, kuas stabilo serat basah, panah tinta lengkung, dan stiker die-cut **MIT Microsoft Fluent 3D** auto-cached ke `~/.nyuwanlex-assets/fluent3d/` dengan fallback offline aman), 5 `styleProfile` (`senja-bara`, `arsip-kertas`, `bahari-malam`, `kunyit-hangat`, `pandan-tenang`), 3 font OFL lokal (`Bricolage Grotesque`, `Instrument Serif Italic`, `Space Mono`; subtitle tetap `DM Sans 550`), 6 mode `onfootage` (`lapis-judul`, `busur-kompas`, `tanda-tunjuk`, `strip-suara`, `susun-tipografi`, `bilah-rana`), auto-SFX, dan sidechain BGM ducking opsional (`"duck": true` di `clip.mix`).

Ikuti [pencarian momen](skill/references/moments.md). Jalankan discover_moments.py dari transkrip utuh, periksa jendela terhadap sumber, lalu gunakan rank_moments.py untuk seleksi akhir. Render di projects/<video-slug>/render-work/<run> baru. Setelah memeriksa MP4 bersuara, ikuti [prosedur publikasi](skill/references/clip-review.md#publikasi). Hanya scripts/publish.py menulis ke output/. Untuk render.bat gunakan argumen slug sumber, misalnya render.bat rrq-hoshi-pak-ap. Satu daftar untuk satu sumber.

Gunakan python scripts/verify_stack.py --profile v2 untuk input lokal siap edit, studio untuk transkripsi dan pengunduhan, cutout untuk make_prop.py atau segment_person.py yang membutuhkan rembg.

Untuk podcast, mulai dari [alur produksi dan pemeriksaan batch](skill/references/podcast-workflow.md). Jalankan `python scripts/motion_review.py --check plan.json` sebelum render. Periksa `preflight.json` dan `review.json`. Jika `revision-required.json` muncul, perbaiki rencana atau framing sebelum menyerahkan hasil.

[Animasi di luar katalog](skill/references/motion-v4.md) aktif di renderer biasa. Agen yang mengikuti skill menggambar objek dan gerak sendiri bila tak ada kecocokan. Untuk benda sederhana, model lokal opsional bisa menyusun animasi dari dialog. Tanpa model atau jika hasilnya gagal, CLI menulis permintaan internal yang harus diselesaikan agen sebelum pengiriman. Ikuti panduan V4 untuk menjalankan `scripts/demo_v4.py` dan menguji kedua jalur.

[Visual lintas topik](skill/references/story-visuals.md) memilih insert dari transkrip, library lokal dan animasi prosedural. Openverse dapat menerima kata kunci objek publik untuk pencarian gambar. Gunakan `"online": false` untuk menonaktifkannya. Agen dapat menggambar subjek baru dengan keyframe dan bentuk vektor. Tinjau gambar dan credits.json sebelum publikasi.

[Panduan renderer, format rencana dan pemeriksaan hasil](skill/references/production-v2.md). Render 1–5 klip dari media lokal, dengan tracking pembicara, koreksi kamera per shot, subtitle bertiming kata, insert khusus dan audit batch. Setiap pemilik kanal menentukan watermark sendiri saat intake.

Uji cepat di virtual environment Python 3.10+ dengan FFmpeg dan ffprobe di PATH. Contoh ini menggunakan video sintetis dan tanpa watermark.

```bash
python -m pip install -r requirements-v2.txt
python scripts/setup_bins.py --yunet-only
python scripts/demo_adaptive.py projects/demo-auto
python scripts/production_v2.py projects/demo-auto/adaptive.json projects/demo-auto/render-work/demo-auto
python -m unittest discover -s tests
```

### Memperbarui animasi podcast

Setelah `git pull --ff-only`, pasang kembali dependensi di lingkungan Python yang dipakai agen. Gunakan `python -m pip install -r requirements-v2.txt` untuk renderer ringan atau `python -m pip install -r requirements.txt` untuk instalasi lengkap. Versi ini memakai MediaPipe dan OpenCV Contrib. Gunakan virtual environment baru jika instalasi lama masih memakai paket opencv-python. Jika skill terpasang sebagai salinan, sinkronkan kembali folder `skill/` melalui installer. Junction atau symlink mengikuti perubahan repo secara langsung.

Ikuti [analisis tangan dan kritik visual](skill/references/production-v2.md#analisis-tangan-dan-kritik-visual). Jalankan `--scout` pada plan awal, periksa gestur di crop akhir, lalu hubungkan gerak objek dengan ucapan dan adegan sisipan. Mesin memilih posisi subtitle per frasa untuk mengurangi benturan dengan tangan. Aset khusus dan watermark tiap proyek tetap milik pengguna.

Renderer memeriksa SHA-256 model YuNet, Hand Landmarker dan masking. Sebelum bekerja offline, jalankan perintah YuNet di atas, `python scripts/video_matte.py` dan satu kali `--scout` dengan akses jaringan aktif. Setelah itu gunakan `"online": false`. Deteksi tangan berjalan lokal.

## Ringkasan

**Nyuwanlex** menyatukan pipeline pemrosesan video/audio lokal berbasis AI dengan engine motion graphics prosedural **Remotion 4 + React + SVG + Lottie + Three.js/GSAP** ke dalam satu repositori utuh yang dapat dipasang sebagai **AI Agent Skill** global.

Cukup berikan link YouTube, rekaman podcast, atau skrip — Nyuwanlex mencari momen viral secara utuh dari awal hingga akhir topik, melacak pembicara aktif dengan pergerakan kamera gimbal, memilih dunia animasi yang relevan secara adaptif, lalu merender video vertikal `1080×1920` tajam siap unggah tanpa biaya langganan.

---

## Fitur Utama

- **100% Lokal, Gratis & Open-Source** — Berjalan penuh di komputer lokal (akselerasi GPU NVIDIA CUDA/Vulkan maupun mode CPU) tanpa API berbayar atau watermark paksa.
- **Active Speaker Gimbal Tracking (`smart-crop`)** — Deteksi wajah neural **YuNet ONNX** + deteksi gerak bibir (ASD) + audio RMS gating + filter Kalman **Norfair** + anti-poster/objek statis + directional motion blur.
- **Complete Topic Arc (Anti-Nanggung)** — Memotong tepat saat topik mulai dibahas hingga topik benar-benar selesai atau berpindah, bukan asal berhenti di angka 60 detik.
- **[Creative Direction](skill/references/creative-direction.md)** menjaga identitas channel sambil memeriksa pengulangan ritme, kamera, transisi dan aset. Pilih wajah, ilustrasi berbasis aksi atau bukti visual sesuai cerita. Gunakan `python scripts/verify_sync.py --batch` diikuti jalur project.json tiap klip.
- **Subtitle Kalem & Borderless** — Tipografi nyaman dibaca di layar ponsel (`DM Sans`, `Lora`, `Plus Jakarta Sans`) tanpa kotak gelap atau outline hitam tebal, aman di dalam **Golden Safe Canvas** lintas platform.
- **Master Encoding Anti-Pecah + Paket Upload 1x Copy** — Standar `1080×1920` @ `30 fps` default (Remotion `CRF 16` dan audio `320k`, V2 `CRF 16` / NVENC `CQ 19` dan audio `256k`, `yuv420p`, `bt709`, `-14 LUFS`) agar tidak blur saat dikompresi TikTok/Reels/Shorts, lengkap dengan blok copy-paste judul, deskripsi, dan hashtag nyata.

---

## 7 Dunia Animasi Adaptif (Zero Card Slop)

Nyuwanlex secara otomatis memilih gaya visual yang paling sesuai dengan konteks pembicaraan — tanpa template kaku dan tanpa kotak kartu ala presentasi web:

| Dunia Visual | Engine & Sumber Aset | Paling Cocok Untuk |
| :--- | :--- | :--- |
| **1. 3D Anatomi & Organ Hidup** | `anim-stomach-acid`, `zach-d-films` (`adaptive-clip-cutaway`), & vektor medis Lottie | Kesehatan, lambung/GERD, paru, jantung, otot, mekanisme biologis |
| **2. Fluid Liquid + 3D Clay** | `studio-fluid-clay` + `fluent3d` (**1.500+ aset 3D Clay MIT**) + fisika cairan & uap | Kopi, makanan/roti, kebiasaan harian, tidur, otak, energi |
| **3A. Real 1080p Cinema B-Roll** | `studio-broll-kinetic` + `mixkit` / Coverr (**footage 1080p asli tanpa API key**) | Visual sinematik nyata (tuangan espresso, adonan, olahraga, bisnis, kota) |
| **3B. LottieFiles Pro AE** | `living-lottie-stage` + `lottiefiles` (**ekstrak otomatis `.lottie` ke `.json`**) | Edukasi, proses kerja, ilustrasi karakter multi-layer After Effects |
| **3C. Archival Collage 35mm** | `studio-editorial-collage` + `photo` (kolase tape + pan 3D + ink arc + film leak) | Investigasi, margin bisnis, sejarah, studi kasus ala Johnny Harris / Vox |
| **4. Vox Paper & Live Ink** | `verdict-scale`, `narrative-journey-path`, `narrative-morph-shift`, `editorial-*` | Perbandingan fisika timbangan SVG, alur perjalanan, kutipan editorial |
| **5. Expressive Story / 2D-3D** | `stick-figure`, `kurzgesagt`, `map-route`, `breakdown`, `minecraft`, `graph` | Storytelling komedi, anekdot podcast, sains, dan peta rute |

---

## 5 Mode Produksi

| Mode | Sumber Input | Output |
| :--- | :--- | :--- |
| **`TalkingHead`** | Link YouTube / VOD / `.mp4` | Klip 9:16 dengan Active Speaker Tracking, 7 dunia animasi adaptif, transisi broadcast, subtitle kalem tersinkron kata, watermark transparan opsional, dan sound design adaptif. |
| **`Animation Styles Studio`** | Topik / skrip (tanpa footage) | 10 gaya animasi 2D/3D berbasis GSAP & Three.js — siap jadi video mandiri atau cutaway di `TalkingHead`. |
| **`FacelessExplainer`** | Voice-over `.wav` / `.mp3` / `.m4a` | Video edukasi 9:16 dengan 5 preset warna WCAG AA (atau warna kustom), 8 layout diagram/perbandingan/terminal, dan caption safe-zone. |
| **`CodeLyric`** | Potongan lagu / vokal | Video lirik kode OLED gelap dengan 6 tema dan 5 syntax highlighter (`TypeScript`, `Python`, `Rust`, `C++`, `Swift`). |
| **`Fast ASS Burn-In`** | Video bicara cepat | Reframe 9:16 face-locked + burn-in subtitle berkecepatan tinggi lewat `pysubs2` + FFmpeg `libass`. |

---

## Ekosistem Aset Terbuka (Tanpa API Key)

Seluruh aset visual dan audio diambil otomatis on-demand sesuai topik melalui `scripts/fetch_assets.py` dan disaring anti-duplikat oleh `scripts/asset_picker.py`:

| Kategori | Sumber Terintegrasi | Skala |
| :--- | :--- | :--- |
| **Real 1080p Stock B-Roll** | Mixkit & Coverr (`fetch_assets.py mixkit`) | Ribuan klip 1080p siap crop 9:16 |
| **Animasi Vektor Pro AE** | LottieFiles + Google Noto + MIT `useAnimations` | 1.183+ lokal & ribuan online |
| **Objek 3D Clay Sculpted** | Microsoft FluentUI Emoji 3D (`fetch_assets.py fluent3d`) | 1.500+ aset MIT |
| **Ikon & Foto Dokumenter** | Iconify + Wikimedia Commons (`iconify`, `photo`) | 200.000+ SVG & foto CC0 |
| **Audio, BGM & Foley** | 48 stereo SFX (6 profil) + 12 Mood Bed + SoundSafari CC0 BGM | 1.111+ track bebas hak cipta |

---

## Alur Kerja AI Agent (Tahap 1–4)

```mermaid
flowchart LR
    A["1. Intake & Watermark"] --> B["2. Scan & Pilih Momen Tuntas"]
    B --> C["3. Gimbal Crop, Denoise & Transkripsi"]
    C --> D["4. Desain Adaptif & Audit Sync"]
    D --> E["5. Visual Gate PNG & Render HD"]
    E --> F["6. MP4 1080p + Paket Upload 1x Copy"]
```

---

## Prasyarat Sistem

- **Python 3.10 – 3.12** (`python --version`)
- **Node.js 20+** & **npm** (`node -v`)
- **FFmpeg** (disarankan build lengkap dengan `libass`)
- **Git** (`git --version`)
- *(Opsional, disarankan)* **GPU NVIDIA** (VRAM ≥ 6 GB) untuk akselerasi CUDA Whisper, NVENC, dan RIFE/Real-ESRGAN Vulkan. Tanpa GPU NVIDIA, seluruh fitur tetap berjalan penuh di mode CPU.

---

## Cara Pemasangan

### Windows (PowerShell)

```powershell
git clone https://github.com/destadrns/nyuwan-motion.git
cd nyuwan-motion
.\scripts\install.ps1
```

Opsi tambahan:
- Pasang sekaligus ke semua AI agent (`Antigravity`, `Claude Code`, `Codex`, `Cursor`): `.\scripts\install.ps1 -Target all`
- Laptop tanpa GPU NVIDIA (mode CPU): `.\scripts\install.ps1 -CpuOnly`
- Target satu agent spesifik: `.\scripts\install.ps1 -Target claude`

### macOS / Linux

```bash
git clone https://github.com/destadrns/nyuwan-motion.git
cd nyuwan-motion
chmod +x scripts/install.sh
./scripts/install.sh
```

Opsi: `--target all`, `--cpu-only`, `--skip-bins`.

Installer secara otomatis memasang dependensi Python/Node, mengunduh model lokal (`YuNet ONNX`, `DeepFilterNet3`, `Real-ESRGAN`, `RIFE`), membuat pack SFX/BGM awal, menautkan folder `skill/` secara live ke direktori skill global agent, dan menjalankan `scripts/verify_stack.py`.

---

## Cara Penggunaan

### 1. Lewat AI Agent (Rekomendasi Utama)

Setelah instalasi selesai, skill **`nyuwanlex`** aktif secara global di semua sesi chat baru. Kirim instruksi langsung seperti:

> *"Pakai skill nyuwanlex, buatkan 3 clip dari `https://youtu.be/VIDEO_ID` dengan desain berbeda di setiap clip dan subtitle bahasa Indonesia."*

> *"Pakai nyuwanlex mode FacelessExplainer untuk `voiceover.wav` ini, tema `midnight-amber`."*

> *"Pakai nyuwanlex mode CodeLyric untuk `lagu.mp3` pakai sintaks TypeScript tema `emerald-terminal`."*

### 2. Lewat CLI & Preview Lokal

```bash
# Verifikasi stack & TypeScript
npm run verify
npm run typecheck

# Buka preview interaktif Remotion Studio di browser
npm run studio

# Ambil aset on-demand sesuai topik (tanpa API key)
python scripts/fetch_assets.py mixkit "coffee" --download-first
python scripts/fetch_assets.py lottiefiles "stomach" --download-first
python scripts/fetch_assets.py fluent3d "coffee" --download-first
python scripts/asset_picker.py --topic "coffee business margin"

# Audit sinkronisasi kata & aturan anti-slop sebelum render
python scripts/verify_sync.py projects/<slug>/project.json
```

---

## Cara Update

Karena folder skill tertaut langsung (*symlink/junction*) ke agent global, pembaruan cukup satu perintah:

```powershell
# Windows
.\scripts\install.ps1 -Update
```

```bash
# macOS / Linux
./scripts/install.sh --update
```

---

## Kontribusi & Lisensi

Pull Request terbuka untuk penambahan dunia animasi baru, palet warna, adapter fetcher aset gratis, maupun peningkatan pipeline lintas OS/GPU.

Sebagian paket gaya 2D/3D diintegrasikan dari [artemnovitckii/claude-animation-skills](https://github.com/artemnovitckii/claude-animation-skills) (MIT License).

Dirilis di bawah lisensi **MIT** — lihat [LICENSE](./LICENSE).
