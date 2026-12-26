import React, { useEffect, useState } from 'react';
import {
  AbsoluteFill,
  Audio,
  Easing,
  Img,
  OffthreadVideo,
  Sequence,
  continueRender,
  delayRender,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {
  Card3D,
  KineticSceneStage,
  LightSweep,
  MaskedWords,
  SPRING_PRESETS,
  cameraBreath,
  resolveAdaptivePalette,
  resolveRealSfx,
  squashScale,
} from '../components/KineticMotionKit';

export const ABC_DURATION_SEC = 26.25;
const FPS = 30;
const f = (sec: number) => Math.round(sec * FPS);

// Adaptive Topic Palette (finansial-editorial: emerald + champagne gold + bone cream)
const PAL = resolveAdaptivePalette('finansial-editorial');
const ACCENT = PAL.accentBright; // #27C492 luminous emerald
const ACCENT_DEEP = PAL.accent; // #0E8A63 rich emerald
const GOLD = PAL.accent2; // #D9A441 champagne gold
const PAPER = PAL.lightBg; // #F4F1EA warm bone paper
const INK = '#111214';
const ALERT = '#FF432E';
const RISO_BLUE = '#1D38C4';
const ACID = '#D9FF2F';

const GRAIN = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.88' numOctaves='2'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>`
)}`;

const loadLocalFonts = async () => {
  const specs: Array<[string, string, string]> = [
    ['NyuwanDisplay', 'fonts/nyuwan/BricolageGrotesque.ttf', '400 800'],
    ['NyuwanSerif', 'fonts/nyuwan/InstrumentSerif-Italic.ttf', '400'],
    ['NyuwanMono', 'fonts/nyuwan/SpaceMono-Bold.ttf', '700'],
    ['NyuwanSans', 'fonts/dm-sans/DM-Sans.ttf', '400 700'],
  ];
  await Promise.all(
    specs.map(async ([family, relPath, weight]) => {
      const ff = new FontFace(family, `url(${staticFile(relPath)})`, {
        weight,
        style: family === 'NyuwanSerif' ? 'italic' : 'normal',
      });
      await ff.load();
      document.fonts.add(ff);
    })
  );
};

const useBundledFonts = () => {
  const [h] = useState(() => delayRender('abc-fonts'));
  useEffect(() => {
    loadLocalFonts()
      .then(() => continueRender(h))
      .catch(() => continueRender(h));
  }, [h]);
};

interface SubLine {
  start: number;
  end: number;
  words: Array<{ text: string; at: number }>;
}

const LIVE_SUBS: SubLine[] = [
  {
    start: 0.14,
    end: 2.66,
    words: [
      { text: 'Misalnya', at: 0.16 },
      { text: 'lu', at: 0.50 },
      { text: 'mau', at: 0.62 },
      { text: 'beli', at: 0.76 },
      { text: 'barang', at: 0.94 },
      { text: 'nih,', at: 1.24 },
      { text: '300 ribu.', at: 2.00 },
    ],
  },
  {
    start: 9.52,
    end: 11.10,
    words: [
      { text: 'Kalau', at: 9.56 },
      { text: 'bisa', at: 9.66 },
      { text: 'lu', at: 9.86 },
      { text: 'minjam', at: 10.34 },
      { text: 'HP', at: 10.56 },
      { text: 'adek', at: 10.82 },
      { text: 'lu,', at: 11.00 },
    ],
  },
  {
    start: 11.14,
    end: 13.02,
    words: [
      { text: 'dapet', at: 11.30 },
      { text: 'bonus', at: 11.62 },
      { text: 'user', at: 11.82 },
      { text: 'baru', at: 12.08 },
      { text: 'lu', at: 12.28 },
      { text: 'jabanin.', at: 12.48 },
    ],
  },
];

const CalmSubtitles: React.FC<{ sec: number; y?: number }> = ({ sec, y = 1320 }) => {
  const line = LIVE_SUBS.find((s) => sec >= s.start && sec < s.end);
  if (!line) return null;
  const op = interpolate(sec - line.start, [0, 0.14], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <div
      style={{
        position: 'absolute',
        left: 72,
        right: 92,
        top: y,
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'center',
        gap: '6px 13px',
        opacity: op,
        transform: `translateY(${((1 - op) * 10).toFixed(1)}px)`,
        fontFamily: 'NyuwanSans',
        fontWeight: 550,
        fontSize: 50,
        lineHeight: 1.2,
        textAlign: 'center',
        textShadow: '0 3px 18px rgba(0,0,0,0.72)',
      }}
    >
      {line.words.map((w, i) => {
        const active = sec >= w.at && (i === line.words.length - 1 || sec < line.words[i + 1].at);
        return (
          <span key={i} style={{ color: active ? ACCENT : '#FCFAF5' }}>
            {w.text}
          </span>
        );
      })}
    </div>
  );
};

/** Optional watermark overlay adapting cleanly on light vs dark scenes and clearing Neo-Brutal ticker bar */
const BrandMark: React.FC<{ onLight: boolean; brutal?: boolean; src?: string }> = ({ onLight, brutal = false, src }) => {
  if (!src) return null;
  return (
    <div
      style={{
        position: 'absolute',
        right: brutal ? 74 : 58,
        top: brutal ? 164 : 96,
        width: 96,
        opacity: 0.34,
        filter: onLight ? 'grayscale(1) brightness(0.15)' : 'drop-shadow(0 2px 10px rgba(0,0,0,0.45))',
        pointerEvents: 'none',
      }}
    >
      <Img src={staticFile(src)} style={{ width: '100%' }} />
    </div>
  );
};

/** Reusable Liquid Glass pill/panel wrapper (Style A) */
const GlassPanel: React.FC<{
  style?: React.CSSProperties;
  children: React.ReactNode;
}> = ({ style, children }) => (
  <div
    style={{
      background: 'linear-gradient(145deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0.04) 100%)',
      border: '1.5px solid rgba(255,255,255,0.28)',
      backdropFilter: 'blur(30px)',
      WebkitBackdropFilter: 'blur(30px)',
      boxShadow: '0 34px 80px rgba(0,0,0,0.52), inset 0 1px 0 rgba(255,255,255,0.42)',
      overflow: 'hidden',
      position: 'relative',
      ...style,
    }}
  >
    {children}
  </div>
);

/** SCENE 2 — STYLE B: HALFTONE RISOGRAPH APP-SWITCH (2.60–6.75s) */
const SceneRisoApps: React.FC<{ duration: number }> = ({ duration }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sec = frame / fps;
  const breath = cameraBreath(frame, fps, 5, 4, 0.015);
  const rightActive = sec >= 2.10;
  const leftIn = spring({ frame: Math.max(0, frame - 6), fps, config: SPRING_PRESETS.punchy });
  const rightIn = spring({ frame: Math.max(0, frame - 52), fps, config: SPRING_PRESETS.punchy });
  const arrowDraw = interpolate(sec, [1.7, 2.35], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.bezier(0.16, 1, 0.3, 1) });
  // Misregistration print jitter settles fast
  const mis = interpolate(frame, [0, 16], [12, 5], { extrapolateRight: 'clamp' });

  return (
    <KineticSceneStage kind="whip-left" exitKind="shutter" frame={frame} duration={duration} id="riso-apps" accent={ALERT}>
      <AbsoluteFill style={{ background: PAPER, overflow: 'hidden', transform: `translate(${breath.x.toFixed(1)}px, ${breath.y.toFixed(1)}px) scale(${breath.scale.toFixed(4)})` }}>
        {/* Halftone dot field */}
        <AbsoluteFill
          style={{
            backgroundImage: `radial-gradient(${RISO_BLUE} 1.8px, transparent 2px)`,
            backgroundSize: '18px 18px',
            opacity: 0.14,
          }}
        />
        {/* Giant ink print circle */}
        <div
          style={{
            position: 'absolute',
            left: -170,
            top: 590,
            width: 780,
            height: 780,
            borderRadius: '50%',
            background: RISO_BLUE,
            opacity: 0.90,
            transform: `scale(${interpolate(leftIn, [0, 1], [0.6, 1])})`,
          }}
        />

        {/* Misregistered giant poster title */}
        <div style={{ position: 'absolute', left: 58, right: 58, top: 205 }}>
          <div style={{ fontFamily: 'NyuwanMono', fontSize: 22, color: INK, letterSpacing: 4, marginBottom: 14 }}>
            LANGKAH 01 // CEK DUA TOKO
          </div>
          <div style={{ position: 'relative' }}>
            <div style={{ position: 'absolute', left: mis, top: mis * 0.85, fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 112, lineHeight: 0.88, letterSpacing: -5, color: RISO_BLUE, opacity: 0.5 }}>
              BUKA DUA
              <br />
              APLIKASI.
            </div>
            <div style={{ position: 'relative', fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 112, lineHeight: 0.88, letterSpacing: -5, color: ALERT }}>
              BUKA DUA
              <br />
              APLIKASI.
            </div>
          </div>
        </div>

        {/* Two bold riso print UI ticket cards with 3D swing */}
        <div style={{ position: 'absolute', left: 68, top: 590 }}>
          <Card3D id="riso-c1" frame={frame} fps={fps} delay={6} fromY={280} fromX={-100} restRotateY={14} restRotateZ={-4} scale={rightActive ? 0.93 : 1.03}>
            <div style={{ width: 410, background: '#FFFDF7', border: `6px solid ${INK}`, boxShadow: `12px 12px 0 ${INK}`, padding: '32px 30px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: `4px solid ${INK}`, paddingBottom: 14, fontFamily: 'NyuwanMono', fontSize: 23, color: INK }}>
                <span>01 · SHOPEE</span>
                <span style={{ color: ALERT }}>CEK!</span>
              </div>
              <div style={{ marginTop: 32, fontFamily: 'NyuwanMono', fontSize: 22, color: 'rgba(17,18,20,0.52)', textDecoration: 'line-through' }}>Rp300.000</div>
              <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 64, color: INK, letterSpacing: -2.5 }}>Rp299rb</div>
              <div style={{ marginTop: 28, background: !rightActive ? ALERT : INK, color: '#FFFDF7', padding: '16px', textAlign: 'center', fontFamily: 'NyuwanMono', fontSize: 22 }}>
                {!rightActive ? 'CARI VOUCHER →' : 'PINDAH TOKO'}
              </div>
            </div>
          </Card3D>
        </div>

        <div style={{ position: 'absolute', right: 64, top: 925 }}>
          <Card3D id="riso-c2" frame={frame} fps={fps} delay={52} fromY={280} fromX={120} restRotateY={-14} restRotateZ={3.5} scale={rightActive ? 1.04 : 0.92}>
            <div style={{ width: 430, background: INK, border: `6px solid ${INK}`, boxShadow: `12px 12px 0 ${ALERT}`, padding: '32px 30px', color: PAPER }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: `4px solid ${PAPER}`, paddingBottom: 14, fontFamily: 'NyuwanMono', fontSize: 23 }}>
                <span>02 · TIKTOK</span>
                <span style={{ color: '#FFD84D' }}>BANDINGKAN</span>
              </div>
              <div style={{ marginTop: 32, fontFamily: 'NyuwanMono', fontSize: 22, color: 'rgba(244,241,234,0.56)', textDecoration: 'line-through' }}>Rp300.000</div>
              <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 64, color: '#FFD84D', letterSpacing: -2.5 }}>Rp295rb</div>
              <div style={{ marginTop: 28, background: '#FFD84D', color: INK, padding: '16px', textAlign: 'center', fontFamily: 'NyuwanMono', fontSize: 22 }}>
                CHECKOUT JAM 12
              </div>
            </div>
          </Card3D>
        </div>

        {/* Ink print connector arrow */}
        <svg width="260" height="190" viewBox="0 0 260 190" style={{ position: 'absolute', left: 320, top: 825, overflow: 'visible' }}>
          <path d="M 40 20 Q 15 150 215 160" fill="none" stroke={ALERT} strokeWidth="14" strokeLinecap="round" strokeDasharray="340" strokeDashoffset={340 * (1 - arrowDraw)} />
          {arrowDraw > 0.8 && <path d="M 185 130 L 222 160 L 185 186" fill="none" stroke={ALERT} strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" />}
        </svg>

        {/* Bottom raw tape strip */}
        <div style={{ position: 'absolute', left: 52, right: 52, bottom: 365, background: INK, color: PAPER, padding: '24px 34px', transform: 'rotate(-1.6deg)', fontFamily: 'NyuwanMono', fontSize: 23, display: 'flex', justifyContent: 'space-between' }}>
          <span>BARANG RP300.000</span>
          <span style={{ color: '#FFD84D' }}>SELISIH RECEH →</span>
        </div>

        <AbsoluteFill style={{ backgroundImage: `url("${GRAIN}")`, backgroundSize: '200px 200px', opacity: 0.08, mixBlendMode: 'multiply', pointerEvents: 'none' }} />
      </AbsoluteFill>
    </KineticSceneStage>
  );
};

/** SCENE 3 — STYLE C: NEO-BRUTAL ZINE MIDNIGHT COUNTDOWN (6.50–9.62s) */
const SceneBrutalClock: React.FC<{ duration: number }> = ({ duration }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sec = frame / fps; // "12 malam" at local 1.12s (f34)
  const hit = sec >= 1.12;
  const [sqX, sqY] = squashScale(frame, 34, 0.16);
  const displayTime = sec < 0.43 ? '23:57' : sec < 0.80 ? '23:58' : sec < 1.12 ? '23:59' : '00:00';
  const stickerIn = spring({ frame: Math.max(0, frame - 34), fps, config: SPRING_PRESETS.heavy });

  return (
    <KineticSceneStage kind="shutter" exitKind="iris" frame={frame} duration={duration} id="brutal-clock" accent={ACID}>
      <AbsoluteFill style={{ background: hit ? ACID : '#F7F4E8', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', inset: 42, border: `8px solid ${INK}`, display: 'flex', flexDirection: 'column', background: hit ? ACID : '#FFFFFF' }}>
          <div style={{ background: INK, color: ACID, padding: '24px 32px', borderBottom: `8px solid ${INK}`, fontFamily: 'NyuwanMono', fontSize: 25, display: 'flex', justifyContent: 'space-between' }}>
            <span>FLASH SALE MONITOR</span>
            <span>{hit ? '● DIBUKA!' : 'STANDBY'}</span>
          </div>

          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', position: 'relative', padding: '0 30px' }}>
            <div style={{ fontFamily: 'NyuwanMono', fontSize: 30, color: INK, letterSpacing: 4, marginBottom: 18 }}>
              BEGADANG SAMPAI
            </div>
            <div
              style={{
                fontFamily: 'NyuwanDisplay',
                fontWeight: 800,
                fontSize: 224,
                letterSpacing: -10,
                lineHeight: 0.9,
                color: INK,
                transform: `scale(${sqX.toFixed(3)}, ${sqY.toFixed(3)})`,
              }}
            >
              {displayTime}
            </div>
            <div style={{ marginTop: 22, fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 78, color: hit ? ALERT : INK, letterSpacing: -3 }}>
              {hit ? 'JAM 12 MALAM!' : 'TUNGGU VOUCHER'}
            </div>

            {hit && (
              <div
                style={{
                  position: 'absolute',
                  right: 34,
                  bottom: 110,
                  background: ALERT,
                  color: '#FFFFFF',
                  border: `7px solid ${INK}`,
                  boxShadow: `12px 12px 0 ${INK}`,
                  padding: '18px 34px',
                  fontFamily: 'NyuwanDisplay',
                  fontWeight: 800,
                  fontSize: 56,
                  transform: `rotate(-6deg) scale(${interpolate(stickerIn, [0, 1], [2.4, 1])})`,
                  opacity: stickerIn,
                }}
              >
                DISKON!
              </div>
            )}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', borderTop: `8px solid ${INK}`, background: '#FFFFFF', color: INK }}>
            <div style={{ padding: '28px 30px', borderRight: `7px solid ${INK}` }}>
              <div style={{ fontFamily: 'NyuwanMono', fontSize: 20 }}>TARGET</div>
              <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 48 }}>VOUCHER</div>
            </div>
            <div style={{ padding: '28px 30px', background: hit ? INK : '#FFFFFF', color: hit ? ACID : INK }}>
              <div style={{ fontFamily: 'NyuwanMono', fontSize: 20 }}>STATUS</div>
              <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 48 }}>{hit ? 'GAS!' : 'TUNGGU'}</div>
            </div>
          </div>
        </div>
      </AbsoluteFill>
    </KineticSceneStage>
  );
};

/** SCENE 5 — STYLE C: NEO-BRUTAL ZINE Rp27.000 SLAM (14.50–16.78s) */
const SceneBrutalSlam: React.FC<{ duration: number; videoSrc?: string }> = ({ duration, videoSrc }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const stickerIn = spring({ frame: Math.max(0, frame - 12), fps, config: SPRING_PRESETS.heavy });
  const [stX, stY] = squashScale(frame, 16, 0.2);
  const shakeEnv = frame >= 15 ? Math.exp(-(frame - 15) * 0.28) : 0;
  const sx = Math.sin(frame * 2.8) * 16 * shakeEnv;
  const sy = Math.cos(frame * 3.3) * 12 * shakeEnv;

  return (
    <KineticSceneStage kind="whip-up" exitKind="whip-left" frame={frame} duration={duration} id="brutal-slam" accent={ACID}>
      <AbsoluteFill style={{ background: PAPER, overflow: 'hidden', transform: `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px) scale(1.03)` }}>
        <div style={{ position: 'absolute', inset: 42, border: `7px solid ${INK}`, display: 'flex', flexDirection: 'column', background: '#FFFFFF' }}>
          <div style={{ background: ACID, borderBottom: `7px solid ${INK}`, padding: '22px 30px', fontFamily: 'NyuwanMono', fontSize: 24, color: INK, display: 'flex', justifyContent: 'space-between' }}>
            <span>HASIL BEGADANG</span>
            <span style={{ background: INK, color: ACID, padding: '5px 14px' }}>FAKTA</span>
          </div>

          <div style={{ padding: '32px 34px 28px', borderBottom: `7px solid ${INK}` }}>
            <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 122, lineHeight: 0.88, letterSpacing: -6, color: INK }}>
              3 JAM
              <br />
              <span style={{ background: ACID, padding: '0 10px' }}>RP27RB</span>
              <br />
              DOANG.
            </div>
          </div>

          {/* Crisp B&W live speaker portrait */}
          <div style={{ flex: 1, position: 'relative', overflow: 'hidden', borderBottom: `7px solid ${INK}` }}>
            {videoSrc ? (
              <OffthreadVideo
                src={staticFile(videoSrc)}
                startFrom={435}
                muted
                style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'grayscale(1) contrast(1.26)' }}
              />
            ) : (
              <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 42%, ${PAL.surface} 0%, ${INK} 78%)` }} />
            )}
            <div
              style={{
                position: 'absolute',
                right: 34,
                bottom: 38,
                background: ALERT,
                color: '#FFFFFF',
                border: `7px solid ${INK}`,
                boxShadow: `10px 10px 0 ${INK}`,
                padding: '16px 32px',
                fontFamily: 'NyuwanDisplay',
                fontWeight: 800,
                fontSize: 58,
                transform: `rotate(-4deg) scale(${(interpolate(stickerIn, [0, 1], [2.4, 1]) * stX).toFixed(3)}, ${(interpolate(stickerIn, [0, 1], [2.4, 1]) * stY).toFixed(3)})`,
                opacity: stickerIn,
              }}
            >
              CUMA 9%!
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', background: INK, color: '#FFFFFF' }}>
            <div style={{ padding: '26px 30px', borderRight: `5px solid ${ACID}` }}>
              <div style={{ fontFamily: 'NyuwanMono', fontSize: 19, color: ACID }}>MODAL WAKTU</div>
              <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 56 }}>3 JAM</div>
            </div>
            <div style={{ padding: '26px 30px' }}>
              <div style={{ fontFamily: 'NyuwanMono', fontSize: 19, color: ALERT }}>HASIL / JAM</div>
              <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 56 }}>RP9.000</div>
            </div>
          </div>
        </div>
      </AbsoluteFill>
    </KineticSceneStage>
  );
};

