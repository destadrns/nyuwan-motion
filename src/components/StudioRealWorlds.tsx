import React from 'react';
import { evolvePath } from '@remotion/paths';
import {
  AbsoluteFill,
  Easing,
  Img,
  OffthreadVideo,
  interpolate,
  spring,
  staticFile,
} from 'remotion';
import { FONTS } from '../themes';
import type { OverlayBeat, SceneMood } from '../types';
import { MOTION_CURVES } from './MotionPhysics';
import { RemotionIcon } from './RemotionIcon';
import { SceneTransition } from './SceneTransition';

const resolveMedia = (src?: string) => {
  if (!src) return undefined;
  if (src.startsWith('http://') || src.startsWith('https://') || src.startsWith('data:')) {
    return src;
  }
  return staticFile(src.replace(/^\/+/, ''));
};

function studioPalette(mood?: SceneMood, surface?: OverlayBeat['surface'], ribbons?: [string, string]) {
  const isLight = surface === 'paper' || surface === 'white';
  if (isLight) {
    const accent =
      mood === 'danger' ? '#D93829'
      : mood === 'victory' ? '#0D9488'
      : mood === 'tension' ? '#D97706'
      : '#C8553D';
    return {
      isLight: true,
      bg: surface === 'white' ? '#FAF9F6' : '#F4EDE1',
      bgGrad:
        surface === 'white'
          ? 'radial-gradient(circle at 50% 34%, #FFFFFF 0%, #EFECE6 100%)'
          : 'radial-gradient(circle at 38% 24%, #FBF6EC 0%, #EFE5D3 64%, #E4D6BE 100%)',
      ink: '#161412',
      muted: '#575049',
      accent,
      secondary: mood === 'danger' ? '#EA580C' : '#1E5B70',
      liquid: mood === 'danger' ? '#B91C1C' : mood === 'victory' ? '#0F766E' : '#7C3F1D',
      liquidHi: mood === 'danger' ? '#FCA5A5' : mood === 'victory' ? '#5EEAD4' : '#D98A4E',
      ribbonA: ribbons?.[0] ?? accent,
      ribbonB: ribbons?.[1] ?? '#161412',
    };
  }
  const accent =
    mood === 'danger' ? '#EF4444'
    : mood === 'victory' ? '#10B981'
    : mood === 'tension' ? '#F59E0B'
    : '#E6A24C';
  return {
    isLight: false,
    bg: '#110F0D',
    bgGrad:
      mood === 'danger'
        ? 'radial-gradient(circle at 28% 22%, #2B1214 0%, #130D0E 65%, #090708 100%)'
        : mood === 'victory'
          ? 'radial-gradient(circle at 28% 22%, #0E2622 0%, #0B1212 65%, #060909 100%)'
          : 'radial-gradient(circle at 28% 22%, #29221C 0%, #14110F 68%, #0A0807 100%)',
    ink: '#F7F2E8',
    muted: '#B6ADA0',
    accent,
    secondary: '#F3C677',
    liquid: mood === 'victory' ? '#14B8A6' : mood === 'danger' ? '#DC2626' : '#B45309',
    liquidHi: mood === 'victory' ? '#99F6E4' : mood === 'danger' ? '#FCA5A5' : '#FCD34D',
    ribbonA: ribbons?.[0] ?? accent,
    ribbonB: ribbons?.[1] ?? '#F7F2E8',
  };
}

/**
 * 1. REAL CINEMA B-ROLL + MASKED KINETIC TYPOGRAPHY (`studio-broll-kinetic`) — Style 3A
 * Full-bleed real 1080p slow-mo B-roll footage (`clipSrc`, e.g. Mixkit/Coverr) with
 * warm 35mm light-leak pulse, zero card boxes, focus-pull kinetic title, & live highlighter sweep.
 */
