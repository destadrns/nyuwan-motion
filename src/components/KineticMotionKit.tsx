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

/**
 * Symmetric Centered 9:16 (1080×1920) Safe Layout Grid (cx = 540 EXACT!):
 *   - left/right: 88px symmetric (width: 904px; internal card padding 28-36px keeps copy inside x: 116..964,
 *     clearing phone bezels & right icon column WITHOUT shoving layouts off-center!)
 *   - top: 236px (clears top nav bars AND top-left watermark at y=155..215)
 *   - bottom: 515px (y <= 1405; clears CalmCaptions at y=1425 & platform bottom caption UI)
 *   - overlayBottom: 550px (live-video overlays cleanly stacked above CalmCaptions)
 */
export const SAFE_9_16 = {
  left: 88,
  right: 88,
  top: 236,
  bottom: 515,
  overlayBottom: 550,
  width: 904,
} as const;

/** Largest size at which `text` fits `lines` lines of `width`, and its longest word fits one line. */
export const fitType = (text: string, max: number, min = 40, lines = 2, width: number = SAFE_9_16.width, ratio = 0.56): number => {
  const longest = Math.max(1, ...text.split(/\s+/).map((w) => w.length));
  // Wrapping rarely fills a line, so several lines hold about 85% of their width.
  const room = (width * lines * (lines > 1 ? 0.85 : 1)) / (Math.max(1, text.length) * ratio);
  return Math.round(Math.max(min, Math.min(max, room, width / (longest * ratio))));
};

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
  'prop:clap': { src: 'sfx/real/crowd_clap.wav', syncMs: 67, vol: 0.27 },
  'prop:cheer': { src: 'sfx/real/stadium_cheer.wav', syncMs: 29, vol: 0.12 },
  'prop:joke': { src: 'sfx/real/ba_dum_tss.wav', syncMs: 231, vol: 0.32 },
  'prop:crumple': { src: 'sfx/real/paper_crumple.wav', syncMs: 333, vol: 0.32 },
  'prop:record-scratch': { src: 'sfx/real/vinyl_scratch.wav', syncMs: 18, vol: 0.10 },
  'prop:rewind': { src: 'sfx/real/vinyl_rewind.wav', syncMs: 112, vol: 0.11 },
  'prop:fail': { src: 'sfx/real/fail_horn.wav', syncMs: 35, vol: 0.14 },
  'prop:wrong': { src: 'sfx/real/wrong_buzzer.wav', syncMs: 0, vol: 0.05 },
  'prop:celebrate': { src: 'sfx/real/cork_pop.wav', syncMs: 0, vol: 0.16 },
  'prop:pop': { src: 'sfx/real/mouth_pop.wav', syncMs: 0, vol: 0.13 },
  'prop:burst': { src: 'sfx/real/balloon_pop.wav', syncMs: 0, vol: 0.32 },
  'prop:line-done': { src: 'sfx/real/typewriter_ding.wav', syncMs: 25, vol: 0.31 },
  'prop:done': { src: 'sfx/real/oven_ding.wav', syncMs: 58, vol: 0.32 },
  'prop:unlock': { src: 'sfx/real/padlock_open.wav', syncMs: 43, vol: 0.32 },
  'prop:suspense': { src: 'sfx/real/snare_roll.wav', syncMs: 9, vol: 0.11 },
  'prop:type': { src: 'sfx/real/space_key.wav', syncMs: 9, vol: 0.32 },
  'prop:vanish': { src: 'sfx/real/magic_poof.wav', syncMs: 330, vol: 0.11 },
  'prop:swing': { src: 'sfx/real/bamboo_swoosh.wav', syncMs: 67, vol: 0.23 },
};

/** Keeps "gara-gara" on one line. */
export const Unbroken: React.FC<{ text: string }> = ({ text }) => <>{text.split(' ').map((w, i) => <React.Fragment key={i}>{i ? ' ' : ''}<span style={{ whiteSpace: 'nowrap' }}>{w}</span></React.Fragment>)}</>;

