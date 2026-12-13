---
name: nyuwanlex
description: >-
  Nyuwanlex: AI video clipper & motion-graphics studio lokal 9:16 (1080x1920, 60fps, -14 LUFS)
  untuk YouTube Shorts, TikTok, dan Reels. Dipandu bertahap Tahap 1-4: tanya bahan/link & jumlah clip,
  tawarkan daftar momen viral bernomor, susun rencana motion graphics & caption, lalu render MP4 60fps
  siap upload. Gunakan untuk potong podcast/YouTube, Faceless Explainer, atau Code Lyric.
---

# Nyuwanlex: intake → pilih momen/ide → rencana motion → render MP4 60fps

Output: video vertikal `1080×1920`, `30/60fps`, audio `-14 LUFS` stereo (DeepFilterNet3), gimbal face-tracking mulus (`YuNet` + `Norfair` + dual `HSV+MAD` cut detection + directional motion blur), **8 Living Kinetic Engines organik bebas gambar statis (`LivingKineticEngines.tsx`)**, **7 dunia animasi universal adaptif (`AdaptiveWorlds.tsx`)** dengan transisi broadcast motion-blur (`SceneTransition.tsx`), **10 gaya animasi 2D/3D warna-warni (`animations/styles/`)**, overlay editorial Vox/Johnny Harris (`EditorialCinema.tsx`), **10 palet warna**, **6 gaya caption borderless (`captionStyle`)**, **1,183+ vektor Lottie hidup (`36` bundled offline + Google Noto & useAnimations fetcher)**, serta **48 stereo SFX (6 profil gaya) + 12 mood bed + 1,111+ real CC0-1.0 BGM (`8` bundled offline + `fetch_assets.py bgm`) + real CC0 foley** — 100% lokal via Python + FFmpeg + Remotion 4 + Three.js/GSAP.

> **Studio Root (`<NYUWANLEX_ROOT>`):** Baca path di `~/.nyuwanlex-root` atau folder induk skill ini. Jalankan semua perintah `python scripts/...`, `python animations/...`, dan `npx remotion ...` dari `<NYUWANLEX_ROOT>`.
> **Referensi Teknis (baca saat perlu):** [living-motion-craft.md](./references/living-motion-craft.md) · [sound-design-pack.md](./references/sound-design-pack.md) · [animation-styles-pack.md](./references/animation-styles-pack.md) · [motion-direction-masterclass.md](./references/motion-direction-masterclass.md) · [palettes-and-assets.md](./references/palettes-and-assets.md) · [22-repos-playbook.md](./references/22-repos-playbook.md)

---

