# Visual lintas topik

Untuk podcast, ikuti [alur produksi dan pemeriksaan batch](podcast-workflow.md) sebelum menerapkan teknik di sini.

Ikuti [prosedur animasi orisinal](motion-v4.md) untuk setiap topik di luar katalog. Gunakan bersama [alur produksi](production-v2.md). Pakai keputusan pengguna yang sudah ada. Jangan meminta pengguna memilih library atau mesin gambar.

## Keputusan per momen

Baca [desain adaptif](adaptive-design.md) dahulu. Susun perubahan yang ingin diperlihatkan sebelum mencari benda. Langkah berikut berlaku pada momen yang memang membutuhkan aset.

1. Dengarkan premis, perubahan dan akhir cerita. Tentukan objek, tindakan, lokasi, emosi dan satu alasan visual perlu muncul. Pertahankan ekspresi pada reaksi, pengakuan pribadi atau punchline.
2. Untuk percobaan otomatis, sertakan words dan hilangkan scenes serta visuals. Periksa scenes.json per klip. Pencocokan memakai kosakata Indonesia dan Inggris, bukan pemahaman bebas atas seluruh bahasa. Konteks olahraga memakai jalur khusus. Jalur umum memilih hingga tiga insert menurut durasi dengan jarak minimal 10 detik. Istilah sensitif tertentu menghentikan pemilihan otomatis agar agen memeriksa konteks. Jangan menciptakan bukti peristiwa nyata.
3. Jika review.json memuat visualReview atau hasil kurang cocok, agen harus menyelesaikan keputusan sebelum menyerahkan hasil. Untuk topik baru, pilih kata kunci objek generik yang aman dibagikan, arahkan pencarian dengan visuals dan buat fallbackLayers khusus cerita. Jika visual tidak membantu, isi scenes dengan [] secara sadar. Jika aset salah, jangan pakai ulang hasil hanya karena judul cocok. Buang pilihan itu dari plan, pakai layers langsung atau buat video orisinal.
4. Cek gerak awal, puncak, kontak fisik dan pemulihan pada tempo asli. Komposisikan objek di atas subtitle. Hindari kartu, ikon melayang tanpa konteks, animasi yang sama berulang atau gerakan yang tidak diceritakan. Bandingkan antar-klip. Jangan menyatakan foto bergerak sebagai animasi karakter.
5. Kunci hasil yang sudah ditinjau dengan menyalin isi scenes.json ke scenes di plan final bila perlu. Biarkan file aset preview tetap ada. Ubah src menjadi relatif jika berpindah mesin. Periksa credit pada aset, pastikan sumber dan hak penggunaan sesuai, simpan atribusi yang diperlukan. Jangan ikut membagikan path lokal atau data privat dalam laporan publik.

## Pemilihan dan privasi

- Urutan prioritas ialah scenes eksplisit, visuals arahan agen, lalu pencocokan words. Pakai satu jalur. Tambahkan library di tingkat plan atau clip untuk gambar JPEG, PNG atau WebP milik pengguna atau yang berizin. Contoh `"library":[{"src":"assets/bambu.jpg","tags":["angklung","bamboo instrument"]}]`. Tag bebas dicocokkan lokal. Library bukan tempat memasukkan URL.
- Jika ada animasi lokal yang cocok, otomatisasi dapat menggambarnya langsung. Jika tidak, pencarian Openverse aktif secara default untuk objek dalam kamus publik atau query eksplisit. Hanya kata kunci objek yang dikirim. Jangan isi query dengan kutipan, identitas orang, lokasi pribadi atau kata kunci rahasia. Set `"online":false` pada plan atau klip untuk proyek offline. Jangan aktifkan kembali jika pengguna meminta offline.
- Hasil pencarian dibatasi ke gambar berlabel CC0 atau PDM, judul mengutamakan subjek yang dicari dan hanya menerima keterangan tambahan terbatas, penanda mature bernilai false, HTTPS pada host yang diizinkan, ukuran dan kontras memadai. Maksimal tiga pencarian per klip. Pemeriksaan metadata tidak menjamin gambar relevan atau status hak. Periksa foto dan halaman asal. Foto memakai gerak kamera. credits.json menyimpan referensi, pembuat, lisensi dan hash aset eksternal. Gambar unduhan berada di folder kerja klip.
- Untuk penggunaan daring pertama, periksa hasil preview. Jika jaringan gagal, tidak ada kecocokan, atau hasil perlu diganti, gunakan aksi lokal atau gambar orisinal. Tanpa fallback, permintaan visuals eksplisit berhenti dengan pesan agar agen membuat insert. Tanpa kecocokan, V4 membuat adegan atau meminta agen menggambar sendiri. Periksa visualReview pada footage yang sensitif, terlalu pendek atau tanpa kata.

## Arahan agen untuk tema apa pun

Pada klip, at adalah waktu kata atau aksi dalam detik sesudah edit. Contoh ini mencari foto kincir dan menggambar baling-baling jika foto tidak tersedia.

```json
{
  "visuals": [{
    "at": 4.2,
    "duration": 3.4,
    "query": "paper pinwheel",
    "fallbackLayers": [
      {"color":"#80532A","points":[[0,0],[0,220]],"stroke":10,"keys":[[0,270,330,1,0]]},
      {"color":"#F28158","points":[[-120,-32],[120,32],[120,-32],[-120,32]],"keys":[[0,270,330,1,0],[1,270,330,1,630]]},
      {"color":"#56BFBA","points":[[-120,-32],[120,32],[120,-32],[-120,32]],"keys":[[0,270,330,1,90],[1,270,330,1,720]]}
    ]
  }]
}
```

- layers menggambar langsung di atas footage. fallbackLayers dipakai jika pencarian gagal. Tiap layer merupakan poligon lokal berwarna #RRGGBB atau garis jika stroke positif. keys berisi [progres 0–1, x, y, skala, derajat] berurutan, koordinat kanvas 540×960, rotasi terhadap titik lokal [0,0]. Satu key menahan posisi. Gunakan beberapa key untuk ancang-ancang, perubahan arah dan akhir gerak. Durasi 1–12 detik, hingga 96 layer, 64 key per layer. Lihat contoh lengkap di scripts/demo_topics.py.
- Gunakan action untuk adegan yang sudah tersedia. Pilih drive, eruption, summit, brew, save, grow, orbit, flight, tide, pages, network, sound, clock, rain, mist atau fold. Contoh `"visuals":[{"at":5,"action":"drive","jump":true}]` hanya jika kendaraan memang melompat. Tanpa jump, kata di sekitar momen menentukan lompatan. Jika action dan query tersedia, cari gambar terlebih dahulu dan gunakan action bila pencarian gagal.
- Buat adegan baru dengan layer atau animasi lokal yang sesuai konteks. Untuk anatomi detail, fisika kompleks, peta akurat atau 3D gunakan Blender, Remotion atau mesin lain lalu masukkan MP4 lokal 30 fps melalui scenes dengan effect video. Jangan menambahkan tanda simulasi, watermark bawaan, teks duplikat atau kartu.
- Untuk pengujian, jalankan `python scripts/demo_topics.py projects/topics` lalu `python scripts/production_v2.py projects/topics/topics-1.json projects/topics/render-work/topics-1`. Ulangi untuk topics-2 dan topics-3. Ketiga plan offline. Plan online.json mencoba pencarian publik untuk coffee dengan fallback brew.
