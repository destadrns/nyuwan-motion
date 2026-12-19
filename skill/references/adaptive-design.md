# Desain animasi berdasarkan isi dialog

## Cara menghindari gerak kaku

Sebelum menggambar, tentukan pose awal, gaya pemicu, pose paling berbeda, kontak, dan keadaan akhir. Pilih fase yang masuk akal untuk material dan ucapan. Tandai detik kontak, lalu hitung mundur dari sana. Bandingkan siluet di tiga pose. Jika bisa ditumpuk persis hanya dengan menggeser posisi, cek lagi mekanismenya.

- Pada 30 fps coba ancang-ancang 3–5 frame, respons bagian lentur tertinggal 1–3 frame, lalu redam 4–8 frame. Sesuaikan dengan berat. Jangan menyamakan ritme seluruh objek. Setelah selesai, biarkan diam.
- Lompatan memakai kecepatan horizontal stabil dan tinggi parabola. Kunci telapak pada permukaan saat mendarat. Tekuk sendi, baru biarkan badan kembali tegak. Benda keras mempertahankan bentuk. Roda berputar sesuai jarak tempuh. Kertas bisa menekuk dari ujungnya atau berputar mengikuti lintasan.
- Untuk grup custom, mesin melewati key perantara dengan kecepatan kontinu. Ulangi nilai untuk menahan pose. Gunakan `"linear":true` pada grup dengan posisi hasil simulasi yang sudah disampel rapat, termasuk frame tumbukan. Jangan melunakkan gravitasi dua kali.
- Pada diagram, arahkan perhatian dengan penelusuran garis, perubahan bentuk dan respons tujuan saat aliran tiba. Hindari semua label masuk bersamaan. Gerak lurus tetap tepat untuk rel, piston dan penunjuk data.
- `inspectTranslation` di review.json berisi detik awal sisipan custom yang terindikasi hanya bergeser bersama pada satu garis. Periksa titik kontak dan gerak relatif. Bila mekanisme memang linier, pertahankan. Untuk video dan ilustrasi penuh nilai manual pada kecepatan asli dan periksa beberapa frame sekitar kontak. Jangan mengakali pemeriksaan dengan goyangan kamera, zoom atau rotasi acak.

## Standar produksi setiap sisipan

1. Baca seluruh batch. Untuk setiap bagian yang layak divisualkan, rumuskan aksi dan hasilnya, kata pemicu, detik kontak/perubahan, reaksi yang perlu dibiarkan utuh. Bandingkan dua pendekatan, misalnya sudut dekat mekanisme dan perubahan lingkungan. Pilih yang paling memperjelas cerita. Jangan menambah sisipan hanya demi jumlah.
2. Pilih bahasa visual per aksi. Ilustrasi editorial bisa memakai perubahan cahaya, potongan kertas, siluet, perspektif, gerak karakter, tipografi atau transisi bentuk. Untuk adegan penuh, susun latar, objek utama dan penanda kedalaman. Untuk overlay, ikuti ruang kosong footage. Beri ciri spesifik yang tetap terbaca di layar ponsel. Periksa fakta kecil seperti jenis ruangan, jam, nama, urutan, dan siapa yang mengucapkan ide. Hindari kartu, panel UI, label simulasi/ilustrasi, dekorasi acak, dan spoiler.
3. Cari aset lokal atau eksternal dengan izin yang jelas jika membantu. Kalau bentuknya generik atau bagian yang harus bergerak menyatu, buat sendiri tanpa menunggu arahan. Gunakan grup berporos untuk mekanisme sederhana, atau buat renderer lokal per proyek untuk adegan penuh. Contoh fungsi frame mandiri ada di `scripts/illustrated_motion.py`. Buat gambar per frame dari geometri dan lapisan, pisahkan bidang kontak, bayangan dan bagian berengsel. Beri ancang-ancang, perpindahan bobot, kontak dan gerak susulan yang mereda. Periksa kaki menapak, sambungan, arah putaran, arah cahaya dan keterbacaan siluet. Kamera bergerak hanya untuk mengarahkan perhatian.
4. Di `production_v2.py`, tanpa `scenes` dan `visuals`, mesin memakai words atau captions bertimestamp. Cek kecocokan hasil dengan dialog. `scenes` eksplisit menggantikan seluruh pilihan otomatis. Pertahankan momen lain saat mengedit. Untuk video animasi lokal gunakan `{"effect":"video","src":"adegan.mp4","playback":"complete","start":4,"end":7,"reason":"Jari menekan tuas dan roda terkunci"}` dengan 30 fps dan rasio 9:16. Buat panjang aslinya mendekati durasi dialog. Video dengan style memakai complete secara default. Gunakan trim untuk footage kecepatan asli. Jangan menjalankan kode dari aset unduhan.
5. Jalankan `python scripts/motion_review.py plan.json` sebelum render. Sesudah render, lihat `motion-review.json` dan tujuh frame tiap baris `motion-review.jpg` di folder kerja klip. Di `review.json`, inspectHold dan inspectEnding menandai kemungkinan gerak minim atau akhir terlalu aktif. Ukuran ini hanya membandingkan area tengah. Tinjau juga sisipan tanpa peringatan. Periksa pada kecepatan normal bersama audio, termasuk masuk dan keluar. Pastikan tindakan terbaca tanpa teks, hasilnya sempat terlihat, dan BD atau watermark lain serta subtitle tidak terganggu. Jika gagal, perbaiki aset, timing atau komposisi dan render ulang bagian terkait. Jangan klaim menonton penuh dari lembar frame.

