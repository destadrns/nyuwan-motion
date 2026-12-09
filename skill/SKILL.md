---
name: nyuwanlex
description: >-
  Nyuwanlex: AI video clipper & motion-graphics studio lokal 9:16 (1080x1920, 60fps, -14 LUFS)
  untuk YouTube Shorts, TikTok, dan Reels. Dipandu bertahap Tahap 1-4: tanya bahan/link & jumlah clip,
  tawarkan daftar momen viral bernomor, susun rencana motion graphics & caption, lalu render MP4 60fps
  siap upload. Gunakan untuk potong podcast/YouTube, Faceless Explainer, atau Code Lyric.
---

# Nyuwanlex: intake → pilih momen/ide → rencana motion → render MP4 60fps

Output: video vertikal `1080×1920`, `60fps`, audio `-14 LUFS` stereo (DeepFilterNet3), gimbal face-tracking mulus (`YuNet` + `Norfair` + dual `HSV+MAD` cut detection + directional motion blur), **7 dunia animasi hidup universal adaptif lintas topik (`AdaptiveWorlds.tsx`, termasuk `adaptive-clip-cutaway`)** dengan transisi broadcast motion-blur (`SceneTransition.tsx`), **10 gaya animasi 2D/3D warna-warni (`animations/styles/`: Kurzgesagt, Map Route 3D, Exploded Breakdown 3D, Low-Poly PS1, Minecraft Voxel, Stick-Figure, Zach-3D-Films, Graph, Dan Koe, Minimalistic)**, overlay editorial Vox/Johnny Harris (`EditorialCinema.tsx`), **10 palet warna**, **6 gaya caption distingtif (`captionStyle`)**, serta **48 stereo SFX adaptif (6 profil gaya) + 4 ambient mood bed + real CC0 foley fetcher** — 100% lokal via Python + FFmpeg + Remotion 4 + Three.js/GSAP.

> **Studio Root (`<NYUWANLEX_ROOT>`):** Baca path di `~/.nyuwanlex-root` atau folder induk skill ini. Jalankan semua perintah `python scripts/...`, `python animations/...`, dan `npx remotion ...` dari `<NYUWANLEX_ROOT>`.
> **Referensi Teknis (baca saat perlu):** [animation-styles-pack.md](./references/animation-styles-pack.md) · [sound-design-pack.md](./references/sound-design-pack.md) · [motion-direction-masterclass.md](./references/motion-direction-masterclass.md) · [palettes-and-assets.md](./references/palettes-and-assets.md) · [22-repos-playbook.md](./references/22-repos-playbook.md)

---

## Aturan Utama
- **Golden Safe Canvas (`1080×1920`):** Semua judul, angka, grafik, dan verdict wajib di dalam `x: 88..920`, `y: 250..1390`; caption di `y: 1215..1375` (aman dari header atas, rail tombol kanan `160px`, dan teks bawah `510px` TikTok/Reels/Shorts).
- **Motion Hidup, Organik & 100% Adaptif Sesuai Ucapan:** Tidak perlu dipaksa slot awal/tengah/akhir secara kaku—masukkan motion graphics di **momen yang pas secara cerita** DAN **visualnya wajib nyambung persis dengan yang sedang diucapkan pembicara** pada detik itu.
  - **UTAMAKAN 7 Dunia Adaptif Universal (`AdaptiveWorlds.tsx`) + 10 Gaya Animasi 2D/3D (`animations/styles/`):** `adaptive-myth-buster`, `adaptive-stat-impact`, `adaptive-story-quote`, `adaptive-process-flow`, `adaptive-meter-shift`, `adaptive-duel-compare`, dan `adaptive-clip-cutaway` (untuk menyisipkan potongan 2.5–4.5 detik hasil render `kurzgesagt`, `map-route`, `breakdown`, `low-poly`, `minecraft`, `graph`, `dan-koe`, `minimalistic-graphics`, `stick-figure`, atau `zach-d-films` langsung ke dalam `TalkingHead` dengan `SceneTransition`!). Lihat [animation-styles-pack.md](./references/animation-styles-pack.md).
  - **DILARANG asal pakai `world-*` spesifik (`LivingMotionWorlds.tsx`):** Adegan `world-cycling-collapse`, `world-warm-tea`, `world-oxygen-drain`, `world-xray-scanner`, `world-marathon-tape` HANYA boleh dipakai jika topik video benar-benar sesuai (sepeda/teh/paru/rontgen/lari). Untuk topik lain (gizi/micin, tidur, psikologi, finansial, teknologi, bisnis, dst.), WAJIB pakai `adaptive-*` atau komponen editorial/data yang sudah dibungkus `SceneTransition` (`editorial-pointer`, `editorial-paper-quote`, `editorial-rack-dial`, `editorial-elevation`, `editorial-victory-chrono`, `verdict-scale`, `timeline-journey`, `growth-chart`, `notif-stack`) + cari ikon relevan via `scripts/fetch_assets.py iconify "<kata>"`.
