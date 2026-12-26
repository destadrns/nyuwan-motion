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
  pendulumDeg,
  resolveAdaptivePalette,
  squashScale,
  velocityBlur,
} from '../components/KineticMotionKit';
import { DirectionalBlurLayer } from '../components/VisualScenes';

const W = 1080;
const FPS = 30;
export const DEMO_DURATION_SEC = 26.25;

// Adaptive Editorial Palette matched dynamically from transcript (c02 -> finansial-editorial)
const PAL = resolveAdaptivePalette('finansial-editorial');
const CREAM = PAL.lightBg;
const INK = PAL.inkOnLight;
const BARA = PAL.accent;
const BARA_BRIGHT = PAL.accentBright;
const GOLD = PAL.accent2;
const MIDNIGHT = PAL.darkBg;
const IVORY = PAL.inkOnDark;
const MUTED_DARK = 'rgba(245, 242, 235, 0.58)';
const MUTED_LIGHT = 'rgba(17, 26, 22, 0.54)';

const GRAIN_URL = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="220" height="220"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch"/></filter><rect width="100%" height="100%" filter="url(#n)" opacity="1"/></svg>`
)}`;

const f = (sec: number) => Math.round(sec * FPS);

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
  const [handle] = useState(() => delayRender('load-nyuwan-fonts'));
  useEffect(() => {
    loadLocalFonts()
      .then(() => continueRender(handle))
      .catch((err) => {
        console.error('Font load error', err);
        continueRender(handle);
      });
  }, [handle]);
};

const PaperTexture: React.FC<{ dark?: boolean; opacity?: number }> = ({
  dark = false,
  opacity = 0.055,
}) => (
  <AbsoluteFill
    style={{
      backgroundImage: `url("${GRAIN_URL}")`,
      backgroundSize: '220px 220px',
      opacity,
      mixBlendMode: dark ? 'screen' : 'multiply',
      pointerEvents: 'none',
    }}
  />
);

/** Parallax-drifting background grid so depth separates smoothly from hero content. */
const ParallaxGrid: React.FC<{
  color: string;
  step?: number;
  opacity?: number;
  dx?: number;
  dy?: number;
}> = ({ color, step = 84, opacity = 0.06, dx = 0, dy = 0 }) => (
  <AbsoluteFill
    style={{
      backgroundImage: `linear-gradient(to right, ${color} 1px, transparent 1px), linear-gradient(to bottom, ${color} 1px, transparent 1px)`,
      backgroundSize: `${step}px ${step}px`,
      backgroundPosition: `${dx.toFixed(1)}px ${dy.toFixed(1)}px`,
      opacity,
      pointerEvents: 'none',
    }}
  />
);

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

const CalmSubtitleBar: React.FC<{ sec: number; y?: number }> = ({ sec, y = 1320 }) => {
  const line = LIVE_SUBS.find((s) => sec >= s.start && sec < s.end);
  if (!line) return null;
  const age = sec - line.start;
  const enter = interpolate(age, [0, 0.14], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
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
        opacity: enter,
        transform: `translateY(${((1 - enter) * 10).toFixed(1)}px)`,
        fontFamily: 'NyuwanSans',
        fontWeight: 550,
        fontSize: 50,
        lineHeight: 1.2,
        textAlign: 'center',
        textShadow: '0 3px 18px rgba(0,0,0,0.68)',
        pointerEvents: 'none',
      }}
    >
      {line.words.map((w, i) => {
        const active = sec >= w.at && (i === line.words.length - 1 || sec < line.words[i + 1].at);
        const spoken = sec >= w.at;
        return (
          <span
            key={i}
            style={{
              color: active ? GOLD : spoken ? '#FCFAF5' : 'rgba(252,250,245,0.65)',
            }}
          >
            {w.text}
          </span>
        );
      })}
    </div>
  );
};

/** Phone mockup with animated tap ripple + diagonal glossy LightSweep glare. */
const PhoneCard: React.FC<{
  title: string;
  accent: string;
  darkUI?: boolean;
  price: string;
  oldPrice?: string;
  badge: string;
  active?: boolean;
  localFrame: number;
  sweepAt?: number;
  tapAt?: number;
}> = ({
  title,
  accent,
  darkUI = false,
  price,
  oldPrice,
  badge,
  active,
  localFrame,
  sweepAt = 24,
  tapAt,
}) => {
  const bg = darkUI ? '#16161B' : '#FFFFFF';
  const fg = darkUI ? '#F8F5F0' : '#181412';
  const line = darkUI ? 'rgba(255,255,255,0.14)' : 'rgba(20,17,16,0.12)';
  const tapAge = tapAt !== undefined ? localFrame - tapAt : -1;
  const rippleScale = tapAge >= 0 && tapAge < 22 ? interpolate(tapAge, [0, 22], [0.2, 2.3]) : 0;
  const rippleOp = tapAge >= 0 && tapAge < 22 ? interpolate(tapAge, [0, 22], [0.75, 0]) : 0;
  const btnPress = tapAge >= 0 && tapAge < 8 ? interpolate(tapAge, [0, 3, 8], [1, 0.90, 1]) : 1;

  return (
    <div
      style={{
        position: 'relative',
        width: 396,
        height: 660,
        borderRadius: 46,
        background: bg,
        border: `4px solid ${active ? accent : line}`,
        boxShadow: active
          ? `0 34px 72px rgba(20,17,16,0.34), 0 0 0 6px ${accent}33`
          : '0 16px 36px rgba(20,17,16,0.14)',
        padding: '28px 26px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        overflow: 'hidden',
      }}
    >
      <div>
        <div
          style={{
            width: 108,
            height: 15,
            borderRadius: 99,
            background: darkUI ? '#2C2D35' : '#E6DDD0',
            margin: '0 auto 22px',
          }}
        />
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: `2px solid ${line}`,
            paddingBottom: 15,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 22, height: 22, borderRadius: 6, background: accent }} />
            <span style={{ fontFamily: 'NyuwanMono', fontSize: 22, color: fg, letterSpacing: 1 }}>
              {title}
            </span>
          </div>
          <span
            style={{
              fontFamily: 'NyuwanMono',
              fontSize: 17,
              color: accent,
              opacity: 0.65 + 0.35 * Math.sin(localFrame * 0.28),
            }}
          >
            ● LIVE
          </span>
        </div>

        <div
          style={{
            marginTop: 22,
            height: 176,
            borderRadius: 22,
            background: darkUI ? '#24252E' : '#F3ECE2',
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
          }}
        >
          {/* Real CC0 Blender-rendered 3D shopping bag / dollar asset */}
          <Img
            src={staticFile(darkUI ? 'assets/3dicons/dollar.png' : 'assets/3dicons/bag.png')}
            style={{
              width: 152,
              height: 152,
              objectFit: 'contain',
              transform: `translateY(${(Math.sin(localFrame * 0.14) * 6).toFixed(1)}px) rotate(${(Math.sin(localFrame * 0.08) * 4).toFixed(1)}deg)`,
              filter: 'drop-shadow(0 16px 24px rgba(0,0,0,0.28))',
            }}
          />
          <div
            style={{
              position: 'absolute',
              top: 14,
              right: 14,
              background: accent,
              color: IVORY,
              fontFamily: 'NyuwanMono',
              fontSize: 16,
              padding: '6px 11px',
              borderRadius: 8,
            }}
          >
            {badge}
          </div>
        </div>

        <div style={{ marginTop: 20, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ width: '82%', height: 13, borderRadius: 7, background: line }} />
          <div style={{ width: '54%', height: 13, borderRadius: 7, background: line }} />
        </div>
      </div>

      <div>
        {oldPrice && (
          <div
            style={{
              fontFamily: 'NyuwanMono',
              fontSize: 21,
              color: darkUI ? 'rgba(255,255,255,0.45)' : 'rgba(20,17,16,0.42)',
              textDecoration: 'line-through',
              marginBottom: 4,
            }}
          >
            {oldPrice}
          </div>
        )}
        <div
          style={{
            fontFamily: 'NyuwanDisplay',
            fontWeight: 800,
            fontSize: 44,
            color: fg,
            letterSpacing: -1,
            marginBottom: 16,
          }}
        >
          {price}
        </div>
        <div
          style={{
            position: 'relative',
            height: 60,
            borderRadius: 16,
            background: active ? accent : darkUI ? '#2D2E38' : '#E7DED2',
            color: active ? IVORY : fg,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: 'NyuwanMono',
            fontSize: 21,
            letterSpacing: 1.5,
            transform: `scale(${btnPress.toFixed(3)})`,
            overflow: 'hidden',
          }}
        >
          {active ? 'CEK VOUCHER →' : 'BANDINGKAN'}
          {rippleOp > 0.01 && (
            <div
              style={{
                position: 'absolute',
                width: 64,
                height: 64,
                borderRadius: '50%',
                border: `4px solid ${IVORY}`,
                transform: `scale(${rippleScale.toFixed(2)})`,
                opacity: rippleOp,
              }}
            />
          )}
        </div>
      </div>

      {/* Diagonal optical screen glare sweep */}
      <LightSweep frame={localFrame} startFrame={sweepAt} durationFrames={22} opacity={darkUI ? 0.22 : 0.48} />
    </div>
  );
};

/** Persistent brand mark BD — crisp dark ink on cream, luminous on dark. */
const BrandMark: React.FC<{ onCream: boolean }> = ({ onCream }) => (
  <div
    style={{
      position: 'absolute',
      left: 60,
      top: 104,
      width: 106,
      opacity: onCream ? 0.36 : 0.34,
      filter: onCream
        ? 'grayscale(1) brightness(0.18)'
        : 'drop-shadow(0 2px 10px rgba(0,0,0,0.45))',
      pointerEvents: 'none',
    }}
  >
    <Img src={staticFile('media/bd-watermark.png')} style={{ width: '100%', height: 'auto' }} />
  </div>
);

/** SCENE 2 — 3D App-Switch Battle (Whip-Left in + Camera Breath + Tap Ripple + LightSweep) */
const SceneAppSwitch: React.FC<{ duration: number }> = ({ duration }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sec = frame / fps;
  const breath = cameraBreath(frame, fps, 6, 4, 0.016);
  const rightActive = sec >= 2.05;
  const camX = interpolate(sec, [0, 1.85, 2.55, 3.94], [28, 22, -26, -34], {
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const arrowDraw = interpolate(sec, [1.75, 2.38], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });
  const leftScale = rightActive
    ? interpolate(sec, [2.05, 2.45], [1.0, 0.91], { extrapolateRight: 'clamp' })
    : 1.02;
  const rightScale = rightActive
    ? interpolate(sec, [2.05, 2.45], [0.94, 1.04], { extrapolateRight: 'clamp' })
    : 0.94;
  const bandGrow = spring({ frame: Math.max(0, frame - 4), fps, config: SPRING_PRESETS.snappy });

  return (
    <KineticSceneStage kind="whip-left" exitKind="iris" frame={frame} duration={duration} id="s2" accent={BARA}>
      <AbsoluteFill style={{ background: CREAM, overflow: 'hidden' }}>
        <ParallaxGrid color={INK} step={84} opacity={0.055} dx={camX * 0.45} dy={breath.y * 0.6} />
        <PaperTexture opacity={0.06} />

        {/* Skewed living accent ribbon behind phones */}
        <div
          style={{
            position: 'absolute',
            left: -200,
            right: -200,
            top: 900,
            height: 290,
            background: BARA,
            opacity: 0.13,
            transform: `translateY(${(breath.y * 0.7).toFixed(1)}px) rotate(-7deg) scaleX(${bandGrow})`,
          }}
        />

        {/* Staggered baseline-masked editorial header */}
        <div style={{ position: 'absolute', left: 72, right: 120, top: 235 }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 12,
              fontFamily: 'NyuwanMono',
              fontSize: 25,
              color: BARA,
              letterSpacing: 3,
              marginBottom: 14,
              opacity: interpolate(frame, [2, 10], [0, 1], { extrapolateRight: 'clamp' }),
            }}
          >
            <span style={{ width: 32, height: 4, background: BARA, display: 'inline-block' }} />
            LANGKAH 01
          </div>
          <MaskedWords
            words={['BUKA', 'dua', 'APLIKASI.']}
            frame={frame}
            fps={fps}
            startFrame={4}
            stagger={4}
            fontSize={96}
            color={INK}
            italicWord="dua"
            accentColor={BARA}
            lineHeight={0.94}
          />
        </div>

        {/* 3D Perspective Phone Stage with continuous parallax drift */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            transform: `translate3d(${(camX + breath.x).toFixed(1)}px, ${breath.y.toFixed(1)}px, 0) scale(${breath.scale.toFixed(4)})`,
          }}
        >
          <div style={{ position: 'absolute', left: 82, top: 565 }}>
            <Card3D
              id="ph-left"
              frame={frame}
              fps={fps}
              delay={6}
              fromY={300}
              fromX={-120}
              restRotateY={16}
              restRotateX={5}
              restRotateZ={-4.5}
              scale={leftScale}
            >
              <PhoneCard
                title="SHOPEE"
                accent="#E85A34"
                price="Rp299.000"
                oldPrice="Rp300.000"
                badge="VOUCHER?"
                active={!rightActive}
                localFrame={frame}
                sweepAt={24}
                tapAt={32}
              />
            </Card3D>
          </div>

          <div style={{ position: 'absolute', left: 556, top: 635 }}>
            <Card3D
              id="ph-right"
              frame={frame}
              fps={fps}
              delay={52}
              fromY={320}
              fromX={140}
              restRotateY={-16}
              restRotateX={5}
              restRotateZ={4.5}
              scale={rightScale}
            >
              <PhoneCard
                title="TIKTOK"
                accent={GOLD}
                darkUI
                price="Rp295.000"
                oldPrice="Rp300.000"
                badge="CEK LAGI"
                active={rightActive}
                localFrame={frame}
                sweepAt={74}
                tapAt={86}
              />
            </Card3D>
          </div>

          {/* Dynamic curved switch arrow + traveling comet dot */}
          <svg
            width="360"
            height="180"
            viewBox="0 0 360 180"
            style={{ position: 'absolute', left: 372, top: 430, overflow: 'visible' }}
          >
            <path
              d="M 22 118 Q 182 -26 322 132"
              fill="none"
              stroke={BARA}
              strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray="480"
              strokeDashoffset={480 * (1 - arrowDraw)}
            />
            {arrowDraw > 0.85 && (
              <path
                d="M 294 114 L 328 138 L 302 158"
                fill="none"
                stroke={BARA}
                strokeWidth="12"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
          </svg>
        </div>

        {/* Bottom Swiss datum */}
        <div
          style={{
            position: 'absolute',
            left: 72,
            right: 120,
            bottom: 430,
            borderTop: `3px solid ${INK}`,
            paddingTop: 20,
            display: 'flex',
            justifyContent: 'space-between',
            fontFamily: 'NyuwanMono',
            fontSize: 27,
            color: INK,
          }}
        >
          <span>TARGET: RP300.000</span>
          <span style={{ color: BARA }}>{rightActive ? 'BANDINGKAN #2' : 'BANDINGKAN #1'}</span>
        </div>
      </AbsoluteFill>
    </KineticSceneStage>
  );
};

/** SCENE 3 — Midnight Flash-Sale Countdown (Iris In + Anticipation Tick Pulses + Radial Wave) */
const SceneMidnightClock: React.FC<{ duration: number }> = ({ duration }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sec = frame / fps; // "12 malam" at local 1.12s (f34)
  const hit = sec >= 1.12;
  const hitAge = Math.max(0, sec - 1.12);
  const breath = cameraBreath(frame, fps, 4, 4, 0.015);

  // Subtle anticipation tick dip on each second flip (23:57 -> 23:58 -> 23:59 -> 00:00)
  const tickFrames = [13, 24, 34];
  let tickScale = 1;
  for (const tf of tickFrames) {
    const d = frame - tf;
    if (d >= -3 && d < 0) tickScale *= interpolate(d, [-3, 0], [1, 0.96]);
    else if (d >= 0 && d < 9) tickScale *= interpolate(d, [0, 2, 9], [tf === 34 ? 1.14 : 1.05, 0.99, 1]);
  }
  const [sqX, sqY] = squashScale(frame, 34, 0.10);

  const ringExpand = hit ? interpolate(hitAge, [0, 0.7], [0.7, 2.5], { extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) }) : 0;
  const ringFade = hit ? interpolate(hitAge, [0, 0.7], [0.9, 0], { extrapolateRight: 'clamp' }) : 0;
  const displayTime = sec < 0.43 ? '23:57' : sec < 0.80 ? '23:58' : sec < 1.12 ? '23:59' : '00:00';
  const secAngle = interpolate(sec, [0, 1.12, 2.88], [260, 360, 430]);
  const shakeX = hit ? Math.sin(frame * 3.0) * 12 * Math.exp(-hitAge * 10) : 0;
  const shakeY = hit ? Math.cos(frame * 3.7) * 9 * Math.exp(-hitAge * 10) : 0;

  return (
    <KineticSceneStage kind="iris" exitKind="whip-up" frame={frame} duration={duration} id="s3" accent={BARA}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(circle at 50% 44%, #1C1821 0%, ${MIDNIGHT} 68%)`,
          overflow: 'hidden',
          transform: `translate(${(shakeX + breath.x).toFixed(1)}px, ${(shakeY + breath.y).toFixed(1)}px) scale(${breath.scale.toFixed(4)})`,
        }}
      >
        <ParallaxGrid color="#FFFFFF" step={96} opacity={0.045} dx={breath.x * 1.4} dy={breath.y * 1.4} />
        <PaperTexture dark opacity={0.045} />

        {/* Dual shockwave rings on midnight strike */}
        {hit && (
          <>
            <div
              style={{
                position: 'absolute',
                left: W / 2 - 300,
                top: 840 - 300,
                width: 600,
                height: 600,
                borderRadius: '50%',
                border: `10px solid ${BARA}`,
                transform: `scale(${ringExpand})`,
                opacity: ringFade,
              }}
            />
            <div
              style={{
                position: 'absolute',
                left: W / 2 - 260,
                top: 840 - 260,
                width: 520,
                height: 520,
                borderRadius: '50%',
                border: `4px solid ${GOLD}`,
                transform: `scale(${Math.max(0.6, ringExpand * 0.78)})`,
                opacity: ringFade * 0.8,
              }}
            />
          </>
        )}

        {/* Outer rotating precision dial (clean center!) */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transform: `translateY(-120px) scale(${tickScale.toFixed(3)})`,
          }}
        >
          <svg width="780" height="780" viewBox="-390 -390 780 780">
            <circle r="340" fill="none" stroke={hit ? BARA : 'rgba(251,245,236,0.16)'} strokeWidth={hit ? 10 : 4} />
            <circle
              r="305"
              fill="none"
              stroke="rgba(251,245,236,0.10)"
              strokeWidth="2"
              strokeDasharray="6 14"
              transform={`rotate(${(frame * 0.45).toFixed(1)})`}
            />
            {Array.from({ length: 60 }).map((_, i) => {
              const major = i % 5 === 0;
              const ang = (i * 6 * Math.PI) / 180;
              const r1 = major ? 284 : 312;
              const r2 = 330;
              return (
                <line
                  key={i}
                  x1={Math.sin(ang) * r1}
                  y1={-Math.cos(ang) * r1}
                  x2={Math.sin(ang) * r2}
                  y2={-Math.cos(ang) * r2}
                  stroke={major ? (hit ? GOLD : IVORY) : 'rgba(251,245,236,0.34)'}
                  strokeWidth={major ? 6 : 2}
                  strokeLinecap="round"
                />
              );
            })}
            <circle
              r="340"
              fill="none"
              stroke={BARA}
              strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray={2 * Math.PI * 340}
              strokeDashoffset={2 * Math.PI * 340 * (1 - Math.min(1, sec / 1.12))}
              transform="rotate(-90)"
            />
            <circle
              cx={Math.sin((secAngle * Math.PI) / 180) * 340}
              cy={-Math.cos((secAngle * Math.PI) / 180) * 340}
              r="14"
              fill={hit ? GOLD : BARA}
            />
          </svg>
        </div>

        {/* Header + real CC0 3D ringing alarm clock */}
        <div style={{ position: 'absolute', left: 72, right: 120, top: 205, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
          <Img
            src={staticFile('assets/3dicons/clock.png')}
            style={{
              width: 155,
              height: 155,
              objectFit: 'contain',
              transform: `rotate(${hit ? (Math.sin(frame * 2.1) * 14 * Math.exp(-hitAge * 2.0)).toFixed(1) : (Math.sin(frame * 0.35) * 4).toFixed(1)}deg) scale(${(hit ? 1.1 : 0.96).toFixed(2)})`,
              filter: 'drop-shadow(0 18px 34px rgba(0,0,0,0.62))',
            }}
          />
          <div style={{ fontFamily: 'NyuwanMono', fontSize: 28, letterSpacing: 5, color: hit ? GOLD : MUTED_DARK }}>
            {hit ? '● FLASH SALE DIBUKA' : 'MENUNGGU DISKON'}
          </div>
        </div>

        {/* Digits with squash-and-stretch impact */}
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: 720,
            textAlign: 'center',
            transform: `scale(${(tickScale * sqX).toFixed(3)}, ${(tickScale * sqY).toFixed(3)})`,
          }}
        >
          <div
            style={{
              fontFamily: 'NyuwanMono',
              fontSize: 196,
              letterSpacing: -6,
              color: hit ? BARA : IVORY,
              textShadow: hit ? '0 0 60px rgba(232,90,52,0.55)' : '0 10px 30px rgba(0,0,0,0.6)',
              lineHeight: 1,
            }}
          >
            {displayTime}
          </div>
          <div style={{ marginTop: 28, display: 'flex', justifyContent: 'center' }}>
            <MaskedWords
              words={hit ? ['JAM', '12', 'MALAM!'] : ['HUNTING', 'VOUCHER']}
              frame={hit ? Math.max(0, frame - 34) : frame}
              fps={fps}
              startFrame={0}
              stagger={3}
              fontSize={68}
              color={IVORY}
              align="center"
              accentWord={hit ? '12' : undefined}
              accentColor={GOLD}
            />
          </div>
        </div>
      </AbsoluteFill>
    </KineticSceneStage>
  );
};

