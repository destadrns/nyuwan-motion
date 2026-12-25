# Nyuwanlex — Adaptive Motion Grammar (2026-12-18, kritik Boss: monoton)

## Diagnosis kenapa monoton
Audit clip 01–07: 10 overlay, hampir semua full-screen cutaway di surface
ivory/paper kosong dengan struktur teks yang sama persis
(tag kecil → title kapital → highlightPhrase → subtitle), engine berputar di
`kinetic-word-flash` / `kinetic-rack-focus` / `kinetic-editorial-roll` saja.
Yang berubah antarclip hanya kata, timing, durasi — konsep visual, komposisi,
dan bahasa geraknya identik. Padahal repo punya 60+ engine (adaptive-*,
living-*, narrative-*, cinema-*, world-*, scene-*) yang tidak pernah dipakai.
Perbaikan timing/durasi/kata di template yang sama TIDAK menyelesaikan ini.

## Aturan inti
1. **Konsep lahir dari isi momen, bukan dari template.** Sebelum memilih
   engine, jawab: "Kalau momen ini digambar, gambarnya apa?" Kalau jawabannya
   cuma "tulisan besar di latar kosong", konsepnya belum ketemu.
2. **Variasi nyata antarclip dalam satu batch:** beda keluarga visual
   (typography / reenactment / UI-contextual / diagram / freeze-photo /
   split-duel / peta / meter), beda komposisi (full-screen vs di atas wajah
   hidup vs split vs lower-third), beda bahasa gerak (slam, gambar-tangan,
   shutter, geser fisik, coret, hitung naik). Dua clip berurutan tidak boleh
   memakai keluarga visual yang sama.
3. **Wajah hidup adalah kanvas, bukan musuh.** Overlay di atas wajah
   (viewfinder, stamp, coretan, prop fisik) sering lebih adaptif daripada
   cutaway yang menghapus ekspresi — terutama punchline komedi & emosi.
4. **Teks overlay ≠ caption.** Kalau caption sudah mengucapkan kalimatnya,
   overlay tidak mengulanginya sebagai title+subtitle; overlay menunjukkan
   benda/aksi/bukti. Struktur tag→title→subtitle hanya untuk momen yang
   memang tipografis (quote, stat).
5. Tetap selektif: tidak semua clip wajib motion, nol overlay sah, wajah
   ≥70%, word-locked (start = trigger −0,08 dtk), 1 SFX per overlay
   (jenis mengikuti aksi visualnya, vol 0,22–0,28), caption calm-clean tidak
   duplikat, watermark sesuai pilihan pengguna saat intake (PNG/teks/tanpa watermark; contoh opacity 0,15–0,30 di posisi aman), tanpa BGM.

## Peta jenis momen → konsep visual
| Jenis momen | Konsep (bukan template teks) | Contoh engine/pendekatan |
|---|---|---|
| Angka/bukti mengejutkan | Angka dihitung naik/dihantam + benda pembanding skala | adaptive-stat-impact, stat-slam |
| Kontradiksi/mitos | Klaim ditulis lalu dicoret/dirobek, kebenaran menggantikan | adaptive-myth-buster, strike |
| Reenactment cerita (kejadian fisik) | Adegan mini orisinal: tokoh/benda bergerak memerankan kejadian | scene-*, studio-broll-kinetic, gambar SVG animasi |
| DM/chat/notif dalam cerita | UI chat/notif HANYA bila cerita memang soal itu (+contextReason) | living-chat-convo, notif-stack |
| Perbandingan A vs B | Duel split-screen, dua sisi bertarung/timbangan | adaptive-duel-compare, verdict-scale |
| Emosi/ketulusan | Tanpa motion, atau napas visual sangat pelan di atas wajah | nol overlay / hud-tag tipis |
| Punchline komedi | Freeze-frame, shutter kamera, stamp, zoom punch-in, coretan tangan di atas wajah hidup — jangan tutup ekspresi | adaptive-shutter-freeze, floating-stamp (hati-hati banned), cameraBeats punch-in |
| Proses/langkah/mekanisme | Alur benda bergerak langkah demi langkah | adaptive-process-flow, narrative-journey-path |
| Quote/kalimat ikonik | Tipografi editorial, kata demi kata mengikuti suara | adaptive-story-quote, editorial-paper-quote |
| Perjalanan/tempat | Peta/rute digambar | narrative-journey-path, map-route |
| Perubahan level/naik-turun | Meter/gauge bergerak | adaptive-meter-shift, editorial-rack-dial |
| Daftar/checklist | Item dicentang/dicoret satu-satu sesuai ucapan | narrative-doc-annotate |
| Foto/kamera/viral | Viewfinder + shutter + polaroid hasil jepretan | adaptive-shutter-freeze |

