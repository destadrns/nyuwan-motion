# Nyuwanlex: Animation Styles Pack (10 Gaya 2D/3D Warna-Warni)

Untuk podcast, ikuti [alur produksi dan pemeriksaan batch](podcast-workflow.md) sebelum menerapkan teknik di sini.

Diadaptasi & terintegrasi utuh dari `artemnovitckii/claude-animation-skills` (**MIT License** — lihat `animations/LICENSE`).
Semua aset, template HTML (GSAP / Three.js), font OFL (`Inter`, `Inter Tight`, `JetBrains Mono`, `Pixelify Sans`, `Poppins`, `Lora`), dan dua engine explainer penuh berada di `<NYUWANLEX_ROOT>/animations/`.

> **Setup Sekali Per Mesin (otomatis jalan lewat `install.ps1` / `install.sh`):**
> - Windows: `powershell -ExecutionPolicy Bypass -File animations\kit\setup.ps1` (tambah `-Voice` jika butuh Kokoro TTS + Parakeet lokal ~1 GB)
> - macOS/Linux: `bash animations/kit/setup.sh` (tambah `--voice` opsional)

---

## 1. Dua Cara Memakai Animation Styles Pack

### A. Mode Standalone Reel (Tanpa Video Sumber)
Cocok untuk membuat short 9:16 langsung dari topik, skrip, atau angka:
1. Baca panduan spesifik gaya yang dipilih di `<NYUWANLEX_ROOT>/animations/styles/<style>/SKILL.md`.
2. Tulis file spec JSON (misal `projects/<slug>/spec.json`).
3. Render cepat atau ambil still verifikasi:
   ```bash
   # Quick snapshot check (PNG)
   python animations/styles/<style>/build.py projects/<slug>/spec.json --snap 1.2,2.8
   # Full render (1080x1920 MP4 + contact sheet safe-zone .sheet.jpg)
   python animations/styles/<style>/build.py projects/<slug>/spec.json
   ```
   *(Opsional kustomisasi adegan baru dengan gaya yang sama: salin `template.html` ke samping `spec.json`, ubah adegan GSAP/Three.js, lalu set `"template": "my-scene.html"` di `spec.json`.)*

### B. Mode Hybrid Cutaway di Dalam `TalkingHead` (`adaptive-clip-cutaway`)
> **ATURAN KERAS ANTI-SLOP:** DILARANG menempelkan template default abstrak kosong (`minimalistic-graphics` batang garis polos + titik hitam, `dan-koe` garis pohon polos) ke dalam podcast cerita manusia/komedi/refleksi! Setiap cutaway wajib 100% relevan dengan objek nyata ucapan pembicara — **WAJIB salin & kustomisasi `template.html`** (ubah bentuk, warna, ilustrasi, & tipografi sesuai topik) atau gunakan aset ilustrasi/prop nyata (`image-generator` + `make_prop.py` / `fetch_assets.py`).

Untuk membuat klip podcast/YouTube terasa jauh lebih hidup, berwarna, dan tidak monoton:
1. Render potongan 2.5–4.5 detik (atur `"out": "../../../public/media/<cutaway>.mp4"` atau salin MP4 ke `public/media/<cutaway>.mp4`).
2. Pasang di `overlays` pada `projects/<slug>/project.json` — otomatis masuk & keluar dengan transisi broadcast mulus (`SceneTransition`) dan audio pembicara tetap mengalir:
   ```json
   {
     "startSec": 18.0,
     "endSec": 21.8,
     "type": "adaptive-clip-cutaway",
     "clipSrc": "media/route-gym.mp4",
     "transition": "color-sweep",
     "mood": "neutral",
     "tag": "RUTE 2,8 KM"
   }
   ```
   *(Tetap patuhi batas durasi cutaway full-screen `2.5–4.5 detik` agar 70–80% durasi klip tetap menampilkan pembicara.)*

---

## 2. Katalog 8 Quick Styles (`animations/styles/<style>/build.py`)

