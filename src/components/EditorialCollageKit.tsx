import React from 'react';
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { SPRING_PRESETS, resolveAdaptivePalette, velocityBlur, type AdaptivePalette } from './KineticMotionKit';

/**
 * Mixed-Media Editorial Collage / Kinetic Cutout Kit (`EditorialCollageKit.tsx`).
 * Adapts to ANY video topic palette via `resolveCollagePalette()` (emerald finance,
 * cobalt tech, crimson career/archive, terracotta drama, etc.) — never locked to red.
 * Supports 30 fps or buttery 60 fps with directional whip-slide blur, stacked real
 * cutout assets, RVM-HR speaker swaps, continuous camera drift, and 3-phase actions.
 */

export interface CollagePalette {
  name: string;
  paper: string;
  paperWarm: string;
  block: string;
  spotlightMid: string;
  spotlightDark: string;
  ink: string;
  highlighter: string;
  white: string;
}

export const COLLAGE_PALETTE = {
  paper: '#F4F1EA',
  paperWarm: '#EDE8DC',
  crimson: '#DC1428',
  crimsonDark: '#5E030D',
  crimsonMid: '#A50B1C',
  ink: '#0E0E10',
  highlighter: '#FFE600',
  white: '#FAF8F4',
} as const;

const COLLAGE_DARKS: Record<string, [string, string, string]> = {
  'finansial-editorial': ['#0E8A63', '#095A40', '#031E15'],
  'kriminal-arsip': ['#C8282B', '#881218', '#220306'],
  'teknologi-sinyal': ['#2563EB', '#173E99', '#07122E'],
  'olahraga-arena': ['#DC1428', '#990C1C', '#240206'],
  'psikologi-tenang': ['#3E8B6E', '#265B47', '#0B1E17'],
  'hiburan-pop': ['#E03A5C', '#9E1F3B', '#28050E'],
  'politik-pers': ['#B91C1C', '#7A1014', '#1C0304'],
  'senja-bara': ['#DC1428', '#A50B1C', '#5E030D'],
};

/** Resolve an adaptive collage palette tied to the video's topic (mirrors `ADAPTIVE_PALETTES`). */
export function resolveCollagePalette(name?: string): CollagePalette {
  const base: AdaptivePalette = resolveAdaptivePalette(name);
  const [block, mid, dark] = COLLAGE_DARKS[base.name] ?? COLLAGE_DARKS['senja-bara'];
  return {
    name: base.name,
    paper: base.lightBg,
    paperWarm: '#E8E3D8',
    block,
    spotlightMid: mid,
    spotlightDark: dark,
    ink: base.inkOnLight,
    highlighter: base.name === 'teknologi-sinyal' ? '#2DD4BF' : '#FFE600',
    white: base.inkOnDark,
  };
}

/** Velocity-driven SVG directional blur wrapper (zero blur once settled, razor fast on CPU). */
export const WhipBlur: React.FC<{
  id: string;
  blurX?: number;
  blurY?: number;
  children: React.ReactNode;
}> = ({ id, blurX = 0, blurY = 0, children }) => {
  const bx = Math.max(0, Math.min(48, blurX));
  const by = Math.max(0, Math.min(48, blurY));
  if (bx < 0.4 && by < 0.4) return <>{children}</>;
  const safeId = id.replace(/[^a-zA-Z0-9_-]/g, '');
  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <svg width="0" height="0" style={{ position: 'absolute', pointerEvents: 'none' }}>
        <defs>
          <filter id={`wb-${safeId}`} x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur in="SourceGraphic" stdDeviation={`${bx.toFixed(1)} ${by.toFixed(1)}`} />
          </filter>
        </defs>
      </svg>
      <div style={{ width: '100%', height: '100%', filter: `url(#wb-${safeId})` }}>{children}</div>
    </div>
  );
};

export type CollageWhipKind = 'whip-left' | 'whip-right' | 'whip-up' | 'whip-down' | 'zoom-burst';

/**
 * Overlapping 60 fps directional whip-slide stage with velocity-derived motion blur.
 * At 60 fps, 14-18 frames = snappy 0.23-0.30s whip-pan with authentic smear.
 */