- **Durasi Cutaway Singkat & Prioritas Wajah Pembicara:** Setiap cutaway full-screen (`adaptive-*`, `world-*`, `verdict-scale`, `timeline-journey`, `growth-chart`) wajib singkat & punchy: **`2.5–4.5 detik` maksimal** (dilarang menahan cutaway `>5 detik` sampai pembicara terasa hilang tertimpa grafis). Jaga minimal **70–80% total durasi klip** tetap menampilkan wajah & ekspresi pembicara (gunakan overlay ringan non-blocking seperti `editorial-pointer`, `editorial-ticker`, atau `editorial-rack-dial` bila butuh durasi lebih panjang).
- **Sound Design Adaptif (WAJIB Sesuai Latar Visual):** Jangan pakai `whoosh`/`pop`/`slam` generik yang sama untuk semua video! Pilih 1 dari **6 Profil Sound Design** di [sound-design-pack.md](./references/sound-design-pack.md) (`editorial`, `cartoon`, `cosmic`, `tech`, `retro`, `drama`) + opsional `bgBed` halus (`volume: 0.08–0.13`) agar suara transisi, foley, dan atmosfer menyatu dengan gaya visual clip (atau unduh foley nyata CC0 via `python scripts/fetch_assets.py sfx "<kata>" --download-first`).
- **ANTI-SLOP MULTI-CLIP (WAJIB saat diminta `>= 2 clip` dari 1 video / 1 permintaan):** DILARANG KERAS mendaur ulang formula desain yang sama antar clip dalam satu batch! Setiap clip WAJIB memiliki **identitas editing berbeda di seluruh 6 Sumbu DNA**:
  1. **`theme` (Palet Warna):** wajib beda total per clip (misal Clip 1 `editorial-ivory` vs Clip 2 `kurzgesagt-cosmos` vs Clip 3 `cartoon-pop` / `monochrome-ink` / `cobalt-studio`).
  2. **`captionStyle` (Tipografi Subtitle):** wajib beda per clip (`bold-pop`, `editorial-serif`, `glass-pill`, `karaoke-box`, `kinetic-minimal`, `pixel-arcade`).
  3. **Arsitektur Cutaway & Engine Visual:** wajib beda keluarga visual (misal Clip 1 fokus **Documentary Editorial + 2D/3D Pack** seperti `graph`/`map-route`/`breakdown` via `adaptive-clip-cutaway` + `editorial-*`; Clip 2 fokus **Vibrant Cosmic/Cartoon World** + `behindHead` occlusion + `adaptive-myth-buster`/`adaptive-meter-shift`; Clip 3 fokus **Minimalist Dan Koe / Kinetic Callout**). Dilarang mengulang urutan komponen overlay yang identik!
  4. **Signature Transisi Utama:** wajib beda pasangan (`whip-slide` + `shutter-split` vs `iris-portal` + `color-sweep`).
  5. **Profil Sound Design & `bgBed`:** wajib beda paket audio per clip (misal Clip 1 `editorial` + `bed_editorial_room` vs Clip 2 `cosmic`/`tech`/`cartoon` + `bed_cosmic_drone`/`bed_lofi_warm`).
  6. **Ritme Kamera:** wajib beda dinamika (`slow-drift` + `zoom-out` dokumenter tenang vs `punch-in` + `impact-shake` + `whip-blur` cepat).