## Checklist sebelum render
- [ ] Keluarga visual beda dari clip sebelumnya dalam batch?
- [ ] Konsep bisa dijelaskan tanpa menyebut teks overlay-nya?
- [ ] Ekspresi/punchline tidak tertutup saat beat-nya?
- [ ] Caption tidak duplikat dengan teks overlay?
- [ ] SFX = suara aksi visualnya (shutter untuk foto, coret untuk mitos, dst)?
- [ ] Pacing tenang: build terbaca, jeda sebelum payoff, hold cukup, exit lembut?
- [ ] verify_sync.py lolos (single + batch bila >1 clip)?

## Pacing — tenang dan terbaca (kritik Boss 2026-12-18 malam)
Boss menilai preview shutter-freeze clip 07 masih kurang karena motion-nya
terlalu cepat. Konsep adaptif saja tidak cukup; geraknya juga harus punya
ritme yang bisa diikuti mata.

1. **Build terbaca:** elemen masuk bertahap (umumnya ≥0,8–1,2 dtk untuk
   viewfinder/frame/prop utama), bukan pop-in beberapa frame.
2. **Jeda sebelum payoff:** setelah setup/lock selesai, beri napas
   (±0,4–0,8 dtk) sebelum aksi puncak (shutter, coret, hantam, reveal).
   Payoff tetap word-locked ke kata trigger; yang diperpanjang adalah
   persiapan sebelum dan hold sesudahnya, bukan menggeser cue dari kata.
3. **Easing lembut:** prop masuk dari jarak pendek dengan spring teredam
   / ease-out panjang; hindari stiffness tinggi, overshoot besar, stamp
   yang menghantam snappy, dan flash yang hilang dalam <0,3 dtk.
4. **Hold cukup:** hasil akhir (polaroid, angka, coretan, duel) diam
   terbaca melewati akhir kalimat payoff — target minimal ±1,5–2,5 dtk
   setelah elemen terakhir mendarat, selama tidak menimpa beat/reaksi
   berikutnya. Cek words/transcript: perpanjangan masuk ke jeda tawa/
   reaksi hanya bila wajah dan caption kalimat berikutnya tidak tertutup.
5. **Exit perlahan:** fade/geser keluar ±0,8–1,4 dtk, bukan hilang
   10 frame. Elemen pendukung (viewfinder, label) boleh meredup lebih
   dulu agar masa hold terasa tenang.
6. **Jangan memperlambat video** untuk memperbaiki pacing; ubah
   timing/easing/hold di project/engine. Durasi overlay di atas wajah
   hidup boleh lebih panjang dari cutaway karena ekspresi tetap jalan,
   tetapi tetap selektif dan tidak menutupi punchline berikutnya.

Contoh clip 07 revisi pacing: overlay 17,00–25,60 dtk; viewfinder build
17,00–18,20, AF lock selesai 19,00, jeda terkunci, shutter 19,60
("marah" kedua), polaroid mulai masuk 20,00 perlahan, stamp mulai 21,40
lembut, hold melewati "Lihat-lihat situasi kenapa sih?" sampai 24,20,
exit fade 24,20–25,60 sebelum kalimat berikutnya 27,38.

## Kualitas grafis — jangan flat 2D (kritik Boss 2026-12-18 malam)
Boss menilai motion clip 07 lengkap sudah oke dan boleh dipakai apa adanya,
tetapi grafis ke depan harus dibuat lebih bagus dan jangan terasa 2D datar.

