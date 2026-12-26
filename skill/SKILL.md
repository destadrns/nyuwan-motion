---
name: nyuwanlex
description: >-
  Desain animasi adaptif dari alur cerita, urutan, perbandingan, pilihan, data, aksi fisik dan ekspresi.
  Nyuwanlex: AI video clipper & motion-graphics studio lokal 9:16 (1080x1920, 30 fps, -14 LUFS)
  untuk YouTube Shorts, TikTok, dan Reels. Dipandu bertahap Tahap 1-4: tanya bahan/link & jumlah clip,
  tawarkan daftar momen viral bernomor, susun rencana motion graphics & caption, lalu render MP4 30 fps
  siap upload. Gunakan untuk potong podcast/YouTube, Faceless Explainer, atau Code Lyric.
---

## Urutan produksi

**Aset dan aksi.** Pada setiap podcast dan demo, ikuti [pemilihan aset dan uji dua versi](references/asset-review.md). Agen mengisi `assetQueries` untuk subjek baru, membaca `asset-review.json`, membuat aksi asli bila kandidat tidak cocok, lalu membandingkan dua versi di atas footage sebelum mengirim.

**Podcast dan demo.** Jalankan [analisis tangan dan kritik visual](references/production-v2.md#analisis-tangan-dan-kritik-visual) pada crop awal. Agen memeriksa peluang, membuat objek yang sesuai, menghubungkan gestur dengan akibat dan memeriksa hasil render sendiri. Penuhi alur ini juga saat diminta bekerja mandiri.

**Aturan lintas pembaruan.** Setiap fitur menambah pilihan. Pertahankan kemampuan lama dan keputusan yang telah disetujui. Ikuti [kombinasi dan revisi](references/production-v2.md#kombinasi-dan-revisi) pada setiap plan. Bandingkan gerak di footage, pergantian scene dan jeda reaksi per ucapan. Jika tangan menjelaskan aksi, agen sendiri [mengukur gestur](references/production-v2.md#interaksi-dengan-tangan) pada crop akhir, menggambar ilustrasi sesuai materi dan memeriksa cahaya serta kontak. Pakai `retainMotion` untuk melindungi pilihan lama saat menambah adegan.

Untuk podcast, gunakan [penyatuan footage dan motion](references/production-v2.md#penyatuan-footage-dan-motion) bersama peta dialog. Agen memilih aksen dari kata yang benar-benar terdengar, membandingkan dua komposisi di frame asli dan memeriksa perpindahan masuk serta keluar sebelum menyerahkan hasil.

**Motion kinetik.** Untuk podcast berenergi, mulai dari draf [motion kinetik](references/production-v2.md#motion-kinetik-dari-ucapan) lewat `scripts/kinetic.py`. Kalimat kunci dibangun kata demi kata mengikuti suara, pembicara bisa mengecil menjadi kartu hidup, dan kamera bergerak pelan. Tinjau setiap pilihan, lalu gabungkan dengan ilustrasi khusus sesuai isi dialog.

**Podcast dari tautan apa pun.** Uji [gerak di sekitar pembicara](references/production-v2.md#gerak-di-sekitar-pembicara) pada shot asli sebelum memilih cutaway. Agen menyusun sendiri [peta dialog ke adegan](references/podcast-workflow.md#peta-dialog-ke-adegan) sebelum master. Tulis di `direction.story` dalam plan yang dibaca renderer. Jalankan pemeriksaan seluruh batch, selesaikan sendiri kekurangan visual dan uji pada MP4. Jangan berhenti pada uraian art, garis subtitle atau satu judul. Pakai adegan dari repo atau buat gerak orisinal ketika mekanisme yang diperlukan belum ada. Jangan meminta pengguna menentukan teknik.

1. Ikuti intake di bawah. Untuk podcast baca [alur editorial](references/podcast-workflow.md), lalu [pencarian momen](references/moments.md). Prioritaskan momen yang kuat dan utuh. Gunakan kembali slug video sumber.
2. Untuk podcast gunakan [V2](references/production-v2.md) dengan sumber horizontal dan plan.json. Untuk Remotion, explainer, lirik atau ASS ikuti [panduan teknis dan katalog](references/remotion-production.md). Pakai project.json hanya untuk Remotion. Jalankan pemeriksaan yang sesuai jalur.
3. Sebelum mengunci desain, ikuti [tujuh keputusan kreatif](references/creative-review.md), [desain adaptif](references/adaptive-design.md) dan [referensi gerak](references/animation-sources.md). Catat di motion-notes.md dua mekanisme berbeda pada shot yang sama, hasil uji ukuran ponsel dengan subtitle dan watermark, pilihan dan alasannya. Reaksi wajah bisa jadi pilihan terkuat.
4. Untuk aksi fisik baca [panggung](references/stage.md) dan [prinsip animasi](motion-skills/animation-principles/SKILL.md). Periksa kontak, perubahan bentuk, inspectTranslation, matteReview dan setiap baris motion-review.jpg. Tinjau gerak dengan suara pada kecepatan normal.
5. Semua jalur mengikuti [pemeriksaan akhir](references/clip-review.md#sebelum-menyerahkan-hasil) dan [publikasi setelah cek payoff](references/clip-review.md#publikasi). Render dan audit hanya di projects/<video-slug>/render-work/<run> baru. Hanya publish.py menulis MP4 ke output/.

> **Studio Root (`<NYUWANLEX_ROOT>`):** Baca path di `~/.nyuwanlex-root` atau folder induk skill ini. Jalankan semua perintah `python scripts/...`, `python animations/...`, dan `npx remotion ...` dari `<NYUWANLEX_ROOT>`.
> **Referensi Teknis (baca saat perlu):** [living-motion-craft.md](./references/living-motion-craft.md) · [sound-design-pack.md](./references/sound-design-pack.md) · [animation-styles-pack.md](./references/animation-styles-pack.md) · [motion-direction-masterclass.md](./references/motion-direction-masterclass.md) · [palettes-and-assets.md](./references/palettes-and-assets.md) · [22-repos-playbook.md](./references/22-repos-playbook.md)

---

## Aturan Utama
- **Desain adaptif sebelum memilih aset.** Baca [panduan desain](./references/adaptive-design.md) sebelum menyusun momen. Petakan perubahan makna sepanjang setiap klip. Untuk bagian yang perlu dijelaskan, bandingkan dua mekanisme berbeda. Pilih sendiri dengan mempertimbangkan ritme, komposisi, material, dan fungsi visual. Satu benda atau satu ilustrasi tidak otomatis memenuhi kebutuhan seluruh klip. Periksa juga peluang animasi proses, hubungan, waktu, skala dan pilihan.
- **Hindari motion monoton.** Baca [tata bahasa motion adaptif](../ADAPTIVE-MOTION-GRAMMAR.md) untuk peta momen ke konsep visual, pacing dan gate anti-slop. Jika berbeda dengan panduan ini soal encoding, watermark atau format kirim, ikuti panduan ini.
- **Animasi orisinal otomatis.** Baca [prosedur animasi orisinal](./references/motion-v4.md) sebelum render. Jika topik tidak ada di katalog, agen wajib merancang dan membuat gerak yang menjelaskan ide atau aksi tersebut tanpa menunggu instruksi desain. Jika muncul pending.json, selesaikan setiap motion-request.json sendiri, render ulang ke output baru dan lihat hasilnya sampai layak. Jangan serahkan batch parsial.
- **Nyuwanlex adaptif.** Untuk podcast atau batch potongan video, gunakan [renderer adaptif](./references/production-v2.md) melalui scripts/production_v2.py setelah intake dan persetujuan momen. Baca sebelum menyusun rencana adegan. Gunakan mesin bawaan untuk crop, caption, preview dan audit. Untuk adegan yang membutuhkan teknik lain, buat insert khusus di Remotion, Blender atau mesin yang cocok dan masukkan sebagai video. Jangan mengganti tracking dengan renderer satu kali. Pertahankan tahap persetujuan pengguna.
- **Biarkan animasi menjelaskan adegan.** Jangan otomatis menempelkan tulisan “ILUSTRASI”, “SIMULASI”, “REKONSTRUKSI” atau judul teknis serupa pada cutaway. Pertahankan ucapan asli di subtitle, watermark, dan keterangan yang menambah informasi. Jika visual berisiko disangka rekaman asli, pilih gaya yang jelas berbeda atau kembali ke pembicara.
- **Semua jalur render wajib melewati [pemeriksaan per klip dan batch](./references/clip-review.md).** Baca sebelum menyusun edit. Simpan bukti sumber tracking yang dipakai compositor, waktu kata, keputusan per adegan dan hasil pemeriksaan MP4. Berlaku juga untuk renderer khusus, ASS, dan revisi. Jangan menganggap dry-run, screenshot atau ffprobe sebagai bukti kualitas gerakan.
- **Pilih visual berdasarkan isi percakapan.** Pertahankan wajah untuk reaksi atau jeda penting. Gunakan foto, B-roll atau animasi hanya jika menambah informasi. Tidak ada kuota aset daring atau jumlah sisipan.
  - Cari di katalog lokal dahulu. Untuk bukti faktual, cek konteks, asal, izin dan isi aset sebelum memakainya. Jika objek perlu melakukan aksi khusus, buat sendiri sesuai [Natural Motion](./references/natural-motion.md). Kembali ke pembicara jika sumber tidak memadai.
  - **Tata Letak Bersih & Anti-Bocor:** Jangan menaruh `kinetic-callout`/`hud-tag` menutupi wajah/kepala pembicara, selalu set `"behindHead": []` agar default `Root.tsx` tidak bocor, dan gunakan transisi keluar solid tanpa *ghosting* ([SceneTransition.tsx](../src/components/SceneTransition.tsx)).
  - **Preferensi Output Tetap:** Folder per video `output/<video-slug>/`, `captionStyle: "calm-clean"` (`DM Sans 550`), `1080×1920 30fps bt709` (Remotion CRF 16, master V2 CRF 16 / NVENC CQ 19), dan tampilkan langsung di chat satu blok salin per klip (judul dan hashtag) sesuai tahap 4.3 kecuali pengguna meminta format lain.
- **Sebelum menyetujui hasil**, baca [pemeriksaan per klip](./references/clip-review.md). Bandingkan video dengan audio sebelum dan sesudah pergantian pembicara, termasuk saat laporan otomatis kosong. Periksa subtitle pada gambar bergerak.
- **Kamera tenang.** Mulai dari cameraPush false dan cameraBeats kosong. Pertahankan crop jika pembicara masih nyaman di dalam frame. Jangan ikuti anggukan, gerak tangan, tawa pendengar atau jeda pendek. Periksa smart-crop --dry-run dan lihat sebelum, saat dan sesudah tiap perpindahan. Pada shot statis dengan pembicara jelas, kunci framing per shot jika ASD salah. Zoom hanya saat menambah makna, jangan ditumpuk dengan pan. Tinjau video bergerak pada kecepatan normal.
- **Shot panel dan koreksi terakhir.** Pada layar ponsel, cek ukuran wajah selama satu giliran penuh. Dekatkan pembicara ketika shot lebar membuat ekspresi sulit terbaca. Tinjau teks akhir terhadap audio, terutama angka, istilah yang salah dengar dan potongan satu kata. Cocokkan aksi, kontak dan akibat pada sisipan dengan ucapan. Ikuti [pemeriksaan per klip](./references/clip-review.md) sebelum menyerahkan hasil.
- **Uji objek dan kata pemicu.** Bila narasi menyebut benda yang berubah, gambarkan benda itu sendiri dalam keadaan awal dan akhir. Jangan substitusi dengan ikon kata kunci. Jika tidak tersedia, buat adegan orisinal. Baca contoh dua fase di [Natural Motion](./references/natural-motion.md).
- **Animasi natural berbasis aksi.** Saat cerita bergantung pada kejadian fisik, perubahan keadaan, atau lelucon visual, baca [Panduan animasi berbasis aksi](./references/natural-motion.md) sebelum memilih mesin. Gunakan [contoh Carry](./examples/carry.tsx) untuk mempelajari gerak, kontak dan timing. Jika aset yang ada tidak bisa memeragakan aksi, buat adegan baru sesuai cerita. Uji tanpa teks, cek frame kontak dan tonton ulang bersama ucapan. Untuk permintaan sampel mandiri, langsung gunakan alur contoh di panduan tanpa meminta tautan podcast.
- **30 Bahasa Visual Adaptif + 4 Metafora Non-Verbal + 7 Sub-Mograph (`AdaptiveStyleKit.tsx`, `AdaptiveStyleKitMore.tsx`, `VisualMetaphors.tsx`, `SubMographKit.tsx`, `scripts/style_router.py`):** selain 3 gaya kinetic utama (`liquid-glass`, `halftone-riso`, `cinema-mono`), gunakan `python scripts/style_router.py <c01.json> ... <c05.json> --batch --speakers <N>` agar 30 bahasa visual terbagi merata sesuai konteks (`cards=7`, maksimal 2 style `card` berurutan lewat `_enforce_card_pacing`). Tambah visual non-verbal (`BalanceScaleMetaphor`, `LeakyPipeMetaphor`, `DominoChainMetaphor`, `FillGaugeMetaphor`), 7 sub-mograph di luar kotak kartu (`PaperCollageScene`, `ShapeMorphScene`, `DoodleBoilOverlay`, `ParallaxDioramaScene`, `ZoomOutChartScene`, `AnalogFilmOverlay`, `MinimalBreathScene`), dan 8 `SceneTexture` berbeda (`photocopy-boil`, `film-sprocket`, `blueprint`, `pitch-turf`, `desk-mat`, `scanlines`, `runway`, `crumpled-grid`). Patuhi **6 Aturan Anti-Kaku & Anti-Glitch** sebelum render: (1) **`layerMode`**: gaya `overlay-transparent` (`DepthWashQuote`, `MoodWaveform`, `QuizPoll`, `KineticFork`, `ChatBanter`, `BreakingChyron`, `TalkShowHud`, `VersusScoreboard`, `MicroAccent`, `DoodleBoilOverlay`, `AnalogFilmOverlay`) **WAJIB** dipasang langsung di atas `<OffthreadVideo>` hidup — **dilarang** dibungkus stage gelap/solid yang menutup pembicara; (2) **Tanpa Kerangka Kembar**: bila `KineticIndex` dipakai di >1 klip, ganti `variant` (`editorial` / `stacked-cards` / `offset-poster`); (3) **Mulus 30 fps (Anti-Glitch)**: jangan pakai frame-stepping `10–12 fps` (`posterizeFrame`) atau acak ulang `seed` `feTurbulence` per frame di video — gunakan gerak kontinu 30 fps, `BoilFilter` seed statis halus, `interpolateColors` + crossfade morph (dilarang menempel hex alpha `${fill}CC` ke hasil `interpolateColors()` karena menghasilkan CSS tidak valid), `clipPath` kontinu di grafik, dan transisi `KineticSceneStage` whip-pan/iris; (4) **Rail Aman `64px`**: jaga semua teks/kartu di dalam `left/right: 64`, tilt kecil `±0.6–2.0°`, `textWrap: balance`, tanpa clipping tepi dan tanpa footer wireframe seragam; (5) **Audit Still + Motion**: cek kotak datar, ruang kosong >35%, kontras, dan tabrakan wajah/watermark/subtitle sebelum render, lalu cek `zero_holds` antar frame bila ada morph/grafik; (6) **Crop Wajah**: untuk semua frame lebar/persegi/PiP (`ArchivalPressFrame`, `PolaroidMemory`, `EvidencePip`, `PaperCollageScene`, `ParallaxDioramaScene`), **WAJIB** pakai `faceCropStyle(boxW, boxH, cx, cy, srcW, srcH)` dari YuNet/`track.json`. Untuk intro podcast (`0–3.0s`), `BreakingChyron` mendukung slide-out otomatis (`durationInFrames`), kicker/accent adaptif, `dot` opsional, dan posisi ramping `bottom: 365`.
- **Golden Safe Canvas (`1080×1920`):** Semua judul, angka, grafik, dan verdict wajib di dalam `x: 88..920`, `y: 250..1390`; caption di `y: 1215..1375` (aman dari header atas, rail tombol kanan `160px`, dan teks bawah `510px` TikTok/Reels/Shorts).
- **Tracking Pembicara Aktif & Anti-Poster (Non-Causal Active Speaker Tracking — WAJIB di Podcast/Diskusi):**
  - `scripts/media_prep.py smart-crop` kini menjalankan **Non-Causal Per-Shot Active Speaker Solver** secara default:
    1. **Anti-Poster / Objek Dinding Statis (`purgedStaticObjects`):** Mengukur gerak piksel kepala (`head_diffs`) dan variasi posisi sepanjang shot; otomatis membuang false-positive poster, helm, atau objek diam di tepi layar (`< 8.5%` / `> 91.5%`).
    2. **Zero-Lag Frame-0 Speaker Lock:** Melakukan lookahead `0.85s` di awal setiap shot agar sejak frame 0 langsung mengunci pembicara yang sebenarnya (bukan menebak berdasarkan luas kotak).
    3. **Lip-Motion ASD + Audio RMS + Side-Profile Fallback (`0.36`):** Mengukur gerak bibir/rahang landmark mulut YuNet resolusi penuh + gating audio RMS + histeresis anti-jitter (`hold >= 1.25s`, `sustain >= 0.60s`) + interpolasi gap dua arah dalam shot yang sama.
  - Gunakan `--dry-run` untuk inspeksi `purgedStaticObjects`, `minCenterX..maxCenterX`, dan `speakerSwitches` tanpa render.
- **Komposisi mengikuti footage dan fokus cerita.**
  - **Uji kecocokan gerak:** tulis aksi utama dalam satu kalimat. Cocokkan efek dengan material dan makna. Untuk hati retak gunakan denyut, belahan yang menjauh, lalu diam. Simpan tuangan dan uap untuk minuman. Ikuti uji tiga fase di [Living Motion Craft](./references/living-motion-craft.md).
  - **Uji regresi overlay:** periksa input `items`, keterbacaan di palet terang dan gelap, serta waktu lokal B-roll dan PiP. Uji dengan latar diam agar gerak video utama tidak menyamarkan overlay yang membeku. Bandingkan tiga frame dan putar sampel setelah revisi.
  - Tempatkan pusat perhatian di area aman pada frame aktual. Komposisi asimetris boleh mengikuti tatapan atau arah gerak. Sisakan ruang untuk subtitle, watermark dan reaksi. Bedakan ruang negatif yang disengaja dari objek yang terlalu kecil.
  - Foto latar, blur, Lottie, ikon, judul dan tekstur bersifat opsional. Lepas unsur yang tidak menambah makna atau mengalihkan perhatian.
- **Watermark Transparan Lintas Platform (`WatermarkOverlay.tsx`):**
  - **Referensi Posisi Optimal (YouTube Shorts + TikTok + Facebook Reels Universal Safe Zone `1080×1920`):**
    - **`top-left` (default):** `x: 64`, `y: 155` di Remotion dan `y: 92` di V2 — bebas dari rail tombol kanan (`150–205px`), bebas dari teks/caption bawah (`510–672px`), dan tidak menutupi wajah.
    - **`top-center` (Jika sumber punya logo kiri-atas seperti *"CLOSE THE DOOR"*):** `y: 150` di Remotion dan `y: 92` di V2, rata tengah agar tidak bertabrakan dengan logo podcast sumber.
    - **`above-caption` (Anti-crop ekstra):** `y: 1135` di Remotion, tepi bawah di `y: 1150` di V2, rata tengah halus di atas zona subtitle.
    - **`center`:** `y: 1085` di kedua jalur, rata tengah di bawah titik tengah layar dan di atas zona subtitle.
  - **Transparansi & Ukuran Ideal:** `opacity: 0.24` (rentang optimal `0.15–0.30`), lebar `110–140px` (`8–12%` lebar layar), warna putih monokrom + subtle drop shadow agar tetap terbaca di latar gelap maupun terang.
  - Gunakan identitas yang dipilih pengguna saat intake. Jangan mengambil logo proyek lain atau menetapkan nama kanal bawaan. Simpan file watermark di proyek lokal pengguna. Gunakan posisi top-center bila logo sumber memenuhi kiri atas.
- **Motion Sesuai Alur Cerita (Story-Driven Choreography, BUKAN Tempel Aset Lalu Digoyang):**
  - **Penyutradaraan per cerita.** Baca [Creative Direction](./references/creative-direction.md) sebelum memilih momen. Tandai ucapan yang membutuhkan bukti visual, aksi atau keheningan. Tidak ada kuota overlay. Nol animasi sah. Pertahankan ciri channel antarvideo.
- **STANDAR RESOLUSI, FPS & BITRATE ANTI-PECAH (YouTube Shorts, TikTok, Facebook Reels):**
  - **Resolusi Wajib:** **`1080×1920`** (9:16 Full HD; hindari upscale 4K untuk TikTok/Reels agar tidak memicu re-kompresi agresif).
  - **FPS Optimal Anti-Pecah:**
    - **Default Podcast / TalkingHead / Edukasi: `30 fps`** (`"fps": 30` di `project.json`) — pada batas bitrate TikTok & FB Reels, `30 fps` memberi **2× data per frame** dibanding `60 fps` sehingga wajah, rambut, dan teks tetap tajam tanpa pecah/macro-blocking (plus render 2× lebih cepat).
    - **Gaming / Sports / Fast Action ONLY: `60 fps`** — hanya bila footage sumber asli 60fps & gerakan cepat, gunakan `CRF 15` (`15–20 Mbps`).
  - **Master Encoding Remotion (`remotion.config.ts`; V2 memakai CRF 16 atau NVENC CQ 19, audio AAC `256k`):** H.264 High (`yuv420p`, `--color-space=bt709`), **`CRF 16`** (`10–15 Mbps` @ 30fps), `jpegQuality: 95`, `x264Preset: medium`, audio AAC **`320k`** 48kHz (`-14 LUFS`).
- **Durasi mengikuti aksi dan batas mesin.** Jaga wajah dan respons tetap dominan. Untuk overlay Remotion yang diaudit verify_sync.py, pertahankan batas 4,5 detik dan rasio wajah minimal 70%. Efek editorial Python menerima 1–4,5 detik. Untuk video khusus, sesuaikan dengan aksi lengkap dan dialog. Jangan memotong akibat atau mengulur waktu demi angka.
- **Suara & Anti-Double-Audio.** Pertahankan dialog dan ruang hening. BGM opsional. Pilih foley **rekaman asli CC0-1.0** yang cocok dengan **gaya visual & aksi** (`public/sfx/real/`, sumber `soundza/soundkit` lewat `scripts/fetch_assets.py soundza`), disinkronkan ke frame benturan dengan `syncMs` melalui `scripts/sfx_director.py` atau `resolveRealSfx()` (`KineticMotionKit.tsx`). Jangan pakai beep sintetis lama (`public/sfx/*.wav`) sebagai default. Setiap `<OffthreadVideo>` sekunder/potret/blur/PiP di Remotion **WAJIB `muted`**, dan video utama otomatis `muted={Boolean(resolvedAudio)}` bila memakai track `<Audio>` terpisah; `creative_render.soundbed` mendeduplikasi SFX yang bertabrakan dalam jendela 50 ms. Jalankan `python -m unittest tests/test_audio_guard.py` dan `python scripts/sfx_director.py --self-check` setelah mengubah komposisi atau aset suara. Gunakan [pustaka suara](./references/sound-design-pack.md) sesuai kebutuhan.
- **ANTI-SLOP MULTI-CLIP & MAX 5 CLIPS PER BATCH (WAJIB saat diminta `>= 2 clip`):**
  - **MAX 5 KLIP PER WAVE (ANTI-PABRIK):** Dilarang memproduksi `> 5` klip sekaligus dalam satu skrip template massal karena pasti merusak kreativitas dan membuat pola animasi seragam. Jika user minta `> 5`, bagi menjadi gelombang maks 3–5 klip yang digarap serius satu per satu.
  - **Satu channel, adaptif sesuai konteks.** Kunci theme, captionStyle dan watermark. **Boleh memakai kembali mekanisme atau desain on-footage yang sama lintas klip** bila konteks dialog memang membutuhkannya — jangan memaksa menggilir efek sekadar supaya beda. Yang dilarang: menaruh animasi saat dialog tidak membutuhkan, copy-paste urutan+ritme identik, atau mendaur ulang cutaway/foto/prop/musik yang sama.
- **COMPLETE TOPIC ARC GATE (TOPIC-START KE TOPIC-END — DILARANG CUT NANGGUNG!):**
  - **Cut Pertama = Tepat Saat Topik Mulai Dibahas (0.0s Hook):** DILARANG memulai klip di sisa topik sebelumnya atau basa-basi kosong (`"iya kan..."`, `"jadi gini..."`, `"kembalikan..."`). Geser `-ss` tepat ke **kalimat pembuka topik/hook** yang langsung memicu rasa penasaran, konflik, atau cerita.
  - **Cut Terakhir = WAJIB Setelah Topik Selesai Dibahas atau Pindah Topik (Anti-Nanggung!):**
    - **DILARANG KERAS** memotong klip di tengah cerita hanya karena durasi sudah menyentuh `60 detik`! Selalu baca transkrip hingga `20–45 detik` sesudah puncak *Most Replayed* untuk menemukan **titik tuntas topik** (kesimpulan final, punchline/tawa selesai, atau tepat sebelum host berpindah ke topik baru) plus beri **napas penutup `0.4–0.8 detik`** agar akhir video terasa natural, tidak terpotong tiba-tiba.
    - **Durasi Mengikuti Ketuntasan Cerita (`45–120 detik`, ideal `55–90s`):** YouTube Shorts, TikTok, dan Reels mendukung hingga `180 detik`; jangan pernah korbankan ending cerita demi memaksa potongan kaku `60s`.
    - **Wajib Buffer Saat Download `--section`:** Saat mengunduh potongan dari video panjang, selalu tambah **buffer `+30–45 detik` di belakang**, transkripsi dulu untuk mengecek akhir topik yang benar-benar tuntas, baru potong presisi ke `slice_16x9.mp4`.
  - **Audit Skor Viralitas & Kelengkapan:** Sebelum render, verifikasi 4 kriteria (Hook 3 detik, Ketuntasan alur sampai akhir topik, Pemicu komentar/debat, Shareability) + lolos cek ending di `scripts/verify_sync.py`. Untuk V2 ikuti pemeriksaan boundaryReview. Jika ending masih menggantung → perpanjang potongannya sampai topik selesai!
- **Subtitle bawaan semua klip memakai DM Sans 550** (Remotion dan Python V2).
  - Tetapkan `captionStyle: "calm-clean"` untuk seluruh batch. `auto` juga memakai DM Sans di semua tema. Ganti gaya hanya atas permintaan pengguna.
  - Pakai font lokal `public/fonts/dm-sans/DM-Sans.ttf`, `opsz 14`, 54 px pada 1080×1920. Tulis dengan kapitalisasi alami, pertahankan nama dan singkatan. Maksimal dua baris per frasa, periksa pemenggalan di layar HP.
  - Tampilkan satu frasa sekaligus dalam putih hangat #FCFAF5. Sesuaikan gerak masuk dengan tempo kata dan jeda. Naik 3–10 px sambil muncul lembut selama 100–200 ms, lebih singkat untuk ucapan cepat. Setelah masuk, posisi dan ukuran diam. Frasa di bawah 450 ms langsung tampil. Redupkan di akhir hanya bila ada jeda atau dialog selesai.
  - Pilih kata yang benar-benar ditekankan setelah mendengar dialog. Pada V2 dan Remotion, ubah warna dari putih ke #F5D08A selama 130 ms sejak kata diucapkan lalu tahan sampai frasa berganti. Untuk ASS gunakan gerak masuk dan redup per frasa. Hindari pantulan, karaoke, kotak dan outline tebal. Periksa contoh ucapan cepat, jeda dan respons singkat dalam video.
  - Untuk renderer Python khusus, gunakan put_subtitle dari scripts/v2_captions.py bersama waktu kata hasil edit. Jangan tempel caption statis untuk dialog. Pertahankan waktu kata asli bila tersedia dan koreksi waktu interpolasi saat tidak cocok dengan audio.
  - Judul dan tipografi cutaway tetap mengikuti arahan visual masing-masing.
- **Pilih sumber visual sesuai fungsi dan kunci animasi ke ucapan.**
  - **Gerak harus punya alasan.** Untuk animasi, perlihatkan perubahan yang bermakna. Foto arsip atau bukti boleh diam agar bisa dibaca. Jangan menggerakkan gambar bolak-balik untuk menyamarkan kurangnya aksi.
  - **Jika aset tidak cocok, lanjutkan sendiri.** Ikuti [urutan pencarian dan pembuatan](./references/creative-direction.md#pilihan-sumber). Untuk aksi khusus, buat animasi orisinal dengan kode. Untuk ilustrasi umum, cari aset berlisensi lalu buat sendiri bila perlu. Untuk bukti faktual, gunakan sumber terverifikasi atau kembali ke wajah. Jangan memakai hasil pertama secara otomatis. Baca [Natural Motion](./references/natural-motion.md) dan contoh Carry sebelum menggambar.
  - **Uji metafora.** Tolak bentuk generik yang hanya mengganti label. Metafora abstrak sah bila hubungan antarelemen menjelaskan maksud ucapan dan tidak menyiratkan data yang tidak ada.
  - **Sinkronkan dengan dialog.** Tentukan kata atau gestur pemicu dari sumber. Untuk overlay Remotion berbasis words.json gunakan overlay.startSec = triggerWord.startSec - 0.08 tanpa waktu negatif. Untuk jalur lain ikuti kontrak renderer. Tahan jawaban visual sampai pembicara mengungkapkannya.
  - **Pemeriksaan overlay Remotion.** Untuk project.json yang memakai overlay, jalankan pemeriksaan berikut sebelum render final. Untuk plan Python ikuti pemeriksaan batch di panduan podcast.
    - Single clip: `python scripts/verify_sync.py projects/<slug>/project.json` (audit word-lock `BEFORE / DURING / AFTER`, filler hook 0.0s, calm subtitle, rasio wajah >= 70%).
    - Batch: python scripts/verify_sync.py --batch projects/c1/project.json projects/c2/project.json. Tambahkan --history di akhir diikuti path proyek terdahulu. Perbaiki pengulangan berdasarkan isi. Gunakan --varied-brand hanya untuk identitas berbeda yang diminta pengguna.
  - Pilih transisi karena hubungan antaradegan. Potongan langsung sah. Jangan menggilir efek untuk memenuhi daftar.
- **Anti-Tabrak Kepala & Coretan Presisi:** Ukur bounding box wajah pakai YuNet sebelum menaruh callout. Set `"behindHead": []` dan `"foregroundWindows": []` saat tidak dipakai agar `defaultProps` tidak bocor. Untuk `editorial-pointer` / `kinetic-callout` dengan `strikeText: true`, pisahkan `title` + `highlightPhrase` agar coretan merah tepat memotong tengah kata yang dicoret.
- **Jangan Taruh VOD Mentah di `public/`:** Simpan download mentah hanya di `raw/`. Hanya klip siap pakai (`public/media/<slug>.mp4`) yang masuk `public/`.
- **Teks harus sama dengan ucapan.** Ucapan Indonesia ditulis persis. Ucapan asing diterjemahkan ke Indonesia dan kalimat aslinya disimpan di `spoken`. Ikuti [cocokkan teks dengan suara](references/production-v2.md#cocokkan-teks-dengan-suara). Jalankan `scripts/caption_check.py` untuk V2 dan Remotion sebelum render final.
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


### Jalur 2A — Video panjang atau file lokal

Ikuti [seleksi momen](references/moments.md). Untuk pencarian bebas jalankan scripts/discover_moments.py pada transkrip utuh sebelum melihat klip lama. Tinjau temuan terhadap audio dan gambar lalu jalankan scripts/rank_moments.py. Untuk setiap kandidat tampilkan timestamp dan durasi, hook asli dan waktunya, payoff dan waktu selesainya, alasan berpotensi dibagikan, dan keputusan visual. Minta pilihan nomor kecuali pengguna meminta langsung jalan. Mode otomatis mengambil sebanyak yang diminta dari kandidat layak, maksimal lima per gelombang. Jika kurang, laporkan kekurangannya dan alasan. Jangan mengisi kuota dengan potongan lemah.

### Jalur 2B — Belum Punya Video (Butuh Ide Konten `FacelessExplainer` / `TalkingHead`)
Berikan tepat **10 ide konten bernomor** sesuai niche user (masing-masing: Judul, Hook Line, Payoff, Visual Beat, dan rekomendasi format `FacelessExplainer` / `TalkingHead`). Minta user pilih nomor → bantu susun skrip (target ~3.5 kata/detik) + minta upload rekaman/voiceover → lanjut Tahap 3.

---

## Tahap 3: Rencana Motion Graphics & Persiapan Clip
Untuk setiap clip yang dipilih user di Tahap 2:


Gunakan jalur pada langkah 2 di atas. Simpan sumber di raw/<video-slug>/ dan bukti keputusan, still serta laporan di render-work/. Pertahankan resolusi asli tertinggi yang tersedia. Cek detail wajah sebelum menerapkan penajaman.

### 3.3 Konfirmasi Rencana dan Perbandingan Alur
Untuk V2 jalankan python scripts/motion_review.py --check dengan seluruh path plan batch, termasuk plan captions saja atau scenes eksplisit. Tinjau kandidat terhadap dialog dan catat keputusan di proyek. Lakukan pemeriksaan manual bila plan belum tersedia dan ulangi sesudah plan dibuat. Tampilkan identitas channel sekali, lalu per klip rangkum pembuka, keputusan wajah atau visual, pemicu, suara dan penutup. Jika semua baris terasa bisa dipertukarkan, susun ulang berdasarkan transkrip sebelum meminta konfirmasi.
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

### 4.0 Cek stack sesuai jalur

Gunakan python scripts/verify_stack.py --profile v2 untuk V2 lokal dengan transkrip siap pakai. Gunakan --profile cutout hanya untuk ekstraksi rembg. Untuk studio lengkap dan aset Remotion jalankan sesuai kebutuhan.

```bash
python scripts/verify_stack.py --profile studio
python scripts/generate_sfx.py
python scripts/sync_asset_packs.py
```
Jika `node_modules` atau `bin/` belum ada, jalankan `npm install` dan `python scripts/setup_bins.py`.

### 4.2 Render Final HD Anti-Pecah (1080×1920, 30fps Default) & Verifikasi Output
- Sebelum delivery, ulangi [pemeriksaan gerakan, subtitle dan variasi](./references/clip-review.md) pada **MP4 hasil encode**. Perbaiki dan uji kembali interval yang gagal. Simpan versi sebelumnya saat merender revisi.
- **Satu folder hasil per video sumber** (`output/<video-slug>/`). Cari folder yang sudah dipakai untuk sumber itu sebelum membuat folder baru. Letakkan MP4 final terbaru tiap klip berdampingan, seperti `output/rrq-hoshi-pak-ap/<clip-slug>.mp4`. Simpan preview, arsip revisi, TXT, dan laporan review di `projects/<video-slug>/render-work/`.
- **Standar Anti-Pecah YT Shorts, TikTok & FB Reels:**
  - Gunakan **`1080×1920` @ `30 fps`** (`"fps": 30`) sebagai default semua podcast/talking-head/edukasi agar jatah bitrate per frame **2× lebih besar** dan tidak pecah/blur saat di-recompress TikTok & FB Reels (`60 fps` HANYA untuk klip gaming/sports/fast-action dari sumber 60fps).
  - `remotion.config.ts` sudah mengunci `jpegQuality: 95`, `codec: h264`, `pixelFormat: yuv420p`, `crf: 16` (`~12–15 Mbps` @ 30fps), `x264Preset: medium`, `audioBitrate: 320k` — tambahkan `--color-space=bt709` saat render agar terdeteksi HD (bukan SD `bt470bg`).

- **3 Gaya Visual Kinetic Utama (`A + B + D`, `Remotion` + `KineticMotionKit.tsx`):** Untuk klip pendek berenergi / bergaya *kinetic motion*, utamakan komposisi **Remotion** (`KineticMotionKit.tsx`: *whip-pan/iris/shutter* bertumpuk dengan motion blur, kartu 3D + `LightSweep`, *clip-mask stagger*, *squash-and-stretch*) dengan **3 bahasa desain utama (A+B+D)**: **(A) `liquid-glass`** (kartu kaca *frosted blur* + notifikasi atas di atas wajah penuh berwarna — cocok untuk finansial/bisnis/tech), **(B) `halftone-riso`** (titik halftone cetak + teks geser 2 tinta + potret duotone — cocok untuk opini/esai/budaya/investigasi), dan **(D) `cinema-mono`** (obsidian A24 monokrom + satu aksen emas/palet topik + garis tipis editorial + tipografi display/italic serif tanpa kotak stiker — cocok untuk klimaks/refleksi/verdict tajam). **Jangan jadikan `neo-brutal` (`C`, grid kuning neon stiker) atau ikon 3D kartun (`3dicons`) sebagai default.** Jaga semua elemen bawah di `bottom >= 360px` (`y <= 1560`) agar aman dari bar caption TikTok/Shorts/Reels. Potong & lacak footage ke `1080×1920` sekali sebelum render (~1–2 menit/klip).
- **Palet Warna Adaptif per Tema Video (`scripts/adaptive_palette.py`):** Jangan mengunci satu palet (`senja-bara`) untuk semua topik. Jalankan `python scripts/adaptive_palette.py <captions.json> [--frame sample.jpg]` (atau pakai `ADAPTIVE_PALETTES` / `resolveAdaptivePalette()` di `KineticMotionKit.tsx`) untuk memilih pasangan **latar terang + latar gelap** yang otomatis mengikuti topik video (mis. `finansial-editorial`, `kriminal-arsip`, `teknologi-sinyal`, `olahraga-arena`, `psikologi-tenang`, `hiburan-pop`, `politik-pers`, `senja-bara`) dan menjaga kontras tetap tinggi.
- **Aset Terbuka Modern (Opsional Sesuai Gaya):** Utamakan tipografi, UI kaca/cetak, foto/potret duotone, dan vektor bersih `@iconify/react` (`solar`/`tabler`/`ph`) atau Lottie JSON (`noto`/`useanim`/`lottiefiles`). `3dicons` (CC0-1.0, `fetch_assets.py 3dicons`) & `fluent3d` (MIT) tetap tersedia sebagai opsi bila memang diminta atau cocok dengan niche ceria.
- **Kinetic Typography Inti Nyuwanlex (`onfootage` + 10 `rigStyle` adaptif):** Gunakan `scripts/kinetic_rig.py` (2.5D Camera Rig cepat di CPU, `~35 fps`) dengan `"rigStyle": "auto"` atau pilih eksplisit dari **10 koreografi asli Nyuwanlex**: **`hentak-panggung`** (whip-pan + slam + shake + strike), **`geser-rel`** (pan horizontal garis datum), **`fokus-lensa`** (slow-burn + tracking-out), **`susun-arsip`** (grid Swiss + indeks mono), **`sorot-pukul`** (hard-snap 1–2 kata cepat), **`belah-bidang`** (split-mask slicing), **`terowong-kata`** (depth-zoom tunnel), **`papan-balik`** (split-flap scramble angka/tahun), **`lintas-sorot`** (scroll highlight kalimat penuh), dan **`kolase-tangan`** (aksen opsional sobekan kertas + stiker MIT Fluent 3D maks `1×/klip`). Pemilihan `"auto"` selalu berbasis konteks ucapan (bukan gilir acak; boleh sama antar klip jika konteks cocok, tawa/reaksi emosional tetap wajah bersih). Tanpa `"rigStyle"`, `scripts/on_footage.py` tetap memakai 6 mode kinetic ringan (**mask-reveal per kata**, **motion blur 180°**, **living hold drift**, **grain match**, `"replaceCaption": true`): `lapis-judul: bare`, `busur-kompas: steps`, `tanda-tunjuk: arrow`, `strip-suara: editorial`, `susun-tipografi: brush`, `bilah-rana: wipe`. **Dilarang memakai card, kotak, kapsul, panel, atau bingkai rounded rectangle.** Framing retry selalu full-bleed `1080×1920` (`recenter_crop`, tanpa bar blur letterbox).
- **Aset Kosong ≠ Gambar Primitif (Pipeline 4-Tier):** Prioritaskan on-footage (0 kuota AI), lalu stok berlisensi (`Openverse`, `Wikimedia Commons`, plus opsional `PEXELS_API_KEY` / `PIXABAY_API_KEY`) + cache `~/.nyuwanlex-assets/` (`NYUWANLEX_ASSETS_DIR`) yang dianimasikan dengan `scripts/plate_motion.py` (`dolly`, `spotlight`, `impact-beats`, `beam-reveal`, `1080×1920 30fps bt709`). Provider AI bersifat opsional (`"imageProvider": "auto"|"openai"|"fal"|"comfyui"|"none"`, `"maxGeneratedPerBatch": 2`). Jangan menggambar objek cerita/atmosfer dengan bentuk kaku `PIL.ImageDraw`. `production_v2.py` meng-cache scan tangan (`render-work/gestures-*.json`), menandai output `bt709`, melewati `retry.mp4` untuk false-positive di dalam `direction.quiet`, dan mendukung `--no-retry`.
- **Render ke run baru**, tinjau semua MP4, lalu ikuti [prosedur publikasi](references/clip-review.md#publikasi). Setelah terbit ke `output/<video-slug>/`, langsung hapus sisa sementara dan bahan sumber di `raw/<video-slug>/` dengan `python scripts/media_prep.py cleanup --video-slug <video-slug> --all-raw` (serta sisa `.vtt`/`.info.json`/`.scan.json` di folder raw tersebut) tanpa bertanya ulang; jangan tawarkan klip cadangan kecuali diminta pengguna.

### 4.3 Judul dan hashtag siap salin di chat

Saat diminta judul atau hashtag, setelah render final, dan setelah revisi final, tampilkan langsung di chat **satu blok kode `text` per klip** kecuali pengguna meminta format lain. Tulis nomor dan topik singkat dengan huruf tebal di luar blok. Saat mengirim video final, jadikan topik tersebut tautan MP4.

Isi blok persis tiga baris. Baris pertama berisi judul menarik sesuai isi klip, maksimal 60 karakter, dengan emoji bila cocok. Kosongkan baris kedua. Baris ketiga berisi 5–7 hashtag dipisahkan spasi. Pilih nama tokoh, acara dan topik yang relevan dengan kapitalisasi yang mudah dibaca. Tambahkan hashtag nama kanal pengguna hanya jika pengguna sudah menyebutkan nama kanalnya; jangan pernah mematenkan nama kanal tertentu atau contoh pihak lain.

**2. Mi Instan**
```text
Sebulan Makan Mi Instan demi Gaya Hidup? “Ora Masuk!” 💀

#drTirta #SuaraTirta #MiInstan #GayaHidup #PodcastIndonesia
```

Untuk paket baru, isi `upload.title` dengan judul dan `upload.description` dengan baris hashtag saja. Jika memakai paket lama, ambil judul dan hashtag dari sana. Pertahankan atribusi wajib secara terpisah. Jangan sisipkan label, deskripsi, tautan atau instruksi ke dalam blok. Periksa jumlah blok sama dengan jumlah klip. Jika hanya diminta teks siap salin, cukup kirim topik dan bloknya.