## Aturan Utama
- **Golden Safe Canvas (`1080×1920`):** Semua judul, angka, grafik, dan verdict wajib di dalam `x: 88..920`, `y: 250..1390`; caption di `y: 1215..1375` (aman dari header atas, rail tombol kanan `160px`, dan teks bawah `510px` TikTok/Reels/Shorts).
- **Motion Hidup, Organik & 100% Adaptif Sesuai Ucapan:** Tidak perlu dipaksa slot awal/tengah/akhir secara kaku—masukkan motion graphics di **momen yang pas secara cerita** DAN **visualnya wajib nyambung persis dengan yang sedang diucapkan pembicara** pada detik itu.
  - **UTAMAKAN 8 Living Kinetic Engines (`LivingKineticEngines.tsx`) + Dunia Adaptif Universal (`AdaptiveWorlds.tsx`) + 10 Gaya Animasi 2D/3D (`animations/styles/`):**
    - **8 Living Engines (GERAK ASLI, NOL GAMBAR GOYANG — lihat [living-motion-craft.md](./references/living-motion-craft.md)):**
      1. `living-search-scan` (typing huruf-per-huruf di search bar + progress sweep + hasil berurutan + laser scan + Lottie + stamp slam)
      2. `living-rule-breaker` (daftar aturan/switch berbalik OFF + coretan slash diagonal + Lottie + verdict override)
      3. `living-lottie-stage` (latar grid/radar bergerak + hero vektor Lottie 60fps + teks muncul per kata + punchline serif)
      4. `living-lottie-badge` (reaksi Lottie bergerak + teks borderless non-blocking di ruang atas pembicara)
      5. `living-chat-convo` (indikator ketik `•••` memantul → gelembung dialog kiri/kanan bertahap + Lottie reaksi)
      6. `living-news-reel` (ticker breaking-news berjalan terus + halaman koran editorial mendarat + sapuan stabilo + Lottie)
      7. `living-score-race` (bar perbandingan balapan halus + angka tabular menghitung live + glow pemenang + Lottie)
      8. `living-mind-map` (hub Lottie pusat + kabel Bezier menyala dengan pulsa bergerak + 3–4 node konsep satelit)
    - **Sumber Aset Hidup & BGM Melimpah Bebas API Key (`scripts/sync_asset_packs.py` & `scripts/fetch_assets.py`):**
      - **36 Living Lottie Siap Offline** (`public/assets/lottie/catalog.json`: 24 Google Noto + 12 `useAnimations`) + on-demand dari **1,183+ vektor Lottie**: `python scripts/fetch_assets.py noto "<keyword>" --download-first` (`881` Google Noto) & `python scripts/fetch_assets.py useanim "<keyword>" --download-first` (`302` MIT `useAnimations`).
      - **12 Mood Bed Stereo + 8 Real CC0 BGM Offline** (`public/sfx/bgm_catalog.json`) + on-demand dari **1,111+ lagu CC0-1.0** (`SoundSafari/CC0-1.0-Music`): `python scripts/fetch_assets.py bgm "<mood>" --download-first`.
      - **Video B-Roll Bergerak CC0/Open:** `python scripts/fetch_assets.py video "<query>" --download-first --out public/media/<nama>.mp4` (auto-crop `1080×1920 30fps bt709`).
    - **Universal Worlds lainnya:** `adaptive-myth-buster`, `adaptive-stat-impact`, `adaptive-story-quote`, `adaptive-process-flow`, `adaptive-meter-shift`, `adaptive-duel-compare`, `adaptive-clip-cutaway` (untuk potongan 2.5–4.5s `animations/styles/` yang sudah dikustomisasi). Lihat [animation-styles-pack.md](./references/animation-styles-pack.md).
  - **DILARANG asal pakai `world-*` spesifik (`LivingMotionWorlds.tsx`):** Adegan `world-cycling-collapse`, `world-warm-tea`, `world-oxygen-drain`, `world-xray-scanner`, `world-marathon-tape` HANYA boleh dipakai jika topik video benar-benar sesuai (sepeda/teh/paru/rontgen/lari). Untuk topik lain (gizi/micin, tidur, psikologi, finansial, teknologi, bisnis, dst.), WAJIB pakai `adaptive-*` atau komponen editorial/data yang sudah dibungkus `SceneTransition` (`editorial-pointer`, `editorial-paper-quote`, `editorial-rack-dial`, `editorial-elevation`, `editorial-victory-chrono`, `verdict-scale`, `timeline-journey`, `growth-chart`, `notif-stack`) + cari ikon relevan via `scripts/fetch_assets.py iconify "<kata>"`.
