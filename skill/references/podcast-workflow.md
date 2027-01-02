# Alur produksi podcast Nyuwanlex

## Langkah tetap batch Remotion

Tulis potongan di `projects/<id>/clips.json`, lalu jalankan langkah ini berurutan. Tambahkan nama klip di belakang untuk mengulang sebagian saja.

```json
{"parkir": {"cuts": [[2810.2, 2847.9], [2854.5, 2881.8]], "teaser": [2868.0, 2869.6], "who": [[2810.2, 0.28], [2831.0, 0.66]], "smoke": {"hands": [1, 3]}, "music": {"track": "bgm_chill_groove", "quiet": [[31.2, 33.0]]}}}
```

```sh
python scripts/clip_kit.py cut <id>        # potong di jeda sunyi, crop 9:16, buat shots-<klip>.jpg
python scripts/clip_kit.py smoke <id>      # lihat aturan & audit celah di smoke-censor.md
python scripts/clip_kit.py captions <id>   # subtitle
python scripts/clip_kit.py preview <id>    # cek kode, still, sheet-<klip>.jpg; klip yang tidak berubah dilewati
python scripts/clip_kit.py render <id>     # dua klip sekaligus, lalu finish; menolak bila ada yang berubah sesudah preview
python scripts/clip_kit.py finish <id>     # volume, sensor kata, cek subtitle, rev-<klip>.jpg
```

`captions` pertama kali menulis draf `caps.txt` dari suara. Baca dan betulkan katanya, satu baris per subtitle, lalu jalankan lagi. Ucapan asing ditulis `terjemahan|kalimat asli`. Alat ini mencocokkan setiap kata dengan suara, lalu mendengarkan klip sekali lagi. Baris yang masih meragukan disebut dengan detiknya; betulkan sebelum `render`. Isi `"lang": "id"` bila seluruh klip berbahasa Indonesia.

### Potongan tajam satu orang

Tanpa `who`, `cut` mengikuti pembicara dari `source.mp4`. Dengan `who`, setiap layar berisi satu orang, dan gambarnya diambil dari `raw/<id>/v4k.mp4` bila ada. Unduh gambar 4K tanpa suara dengan `yt-dlp -f 401/313 -o raw/<id>/v4k.mp4 <tautan>`; kalau formatnya tidak muncul, coba `--extractor-args "youtube:player_client=android_vr"`.

1. Mulai dengan `"who": []` dan jalankan `cut`. Orangnya ditebak dari gerak mulut, dan tebakan itu benar sekitar tiga dari empat kali.
2. Buka `render-work/seats-<klip>.jpg`. Di sana ada setiap shot dengan detik sumbernya, letak setiap wajah (0 di kiri, 1 di kanan), dan kotak merah untuk yang terpilih.
3. Tulis perbaikannya sebagai `[detik sumber, letak wajah]` untuk setiap pergantian shot atau pembicara, lalu jalankan `cut` lagi.

### Menulis `Batch.tsx` dan `art.tsx`

Impor [TalkKit](../../src/components/TalkKit.tsx) untuk `Base`, subtitle, `Fg`, `Scene`, `Over`, `Svg`, `Word`, orang kecil `Mini` dan pembantu waktu. Jangan menyalinnya ke proyek.

```tsx
const moves = [{ from: 17.5, to: 22, kind: 'push' }, { from: 33.2, to: 35, kind: 'punch', x: 540, y: 560 }] as const;
<LoopClose how="right">
  <Base src="parkir" media="<id>" end={64.4} caps={captions.parkir} accent="#FFC94D" ranges={ranges} moves={[...moves]}>
    <Sequence from={fAt(12.7)} durationInFrames={fAt(4.3)}><KarcisSobek dur={4.3} /></Sequence>
  </Base>
  <WatermarkOverlay watermark={...} />
</LoopClose>
```