- **Anti-Slop Visual & Transisi Wajib Mulus:** Dilarang tempel slide statis `.jpg`, hard-cut kaku tanpa transisi, atau kotak gelap generik berulang. Variasikan `transition` antar cutaway (`color-sweep` → `iris-portal` → `shutter-split` → `whip-slide`) dan warna `mood` (`neutral` → `tension` → `danger` → `victory`) agar klip terasa berwarna dan mengalir organik.
- **Anti-Tabrak Kepala & Coretan Presisi:** Ukur bounding box wajah pakai YuNet sebelum menaruh callout. Set `"behindHead": []` dan `"foregroundWindows": []` saat tidak dipakai agar `defaultProps` tidak bocor. Untuk `editorial-pointer` / `kinetic-callout` dengan `strikeText: true`, pisahkan `title` + `highlightPhrase` agar coretan merah tepat memotong tengah kata yang dicoret.
- **Jangan Taruh VOD Mentah di `public/`:** Simpan download mentah hanya di `raw/`. Hanya klip siap pakai (`public/media/<slug>.mp4`) yang masuk `public/`.
- **Proofread Caption & Visual Gate Wajib:** Koreksi typo Whisper sambil menjaga timestamp `stable-ts`. Selalu cek 4–6 still PNG via `read_file` sebelum render final.
- **Ikuti Tahap 1–4 Berurutan:** Jangan lompat langsung render sebelum user memilih bahan, jumlah clip, dan momen (kecuali user eksplisit menulis *"langsung kerjakan / auto pilih"*).

---

## Tahap 1: Intake (selalu pertama)
Jika user belum memberi semua info, tanyakan singkat (pakai `ask_question` atau teks ringkas):

1. **Mulai dari mana?**
   - **Sudah punya link YouTube / VOD / file video `.mp4`** → minta link atau path file (→ lanjut Tahap 2).
   - **Sudah punya voiceover / skrip (`FacelessExplainer`)** → minta audio/skrip (→ lanjut Tahap 3).
   - **Sudah punya potongan lagu / lirik (`CodeLyric`)** → minta audio + lirik + bahasa kode (→ lanjut Tahap 3).
   - **Ingin animasi 2D/3D warna-warni tanpa footage (`Animation Styles Pack`)** → pilih gaya (`kurzgesagt`, `map-route`, `breakdown`, `graph`, `low-poly`, `minecraft`, `dan-koe`, `minimalistic-graphics`, `stick-figure`, `zach-d-films`) lalu baca [animation-styles-pack.md](./references/animation-styles-pack.md) dan `animations/styles/<style>/SKILL.md`.
   - **Belum punya video / butuh ide konten dulu** → tanyakan niche/topik (→ lanjut Tahap 2B untuk 10 ide konten).
2. **Mau buat berapa clip?** (contoh: `1 clip`, `3 clip`, atau `5 clip` sekaligus).
3. **Preferensi durasi & gaya?** (default: `45–65 detik`, mode `TalkingHead` full motion graphics atau `Fast ASS` cepat; tema warna auto sesuai mood atau pilih dari 10 tema termasuk `kurzgesagt-cosmos` & `cartoon-pop`).

*(Jika user sudah kirim link YouTube + minta langsung jalan, catat default `1 clip, 45–75 detik, TalkingHead`, lalu langsung masuk Tahap 2.)*

---

## Tahap 2: Pilih Momen Viral / Ide Konten

### Jalur 2A — Dari Link YouTube / Video Panjang
1. **Download & probe ke `raw/`:**
   ```bash
   python scripts/media_prep.py download "<url>" raw --max-height 1080
   python scripts/media_prep.py probe "raw/<id>.mp4"
   ```
