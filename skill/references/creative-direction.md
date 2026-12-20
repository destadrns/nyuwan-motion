# Creative Direction

Untuk podcast, ikuti [alur produksi dan pemeriksaan batch](podcast-workflow.md) sebelum menerapkan teknik di sini.

Gunakan saat merencanakan satu klip maupun satu seri. Urutan kerja di sini mengatur keputusan editor, bukan urutan adegan di layar. Aturan ini berlaku untuk klip podcast dan mengungguli contoh lama yang memaksakan tiga sisipan, palet bergilir, atau kartu.

## Meja penyuntingan

- **Editor.** Baca satu topik lengkap beserta kalimat sebelum dan sesudahnya. Tulis inti setiap klip dalam satu kalimat. Dengarkan jeda, perubahan intonasi, siapa yang bereaksi dan kapan lelucon terungkap. Tandai momen yang harus tetap memperlihatkan wajah.
- **Pengarah visual.** Ambil tema, font subtitle, watermark dan karakter warna dari channel. Pertahankan antarvideo. Buat daftar keputusan singkat untuk tiap momen yang memerlukan bantuan visual. Cantumkan kata pemicu, apa yang kurang jelas jika hanya mendengar, aksi yang terlihat, waktu kembali ke wajah dan alasan memilih teknik. Buang visual yang bisa dipindah ke cerita lain tanpa mengubah makna.
- **Ilustrator.** Cari aset lokal dengan kata benda dan kata kerja spesifik. Bila hasilnya kurang sesuai, buat objek asli mengikuti [Natural Motion](natural-motion.md). Gunakan satu titik perhatian utama, bentuk terbaca dan kontras yang cukup. Sebelum menggambar detail, uji siluet di ukuran HP.
- **Animator.** Hitung pemicu dari waktu ucapan. Gerakkan komponen yang mendapat gaya, pertahankan kontak, sisakan waktu untuk reaksi. Arah gerak harus menjelaskan kejadian. Hindari zoom tanpa alasan, suara pop di setiap kata, gerak berulang dan loop dekoratif.
- **Editor akhir.** Tonton bersama empat klip lain dengan suara, lalu tanpa suara. Jika penonton bisa menebak kapan ilustrasi datang, cek kembali fungsinya. Hapus satu sisipan yang tidak perlu atau ubah cara menjelaskan. Jangan menggeser waktu secara acak demi lolos pemeriksaan.

## Pilihan sumber

Untuk setiap visual yang diperlukan, cari lokal dahulu. Gunakan kata benda dan aksi spesifik, tanpa tag suasana yang terlalu umum. Pilih tujuan sebelum menjalankan pemilih.

```sh
python scripts/asset_picker.py --intent action --topic "koper tersangkut eskalator"
python scripts/asset_picker.py --intent illustration --topic "pasar malam"
python scripts/asset_picker.py --intent evidence --topic "lokasi kejadian"
```

Jika nextStep berisi review_candidates, buka kandidat visual. Periksa apakah aksi, objek, latar, periode, sudut pandang, hak pakai dan durasi sesuai kalimat. Kecocokan kata kunci, warna atau musik saja tidak cukup. Jika tidak ada yang sesuai, jalankan ifUnsuitable. Pemilih memberi arahan, agen yang mencari atau menulis kode dan merender. Jangan berhenti setelah memberi rekomendasi saat pengguna meminta hasil produksi.

- **action** — Untuk kejadian spesifik seperti mobil menyentak di dealer, langsung buat adegan orisinal. Bila membutuhkan referensi bentuk, cari foto atau komponen berlisensi seperlunya. Pertahankan kendali atas gerak utama dalam kode.
- **illustration** — Untuk suasana umum, cari aset luar bila jaringan tersedia dan pengguna mengizinkan sumber luar. Gunakan onDemandFetchHints sebagai daftar argumen tanpa shell, bukan perintah unduhan. Cari dalam bahasa sumber atau bahasa Inggris. Periksa halaman sumber tiap kandidat, pencipta, lisensi komersial, izin mengubah dan kewajiban atribusi. Jika tidak cocok, akses gagal atau haknya meragukan, buat ilustrasi orisinal. Jangan unggah transkrip privat ke layanan pencarian.
- **evidence** — Gunakan hanya bahan asli terverifikasi untuk peristiwa, kutipan, dokumen dan tokoh nyata. Jika bukti visual tidak tersedia, pertahankan pembicara. Jangan menyajikan rekonstruksi sebagai bukti. Untuk penjelasan visual, gunakan animasi yang jelas berbeda dari dokumentasi tanpa label teknis otomatis.

