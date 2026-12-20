# Adegan orisinal yang layak tayang

Untuk podcast, ikuti [alur produksi dan pemeriksaan batch](podcast-workflow.md) sebelum menerapkan teknik di sini.

Mulai dari hubungan yang ingin dipahami penonton. Pilih dua alternatif, pertahankan alasan pilihan di direction.art. Buka scripts/stage3d.frag dan scripts/drawbridge.glsl untuk memahami API. Buat file .glsl orisinal di folder kerja klip untuk interaksi baru. Contoh jembatan hanya menunjukkan teknik. Jangan mengulang objek, alur, warna atau latar contoh kecuali dibutuhkan dialog. Untuk informasi abstrak, pertimbangkan tipografi presisi, footage atau diagram berdimensi dengan logika visual yang benar. Hindari kartu. Perhatikan permintaan pengguna soal gaya dan suara.

## Prosedur untuk adegan fisik

Gunakan OpenGL 3.3 lewat moderngl dari requirements. Shader hanya dari kode tepercaya yang ditulis sendiri. Jalankan dari root. Ganti durasi sesuai sisipan.

```text
python scripts/stage3d.py projects/job/scene.glsl projects/job/draft.mp4 4.8 --width 360
python scripts/stage3d.py projects/job/scene.glsl projects/job/scene.mp4 4.8
```

Mesin menyediakan perspektif, bayangan kontak, pantulan lingkungan, pencahayaan tepi dan tekstur halus. Di file adegan cukup definisikan tiga fungsi GLSL berikut tanpa #version.

- camera(out vec3 eye,out vec3 look,out vec3 key,out float lens) mengisi posisi kamera, titik pandang, arah sumber cahaya dan panjang fokus relatif. Sumbu Y ke atas. Mulai di z positif. Rentang horizontal di target sekitar dua kali jarak kamera dibagi lens. Sisakan area subtitle di bawah.
- backdrop(vec3 ray) mengembalikan vec3 RGB untuk latar dan pantulan. Gunakan arah sinar, kedalaman, dan respons terhadap cahaya. Animasi sekunder relevan seperti bayangan bergerak, jarum kecil atau pantulan sudah cukup. Hindari latar yang hanya berupa gradasi statis.
- mapScene(vec3 p) mengembalikan vec4 berisi jarak ke permukaan terdekat dan RGB. Mulai vec4 h=vec4(50.). Gunakan add(h,box(p,vec3(.5),.04),warna) atau sphere, rod, cylinder sepanjang sumbu Y. rot(radian) memutar titik lokal. Parameter u bergerak dari 0 sampai 1 dan t dalam detik. Gunakan jarak konservatif untuk menghindari lubang. Periksa tiga sudut atau fase dalam draft. Koreksi penetrasi, engsel yang lepas dan sorot berlebihan.

## Syarat hasil

1. Setiap benda utama perlu siluet, detail fungsional, bahan dan sambungan yang masuk akal pada ukuran ponsel. Gerakkan komponen sesuai fungsinya. Beri jeda ketika keadaan berubah. Hindari model mainan jika materi menuntut realisme. Bila OpenGL gagal gunakan renderer yang tersedia dengan standar serupa.
2. Masukkan melalui scenes dengan effect video, playback complete, src relatif terhadap plan, style unik, reason dan craft yang menjelaskan kontak, bahan serta gerak sekunder. Gunakan join blur untuk peralihan fokus, mist untuk atmosfer atau cut disertai cutReason. Saat direction.art ada, sisipan video minimal satu detik otomatis mendapat transisi fokus kecuali ada join lain.
3. Dengarkan sumber. Rancang suara yang mengikuti peristiwa. Tambahkan cues di dalam scene, misalnya [{"at":1.35,"length":0.26,"sound":"click"}]. Waktu relatif terhadap awal sisipan. Pilihan air, tap, click, motor, chime, rotor. Untuk kebutuhan lain gunakan mix dengan aset berlisensi atau suara buatan sendiri. Bila sengaja hening atau diminta audio asli, tulis silenceReason. Jangan isi jeda reaksi dengan suara.
4. Tonton atau periksa sampel sepanjang klip termasuk masuk dan keluar, dengarkan audio, baca creativeReview.inspect dan motionReview. Periksa pada ukuran asli dan ponsel. Perbaiki setiap kegagalan dan ulangi render sampai layak. Bandingkan timing dengan suara. Jangan menganggap selesainya encode sebagai persetujuan estetika.
