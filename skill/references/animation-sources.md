# Memilih gerak berdasarkan dialog dan adegan

Untuk podcast, jalankan [alur produksi bersama](podcast-workflow.md). Panduan ini juga berlaku untuk animasi orisinal. Pakai teknik yang menjelaskan perubahan dalam cerita. Jangan menggabungkan semua efek atau menginstal paket tanpa kebutuhan.

## Urutan kerja

- Tentukan apa yang berubah, kapan terdengar, bagian mana yang tetap dan kapan penonton perlu melihat reaksi. Bedakan memperlihatkan proses, menjelaskan hubungan, dan memberi tekanan pada ujaran.
- Untuk satu kalimat yang menggantikan subtitle, gunakan headline atau echo dengan label persis sama dan rentang satu baris. Renderer Python memakai ritme relatif dari times. Jeda dipadatkan agar seluruh kalimat terbaca sebelum keluar. Ini bukan karaoke. Jika label berbeda, kata muncul berselang secara merata. Jangan menyalakan aksen lain di atas kalimat itu.
- Untuk route atau flight tanpa photo, trajectory bersifat opsional. Gunakan 2–256 titik berbeda sepanjang jalur di koordinat potret 1080 × 1920, x 125–955 dan y 260–490. Contoh bidang beat di bawah hanya untuk penjelasan arah. Sesuaikan anchor dengan ucapan. Untuk perjalanan faktual, verifikasi arah dan peta. Untuk opsi yang belum terjadi, tampilkan lokasi tanpa menyiratkan perjalanan.
- Di modul Python khusus, gunakan scene_studio.follow(points, progress) untuk mendapat x, y dan sudut radian. Masukkan smooth(progress) jika perlu percepatan dan perlambatan. Tambah sampel di belokan tajam yang perlu membulat. Atur jeda terpisah dari bentuk lintasan.
- Bandingkan design.jpg dengan composite.jpg di folder kerja setiap klip bergrafis. Yang kedua menyertakan subtitle dan watermark pada fase yang sama. Tinjau pula MP4 pada kecepatan normal, jeda pada kontak, pergantian kamera dan akhir pernyataan. Geser, kurangi atau buang elemen yang menutupi informasi, lalu render dan periksa ulang. Lembar ini mengambil sampel, tidak mencakup semua frame atau aksen ink tunggal.

```json
{"kind":"route","start":2.4,"end":4.7,"anchor":"Kanan","label":"Kanan","trajectory":[[155,370],[201,370],[325,360],[460,285],[623,263],[904,329]],"reason":"Perlihatkan belokan yang disebut dalam dialog."}
```

## Rujukan implementasi