## Sebelum memilih gambar

Baca seluruh transkrip tiap klip dan bandingkan seluruh batch. Identitas kanal tetap pada font, warna aksen, kontras, watermark dan rasa gerak. Pilih bentuk, material, sudut kamera, skala ruang dan cara perpindahan berdasarkan ide yang dijelaskan. Jangan kunci satu teknik untuk satu topik. Contoh olahraga juga bisa berupa strategi, sejarah, angka, konflik peran atau keputusan.

1. Tandai perubahan makna per bagian. Catat pertanyaan penonton, apa yang belum terlihat dari wajah, perubahan sebelum dan sesudah, kata pemicu beserta detiknya, reaksi yang harus terlindungi. Satu klip dapat punya beberapa bagian penjelasan yang berjauhan. Selesai satu insert, lanjutkan membaca sisa dialog.
2. Jalankan pemeriksaan lokal sebelum merencanakan render. Bisa memakai satu plan batch atau beberapa plan terpisah dalam urutan tayang. Masukkan words atau captions bertimestamp. Jangan kirim dialog ke internet.

   ~~~powershell
   python scripts/motion_review.py projects/contoh/plan.json
   python scripts/motion_review.py projects/contoh/plan1.json projects/contoh/plan2.json
   ~~~

   Periksa candidates, anchors, context, overlaps, repeated, faceOnly, sensitive dan hasDialogue. Pemicu dwibahasa hanya petunjuk. Rentang anchor bisa panjang, jangan ubah seluruh rentang jadi cutaway. Tinjau manual saat tidak ada kecocokan, termasuk narasi tanpa penanda urutan. Periksa penyangkalan, perumpamaan, siapa yang bicara, waktu, dan asumsi. Jangan menyimpulkan sebab dari dua hal berurutan. Jangan buat persen, peringkat, rute atau kutipan yang tidak disebutkan.
