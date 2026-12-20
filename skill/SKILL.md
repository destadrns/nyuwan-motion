---
name: nyuwanlex
description: >-
  Desain animasi adaptif dari alur cerita, urutan, perbandingan, pilihan, data, aksi fisik dan ekspresi.
  Nyuwanlex: AI video clipper & motion-graphics studio lokal 9:16 (1080x1920, 30 fps, -14 LUFS)
  untuk YouTube Shorts, TikTok, dan Reels. Dipandu bertahap Tahap 1-4: tanya bahan/link & jumlah clip,
  tawarkan daftar momen viral bernomor, susun rencana motion graphics & caption, lalu render MP4 30 fps
  siap upload. Gunakan untuk potong podcast/YouTube, Faceless Explainer, atau Code Lyric.
---

**Podcast Nyuwanlex.** Sebelum memilih gaya atau merender klip percakapan, ikuti [alur produksi dan pemeriksaan batch](./references/podcast-workflow.md). Tinjau semua plan bersamaan, termasuk saat render dilakukan terpisah. Rancang dari frame sumber. Bandingkan design.jpg dan visualProof lintas klip sebelum menyerahkan hasil.

# Nyuwanlex: intake → pilih momen/ide → rencana motion → render MP4 30 fps

**Pembuatan animasi orisinal.** Baca [panduan produksi adegan](./references/stage.md) sebelum membuat insert. Untuk cerita benda, mekanisme, ruang atau metafora fisik, mulai dengan panggung 3D lokal dan tulis adegan khusus sesuai dialog. Utamakan kontak fisik, detail bahan, cahaya dan perubahan keadaan. Periksa suara, transisi dan gerak sekunder dalam video final. Jika hasilnya masih berupa ikon datar di atas latar statis, perbaiki sendiri sebelum menyerahkan.

**Sebelum memilih mesin, jalankan [tujuh langkah penyutradaraan](./references/creative-review.md) pada setiap klip.** Mulai dari perubahan makna dalam dialog. Putuskan sendiri konsep, aset, koreografi, transisi dan suara yang tepat. Tulis `direction.art` untuk desain baru. Kembangkan adegan khusus jika katalog kurang sesuai. Setelah render, baca `creativeReview` dan `reviewPairs`, periksa visual dengan audio, lalu revisi bagian yang gagal. Jangan menyalin urutan contoh ke topik baru.

