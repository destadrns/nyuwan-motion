import React from 'react';
import { Easing, interpolate, spring } from 'remotion';
import { MOTION_CURVES } from './MotionPhysics';
import { DirectionalBlurLayer } from './VisualScenes';

/**
 * Reusable Expert Motion-Graphics Kit (`KineticMotionKit.tsx`).
 * Adapts proven open-source Remotion techniques without extra dependencies:
 *   - Remocn spring presets (smooth / snappy / punchy) & whip-pan / iris-wipe transitions
 *   - remotion-kinetic-kit focus-pull blur+rise, 3D card perspective entrance & LightSweep glare
 *   - bsewell/kinetic-titles baseline clip-mask word stagger & variable-font weight morph
 *   - Classical Disney squash-and-stretch, anticipation wind-up & pendulum follow-through
 */

export interface AdaptivePalette {
  name: string;
  lightBg: string;
  darkBg: string;
  surface: string;
  inkOnLight: string;
  inkOnDark: string;
  accent: string;
  accentBright: string;
  accent2: string;
}

/** Dual-surface WCAG-readable editorial palettes auto-matched to video topic (mirrors scripts/adaptive_palette.py). */
export const ADAPTIVE_PALETTES: Record<string, AdaptivePalette> = {
  'finansial-editorial': { name: 'finansial-editorial', lightBg: '#F4F1EA', darkBg: '#0B1612', surface: '#13221D', inkOnLight: '#111A16', inkOnDark: '#F5F2EB', accent: '#0E8A63', accentBright: '#27C492', accent2: '#D9A441' },
  'kriminal-arsip':      { name: 'kriminal-arsip',      lightBg: '#EEEAE1', darkBg: '#0F0D10', surface: '#1B171D', inkOnLight: '#141114', inkOnDark: '#F4F0E8', accent: '#C8282B', accentBright: '#EC484B', accent2: '#D4A359' },
  'teknologi-sinyal':    { name: 'teknologi-sinyal',    lightBg: '#EFF4FA', darkBg: '#0A101D', surface: '#121C30', inkOnLight: '#0F172A', inkOnDark: '#F3F6FB', accent: '#2563EB', accentBright: '#5B93FF', accent2: '#14B8A6' },
  'olahraga-arena':      { name: 'olahraga-arena',      lightBg: '#F3F3EE', darkBg: '#0D0E12', surface: '#181B22', inkOnLight: '#121318', inkOnDark: '#F7F7F2', accent: '#E12D39', accentBright: '#F4505C', accent2: '#A3E635' },
  'psikologi-tenang':    { name: 'psikologi-tenang',    lightBg: '#F5EFE6', darkBg: '#0E1815', surface: '#162420', inkOnLight: '#17201C', inkOnDark: '#F6F2EA', accent: '#3E8B6E', accentBright: '#64B998', accent2: '#D47A53' },
  'hiburan-pop':         { name: 'hiburan-pop',         lightBg: '#FAF6F1', darkBg: '#16101D', surface: '#231A2D', inkOnLight: '#1B1421', inkOnDark: '#FCF8F3', accent: '#E03A5C', accentBright: '#FF5B7D', accent2: '#F0C429' },
  'politik-pers':        { name: 'politik-pers',        lightBg: '#F2EEE5', darkBg: '#0D131F', surface: '#172133', inkOnLight: '#141821', inkOnDark: '#F5F2EB', accent: '#B91C1C', accentBright: '#E24646', accent2: '#D9A426' },
  'senja-bara':          { name: 'senja-bara',          lightBg: '#F5EDE1', darkBg: '#0F1116', surface: '#1A1D24', inkOnLight: '#141110', inkOnDark: '#FBF5EC', accent: '#E85A34', accentBright: '#F37855', accent2: '#E6B33E' },
};

export function resolveAdaptivePalette(name?: string, darkOverride?: string): AdaptivePalette {
  const base = ADAPTIVE_PALETTES[name ?? 'senja-bara'] ?? ADAPTIVE_PALETTES['senja-bara'];
  return darkOverride ? { ...base, darkBg: darkOverride } : base;
}