export const CollageWhipStage: React.FC<{
  id: string;
  durF: number;
  inKind?: CollageWhipKind;
  outKind?: CollageWhipKind;
  inFrames?: number;
  outFrames?: number;
  children: React.ReactNode;
}> = ({ id, durF, inKind = 'whip-left', outKind = 'whip-right', inFrames = 16, outFrames = 14, children }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Entrance displacement
  let ix = 0;
  let iy = 0;
  let isc = 1;
  let ibx = 0;
  let iby = 0;
  if (inFrames > 0 && f < inFrames + 12) {
    const p = spring({ frame: Math.max(0, f), fps, config: { damping: 18, stiffness: 280, mass: 0.8 } });
    const pp = spring({ frame: Math.max(0, f - 1), fps, config: { damping: 18, stiffness: 280, mass: 0.8 } });
    const rem = 1 - p;
    const remP = 1 - pp;
    if (inKind === 'whip-left') {
      ix = rem * 1120;
      ibx = velocityBlur(ix, remP * 1120, 0.42, 34);
    } else if (inKind === 'whip-right') {
      ix = -rem * 1120;
      ibx = velocityBlur(ix, -remP * 1120, 0.42, 34);
    } else if (inKind === 'whip-up') {
      iy = rem * 1960;
      iby = velocityBlur(iy, remP * 1960, 0.36, 34);
    } else if (inKind === 'whip-down') {
      iy = -rem * 1960;
      iby = velocityBlur(iy, -remP * 1960, 0.36, 34);
    } else {
      isc = 1 + rem * 0.28;
      ibx = Math.abs(rem - remP) * 320;
      iby = ibx;
    }
  }

  // Exit displacement
  let ox = 0;
  let oy = 0;
  let osc = 1;
  let obx = 0;
  let oby = 0;
  const exStart = durF - outFrames;
  if (outFrames > 0 && f >= exStart) {
    const t = interpolate(f, [exStart, durF], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.in(Easing.cubic) });
    const tp = interpolate(f - 1, [exStart, durF], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.in(Easing.cubic) });
    if (outKind === 'whip-left') {
      ox = -t * 1120;
      obx = velocityBlur(ox, -tp * 1120, 0.42, 34);
    } else if (outKind === 'whip-right') {
      ox = t * 1120;
      obx = velocityBlur(ox, tp * 1120, 0.42, 34);
    } else if (outKind === 'whip-up') {
      oy = -t * 1960;
      oby = velocityBlur(oy, -tp * 1960, 0.34, 34);
    } else if (outKind === 'whip-down') {
      oy = t * 1960;
      oby = velocityBlur(oy, tp * 1960, 0.34, 34);
    } else {
      osc = 1 + t * 0.22;
      obx = Math.abs(t - tp) * 280;
      oby = obx;
    }
  }

  const tx = ix + ox;
  const ty = iy + oy;
  const sc = isc * osc;
  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', transform: `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) scale(${sc.toFixed(4)})` }}>
      <WhipBlur id={id} blurX={Math.max(ibx, obx)} blurY={Math.max(iby, oby)}>
        {children}
      </WhipBlur>
    </div>
  );
};

