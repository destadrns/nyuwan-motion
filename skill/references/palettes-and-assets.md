# Nyuwanlex: Palettes, Emotional Moods, Assets & Schemas

Untuk podcast, ikuti [alur produksi dan pemeriksaan batch](podcast-workflow.md) sebelum menerapkan teknik di sini.

Use [Creative Direction](creative-direction.md) for production. Legacy examples are not automatic recommendations. Use one channel palette. The current verifier takes precedence over legacy listings.

## 1. Universal 9:16 Safe Zones (`1080x1920`)

| Zone | Pixel Coordinates | Rule |
| :--- | :--- | :--- |
| Top Danger Zone | `y: 0..170` | Covered by status bar & platform tabs. |
| Top HUD / Equalizer | `y: 250..320` | Clean space for `voice-wave` or `hud-tag`. |
| Behind-Head Hero | `y: 185..540` | Align opposite the speaker (`align: "right"` if speaker is on left) so zero letters are chopped. |
| Floating Visual Stage | `y: 720..1240` | Below speaker chin, above captions. Ideal for `ecg-collapse`, `broken-habit`, `notif-stack`, `progress-card`. |
| Full-Stage Visuals | `y: 205..1540`, `left: 72`, `right: 148` | Clears right action button rail (`x > 910`). |
| Caption Zone | `y: 1310..1530`, `left: 72`, `right: 128` | Elastic word-by-word captions above bottom description bar. |
| Right Button Rail | `x: 910..1080`, `y: 820..1560` | TikTok/Shorts/Reels Like/Comment/Share buttons. Never put key numbers here. |
| Bottom Danger Zone | `y: 1560..1920` | Covered by handle, caption text, audio ticker. |

---

## 2. Adaptive Topic Palettes (Dual-Surface Light + Dark, Mandatory Per Video!)

Never hardcode `senja-bara` across every niche. Run **`python scripts/adaptive_palette.py <captions.json|text> [--frame frame.jpg]`** (mirrors `ADAPTIVE_PALETTES` + `resolveAdaptivePalette()` in `src/components/KineticMotionKit.tsx`) to pick one cohesive **Light + Dark** surface pair per video source, optionally tinting `darkBg` toward the speaker studio's ambient shadows:

| Palette Key | Niche / Topic Signals | Light Surface | Dark Surface | Primary Accent | Secondary Accent |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `finansial-editorial` | Money, business, diskon, investasi, saham | `#F4F1EA` | `#0B1612` | `#0E8A63` / `#27C492` | `#D9A441` |
| `kriminal-arsip` | Crime, misteri, horor, konspirasi, sejarah | `#EEEAE1` | `#0F0D10` | `#C8282B` / `#EC484B` | `#D4A359` |
| `teknologi-sinyal` | AI, coding, startup, software, sains | `#EFF4FA` | `#0A101D` | `#2563EB` / `#5B93FF` | `#14B8A6` |
| `olahraga-arena` | Bola, MMA, tinju, lari, gym, skor | `#F3F3EE` | `#0D0E12` | `#E12D39` / `#F4505C` | `#A3E635` |
| `psikologi-tenang` | Mental health, refleksi, keluarga, doa, sehat | `#F5EFE6` | `#0E1815` | `#3E8B6E` / `#64B998` | `#D47A53` |
| `hiburan-pop` | Gaming, komedi, film, musik, gosip, viral | `#FAF6F1` | `#16101D` | `#E03A5C` / `#FF5B7D` | `#F0C429` |
| `politik-pers` | Politik, hukum, berita, debat, kebijakan | `#F2EEE5` | `#0D131F` | `#B91C1C` / `#E24646` | `#D9A426` |
| `senja-bara` | Balanced default / mixed general podcast | `#F5EDE1` | `#0F1116` | `#E85A34` / `#F37855` | `#E6B33E` |

### Open-Source Trending Visual Assets (`fetch_assets.py`)
Prefer real open-source studio assets over hand-drawn primitive SVG boxes:
- **`3dicons` (CC0-1.0, `realvjy/3dicons`)**: `python scripts/fetch_assets.py 3dicons "<query>" --style color|clay|gradient|premium --angle dynamic|front|iso --size 500 --download-first` (211 Blender-rendered 3D PNG/WebP, 7-day cached catalog).
- **`fluent3d` (MIT, `microsoft/fluentui-emoji`)**: 1,500+ Pixar/clay 3D objects (`~/.nyuwanlex-assets/fluent3d/`).
- **`iconify` (`solar`, `tabler`, `ph`, `lucide`)**: 200,000+ crisp vector SVGs via `@iconify/react`.
- **`noto` / `useanim` / `lottiefiles`**: Animated Lottie JSON via `@remotion/lottie`.