/** 0, then a short bump, then 0. Openers use it as their entrance, so frame 0, the cover of the clip, is already complete. */
export const coverBump = (f: number) => interpolate(f, [1, 5, 15], [0, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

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

/** Step a 30fps frame counter down to tactile stop-motion cadence (e.g. 10-12 fps "on twos"). */
export function posterizeFrame(frame: number, targetFps = 12, srcFps = 30): number {
  const step = Math.max(1, srcFps / Math.max(1, targetFps));
  return Math.floor(frame / step) * step;
}

/** Discrete integer seed changing at `targetFps` for authentic hand-drawn line boil. */
export function boilSeed(frame: number, targetFps = 10, srcFps = 30): number {
  const step = Math.max(1, srcFps / Math.max(1, targetFps));
  return (Math.floor(frame / step) % 7) + 1;
}

/** SVG filter applying subtle static organic edge texture (zero frame-to-frame glitch jitter). */
export const BoilFilter: React.FC<{
  id: string;
  frame: number;
  targetFps?: number;
  scale?: number;
  freq?: number;
}> = ({ id, scale = 1.4, freq = 0.032 }) => (
  <svg width={0} height={0} style={{ position: 'absolute', pointerEvents: 'none' }}>
    <defs>
      <filter id={id} x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence type="fractalNoise" baseFrequency={freq} numOctaves={2} seed={3} result="noise" />
        <feDisplacementMap in="SourceGraphic" in2="noise" scale={scale} xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </defs>
  </svg>
);

export type SceneTextureKind =
  | 'photocopy-boil'
  | 'film-sprocket'
  | 'blueprint'
  | 'pitch-turf'
  | 'desk-mat'
  | 'scanlines'
  | 'runway'
  | 'crumpled-grid';

/** Distinct analog/editorial full-scene backgrounds replacing repetitive halftone/dot-grid defaults. */
export const SceneTexture: React.FC<{
  kind: SceneTextureKind;
  frame: number;
  accent?: string;
}> = ({ kind, frame, accent = '#27C492' }) => {
  const seed = boilSeed(frame, 10);
  if (kind === 'photocopy-boil') {
    const jx = Math.sin(frame * 0.025) * 3;
    const jy = Math.cos(frame * 0.02) * 2.5;
    return (
      <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden' }}>
        <div
          style={{
            position: 'absolute',
            inset: -24,
            background: '#EAE3D3',
            backgroundImage: 'repeating-linear-gradient(178deg, rgba(24,20,16,0.032) 0 2px, transparent 2px 9px), radial-gradient(rgba(20,18,14,0.12) 1.1px, transparent 1.1px)',
            backgroundSize: '100% 100%, 19px 19px',
            transform: `translate(${jx}px, ${jy}px)`,
          }}
        />
        <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 50% 44%, transparent 48%, rgba(28,22,16,0.22) 100%)' }} />
      </div>
    );
  }
  if (kind === 'film-sprocket') {
    const shift = (frame * 1.1) % 120;
    return (
      <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden', background: '#1B1612' }}>
        <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(circle at 82% 18%, rgba(232,120,62,0.26) 0%, transparent 44%), radial-gradient(circle at 12% 84%, rgba(212,164,89,0.22) 0%, transparent 46%)' }} />
        <div style={{ position: 'absolute', left: 16, top: -120 + shift, bottom: -120, width: 32, display: 'flex', flexDirection: 'column', gap: 58 }}>
          {Array.from({ length: 22 }).map((_, i) => (
            <div key={i} style={{ width: 28, height: 44, borderRadius: 7, background: '#EAE2D0', opacity: 0.78 }} />
          ))}
        </div>
        <div style={{ position: 'absolute', right: 16, top: -120 + shift, bottom: -120, width: 32, display: 'flex', flexDirection: 'column', gap: 58 }}>
          {Array.from({ length: 22 }).map((_, i) => (
            <div key={i} style={{ width: 28, height: 44, borderRadius: 7, background: '#EAE2D0', opacity: 0.78 }} />
          ))}
        </div>
        <div style={{ position: 'absolute', left: 62, right: 62, top: 0, bottom: 0, background: '#EDE4D4', boxShadow: 'inset 0 0 60px rgba(42,26,14,0.28)' }} />
        <div style={{ position: 'absolute', left: 62, right: 62, top: 0, bottom: 0, background: `linear-gradient(125deg, ${accent}22 0%, transparent 32%, transparent 72%, rgba(232,102,42,0.18) 100%)` }} />
      </div>
    );
  }
  if (kind === 'blueprint') {
    return (
      <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', background: '#09151B' }}>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage: 'linear-gradient(rgba(96,214,190,0.085) 1px, transparent 1px), linear-gradient(90deg, rgba(96,214,190,0.085) 1px, transparent 1px), linear-gradient(rgba(96,214,190,0.18) 1px, transparent 1px), linear-gradient(90deg, rgba(96,214,190,0.18) 1px, transparent 1px)',
            backgroundSize: '28px 28px, 28px 28px, 140px 140px, 140px 140px',
          }}
        />
        <svg viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0.28 }}>
          <line x1="56" y1="150" x2="1024" y2="150" stroke={accent} strokeWidth="2" />
          <circle cx="968" cy="1480" r="140" fill="none" stroke={accent} strokeWidth="2" strokeDasharray="10 10" />
          <path d="M56,1440 L1024,1440 M56,1425 L56,1455 M1024,1425 L1024,1455" stroke={accent} strokeWidth="2" />
        </svg>
      </div>
    );
  }
  if (kind === 'pitch-turf') {
    return (
      <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', background: '#08130B', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', inset: 0, backgroundImage: 'repeating-linear-gradient(180deg, rgba(163,230,53,0.05) 0 120px, transparent 120px 240px)' }} />
        <svg viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0.16 }}>
          <rect x="64" y="140" width="952" height="1640" fill="none" stroke="#E5F9B8" strokeWidth="5" />
          <line x1="64" y1="960" x2="1016" y2="960" stroke="#E5F9B8" strokeWidth="4" />
          <circle cx="540" cy="960" r="170" fill="none" stroke="#E5F9B8" strokeWidth="4" />
          <rect x="270" y="140" width="540" height="230" fill="none" stroke="#E5F9B8" strokeWidth="4" />
          <rect x="270" y="1550" width="540" height="230" fill="none" stroke="#E5F9B8" strokeWidth="4" />
        </svg>
      </div>
    );
  }
  if (kind === 'desk-mat') {
    return (
      <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', background: '#DFD4C1', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', inset: 0, backgroundImage: 'repeating-linear-gradient(90deg, rgba(84,62,42,0.045) 0 1px, transparent 1px 16px), repeating-linear-gradient(0deg, rgba(84,62,42,0.03) 0 1px, transparent 1px 16px)' }} />
        <div style={{ position: 'absolute', right: -70, bottom: 260, width: 380, height: 380, borderRadius: '50%', border: '16px solid rgba(114,72,38,0.12)', boxShadow: 'inset 0 0 28px rgba(114,72,38,0.09)' }} />
        <div style={{ position: 'absolute', left: -90, top: 880, width: 280, height: 280, borderRadius: '50%', border: '10px solid rgba(114,72,38,0.08)' }} />
      </div>
    );
  }
  if (kind === 'scanlines') {
    const roll = (frame * 2.5) % 1920;
    return (
      <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', background: '#07110F', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', inset: 0, backgroundImage: 'repeating-linear-gradient(180deg, rgba(39,196,146,0.055) 0 2px, transparent 2px 6px)' }} />
        <div style={{ position: 'absolute', left: 0, right: 0, top: roll, height: 140, background: 'linear-gradient(180deg, transparent, rgba(39,196,146,0.08), transparent)' }} />
        <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 50% 42%, transparent 45%, rgba(0,0,0,0.58) 100%)' }} />
      </div>
    );
  }
  if (kind === 'runway') {
    const drift = (frame * 1.4) % 96;
    return (
      <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', background: '#171110', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', inset: -96, backgroundImage: `repeating-linear-gradient(-45deg, ${accent}12 0 24px, transparent 24px 68px)`, transform: `translateY(${drift.toFixed(1)}px)` }} />
        <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(ellipse at 50% 38%, ${accent}22 0%, rgba(16,12,10,0.86) 76%)` }} />
      </div>
    );
  }
  // crumpled-grid
  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', background: '#F2EDE2', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, backgroundImage: 'linear-gradient(rgba(17,18,20,0.065) 1.5px, transparent 1.5px), linear-gradient(90deg, rgba(17,18,20,0.065) 1.5px, transparent 1.5px)', backgroundSize: '42px 42px' }} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: '34%', height: 6, background: 'linear-gradient(180deg, rgba(17,18,20,0.09), transparent)', transform: 'rotate(-1.2deg)' }} />
      <div style={{ position: 'absolute', left: '52%', top: 0, bottom: 0, width: 6, background: 'linear-gradient(90deg, rgba(17,18,20,0.08), transparent)', transform: 'rotate(0.7deg)' }} />
    </div>
  );
};