export const SPRING_PRESETS = {
  /** Calm editorial settle, zero bounce (Remocn smoothMotion). */
  smooth: { damping: 200, stiffness: 120, mass: 1 },
  /** Crisp UI snap, minimal overshoot (Remocn snappyUI). */
  snappy: { damping: 20, stiffness: 220, mass: 0.85 },
  /** Tactile playful impact (Remocn bouncyEntrance). */
  punchy: { damping: 11, stiffness: 260, mass: 0.8 },
  /** Heavy stamp / camera drop feel. */
  heavy: { damping: 14, stiffness: 300, mass: 1.25 },
} as const;

/** Velocity-derived directional blur magnitude (px), zero once settled. */
export function velocityBlur(now: number, prev: number, gain = 0.38, maxPx = 22): number {
  return Math.min(maxPx, Math.max(0, Math.abs(now - prev) * gain));
}

/** Damped pendulum angle (degrees) for physical hanging props / swinging badges. */
export function pendulumDeg(ageSec: number, ampDeg = 22, freq = 9.5, decay = 2.6): number {
  if (ageSec <= 0) return ampDeg;
  return Math.exp(-ageSec * decay) * Math.cos(ageSec * freq) * ampDeg;
}

/** Impact squash-and-stretch scaleX/scaleY pair hitting right around `hitFrame`. */
export function squashScale(frame: number, hitFrame: number, strength = 0.16): [number, number] {
  const d = frame - hitFrame;
  if (d < 0 || d > 18) return [1, 1];
  const wave = Math.exp(-d * 0.28) * Math.sin(d * 0.85);
  return [1 + wave * strength, 1 - wave * strength * 0.85];
}

/** Gentle continuous handheld camera micro-drift so holds stay alive (zero frozen frames). */
export function cameraBreath(frame: number, fps: number, ampX = 5, ampY = 4, zoomAmp = 0.018) {
  const t = frame / fps;
  return {
    x: Math.sin(t * 1.15) * ampX + Math.sin(t * 2.3) * (ampX * 0.3),
    y: Math.cos(t * 0.92) * ampY,
    scale: 1 + zoomAmp * (0.5 + 0.5 * Math.sin(t * 0.72)),
    rot: Math.sin(t * 0.8) * 0.35,
  };
}

/** Per-word baseline clip-mask reveal with focus-pull blur + velocity blur + weight morph. */
export const MaskedWords: React.FC<{
  words: string[];
  frame: number;
  fps: number;
  startFrame?: number;
  stagger?: number;
  fontSize: number;
  fontFamily?: string;
  color: string;
  accentWord?: string;
  accentColor?: string;
  italicWord?: string;
  lineHeight?: number;
  letterSpacing?: number;
  align?: 'left' | 'center' | 'right';
  textShadow?: string;
  weightFrom?: number;
  weightTo?: number;
}> = ({
  words,
  frame,
  fps,
  startFrame = 0,
  stagger = 4,
  fontSize,
  fontFamily = 'NyuwanDisplay',
  color,
  accentWord,
  accentColor = '#E85A34',
  italicWord,
  lineHeight = 0.98,
  letterSpacing = -2.5,
  align = 'left',
  textShadow,
  weightFrom = 450,
  weightTo = 800,
}) => {
  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: align === 'center' ? 'center' : align === 'right' ? 'flex-end' : 'flex-start',
        columnGap: Math.max(10, fontSize * 0.22),
        rowGap: fontSize * 0.04,
        lineHeight,
        textAlign: align,
      }}
    >
      {words.map((w, i) => {
        const lf = frame - (startFrame + i * stagger);
        const p = spring({
          frame: Math.max(0, lf),
          fps,
          config: SPRING_PRESETS.snappy,
        });
        const yPct = lf < 0 ? 115 : interpolate(p, [0, 1], [112, 0]);
        const blur = lf < 0 ? 10 : interpolate(p, [0, 0.85, 1], [9, 0.6, 0], { extrapolateRight: 'clamp' });
        const op = lf < 0 ? 0 : interpolate(lf, [0, 5], [0, 1], { extrapolateRight: 'clamp' });
        const wMorph = Math.round(interpolate(p, [0, 1], [weightFrom, weightTo]));
        const isAccent = accentWord && w.replace(/[^a-zA-Z0-9]/g, '').toLowerCase() === accentWord.toLowerCase();
        const isItalic = italicWord && w.replace(/[^a-zA-Z0-9]/g, '').toLowerCase() === italicWord.toLowerCase();
        return (
          <span
            key={`${w}-${i}`}
            style={{
              display: 'inline-block',
              overflow: 'hidden',
              paddingBottom: fontSize * 0.10,
              marginBottom: -fontSize * 0.10,
            }}
          >
            <span
              style={{
                display: 'inline-block',
                transform: `translateY(${yPct.toFixed(1)}%) rotate(${((1 - p) * (i % 2 === 0 ? -4 : 4)).toFixed(2)}deg)`,
                filter: blur > 0.3 ? `blur(${blur.toFixed(1)}px)` : undefined,
                opacity: op,
                fontFamily: isItalic ? 'NyuwanSerif' : fontFamily,
                fontStyle: isItalic ? 'italic' : 'normal',
                fontWeight: isItalic ? 400 : wMorph,
                fontSize: isItalic ? fontSize * 1.14 : fontSize,
                letterSpacing: isItalic ? -0.5 : letterSpacing,
                color: isAccent || isItalic ? accentColor : color,
                textShadow,
              }}
            >
              {w}
            </span>
          </span>
        );
      })}
    </div>
  );
};