2. **Scan transkrip cepat (hemat bandwidth untuk video panjang / livestream `> 20 menit`):**
   - Jalankan `python scripts/media_prep.py scan "<URL>" raw` dulu (tanpa download video! ~5 detik: ambil durasi, chapters, `heatmapPeaks` *Most Replayed*, & auto-subtitle `.vtt`).
   - Jika video `> 20 menit`, **JANGAN download video full**:
     - Jika ada auto-sub / heatmap → scan langsung & tawarkan kandidat di langkah 3.
     - Jika URL punya `&t=...` atau user sebut menit incaran → langsung download segmen incaran dengan `python scripts/media_prep.py download "<URL>" raw --section "HH:MM:SS-HH:MM:SS" --name "<slug>"`.
     - Setelah user pilih klip di Tahap 2, download HD **hanya potongan terpilih** pakai `--section` (buffer ±5 detik).
   - Jika tidak ada subtitle YouTube & user ingin scan penuh, fallback download audio-only ringan (`m4a`) lalu `faster-whisper` (`vad_filter=True`).
3. **Tawarkan daftar kandidat momen bernomor** (jumlah kandidat = minimal `jumlah clip diminta + 2`, maksimal 10). Setiap kandidat wajib memuat:
   - **Judul singkat** (5–8 kata, bikin penasaran).
   - **Timestamp & estimasi durasi** (contoh: `00:06:57–00:08:10 · 72s`).
   - **Hook line** (kalimat pembuka 2 detik pertama).
   - **Inti / Payoff** (quote, plot twist, atau insight penutup).
   - **Momen visual terbaik** (2–3 beat yang bakal dianimasikan).
