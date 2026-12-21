# Desain animasi berdasarkan isi dialog

Untuk podcast, ikuti [alur produksi dan pemeriksaan batch](podcast-workflow.md) sebelum menerapkan teknik di sini.

## Podcast

1. Baca transkrip utuh per klip dan batas topik tetangga. Dengarkan siapa bertanya, siapa menjawab, kapan ritmenya berubah. Periksa frame sebelum menentukan ruang untuk grafis. Tulis satu kalimat tentang hal yang baru dipahami penonton sesudah klip berakhir. Jika kalimat itu bisa berlaku untuk klip lain, tajamkan dulu.
2. Tentukan bagian yang harus tetap terlihat atau terdengar. Tandai jeda, tawa, koreksi, ekspresi, dan respons dengan waktu relatif terhadap hasil edit. Jangan bocorkan jawaban atau menambahkan angka yang tidak disebut. Ikuti intonasi tanpa menggerakkan kamera untuk setiap kata.
3. Rancang dua kemungkinan lalu pilih yang membantu cerita. Pertanyaan dengan jawaban pendek bisa mengandalkan jeda dan satu kata di antara dua pembicara. Cerita perjalanan bisa memakai garis rute kecil di ruang atas. Penjelasan mekanis bisa membutuhkan ilustrasi potongan melintang. Perbandingan waktu bisa menahan komposisi sambil mengganti angka. Untuk pengakuan pribadi, footage bersih boleh menjadi pilihan terbaik. Hindari kartu, hiasan generik, dan pola pembuka yang sama.
4. Jalankan `python -X utf8 scripts/motion_review.py --check plan.json` atau berikan semua file rencana sekaligus. Nilai `proposals` sebagai hipotesis. Agen bertanggung jawab atas makna, ketepatan fakta dan desain. Mesin hanya mengenali sejumlah relasi dari dialog. Tambahkan atau buat sendiri visual lain bila lebih tepat. Tinjau ulang `compare` setelah menulis rencana. Jika dua komposisi bisa dipertukarkan, ubah cara informasi disampaikan atau momen yang dipilih. Jangan paksa efek ketika dialog perlu ruang.

### Motion yang spesifik ke topik

1. **Jelaskan perubahan.** Di `motion-notes.md`, tulis keadaan awal, kata atau aksi pemicu, akibat yang perlu terlihat, dan kapan penonton kembali ke wajah. Saat mengetes dua konsep, ubah cara memperlihatkan hubungan itu. Misalnya, alur transaksi dapat memperlihatkan dari mana pemasukan datang, sementara perbandingan jadwal dapat memperlihatkan bagian mana yang hilang. Jika konsep masih cocok untuk topik lain setelah angka, ikon, atau warna diganti, gali detail yang membuat cerita ini berbeda.
2. **Rancang pada shot yang dipakai.** Mulai dengan frame di sekitar pemicu dan setelahnya. Pilih area dari arah pandang, gestur, ruang kosong, dan posisi subtitle serta watermark. Pertahankan wajah saat jawaban atau reaksi terasa lebih kuat di footage. Pakai cutaway ketika detail tindakan, perubahan ruang, atau urutan informasi lebih mudah dibaca dalam komposisi sendiri. Untuk prop, tentukan material, cahaya dan kontak yang menjelaskan aksi. Untuk tipografi, gunakan hierarki, penjajaran dan urutan kemunculan untuk menjelaskan informasi. Gunakan detail yang terbaca pada ukuran ponsel.
3. **Perlihatkan sebab dan akibat sesuai ucapan.** Susun masuk, perubahan utama, waktu tahan, dan keluar sesuai tempo dialog. Tampilkan akibat setelah kata penentu, beri waktu untuk membacanya, lalu kembali ke ekspresi atau kelanjutan cerita. Cek `composite.jpg` dan bagian MP4 sebelum, saat, dan sesudah motion. Jika hasilnya cuma mengulang caption, menggeser prop generik, atau terasa seperti grafis lepas dari shot, perbaiki konsep atau penempatannya dan bandingkan kembali. Pemeriksaan otomatis melengkapi penilaian ini.