### Legacy 10 Broadcast Color Palettes (`TalkingHead`)

Choose intentionally based on story & creator lighting (do NOT default to `senja-bara`):

| Theme ID | Visual World / Inspiration | Best Fit | Palette Summary |
| :--- | :--- | :--- | :--- |
| `swiss-amber` | High-authority documentary cinema | Health, podcasts, real stories, finance | `#0D1016` slate, `#F7F3EA` ivory, `#F59E0B` amber, `#EF4444` danger, `#10B981` victory |
| `editorial-ivory` | Vox / Johnny Harris warm archival magazine | Education, explainers, journalism, essays | `#F4EFE6` warm paper, `#141413` ink, `#D9381E` vermilion, `#EAB308` marker |
| `cobalt-studio` | Modern sports / podcast broadcast | Sports, podcast clips, creator commentary | `#081121` studio cobalt, `#F8FAFC` ice, `#FBBF24` gold, `#38BDF8` telemetry cyan |
| `monochrome-ink` | Dan Koe minimalist luxury editorial | Philosophy, mindset, solo founder thoughts | `#09090B` obsidian, `#F5F5F4` bone white, `#EAB308` surgical highlighter |
| `senja-bara` | Warm terracotta cinema | Intense confession, debate, dramatic hooks | `#140B09` shadow, `#E85A34` bara, `#E2AF34` kunyit gold |
| `arsip-kertas` | Warm archival editorial | History, essays, business, journalism | `#F5EEE2` paper, `#1B140E` ink, `#C97A2B` ochre |
| `bahari-malam` | Calm deep maritime teal | Science, tech, finance, growth | `#081115` deep sea, `#48A9A6` teal, `#F3ECE1` sand |
| `kunyit-hangat` | Nusantara warm gold | Comedy, banter, quick tips, podcast | `#120F09` warm dark, `#E2AF34` kunyit, `#E85A34` bara |
| `pandan-tenang` | Botanical calm sage | Habits, health, lifestyle, reflection | `#0A130F` deep leaf, `#5FA882` pandan, `#F5F3EC` ivory |
| `kurzgesagt-cosmos` | Vibrant Kurzgesagt flat-vector space | Science, trivia, big comparisons, space, curiosity | `#120B38` cosmic indigo, `#FF4D8D` neon magenta, `#38BDF8` sky glow, `#22C55E` aurora |
| `cartoon-pop` | Bright cartoon stick-figure explainer world | Fun storytelling, humor, fast explainers, pop facts | `#162B54` cartoon cobalt, `#FF5A36` coral-orange, `#FACC15` comic yellow, `#FFFFFF` crisp cards |

### Emotional Mood Arc (`mood?: "neutral" | "tension" | "danger" | "victory"`)
Attach `mood` to individual `overlays`, `behindHead`, and `captions` so color evolves with the story:
- `neutral`: Theme base color (setup/authority)
- `tension`: Warm amber `#F59E0B` (rising stakes)
- `danger`: Surgical red `#EF4444` (climax/warning/crisis)
- `victory`: Champagne gold `#F5C56B` + emerald `#10B981` (resolution/breakthrough)

---

## 3. 51 Reusable Visual Storytelling Assets + 10 2D/3D Animation Styles (`OverlayBeat.type`)

