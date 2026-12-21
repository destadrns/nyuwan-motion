# Mencari momen yang layak dibagikan

Ikuti [alur podcast](podcast-workflow.md). Mulai dari audiens kanal dan topik yang diminta. Simpan kandidat, hasil peringkat, dan catatan sumber di projects/<video-slug>/render-work/. Gunakan slug yang sama untuk ID video yang sama.

## Temukan cerita di seluruh sumber

- Untuk URL, jalankan `python scripts/media_prep.py scan "<URL>" raw/<video-slug>` sebelum mengunduh. Baca bab, VTT, heatmap lengkap dan heatmapPeaks. Untuk file lokal gunakan probe dan transkripsi. Jika VTT hilang atau buruk, gunakan audio sumber dan transcribe.py. Catat rentang yang benar-benar diperiksa.
- Petakan setiap topik dari awal hingga akhir, termasuk bagian sepi dan bagian setelah puncak replay. Cari pengakuan yang mengubah persepsi, kesalahan dengan konsekuensi nyata, keputusan sulit, bantahan, reaksi spontan, detail mengejutkan atau pelajaran yang bisa langsung dipakai. Periksa juga saat lawan bicara diam atau berubah ekspresi. Puncak replay bisa berasal dari iklan, intro, atau kebingungan.
- Cari beberapa alternatif untuk setiap slot jika sumber memungkinkan. Bandingkan dengan klip yang sudah dibuat dari sumber itu. Buang teaser duplikat, promosi, konteks privat yang tak bisa dipahami penonton baru, potongan yang membalik maksud, dan variasi dari payoff yang sama. Simpan alasan gugur.
- Untuk video panjang unduh hanya jendela kandidat, misalnya `python scripts/media_prep.py download "<URL>" raw/<video-slug> --section "00:09:50-00:12:45" --name "bagian-01" --max-height 2160`. Sisakan konteks sebelum pembuka dan 30–45 detik sesudahnya. Perluas lagi bila perlu. Lihat dan dengar sumber sampai respons terakhir, koreksi atau pergantian topik. Cek makna negasi, siapa yang berbicara dan apakah kejadian hanya kemungkinan. Simpan waktu absolut sumber, termasuk offset unduhan.
- Uji dua pembuka dari dialog asli. Mana yang membuat penonton baru segera paham apa yang dipertaruhkan? Jaga urutan sebab-akibat. Uji tanpa judul sensasional, caption dan efek. Pertahankan jeda yang membangun jawaban, pangkas pengulangan yang tak menambah makna.

## Bandingkan kualitas

Isi candidates.json berupa array. Contoh fiktif berikut hanya menunjukkan format. Gunakan ID story yang sama untuk alternatif cerita yang sama.

```json
[{
  "story": "harga-belum-sepakat", "start": 602, "hookAt": 602.4, "payoffEnd": 660, "end": 660.6,
  "hook": "Semua bilang saya sudah tanda tangan.",
  "payoff": "Harga saja belum dibahas. Host terdiam lalu tertawa.",
  "whyShare": "Penggemar yang ikut menyebarkan kabar transfer bisa mengoreksi rumor dengan ucapan pemain sendiri.",
  "contextChecked": true, "resolved": true,
  "scores": {"hook": 3, "payoff": 3, "surprise": 3, "reaction": 2, "share": 3}
}]
```

Beri 0 jika bukti absen, 1 jika lemah atau generik, 2 jika jelas dan spesifik, 3 jika menonjol dibanding alternatif dari sumber yang sama. Catat bukti setiap nilai di catatan proyek. Nilai hook dari tiga detik pertama, payoff dari jawaban atau akibat, surprise dari perubahan pemahaman, reaction dari ekspresi atau intonasi, share dari siapa yang ingin mengirim ke siapa dan mengapa. Jangan memberi poin hanya karena tokoh terkenal atau banyak replay.

Jalankan `python scripts/rank_moments.py projects/<video-slug>/render-work/candidates.json --count 3` sesuai jumlah yang diminta. Tambahkan --scan raw/<video-slug>/<id>.scan.json bila tersedia untuk memeriksa batas durasi dan menampilkan intensitas replay per kandidat. Hasil otomatis disimpan di render-work/ranking.json. Gunakan replay sebagai petunjuk untuk membandingkan kandidat setara. Bobot 3/3/2/1/1 dan ambang awal 21/30 adalah alat editorial. Angka ini tidak memprediksi jumlah tayangan. Periksa lagi urutan teratas terhadap footage. Jika shortfall positif, telusuri topik yang terlewat, pertahankan standar dan laporkan jika tetap kurang. Untuk pilihan manual tawarkan juga cadangan layak. Bila pengguna menentukan timestamp, hormati pilihannya dan jelaskan kekurangan konteks bila ada.