Contoh dari episode BYON. Saat penonton live dan laba dibahas, sajikan kedua angka dengan satuan berbeda. Ketika dialog sampai ke sumber pemasukan, visual dapat memperlihatkan relasi siaran gratis, sponsor, dan penjualan meja. Saat penonton membayar untuk tiga pertandingan dan memperoleh dua, gunakan urutan pertandingan yang sudah dipahami penonton. Tunjukkan slot yang batal saat kata “dua” muncul dan tahan dua slot yang benar-benar tayang. Kembali ke wajah untuk komentar Rp19 ribu dan reaksi host. Terapkan logikanya sesuai topik lain dengan bentuk dan timing yang cocok dengan footage masing-masing.

### Uji komposisi sebelum menyelesaikan klip

Ambil satu frame asli per sudut kamera. Susun dua pendekatan di atas footage dengan subtitle dan watermark pada ukuran akhir. Bandingkan pada lebar 225 piksel. Tunjuk satu pusat perhatian dan satu detail yang menjelaskan dialog. Kalau mata justru tertuju ke lampu, mikrofon, logo atau baju, ubah framing, kontras lokal atau tempatkan bukti visual sebentar di layar penuh. Tolak gambar pengganti yang hanya menyebut ulang kata benda. Cek lagi saat tangan naik dan kepala berpindah.

Untuk lokasi spesifik, verifikasi subjek, sumber, lisensi dan izin adaptasi. Simpan foto di dekat plan dan kredit lengkap beserta tautan serta perubahan dalam deskripsi. Untuk beat `location`, gunakan `label` sebagai nama utama dan `kicker` opsional sebagai baris kedua. Tambahkan misalnya `"photo":{"src":"lokasi.jpg","focus":[0.39,0.154],"credit":"Foto · nama fotografer / lisensi"}`. Ukur titik fokus x dan y relatif terhadap lebar dan tinggi foto dari kiri atas. Lihat hasil crop. Ganti sumber jika crop menghilangkan konteks atau terlihat pecah. Pada `flight` foto menjadi latar atas di belakang subjek, jadi cantumkan kredit penuh di deskripsi. Hanya gunakan bila penerbangan menjelaskan akses. Hindari menggambarkan lintasan sebagai data rute aktual.

Untuk frasa sangat pendek, `"display":true` pada `headline` atau `echo` memakai Anton. Gunakan `"behind":true` untuk headline hanya jika mask bersih dan semua huruf masih dikenali. Lebar watermark gambar dapat dikecilkan dengan `watermark.width` (1–200 px). Biarkan DM Sans untuk percakapan. Pisahkan kata yang menjadi jawaban ke baris waktunya sendiri agar tidak tertulis dua kali.

Periksa frame masuk, puncak, keluar dan dua frame sesudahnya. Tolak kilatan subtitle, tepi mask bergetar, blok warna yang terputus, dan gerak yang menutup reaksi. Untuk setiap klip simpan alasan pemilihan serta alternatif yang ditolak dalam `reason`. Bandingkan hasil aktual berdampingan sebelum menyetujui satu batch. Jangan menjadikan foto, judul besar atau ikon kendaraan sebagai paket wajib.

Untuk memisahkan waktu lokasi dan kendaraan, gunakan beat `flight` dengan `photo`, `behind:true`, dan `takeoff` dalam detik absolut pada klip. Mulai latar pada ucapan yang menjelaskan akses. Atur kendaraan masuk sesuai ucapan yang menyebut alat transportasi. Sisakan waktu untuk membaca gerak. Jika latar menutupi ekspresi, kembali ke footage asli.

### Rencana overlay

Contoh satu properti klip untuk dialog “Yang berat? Biaya.” dengan kata biaya mulai 1,24 detik. Sesuaikan waktu dan isi, jangan jadikan ini urutan baku.

```json
{
  "direction": {
    "intent": "Penonton mengira medan, pembicara justru menjawab biaya.",
    "tone": "Humor kering, jeda singkat",
    "protect": "Biarkan respons lawan bicara setelah jawaban.",
    "quiet": [[2.25, 4.0]],
    "accent": "#FFCB48",
    "beats": [
      {"start": 1.24, "end": 2.25, "anchor": "biaya", "kind": "echo", "reason": "Tegaskan satu kata tepat saat dijawab."}
    ]
  }
}
```