| Style | Mesin | Visual & Suasana Warna | Cocok Untuk Topik | Field Spec Utama (`DEFAULTS`) |
| :--- | :--- | :--- | :--- | :--- |
| **`kurzgesagt`** | GSAP 2D | Luar angkasa ungu-indigo bercahaya (`#140c3f`), planet vektor datar bersisi bayangan + halo glow, pil label warna cerah | Sains, luar angkasa, perbandingan skala besar, edukasi viral | `lines` (1–3 kalimat), `tag` (pil payoff <=18 char) |
| **`map-route`** | Three.js 3D | Kota 3D putih isometrik, garis rute biru menyala menggambar sendiri + kamera mengikuti, pin jatuh, kartu ETA & jarak | Travel, perjalanan, bisnis lokal, geopolitik, cerita lokasi | `destination`, `minutes`, `distance`, `unit`, `places` (5 nama), `accent` (`#hex`), `seed` |
| **`breakdown`** | Three.js 3D | Objek 3D terurai lapis demi lapis (*exploded view*) dengan garis penunjuk bernomor & aksen koral | Review gadget, arsitektur sistem, bedah komponen, anatomi produk | `title`, `subtitle`, `labels` (`[[nama, detail], ...]`), `time`, `date`, `accent` |
| **`graph`** | GSAP 2D | Grafik garis Swiss minimalis super tajam dengan angka besar menghitung naik bersama ujung kurva (mode terang/gelap) | Pertumbuhan follower, finansial, saham, metrik bisnis, progres | `label`, `values` (array angka), `labels` (axis X), `final`, `prefix`, `suffix`, `decimals`, `dark` |
| **`low-poly`** | Three.js 3D | Estetika 3D retro era PS1: piksel chunky, vertex bergoyang organik, salju/cahaya hangat, subtitle kuning klasik | Cerita nostalgia, sejarah, kisah nyata emosional, fiksi singkat | `lines` (1–2 baris), `sign`, `prev`, `next`, `snow` (`true/false`) |
| **`minecraft`** | Three.js 3D | Dunia voxel warna-warni yang membangun diri blok demi blok dengan tekstur piksel prosedural & jendela menyala | Gaming, analogi membangun kebiasaan/bisnis dari nol, storytelling santai | `lines` (1–2 baris) |
| **`dan-koe`** | GSAP 2D | Seni garis tipis kontras tinggi hitam-putih: satu titik tumbuh menjadi pohon keputusan bercabang dengan ujung menyala | Filosofi, mindset, keputusan hidup, produktivitas, self-improvement | `lines` (1–2 baris), `depth` (cabang), `seed`, `light` (`true/false`) |
| **`minimalistic-graphics`** | GSAP 2D | Anak tangga garis tipis naik bertahap + bola putih melompat dan meraih orbit bintang di puncak | Kebiasaan kecil (*atomic habits*), konsistensi, kutipan reflektif | `lines` (1–2 baris), `steps` (jumlah tangga), `light` (`true/false`) |

> **Preview Visual Referensi:** Lihat [five-styles.jpg](../../animations/docs/five-styles.jpg) dan [skills.jpg](../../animations/docs/skills.jpg).

---

## 3. Dua Full Explainer Engines (Reel Cerita Penuh)

| Engine | Lokasi | Kekuatan Utama | Kapan Dipakai |
| :--- | :--- | :--- | :--- |
| **`stick-figure`** | `animations/styles/stick-figure/` | Dunia kartun cerah berwarna, rig karakter stick-figure berekspresi (`chars.js`, `env.js`, `shots.js`, `warp.js`), transisi whip, caption 1–2 kata, dan musik/SFX prosedural (`audio.py`). | Video edukasi ringan, sejarah kocak, explainer cerita 25–45 detik. |
| **`zach-d-films`** / **`zach-3d-films`** | `animations/styles/zach-d-films/` | Engine Three.js kartun 3D bergaya "what if" (`human.js`, `materials.js`, `props.js`, `shots.js`, `textures.js`, `render.mjs`), slow-motion impact, riak gelombang merah, dan caption tersinkron voiceover (`captions.py`). | Video "bagaimana jika / bisa nggak X menahan Y", mekanisme fisik/medis 3D. |

### Utilitas Helper Bersama (`animations/kit/anim.py`)
```bash
# Buat contact sheet 6 frame dengan garis merah safe-zone Instagram/Reels
python animations/kit/anim.py sheet output/anim.mp4 output/anim.sheet.jpg 6
# Ambil 1 still PNG/JPG pada detik tertentu
python animations/kit/anim.py still output/anim.mp4 2.5 output/still.jpg
```
