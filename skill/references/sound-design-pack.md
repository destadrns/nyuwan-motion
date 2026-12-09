# Nyuwanlex: Adaptive Sound Design Pack (48 Stereo SFX + 4 Mood Beds + CC0 Real Foley)

Sound motion **WAJIB cocok dengan dunia visual & topik video** — jangan memakai `whoosh`/`pop`/`slam` generik yang sama untuk semua video! Semua 52 aset bawaan dihasilkan dalam format **48kHz Stereo WAV** ke `public/sfx/` lewat `python scripts/generate_sfx.py`.

---

## 1. 6 Profil Sound Design Adaptif (Pilih Sesuai Gaya Visual Clip)

| Profil | Cocok untuk Visual / Gaya | Transisi Masuk/Keluar | Pop / Aksen / Fakta | Payoff / Klimaks | Ambient Bed (`bgBed.kind`) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`editorial`** | `editorial-ivory`, `swiss-amber`, `dan-koe`, kertas arsip, dokumenter Vox/Johnny Harris | `paper_flip`, `paper_tear`, `whoosh` | `shutter_snap`, `typewriter_clack`, `marker_scribble`, `clock_tick` | `vinyl_drop`, `chime`, `thud` | `bed_editorial_room` (`vol: 0.10`) |
| **`cartoon`** | `cartoon-pop`, `stick-figure`, `fresh-bounce`, animasi ceria/komedi/edukasi ringan | `cartoon_zip`, `whip_crack` | `boing`, `bubble_pop`, `woodblock`, `pop` | `comedy_ding`, `sparkle` | `bed_lofi_warm` (`vol: 0.11`) |
| **`cosmic`** | `kurzgesagt-cosmos`, `kurzgesagt`, sains, psikologi, ruang angkasa, perbandingan skala | `cosmic_swell`, `laser_sweep` | `sonar_ping`, `orbit_pulse`, `star_twinkle` | `crystal_chime`, `sparkle` | `bed_cosmic_drone` (`vol: 0.12`) |
| **`tech`** | `clean-citrus`, `cobalt-studio`, `breakdown`, `map-route`, `graph`, finansial, bisnis, gadget | `servo_slide`, `radar_scan`, `whoosh` | `glass_tap`, `notif_double`, `coin_clink`, `click` | `cash_register`, `chime` | `bed_lofi_warm` (`vol: 0.09`) |
| **`retro`** | `arcade-pixel`, `minecraft`, `low-poly`, gaming, nostalgia, tech trivia | `crt_static`, `pixel_jump` | `voxel_place`, `pixel_coin`, `keystroke` | `retro_powerup`, `glitch` | `bed_lofi_warm` (`vol: 0.10`) |
| **`drama`** | `noir-crimson`, `monochrome-ink`, `zach-d-films`, kesehatan, plot twist, peringatan keras | `reverse_cymbal`, `deep_whoosh`, `riser` | `heartbeat`, `tension_sting`, `glass_shatter` | `sub_boom`, `slam`, `flatline` | `bed_tension_pulse` (`vol: 0.11`) |

### Aturan Mixing & Penempatan
- `SfxTrack` otomatis menduck SFX (`0.44x`) di bawah suara pembicara. Atur `volume: 0.45..0.75` pada `sfx[]`, dan tambah `durationSec: 2.0` bila memakai cue panjang (`sub_boom`, `cosmic_swell`, `reverse_cymbal`, atau custom WAV).
- `bgBed` (opsional) memberi tekstur atmosfer halus (`volume: 0.08..0.14`) agar latar tidak terasa kering saat transisi ke cutaway warna-warni, dengan fade-in `0.6s` dan fade-out `0.8s` otomatis.

---

## 2. Ambil Real Recorded CC0 Foley Tanpa Batas (`scripts/fetch_assets.py sfx`)

Jika topik video butuh efek suara nyata spesifik (misal suara kamera DSLR asli, hujan, ketukan kayu, sirene, mesin ketik antik, keramaian, mesin mobil, dering telepon):

```bash
# 1. Cari audio CC0 / open-license di Wikimedia Commons (tanpa API key!)
python scripts/fetch_assets.py sfx "camera shutter" --limit 6

# 2. Download & otomatis konversi ke 48kHz stereo WAV ter-normalisasi di public/sfx/
python scripts/fetch_assets.py sfx "camera shutter" --download-first --max-sec 3.0 --out public/sfx/custom_shutter.wav
```

Pakai langsung di `project.json` lewat field `src`:
```json
"bgBed": { "kind": "bed_cosmic_drone", "volume": 0.11 },
"sfx": [
  { "sec": 2.4, "kind": "cosmic_swell", "volume": 0.65 },
  { "sec": 5.8, "src": "sfx/custom_shutter.wav", "volume": 0.6, "durationSec": 2.5 },
  { "sec": 9.2, "kind": "crystal_chime", "volume": 0.6 }
]
```
