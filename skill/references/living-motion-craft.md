# Nyuwanlex: Living Motion Craft, Anti-Slop Matrix & Open Asset Index

## Uji tiga fase sebelum render final

**Cek data sebelum memilih adegan.** Untuk `anim-exploded-breakdown` dan `anim-kurzgesagt`, isi 1–4 entri `items` dengan `label` singkat. Untuk `timeline-journey`, isi urutan kejadian. Jangan gunakan angka, klaim kesehatan atau kutipan bawaan sebagai fakta. Pada `anim-lactic-flush`, isi tiga langkah lewat `items[].label` dan `detail`. Persentase bawaan hanya simulasi. Periksa teks yang tetap tertanam di ilustrasi.

**Uji pada waktu sebenarnya.** Tempatkan sisipan berdurasi tiga detik setelah detik ke-10. OverlayCard berada dalam Sequence dengan waktu lokal. B-roll dimulai dari frame nol. PiP pembicara harus sejajar dengan video utama lewat satu offset startFrom. Bandingkan awal, tengah dan akhir dengan sumber. Cek wajah di dalam kotak kecil pada tiap pergantian kamera.

**Cek layar kecil.** Uji palet terang dan gelap. Periksa label putih pada kartu terang, kata panjang pada callout, dan jarak antara ilustrasi dengan teks penutup dua baris. Jaga teks penting pada x 88–920 dan y 250–1390. Jika objek bertabrakan dengan teks setelah digeser, ubah skala atau susun ulang. Sampel katalog boleh memuat overlay lama untuk pengujian regresi. Larangan produksi di verify_sync.py tetap berlaku.

1. Lihat awal, puncak aksi, dan akhir pada ukuran layar ponsel. Tutup teks sementara. Apakah aksi objek masih menjelaskan ucapan? Jika efek mudah dipindah ke objek lain tanpa mengubah arti, periksa lagi pilihan efeknya.
2. Periksa siluet objek yang terlihat, termasuk margin transparan aset. Jika judul, objek, dan kesimpulan tampak terpencar, besarkan objek atau rapatkan jarak. Pertahankan ruang baca dan area aman.
3. Putar dengan audio. Cocokkan puncak aksi dengan kata kunci, beri waktu membaca, lalu kembali ke wajah. Periksa juga frame di antara tiga fase untuk tabrakan. Ulangi setelah revisi.

Contoh StudioFluidClay dengan broken-heart.png tunggal memakai ilustrasi vektor dua belahan. Periksa bahwa denyut mendahului retakan dan belahan tetap terbaca sesudahnya. Untuk kopi, periksa aliran menyentuh cangkir sebelum percikan.

Panduan resmi untuk menghasilkan motion graphics yang **halus, hidup secara organik, 100% menyatu dengan kalimat yang diucapkan, bebas static-image wobble slop, dan 1 Clip = 1 Design unik**.

---

## 1. Hukum Koreografi Halus (Smooth Motion Physics)

