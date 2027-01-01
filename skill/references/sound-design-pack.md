# Nyuwanlex: Adaptive Real CC0 Sound Design & BGM Pack (`soundza/soundkit` + 1,111+ CC0 BGM)

Untuk podcast, ikuti [alur produksi dan pemeriksaan batch](podcast-workflow.md) sebelum menerapkan teknik di sini.

Sound motion dan musik latar **WAJIB cocok dengan dunia visual & aksi animasi** — utamakan **foley rekaman asli CC0-1.0** di `public/sfx/real/` (`soundza/soundkit`) lewat `scripts/sfx_director.py` atau `resolveRealSfx()` di `src/components/KineticMotionKit.tsx`. **Jangan memakai beep sintetis lama (`public/sfx/*.wav`) sebagai default**; simpan `scripts/generate_sfx.py` hanya sebagai cadangan offline bila tidak ada internet.

```bash
python scripts/fetch_assets.py soundza --exact book-page-flip --out public/sfx/real/paper_flip.wav
python scripts/sfx_director.py --self-check   # Verifikasi 38 WAV asli CC0, RMS, peak, dan syncMs
python scripts/sync_asset_packs.py            # 8 track real recorded CC0-1.0 BGM MP3 (-18 LUFS) + Lottie
```

## 0. Peta Suara Kontekstual Real CC0 (`public/sfx/real/manifest.json`)

Setiap suara memiliki **`syncMs`** agar transien/puncak suara mendarat **tepat pada frame cut/benturan** (`startSec = max(0, hitSec - syncMs / 1000)`):

| Gaya / Konteks | `transition` | `card-enter` / UI | Aksi Spesifik | Impact / Payoff |
| :--- | :--- | :--- | :--- | :--- |
| **`liquid-glass` (A)** | `glass_sweep` (`sync 320ms`) | `glass_swipe`, `glass_tap`, `glass_notif` | `glass_chime` (`metric-lock`, gelas asli) | `deep_sub_drop` |
| **`halftone-riso` (B)** | `cloth_swish` | `paper_flip` (`sync 499ms`) | `camera_shutter` (`snapshot`, `sync 503ms`), `key_clack` (`tab-tick`), `paper_tear` | `bass_thump` |
| **`cinema-mono` (D)** | `air_whoosh` (`sync 71ms`) | `key_clack` (pelan `0.14`) | `key_clack` (`clock-tick`) | `bass_thump` (`stamp-slam`), `deep_sub_drop` (`verdict`) |
| **`neo-brutal` (C, opsional)** | `brutal_punch` | `switch_click` (saklar mekanis) | `switch_click` (`clock-tick`) | `brutal_hit` (`stamp-slam`) |
| **Prop Literal** *(hanya saat objek tampil)* | — | — | `money_jingle` (koin asli), `register_shut` (laci kasir), `finger_snap` | — |
| **Kejadian dalam cerita** *(hanya saat itu yang terjadi di layar atau ucapan)* | `vinyl_rewind` (`RewindOpen`, kilas balik), `bamboo_swoosh` (ayunan) | `mouth_pop`, `space_key`, `padlock_open`, `typewriter_ding` | `ba_dum_tss` (tepat sesudah punchline), `vinyl_scratch` (cerita berbelok), `paper_crumple` (rencana batal), `balloon_pop` (harapan pecah), `wrong_buzzer`, `snare_roll` (sebelum jawaban), `magic_poof` (hilang) | `crowd_clap`, `stadium_cheer`, `cork_pop`, `oven_ding` (selesai), `fail_horn` (gagal yang lucu, jangan untuk cerita sedih) |

Aturan hemat suara: satu suara bersih per aksi, maksimal dua kali suara yang sama per klip (`sfx-repeat`), dan maksimal satu suara lucu (`ba_dum_tss`, `fail_horn`, `wrong_buzzer`, `vinyl_scratch`) per klip, jangan memutar `radar_scan` / `cash_register` / `clock_tick` sintetis jika objek atau gaya visual tidak membutuhkannya. Volume di bawah suara pembicara disetel berdasarkan RMS aktual (`0.14–0.34` untuk UI/transisi, `0.40–0.46` hanya untuk `brutal_hit` ber-RMS rendah).

---

## 1. 6 Profil Sound Design Adaptif (Pilih Sesuai Gaya Visual Clip)

