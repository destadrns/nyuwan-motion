# Mencari momen yang layak dibagikan

Ikuti [alur podcast](podcast-workflow.md). Mulai dari audiens kanal dan topik yang diminta. Simpan kandidat, hasil peringkat, dan catatan sumber di projects/<video-slug>/render-work/. Gunakan slug yang sama untuk ID video yang sama.

## Temukan cerita di seluruh sumber

Mulai dari transkrip episode utuh sebelum membuka daftar potongan lama. Untuk permintaan pencarian bebas wajib jalankan discover_moments.py. Untuk revisi atau timestamp pilihan pengguna, langsung periksa konteks rentang tersebut.

```sh
python scripts/media_prep.py scan "<URL>" raw/<video-slug> --comments
python scripts/discover_moments.py raw/<video-slug>/<id>.id.vtt projects/<video-slug>/render-work --scan raw/<video-slug>/<id>.scan.json
python scripts/discover_moments.py raw/<video-slug>/words.json projects/<video-slug>/render-work --media raw/<video-slug>/episode.mp4 --faces
```

Pilih salah satu perintah discovery sesuai sumber. VTT, SRT, TXT bertimestamp dan JSON words didukung. Tambahkan --media untuk audio atau video utuh yang waktunya sejajar dengan transkrip. Gunakan --faces hanya untuk video utuh dengan YuNet. Bila hanya tersedia fragmen, temukan kandidat dari transkrip lengkap dahulu. Unduh jendela yang menjanjikan bila perlu. Jika pengambilan komentar gagal, ulangi scan tanpa --comments dan catat keterbatasan. Gunakan --scan yang sama saat ranking.

- Baca discovery.json di render-work. Cocokkan first dan last dengan durasi episode, periksa celah subtitle, dan lanjutkan transkripsi jika ada bagian hilang. Mesin menyapu tiap 10 detik dengan jendela 80 detik dan menargetkan sekitar 48 usulan per jam bila cukup bukti. --limit mengatur banyaknya usulan. Priority menentukan urutan inspeksi awal. Bandingkan juga bagian tenang setiap bab yang tidak terpilih.
- Untuk tiap usulan cek evidence, excerpt, alternatif openings, before dan after. Cari awal kalimat serta respons terakhir sendiri. Jendela bisa berisi lebih dari satu topik atau terputus sebelum jawaban. Telusuri terus sampai tuntas. Gunakan analisis audiovisual untuk membedakan tawa asli, musik, perpindahan pembicara dan ekspresi. Pitch, volume, pulsa berirama dan perubahan lebar mulut hanya petunjuk. Baca juga reaksi yang tercatat dalam subtitle.
- Otomatis singkirkan rentang dengan overlap minimal separuh rentang terpendek terhadap published.json dari run terdahulu. Untuk proyek lama atau slug lain dari sumber sama, berikan --history path/ke/ranking.json atau array rentang start/end pada kedua perintah, discovery dan ranking. Gunakan hanya riwayat yang memang hendak dikecualikan. Periksa juga duplikasi cerita dengan waktu berbeda.
- Tulis kandidat terverifikasi ke candidates.json. Sertakan alasan menolak usulan kuat dalam catatan. Jangan langsung menggunakan start/end usulan sebagai batas final.