1. **NOL Static-Image Wobbling:** Dilarang keras menempel foto/PNG hasil generate di atas latar statis lalu sekadar digoyang `sin()` naik-turun. Setiap cutaway wajib punya **gerakan internal nyata**: animasi vektor Lottie 60fps (`@remotion/lottie`), teks ketik huruf-per-huruf, toggle/switch berubah status, bar balapan angka, kabel Bezier menyala, atau video B-roll gerak asli (`fetch_assets.py video`).
2. **Anticipation & Staggered Follow-Through (`3–6f`):** Elemen sekunder tidak boleh muncul bersamaan dengan judul. Gunakan stagger `4–7 frame` (`spring({ damping: 13..15, stiffness: 180..220, mass: 0.65..0.75 })`) agar mata penonton mengalir alami dari *tag* → *judul* → *aksi mekanik/Lottie* → *verdict/payoff*.
3. **Multi-Property Entrances & Fast Exits:** Gabungkan minimal 2 properti saat masuk (`translateY` + `scale` + `opacity`) dan keluar cepat bersih (`~10f` via `SceneTransition` `whip-slide`, `color-sweep`, `iris-portal`, atau `shutter-split`).
4. **Optical Centering & Anti-Void 5-Layer Stage:** Setiap cutaway wajib **optically centered** di dalam Golden Safe Viewport (`top: 220..bottom: 470`, `justifyContent: 'center'`) agar konten sedikit sekalipun tetap nyaman dilihat di tengah layar (nol jurang kosong di bawah!). Lengkapi latar dengan `beat.bgSrc` foto kontekstual topik (`fetch_assets.py photo`) yang di-blend halus (`opacity 14–22%` + blur) di belakang `AnimatedKineticBg` — kaya visual sesuai cerita, bukan tempel aset acak.
5. **Word-Locked Timing (`scripts/verify_sync.py`):**
   - Kunci `overlay.startSec = triggerWord.startSec - 0.08` persis pada kata pemicu di `words.json`.
   - WAJIB jalankan `python scripts/verify_sync.py projects/<slug>/project.json` sebelum render final dan audit kolom `BEFORE / DURING / AFTER`.
   - Durasi cutaway full-screen ideal **`2.5–4.5 detik`** agar wajah & ekspresi pembicara tetap mendominasi `70–80%` durasi klip.

---

## 2. Story-Driven Choreography (`NarrativeStoryFlow.tsx` + `@remotion/paths`) & 6 Dunia Visual Anti-Slop

Prinsip inti dari `remotion-dev/skills` & `iart-ai/motion-skills`: animasi **tidak boleh sekadar menempel gambar/aset lalu digoyang naik-turun** — visual wajib **digambar, bergerak di sepanjang jalur, atau berubah bentuk (morph)** mengikuti alur 3-beat cerita pembicara (`Setup -> Pivot/Transformasi -> Payoff`):

### A. 3 Narrative Story Flow Engines (`src/components/NarrativeStoryFlow.tsx`, `@remotion/paths`)
| Engine `type` | Momen Alur Cerita | Teknik Gerak Nyata (`@remotion/paths`) | Props Utama |
| :--- | :--- | :--- | :--- |
| **`narrative-journey-path`** | Kronologi, perjalanan hidup, sejarah, migrasi, 3 langkah proses | Kurva S organik digambar live via `evolvePath()` + beacon meluncur tepat di atas kurva via `getPointAtLength()` membuka 3 milestone borderless | `tag`, `title`, `items[{time, label, detail, icon}]`, `lottieSrc`, `surface`, `mood` |
| **`narrative-morph-shift`** | Titik balik pemikiran, mitos vs fakta, perubahan sudut pandang | Bentuk vektor pusat **berubah bentuk fisik via `interpolatePaths()`** (poligon tajam -> lingkaran terbuka) tepat di pivot cerita (`44%`) + transisi teks Before -> After | `tag`, `title`, `leftTitle`, `leftDetail`, `leftIcon`, `rightTitle`, `highlightPhrase`, `lottieSrc` |
| **`narrative-doc-annotate`** | Bukti arsip, foto sejarah, lokasi nyata, tokoh | Foto dokumenter nyata (`bgSrc`) + Ken Burns + lingkaran sorot & panah penunjuk digambar live via `evolvePath()` ke titik objek (`targetX`, `targetY`) | `bgSrc`, `tag`, `title`, `highlightPhrase`, `subtitle`, `targetX`, `targetY` |

### B. Matriks 8 Living Kinetic Engines (`LivingKineticEngines.tsx` — Maks 1 Klip per Wave!)

Semua 8 engine berada di `src/components/LivingKineticEngines.tsx` dan otomatis memilih palet adaptif (`mood`: `neutral` / `tension` / `danger` / `victory`; `surface`: `dark` / `paper` / `white`; atau custom `ribbonColors`).