**Pemeriksaan visual wajib setiap render podcast.** Terapkan [uji komposisi](./references/adaptive-design.md#uji-komposisi-sebelum-menyelesaikan-klip) sebelum memilih desain. Gunakan jalur `production_v2.py` untuk `direction`. Baca `matteReview` setiap klip di `review.json`. Bila `issues` berisi temuan, mesin mempertahankan footage dan subtitle. Periksa penyebab lalu ubah komposisi atau perbaiki mask dan render ulang. Periksa rambut, tangan, mikrofon dan perubahan cahaya pada frame berdekatan berukuran asli meski tes lulus. Jangan anggap `inspectFaceEdges` sebagai pengujian mask.

**Podcast**. Sebelum memilih aset, ikuti [penyutradaraan tiap klip](./references/adaptive-design.md#podcast). Baca percakapan sebelum dan sesudah potongan, dengarkan intonasinya dan lihat ruang kosong pada tiap sudut kamera. Tulis `direction` per klip, lindungi reaksi, lalu bandingkan komposisi dan ritme seluruh batch. Bedakan gaya berdasarkan fungsi cerita. Jangan mengulang pola dengan mengganti warna, judul, atau aset. Pertahankan pilihan pengguna tentang watermark, font dan kanal secara terpisah.

**Gerak alami**. Baca [prinsip animasi](./motion-skills/animation-principles/SKILL.md). Tentukan bagian yang memimpin, titik tumpu, gaya dan waktu berhentinya. Cek hasil pada kecepatan normal dan tinjau `inspectTranslation` sebelum menyerahkan hasil.

**Untuk setiap klip**, baca [arahan ilustrasi dan gerak](./references/adaptive-design.md) sebelum memilih aset, termasuk untuk revisi dan render otomatis. Jalankan review dialog, desain adegan sesuai aksi, lalu periksa setiap baris `motion-review.jpg` dan gerak MP4 pada kecepatan normal. Kerjakan sendiri saat aset kurang cocok. Jangan menunggu pengguna meminta peningkatan kualitas. Jaga pilihan watermark pengguna.

Output: video vertikal `1080×1920`, `30/60fps`, audio `-14 LUFS` stereo (DeepFilterNet3), gimbal **Active Speaker Face-Tracking mulus** (`YuNet` 5-landmark lip-motion ASD + audio RMS gating + `Norfair` + dual `HSV+MAD` cut detection + directional motion blur), **3 Narrative Story Flow Engines berbasis `@remotion/paths` (`NarrativeStoryFlow.tsx`: `evolvePath`, `getPointAtLength`, `interpolatePaths`)**, **8 Living Kinetic Engines organik (`LivingKineticEngines.tsx`)**, **7 dunia animasi universal adaptif (`AdaptiveWorlds.tsx`)** dengan transisi broadcast motion-blur (`SceneTransition.tsx`), **10 gaya animasi 2D/3D (`animations/styles/`)**, overlay editorial Vox/Johnny Harris (`EditorialCinema.tsx`), **10 palet warna**, **subtitle kalem tanpa bingkai (DM Sans 550)**, **1,183+ vektor Lottie hidup (`36` bundled offline + Google Noto & auto-tinted MIT `useAnimations`)**, serta **48 stereo SFX (6 profil) + 12 mood bed + 1,111+ real CC0-1.0 BGM (`8` bundled offline + `fetch_assets.py bgm`)** — 100% lokal via Python + FFmpeg + Remotion 4 + Three.js/GSAP.

> **Studio Root (`<NYUWANLEX_ROOT>`):** Baca path di `~/.nyuwanlex-root` atau folder induk skill ini. Jalankan semua perintah `python scripts/...`, `python animations/...`, dan `npx remotion ...` dari `<NYUWANLEX_ROOT>`.
> **Referensi Teknis (baca saat perlu):** [living-motion-craft.md](./references/living-motion-craft.md) · [sound-design-pack.md](./references/sound-design-pack.md) · [animation-styles-pack.md](./references/animation-styles-pack.md) · [motion-direction-masterclass.md](./references/motion-direction-masterclass.md) · [palettes-and-assets.md](./references/palettes-and-assets.md) · [22-repos-playbook.md](./references/22-repos-playbook.md)

---

## Aturan Utama
- **Desain adaptif sebelum memilih aset.** Baca [panduan desain](./references/adaptive-design.md) sebelum menyusun momen. Petakan perubahan makna sepanjang setiap klip. Untuk bagian yang perlu dijelaskan, bandingkan dua mekanisme berbeda. Pilih sendiri dengan mempertimbangkan ritme, komposisi, material, dan fungsi visual. Satu benda atau satu ilustrasi tidak otomatis memenuhi kebutuhan seluruh klip. Periksa juga peluang animasi proses, hubungan, waktu, skala dan pilihan.
- **Animasi orisinal otomatis.** Baca [prosedur animasi orisinal](./references/motion-v4.md) sebelum render. Jika topik tidak ada di katalog, agen wajib merancang dan membuat gerak yang menjelaskan ide atau aksi tersebut tanpa menunggu instruksi desain. Jika muncul pending.json, selesaikan setiap motion-request.json sendiri, render ulang ke output baru dan lihat hasilnya sampai layak. Jangan serahkan batch parsial.
- **Nyuwanlex adaptif.** Untuk podcast atau batch potongan video, gunakan [renderer adaptif](./references/production-v2.md) melalui scripts/production_v2.py setelah intake dan persetujuan momen. Baca sebelum menyusun rencana adegan. Gunakan mesin bawaan untuk crop, caption, preview dan audit. Untuk adegan yang membutuhkan teknik lain, buat insert khusus di Remotion, Blender atau mesin yang cocok dan masukkan sebagai video. Jangan mengganti tracking dengan renderer satu kali. Pertahankan tahap persetujuan pengguna.
- **Biarkan animasi menjelaskan adegan.** Jangan otomatis menempelkan tulisan “ILUSTRASI”, “SIMULASI”, “REKONSTRUKSI” atau judul teknis serupa pada cutaway. Pertahankan ucapan asli di subtitle, watermark, dan keterangan yang menambah informasi. Jika visual berisiko disangka rekaman asli, pilih gaya yang jelas berbeda atau kembali ke pembicara.
- **Semua jalur render wajib melewati [pemeriksaan per klip dan batch](./references/clip-review.md).** Baca sebelum menyusun edit. Simpan bukti sumber tracking yang dipakai compositor, waktu kata, keputusan per adegan dan hasil pemeriksaan MP4. Berlaku juga untuk renderer khusus, ASS, dan revisi. Jangan menganggap dry-run, screenshot atau ffprobe sebagai bukti kualitas gerakan.
- **Pilih visual berdasarkan isi percakapan.** Pertahankan wajah untuk reaksi atau jeda penting. Gunakan foto, B-roll atau animasi hanya jika menambah informasi. Tidak ada kuota aset daring atau jumlah sisipan.
  - Cari di katalog lokal dahulu. Untuk bukti faktual, cek konteks, asal, izin dan isi aset sebelum memakainya. Jika objek perlu melakukan aksi khusus, buat sendiri sesuai [Natural Motion](./references/natural-motion.md). Kembali ke pembicara jika sumber tidak memadai.
  - **Tata Letak Bersih & Anti-Bocor:** Jangan menaruh `kinetic-callout`/`hud-tag` menutupi wajah/kepala pembicara, selalu set `"behindHead": []` agar default `Root.tsx` tidak bocor, dan gunakan transisi keluar solid tanpa *ghosting* ([SceneTransition.tsx](../src/components/SceneTransition.tsx)).
  - **Preferensi Output Tetap:** Folder per video `output/<video-slug>/`, `captionStyle: "calm-clean"` (`DM Sans 550`), `1080×1920 30fps CRF 16 bt709` + AMD FidelityFX CAS (`cas=strength=0.55`), dan tampilkan langsung di chat dua blok salin per klip (judul lalu deskripsi) sesuai tahap 4.3 kecuali pengguna meminta format lain.
- **Sebelum menyetujui hasil**, baca [pemeriksaan per klip](./references/clip-review.md). Bandingkan video dengan audio sebelum dan sesudah pergantian pembicara, termasuk saat laporan otomatis kosong. Periksa subtitle pada gambar bergerak.
- **Kamera tenang.** Mulai dari cameraPush false dan cameraBeats kosong. Pertahankan crop jika pembicara masih nyaman di dalam frame. Jangan ikuti anggukan, gerak tangan, tawa pendengar atau jeda pendek. Periksa smart-crop --dry-run dan lihat sebelum, saat dan sesudah tiap perpindahan. Pada shot statis dengan pembicara jelas, kunci framing per shot jika ASD salah. Zoom hanya saat menambah makna, jangan ditumpuk dengan pan. Tinjau video bergerak pada kecepatan normal.
- **Shot panel dan koreksi terakhir.** Pada layar ponsel, cek ukuran wajah selama satu giliran penuh. Dekatkan pembicara ketika shot lebar membuat ekspresi sulit terbaca. Tinjau teks akhir terhadap audio, terutama angka, istilah yang salah dengar dan potongan satu kata. Cocokkan aksi, kontak dan akibat pada sisipan dengan ucapan. Ikuti [pemeriksaan per klip](./references/clip-review.md) sebelum menyerahkan hasil.
- **Uji objek dan kata pemicu.** Bila narasi menyebut benda yang berubah, gambarkan benda itu sendiri dalam keadaan awal dan akhir. Jangan substitusi dengan ikon kata kunci. Jika tidak tersedia, buat adegan orisinal. Baca contoh dua fase di [Natural Motion](./references/natural-motion.md).
- **Animasi natural berbasis aksi.** Saat cerita bergantung pada kejadian fisik, perubahan keadaan, atau lelucon visual, baca [Panduan animasi berbasis aksi](./references/natural-motion.md) sebelum memilih mesin. Gunakan [contoh Carry](./examples/carry.tsx) untuk mempelajari gerak, kontak dan timing. Jika aset yang ada tidak bisa memeragakan aksi, buat adegan baru sesuai cerita. Uji tanpa teks, cek frame kontak dan tonton ulang bersama ucapan. Untuk permintaan sampel mandiri, langsung gunakan alur contoh di panduan tanpa meminta tautan podcast.
- **Golden Safe Canvas (`1080×1920`):** Semua judul, angka, grafik, dan verdict wajib di dalam `x: 88..920`, `y: 250..1390`; caption di `y: 1215..1375` (aman dari header atas, rail tombol kanan `160px`, dan teks bawah `510px` TikTok/Reels/Shorts).
- **Tracking Pembicara Aktif & Anti-Poster (Non-Causal Active Speaker Tracking — WAJIB di Podcast/Diskusi):**
  - `scripts/media_prep.py smart-crop` kini menjalankan **Non-Causal Per-Shot Active Speaker Solver** secara default:
    1. **Anti-Poster / Objek Dinding Statis (`purgedStaticObjects`):** Mengukur gerak piksel kepala (`head_diffs`) dan variasi posisi sepanjang shot; otomatis membuang false-positive poster, helm, atau objek diam di tepi layar (`< 8.5%` / `> 91.5%`).
    2. **Zero-Lag Frame-0 Speaker Lock:** Melakukan lookahead `0.85s` di awal setiap shot agar sejak frame 0 langsung mengunci pembicara yang sebenarnya (bukan menebak berdasarkan luas kotak).
    3. **Lip-Motion ASD + Audio RMS + Side-Profile Fallback (`0.36`):** Mengukur gerak bibir/rahang landmark mulut YuNet resolusi penuh + gating audio RMS + histeresis anti-jitter (`hold >= 0.95s`, `sustain >= 0.30s`) + interpolasi gap dua arah dalam shot yang sama.
  - Gunakan `--dry-run` untuk inspeksi `purgedStaticObjects`, `minCenterX..maxCenterX`, dan `speakerSwitches` tanpa render.
- **Optical Centering & Anti-Void Composition (WAJIB untuk Semua Scene Animasi):**
  - **Uji kecocokan gerak:** tulis aksi utama dalam satu kalimat. Cocokkan efek dengan material dan makna. Untuk hati retak gunakan denyut, belahan yang menjauh, lalu diam. Simpan tuangan dan uap untuk minuman. Ikuti uji tiga fase di [Living Motion Craft](./references/living-motion-craft.md).
  - **Uji regresi overlay:** periksa input `items`, keterbacaan di palet terang dan gelap, serta waktu lokal B-roll dan PiP. Uji dengan latar diam agar gerak video utama tidak menyamarkan overlay yang membeku. Bandingkan tiga frame dan putar sampel setelah revisi.
  - **JANGAN menumpuk animasi di bagian atas lalu menyisakan ruang kosong luas di bawah!** Seluruh cutaway (`LivingKineticEngines.tsx`, `NarrativeStoryFlow.tsx`, `AdaptiveWorlds.tsx`) wajib **optically centered** di tengah Golden Safe Viewport (`top: 220..bottom: 470`, `justifyContent: 'center'`) sehingga nyaman di mata penonton walau kontennya cuma 2 poin.
  - **Isi Kedalaman Visual Sesuai Cerita (BUKAN Asal Penuh):** Selalu lengkapi cutaway yang ringkas dengan **foto atmosfer kontekstual yang 100% sesuai topik (`beat.bgSrc` via `fetch_assets.py photo`)** yang di-blend halus di belakang stage (`opacity 14–22%` + blur), plus aset Lottie/Iconify relevan dan elemen progresif sesuai alur — dilarang keras menempel aset acak hanya supaya tampak ramai.
- **Watermark Transparan Lintas Platform (`WatermarkOverlay.tsx`):**
  - **Referensi Posisi Optimal (YouTube Shorts + TikTok + Facebook Reels Universal Safe Zone `1080×1920`):**
    - **`top-left` (Default Terbaik):** `x: 64, y: 255` — tepat di bawah header/tab aplikasi, bebas dari rail tombol kanan (`150–205px`), bebas dari teks/caption bawah (`510–672px`), dan tidak menutupi wajah.
    - **`top-center` (Jika sumber punya logo kiri-atas seperti *"CLOSE THE DOOR"*):** `y: 248`, rata tengah agar tidak bertabrakan dengan logo podcast sumber.
    - **`above-caption` (Anti-crop ekstra):** `y: 1135`, rata tengah halus di atas zona subtitle.
  - **Transparansi & Ukuran Ideal:** `opacity: 0.24` (rentang optimal `0.15–0.30`), lebar `110–140px` (`8–12%` lebar layar), warna putih monokrom + subtle drop shadow agar tetap terbaca di latar gelap maupun terang.
  - Gunakan identitas yang dipilih pengguna saat intake. Jangan mengambil logo proyek lain atau menetapkan nama kanal bawaan. Simpan file watermark di proyek lokal pengguna. Gunakan posisi top-center bila logo sumber memenuhi kiri atas.
- **Motion Sesuai Alur Cerita (Story-Driven Choreography, BUKAN Tempel Aset Lalu Digoyang):**
  - **Penyutradaraan per cerita.** Baca [Creative Direction](./references/creative-direction.md) sebelum memilih momen. Tandai ucapan yang membutuhkan bukti visual, aksi atau keheningan. Tidak ada kuota overlay. Nol animasi sah. Pertahankan ciri channel antarvideo.
  - **Pilihan teknik saat dibutuhkan**
    - Pilih dari katalog berikut atau buat ilustrasi orisinal. Urutan daftar tidak menentukan prioritas.
      Pilih otomatis sesuai isi ucapan pembicara (JANGAN pernah memaksakan 1 gaya ke semua klip):
      1. **#1 · 3D Anatomi / Organ Hidup (`anim-stomach-acid` / `animations/styles/zach-d-films` + `lottiefiles` medis):** wajib saat membahas organ tubuh, lambung/GERD, paru, jantung, otot, pencernaan, atau mekanisme biologis.
      2. **#2 · Fluid Liquid + 3D Clay (`studio-fluid-clay` + `fetch_assets.py fluent3d` 1.500+ MIT):** wajib saat membahas minuman/kopi, makanan/roti, kebiasaan pagi, tidur, otak/energi — aliran cairan elastis (`evolvePath`) + squash-stretch spring + percikan tetesan + uap organik.
      3. **#3A · Real 1080p Cinema B-Roll + Masked Kinetic Text (`studio-broll-kinetic` + `fetch_assets.py mixkit` 1080p MP4 gratis tanpa API key):** wajib untuk visual nyata sinematik (tuangan espresso, adonan roti, olahraga, kota, bisnis, lifestyle) di belakang tipografi fokus-tarik & sapuan stabilo borderless.
      4. **#3B · LottieFiles Pro After Effects (`living-lottie-stage` + `fetch_assets.py lottiefiles` gratis tanpa API key):** animasi vektor multi-layer AE asli (ekstrak otomatis `.lottie` ke `.json` untuk `@remotion/lottie`) untuk alur edukasi, medis ringan, proses kerja, & karakter halus.
      5. **#3C · Johnny Harris / Vox Archival Photo Collage 35mm (`studio-editorial-collage` + `fetch_assets.py photo`):** kolase 1–2 foto nyata ditempel tape di meja grid editorial, pan kamera 3D halus, highlighter merah, panah tinta hidup `evolvePath`, & light leak 35mm — ideal untuk bisnis/margin, fakta investigasi, sejarah, & studi kasus.
      6. **#4 · Vox Editorial Paper & Live Ink (`verdict-scale`, `narrative-journey-path`, `narrative-morph-shift`, `narrative-doc-annotate`, `editorial-paper-quote`, `growth-chart`):** kanvas kertas/tinta terbuka berbasis `@remotion/paths` + `roughjs` + timbangan mekanis fisik SVG.
      7. **#5 · Expressive Story / Stick-Figure (`animations/styles/stick-figure` via `adaptive-clip-cutaway`):** karakter ekspresif memeragakan cerita/komedi/anecdote podcast.
    - **PERMANENTLY BANNED STYLES (DIBLOKIR OTOMATIS DI `verify_sync.py`):**
      - Periksa daftar BANNED_CARD_OVERLAYS di scripts/verify_sync.py. Hindari juga kartu terselubung dalam aset baru, termasuk tumpukan panel dan angka terapung dalam kotak.
      - ❌ **Static Floating 3D / Product on Dark Spotlight:** `prop-float`, `keynote-prop-stage` (objek diam melayang naik-turun di spotlight gelap + panah statis — DILARANG PERMANEN!).
    - **3 Narrative Story Flow Engines (`@remotion/paths` — GERAK MENGALIR SESUAI ALUR):**
      1. `narrative-journey-path` (kurva S organik digambar live via `evolvePath` + beacon meluncur di atas jalur via `getPointAtLength` membuka 3 tonggak cerita tanpa kotak).
      2. `narrative-morph-shift` hanya untuk perbandingan konsep abstrak dengan alasan tertulis di contextReason. Jangan gunakan untuk perubahan benda, tempat atau peristiwa fisik.
      3. `narrative-doc-annotate` (foto dokumenter nyata `bgSrc` + lingkaran fokus & panah kurva digambar live via `evolvePath` langsung ke objek penting).
    - **3 Kinetic Typography & Editorial Worlds (`KineticTypographyWorlds.tsx` — ZERO CARDS, dari 5 Open-Source Motion Skills):**
      1. `kinetic-word-flash` (semburan kata ritmis fokus-tarik `blur+rise` + jeda hening *hold* pada kata klimaks, dari `iart-ai/motion-skills` + `remotion-kinetic-kit`).
      2. `kinetic-rack-focus` (pergeseran fokus lensa optik 3-lapisan antara pernyataan A ke punchline B + sapuan stabilo borderless).
      3. `kinetic-editorial-roll` (slot rol mekanis vertikal berputar melewati opsi lalu mengunci kata akhir dengan garis tinta `evolvePath`, dari `lifeprompt-team/remotion-scenes` + `iart-ai/motion-skills`).
    - **5 Open-Source Motion Studio Skills Terpasang Langsung (`skill/motion-skills/`):**
      - `iart-ai/motion-skills` (`animation-principles`, `motion-art-direction`, `talking-head-b-roll`, `animated-infographic`, `iart-craft/craft.md` & `motion-catalog.md`: *Avoid Slide-Deck Default*, *Put Content in Time Not Space*, 12 prinsip gerak, eye-trace choreography).
      - `haidrrrry/claude-remotion-skill` (`remotion-motion-graphics/SKILL.md`, `design-rules.md`, `motion-patterns.md`: aturan 60/30/10, maks 1 glow/frame, *holds* sebagai ritme, SFX pre-hit `-2..-3` frame, 2-pass `-14 LUFS`).
      - `remotion-dev/skills` (`remotion-best-practices/`: `timing.md`, `transitions.md`, `motion-blur.md`, `text-highlights.md`, `light-leaks.md`, `audio.md`, `video-matting.md`, `measuring-text.md`).
      - `diegolopezislas13-jpg/remotion-kinetic-kit` (`primitives-reference.tsx`: focus-pull blur+rise, LightSweep, film grain).
      - `lifeprompt-team/remotion-scenes` (`README.md`: referensi 201+ katalog scene 16 kategori).
    - Gunakan living-lottie-stage atau living-lottie-badge jika geraknya sesuai. Chat dan pencarian hanya untuk kejadian nyata dalam cerita dengan contextReason. Hindari dashboard, kotak daftar dan panel perbandingan.

    - **Cari aset hanya jika dibutuhkan.**
      - Saat memilih aset, sertakan proyek sebelumnya di batch yang sama.
        ```bash
        python scripts/asset_picker.py --topic "<kata kunci topik & emosi>" --exclude-from projects/<klip-sebelumnya>/project.json
        ```
      - Ambil channelIdentity dari proyek pertama. Periksa kecocokan localScenes dan recommendedVisualWorlds. Jika hasil kosong pertahankan wajah atau buat adegan khusus.
    - **Universal Worlds lainnya:** `adaptive-myth-buster`, `adaptive-stat-impact`, `adaptive-story-quote`, `adaptive-process-flow`, `adaptive-meter-shift`, `adaptive-duel-compare`, `adaptive-clip-cutaway` (`animations/styles/` kustom). Lihat [living-motion-craft.md](./references/living-motion-craft.md) & [animation-styles-pack.md](./references/animation-styles-pack.md).
  - **DILARANG asal pakai `world-*` spesifik (`LivingMotionWorlds.tsx`):** Adegan `world-cycling-collapse`, `world-warm-tea`, `world-oxygen-drain`, `world-xray-scanner`, `world-marathon-tape` HANYA boleh dipakai jika topik video benar-benar sesuai (sepeda/teh/paru/rontgen/lari). Untuk topik lain (gizi/micin, tidur, psikologi, finansial, teknologi, bisnis, dst.), pilih teknik sesuai panduan desain adaptif, termasuk komposisi orisinal bila katalog tidak cocok.
- **ANTI-CARD & OPEN-SOURCE EDITORIAL MOTION CRAFT (ZERO SAAS CARD SLOP!):**
  - **DILARANG KERAS** membuat desain kotak/card berbingkai (`borderRadius` + `border` + background kotak ala presentasi web/SaaS) lalu cuma dikasih animasi slide/pop! Overlay card lama (`cutaway-card`, `bento-compare`, `progress-card`, `health-bar`, `ios-toggle`) **DIBLOKIR OTOMATIS** oleh `scripts/verify_sync.py`.
  - **Ganti dengan Tata Bahasa Motion Editorial Terbuka (Vox / `iart-ai/motion-skills` / `remotion-kinetic-kit`):**
    1. **Metafora Fisik Nyata:** `verdict-scale` (timbangan mekanis SVG dengan palang miring fisika spring + coretan tinta live `evolvePath` + sapuan stabilo — NOL kotak!).
    2. **Split-Screen Diagonal Penuh:** `adaptive-duel-compare` (tirai diagonal full-bleed `clipPath` yang bergeser dinamis + tipografi raksasa tanpa batas + coretan tinta — NOL card!).
    3. **Full-Bleed Curtain Wipe:** `adaptive-myth-buster` (sapuan laser penuh dari ujung ke ujung layar di atas foto `bgSrc` — NOL bingkai kotak!).
    4. **Jalur Tinta & Kanvas Terbuka:** `narrative-journey-path`, `narrative-morph-shift`, `narrative-doc-annotate`, `growth-chart` (`@remotion/paths` + `roughjs` langsung di atas kanvas terbuka).
    5. **Diegetic UI HANYA Jika Konteksnya UI Asli:** `living-search-scan` / `living-chat-convo` HANYA dipakai bila pembicara memang membahas pencarian/chat/DM (maks 1 klip per wave).
- **STANDAR RESOLUSI, FPS & BITRATE ANTI-PECAH (YouTube Shorts, TikTok, Facebook Reels):**
  - **Resolusi Wajib:** **`1080×1920`** (9:16 Full HD; hindari upscale 4K untuk TikTok/Reels agar tidak memicu re-kompresi agresif).
  - **FPS Optimal Anti-Pecah:**
    - **Default Podcast / TalkingHead / Edukasi: `30 fps`** (`"fps": 30` di `project.json`) — pada batas bitrate TikTok & FB Reels, `30 fps` memberi **2× data per frame** dibanding `60 fps` sehingga wajah, rambut, dan teks tetap tajam tanpa pecah/macro-blocking (plus render 2× lebih cepat).
    - **Gaming / Sports / Fast Action ONLY: `60 fps`** — hanya bila footage sumber asli 60fps & gerakan cepat, gunakan `CRF 15` (`15–20 Mbps`).
  - **Master Encoding (`remotion.config.ts`):** H.264 High (`yuv420p`, `--color-space=bt709`), **`CRF 16`** (`10–15 Mbps` @ 30fps), `jpegQuality: 95`, `x264Preset: medium`, audio AAC **`320k`** 48kHz (`-14 LUFS`).
- **Durasi mengikuti aksi.** Gunakan waktu sesingkat yang dibutuhkan agar gerak dan makna terbaca, maksimal 4,5 detik per cutaway. Jaga wajah tampil minimal 70% dari klip lengkap. Jangan memanjangkan sisipan pendek agar memenuhi kuota.
- **Suara.** Pertahankan dialog dan ruang hening. BGM opsional. Pilih foley hanya untuk aksi yang terdengar. Gunakan [pustaka suara](./references/sound-design-pack.md) sesuai kebutuhan.
- **ANTI-SLOP MULTI-CLIP & MAX 5 CLIPS PER BATCH (WAJIB saat diminta `>= 2 clip`):**
  - **MAX 5 KLIP PER WAVE (ANTI-PABRIK):** Dilarang memproduksi `> 5` klip sekaligus dalam satu skrip template massal karena pasti merusak kreativitas dan membuat pola animasi seragam. Jika user minta `> 5`, bagi menjadi gelombang maks 3–5 klip yang digarap serius satu per satu.
  - **Satu channel, alur bebas.** Kunci theme, captionStyle dan watermark. Variasikan sudut pandang, ritme, aksi dan porsi wajah berdasarkan cerita. Hindari mendaur ulang klip, foto, prop, Lottie atau musik latar. Pertahankan bunyi identitas seperlunya.
- **COMPLETE TOPIC ARC GATE (TOPIC-START KE TOPIC-END — DILARANG CUT NANGGUNG!):**
  - **Cut Pertama = Tepat Saat Topik Mulai Dibahas (0.0s Hook):** DILARANG memulai klip di sisa topik sebelumnya atau basa-basi kosong (`"iya kan..."`, `"jadi gini..."`, `"kembalikan..."`). Geser `-ss` tepat ke **kalimat pembuka topik/hook** yang langsung memicu rasa penasaran, konflik, atau cerita.
  - **Cut Terakhir = WAJIB Setelah Topik Selesai Dibahas atau Pindah Topik (Anti-Nanggung!):**
    - **DILARANG KERAS** memotong klip di tengah cerita hanya karena durasi sudah menyentuh `60 detik`! Selalu baca transkrip hingga `20–45 detik` sesudah puncak *Most Replayed* untuk menemukan **titik tuntas topik** (kesimpulan final, punchline/tawa selesai, atau tepat sebelum host berpindah ke topik baru) plus beri **napas penutup `0.4–0.8 detik`** agar akhir video terasa natural, tidak terpotong tiba-tiba.
    - **Durasi Mengikuti Ketuntasan Cerita (`45–120 detik`, ideal `55–90s`):** YouTube Shorts, TikTok, dan Reels mendukung hingga `180 detik`; jangan pernah korbankan ending cerita demi memaksa potongan kaku `60s`.
    - **Wajib Buffer Saat Download `--section`:** Saat mengunduh potongan dari video panjang, selalu tambah **buffer `+30–45 detik` di belakang**, transkripsi dulu untuk mengecek akhir topik yang benar-benar tuntas, baru potong presisi ke `slice_16x9.mp4`.
  - **Audit Skor Viralitas & Kelengkapan:** Sebelum render, verifikasi 4 kriteria (Hook 3 detik, Ketuntasan alur sampai akhir topik, Pemicu komentar/debat, Shareability) + lolos cek ending di `scripts/verify_sync.py`. Jika ending masih menggantung → perpanjang potongannya sampai topik selesai!
- **Subtitle bawaan semua klip memakai DM Sans 550** (Remotion dan Python V2).
  - Tetapkan `captionStyle: "calm-clean"` untuk seluruh batch. `auto` juga memakai DM Sans di semua tema. Ganti gaya hanya atas permintaan pengguna.
  - Pakai font lokal `public/fonts/dm-sans/DM-Sans.ttf`, `opsz 14`, 54 px pada 1080×1920. Tulis dengan kapitalisasi alami, pertahankan nama dan singkatan. Maksimal dua baris per frasa, periksa pemenggalan di layar HP.
  - Tampilkan satu frasa sekaligus dalam putih hangat #FCFAF5. Sesuaikan gerak masuk dengan tempo kata dan jeda. Naik 3–10 px sambil muncul lembut selama 100–200 ms, lebih singkat untuk ucapan cepat. Setelah masuk, posisi dan ukuran diam. Frasa di bawah 450 ms langsung tampil. Redupkan di akhir hanya bila ada jeda atau dialog selesai.
  - Pilih kata yang benar-benar ditekankan setelah mendengar dialog. Pada V2 dan Remotion, ubah warna dari putih ke #F5D08A selama 130 ms sejak kata diucapkan lalu tahan sampai frasa berganti. Untuk ASS gunakan gerak masuk dan redup per frasa. Hindari pantulan, karaoke, kotak dan outline tebal. Periksa contoh ucapan cepat, jeda dan respons singkat dalam video.
  - Untuk renderer Python khusus, gunakan put_subtitle dari scripts/v2_captions.py bersama waktu kata hasil edit. Jangan tempel caption statis untuk dialog. Pertahankan waktu kata asli bila tersedia dan koreksi waktu interpolasi saat tidak cocok dengan audio.
  - Judul dan tipografi cutaway tetap mengikuti arahan visual masing-masing.
- **Pilih sumber visual sesuai fungsi dan kunci animasi ke ucapan.**
  - **NO STATIC-IMAGE WOBBLE SLOP:** DILARANG KERAS hanya menempel gambar PNG/JPG hasil generate di atas wallpaper statis lalu cuma dikasih animasi goyang-goyang naik-turun (`sin()` bobbing)! Itu bukan motion graphics. Setiap cutaway WAJIB punya **gerakan internal yang hidup & interaktif**: animasi vektor Lottie asli (`@remotion/lottie` dari `fetch_assets.py noto` / `useanim`), animasi jalur/morphing `@remotion/paths` (`NarrativeStoryFlow.tsx`), mekanisme UI bergerak nyata, animasi vektor/kode fluid (`PutbalMotionWorlds.tsx`, `SportMotionWorlds.tsx`, `MinimalMotionWorlds.tsx`), animasi 2D/3D (`animations/styles/` dengan `template.html` dikustomisasi), atau video B-roll bergerak (`fetch_assets.py video`).
  - **Jika aset tidak cocok, lanjutkan sendiri.** Ikuti [urutan pencarian dan pembuatan](./references/creative-direction.md#pilihan-sumber). Untuk aksi khusus, buat animasi orisinal dengan kode. Untuk ilustrasi umum, cari aset berlisensi lalu buat sendiri bila perlu. Untuk bukti faktual, gunakan sumber terverifikasi atau kembali ke wajah. Jangan memakai hasil pertama secara otomatis. Baca [Natural Motion](./references/natural-motion.md) dan contoh Carry sebelum menggambar.
  - **DILARANG TEMPLATE ABSTRAK POLOS / GEOMETRI KAKU:** Dilarang menempelkan batang garis kosong (`minimalistic-graphics` default), pohon garis polos (`dan-koe` default), atau siluet kaku generik ke podcast cerita manusia.
  - **WAJIB TIMING TERKUNCI KE KATA (`WORD-LOCKED SYNC`):** DILARANG menebak-nebak detik mulai/selesai animasi! Setiap `overlay.startSec` WAJIB dikunci tepat pada `word.startSec - 0.08` dari **kata pemicu sebenarnya** di `words.json` (contoh: animasi searching baru mulai tepat saat pembicara mengucapkan kata *"searching"*, bukan 5 detik sebelumnya; quote baru masuk tepat saat kalimat quote mulai diucapkan!).
  - **GERBANG WAJIB `scripts/verify_sync.py` (Single + Multi-Clip `--batch`):** Sebelum render final, WAJIB jalankan:
    - Single clip: `python scripts/verify_sync.py projects/<slug>/project.json` (audit word-lock `BEFORE / DURING / AFTER`, filler hook 0.0s, calm subtitle, rasio wajah >= 70%).
    - Batch: python scripts/verify_sync.py --batch projects/c1/project.json projects/c2/project.json. Tambahkan --history di akhir diikuti path proyek terdahulu. Perbaiki pengulangan berdasarkan isi. Gunakan --varied-brand hanya untuk identitas berbeda yang diminta pengguna.
  - Pilih transisi karena hubungan antaradegan. Potongan langsung sah. Jangan menggilir efek untuk memenuhi daftar.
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
2. **Mau buat berapa clip?** (contoh: `1 clip`, `3 clip`, atau `5 clip` — maks 5 klip per wave).
3. **Sudah punya watermark / logo sendiri?** *(WAJIB ditanyakan sebelum mulai produksi klip!)*
   - Jika **sudah punya** (file PNG transparan / teks handle channel) → minta path file atau teksnya lalu pasang di `project.json` (`watermark: { src/text, position: "top-left" | "top-center", opacity: 0.24 }`).
   - Jika **belum punya**, tawarkan pembuatan logo transparan, teks handle miliknya atau tanpa watermark. Jika sudah ditentukan untuk batch ini, jalankan pilihan itu tanpa bertanya ulang. Pada V2 isi `watermark` sekali di plan, gunakan `null` jika pengguna memilih tanpa watermark.
4. **Preferensi durasi dan identitas channel?** Default topik utuh 55–90 detik, maksimal 120 detik. Gunakan identitas yang sama jika sudah diketahui.

*(Jika user sudah kirim link YouTube + minta langsung jalan, catat default `1 clip, tuntas topik 55–90 detik, TalkingHead`, lalu langsung masuk Tahap 2.)*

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
     - Setelah user pilih klip di Tahap 2, download HD **hanya potongan terpilih** pakai `--section` dengan **buffer ekstra `±5s` di awal dan `+30–45s` di akhir** agar bisa cek ketuntasan topik sebelum trim final.
   - Jika tidak ada subtitle YouTube & user ingin scan penuh, fallback download audio-only ringan (`m4a`) lalu `faster-whisper` (`vad_filter=True`).
3. **Tawarkan daftar kandidat momen bernomor** (jumlah kandidat = minimal `jumlah clip diminta + 2`, maksimal 10). Setiap kandidat wajib memuat:
   - **Judul singkat** (5–8 kata, bikin penasaran).
   - **Timestamp & estimasi durasi** (**WAJIB tuntas dari awal topik sampai akhir topik / pindah topik**, `45–120 detik`, ideal `55–90s` — JANGAN memotong nanggung di tengah pembahasan; contoh: `00:06:57–00:08:22 · 85s`).
   - **Hook line** (kalimat pembuka 2 detik pertama).
   - **Inti / Payoff** (quote, plot twist, atau insight penutup).
   - **Keputusan visual** (kapan wajah dipertahankan dan aksi apa yang perlu ditampilkan, bila ada).
4. **Minta user memilih:** *"Pilih nomor mana saja yang mau dibuat (misal: `1, 3, 4`), atau ketik `cari lagi`."*
   *(Jika user sejak awal minta *"langsung kerjakan"*, pilih kandidat #1 terkuat dan langsung lanjut Tahap 3.)*

### Jalur 2B — Belum Punya Video (Butuh Ide Konten `FacelessExplainer` / `TalkingHead`)
Berikan tepat **10 ide konten bernomor** sesuai niche user (masing-masing: Judul, Hook Line, Payoff, Visual Beat, dan rekomendasi format `FacelessExplainer` / `TalkingHead`). Minta user pilih nomor → bantu susun skrip (target ~3.5 kata/detik) + minta upload rekaman/voiceover → lanjut Tahap 3.

---

## Tahap 3: Rencana Motion Graphics & Persiapan Clip
Untuk setiap clip yang dipilih user di Tahap 2:

### 3.1 Potong, Gimbal Smart-Crop, Denoise & Transkripsi
```bash
# 1. Potong segmen pas mulai kalimat hook topik (buang sisa topik sebelumnya) & akhiri SETELAH topik tuntas dibahas / pindah topik (+0.5s napas penutup, DILARANG cut nanggung!)
ffmpeg -y -ss <START> -i "raw/<id>.mp4" -t <DUR> -c:v libx264 -preset fast -crf 17 -pix_fmt yuv420p -c:a aac -b:a 192k "projects/<slug>/slice_16x9.mp4"

# 2. Reframe 9:16 gimbal ACTIVE SPEAKER face-lock + directional motion blur (YuNet lip-motion ASD + audio RMS + dual HSV+MAD cut lock)
#    Otomatis melacak orang yang sedang berbicara di shot 2-3 orang (cek dulu pakai --dry-run bila perlu; pakai --focus-map hanya jika butuh override manual!)
python scripts/media_prep.py smart-crop "projects/<slug>/slice_16x9.mp4" "projects/<slug>/slice_9x16.mp4" --stride 2 --motion-blur 0.6

# 3. Bersihkan suara studio (DeepFilterNet3 48kHz + -14 LUFS stereo)
python scripts/media_prep.py denoise "projects/<slug>/slice_9x16.mp4" "public/media/<slug>.mp4" --atten-lim 14

# 3b. (Wajib jika sumber mentok 1080p untuk TikTok/YT Shorts) Sharpening natural AMD FidelityFX CAS + micro-contrast bt709:
ffmpeg -y -i "public/media/<slug>.mp4" -vf "cas=strength=0.55,eq=contrast=1.03:saturation=1.04" -c:v libx264 -preset fast -crf 17 -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a copy "public/media/<slug>-cas.mp4"

# 4. Transkripsi presisi per kata + ekspor ASS safe-zone
python scripts/transcribe.py "public/media/<slug>.mp4" -o "projects/<slug>/words.json" --lang id --model small --max-words 4 --max-chars 22 --ass "projects/<slug>/subs.ass"
```
*(RIFE hanya untuk kebutuhan gerak khusus. Gunakan --factor 2 untuk menggandakan durasi beserta suara. Untuk mempertahankan durasi sumber 24/25/30fps, jalankan `python scripts/media_prep.py slowmo "public/media/<slug>.mp4" "public/media/<slug>-60fps.mp4" --fps 60 --realtime`.)*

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
- Tentukan dulu fungsi visual. Tambahkan prop atau ikon hanya jika membantu penonton memahami ucapan. Potongan langsung dan jeda tanpa grafis sah.
  - **ATURAN ADAPTIF ASET & PALET WARNA + `skill/animation-skills/` (WAJIB):** Seluruh 11 panduan gaya dari `claude-animation-skills` tersimpan di `skill/animation-skills/` (`stick-figure`, `kurzgesagt`, `breakdown`, `graph`, `dan-koe`, `minimalistic-graphics`, `map-route`, `low-poly`, `minecraft`, `zach-d-films`, `zach-3d-films`).
    - **Relevansi visual.** Untuk tindakan fisik, tampilkan bagian benda yang bekerja dan akibatnya. Untuk urutan, pilihan, sebab, peran atau skala, hubungan itu sendiri boleh menjadi subjek animasi. Tiap garis, angka dan label harus menjelaskan bagian spesifik dialog. Hindari prop generik, template berulang dan ornamen tanpa fungsi.
    - **Warna:** pertahankan theme, subtitle dan identitas channel. Pilih warna ilustrasi yang sesuai dengan latar dan kontras. Contoh aksen berikut opsional.
      - *Refleksi / Musik / Seni / Keluarga:* Warm Archival Parchment + Terracotta + Sage (`#F6F1E7`, `#C8553D`, `#5D736B`) atau Deep Pine Slate + Tungsten Gold (`#0E181A`, `#E8A849`).
      - *Medis / Kesehatan / Peringatan:* Clinical Ivory + Crimson (`#F8F7F4`, `#DC2626`) atau Deep Slate + Emerald Pulse (`#0D171A`, `#10B981`).
      - *Bisnis / Branding / Teknologi / Data:* Crisp Paper + Cobalt / Swiss Amber (`#FFFFFF`, `#2563EB`, `#D97706`) atau Matte Graphite + Cyan (`#0F1117`, `#0EA5E9`).
      - *Olahraga / Komedi / Energi Tinggi:* High-Contrast Charcoal + Citrus / Vermilion (`#111318`, `#FACC15`, `#EF4444`).
      - *Sains / Kosmos:* baru gunakan Deep Indigo + Flat-Vector Planet (`anim-kurzgesagt`).
      - **KONTINUITAS TONE PER CLIP:** Jaga permukaan (`surface: "white"` / `"paper"` vs gelap) tetap kohesif antar scene dalam 1 clip — hindari lompatan kontras ekstrem dari studio putih terang langsung ke latar hitam pekat kecuali sengaja membuat kontras dramatis *before/after*.
      - **Tanpa kartu.** Gunakan ruang terbuka. Sesuaikan gerak dengan material dan makna. Beri tumpuan pada benda, gerakkan jalur sesuai urutan, tahan hasil agar terbaca. Hindari gerak mengambang terus-menerus.
  - **Saat ada klaim/mitos yang dibantah:** `adaptive-myth-buster` (cutaway penuh dengan scanner wipe + `leftIcon`/`rightIcon` sesuai topik) atau `editorial-pointer` / `kinetic-callout` (`title` + `highlightPhrase` untuk `strikeText: true` di atas live speaker) + `punch-in`.
  - **Saat pembicara menyebut angka, harga, statistik, atau gejala:** `adaptive-stat-impact` (`fromNum`→`toNum`, `prefix`, `unit`, `iconifyIcon`), `adaptive-meter-shift` (transisi meteran naik/turun), `editorial-rack-dial`, `editorial-elevation`, atau `growth-chart` (kanvas terbuka tanpa kartu).
  - **Saat ada kutipan kuat atau analogi:** `adaptive-story-quote` (`surface: "paper"` atau mood gelap + `highlightPhrase` + `iconifyIcon`), `editorial-paper-quote`, `studio-editorial-collage`, atau `studio-fluid-clay`.
  - **Saat membandingkan A vs B / pro vs kontra (JARANG — jangan dijadikan default!):** HANYA pakai `adaptive-duel-compare` jika pembicara benar-benar memperdebatkan 2 pilihan/kubu secara eksplisit. Jangan ulangi pola "VS" di setiap klip; variasikan `surface: "paper"` vs gelap dan utamakan `adaptive-meter-shift`, `adaptive-process-flow`, `adaptive-stat-impact`, `adaptive-story-quote`, `adaptive-myth-buster`, `growth-chart`, `timeline-journey`, atau `editorial-pointer` sesuai konteks obrolan.
  - **Saat ada mekanisme bertahap / kronologi / kesimpulan:** `adaptive-process-flow` (`items[].icon` + `time` + `label` + `detail`), `timeline-journey`, `growth-chart`, atau `editorial-victory-chrono`, dipadukan `cameraBeats` & SFX (`whoosh`, `pop`, `slam`, `riser`, `chime`) seperlunya agar ritme klip terasa hidup.
  - Untuk ilustrasi eksternal, render adegan seperlunya melalui animations/styles/<style>/build.py. Simpan ke public/media/<cutaway>.mp4 dan sisipkan melalui adaptive-clip-cutaway. Potong sesuai durasi aksi.

### 3.3 Konfirmasi Rencana dan Perbandingan Alur
Jalankan python scripts/motion_review.py --check dengan seluruh path plan batch, termasuk plan captions saja atau scenes eksplisit. Tinjau kandidat terhadap dialog dan catat keputusan di proyek. Lakukan pemeriksaan manual bila plan belum tersedia dan ulangi sesudah plan dibuat. Tampilkan identitas channel sekali, lalu per klip rangkum pembuka, keputusan wajah atau visual, pemicu, suara dan penutup. Jika semua baris terasa bisa dipertukarkan, susun ulang berdasarkan transkrip sebelum meminta konfirmasi.
*"Rencana motion, sound design, & caption siap. Lanjut ke Visual Gate & Render, atau ada yang mau disesuaikan dulu?"*
*(Lewati jeda konfirmasi ini jika user sejak awal meminta eksekusi langsung tanpa jeda.)*

---

## Tahap 4: Visual Gate, Render & Delivery
Jalankan dari sini sampai semua clip selesai tanpa berhenti (kecuali ada temuan cacat di Visual Gate yang perlu diperbaiki dulu).

### Pemeriksaan per klip, termasuk render kustom

Gunakan jalur produksi bawaan untuk semua batch. Mulai dengan source dan words. Biarkan kamera, posisi subtitle dan pembagian layar otomatis. Hilangkan key scenes untuk pemilihan otomatis sesuai transkrip. Gunakan scenes eksplisit saat menyetujui adegan khusus, termasuk [] bila pengguna meminta atau audit seluruh bagian menyimpulkan wajah saja sudah tepat. Jangan isi [] sebagai nilai awal. Jika memakai scenes eksplisit, masukkan seluruh sisipan yang dipilih karena jalur otomatis dilewati. Periksa scenes.json setelah preview. Jika tidak ada kecocokan, agen menilai apakah insert diperlukan, mencari aset lokal lalu eksternal berlisensi bila sesuai, atau membuat aksi orisinal. Jangan mengulang efek demi mengisi durasi. Baca [visual lintas topik](./references/story-visuals.md) untuk semua tema. Renderer dapat mencari gambar Openverse dengan kata kunci objek publik. Gunakan online false untuk proyek offline. Agen wajib meninjau sumber, hasil dan visualReview. Untuk subjek di luar kamus, ikuti prosedur animasi orisinal. Gunakan original true bila katalog salah konteks. Jangan membebankan pemilihan mesin kepada pengguna.

Sertakan upload.title dan upload.description per klip di plan agar renderer menulis salinan siap unggah. Masukkan sourceWords jika tersedia saat cuts dipakai. Periksa boundaryReview dan audio asli. Jangan menganggap validasi waktu sebagai bukti bahwa ide pembicara sudah tuntas. Pertahankan pilihan watermark dari intake.

- Dengarkan sumber minimal 3 detik sebelum dan sesudah kedua titik potong jika tersedia. Periksa kembali audio MP4 final. Pertahankan premis yang diperlukan, jawaban lengkap, dan reaksi yang menutupnya. Jika pembicaraan masih berlanjut, perluas rentang atau pilih subtopik lengkap. Catat kalimat terakhir serta topik berikutnya. Durasi stream yang cocok saja tidak membuktikan topik selesai.
- Kunci framing selama wajah nyaman di tengah. Haluskan perpindahan dalam shot ketika kepala mendekati tepi, tanpa menghaluskan lintas cut. Periksa awal, puncak, dan akhir gerakan seperti tertawa. Untuk dua pembicara, periksa tiap panel termasuk batas dalam split dan pindahkan subtitle ke ruang aman. Jangan memperbesar potongan dahi bawaan sumber. Pilih reaksi lain pada waktu yang sama jika tersedia.
- Periksa `inspectFaceEdges` dari audit V2 (nomor frame). Nilai null berarti detektor tidak tersedia. Sampel YuNet bisa melewatkan wajah, terutama di garis pemisah. Periksa visual peralihan secara manual. Lihat `inspectFastCaptions` untuk frasa di bawah 0,65 detik atau di atas 25 karakter/detik. Gabungkan atau ringkas sesuai makna, pertahankan negasi, nama, angka dan punchline. Untuk video 1080×1920 uji `put_subtitle(..., max_size=60)` jika teks terlalu kecil. Cek keterbacaan dengan ukuran layar ponsel.
- Tentukan fungsi animasi per momen. Pertahankan wajah saat ucapan emosional dan reaksi lucu. Variasikan bahasa visual antar-klip. Hindari kartu, ikon mengambang, dan pola cutaway berulang. Gerak fisik punya tumpuan, persiapan, kontak, respons dan pemulihan. Periksa beberapa frame di sekitar kontak, lalu putar dalam tempo asli. Hapus elemen yang mengganggu dialog.
- Render ulang bagian bermasalah dan periksa MP4 hasil revisi. Bedakan pemeriksaan otomatis, inspeksi sampel, dan peninjauan penuh saat melaporkan hasil.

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

### 4.2 Render Final HD Anti-Pecah (1080×1920, 30fps Default) & Verifikasi Output
- Sebelum delivery, ulangi [pemeriksaan gerakan, subtitle dan variasi](./references/clip-review.md) pada **MP4 hasil encode**. Perbaiki dan uji kembali interval yang gagal. Simpan versi sebelumnya saat merender revisi.
- **Folder Output Wajib Per Video YouTube (`output/<video-slug>/`):** JANGAN pernah menaruh `.mp4` langsung berantakan di root `output/`. Setiap link YouTube / video sumber wajib dibuatkan subfolder tersendiri yang rapi (misal `output/pandji-felix-putbal/<clip-slug>.mp4`, `output/raditya-dika-dr-tirta/<clip-slug>.mp4`).
- **Standar Anti-Pecah YT Shorts, TikTok & FB Reels:**
  - Gunakan **`1080×1920` @ `30 fps`** (`"fps": 30`) sebagai default semua podcast/talking-head/edukasi agar jatah bitrate per frame **2× lebih besar** dan tidak pecah/blur saat di-recompress TikTok & FB Reels (`60 fps` HANYA untuk klip gaming/sports/fast-action dari sumber 60fps).
  - `remotion.config.ts` sudah mengunci `jpegQuality: 95`, `codec: h264`, `pixelFormat: yuv420p`, `crf: 16` (`~12–15 Mbps` @ 30fps), `x264Preset: medium`, `audioBitrate: 320k` — tambahkan `--color-space=bt709` saat render agar terdeteksi HD (bukan SD `bt470bg`).
- **Mode Full Motion Graphics (Remotion):**
  ```bash
  npx remotion render build-check <CompositionId> output/<video-slug>/<slug>.mp4 --props=projects/<slug>/project.json --concurrency=4 --gl=angle --pixel-format=yuv420p --color-space=bt709 --crf=16
  ```
- **Mode Fast ASS Burn-In (cepat tanpa Remotion):**
  ```bash
  python scripts/media_prep.py burn-ass "public/media/<slug>.mp4" "projects/<slug>/subs.ass" "output/<video-slug>/<slug>-fast.mp4"
  ```
- **Verifikasi stream akhir & pembersihan cerdas:**
  ```bash
  python scripts/media_prep.py probe "output/<video-slug>/<slug>.mp4"
  python scripts/media_prep.py cleanup --raw
  ```
  - **Otomatis setelah batch selesai:** jalankan `cleanup --raw` (hapus `build-*`, `*.m4a`, `*_raw.mp4`, `*.pcm` — aman karena transkrip `*_transcript.txt` & video full `raw/<id>.mp4` tetap ada kalau user mau lanjut clip lain).

### 4.3 Judul dan deskripsi siap salin di chat

Setelah setiap render atau revisi final, kirim hasil per klip langsung dalam balasan. Tampilkan tautan video bernomor di luar blok. Segera di bawahnya buat dua blok kode berbahasa `text` yang terpisah supaya masing-masing kolom YouTube bisa disalin dengan sekali klik. Ulangi untuk setiap klip. Tabel, tautan folder atau lampiran teks hanya pelengkap. Jangan meminta pengguna membuka berkas untuk menyalin judul dan deskripsi.

**Cek balasan sebelum dikirim.** Untuk N klip final harus ada N tautan MP4 dan 2 × N blok `text` di chat. Lima klip berarti lima pasangan dan sepuluh blok. Jika hanya ada tabel, lampiran, tautan TXT, atau satu blok gabungan, lengkapi balasan dulu. Gunakan isi upload.title dan upload.description dari versi final. Bila hanya ada TXT, baca isinya dan pisahkan judul dari deskripsi. Pertahankan atribusi sumber yang diperlukan di dalam deskripsi.

1. Blok pertama hanya berisi judul maksimal 60 karakter, satu baris. Hindari label, nomor klip, durasi dan tanda kutip pembungkus.
2. Blok kedua berisi deskripsi santai yang spesifik ke adegan, pertanyaan yang relevan, satu baris kosong lalu 5–7 hashtag huruf kecil. Jangan masukkan label, penjelasan teknis atau instruksi salin ke dalam blok. Baca ulang per klip agar tidak terdengar seperti templat yang sama.
3. **ATURAN HASHTAG NYATA (DILARANG NGARANG HASHTAG SENDIRI!):**
   - **DILARANG KERAS** membuat hashtag karangan/gabungan sendiri yang tidak punya volume pencarian (contoh terlarang: `#MindsetDewasa`, `#BisnisKreatif`, `#TipsSuksesHarian`).
   - **WAJIB** pakai hashtag **nyata, aktif, & bervolume tinggi** di YouTube Shorts, TikTok, dan Facebook Reels (huruf kecil semua, ambil dari nama tokoh/acara asli video + cek tag video sumber/`search_web` bila niche spesifik):
     - *Platform/Discovery nyata:* `#shorts`, `#fyp`, `#reels`, `#podcast`, `#podcastindonesia`
     - *Topik nyata:* `#mindset`, `#motivasi`, `#selfimprovement`, `#mentalhealth`, `#burnout`, `#bisnis`, `#marketing`, `#gaming`, `#film`, `#filmindonesia`, `#musik`, `#komedi`, `#standupcomedy`, `#edukasi`, `#kesehatan`, `#sejarah`, `#olahraga`, `#storytime`
     - *Nama tokoh/program asli:* hanya nama tokoh/show nyata yang disebut di video (misal `#rezaarap`, `#weirdgenius`, `#marapthon`, `#radityadika`, `#drtirta`, `#deddycorbuzier`, `#andretaulany`).
4. **Checklist Singkat Upload Anti-Pecah:** ingatkan singkat saat upload via HP (TikTok: matikan *Data Saver* + aktifkan *Allow high-quality uploads*; FB/IG Reels: *Upload at highest quality* via Wi-Fi).
5. Tanyakan singkat: *"Masih mau lanjut bikin clip lain dari video ini, atau sudah selesai (bersihkan semua bahan `raw/`)?"* — baru jalankan `python scripts/media_prep.py cleanup --all-raw` bila user menjawab selesai.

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
- `src/components/` — `StudioRealWorlds.tsx` (`studio-broll-kinetic` Mixkit 1080p B-roll, `studio-fluid-clay` Fluid Liquid + 3D Clay MIT, `studio-editorial-collage` Johnny Harris 35mm Photo Collage), `WatermarkOverlay.tsx` (cross-platform transparent watermark), `KineticTypographyWorlds.tsx` (3 zero-card engines: `kinetic-word-flash`, `kinetic-rack-focus`, `kinetic-editorial-roll`), `NarrativeStoryFlow.tsx` (3 engine `@remotion/paths`: `evolvePath`, `getPointAtLength`, `interpolatePath`), `LivingKineticEngines.tsx` (LottieFiles Pro `living-lottie-stage` + living UI engines), `AdaptiveWorlds.tsx` (zero-card curtain wipe & Vox diagonal split), `PutbalMotionWorlds.tsx`, `SportMotionWorlds.tsx`, `MinimalMotionWorlds.tsx` (`anim-stomach-acid` 3D anatomi), `SceneTransition.tsx`, `RemotionIcon.tsx`, `LivingMotionWorlds.tsx`, `EditorialCinema.tsx`, `CinematicScenes.tsx`, `KineticMotion.tsx`, `VisualScenes.tsx`, `AssetLibrary.tsx` (physical SVG balance beam `verdict-scale`), `MotionPhysics.ts`, `Captions.tsx` (`calm-clean` DM Sans / `calm-serif` Lora / `calm-underline`), `SfxTrack.tsx`, `SafeZoneOverlay.tsx`.
- `skill/motion-skills/` — 5 open-source motion studio skills terpasang global (`iart-ai/motion-skills`, `haidrrrry/claude-remotion-skill`, `remotion-dev/skills`, `remotion-kinetic-kit`, `lifeprompt-team/remotion-scenes`).
- `animations/` — `kit/` (HyperFrames + GSAP + Three.js + Playwright + font OFL) & `styles/` (10 gaya warna-warni: `kurzgesagt`, `map-route`, `breakdown`, `graph`, `low-poly`, `minecraft`, `dan-koe`, `minimalistic-graphics`, `stick-figure`, `zach-d-films` / `zach-3d-films`).
- `scripts/` — `media_prep.py` (Active Speaker Detection ASD + gimbal smooth crop), `transcribe.py`, `asset_picker.py` (anti-duplicate open-asset selector), `verify_sync.py` (word-lock + `--batch` anti-slop auditor), `sync_asset_packs.py`, `fetch_assets.py`, `generate_sfx.py`, `segment_person.py`, `make_prop.py`, `setup_bins.py`, `verify_stack.py`, `theme_preview.py`, `install.ps1` / `install.sh`.
