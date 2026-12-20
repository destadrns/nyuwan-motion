# Motion Direction & Eye-Pleasing 9:16 Layout Masterclass

Untuk podcast, ikuti [alur produksi dan pemeriksaan batch](podcast-workflow.md) sebelum menerapkan teknik di sini.

Synthesized from School of Motion (*Design Bootcamp*, *Designing for Motion*), Ben Marriott, Ordinary Folk, Vox, Johnny Harris, Disney's 12 Principles of Animation, and vertical 9:16 retention standards. Apply on EVERY clip before writing `project.json`.

---

## 1. Golden Safe Canvas (`1080x1920` Universal Multi-Platform Box)
Platform chrome covers top `250px`, bottom `510px` (handle, expanding caption, audio ticker), and right `160px` (Like/Comment/Share rail).
- **Golden Safe Window (`GOLDEN_SAFE` in `src/components/MotionPhysics.ts`):** `x: 88..920` (`width: 832px`), `y: 250..1390` (`height: 1140px`).
- **Captions:** Anchor cleanly at `y: 1215..1375` so subtitles stay centered in the natural eye-line and clear the bottom `510px` danger zone across TikTok, Reels, and YouTube Shorts.
- **Full-Bleed vs Safe-Anchored:** Let atmospheric photography, film grain, and background parallax bleed edge-to-edge `1080x1920`, while anchoring EVERY headline, chart, dial, number, and verdict strictly inside `y: 250..1390`.

## 2. Rule of Thirds, Vertical Eye Flow & The Squint Test
- **One Clear Hero Focal Point per Scene:** Never scatter 3-4 competing objects in random corners. Stack vertically top-to-bottom along the central axis:
  - Upper Third (`y: 280..520`): Context / timeline track / optical film subject
  - Hero Focal Center (`y: 540..1020`): The primary visual anchor (passes the **Squint Test** instantly)
  - Lower Safe Anchor (`y: 1030..1340`): Supporting headline + single crisp narrative line (max 1-2 lines)
- **Structural Negative Space:** Empty space isolates the hero and lets the eye rest. Overstuffed frames cause immediate viewer fatigue.

## 3. Homogenization & Unified Visual Language (Anti-Photobash Rule)
- **Zero Sticker-Slapping:** NEVER paste a glossy studio-lit PNG cutout awkwardly over a realistic photo with mismatched lighting, perspective, or color temperature (e.g., floating bicycle PNG on a forest photo, bright teacup PNG on a dusk table, neon lime pill or 8-bit pixel hearts inside a serious documentary).
- **One Cohesive World per Clip:** Pick ONE unified palette (`2-3 core tones + 1 deliberate accent`) and ONE cohesive visual craft language across the entire video (e.g., Warm Archival Editorial: charcoal `#111214`, archival cream `#F3EFE6`, warm stone `#B4AEA6`, vermilion `#E63946` stakes, sage-emerald `#2A9D8F` + warm gold `#E9C46A` resolution).
- **Optical Blending & Shared Emulsion:** When compositing an illustrated/3D element onto a photographic plate (e.g., `lungs-3d.png` over a backlit radiology lightbox), match lighting/contrast and blend optically (`mixBlendMode: 'screen'`), and finish the ENTIRE composition under ONE shared 12fps analog film-grain + subtle warm optical vignette pass so live footage and motion graphics live in the same film stock.

## 4. Killing Robotic Motion (12 Principles + Speed-Graph Physics)
Use `src/components/MotionPhysics.ts` instead of linear/generic keyframes:
- **After Effects Speed-Graph Curves (`MOTION_CURVES`):**
  - `expoOut`: `Easing.bezier(0.16, 1, 0.3, 1)` for confident arrivals
  - `dramaticS`: `Easing.bezier(0.76, 0, 0.24, 1)` for charts, gauges, and camera ramps
  - `overshoot`: `Easing.bezier(0.34, 1.38, 0.64, 1)` for natural inertia settle
  - `crispExit`: faster exit (`8-9 frames`) than entrance (`14-18 frames`) so transitions never drag
- **Anticipation (`anticipateIn`):** Tiny 2-3 frame reverse dip (`0 -> -0.06`) before launching into overshoot settle.
- **Overlapping Action & Follow-Through (`staggeredReveal`):** Stagger layers by `4-7 frames` (background -> visual/data -> hero number -> headline -> subtitle) so elements cascade organically and NEVER stop on the exact same frame.
- **Continuous Living 2.5D Space:** Use `@remotion/noise` (`noise2D`) subtle handheld drift + slow Ken Burns push + 8fps organic line boil + `<CameraMotionBlur>` optical shutter bursts on fast arrival/exit frames + RTX 4060 RIFE `slowmo --realtime --fps 60` so nothing ever freezes dead still.

## 5. Preferred Cohesive Editorial Components (`src/components/EditorialCinema.tsx`)
Use these first for documentary, podcast, health, finance, education, and storytelling clips:
- `editorial-ticker` (minimal top-left chapter note, rising tabular counter, or hairline capacity bar)
- `editorial-pointer` (refined hairline L-callout in verified open negative space beside speaker; use `title` + `highlightPhrase` when `strikeText: true` so the strike cuts dead-center on a single line)
- `editorial-elevation` (Vox/Strava topographic elevation profile + hero odometer + boiling ink loop)
- `editorial-paper-quote` (refined archival paper card with homogenized ink line-art + golden marker sweep)
- `editorial-rack-dial` (seamless live rack-focus bokeh over 60fps speaker + calibrated semicircular medical dial)
- `editorial-xray-film` (optically blended `mixBlendMode: screen` subject on backlit film + ink-strike verdict)
- `editorial-habit-break` (monochrome editorial vector fracture + sage-emerald slash above captions)
- `editorial-victory-chrono` (6-month transformation track + precision 60-tick chronometer + warm-gold finish badge)