- Untuk URL, scan sebelum mengunduh. Baca bab, VTT, heatmap lengkap dan heatmapPeaks. Untuk file lokal gunakan probe dan transkripsi. Jika VTT hilang atau buruk, gunakan audio sumber dan transcribe.py. Catat rentang yang benar-benar diperiksa.
- Petakan setiap topik dari awal hingga akhir, termasuk bagian sepi dan bagian setelah puncak replay. Cari pengakuan yang mengubah persepsi, kesalahan dengan konsekuensi nyata, keputusan sulit, bantahan, reaksi spontan, detail mengejutkan atau pelajaran yang bisa langsung dipakai. Periksa juga saat lawan bicara diam atau berubah ekspresi. Puncak replay bisa berasal dari iklan, intro, atau kebingungan.
- Cari beberapa alternatif untuk setiap slot jika sumber memungkinkan. Bandingkan dengan klip yang sudah dibuat dari sumber itu. Buang teaser duplikat, promosi, konteks privat yang tak bisa dipahami penonton baru, potongan yang membalik maksud, dan variasi dari payoff yang sama. Simpan alasan gugur.
- Untuk video panjang unduh hanya jendela kandidat, misalnya `python scripts/media_prep.py download "<URL>" raw/<video-slug> --section "00:09:50-00:12:45" --name "bagian-01" --max-height 2160`. Sisakan konteks sebelum pembuka dan 30–45 detik sesudahnya. Perluas lagi bila perlu. Lihat dan dengar sumber sampai respons terakhir, koreksi atau pergantian topik. Cek makna negasi, siapa yang berbicara dan apakah kejadian hanya kemungkinan. Simpan waktu absolut sumber, termasuk offset unduhan.
- Putar 0–2 detik pertama seolah baru menemukan klip di feed. Pada detik pertama, pembuka sudah mengarah ke inti. Paling lambat detik kedua, subjek dan pertanyaan, konflik, angka atau konsekuensinya harus terbaca lewat ucapan, gambar atau teks singkat di video tanpa membuka deskripsi. Pembuka seperti “ada nggak?” perlu konteks konkret seperti “Ada peserta titipan di Indonesian Idol?” sebelum penonton bisa memahami taruhannya.
- Bandingkan dua pembuka dari dialog asli bila tersedia. Geser ke awal kalimat yang cukup konteks, atau pakai [pembuka dingin](production-v2.md#motion-kinetik-dari-ucapan) yang menjaga makna dan urutan sebab-akibat. Bila kalimat lengkap butuh waktu, tambahkan konteks singkat di layar tanpa mengubah subtitle verbatim atau menjanjikan hal yang tak dibuktikan sumber. Catat janji hook, timestamp sumber saat jawaban benar-benar selesai, dan respons penutup jika dibutuhkan. Pertahankan jeda yang membantu jawaban dan pangkas pengulangan.

## Bandingkan kualitas

Isi candidates.json berupa array. Contoh fiktif berikut hanya menunjukkan format. Gunakan ID story yang sama untuk alternatif cerita yang sama.

```json
[{
  "story": "harga-belum-sepakat", "start": 602, "hookAt": 602.4, "payoffEnd": 660, "end": 660.6,
  "hook": "Semua bilang saya sudah tanda tangan.",
  "payoff": "Harga saja belum dibahas. Host terdiam lalu tertawa.",
  "whyShare": "Penggemar yang ikut menyebarkan kabar transfer bisa mengoreksi rumor dengan ucapan pemain sendiri.",
  "contextChecked": true, "resolved": true,
  "scores": {"hook": 3, "emotion": 2, "payoff": 3, "surprise": 3, "share": 3, "discussion": 2, "relatable": 2, "reaction": 2}
}]
```

Beri 0 jika bukti absen, 1 jika lemah atau generik, 2 jika jelas dan spesifik, 3 jika menonjol dibanding alternatif dari sumber yang sama. Catat bukti setiap nilai di catatan proyek. Nilai hook dari 0–2 detik pertama, payoff dari jawaban atau akibat, surprise dari perubahan pemahaman, reaction dari ekspresi atau intonasi, share dari siapa yang ingin mengirim ke siapa dan mengapa. Jangan memberi poin hanya karena tokoh terkenal atau banyak replay.

Nilai emotion dari perubahan perasaan yang terbaca, discussion dari dua pandangan yang masuk akal untuk dibahas, relatable dari pengalaman yang bisa dikenali audiens. Jangan memancing perdebatan dengan menghilangkan konteks.

```sh
python scripts/rank_moments.py projects/<video-slug>/render-work/candidates.json --count 5 --scan raw/<video-slug>/<id>.scan.json
```

Sesuaikan jumlah. Hilangkan --scan bila tak tersedia. Baca ranking.json. Hook berbobot 20, emosi dan payoff masing-masing 15, kejutan, share, diskusi dan relevansi masing-masing 10, reaksi 5. Sisa 5 memakai rata-rata intensitas replay puncak dan jumlah penyebutan waktu dalam komentar yang tersedia (maksimal tiga). Tanpa data audiens, bobot editorial dinormalisasi menjadi 100. Skor minimum 70, hook dan payoff minimal 2/3. Berkas lama dengan lima dimensi tetap memakai skala 30. Gunakan satu format per batch.

Saat pengguna memberi angka klip yang sudah diunggah, simpan dengan `python scripts/clip_results.py add <id> <kata-judul> --views N --watch P` (`P` adalah rata-rata persen ditonton). Mulai delapan klip, `rank_moments.py` otomatis menggeser bobot mengikuti angka itu, paling jauh setengahnya. Jalankan `python scripts/clip_results.py` sebelum memilih momen dan perhatikan jenis cerita serta durasi yang paling ramai. Jangan mengarang angka tayangan.

Sebelum ada delapan klip, nilai ini hanya membantu perbandingan editorial dan belum dikalibrasi dengan tayangan kanal. Periksa lagi urutan teratas terhadap footage. Bila shortfall positif, telusuri topik yang terlewat. Pertahankan standar dan laporkan jika tetap kurang. Untuk pilihan manual tawarkan juga cadangan layak.
