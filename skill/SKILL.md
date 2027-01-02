---
name: nyuwanlex
description: >-
  Desain animasi adaptif dari alur cerita, urutan, perbandingan, pilihan, data, aksi fisik dan ekspresi.
  Nyuwanlex: AI video clipper & motion-graphics studio lokal 9:16 (1080x1920, 30 fps, -14 LUFS)
  untuk YouTube Shorts, TikTok, dan Reels. Dipandu bertahap Tahap 1-4: tanya bahan/link & jumlah clip,
  tawarkan daftar momen viral bernomor, susun rencana motion graphics & caption, lalu render MP4 30 fps
  siap upload. Gunakan untuk potong podcast/YouTube, Faceless Explainer, atau Code Lyric.
---

Semua perintah dijalankan dari folder studio: path di `~/.nyuwanlex-root`, atau folder induk skill ini. Arahan pengguna selalu di atas panduan ini, lalu `AGENTS.md`. Fitur baru menambah pilihan; kemampuan lama dan keputusan yang sudah disetujui tetap dipakai.

## Pilih jalur

| Bahan | Jalur | Baca |
|---|---|---|
| Tautan podcast atau video obrolan | Batch Remotion, langkah di bawah | [alur podcast](references/podcast-workflow.md) |
| Plan `plan.json` yang sudah ada, atau diminta V2 | `scripts/production_v2.py` | [production-v2](references/production-v2.md) |
| Skrip, voiceover, lirik, `project.json` | Explainer atau lirik | [remotion-production](references/remotion-production.md) |
| Animasi tanpa footage | Gaya di `animations/styles/<gaya>/SKILL.md` | [animation-styles-pack](references/animation-styles-pack.md) |

Baca referensi lain hanya saat sampai di pekerjaannya:

| Saat | Baca |
|---|---|
| Mencari momen | [moments](references/moments.md) |
| Memilih gambar untuk ucapan | [adaptive-design](references/adaptive-design.md), [creative-direction](references/creative-direction.md), [asset-review](references/asset-review.md) |
| Menggambar aksi atau benda | [natural-motion](references/natural-motion.md), [stage](references/stage.md), [motion-v4](references/motion-v4.md), [prinsip animasi](motion-skills/animation-principles/SKILL.md) |
| Menggambar di sekitar tangan atau badan | [analisis tangan](references/production-v2.md#analisis-tangan-dan-kritik-visual), [gerak di sekitar pembicara](references/production-v2.md#gerak-di-sekitar-pembicara), [penyatuan](references/production-v2.md#penyatuan-footage-dan-motion), [kombinasi dan revisi](references/production-v2.md#kombinasi-dan-revisi) |
| Mencari variasi gerak | [living-motion-craft](references/living-motion-craft.md), [motion-direction-masterclass](references/motion-direction-masterclass.md), [animation-sources](references/animation-sources.md), [22-repos-playbook](references/22-repos-playbook.md), [tata bahasa motion](../ADAPTIVE-MOTION-GRAMMAR.md), [story-visuals](references/story-visuals.md) |
| Memilih warna, aset, suara | [palettes-and-assets](references/palettes-and-assets.md), [sound-design-pack](references/sound-design-pack.md) |
| Sensor rokok, kretek, vape & audit celah | [smoke-censor](references/smoke-censor.md) |
| Mengkritik rancangan dan MP4 | [creative-review](references/creative-review.md), [clip-review](references/clip-review.md) |
| Angka teknis crop, matting, encode, watermark, V2 | [production-details](references/production-details.md) |

## Langkah podcast

1. **Tanya seperlunya.** Tautan, jumlah klip (maksimal 5 per gelombang), watermark bila `AGENTS.md` belum mencatatnya. Durasi bawaan 55–90 detik, boleh sampai 120 bila ceritanya perlu. Jika pengguna minta langsung jalan, jangan bertanya.
2. **Cari momen.** Jalankan `discover_moments.py` pada transkrip utuh, tinjau sumbernya, urutkan dengan `rank_moments.py`. Tawarkan daftar bernomor: waktu, kalimat pembuka, jawaban atau punchline beserta waktunya, alasan orang membagikannya. Jangan memenuhi jumlah dengan momen lemah.
3. **Potong.** Jika hanya mengunduh sebagian video, tambah 30–45 detik di belakang supaya akhir topiknya terlihat. Unduhan mentah disimpan di `raw/`, bukan `public/`. Mulai tepat di kalimat pembuka topik, berhenti setelah jawaban dan reaksinya selesai. Tulis `clips.json`, lalu ikuti [langkah tetap](references/podcast-workflow.md#langkah-tetap-batch-remotion): `cut`, `smoke`, `captions`, `preview`, `render`.
4. **Rancang.** Baca dialog, tandai kalimat yang lebih jelas bila dilihat, bandingkan dua cara memperlihatkannya ([peta dialog ke adegan](references/podcast-workflow.md#peta-dialog-ke-adegan)). Jalankan `style_router.py <klip.json ...> --batch --speakers <N>` untuk usulan gaya, dan `scene_catalog.py --find <kata>` supaya idenya belum pernah dipakai.
5. **Gambar.** Impor [TalkKit](../src/components/TalkKit.tsx); tulis hanya adegan khusus klip itu di `art.tsx`, tiap adegan dengan komentar `/** ... */` satu kalimat.
6. **Periksa.** `style_router.py --audit-tsx <Batch.tsx>` harus `exit 0`, lalu `scene_catalog.py --check art.tsx`, lalu `preview`. Buka setiap `sheet-<klip>.jpg` dan perbaiki sendiri.
7. **Render dan tinjau MP4**, termasuk penutupnya, lalu kirim ke pengguna. Setelah disetujui, terbitkan lewat [publish.py](references/clip-review.md#publikasi). Sesudah terbit hapus bahan sumber: `python scripts/media_prep.py cleanup --video-slug <id> --all-raw`.

## Aturan isi

- **Cerita tuntas.** Pertanyaan di pembuka harus terjawab di klip yang sama. Jangan berhenti karena angka durasi; pangkas selingannya. Tidak ada payoff berarti cari momen lain.
- **Teks sama dengan ucapan.** Ucapan Indonesia ditulis persis dan tepat waktu. Ucapan asing diterjemahkan, kalimat aslinya di `spoken`. Ikuti [cocokkan teks dengan suara](references/production-v2.md#cocokkan-teks-dengan-suara).
- **Kartu hanya memuat yang diucapkan.** Jangan mengarang angka, nama, tanggal atau status. Prop yang tidak dibahas dikosongkan. Grafik tanpa angka asli diberi label "Ilustrasi". Jangan menempel tulisan "ILUSTRASI" atau "SIMULASI" pada adegan gambar.
- **Kata kasar dan rokok disensor** di setiap klip: [kata](references/production-v2.md#sensor-kata-kasar), [rokok](references/smoke-censor.md).
- **Musik dan penutup menyambung** di setiap klip: [aturannya](references/podcast-workflow.md#musik-latar-dan-penutup-menyambung).

## Aturan gambar

- **Wajah memimpin.** Adegan boleh terjadi di sekitar pembicara, di belakangnya, atau pada gambarnya. Jangan mengecilkan pembicara ke sudut. Tanpa wajah paling lama 8 detik berturut-turut dan 35% klip, paling banyak 2 kartu layar penuh siap pakai.
- **Jangan biarkan gambar diam.** Paling lama 8 detik tanpa adegan atau gerak. Isi dengan `moves` di `<Base>`: `push` saat cerita menanjak, `punch` pada satu kata tegas, `focus` saat suasana serius, `shake` saat kaget. Momen sedih boleh tenang; tulis `// tenang 31.5-44: <alasan>` di komposisinya.
- **Khusus untuk klip ini.** Bila adegan masih cocok setelah nama dan topiknya ditukar, rancang ulang. Lebih baik wajah bersih daripada hiasan.
- **Tidak ada kuota hiasan.** Foto, B-roll dan animasi dipakai hanya bila menambah informasi; foto bukti boleh diam supaya terbaca.
- **Aksi lengkap.** Benda punya ancang-ancang, kontak, akibat dan pulih. Tampilkan bendanya sendiri berubah, bukan ikon kata kunci.
- **Aman dari tombol aplikasi.** Semua teks di `SAFE_9_16` (`x` 88–992, `y` 236–1405), rata tengah; kata di `y` 860–1560 berhenti sebelum `x` 888. Foto latar boleh penuh.
- **Kamera tenang** di luar `moves`. Satu layar satu pembicara; isi [`who`](references/podcast-workflow.md#potongan-tajam-satu-orang) bila potongan otomatis salah orang atau kurang tajam.

## Aturan batch

| Hal | Batas yang dijaga `--audit-tsx` |
|---|---|
| Pembuka | 7 pilihan, satu pembuka paling banyak 60% klip, judul unik |
| Gaya | minimal `min(14, max(4, 2N+1))` bahasa visual dari kit, satu gaya layar penuh paling banyak 40% |
| Palet | minimal `min(3, N)` |
| Suara | satu suara 2 kali per klip, jarak 1,2 detik, volume 0,35; suara yang dipakai di separuh klip dua podcast terakhir hanya boleh di satu klip |
| Foto dan prop | tidak dipakai di dua klip |
| `hideSubs` | paling lama 4 detik di luar pembuka |
| Watermark | wajib, kecuali ada `// tanpa watermark: <alasan>` |
| Gaya pensiun | ditolak |

Tema dan watermark sama untuk satu channel. Jika diminta lebih dari 5 klip, bagi menjadi gelombang dan rancang setiap gelombang sendiri.

Riwayat dua podcast terakhir dibaca sendiri dari `projects/arsip-gaya/`.

### Pembuka (`OpenerKit.tsx`)

Gambar pertama adalah sampul, jadi pasang pembuka di detik 0 pada frame dengan wajah jelas; judulnya sudah lengkap. `hideSubs` menyala selama pembuka, sekitar 3 detik.

| Pembuka | Cocok untuk |
|---|---|
| `PunchOpen` | kalimat pertama yang mengejutkan; `words` diisi dari baris subtitle |
| `RewindOpen` | reaksi lucu di tengah atau akhir; isi `teaser` 1–2 detik di `clips.json` dan samakan `teaserFrames`, subtitle tetap tampil selama cuplikan; taruh sesudah `</Base>`, kalau tidak judulnya ikut digelapkan |
| `NoteOpen` | cerita santai |
| `CircleOpen` | orangnya yang menarik: pengakuan, sifat, kebiasaan; `x`, `y`, `rx`, `ry` pas di kepala |
| `AskOpen` | pertanyaan yang dijawab klip; `answer` memakai ucapan pembicara |
| `TornOpen` | kejadian heboh, kabar, konflik |
| `BreakingChyron` | topik berita atau fakta |

### Subtitle

Semua klip memakai `CalmCaptions`, sudah terpasang di `<Base>`. Pengguna memilihnya setelah membandingkan dengan tampilan stabilo yang lebih besar, jadi jangan menggantinya tanpa diminta. Yang berubah antarklip hanya warna `accent`.

### Gaya siap pakai

- Angka besar di belakang pembicara `DepthBehindType`; grafik dengan angka asli `FtSalmonChart`; persen `UnitWaffleGrid` (bilangan bulat saja); dua pilihan dengan foto nyata `SplitPhotoDuel`; kutipan aturan `VoxHighlighterTear`; menunjuk gestur `NytFrameAnnotate`; vonis keras `BrutalistSwissPoster`.
- Di atas footage ([LiveStyleKit](../src/components/LiveStyleKit.tsx)): `LiveSticker` memindahkan pembicara ke tempat lain sebagai stiker, `ComicBalloon` dan `ShockLines` untuk bentakan, `Spanduk` untuk warung dan jualan, `TunnelVision` untuk pusing atau pandangan menyempit.
- Lainnya ada di `AdaptiveStyleKit`, `AdaptiveStyleKitMore`, `EditorialCollageKit`, `SubMographKit`; daftar lengkap dan pemicunya di `scripts/style_router.py`.
- `MarketWave` pada kalimat rugi atau turun wajib `variant="volatile"` atau `"drop"`. `DoodleBoilOverlay` tidak dipakai di klip serius tanpa `// humor-beat`. Empat `VisualMetaphors` sudah pensiun.

## Ide konten tanpa video

Jika pengguna belum punya bahan, beri tepat 10 ide bernomor sesuai niche: judul, kalimat pembuka, payoff, visual utama dan format (`FacelessExplainer` atau `TalkingHead`). Setelah dipilih, bantu skrip sekitar 3,5 kata per detik dan minta rekaman suaranya.

## Serah terima

Simpan satu folder hasil per sumber, `output/<id>/`, hanya MP4 final terbaru. Render, audit, judul dan versi lama di `projects/<id>/render-work/`. Dengarkan dan tonton MP4 yang akan dikirim; sebutkan dengan jujur apa yang tidak bisa diperiksa. Format 1080×1920, 30 fps, -14 LUFS; 60 fps hanya untuk olahraga atau game dari sumber 60 fps.

### 4.3 Judul dan hashtag siap salin di chat

Saat diminta judul atau hashtag, setelah render final, dan setelah revisi final, tampilkan langsung di chat **satu blok kode `text` per klip** kecuali pengguna meminta format lain. Tulis nomor dan topik singkat dengan huruf tebal di luar blok. Saat mengirim video final, jadikan topik tersebut tautan MP4.

Isi blok persis tiga baris. Baris pertama berisi judul menarik sesuai isi klip, maksimal 60 karakter, dengan emoji bila cocok. Tulis judul seperti kalimat biasa: huruf kapital hanya di awal kalimat (awal judul, sesudah titik, tanda tanya atau tanda seru), nama diri dan singkatan seperti IGD. Kosongkan baris kedua. Baris ketiga berisi 5–7 hashtag dipisahkan spasi. Pilih nama tokoh, acara dan topik yang relevan dengan kapitalisasi yang mudah dibaca. Tambahkan hashtag nama kanal pengguna hanya jika pengguna sudah menyebutkan nama kanalnya; jangan pernah mematenkan nama kanal tertentu atau contoh pihak lain.

**2. Mi Instan**
```text
Sebulan makan mi instan demi gaya hidup? “Ora masuk!” 💀

#drTirta #SuaraTirta #MiInstan #GayaHidup #PodcastIndonesia
```

Untuk paket baru, isi `upload.title` dengan judul dan `upload.description` dengan baris hashtag saja. Jika memakai paket lama, ambil judul dan hashtag dari sana. Pertahankan atribusi wajib secara terpisah. Jangan sisipkan label, deskripsi, tautan atau instruksi ke dalam blok. Periksa jumlah blok sama dengan jumlah klip. Jika hanya diminta teks siap salin, cukup kirim topik dan bloknya.