/** 1. Adaptive Studio Spotlight + Halftone Dots + Floating Bokeh (defaults to crimson, accepts any topic palette). */
export const CrimsonSpotlightBackdrop: React.FC<{
  accent?: string;
  midColor?: string;
  darkColor?: string;
  bright?: number;
}> = ({
  accent = COLLAGE_PALETTE.crimson,
  midColor = COLLAGE_PALETTE.crimsonMid,
  darkColor = COLLAGE_PALETTE.crimsonDark,
  bright = 1,
}) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = f / fps;
  const driftX = Math.sin(t * 0.9) * 32;
  const driftY = Math.cos(t * 0.7) * 22;
  const bokeh = [
    [130, 320, 26, 0.16, 0.8],
    [930, 410, 42, 0.13, 1.1],
    [220, 1080, 34, 0.14, 0.65],
    [880, 1180, 22, 0.2, 1.3],
    [540, 260, 18, 0.18, 1.5],
    [760, 820, 50, 0.09, 0.55],
    [150, 740, 14, 0.26, 1.7],
  ];
  return (
    <div style={{ position: 'absolute', inset: 0, background: darkColor, overflow: 'hidden' }}>
      <div
        style={{
          position: 'absolute',
          inset: -80,
          background: `radial-gradient(ellipse 68% 58% at ${50 + driftX * 0.08}% ${46 + driftY * 0.06}%, ${accent} 0%, ${midColor} 38%, ${darkColor} 74%, #0B0B0E 100%)`,
          filter: `brightness(${bright})`,
        }}
      />
      {/* Crisp subtle halftone dot matrix */}
      <div
        style={{
          position: 'absolute',
          inset: -40,
          backgroundImage: 'radial-gradient(rgba(255,255,255,0.22) 2px, transparent 2.2px)',
          backgroundSize: '26px 26px',
          opacity: 0.24,
          transform: `translate(${(driftX * 0.25).toFixed(1)}px, ${(driftY * 0.25).toFixed(1)}px)`,
          maskImage: 'radial-gradient(ellipse 75% 70% at 50% 45%, #000 10%, transparent 90%)',
        }}
      />
      {/* Soft bokeh glow orbs */}
      {bokeh.map(([x, y, r, op, spd], i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            left: x + Math.sin(t * spd + i * 1.3) * 28,
            top: y + Math.cos(t * spd * 0.8 + i) * 22,
            width: r * 2,
            height: r * 2,
            borderRadius: '50%',
            background: '#FFFFFF',
            opacity: op,
            filter: `blur(${Math.max(4, r * 0.35).toFixed(0)}px)`,
          }}
        />
      ))}
      <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 92% 92% at 50% 48%, transparent 48%, rgba(8,0,2,0.72) 100%)' }} />
    </div>
  );
};

export const SpotlightBackdrop = CrimsonSpotlightBackdrop;

/** 2. Textured Off-White Newsprint Paper + Bold Editorial Poster Block (adaptive palette + FPS). */
export const PaperCollageBackdrop: React.FC<{
  blockTop?: number;
  blockHeight?: number;
  blockLeft?: number;
  blockRight?: number;
  blockRotateDeg?: number;
  blockColor?: string;
  paperColor?: string;
  docLabel?: string;
  ghostWord?: string;
}> = ({
  blockTop = 430,
  blockHeight = 720,
  blockLeft = 86,
  blockRight = 86,
  blockRotateDeg = -1.2,
  blockColor = COLLAGE_PALETTE.crimson,
  paperColor = COLLAGE_PALETTE.paper,
  docLabel = 'DOC · 01',
  ghostWord = 'EDITORIAL',
}) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame: f, fps, config: SPRING_PRESETS.snappy });
  const scY = interpolate(p, [0, 1], [0.88, 1]);
  return (
    <div style={{ position: 'absolute', inset: 0, background: paperColor, overflow: 'hidden' }}>
      {/* Warm paper sheen & light grain gradient */}
      <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(circle at 22% 18%, rgba(255,255,255,0.85) 0%, transparent 55%), radial-gradient(circle at 82% 86%, rgba(190,178,158,0.34) 0%, transparent 52%)' }} />
      {/* Subtle architectural micro-dots */}
      <div style={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(rgba(14,14,16,0.08) 1.4px, transparent 1.6px)', backgroundSize: '28px 28px', opacity: 0.65 }} />
      {/* Bold solid crimson poster block */}
      <div
        style={{
          position: 'absolute',
          left: blockLeft,
          right: blockRight,
          top: blockTop,
          height: blockHeight,
          background: blockColor,
          transform: `rotate(${blockRotateDeg}deg) scaleY(${scY.toFixed(4)})`,
          boxShadow: '0 28px 60px rgba(14,14,16,0.18), 0 4px 0 rgba(14,14,16,0.08)',
        }}
      />
      {/* Subtle registration crosshairs & lower archival print detail (zero empty void!) */}
      <div style={{ position: 'absolute', left: 54, right: 54, top: 148, display: 'flex', justifyContent: 'space-between', fontFamily: 'NyuwanMono', fontSize: 17, letterSpacing: 2.5, color: 'rgba(14,14,16,0.42)' }}>
        <span>+ ED.01</span>
        <span>ARSIP VISUAL</span>
      </div>
      <div style={{ position: 'absolute', left: -20, right: -20, bottom: -36, textAlign: 'center', fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 230, letterSpacing: -10, lineHeight: 0.85, color: 'rgba(14,14,16,0.048)', pointerEvents: 'none', userSelect: 'none' }}>
        {ghostWord}
      </div>
      <div style={{ position: 'absolute', left: 58, right: 58, bottom: 132, display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '2px solid rgba(14,14,16,0.12)', paddingTop: 14, fontFamily: 'NyuwanMono', fontSize: 16, letterSpacing: 2.2, color: 'rgba(14,14,16,0.34)' }}>
        <span>{docLabel}</span>
        <span style={{ display: 'inline-block', width: 120, height: 18, background: 'repeating-linear-gradient(90deg, rgba(14,14,16,0.28) 0 3px, transparent 3px 7px, rgba(14,14,16,0.28) 7px 11px, transparent 11px 16px)' }} />
        <span>{Math.round(fps)} FPS</span>
      </div>
      <div style={{ position: 'absolute', inset: 0, boxShadow: 'inset 0 0 110px rgba(24,20,16,0.14)', pointerEvents: 'none' }} />
    </div>
  );
};

