<div align="center">

<img src="./docs/hero-banner.png" alt="Nyuwanlex — Studio Klip & Motion Grafis Lokal 9:16" width="100%" />

<br />

[![Remotion](https://img.shields.io/badge/Remotion_4-0B84F3?style=for-the-badge&logo=remotion&logoColor=white)](https://www.remotion.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Python](https://img.shields.io/badge/Python_3.10+-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://www.python.org/)
[![FFmpeg](https://img.shields.io/badge/FFmpeg-007808?style=for-the-badge&logo=ffmpeg&logoColor=white)](https://ffmpeg.org/)
[![MediaPipe](https://img.shields.io/badge/MediaPipe-0097A7?style=for-the-badge&logo=google&logoColor=white)](https://ai.google.dev/edge/mediapipe)
[![License: MIT](https://img.shields.io/badge/License-MIT-E2AF34?style=for-the-badge)](./LICENSE)

<br />

**AI Agent Skill & Studio Klip / Motion Graphics Lokal (9:16 · 1080×1920 · 30 fps · bt709 · −14 LUFS)**  
untuk **YouTube Shorts**, **TikTok**, dan **Instagram / Facebook Reels**.

[3 Gaya Utama (A+B+D)](#3-gaya-kinetic-utama-abd) · [Palet Adaptif](#palet-warna-adaptif-per-topik) · [Audio CC0 Asli](#sound-design-cc0-asli--anti-double-audio) · [Pipeline Cepat](#pipeline-render-cepat) · [Instalasi](#cara-pemasangan)

</div>

---

## Tentang Nyuwanlex

**Nyuwanlex** mengubah podcast panjang, video YouTube, voice-over, atau lirik lagu menjadi klip vertikal `1080×1920` tajam siap unggah secara lokal — tanpa API berbayar, tanpa mengunci branding kanal siapa pun, dan tanpa bergantung pada kuota AI image generator.

Saat intake, skill selalu menanyakan kebutuhan pengguna secara umum: sumber video/audio, jumlah klip (maks 5 per wave agar kualitas terjaga), preferensi durasi (utuh topik sampai tuntas), serta **pilihan watermark** (PNG sendiri, teks handle, dibuatkan logo transparan, atau tanpa watermark).

---

## 3 Gaya Kinetic Utama (A+B+D)

Mesin utama Nyuwanlex sekarang berbasis **Remotion 4** (`src/components/KineticMotionKit.tsx` + `src/components/KineticABDKit.tsx`) dengan transisi *whip-pan / iris / shutter* bertumpuk bermotion blur, `Card3D` berperspektif, `LightSweep`, *clip-mask reveal* per kata, *squash-and-stretch*, dan *living camera breath*:

| Gaya | Bahasa Visual | Cocok Untuk | Komponen Siap Pakai (`KineticABDKit.tsx`) |
| :--- | :--- | :--- | :--- |
| **A · `liquid-glass`** | Kaca *frosted blur* (`backdropFilter: blur(30px)`) + notifikasi melayang + dashboard bar di atas wajah penuh berwarna | Hook pembuka, finansial, bisnis, teknologi, perbandingan angka | `GlassHookPill`, `GlassLowerPill`, `GlassDashboardScene` |
| **B · `halftone-riso`** | Kertas krem bertekstur halftone cetak + teks geser 2 tinta + potret Xerox duotone + tab ticker interaktif | Opini tajam, studi kasus, esai budaya, investigasi, perbandingan 2 pilihan | `RisoCardsScene`, `RisoDossierScene` |
| **D · `cinema-mono`** | Obsidian A24 monokrom + satu aksen emas/palet topik + garis tipis editorial + display & italic serif tanpa kotak stiker | Klimaks, refleksi, daftar bertahap (*word-by-word*), pertanyaan serius, verdict akhir | `CinemaBeatScene`, `CinemaClockScene`, `CinemaListScene`, `CinemaVerdictOverlay` |

- **Tidak dijadikan default:** gaya `neo-brutal` (`C`, grid kuning neon + stiker) dan ikon 3D kartun (`3dicons`) tetap tersimpan sebagai opsi opsional saja.
- **Golden Safe Zone (`1080×1920`):** semua strip/tab/footer bawah dikunci di **`bottom >= 365px`** (`y <= 1555`) agar bebas dari caption & tombol TikTok/Shorts/Reels. Watermark otomatis menyesuaikan kontras (tinta gelap di kertas terang `halftone-riso`, putih ber-bayangan di shot gelap/A/D).
- **Subtitle Default:** `calm-clean` memakai **DM Sans 550** lokal (`public/fonts/dm-sans/DM-Sans.ttf`), tanpa kotak, disinkronkan per kata dengan waktu transkrip asli.

---

## 31 Bahasa Visual Adaptif + Mixed-Media Editorial Collage + Sub-Mograph

Selain A+B+D, seluruh **31 bahasa visual** kini tersedia sebagai komponen reusable di **`src/components/AdaptiveStyleKit.tsx`** (+ **`AdaptiveStyleKitMore.tsx`**) dan **`src/components/EditorialCollageKit.tsx`**, lengkap dengan `src/data/asiaMapData.ts` (GeoJSON Mercator asli), 8 tekstur latar berbeda (`SceneTexture` di `KineticMotionKit.tsx`: `photocopy-boil`, `film-sprocket`, `blueprint`, `pitch-turf`, `desk-mat`, `scanlines`, `runway`, `crumpled-grid`), dan **`faceCropStyle(boxW, boxH, cx, cy)`** agar crop wajah selalu pas tanpa memotong kepala:

- **Kinetic Utama (01–03):** `liquid-glass`, `halftone-riso`, `cinema-mono`
- **Multi-Speaker (04–08, 17):** `talk-show-hud` (open), `chat-banter`, `evidence-pip`, `versus-scoreboard` (open), `micro-accent`, `breaking-chyron`
- **Data & Cerita (10–13, 16, 19–20, 25):** `atlas-route-map`, `timeline-reel` (edge-faded), `studio-spec-sheet` (`blueprint`), `terminal-stream`, `market-wave`, `match-stat` (`pitch-turf` + momentum), `thermal-receipt` (`desk-mat`), `habit-heatmap` (`scanlines`)
- **Editorial & Sinematik (09, 14–15, 18, 21–24, 26–30):** `story-insert` (`crumpled-grid`), `mood-waveform`, `polaroid-memory` (`film-sprocket`), `social-thread`, `magazine-cover`, `quiz-poll` (open), `chapter-card`, `phone-call-ui` (open), `kinetic-index` (3 varian: `editorial`, `stacked-cards`, `offset-poster`), `archival-press` (`photocopy-boil`), `ticket-pass` (`runway` + stub), `kinetic-fork`, `depth-wash-quote`
- **Editorial Collage (`31` — `EditorialCollageKit.tsx`, adaptif 8 palet + opsi `60 fps`):** `editorial-collage` (`resolveCollagePalette()`, `SpotlightBackdrop`, `PaperCollageBackdrop`, `CameraDrift`, `SkillMeterBar`, `ShockwaveRing`, `CollageWhipStage`, `CollageProp`, `FlyingPaperBurst`, `StampMark`, `HighlighterTape`, `HeavyPunchWord`). Dipadukan dengan **RVM-HR** (`1080×1920`, `ratio=0.5`, guided filter `(5,5)`, edge decontamination, rim-light glow) dan hybrid aset nyata (foto publik dulu, AI prop cutout saat lebih bersih).
- **4 Metafora Non-Verbal (`src/components/VisualMetaphors.tsx`):** `BalanceScaleMetaphor`, `LeakyPipeMetaphor`, `DominoChainMetaphor`, `FillGaugeMetaphor`
- **Di atas footage (40–43, `LiveStyleKit.tsx`):** `live-sticker`, `comic-balloon`, `street-banner`, `tunnel-vision`
- **Pensiun, tetap ada untuk proyek lama:** `evidence-pip`, `story-insert`, `atlas-route-map`, `magnates-25d`, empat metafora, serta `PaperCollageScene`, `ParallaxDioramaScene`, `ZoomOutChartScene`, `MinimalBreathScene`
- **7 Sub-Mograph di Luar Kinetic (`src/components/SubMographKit.tsx`, mulus 30 fps):** `PaperCollageScene`, `ShapeMorphScene` (morph warna + crossfade ikon kontinu), `DoodleBoilOverlay`, `ParallaxDioramaScene` (4 lapis kedalaman), `ZoomOutChartScene` (FT/NYT `clipPath` kontinu), `AnalogFilmOverlay` (Super-8), dan `MinimalBreathScene`

```bash
python scripts/style_router.py projects/<slug>/c01.json projects/<slug>/c02.json --batch --speakers 2
python scripts/style_router.py --self-check
```

Router otomatis membatasi **`card` ≤ 2 berurutan** (`cards=7` dari 31 style), memisahkan `overlay-transparent` dari `full-scene`, mengeluarkan **`productionProfile`** (palet topik, `60 fps` + RVM-HR untuk `editorial-collage`, aturan anti-freeze & anti-spam SFX), dan menjaga rail aman `left/right: 64px` (`±0.6–2.0°` tilt, `textWrap: balance`).

### Target Ekspor YT Shorts & TikTok

- **Resolusi & FPS optimal:** **`1080×1920` · `30 fps` · H.264 · `yuv420p` · `bt709` · `faststart` · ~8–10 Mbps · AAC 48 kHz (`-14 LUFS`)**. Kedua platform melakukan downscale playback ke 1080p meski upload 4K diterima; pakai `60 fps` hanya bila footage sumber asli memang 60 fps. Khusus **thumbnail kustom YouTube Shorts**, gunakan **`2160×3840`**.

---

## Palet Warna Adaptif per Topik

Jangan mengunci satu palet untuk semua niche. **`scripts/adaptive_palette.py`** (dan `ADAPTIVE_PALETTES` di `KineticMotionKit.tsx`) memilih otomatis pasangan **latar terang + latar gelap** sesuai isi transkrip:

`finansial-editorial` · `kriminal-arsip` · `teknologi-sinyal` · `olahraga-arena` · `psikologi-tenang` · `hiburan-pop` · `politik-pers` · `senja-bara`

```bash
python scripts/adaptive_palette.py projects/<slug>/c01-captions.json
python scripts/adaptive_palette.py --self-check
```

---

## Sound Design CC0 Asli & Anti-Double-Audio

Nyuwanlex memakai **foley rekaman asli CC0-1.0** (`soundza/soundkit`, `48kHz` stereo WAV) — bukan beep sintetis lama — yang dipetakan otomatis ke **gaya visual & aksi animasi** lewat **`scripts/sfx_director.py`** dan **`resolveRealSfx()`** (`KineticMotionKit.tsx`). Setiap suara memakai **`syncMs`** agar transien/puncak suara mendarat tepat di frame cut atau benturan.

| Gaya / Konteks | Transisi | UI / Kartu | Aksi Spesifik | Impact / Payoff |
| :--- | :--- | :--- | :--- | :--- |
| **`liquid-glass` (A)** | `glass_sweep` (`sync 320ms`) | `glass_swipe`, `glass_tap`, `glass_notif` | `glass_chime` (`glass-ding` asli) | `deep_sub_drop` |
| **`halftone-riso` (B)** | `cloth_swish` | `paper_flip` (`sync 499ms`) | `camera_shutter` (`sync 503ms`), `key_clack`, `paper_tear` | `bass_thump` |
| **`cinema-mono` (D)** | `air_whoosh` (`sync 71ms`) | `key_clack` (pelan `0.14`) | `key_clack` (`clock-tick`) | `bass_thump`, `deep_sub_drop` |
| **Prop Literal** *(saat objek tampil)* | — | — | `money_jingle`, `register_shut`, `finger_snap` | — |

```bash
# Unduh SFX CC0 asli on-demand (cache katalog 7 hari, otomatis normalisasi 48kHz stereo WAV)
python scripts/fetch_assets.py soundza --exact book-page-flip --out public/sfx/real/paper_flip.wav

# Validasi manifest SFX, WAV, syncMs, anti-spam guard_cues(), dan peta TypeScript
python scripts/sfx_director.py --self-check

# Guard anti-double-audio: wajib semua <OffthreadVideo> sekunder muted & TalkingHead guarded
python -m unittest tests/test_audio_guard.py
```

*Generator sintetis `scripts/generate_sfx.py` (`npm run sfx`) kini hanya berfungsi sebagai cadangan offline.*

---

## Pipeline Render Cepat

1. **Tracking & Crop Sekali (`h264_nvenc` / `libx264`):** potong sumber 4K ke `1080×1920 30fps bt709` sekali memakai hasil `smart-crop` (`track.json`, YuNet ONNX + lip-motion ASD + audio RMS + anti-poster).
2. **Bundle Tunggal Ringan (`--public-dir`):** siapkan folder staging berisi junction `fonts/`, `sfx/real/`, watermark, dan MP4 klip aktif saja — mencegah Remotion menyalin ulang gigabytes arsip `public/media/` lama di setiap render.
3. **Render Batch Cepat:** 5 klip penuh (~`7,5 menit` konten `1080×1920 30fps bt709`) selesai dalam **±18 menit** dari satu bundle (`--concurrency=4 --jpeg-quality=90 --color-space=bt709`).
4. **QA Penuh & Publikasi Wajib:** periksa audio + video MP4 final (hook, tengah, penutup tuntas, zero double-audio), lalu terbitkan melalui `scripts/publish.py` (`payoff.json`, `sha256`, `ffmpeg -xerror` full decode) ke `output/<video-slug>/`.

---

## Aset Terbuka On-Demand (`scripts/fetch_assets.py`)

Semua aset diambil tanpa API key berbayar (cache lokal `~/.nyuwanlex-assets/`):

- **`soundza`** — 225 SFX CC0-1.0 rekaman asli + `syncMs` (`soundza/soundkit`).
- **`bgm`** — 1.111+ track BGM CC0-1.0 (`SoundSafari/CC0-1.0-Music`).
- **`iconify`** — 200.000+ ikon vektor SVG (`solar`, `tabler`, `ph`, `lucide`).
- **`noto` / `useanim` / `lottiefiles`** — animasi Lottie JSON.
- **`photo` / `video` / `mixkit`** — foto & B-roll berlisensi terbuka (opsional `PEXELS_API_KEY` / `PIXABAY_API_KEY`).
- **`3dicons` / `fluent3d`** *(opsional)* — ikon 3D CC0/MIT bila diminta atau cocok dengan niche ceria.

---

## Mesin Pendukung & Cadangan (Legacy V2)

- **Seleksi Momen & Validasi:** `discover_moments.py`, `rank_moments.py`, `caption_check.py`, `verify_sync.py`, `publish.py`.
- **Mode Tambahan:** `FacelessExplainer`, `CodeLyric`, `Animation Styles Pack` (10 gaya 2D/3D di `animations/`).
- **Renderer Python V2 (`production_v2.py`, `kinetic_rig.py`, `on_footage.py`):** tetap dipertahankan sebagai cadangan CPU/non-Remotion dan untuk audit `track.json` / `hands.jpg`, bukan lagi jalur utama klip kinetic modern.

---

## Prasyarat & Pemasangan

- **Python 3.10–3.12**, **Node.js 20+**, **FFmpeg + ffprobe** di `PATH`, **Git**
- *(Opsional)* GPU NVIDIA (CUDA / `h264_nvenc`)

```powershell
# Windows (PowerShell)
git clone https://github.com/destadrns/nyuwan-motion.git
cd nyuwan-motion
.\scripts\install.ps1
```

```bash
# macOS / Linux
git clone https://github.com/destadrns/nyuwan-motion.git
cd nyuwan-motion
chmod +x scripts/install.sh
./scripts/install.sh
```

Update: `.\scripts\install.ps1 -Update` (Windows) atau `./scripts/install.sh --update` (macOS/Linux).

---

## Perintah Cepat

```bash
# Cek TypeScript, audio guard, palet adaptif & SFX CC0
npm run typecheck
python -m unittest tests/test_audio_guard.py
python scripts/adaptive_palette.py --self-check
python scripts/sfx_director.py --self-check

# Preview demo A+B+D (berjalan langsung tanpa butuh file media lokal; opsional kirim videoSrc/watermarkSrc lewat --props)
npx remotion studio src/index.ts

# Bundle tunggal + render cepat
npx remotion bundle src/index.ts --out-dir=<bundle> --public-dir=<staging>
npx remotion render <bundle> KineticABDShowcase out.mp4 --color-space=bt709 --concurrency=4 --jpeg-quality=90

# Publikasi ke output/<slug>/ sesudah cek payoff.json
python scripts/publish.py projects/<slug>/render-work/<run>
```

---

## Lisensi & Atribusi

- SFX rekaman asli dari [soundza/soundkit](https://github.com/soundza/soundkit) (CC0 1.0 Universal).
- BGM dari [SoundSafari/CC0-1.0-Music](https://github.com/SoundSafari/CC0-1.0-Music) (CC0 1.0 Universal).
- Ikon 3D opsional dari [3dicons](https://3dicons.co) (CC0 1.0) dan [microsoft/fluentui-emoji](https://github.com/microsoft/fluentui-emoji) (MIT).
- Font lokal `Bricolage Grotesque`, `Instrument Serif`, `Space Mono`, dan `DM Sans` (SIL OFL).
- Kode studio Nyuwanlex dirilis di bawah lisensi **MIT** — lihat [LICENSE](./LICENSE).