1. **Beri kedalaman visual:** gunakan layer foreground/background, bayangan
   kontak yang masuk akal, highlight/shading, gradasi material, tekstur
   halus, dan perspektif ringan (2.5D) agar prop terasa punya volume.
2. **Material harus terasa nyata:** kertas polaroid/film punya ketebalan dan
   bayangan, mobil/jalan punya permukaan dan refleksi sederhana, stamp punya
   tekstur tinta, UI punya kedalaman panel. Hindari bentuk clip-art polos
   satu warna tanpa shading.
3. **Cahaya konsisten:** arah highlight dan bayangan mengikuti footage;
   elemen di atas wajah menyatu dengan scene, bukan stiker datar yang
   melayang tanpa kontak visual.
4. **Gerak mendukung volume:** parallax antarlayer, rotasi/perspektif
   kecil saat masuk, dan easing tenang. Jangan mengorbankan keterbacaan
   atau menutup ekspresi/caption demi efek 3D.
5. **QC still wajib:** periksa frame diam pada ukuran ponsel. Bila prop
   terlihat seperti ikon datar/clip-art, perbaiki material, bayangan,
   skala, dan komposisinya sebelum finalisasi.

## Update V4 teman Boss (pull 2026-12-20, commit 99d735f) + pelajaran cancel 11–13
Boss membatalkan batch 11–13 setelah v1 (motion kaku/aneh, kurang HD) dan
v2 overhaul tetap kurang. Update V4 menjawab langsung tiga kegagalan itu;
aturan berikut WAJIB, bukan referensi opsional:

### 1. Natural timing — anti kaku (adaptive-design.md)
- Sebelum menggambar: tentukan pose awal, gaya pemicu, pose paling berbeda,
  titik kontak, keadaan akhir. Hitung mundur dari detik kontak. Bandingkan
  siluet 3 pose; kalau bisa ditumpuk persis hanya dengan geser posisi,
  mekanismenya salah (itu definisi kaku kemarin: band gelap sama + bentuk
  SVG datar + swap satu frame).
- 30fps: ancang-ancang 3–5 frame, bagian lentur tertinggal 1–3 frame,
  redam 4–8 frame, sesuaikan berat; jangan samakan ritme seluruh objek;
  setelah selesai biarkan diam (jangan goyang terus-menerus).
- Fisika material: lompat = parabola + telapak terkunci saat mendarat +
  sendi menekuk; roda berputar sesuai jarak; kertas menekuk dari ujung;
  benda keras mempertahankan bentuk. Poros tepat di engsel, kontak kedua
  benda sejajar di frame yang sama, akibat + jeda singkat terlihat.
- `inspectTranslation` di review.json menandai sisipan yang hanya bergeser
  bersama satu garis — periksa kontak/gerak relatif; jangan akali dengan
  goyangan kamera/zoom/rotasi acak.

### 2. Desain sebelum aset, dua mekanisme (adaptive-design + story-visuals)
- Baca seluruh transkrip + batch dulu; petakan perubahan makna per bagian
  (pertanyaan penonton, yang belum terlihat dari wajah, sebelum→sesudah,
  kata pemicu + detik, reaksi yang dilindungi). Satu clip bisa punya
  beberapa bagian; selesai satu insert lanjut baca sisa dialog.
- Untuk tiap bagian yang layak divisualkan, rancang DUA pendekatan beda
  mekanisme (mis. dekat mekanisme vs perubahan lingkungan), pilih yang
  paling cepat dipahami sekali lihat di HP. Keduanya lemah → pendekatan
  ketiga atau wajah saja dengan alasan khusus tercatat.
- `scenes: []` hanya setelah audit seluruh clip menyimpulkan wajah cukup,
  atau Boss meminta — jangan jadikan nilai awal untuk melewati pekerjaan.
  Batch yang hampir semua wajah-saja atau hampir semua satu objek bergerak
  wajib dibuka lagi. Tidak ada kuota, perbedaan harus berguna.
- Simpan motion-notes.md per proyek: clip, detik, perubahan, alternatif,
  pilihan, aksi, penutup, alasan (+style untuk custom). Uji tukar aset
  antarklip: kalau adegan tetap masuk akal setelah objek diganti, terlalu
  umum — ubah komposisi/sudut/aksi/tempo.