| Engine `type` | Momen Cerita Paling Cocok | Gerakan Internal Hidup | Props Utama (`project.json`) |
| :--- | :--- | :--- | :--- |
| **`living-search-scan`** | Pembicara menyebut *"searching, cari data, cek fakta, investigasi, riset"* | Search bar mengetik huruf-per-huruf + progress bar + 3 hasil muncul bertahap + laser scan + Lottie + stamp verdict slam | `query`, `items[{label, detail, status}]`, `lottieSrc`, `highlightPhrase`, `tag`, `title` |
| **`living-rule-breaker`** | Membantah mitos, *"aturan vs realita, jangan begini, do's & don'ts"* | Daftar aturan + switch/toggle berbalik OFF + coretan slash diagonal + kartu verdict + Lottie | `tag`, `title`, `items[{label, icon}]`, `lottieSrc`, `highlightPhrase`, `subtitle` |
| **`living-lottie-stage`** | Punchline besar, konsep hero tunggal, emosi/klimaks cerita | Halo cahaya berdenyut + vektor Lottie hero besar (`290px`) + judul muncul per kata + punchline serif | `tag`, `title`, `lottieSrc`, `highlightPhrase`, `subtitle` |
| **`living-lottie-badge`** | Reaksi cepat non-blocking di ruang negatif atas wajah pembicara | Lottie (`108px`) + label borderless bersinar di pojok atas (`anchorX: 88` kiri / `900` kanan, `targetY: 155`) | `lottieSrc`, `title`, `highlightPhrase`, `anchorX`, `targetY` |
| **`living-chat-convo`** | Menceritakan percakapan/dialog 2 orang, debat singkat, DM/chat | Indikator ketik `•••` memantul → gelembung chat kiri/kanan masuk berurutan + Lottie reaksi | `tag`, `title`, `items[{time, label, detail, status}]`, `lottieSrc`, `highlightPhrase` |
| **`living-news-reel`** | Berita, fakta sejarah, pernyataan resmi, kasus viral, arsip | Ticker breaking-news berjalan terus + halaman koran editorial mendarat + sapuan stabilo pada fakta kunci + Lottie | `tag`, `timelineLabel`, `title`, `highlightPhrase`, `subtitle`, `lottieSrc` |
| **`living-score-race`** | Membandingkan persentase, peringkat, pertumbuhan, angka sebelum/sesudah | Bar horizontal balapan halus (cubic ease-out) + angka tabular menghitung live + glow pemenang + Lottie | `tag`, `title`, `unit`, `items[{label, value, time, detail, status}]`, `lottieSrc`, `highlightPhrase` |
| **`living-mind-map`** | Menjelaskan pola pikir, 3–4 faktor penyebab, framework, psikologi | Hub Lottie pusat + kabel Bezier menyala dengan titik pulsa berjalan + 3–4 node satelit masuk berurutan | `tag`, `title`, `highlightPhrase`, `items[{label, detail, icon}]`, `lottieSrc` |

### Aturan Anti-Slop Multi-Clip & Seleksi Aset Otomatis (`asset_picker.py` + `verify_sync.py --batch`)
- **WAJIB pilih aset via `scripts/asset_picker.py`** sebelum menyusun setiap klip agar semua **36 Lottie offline** (termasuk 12 `useAnimations` MIT yang otomatis auto-invert di latar gelap), **8 CC0 BGM**, **12 mood bed**, dan **6 dunia visual** benar-benar terpakai merata:
  ```bash
  python scripts/asset_picker.py --topic "<topik & emosi>" --exclude-from projects/clip1/project.json
  ```
- **WAJIB jalankan `python scripts/verify_sync.py --batch projects/c1/project.json ...`** sebelum render batch: otomatis gagal jika `> 5` klip per wave, ada duplikat tema, duplikat audio/BGM, daur ulang `lottieSrc`/`bgSrc`, `> 1` klip memakai dunia `living-ui`, filler hook di `0.0s`, atau subtitle kasar (`pixel-arcade` di podcast non-gaming).

---

## 3. Katalog Aset Open-Source Melimpah (Zero API Key, Zero Copyright Issue)