/** Diagonal optical LightSweep glare (remotion-kinetic-kit pattern) passing across UI surfaces. */
export const LightSweep: React.FC<{
  frame: number;
  startFrame: number;
  durationFrames?: number;
  angleDeg?: number;
  color?: string;
  opacity?: number;
}> = ({
  frame,
  startFrame,
  durationFrames = 22,
  angleDeg = -22,
  color = '#FFFFFF',
  opacity = 0.28,
}) => {
  const lf = frame - startFrame;
  if (lf < 0 || lf > durationFrames) return null;
  const xPct = interpolate(lf, [0, durationFrames], [-60, 140], {
    easing: Easing.inOut(Easing.cubic),
  });
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        overflow: 'hidden',
        pointerEvents: 'none',
        borderRadius: 'inherit',
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: '-30%',
          bottom: '-30%',
          left: `${xPct}%`,
          width: '42%',
          background: `linear-gradient(90deg, transparent 0%, ${color} 50%, transparent 100%)`,
          opacity,
          transform: `rotate(${angleDeg}deg)`,
        }}
      />
    </div>
  );
};

/**
 * 3D Perspective Card Wrapper (`useCardIn3D` pattern):
 * Launches with anticipation tilt, 3D rotateY/rotateX swing, shadow lift, and motion blur.
 */
export const Card3D: React.FC<{
  frame: number;
  fps: number;
  delay?: number;
  fromY?: number;
  fromX?: number;
  restRotateY?: number;
  restRotateX?: number;
  restRotateZ?: number;
  scale?: number;
  id: string;
  children: React.ReactNode;
}> = ({
  frame,
  fps,
  delay = 0,
  fromY = 260,
  fromX = 0,
  restRotateY = 0,
  restRotateX = 0,
  restRotateZ = 0,
  scale = 1,
  id,
  children,
}) => {
  const lf = frame - delay;
  const p = spring({ frame: Math.max(0, lf), fps, config: SPRING_PRESETS.punchy });
  const pPrev = spring({ frame: Math.max(0, lf - 1), fps, config: SPRING_PRESETS.punchy });
  const tx = interpolate(p, [0, 1], [fromX, 0]);
  const ty = interpolate(p, [0, 1], [fromY, 0]);
  const txPrev = interpolate(pPrev, [0, 1], [fromX, 0]);
  const tyPrev = interpolate(pPrev, [0, 1], [fromY, 0]);
  const ry = interpolate(p, [0, 1], [restRotateY >= 0 ? 48 : -48, restRotateY]);
  const rx = interpolate(p, [0, 1], [24, restRotateX]);
  const rz = interpolate(p, [0, 1], [restRotateZ * 2.5, restRotateZ]);
  const op = lf < 0 ? 0 : interpolate(lf, [0, 5], [0, 1], { extrapolateRight: 'clamp' });
  const bx = lf > 0 ? velocityBlur(tx, txPrev, 0.28, 16) : 0;
  const by = lf > 0 ? velocityBlur(ty, tyPrev, 0.22, 16) : 0;

  return (
    <DirectionalBlurLayer id={id} blurX={bx} blurY={by}>
      <div
        style={{
          transform: `perspective(1300px) translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) rotateY(${ry.toFixed(2)}deg) rotateX(${rx.toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg) scale(${scale.toFixed(4)})`,
          opacity: op,
          transformOrigin: '50% 65%',
        }}
      >
        {children}
      </div>
    </DirectionalBlurLayer>
  );
};