### Tier 0: Universal Topic-Agnostic Adaptive Living Worlds + Broadcast Transitions (`src/components/AdaptiveWorlds.tsx` + `src/components/SceneTransition.tsx`, DEFAULT FOR ANY VIDEO TOPIC!)
Works on **EVERY** niche (nutrition, sleep, psychology, finance, tech, business, history, health, sports) with zero hardcoded visuals! Every scene wraps inside `<SceneTransition>` (`transition?: "color-sweep" | "iris-portal" | "shutter-split" | "whip-slide" | "fade"`, optional `ribbonColors: [hexA, hexB]`) with `<CameraMotionBlur>`, `@remotion/noise` continuous float, dynamic mood color scripts (`neutral`, `tension`, `danger`, `victory`, or `surface: "paper"`), and 200,000+ `@iconify/react` icons (`iconifyIcon`, `leftIcon`, `rightIcon`, `items[].icon`) or transparent PNG `propSrc`:
- **`adaptive-myth-buster`**: Luminous sweeping scanner bar physically wipes across the myth visual (`leftIcon` + `leftTitle` struck through) into the glowing truth visual (`rightIcon` + `rightTitle` + `rightDetail`). Default transition: `color-sweep`.
- **`adaptive-stat-impact`**: Hero floating icon/prop (`iconifyIcon` or `propSrc`) + kinetic rolling counter (`prefix` + `fromNum` -> `toNum` + `unit`) with boiling hand-drawn red/accent circle + impact shockwave rings + punchline `title` & `subtitle`. Default transition: `iris-portal`.
- **`adaptive-story-quote`**: Archival paper (`surface: "paper"`) or rich deep-mood editorial quote stage with animated floating topic icon (`iconifyIcon`), Playfair italic typography, sweeping highlighter brush on `highlightPhrase`, and `author` / `tag` attribution. Default transition: `whip-slide`.
- **`adaptive-process-flow`**: Animated vertical 3-to-4-step mechanism or cause-effect chain where each node carries its own topic-matched `items[].icon` (Iconify), glowing animated connector line, status color (`good` / `bad`), `time`, `label`, and `detail`. Default transition: `color-sweep`.
- **`adaptive-meter-shift`**: Animated radial/arc gauge shifting dynamically from `fromNum` to `toNum` (handles both drops and rises automatically!) with topic icon (`iconifyIcon`), `unit`, danger/victory threshold color morph, and verdict `title`. Default transition: `shutter-split`.
- **`adaptive-duel-compare`**: High-contrast side-by-side or stacked visual duel pitting `leftIcon` + `leftTitle` + `leftDetail` against `rightIcon` + `rightTitle` + `rightDetail` with animated VS spark badge and verdict emphasis. Default transition: `shutter-split`.
- **`adaptive-clip-cutaway`**: Embeds ANY rendered 2.5–4.5s 9:16 animation MP4 (`clipSrc: "media/<file>.mp4"`, generated via `animations/styles/<style>/build.py`: Kurzgesagt, Map Route 3D, Breakdown 3D, Low-Poly, Minecraft, Stick-Figure, Zach-3D-Films, Graph, Dan Koe) inside our silky `<SceneTransition>` while keeping the speaker's audio continuous! See [animation-styles-pack.md](./animation-styles-pack.md).

> **Universal Transitions on Classic Cutaways too:** `quote-highlight`, `verdict-scale`, `growth-chart`, and `timeline-journey` in `AssetLibrary.tsx` are also wrapped in `<SceneTransition>`, so every full-stage cutaway enters and exits smoothly with motion blur!

### Tier 0A: Topic-Specific Showcase Living Worlds (`src/components/LivingMotionWorlds.tsx` — ONLY when topic matches!)
Use ONLY when the speaker's topic genuinely matches cycling/tea/lungs/X-ray/running — NEVER force onto unrelated topics!
- **`world-cycling-collapse`**: Indigo-coral-gold sunset parallax mountains, moving road dashes, spinning-spoke animated cyclist pumping pedals -> shockwave collapse at peak `toNum`.
- **`world-warm-tea`**: Cozy honey-amber sunlit window rays, falling rain streaks, living illustrated steaming tea cup with rippling liquid surface + sweeping golden marker quote.
- **`world-oxygen-drain`**: Royal-cobalt to coral glass lungs vessel with sloshing animated wave liquid visibly draining `fromNum -> toNum` + rising oxygen bubbles.
- **`world-xray-scanner`**: Luminous vertical scanner bar physically sweeping across breathing anatomical lungs, transforming electric-cyan clean ribs (`X-RAY: BERSIH`) in real time into pulsing thermal orange-crimson airways (`SPIROMETRI: RUSAK`).
- **`world-marathon-tape`**: Radiant emerald-gold sunrise + parallax skyline + sprinting vector runner physically breaking through a snapping finish tape with fluttering ribbons & celebration sparks as `targetTime` locks in.

### Tier 0B: Unified Vox × Johnny Harris Editorial Overlays (`src/components/EditorialCinema.tsx`)
Zero photobashed sticker clutter, 100% Golden Safe Canvas (`y: 250..1390`, `x: 88..920`), cohesive warm documentary palette + shared 12fps analog film grain + `MotionPhysics.ts` 12-principles easing (`anticipateIn`, `staggeredReveal`, `MOTION_CURVES.dramaticS/expoOut/overshoot`):
- `editorial-ticker`, `editorial-pointer`, `editorial-elevation`, `editorial-paper-quote`, `editorial-rack-dial`, `editorial-xray-film`, `editorial-habit-break`, `editorial-victory-chrono` (see [motion-direction-masterclass.md](./motion-direction-masterclass.md) for composition, squint-test, and homogenization rules).