/** 3. Hand-drawn chalk scribble rings + Figma/AE anchor squares + pulsing asterisk stars. */
export const ScribbleHalo: React.FC<{ cx?: number; cy?: number; r?: number; accent?: string }> = ({
  cx = 540,
  cy = 720,
  r = 350,
  accent = COLLAGE_PALETTE.highlighter,
}) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = f / fps;
  const draw = interpolate(f, [0, 26], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  const pulse = 1 + 0.04 * Math.sin(t * 5.2);
  const circ = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
      {/* Outer dashed chalk halo */}
      <circle
        cx={cx}
        cy={cy}
        r={r}
        fill="none"
        stroke="rgba(255,255,255,0.68)"
        strokeWidth="4"
        strokeDasharray={circ}
        strokeDashoffset={circ * (1 - draw)}
        transform={`rotate(${(t * 14 - 80).toFixed(1)} ${cx} ${cy})`}
      />
      {/* Offset thin inner ring */}
      <circle
        cx={cx + 8}
        cy={cy - 6}
        r={r - 22}
        fill="none"
        stroke="rgba(255,255,255,0.34)"
        strokeWidth="2.5"
        strokeDasharray="18 20"
        transform={`rotate(${(-t * 10).toFixed(1)} ${cx + 8} ${cy - 6})`}
      />
      {/* Corner AE/Figma anchor squares */}
      {[
        [cx - r + 28, cy - r + 70],
        [cx + r - 38, cy - r + 70],
        [cx - r + 28, cy + r - 120],
        [cx + r - 38, cy + r - 120],
      ].map(([ax, ay], i) => (
        <rect
          key={i}
          x={ax}
          y={ay}
          width="16"
          height="16"
          fill="#FFFFFF"
          stroke={COLLAGE_PALETTE.ink}
          strokeWidth="2"
          opacity={draw}
        />
      ))}
      {/* Pulsing asterisk stars */}
      {[
        [cx - r + 10, cy - r + 18, 22, '#FFFFFF'],
        [cx + r - 2, cy - r + 140, 28, accent],
        [cx + r - 28, cy + r - 60, 20, '#FFFFFF'],
      ].map(([sx, sy, sz, col], i) => (
        <g
          key={i}
          transform={`translate(${sx} ${sy}) rotate(${(t * 36 * (i % 2 === 0 ? 1 : -1)).toFixed(1)}) scale(${(pulse * draw).toFixed(3)})`}
          stroke={String(col)}
          strokeWidth="5"
          strokeLinecap="round"
        >
          <line x1={-Number(sz)} y1="0" x2={Number(sz)} y2="0" />
          <line x1="0" y1={-Number(sz)} x2="0" y2={Number(sz)} />
          <line x1={-Number(sz) * 0.7} y1={-Number(sz) * 0.7} x2={Number(sz) * 0.7} y2={Number(sz) * 0.7} />
          <line x1={Number(sz) * 0.7} y1={-Number(sz) * 0.7} x2={-Number(sz) * 0.7} y2={Number(sz) * 0.7} />
        </g>
      ))}
    </svg>
  );
};