Jalankan sekali per mesin untuk menyinkronkan starter pack lengkap:
```bash
python scripts/generate_sfx.py        # 60 stereo 48kHz WAV (48 SFX + 12 mood beds)
python scripts/sync_asset_packs.py    # 36 living Lottie JSON + 8 CC0-1.0 real BGM MP3
```

### A. 1,183+ Animasi Vektor Lottie Hidup (36 Bundled Offline + On-Demand)
- **36 Bundled Offline (`public/assets/lottie/catalog.json`):**
  - **24 Google Noto Animated (`CC BY 4.0`):** `noto-fire`, `noto-monocle`, `noto-target`, `noto-rocket`, `noto-lightbulb`, `noto-laugh`, `noto-mindblown`, `noto-money-wings`, `noto-heart-red`, `noto-warning`, `noto-check`, `noto-cross`, `noto-clap`, `noto-sparkles`, `noto-eyes`, `noto-clock`, `noto-trophy`, `noto-brain`, `noto-lightning`, `noto-star`, `noto-megaphone`, `noto-crown`, `noto-100`, `noto-thinking`.
  - **12 `useAnimations` UI Micro-Interactions (`MIT`):** `ua-activity`, `ua-alert-triangle`, `ua-alert-octagon`, `ua-aperture`, `ua-checkbox`, `ua-heart`, `ua-infinity`, `ua-lock`, `ua-microphone`, `ua-search-x`, `ua-settings`, `ua-thumbs-up`.
- **Cari & Unduh On-Demand dari 1,183+ Koleksi Penuh:**
  ```bash
  # 881 Google Noto Animated Lottie JSON
  python scripts/fetch_assets.py noto "airplane" --download-first --out public/assets/lottie/noto-airplane.json

  # 302 MIT useAnimations Lottie JSON
  python scripts/fetch_assets.py useanim "calendar" --download-first --out public/assets/lottie/ua-calendar.json
  ```

### B. 1,111+ Real Recorded CC0-1.0 BGM + 12 Procedural Mood Beds + 48 SFX
- **8 Real Recorded CC0-1.0 BGM Offline (`public/sfx/bgm_catalog.json`):**
  `bgm_comedy_banter`, `bgm_doc_mystery`, `bgm_action_pulse`, `bgm_warm_waltz`, `bgm_jazz_lounge`, `bgm_adventure_upbeat`, `bgm_guitar_chill`, `bgm_dark_cinematic`.
- **Cari & Unduh On-Demand dari 1,111+ Lagu CC0-1.0 (`SoundSafari/CC0-1.0-Music`):**
  ```bash
  python scripts/fetch_assets.py bgm "piano" --limit 10
  python scripts/fetch_assets.py bgm "jazz" --download-first --max-sec 90 --out public/sfx/bgm_custom_jazz.mp3
  ```
- **12 Procedural Stereo Mood Beds (`bgBed.kind`):**
  `bed_lofi_warm`, `bed_cosmic_drone`, `bed_tension_pulse`, `bed_editorial_room`, `bed_documentary_marimba`, `bed_comedy_pizzicato`, `bed_emotional_piano`, `bed_cyber_synth`, `bed_retro_chiptune`, `bed_cinematic_strings`, `bed_jazz_cafe`, `bed_dark_thriller`.

### C. B-Roll Video Bergerak, Ikon Vektor & Foley Nyata (Wikimedia + Iconify)
```bash
# Video B-roll bergerak asli CC0/open (auto-crop 1080x1920 30fps bt709)
python scripts/fetch_assets.py video "airplane clouds" --download-first --max-sec 6 --out public/media/broll-plane.mp4

# 200,000+ vektor SVG Iconify
python scripts/fetch_assets.py iconify "brain" --limit 10

# Foley nyata CC0 (auto-normalized 48kHz stereo WAV)
python scripts/fetch_assets.py sfx "applause" --download-first --max-sec 3 --out public/sfx/custom_applause.wav
```