/** SCENE 6 — STYLE B: HALFTONE RISOGRAPH SPY DOSSIER (16.58–21.22s) */
const SceneRisoSpy: React.FC<{ duration: number; videoSrc?: string }> = ({ duration, videoSrc }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sec = frame / fps;
  const sweep = (sec * 185) % 360;
  const hrsProg = interpolate(sec, [0.35, 2.75], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.bezier(0.16, 1, 0.3, 1) });
  const totalMins = Math.round(hrsProg * 180);
  const hh = String(Math.floor(totalMins / 60)).padStart(2, '0');
  const mm = String(totalMins % 60).padStart(2, '0');
  const tabs = ['SHOPEE', 'TIKTOK', 'VOUCHER', 'HP ADEK'];
  const tabIdx = sec < 3.0 ? -1 : Math.min(3, Math.floor((sec - 3.0) / 0.30));

  return (
    <KineticSceneStage kind="whip-left" exitKind="whip-right" frame={frame} duration={duration} id="riso-spy" accent={ALERT}>
      <AbsoluteFill style={{ background: PAPER, overflow: 'hidden' }}>
        <AbsoluteFill style={{ backgroundImage: `radial-gradient(${RISO_BLUE} 1.8px, transparent 2px)`, backgroundSize: '18px 18px', opacity: 0.14 }} />
        {/* Large cobalt half-circle */}
        <div style={{ position: 'absolute', left: -120, top: 610, width: 760, height: 760, borderRadius: '50%', background: RISO_BLUE, opacity: 0.90 }} />

        {/* Title sits cleanly above duotone photo box (zero overlap!) */}
        <div style={{ position: 'absolute', left: 56, right: 56, top: 180 }}>
          <div style={{ fontFamily: 'NyuwanMono', fontSize: 22, color: INK, letterSpacing: 4, marginBottom: 10 }}>
            EDISI 027 // OPERASI 3 JAM
          </div>
          <div style={{ position: 'relative' }}>
            <div style={{ position: 'absolute', left: 6, top: 5, fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 106, lineHeight: 0.88, letterSpacing: -5, color: RISO_BLUE, opacity: 0.52 }}>
              AGEN
              <br />
              DISKON.
            </div>
            <div style={{ position: 'relative', fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 106, lineHeight: 0.88, letterSpacing: -5, color: ALERT }}>
              AGEN
              <br />
              DISKON.
            </div>
          </div>
        </div>

        {/* Duotone red/black Xerox portrait frame safely BELOW headline */}
        <div style={{ position: 'absolute', right: 54, top: 470, width: 470, height: 555, border: `6px solid ${INK}`, transform: 'rotate(2.4deg)', background: ALERT, overflow: 'hidden' }}>
          {videoSrc ? (
            <OffthreadVideo
              src={staticFile(videoSrc)}
              startFrom={500}
              muted
              style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'grayscale(1) contrast(1.62) brightness(1.04)', mixBlendMode: 'multiply' }}
            />
          ) : (
            <AbsoluteFill style={{ background: `linear-gradient(155deg, ${INK} 0%, ${ALERT} 100%)` }} />
          )}
        </div>

        {/* Radar timer ring floating cleanly on the cobalt ink circle */}
        <div style={{ position: 'absolute', left: 74, top: 730, width: 390, height: 390, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <svg width="390" height="390" viewBox="-195 -195 390 390">
            <circle r="175" fill={INK} />
            <g transform={`rotate(${sweep})`}>
              <path d="M 0 0 L 0 -168 A 168 168 0 0 1 112 -124 Z" fill="rgba(255,216,77,0.34)" />
              <line x1="0" y1="0" x2="0" y2="-168" stroke="#FFD84D" strokeWidth="5" />
            </g>
            <circle r="168" fill="none" stroke={ALERT} strokeWidth="10" strokeDasharray={2 * Math.PI * 168} strokeDashoffset={2 * Math.PI * 168 * (1 - hrsProg)} transform="rotate(-90)" />
            <circle r="112" fill={INK} />
          </svg>
          <div style={{ position: 'absolute', textAlign: 'center', color: PAPER }}>
            <div style={{ fontFamily: 'NyuwanMono', fontSize: 18, color: '#FFD84D', letterSpacing: 3 }}>DURASI</div>
            <div style={{ fontFamily: 'NyuwanMono', fontSize: 66, lineHeight: 1.05 }}>{hh}:{mm}</div>
          </div>
        </div>

        {/* Print-tape 4-tab ticker clicking on "ganti, ganti, ganti, ganti" */}
        <div style={{ position: 'absolute', left: 54, right: 54, bottom: 365, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          {tabs.map((label, i) => {
            const active = tabIdx === i;
            const [tbX, tbY] = active ? squashScale(frame, 90 + i * 9, 0.14) : [1, 1];
            return (
              <div
                key={label}
                style={{
                  background: active ? ALERT : INK,
                  color: active ? '#FFFFFF' : PAPER,
                  border: `4px solid ${INK}`,
                  padding: '22px 26px',
                  fontFamily: 'NyuwanMono',
                  fontSize: 28,
                  display: 'flex',
                  justifyContent: 'space-between',
                  transform: `rotate(${i % 2 === 0 ? -1 : 1}deg) scale(${((active ? 1.05 : 1) * tbX).toFixed(3)}, ${((active ? 1.05 : 1) * tbY).toFixed(3)})`,
                  boxShadow: active ? `8px 8px 0 ${RISO_BLUE}` : 'none',
                }}
              >
                <span>{label}</span>
                <span style={{ color: active ? '#FFD84D' : 'rgba(244,241,234,0.45)' }}>{active ? '◀' : `0${i + 1}`}</span>
              </div>
            );
          })}
        </div>
        <AbsoluteFill style={{ backgroundImage: `url("${GRAIN}")`, backgroundSize: '200px 200px', opacity: 0.08, mixBlendMode: 'multiply', pointerEvents: 'none' }} />
      </AbsoluteFill>
    </KineticSceneStage>
  );
};

/** SCENE 7 — STYLE A: LIQUID GLASS DATA DASHBOARD (21.02–24.92s) */
const SceneGlassMath: React.FC<{ duration: number; videoSrc?: string }> = ({ duration, videoSrc }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const b1 = spring({ frame: Math.max(0, frame - 6), fps, config: SPRING_PRESETS.snappy });
  const b2 = spring({ frame: Math.max(0, frame - 26), fps, config: SPRING_PRESETS.punchy });
  const cardIn = spring({ frame: Math.max(0, frame - 2), fps, config: SPRING_PRESETS.snappy });

  return (
    <KineticSceneStage kind="iris" exitKind="whip-up" frame={frame} duration={duration} id="glass-math" accent={ACCENT}>
      <AbsoluteFill style={{ background: '#070B09', overflow: 'hidden' }}>
        {videoSrc ? (
          <OffthreadVideo
            src={staticFile(videoSrc)}
            startFrom={630}
            muted
            style={{ width: '100%', height: '100%', objectFit: 'cover', transform: 'scale(1.08)', filter: 'brightness(0.45) blur(14px)' }}
          />
        ) : (
          <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 35%, ${PAL.surface} 0%, #070B09 74%)` }} />
        )}
        <div style={{ position: 'absolute', left: '50%', top: '48%', width: 760, height: 520, transform: 'translate(-50%,-50%)', borderRadius: '50%', background: 'radial-gradient(circle, rgba(39,196,146,0.34) 0%, transparent 68%)', filter: 'blur(34px)' }} />

        <GlassPanel style={{ position: 'absolute', left: 68, right: 68, top: 280, borderRadius: 42, padding: '44px 44px 50px', transform: `translateY(${((1 - cardIn) * 80).toFixed(1)}px)`, opacity: cardIn }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
            <span style={{ fontFamily: 'NyuwanMono', fontSize: 22, letterSpacing: 3, color: 'rgba(255,255,255,0.68)' }}>HASIL OPERASI 3 JAM</span>
            <span style={{ fontFamily: 'NyuwanMono', fontSize: 20, color: '#062017', background: ACCENT, padding: '7px 16px', borderRadius: 99 }}>CUMA 9%</span>
          </div>

          <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 126, letterSpacing: -6, lineHeight: 0.96, background: `linear-gradient(180deg, #FFFFFF 22%, ${ACCENT} 100%)`, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            Rp27.000
          </div>

          {/* Sleek translucent bar comparison inside glass */}
          <div style={{ marginTop: 48, display: 'flex', flexDirection: 'column', gap: 30 }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'NyuwanSans', fontSize: 25, color: 'rgba(255,255,255,0.78)', marginBottom: 12 }}>
                <span>Harga barang (100%)</span>
                <span style={{ fontWeight: 700, color: '#FFFFFF' }}>Rp300.000</span>
              </div>
              <div style={{ height: 28, borderRadius: 99, background: 'rgba(255,255,255,0.12)', overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${(100 * Math.min(1, b1)).toFixed(1)}%`, borderRadius: 99, background: 'rgba(255,255,255,0.88)' }} />
              </div>
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'NyuwanSans', fontSize: 25, color: ACCENT, marginBottom: 12 }}>
                <span>Diskon didapat (9%)</span>
                <span style={{ fontWeight: 700 }}>Rp27.000</span>
              </div>
              <div style={{ height: 28, borderRadius: 99, background: 'rgba(255,255,255,0.12)', overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${(9 * Math.max(0, b2)).toFixed(1)}%`, borderRadius: 99, background: `linear-gradient(90deg, ${ACCENT_DEEP}, ${ACCENT})` }} />
              </div>
            </div>
          </div>

          <div style={{ marginTop: 46, paddingTop: 28, borderTop: '1px solid rgba(255,255,255,0.16)', display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <span style={{ fontFamily: 'NyuwanMono', fontSize: 22, color: 'rgba(255,255,255,0.62)' }}>÷ 3 JAM BEGADANG</span>
            <span style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 64, color: ACCENT, letterSpacing: -2 }}>Rp9rb / jam</span>
          </div>
          <LightSweep frame={frame} startFrame={16} durationFrames={22} opacity={0.28} />
        </GlassPanel>

        <GlassPanel style={{ position: 'absolute', left: 68, right: 68, top: 1090, borderRadius: 30, padding: '26px 34px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontFamily: 'NyuwanSans', fontSize: 26, color: 'rgba(255,255,255,0.84)' }}>Energi sama dipakai jualan?</span>
          <span style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 38, color: GOLD }}>+Rp1 Juta</span>
        </GlassPanel>
      </AbsoluteFill>
    </KineticSceneStage>
  );
};

/** SCENE 3 — STYLE D: CINEMA MONO MIDNIGHT COUNTDOWN (6.50–9.62s) */
const SceneCinemaClock: React.FC<{ duration: number; videoSrc?: string }> = ({ duration, videoSrc }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sec = frame / fps; // "12 malam" at local 1.12s (f34)
  const hit = sec >= 1.12;
  const hitP = spring({ frame: Math.max(0, frame - 34), fps, config: SPRING_PRESETS.smooth });
  const lineIn = interpolate(frame, [0, 18], [0, 1], { extrapolateRight: 'clamp', easing: Easing.bezier(0.16, 1, 0.3, 1) });
  const displayTime = sec < 0.43 ? '23:57' : sec < 0.80 ? '23:58' : sec < 1.12 ? '23:59' : '00:00';
  const zoom = interpolate(sec, [0, duration / fps], [1.04, 1.12], { extrapolateRight: 'clamp' });

  return (
    <KineticSceneStage kind="shutter" exitKind="iris" frame={frame} duration={duration} id="cinema-clock" accent={GOLD}>
      <AbsoluteFill style={{ background: '#060607', overflow: 'hidden' }}>
        {videoSrc && (
          <OffthreadVideo
            src={staticFile(videoSrc)}
            startFrom={195}
            muted
            style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'grayscale(1) brightness(0.30) contrast(1.24)', transform: `scale(${zoom.toFixed(4)})` }}
          />
        )}
        <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 44%, rgba(6,6,7,0.18) 0%, rgba(6,6,7,0.92) 76%)' }} />
        {hit && (
          <div
            style={{
              position: 'absolute',
              left: '50%',
              top: '46%',
              width: 780,
              height: 520,
              transform: 'translate(-50%,-50%)',
              borderRadius: '50%',
              background: `radial-gradient(circle, rgba(217,164,65,${(0.24 * hitP).toFixed(3)}) 0%, transparent 68%)`,
              filter: 'blur(38px)',
            }}
          />
        )}
        <div style={{ position: 'absolute', left: 88, top: 150, bottom: 340, width: 1.5, background: 'rgba(245,240,232,0.18)', transformOrigin: 'top', transform: `scaleY(${lineIn.toFixed(3)})` }} />
        <div style={{ position: 'absolute', left: 118, top: 146, fontFamily: 'NyuwanMono', fontSize: 21, letterSpacing: 5, color: 'rgba(245,240,232,0.58)' }}>
          02 · MIDNIGHT WAIT
        </div>

        <div style={{ position: 'absolute', left: 118, right: 88, top: 615 }}>
          <div style={{ fontFamily: 'NyuwanSerif', fontStyle: 'italic', fontSize: 64, color: 'rgba(245,240,232,0.78)', lineHeight: 1.05, marginBottom: 14 }}>
            {hit ? 'tepat pukul' : 'begadang sampai'}
          </div>
          <div
            style={{
              fontFamily: 'NyuwanDisplay',
              fontWeight: 800,
              fontSize: 216,
              letterSpacing: -10,
              lineHeight: 0.9,
              color: hit ? GOLD : '#F5F0E8',
              transform: `scale(${hit ? interpolate(hitP, [0, 1], [1.08, 1]).toFixed(3) : '1'})`,
              transformOrigin: 'left center',
            }}
          >
            {displayTime}
          </div>
          <div style={{ width: hit ? `${(240 * hitP).toFixed(0)}px` : '100px', height: 3, background: hit ? GOLD : 'rgba(245,240,232,0.34)', marginTop: 34 }} />
          <div style={{ marginTop: 28, fontFamily: 'NyuwanDisplay', fontWeight: 700, fontSize: 54, letterSpacing: -1.5, color: hit ? '#F5F0E8' : 'rgba(245,240,232,0.62)' }}>
            {hit ? 'Jam 12 malam. Diskon dibuka.' : 'Menunggu voucher tengah malam'}
          </div>
        </div>

        <div style={{ position: 'absolute', left: 118, right: 88, bottom: 365, paddingTop: 24, borderTop: '1px solid rgba(245,240,232,0.20)', display: 'flex', justifyContent: 'space-between', fontFamily: 'NyuwanMono', fontSize: 21, letterSpacing: 3 }}>
          <span style={{ color: 'rgba(245,240,232,0.58)' }}>TARGET · VOUCHER</span>
          <span style={{ color: hit ? GOLD : 'rgba(245,240,232,0.58)' }}>{hit ? 'DIBUKA ●' : 'STANDBY'}</span>
        </div>
        <AbsoluteFill style={{ backgroundImage: `url("${GRAIN}")`, backgroundSize: '200px 200px', opacity: 0.06, mixBlendMode: 'screen', pointerEvents: 'none' }} />
      </AbsoluteFill>
    </KineticSceneStage>
  );
};