[Daftar Nero](https://x.com/neropursue/status/2134303033597071611) menyebut 14 dalam judul. Teks yang dapat diverifikasi memuat 12 tautan. Tautan di bawah menunjuk ke revisi yang ditinjau. Ini panduan penerapan, bukan daftar dependensi Nyuwanlex.

1. [flohoeller/affectui](https://github.com/flohoeller/affectui/blob/8e46c90d65284c57d4b476fb3ac65b1a3ac61a05/skills/affectui/SKILL.md) — Kunci posisi saat isi berubah. Pilih satu fokus per area dan beri jeda untuk membaca. Saat pembicara bereaksi, hentikan gerak dekoratif. Ambil prinsip hierarki dari text-reveal, hindari meniru kartu produk.

2. [remotion-dev/skills](https://github.com/remotion-dev/skills/blob/5aa7ec5dea3e3f8dcb97345393b05a4f43648e1a/skills/remotion-markup/SKILL.md) — Untuk Remotion, hitung waktu dari useCurrentFrame dan fps lokal Sequence. Simpan batas potong, audio, caption dan efek pada koordinat waktu yang sama. Periksa aturan captions, maps dan interactivity sesuai kebutuhan. Jangan memakai transisi CSS sebagai jam render.

3. [motiondivision/motion](https://github.com/motiondivision/motion/blob/95c12c662dafdc03a923567d930a132b33e585f4/packages/motion-dom/src/animation/generators/spring.ts) — Untuk benda elastis, periksa sisa jarak sekaligus kecepatan sebelum dianggap berhenti. Pada pergantian target, pertahankan kecepatan masuk jika benda masih melaju. Untuk kalimat emosional, pilih perlambatan tanpa pantulan.

4. [airbnb/lottie-web](https://github.com/airbnb/lottie-web/blob/bede03d25d232826e0c9dca1733d542d8a7754fb/player/js/animation/AnimationItem.js) — Untuk aset Lottie, periksa durasi, frame awal, fps sumber, loop dan frame akhir. Gunakan pembungkus @remotion/lottie yang sudah ada atau goToAndStop(frame, true) di player mandiri. Hindari jam autoplay kedua. Periksa subframe bila gerak tersendat.

5. [juliangarnier/anime](https://github.com/juliangarnier/anime/blob/271ec6787976305647d63cb4d406a8b3ca4fe447/src/svg/motionpath.js) — Arah objek mengikuti garis singgung lintasan. Gunakan jarak tempuh untuk posisi, lalu atur percepatan secara terpisah. Untuk banyak elemen, urutkan berdasarkan jarak dari pemicu, bukan selalu dari kiri. Lihat juga src/utils/stagger.js.

6. [motion-canvas/motion-canvas](https://github.com/motion-canvas/motion-canvas/blob/7b91435c301d530351dcf5ebb91dd139c002e405/packages/core/src/flow/sequence.ts) — Tentukan mana yang berurutan (chain), serempak (all) atau mulai berselang (sequence). Misalnya bukalah dokumen sambil menggeser fokus. Tunggu sampai keterangan terbaca sebelum halaman berganti.

7. [ManimCommunity/manim](https://github.com/ManimCommunity/manim/blob/637c86fd63af247eee6adde55fb9280a8e2ac422/manim/animation/transform_matching_parts.py) — Pertahankan identitas bagian yang sama antaradegan. Gerakkan hanya bagian yang berubah. Masukkan atau keluarkan unsur tanpa pasangan secara terpisah. Untuk jeda relatif antarelemen, periksa lag_ratio di composition.py dan hitung waktu selesai terlama.

8. [jonobr1/two.js](https://github.com/jonobr1/two.js/blob/47dc4f43974fc439a5f74bb800362a17bd5779e4/src/path.js) — Untuk jejak atau ilustrasi garis, tampilkan hanya bagian lintasan yang sudah dilalui. Pertahankan awal dan akhir garis, termasuk pada kurva tertutup. Jangan menampilkan tujuan lebih dahulu jika membocorkan jawaban.

9. [konvajs/konva](https://github.com/konvajs/konva/blob/46b890fea10a92e3d91a51bba346d7b35cc5580c/src/Layer.ts) — Pisahkan latar statis dan objek bergerak. Simpan tekstur mahal yang tidak berubah, kumpulkan pembaruan, lalu komposit sekali per frame. Hindari cache tak terbatas atau menyimpan frame sumber sebagai latar ketika kamera bergerak.

10. [CreateJS/TweenJS](https://github.com/CreateJS/TweenJS/blob/6df2b9ce7e68d3d824cc490b67cab2bc3204810a/src/tweenjs/Tween.js) — Tetapkan kondisi awal, aksi, tahan dan keluar. Gunakan waktu tunggu nyata ketika penonton perlu membaca. Saat merender di luar urutan, hitung status berdasarkan waktu lokal agar callback frame sebelumnya tidak diperlukan.

11. [lume/lume](https://github.com/lume/lume/blob/6336e365f1c02af6316017bcd6d7f79bd2efe13b/src/core/Scene.ts) — Untuk adegan 3D, turunkan sudut pandang vertikal dari tinggi dan jarak perspektif, sesuaikan aspect dengan kanvas potret. Gunakan pergeseran relatif dekat dan jauh. Periksa kontak, bayangan, clipping dan arah cahaya saat kamera bergerak.

12. [mattdesl/gifenc](https://github.com/mattdesl/gifenc/blob/27db5b982dba701ca440b55ea36fad3999040973/src/index.js) — Hanya untuk pratinjau GIF jika diminta. Susun palet dari beberapa momen, gunakan palet bersama bila warna bergetar, periksa transparansi, waktu tiap frame dan pengulangan. Tetap nilai sinkronisasi pada MP4 dengan audio.