export const StudioBrollKinetic: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
  fps: number;
}> = ({ beat, local, total, fps }) => {
  const pal = studioPalette(beat.mood ?? 'tension', 'dark', beat.ribbonColors);
  const clipUrl = resolveMedia(beat.clipSrc);
  const bgUrl = resolveMedia(beat.bgSrc);
  const p = local / Math.max(1, total);

  const dolly = interpolate(local, [0, Math.max(1, total)], [1.02, 1.1], {
    extrapolateRight: 'clamp',
  });
  const titlePop = spring({
    frame: Math.max(0, local - 5),
    fps,
    config: { damping: 14, stiffness: 170, mass: 0.78 },
  });
  const blurPx = interpolate(local, [5, 17], [10, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const hlWidth = interpolate(local, [12, 30], [0, 100], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: MOTION_CURVES.expoOut,
  });
  const subPop = spring({
    frame: Math.max(0, local - 18),
    fps,
    config: { damping: 15, stiffness: 180 },
  });
  const leakX = -160 + Math.sin(p * Math.PI) * 320;
  const leakOp = 0.16 + Math.sin(p * Math.PI) * 0.28;

  return (
    <SceneTransition
      styleType={beat.transition ?? 'whip-slide'}
      local={local}
      total={total}
      ribbonA={pal.ribbonA}
      ribbonB={pal.ribbonB}
      bg="#090807"
    >
      <AbsoluteFill style={{ background: '#090807', overflow: 'hidden' }}>
        {clipUrl ? (
          <OffthreadVideo
            src={clipUrl}
            muted
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              transform: `scale(${dolly.toFixed(4)})`,
              filter: 'contrast(1.09) saturate(1.12) brightness(0.76)',
            }}
          />
        ) : bgUrl ? (
          <Img
            src={bgUrl}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              transform: `scale(${dolly.toFixed(4)})`,
              filter: 'contrast(1.09) saturate(1.12) brightness(0.76)',
            }}
          />
        ) : (
          <AbsoluteFill style={{ background: pal.bgGrad }} />
        )}

        {/* Cinematic dark gradient scrim (borderless readability without any box) */}
        <AbsoluteFill
          style={{
            background:
              'linear-gradient(180deg, rgba(8,7,6,0.58) 0%, rgba(8,7,6,0.16) 36%, rgba(8,7,6,0.28) 60%, rgba(8,7,6,0.88) 100%)',
          }}
        />

        {/* Warm 35mm film light leak sweep */}
        <div
          style={{
            position: 'absolute',
            inset: -120,
            pointerEvents: 'none',
            mixBlendMode: 'screen',
            transform: `translateX(${leakX.toFixed(1)}px)`,
            opacity: leakOp,
            background: `radial-gradient(circle at 76% 24%, ${pal.accent}7A 0%, rgba(235,88,36,0.22) 36%, transparent 66%)`,
          }}
        />

        {/* Borderless kinetic editorial typography inside Golden Safe Canvas */}
        <div
          style={{
            position: 'absolute',
            left: 88,
            right: 112,
            top: 280,
            bottom: 470,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'flex-end',
            gap: 20,
          }}
        >
          {beat.tag && (
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 12,
                opacity: Math.min(1, titlePop * 1.4),
              }}
            >
              <span style={{ width: 42, height: 4, background: pal.accent, display: 'inline-block' }} />
              <span
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 21,
                  fontWeight: 800,
                  letterSpacing: '0.22em',
                  color: pal.secondary,
                  textTransform: 'uppercase',
                  textShadow: '0 4px 16px rgba(0,0,0,0.65)',
                }}
              >
                {beat.tag}
              </span>
            </div>
          )}

          {beat.title && (
            <div
              style={{
                fontFamily: FONTS.display,
                fontSize: 76,
                fontWeight: 900,
                lineHeight: 0.98,
                letterSpacing: '-0.02em',
                color: '#FFFFFF',
                textTransform: 'uppercase',
                textShadow: '0 10px 34px rgba(0,0,0,0.72)',
                filter: blurPx > 0.2 ? `blur(${blurPx.toFixed(1)}px)` : undefined,
                opacity: Math.min(1, titlePop * 1.5),
                transform: `translateY(${((1 - titlePop) * 34).toFixed(1)}px)`,
              }}
            >
              {beat.title}
            </div>
          )}

          {beat.highlightPhrase && (
            <div style={{ position: 'relative', alignSelf: 'flex-start', padding: '4px 10px' }}>
              <div
                style={{
                  position: 'absolute',
                  left: 0,
                  bottom: 4,
                  height: 30,
                  width: `${hlWidth.toFixed(1)}%`,
                  background: pal.accent,
                  opacity: 0.88,
                }}
              />
              <span
                style={{
                  position: 'relative',
                  fontFamily: FONTS.display,
                  fontSize: 58,
                  fontWeight: 900,
                  lineHeight: 1.05,
                  color: '#FFFFFF',
                  textTransform: 'uppercase',
                  textShadow: '0 4px 18px rgba(0,0,0,0.55)',
                }}
              >
                {beat.highlightPhrase}
              </span>
            </div>
          )}

          {beat.subtitle && (
            <div
              style={{
                fontFamily: FONTS.calmSerif,
                fontSize: 33,
                fontWeight: 600,
                lineHeight: 1.32,
                color: 'rgba(247,242,232,0.9)',
                maxWidth: 800,
                textShadow: '0 6px 20px rgba(0,0,0,0.75)',
                opacity: Math.min(1, subPop * 1.4),
                transform: `translateY(${((1 - subPop) * 20).toFixed(1)}px)`,
              }}
            >
              {beat.subtitle}
            </div>
          )}
        </div>
      </AbsoluteFill>
    </SceneTransition>
  );
};

