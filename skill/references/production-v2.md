# Produksi adaptif Nyuwanlex

Saat scout, desain, render dan revisi, ikuti [pemilihan aset dan uji dua versi](asset-review.md) untuk membaca katalog, mencari aset publik, merancang aksi dan memeriksa hasil komposit.

## Kamera di samping layar siaran

V2 mengaktifkan `cleanScreenShare` per klip secara otomatis. Pada video horizontal, pemeriksaan mencari panel kamera kiri atau kanan berisi wajah di samping layar yang memiliki bilah hitam atas dan bawah. Crop mengikuti batas panel setelah gerak kamera dihitung. Renderer menyusun ulang transisi larut pendek dari kedua frame bersih. Shot biasa dan komposisi panel eksplisit tetap memakai jalur sebelumnya. Atur `"cleanScreenShare": false` untuk mempertahankan komposisi layar yang disengaja.

Periksa `screen-share.json` sesudah scout. `panes` berisi rentang frame dan batas piksel sumber, `fades` memasangkan frame bersih awal dan akhir. Periksa kedua sisi MP4, termasuk pergantian jendela, transisi dan posisi kepala. Bila layar tanpa bilah hitam atau panel mengambang tidak terdeteksi, ukur area kamera dan atur `camera` manual. Tampilkan grafik yang perlu dibaca sebagai sisipan khusus.

## Latar motion untuk angka dan dialog

Untuk beat kinetik `world` dan `card`, kolom opsional `"backdrop": "assets/meter.mp4"` memakai video lokal 1080 × 1920, 30 fps, relatif terhadap plan. Siapkan setidaknya `round(end*30) - round(start*30)` frame. Latar bergerak masuk dan keluar bersama tipografi. Audio tetap mengikuti dialog dan mix. Tanpa kolom ini, blur footage tetap tersedia. Pertahankan `behind` pada footage dengan masker subjek.

Pilih mekanisme yang menjelaskan ucapan. Untuk persentase, gerakkan jarum sampai nilai yang disebut. Untuk jumlah penonton, tunjukkan perubahan kepadatan. Pertahankan area baca untuk angka, satuan, wajah, subtitle dan watermark. Cek komposit awal, tengah dan akhir pada ukuran ponsel. Revisi bila angka benar tampak dicoret, satuan terpisah, atau kartu menutup ilustrasi.

## Detail wajah dengan Real-ESRGAN

Untuk render final V2, `aiUpscale` per klip memakai `"auto"` bila tidak diisi. Jika NCNN dan bobot General x4v3 lokal tersedia, proses hanya wajah yang terdeteksi di crop tunggal dengan pembesaran di atas 2×. Panel bertumpuk, preview, inset lebar, sumber di bawah 320 piksel pada sisi pendek, dan frame adegan motion memakai jalur biasa. Gunakan `"off"` untuk HD biasa atau `"on"` untuk meminta kesalahan bila perangkat lunak atau frame yang memenuhi syarat tidak tersedia. `aiGpu` opsional memilih indeks Vulkan sesuai perangkat setempat. Jangan menyalin indeks dari komputer lain.