- Visual: tanpa kartu/panel UI/label simulasi/dekorasi acak/spoiler; tiap
  garis/angka/label menjelaskan bagian spesifik dialog; jangan karang
  persen/peringkat/rute/kutipan yang tidak disebutkan; cek penyangkalan,
  perumpamaan, siapa bicara, fakta kecil (ruangan, jam, nama, urutan).

### 3. V4 gambar orisinal otomatis (motion-v4.md)
- Topik di luar katalog bukan alasan berhenti/menyerahkan batch parsial:
  agen menggambar sendiri (groups berporos, keyframe, atau insert
  Remotion/Blender sebagai video 9:16 30fps). `pending.json` /
  motion-request.json adalah permintaan internal untuk diselesaikan agen
  di tugas yang sama, bukan diteruskan ke Boss.
- Aset eksternal: lokal berizin dulu; Openverse hanya kata kunci objek
  publik generik (jangan kirim kutipan/identitas/lokasi pribadi), CC0/PDM,
  periksa foto + halaman asal + credits.json; metadata tidak menjamin
  relevansi/hak. `"online": false` untuk offline. Salah konteks →
  `"original": true`, jangan pakai ulang hanya karena judul cocok.

### 4. Automated scene review gate — sebelum klaim siap upload
- SEBELUM render: `python scripts/motion_review.py <semua plan batch>`
  (termasuk captions-only/scenes eksplisit); periksa candidates, anchors,
  overlaps, repeated, faceOnly, sensitive. Pemicu dwibahasa hanya petunjuk.
- SESUDAH render: baca motion-review.json + 7 frame tiap baris
  motion-review.jpg + review.json (inspectHold, inspectEnding,
  inspectTranslation, inspectCamera, inspectSourceText,
  inspectFastCaptions, reviewPairs, visualReview, motionStyles).
  Peringatan otomatis adalah kandidat, bukan vonis; sisipan tanpa
  peringatan tetap ditinjau.
- Tonton MP4 kecepatan normal + audio, masuk-keluar insert, sekitar kontak
  frame berurutan, wajah di ukuran HP selama satu giliran penuh, teks akhir
  vs audio (angka/istilah/potongan satu kata), awal-sambungan-akhir.
  Jangan klaim menonton penuh dari lembar frame. Gagal → perbaiki
  aset/timing/komposisi, render ulang bagian terkait, audit ulang.
  Klaim "siap upload" DILARANG sebelum gate ini lolos; QC internal kemarin
  meloloskan batch yang Boss cancel — itu kegagalan gate, bukan selera.

### 5. HD chain (pelajaran 11–13)
- Ambil format sumber tertinggi yang tersedia dan catat codec/bitrate-nya;
  crop 9:16 dari 1080p horizontal hanya ~607px lebar lalu upscale 1,78×,
  jadi sumber bitrate rendah tidak akan pernah tajam. Sumber mentok 1080p
  = katakan jujur, jangan labeli upscale sebagai HD.
- Intermediate nyaris lossless (smart-crop CRF14), hindari re-encode
  berlapis, unsharp lembut, TANPA CAS/sharpening agresif yang membuat wajah
  plastis berhalo (catatan: skill upstream masih menulis CAS 0.55 —
  pelajaran Boss mengalahkan default itu untuk wajah podcast).
- Final 1080×1920 30fps bt709 (Remotion CRF16, V2 CRF13) tanpa recompress master; Boss memilih
  file gede HD daripada versi ringan. Verifikasi probe + still wajah
  full-res sebelum delivery.

### 6. Framing/caption review (clip-review.md)
- Speaker cut langsung saat pembicara baru terkonfirmasi (jangan pan
  melewati meja); cek 0,5 dtk sebelum/sesudah dengan suara; tawa/interupsi
  tidak mengalihkan kamera; jaga ukuran kepala + eye line; wajah mengecil
  selama giliran panjang → kunci crop penuh, jangan inset blur tiba-tiba.