Tulis waktu sebagai angka di `<Sequence from={fAt(..)} durationInFrames={fAt(..)}>` dan `{ from, to, kind }`, karena pemeriksa membacanya dari situ. Akhiri `punch` tepat di pergantian kamera supaya lompatannya tidak terlihat.

Jalankan `style_router.py --audit-tsx` sebelum `preview`. Yang disebut `preview` dan harus diperbaiki: kata di bawah tombol aplikasi, teks atau gambar yang menutup wajah di detik mana pun di luar adegan layar penuh, dan sampul tanpa wajah. Still yang gagal karena jaringan browser diulang sendiri. Hasil `render` ada di `render-work/final-01/`; pakai `--run final-02` untuk revisi, lalu lanjutkan ke tinjauan dan `publish.py`.

## Peta dialog ke adegan

Terapkan [pemilihan aset dan uji dua versi](asset-review.md) pada setiap klip. Catat perbedaan yang terlihat, alasan memilih dan hasil revisinya. Periksa juga kemiripan antarvideo meski nama efek berbeda.

Mulai dari [analisis tangan dan kritik visual](production-v2.md#analisis-tangan-dan-kritik-visual). Tandai aksi yang diperagakan, akibat yang perlu dilihat dan reaksi. Uji semuanya dalam satu alur saat mendukung dialog. Cek ulang peluang yang hilang sesudah render.

Untuk tiap revisi buka plan sebelumnya. Pertahankan pilihan yang disukai lewat [kombinasi dan revisi](production-v2.md#kombinasi-dan-revisi). Tinjau [interaksi tangan dan cahaya](production-v2.md#interaksi-dengan-tangan) saat gestur ikut menjelaskan dialog. Jika sebuah mekanisme perlu terlihat penuh, sisakan ruang waktunya untuk cutaway. Periksa alur gabungan di MP4 bersuara.

Mulai dengan [gerak di sekitar pembicara](production-v2.md#gerak-di-sekitar-pembicara). Untuk setiap klip, cari ucapan yang menjadi lebih jelas ketika geraknya berbagi ruang dengan wajah, tatapan atau gestur. Uji di footage asli sebelum memutuskan perlu pindah scene. Jika semua gerak ada di cutaway, tinjau ulang bagian yang masih menampilkan pembicara. Pertahankan sisipan yang sudah disukai dan momen hening yang disengaja.

Terapkan [penyatuan footage dan motion](production-v2.md#penyatuan-footage-dan-motion) pada shot yang dipilih. Periksa juga peralihan dari adegan sebelumnya dan ke reaksi sesudahnya. Jika semua aksen dalam batch memakai struktur atau tempo sama, perbaiki mekanismenya sebelum mengubah palet.

1. Dengarkan keseluruhan potongan dan konteks sekitar. Tandai detik saat penonton mendapat informasi baru. Bandingkan dua cara memperlihatkan hubungan itu di shot asli. Misalnya, ketika dua informasi yang semula dianggap sama ternyata berbeda, pisahkan dua lintasan saat kata koreksi terdengar. Jika persoalannya siapa menghubungi siapa, percabangan lebih informatif. Tahan nama penerima kedua sampai disebut. Jangan mengarang nominal.
2. Tulis keputusan ke `direction.story`. Setiap entri memuat `quote` dari minimal dua kata berturutan, `choice` yang menjelaskan mekanisme terpilih, `alternative` yang menjelaskan alternatif yang kalah, dan satu indeks berbasis nol ke `scene` di scenes, `beat` di direction.beats atau `quiet` di direction.quiet. Tiap indeks digunakan sekali per jenis. Urutkan menurut dialog. Cocokkan waktu kutipan dengan perubahan keadaan visual. Lihat [contoh siap pakai](production-v2.md#studi-gerak-portabel).
3. Untuk dialog dengan kata terakhir mulai pada detik ke-30 atau lebih, pemeriksaan master menuntut bukti awal atau perubahan pada separuh pertama dan bukti respons pada 35% terakhir. Ini pemeriksaan cakupan, bukan jadwal animasi. Adegan boleh muncul kapan pun maknanya dibutuhkan. Lindungi dialog dengan quiet jika inti pembuka atau penutup ada pada ekspresi. Aksen ink tidak dihitung sebagai adegan. Jika seluruh cerita memang bergantung pada reaksi, catat alasan spesifik di direction.restraint dan tunjukkan jeda terlindungi pada story. Jangan gunakan alasan ini untuk melewatkan proses, pilihan, sebab atau perubahan skala yang perlu dilihat. Jika pengguna meminta tanpa motion, hormati itu melalui quiet dan catat permintaannya.
4. Baca candidates di preflight.json dan cari hubungan tambahan yang tidak tertangkap pola bahasa. Untuk setiap bagian, uji apakah penonton masih paham perubahan jika kata kunci diganti. Jika bisa ditukar begitu saja dengan video lain, desain ulang aksi. Periksa bukti lima fase di composite.jpg dan motion-review.jpg, terutama huruf yang berpotongan dengan garis, penyebutan hasil terlalu dini, jarak wajah, kontak dan transisi. Pertahankan apa yang berhasil pada revisi. Gunakan preserveScenes bila pengguna sudah menyukai adegan tertentu.
5. Jika pemeriksaan menolak plan, revisi sendiri isinya. Jangan pendekkan transkrip, mengarang kutipan, membuat jeda palsu, mengganti nama efek, atau mengalihkan ke renderer lain. Tampilkan hasil baru setelah mengecek MP4 bersuara. Plan lama perlu dipetakan ulang saat merender master panjang, tanpa mengubah media sumber. Penilaian kreatif tetap tugas agen.

Berlaku saat mengolah rekaman percakapan, termasuk saat agen masuk dari salah satu skill khusus. Arahan eksplisit pengguna tentang format, gaya, suara dan watermark tetap diutamakan. Gunakan [panduan utama](../SKILL.md) untuk intake, persetujuan dan keluaran. Terapkan [penyutradaraan](creative-review.md), [desain adaptif](adaptive-design.md), [panggung](stage.md) dan [produksi](production-v2.md) dari checkout yang sama.

Sebelum mengirim klip, ikuti [pemeriksaan akhir mandiri](clip-review.md#sebelum-menyerahkan-hasil) untuk setiap file.

## Keputusan editorial sebelum memilih mesin

Terapkan pada setiap klip baru, juga saat pengguna hanya memberi tautan atau meminta mode otomatis. Ikuti arahan pengguna dan batas teknis renderer. Jika contoh gaya menentukan tampilan yang bertentangan dengan makna dialog, utamakan konteks. Jangan meminta pengguna memilih mesin, menyusun storyboard atau menemukan cacat produksi.

Ikuti [pencarian dan pemeringkatan momen](moments.md) untuk seleksi dan [publikasi](clip-review.md#publikasi) untuk setiap hasil.

**Baca sumber.** Petakan topik dari keseluruhan sumber yang tersedia. Untuk setiap kandidat, dengarkan pertukaran sebelum dan sesudahnya dan lihat gestur, arah pandang, jeda serta respons. Perluas jendela sampai jelas siapa yang dirujuk, apa yang sedang dijawab dan apakah ada koreksi setelahnya. Jangan menyimpulkan dari kata kunci, judul video atau transkrip otomatis saja. Jika sumber terbatas, nyatakan batas yang memengaruhi penilaian.

**Rumuskan inti.** Catat di catatan proyek yang sama untuk setiap klip, dengan waktu atau kutipan pendek sebagai bukti. Apa yang awalnya dipahami penonton? Apa yang mengubah pemahaman itu? Apa yang akhirnya dikatakan pembicara? Bagian mana yang harus tetap memperlihatkan wajah atau didengar utuh? Untuk cerita tanpa perubahan, catat alasan momen itu layak ditonton. Jangan merekayasa kejutan. Periksa nama, negasi, waktu, angka, pembicara dan atribusi dari audio. Tunda pemilihan visual jika salah satunya mengubah makna dan belum jelas.

**Uji keputusan dengan contoh berlawanan.** Baca kalimat lengkap. Tentukan apakah ucapan itu fakta, kutipan pihak lain, penyangkalan, kemungkinan, candaan, atau perasaan. Contoh berikut untuk menguji penalaran, bukan resep desain.

| Ucapan dalam konteks | Yang harus dipahami | Kesalahan yang harus dicegah |
|---|---|---|
| “Kalau nggak dapat tim di sini, mungkin ke Malaysia” | Malaysia salah satu opsi. Perlihatkan alternatif saat disebut bila geografi membantu. | Menggambar perjalanan atau transfer yang sudah terjadi. |
| “Dikira udah tanda tangan, padahal harga aja belum deal” | Kabar mendahului kesepakatan. Biarkan garis tanda tangan kosong saat rumor menyebar. | Menampilkan kontrak sah atau angka rekaan. |
| “Dia balik, tapi saya takut dia pergi lagi” | Rasa takut mengubah makna kepulangan. Beri ruang untuk jeda dan ekspresi. | Memasang selebrasi begitu kata “balik” terdengar. |
| “Dua orang ini cocok” | Bila keselarasan yang dibahas, dua gerakan yang awalnya berbeda dapat menyatu. | Menolak metafora hanya karena abstrak, atau membuat grafik yang menyerupai statistik tanpa data. |
| “Dua orang ini cocok?” lalu lawan bicara membantah | Tunggu jawaban sebelum memberi kesan setuju. | Memakai koreografi yang sama dengan pernyataan afirmatif. |

**Putuskan fungsi setiap sisipan.** Tulis satu kalimat tentang apa yang akan lebih mudah dipahami atau dirasakan penonton, pemicu tepatnya, perubahan di layar dan titik kembali ke pembicara. Bandingkan dengan mempertahankan footage. Jika wajah sudah paling kuat, pertahankan wajah. Jika informasi sulit dipahami tanpa ilustrasi, upayakan desain khusus meski belum ada di katalog. Jangan memilih wajah hanya karena pembuatan aset sulit.

**Tolak desain generik sebelum produksi.** Tutup judul dan logo. Apakah aksi, hubungan, perubahan atau emosi masih bisa dijelaskan? Untuk tipografi yang memang menyampaikan makna, uji hierarki dan waktu penekanan terhadap ujaran. Bayangkan memindahkan desain ke klip lain dan mengganti nama. Jika semuanya tetap cocok, rancang ulang mekanismenya. Jika menghapus grafis memperjelas adegan, hapus. Pertahankan elemen identitas kanal. Jangan mengacak gaya, memaksa semua klip terlihat bertolak belakang, atau memindahkan efek ke detik lain sekadar mengecoh pemeriksaan.

## Revisi dari versi yang dipilih

Mulai dari hasil yang dirujuk pengguna, termasuk bila versinya lebih lama. Pisahkan keputusan tentang adegan, judul, transisi, kamera, subtitle dan suara. Catat bagian yang dipertahankan, bagian yang dikritik dan pengecualian per klip. Revisi hanya bagian yang diminta atau yang terbukti mengganggu bagian itu. Jika pemeriksa menemukan judul berulang, ubah judulnya dan pertahankan koreografi yang sudah disukai. Jangan menghapus teknik lama saat menambah alternatif.

Saat pilihan sisipan sudah jelas, salin bidang yang disetujui dari scenes versi acuan ke preserveScenes di setiap clip sebelum mengedit. Gunakan daftar berurutan, misalnya `"preserveScenes":[{"effect":"video","src":"rumor.mp4","style":"rumor","join":"blur"}]`. Daftar kosong menjaga klip tetap tanpa sisipan. Sertakan start dan end jika waktunya juga dikunci. Simpan aset versi lama tanpa menimpanya. Perbarui acuan hanya jika pengguna mengubah pilihannya. Pemeriksaan membandingkan bidang di plan, jadi tetap bandingkan gambar pada waktu yang sama, terutama jika berkas diganti dengan nama sama.

### Acuan kreatif RRQ untuk proyek BD

Gunakan revisi empetalk-rrq-bd-revisi sebagai titik awal bentuk animasi. Pertahankan penyebaran rumor yang menyambung ke pena, ekspresi Pak AP pada Vyn, papan strategi yang disensor dan dua gelombang yang akhirnya selaras. Untuk pilihan negara pakai atlas dari rrq-bd-editorial, hindari globe. Hindari mengulang judul tengah bergaris yang sebelumnya dikritik. Ini preferensi proyek, bukan template semua pengguna atau penilaian bahwa hasilnya sudah final.

Dengan PYTHONPATH menunjuk scripts, jalankan dari folder keluaran baru `python -m scene_examples.rrq rumor`, `python -m scene_examples.rrq rahasia`, atau `python -m scene_examples.rrq duet`. Rumor memakai mesin GLSL stage3d. Untuk negara gunakan `python -m scene_examples.atlas`. Contoh desk, veil dan arena tetap tersedia sebagai alternatif untuk permintaan lain.

## Rancang seluruh klip

Gunakan [panduan gerak dan rujukan implementasi](animation-sources.md) untuk menentukan urutan, jeda, arah dan hubungan antarlapisan. Bandingkan design.jpg dan composite.jpg setelah render untuk melihat dampak subtitle serta watermark. Keduanya melengkapi pemeriksaan MP4.

1. Baca konteks sebelum dan sesudah topik. Ambil frame sebelum, saat, dan sesudah perubahan dialog. Catat arah pandang dan gestur, panas dingin cahaya, titik kontras, ruang kosong, logo, subtitle serta perpindahan kamera. Bandingkan dua sketsa pada frame itu. Jika sebuah gambar bisa pindah ke klip lain hanya dengan mengganti nama, desain ulang.
2. Pilih cara bercerita. Pertimbangkan tipografi editorial, kolase dokumenter, objek sinematik, tipografi spasial, papan taktik, ilustrasi, atlas, paralaks fotografi, proses prosedural, sketsa tangan, komposit lingkungan, kalimat kinetik, ekspresi tanpa sisipan dan metafora. Boleh menggabungkan atau mencipta cara baru. Sesuaikan bentuk dengan perubahan cerita. Jangan mengundi gaya atau mengejar kuota.
3. Jaga wajah pada jeda emosional. Untuk sebuah proses, gerakkan bahan penyusunnya sampai konsekuensinya terlihat. Gunakan arah cahaya dan kontak yang konsisten. Hindari kartu, judul Anton di tengah dengan huruf pendamping renggang, garis dekorasi, sinar pendek di samping kata dan blur seragam. Teks tidak boleh menyentuh logo, rambut, atau menyalin subtitle pada waktu yang sama.
4. Jika diperlukan, gunakan layout per beat headline atau echo. aside untuk narasi serif, dialogue untuk ujaran, focus untuk penekanan dan press untuk angka. Label yang sama persis dengan satu baris caption menggantikan caption hanya selama beat. Ikuti waktu baris secara penuh. Periksa placements, terutama saat split atau wajah mendekat. Gunakan behind hanya jika ruang atas mencukupi. Jangan mengatur semua klip menjadi masked.
5. Saat katalog tidak cocok, cari aset berlisensi atau tulis adegan orisinal sendiri tanpa menunggu arahan tambahan. Lihat contoh di bagian berikut. Jangan menjalankan skrip dari sumber media atau JSON plan.

### Membuat adegan khusus dari clone

Di root repo gunakan Python dengan requirements-v2. Tulis modul lokal dalam folder proyek yang mengimpor scene_studio dari scripts. Fungsi paint(seconds, progress) mengembalikan RGB 1080x1920. film(path, seconds, paint) membuat MP4 30 fps dan lembar lima frame .proof.jpg. Gunakan nama keluaran baru. Panggil secara eksplisit dari kode tepercaya. Contoh pengembangan di scripts/scene_examples mencakup desk (berita menyebar dan pena), veil (gerak tim dan penutupan informasi), arena (bidak isometrik) serta atlas (data peta Natural Earth untuk adegan ini disertakan di atlas-land.json, sumber tercatat di atlas.py). Jalankan dari folder kerja baru dengan PYTHONPATH menunjuk folder scripts dan python -m scene_examples.arena. Adaptasi geometri, konteks, koreografi dan waktu. Hindari pemakaian ulang contoh secara mentah. Pilihan lain berupa SVG, Blender, Remotion atau WebGL bisa masuk melalui video lokal dengan fps dan dimensi yang sama.

Masukkan hasil sebagai scene effect video, playback complete, src relatif ke plan, start, end, style, reason, craft, join dan silenceReason sesuai audio. Durasi harus sesuai file. Cek setiap perubahan fokus pada ukuran ponsel termasuk saat subtitle aktif. Simpan sumber dan lisensi untuk bahan eksternal.


- Tandai pertanyaan, titik balik, penjelasan, dan respons terakhir pada timeline. Bandingkan dua cara menjelaskan perubahan. Pilih satu pusat perhatian per momen dan alasan kembali ke wajah. Periksa pembuka, tengah dan penutup meski sudah ada sisipan.
- Terapkan prinsip referensi Kinetic Studio melalui kesatuan warna, bahan, tipografi, gerak dan perpindahan fokus. Perhatikan ruang negatif di rekaman asli. Uji huruf di belakang subjek jika mask bersih, peralihan penekanan di dalam frase, atau grafis yang mengikuti gestur. Jaga keterbacaan dialog. Jangan memaksakan semua teknik atau jumlah efek. Tahan wajah dan keheningan bila itu memperkuat cerita.
- Rancang perubahan keadaan berdasarkan hubungan dalam ucapan. Misalnya untuk negosiasi yang belum selesai, tunjukkan kabar menyebar sementara berkas tetap belum ditandatangani. Hindari detail rekaan. Ganti alur jika efek yang sama masih cocok setelah judul dan objek ditukar.
- Isi direction.art dalam [kontrak renderer](creative-review.md#kontrak-renderer). Teks konsep harus diterjemahkan agen menjadi waktu, beat, kamera, aset, dan adegan. Renderer membaca shadow, typeStyle dan videoJoin. typeStyle menerima compact, display atau masked untuk headline dan echo. Mask hanya untuk headline. videoJoin menerima blur, mist atau cut. Pilihan eksplisit tiap beat dan scene didahulukan. Periksa hasil pada direction.json dan scenes.json.
- Jangan memakai rekomendasi kartu atau label bawaan skill gaya jika tidak sesuai preferensi kanal. Gunakan sumber berlisensi atau buat aset orisinal. Saat audio asli diminta, hindari menambahkan suara lain. Catat keputusan dalam silenceReason untuk video.

## Tinjau satu batch sebagai satu kesatuan

Tinjau design.jpg di folder kerja setiap klip. Lembar ini menunjukkan grafis sebelum subtitle dan watermark. Periksa juga MP4 komposit akhir dengan keduanya aktif. Renderer membandingkan struktur bentuk, posisi, warna dan perubahan dalam lima fase melalui visualProof. Jika render terpisah, jalankan python scripts/motion_proof.py folder-a/review.json folder-b/review.json untuk seluruh batch sekaligus sebelum pengiriman. Kode keluar 2 berarti ada kesamaan yang perlu diperbaiki. Periksa juga peringatan nonblokir. Pertahankan hanya pengulangan yang membantu cerita. Hindari mengubah nama, ambang deteksi atau warna sekadar agar lolos. Ulangi desain, render, bandingkan kembali. Pemeriksaan otomatis tidak menentukan keindahan atau kelengkapan topik.

Utamakan satu plan berisi seluruh klip. Jika sumber file terpisah, sertakan semua plan saat pemeriksaan dan gunakan --peers saat render setiap bagian. Jangan memisah batch untuk menghindari temuan. Jalankan dari root repo.

```sh
python scripts/motion_review.py --check plan-a.json plan-b.json
python scripts/production_v2.py plan-a.json projects/cerita/render-work/a --peers plan-b.json
python scripts/production_v2.py plan-b.json projects/cerita/render-work/b --peers plan-a.json
```

Kode keluar 2 pada --check atau revision-required.json berarti revisi wajib. Baca blockers, slop dan compare di keluaran --check atau preflight.json. Bendera slop yang memang disengaja butuh slopReason pada scene. Renderer sendiri hanya berhenti karena blockers, jadi jalankan --check lebih dulu. Jika seluruh aksen hanya pengulangan ink, rancang ulang hubungannya dengan ucapan. Pada pengakuan personal yang sengaja minim gerak, jelaskan ekspresi spesifik di direction.restraint dan lindungi waktunya di direction.quiet. Alasan ini tidak membebaskan pengulangan antarvideo. Jangan mengubah warna, nama efek atau menambah aksen acak untuk melewati pemeriksaan.

Periksa creativeReview, matteReview, motionReview, reviewPairs dan batas topik untuk setiap klip. Bandingkan frame hasil akhir pada waktu pemicu beserta frame di kedua sisinya. Periksa rambut, posisi judul, gerakan kamera, keterbacaan, titik potong, reaksi dan audio. Lakukan revisi pada penyebab masalah. Render ke folder baru dan periksa ulang. Preview boleh untuk diagnosis. Hanya kirim hasil final yang lolos pemeriksaan teknis dan tinjauan editorial, sertakan judul dan hashtag dalam satu blok per klip sesuai tahap 4.3. Jika ada keterbatasan verifikasi sebutkan dengan tepat.

Renderer memeriksa SHA-256 dan mengunduh model yang diperlukan saat online. Untuk mode offline (online=false), siapkan YuNet dengan python scripts/setup_bins.py --yunet-only dan model masking bila diperlukan dengan python scripts/video_matte.py sebelum memutus koneksi.

## Musik latar dan penutup menyambung

Lagu ada di `public/sfx/bgm_*.mp3` (daftar suasana di [sound-design-pack](sound-design-pack.md)). Jika belum ada, minta izin pengguna, lalu jalankan `python scripts/sync_asset_packs.py --bgm-only`.

1. Isi `"music"` per klip di `clips.json`, misalnya `{"track": "bgm_comedy_banter", "quiet": [[31.2, 33.0]]}`. Jangan pasang musik lewat Remotion juga.
2. Pilih lagu dari suasana cerita dan pakai lagu berbeda antar klip dalam satu batch; `render` menyebut lagu yang dipakai dua kali. Tulis `null` bila ceritanya sedih atau serius sehingga hening lebih kuat, atau bila sumbernya sudah punya musik.
3. Isi `quiet` dengan detik di klip jadi, mulai sekitar 0.3 detik sebelum punchline sampai tawanya selesai. Satu atau dua jeda cukup. Biarkan `start` kosong: musik dimulai dari bagian lagu yang tidak punya jeda sepi, dan `finish` memberi tahu bila jeda itu tetap ada.
4. `finish` menurunkan musik saat orang bicara, menaikkannya sedikit di jeda, dan menyambung akhir lagu ke awalnya. Dengarkan MP4; kalau kata sulit ditangkap, ganti lagunya.
5. Bungkus isi setiap komposisi dengan `<LoopClose how="right|left|zoom">` dari `src/components/LoopClose.tsx`, dengan watermark di dalamnya, dan ganti `how` antar klip. Sepuluh frame terakhir membawa gambar pertama masuk lagi.
6. Sisakan sekitar 0.5 detik setelah kata atau tawa terakhir supaya reaksinya tidak tertutup. `finish` memberi tahu bila gambar akhir tidak sama dengan gambar awal atau bila ujungnya terlalu lama sepi.