### Tier 1: Adaptive Full-Bleed Cinema & Multi-Plane Parallax (`src/components/CinematicScenes.tsx`, Alternative 3D Prop Cutaway Set)
All Tier-1 scenes use `@remotion/noise` continuous 3-plane camera parallax (zero frozen frames), `@remotion/motion-blur` optical shutter bursts (`FastShutterBlur`), drifting atmospheric dust/bokeh, and auto-suppress bottom captions:
- **`cinema-road-story`**: Full-bleed photographic backdrop (`bgSrc`) + sweeping translucent kinetic watermark + glowing GPS elevation path + leaning 3D cutout prop (`propSrc`) with micro rumble + impact shake + giant rolling odometer + boiling hand-drawn red circle.
- **`cinema-torn-quote`**: Full-bleed atmospheric backdrop (`bgSrc`) + tactile deckled jagged torn-paper editorial clipping sweeping smoothly over the scene + Playfair italic quote with animated marker brush + grounded foreground 3D prop (`propSrc`) with animated rising steam/glow.
- **`cinema-rack-gauge`**: Seamless optical **rack-focus blur** (`backdropFilter: blur(0 -> 15px -> 0)`) directly over the LIVE moving speaker video (zero jarring white cut!) + Iconify 200k+ icon (`iconifyIcon`) + glowing open-air radial gauge + boiling hand-drawn red circle.
- **`cinema-radiology-verdict`**: Full-bleed moody studio/radiology lightbox backdrop (`bgSrc`) + breathing translucent 3D cutout (`propSrc`) with volumetric scan laser + animated pointer cursor slashing the myth (`leftTitle`) in red marker and activating the real diagnosis (`rightTitle`).
- **`cinema-victory-track`**: Full-bleed triumphant backdrop (`bgSrc`) pushing continuously forward + lip-synced close-up speaker PiP inset + real 3D cutout (`propSrc`) inside glowing radial chronometer arc + giant rolling `targetTime` + bouncy lime victory stamp.