| Profil | Cocok untuk Visual / Gaya | Transisi Masuk/Keluar | Pop / Aksen / Fakta | Payoff / Klimaks | Rekomendasi `bgBed.kind` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`editorial`** | `editorial-ivory`, `swiss-amber`, `living-news-reel`, dokumenter Vox/Johnny Harris | `paper_flip`, `paper_tear`, `whoosh` | `shutter_snap`, `typewriter_clack`, `marker_scribble`, `clock_tick` | `vinyl_drop`, `chime`, `thud` | `bed_editorial_room` atau `bed_documentary_marimba` (`vol: 0.10`) |
| **`cartoon`** | `cartoon-pop`, `stick-figure`, `living-chat-convo`, komedi/banter/podcast santai | `cartoon_zip`, `whip_crack` | `boing`, `bubble_pop`, `woodblock`, `pop` | `comedy_ding`, `sparkle` | `bed_comedy_pizzicato` atau `bed_lofi_warm` (`vol: 0.11`) |
| **`cosmic`** | `kurzgesagt-cosmos`, `anim-kurzgesagt`, sains, psikologi, ruang angkasa | `cosmic_swell`, `laser_sweep` | `sonar_ping`, `orbit_pulse`, `star_twinkle` | `crystal_chime`, `sparkle` | `bed_cosmic_drone` atau `bed_cinematic_strings` (`vol: 0.12`) |
| **`tech`** | `arsip-kertas`, `cobalt-studio`, `living-search-scan`, `growth-chart`, bisnis/data | `servo_slide`, `radar_scan`, `whoosh` | `glass_tap`, `notif_double`, `coin_clink`, `click` | `cash_register`, `chime` | `bed_cyber_synth` atau `bed_documentary_marimba` (`vol: 0.10`) |
| **`retro`** | `bahari-malam`, `minecraft`, `low-poly`, gaming, nostalgia, trivia | `crt_static`, `pixel_jump` | `voxel_place`, `pixel_coin`, `keystroke` | `retro_powerup`, `glitch` | `bed_retro_chiptune` atau `bed_jazz_cafe` (`vol: 0.10`) |
| **`drama`** | `senja-bara`, `monochrome-ink`, `living-rule-breaker`, plot twist, medis, peringatan | `reverse_cymbal`, `deep_whoosh`, `riser` | `heartbeat`, `tension_sting`, `glass_shatter` | `sub_boom`, `slam`, `flatline` | `bed_tension_pulse`, `bed_dark_thriller`, atau `bed_emotional_piano` (`vol: 0.11`) |

---

## 2. 12 Procedural Stereo Mood Beds (`bgBed.kind`, Siap Offline)

| Mood Bed `kind` | Nuansa & Topik Ideal |
| :--- | :--- |
| `bed_lofi_warm` | Podcast santai, obrolan hangat, lifestyle |
| `bed_cosmic_drone` | Sains, psikologi mendalam, refleksi ruang |
| `bed_tension_pulse` | Investigasi, mitos vs fakta, peringatan |
| `bed_editorial_room` | Dokumenter, arsip berita, opini tajam |
| `bed_documentary_marimba` | Explainer Vox/Johnny Harris, data & riset |
| `bed_comedy_pizzicato` | Roasting, komedi, cerita lucu, banter |
| `bed_emotional_piano` | Curhat, keluarga, perjalanan hidup, haru |
| `bed_cyber_synth` | Teknologi, AI, startup, sistem modern |
| `bed_retro_chiptune` | Gaming, nostalgia, budaya pop, trivia |
| `bed_cinematic_strings` | Prestasi besar, kemenangan, klimaks heroik |
| `bed_jazz_cafe` | Podcast malam, obrolan santai dewasa, kopi |
| `bed_dark_thriller` | Plot twist gelap, kriminal, bahaya medis |

---

## 3. 1,111+ Real Recorded CC0-1.0 BGM (`bgm.src` via `SoundSafari/CC0-1.0-Music`)

### 8 Track Starter Pack Siap Pakai (`public/sfx/bgm_catalog.json`)
| File (`bgm.src`) | Mood / Cocok Untuk |
| :--- | :--- |
| `sfx/bgm_comedy_banter.mp3` | Komedi, roasting, banter podcast |
| `sfx/bgm_doc_mystery.mp3` | Dokumenter, investigasi, misteri |
| `sfx/bgm_action_pulse.mp3` | Olahraga, debat panas, energi tinggi |
| `sfx/bgm_warm_waltz.mp3` | Emosional, keluarga, refleksi hangat |
| `sfx/bgm_jazz_lounge.mp3` | Podcast malam, obrolan chill, jazz |
| `sfx/bgm_adventure_upbeat.mp3` | Travel, motivasi, pertumbuhan, milestone |
| `sfx/bgm_guitar_chill.mp3` | Lo-fi santai, lifestyle, cerita kasual |
| `sfx/bgm_dark_cinematic.mp3` | Drama, peringatan medis, plot twist |

### Cari & Unduh On-Demand dari 1,111+ Lagu CC0-1.0 (Zero API Key)
```bash
# Cari berdasarkan mood/instrumen (freepd + chosic + pixabay CC0)
python scripts/fetch_assets.py bgm "guitar" --limit 10
python scripts/fetch_assets.py bgm "suspense" --source freepd --limit 8

# Download & otomatis normalisasi -18 LUFS 48kHz stereo MP3 + fade in/out
python scripts/fetch_assets.py bgm "jazz" --download-first --max-sec 90 --out public/sfx/bgm_custom_jazz.mp3
```

---

## 4. Real Recorded CC0 Foley (`scripts/fetch_assets.py sfx`)

```bash
python scripts/fetch_assets.py sfx "camera shutter" --limit 6
python scripts/fetch_assets.py sfx "camera shutter" --download-first --max-sec 3.0 --out public/sfx/custom_shutter.wav
```

### Contoh Mixing di `project.json`
- `SfxTrack` otomatis menduck SFX (`0.44x`) di bawah suara pembicara. Atur `sfx[].volume: 0.45..0.75`.
- Gunakan **salah satu** dari `bgm` (real CC0 MP3, `volume: 0.09..0.14`) ATAU `bgBed` (procedural stereo bed, `volume: 0.08..0.13`) — jangan menumpuk keduanya bersamaan.
```json
"bgm": { "src": "sfx/bgm_comedy_banter.mp3", "volume": 0.11 },
"sfx": [
  { "sec": 2.4, "kind": "cartoon_zip", "volume": 0.62 },
  { "sec": 5.8, "src": "sfx/custom_shutter.wav", "volume": 0.6, "durationSec": 2.5 },
  { "sec": 9.2, "kind": "comedy_ding", "volume": 0.58 }
]
```
