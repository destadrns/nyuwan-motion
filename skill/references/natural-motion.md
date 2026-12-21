# Animasi berbasis aksi

Untuk podcast, ikuti [alur produksi dan pemeriksaan batch](podcast-workflow.md) sebelum menerapkan teknik di sini.

Pakai panduan ini saat penonton perlu melihat **apa yang terjadi**. Kalau kelucuan ada di ekspresi narasumber, tahan wajahnya. Kalau satu angka sudah cukup, pakai tipografi. Kalau sebuah aset menunjukkan benda yang tepat tetapi tidak bisa melakukan aksinya, gambar bagian yang perlu bergerak.

## Sebelum menggambar

Tulis satu kalimat kerja untuk tiap sisipan. Catat siapa atau apa yang bergerak, pemicunya, benda yang terkena, dan keadaan akhirnya. Ambil waktu pemicu dari transkrip per kata dan periksa dengan audio. Untuk sampel tanpa audio, tentukan waktu demonstrasi dan sebutkan bahwa itu simulasi.

Contoh Carry — mobil diam di antara mobil dealer. Saat gigi masuk, bodi menukik ke belakang, roda menggelinding sebentar, suspensi mereda. Mobil lain diam sehingga jarak yang ditempuh terbaca. Kata “loncat” di sini berarti menyentak maju. Ban tetap menyentuh aspal.

## Cara membuat adegan

1. **Gambar siluet dan titik kontak dahulu.** Tentukan garis tanah, poros roda, engsel, ujung tali atau permukaan air. Pilih sudut kamera yang memperlihatkan perubahan. Cek siluet pada lebar 360 piksel.
2. **Pisahkan bagian menurut fungsinya.** Contoh mobil memakai roda, bodi, kaca, bayangan dan deretan kendaraan parkir. Gunakan bentuk SVG untuk ilustrasi tampak samping. Gunakan ruang 3D bila kamera perlu mengitari objek. Jangan gerakkan satu gambar utuh untuk meniru sendi, suspensi atau belahan.
3. **Gunakan satu sumber waktu.** Hitung posisi dari frame lokal dibagi fps. Pakai detik agar gerak konsisten di 30 dan 60 fps. Hitung semua bagian dari kejadian yang sama. Jangan mengakumulasi posisi tiap render atau memakai acak tanpa seed.
4. **Bedakan gerak utama dan reaksi.** Mulai saat penyebabnya terjadi. Beban dapat tertinggal sebentar lalu menyusul. Batasi pantulan sesuai bahan. Benda keras berhenti tegas, kain mengikuti tarikan. Beri jeda supaya perubahan terbaca.
5. **Jaga dunia tetap stabil.** Untuk kamera diam, kunci tanah dan benda yang diam. Kalau kamera ikut bergerak, gerakkan lapisan dekat lebih cepat daripada latar jauh. Bayangan menyentuh titik tumpu. Tambahkan detail hanya bila memperjelas bahan, skala atau tempat.
6. **Masukkan suara setelah gerak benar.** Selaraskan bunyi dengan kontak yang terlihat. Sisakan ruang untuk suara pembicara. Untuk cutaway bisu, pertahankan audio utama di komposisi induk.

## Referensi yang bisa dijalankan

[carry.tsx](../examples/carry.tsx) berisi dua komposisi vertikal 30 fps. Jalankan dari root Nyuwanlex yang dependensinya sudah terpasang. Pilih nama keluaran baru jika sudah ada file pengguna.

```sh
npx remotion render skill/examples/carry.tsx First projects/demo/render-work/carry-first.mp4 --muted
npx remotion render skill/examples/carry.tsx Jump projects/demo/render-work/carry-jump.mp4 --muted
```

**First** berlangsung 3 detik. Mobil muncul dan melambat. **Jump** berlangsung 3,6 detik. Pemicu contoh berada pada frame 43. Ubah prop `cueSec` dengan waktu kata kunci dikurangi waktu mulai sisipan. Jika pemicu terlalu dekat akhir, majukan awal aksinya hanya bila audio mendukung, atau ubah batas sisipan agar reaksi sempat selesai.

Pada Jump, perpindahan horizontal memakai kurva halus selama 0,54 detik. Sudut roda dalam radian sama dengan jarak tempuh dibagi radius pada skala layar. Bodi berputar sedikit di sekitar sumbu di antara roda. Amplitudo turun eksponensial. Roda berada di luar grup rotasi bodi. Angka ini contoh untuk sentakan pendek, bukan preset semua objek.

Untuk proyek baru, salin contoh ke `projects/<slug>/scene.tsx` agar jalur relatif ke `src/themes` tetap cocok. Ganti komponen objek, latar, ritme, teks dan palet sesuai cerita. Simpan hasil render bisu ke `public/media/<slug>-aksi.mp4`. Gunakan `adaptive-clip-cutaway` dengan `clipSrc` berupa `media/<slug>-aksi.mp4`. Periksa durasi, awal klip dan transisi di proyek induk. Jangan menyertakan rekaman pribadi atau aset tanpa izin dalam contoh bersama.

## Uji apakah prinsipnya bisa dipindahkan

| Cerita | Gerak yang harus terlihat | Tanda perlu revisi |
|---|---|---|
| Bus mengerem | Roda melambat, hidung bus turun, pegangan menggantung berayun ke depan | Seluruh bus memantul serentak atau roda terus berputar |
| Kopi hampir tumpah | Cangkir berhenti, permukaan kopi terus naik di sisi depan, gelombang mereda | Cairan menembus dinding cangkir atau ikut kaku |
| Koper jatuh dari troli | Roda melewati tepi, koper berputar, sudut menyentuh lantai sebelum sisi lainnya | Koper melayang atau bayangan ikut terangkat |

## Pemeriksaan sebelum diserahkan

- Sembunyikan label. Jika aksi tidak bisa ditebak, perbaiki pose, jarak atau urutan. Hindari menutupi masalah dengan sorotan, getaran kamera atau teks besar.
- Periksa sebelum pemicu, saat kontak, sesudah kontak dan akhir. Pada Jump lihat frame 42, 43, 47, 59 dan 95. Periksa selip roda, benda tembus, tepi terpotong, dan gerak sisa.
- Putar pada kecepatan normal dengan audio asli. Pastikan adegan tidak membocorkan lelucon dan wajah kembali tepat saat reaksi. Ikuti [pemeriksaan layar kecil](./living-motion-craft.md) dan aturan area aman di panduan utama.
- Jika gagal, revisi penyebabnya dan render ulang bagian tersebut. Laporkan hasil yang diuji serta batasnya. Saat menyimpan aset untuk dipakai ulang, sertakan kode, parameter waktu, preview, dan asal aset.