/** SCENE 5 — Thermal Printer Feed + Squash-and-Stretch Rubber Stamp Slam (Rp27.000) */
const SceneSlam27k: React.FC<{ duration: number }> = ({ duration }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sec = frame / fps;
  const breath = cameraBreath(frame, fps, 4, 3, 0.014);

  // Thermal printer feeds receipt upward with velocity blur + impact bounce
  const feed = spring({ frame, fps, config: SPRING_PRESETS.heavy });
  const feedPrev = spring({ frame: Math.max(0, frame - 1), fps, config: SPRING_PRESETS.heavy });
  const feedY = interpolate(feed, [0, 1], [340, 0]);
  const feedBlur = velocityBlur(feedY, interpolate(feedPrev, [0, 1], [340, 0]), 0.14, 18);

  const val = Math.min(27, Math.round(interpolate(sec, [0, 0.24], [1, 27], { extrapolateRight: 'clamp' })));
  const stampHitFrame = 15;
  const stampIn = spring({ frame: Math.max(0, frame - stampHitFrame), fps, config: SPRING_PRESETS.heavy });
  const [stX, stY] = squashScale(frame, stampHitFrame + 4, 0.22);

  // Camera impact shake right on stamp contact
  const shakeAge = Math.max(0, frame - (stampHitFrame + 3));
  const shakeEnv = frame >= stampHitFrame + 3 ? Math.exp(-shakeAge * 0.30) : 0;
  const sx = Math.sin(frame * 2.8) * 20 * shakeEnv;
  const sy = Math.cos(frame * 3.5) * 16 * shakeEnv;

  return (
    <KineticSceneStage kind="shutter" exitKind="whip-left" frame={frame} duration={duration} id="s5" accent={BARA}>
      <AbsoluteFill
        style={{
          background: CREAM,
          overflow: 'hidden',
          transform: `translate(${(sx + breath.x).toFixed(1)}px, ${(sy + breath.y).toFixed(1)}px) scale(${(1.03 * breath.scale).toFixed(4)})`,
        }}
      >
        <PaperTexture opacity={0.075} />

        {/* Subtle radial dust ring on stamp impact */}
        {frame >= stampHitFrame + 2 && frame < stampHitFrame + 24 && (
          <div
            style={{
              position: 'absolute',
              left: W / 2 - 220,
              top: 860 - 110,
              width: 440,
              height: 220,
              borderRadius: '50%',
              border: `6px solid ${BARA}`,
              transform: `scale(${interpolate(frame - stampHitFrame - 2, [0, 22], [0.7, 1.85])})`,
              opacity: interpolate(frame - stampHitFrame - 2, [0, 22], [0.55, 0]),
              pointerEvents: 'none',
            }}
          />
        )}

        <DirectionalBlurLayer id="rcpt-feed" blurX={0} blurY={feedBlur}>
          <div style={{ position: 'absolute', inset: 0, transform: `translateY(${feedY.toFixed(1)}px)` }}>
            <svg width={W} height="34" style={{ position: 'absolute', top: 185, left: 0 }}>
              <path
                d={Array.from({ length: 28 })
                  .map((_, i) => `${i === 0 ? 'M' : 'L'} ${i * 40} ${i % 2 === 0 ? 32 : 4}`)
                  .join(' ')}
                fill="none"
                stroke={INK}
                strokeWidth="3"
                opacity="0.22"
              />
            </svg>

            <div
              style={{
                position: 'absolute',
                left: 60,
                right: 60,
                top: 560,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                textAlign: 'center',
              }}
            >
              <div style={{ fontFamily: 'NyuwanMono', fontSize: 32, letterSpacing: 6, color: MUTED_LIGHT, marginBottom: 18 }}>
                DEMI DISKON SEBESAR
              </div>

              <Img
                src={staticFile('assets/3dicons/money-bag.png')}
                style={{
                  width: 168,
                  height: 168,
                  objectFit: 'contain',
                  marginBottom: 12,
                  transform: `translateY(${(Math.sin(frame * 0.18) * 7).toFixed(1)}px) scale(${(interpolate(stampIn, [0, 1], [0.55, 1])).toFixed(3)})`,
                  filter: 'drop-shadow(0 20px 30px rgba(0,0,0,0.22))',
                }}
              />

              <div
                style={{
                  fontFamily: 'NyuwanDisplay',
                  fontWeight: 800,
                  fontSize: 196,
                  lineHeight: 0.92,
                  letterSpacing: -8,
                  color: INK,
                  textShadow: `10px 10px 0 ${BARA}`,
                }}
              >
                Rp{val}.000
              </div>

              <div style={{ width: 820, borderBottom: `4px dashed rgba(20,17,16,0.28)`, margin: '54px 0 38px' }} />

              {/* Rubber stamp with genuine squash-and-stretch on impact */}
              <div
                style={{
                  position: 'relative',
                  transform: `rotate(-8deg) scale(${(interpolate(stampIn, [0, 1], [2.8, 1]) * stX).toFixed(3)}, ${(interpolate(stampIn, [0, 1], [2.8, 1]) * stY).toFixed(3)})`,
                  opacity: stampIn,
                  border: `9px solid ${BARA}`,
                  padding: '18px 46px',
                  color: BARA,
                  fontFamily: 'NyuwanDisplay',
                  fontWeight: 800,
                  fontSize: 78,
                  letterSpacing: 3,
                  background: 'rgba(245,237,225,0.92)',
                  boxShadow: `0 12px 26px rgba(232,90,52,0.24)`,
                  overflow: 'hidden',
                }}
              >
                CUMA 9%?!
                <LightSweep frame={frame} startFrame={stampHitFrame + 8} durationFrames={18} color="#FFFFFF" opacity={0.5} />
              </div>

              <div style={{ marginTop: 58, fontFamily: 'NyuwanMono', fontSize: 30, color: INK, opacity: 0.72 }}>
                DARI BARANG RP300.000
              </div>

              <div
                style={{
                  marginTop: 140,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 18,
                  opacity: 0.6,
                }}
              >
                <div style={{ display: 'flex', gap: 5, height: 64, alignItems: 'stretch' }}>
                  {[4, 2, 7, 3, 2, 9, 2, 4, 6, 2, 3, 8, 2, 5, 3, 7, 2, 4, 2, 9, 3, 5, 2, 6, 4, 2, 7].map((w, idx) => (
                    <div key={idx} style={{ width: w * 2.2, background: INK }} />
                  ))}
                </div>
                <div style={{ fontFamily: 'NyuwanMono', fontSize: 22, letterSpacing: 4, color: INK }}>
                  EFFORT 03:00:00 · HEMAT RP27.000
                </div>
              </div>
            </div>

            <svg width={W} height="34" style={{ position: 'absolute', bottom: 380, left: 0 }}>
              <path
                d={Array.from({ length: 28 })
                  .map((_, i) => `${i === 0 ? 'M' : 'L'} ${i * 40} ${i % 2 === 0 ? 4 : 32}`)
                  .join(' ')}
                fill="none"
                stroke={INK}
                strokeWidth="3"
                opacity="0.22"
              />
            </svg>
          </div>
        </DirectionalBlurLayer>
      </AbsoluteFill>
    </KineticSceneStage>
  );
};