- Caption: frasa <450ms digabung se-giliran (jeda ≤250ms, maks 2 baris,
  kata tidak muncul terlalu dini); jaga nama/angka/satuan/negasi/"katanya"
  utuh; cek kata terakhir yang benar-benar terdengar vs sumber.
- Format delivery tetap pilihan Boss: judul + hashtag saja (update upstream
  menulis dua blok judul+deskripsi tahap 4.3 — aturan Boss menang).

## Improve fondasi anti-slop (2026-12-20, audit v2 vs clip 07)
Audit kode+frame membuktikan v2 masih slop bukan karena konsepnya, tapi
eksekusinya: zona band bawah yang sama persis di 3 clip (SoftShade y=1380
h=540, hanya opacity ditipiskan dari v1), prop frontal datar ditempel di
close-up ketat sampai berdiri di atas meja/torso, satu overlay raksasa
8–11 dtk dengan idle loop abadi (hati berdenyut 6,4 dtk, ajudan jalan di
tempat 11 dtk, pita berombak selamanya), semua spring overdamped
(ζ 1,05–1,69 = merayap di bawah air), teks mengulang caption, dan fondasi
MotionPhysics/MotionPrimitives yang sudah ada tidak pernah diimpor.
Clip 07 diterima bukan karena gambarnya lebih bagus, tapi footage wide
dengan ruang kosong alami, rantai kausalitas yang berubah tiap ~1 dtk,
anchoring diegetik + aset asli (viewfinder wajah asli, polaroid freeze),
tiga beat bervariasi, dan teks nyaris nol.

Aturan fondasi baru, WAJIB:
1. **Placement sadar-shot, bunuh band tetap.** Analisis frame: zona kosong,
   bidang meja/dinding, titik cut. Prop berjangkar ke wajah/benda/bidang
   dengan perspektif benar, bisa tertutup mic/mug (oklusi), skala terhadap
   benda di frame — atau tidak muncul. Overlay mati di cut kamera.
2. **Primitives organik, bukan easing per-file.** Pakai
   `src/components/OrganicMotion.ts` + `OrganicProps.tsx`: spring per
   material (paper/cloth/rubber/wood/metal/glass/ink), lintasan melengkung
   `arcPath` (lurus hanya rel/piston/penunjuk data), ancang-ancang,
   squash-stretch penjaga volume, `followThrough` berjenjang 1–3 frame,
   bayangan kontak reaktif (`ContactShadow` menajam saat menyentuh),
   parallax lapisan, masuk/keluar bersebab fisik (jatuh/ayun/luncur-
   gesekan/lipat). Target ζ ~0,7–0,9 untuk benda ringan; secondary motion
   MELURUH lalu diam — dilarang sine abadi dan jalan treadmill.
3. **Beat pendek kausal 3–5 dtk.** State berubah tiap 0,8–1,2 dtk, payoff,
   hold singkat, exit. Satu overlay 8–11 dtk = pola slop. Lebih baik 2–3
   beat bervariasi tersebar seperti clip 07.
4. **Aset asli > ikon SVG tangan.** Freeze still, cutout foto, tekstur
   nyata berjangkar diegetik. Kalau vektor, gaya diorama flat yang
   disengaja dan konsisten — bukan pura-pura 3D satu gradient + wedge
   putih. Samakan grain, warna, arah cahaya, skala; tepi vektor terlalu
   bersih di atas video = stiker.
5. **Teks keras:** tidak mengulang caption/angka yang diucapkan; hanya
   label diegetik penambah info, ukuran terbaca di HP.
6. **Gate anti-slop sebelum render:** `motion_review.py` kini melaporkan
   `slop` dari `scripts/slop_gate.py` — generic-panel, translation-only,
   linear-easing, no-contact-shadow, caption-repeat, same-composition
   antarclip. Bersihkan semua bendera atau catat alasannya di `slopReason`
   pada scene (`linearReason` untuk gerak yang memang linier). `--check`
   keluar dengan kode 2 selama masih ada bendera tanpa alasan.
7. **Bug geometri kelas ini dilarang lolos QC:** tick lepas dari pita,
   squash menyamar flip 3D, meteran tidak melingkari (oklusi belakang
   wajib), aspek benda salah (HP 0,46), transisi nama lompat font.
