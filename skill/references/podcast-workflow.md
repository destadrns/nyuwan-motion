# Alur produksi podcast Nyuwanlex

Berlaku saat mengolah rekaman percakapan, termasuk saat agen masuk dari salah satu skill khusus. Arahan eksplisit pengguna tentang format, gaya, suara dan watermark tetap diutamakan. Gunakan [panduan utama](../SKILL.md) untuk intake, persetujuan dan keluaran. Terapkan [penyutradaraan](creative-review.md), [desain adaptif](adaptive-design.md), [panggung](stage.md) dan [produksi](production-v2.md) dari checkout yang sama.

## Rancang seluruh klip

- Tandai pertanyaan, titik balik, penjelasan, dan respons terakhir pada timeline. Bandingkan dua cara menjelaskan perubahan. Pilih satu pusat perhatian per momen dan alasan kembali ke wajah. Periksa pembuka, tengah dan penutup meski sudah ada sisipan.
- Terapkan prinsip referensi Kinetic Studio melalui kesatuan warna, bahan, tipografi, gerak dan perpindahan fokus. Perhatikan ruang negatif di rekaman asli. Uji huruf di belakang subjek jika mask bersih, peralihan penekanan di dalam frase, atau grafis yang mengikuti gestur. Jaga keterbacaan dialog. Jangan memaksakan semua teknik atau jumlah efek. Tahan wajah dan keheningan bila itu memperkuat cerita.
- Rancang perubahan keadaan berdasarkan hubungan dalam ucapan. Misalnya untuk negosiasi yang belum selesai, tunjukkan kabar menyebar sementara berkas tetap belum ditandatangani. Hindari detail rekaan. Ganti alur jika efek yang sama masih cocok setelah judul dan objek ditukar.
- Isi direction.art dalam [kontrak renderer](creative-review.md#kontrak-renderer). Teks konsep harus diterjemahkan agen menjadi waktu, beat, kamera, aset, dan adegan. Renderer membaca shadow, typeStyle dan videoJoin. typeStyle menerima compact, display atau masked untuk headline dan echo. Mask hanya untuk headline. videoJoin menerima blur, mist atau cut. Pilihan eksplisit tiap beat dan scene didahulukan. Periksa hasil pada direction.json dan scenes.json.
- Jangan memakai rekomendasi kartu atau label bawaan skill gaya jika tidak sesuai preferensi kanal. Gunakan sumber berlisensi atau buat aset orisinal. Saat audio asli diminta, hindari menambahkan suara lain. Catat keputusan dalam silenceReason untuk video.

## Tinjau satu batch sebagai satu kesatuan

Utamakan satu plan berisi seluruh klip. Jika sumber file terpisah, sertakan semua plan saat pemeriksaan dan gunakan --peers saat render setiap bagian. Jangan memisah batch untuk menghindari temuan. Jalankan dari root repo.

```sh
python scripts/motion_review.py --check plan-a.json plan-b.json
python scripts/production_v2.py plan-a.json output/a --peers plan-b.json
python scripts/production_v2.py plan-b.json output/b --peers plan-a.json
```

Kode keluar 2 pada --check atau revision-required.json berarti revisi wajib. Baca blockers dan compare di preflight.json. Jika seluruh aksen hanya pengulangan ink, rancang ulang hubungannya dengan ucapan. Pada pengakuan personal yang sengaja minim gerak, jelaskan ekspresi spesifik di direction.restraint dan lindungi waktunya di direction.quiet. Alasan ini tidak membebaskan pengulangan antarvideo. Jangan mengubah warna, nama efek atau menambah aksen acak untuk melewati pemeriksaan.

Periksa creativeReview, matteReview, motionReview, reviewPairs dan batas topik untuk setiap klip. Bandingkan frame hasil akhir pada waktu pemicu beserta frame di kedua sisinya. Periksa rambut, posisi judul, gerakan kamera, keterbacaan, titik potong, reaksi dan audio. Lakukan revisi pada penyebab masalah. Render ke folder baru dan periksa ulang. Preview boleh untuk diagnosis. Hanya kirim hasil final yang lolos pemeriksaan teknis dan tinjauan editorial, sertakan judul dan deskripsi sesuai panduan utama. Jika ada keterbatasan verifikasi sebutkan dengan tepat.

Renderer memeriksa SHA-256 dan mengunduh model yang diperlukan saat online. Untuk mode offline (online=false), siapkan YuNet dengan python scripts/setup_bins.py --yunet-only dan model masking bila diperlukan dengan python scripts/video_matte.py sebelum memutus koneksi.
