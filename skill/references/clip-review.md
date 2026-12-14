# Pemeriksaan per klip dan batch

## Sebelum mengedit

Catat per klip bagian dialog, sumber gambar, aksi yang terlihat, keadaan akhir dan alasan kembali ke wajah. Buka kelima rencana berdampingan bila diminta lima klip. Coba tukar aset antarklip. Jika adegan tetap masuk akal setelah objek diganti, desain terlalu umum. Ubah komposisi, sudut pandang, aksi atau tempo. Pertahankan identitas kanal melalui tipografi, warna aksen dan watermark.

## Kamera

1. Susun timeline final dengan audio sinkron sebelum tracking. Jalankan smart-crop pada potongan ini. Pakai MP4 hasilnya sebagai footage. Untuk komposisi yang membutuhkan piksel sumber, ekspor lintasan mesin utama dengan perintah berikut.

   ```bash
   python scripts/media_prep.py smart-crop edit.mp4 unused.mp4 --dry-run --track-json track.json
   ```

2. Pada jalur kedua, compositor wajib membaca centerX per frame, dalam piksel horizontal sumber. Cocokkan fps, jumlah frame, dimensi dan urutan edit. Pastikan activeSpeakerEnabled untuk diskusi. Hitung kiri crop dari centerX dikurangi separuh cropWidth, batasi ke frame dan pertahankan presisi subpiksel. Ulangi analisis setelah edit waktu. Dilarang mengganti tracker dengan klasifikasi thumbnail atau posisi tengah tetap untuk semua shot.
3. Periksa bibir dan audio sebelum, saat dan setelah setiap perpindahan. Tawa singkat dan pendengar tidak perlu mengalihkan kamera. Patung, poster, arsip dan kerumunan sering terbaca sebagai wajah. Tandai interval ilustrasi dan kunci pada objek yang diceritakan. Catat koreksi per shot dengan alasan. Jangan menghaluskan melintasi cut.
4. Pertahankan ukuran kepala dan eye line antarkamera. Jika wide membuat pembicara kecil di bawah atau wajah terpotong, atur juga posisi vertikal atau gunakan cutaway relevan. Jangan tiba-tiba beralih ke inset dengan bidang blur. Jika ada zoom, lihat awal, tengah dan akhir untuk memastikan perubahan skala betul terjadi, sasaran tetap nyaman dan gerak berhenti halus.

## Dialog dan subtitle

- Dengarkan sumber. Bentuk frasa bermakna sebelum mengatur panjang. Pertahankan nama, angka dan satuan, negasi, serta keterangan seperti “katanya”. Contoh kelompok yang harus utuh adalah “Qin Shi Huang”, “56 km²” dan “Sadako Sasaki”. Koreksi salah dengar tanpa mengganti maksud atau menambah kepastian.
- Simpan waktu kata setelah trim. Sesuaikan ulang kata yang diedit dan periksa saat dua orang berbicara bergantian. Gunakan aksen pada kata bermakna sesuai waktu pengucapan. Hindari mewarnai seluruh baris terakhir, melompatkan teks tiap kata atau memecah satuan menjadi layar terpisah.
- Cek tulisan sumber pada seluruh B-roll termasuk bagian bawah. Bila bertumpuk, pilih crop lain atau shot pengganti. Periksa kontras pada latar terang dan gelap serta posisi watermark pada tampilan ponsel.

## Aksi dan verifikasi akhir

- Untuk peristiwa fisik, tunjukkan sebab, kontak dan akibat pada objek yang sama. Misalnya lipatan kertas mengikuti garis engsel sebelum sayap terbuka. Untuk arsip, utamakan detail asli dan anotasi yang mengikuti objek. Jangan membuat dokumen kesaksian palsu. Pertahankan konteks legenda dalam narasi.
- Periksa awal, tengah dan akhir setiap sisipan. Hapus label otomatis seperti “Ilustrasi / Makam”, “Ilustrasi / Lapisan Dinding” dan “Simulasi Hujan” dari komposisi, lalu render ulang. Jangan menutupi label dengan blur atau memotong frame. Jika pembicara mengucapkan kata tersebut, pertahankan di subtitle.
- Tolak pengulangan latar, partikel, kartu ilustrasi, ikon generik dan urutan sisipan yang identik. Adegan kedua harus memberi informasi baru. Tidak ada kuota cutaway.
- Decode MP4 tiap klip. Tinjau perpindahan kamera dan transisi dalam gerak, dengarkan awal, sambungan dan akhir. Periksa sampel berurutan di sekitar tiap anomali, termasuk frame sebelum dan sesudah. Bandingkan satu batch berdampingan. Catat timestamp, masalah, perubahan dan hasil uji ulang di folder proyek. Jika hanya memeriksa sampel, nyatakan batas pemeriksaan dengan jujur.
