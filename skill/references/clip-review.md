# Pemeriksaan per klip dan batch

Untuk podcast, ikuti [alur produksi dan pemeriksaan batch](podcast-workflow.md) sebelum menerapkan teknik di sini.

## Sebelum menyerahkan hasil

Lakukan pemeriksaan ini sendiri untuk setiap klip, termasuk jika pengguna meminta langsung jadi. Saat tugas hanya pengembangan skill atau pengguna melarang render, jangan membuat video untuk menjalankan pemeriksaan ini.

1. **Periksa cerita lebih dulu.** Bandingkan potongan dengan percakapan di kedua sisinya. Tonton sebagai orang yang belum melihat sumber. Catat timestamp pembuka dan jawaban, klimaks, atau reaksi yang benar-benar menuntaskan momen. Jika hook menjanjikan penjelasan atau membuka konflik, sertakan jawaban atau akibat konkretnya dalam klip. Bila jawabannya muncul setelah selingan, pertahankan sambungan yang diperlukan untuk memahami jawaban. Jangan akhiri di pertanyaan yang jawabannya tersedia sesudah batas edit. Bila sumber yang tersedia tidak memuat payoff, pilih momen lain atau laporkan bagian yang kurang jika pengguna sudah memilih momen tersebut. Dengarkan sambungan kata dan ujung audio pada MP4 yang akan dikirim. Jika gagal, ubah batas, selaraskan ulang waktu, lalu periksa ulang hasil encode.
2. **Periksa adegan paling berisiko sebelum memproses seluruh batch.** Pilih berdasarkan kesulitan nyata seperti rambut, gerakan tangan, pergantian sudut, angka cepat atau informasi yang dapat disalahartikan. Bandingkan footage asli dengan versi berlapis di sekitar pemicu. Saat grafis mencuri perhatian dari jawaban, sederhanakan, pindahkan atau lepas.
3. **Periksa MP4 yang akan dikirim.** Putar utuh dengan audio pada kecepatan normal. Periksa juga ukuran ponsel dan frame sebelum, saat, sesudah peralihan. Cek pembicara aktif, kamera, mask, ejaan dan waktu subtitle, watermark, keseimbangan suara, keterbacaan pada latar terang dan gelap, serta **nol sisa rokok/vape di tangan, bibir, maupun 0,3 detik setelah cut** ([smoke-censor.md](smoke-censor.md)). Lihat berdampingan dengan klip lain dan acuan yang disukai. Pastikan judul dan deskripsi tidak melebihkan isi.
4. **Selesaikan masalah tanpa menunggu komentar pengguna.** Untuk setiap temuan, catat waktu, dampak, tindakan dan hasil pemeriksaan ulang dalam catatan proyek. Perbaiki penyebab terkecil. Pertahankan bagian yang sudah baik. Setelah memperbaiki, periksa kembali sambungan di kedua sisi dan file akhir. Jika temuan menyangkut kebiasaan satu batch, cek semua klip yang terpengaruh.
5. **Tentukan status dengan bukti.** Jangan menyebut siap unggah selama ada salah makna, topik menggantung, elemen bertabrakan, aset generik yang tidak menjelaskan cerita, atau gangguan teknis yang diketahui. Jika ada pemeriksaan yang benar-benar tak bisa dilakukan, laporkan batasnya dan sebut bagian yang masih belum terverifikasi. Jangan mengklaim sudah menonton penuh hanya dari thumbnail, transkrip atau laporan tes. Jangan meminta pengguna menjalankan pemeriksaan rutin.

Saat memeriksa master, putar 0–2 detik pertama pada ukuran ponsel dengan suara, lalu cek apakah konteks penting juga terbaca saat senyap. Sebutkan subjek dan janji pembuka tanpa melihat deskripsi. Cocokkan dengan judul dan respons terakhir pada MP4. Jika premis masih tersirat atau judul menjanjikan lebih dari yang dijawab, perbaiki pembuka, judul atau batas akhir yang menyebabkan selisih, lalu ulangi pemeriksaan pada encode baru jika videonya berubah.

## Evaluasi TikTok setelah tayang