3. Untuk tiap penjelasan yang berpotensi terbantu, rancang dua pendekatan yang berbeda mekanisme. Contoh proses seleksi bisa berupa lintasan bernomor atau lembar hasil cetak yang disortir dalam stop-motion. Pilih yang paling cepat dipahami dalam sekali lihat, tepat terhadap sumber, bisa terbaca di HP dan memberi ruang pada suara. Bila keduanya lemah, rancang pendekatan ketiga atau kembali ke wajah dengan alasan khusus.
4. Simpan keputusan ringkas di proyek, misalnya motion-notes.md. Tiap baris berisi klip, detik, perubahan, alternatif, pilihan, aksi, penutup dan alasan. Jangan menunggu pilihan desain pengguna. Pada adegan video atau custom isi juga style singkat yang membedakan teknik, misalnya paper-relief atau optical-cutaway. Jangan mengubah nama untuk menyamarkan pengulangan.
5. Baca ulang semua klip berdampingan. Jika semua kecuali satu hanya wajah, atau hampir semua sisipan hanya satu objek bergerak, buka lagi bagian yang menjelaskan relasi, proses dan keputusan. Jika semua menjadi diagram, cari aksi nyata, benda yang berubah, atau momen yang lebih tepat dibiarkan bernapas. Periksa juga pengulangan posisi waktu, transisi dan cara kembali. Tidak ada kuota. Perbedaan harus berguna.

## Pilihan bahasa visual

| Apa yang perlu dipahami | Arah desain pertama | Alternatif bila konteks berbeda |
|---|---|---|
| Urutan, fase, kronologi | Garis tinta mengikuti tahapan, titik lama tetap terlihat | Match cut posisi objek yang sama di tiap era, time-lapse atau kertas berlapis |
| Pilihan dan konsekuensi | Satu jalur bercabang di simpang keputusan | Dua kemungkinan berjalan paralel, tahan jalur yang tidak dipilih jika hasilnya diketahui |
| Sebab dan akibat | Impuls berpindah antarsimpul | Model mekanis berantai, gerak gaya, komponen terdorong lalu menggerakkan bagian berikutnya |
| Dulu dan sekarang | Sapuan diagonal mempertemukan dua kondisi | Kamera tetap, ruang dan kebiasaan berganti melalui match dissolve |
| Angka, perubahan skala | Satuan riil terkumpul satu per satu | Grafik bersumbu dan bersatuan, zoom dari satu benda ke keseluruhan jika nilai terverifikasi |
| Pembagian peran | Koreografi dua pekerjaan yang bertemu di hasil yang sama | Exploded view berlapis atau perpindahan berkas/bahan dari tangan ke tangan |
| Rute dan jarak | Jalur geografis digambar sepanjang perjalanan | Lanskap parallax berganti saat berpindah lokasi, tanpa peta palsu |
| Mekanisme tersembunyi | Cutaway 3D memperlihatkan poros dan kontak | Diagram anatomi atau teknik dari samping, perbesar titik kerja |
| Salah persepsi | Fokus bergeser dari dugaan menuju penjelasan | Tipografi kinetik satu frasa dengan atribusi, sisakan reaksi narasumber |
| Siklus berulang | Jejak melingkar yang kembali ke keadaan awal | Stop-motion benda sama kembali ke pemilik berikutnya |
| Jaringan dan penyebaran | Percabangan jalur mengikuti arah arus | Koreografi kelompok tampak atas, perubahan menyebar lewat kontak |
| Pengakuan atau humor | Sisakan wajah pada jeda, tangis dan punchline | Sebelum reaksi, peragakan setup lewat siluet, bayangan atau benda asli dalam ruang |

Pilih material yang mendukung cerita. Contoh buku catatan bertinta untuk taktik, kolase arsip untuk perjalanan karier, clay untuk komedi fisik, garis teknik untuk alat, panggung siluet untuk kenangan, makro fotoreal untuk detail benda. Bentuk dan waktu gerak harus ikut berubah. Ganti warna atau ikon saja tidak cukup. Hindari kartu, panel UI, tempelan ikon, tulisan panjang dan salinan subtitle.

## Eksekusi lintas mesin

- **Python V2** memiliki empat komposisi editorial langsung. Gunakan untuk hubungan singkat yang cukup dijelaskan dengan kata kunci. Gunakan scenes pada klip. Contoh satu adegan di dalam array berikut memakai waktu absolut dalam klip hasil edit.