- **Durasi Cutaway Singkat & Prioritas Wajah Pembicara:** Setiap cutaway full-screen (`adaptive-*`, `world-*`, `verdict-scale`, `timeline-journey`, `growth-chart`) wajib singkat & punchy: **`2.5–4.5 detik` maksimal** (dilarang menahan cutaway `>5 detik` sampai pembicara terasa hilang tertimpa grafis). Jaga minimal **70–80% total durasi klip** tetap menampilkan wajah & ekspresi pembicara (gunakan overlay ringan non-blocking seperti `editorial-pointer`, `editorial-ticker`, atau `editorial-rack-dial` bila butuh durasi lebih panjang).
- **Sound Design & BGM Adaptif (WAJIB Sesuai Latar Visual):** Jangan pakai `whoosh`/`pop`/`slam` atau BGM generik yang sama untuk semua video! Pilih 1 dari **6 Profil Sound Design** + **12 Procedural Mood Beds** ATAU **8+ Real CC0-1.0 BGM** (1,111+ tersedia via `fetch_assets.py bgm`) di [sound-design-pack.md](./references/sound-design-pack.md) (`editorial`, `cartoon`, `cosmic`, `tech`, `retro`, `drama`, `volume: 0.08–0.13`) agar suara transisi, foley, dan musik menyatu dengan gaya visual clip.
- **ANTI-SLOP MULTI-CLIP & MAX 5 CLIPS PER BATCH (WAJIB saat diminta `>= 2 clip`):**
  - **MAX 5 KLIP PER WAVE (ANTI-PABRIK):** Dilarang memproduksi `> 5` klip sekaligus dalam satu skrip template massal karena pasti merusak kreativitas dan membuat pola animasi seragam. Jika user minta `> 5`, bagi menjadi gelombang maks 3–5 klip yang digarap serius satu per satu.
  - **TRUE 1-CLIP = 1-WORLD ARCHITECTURE (NOL ENGINE KEMBAR):** Dilarang keras memakai keluarga engine yang sama (misal semua klip pakai `LivingKineticEngines` dengan `AnimatedKineticBg` grid+lingkaran+kotak yang sama!) untuk lebih dari 1 klip dalam satu batch! Setiap klip WAJIB beda total di **6 Sumbu DNA + Dunia Visual**:
    1. **Dunia Visual (Wajib Beda Keluarga per Klip):**
       - *World A (Documentary Cinema):* real moving CC0 video B-roll (`fetch_assets.py video` + `adaptive-clip-cutaway`) + `editorial-elevation` / `editorial-ticker`.
       - *World B (Bespoke 2D/3D Animated Cutaway):* potongan 3–4.5s animasi warna-warni kustom (`animations/styles/` GSAP/Three.js) via `adaptive-clip-cutaway` + `adaptive-meter-shift`.
       - *World C (Borderless Archival Paper):* nol kotak UI gelap — `editorial-paper-quote` + `adaptive-duel-compare` (`surface: "paper"`) + `editorial-pointer`.
       - *World D (High-Energy Kinetic Punch-Cut):* 85–90% wajah tajam pembicara + `kinetic-callout` (red `strikeText`) + `adaptive-stat-impact` + `punch-in` cepat.
       - *World E (Interactive Living UI):* baru pakai `LivingKineticEngines` (`living-chat-convo`, `living-search-scan`, `living-rule-breaker`, dll.) hanya untuk **1 klip** yang memang cocok format UI/chat/pencarian.
    2. **`theme` (Palet Warna):** wajib beda total per clip.
    3. **`captionStyle` (Tipografi Subtitle):** wajib beda per clip (`bold-pop`, `editorial-serif`, `glass-pill`, `karaoke-box`, `kinetic-minimal`, `pixel-arcade`).
    4. **Signature Transisi Utama:** wajib beda pasangan (`whip-slide` + `shutter-split` vs `iris-portal` + `color-sweep`).
    5. **Profil Sound Design & `bgm`/`bgBed`:** wajib beda paket audio per clip.
    6. **Ritme Kamera:** wajib beda dinamika (`slow-drift` dokumenter vs `punch-in` cepat).
- **VIRAL HOOK & PAYOFF GATE (DILARANG ASAL POTONG CHAPTER):**
  - **0.0–2.5s Scroll-Stopper Wajib:** DILARANG memulai klip di sisa kalimat/basa-basi (`"iya kan..."`, `"jadi gini..."`, `"mencar, betul..."`, `"kembalikan..."`). Geser `-ss` tepat ke **kata hook pertama** yang langsung memicu rasa penasaran, konflik, atau kejutan.
  - **Mic-Drop Payoff Ending:** Klip wajib berakhir tepat setelah punchline/kesimpulan utuh, bukan terpotong di tengah argumen.
  - **Audit Skor Viralitas:** Sebelum render, verifikasi 4 kriteria (Hook 3 detik, Retensi cerita, Pemicu komentar/debat, Shareability). Jika lemah → ganti segmen, jangan dipaksa!