export type KineticTransitionKind = 'whip-left' | 'whip-right' | 'whip-up' | 'iris' | 'shutter';

/**
 * Overlapping Scene Stage with Remocn-style directional whip-pan / iris / diagonal shutter
 * + live SVG directional motion blur (zero hard instant jump cuts!).
 */
export const KineticSceneStage: React.FC<{
  kind: KineticTransitionKind;
  frame: number;
  duration: number;
  accent?: string;
  id: string;
  inFrames?: number;
  outFrames?: number;
  exitKind?: KineticTransitionKind;
  children: React.ReactNode;
}> = ({
  kind,
  frame,
  duration,
  accent = '#E85A34',
  id,
  inFrames = 9,
  outFrames = 8,
  exitKind,
  children,
}) => {
  const eIn = interpolate(frame, [0, inFrames], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: MOTION_CURVES.expoOut,
  });
  const eInPrev = interpolate(Math.max(0, frame - 1), [0, inFrames], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: MOTION_CURVES.expoOut,
  });
  const eOut = interpolate(frame, [duration - outFrames, duration], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: MOTION_CURVES.crispExit,
  });
  const eOutPrev = interpolate(Math.max(0, frame - 1), [duration - outFrames, duration], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: MOTION_CURVES.crispExit,
  });

  const activeExit = exitKind ?? kind;
  let tx = 0;
  let ty = 0;
  let sc = 1;
  let clipPath: string | undefined;
  let bx = 0;
  let by = 0;

  if (frame < inFrames) {
    if (kind === 'whip-left') {
      tx = (1 - eIn) * 1080;
      bx = velocityBlur(tx, (1 - eInPrev) * 1080, 0.08, 22);
    } else if (kind === 'whip-right') {
      tx = -(1 - eIn) * 1080;
      bx = velocityBlur(tx, -(1 - eInPrev) * 1080, 0.08, 22);
    } else if (kind === 'whip-up') {
      ty = (1 - eIn) * 1920;
      by = velocityBlur(ty, (1 - eInPrev) * 1920, 0.055, 22);
    } else if (kind === 'iris') {
      clipPath = `circle(${(eIn * 126).toFixed(1)}% at 50% 48%)`;
      sc = interpolate(eIn, [0, 1], [1.14, 1]);
    } else {
      const edge = ((1 - eIn) * 50).toFixed(1);
      clipPath = `inset(${edge}% 0% ${edge}% 0%)`;
      sc = interpolate(eIn, [0, 1], [1.08, 1]);
    }
  } else if (frame > duration - outFrames) {
    if (activeExit === 'whip-left') {
      tx = -eOut * 1080;
      bx = velocityBlur(tx, -eOutPrev * 1080, 0.08, 22);
    } else if (activeExit === 'whip-right') {
      tx = eOut * 1080;
      bx = velocityBlur(tx, eOutPrev * 1080, 0.08, 22);
    } else if (activeExit === 'whip-up') {
      ty = -eOut * 1920;
      by = velocityBlur(ty, -eOutPrev * 1920, 0.055, 22);
    } else if (activeExit === 'iris') {
      clipPath = `circle(${((1 - eOut) * 126).toFixed(1)}% at 50% 48%)`;
      sc = interpolate(eOut, [0, 1], [1, 0.90]);
    } else {
      const edge = (eOut * 50).toFixed(1);
      clipPath = `inset(${edge}% 0% ${edge}% 0%)`;
    }
  }

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        clipPath,
        overflow: 'hidden',
        transform: `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) scale(${sc.toFixed(4)})`,
      }}
    >
      <DirectionalBlurLayer id={`kit-tr-${id}`} blurX={bx} blurY={by}>
        {children}
      </DirectionalBlurLayer>
      {kind === 'shutter' && frame < inFrames && (
        <>
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: `${((1 - eIn) * 50).toFixed(1)}%`,
              height: 6,
              background: accent,
              pointerEvents: 'none',
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: `${((1 - eIn) * 50).toFixed(1)}%`,
              height: 6,
              background: accent,
              pointerEvents: 'none',
            }}
          />
        </>
      )}
    </div>
  );
};

export type KineticStyleId = 'liquid-glass' | 'halftone-riso' | 'neo-brutal' | 'cinema-mono' | 'prop' | 'shared';