Pasang NCNN melalui scripts/setup_bins.py. Dengan PyTorch yang mendukung weights_only, unduh [bobot resmi General x4v3](https://github.com/xinntao/Real-ESRGAN/releases/download/v0.2.5.0/realesr-general-x4v3.pth) lalu jalankan `python scripts/convert_general.py path/to/realesr-general-x4v3.pth` sekali. Konverter memeriksa SHA-256 dan menyimpan model di bin/realesrgan/models. Tidak ada unduhan saat render.

Hasil AI dicampur maksimum 48% sebelum subtitle dan watermark. Ini memperkirakan tekstur, bukan bukti detail asli. Periksa mata, rambut, gerak bibir dan kedipan di transisi. Bandingkan dengan versi HD sebelum memilih master. Cek aiDetailFrames di review.json dan ai-frames.json per klip. Proses ini menambah waktu dan ruang kerja disk.

## Podcast empat orang

Hitung seluruh peserta episode, termasuk host dan co-host, meskipun kamera hanya menampilkan dua orang bergantian. Untuk empat peserta, wajib tulis `"speakerCount": 4` di tingkat teratas plan. Renderer V2 menonaktifkan panel otomatis dan panel bertumpuk dari plan lama. Gunakan satu wajah penuh per layar. Ikuti pembicara aktif dan potong ke reaksi tunggal saat relevan. Periksa ulang pergantian kamera, gestur, timecode, subtitle sumber dan akhir respons. Koreksi `camera` per shot jika tracking meleset.

## Detail gambar podcast

Gunakan media_prep.py download dengan batas default 2160p. Cek resolusi asli dengan ffprobe. Pertahankan tinggi sumber semaksimal mungkin dan hindari encode perantara tambahan. Pertahankan framing full-bleed `1080×1920` (jangan otomatis beralih ke `inset_crop` dengan bar blur atas-bawah sesuai [clip-review.md](clip-review.md#kamera)). Jaga wajah, teks bawaan, dan ruang subtitle. Hindari zoom tambahan jika detail wajah mulai pecah.

Renderer memakai interpolasi bikubik dan penajaman ringan pada footage yang diperbesar lebih dari 1,25× sebelum grafis. Master memakai x264 CRF 16 atau NVENC CQ 19 (preview 18 / 21). Bandingkan mata, rambut dan tepi kacamata pada skala asli serta saat bergerak. Periksa halo dan noise. Bitrate mengikuti isi gambar.

Untuk podcast, ikuti [alur produksi dan pemeriksaan batch](podcast-workflow.md) sebelum menerapkan teknik di sini.

Jalankan dari root repo. Ini renderer untuk keputusan edit yang sudah disetujui. Tahap pemilihan topik, persetujuan momen, rencana gerak, penawaran watermark dan paket upload tetap mengikuti SKILL.md. Jangan menyimpan logo, handle atau media pribadi di Git. Jangan memakai file proyek pengguna lain sebagai dependensi.

## Default adaptif

### Analisis tangan dan kritik visual

Mesin membandingkan dua posisi subtitle terhadap lintasan tangan lalu mengunci posisi terpilih selama frasa utuh. Periksa `raisedCaptionRows` di combination.json, terutama saat pindah ke cutaway. Panel terpisah mempertahankan posisi khusus. Jika kedua posisi sempit, sesuaikan crop atau pemenggalan subtitle dan periksa lagi.

1. Buat plan dasar berisi watermark, nama, sumber, potongan, kamera, panel dan caption bertiming. Dari root jalankan `python scripts/production_v2.py plan.json projects/slug/render-work/scout1 --scout`. Gunakan folder baru tiap percobaan. Tahap ini tidak memerlukan adegan atau story. Instal requirements-v2.txt pada lingkungan baru. Model MediaPipe diunduh dengan verifikasi SHA-256 sekali, tanpa mengirim footage.
2. Baca `<nama>/gestures.json` dan lihat `hands.jpg` jika tersedia. Lingkaran menandai pangkal telunjuk pada crop. Mesin mengambil sampel tiap enam frame. Tinjau juga bagian yang luput, gerakan cepat dan tangan di panel secara manual. Jangan menafsirkan semua gerakan sebagai demonstrasi. Periksa kata, kontak dan hasilnya bersama. Ulangi scout saat kamera berubah.
3. Jika aksi diperagakan, pertahankan tangan di layar saat kontak. Pilih surround dengan `"gesture":"auto"` agar gerak terukur mengatur cahaya dan ilustrasi. Untuk benda di luar katalog, agen menggambar PNG RGBA asli dengan detail material, sisi terang dan bayangan pada latar transparan. Gunakan mode object dengan nama file relatif terhadap plan, pusat putar di tengah aset, sudut `turn` dalam derajat. Contoh struktur untuk pemutar volume

```json
{"kind":"surround","mode":"object","prop":"volume.png","turn":64,"gesture":"auto","behind":true,"anchor":"putar","start":2.1,"end":4.2,"reason":"Skala kenop bergerak mengikuti demonstrasi jari."}
```

   Gunakan satu shot minimal 1,2 detik. Bandingkan dua tangan jika sama-sama terlihat. Auto memilih lintasan terpanjang menurut jarak perpindahan di dalam beat. Untuk kontak yang lebih tepat ganti auto dengan pengukuran manual di bawah. Untuk gerak kompleks buat mekanisme tersendiri. Jangan mengulang benda berputar di semua topik.
4. Tunjukkan akibat lewat cutaway orisinal jika memerlukan detail penuh. Selaraskan arah, warna dan keadaan benda pada sambungan. Kembalikan reaksi tanpa menutupi ekspresi. Kaitkan tiap keputusan dengan quote dan indeks di story. Pemeriksaan master mengulang deteksi dan menulis combination.json. Jika sebuah usulan keliru, dokumentasikan bukti dengan `direction.gestureReview` berupa daftar objek `{"at":2.1,"reason":"Tangan lain melintas di depan kamera dan menutup titik kontak."}`. Jelaskan juga jika insert mengganggu cerita. Hormati quiet yang disengaja. Hindari alasan generik untuk melewati pemeriksaan.
5. Buka composite.jpg dan MP4 bersuara. Periksa saat tangan diam, bergerak dan berhenti. Cocokkan gerak objek dengan jari, periksa apakah siluet terbaca, apakah cahaya bocor ke wajah dan apakah sambungan ke adegan penuh menjelaskan akibat. Periksa `matteReview.visibility`, `combination`, `motionReview`, pending.json dan revision-required.json. Jika salah, revisi sendiri, ulangi render dan periksa ulang. Pemeriksaan piksel hanya mengukur keterlihatan dan perlindungan subjek, keputusan artistik tetap milik agen.

Ikuti [peta dialog ke adegan](podcast-workflow.md#peta-dialog-ke-adegan) termasuk jika menjalankan plan lama. Mode preview tetap tersedia untuk menguji alternatif.

## Cocokkan teks dengan suara

Mesin mendengarkan ulang audio hasil edit lalu membandingkannya dengan setiap baris subtitle. Hasilnya ada di `caption-check.json`. Scout dan preview hanya melapor, sedangkan render final berhenti sampai semua temuan dibereskan.

1. Transkripsikan dengan `--lang auto`, nilai bawaan transcribe.py. Memaksa `--lang id` pada tamu berbahasa Inggris menghasilkan kalimat Indonesia karangan dengan waktu yang meleset.
2. Untuk ucapan berbahasa Indonesia, tulis kata yang diucapkan. Jangan meringkas, memperhalus, atau mengganti istilah, kecuali [sensor kata kasar](#sensor-kata-kasar). Yang boleh dikoreksi hanya salah dengar, ejaan dan tanda baca. Istilah Inggris di tengah kalimat Indonesia dibiarkan apa adanya.
3. Untuk ucapan berbahasa asing, tulis terjemahan Indonesia dan simpan kalimat aslinya di `spoken`, misalnya `{"text":"Nggak ada yang pribadi.","spoken":"I mean, nothing personal.","times":[46.4,46.7,46.9,47.1],"end":47.3}`. Mesin mencocokkan `spoken` dengan suara, sedangkan agen memastikan artinya sama. Satu baris terjemahan mewakili satu ucapan pada saat yang sama. Jangan memindahkan jawaban atau payoff ke baris sebelumnya, menambah isi, atau membuang bagian yang mengubah arti. Isi `spoken` dari hasil transkripsi, bukan dari tebakan. Motion kinetik pada baris ini memakai kata terjemahan yang artinya memang sedang diucapkan.
4. Jangan mengetik waktu kata dari perkiraan. Ambil dari words, lalu jalankan `python scripts/caption_check.py projects/slug/render-work/scout1/nama --fix projects/slug/captions-fixed.json`. Alat ini menggeser baris yang melenceng lebih dari 0,3 detik tanpa mengubah teks. Untuk baris terjemahan, awal dan akhir baris mengikuti kalimat asli. Pakai file hasilnya di field captions, lalu susun motion.
5. Baca setiap temuan. `different words` berarti kata berbeda, `nobody speaks` berarti teks muncul saat hening, dan `spoken but not captioned` berarti ucapan tanpa subtitle. Mesin juga bisa salah dengar, terutama nama orang, tawa, dan suara bertumpuk. Dengarkan bagian itu sebelum memutuskan. Temuan `unsure` tidak menghentikan render.
6. Jika subtitle memang sudah benar, tulis alasannya pada klip: `"captionReview":[{"at":12.4,"reason":"Nama Manny Pacquiao, sudah didengar"}]`. Jangan memakainya untuk melewati terjemahan tanpa `spoken` atau waktu yang meleset.

Untuk Remotion jalankan `python scripts/caption_check.py final.mp4 projects/slug/project.json`. Pakai `listenModel` pada klip atau `--model` untuk model yang lebih teliti jika sudah tersedia.

## Sensor kata kasar

Kata kasar selalu disensor di subtitle dan suara tanpa menunggu permintaan. Daftarnya ada di `ROOTS` pada `scripts/censor.py`. Kata yang masih ringan seperti anjay dibiarkan.

1. Setelah waktu kata cocok dengan suara dan sebelum bundle atau render, jalankan `python scripts/censor.py <captions.json atau plan.json>`. Subtitle menjadi g\*blok atau anj\*ng, sedangkan kalimat asli tersimpan di `spoken`. Jalankan lagi setiap kali subtitle dibuat ulang.
2. Tulis kata yang sama dengan bintang di judul, kartu motion, `punch` kinetik, judul unggahan dan hashtag. Alat ini hanya mengubah baris subtitle.
3. Sesudah loudnorm dan caption_check, jalankan `python scripts/censor.py <captions.json> --clip <nama> --audio masuk.mp4 keluar.mp4`. Untuk V2 pakai `captions.json` dari folder kerja klip tanpa `--clip`. Gambar tidak di-encode ulang. Taruh hasilnya di folder run baru bersama klip lain dan salinan `review.json` bila ada, lalu lanjutkan ke publish.py --prepare.
4. Transkripsikan ulang beberapa detik di sekitar setiap bunyi sensor. Jika kata kasarnya masih terbaca, betulkan waktu kata itu di captions.json lalu ulangi. Transkripsi bisa salah saat orang tertawa, jadi sebutkan titik yang perlu didengar pengguna.
5. Pakai `--keep anjing` di kedua langkah bila katanya bermakna biasa, misalnya cerita tentang hewan peliharaan. Tambahkan kata kasar baru ke `ROOTS` hanya bila tidak punya arti lain.

## Sensor rokok

Rokok, vape dan batang yang masih menyala selalu disensor tanpa menunggu permintaan. Yang ditutup hanya batangnya: gambarnya ditambal dengan warna di sekitarnya sehingga rokoknya seperti tidak pernah ada. Tangan dan wajah harus tetap tajam. Jangan memburamkan seluruh tangan, karena gumpalan blur yang ikut bergerak lebih mengganggu daripada rokoknya. Kerjakan pada video 9:16 sebelum membuat lapisan orang, still atau render, supaya semua turunannya ikut bersih.

1. `python scripts/clip_kit.py smoke <id>` melacak setiap tangan dan membuat `render-work/hands-<klip>.jpg` (lanjutannya `-2.jpg` dan seterusnya). Satu baris berisi satu tangan. Kotak hijau menunjukkan rokok yang ditemukan, dan `?` menandai tangan yang punya kotak.
2. Pilih tangan yang kotaknya tepat di rokok, misalnya `"smoke": {"hands": [4, 11]}` di `clips.json`. Abaikan tangan yang kotaknya jatuh di kuku, kertas atau kemasan. Klip tanpa rokok ditulis `"smoke": {}`.
3. Untuk rokok yang terlihat tanpa kotak, termasuk di bibir dan di asbak, buat penanda. Jalankan `python scripts/smoke_censor.py look <klip-9:16.mp4> <klip>-hands.json lihat.jpg --at 26.3 38.4,130,1690`, lalu baca kedua ujung batang dari garis angkanya. Detik saja menampilkan semua tangan saat itu, sedangkan `detik,x,y` menampilkan titik tanpa tangan seperti asbak. Kedua berkas ada di `render-work/cut/`. Pakai `<klip>-916-smoke.mp4` bila sudah ada, karena itu gambar aslinya.
4. Tulis `"marks": [[detik, x1, y1, x2, y2], ...]`. Satu penanda diikuti otomatis sepanjang shot kamera itu. Pilih saat batangnya jelas. Tambah penanda kedua hanya bila lacakannya putus, dan beri angka keenam `1` atau `2` bila satu shot punya dua rokok.
5. Jalankan `smoke` lagi, lalu buka `render-work/smoke-<klip>.jpg`. Angka kuning adalah bagian yang sudah ditambal: pastikan tidak ada sisa putih dan tangannya utuh. Angka merah adalah bagian dari shot yang sama yang dibiarkan: pastikan tidak ada rokok di sana, dan beri penanda bila masih terlihat. Gambar asli disimpan, jadi pilihan bisa diubah tanpa memotong ulang.
6. Periksa lagi di MP4 akhir, terutama saat tangan bergerak cepat dan tepat sesudah pergantian kamera. `render` menolak klip yang belum punya keputusan `smoke`.

`"add": [[detik, x, y, radius], ...]` masih tersedia untuk benda yang bukan batang, misalnya bungkus rokok. Ini blur bulat, jadi pakai radius sekecil mungkin dan jangan sampai mengenai wajah.

Saat memilih momen, utamakan bagian yang rokoknya jarang terlihat. Untuk plan V2, jalankan `python scripts/smoke_censor.py` langsung pada klip sumber 9:16.

## Gerak di sekitar pembicara

### Aksen on-footage ciri khas Nyuwanlex (`kind: "onfootage"`)

Mesin inti **Kinetic Typography** asli Nyuwanlex (`scripts/on_footage.py`) memadukan **mask-reveal per kata dari baseline tak terlihat**, **motion blur shutter 180° searah kecepatan** (0 px saat berhenti), **living hold drift** (nafas halus selama ditahan, tidak membeku), **optical grain match**, dan **pergeseran sub-piksel float** via `cv.warpAffine` (nol card rounded, nol glow neon/HUD berlian). Tambahkan `"replaceCaption": true` pada beat bila tipografi kinetik menggantikan subtitle bawah, dan `"wordTimes"` (detik relatif awal beat) untuk sinkron per kata. Aksen sobekan kertas + selotip + stiker **MIT Microsoft FluentUI Emoji 3D** (`~/.nyuwanlex-assets/fluent3d/`, fallback vektor offline) tetap tersedia sebagai `"variant"` opsional (`motion_review.py` memperingatkan bila `> 1` beat dalam satu klip memakai `variant: "paper"` atau `lapis-judul` monoton). Tipografi OFL lokal: **Bricolage Grotesque**, **Instrument Serif Italic**, **DM Sans** (subtitle dialog tetap **DM Sans 550**). Lima mood fisika (`"bara"`, `"kertas"`, `"bahari"`, `"kunyit"`, `"pandan"`):

- **`lapis-judul`** (`behind: true`, alias `behind-stack`): default **`bare`** (tipografi kinetik bersih langsung di belakang kepala). Opsi `variant`: **`"stabilo"`** (kuas stabilo hanya di kata punch), **`"poster"`** (A24 + garis apit eyebrow), **`"paper"`** (kertas sobek opsional + `paperclip` 3D).
- **`busur-kompas`** (alias `halo-arc`): default **`steps`** (angka serif kinetik `01/02/03` + garis progres + hitung naik). Opsi `variant`: **`"stickers"`** (stiker 3D melayang + tag kuas), **`"paper"`** (2–3 sobekan kertas + selotip + kurva tinta).
- **`tanda-tunjuk`** (alias `callout-leader`): default **`arrow`** (teks kinetik + garis bawah + panah lengkung ke bahu luar). Opsi `variant`: **`"paper"`** (catatan sobek dipaku `round_pushpin` 3D).
- **`strip-suara`** (alias `hud-pill`): default **`editorial`** (angka serif `01/02/03` kinetik + kuas stabilo hanya di baris aktif + *rolling count-up*). Opsi `variant`: **`"bar"`** (garis vertikal Swiss Bloomberg), **`"paper"`** (notepad sobek). Default `y: 772` aman dari boom mic.
- **`susun-tipografi`** (alias `type-cluster`): default **`brush`** (lead italic kinetik + punch di atas kuas stabilo serat basah). Opsi `variant`: **`"minimal"`** (kontras skala polos + garis), **`"paper"`** (memo sobek + `megaphone` 3D).
- **`bilah-rana`** (alias `wipe-bar`): default **`wipe`** (sapuan tinta diagonal dengan motion blur horizontal + label kinetik). Opsi `variant`: **`"paper"`** (tepi sobekan kertas krem + label sobek + stiker 3D).

### 10 Koreografi Kinetic Camera Rig (`rigStyle` via `scripts/kinetic_rig.py`)

Tambahkan `"rigStyle"` pada beat `kind: "onfootage"` untuk menjalankan panggung kamera 2.5D berbasis sprite premultiplied + OpenCV ROI affine (cepat di CPU, tanpa browser). Gunakan `"rigStyle": "auto"` agar mesin memilih deterministik dari konteks kalimat & tempo ucapan (atau pilih eksplisit; `"stage": "world"` mengaktifkan latar rack-focus blur 1/8× cepat, `"stage": "overlay"` tetap di atas pembicara):

- **`hentak-panggung`**: whip-pan + tilt `±3°` + slam `2.3×` + shake + coretan strike (bantahan keras, opini panas).
- **`geser-rel`**: pan horizontal mulus di atas garis datum tipis (kronologi, proses, perbandingan).
- **`fokus-lensa`**: slow-burn `1.04×` + *tracking-out* halus tanpa shake (refleksi, nasihat, emosional).
- **`susun-arsip`**: grid ortogonal Swiss + indeks mono `01/02/03` + *word-push* (riset, data, hitungan uang).
- **`sorot-pukul`**: hard-snap `2–3 frame` satu kata fokus di tengah (hook 3 detik, punchline ngebut).
- **`belah-bidang`**: *split-mask slicing* dua belahan menggeser berlawanan lalu mengunci/retak (konflik, rahasia, kontradiksi).
- **`terowong-kata`**: *depth-zoom tunnel* kata terbang dari titik hilang (tekanan beruntun, klimaks).
- **`papan-balik`**: *split-flap* acak huruf/angka mengunci tepat di nilai akhir (statistik, tahun, harga, persen).
- **`lintas-sorot`**: kalimat 2–3 baris naik pelan, kata aktif menyala bar aksen (kutipan panjang penting).
- **`kolase-tangan`**: otomatis dialihkan ke `on_footage.py` `paper`/`stickers` (arsip/bukti, maks `1×/klip`).

*Aturan sutradara:* mesin otomatis mengunci timestamp kata ke `captions.json`, membunyikan SFX tepat pada *impact hit*, menyembunyikan subtitle duplikat, memberi *ambient light wrap* + *DOF softness* + bayangan tepi kepala pada `behind: true`, serta menggeser overlay ke *lead room* (sisi ruang kosong lawan posisi pembicara). `motion_review.py` memberi peringatan bila 1 klip mencampur `> 2` keluarga `rigStyle` agar identitas visual tetap kohesif.

**Tanpa card/kotak:** jangan membungkus teks, label, atau status dengan kotak/panel/kapsul rounded rectangle pada overlay on-footage. Gunakan ruang negatif, shadow cetak halus, garis ganda, node berlian, dan mask kedalaman agar footage tetap bersih.

### Profil gaya channel (`styleProfile`)

Untuk menjaga **1 identitas visual seragam di seluruh episode**, tulis `"styleProfile"` di root `plan.json` — berupa nama preset asli Nyuwanlex atau objek kustom (`accent`, `mood`, `shadow`, `vignette`, `dimOnBehind`, `zoomPulse`, `autoSfx`):

- **`"senja-bara"`** (default, mood `bara`): terracotta bara `#E85A34`, shadow `#140b09`, kurva stempel tegas.
- **`"arsip-kertas"`** (mood `kertas`): okre tinta hangat `#C97A2B`, shadow `#16110c`, kurva luncuran editorial halus.
- **`"bahari-malam"`** (mood `bahari`): teal zamrud redup `#48A9A6`, shadow `#081115`, kurva gelombang tenang.
- **`"kunyit-hangat"`** (mood `kunyit`): emas kunyit `#E2AF34`, shadow `#120f09`, kurva *back-out* hangat.
- **`"pandan-tenang"`** (mood `pandan`): hijau pandan redup `#5FA882`, shadow `#0a130f`, kurva pegas lembut.

- Default mengisi `accent`, `mood`, `art.shadow`, `art.vignette`, `dimOnBehind`, `zoomPulse`, dan **auto-SFX** (`whoosh`, `sub`, `click`, `air` ke `foley.wav`).
- Pilihan eksplisit di klip atau beat (`accent`, `mood`, `sfx: false`) selalu menang atas profil. Set `"autoSfx": false` bila pengguna meminta audio asli tanpa efek suara.

### Cutaway 2.5D langsung di plan (`effect: "plate"`)

Daripada menjalankan CLI `plate_motion.py` secara terpisah, cantumkan `"effect": "plate"` langsung di `clip.scenes`. `production_v2.py` merender ulang otomatis dengan durasi frame presisi, mewarisi `accent` dari `styleProfile`, tanpa fade-to-black (`fade=False`) agar `join` (`blur`/`mist`/`develop`/`cut`) langsung menyatu dengan footage, plus auto-SFX `whoosh` (dan `sub` pada `impact-beats`):

```json
{"effect":"plate","src":"assets/court.jpg","preset":"spotlight","start":12.0,"end":16.2,"caption":"SEWA 5 TAHUN","reason":"Memperlihatkan lapangan yang dibahas pembicara."}
```

Opsional: `"after"` (pelat kondisi kedua untuk `beam-reveal`/`spotlight`), `"beats": [0.8, 1.9]`, `"surge": true`, `"seed": 42`, `"sfx": false`, `"join": "blur"`. Untuk BGM opsional di `clip.mix`, tambahkan `"duck": true` (contoh `{"src":"music.mp3","gain":0.14,"duck":true}`) agar suara musik otomatis merunduk halus lewat FFmpeg `sidechaincompress` saat pembicara berbicara.

### Kombinasi dan revisi

Setiap pembaruan memperluas pilihan agen. Pertahankan kemampuan lama dan uji bersama fitur baru. Nilai tiap ucapan dari tiga kemungkinan sekaligus. Gestur atau tatapan yang bermakna layak tetap terlihat, aksi yang memerlukan ruang bisa memakai adegan penuh, dan reaksi yang sudah kuat perlu jeda bersih. Dalam satu cerita, pindahkan perhatian dari tangan ke benda di cutaway, lalu kembali ke ekspresi saat respons terdengar jika urutan itu mendukung isi. Variasikan urutan antarklip. Jangan memaksakan ketiganya atau otomatis mengarahkan semua dialog ke efek terbaru.

Saat revisi, salin keputusan yang disukai dari plan sebelumnya ke `clip.retainMotion` sebelum mengubah plan. Masukkan parameter penting seperti study, mode, sumber, label atau waktu jika perlu dikunci. Preflight mengecek nilai dan urutan sambil memberi ruang untuk sisipan baru. `preserveScenes` tetap tersedia untuk jumlah scene yang harus persis sama. Contoh dua keputusan terlindungi

```json
{"retainMotion":[{"kind":"surround","mode":"sunrise","anchor":"pagi"},{"effect":"video","study":{"name":"morning"}}]}
```

### Interaksi dengan tangan

1. Agen meninjau crop akhir 1080 × 1920, 30 fps tanpa efek. Jalankan `python scripts/gesture_light.py preview.mp4 5.34 1 tangan.jpg` di folder kerja dengan path skrip yang sesuai. Angka pertama adalah detik awal, kedua jarak frame. Gunakan jarak 1 untuk gerak cepat. Setiap titik kisi berjarak 120 piksel dari pojok kiri atas tiap gambar.
2. Agen pilih sendiri titik jari yang sama saat mulai, bergerak, mencapai puncak dan berhenti. Ukur ulang setelah perubahan framing. Simpan `gesture` pada beat surround sebagai deretan [detik edit, x, y] sebanyak 2–64 titik, berjarak 1–12 frame. Gunakan contoh ini hanya untuk struktur data.

```json
{"kind":"surround","mode":"sunrise","anchor":"pagi","behind":true,"start":3.56,"end":7.39,"gesture":[[5.4,875,1450],[5.5,916,1410],[5.57,914,1215],[5.63,852,1100],[5.8,854,1145]],"reason":"Telapak naik saat membahas cahaya pagi. Matahari bergerak mengikuti kenaikan itu."}
```

3. Pada semua mode surround, kecepatan mengatur pantulan cahaya di sekitar tangan. Pada sunrise, jarak perpindahan menggerakkan matahari dengan jeda 90 ms. Renderer memeriksa kontak dengan mask tubuh. Agen tetap memastikan titik itu benar-benar jari. Jika tertutup, berganti kamera, diam atau tidak terkait ucapan, akhiri interaksi. Jangan meminta pengguna menentukan koordinat.
4. Gambar subjek sesuai cerita. Beri siluet utama, detail material, lapisan dekat dan jauh dengan laju berbeda serta satu sumber cahaya yang konsisten. Contoh sunrise memakai piringan, awan, tiga lapis bukit dan sinar menyebar. Pertahankan daylight untuk versi ringan. Untuk topik lain buat mekanisme sesuai aksi, misalnya gerak tangan membuka lipatan pola. Jangan gunakan matahari sebagai efek serbaguna.
5. Tonton saat kontak dan pelepasan pada kecepatan asli. Periksa tepi jari, rambut, subtitle dan arah cahaya di kedua sisi perpindahan scene. Cek `matteReview` dan `gestureSamples`. Uji ulang setelah revisi.

### Penempatan

Periksa awal, tengah dan ujung shot vertikal setelah tracking. Cari ruang di sisi tatapan dan kontur yang bisa menyembunyikan sebagian gerak. Bandingkan dengan sisipan terpisah. Utamakan shot asli saat ekspresi atau demonstrasi tangan menyampaikan bagian cerita. Gunakan cutaway bila detail perlu satu layar penuh. Sisakan tawa dan jawaban emosional tanpa dekorasi. Periksa `inspectOnSpeaker` pada kandidat preflight dan cari juga peluang di luar pola bahasa. Waktu itu hanya saran untuk diperiksa di footage.

Contoh entri `direction.beats` saat dua keterangan ternyata bertentangan

```json
{"kind":"surround","mode":"split","behind":true,"start":3.05,"end":6.55,"anchor":"beda banget","label":"beda","reason":"Dua jalur memisah dari belakang kepala saat narasumber mengoreksi cerita."}
```

Pasangkan di `direction.story` sesuai indeks aktual

```json
{"beat":0,"quote":"beda banget","choice":"Pisahkan garis sambil menjaga gestur membandingkan.","alternative":"Diagram layar penuh akan menutup gerakan tangannya."}
```

Gunakan `split` untuk perbedaan, `return` untuk perjalanan bolak-balik, `thread` untuk jahitan, `focus` untuk bingkai kamera dan `daylight` untuk kemunculan cahaya pagi. Pilih dari aksi yang terdengar. Jangan menyimpulkan perjalanan pulang hanya karena ada nama kota. Jika mekanismenya berbeda, gambar aksi baru di `scripts/subject_motion.py`, daftarkan di MODES dan uji kompositnya. Hindari mengulang pola dengan ganti warna. Bandingkan `liveReview` di seluruh batch.

Mulai dekat kata pemicu, beri sedikitnya 1,2 detik di satu shot tunggal. Hanya split dan return menerima label opsional satu kata dari anchor hingga 14 karakter. Hilangkan label ketika ruang atas sempit. Mesin mengunci sisi sepanjang shot, meredam gerak kecil dan memakai mask tiap frame. Periksa `matteReview` dan lima fase di `composite.jpg`, lalu tonton kecepatan asli. Periksa rambut, jari, logo, subtitle, titik balik dan tepi layar. Jika mask gagal, pindahkan waktu atau ubah komposisi. Jangan mematikan mask atau memaksa grafis melintasi cut.

Ikuti [desain adaptif](adaptive-design.md) untuk semua batch. Jalankan python scripts/motion_review.py --check dengan path plan sebelum render. Perintah lokal ini hanya membaca data. Kandidat membutuhkan penilaian agen. Renderer juga mencatat motion-review.json setelah pemilihan adegan, termasuk ketika scenes kosong. Effect editorial mendukung ink-trail, wipe, relay dan fork secara native. Nama teknik lain di daftar kandidat adalah arahan kreatif. Gunakan integrasi video atau custom yang sesuai.

Perintah tetap memakai scripts/production_v2.py agar plan lama dapat digunakan. Untuk plan sederhana, gunakan source dan words per klip serta watermark pada level batch. Gunakan `python scripts/demo_adaptive.py projects/demo-auto` lalu `python scripts/production_v2.py projects/demo-auto/adaptive.json projects/demo-auto/render-work/demo-auto` untuk menguji kelima animasi tanpa menentukan nama efek.

- Baca [visual lintas topik](story-visuals.md). Tanpa scenes atau visuals, renderer memilih dari transkrip, aset lokal, aksi prosedural dan gambar Openverse. Untuk topik baru, ikuti [prosedur animasi orisinal](motion-v4.md). Selesaikan semua motion-request.json tanpa meminta arahan pengguna. scenes eksplisit didahulukan. Opsi online false menonaktifkan pencarian. Lima efek khusus olahraga tetap tersedia melalui spinning-kick, ringside, punch-bag, hand-mic dan flag-walk.
- YuNet mengukur posisi wajah pada sumber. Kamera mengunci shot tunggal yang aman dan mengikuti gerak besar dengan penghalusan per shot. Dua wajah terpisah yang bertahan dapat memakai split otomatis. Lihat panels.json dan splitFrames. Gunakan autoSplit false untuk menonaktifkan. Shot dengan override kamera tetap mengikuti plan. Jika audit menemukan wajah dekat tepi di luar insert, split, override dan `direction.quiet`, renderer mencoba sekali dengan `recenter_crop` horizontal **full-bleed `1080×1920`** (tanpa bar blur letterbox). Periksa initialFaceEdges, widerFrames, inspectFaceEdges dan review.jpg.
- Subtitle DM Sans hingga 60 px pada kanvas 1080×1920 mengikuti posisi panel. Frasa cepat dapat digabung tanpa membuang kata atau melewati pergantian speaker yang ditandai. Gunakan autoCaptions false untuk mempertahankan pembagian frasa eksplisit.
- cuts mengacu pada waktu sumber. sourceWords opsional berupa array token sumber atau path JSON dengan key words untuk mendeteksi potongan di tengah kata. words tetap relatif terhadap edit. Durasi audio sumber yang tersedia diperiksa sebelum padding. Audit boundaryReview mencatat frasa awal, akhir dan risiko ujung terlalu rapat. Dengarkan kedua sisi potongan untuk memastikan makna tuntas.
- Agen menulis `"upload":{"title":"Judul","description":"#Tokoh #Acara #Topik #PodcastIndonesia"}` per klip (tambahkan hashtag kanal hanya jika pengguna menyebutkannya; jangan mematenkan nama kanal lain). Render final menyimpan nama-klip.txt di sebelah MP4. Judul layar menggunakan field title tersendiri. Setelah render atau revisi, ikuti [tahap 4.3](../SKILL.md#43-judul-dan-hashtag-siap-salin-di-chat). Tampilkan upload.title dan upload.description langsung di chat dalam satu blok salin per klip, meski TXT sudah dibuat.

## Persiapan

Gunakan Python 3.10+ dalam venv, FFmpeg dengan libx264 dan ffprobe di PATH. Jalur ringan berikut untuk media lokal dengan audio dan transkrip yang sudah tersedia. Untuk pengunduhan dan transkripsi otomatis gunakan instalasi lengkap README.

```bash
python -m pip install -r requirements-v2.txt
python scripts/setup_bins.py --yunet-only
python scripts/demo_v2.py projects/smoke --gpu
python scripts/production_v2.py projects/smoke/plan.json projects/smoke/render-work/smoke
python -m unittest discover -s tests
```

Tanpa OpenGL 3.3 hilangkan --gpu pada pembuat demo. Demo mengganti shader dengan foto. Hanya mercury memerlukan konteks OpenGL. --encoder h264_nvenc pada renderer memilih encoder NVIDIA, terpisah dari shader. Gunakan libx264 bawaan jika NVENC tidak tersedia. Demo membuat lima video uji dengan pola warna dan nada sintetis. Jangan kirim sebagai konten kanal.

## Dari percakapan ke plan

1. Pastikan pilihan watermark sudah jelas. Tawarkan logo sendiri, bantuan membuat logo, teks handle, atau tanpa watermark. Jangan menebak dari nama folder. PNG relatif terhadap plan, misalnya `{"src":"logo.png","opacity":0.35,"position":"top-left"}`, atau `{"text":"@NamaChannel","position":"top-center"}`. Pilihan lain above-caption. Gunakan null hanya untuk keputusan tanpa watermark. Field yang hilang menghentikan render.
2. Susun edit horizontal dengan audio bersih. Gunakan output transcribe.py untuk timeline sesudah trim. Jika memakai cuts, seluruh pasangan waktu mengacu pada source dalam detik. Gabungkan kata hanya dari interval terpilih, kurangi waktu awal tiap interval lalu tambahkan durasi gabungan interval sebelumnya. Untuk menghindari salah hitung, siapkan satu edit terlebih dahulu, transkripsikan edit dan hilangkan cuts. Timeline kamera, subtitle, efek dan audio selalu relatif terhadap awal edit.
3. Tulis plan di projects/<slug>/plan.json. Semua path input relatif terhadap plan. Gunakan 1–5 klip. Beri nama unik berisi huruf ASCII, angka, tanda hubung atau garis bawah. Setiap clip memiliki source lokal dengan audio. Contoh struktur untuk edit lebih dari 8 detik berikut.

```json
{
  "watermark": null,
  "clips": [{
    "name": "01-lipatan",
    "source": "edit.mp4",
    "title": "Dari selembar kertas",
    "words": "words.json",
    "highlight": ["kertas", "bangau"],
    "camera": [
      {"start":0,"end":3,"x":0.43,"y":0.46,"zoom":1,"zoomEnd":1.05,"snap":true,"reason":"Pembicara kiri menjelaskan lipatan"}
    ],
    "scenes": [
      {"start":3,"end":7.5,"effect":"fold","reason":"Kertas terlipat saat narator menyebut origami"}
    ]
  }]
}
```

- words menerima file JSON dari transcribe.py atau daftar objek word, startSec, endSec. Gunakan phrases berupa daftar frasa lengkap yang sudah dikoreksi untuk menggantikan pemenggalan otomatis. Urutkan sesuai ucapan. Mesin mencocokkan kata yang sama dan menginterpolasi bagian yang disunting. Periksa hasilnya pada captions.json terutama nama dan angka. Pakai DM Sans 550 lokal (54 px, opsz 14) untuk semua subtitle. Gunakan kapitalisasi alami dan maksimal dua baris. Biarkan highlight kosong untuk putih hangat polos atau pilih kata kunci untuk aksen kuning lembut yang mulai muncul saat kata diucapkan dan bertahan sampai akhir frasa. Jangan membiarkan dialog tanpa transkrip. Title opsional, tampil selama maksimal 2,35 detik.
- camera adalah koreksi, bukan daftar posisi wajib. Mulai dengan daftar kosong. Tracker membaca sumber per shot, menahan jitter dan menyimpan lintasan asli serta hasil koreksi. Gunakan start inklusif, end eksklusif, urut tanpa tumpang tindih. x dan y adalah pusat crop relatif sumber 0–1. zoom 1–4. Pada zoom 1 footage horizontal biasanya sudah mengisi seluruh tinggi. Tambahkan zoom secukupnya untuk menggeser y. Gunakan xEnd, yEnd, zoomEnd untuk perubahan halus. snap menyelaraskan batas ke cut terdekat dalam dua frame. Jangan mengikuti gerakan kecil atau membuat pan melewati cut.
- panels opsional untuk menyandingkan pembicara dan reaksi dalam rentang yang sudah ditinjau. Tulis misalnya `{"start":3,"end":5,"tiles":[[0.30,0.48,0.60],[0.72,0.49,0.60]],"reason":"Kedua ekspresi penting"}` di array panels per klip. Tiap tile berisi [pusat X, pusat Y, tinggi] relatif sumber. Tile pertama tampil di atas, tile kedua di bawah. Renderer memakai rasio 9:8 per tile dan menjaga crop di dalam sumber. Di luar interval, kamera dan autoSplit bekerja seperti biasa. Periksa wajah, gestur dan subtitle di sekitar sambungan. Jangan jadikan panel pilihan wajib untuk setiap dialog.
- captions opsional untuk memakai ulang baris subtitle yang sudah dikoreksi waktunya. Isi array atau path ke array JSON seperti yang disimpan sebagai captions.json. Setiap baris memuat text, satu onset di times per kata dan end eksklusif, relatif terhadap edit. Contoh `{"text":"Umur 40 tahun.","times":[1.2,1.5,1.8],"end":2.2}`. Pakai field ini tanpa phrases. Renderer menjaga isi dan waktu yang dimasukkan. Sertakan words asli secara terpisah jika diperlukan untuk memilih visual.
- mix opsional berupa daftar `{"src":"kertas.wav","at":3.2,"gain":0.1}` di dalam clip. Gunakan musik berizin dan SFX saat kontak. Audio narasi dipertahankan, mix dinormalisasi dengan target −14 LUFS. Cek bunyi dan kejelasan dialog sendiri.

## Memilih atau membuat visual

Baca creative-direction.md dan natural-motion.md. Gunakan asset_picker.py untuk kandidat yang sesuai konteks, catat asal serta lisensi. Jika tindakan tidak tersedia, buat insert orisinal dengan agent dan renderer yang cocok, lalu ekspor B-roll MP4 30 fps. Gunakan video tanpa caption dan tanpa watermark ganda. Jangan memaksa efek bawaan ke cerita lain. Klip yang kuat dengan wajah saja gunakan `"scenes":[]` untuk menonaktifkan insert.

Setiap scene memiliki start, end, reason dan effect. Urutkan per klip tanpa overlap. Animasi berjalan dari 0 ke 1 sepanjang interval. Untuk foto atau video gunakan from dan to berupa [x,y,zoom] pada aset. Masukkan aset siap pakai, jangan URL. Efek tidak menambahkan label teknis.

| effect | Kapan digunakan | Parameter tambahan |
|---|---|---|
| video | Insert buatan sendiri dari Blender, Remotion atau kamera | src video 30 fps minimal sepanjang interval, mulai frame 0, audio lewat mix |
| photo | Detail arsip asli | src foto, from dan to opsional |
| annotate | Sorot detail yang benar-benar terlihat | ellipse [cx,cy,rx,ry] relatif terhadap hasil 9:16, src foto opsional. Gunakan shot stabil |
| fold | Lipatan bangau dengan bidang kertas berengsel | Tanpa aset. Ini animasi stilisasi, bukan tutorial origami |
| mercury | Aliran logam reflektif dalam ruang batu | Shader GPU mercury.frag, tanpa foto |
| mist | Kabut dan riak di bagian bawah gambar | src gambar atau frame berjalan. Pastikan wajah tidak masuk area riak |
| plaster | Perubahan anyaman menjadi lapisan tanah | Tekstur prosedural atau src foto tekstur dengan region [kiri,atas,kanan,bawah] relatif 0–1. Pilih bidang bersih tanpa teks |
| rain | Hujan dan penggelapan permukaan | src foto atau frame berjalan |

Untuk efek baru yang perlu dipakai berulang kali, tambahkan fungsi di scripts/v2_motion.py, daftarkan pada EFFECTS dan effect(), validasi parameter di events() dan uji awal, aksi dan akhir. Output BGR uint8 1080×1920. Jangan menyimpan nama file proyek, koordinat khusus narasumber atau merek di mesin umum.

Contoh `scripts/demo_reviewed_edit.py` membuat dua insert orisinal 30 fps dari nol. Contoh pertama memisahkan persiapan, kontak dan ayunan samsak. Contoh kedua memperlihatkan dua lembar uang dengan total yang terbaca dan memberi jarak dari subtitle. Pakai default renderer untuk menguji kedua insert bersama panel dan subtitle bertiming tetap.

```bash
python scripts/demo_reviewed_edit.py projects/demo-revisi
python scripts/production_v2.py projects/demo-revisi/plan.json projects/demo-revisi/render-work/demo-revisi
```

## Preview, perbaikan dan delivery

```bash
python scripts/production_v2.py projects/cerita/plan.json projects/cerita/render-work/preview-01 --preview
python scripts/production_v2.py projects/cerita/plan.json projects/cerita/render-work/final-01
python scripts/compare_v2.py projects/cerita/render-work/preview-01 projects/cerita/render-work/final-01 projects/cerita/render-work/perbandingan.mp4
```

Pilih direktori kerja baru untuk setiap render. Setelah MP4 final lolos review, ikuti [publikasi](clip-review.md#publikasi) ke folder sumber yang sama, `output/<video-slug>/`. Semua klip dari tautan itu berbagi folder tersebut. Simpan versi MP4 sebelumnya di `render-work/` saat menerbitkan revisi. Preview 540×960 memakai timing sama dengan final 1080×1920, 30 fps. Perbandingan menempatkan versi awal di kiri dan revisi di kanan menggunakan audio revisi. Gunakan nama klip dan waktu edit yang sama.

Baca review.json dan periksa review.jpg tiap klip. Nomor frame dibagi 30 menghasilkan detik. Lihat video bergerak sebelum dan sesudah titik yang ditandai sesuai clip-review.md.

- speakerCuts mencatat perpindahan langsung antar pembicara dari tracker. Periksa frame sebelum dan sesudahnya di review.jpg serta segmen compare_v2.py. Periksa juga dengan audio pada kecepatan normal.
- inspectCamera menunjukkan perubahan posisi atau zoom besar di luar cut. Bandingkan dengan cuts dan speakerSwitches di track.json dan hasil aktual di camera.json. lockedFrames berisi awal interval yang dikunci otomatis. Perbaiki salah sasaran dengan camera, jangan mematikan tracking.
- inspectSourceText adalah kandidat tulisan dari kontras dan susunan bentuk, bukan OCR. Periksa sumber termasuk teks saat animasi masuk atau keluar. Ubah crop atau ganti insert.
- inspectTransitions menandai perubahan gambar tajam termasuk cut yang disengaja. inspectFastCaptions menandai frasa di bawah 650 ms atau di atas 25 karakter per detik. Perhatikan patahan tepat satu frame.
- reviewPairs menandai dua klip dengan urutan efek sama atau komposisi piksel mirip. Bandingkan cerita dan tempo, revisi jika adegan bisa saling ditukar. Deteksi otomatis tidak memastikan kualitas editorial.
- Render ulang setelah koreksi lalu ulangi audit MP4 akhir. Jangan unggah folder kerja, track, transkrip atau input bersama output publik.

## Studi gerak portabel

Gunakan satu `study` hanya bila aksi benar-benar sesuai. Mesin membuat aset di folder kerja baru dari kode Python bawaan dan font repo. Agen menentukan waktu dari audio. Master lama yang berisi dialog panjang memerlukan peta cerita. Berikut contoh bagian plan untuk dialog 48 detik. Gabungkan dengan source, captions, watermark batch dan direction.art milik shot itu.

```json
{
  "direction": {
    "intent": "Bandingkan waktu menyiapkan alat dengan hasil akhirnya",
    "tone": "tenang",
    "protect": "Tahan reaksi saat durasi dihitung",
    "beats": [],
    "quiet": [[43,48]],
    "story": [
      {"quote":"jam delapan", "scene":0, "choice":"Putar kedua jarum mengikuti jam yang disebut", "alternative":"Tumpukan angka membocorkan durasi"},
      {"quote":"dua jam", "quiet":0, "choice":"Pertahankan jeda setelah hitungan", "alternative":"Hindari mengulang dial saat lawan bicara bereaksi"}
    ]
  },
  "scenes": [
    {"effect":"video","start":12,"end":16,"style":"elapsed-time","reason":"Kedua waktu disebut berurutan","craft":"Jarum jam dan menit bergerak bersama","study":{"name":"dial","start":8,"end":10,"turn":0.25,"settle":0.8}}
  ]
}
```

Di tingkat scene, start/end dalam detik klip. Di dalam dial, start/end berupa jam bulat yang diucapkan pada hari yang sama. turn, settle dan second adalah fraksi durasi adegan. Jangan memasukkan src pada study. Untuk video orisinal lain gunakan src seperti biasa. Gunakan composite bernilai lower bila wajah perlu tetap terlihat di bagian atas, iris bila perlu membuka kembali ke footage. Hindari lower pada shot terbelah. Cek tinggi wajah dan posisi tulisan.

- divergence dengan word singkat dan turn memisahkan dua sinyal. branches memakai origin, left, right dan second untuk hubungan dua arah.
- dial menggerakkan dua jarum. morning memperlihatkan ponsel dan cahaya jendela. Gunakan hanya untuk proses itu.
- aperture dengan phrase membuka bilah lensa. Gunakan bersama composite iris. tailoring menyusun pola blazer, lapisan kain, jahitan dan kancing.
- commute dengan origin menunjukkan pulang pergi tanpa mereka-reka destinasi. Untuk negara nyata gunakan atlas dan batas geografis terverifikasi. road memperlihatkan kontak ban dengan jalan dan suspensi.
- Lihat kode di scripts/scene_examples/editorial.py dan physical.py. Jika satu saja bagian penting tidak cocok, bangun adegan baru memakai scene_studio.film, aset berlisensi atau mesin yang sesuai. Jangan memaksakan studi menjadi template. Pelajari perubahan bentuk, kedalaman, urutan pengungkapan, jeda dan pengembalian fokus. Untuk hasil yang disukai, pertahankan field study dan composite dalam preserveScenes bersama effect dan style.

## Motion kinetik dari ucapan

Gaya motion utama untuk podcast berenergi: kalimat kunci dibangun kata demi kata tepat saat diucapkan, dan gerak kata kunci mengikuti artinya. Teks dan waktu diambil dari caption, jadi mesin tidak menambah kata atau angka. Lewati gaya ini untuk topik duka, pengakuan emosional, atau saat pengguna meminta tampilan tenang.

1. Setelah caption selesai, jalankan `python scripts/kinetic.py plan.json plan-kinetik.json` di folder plan yang sama. Alat ini memilih kalimat bertekanan, menandai kata kunci, dan menambah `"camera":"drift"`. Beat, scene dan quiet yang sudah ada dipertahankan. World dan card dibatasi 20% durasi dan jumlah beat sekitar satu per 15 detik agar wajah tetap dominan.
   Alat ini juga memeriksa tiga detik pertama. Jika belum ada pertanyaan, angka, pertentangan atau motion, ia menampilkan sampai tiga pertanyaan asli sebagai calon pembuka. Lihat **Pembuka dingin** di bawah.
2. Hasilnya draf. Dengarkan tiap kalimat, lalu perbaiki `punch`, `stage`, batas waktu atau hapus beat yang tidak perlu. Tulis `reason`, `direction.story` dan `accent` sendiri sesuai isi klip. Bedakan aksen dan urutan stage antarklip.
3. Render dan periksa composite.jpg serta MP4 bersuara. Pastikan punch terbaca, kata muncul bersama suara, dan reaksi penutup bersih.

```json
{"direction":{"accent":"#ff4030","camera":"drift","beats":[
  {"kind":"kinetic","stage":"card","start":11,"end":14.8,"anchor":"Masalahnya","punch":"sistem","foley":true,"reason":"Koreksi penyebab yang dikira malas."}
]}}
```

- `world` mengaburkan rekaman asli sehingga cahaya dan gerak pembicara menjadi latar kalimat. Pakai untuk kalimat inti yang berdiri sendiri.
- `card` menutup bingkai di sekitar pembicara dan membuka kalimat di bawahnya. Pakai saat koreksi atau pertentangan sehingga ekspresi tetap terlihat. Cukup sekali per klip, karena wajah yang mengecil lagi langsung terasa diulang.
- `behind` menaruh satu kata, maksimal 12 huruf, di belakang kepala. Isi `"behind":true`. Butuh ruang atas minimal 285 piksel, mask yang lolos, dan satu shot tanpa pergantian kamera. Kepala hanya menutup kaki huruf supaya kata tetap terbaca. Kata menerima cahaya ruangan dan bayangan pembicara. Tambahkan `"plate":true` untuk mewarnai seluruh latar. Subtitle tetap tampil. Jika matteReview menolak, ganti stage atau framing.
- `punch` harus terucap di dalam beat dan diam terbaca minimal 0,5 detik di antara gerak masuk dan keluar. Mesin menghitungnya dan menolak beat yang terlalu singkat. Pertahankan jeda asli sesudah kata itu, atau akhiri beat setelah baris caption berikutnya. Kata puncak cerita layak mendapat 0,8 detik atau lebih. Kata tidak boleh lebih dari 12 huruf. World dan card menggantikan subtitle, jadi start dan end harus mengikuti batas baris caption, 2 sampai 14 kata.
- `foley` opsional menambah desir saat ruang terbuka dan satu ketukan pada punch. Lewati saat pengguna meminta audio asli.
- `direction.camera: "drift"` memberi dorongan kamera pelan pada setiap shot tunggal di atas 1,2 detik. Panel terbelah tidak ikut bergerak.

Gaya ini melengkapi ilustrasi, bukan menggantikannya. Untuk proses, benda atau hubungan yang perlu dilihat, tetap buat adegan khusus. Jangan memakai angka hiasan.

**Gerak menurut arti.** Mesin memilih `act` dari kata kunci dan konteksnya. Isi sendiri di beat jika pilihannya keliru.

| `act` | Dipakai untuk |
|---|---|
| `set` | Kata biasa. Huruf terangkat dari garis lalu diam. |
| `strike` | Klaim yang dibantah, misalnya "bukan malas". Dicoret setelah selesai diucapkan. |
| `count` | Angka yang benar-benar diucapkan. Digit bergulir ke nilai akhirnya. Jika jumlah bersatuan sama sudah diucapkan di beat itu, gulirannya mulai dari sana. |
| `rise`, `fall` | Naik atau turun secara harfiah |
| `grow`, `shrink` | Besar atau kecil |
| `split`, `vanish` | Berpisah atau hilang |
| `rush`, `wait` | Cepat atau menunggu |

**Suasana.** `direction.mood` mengatur tempo semua beat: `playful` memantul, `calm` pelan seperti napas, `tense` gelap dan menghentak, `hype` cepat dan tegas, `neutral` biasa. Draf memilihnya dari kata yang diucapkan dan tetap `neutral` jika tandanya kurang dari dua. Dengarkan nadanya lalu ganti bila keliru. Topik duka tetap tanpa motion kinetik.

**Cara bicara.** Mesin mengukur keras lemahnya tiap kata dari audio. Kata yang diteriakkan menjadi lebih berat dan mendarat utuh. Bisikan menjadi kecil dan tipis. Isi `"force"` dari -1 sampai 1 hanya jika musik atau tawa mengacaukan ukuran. Dorongan kamera beristirahat saat tidak ada yang berbicara.

**Benda yang bereaksi.** Tambahkan `"object":{"kind":"wallet","state":"empty"}` pada stage `world`. Benda datang dalam keadaan awal dan berubah tepat saat punch diucapkan.

| `kind` | `state` |
|---|---|
| `wallet` | `empty`, `full` |
| `coins` | `gain`, `lose` |
| `clock` | `late` |
| `cup` | `break` |
| `phone` | `chat` |
| `glove` | `hit` |
| `trophy` | `win`, `lose` |
| `heart` | `love`, `break` |
| `car` | `go` |
| `house` | `home` |
| `bowl` | `eat` |
| `battery` | `drain`, `charge` |
| `bike` | `sofa`, sadel berubah menjadi sofa |
| `globe` | `eaten`, bola dunia digigit tiga kali |

Draf hanya memakai benda bila punch sendiri yang memanggilnya dan tidak disangkal. "Nggak rugi" tidak mengosongkan dompet. Periksa makna kiasan: "pecah" untuk acara yang ramai bukan gelas pecah. Jangan memakai benda sebagai hiasan kata benda. Perubahannya harus sama dengan perubahan di cerita.

**Latar bergerak.** Isi `"backdrop"` dengan `scene:ring`, `scene:road`, `scene:rain`, `scene:stage` atau `scene:desk`. Pakai paling banyak satu latar per klip, pada momen puncak, dan hanya jika tempat atau suasananya memang dibicarakan. Tanpa itu, pakai footage asli yang dikaburkan.

**Cerita bersambung.** `"recall":true` menghubungkan beat dengan beat kinetik sebelumnya. Angka bersatuan sama bergulir dari nilai lama. Benda yang sama melanjutkan keadaan terakhirnya. Pada `behind`, kata lama menunggu di dinding lalu memberi tempat untuk jawabannya. Pakai hanya jika keduanya memang berhubungan.

**Tiap klip berbeda.** `direction.look` memilih halaman: `page` rata kiri, `poster` di tengah dengan huruf kapital, `edge` rata kanan. Render final mencatat gaya tiap klip di `projects/motion-memory.json`. Draf berikutnya menghindari tampilan, benda dan latar terakhir. motion_review.py menulis `familiar` bila klip baru terlalu mirip. Identitas channel seperti watermark dan font subtitle tetap sama.

**Suara.** `foley:true` memakai bunyi yang cocok dengan benda atau suasana, dari `public/sfx`. Dengarkan apakah bunyi itu menutupi ucapan.

Lihat semua benda dan latar dengan `python scripts/stagecraft.py lembar.jpg`.

**Warna per beat.** Tambahkan `"accent":"#1b35d6"` pada satu beat kinetik jika aksen klip kurang terbaca di dinding set. Pakai rona yang sama, hanya lebih gelap atau terang.

**Pembuka dingin.** Penonton memutuskan dalam tiga detik. Mulai dari taruhannya, bukan dari perkenalan. Jika konteks awal memang dibutuhkan, ulangi satu pertanyaan asli di depan dan berhenti sebelum jawabannya:

```bash
python scripts/kinetic.py plan.json plan-teaser.json --teaser nama-klip 24.70 25.76
```

Perintah ini menambah potongan di depan lalu menggeser caption, kamera, beat kinetik, quiet dan gestureReview. Jalankan sebelum membuat scene atau beat jenis lain. Pakai hanya pertanyaan yang jawabannya benar-benar ada di klip. Biarkan pembuka tanpa motion, lalu dengarkan kedua sambungannya. Lewati jika kalimat pertama sudah kuat.

**Pilih momen, bukan kata yang panjang.** Beri motion pada syarat, pertentangan, jawaban mengejutkan atau pembalikan. Kata pendek yang konkret seperti "marah", "tega" dan "berteman" bekerja lebih baik daripada istilah seperti "profesionalisme". Jika kalimatnya hanya menjelaskan, biarkan wajah dan subtitle. Dua kata `behind` boleh berpasangan bila yang kedua menjawab yang pertama. Uji dengan membuang tiap beat: jika cerita tidak kehilangan apa pun, hapus.

**Batas anti-slop.** Pakai satu keluarga huruf, satu kata berat per kalimat dan satu warna aksen yang diambil dari ruangan atau pakaian di rekaman. Jangan menambah glow, garis neon, partikel, sapuan cahaya, atau hentakan pada setiap kata. `set` adalah pilihan normal. Kalau semua beat memakai gerak khusus, kurangi. Bila gerak tidak menjelaskan arti kata, pakai `set` atau biarkan wajah saja.

## Penyatuan footage dan motion

Ikuti [alur podcast](podcast-workflow.md). Ukur jeda, arah cahaya dan posisi wajah pada footage sebenarnya. Cari satu hubungan yang berubah saat pembicara bicara. Saat mengerjakan topik baru, terapkan prinsip berikut juga pada karya di luar katalog.

- **Kata yang mengubah makna.** Pilih satu baris pendek yang sungguh memerlukan penekanan. Gunakan echo dengan label persis sama seperti caption, waktu mulai dan akhir sama, serta emphasis berisi frasa terakhir termasuk tanda baca. Contohnya untuk caption “sekitar empat jam” gunakan `"emphasis":"empat jam"`. Akhiran muncul pada onset kata pertama dalam frasa itu. Pilih aside untuk gaya majalah, press untuk angka ringkas, dialogue untuk percakapan atau focus untuk istilah penting. Uji keterbacaan dengan baju terang, warna kulit, watermark, dan shot sebelum pergantian. Jangan menyusun semua kalimat dengan judul bertingkat.
- **Batas otomatis.** Echo dua kata yang cocok dengan caption bisa bertingkat tanpa field tambahan. Untuk lebih dari dua kata, tentukan emphasis sendiri. Gunakan maksimal tujuh kata, durasi minimal 0,95 detik dan sisa minimal 0,42 detik setelah onset penekanan. Jika kondisi ruang atau waktu tidak sesuai, gunakan bentuk ringkas. Split, matte, kicker dan display false mempertahankan penempatan lama. Jangan membocorkan punchline melalui teks di awal.
- **Benda dan cahaya.** Material punya respons berbeda. Pada logam, buat pantulan tepi beserta bayangan bidang. Pada kain, kunci serat pada potongan yang dijahit. Pada perjalanan, gerakkan penanda relatif terhadap permukaan dan kunci label ke permukaannya. Gunakan relief skematik hanya untuk konsep pulang pergi. Jangan mengklaim jalur geografis aktual. Untuk perpindahan fisik cepat, periksa sapuan selama sebagian frame mengikuti kecepatan benda. Lihat scene_examples/optics.py dan editorial.py.
- **Peralihan.** Study berdurasi minimal satu detik otomatis memakai develop bila join belum dipilih. Cahaya gambar menentukan urutan pengungkapan, sementara detail kedua sumber tetap tajam. Gunakan cut untuk lelucon cepat. Hormati join eksplisit dan art.videoJoin, termasuk pada revisi. Composite lower menjaga tekstur footage di balik tinta, cocok untuk garis terang di atas latar gelap. Jangan menaruhnya di wajah rendah. Composite iris memulihkan footage langsung lewat bukaan lensa. Jangan tambahkan blur kedua pada jalan keluar ini.
- **Bukti.** Bandingkan versi lama dan baru di timestamp yang sama pada awal, perubahan, puncak dan sesudah keluar. Lihat gerak dengan suara normal dan periksa frame sebelum maupun sesudah pergantian. Catat apa yang makin jelas atau justru hilang di motion-notes.md. Jika animasi merusak ekspresi, makna atau kontras, susun ulang sebelum publikasi. Jangan menimpa master untuk uji gaya.