~~~json
[
  {
    "effect": "editorial", "style": "ink-trail", "palette": "night",
    "start": 12.1, "end": 15.6, "reason": "Urutan prototipe yang disebut narasumber",
    "steps": [
      {"at": 12.2, "label": "Riset"},
      {"at": 13.3, "label": "Uji coba"},
      {"at": 14.6, "label": "Revisi"}
    ]
  }
]
~~~

  | style | Langkah | Bentuk |
  |---|---|---|
  | ink-trail | 2–4 | Tahapan bernomor dihubungkan jejak tinta |
  | wipe | 2 | Bidang miring menyapu masuk saat kondisi kedua disebut |
  | relay | 2–3 | Dorongan berurutan menghubungkan penyebab ke akibat |
  | fork | 3 | Pertanyaan lalu dua alternatif di cabang berbeda |

  Gunakan night, print atau forest sesuai identitas kanal. Durasi 1–4,5 detik. Mulai 0–0,25 detik sebelum kata pertama. Jarak antarpemicu dan waktu tahan akhir minimal 0,5 detik. Label satu sampai tiga kata, maksimal 24 karakter dan harus muat secara visual. Jika dialog panjang, pisahkan per perubahan atau buat adegan khusus. Jangan memadatkan tempo demi memasukkan semua langkah. Angka urutan hanya untuk urutan nyata.
- **Remotion** untuk komposisi bebas, jalur SVG, tipografi, interaksi gambar, grafik atau timing kompleks. Periksa src/components/NarrativeStoryFlow.tsx, AdaptiveWorlds.tsx, EditorialCinema.tsx dan src/compositions/TalkingHead.tsx. Cocokkan properti dan contoh lokal sebelum memakai mesin. Komposisi Remotion tidak otomatis menjadi effect Python. Ekspor insert 9:16 30 fps tanpa subtitle atau logo ganda, lalu gunakan effect video dengan src relatif terhadap plan, style, reason, start dan end.
- **Gambar orisinal, Blender atau kode prosedural** untuk gerak tubuh, perspektif, kontak dan mekanisme. Baca natural-motion.md. Cari lokal atau aset eksternal berlisensi untuk detail yang perlu akurat. Bila tidak ada, bangun sendiri. Gambar tunggal yang digeser atau diperbesar tidak menjelaskan proses.
- **Kombinasi** diperbolehkan. Contoh perjalanan karier memakai arsip dengan penanda waktu, jeda pada wajah, lalu mekanisme pertandingan. Satu daftar scenes eksplisit menggantikan seluruh pemilihan otomatis. Salin juga adegan lama yang masih diperlukan, periksa urutan dan jangan tumpang tindih. Pisahkan pilihan pengguna dari saran otomatis. Jangan menimpa permintaan khusus tanpa animasi.

## Contoh audit satu percakapan

- Rumor kompetisi. Bedakan dugaan dan jawaban, pertahankan atribusi dan tawa. Jangan menggambar reka ulang sebagai bukti.
- Kembali bermain. Bedakan frekuensi dulu dan sekarang. Bila jarak kalimat panjang, pakai match cut pada dua waktu, lalu visualkan titik balik jika menambah pemahaman.
- Partner usaha. Peragakan aliran pesanan dari dapur ke pelanggan dan keputusan lokasi sebagai dua peran berbeda. Membuka pintu kedai saja belum menjelaskan pembagian peran.
- Cita-cita. Hubungkan pertanyaan lama ke respons sekarang melalui motif visual berulang. Biarkan pengakuan selesai di wajah.
- Dua anak. Kata pertama dan kedua menunjukkan hubungan keluarga. Hindari diagram langkah dan rasio kasih sayang. Jaga respons personal.

## Pemeriksaan

Lihat awal, sebelum pemicu, saat perubahan, keadaan akhir dan keluar bersama subtitle. Periksa saat suara dimatikan, lalu saat diputar normal. Perbaiki gerak yang hanya dekoratif. Baca motion-review.json di folder kerja klip dan motionStyles, visualReview serta reviewPairs di review.json. Kemiripan antarplan terpisah diperiksa lewat perintah multi-plan di atas. Catat alasan mempertahankan wajah jika melewatkan kandidat. Simpan keputusan agar agen revisi berikutnya memahami maksud desain.