Gunakan `headline` untuk judul besar, `location` untuk penanda puncak, `route` untuk lintasan, `flight` khusus helikopter, `echo` untuk respons pendek, dan `ink` untuk garis di bawah satu kata subtitle. `anchor` harus ada di waktu ucapan. `label` dan `kicker` opsional. Jangan menutupi wajah atau judul lain. `quiet` melarang beat dan sisipan selama interval itu. Subtitle dan watermark tetap aktif. `direction` menentukan seluruh overlay. Tulis juga `scenes` untuk ilustrasi penuh di interval terpisah. Untuk footage bersih gunakan `scenes: []` tanpa direction.

Untuk shot tunggal gunakan `"behind":true` pada grafis atas. Instal dependensi requirements.txt. Mesin mengambil bobot [Robust Video Matting](https://github.com/PeterL1n/RobustVideoMatting) sekali, memeriksa SHA-256 dan melakukan inferensi lokal. Untuk menyiapkan komputer sebelum offline jalankan `python scripts/video_matte.py`. Jangan kirim footage ke luar. Pisahkan beat di tiap potongan kamera. Mesin mereset memori saat cut, mengukur ruang terkecil di atas kepala dan memeriksa perubahan mask pada area diam. Periksa juga tepian yang salah tetapi stabil secara manual.

Kelompokkan lapisan berdasarkan kedalaman. Pertahankan wajah dan benda yang menutupi tubuh di depan. Untuk mikrofon statis yang hilang, ukur kontur pada crop akhir 1080×1920, simpan poligon piksel `keep` berupa larik pasangan [x,y] di beat, periksa seluruh durasi. Jangan pakai poligon tetap pada kamera bergerak. Sesuaikan warna bayangan, arah cahaya dan ketajaman aset terhadap footage. Jika latar studio menembus foto atau benda bergeser, pisahkan adegan atau pindah ke sisipan layar penuh. Gunakan jeda ucapan untuk menata urutan masuk latar, fokus, lalu konsekuensi. Pertahankan arah dan skala gerak saat berpindah lapisan. Pastikan grafis masih masuk akal bila suara dimatikan, lalu cek lagi dengan audio asli.

Periksa `direction.json`, `motion-review.jpg`, dan `reviewPairs` di review.json. Putar bagian bergerak dengan suara. Tinjau transisi masuk dan keluar, keterbacaan dan perubahan konteks. Perbaiki benturan dan pengulangan sebelum menyerahkan. Warna kanal dan watermark dipilih terakhir.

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
5. Jalankan `python scripts/motion_review.py --check plan.json` sebelum render. Sesudah render, lihat `motion-review.json` dan tujuh frame tiap baris `motion-review.jpg` di folder kerja klip. Di `review.json`, inspectHold dan inspectEnding menandai kemungkinan gerak minim atau akhir terlalu aktif. Ukuran ini hanya membandingkan area tengah. Tinjau juga sisipan tanpa peringatan. Periksa pada kecepatan normal bersama audio, termasuk masuk dan keluar. Pastikan tindakan terbaca tanpa teks, hasilnya sempat terlihat, dan BD atau watermark lain serta subtitle tidak terganggu. Jika gagal, perbaiki aset, timing atau komposisi dan render ulang bagian terkait. Jangan klaim menonton penuh dari lembar frame.

## Sebelum memilih gambar

Baca seluruh transkrip tiap klip dan bandingkan seluruh batch. Identitas kanal tetap pada font, warna aksen, kontras, watermark dan rasa gerak. Pilih bentuk, material, sudut kamera, skala ruang dan cara perpindahan berdasarkan ide yang dijelaskan. Jangan kunci satu teknik untuk satu topik. Contoh olahraga juga bisa berupa strategi, sejarah, angka, konflik peran atau keputusan.

1. Tandai perubahan makna per bagian. Catat pertanyaan penonton, apa yang belum terlihat dari wajah, perubahan sebelum dan sesudah, kata pemicu beserta detiknya, reaksi yang harus terlindungi. Satu klip dapat punya beberapa bagian penjelasan yang berjauhan. Selesai satu insert, lanjutkan membaca sisa dialog.
2. Jalankan pemeriksaan lokal sebelum merencanakan render. Bisa memakai satu plan batch atau beberapa plan terpisah dalam urutan tayang. Masukkan words atau captions bertimestamp. Jangan kirim dialog ke internet.

   ~~~powershell
   python scripts/motion_review.py --check projects/contoh/plan.json
   python scripts/motion_review.py --check projects/contoh/plan1.json projects/contoh/plan2.json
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