### Tier 2: Cardless Live-Speaker Overlays (`src/components/KineticMotion.tsx`)
- **`kinetic-callout`**: Borderless L-shaped animated leader line + pulsing node + masked typography + hand-drawn underline or red `strikeText` slash anchored in verified open negative space beside the speaker (`anchorX`, `anchorY`, `targetX`, `targetY`). Zero card box, zero head collision.
- **`ecg-ribbon`**: Borderless edge-to-edge glowing crimson ECG waveform floating transparently at `y: 900..1170` (safely above captions) with live BPM surge and flatline drop.
- **`pixel-stamina`**: Borderless floating 8-bit pixel heart stamina HUD (`heartsTotal`, `heartsRemaining`) inspired by retro arcade overlays.
- **`cursor-verdict` / `victory-pip-stage`**: High-key editorial variants (use ONLY when the clip's topic specifically calls for a bright graphic magazine or Apple-tech aesthetic; prefer Tier-1 photographic/rack-focus scenes for documentary & podcast clips).

### Built-In Permanent Asset Libraries (`<NYUWANLEX_ROOT>/public/assets/`)
- **3D Cutout Props (`props/`):** `road-bike.png`, `lungs-3d.png`, `cigarette-3d.png`, `stopwatch-3d.png`, `teacup-3d.png`, `stethoscope-3d.png` (+ unlimited new props via `scripts/make_prop.py`).
- **9:16 Cinema Backdrops (`backdrops/`):** `cycling-dawn.jpg`, `warm-window.jpg`, `radiology-room.jpg`, `marathon-sunrise.jpg` (+ unlimited topic-specific backdrops via `scripts/fetch_assets.py photo|pexels` or `image-generator`).
- **Open Modern Packages:** `@remotion/motion-blur`, `@remotion/noise`, `@remotion/transitions`, `@remotion/lottie` + `lottie-web`, `@iconify/react` (200,000+ icons), `roughjs`.

### Additional Classic & Telemetry Assets (`VisualScenes.tsx` & `AssetLibrary.tsx`)
- **Editorial & Documentary:** `quote-highlight`, `verdict-scale`, `growth-chart`.
- **Numbers & Milestones:** `stat-slam`, `stopwatch-victory`.
- **Live Speaker Micro-Overlays:** voice-wave, editorial-pointer, kinetic-callout. Keep the face visible.

### Icons (`OverlayBeat.icon`)
`heart`, `activity`, `alert`, `stethoscope`, `bike`, `no-smoke`, `flame`, `timer`, `trophy`, `shield`, `scan`, `zap`, `coffee`, `trending`, `quote`, `bell`, `check`, `x`.

### Camera Choreography (`cameraBeats`)
- `punch-in`: Silky S-curve cubic ease-in-out zoom (`intensity: 0.5..1.1`)
- `impact-shake`: Damped micro camera impact shake
- `zoom-out`: Smooth cubic pull-back
- `whip-blur`: Directional horizontal speed-blur flash across transitions
- `slow-drift`: Gentle horizontal cinematic pan

### Subtitle

Keep `captionStyle: "calm-clean"` across the batch, regardless of palette. `auto` also uses bundled DM Sans 550 at 54 px. Only switch styles on explicit request.

### 48 Stereo 48kHz SFX Cues + 4 Mood Beds (`public/sfx/*.wav`, see [sound-design-pack.md](./sound-design-pack.md))
- **Core (13):** `whoosh`, `pop`, `click`, `tick`, `thud`, `chime`, `glitch`, `sparkle`, `keystroke`, `heartbeat`, `flatline`, `riser`, `slam`
- **Editorial (7):** `paper_flip`, `paper_tear`, `shutter_snap`, `typewriter_clack`, `marker_scribble`, `clock_tick`, `vinyl_drop`
- **Cartoon (6):** `boing`, `cartoon_zip`, `bubble_pop`, `woodblock`, `comedy_ding`, `whip_crack`
- **Cosmic (6):** `cosmic_swell`, `crystal_chime`, `laser_sweep`, `sonar_ping`, `orbit_pulse`, `star_twinkle`
- **Tech/Finance (6):** `glass_tap`, `coin_clink`, `cash_register`, `servo_slide`, `notif_double`, `radar_scan`
- **Retro/Voxel (5):** `pixel_coin`, `voxel_place`, `retro_powerup`, `pixel_jump`, `crt_static`
- **Drama (5):** `sub_boom`, `reverse_cymbal`, `tension_sting`, `glass_shatter`, `deep_whoosh`
- **Ambient Beds (4):** `bed_lofi_warm`, `bed_cosmic_drone`, `bed_tension_pulse`, `bed_editorial_room`
- **Real Recorded CC0 Foley:** `python scripts/fetch_assets.py sfx "<query>" --download-first` -> reference via `sfx: [{ sec, src: "sfx/custom_xxx.wav" }]`

---

## 4. Compact `TalkingHead` Project JSON Example

```json
{
  "theme": "swiss-amber",
  "durationSec": 45.0,
  "fps": 60,
  "videoSrc": "media/clip.mp4",
  "foregroundWindows": [{ "src": "media/clip-fg.webm", "startSec": 5.2, "endSec": 8.8 }],
  "cameraPush": false,
  "showSafeZones": false,
  "cameraBeats": [
    { "startSec": 5.2, "endSec": 8.7, "mode": "punch-in", "intensity": 0.75 },
    { "startSec": 9.0, "endSec": 9.5, "mode": "impact-shake", "intensity": 0.9 }
  ],
  "behindHead": [
    { "startSec": 5.4, "endSec": 8.5, "text": "DOKTER AROGAN", "lines": ["DOKTER", "AROGAN"], "align": "right", "y": 215, "fontSize": 176, "mood": "tension" }
  ],
  "overlays": [
    { "startSec": 0.0, "endSec": 5.0, "type": "voice-wave", "tag": "LIVE PODCAST" },
    {
      "startSec": 8.0,
      "endSec": 12.2,
      "type": "adaptive-myth-buster",
      "mood": "danger",
      "transition": "color-sweep",
      "tag": "MITOS VS FAKTA",
      "leftIcon": "ph:moon-stars-duotone",
      "leftTitle": "Tidur 4 jam cukup",
      "rightIcon": "ph:brain-duotone",
      "rightTitle": "FOKUS ANJLOK 40%",
      "rightDetail": "Kurang tidur menurunkan daya ingat & kontrol emosi."
    },
    {
      "startSec": 18.0,
      "endSec": 22.0,
      "type": "adaptive-stat-impact",
      "mood": "tension",
      "transition": "iris-portal",
      "iconifyIcon": "ph:clock-countdown-duotone",
      "fromNum": 4,
      "toNum": 8,
      "unit": "JAM",
      "title": "DURASI IDEAL OTAK",
      "subtitle": "Fase deep sleep memperbaiki sel saraf tiap malam."
    }
  ],
  "captions": [
    { "startSec": 5.6, "endSec": 7.2, "setup": "Aku dokter tapi", "highlight": "AROGAN,", "mood": "tension" }
  ],
  "sfx": [{ "sec": 5.4, "kind": "riser", "volume": 0.55 }, { "sec": 16.6, "kind": "heartbeat", "volume": 0.7 }]
}
```
