# Instruksi produksi klip Nyuwanlex

- Setiap podcast mengikuti [pemilihan aset dan uji dua versi](skill/references/asset-review.md). Buka asset-review.json saat scout. Jika objek belum ada, agen menyiapkan istilah pencarian publik atau membuat lapisan asli, lalu membandingkan aksi di komposit dengan suara. Pertahankan gerak lama yang disukai.

- Saat live berbagi layar, ikuti [crop kamera siaran dan latar motion](skill/references/production-v2.md#kamera-di-samping-layar-siaran). Pastikan tepi grafik, aplikasi, dan bilah desktop tidak bocor pada shot pembicara, termasuk selama transisi. Pertahankan teks di belakang subjek yang sudah disukai. Poles adegan lain dengan perubahan objek, kedalaman dan timing sesuai dialog. Uji latar bergerak yang khusus untuk topik pada beat angka sebelum memilih desain akhir.

- Podcast empat orang memakai satu pembicara per layar, tanpa panel atas-bawah. Cantumkan `"speakerCount": 4` di root plan V2 meskipun setiap shot hanya berisi sepasang peserta. Pindah ke reaksi tunggal bila mendukung dialog.

- Untuk setiap podcast termasuk demo, jalankan [analisis tangan dan kritik visual](skill/references/production-v2.md#analisis-tangan-dan-kritik-visual) dengan `production_v2.py --scout` pada plan awal. Buka hands.jpg dan gestures.json sebelum mendesain. Jika gerakan menjelaskan aksi, ilustrasikan mekanismenya mengikuti tangan di footage asli, perlihatkan akibatnya lewat adegan terpisah jika membantu, lalu beri ruang untuk respons. Periksa kombinasi dan revisi sendiri sebelum menyerahkan hasil.

- Setiap pengembangan motion menambah pilihan dan menjaga kemampuan sebelumnya. Ikuti [kombinasi dan revisi](skill/references/production-v2.md#kombinasi-dan-revisi). Uji jalur lama, fitur baru dan plan gabungan. Pertahankan adegan yang disukai saat menambahkan gerak di sekitar pembicara, dan sebaliknya. Agen mengukur sendiri gestur pada framing akhir bila relevan.

- Subtitle dan motion teks mengikuti ucapan tepat pada waktunya. Ucapan Indonesia ditulis persis. Ucapan asing diterjemahkan ke Indonesia, dengan kalimat aslinya di `spoken`. Ikuti [cocokkan teks dengan suara](skill/references/production-v2.md#cocokkan-teks-dengan-suara).

- Untuk setiap podcast, ikuti [peta dialog ke adegan](skill/references/podcast-workflow.md#peta-dialog-ke-adegan). Agen menulis keputusan yang terhubung ke ucapan, mengerjakan adegan, memeriksa hasil di atas footage, lalu merevisi sendiri sebelum publikasi. Uji seluruh plan bersama meski encode terpisah.

- Ikuti alur [Nyuwanlex](skill/SKILL.md) dan [pemeriksaan akhir klip](skill/references/clip-review.md).
- Ketuntasan cerita wajib untuk setiap kandidat dan MP4. Catat pemicu dan payoff beserta timestamp sumber. Jika hook membuka pertanyaan atau konflik, cari jawabannya atau dampak akhirnya dari percakapan yang sama sebelum mengunci potongan.
- Kalau jawabannya muncul belakangan, lanjutkan sampai selesai. Pangkas selingan untuk mengejar target durasi sambil menjaga konteks dan sambungan dialog. Jika batas durasi yang diminta tetap tidak muat, cari momen utuh lain atau jelaskan pilihannya kepada pengguna. Kalau payoff belum ada di sumber yang tersedia, jangan nyatakan momen terpilih selesai.
- Sesudah encode, periksa penutup pada MP4 yang akan dikirim. Jika berhenti di pertanyaan, sebelum jawaban lengkap, atau sebelum reaksi yang menyelesaikan lelucon, revisi batas dan periksa hasil encode baru. Lolos pemeriksaan teknis saja belum cukup.
- Untuk motion, ikuti [desain berdasarkan isi dialog](skill/references/adaptive-design.md#motion-yang-spesifik-ke-topik). Mulai dari hubungan yang perlu dipahami penonton dan ruang yang tersedia di shot. Bandingkan dua cara memperlihatkannya, lalu cek hasil komposit bersama subtitle dan watermark. Pakai versi yang memperjelas perubahan atau reaksi di dalam cerita.
- Gunakan satu folder hasil per tautan atau video sumber, `output/<video-slug>/`. Pakai kembali folder yang sama saat membuat klip berikutnya dari sumber itu. Simpan hanya MP4 final terbaru untuk setiap klip di sana. Taruh pekerjaan render, audit, judul/hashtag, preview, dan versi sebelumnya di `projects/<video-slug>/render-work/`.
- Sebelum menawarkan kandidat, ikuti [seleksi momen](skill/references/moments.md). Mulai dengan discover_moments.py pada transkrip utuh, tinjau sumber, lalu urutkan kandidat terverifikasi dengan rank_moments.py, pertahankan bukti dan jangan memenuhi kuota dengan kandidat lemah.
- Semua jalur render memakai run baru di render-work/. Hanya [publish.py setelah tinjauan MP4 bersuara](skill/references/clip-review.md#publikasi) boleh menerbitkan ke output/. Jangan menyetujui penutup dari transkrip saja.