/** SCENE 6 — Tactical Spy Dossier & Radar (Whip-Left + Squash Tabs on "ganti, ganti, ganti") */
const SceneSpyRadar: React.FC<{ duration: number }> = ({ duration }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sec = frame / fps;
  const breath = cameraBreath(frame, fps, 5, 4, 0.015);
  const sweep = (sec * 185) % 360;
  const hrsProg = interpolate(sec, [0.35, 2.75], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });
  const totalMins = Math.round(hrsProg * 180);
  const hh = String(Math.floor(totalMins / 60)).padStart(2, '0');
  const mm = String(totalMins % 60).padStart(2, '0');

  const tabs = ['SHOPEE', 'TIKTOK', 'VOUCHER', 'HP ADEK'];
  const tabIdx = sec < 3.0 ? -1 : Math.min(3, Math.floor((sec - 3.0) / 0.30));

  return (
    <KineticSceneStage kind="whip-left" exitKind="whip-right" frame={frame} duration={duration} id="s6" accent={BARA}>
      <AbsoluteFill
        style={{
          background: '#0B0F11',
          overflow: 'hidden',
          transform: `translate(${breath.x.toFixed(1)}px, ${breath.y.toFixed(1)}px) scale(${breath.scale.toFixed(4)})`,
        }}
      >
        <ParallaxGrid color="#83B59B" step={78} opacity={0.075} dx={breath.x * 1.5} dy={breath.y * 1.5} />
        <PaperTexture dark opacity={0.04} />

        {/* Subtle scanning horizontal laser line */}
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: `${((sec * 38) % 100).toFixed(1)}%`,
            height: 2,
            background: 'rgba(232,90,52,0.22)',
            boxShadow: '0 0 18px rgba(232,90,52,0.35)',
            pointerEvents: 'none',
          }}
        />

        <div
          style={{
            position: 'absolute',
            left: 72,
            right: 120,
            top: 230,
            display: 'flex',
            justifyContent: 'space-between',
            borderBottom: '2px solid rgba(251,245,236,0.22)',
            paddingBottom: 16,
            fontFamily: 'NyuwanMono',
            fontSize: 24,
            color: GOLD,
            letterSpacing: 3,
          }}
        >
          <span>BERKAS #027</span>
          <span style={{ color: BARA }}>● OPERASI AKTIF</span>
        </div>

        <div style={{ position: 'absolute', left: 72, right: 120, top: 295, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <MaskedWords
            words={['AGEN', 'INTELIJEN.']}
            frame={frame}
            fps={fps}
            startFrame={4}
            stagger={5}
            fontSize={92}
            color={IVORY}
            accentWord="INTELIJEN"
            accentColor={BARA_BRIGHT}
            lineHeight={0.94}
          />
          <Img
            src={staticFile('assets/3dicons/target.png')}
            style={{
              width: 165,
              height: 165,
              objectFit: 'contain',
              transform: `translateY(${(Math.sin(frame * 0.14) * 8).toFixed(1)}px) rotate(${(Math.sin(frame * 0.08) * 6).toFixed(1)}deg)`,
              filter: 'drop-shadow(0 20px 34px rgba(0,0,0,0.6))',
            }}
          />
        </div>

        {/* Radar with clean inner dial disc so sweep never cuts across 03:00 */}
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: 560,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <svg width="680" height="680" viewBox="-340 -340 680 680">
            <circle r="285" fill="none" stroke="rgba(131,181,155,0.22)" strokeWidth="2" />
            <circle r="210" fill="none" stroke="rgba(131,181,155,0.16)" strokeWidth="2" strokeDasharray="8 10" />
            <line x1="-295" y1="0" x2="295" y2="0" stroke="rgba(131,181,155,0.16)" strokeWidth="2" />
            <line x1="0" y1="-295" x2="0" y2="295" stroke="rgba(131,181,155,0.16)" strokeWidth="2" />

            <g transform={`rotate(${sweep})`}>
              <path d="M 0 0 L 0 -285 A 285 285 0 0 1 180 -220 Z" fill="rgba(232,90,52,0.26)" />
              <line x1="0" y1="0" x2="0" y2="-285" stroke={BARA} strokeWidth="5" />
            </g>

            <circle
              r="285"
              fill="none"
              stroke={GOLD}
              strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray={2 * Math.PI * 285}
              strokeDashoffset={2 * Math.PI * 285 * (1 - hrsProg)}
              transform="rotate(-90)"
            />

            <circle cx="155" cy="-145" r="9" fill={BARA} opacity={0.45 + 0.55 * Math.abs(Math.sin(sec * 7))} />
            <circle cx="-185" cy="110" r="8" fill={GOLD} opacity={0.45 + 0.55 * Math.abs(Math.cos(sec * 6))} />
            <circle r="158" fill="#0B0F11" stroke="rgba(131,181,155,0.28)" strokeWidth="2" />
          </svg>

          <div style={{ position: 'absolute', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div style={{ fontFamily: 'NyuwanMono', fontSize: 22, color: GOLD, letterSpacing: 4 }}>DURASI</div>
            <div style={{ fontFamily: 'NyuwanMono', fontSize: 108, color: IVORY, lineHeight: 1.05 }}>
              {hh}:{mm}
            </div>
            <div style={{ fontFamily: 'NyuwanMono', fontSize: 22, color: MUTED_DARK }}>
              {hrsProg > 0.96 ? '3 JAM NONSTOP' : 'MENCARI VOUCHER'}
            </div>
          </div>
        </div>

        {/* Fast squash-bouncing tabs synced to "ganti, ganti, ganti, ganti" */}
        <div
          style={{
            position: 'absolute',
            left: 72,
            right: 132,
            bottom: 430,
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 18,
          }}
        >
          {tabs.map((label, i) => {
            const active = tabIdx === i;
            const hitFrame = 90 + i * 9;
            const [tbX, tbY] = active ? squashScale(frame, hitFrame, 0.14) : [1, 1];
            return (
              <div
                key={label}
                style={{
                  padding: '22px 24px',
                  border: `3px solid ${active ? BARA : 'rgba(251,245,236,0.22)'}`,
                  background: active ? BARA : 'rgba(20,25,29,0.78)',
                  color: IVORY,
                  fontFamily: 'NyuwanMono',
                  fontSize: 30,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  transform: `scale(${((active ? 1.05 : 1) * tbX).toFixed(3)}, ${((active ? 1.05 : 1) * tbY).toFixed(3)})`,
                  boxShadow: active ? '0 10px 26px rgba(232,90,52,0.38)' : 'none',
                }}
              >
                <span>{label}</span>
                <span style={{ opacity: active ? 1 : 0.45 }}>{active ? '◀' : `0${i + 1}`}</span>
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
    </KineticSceneStage>
  );
};

/** SCENE 7 — Swiss Math Bar Chart (Whip-Right + Velocity Bars + Hand-Drawn Underline Swoosh) */
const SceneMathCompare: React.FC<{ duration: number }> = ({ duration }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sec = frame / fps;
  const breath = cameraBreath(frame, fps, 4, 3, 0.014);
  const b1 = spring({ frame: Math.max(0, frame - 6), fps, config: SPRING_PRESETS.snappy });
  const b2 = spring({ frame: Math.max(0, frame - 26), fps, config: SPRING_PRESETS.punchy });
  const swoosh = interpolate(sec, [2.15, 2.72], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });
  const eqIn = spring({ frame: Math.max(0, frame - 62), fps, config: SPRING_PRESETS.snappy });

  return (
    <KineticSceneStage kind="whip-right" exitKind="whip-up" frame={frame} duration={duration} id="s7" accent={BARA}>
      <AbsoluteFill
        style={{
          background: CREAM,
          overflow: 'hidden',
          transform: `translate(${breath.x.toFixed(1)}px, ${breath.y.toFixed(1)}px) scale(${breath.scale.toFixed(4)})`,
        }}
      >
        <ParallaxGrid color={INK} step={84} opacity={0.05} dx={-breath.x * 1.3} dy={breath.y} />
        <PaperTexture opacity={0.06} />

        <div style={{ position: 'absolute', left: 72, right: 100, top: 245, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <div style={{ fontFamily: 'NyuwanMono', fontSize: 26, color: BARA, letterSpacing: 4, marginBottom: 14 }}>
              HITUNGAN KASAR
            </div>
            <MaskedWords
              words={['HASIL', 'OPERASI', '3 JAM', 'LU.']}
              frame={frame}
              fps={fps}
              startFrame={3}
              stagger={4}
              fontSize={84}
              color={INK}
              accentWord="3 JAM"
              accentColor={BARA}
              lineHeight={0.96}
            />
          </div>
          <Img
            src={staticFile('assets/3dicons/chart.png')}
            style={{
              width: 165,
              height: 165,
              objectFit: 'contain',
              transform: `translateY(${(Math.sin(frame * 0.12) * 7).toFixed(1)}px) rotate(${(-4 + Math.cos(frame * 0.09) * 3).toFixed(1)}deg)`,
              filter: 'drop-shadow(0 18px 28px rgba(0,0,0,0.18))',
            }}
          />
        </div>

        <div style={{ position: 'absolute', left: 72, right: 100, top: 615 }}>
          {/* Bar 1 */}
          <div style={{ marginBottom: 64 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 14 }}>
              <span style={{ fontFamily: 'NyuwanMono', fontSize: 26, color: MUTED_LIGHT }}>HARGA BARANG (100%)</span>
              <span style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 54, color: INK }}>Rp300.000</span>
            </div>
            <div style={{ height: 96, width: '100%', background: 'rgba(20,17,16,0.08)', overflow: 'hidden' }}>
              <div style={{ position: 'relative', height: '100%', width: `${(100 * Math.min(1, b1)).toFixed(2)}%`, background: INK, overflow: 'hidden' }}>
                <LightSweep frame={frame} startFrame={18} durationFrames={20} opacity={0.22} />
              </div>
            </div>
          </div>

          {/* Bar 2 */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 14 }}>
              <span style={{ fontFamily: 'NyuwanMono', fontSize: 26, color: BARA }}>DISKON DIDAPAT (9%)</span>
              <span style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 54, color: BARA }}>Rp27.000</span>
            </div>
            <div style={{ height: 96, width: '100%', background: 'rgba(20,17,16,0.08)', display: 'flex', alignItems: 'center' }}>
              <div style={{ height: '100%', width: `${(9 * Math.max(0, b2)).toFixed(2)}%`, background: BARA }} />
              <div
                style={{
                  marginLeft: 24,
                  fontFamily: 'NyuwanMono',
                  fontSize: 26,
                  color: BARA,
                  opacity: interpolate(b2, [0.3, 1], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }),
                  transform: `translateX(${((1 - Math.min(1, b2)) * 28).toFixed(1)}px)`,
                }}
              >
                ← cuma segini
              </div>
            </div>
          </div>

          {/* Equation + animated hand-drawn underline swoosh */}
          <div
            style={{
              marginTop: 92,
              borderTop: `4px solid ${INK}`,
              borderBottom: `4px solid ${INK}`,
              padding: '38px 0 46px',
              opacity: eqIn,
              transform: `translateY(${((1 - eqIn) * 34).toFixed(1)}px)`,
              position: 'relative',
            }}
          >
            <div style={{ fontFamily: 'NyuwanMono', fontSize: 28, color: MUTED_LIGHT }}>
              RP27.000 ÷ 3 JAM BEGADANG
            </div>
            <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 96, color: INK, letterSpacing: -3, marginTop: 8 }}>
              <span style={{ color: BARA }}>Rp9.000</span> / jam.
            </div>
            <svg width="410" height="28" viewBox="0 0 410 28" style={{ position: 'absolute', left: 0, bottom: 30, overflow: 'visible' }}>
              <path
                d="M 4 18 Q 190 4 402 16"
                fill="none"
                stroke={BARA}
                strokeWidth="9"
                strokeLinecap="round"
                strokeDasharray="420"
                strokeDashoffset={420 * (1 - swoosh)}
              />
            </svg>
          </div>
        </div>
      </AbsoluteFill>
    </KineticSceneStage>
  );
};