/**
 * 2. FLUID LIQUID PHYSICS + 3D CLAY SCULPTED (`studio-fluid-clay`) — Style #2
 * Uses real MIT Pixar/Clay 3D assets (`propSrc` from `fetch_assets.py fluent3d`) paired with
 * elastic pouring liquid path (`evolvePath`), squash-and-stretch spring impact, splash droplets,
 * and continuous undulating steam ribbons. Zero stiff cards or static floating spotlight!
 */
const FracturedHeart: React.FC<{local: number; total: number; fps: number}> = ({local, total, fps}) => {
  const split = spring({frame: Math.max(0, local - Math.round(total * 0.34)), fps, config: {damping: 11, stiffness: 140}});
  const beat = interpolate(local / total, [0, .16, .22, .28, .34, .46, 1], [.78, 1, 1.09, 1, 1.12, 1, .96], {
    easing: Easing.inOut(Easing.sin),
  });
  return (
    <svg width="1080" height="1920" style={{position: 'absolute', inset: 0}} aria-hidden>
      <defs>
        <linearGradient id="heartRose" x2="30%" y2="100%">
          <stop stopColor="#ff808d"/><stop offset=".5" stopColor="#e93655"/><stop offset="1" stopColor="#931434"/>
        </linearGradient>
      </defs>
      <g transform={`translate(540 772) scale(${beat})`}>
        {[1, -1].map(side => (
          <g key={side} transform={`scale(${side} 1)`}>
            <path d="M 0 0 H 322 l 18 -30 22 86 27 -130 18 74 H 580" fill="none" stroke="#d93847" strokeWidth="6" opacity={.65 - .45 * split}/>
          </g>
        ))}
        {[-1, 1].map(side => (
          <g key={side} transform={`translate(${side * split * 46} ${split * 22}) rotate(${side * split * 9}) translate(-300 -250)`}>
            <path d={(side < 0 ? 'M 300 76 C 155 -82 -68 96 74 278 Q 151 378 300 484' : 'M 300 76 C 445 -82 668 96 526 278 Q 449 378 300 484') + ' L 250 356 L 312 290 L 235 226 L 290 142 Z'}
              fill="url(#heartRose)" stroke="#a71938" strokeWidth="5" strokeLinejoin="round"/>
            <path d={side < 0 ? 'M 78 158 Q 94 62 185 65' : 'M 368 65 Q 442 36 498 113'} fill="none" stroke="#ffb4b8" strokeWidth="15" strokeLinecap="round"/>
          </g>
        ))}
      </g>
    </svg>
  );
};