4. **Minta user memilih:** *"Pilih nomor mana saja yang mau dibuat (misal: `1, 3, 4`), atau ketik `cari lagi`."*
   *(Jika user sejak awal minta *"langsung kerjakan"*, pilih kandidat #1 terkuat dan langsung lanjut Tahap 3.)*

### Jalur 2B — Belum Punya Video (Butuh Ide Konten `FacelessExplainer` / `TalkingHead`)
Berikan tepat **10 ide konten bernomor** sesuai niche user (masing-masing: Judul, Hook Line, Payoff, Visual Beat, dan rekomendasi format `FacelessExplainer` / `TalkingHead`). Minta user pilih nomor → bantu susun skrip (target ~3.5 kata/detik) + minta upload rekaman/voiceover → lanjut Tahap 3.

---

## Tahap 3: Rencana Motion Graphics & Persiapan Clip
Untuk setiap clip yang dipilih user di Tahap 2:

### 3.1 Potong, Gimbal Smart-Crop, Denoise & Transkripsi
```bash
# 1. Potong segmen pas mulai kalimat hook (buang sisa kalimat sebelumnya)
ffmpeg -y -ss <START> -i "raw/<id>.mp4" -t <DUR> -c:v libx264 -preset fast -crf 17 -pix_fmt yuv420p -c:a aac -b:a 192k "projects/<slug>/slice_16x9.mp4"

# 2. Reframe 9:16 gimbal face-lock + directional motion blur (dual HSV+MAD scene-cut lock)
python scripts/media_prep.py smart-crop "projects/<slug>/slice_16x9.mp4" "projects/<slug>/slice_9x16.mp4" --stride 2 --motion-blur 1.0

# 3. Bersihkan suara studio (DeepFilterNet3 48kHz + -14 LUFS stereo)
python scripts/media_prep.py denoise "projects/<slug>/slice_9x16.mp4" "public/media/<slug>.mp4" --atten-lim 14

# 4. Transkripsi presisi per kata + ekspor ASS safe-zone
python scripts/transcribe.py "public/media/<slug>.mp4" -o "projects/<slug>/words.json" --lang id --model small --max-words 4 --max-chars 22 --ass "projects/<slug>/subs.ass"
```
*(Opsional: jika sumber 24/25/30fps, jalankan `python scripts/media_prep.py slowmo "public/media/<slug>.mp4" "public/media/<slug>-60fps.mp4" --fps 60 --realtime`.)*

### 3.2 Ukur Face Bounds & Susun `projects/<slug>/project.json`
- Ukur posisi wajah `x..y` di beberapa timestamp pakai YuNet agar callout selalu masuk ruang negatif terbuka.
- Proofread seluruh caption dari `words.json` (perbaiki istilah/typo Whisper, pertahankan timestamp exact).
- Susun beat visual di `project.json` mengikuti **aliran cerita video** (bukan slot waktu kaku, dan jangan numpuk di satu titik saja), selalu pilih ikon Iconify (`iconifyIcon` / `leftIcon` / `rightIcon` / `items[].icon`) atau prop yang benar-benar mewakili kata yang diucapkan pembicara, serta variasikan `transition` (`color-sweep`, `iris-portal`, `shutter-split`, `whip-slide`):
  - **Saat ada klaim/mitos yang dibantah:** `adaptive-myth-buster` (cutaway penuh dengan scanner wipe + `leftIcon`/`rightIcon` sesuai topik) atau `editorial-pointer` / `kinetic-callout` (`title` + `highlightPhrase` untuk `strikeText: true` di atas live speaker) + `punch-in`.
  - **Saat pembicara menyebut angka, harga, statistik, atau gejala:** `adaptive-stat-impact` (`fromNum`→`toNum`, `prefix`, `unit`, `iconifyIcon`), `adaptive-meter-shift` (transisi meteran naik/turun), `editorial-rack-dial`, `editorial-elevation`, atau `notif-stack` / `progress-card`.
  - **Saat ada kutipan kuat atau analogi:** `adaptive-story-quote` (`surface: "paper"` atau mood gelap + `highlightPhrase` + `iconifyIcon`), `editorial-paper-quote`, atau `prop-float`.
  - **Saat membandingkan A vs B / pro vs kontra:** `adaptive-duel-compare` (`leftIcon`, `rightIcon`, `leftTitle`, `rightTitle`) atau `verdict-scale` (sudah dibungkus `SceneTransition`).
  - **Saat ada mekanisme bertahap / kronologi / kesimpulan:** `adaptive-process-flow` (`items[].icon` + `time` + `label` + `detail`), `timeline-journey`, `growth-chart`, atau `editorial-victory-chrono`, dipadukan `cameraBeats` & SFX (`whoosh`, `pop`, `slam`, `riser`, `chime`) seperlunya agar ritme klip terasa hidup.
  - **Saat momen butuh cutaway 3D / ilustrasi warna-warni tingkat lanjut:** Render klip 2.5–4.5 detik lewat `python animations/styles/<style>/build.py` (`kurzgesagt`, `map-route`, `breakdown`, `low-poly`, `minecraft`, `graph`, `dan-koe`, `minimalistic-graphics`), simpan ke `public/media/<cutaway>.mp4`, lalu sisipkan lewat `adaptive-clip-cutaway` (`clipSrc`, `transition`).

### 3.3 Konfirmasi Rencana (Singkat + Tabel Perbedaan DNA Multi-Clip)
Tampilkan ringkasan 1 blok per clip (`theme`, `captionStyle`, `soundProfile` + `bgBed`, durasi, daftar beat visual + timing). Jika user meminta `>= 2 clip`, **WAJIB tampilkan tabel perbandingan 6 Sumbu DNA Editing** agar terlihat jelas bahwa setiap clip benar-benar berbeda gaya, bukan template kembar. Lalu tanyakan:
*"Rencana motion, sound design, & caption siap. Lanjut ke Visual Gate & Render, atau ada yang mau disesuaikan dulu?"*
*(Lewati jeda konfirmasi ini jika user sejak awal meminta eksekusi langsung tanpa jeda.)*

---

## Tahap 4: Visual Gate, Render & Delivery
Jalankan dari sini sampai semua clip selesai tanpa berhenti (kecuali ada temuan cacat di Visual Gate yang perlu diperbaiki dulu).

### 4.0 Cek Stack & SFX (sekali per mesin)
```bash
python scripts/verify_stack.py
python scripts/generate_sfx.py
```
Jika `node_modules` atau `bin/` belum ada, jalankan `npm install` dan `python scripts/setup_bins.py`.

### 4.1 Bundle Sekali & Visual Gate Stills
```bash
npx remotion bundle src/index.ts --out-dir=build-check
npx remotion still build-check <CompositionId> output/checks/<slug>_f1.png --props=projects/<slug>/project.json --frame=<F1>
```
Render 4–6 still per clip (opening + caption, transisi hard-cut kamera, hero cutaway, floating callout/strike, finale).
- Inspeksi setiap still via `read_file`:
  - Wajah tetap center tepat sesudah cut kamera?
  - Nol teks/callout menabrak wajah?
  - Coretan `strikeText` tepat memotong tengah kata target?
  - Semua elemen utama aman di dalam `x: 88..920`, `y: 250..1390`?
- Perbaiki jika ada cacat sebelum lanjut render panjang.

### 4.2 Render Final 60fps & Verifikasi Output
- **Mode Full Motion Graphics (Remotion):**
  ```bash
  npx remotion render build-check <CompositionId> output/<slug>.mp4 --props=projects/<slug>/project.json --concurrency=8
  ```
- **Mode Fast ASS Burn-In (cepat tanpa Remotion):**
  ```bash
  python scripts/media_prep.py burn-ass "public/media/<slug>.mp4" "projects/<slug>/subs.ass" "output/<slug>-fast.mp4"
  ```
- **Verifikasi stream akhir & bersih-bersih:**
  ```bash
  python scripts/media_prep.py probe "output/<slug>.mp4"
  ```
  Hapus folder sementara `build-check/` setelah semua clip selesai. Kirim daftar link file `output/<slug>.mp4` beserta durasi/resolusi/FPS, lalu tawarkan revisi atau lanjut ke nomor clip berikutnya dari Tahap 2.

---

## Engine Gotchas (Battle-Tested)
- **NVENC Driver Mismatch:** `media_prep.py` melakukan probe encode 1-frame aktual di `has_nvenc()` (di-cache) dan otomatis fallback ke `libx264` bila driver NVIDIA lokal lebih lama dari versi API FFmpeg.
- **Norfair 2.1.x vs 2.3.x:** Wajib pakai `distance_function="mean_euclidean"` (kompatibel lintas versi Norfair 2.x).
- **Hard Cut di Studio Warna Sama:** `smart-crop` memakai deteksi ganda `HSV < 0.65 || grayscale MAD > 24.0` + force YuNet langsung pada frame cut agar wide ↔ close-up tidak meleset.
- **Multi-Line `strikeText`:** Selalu pisahkan `title` + `highlightPhrase` (keduanya memakai `whiteSpace: 'nowrap'` di `EditorialPointer` & `KineticCalloutScene`) agar garis coret merah selalu tepat di tengah huruf.
- **Windows PyAV / Whisper:** `transcribe.py` decode audio 16kHz in-memory lewat PyAV agar bebas error DLL `torchcodec` dan bug `metadata_errors` PyAV 19.

## Arsitektur Singkat
- `src/Root.tsx` — komposisi `TalkingHead`, `FacelessExplainer`, `CodeLyric` (`1080×1920`, `60fps`).
- `src/themes.ts` — 10 tema `TalkingHead` (termasuk `kurzgesagt-cosmos` & `cartoon-pop`), 5 preset WCAG AA `FacelessExplainer`, 6 tema OLED `CodeLyric`, 5 Google Fonts.
- `src/components/` — `AdaptiveWorlds.tsx`, `SceneTransition.tsx`, `RemotionIcon.tsx`, `LivingMotionWorlds.tsx`, `EditorialCinema.tsx`, `CinematicScenes.tsx`, `KineticMotion.tsx`, `VisualScenes.tsx`, `AssetLibrary.tsx`, `MotionPhysics.ts`, `Captions.tsx`, `SfxTrack.tsx`, `SafeZoneOverlay.tsx`.
- `animations/` — `kit/` (HyperFrames + GSAP + Three.js + Playwright + font OFL) & `styles/` (10 gaya warna-warni: `kurzgesagt`, `map-route`, `breakdown`, `graph`, `low-poly`, `minecraft`, `dan-koe`, `minimalistic-graphics`, `stick-figure`, `zach-d-films` / `zach-3d-films`).
- `scripts/` — `media_prep.py`, `transcribe.py`, `segment_person.py`, `make_prop.py`, `fetch_assets.py`, `generate_sfx.py`, `setup_bins.py`, `verify_stack.py`, `theme_preview.py`, `install.ps1` / `install.sh`.