/** 4. Tilted yellow highlighter tape strip with snappy left-to-right wipe. */
export const HighlighterTape: React.FC<{
  text: string;
  delay?: number;
  rotateDeg?: number;
  bg?: string;
  color?: string;
  fontSize?: number;
  style?: React.CSSProperties;
}> = ({
  text,
  delay = 0,
  rotateDeg = -1.8,
  bg = COLLAGE_PALETTE.highlighter,
  color = COLLAGE_PALETTE.ink,
  fontSize = 44,
  style,
}) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const lf = Math.max(0, f - delay);
  const p = spring({ frame: lf, fps, config: { damping: 20, stiffness: 260, mass: 0.75 } });
  const wipe = interpolate(p, [0, 1], [100, 0]);
  return (
    <div
      style={{
        display: 'inline-block',
        background: bg,
        color,
        fontFamily: 'NyuwanDisplay',
        fontWeight: 800,
        fontSize,
        letterSpacing: -1,
        lineHeight: 1.0,
        padding: '14px 28px 16px',
        transform: `rotate(${rotateDeg}deg) scale(${(0.94 + p * 0.06).toFixed(3)})`,
        clipPath: `inset(0 ${wipe.toFixed(1)}% 0 0)`,
        boxShadow: '0 10px 26px rgba(14,14,16,0.22)',
        textTransform: 'uppercase',
        whiteSpace: 'nowrap',
        ...style,
      }}
    >
      {text}
    </div>
  );
};

/** 5. Massive condensed display punch word with spring slam & offset drop shadow. */
export const HeavyPunchWord: React.FC<{
  text: string;
  delay?: number;
  fontSize?: number;
  color?: string;
  shadowColor?: string;
  style?: React.CSSProperties;
}> = ({ text, delay = 0, fontSize = 160, color = COLLAGE_PALETTE.ink, shadowColor = 'rgba(0,0,0,0.22)', style }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const lf = f - delay;
  if (lf < 0) return null;
  const p = spring({ frame: lf, fps, config: { damping: 14, stiffness: 290, mass: 0.85 } });
  const pp = spring({ frame: Math.max(0, lf - 1), fps, config: { damping: 14, stiffness: 290, mass: 0.85 } });
  const sc = interpolate(p, [0, 1], [1.45, 1]);
  const ty = interpolate(p, [0, 1], [38, 0]);
  const blur = velocityBlur(sc * 100, interpolate(pp, [0, 1], [1.45, 1]) * 100, 0.35, 14);
  return (
    <div
      style={{
        fontFamily: 'NyuwanDisplay',
        fontWeight: 800,
        fontSize,
        lineHeight: 0.88,
        letterSpacing: -6,
        color,
        transform: `translateY(${ty.toFixed(1)}px) scale(${sc.toFixed(3)})`,
        filter: blur > 0.5 ? `blur(${blur.toFixed(1)}px)` : undefined,
        textShadow: `0 10px 28px ${shadowColor}`,
        textTransform: 'uppercase',
        whiteSpace: 'nowrap',
        ...style,
      }}
    >
      {text}
    </div>
  );
};