/** SCENE 5 — STYLE D: CINEMA MONO Rp27.000 REVEAL (14.50–16.78s) */
const SceneCinemaSlam: React.FC<{ duration: number; videoSrc?: string }> = ({ duration, videoSrc }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sec = frame / fps;
  const lineIn = interpolate(frame, [0, 14], [0, 1], { extrapolateRight: 'clamp', easing: Easing.bezier(0.16, 1, 0.3, 1) });
  const ruleP = spring({ frame: Math.max(0, frame - 10), fps, config: SPRING_PRESETS.smooth });
  const subIn = interpolate(frame, [14, 24], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const zoom = interpolate(sec, [0, duration / fps], [1.06, 1.15], { extrapolateRight: 'clamp' });

  return (
    <KineticSceneStage kind="whip-up" exitKind="whip-left" frame={frame} duration={duration} id="cinema-slam" accent={GOLD}>
      <AbsoluteFill style={{ background: '#060607', overflow: 'hidden' }}>
        {videoSrc && (
          <OffthreadVideo
            src={staticFile(videoSrc)}
            startFrom={435}
            muted
            style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'grayscale(1) brightness(0.46) contrast(1.22)', transform: `scale(${zoom.toFixed(4)})` }}
          />
        )}
        <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 42%, rgba(6,6,7,0.12) 0%, rgba(6,6,7,0.92) 78%)' }} />
        <div style={{ position: 'absolute', left: 88, top: 150, bottom: 340, width: 1.5, background: 'rgba(245,240,232,0.18)', transformOrigin: 'top', transform: `scaleY(${lineIn.toFixed(3)})` }} />
        <div style={{ position: 'absolute', left: 118, top: 146, fontFamily: 'NyuwanMono', fontSize: 21, letterSpacing: 5, color: 'rgba(245,240,232,0.58)' }}>
          03 · HASIL BEGADANG
        </div>

        <div style={{ position: 'absolute', left: 118, right: 72, top: 615 }}>
          <div style={{ fontFamily: 'NyuwanSerif', fontStyle: 'italic', fontSize: 80, color: 'rgba(245,240,232,0.84)', lineHeight: 1.0, marginBottom: 14 }}>
            tiga jam begadang
          </div>
          <MaskedWords
            words={['CUMA']}
            frame={frame}
            fps={fps}
            startFrame={2}
            stagger={3}
            fontSize={148}
            color="#F5F0E8"
            lineHeight={0.90}
            letterSpacing={-6}
            textShadow="0 12px 40px rgba(0,0,0,0.65)"
          />
          <MaskedWords
            words={['27', 'RIBU.']}
            frame={frame}
            fps={fps}
            startFrame={6}
            stagger={3}
            fontSize={158}
            color={GOLD}
            lineHeight={0.90}
            letterSpacing={-7}
            textShadow="0 12px 40px rgba(0,0,0,0.65)"
          />
          <div style={{ width: `${(210 * ruleP).toFixed(0)}px`, height: 3, background: GOLD, marginTop: 38 }} />
          <div style={{ fontFamily: 'NyuwanMono', fontSize: 25, letterSpacing: 4, color: 'rgba(245,240,232,0.72)', marginTop: 26, opacity: subIn, transform: `translateY(${((1 - subIn) * 14).toFixed(1)}px)` }}>
            CUMA 9%  ·  RP9.000 PER JAM
          </div>
        </div>

        <div style={{ position: 'absolute', left: 118, right: 72, bottom: 365, fontFamily: 'NyuwanSans', fontSize: 33, color: 'rgba(245,240,232,0.76)', opacity: subIn }}>
          “Modal tiga jam penuh buat selisih receh.”
        </div>
        <AbsoluteFill style={{ backgroundImage: `url("${GRAIN}")`, backgroundSize: '200px 200px', opacity: 0.06, mixBlendMode: 'screen', pointerEvents: 'none' }} />
      </AbsoluteFill>
    </KineticSceneStage>
  );
};