- Jika akses Studio tersedia, cocokkan view dan sumber trafik For You **per postingan**, retensi pada detik 1–2, rata-rata waktu tonton terhadap durasi, persentase tonton penuh, serta share per view. Cek juga pemberitahuan kelayakan For You. Bedakan angka akun dari angka video. Jika Studio menyembunyikan sumber trafik karena view rendah, catat sebagai data belum tersedia. Sampel 0–1 view belum cukup untuk menilai hook.
- Bandingkan beberapa klip pada usia tayang yang sama, misalnya 24 atau 48 jam, dengan topik dan durasi yang sebanding. Gunakan klip kuat dari kanal sendiri sebagai acuan. Untuk gelombang berikutnya, uji satu perubahan utama pada beberapa momen berbeda dari satu rumpun, misalnya pembuka yang menyebut konflik lengkap sejak awal. Catat premis, bentuk pembuka, payoff dan hasilnya di catatan proyek yang sudah ada.
- Jika penonton berhenti di 0:01–0:02 dan frame awal belum memberi konteks, perbaiki kejernihan pembuka pada klip berikutnya. Jika retensi turun sebelum jawaban, periksa jarak menuju jawabannya dan pangkas selingan. Pilih premis konkret yang memberi alasan untuk dibagikan, seperti biaya dan waktu balik modal, lalu tampilkan visual yang membuat detail itu mudah dipahami. Perlakukan pola sebagai hipotesis produksi. TikTok menimbang interaksi seperti waktu tonton, tonton penuh, skip dan share dalam [rekomendasi For You](https://support.tiktok.com/en/using-tiktok/exploring-videos/how-tiktok-recommends-content).

## Sebelum mengedit

Catat per klip bagian dialog, sumber gambar, aksi yang terlihat, keadaan akhir dan alasan kembali ke wajah. Buka kelima rencana berdampingan bila diminta lima klip. Coba tukar aset antarklip. Jika adegan tetap masuk akal setelah objek diganti, desain terlalu umum. Ubah komposisi, sudut pandang, aksi atau tempo. Pertahankan identitas kanal melalui tipografi, warna aksen dan watermark.

## Kamera

- Bedakan cut sumber (cuts) dari perpindahan framing (speakerCuts). Saat dua pusat wajah berjarak minimal 85% lebar crop dan pembicara baru terkonfirmasi, tracker memotong langsung pada awal giliran. Hindari pan melewati meja. Gunakan frame yang tepat dari speakerSwitches, periksa 0,5 detik sebelum dan sesudah dengan suara. Kalau tawa atau interupsi memicu perpindahan keliru, tetapkan interval camera beralasan di plan, lalu render ulang. Periksa juga sasaran akhir pada camera.json karena override dapat mengubah hasil tracker.
- Pakai hasil analisis dari edit dan pengaturan stride yang sama. Untuk mencocokkan V2, gunakan --stride 3. Perubahan waktu edit, audio, atau langkah deteksi dapat menggeser hasil.

1. Susun timeline final dengan audio sinkron sebelum tracking. Jalankan smart-crop pada potongan ini. Pakai MP4 hasilnya sebagai footage. Untuk komposisi yang membutuhkan piksel sumber, ekspor lintasan mesin utama dengan perintah berikut.

   ```bash
   python scripts/media_prep.py smart-crop edit.mp4 unused.mp4 --dry-run --track-json track.json
   ```

2. Pada jalur kedua, compositor wajib membaca centerX per frame, dalam piksel horizontal sumber. Cocokkan fps, jumlah frame, dimensi dan urutan edit. Pastikan activeSpeakerEnabled untuk diskusi. Hitung kiri crop dari centerX dikurangi separuh cropWidth, batasi ke frame dan pertahankan presisi subpiksel. Ulangi analisis setelah edit waktu. Dilarang mengganti tracker dengan klasifikasi thumbnail atau posisi tengah tetap untuk semua shot.
3. Periksa bibir dan audio sebelum, saat dan setelah setiap perpindahan. Tawa singkat dan pendengar tidak perlu mengalihkan kamera. Patung, poster, arsip dan kerumunan sering terbaca sebagai wajah. Tandai interval ilustrasi dan kunci pada objek yang diceritakan. Catat koreksi per shot dengan alasan. Jangan menghaluskan melintasi cut.
4. Pertahankan ukuran kepala dan eye line antarkamera. Jika wide membuat pembicara kecil di bawah atau wajah terpotong, atur juga posisi vertikal atau gunakan cutaway relevan. Jangan tiba-tiba beralih ke inset dengan bidang blur. Jika ada zoom, lihat awal, tengah dan akhir untuk memastikan perubahan skala betul terjadi, sasaran tetap nyaman dan gerak berhenti halus.
5. Tonton ulang shot panel pada ukuran layar ponsel. Jika wajah mengecil selama satu giliran panjang, kunci crop penuh pada pembicara. Gunakan dua panel saat reaksi lawan bicara diperlukan dan sisakan ruang untuk gestur. Pakai shot semua orang hanya selama konteks atau lelucon membutuhkan ruangnya. Pertahankan framing selama satu giliran. Ganti sasaran saat dialog berpindah atau sumber memang berganti shot. Laporan kamera tanpa peringatan tetap bisa melewatkan wajah yang terlalu kecil atau sasaran yang keliru.

## Dialog dan subtitle

- Tinjau animasi masuk pada frasa sesudah jeda, sambungan cepat dan jawaban pendek. Pertahankan keterbacaan ketika frasa bersambung. Waktu kata mengendalikan aksen, tempo frasa mengendalikan jarak dan durasi masuk. Amati apakah ada kilatan, teks bergeser setelah masuk, atau aksen mendahului ucapan.

- Pada jalur ASS, gunakan scripts/transcribe.py --ass lalu scripts/media_prep.py burn-ass. File statis DM-Sans-550.ttf di public/fonts/dm-sans menjaga bobot 550 pada libass. Periksa fontselect DMSans550-Regular di log. Saat memberikan --fonts-dir sendiri, sertakan file tersebut.
- Cek frasa di bawah 450 ms. Gabungkan potongan pendek yang masih satu giliran jika jeda maksimal 250 ms, lalu pastikan tidak lebih dari dua baris dan kata tidak muncul terlalu dini. Koreksi dari audio asli. Jangan memaksa gabungan melewati pergantian pembicara.
- Baca teks dari hasil akhir pada awal, penjelasan inti dan penutup. Cocokkan angka, negasi, nama dan istilah campuran bahasa dengan audio dan konteks. Periksa khusus sisa dari penyuntingan otomatis seperti kata tunggal yang menggantung, duplikasi di sambungan koreksi, atau “I.” di ujung klip. Jika memperbaiki satu bagian, ganti rentang lama dan pasang ulang waktu kata. Tonton frasa sebelum dan sesudahnya.
- Untuk --diarize, cek akses model pyannote dan sesi hf auth login atau HF_TOKEN tanpa mencetak token. Jika akses tidak ada, laporkan batas ini. Tracking wajah tidak membuktikan identitas suara.

## Pemeriksaan teknis

- **Pre-render batch gate (Remotion):** jalankan `python scripts/style_router.py --audit-tsx <Batch.tsx> --history <2-batch-terakhir>` dan pastikan **`ok: true` (`exit 0`)** sebelum bundle/render. Perbaiki semua `low-style-diversity`, `duplicate-chyron-headline`, `single-style-dominance`, `asset-dup`, `onlight-whip-flash`, `raw-static-overlay`, `stagnant-collage-hold`, `hidesubs-abuse`, `chatbanter-hides-speech`, `sfx-spam`, `metaphor-spam`, `cross-batch-metaphor-spam`, `market-wave-direction-mismatch`, `palette-monotony`, dan `speaker-tone-mismatch`. Cek juga peringatan `missing-topic-opener` agar setiap awal klip (`0–3.1s`) memakai **`BreakingChyron`** gaya dr. Tirta (`hideSubs: true`, warna `accent` adaptif, `kicker` + `headline` topik unik yang langsung jelas).
- **Golden Safe Zone 9:16 Simetris (`SAFE_9_16`):** cek semua teks, angka, grafik, `BreakingChyron`, kartu, dan callout **simetris rata tengah (`cx = 540`)** di dalam **`left: 88, right: 88` (`width: 904px`)** dan **`y: 236..1405` (`top: 236, bottom: 515` / overlay `550`)** — penuh secara vertikal (tidak mengecil menggantung di kiri atas), bebas watermark, bar atas, dan caption `y=1425`.
- **Anti-Slop Taste Check pada still audit:** tolak frame dengan `>40%` ruang hitam kosong hanya diisi satu vektor kecil, kartu SaaS dark-grid repetitif, grafik/segitiga menabrak wajah atau mic pembicara, pemakaian `VisualMetaphors` legacy (warning `deprecated-metaphor`, prefer `EditorialDataKit` `32–39`), `MarketWave` hijau rally pada dialog risiko/turun/jebol, batch 1 palet monoton, atau `DoodleBoilOverlay` di klip serius. Bila tidak ada grafis yang layak, pakai wajah bersih + `LiquidGlass`/`DepthWashQuote`/`CinemaVerdictOverlay`/`BreakingChyron`.
- **Audit tepi transisi & scan `1 fps`:** contact sheet pra-audit dan final **wajib menyertakan semua `transitionCheckpoints`** (`in`, akhir `whip-in`, awal `whip-out`, `out - 0.03s`) — bukan hanya frame tengah — untuk menangkap flash teks gelap `onLight` di atas video gelap, banner hard-pop, dan kotak statis `>2.5s`. Lakukan scan **`1 fps`** untuk klip yang memiliki teks/sensor bawaan sumber dan catat di laporan QA bila sensor berasal dari video asli.
- **Anti-daur ulang & `hideSubs`:** pastikan tidak ada foto/prop subjek identik muncul di `>=2` klip dalam batch yang sama, dan `ChatBanter` atau punchline dialog tidak menyembunyikan subtitle hidup `>4s`.
- Untuk audit lintas tema, ambil daftar terbaru dari OverlayBeat.type di src/types.ts dan TALKING_HEAD_THEMES di src/themes.ts. Cocokkan dengan tipe unik di data uji. Isi parameter yang dibutuhkan setiap adegan, termasuk sumber media dan cueSec. Uji awal, aksi, dan akhir. Bandingkan kontras pada latar terang dan gelap. Gambar statis hanya membuktikan frame yang diambil. Katalog lama bisa melewatkan tipe baru.
- Untuk kronologi nyata, timeline-journey memakai garis dan titik tanpa kotak. Periksa label serta detail pada pandan-tenang dan cartoon-pop. Jangan jadikan linimasa pola wajib tiap klip.

- Sebelum bundle Remotion, jalankan python scripts/generate_sfx.py. Periksa audio di MP4 karena gambar diam bisa lolos saat WAV belum tersedia.
- Periksa jumlah frame terdekode, durasi audio dan video. Untuk RIFE, --realtime mempertahankan durasi, --factor 2 menggandakannya. Uji input satu detik pada 60 fps harus menghasilkan 60 atau 120 frame sesuai mode. Matte menggunakan batas akhir eksklusif.
- Bedakan sampel frame, video yang selesai di-encode, hasil yang didekode, dan peninjauan manusia dengan suara. Laporkan hanya yang diuji.

## Pemenggalan dialog

- Dengarkan sumber. Bentuk frasa bermakna sebelum mengatur panjang. Pertahankan nama, angka dan satuan, negasi, serta keterangan seperti “katanya”. Contoh kelompok yang harus utuh adalah “Qin Shi Huang”, “56 km²” dan “Sadako Sasaki”. Koreksi salah dengar tanpa mengganti maksud atau menambah kepastian.
- Simpan waktu kata setelah trim. Sesuaikan ulang kata yang diedit dan periksa saat dua orang berbicara bergantian. Gunakan aksen pada kata bermakna sesuai waktu pengucapan. Hindari mewarnai seluruh baris terakhir, melompatkan teks tiap kata atau memecah satuan menjadi layar terpisah.
- Cek juga kata terakhir yang benar-benar terdengar pada MP4. Bandingkan dengan percakapan sumber sebelum dan sesudah batas. Beri ruang untuk jawaban terakhir, akibat atau tawa penutup apabila dibutuhkan. Jika batas telah tuntas dan revisi hanya menyentuh gambar atau teks, gunakan ulang batas frame dan audio itu. Verifikasi lagi setelah encode.
- Cek tulisan sumber pada seluruh B-roll termasuk bagian bawah. Bila bertumpuk, pilih crop lain atau shot pengganti. Periksa kontras pada latar terang dan gelap serta posisi watermark pada tampilan ponsel.

## Aksi dan verifikasi akhir

- Untuk peristiwa fisik, tunjukkan sebab, kontak dan akibat pada objek yang sama. Misalnya lipatan kertas mengikuti garis engsel sebelum sayap terbuka. Untuk arsip, utamakan detail asli dan anotasi yang mengikuti objek. Jangan membuat dokumen kesaksian palsu. Pertahankan konteks legenda dalam narasi.
- Uji gerak di sekitar kontak secara berurutan. Pada contoh tendangan, titik gantung tetap, kaki menyentuh sasaran, lalu samsak merespons dan mengayun ketika kaki ditarik. Beri gerak persiapan dan pemulihan antaraksi. Cocokkan jumlah atau nilai yang terlihat dengan ucapan, termasuk saat tumpukan menutupi sebagian detail. Jika reaksi orang menyelesaikan lelucon, akhiri sisipan sebelum reaksi. Pertahankan sisipan bawaan yang tepat dan pastikan crop memperlihatkan anggota tubuh atau properti yang menjelaskan aksinya.
- Periksa awal, tengah dan akhir setiap sisipan. Hapus label otomatis seperti “Ilustrasi / Makam”, “Ilustrasi / Lapisan Dinding” dan “Simulasi Hujan” dari komposisi, lalu render ulang. Jangan menutupi label dengan blur atau memotong frame. Jika pembicara mengucapkan kata tersebut, pertahankan di subtitle.
- Tolak pengulangan latar, partikel, kartu ilustrasi, ikon generik dan urutan sisipan yang identik. Adegan kedua harus memberi informasi baru. Tidak ada kuota cutaway.
- Decode MP4 tiap klip. Tinjau perpindahan kamera dan transisi dalam gerak, dengarkan awal, sambungan dan akhir. Periksa sampel berurutan di sekitar tiap anomali, termasuk frame sebelum dan sesudah. Bandingkan satu batch berdampingan. Catat timestamp, masalah, perubahan dan hasil uji ulang di folder proyek. Jika hanya memeriksa sampel, nyatakan batas pemeriksaan dengan jujur.

## Publikasi

Gunakan satu run baru untuk setiap versi dan satu sumber per run. Simpan preview, pembanding, still, catatan, ranking dan audit di render-work/. Hanya master MP4 batch ini yang boleh berada langsung di direktori run final. V2 membuat payoff.json otomatis. Untuk Remotion, ASS atau renderer khusus buat formulir setelah encode dengan perintah berikut.

```sh
python scripts/publish.py projects/<video-slug>/render-work/final-01 --prepare
```

Tonton tiap master dengan audio pada kecepatan normal. Bandingkan penutup MP4 dengan sumber hingga melewati jawaban dan reaksi. Isi payoff.json per nama klip setelah pemeriksaan. Pertahankan sha256 dan cuts dari renderer. Semua waktu dalam detik.

- sourceOffset adalah posisi awal file input dalam video asli, nol untuk sumber penuh. Untuk beberapa potongan isi cuts sebagai pasangan awal dan akhir relatif ke file input sesuai urutan edit. Gunakan rentang asli juga untuk edit yang sudah dirangkai sebelumnya.
- Isi hook dan payoff dari sumber, sourceHook dan sourcePayoffEnd sebagai waktu absolut pemicu dan akhir respons lengkap. Isi mp4Hook dan mp4PayoffEnd dari hasil encode. Catat kata terakhir atau reaksi yang terlihat dan terdengar di observedEnding. Untuk cerita tanpa pertanyaan gunakan gagasan awal dan kesimpulan. Untuk karya orisinal gunakan timeline narasi.
- Set watchedWithAudio dan resolved ke true hanya setelah benar-benar diperiksa dan tuntas. Jika tak dapat meninjau, laporkan batasnya dan simpan di render-work. Jika jawaban terpotong, revisi dan ulangi di run baru. Jangan menyalin pengesahan versi lama.
- Sesudah semua klip lolos, jalankan perintah berikut. Publikasi memeriksa bukti, waktu, sidik file dan decode, lalu menyimpan versi sebelumnya di run dan mengganti MP4 final. Jangan menyalin manual ke output.

```sh
python scripts/publish.py projects/<video-slug>/render-work/final-01
```