export interface RealSfxSpec {
  src: string;
  syncMs: number;
  vol: number;
}

/**
 * Context-aware real CC0-1.0 SFX map (mirrors `scripts/sfx_director.py` & `public/sfx/real/manifest.json`).
 * Sound starts early by `syncMs` so the peak lands right on the visual cut/impact frame.
 */
export const REAL_SFX_ROUTES: Record<string, RealSfxSpec> = {
  'shared:transition': { src: 'sfx/real/air_whoosh.wav', syncMs: 71, vol: 0.28 },
  'shared:whip': { src: 'sfx/real/whip_zoom.wav', syncMs: 0, vol: 0.20 },
  'shared:verdict': { src: 'sfx/real/deep_sub_drop.wav', syncMs: 0, vol: 0.28 },
  'shared:thump': { src: 'sfx/real/bass_thump.wav', syncMs: 0, vol: 0.26 },
  'shared:accent-snap': { src: 'sfx/real/finger_snap.wav', syncMs: 0, vol: 0.34 },

  'liquid-glass:transition': { src: 'sfx/real/glass_sweep.wav', syncMs: 320, vol: 0.24 },
  'liquid-glass:card-enter': { src: 'sfx/real/glass_swipe.wav', syncMs: 8, vol: 0.20 },
  'liquid-glass:ui-tap': { src: 'sfx/real/glass_tap.wav', syncMs: 0, vol: 0.15 },
  'liquid-glass:notif-pop': { src: 'sfx/real/glass_notif.wav', syncMs: 0, vol: 0.15 },
  'liquid-glass:metric-lock': { src: 'sfx/real/glass_chime.wav', syncMs: 0, vol: 0.34 },

  'halftone-riso:transition': { src: 'sfx/real/cloth_swish.wav', syncMs: 0, vol: 0.22 },
  'halftone-riso:card-enter': { src: 'sfx/real/paper_flip.wav', syncMs: 499, vol: 0.24 },
  'halftone-riso:rip': { src: 'sfx/real/paper_tear.wav', syncMs: 148, vol: 0.26 },
  'halftone-riso:snapshot': { src: 'sfx/real/camera_shutter.wav', syncMs: 503, vol: 0.26 },
  'halftone-riso:tab-tick': { src: 'sfx/real/key_clack.wav', syncMs: 11, vol: 0.28 },

  'neo-brutal:transition': { src: 'sfx/real/brutal_punch.wav', syncMs: 0, vol: 0.30 },
  'neo-brutal:card-enter': { src: 'sfx/real/switch_click.wav', syncMs: 0, vol: 0.24 },
  'neo-brutal:clock-tick': { src: 'sfx/real/switch_click.wav', syncMs: 0, vol: 0.22 },
  'neo-brutal:stamp-slam': { src: 'sfx/real/brutal_hit.wav', syncMs: 0, vol: 0.44 },

  'cinema-mono:transition': { src: 'sfx/real/air_whoosh.wav', syncMs: 71, vol: 0.24 },
  'cinema-mono:clock-tick': { src: 'sfx/real/key_clack.wav', syncMs: 11, vol: 0.14 },
  'cinema-mono:stamp-slam': { src: 'sfx/real/bass_thump.wav', syncMs: 0, vol: 0.30 },
  'cinema-mono:verdict': { src: 'sfx/real/deep_sub_drop.wav', syncMs: 0, vol: 0.32 },

  'prop:money': { src: 'sfx/real/money_jingle.wav', syncMs: 98, vol: 0.20 },
  'prop:checkout': { src: 'sfx/real/register_shut.wav', syncMs: 866, vol: 0.22 },
  'prop:accent-snap': { src: 'sfx/real/finger_snap.wav', syncMs: 0, vol: 0.34 },
};

export function resolveRealSfx(
  style: KineticStyleId,
  action: string,
  hitSec: number,
  volOverride?: number
): { at: number; src: string; vol: number } {
  const spec =
    REAL_SFX_ROUTES[`${style}:${action}`] ??
    REAL_SFX_ROUTES[`prop:${action}`] ??
    REAL_SFX_ROUTES[`shared:${action}`] ??
    REAL_SFX_ROUTES['shared:transition'];
  return {
    at: Math.max(0, Number((hitSec - spec.syncMs / 1000).toFixed(3))),
    src: spec.src,
    vol: volOverride ?? spec.vol,
  };
}