Untuk membuat sendiri, baca [Natural Motion](natural-motion.md), [contoh Carry](../examples/carry.tsx) dan src/components/EverydayScenes.tsx dari root. Pilih SVG/Remotion untuk potongan 2D, Three.js bila perspektif berubah. Tulis kode di proyek klip, pisahkan bagian bergerak, lalu render. Tinjau siluet tanpa label, frame kontak, gerak akhir dan kecocokan audio. Revisi masalah yang terlihat. Simpan karya yang layak pakai ulang sesuai bagian perpustakaan lokal. Untuk aset pihak ketiga, dokumentasikan URL asli, atribusi dan lisensinya di proyek. Jangan membagikan ulang berkas yang lisensinya tidak mengizinkan distribusi.

## Larangan kartu

Jangan gunakan dashboard, panel statistik, daftar kotak, badge berbingkai, notifikasi palsu, atau komposisi judul–ikon–kesimpulan yang sama berulang kali. Periksa juga gambar dan video impor. Jika grafis berbentuk panel, tanyakan apakah bingkainya benar-benar ada di dunia cerita. Gunakan objek dan lingkungan nyata sebagai pengganti. Contoh omzet kafe bisa digambarkan melalui bertambahnya pesanan di meja. Angka yang relevan boleh ditulis langsung pada adegan.

Hanya gunakan living-chat-convo atau living-search-scan bila peristiwa memang tentang percakapan pesan atau pencarian dan konteksnya penting. Jelaskan peristiwanya lewat contextReason. Jangan merekayasa isi pesan. Kode lama tetap tersedia untuk membuka proyek lama. Daftar terlarang untuk produksi ada di scripts/verify_sync.py. Pengecekan nama mesin tidak dapat mengenali semua bentuk kartu. Tetap lihat hasil render.

## Adegan bawaan

Tiga contoh TalkingHead di src/components/EverydayScenes.tsx memakai SVG dan waktu lokal. Jangan jadikan ketiganya urutan wajib. Pilih satu hanya jika aksinya cocok. cueSec dihitung dari awal sisipan, dalam detik. Sisakan waktu sebelum dan sesudah pemicu. Gunakan suppressCaptions false untuk mempertahankan dialog.

| type | Cue | Ruang gerak yang disarankan |
|---|---|---|
| scene-sleepy-cup | Mata terpejam pada kata ngantuk | 1,5 detik sebelum dan 0,4 sesudah |
| scene-cafe-order | Piring tiba saat makanan disebut | 1 detik sebelum dan 0,4 sesudah |
| scene-donut-clock | Donat berubah menjadi jam 6 yang bergerak ke jam 7 | 1 detik sebelum dan 0,85 sesudah. Hanya untuk cerita waktu tersebut |

Contoh potongan dari overlays saat kata makanan mulai pada detik 26,23.

```json
{"type":"scene-cafe-order","startSec":23.91,"endSec":27.25,"cueSec":2.32,"suppressCaptions":false}
```

## Perpustakaan lokal dan riwayat

Untuk karya yang boleh dipakai kembali, simpan sumber di projects/<slug>/, render bisu di public/media/ dan daftar di projects/<slug>/motion.json. Contoh struktur berikut memerlukan file nyata. Periksa asal, izin, kecocokan dan durasinya sebelum dipakai.

```json
[{"action":"Van menyentak saat gigi masuk","clipSrc":"media/van-jump.mp4","tags":["van","mobil","kopling"],"license":"Karya sendiri","source":"scene.tsx","durationSec":3.6}]
```

Jalankan dari root. Berikan berkas proyek pertama lebih dulu agar identitasnya terbaca. Gunakan riwayat dari channel yang sama, pilih beberapa proyek sebelumnya tanpa memasukkan ulang klip saat ini.

```sh
python scripts/asset_picker.py --topic "mobil kopling" --exclude-from projects/a/project.json
python scripts/verify_sync.py --batch projects/a/project.json projects/b/project.json --history projects/lama/project.json
```

Batch berisi maksimal lima klip. Riwayat bersifat lokal, hanya dibaca ketika diberikan. Audit membandingkan posisi relatif, durasi, jenis mesin, pola layar penuh, transisi eksplisit, kamera dan urutan efek. Tiga kecocokan dapat memicu pemeriksaan. Untuk satu sisipan penuh, kemiripan jenis, transisi, posisi dan durasi bersama juga diperiksa. Jika minimal tiga klip mempunyai jumlah sisipan yang sama (minimal dua) dan 80% durasinya berada dalam rentang 0,65 detik, tinjau kemungkinan kuota. Angka ini heuristik. Audit memeriksa metadata, bukan makna atau piksel.

Jika ada peringatan, perbaiki keputusan editorial dan periksa lagi. Gunakan --varied-brand hanya ketika pengguna sengaja meminta beberapa identitas. Opsi ini tidak melewati pemeriksaan ritme dan kartu. Cek hasil akhir melalui [uji tiga fase](living-motion-craft.md). Laporkan bagian yang diuji dan bedakan cuplikan demonstrasi dari klip lengkap.
