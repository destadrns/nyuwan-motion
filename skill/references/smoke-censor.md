# Sensor & Tracking Rokok (`smoke_censor.py`)

Satu-satunya rujukan resmi sensor rokok, kretek, vape/pod, dan puntung menyala (berlaku untuk batch Remotion maupun V2).

## Aturan Keras (Anti-Lolos)

1. **Hapus batangnya saja — jangan blur satu tangan/wajah.** Batang rokok/vape ditambal warna sekitarnya (`heal`), sehingga jari dan wajah tetap tajam. Jangan pernah menaruh gumpalan blur di atas wajah.
2. **Kerjakan tepat sesudah `cut`, sebelum `video_matte.py`, `preview`, dan `render`.** Semua turunan (`fg.webm`, still, MP4) wajib lahir dari klip `9:16` yang sudah bersih.
3. **Dilarang menulis `"smoke": {}` tanpa membuka bukti visual.** Wajib buka `render-work/hands-<klip>.jpg` (serta halaman `-2.jpg`, dst.) dan cek shot pembicara di `shots-<klip>.jpg`.
4. **Cek tangan DAN mulut.** Lembar `hands-<klip>.jpg` menampilkan dua jenis baris:
   - **Label hijau (`1`, `2?`)**: tangan hasil MediaPipe (`?` = terdeteksi batang putih `>= 2` frame).
   - **Label cyan (`M5`, `M5?`)**: area bibir/mulut saat ada batang di bibir atau tangan mendekati mulut (hisapan rokok/vape).
5. **Nol celah tak terverifikasi.** Setelah `apply`, `clip_kit.py render` **menolak** klip yang masih punya `gaps` atau `residual` di `smoke-audit.json` sampai celah ditutup dengan `marks` — atau benar-benar kosong di `smoke-<klip>.jpg` lalu diberi `"verified": true`.

## Peta Keputusan (4 Kasus)

| Kasus di `hands-<klip>.jpg` / `shots-<klip>.jpg` | Cara Menutup di `clips.json` |
|---|---|
| **1. Rokok putih di tangan / bibir** dengan **kotak hijau tepat di batang** | Masukkan nomor barisnya ke `"hands": [4, 11]` (berlaku untuk baris tangan maupun baris mulut `M#`). Pelacakan otomatis mengunci posisi relatif jari untuk melewati ayunan cepat & lampu hangat. |
| **2. Rokok gelap / kretek / vape / pod / filter / tanpa kotak hijau** (atau kotak jatuh di kuku/kemeja) | **Jangan** masukkan ke `"hands"`. Jalankan `look` pada frame tajam, baca kedua ujung batang (termasuk filter & bara), lalu tulis `"marks": [[detik, x1, y1, x2, y2], ...]`. Tracker otomatis beralih ke mode korelasi tekstur (tidak butuh kertas putih). |
| **3. Rokok di asbak / meja / diam tanpa tangan** | Jalankan `look` pakai `detik,x,y`, lalu tulis `"marks": [[detik, x1, y1, x2, y2], ...]`. Bila satu shot punya dua rokok, tambahkan angka ke-6 (`1` atau `2`) sebagai ID objek. |
| **4. Benda bukan batang** (bungkus rokok / korek gas mencolok) | Pakai `"add": [[detik, x, y, radius], ...]` dengan radius sekecil mungkin dan pastikan tidak menyentuh wajah. |

## Alur Wajib 5 Langkah

### 1. Scan tangan & mulut
```sh
python scripts/clip_kit.py smoke <id>
```
Buka `projects/<id>/render-work/hands-<klip>.jpg` (dan `-2.jpg` bila ada) plus `shots-<klip>.jpg`.

### 2. Ambil koordinat presisi untuk yang terlewat (`look`)
Jika ada rokok tanpa kotak hijau (kretek, vape, hisapan di bibir, asbak, atau celah lacak):
```sh
python scripts/smoke_censor.py look projects/<id>/render-work/cut/<klip>-916-smoke.mp4 projects/<id>/render-work/cut/<klip>-hands.json projects/<id>/render-work/look-<klip>.jpg --at 26.3 38.4,130,1690
```
- Pakai `<klip>-916.mp4` bila `<klip>-916-smoke.mp4` belum ada; bila sudah ada, **wajib** pakai `-916-smoke.mp4` (gambar asli belum ditambal).
- `detik` saja memotret semua tangan/mulut pada detik itu; `detik,x,y` memotret titik bebas (mis. asbak/bibir).
- Baca `(x1, y1)` dan `(x2, y2)` dari penggaris hijau, mencakup **ujung filter sampai ujung bara**.

### 3. Tulis keputusan di `projects/<id>/clips.json`
Contoh lengkap:
```json
"smoke": {
  "hands": [4, 11],
  "marks": [
    [26.3, 217, 1657, 262, 1687],
    [38.4, 112, 1675, 168, 1702, 2]
  ]
}
```
Klip bersih tanpa rokok/vape di seluruh durasi ditulis `"smoke": {}`.

### 4. Terapkan & baca laporan audit kebocoran
```sh
python scripts/clip_kit.py smoke <id>
```
Perhatikan output audit:
- `LEAK gaps=[[a, b, hand]]`: ada rentang kosong di tengah lintasan tangan terpilih -> jalankan `look` di tengah rentang `(a+b)/2`, tambah 1 entri `marks`, jalankan `smoke` lagi.
- `LEAK residual=[[t, hand]]`: sisa putih batang masih terdeteksi sesudah tambal -> tambah `marks` di detik `t` (perlebar ujung-ke-ujung), jalankan `smoke` lagi.
- `unselected=[...]`: ada tangan `?` atau baris mulut `M#` yang belum dipilih -> pastikan memang bukan rokok.

### 5. Buka `smoke-<klip>.jpg` & verifikasi akhir
- **Baris atas (angka kuning)**: frame yang sudah ditambal. Pastikan nol sisa putih/filter/bara dan jari/wajah utuh.
- **Baris bawah (angka merah)**: prioritas **celah (gap)** di rentang tangan terpilih lalu frame tak ditambal di shot yang sama. Bila rokok masih terlihat di frame merah mana pun, tambah `marks` di detik itu dan ulangi langkah 4.
- Jika semua frame merah memang benar-benar tanpa rokok (mis. tangan turun ke bawah meja atau rokok sudah ditaruh di luar frame), tambahkan `"verified": true` di objek `"smoke"` agar `render` boleh lanjut.
- Saat meninjau MP4 final (`rev-<klip>.jpg` + tonton utuh), cek ulang momen gerak cepat tangan dan 0,3 detik setelah setiap pergantian kamera.

## Pemakaian di Jalur V2 (Standalone)

Untuk plan V2 di luar `clip_kit.py`, jalankan langsung pada klip 9:16 sebelum render overlay/matte:
```sh
python scripts/smoke_censor.py scan clip-916.mp4 hands.json hands.jpg --cuts track.json
python scripts/smoke_censor.py apply clip-916.mp4 clean-916.mp4 hands.json --hands 4 --marks 26.3,217,1657,262,1687
```
Saat memilih momen podcast, utamakan potongan yang rokoknya jarang muncul di depan wajah agar hasil tambalan tetap bersih.