export const StudioFluidClay: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
  fps: number;
}> = ({ beat, local, total, fps }) => {
  const pal = studioPalette(beat.mood ?? 'neutral', beat.surface ?? 'paper', beat.ribbonColors);
  const clayUrl = resolveMedia(beat.propSrc);
  const secondClayUrl = resolveMedia(beat.bgSrc);
  const heart = !secondClayUrl && beat.propSrc?.endsWith('/broken-heart.png');
  const t = local / Math.max(1, fps);

  // Liquid stream pours from top into the 3D clay hero between frames 4..26
  const pourP = interpolate(local, [4, 24], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const pourFade = interpolate(local, [Math.max(26, total - 18), total], [1, 0.45], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const streamD = 'M 540 430 C 526 540, 558 640, 540 760';
  const streamEv = evolvePath(pourP, streamD);

  // Squash & stretch elastic reaction right when liquid hits the clay object
  const impactFrame = 18;
  const impactSpring = spring({
    frame: Math.max(0, local - impactFrame),
    fps,
    config: { damping: 7, stiffness: 210, mass: 0.72 },
  });
  const heroEnter = spring({
    frame: local,
    fps,
    config: { damping: 12, stiffness: 165, mass: 0.8 },
  });
  const squashDelta = local >= impactFrame ? Math.sin((local - impactFrame) * 0.55) * Math.exp(-(local - impactFrame) * 0.14) * 0.14 : 0;
  const scaleX = (0.72 + heroEnter * 0.28) * (1 + squashDelta);
  const scaleY = (0.72 + heroEnter * 0.28) * (1 - squashDelta * 0.88);
  const clayTilt = Math.sin(t * 2.2) * 3.2;

  // Splash droplets bursting outward on impact
  const splashT = Math.max(0, local - impactFrame) / Math.max(1, fps);
  const droplets = [
    { vx: -185, vy: -290, r: 13 },
    { vx: 195, vy: -260, r: 11 },
    { vx: -115, vy: -340, r: 9 },
    { vx: 120, vy: -325, r: 10 },
    { vx: -245, vy: -180, r: 8 },
    { vx: 235, vy: -195, r: 9 },
  ];

  const hiPop = spring({
    frame: Math.max(0, local - Math.round(total * 0.34)),
    fps,
    config: { damping: 13, stiffness: 190 },
  });

  return (
    <SceneTransition
      styleType={beat.transition ?? 'iris-portal'}
      local={local}
      total={total}
      ribbonA={pal.ribbonA}
      ribbonB={pal.ribbonB}
      bg={pal.bg}
    >
      <AbsoluteFill style={{ background: pal.bgGrad, overflow: 'hidden' }}>
        {/* Soft organic ambient blob behind optical center */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 840,
            width: 680,
            height: 680,
            transform: `translate(-50%, -50%) scale(${(0.95 + Math.sin(t * 2.6) * 0.05).toFixed(3)})`,
            borderRadius: '44% 56% 52% 48% / 48% 44% 56% 52%',
            background: `radial-gradient(circle, ${pal.accent}2A 0%, ${pal.liquid}14 48%, transparent 72%)`,
          }}
        />

        {/* Animated Fluid Pour + Splash Droplets + Undulating Steam SVG */}
        {heart ? <FracturedHeart local={local} total={total} fps={fps}/> : (
        <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
          {/* Liquid pour ribbon + specular highlight */}
          <path
            d={streamD}
            fill="none"
            stroke={pal.liquid}
            strokeWidth={24}
            strokeLinecap="round"
            strokeDasharray={streamEv.strokeDasharray}
            strokeDashoffset={streamEv.strokeDashoffset}
            opacity={pourFade * 0.92}
          />
          <path
            d={streamD}
            fill="none"
            stroke={pal.liquidHi}
            strokeWidth={7}
            strokeLinecap="round"
            strokeDasharray={streamEv.strokeDasharray}
            strokeDashoffset={streamEv.strokeDashoffset}
            opacity={pourFade * 0.65}
          />

          {/* Expanding fluid ripple ring on impact */}
          {local >= impactFrame && (
            <ellipse
              cx={540}
              cy={1025}
              rx={110 + impactSpring * 180}
              ry={26 + impactSpring * 42}
              fill="none"
              stroke={pal.accent}
              strokeWidth={Math.max(1.5, 6 * (1 - Math.min(1, splashT * 0.7)))}
              opacity={Math.max(0, 0.75 - splashT * 0.55)}
            />
          )}

          {/* Parabolic splash droplets obeying gravity */}
          {local >= impactFrame &&
            droplets.map((d, i) => {
              const dt = Math.min(1.4, splashT);
              const dx = 540 + d.vx * dt;
              const dy = 795 + d.vy * dt + 480 * dt * dt;
              const op = Math.max(0, 1 - dt * 0.95);
              return <circle key={i} cx={dx} cy={dy} r={d.r * Math.max(0.3, op)} fill={i % 2 === 0 ? pal.liquid : pal.accent} opacity={op * 0.88} />;
            })}

          {/* Continuously rising organic aromatic steam waves */}
          {[-120, 0, 120].map((ox, i) => {
            const phase = t * 2.8 + i * 1.4;
            const yShift = (t * 48 + i * 32) % 90;
            const waveX = Math.sin(phase) * 26;
            const sx = 540 + ox;
            return (
              <path
                key={i}
                d={`M ${sx} ${710 - yShift} Q ${sx + waveX} ${640 - yShift}, ${sx - waveX * 0.7} ${565 - yShift}`}
                fill="none"
                stroke={pal.isLight ? '#9A8C7A' : '#F3E8D7'}
                strokeWidth={5}
                strokeLinecap="round"
                opacity={0.28 * (1 - yShift / 95)}
              />
            );
          })}
        </svg>)}

        {/* Top header (Golden Safe Zone, clears watermark) */}
        <div style={{ position: 'absolute', left: 88, right: 112, top: heart ? 330 : 270, textAlign: 'center' }}>
          {beat.tag && (
            <div style={{ fontFamily: FONTS.mono, fontSize: 20, fontWeight: 800, letterSpacing: '0.22em', color: pal.accent, textTransform: 'uppercase' }}>
              {beat.tag}
            </div>
          )}
          {beat.title && (
            <div style={{ fontFamily: FONTS.display, fontSize: 60, fontWeight: 900, lineHeight: 1.04, color: pal.ink, marginTop: 10 }}>
              {beat.title}
            </div>
          )}
        </div>

        {/* Sculpted 3D Clay Hero with Elastic Squash & Stretch */}
        {!heart && <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: 660,
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            gap: 36,
          }}
        >
          <div
            style={{
              position: 'relative',
              transformOrigin: 'center bottom',
              transform: `scaleX(${scaleX.toFixed(4)}) scaleY(${scaleY.toFixed(4)}) rotate(${clayTilt.toFixed(2)}deg)`,
            }}
          >
            {/* Soft contact shadow grounded under object */}
            <div
              style={{
                position: 'absolute',
                left: '50%',
                bottom: -18,
                width: 260,
                height: 36,
                transform: 'translateX(-50%)',
                borderRadius: '50%',
                background: pal.isLight ? 'rgba(40,28,18,0.18)' : 'rgba(0,0,0,0.52)',
                filter: 'blur(12px)',
              }}
            />
            {clayUrl ? (
              <Img
                src={clayUrl}
                style={{
                  width: secondClayUrl ? 280 : 340,
                  height: secondClayUrl ? 280 : 340,
                  objectFit: 'contain',
                  filter: 'drop-shadow(0 22px 28px rgba(0,0,0,0.28))',
                }}
              />
            ) : (
              <RemotionIcon icon={beat.iconifyIcon ?? 'ph:coffee-duotone'} width={260} height={260} color={pal.accent} />
            )}
          </div>

          {secondClayUrl && (
            <div
              style={{
                transformOrigin: 'center bottom',
                transform: `scale(${(0.75 + hiPop * 0.25).toFixed(4)}) rotate(${(-clayTilt * 0.9).toFixed(2)}deg)`,
                opacity: Math.min(1, hiPop * 1.4),
              }}
            >
              <Img
                src={secondClayUrl}
                style={{
                  width: 250,
                  height: 250,
                  objectFit: 'contain',
                  filter: 'drop-shadow(0 22px 28px rgba(0,0,0,0.28))',
                }}
              />
            </div>
          )}
        </div>}

        {/* Lower Punchline & Subtitle (Golden Safe Zone, zero card boxes) */}
        <div
          style={{
            position: 'absolute',
            left: 88,
            right: 112,
            top: 1090,
            textAlign: 'center',
            opacity: Math.min(1, hiPop * 1.5),
            transform: `translateY(${((1 - hiPop) * 26).toFixed(1)}px)`,
          }}
        >
          {beat.highlightPhrase && (
            <div style={{ fontFamily: FONTS.display, fontSize: 58, fontWeight: 900, lineHeight: 1.06, color: pal.accent }}>
              {beat.highlightPhrase}
            </div>
          )}
          {beat.subtitle && (
            <div style={{ fontFamily: FONTS.calmSerif, fontSize: 33, fontWeight: 600, lineHeight: 1.32, color: pal.muted, marginTop: 14 }}>
              {beat.subtitle}
            </div>
          )}
        </div>
      </AbsoluteFill>
    </SceneTransition>
  );
};

