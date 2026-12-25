# Pemilihan aset dan uji dua versi

Gunakan bersama [alur produksi podcast](podcast-workflow.md) sejak menyusun peta dialog hingga pemeriksaan seluruh batch.

## Dari kata kerja ke gambar

1. Baca kalimat sebelum dan sesudah momen. Catat apa yang berubah, kapan penonton perlu melihat akibatnya dan reaksi mana yang harus utuh. Untuk revisi lindungi pilihan sebelumnya dengan `retainMotion`. Periksa [tangan pada framing akhir](production-v2.md#analisis-tangan-dan-kritik-visual).
2. Untuk objek di luar kosakata bawaan, agen menulis `"assetQueries": ["loom", "weaving shuttle"]` pada klip sebelum scout. Pilih istilah benda umum bahasa Inggris tanpa nama, kutipan privat, URL atau klaim sensitif. Per adegan bisa memakai `"assetQuery": "weaving shuttle"`. Jalankan `production_v2.py --scout` seperti biasa. Buka `asset-review.json`, `hands.jpg` dan `gestures.json`. Setiap render juga membuat daftar kandidat.
3. Cari detail dengan `python scripts/asset_catalog.py "weaving shuttle"`. Katalog memindai aset visual, SVG, Lottie, model, video di direktori aset, studi prosedural dan aksen subjek. Entri `verify` harus diperiksa dahulu. Model atau SVG perlu dirender dengan alat yang sesuai. Katalog hanya memberi kandidat.
4. **Pipeline Aset 4-Tier (Provider-Agnostic):** urutan default agar berjalan di semua agen (Claude Code, GPT/Codex, Cursor, Antigravity) tanpa bergantung satu layanan AI:
   - **Tier 1 — On-footage terlebih dulu** (`scripts/on_footage.py`, 0 kuota AI): tipografi di belakang kepala, callout, hairline, waveform, `zoomPulse`.
   - **Tier 2 — Stok foto/video berlisensi gratis + cache global + kompositor 2.5D:** saat online, `find_public()` mencari berurutan di **Openverse** (CC0/PDM) lalu **Wikimedia Commons** (tanpa API key, lisensi komersial aman tanpa NC/ND), lalu **Pexels** (`PEXELS_API_KEY` opsional) dan **Pixabay** (`PIXABAY_API_KEY` opsional). Hasil stok terverifikasi otomatis disimpan ke cache lintas proyek `~/.nyuwanlex-assets/` (override `NYUWANLEX_ASSETS_DIR`; tetap di luar Git) dan langsung dipakai ulang sebelum memanggil jaringan (`"cacheAssets": false` untuk menonaktifkan, `"refreshCache": true` untuk memaksa cari ulang). Gunakan langsung di `clip.scenes` lewat `"effect": "plate"` (`src`, `preset: dolly|spotlight|impact-beats|beam-reveal`, opsional `after`, `caption`, `beats`, `surge`) agar `production_v2.py` merender durasi presisi, mewarisi `styleProfile`, dan tanpa dip-to-black. Untuk render mandiri gunakan `python scripts/plate_motion.py plate.jpg out.mp4 --preset dolly|spotlight|impact-beats|beam-reveal` (`1080×1920`, `30 fps`, `bt709`, `--no-fade` bila disisipkan ke editor lain).
   - **Tier 3 — AI Image Provider opsional dengan batas anggaran:** atur `"imageProvider": "auto" | "openai" | "fal" | "comfyui" | "none"` dan `"maxGeneratedPerBatch": 2` di root plan (env opsional `OPENAI_API_KEY`, `FAL_KEY`, `COMFYUI_URL`). Gunakan `python scripts/image_providers.py "prompt" out.jpg --provider openai|fal|comfyui|auto` (stdlib HTTP tanpa dependensi tambahan, mendukung cache otomatis `--cache`). `asset-review.json` selalu mencatat `generationPolicy` (hanya boolean env, tidak pernah membocorkan nilai secret). Bila `"none"` atau env belum diset, mesin otomatis turun ke Tier 2/4.
   - **Tier 4 — Tipografi / Data / Remotion:** untuk ide abstrak atau hubungan angka. **Dilarang keras mengganti adegan atmosferik/bercerita dengan gambar primitif `PIL.ImageDraw` (elips polos, garis kaku, titik putih).** Jika internet tidak diinginkan, tulis `"online": false` di plan. Periksa halaman asal, lisensi, kecocokan sudut dan kualitas. Simpan kredit. Jangan memasukkan gambar pertama secara otomatis.

## Matriks Keputusan Cutaway & Variasi Pembuka (Anti-Autopilot)

Gunakan matriks ini agar cutaway dan pembuka batch mengikuti isi dialog, bukan kebiasaan otomatis atau kuota paksa:

| Tipe penjelasan dalam dialog | Pilihan visual utama |
| --- | --- |
| Hitungan, modal, harga, perbandingan waktu/skala | Cutaway grafik/angka bergerak (Remotion atau `plate_motion.py`) |
| Siklus, sebab-akibat, langkah berurutan | Cutaway alur singkat (`adaptive-process-flow` atau `plate_motion.py` + `strip-suara` bernomor `01/02/03`) |
| Tempat atau benda nyata (lapangan, mobil, ruang) | Stok foto Tier 2 (`Openverse`, `Wikimedia` termasuk `thumb.wikimedia.org`, `Pexels`/`Pixabay`) + `plate_motion.py` |
| Murni curhat, emosi, pengakuan, tawa/reaksi | Tahan wajah pembicara; jangan paksa cutaway |

- **Rotasi pembuka batch (`>= 3` klip):** batasi pembuka `lapis-judul` (`0..5s`) maksimal **40% batch** (contoh: maks 2 dari 5 klip). Rotasi sisanya memakai cold-open wajah bersih, cutaway 2.5D, tipografi samping, atau hook angka.
- **Anti-jitter:** jangkar `on_footage` terkunci per beat (deadzone 60px) agar grafis tenang saat pembicara mengangguk; target `tanda-tunjuk` otomatis ditempatkan di samping wajah/bahu.
5. Buat mekanisme yang bisa dibaca tanpa judul. Contoh tenun, pisahkan benang depan dan belakang, buka celah, lewatkan teropong, tarik benang hingga rapat dan sisakan getaran singkat. Untuk adegan naratif/atmosferik berbasis layer ilustrasi, ubah keadaan ruang atau cahaya secara nyata (bukan sekadar menggeser/menggoyang satu gambar diam). Tempatkan bayangan di bidang sentuh. Gerakkan elemen dengan waktu dan titik putar berbeda. Cocokkan cahaya, perspektif dan fokus dengan shot. Hindari kartu generik, ikon yang hanya bergeser serta teks yang mengulang subtitle. Beri ruang untuk hening dan tawa.
6. Sesuaikan bahasa visual dengan isi. Untuk gestur pakai aksen di sekitar subjek dan uji mask, arah tangan serta oklusi. Untuk mekanisme rumit pakai adegan penuh. Gabungkan jika keduanya memberi informasi. Jika unsur lama seperti peta, tipografi di belakang kepala atau video khusus lebih jelas, pertahankan. Hindari pola urutan yang identik pada satu batch.

## Pilihan tambahan

Gunakan pada adegan `effect: video` dengan `study` tanpa `src`. Contoh `"study": {"name":"mutual","left":"Ayu","right":"Rani"}`. Nama dan label harus bersumber dari dialog. Pilih studi lain atau buat video khusus ketika maknanya berbeda.

| Studi | Perubahan yang terlihat | Opsi |
| --- | --- | --- |
| ink-tree | Tinta membentuk tiga alternatif pada catatan | Hanya untuk tiga pilihan |
| fork | Garpu menggulung pasta | Cocok untuk aksi makan pasta |
| mutual | Dua lintasan saling membalas | left, right |
| binding | Sampul skripsi terbuka menuju pertanyaan judul | subject |
| terminal | Iklan berulang melewati rel eskalator | sign |

Mode tambahan untuk beat `surround` ialah `pulse`, `dove`, `laurel`, `synapse`, dan `ascent`. Latar studi dari atlas asli buatan ImageGen di `public/assets/editorial/`. Bagian bergerak digambar per frame. Agen dapat menambah mekanisme baru di luar daftar. Pakai `scripts/scene_examples/tabletop.py` untuk contoh lintasan dan kontak, serta `scripts/scene_examples/accents.py` untuk contoh lapisan hidup.

## Bandingkan sebelum publikasi

- Untuk setiap aksi utama, buat dua alternatif yang berbeda mekanisme atau penempatan. Pakai hasil lama sebagai A bila timeline sama. Pada produksi baru, render dua preview pendek. Tulis pilihan dan kelemahan alternatif di `direction.story`. Periksa dengan watermark, subtitle dan suara.
- Uji seluruh plan bersama lewat `python scripts/motion_review.py --check plan.json`. Pakai `--peers` saat encode terpisah. Pemeriksaan tujuh sampel per sisipan video mendeteksi kemiripan tata letak, warna dan perubahan, serta bidang datar yang hampir diam. Studi yang baru dibuat ikut diperiksa setelah render dalam batch. Tinjau `insertReview`, `visualProof` dan `composite.jpg`. Untuk studi lintas run, bandingkan juga MP4 aktual. Skor bisa luput atau salah tandai. Gunakan `slopReason` hanya bila objek memang harus terlihat begitu dan sertakan alasan spesifik dari dialog.
- Buat perbandingan dengan `python scripts/compare_motion.py plan.json run-a run-b perbandingan.mp4`. Kedua folder berisi MP4 bernama sama dan timeline sama. Alat mengambil waktu beat dan scene dari plan, suara dari B. Simpan di render-work. Cek masuk, kontak, perubahan, jeda baca dan keluar. Revisi sendiri bila objek tertutup, mengambang, garis menyerupai tanduk atau animasi mendahului ucapan.
- Jalankan [pemeriksaan klip bersuara dan publikasi](clip-review.md). Reel perbandingan tidak menggantikan pemeriksaan penutup master.