- **Subtitle WAJIB Borderless (DILARANG Card/Kotak Gelap) & Font Modern:**
  - **NO SUBTITLE CARD:** DILARANG membungkus kalimat subtitle dalam kotak/card gelap persegi panjang (`background: rgba(...)` + border) karena terkesan kaku dan menutupi footage! Semua mode modern (`editorial-serif`, `bold-pop`, `glass-pill`, `kinetic-minimal`, `clean-underline`) wajib **teks mengambang bersih tanpa card**, tajam di atas latar apapun lewat `WebkitTextStroke` (`3px` gelap) + `paintOrder: 'stroke fill'` + multi-layer cinematic shadow.
  - **Standar Tipografi Modern (`src/themes.ts`):** Gunakan **`Bricolage Grotesque`** (Display/Impact), **`Plus Jakarta Sans`** (Sans/Body & Caption), **`Fraunces`** (Bold Editorial Italic Serif), **`Oswald`** (Headline), dan **`JetBrains Mono`** (Stamp/Ticker). Dilarang kembali ke font generik tipis/datar (`Inter`/`Montserrat`/`Instrument Serif`).
- **DILARANG GAMBAR STATIS GOYANG-GOYANG & WAJIB TIMING PRESISI PER KATA (`WORD-LOCKED SYNC`):**
  - **NO STATIC-IMAGE WOBBLE SLOP:** DILARANG KERAS hanya menempel gambar PNG/JPG hasil generate di atas wallpaper statis lalu cuma dikasih animasi goyang-goyang naik-turun (`sin()` bobbing)! Itu bukan motion graphics. Setiap cutaway WAJIB punya **gerakan internal yang hidup & interaktif**: animasi vektor Lottie asli (`@remotion/lottie` dari `fetch_assets.py noto` / LottieFiles), mekanisme UI bergerak nyata (mengetik huruf demi huruf, switch/toggle berbalik, grafik/meteran berjalan, laser scan, coretan slash), animasi 2D/3D (`animations/styles/`), atau video B-roll bergerak (`fetch_assets.py video`).
  - **DILARANG TEMPLATE ABSTRAK POLOS / GEOMETRI KAKU:** Dilarang menempelkan batang garis kosong (`minimalistic-graphics` default), pohon garis polos (`dan-koe` default), atau siluet kaku generik ke podcast cerita manusia.
  - **WAJIB TIMING TERKUNCI KE KATA (`WORD-LOCKED SYNC`):** DILARANG menebak-nebak detik mulai/selesai animasi! Setiap `overlay.startSec` WAJIB dikunci tepat pada `word.startSec - 0.08` dari **kata pemicu sebenarnya** di `words.json` (contoh: animasi searching baru mulai tepat saat pembicara mengucapkan kata *"searching"*, bukan 5 detik sebelumnya; quote baru masuk tepat saat kalimat quote mulai diucapkan!).
  - **GERBANG WAJIB `scripts/verify_sync.py`:** Sebelum render final, WAJIB jalankan `python scripts/verify_sync.py projects/<slug>/project.json` dan baca cetakan `BEFORE / DURING / AFTER` untuk memastikan **100% animasi & teks persis menyamai kalimat yang sedang diucapkan detik itu**.
  - Variasikan `transition` antar cutaway (`color-sweep` → `iris-portal` → `shutter-split` → `whip-slide`) dan warna `mood` (`neutral` → `tension` → `danger` → `victory`) agar setiap clip punya DNA desain berbeda dan mengalir organik.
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
   - **Timestamp & estimasi durasi** (**WAJIB `45–75 detik`**, jangan pernah di bawah 45 detik; contoh: `00:06:57–00:08:10 · 72s`).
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
#    KHUSUS podcast 2 orang 1 kamera wide ATAU podcast multi-cam yang punya kamera 2 host / split-screen 3 orang:
#    cek contact sheet shot kamera + jalankan transcribe.py DULU pada slice_16x9.mp4 agar tahu timestamp akurat siapa yang bicara, lalu jalankan smart-crop dengan --focus-map "start-end:auto|left|right|center,..." (JANGAN menebak timestamp!)
python scripts/media_prep.py smart-crop "projects/<slug>/slice_16x9.mp4" "projects/<slug>/slice_9x16.mp4" --stride 2 --motion-blur 0.6

