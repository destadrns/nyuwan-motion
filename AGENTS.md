# Instruksi produksi klip Nyuwanlex

Baca [SKILL.md](skill/SKILL.md) lebih dulu: langkah, batas dan pilihan gaya ada di sana. File ini memuat keputusan pengguna yang sudah tetap. Jangan menanyakannya lagi, dan lepas hanya bila pengguna memintanya.

- **Link podcast baru menghapus podcast lama.** Saat pengguna mengirim tautan YouTube dengan ID berbeda, setelah scan berhasil jalankan `powershell -NoProfile -File scripts/clean_previous.ps1 -KeepId <id-video> -IncludeFinal -Apply` sekali sebelum mengunduh video. Seluruh folder podcast lama di `raw/`, `projects/`, `public/media/` dan `output/` terhapus, termasuk klip jadi, rencana dan subtitle. Pakai ID video sebagai nama folder di keempat tempat itu, karena skrip mengenali podcast lama dari ID yang punya hasil scan. Folder bernama lain hanya dibersihkan dari video dan audio kerja. Lewati jika ID sama meski URL atau timestamp berubah, ada render atau unduhan lain, atau pengguna meminta menyimpan hasil lama. Laporkan ruang yang dibebaskan.

- **Sensor kata kasar di setiap klip.** `clip_kit.py` menjalankannya pada subtitle dan suara. Di luar alat itu jalankan `scripts/censor.py` sendiri: [sensor kata kasar](skill/references/production-v2.md#sensor-kata-kasar).

- **Sensor rokok di setiap klip.** Jalankan langkah `smoke` sesudah `cut`, buka lembar tangan & mulut (`hands-<klip>.jpg`), hapus batang rokok/vape saja (jangan blur tangan/wajah), dan tutup semua celah `LEAK` sebelum `render`: [sensor rokok](skill/references/smoke-censor.md).

- **Musik latar dan penutup menyambung di setiap klip.** [Aturannya](skill/references/podcast-workflow.md#musik-latar-dan-penutup-menyambung): musik pelan sesuai suasana, berhenti sebelum punchline, dan `<LoopClose>` mengembalikan gambar terakhir ke gambar pertama.

- **Subtitle sama dengan ucapan dan tepat waktu.** Ucapan Indonesia ditulis persis. Ucapan asing diterjemahkan, kalimat aslinya di `spoken`: [cocokkan teks dengan suara](skill/references/production-v2.md#cocokkan-teks-dengan-suara).

- **Cerita harus tuntas.** Catat pemicu dan payoff beserta timestamp sumber untuk setiap kandidat. Jika pembuka memunculkan pertanyaan atau konflik, lanjutkan sampai jawaban dan reaksinya. Pangkas selingan, bukan jawabannya. Bila tetap tidak muat di batas durasi pengguna, cari momen lain atau jelaskan pilihannya. Periksa penutup di MP4 yang akan dikirim; transkrip saja tidak cukup.

- **Wajah memimpin, tanpa pengulangan.** Pengguna tidak suka pembicara dikecilkan atau ditutup, kartu template, dan gerak yang berulang antarklip. Setiap adegan lahir dari ucapan di klip itu. Kartu hanya memuat yang diucapkan; jangan mengarang angka, tanggal atau status. Bandingkan dua cara memperlihatkannya di footage asli, lalu pilih yang memperjelas cerita.

- **Empat orang atau lebih: satu pembicara per layar**, tanpa panel atas-bawah. Plan V2 tetap memuat `"speakerCount": 4` di root. Pindah ke reaksi tunggal bila mendukung dialog.

- **Siaran berbagi layar.** Ikuti [crop kamera siaran](skill/references/production-v2.md#kamera-di-samping-layar-siaran). Tepi grafik, aplikasi dan bilah desktop tidak boleh bocor, termasuk selama transisi.

- **Tangan yang menjelaskan.** Untuk plan V2 jalankan [analisis tangan](skill/references/production-v2.md#analisis-tangan-dan-kritik-visual) dengan `production_v2.py --scout` dan buka `hands.jpg`; untuk batch Remotion lihat lembar tangan dari langkah `smoke`. Jika gerakannya menerangkan aksi, gambar mekanismenya mengikuti tangan itu. Siapkan aset menurut [pemilihan aset](skill/references/asset-review.md).

- **Yang sudah disukai dipertahankan.** Revisi hanya bagian yang dikritik. Fitur baru menambah pilihan: [kombinasi dan revisi](skill/references/production-v2.md#kombinasi-dan-revisi).

- **Periksa sendiri sebelum menyerahkan.** Batch Remotion memakai [langkah tetap `clip_kit.py`](skill/references/podcast-workflow.md#langkah-tetap-batch-remotion) dan lolos `style_router.py --audit-tsx`; jangan menulis ulang skrip potong, subtitle, volume atau lembar periksa per proyek. Plan V2 memakai `motion_review.py --check` untuk seluruh batch. Setelah encode, ikuti [pemeriksaan akhir](skill/references/clip-review.md).

- **Tempat file.** Satu folder per sumber, `output/<id>/`, berisi MP4 final terbaru saja. Yang lain di `projects/<id>/render-work/`, setiap render di folder run baru. Hanya [publish.py](skill/references/clip-review.md#publikasi) yang menulis ke `output/`, setelah MP4 bersuara ditinjau.

- **Momen.** Mulai dari [seleksi momen](skill/references/moments.md): `discover_moments.py` pada transkrip utuh, tinjau sumber, lalu `rank_moments.py`. Jangan memenuhi kuota dengan kandidat lemah.