/** 6. Rubber ink stamp slamming down with sharp tilt & overshoot. */
export const StampMark: React.FC<{
  text: string;
  delay?: number;
  color?: string;
  rotateDeg?: number;
  fontSize?: number;
  style?: React.CSSProperties;
}> = ({ text, delay = 0, color = COLLAGE_PALETTE.crimson, rotateDeg = -11, fontSize = 54, style }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const lf = f - delay;
  if (lf < 0) return null;
  const p = spring({ frame: lf, fps, config: SPRING_PRESETS.heavy });
  const sc = interpolate(p, [0, 1], [2.2, 1]);
  const op = interpolate(lf, [0, 4], [0, 0.96], { extrapolateRight: 'clamp' });
  return (
    <div
      style={{
        display: 'inline-block',
        border: `8px solid ${color}`,
        color,
        fontFamily: 'NyuwanMono',
        fontWeight: 700,
        fontSize,
        letterSpacing: 4,
        padding: '10px 26px',
        borderRadius: 6,
        opacity: op,
        background: 'rgba(244,241,234,0.88)',
        transform: `rotate(${rotateDeg}deg) scale(${sc.toFixed(3)})`,
        boxShadow: '0 8px 24px rgba(0,0,0,0.2)',
        textTransform: 'uppercase',
        ...style,
      }}
    >
      {text}
    </div>
  );
};

/** 7. Animated real cutout prop layer with pop-in, velocity blur & subtle living float. */
export const CollageProp: React.FC<{
  id: string;
  src: string;
  width: number;
  delay?: number;
  fromX?: number;
  fromY?: number;
  restRotate?: number;
  floatAmp?: number;
  shadow?: string;
  style?: React.CSSProperties;
}> = ({
  id,
  src,
  width,
  delay = 0,
  fromX = 0,
  fromY = 260,
  restRotate = 0,
  floatAmp = 8,
  shadow = '0 26px 42px rgba(14,14,16,0.36)',
  style,
}) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const lf = f - delay;
  if (lf < 0) return null;
  const p = spring({ frame: lf, fps, config: SPRING_PRESETS.snappy });
  const pp = spring({ frame: Math.max(0, lf - 1), fps, config: SPRING_PRESETS.snappy });
  const tx = interpolate(p, [0, 1], [fromX, 0]);
  const ty = interpolate(p, [0, 1], [fromY, 0]);
  const bx = velocityBlur(tx, interpolate(pp, [0, 1], [fromX, 0]), 0.35, 20);
  const by = velocityBlur(ty, interpolate(pp, [0, 1], [fromY, 0]), 0.3, 20);
  const t = f / fps;
  const fy = Math.sin(t * 2.1 + delay * 0.2) * floatAmp;
  const fr = Math.cos(t * 1.6 + delay * 0.1) * 1.4;
  return (
    <div
      style={{
        position: 'absolute',
        width,
        transform: `translate3d(${tx.toFixed(1)}px, ${(ty + fy).toFixed(1)}px, 0) rotate(${(restRotate + fr + (1 - p) * -12).toFixed(2)}deg)`,
        filter: `drop-shadow(${shadow})`,
        pointerEvents: 'none',
        ...style,
      }}
    >
      <WhipBlur id={id} blurX={bx} blurY={by}>
        <img src={src} alt="" style={{ width: '100%', height: 'auto', display: 'block' }} />
      </WhipBlur>
    </div>
  );
};

/** 9. Continuous 60 fps Ken Burns camera push + micro-tilt so zero frame stays dead frozen. */
export const CameraDrift: React.FC<{
  durF: number;
  zoomFrom?: number;
  zoomTo?: number;
  rotFrom?: number;
  rotTo?: number;
  panX?: number;
  panY?: number;
  children: React.ReactNode;
}> = ({ durF, zoomFrom = 1.0, zoomTo = 1.075, rotFrom = -0.6, rotTo = 0.6, panX = 0, panY = 0, children }) => {
  const f = useCurrentFrame();
  const t = interpolate(f, [0, Math.max(1, durF)], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.sin) });
  const sc = interpolate(t, [0, 1], [zoomFrom, zoomTo]);
  const rz = interpolate(t, [0, 1], [rotFrom, rotTo]);
  const tx = interpolate(t, [0, 1], [-panX * 0.5, panX * 0.5]);
  const ty = interpolate(t, [0, 1], [-panY * 0.5, panY * 0.5]);
  return (
    <div style={{ position: 'absolute', inset: 0, transform: `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) scale(${sc.toFixed(4)}) rotate(${rz.toFixed(2)}deg)`, transformOrigin: '50% 48%' }}>
      {children}
    </div>
  );
};