# 3. Bersihkan suara studio (DeepFilterNet3 48kHz + -14 LUFS stereo)
python scripts/media_prep.py denoise "projects/<slug>/slice_9x16.mp4" "public/media/<slug>.mp4" --atten-lim 14

# 3b. (Wajib jika sumber mentok 1080p untuk TikTok/YT Shorts) Sharpening natural AMD FidelityFX CAS + micro-contrast bt709:
ffmpeg -y -i "public/media/<slug>.mp4" -vf "cas=strength=0.55,eq=contrast=1.03:saturation=1.04" -c:v libx264 -preset fast -crf 17 -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a copy "public/media/<slug>-cas.mp4"

# 4. Transkripsi presisi per kata + ekspor ASS safe-zone
python scripts/transcribe.py "public/media/<slug>.mp4" -o "projects/<slug>/words.json" --lang id --model small --max-words 4 --max-chars 22 --ass "projects/<slug>/subs.ass"
```
*(Opsional: jika sumber 24/25/30fps, jalankan `python scripts/media_prep.py slowmo "public/media/<slug>.mp4" "public/media/<slug>-60fps.mp4" --fps 60 --realtime`.)*

### 3.2 Ukur Face Bounds & Susun `projects/<slug>/project.json`
- Ukur posisi wajah `x..y` di beberapa timestamp pakai YuNet agar callout selalu masuk ruang negatif terbuka.
- **Anti-tabrakan overlay & posisi pinggir (WAJIB):**
  - Jangan pernah menumpuk `editorial-ticker` dan `editorial-pointer` di timestamp yang sama (keduanya menempati zona atas).
  - `editorial-pointer` wajib ditempel di pinggir atas aman (`anchorX/targetX: 88` kiri-atas atau `990` kanan-atas, `targetY: 160..210`), teks pendek (maks 2–3 kata / ≤14 karakter per baris) agar **tidak pernah terpotong tepi layar atau menutupi wajah**.
  - Pada shot **close-up rapat** di mana wajah pembicara memenuhi bagian atas frame, gunakan `editorial-ticker` tipis (bukan `editorial-pointer`) atau taruh di sisi kosong yang berlawanan dengan arah kepala pembicara.
  - Wajib cek still frame untuk **setiap** `editorial-pointer` & `adaptive-meter-shift` di Visual Gate sebelum render penuh.
- **BGM opsional (storytelling/emosional):** Tambahkan `"bgm": { "src": "sfx/bgm-warm-ambient.wav", "volume": 0.12 }` di `project.json` (otomatis fade-in/out halus & tipis di bawah suara).
- **Bersihkan file sementara setelah selesai:** Jalankan `python scripts/media_prep.py cleanup --raw` untuk hapus folder `build-*` & file mentah besar (`raw/*.m4a`, `raw/*_raw.mp4`).
- **Caption penuh tanpa celah kosong:** Proofread seluruh caption dari `words.json` (perbaiki istilah/typo Whisper, pertahankan timestamp exact) — **JANGAN** melewatkan kalimat yang diucapkan pembicara (semua segmen bicara di luar cutaway penuh wajib muncul di `captions`).
- Susun beat visual di `project.json` mengikuti **aliran cerita video** (bukan slot waktu kaku, dan jangan numpuk di satu titik saja), selalu pilih ikon Iconify (`iconifyIcon` / `leftIcon` / `rightIcon` / `items[].icon`) atau prop yang benar-benar mewakili kata yang diucapkan pembicara, serta variasikan `transition` (`color-sweep`, `iris-portal`, `shutter-split`, `whip-slide`):
  - **ATURAN ADAPTIF ASET & PALET WARNA + `skill/animation-skills/` (WAJIB):** Seluruh 11 panduan gaya dari `claude-animation-skills` tersimpan di `skill/animation-skills/` (`stick-figure`, `kurzgesagt`, `breakdown`, `graph`, `dan-koe`, `minimalistic-graphics`, `map-route`, `low-poly`, `minecraft`, `zach-d-films`, `zach-3d-films`).
    - **NO ASSET RECYCLING & ZERO ABSTRACT SLOP (WAJIB ADAPTIF PER TOPIK):** Jangan pernah mengulang aset/ilustrasi yang sama atau menempelkan template abstrak kosong (batang garis polos, titik hitam, siluet kaku generik) di klip berbeda! Setiap cutaway wajib menampilkan **objek nyata & visual berdetail tinggi yang 100% mewakili isi ucapan tokoh** (gunakan `image-generator` + `scripts/make_prop.py` untuk prop/ilustrasi 3D/editorial nyata, foto arsip via `scripts/fetch_assets.py`, atau adegan ilustrasi detail khusus topik). DILARANG menempelkan animasi acak/abstrak yang tidak nyambung (misal planet luar angkasa atau batang garis kosong untuk curhat/komedi/refleksi).
    - **ADAPTIVE COLOR PALETTE (DILARANG ungu AI generik & DILARANG palet monoton):** Sesuaikan palet warna (`theme`, `surface`, `mood`, `ribbonColors`) dengan atmosfer topik:
      - *Refleksi / Musik / Seni / Keluarga:* Warm Archival Parchment + Terracotta + Sage (`#F6F1E7`, `#C8553D`, `#5D736B`) atau Deep Pine Slate + Tungsten Gold (`#0E181A`, `#E8A849`).
      - *Medis / Kesehatan / Peringatan:* Clinical Ivory + Crimson (`#F8F7F4`, `#DC2626`) atau Deep Slate + Emerald Pulse (`#0D171A`, `#10B981`).
      - *Bisnis / Branding / Teknologi / Data:* Crisp Paper + Cobalt / Swiss Amber (`#FFFFFF`, `#2563EB`, `#D97706`) atau Matte Graphite + Cyan (`#0F1117`, `#0EA5E9`).
      - *Olahraga / Komedi / Energi Tinggi:* High-Contrast Charcoal + Citrus / Vermilion (`#111318`, `#FACC15`, `#EF4444`).
      - *Sains / Kosmos:* baru gunakan Deep Indigo + Flat-Vector Planet (`anim-kurzgesagt`).
      - **KONTINUITAS TONE PER CLIP:** Jaga permukaan (`surface: "white"` / `"paper"` vs gelap) tetap kohesif antar scene dalam 1 clip — hindari lompatan kontras ekstrem dari studio putih terang langsung ke latar hitam pekat kecuali sengaja membuat kontras dramatis *before/after*.
      - **ANTI-KOTAK & FLUID PHYSICS (WAJIB):** JANGAN mengurung ilustrasi di dalam kotak kartu putih berbingkai (`<rect rx=... stroke=...>`) yang kaku atau pola seragam (tag atas → kotak tengah → pil tombol bawah). Biarkan objek/ilustrasi **melayang bebas di kanvas penuh** dengan komposisi organik bervariasi (split diagonal, jalur S-curve, lapisan stratum, sinar matahari, lensa mengorbit, `spring()` overshoot + gerakan hidup kontinu di setiap frame).
  - **Saat ada klaim/mitos yang dibantah:** `adaptive-myth-buster` (cutaway penuh dengan scanner wipe + `leftIcon`/`rightIcon` sesuai topik) atau `editorial-pointer` / `kinetic-callout` (`title` + `highlightPhrase` untuk `strikeText: true` di atas live speaker) + `punch-in`.
  - **Saat pembicara menyebut angka, harga, statistik, atau gejala:** `adaptive-stat-impact` (`fromNum`→`toNum`, `prefix`, `unit`, `iconifyIcon`), `adaptive-meter-shift` (transisi meteran naik/turun), `editorial-rack-dial`, `editorial-elevation`, atau `notif-stack` / `progress-card`.
  - **Saat ada kutipan kuat atau analogi:** `adaptive-story-quote` (`surface: "paper"` atau mood gelap + `highlightPhrase` + `iconifyIcon`), `editorial-paper-quote`, atau `prop-float`.
  - **Saat membandingkan A vs B / pro vs kontra (JARANG — jangan dijadikan default!):** HANYA pakai `adaptive-duel-compare` jika pembicara benar-benar memperdebatkan 2 pilihan/kubu secara eksplisit. Jangan ulangi pola "VS" di setiap klip; variasikan `surface: "paper"` vs gelap dan utamakan `adaptive-meter-shift`, `adaptive-process-flow`, `adaptive-stat-impact`, `adaptive-story-quote`, `adaptive-myth-buster`, `growth-chart`, `timeline-journey`, atau `editorial-pointer` sesuai konteks obrolan.
  - **Saat ada mekanisme bertahap / kronologi / kesimpulan:** `adaptive-process-flow` (`items[].icon` + `time` + `label` + `detail`), `timeline-journey`, `growth-chart`, atau `editorial-victory-chrono`, dipadukan `cameraBeats` & SFX (`whoosh`, `pop`, `slam`, `riser`, `chime`) seperlunya agar ritme klip terasa hidup.
  - **Saat momen butuh cutaway 3D / ilustrasi warna-warni tingkat lanjut:** Render klip 2.5–4.5 detik lewat `python animations/styles/<style>/build.py` (`kurzgesagt`, `map-route`, `breakdown`, `low-poly`, `minecraft`, `graph`, `dan-koe`, `minimalistic-graphics`), simpan ke `public/media/<cutaway>.mp4`, lalu sisipkan lewat `adaptive-clip-cutaway` (`clipSrc`, `transition`).

### 3.3 Konfirmasi Rencana (Singkat + Tabel Perbedaan DNA Multi-Clip)
Tampilkan ringkasan 1 blok per clip (`theme`, `captionStyle`, `soundProfile` + `bgBed`, durasi, daftar beat visual + timing). Jika user meminta `>= 2 clip`, **WAJIB tampilkan tabel perbandingan 6 Sumbu DNA Editing** agar terlihat jelas bahwa setiap clip benar-benar berbeda gaya, bukan template kembar. Lalu tanyakan:
*"Rencana motion, sound design, & caption siap. Lanjut ke Visual Gate & Render, atau ada yang mau disesuaikan dulu?"*
*(Lewati jeda konfirmasi ini jika user sejak awal meminta eksekusi langsung tanpa jeda.)*

---

## Tahap 4: Visual Gate, Render & Delivery
Jalankan dari sini sampai semua clip selesai tanpa berhenti (kecuali ada temuan cacat di Visual Gate yang perlu diperbaiki dulu).

### 4.0 Cek Stack, SFX & Starter Asset Packs (sekali per mesin)
```bash
python scripts/verify_stack.py
python scripts/generate_sfx.py
python scripts/sync_asset_packs.py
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
  - Subtitle **100% borderless (nol card/kotak gelap)**, font tajam & kontras di atas footage?
  - **Anti-Slop Audit Cutaway:** Apakah setiap cutaway terlihat **kaya, berdetail, dan langsung menggambarkan objek nyata ucapan pembicara**? Jika terlihat kosong, abstrak (garis/titik polos), atau terlalu generik → **WAJIB TOLAK & GANTI asetnya sebelum render!**
  - Coretan `strikeText` tepat memotong tengah kata target?
  - Semua elemen utama aman di dalam `x: 88..920`, `y: 250..1390`?
- Perbaiki jika ada cacat sebelum lanjut render panjang.

### 4.2 Render Final HD (TikTok & YT Shorts) & Verifikasi Output
- **Standar HD TikTok & YT Shorts:** Gunakan `fps: 30` untuk podcast 29.97/30fps (jatah bitrate per frame 2× lebih tajam di TikTok + render 2× lebih cepat; `60fps` hanya untuk sumber 60fps), wajib `--pixel-format=yuv420p --color-space=bt709 --crf=20 --gl=angle` agar terdeteksi HD (bukan SD `yuvj420p/bt470bg`) dan lolos ingest HD TikTok tanpa blur `540p`.
- **Mode Full Motion Graphics (Remotion):**
  ```bash
  npx remotion render build-check <CompositionId> output/<slug>.mp4 --props=projects/<slug>/project.json --concurrency=4 --gl=angle --pixel-format=yuv420p --color-space=bt709 --crf=20
  ```
- **Mode Fast ASS Burn-In (cepat tanpa Remotion):**
  ```bash
  python scripts/media_prep.py burn-ass "public/media/<slug>.mp4" "projects/<slug>/subs.ass" "output/<slug>-fast.mp4"
  ```
- **Verifikasi stream akhir & pembersihan cerdas:**
  ```bash
  python scripts/media_prep.py probe "output/<slug>.mp4"
  python scripts/media_prep.py cleanup --raw
  ```
  - **Otomatis setelah batch selesai:** jalankan `cleanup --raw` (hapus `build-*`, `*.m4a`, `*_raw.mp4`, `*.pcm` — aman karena transkrip `*_transcript.txt` & video full `raw/<id>.mp4` tetap ada kalau user mau lanjut clip lain).
  - **Otomatis sertakan paket upload per clip:** Setiap kali selesai render, langsung berikan **Judul YT Shorts + Caption siap copy-paste (hook singkat + pertanyaan pemicu komentar) + 5–6 hashtag niche** untuk masing-masing clip bersama link `output/<slug>.mp4`, lalu tanyakan: *"Masih mau lanjut bikin clip lain dari video ini, atau sudah selesai (bersihkan semua file bahan `raw/`)?"* — jika user bilang **selesai**, baru jalankan `python scripts/media_prep.py cleanup --all-raw`.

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
- `src/components/` — `LivingKineticEngines.tsx` (8 living engines), `AdaptiveWorlds.tsx`, `PutbalMotionWorlds.tsx`, `MinimalMotionWorlds.tsx`, `SceneTransition.tsx`, `RemotionIcon.tsx`, `LivingMotionWorlds.tsx`, `EditorialCinema.tsx`, `CinematicScenes.tsx`, `KineticMotion.tsx`, `VisualScenes.tsx`, `AssetLibrary.tsx`, `MotionPhysics.ts`, `Captions.tsx`, `SfxTrack.tsx`, `SafeZoneOverlay.tsx`.
- `animations/` — `kit/` (HyperFrames + GSAP + Three.js + Playwright + font OFL) & `styles/` (10 gaya warna-warni: `kurzgesagt`, `map-route`, `breakdown`, `graph`, `low-poly`, `minecraft`, `dan-koe`, `minimalistic-graphics`, `stick-figure`, `zach-d-films` / `zach-3d-films`).
- `scripts/` — `media_prep.py`, `transcribe.py`, `verify_sync.py`, `sync_asset_packs.py`, `fetch_assets.py`, `generate_sfx.py`, `segment_person.py`, `make_prop.py`, `setup_bins.py`, `verify_stack.py`, `theme_preview.py`, `install.ps1` / `install.sh`.