export const KineticABCShowcase: React.FC<{ variant?: 'ABC' | 'ABD'; videoSrc?: string; watermarkSrc?: string }> = ({
  variant = 'ABC',
  videoSrc,
  watermarkSrc,
}) => {
  useBundledFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sec = frame / fps;
  const useCinemaD = variant === 'ABD';

  const onLight = useCinemaD
    ? (sec >= 2.60 && sec < 6.55) || (sec >= 16.58 && sec < 21.12)
    : (sec >= 2.60 && sec < 9.55) || (sec >= 14.55 && sec < 21.12);
  const liveZoom =
    sec < 2.68
      ? interpolate(sec, [0, 2.68], [1.0, 1.055], { extrapolateRight: 'clamp' })
      : sec >= 13.05 && sec < 14.58
      ? interpolate(sec, [13.05, 14.58], [1.02, 1.19], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.in(Easing.cubic) })
      : sec >= 24.80
      ? interpolate(sec, [24.80, 26.25], [1.09, 1.03], { extrapolateRight: 'clamp' })
      : 1.02;

  const priceRoll = Math.round(interpolate(sec, [1.82, 2.30], [0, 300], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) }));
  const notifIn = spring({ frame: Math.max(0, frame - 4), fps, config: SPRING_PRESETS.snappy });
  const bonusIn = spring({ frame: Math.max(0, frame - f(10.55)), fps, config: SPRING_PRESETS.punchy });
  const verdictIn = spring({ frame: Math.max(0, frame - f(24.86)), fps, config: SPRING_PRESETS.heavy });
  const [vx, vy] = squashScale(frame, f(25.00), 0.14);

  return (
    <AbsoluteFill style={{ background: '#070A0D', overflow: 'hidden' }}>
      <AbsoluteFill style={{ transform: `scale(${liveZoom.toFixed(4)})` }}>
        {videoSrc ? (
          <OffthreadVideo src={staticFile(videoSrc)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        ) : (
          <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 38%, ${PAL.surface} 0%, ${PAL.darkBg} 52%, #050706 100%)` }} />
        )}
      </AbsoluteFill>

      {/* SCENE 1 — STYLE A: Liquid Glass Notification Hook (0.00–2.72s) */}
      {sec < 2.72 && (
        <AbsoluteFill style={{ pointerEvents: 'none' }}>
          <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(6,10,12,0.58) 0%, rgba(6,10,12,0.06) 38%, rgba(6,10,12,0.62) 100%)' }} />
          <GlassPanel
            style={{
              position: 'absolute',
              left: 64,
              right: 64,
              top: 215,
              borderRadius: 34,
              padding: '22px 28px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              transform: `translateY(${((1 - notifIn) * -70).toFixed(1)}px)`,
              opacity: notifIn,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
              <div style={{ width: 56, height: 56, borderRadius: 16, background: `linear-gradient(135deg, ${ACCENT}, ${ACCENT_DEEP})`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'NyuwanMono', fontSize: 28, color: '#051510' }}>
                Rp
              </div>
              <div>
                <div style={{ fontFamily: 'NyuwanSans', fontWeight: 700, fontSize: 26, color: '#FFFFFF' }}>Target Belanja Hari Ini</div>
                <div style={{ fontFamily: 'NyuwanSans', fontSize: 21, color: 'rgba(255,255,255,0.68)' }}>Misi buru diskon tengah malam</div>
              </div>
            </div>
            <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 38, color: ACCENT }}>Rp{priceRoll}rb</div>
            <LightSweep frame={frame} startFrame={f(1.9)} durationFrames={18} opacity={0.32} />
          </GlassPanel>
          <CalmSubtitles sec={sec} y={1315} />
        </AbsoluteFill>
      )}

      {/* SCENE 2 — STYLE B: Halftone Risograph */}
      <Sequence from={f(2.60)} durationInFrames={f(6.72) - f(2.60)}>
        <SceneRisoApps duration={f(6.72) - f(2.60)} />
      </Sequence>

      {/* SCENE 3 — STYLE C (Neo-Brutal) or D (Cinema Mono) */}
      <Sequence from={f(6.50)} durationInFrames={f(9.62) - f(6.50)}>
        {useCinemaD ? <SceneCinemaClock duration={f(9.62) - f(6.50)} videoSrc={videoSrc} /> : <SceneBrutalClock duration={f(9.62) - f(6.50)} />}
      </Sequence>

      {/* SCENE 4A — STYLE A: Liquid Glass Live Handoff Banner */}
      {sec >= 9.50 && sec < 13.08 && (
        <AbsoluteFill style={{ pointerEvents: 'none' }}>
          <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(6,10,12,0.10) 0%, rgba(6,10,12,0) 48%, rgba(6,10,12,0.72) 100%)' }} />
          <GlassPanel
            style={{
              position: 'absolute',
              left: 68,
              right: 68,
              top: 1090,
              borderRadius: 28,
              padding: '20px 28px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              transform: `translateY(${((1 - bonusIn) * 60).toFixed(1)}px)`,
              opacity: bonusIn,
            }}
          >
            <span style={{ fontFamily: 'NyuwanMono', fontSize: 22, color: 'rgba(255,255,255,0.82)' }}>HP LU → HP ADEK</span>
            <span style={{ fontFamily: 'NyuwanMono', fontSize: 21, color: '#062017', background: ACCENT, padding: '8px 18px', borderRadius: 99 }}>+ USER BARU</span>
          </GlassPanel>
          <CalmSubtitles sec={sec} y={1300} />
        </AbsoluteFill>
      )}

      {/* SCENE 4B — STYLE A: Glowing Gradient Build-Up */}
      {sec >= 13.05 && sec < 14.60 && (
        <AbsoluteFill style={{ background: 'radial-gradient(circle at 50% 42%, transparent 32%, rgba(6,10,12,0.75) 100%)', pointerEvents: 'none' }}>
          <div style={{ position: 'absolute', left: 68, right: 68, top: 1180 }}>
            <MaskedWords words={['DEMI', 'BERAPA', 'DISKONNYA?']} frame={frame} fps={fps} startFrame={f(13.15)} stagger={4} fontSize={90} color="#FFFFFF" accentWord="BERAPA" accentColor={ACCENT} align="center" lineHeight={0.94} textShadow="0 10px 36px rgba(0,0,0,0.85)" />
          </div>
        </AbsoluteFill>
      )}

      {/* SCENE 5 — STYLE C (Neo-Brutal) or D (Cinema Mono) */}
      <Sequence from={f(14.50)} durationInFrames={f(16.78) - f(14.50)}>
        {useCinemaD ? <SceneCinemaSlam duration={f(16.78) - f(14.50)} videoSrc={videoSrc} /> : <SceneBrutalSlam duration={f(16.78) - f(14.50)} videoSrc={videoSrc} />}
      </Sequence>

      {/* SCENE 6 — STYLE B: Halftone Risograph Spy Dossier */}
      <Sequence from={f(16.58)} durationInFrames={f(21.22) - f(16.58)}>
        <SceneRisoSpy duration={f(21.22) - f(16.58)} videoSrc={videoSrc} />
      </Sequence>

      {/* SCENE 7 — STYLE A: Liquid Glass Math Dashboard */}
      <Sequence from={f(21.02)} durationInFrames={f(24.92) - f(21.02)}>
        <SceneGlassMath duration={f(24.92) - f(21.02)} videoSrc={videoSrc} />
      </Sequence>

      {/* SCENE 8 — STYLE C (Brutal Sticker) or D (Cinema Mono Verdict) */}
      {sec >= 24.75 && useCinemaD && (
        <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(6,6,7,0.18) 0%, rgba(6,6,7,0.06) 44%, rgba(6,6,7,0.92) 100%)', pointerEvents: 'none' }}>
          <div style={{ position: 'absolute', left: 96, right: 96, top: 1215, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div style={{ width: `${(160 * verdictIn).toFixed(0)}px`, height: 3, background: GOLD, marginBottom: 20 }} />
            <div style={{ fontFamily: 'NyuwanSerif', fontStyle: 'italic', fontSize: 44, color: 'rgba(245,240,232,0.84)', marginBottom: 8, opacity: verdictIn }}>
              ujungnya ini cuma
            </div>
            <MaskedWords
              words={['KELAKUAN', 'ORANG', 'MISKIN.']}
              frame={frame}
              fps={fps}
              startFrame={f(24.76)}
              stagger={2}
              fontSize={86}
              color="#F5F0E8"
              accentWord="MISKIN"
              accentColor={GOLD}
              align="center"
              lineHeight={0.94}
              letterSpacing={-3}
              textShadow="0 10px 38px rgba(0,0,0,0.85)"
            />
          </div>
          <AbsoluteFill style={{ backgroundImage: `url("${GRAIN}")`, backgroundSize: '200px 200px', opacity: 0.05, mixBlendMode: 'screen' }} />
        </AbsoluteFill>
      )}
      {sec >= 24.75 && !useCinemaD && (
        <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(6,10,12,0.08) 0%, rgba(6,10,12,0) 52%, rgba(6,10,12,0.78) 100%)', pointerEvents: 'none' }}>
          <div style={{ position: 'absolute', left: 0, right: 0, top: 1215, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div
              style={{
                background: ACID,
                color: INK,
                border: `7px solid ${INK}`,
                boxShadow: `12px 12px 0 ${INK}`,
                padding: '18px 36px',
                fontFamily: 'NyuwanDisplay',
                fontWeight: 800,
                fontSize: 64,
                letterSpacing: -2.5,
                lineHeight: 0.96,
                textAlign: 'center',
                transform: `rotate(-2.4deg) scale(${(interpolate(verdictIn, [0, 1], [1.9, 1]) * vx).toFixed(3)}, ${(interpolate(verdictIn, [0, 1], [1.9, 1]) * vy).toFixed(3)})`,
                opacity: verdictIn,
              }}
            >
              KELAKUAN
              <br />
              ORANG MISKIN.
            </div>
          </div>
        </AbsoluteFill>
      )}

      <BrandMark onLight={onLight} brutal={!useCinemaD && ((sec >= 6.50 && sec < 9.62) || (sec >= 14.50 && sec < 16.78))} src={watermarkSrc} />

      {[
        resolveRealSfx('liquid-glass', 'notif-pop', 1.90, 0.14),
        resolveRealSfx('halftone-riso', 'transition', 2.60, 0.22),
        resolveRealSfx('halftone-riso', 'card-enter', 3.12, 0.24),
        resolveRealSfx('halftone-riso', 'card-enter', 4.33, 0.24),
        resolveRealSfx(useCinemaD ? 'cinema-mono' : 'neo-brutal', 'transition', 6.50, useCinemaD ? 0.24 : 0.30),
        resolveRealSfx(useCinemaD ? 'cinema-mono' : 'neo-brutal', 'clock-tick', 6.93, useCinemaD ? 0.14 : 0.22),
        resolveRealSfx(useCinemaD ? 'cinema-mono' : 'neo-brutal', 'clock-tick', 7.30, useCinemaD ? 0.14 : 0.22),
        resolveRealSfx(useCinemaD ? 'cinema-mono' : 'neo-brutal', 'stamp-slam', 7.63, useCinemaD ? 0.30 : 0.44),
        resolveRealSfx('liquid-glass', 'card-enter', 9.50, 0.18),
        resolveRealSfx('liquid-glass', 'ui-tap', 10.55, 0.15),
        resolveRealSfx('prop', 'money', 11.62, 0.19),
        resolveRealSfx(useCinemaD ? 'cinema-mono' : 'neo-brutal', 'transition', 14.50, useCinemaD ? 0.26 : 0.32),
        resolveRealSfx(useCinemaD ? 'cinema-mono' : 'neo-brutal', 'stamp-slam', 15.00, useCinemaD ? 0.32 : 0.46),
        resolveRealSfx('halftone-riso', 'transition', 16.58, 0.22),
        resolveRealSfx('halftone-riso', 'snapshot', 17.05, 0.25),
        resolveRealSfx('halftone-riso', 'tab-tick', 19.58, 0.26),
        resolveRealSfx('halftone-riso', 'tab-tick', 19.88, 0.26),
        resolveRealSfx('halftone-riso', 'tab-tick', 20.18, 0.26),
        resolveRealSfx('halftone-riso', 'tab-tick', 20.48, 0.26),
        resolveRealSfx('liquid-glass', 'transition', 21.02, 0.24),
        resolveRealSfx('liquid-glass', 'metric-lock', 21.95, 0.34),
        resolveRealSfx(useCinemaD ? 'cinema-mono' : 'shared', 'verdict', 24.86, useCinemaD ? 0.32 : 0.28),
      ].map((cue, idx) => (
        <Sequence key={idx} from={f(cue.at)}>
          <Audio src={staticFile(cue.src)} volume={cue.vol} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
