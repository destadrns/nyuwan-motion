# Alur produksi podcast Nyuwanlex

Berlaku saat mengolah rekaman percakapan, termasuk saat agen masuk dari salah satu skill khusus. Arahan eksplisit pengguna tentang format, gaya, suara dan watermark tetap diutamakan. Gunakan [panduan utama](../SKILL.md) untuk intake, persetujuan dan keluaran. Terapkan [penyutradaraan](creative-review.md), [desain adaptif](adaptive-design.md), [panggung](stage.md) dan [produksi](production-v2.md) dari checkout yang sama.

## Rancang seluruh klip

1. Baca konteks sebelum dan sesudah topik. Ambil frame sebelum, saat, dan sesudah perubahan dialog. Catat arah pandang dan gestur, panas dingin cahaya, titik kontras, ruang kosong, logo, subtitle serta perpindahan kamera. Bandingkan dua sketsa pada frame itu. Jika sebuah gambar bisa pindah ke klip lain hanya dengan mengganti nama, desain ulang.
2. Pilih cara bercerita. Pertimbangkan tipografi editorial, kolase dokumenter, objek sinematik, tipografi spasial, papan taktik, ilustrasi, atlas, paralaks fotografi, proses prosedural, sketsa tangan, komposit lingkungan, kalimat kinetik, ekspresi tanpa sisipan dan metafora. Boleh menggabungkan atau mencipta cara baru. Sesuaikan bentuk dengan perubahan cerita. Jangan mengundi gaya atau mengejar kuota.
3. Jaga wajah pada jeda emosional. Untuk sebuah proses, gerakkan bahan penyusunnya sampai konsekuensinya terlihat. Gunakan arah cahaya dan kontak yang konsisten. Hindari kartu, judul Anton di tengah dengan huruf pendamping renggang, garis dekorasi, sinar pendek di samping kata dan blur seragam. Teks tidak boleh menyentuh logo, rambut, atau menyalin subtitle pada waktu yang sama.
4. Jika diperlukan, gunakan layout per beat headline atau echo. aside untuk narasi serif, dialogue untuk ujaran, focus untuk penekanan dan press untuk angka. Label yang sama persis dengan satu baris caption menggantikan caption hanya selama beat. Ikuti waktu baris secara penuh. Periksa placements, terutama saat split atau wajah mendekat. Gunakan behind hanya jika ruang atas mencukupi. Jangan mengatur semua klip menjadi masked.
5. Saat katalog tidak cocok, cari aset berlisensi atau tulis adegan orisinal sendiri tanpa menunggu arahan tambahan. Lihat contoh di bagian berikut. Jangan menjalankan skrip dari sumber media atau JSON plan.

### Membuat adegan khusus dari clone

Di root repo gunakan Python dengan requirements-v2. Tulis modul lokal dalam folder proyek yang mengimpor scene_studio dari scripts. Fungsi paint(seconds, progress) mengembalikan RGB 1080x1920. film(path, seconds, paint) membuat MP4 30 fps dan lembar lima frame .proof.jpg. Gunakan nama keluaran baru. Panggil secara eksplisit dari kode tepercaya. Contoh pengembangan di scripts/scene_examples mencakup desk (berita menyebar dan pena), veil (gerak tim dan penutupan informasi), arena (bidak isometrik) serta atlas (data peta Natural Earth untuk adegan ini disertakan di atlas-land.json, sumber tercatat di atlas.py). Jalankan dari folder kerja baru dengan PYTHONPATH menunjuk folder scripts dan python -m scene_examples.arena. Adaptasi geometri, konteks, koreografi dan waktu. Hindari pemakaian ulang contoh secara mentah. Pilihan lain berupa SVG, Blender, Remotion atau WebGL bisa masuk melalui video lokal dengan fps dan dimensi yang sama.

Masukkan hasil sebagai scene effect video, playback complete, src relatif ke plan, start, end, style, reason, craft, join dan silenceReason sesuai audio. Durasi harus sesuai file. Cek setiap perubahan fokus pada ukuran ponsel termasuk saat subtitle aktif. Simpan sumber dan lisensi untuk bahan eksternal.


