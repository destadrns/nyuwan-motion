# Remotion dan ASS

Untuk podcast ikuti [alur produksi](podcast-workflow.md). Gunakan prosedur ini hanya untuk render Remotion atau ASS. Untuk V2 gunakan [produksi adaptif](production-v2.md) dari sumber horizontal. Buat direktori run baru beserta checks lebih dulu. Ganti semua placeholder, termasuk slug klip dan video sumber. Simpan audit di run. Setelah encode ikuti [pemeriksaan dan publikasi](clip-review.md#publikasi).

### 3.1 Potong, Gimbal Smart-Crop, Denoise & Transkripsi
```bash
# 1. Potong segmen pas mulai kalimat hook topik (buang sisa topik sebelumnya) & akhiri SETELAH topik tuntas dibahas / pindah topik (+0.5s napas penutup, DILARANG cut nanggung!)
ffmpeg -y -ss <START> -i "raw/<video-slug>/<id>.mp4" -t <DUR> -c:v libx264 -preset fast -crf 17 -pix_fmt yuv420p -c:a aac -b:a 192k "projects/<slug>/slice_16x9.mp4"

# 2. Reframe 9:16 gimbal ACTIVE SPEAKER face-lock + directional motion blur (YuNet lip-motion ASD + audio RMS + dual HSV+MAD cut lock)
#    Otomatis melacak orang yang sedang berbicara di shot 2-3 orang (cek dulu pakai --dry-run bila perlu; pakai --focus-map hanya jika butuh override manual!)
python scripts/media_prep.py smart-crop "projects/<slug>/slice_16x9.mp4" "projects/<slug>/slice_9x16.mp4" --stride 2 --motion-blur 0.6

# 3. Bersihkan suara studio (DeepFilterNet3 48kHz + -14 LUFS stereo)
python scripts/media_prep.py denoise "projects/<slug>/slice_9x16.mp4" "public/media/<slug>.mp4" --atten-lim 14

# 4. Transkripsi presisi per kata + ekspor ASS safe-zone
python scripts/transcribe.py "public/media/<slug>.mp4" -o "projects/<slug>/words.json" --lang auto --model small --max-words 4 --max-chars 22 --ass "projects/<slug>/subs.ass"
```
*(RIFE hanya untuk kebutuhan gerak khusus. Gunakan --factor 2 untuk menggandakan durasi beserta suara. Untuk mempertahankan durasi sumber 24/25/30fps, jalankan `python scripts/media_prep.py slowmo "public/media/<slug>.mp4" "public/media/<slug>-60fps.mp4" --fps 60 --realtime`.)*

### 3.2 Ukur Face Bounds & Susun `projects/<slug>/project.json`
- Ukur posisi wajah `x..y` di beberapa timestamp pakai YuNet agar callout selalu masuk ruang negatif terbuka.
- **Anti-tabrakan overlay & posisi pinggir (WAJIB):**
  - Jangan pernah menumpuk `editorial-ticker` dan `editorial-pointer` di timestamp yang sama (keduanya menempati zona atas).
  - `editorial-pointer` wajib ditempel di pinggir atas aman (`anchorX/targetX: 88` kiri-atas atau `920` kanan-atas, `targetY: 250..310`), teks pendek (maks 2–3 kata / ≤14 karakter per baris) agar **tidak pernah terpotong tepi layar atau menutupi wajah**.
  - Pada shot **close-up rapat** di mana wajah pembicara memenuhi bagian atas frame, gunakan `editorial-ticker` tipis (bukan `editorial-pointer`) atau taruh di sisi kosong yang berlawanan dengan arah kepala pembicara.
  - Wajib cek still frame untuk **setiap** `editorial-pointer` & `adaptive-meter-shift` di Visual Gate sebelum render penuh.
- **BGM opsional (storytelling/emosional):** Tambahkan `"bgm": { "src": "sfx/bgm-warm-ambient.wav", "volume": 0.12 }` di `project.json` (otomatis fade-in/out halus & tipis di bawah suara).
- **Caption penuh tanpa celah kosong:** Proofread seluruh caption dari `words.json` (perbaiki istilah/typo Whisper, pertahankan timestamp exact) — **JANGAN** melewatkan kalimat yang diucapkan pembicara (semua segmen bicara di luar cutaway penuh wajib muncul di `captions`).
- Tentukan dulu fungsi visual. Tambahkan prop atau ikon hanya jika membantu penonton memahami ucapan. Potongan langsung dan jeda tanpa grafis sah.
### 4.1 Bundle Sekali & Visual Gate Stills
```bash
npx remotion bundle src/index.ts --out-dir=projects/<video-slug>/render-work/build-check
npx remotion still projects/<video-slug>/render-work/build-check <CompositionId> projects/<video-slug>/render-work/<run>/checks/<slug>_f1.png --props=projects/<slug>/project.json --frame=<F1>
```
Pilih still dari momen yang benar-benar muncul. Sertakan pembuka, perpindahan kamera, perubahan terpenting dan penutup. Jangan membuat elemen tambahan untuk memenuhi daftar.
- Buka frame komposit aktual dengan penampil gambar dan periksa langsung.
  - Apakah wajah yang tepat, arah pandang dan gestur penting tetap terbaca sesudah pergantian shot?
  - Nol teks/callout menabrak wajah?
  - Subtitle **100% borderless (nol card/kotak gelap)**, font tajam & kontras di atas footage?
  - Apakah sisipan memperjelas ucapan tanpa mengubah kepastian, urutan, nada atau kesimpulan? Jika bisa ditukar ke topik lain hanya dengan mengganti teks, rancang ulang atau kembali ke footage.
  - Coretan `strikeText` tepat memotong tengah kata target?
  - Semua elemen utama aman di dalam `x: 88..920`, `y: 250..1390`?
- Perbaiki jika ada cacat sebelum lanjut render panjang.
- **Mode Full Motion Graphics (Remotion):**
  ```bash
  npx remotion render projects/<video-slug>/render-work/build-check <CompositionId> projects/<video-slug>/render-work/<run>/<slug>.mp4 --props=projects/<slug>/project.json --concurrency=4 --gl=angle --pixel-format=yuv420p --color-space=bt709 --crf=16
  ```
- **Mode Fast ASS Burn-In (cepat tanpa Remotion):**
  ```bash
  python scripts/media_prep.py burn-ass "public/media/<slug>.mp4" "projects/<slug>/subs.ass" "projects/<video-slug>/render-work/<run>/<slug>.mp4"
  ```

## Katalog opsional

Pilih berdasarkan perubahan makna dan ruang pada shot. Tiap teknik berikut hanya contoh.

  - **Pilihan teknik saat dibutuhkan**
    - Pilih dari katalog berikut atau buat ilustrasi orisinal. Urutan daftar tidak menentukan prioritas.
      Pilih otomatis sesuai isi ucapan pembicara (JANGAN pernah memaksakan 1 gaya ke semua klip):
      1. **#1 · 3D Anatomi / Organ Hidup (`anim-stomach-acid` / `animations/styles/zach-d-films` + `lottiefiles` medis):** opsi saat membahas organ tubuh, lambung/GERD, paru, jantung, otot, pencernaan, atau mekanisme biologis.
      2. **#2 · Fluid Liquid + 3D Clay (`studio-fluid-clay` + `fetch_assets.py fluent3d` 1.500+ MIT):** opsi saat membahas minuman/kopi, makanan/roti, kebiasaan pagi, tidur, otak/energi — aliran cairan elastis (`evolvePath`) + squash-stretch spring + percikan tetesan + uap organik.
      3. **#3A · Real 1080p Cinema B-Roll + Masked Kinetic Text (`studio-broll-kinetic` + `fetch_assets.py mixkit` 1080p MP4 gratis tanpa API key):** opsi untuk visual nyata sinematik (tuangan espresso, adonan roti, olahraga, kota, bisnis, lifestyle) di belakang tipografi fokus-tarik & sapuan stabilo borderless.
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
    - **Universal Worlds lainnya:** `adaptive-myth-buster`, `adaptive-stat-impact`, `adaptive-story-quote`, `adaptive-process-flow`, `adaptive-meter-shift`, `adaptive-duel-compare`, `adaptive-clip-cutaway` (`animations/styles/` kustom). Lihat [living-motion-craft.md](./living-motion-craft.md) & [animation-styles-pack.md](./animation-styles-pack.md).
  - **DILARANG asal pakai `world-*` spesifik (`LivingMotionWorlds.tsx`):** Adegan `world-cycling-collapse`, `world-warm-tea`, `world-oxygen-drain`, `world-xray-scanner`, `world-marathon-tape` HANYA boleh dipakai jika topik video benar-benar sesuai (sepeda/teh/paru/rontgen/lari). Untuk topik lain (gizi/micin, tidur, psikologi, finansial, teknologi, bisnis, dst.), pilih teknik sesuai panduan desain adaptif, termasuk komposisi orisinal bila katalog tidak cocok.
- **ANTI-CARD & OPEN-SOURCE EDITORIAL MOTION CRAFT (ZERO SAAS CARD SLOP!):**
  - **DILARANG KERAS** membuat desain kotak/card berbingkai (`borderRadius` + `border` + background kotak ala presentasi web/SaaS) lalu cuma dikasih animasi slide/pop! Overlay card lama (`cutaway-card`, `bento-compare`, `progress-card`, `health-bar`, `ios-toggle`) **DIBLOKIR OTOMATIS** oleh `scripts/verify_sync.py`.
  - **Ganti dengan Tata Bahasa Motion Editorial Terbuka (Vox / `iart-ai/motion-skills` / `remotion-kinetic-kit`):**
    1. **Metafora Fisik Nyata:** `verdict-scale` (timbangan mekanis SVG dengan palang miring fisika spring + coretan tinta live `evolvePath` + sapuan stabilo — NOL kotak!).
    2. **Split-Screen Diagonal Penuh:** `adaptive-duel-compare` (tirai diagonal full-bleed `clipPath` yang bergeser dinamis + tipografi raksasa tanpa batas + coretan tinta — NOL card!).
    3. **Full-Bleed Curtain Wipe:** `adaptive-myth-buster` (sapuan laser penuh dari ujung ke ujung layar di atas foto `bgSrc` — NOL bingkai kotak!).
    4. **Jalur Tinta & Kanvas Terbuka:** `narrative-journey-path`, `narrative-morph-shift`, `narrative-doc-annotate`, `growth-chart` (`@remotion/paths` + `roughjs` langsung di atas kanvas terbuka).
    5. **Diegetic UI HANYA Jika Konteksnya UI Asli:** `living-search-scan` / `living-chat-convo` HANYA dipakai bila pembicara memang membahas pencarian/chat/DM (maks 1 klip per wave).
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
## Engine Gotchas (Battle-Tested)
- **NVENC Driver Mismatch:** `media_prep.py` melakukan probe encode 1-frame aktual di `has_nvenc()` (di-cache) dan otomatis fallback ke `libx264` bila driver NVIDIA lokal lebih lama dari versi API FFmpeg.
- **Norfair 2.1.x vs 2.3.x:** Wajib pakai `distance_function="mean_euclidean"` (kompatibel lintas versi Norfair 2.x).
- **Hard Cut di Studio Warna Sama:** `smart-crop` memakai deteksi ganda `HSV < 0.65 || grayscale MAD > 24.0` + force YuNet langsung pada frame cut agar wide ↔ close-up tidak meleset.
- **Multi-Line `strikeText`:** Selalu pisahkan `title` + `highlightPhrase` (keduanya memakai `whiteSpace: 'nowrap'` di `EditorialPointer` & `KineticCalloutScene`) agar garis coret merah selalu tepat di tengah huruf.
- **Windows PyAV / Whisper:** `transcribe.py` decode audio 16kHz in-memory lewat PyAV agar bebas error DLL `torchcodec` dan bug `metadata_errors` PyAV 19.

## Arsitektur Singkat
- `src/Root.tsx` — komposisi `TalkingHead`, `FacelessExplainer`, `CodeLyric` (`1080×1920`, TalkingHead 30 fps, explainer dan lirik 60 fps).
- `src/themes.ts` — 10 tema `TalkingHead` (termasuk `kurzgesagt-cosmos` & `cartoon-pop`), 5 preset WCAG AA `FacelessExplainer`, 6 tema OLED `CodeLyric`, 5 Google Fonts.
- `src/components/` — `StudioRealWorlds.tsx` (`studio-broll-kinetic` Mixkit 1080p B-roll, `studio-fluid-clay` Fluid Liquid + 3D Clay MIT, `studio-editorial-collage` Johnny Harris 35mm Photo Collage), `WatermarkOverlay.tsx` (cross-platform transparent watermark), `KineticTypographyWorlds.tsx` (3 zero-card engines: `kinetic-word-flash`, `kinetic-rack-focus`, `kinetic-editorial-roll`), `NarrativeStoryFlow.tsx` (3 engine `@remotion/paths`: `evolvePath`, `getPointAtLength`, `interpolatePath`), `LivingKineticEngines.tsx` (LottieFiles Pro `living-lottie-stage` + living UI engines), `AdaptiveWorlds.tsx` (zero-card curtain wipe & Vox diagonal split), `PutbalMotionWorlds.tsx`, `SportMotionWorlds.tsx`, `MinimalMotionWorlds.tsx` (`anim-stomach-acid` 3D anatomi), `SceneTransition.tsx`, `RemotionIcon.tsx`, `LivingMotionWorlds.tsx`, `EditorialCinema.tsx`, `CinematicScenes.tsx`, `KineticMotion.tsx`, `VisualScenes.tsx`, `AssetLibrary.tsx` (physical SVG balance beam `verdict-scale`), `MotionPhysics.ts`, `Captions.tsx` (`calm-clean` DM Sans / `calm-serif` Lora / `calm-underline`), `SfxTrack.tsx`, `SafeZoneOverlay.tsx`.
- `skill/motion-skills/` — 5 open-source motion studio skills terpasang global (`iart-ai/motion-skills`, `haidrrrry/claude-remotion-skill`, `remotion-dev/skills`, `remotion-kinetic-kit`, `lifeprompt-team/remotion-scenes`).
- `animations/` — `kit/` (HyperFrames + GSAP + Three.js + Playwright + font OFL) & `styles/` (10 gaya warna-warni: `kurzgesagt`, `map-route`, `breakdown`, `graph`, `low-poly`, `minecraft`, `dan-koe`, `minimalistic-graphics`, `stick-figure`, `zach-d-films` / `zach-3d-films`).
- `scripts/` — `media_prep.py` (Active Speaker Detection ASD + gimbal smooth crop), `transcribe.py`, `asset_picker.py` (anti-duplicate open-asset selector), `verify_sync.py` (word-lock + `--batch` anti-slop auditor), `sync_asset_packs.py`, `fetch_assets.py`, `generate_sfx.py`, `segment_person.py`, `make_prop.py`, `setup_bins.py`, `verify_stack.py`, `theme_preview.py`, `install.ps1` / `install.sh`.
