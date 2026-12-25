# Tujuh langkah penyutradaraan podcast

Untuk podcast, ikuti [alur produksi dan pemeriksaan batch](podcast-workflow.md) sebelum menerapkan teknik di sini.

Jalankan sendiri sejak pemilihan momen hingga pemeriksaan video, termasuk pada revisi. Hormati permintaan pengguna soal suara asli, identitas, batas topik dan gaya. Jangan tambahkan musik atau foley jika pengguna meminta audio asli saja.

1. **Konsep.** Baca dialog tetangga dan tandai pertanyaan, perubahan pemahaman, bukti dan reaksi. Tulis satu hubungan sebab-akibat yang bisa divisualkan. Sketsa dua komposisi berbeda pada frame asli. Pilih yang paling cepat menjelaskan hubungan itu tanpa membocorkan jawaban. Catat alasan menolak alternatifnya. Jika wajah sudah menjelaskan segalanya, pertahankan wajah.
2. **Aset.** Untuk benda nyata, periksa siluet, sambungan, skala terhadap lingkungan, bahan, arah pantulan dan sumber cahaya. Cari aset lokal dan sumber terbuka yang cocok, periksa lisensi dan catat perubahan. Jika kurang tepat, buat aset orisinal atau adegan berlapis dengan mesin yang tersedia. Jika semuanya gagal, buat modul khusus dan tes. Jangan mengarang angka atau lintasan faktual. Jaga konsistensi teknik gambar dalam satu klip.
3. **Kedalaman.** Tentukan depan, tengah dan belakang. Benda dekat menutupi benda jauh. Cek kontak, pantulan, arah bayangan dan kontras atmosfer. Pertahankan warna kulit serta detail rambut. Gunakan matte hanya jika perlu. Lihat [uji komposisi](adaptive-design.md#uji-komposisi-sebelum-menyelesaikan-klip).
4. **Koreografi.** Pilih satu pusat perhatian per saat. Tentukan titik asal, pemicu dialog, perubahan keadaan dan konsekuensi. Atur jeda serta gerak susulan sesuai massa. Jika adegan masih bermakna saat objek utama diganti ikon acak, perbaiki interaksi. Periksa awal, seperempat, tengah, tiga perempat dan akhir. Hindari kamera ikut bergerak saat wajah berbicara tanpa alasan.
5. **Sambungan.** Pertahankan satu motif yang berkembang. Misalnya lubang jarum pada proses menjahit dapat berubah menjadi detail serat kain, atau antrean pesanan menyusut saat pekerja membagi tugas. Saat ekspresi menjadi inti, gunakan potongan langsung. Cegah kilatan kembali ke studio pada beberapa frame terakhir.
6. **Suara.** Dengarkan sumber dahulu. Pakai ruang hening pada pengakuan dan tawa. Sinkronkan suara dengan kontak atau gerak, cek di speaker kecil. Simpan sumber audio khusus di mix. Hindari menumpuk efek dengan fungsi sama. Ukur loudness dan true peak hasil encode.
7. **Kritik.** Jalankan motion_review.py untuk semua plan bersama. Bandingkan thumbnail lebar 225 piksel, crop tepi pada ukuran asli, dan putar hasil dengan suara. Tinjau creativeReview.inspect, matteReview, motionReview, inspectTransitions, advisories dan reviewPairs dalam review.json. Pemakaian mekanisme yang sama lintas klip diizinkan bila dialog memang membutuhkannya (`advisories` hanya meminta cek konteks); perbaiki hanya bila animasi tidak termotivasi dialog, urutan+ritme persis copy-paste, atau aset cutaway didaur ulang. Render ulang dan bandingkan frame yang sama. Jika tidak bisa mendengar atau menonton secara berkelanjutan, sebut batas pemeriksaan. Angka tes tidak menilai kualitas artistik.

## Kontrak renderer

Di direction.art isikan motif, material, motion, transition, alternative sebagai kalimat spesifik dan shadow berupa warna #RRGGBB. Mesin menerapkan warna bayangan dan saturasi lebih tenang pada footage. Agen menerjemahkan kalimat konsep menjadi beat, pengaturan kamera, aset atau kode adegan. Uji bahwa hasil visual benar-benar menjalankan konsep. Untuk adegan custom, jaga timing subtitle, kredit, watermark dan audit produksi.

Properti beat opsional berikut hanya dipakai bila sesuai konteks.

- sound menerima air untuk angin, tap untuk kontak singkat, atau rotor untuk flight. Waktu rotor mengikuti takeoff dalam detik klip. Tanpa sound mesin tidak membuat efek suara. Periksa sinkronisasi bila matte gagal.
- transition bernilai mist pada photo bila kabut bagian alami dari adegan. holdEnd bernilai true hanya untuk foto yang mencapai akhir video.
- camera bernilai approach pada flight dengan photo layar penuh dan behind false mengaktifkan helikopter 3D OpenGL, perubahan sudut, rotor dan kamera yang mengikuti medan. Gunakan konteks OpenGL 3.3. Pertahankan jarak terbaca antara siluet, kredit dan subtitle. Hindari menyalin contoh penerbangan ke topik lain.
- Jika OpenGL tak tersedia, buat sisipan lain dengan mesin yang berfungsi, pertahankan maksud cerita dan laporkan batasnya. Jangan diam-diam mengganti adegan dengan ikon generik.