- Tandai pertanyaan, titik balik, penjelasan, dan respons terakhir pada timeline. Bandingkan dua cara menjelaskan perubahan. Pilih satu pusat perhatian per momen dan alasan kembali ke wajah. Periksa pembuka, tengah dan penutup meski sudah ada sisipan.
- Terapkan prinsip referensi Kinetic Studio melalui kesatuan warna, bahan, tipografi, gerak dan perpindahan fokus. Perhatikan ruang negatif di rekaman asli. Uji huruf di belakang subjek jika mask bersih, peralihan penekanan di dalam frase, atau grafis yang mengikuti gestur. Jaga keterbacaan dialog. Jangan memaksakan semua teknik atau jumlah efek. Tahan wajah dan keheningan bila itu memperkuat cerita.
- Rancang perubahan keadaan berdasarkan hubungan dalam ucapan. Misalnya untuk negosiasi yang belum selesai, tunjukkan kabar menyebar sementara berkas tetap belum ditandatangani. Hindari detail rekaan. Ganti alur jika efek yang sama masih cocok setelah judul dan objek ditukar.
- Isi direction.art dalam [kontrak renderer](creative-review.md#kontrak-renderer). Teks konsep harus diterjemahkan agen menjadi waktu, beat, kamera, aset, dan adegan. Renderer membaca shadow, typeStyle dan videoJoin. typeStyle menerima compact, display atau masked untuk headline dan echo. Mask hanya untuk headline. videoJoin menerima blur, mist atau cut. Pilihan eksplisit tiap beat dan scene didahulukan. Periksa hasil pada direction.json dan scenes.json.
- Jangan memakai rekomendasi kartu atau label bawaan skill gaya jika tidak sesuai preferensi kanal. Gunakan sumber berlisensi atau buat aset orisinal. Saat audio asli diminta, hindari menambahkan suara lain. Catat keputusan dalam silenceReason untuk video.

## Tinjau satu batch sebagai satu kesatuan

Tinjau design.jpg di folder kerja setiap klip. Lembar ini menunjukkan grafis sebelum subtitle dan watermark. Periksa juga MP4 komposit akhir dengan keduanya aktif. Renderer membandingkan struktur bentuk, posisi, warna dan perubahan dalam lima fase melalui visualProof. Jika render terpisah, jalankan python scripts/motion_proof.py folder-a/review.json folder-b/review.json untuk seluruh batch sekaligus sebelum pengiriman. Kode keluar 2 berarti ada kesamaan yang perlu diperbaiki. Periksa juga peringatan nonblokir. Pertahankan hanya pengulangan yang membantu cerita. Hindari mengubah nama, ambang deteksi atau warna sekadar agar lolos. Ulangi desain, render, bandingkan kembali. Pemeriksaan otomatis tidak menentukan keindahan atau kelengkapan topik.

Utamakan satu plan berisi seluruh klip. Jika sumber file terpisah, sertakan semua plan saat pemeriksaan dan gunakan --peers saat render setiap bagian. Jangan memisah batch untuk menghindari temuan. Jalankan dari root repo.

```sh
python scripts/motion_review.py --check plan-a.json plan-b.json
python scripts/production_v2.py plan-a.json output/a --peers plan-b.json
python scripts/production_v2.py plan-b.json output/b --peers plan-a.json
```

Kode keluar 2 pada --check atau revision-required.json berarti revisi wajib. Baca blockers dan compare di preflight.json. Jika seluruh aksen hanya pengulangan ink, rancang ulang hubungannya dengan ucapan. Pada pengakuan personal yang sengaja minim gerak, jelaskan ekspresi spesifik di direction.restraint dan lindungi waktunya di direction.quiet. Alasan ini tidak membebaskan pengulangan antarvideo. Jangan mengubah warna, nama efek atau menambah aksen acak untuk melewati pemeriksaan.

Periksa creativeReview, matteReview, motionReview, reviewPairs dan batas topik untuk setiap klip. Bandingkan frame hasil akhir pada waktu pemicu beserta frame di kedua sisinya. Periksa rambut, posisi judul, gerakan kamera, keterbacaan, titik potong, reaksi dan audio. Lakukan revisi pada penyebab masalah. Render ke folder baru dan periksa ulang. Preview boleh untuk diagnosis. Hanya kirim hasil final yang lolos pemeriksaan teknis dan tinjauan editorial, sertakan judul dan deskripsi sesuai panduan utama. Jika ada keterbatasan verifikasi sebutkan dengan tepat.

Renderer memeriksa SHA-256 dan mengunduh model yang diperlukan saat online. Untuk mode offline (online=false), siapkan YuNet dengan python scripts/setup_bins.py --yunet-only dan model masking bila diperlukan dengan python scripts/video_matte.py sebelum memutus koneksi.