/** 10. Animated editorial Skill Meter bar (replaces dead labels with living progress). */
export const SkillMeterBar: React.FC<{
  label: string;
  pct: number;
  delay?: number;
  color: string;
  darkBg?: boolean;
  style?: React.CSSProperties;
}> = ({ label, pct, delay = 10, color, darkBg = true, style }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame: Math.max(0, f - delay), fps, config: { damping: 24, stiffness: 130, mass: 1 } });
  const shown = Math.round(p * pct);
  const bg = darkBg ? 'rgba(14,14,16,0.82)' : '#FFFFFF';
  const ink = darkBg ? '#FAF8F4' : COLLAGE_PALETTE.ink;
  return (
    <div
      style={{
        position: 'absolute',
        width: 310,
        padding: '16px 20px',
        background: bg,
        borderRadius: 12,
        border: `2.5px solid ${color}`,
        boxShadow: '0 18px 38px rgba(0,0,0,0.34)',
        transform: `translateY(${((1 - p) * 28).toFixed(1)}px)`,
        opacity: interpolate(f, [delay, delay + 8], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }),
        ...style,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 10 }}>
        <span style={{ fontFamily: 'NyuwanMono', fontSize: 18, letterSpacing: 1.8, color: ink }}>{label}</span>
        <span style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 32, color }}>{shown}%</span>
      </div>
      <div style={{ height: 14, borderRadius: 99, background: darkBg ? 'rgba(255,255,255,0.16)' : 'rgba(14,14,16,0.12)', overflow: 'hidden' }}>
        <div style={{ width: `${shown}%`, height: '100%', background: color, borderRadius: 99 }} />
      </div>
    </div>
  );
};

/** 11. Expanding impact shockwave ring fired on physical stamp/hit frame. */
export const ShockwaveRing: React.FC<{ hitF: number; cx: number; cy: number; color?: string; maxR?: number }> = ({
  hitF,
  cx,
  cy,
  color = COLLAGE_PALETTE.crimson,
  maxR = 460,
}) => {
  const f = useCurrentFrame();
  const d = f - hitF;
  if (d < 0 || d > 28) return null;
  const t = d / 28;
  const r = interpolate(t, [0, 1], [60, maxR], { easing: Easing.out(Easing.cubic) });
  const op = interpolate(t, [0, 0.15, 1], [0.9, 0.75, 0]);
  const sw = interpolate(t, [0, 1], [20, 2]);
  return (
    <svg viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={color} strokeWidth={sw} opacity={op} />
      <circle cx={cx} cy={cy} r={r * 0.72} fill="none" stroke="#FFE600" strokeWidth={sw * 0.45} opacity={op * 0.7} />
    </svg>
  );
};

/** 8. Falling / exploding document papers burst for Z-depth (matches reference flying bills/complaints). */
export const FlyingPaperBurst: React.FC<{
  src: string;
  count?: number;
  seedOffset?: number;
  foregroundBlur?: boolean;
}> = ({ src, count = 6, seedOffset = 0, foregroundBlur = false }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = f / fps;
  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden' }}>
      {Array.from({ length: count }).map((_, i) => {
        const s = i + seedOffset;
        const startX = ((s * 173) % 920) - 40;
        const startY = -320 - ((s * 137) % 520);
        const speed = 310 + ((s * 89) % 240);
        const y = startY + (t * speed);
        const x = startX + Math.sin(t * 2.2 + s * 1.7) * 55;
        const rot = ((s * 47) % 60) - 30 + t * (i % 2 === 0 ? 48 : -42);
        const w = 175 + ((s * 53) % 130);
        const blur = foregroundBlur ? (i % 2 === 0 ? 4.5 : 1.5) : 0.6;
        return (
          <img
            key={i}
            src={src}
            alt=""
            style={{
              position: 'absolute',
              left: x,
              top: y,
              width: w,
              opacity: foregroundBlur ? 0.88 : 0.72,
              transform: `rotate(${rot.toFixed(1)}deg)`,
              filter: `blur(${blur}px) drop-shadow(0 18px 26px rgba(0,0,0,0.28))`,
            }}
          />
        );
      })}
    </div>
  );
};