export const KineticDiscountDemo: React.FC = () => {
  useBundledFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sec = frame / fps;

  const onCream =
    (sec >= 2.75 && sec < 6.50) ||
    (sec >= 14.62 && sec < 16.58) ||
    (sec >= 21.18 && sec < 24.72);

  // Subtle camera motion on live speaker windows
  const liveZoom =
    sec < 2.75
      ? interpolate(sec, [0, 2.75], [1.0, 1.06], { extrapolateRight: 'clamp' })
      : sec >= 13.05 && sec < 14.62
      ? interpolate(sec, [13.05, 14.62], [1.02, 1.20], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: Easing.in(Easing.cubic),
        })
      : sec >= 24.75
      ? interpolate(sec, [24.75, 26.25], [1.11, 1.04], { extrapolateRight: 'clamp' })
      : 1.025;

  // Hanging price tag physical pendulum swing
  const priceRoll = Math.round(interpolate(sec, [1.82, 2.30], [0, 300], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) }));
  const tagIn = spring({ frame: Math.max(0, frame - f(1.70)), fps, config: SPRING_PRESETS.punchy });
  const tagSwing = pendulumDeg(Math.max(0, sec - 1.70), 20, 10.5, 2.8);

  const handoffIn = spring({ frame: Math.max(0, frame - f(10.22)), fps, config: SPRING_PRESETS.snappy });
  const bonusIn = spring({ frame: Math.max(0, frame - f(11.55)), fps, config: SPRING_PRESETS.punchy });
  const [bnX, bnY] = squashScale(frame, f(11.65), 0.14);

  return (
    <AbsoluteFill style={{ background: MIDNIGHT, overflow: 'hidden' }}>
      <AbsoluteFill style={{ transform: `scale(${liveZoom.toFixed(4)})` }}>
        <OffthreadVideo
          src={staticFile('media/timothy-c02-test.mp4')}
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
        />
      </AbsoluteFill>

      {/* SCENE 1 OVERLAY: Live Timothy Hook + Pendulum Price Tag (0.00–2.76s) */}
      {sec < 2.76 && (
        <AbsoluteFill style={{ pointerEvents: 'none' }}>
          <AbsoluteFill
            style={{
              background:
                'linear-gradient(to bottom, rgba(10,10,12,0.58) 0%, rgba(10,10,12,0.06) 36%, rgba(10,10,12,0.56) 100%)',
            }}
          />
          <div style={{ position: 'absolute', left: 72, top: 215 }}>
            <div style={{ fontFamily: 'NyuwanMono', fontSize: 25, color: GOLD, letterSpacing: 4, marginBottom: 6 }}>
              KASUS HARIAN
            </div>
            <MaskedWords
              words={['BELI', 'BARANG']}
              frame={frame}
              fps={fps}
              startFrame={2}
              stagger={4}
              fontSize={78}
              color={IVORY}
              textShadow="0 8px 26px rgba(0,0,0,0.6)"
            />
          </div>

          {/* Swinging physical price tag hanging on an SVG string */}
          <div
            style={{
              position: 'absolute',
              right: 84,
              top: 730,
              transformOrigin: '50% 0%',
              transform: `rotate(${tagSwing.toFixed(2)}deg) scale(${tagIn.toFixed(3)})`,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
            }}
          >
            <svg width="8" height="145" viewBox="0 0 8 145">
              <line x1="4" y1="0" x2="4" y2="145" stroke={GOLD} strokeWidth="3" strokeDasharray="6 6" />
            </svg>
            <Img
              src={staticFile('assets/3dicons/bag.png')}
              style={{
                width: 112,
                height: 112,
                objectFit: 'contain',
                marginBottom: -26,
                zIndex: 2,
                filter: 'drop-shadow(0 14px 26px rgba(0,0,0,0.48))',
              }}
            />
            <div
              style={{
                background: BARA,
                color: IVORY,
                padding: '26px 28px 18px',
                boxShadow: '0 20px 42px rgba(0,0,0,0.48)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                position: 'relative',
                overflow: 'hidden',
              }}
            >
              <span style={{ fontFamily: 'NyuwanMono', fontSize: 19, opacity: 0.9 }}>HARGA</span>
              <span style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 54, letterSpacing: -1.5 }}>
                Rp{priceRoll}rb
              </span>
              <LightSweep frame={frame} startFrame={f(2.0)} durationFrames={16} opacity={0.35} />
            </div>
          </div>
          <CalmSubtitleBar sec={sec} y={1310} />
        </AbsoluteFill>
      )}

      {/* OVERLAPPING SCENES (zero hard dead jump cuts!) */}
      <Sequence from={f(2.60)} durationInFrames={f(6.75) - f(2.60)}>
        <SceneAppSwitch duration={f(6.75) - f(2.60)} />
      </Sequence>

      <Sequence from={f(6.50)} durationInFrames={f(9.62) - f(6.50)}>
        <SceneMidnightClock duration={f(9.62) - f(6.50)} />
      </Sequence>

      {/* SCENE 4A: Live Timothy + Animated Phone Handoff & Squash Badge */}
      {sec >= 9.50 && sec < 13.08 && (
        <AbsoluteFill style={{ pointerEvents: 'none' }}>
          <AbsoluteFill
            style={{
              background:
                'linear-gradient(to bottom, rgba(10,10,12,0.12) 0%, rgba(10,10,12,0.0) 45%, rgba(10,10,12,0.72) 100%)',
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: 72,
              right: 120,
              top: 1088,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              opacity: handoffIn,
              transform: `translateY(${((1 - handoffIn) * 44).toFixed(1)}px)`,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Img
                src={staticFile('assets/3dicons/mobile.png')}
                style={{ width: 92, height: 92, objectFit: 'contain', filter: 'drop-shadow(0 12px 22px rgba(0,0,0,0.5))' }}
              />
              <span style={{ fontFamily: 'NyuwanMono', fontSize: 36, color: GOLD, transform: `translateX(${(Math.sin(frame * 0.35) * 6).toFixed(1)}px)` }}>
                ⇢
              </span>
              <Img
                src={staticFile('assets/3dicons/wallet.png')}
                style={{ width: 92, height: 92, objectFit: 'contain', filter: 'drop-shadow(0 12px 22px rgba(0,0,0,0.5))' }}
              />
            </div>

            <div
              style={{
                position: 'relative',
                overflow: 'hidden',
                transform: `scale(${(bonusIn * bnX).toFixed(3)}, ${(bonusIn * bnY).toFixed(3)}) rotate(-3deg)`,
                background: GOLD,
                color: INK,
                padding: '13px 28px',
                fontFamily: 'NyuwanDisplay',
                fontWeight: 800,
                fontSize: 34,
                letterSpacing: -0.5,
                boxShadow: '0 12px 28px rgba(0,0,0,0.48)',
              }}
            >
              + BONUS USER BARU
              <LightSweep frame={frame} startFrame={f(11.72)} durationFrames={16} opacity={0.48} />
            </div>
          </div>
          <CalmSubtitleBar sec={sec} y={1300} />
        </AbsoluteFill>
      )}

      {/* SCENE 4B: Tension Zoom Question with MaskedWords */}
      {sec >= 13.05 && sec < 14.62 && (
        <AbsoluteFill
          style={{
            background: 'radial-gradient(circle at 50% 42%, transparent 32%, rgba(10,10,14,0.72) 100%)',
            pointerEvents: 'none',
          }}
        >
          <div style={{ position: 'absolute', left: 72, right: 110, top: 1185 }}>
            <MaskedWords
              words={['DEMI', 'BERAPA', 'DISKONNYA?']}
              frame={frame}
              fps={fps}
              startFrame={f(13.15)}
              stagger={4}
              fontSize={90}
              color={IVORY}
              accentWord="BERAPA"
              accentColor={BARA}
              align="center"
              lineHeight={0.95}
              textShadow="0 8px 34px rgba(0,0,0,0.85)"
            />
          </div>
        </AbsoluteFill>
      )}

      <Sequence from={f(14.50)} durationInFrames={f(16.78) - f(14.50)}>
        <SceneSlam27k duration={f(16.78) - f(14.50)} />
      </Sequence>

      <Sequence from={f(16.58)} durationInFrames={f(21.22) - f(16.58)}>
        <SceneSpyRadar duration={f(21.22) - f(16.58)} />
      </Sequence>

      <Sequence from={f(21.02)} durationInFrames={f(24.92) - f(21.02)}>
        <SceneMathCompare duration={f(24.92) - f(21.02)} />
      </Sequence>

      {/* SCENE 8: Live Deadpan Punchline — pushed cleanly below mic tip! */}
      {sec >= 24.75 && (
        <AbsoluteFill
          style={{
            background: 'linear-gradient(to bottom, rgba(10,10,12,0.10) 0%, rgba(10,10,12,0.0) 52%, rgba(10,10,12,0.80) 100%)',
            pointerEvents: 'none',
          }}
        >
          <div style={{ position: 'absolute', left: 72, right: 100, top: 1195, textAlign: 'center' }}>
            <div style={{ fontFamily: 'NyuwanMono', fontSize: 26, color: GOLD, letterSpacing: 6, marginBottom: 10 }}>
              KESIMPULAN
            </div>
            <MaskedWords
              words={['KELAKUAN', 'ORANG', 'MISKIN.']}
              frame={frame}
              fps={fps}
              startFrame={f(24.85)}
              stagger={4}
              fontSize={94}
              color={IVORY}
              align="center"
              lineHeight={0.94}
              textShadow={`0 10px 30px rgba(0,0,0,0.88), 6px 6px 0 ${BARA}`}
            />
          </div>
        </AbsoluteFill>
      )}

      <BrandMark onCream={onCream} />

      {[
        { at: 1.72, src: 'sfx/pop.wav', vol: 0.25 },
        { at: 2.60, src: 'sfx/whoosh.wav', vol: 0.30 },
        { at: 3.68, src: 'sfx/click.wav', vol: 0.26 },
        { at: 4.78, src: 'sfx/paper_flip.wav', vol: 0.28 },
        { at: 6.50, src: 'sfx/deep_whoosh.wav', vol: 0.28 },
        { at: 6.95, src: 'sfx/clock_tick.wav', vol: 0.25 },
        { at: 7.72, src: 'sfx/shutter_snap.wav', vol: 0.34 },
        { at: 9.50, src: 'sfx/whoosh.wav', vol: 0.24 },
        { at: 11.55, src: 'sfx/coin_clink.wav', vol: 0.24 },
        { at: 14.50, src: 'sfx/slam.wav', vol: 0.42 },
        { at: 15.08, src: 'sfx/cash_register.wav', vol: 0.28 },
        { at: 16.58, src: 'sfx/deep_whoosh.wav', vol: 0.28 },
        { at: 17.10, src: 'sfx/radar_scan.wav', vol: 0.20 },
        { at: 19.62, src: 'sfx/tick.wav', vol: 0.25 },
        { at: 19.92, src: 'sfx/tick.wav', vol: 0.25 },
        { at: 20.22, src: 'sfx/tick.wav', vol: 0.25 },
        { at: 20.52, src: 'sfx/tick.wav', vol: 0.25 },
        { at: 21.02, src: 'sfx/paper_flip.wav', vol: 0.26 },
        { at: 23.22, src: 'sfx/coin_clink.wav', vol: 0.26 },
        { at: 24.75, src: 'sfx/sub_boom.wav', vol: 0.36 },
      ].map((cue, idx) => (
        <Sequence key={idx} from={f(cue.at)}>
          <Audio src={staticFile(cue.src)} volume={cue.vol} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