/**
 * 3. JOHNNY HARRIS / VOX ARCHIVAL PHOTO COLLAGE 35MM (`studio-editorial-collage`) — Style 3C
 * Dark walnut or warm newsprint editorial grid desk, smooth 3D camera dolly, bold headline with
 * animated red/amber highlighter sweep, 1-2 real taped archival photograph cutouts (`bgSrc` + optional `propSrc`),
 * live `@remotion/paths` drawn red ink connector arc, and 35mm golden film light-leak sweep.
 */
export const StudioEditorialCollage: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
  fps: number;
}> = ({ beat, local, total, fps }) => {
  const pal = studioPalette(beat.mood ?? 'tension', beat.surface ?? 'dark', beat.ribbonColors);
  const fig1Url = resolveMedia(beat.bgSrc);
  const fig2Url = resolveMedia(beat.propSrc);
  const p = local / Math.max(1, total);

  // Smooth 3D editorial desk camera pan & dolly
  const camScale = 1.0 + Math.sin(p * Math.PI) * 0.055;
  const camX = -16 + p * 32;
  const camY = 10 - p * 20;

  const p1Spring = spring({ frame: local, fps, config: { damping: 14, stiffness: 155, mass: 0.85 } });
  const p2Spring = spring({ frame: Math.max(0, local - 10), fps, config: { damping: 14, stiffness: 155, mass: 0.85 } });
  const hlWidth = interpolate(local, [7, 24], [0, 100], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: MOTION_CURVES.expoOut,
  });

  // Live red ink connector curve (`evolvePath`) from Fig 01 to Fig 02
  const arcD = fig2Url
    ? 'M 465 795 C 625 740, 735 770, 775 865'
    : 'M 255 1130 Q 540 1200, 825 1125';
  const arcP = interpolate(local, [18, 36], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: MOTION_CURVES.expoOut,
  });
  const arcEv = evolvePath(arcP, arcD);

  const leakX = -120 + Math.sin(p * Math.PI) * 240;
  const leakOp = 0.2 + Math.sin(p * Math.PI) * 0.36;
  const inkColor = beat.mood === 'victory' ? '#10B981' : '#E85437';

  return (
    <SceneTransition
      styleType={beat.transition ?? 'paper-slide'}
      local={local}
      total={total}
      ribbonA={pal.ribbonA}
      ribbonB={pal.ribbonB}
      bg={pal.bg}
    >
      <AbsoluteFill style={{ background: pal.bgGrad, overflow: 'hidden' }}>
        {/* Archival drafting coordinate grid */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            opacity: pal.isLight ? 0.08 : 0.09,
            backgroundImage: pal.isLight
              ? 'linear-gradient(#161412 1px, transparent 1px), linear-gradient(90deg, #161412 1px, transparent 1px)'
              : 'linear-gradient(#F5EBD6 1px, transparent 1px), linear-gradient(90deg, #F5EBD6 1px, transparent 1px)',
            backgroundSize: '64px 64px',
          }}
        />

        {/* Moving 3D camera rig container */}
        <AbsoluteFill
          style={{
            transform: `translate(${camX.toFixed(1)}px, ${camY.toFixed(1)}px) scale(${camScale.toFixed(4)})`,
            transformOrigin: 'center center',
          }}
        >
          {/* Editorial Header + Highlighted Punchline (clears watermark cleanly) */}
          <div style={{ position: 'absolute', left: 88, right: 108, top: 278 }}>
            <div style={{ fontFamily: FONTS.mono, fontSize: 20, fontWeight: 800, letterSpacing: '0.24em', color: pal.secondary, textTransform: 'uppercase' }}>
              {beat.tag ?? 'ARCHIVAL DOSSIER · 35MM'}
            </div>
            {beat.title && (
              <div style={{ fontFamily: FONTS.display, fontSize: 66, fontWeight: 900, lineHeight: 1.03, color: pal.ink, marginTop: 12, letterSpacing: '-0.02em', textTransform: 'uppercase' }}>
                {beat.title}
              </div>
            )}
            {beat.highlightPhrase && (
              <div style={{ position: 'relative', display: 'inline-block', marginTop: 10, padding: '0 8px' }}>
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    bottom: 4,
                    height: 28,
                    width: `${hlWidth.toFixed(1)}%`,
                    background: inkColor,
                    opacity: 0.88,
                  }}
                />
                <span style={{ position: 'relative', fontFamily: FONTS.display, fontSize: 62, fontWeight: 900, lineHeight: 1.04, color: pal.isLight ? '#161412' : '#FFFFFF', textTransform: 'uppercase' }}>
                  {beat.highlightPhrase}
                </span>
              </div>
            )}
          </div>

          {/* FIG 01 Taped Archival Photograph */}
          {fig1Url && (
            <div
              style={{
                position: 'absolute',
                left: fig2Url ? 84 : 180,
                top: fig2Url ? 565 : 590,
                width: fig2Url ? 470 : 720,
                height: fig2Url ? 570 : 540,
                background: '#F4EDE1',
                padding: '16px 16px 52px 16px',
                boxShadow: '0 32px 68px rgba(0,0,0,0.62)',
                opacity: Math.min(1, p1Spring * 1.4),
                transform: `translateY(${((1 - p1Spring) * 90).toFixed(1)}px) rotate(${(-4.4 + p * 1.9).toFixed(2)}deg)`,
              }}
            >
              {/* Masking tape strip */}
              <div
                style={{
                  position: 'absolute',
                  top: -22,
                  left: '50%',
                  width: 146,
                  height: 42,
                  transform: 'translateX(-50%) rotate(-2deg)',
                  background: 'rgba(240, 224, 185, 0.62)',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
                }}
              />
              <Img src={fig1Url} style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'contrast(1.08) saturate(1.06)' }} />
              <div style={{ position: 'absolute', bottom: 14, left: 20, fontFamily: FONTS.mono, fontSize: 19, fontWeight: 700, color: '#3A322B', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                {beat.leftTitle ?? 'FIG 01 · ARCHIVE'}
              </div>
            </div>
          )}

          {/* FIG 02 Secondary Taped Archival Photograph */}
          {fig2Url && (
            <div
              style={{
                position: 'absolute',
                right: 88,
                top: 845,
                width: 490,
                height: 410,
                background: '#F4EDE1',
                padding: '16px 16px 52px 16px',
                boxShadow: '0 34px 72px rgba(0,0,0,0.68)',
                opacity: Math.min(1, p2Spring * 1.4),
                transform: `translateY(${((1 - p2Spring) * 110).toFixed(1)}px) rotate(${(3.8 - p * 1.7).toFixed(2)}deg)`,
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  top: -22,
                  left: '50%',
                  width: 146,
                  height: 42,
                  transform: 'translateX(-50%) rotate(3deg)',
                  background: 'rgba(240, 224, 185, 0.62)',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
                }}
              />
              <Img src={fig2Url} style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'contrast(1.08) saturate(1.06)' }} />
              <div style={{ position: 'absolute', bottom: 14, left: 20, fontFamily: FONTS.mono, fontSize: 19, fontWeight: 700, color: '#3A322B', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                {beat.rightTitle ?? 'FIG 02 · INSIGHT'}
              </div>
            </div>
          )}

          {/* Live drawn @remotion/paths ink connector arrow */}
          <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
            <path
              d={arcD}
              fill="none"
              stroke={inkColor}
              strokeWidth={9}
              strokeLinecap="round"
              strokeDasharray={arcEv.strokeDasharray}
              strokeDashoffset={arcEv.strokeDashoffset}
            />
            {fig2Url && arcP > 0.85 && <circle cx={775} cy={865} r={14} fill={inkColor} />}
          </svg>

          {/* Editorial caption note below collage (still above bottom 510px safe zone) */}
          {beat.subtitle && (
            <div
              style={{
                position: 'absolute',
                left: 88,
                right: 112,
                top: 1300,
                fontFamily: FONTS.calmSerif,
                fontSize: 32,
                fontWeight: 600,
                lineHeight: 1.3,
                color: pal.muted,
                opacity: Math.min(1, p2Spring * 1.4),
              }}
            >
              {beat.subtitle}
            </div>
          )}
        </AbsoluteFill>

        {/* Warm 35mm film light-leak overlay */}
        <div
          style={{
            position: 'absolute',
            inset: -100,
            pointerEvents: 'none',
            mixBlendMode: 'screen',
            transform: `translateX(${leakX.toFixed(1)}px)`,
            opacity: leakOp,
            background: 'radial-gradient(circle at 82% 24%, rgba(255,148,48,0.44) 0%, rgba(225,65,25,0.18) 38%, transparent 66%)',
          }}
        />
      </AbsoluteFill>
    </SceneTransition>
  );
};
