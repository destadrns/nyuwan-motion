import React from 'react';
import {
  AbsoluteFill,
  Easing,
  Img,
  OffthreadVideo,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
} from 'remotion';
import { FONTS, resolveMoodColors, type TalkingHeadTheme } from '../themes';
import type { OverlayBeat, TransitionStyle } from '../types';
import { PixelHeart, PointerCursor } from './MotionPrimitives';
import { DirectionalBlurLayer } from './VisualScenes';

const resolveAsset = (src?: string) => {
  if (!src) return undefined;
  if (src.startsWith('http://') || src.startsWith('https://') || src.startsWith('data:')) return src;
  return staticFile(src.replace(/^\/+/, ''));
};

/**
 * Broadcast-grade masked scene transition wrapper.
 * Eliminates abrupt text dumps by wiping/irising the canvas first before internal beats stagger in.
 */
export const TransitionStage: React.FC<{
  styleType?: TransitionStyle;
  local: number;
  total: number;
  accentColor: string;
  zIndex?: number;
  background: string;
  children: React.ReactNode;
}> = ({ styleType = 'wipe-up', local, total, accentColor, zIndex = 34, background, children }) => {
  const enter = interpolate(local, [0, 14], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const exit =
    local > total - 10
      ? interpolate(local, [total - 10, total], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: Easing.in(Easing.cubic),
        })
      : 0;
  const p = enter * (1 - exit);

  let clipPath: string | undefined;
  let transform = 'none';
  let opacity = 1;
  let blurX = 0;
  let blurY = 0;

  if (styleType === 'wipe-up') {
    const topPct = ((1 - enter) * 100).toFixed(2);
    const botPct = (exit * 100).toFixed(2);
    clipPath = `inset(${topPct}% 0% ${botPct}% 0%)`;
    blurY = (1 - enter) * 10 + exit * 10;
  } else if (styleType === 'wipe-right') {
    const rightPct = ((1 - enter) * 100).toFixed(2);
    const leftPct = (exit * 100).toFixed(2);
    clipPath = `inset(0% ${rightPct}% 0% ${leftPct}%)`;
    blurX = (1 - enter) * 12 + exit * 12;
  } else if (styleType === 'iris-pop') {
    const radius = (p * 128).toFixed(2);
    clipPath = `circle(${radius}% at 50% 48%)`;
  } else if (styleType === 'split-curtain') {
    const edge = ((1 - p) * 50).toFixed(2);
    clipPath = `inset(${edge}% 0% ${edge}% 0%)`;
    blurY = (1 - enter) * 8 + exit * 8;
  } else if (styleType === 'paper-slide') {
    const tx = (1 - enter) * 1080 - exit * 1080;
    transform = `translateX(${tx.toFixed(1)}px)`;
    blurX = (1 - enter) * 14 + exit * 14;
  } else if (styleType === 'whip-zoom') {
    const sc = 1 + (1 - enter) * 0.22 - exit * 0.14;
    transform = `scale(${sc.toFixed(4)})`;
    opacity = Math.min(enter * 1.6, 1 - exit);
    blurY = (1 - enter) * 10 + exit * 10;
  } else {
    opacity = p;
  }

  return (
    <AbsoluteFill
      style={{
        zIndex,
        background,
        clipPath,
        transform,
        opacity,
        overflow: 'hidden',
        boxShadow: styleType === 'paper-slide' ? '-24px 0 60px rgba(0,0,0,0.28)' : undefined,
      }}
    >
      <DirectionalBlurLayer id={`stage-blur-${styleType}-${total}`} blurX={blurX} blurY={blurY}>
        {children}
      </DirectionalBlurLayer>
      {styleType === 'wipe-up' && enter > 0.04 && enter < 0.96 && (
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: `${(1 - enter) * 100}%`,
            height: 6,
            background: accentColor,
            boxShadow: `0 0 24px ${accentColor}`,
            pointerEvents: 'none',
          }}
        />
      )}
    </AbsoluteFill>
  );
};

/**
 * Masked upward typography reveal so copy flows organically after visuals land.
 */
export const MaskedLine: React.FC<{
  local: number;
  delay?: number;
  duration?: number;
  children: React.ReactNode;
}> = ({ local, delay = 8, duration = 12, children }) => {
  const p = interpolate(local - delay, [0, duration], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  return (
    <div style={{ overflow: 'hidden', display: 'inline-block' }}>
      <div
        style={{
          transform: `translateY(${((1 - p) * 108).toFixed(1)}%)`,
          opacity: Math.min(1, p * 1.4),
        }}
      >
        {children}
      </div>
    </div>
  );
};

/**
 * Hand-drawn organic SVG marker annotations (circle, underline, strike) — editorial Vox/Keynote craft.
 */
export const HandDrawnMarker: React.FC<{
  kind: 'circle' | 'underline' | 'strike';
  color: string;
  local: number;
  delay?: number;
  width?: number;
  height?: number;
  strokeWidth?: number;
}> = ({ kind, color, local, delay = 14, width = 260, height = 110, strokeWidth = 7 }) => {
  const draw = interpolate(local - delay, [0, 16], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  if (draw <= 0.01) return null;

  if (kind === 'circle') {
    const len = 820;
    return (
      <svg
        width={width}
        height={height}
        viewBox="0 0 260 140"
        preserveAspectRatio="none"
        style={{
          position: 'absolute',
          left: '-14%',
          right: '-14%',
          top: '-14%',
          bottom: '-14%',
          width: '128%',
          height: '128%',
          overflow: 'visible',
          pointerEvents: 'none',
        }}
      >
        <path
          d="M 18 72 C 12 16, 248 10, 248 68 C 248 124, 200 134, 130 132 C 44 130, 8 108, 16 52 C 24 20, 110 10, 174 16"
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={len}
          strokeDashoffset={len * (1 - draw)}
        />
      </svg>
    );
  }

  if (kind === 'strike') {
    const len = 520;
    return (
      <svg
        width={width}
        height={height}
        viewBox="0 0 420 60"
        preserveAspectRatio="none"
        style={{ position: 'absolute', left: '-3%', top: '50%', width: '106%', height: 56, transform: 'translateY(-50%)', overflow: 'visible', pointerEvents: 'none' }}
      >
        <path
          d="M 6 34 Q 145 20, 275 30 T 414 24"
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth + 2}
          strokeLinecap="round"
          strokeDasharray={len}
          strokeDashoffset={len * (1 - draw)}
        />
      </svg>
    );
  }

  const len = 340;
  return (
    <svg width={width} height={22} viewBox="0 0 260 22" style={{ display: 'block', overflow: 'visible', marginTop: 4 }}>
      <path
        d="M 4 14 Q 95 4, 180 12 T 256 8"
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeDasharray={len}
        strokeDashoffset={len * (1 - draw)}
      />
    </svg>
  );
};

/**
 * Reusable live speaker rounded-square PiP bubble (inspired by green-smooth-bounce).
 */
const SpeakerPipBubble: React.FC<{
  videoSrc?: string;
  startFrame: number;
  accent: string;
  local: number;
  fps: number;
  size?: number;
}> = ({ videoSrc, startFrame, accent, local, fps, size = 216 }) => {
  const pop = spring({ frame: Math.max(0, local - 4), fps, config: { damping: 12, stiffness: 190, mass: 0.7 } });
  const resolved = resolveAsset(videoSrc);
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: 42,
        overflow: 'hidden',
        border: `6px solid ${accent}`,
        background: '#111827',
        boxShadow: '0 22px 48px rgba(15, 23, 42, 0.24)',
        transform: `scale(${(0.76 + pop * 0.24).toFixed(4)})`,
        opacity: Math.min(1, pop * 1.5),
        flexShrink: 0,
      }}
    >
      {resolved ? (
        <OffthreadVideo
          src={resolved}
          startFrom={startFrame}
          muted
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition: '50% 18%',
            transform: 'scale(1.42)',
            transformOrigin: '48% 18%',
          }}
        />
      ) : (
        <div style={{ width: '100%', height: '100%', background: '#1E293B' }} />
      )}
    </div>
  );
};

/**
 * 1. BORDERLESS L-SHAPED KINETIC POINTER CALLOUT (`kinetic-callout`)
 * Anchors neatly in open negative space beside speaker — ZERO card box, ZERO head-slicing artifacts.
 */
export const KineticCalloutScene: React.FC<{
  beat: OverlayBeat;
  theme: TalkingHeadTheme;
  local: number;
  total: number;
  fps: number;
}> = ({ beat, theme, local, total, fps }) => {
  const mood = resolveMoodColors(theme, beat.mood);
  const drawLine = interpolate(local, [0, 12], [0, 1], { extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  const exit = local > total - 9 ? interpolate(local, [total - 9, total], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) : 0;
  const dotPop = spring({ frame: local, fps, config: { damping: 12, stiffness: 260 } });
  const pulse = 1 + Math.sin(local / 5) * 0.22;

  const ax = beat.anchorX ?? 455;
  const ay = beat.anchorY ?? 365;
  const tx = beat.targetX ?? 560;
  const ty = beat.targetY ?? 265;
  const goingRight = tx >= ax;
  const lineEndX = goingRight ? Math.min(915, tx + 320) : Math.max(60, tx - 320);
  const pathD = `M ${ax} ${ay} L ${tx} ${ty} L ${lineEndX} ${ty}`;
  const pathLen = 620;

  return (
    <AbsoluteFill style={{ pointerEvents: 'none', zIndex: 25, opacity: 1 - exit }}>
      <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }}>
        {/* Pulsing anchor dot in clean space beside speaker */}
        <circle cx={ax} cy={ay} r={18 * pulse * dotPop} fill={mood.accent} opacity={0.28} />
        <circle cx={ax} cy={ay} r={8 * dotPop} fill="#FFFFFF" stroke={mood.accent} strokeWidth={4} />
        {/* Animated crisp L-leader line */}
        <path
          d={pathD}
          fill="none"
          stroke={mood.accent}
          strokeWidth={4}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={pathLen}
          strokeDashoffset={pathLen * (1 - drawLine)}
          style={{ filter: 'drop-shadow(0 3px 10px rgba(0,0,0,0.65))' }}
        />
      </svg>

      {/* Borderless Kinetic Editorial Label */}
      <div
        style={{
          position: 'absolute',
          left: goingRight ? Math.min(555, tx + 6) : Math.max(60, tx - 340),
          top: ty + 14,
          width: 350,
          textAlign: goingRight ? 'left' : 'right',
        }}
      >
        {beat.tag && (
          <MaskedLine local={local} delay={4} duration={10}>
            <div
              style={{
                fontFamily: FONTS.mono,
                fontSize: 20,
                fontWeight: 800,
                letterSpacing: '0.14em',
                color: mood.accent,
                textShadow: '0 3px 14px rgba(0,0,0,0.92)',
                marginBottom: 4,
              }}
            >
              {beat.tag}
            </div>
          </MaskedLine>
        )}

        <div style={{ display: 'inline-flex', flexDirection: 'column', alignItems: goingRight ? 'flex-start' : 'flex-end' }}>
          <div style={{ position: 'relative', display: 'inline-block' }}>
            <MaskedLine local={local} delay={7} duration={11}>
              <div
                style={{
                  fontFamily: FONTS.display,
                  fontSize: beat.strikeText && !beat.highlightPhrase && (beat.title?.length ?? 0) > 10 ? 64 : 82,
                  lineHeight: 0.92,
                  letterSpacing: '0.02em',
                  color: '#FFFFFF',
                  textShadow: '0 8px 28px rgba(0,0,0,0.92)',
                  textTransform: 'uppercase',
                  whiteSpace: beat.strikeText && !beat.highlightPhrase ? 'nowrap' : undefined,
                }}
              >
                {beat.title}
              </div>
            </MaskedLine>
            {beat.strikeText && !beat.highlightPhrase && (
              <HandDrawnMarker kind="strike" color="#EF4444" local={local} delay={16} width={340} strokeWidth={9} />
            )}
          </div>
          {beat.highlightPhrase && (
            <div style={{ position: 'relative', display: 'inline-block', marginTop: 2 }}>
              <MaskedLine local={local} delay={9} duration={11}>
                <div
                  style={{
                    fontFamily: FONTS.display,
                    fontSize: beat.highlightPhrase.length > 10 ? 66 : 84,
                    lineHeight: 0.92,
                    letterSpacing: '0.02em',
                    color: '#FFFFFF',
                    textShadow: '0 8px 28px rgba(0,0,0,0.92)',
                    textTransform: 'uppercase',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {beat.highlightPhrase}
                </div>
              </MaskedLine>
              {beat.strikeText && (
                <HandDrawnMarker kind="strike" color="#EF4444" local={local} delay={16} width={240} strokeWidth={9} />
              )}
            </div>
          )}
        </div>

        {!beat.strikeText && (
          <div style={{ display: 'flex', justifyContent: goingRight ? 'flex-start' : 'flex-end' }}>
            <HandDrawnMarker kind="underline" color={mood.accent} local={local} delay={13} width={220} strokeWidth={6} />
          </div>
        )}

        {beat.subtitle && (
          <MaskedLine local={local} delay={11} duration={10}>
            <div
              style={{
                fontFamily: FONTS.sans,
                fontSize: 25,
                fontWeight: 700,
                color: '#F1F5F9',
                textShadow: '0 3px 16px rgba(0,0,0,0.95)',
                marginTop: 8,
              }}
            >
              {beat.subtitle}
            </div>
          </MaskedLine>
        )}
      </div>
    </AbsoluteFill>
  );
};

/**
 * 2. FLOATING REAL 3D CUTOUT PROP (`prop-float`)
 * Transparent PNG cutout floating directly in 3D space over live video — ZERO card box!
 * Supports `snapProp: true` to physically snap horizontal objects (e.g. cigarette-3d.png) in mid-air!
 */
export const FloatingPropScene: React.FC<{
  beat: OverlayBeat;
  theme: TalkingHeadTheme;
  local: number;
  total: number;
  fps: number;
}> = ({ beat, theme, local, total, fps }) => {
  const mood = resolveMoodColors(theme, beat.mood);
  const pop = spring({ frame: local, fps, config: { damping: 12, stiffness: 200, mass: 0.72 } });
  const exit = local > total - 9 ? interpolate(local, [total - 9, total], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) : 0;
  const bobY = Math.sin(local / 11) * 9;
  const propUrl = resolveAsset(beat.propSrc);

  // Snapping horizontal prop mode (e.g. real 3D cigarette snapping cleanly in mid-air above captions)
  if (beat.snapProp && propUrl) {
    const snap = spring({ frame: Math.max(0, local - 14), fps, config: { damping: 10, stiffness: 240, mass: 0.65 } });
    const leftRot = -snap * 22;
    const rightRot = snap * 24;
    const sep = snap * 30;
    const stampPop = spring({ frame: Math.max(0, local - 18), fps, config: { damping: 11, stiffness: 240 } });

    return (
      <div
        style={{
          position: 'absolute',
          left: 64,
          right: 136,
          top: 790,
          height: 360,
          zIndex: 27,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          opacity: Math.min(pop * 1.6, 1 - exit),
          transform: `translateY(${(1 - pop) * 70 + exit * -50}px)`,
          pointerEvents: 'none',
        }}
      >
        {/* Soft natural depth halo behind prop (no card border) */}
        <div
          style={{
            position: 'absolute',
            width: 680,
            height: 220,
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(6,10,16,0.68) 0%, transparent 72%)',
            filter: 'blur(10px)',
          }}
        />

        {/* Snapping 3D Cigarette PNG cut seamlessly into left & right halves */}
        <div style={{ position: 'relative', width: 660, height: 84, marginBottom: 68 }}>
          <Img
            src={propUrl}
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'contain',
              clipPath: 'inset(0 50% 0 0)',
              transformOrigin: '50% 50%',
              transform: `translateX(${-sep}px) rotate(${leftRot}deg)`,
              filter: 'drop-shadow(0 18px 26px rgba(0,0,0,0.75))',
            }}
          />
          <Img
            src={propUrl}
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'contain',
              clipPath: 'inset(0 0 0 50%)',
              transformOrigin: '50% 50%',
              transform: `translateX(${sep}px) rotate(${rightRot}deg)`,
              filter: 'drop-shadow(0 18px 26px rgba(0,0,0,0.75))',
            }}
          />
          {/* Impact sparks right at snap fracture */}
          {snap > 0.12 && snap < 0.96 && (
            <svg width="660" height="160" viewBox="0 0 660 160" style={{ position: 'absolute', left: 0, top: -38, overflow: 'visible' }}>
              <g stroke="#FBBF24" strokeWidth="5" strokeLinecap="round">
                <line x1="330" y1="36" x2="312" y2="6" />
                <line x1="336" y1="36" x2="358" y2="8" />
                <line x1="330" y1="124" x2="314" y2="152" />
                <line x1="338" y1="122" x2="362" y2="148" />
              </g>
            </svg>
          )}
        </div>

        {/* Borderless Kinetic Stamp below broken prop */}
        <div
          style={{
            transform: `scale(${0.75 + stampPop * 0.25}) rotate(-2deg)`,
            opacity: Math.min(1, stampPop * 1.5),
            textAlign: 'center',
          }}
        >
          <span
            style={{
              display: 'inline-block',
              padding: '8px 26px',
              borderRadius: 999,
              background: '#10B981',
              color: '#052E16',
              fontFamily: FONTS.display,
              fontSize: 54,
              letterSpacing: '0.04em',
              boxShadow: '0 14px 36px rgba(16, 185, 129, 0.45)',
            }}
          >
            {beat.title ?? 'STOP TOTAL'}
          </span>
        </div>
      </div>
    );
  }

  // Standard floating transparent 3D object + minimal floating label (no box!)
  const isRight = beat.position !== 'top-left' && beat.position !== 'mid-left';
  const topPos = beat.position?.startsWith('top') ? 210 : 540;
  return (
    <div
      style={{
        position: 'absolute',
        left: isRight ? undefined : 56,
        right: isRight ? 92 : undefined,
        top: topPos,
        width: 330,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        zIndex: 25,
        opacity: Math.min(pop * 1.5, 1 - exit),
        transform: `translateY(${((1 - pop) * 48 + bobY - exit * 40).toFixed(1)}px) scale(${(0.84 + pop * 0.16).toFixed(3)}) rotate(${beat.tilt ?? (isRight ? 4 : -4)}deg)`,
        pointerEvents: 'none',
      }}
    >
      {propUrl && (
        <Img
          src={propUrl}
          style={{
            width: 225,
            height: 225,
            objectFit: 'contain',
            filter: 'drop-shadow(0 22px 32px rgba(0,0,0,0.68))',
          }}
        />
      )}
      {beat.title && (
        <div style={{ marginTop: 6, textAlign: 'center' }}>
          <div
            style={{
              fontFamily: FONTS.display,
              fontSize: 44,
              lineHeight: 0.96,
              color: '#FFFFFF',
              textShadow: '0 6px 22px rgba(0,0,0,0.95)',
              textTransform: 'uppercase',
            }}
          >
            {beat.title}
          </div>
          <HandDrawnMarker kind="underline" color={mood.accent} local={local} delay={10} width={190} strokeWidth={5} />
        </div>
      )}
    </div>
  );
};

/**
 * 3. BORDERLESS EDGE-TO-EDGE ECG RIBBON (`ecg-ribbon`)
 * Zero card border! Translucent atmospheric trace floating cleanly at y: 920..1180 above captions.
 */
export const BorderlessEcgRibbon: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
}> = ({ beat, local, total }) => {
  const enter = interpolate(local, [0, 12], [0, 1], { extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  const exit = local > total - 9 ? interpolate(local, [total - 9, total], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) : 0;

  const flatAt = Math.round(total * (beat.flatlineAtFrac ?? 0.5));
  const isFlat = local >= flatAt;
  const peakBpm = beat.peakBpm ?? 220;
  const currentBpm = isFlat
    ? 0
    : Math.round(interpolate(local, [0, flatAt], [136, peakBpm], { extrapolateRight: 'clamp' }));

  const points: string[] = [];
  const samples = 130;
  for (let i = 0; i <= samples; i++) {
    const x = (i / samples) * 1080;
    const t = i / samples;
    let y = 100;
    if (isFlat) {
      const flatBlend = interpolate(local - flatAt, [0, 10], [1, 0], { extrapolateRight: 'clamp' });
      y = 100 + Math.sin(t * 28 + local * 0.4) * 5 * flatBlend;
    } else {
      const phase = ((t * 4.8 - local * 0.065) % 1 + 1) % 1;
      if (phase > 0.14 && phase < 0.2) y = 84;
      else if (phase >= 0.28 && phase < 0.32) y = 116;
      else if (phase >= 0.32 && phase < 0.36) y = 18;
      else if (phase >= 0.36 && phase < 0.41) y = 148;
      else if (phase >= 0.46 && phase < 0.56) y = 76;
    }
    points.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }

  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        top: 845,
        height: 255,
        zIndex: 25,
        opacity: Math.min(enter * 1.4, 1 - exit),
        background: 'linear-gradient(180deg, transparent 0%, rgba(17,18,20,0.58) 22%, rgba(17,18,20,0.66) 78%, transparent 100%)',
        pointerEvents: 'none',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', padding: '14px 160px 0 88px' }}>
        <span style={{ fontFamily: FONTS.mono, fontSize: 19, fontWeight: 800, letterSpacing: '0.14em', color: isFlat ? '#FCA5A5' : '#E63946', textShadow: '0 2px 12px rgba(0,0,0,0.9)' }}>
          {isFlat ? 'SIGNAL LOST · BLACKOUT' : (beat.tag ?? 'LIVE HEART RATE')}
        </span>
        <span style={{ fontFamily: FONTS.display, fontSize: 82, lineHeight: 0.9, color: isFlat ? '#E63946' : '#F3EFE6', fontVariantNumeric: 'tabular-nums', textShadow: '0 4px 20px rgba(0,0,0,0.9)' }}>
          {isFlat ? '---' : `${currentBpm}`}
          <span style={{ fontSize: 28, fontFamily: FONTS.mono, color: '#E63946', marginLeft: 8 }}>BPM</span>
        </span>
      </div>

      <svg width="1080" height="160" viewBox="0 0 1080 160" style={{ display: 'block', marginTop: -6 }}>
        <polyline
          fill="none"
          stroke="#E63946"
          strokeWidth={5}
          strokeLinejoin="round"
          strokeLinecap="round"
          points={points.join(' ')}
          style={{ filter: 'drop-shadow(0 0 10px rgba(230,57,70,0.85))' }}
        />
      </svg>
    </div>
  );
};

/**
 * 4. BORDERLESS FLOATING PIXEL STAMINA HUD (`pixel-stamina`)
 * Inspired by `hibit-twilight-pixel` — crisp floating pixel hearts in open corner, ZERO box!
 */
export const PixelStaminaHud: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
}> = ({ beat, local, total }) => {
  const enter = interpolate(local, [0, 8], [0, 1], { extrapolateRight: 'clamp' });
  const exit = local > total - 8 ? interpolate(local, [total - 8, total], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) : 0;
  const totalH = beat.heartsTotal ?? 3;
  const targetH = beat.heartsRemaining ?? 1;
  const dropFrame = Math.round(total * 0.42);
  const currentH = local >= dropFrame ? targetH : Math.min(totalH, targetH + 1);
  const shakeX = local >= dropFrame && local < dropFrame + 10 ? Math.sin(local * 4) * 8 : 0;

  return (
    <div
      style={{
        position: 'absolute',
        left: 64,
        top: 215,
        zIndex: 26,
        opacity: Math.min(enter * 1.5, 1 - exit),
        transform: `translate(${shakeX}px, ${(1 - enter) * -22}px)`,
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          fontFamily: FONTS.pixel,
          fontSize: 16,
          color: currentH <= 1 ? '#FB7185' : '#FBBF24',
          textShadow: '3px 3px 0px #000000',
          marginBottom: 10,
        }}
      >
        {beat.title ?? 'STAMINA'} {currentH}/{totalH}
      </div>
      <div style={{ display: 'flex', gap: 10, filter: 'drop-shadow(4px 4px 0px rgba(0,0,0,0.85))' }}>
        {Array.from({ length: totalH }).map((_, i) => (
          <PixelHeart key={i} filled={i < currentH} size={42} />
        ))}
      </div>
    </div>
  );
};

/**
 * 5. BRIGHT APPLE KEYNOTE / EDITORIAL PROP STAGE (`keynote-prop-stage`)
 * Zero card boxes! Pure bright white/paper open canvas with real 3D transparent cutouts,
 * optional live speaker PiP, hand-drawn marker annotations, and smooth TransitionStage wipes.
 */
export const KeynotePropStage: React.FC<{
  beat: OverlayBeat;
  theme: TalkingHeadTheme;
  videoSrc?: string;
  startFrame: number;
  local: number;
  total: number;
  fps: number;
}> = ({ beat, theme, videoSrc, startFrame, local, total, fps }) => {
  const mood = resolveMoodColors(theme, beat.mood);
  const propUrl = resolveAsset(beat.propSrc);
  const isPaper = beat.surface === 'paper';
  const bg =
    beat.surface === 'emerald'
      ? 'linear-gradient(165deg, #F0FDF4 0%, #DCFCE7 100%)'
      : isPaper
        ? '#F4EFE6'
        : '#FAF9F6';
  const ink = '#121316';
  const accent = beat.mood === 'danger' ? '#E11D48' : beat.mood === 'victory' ? '#059669' : '#EA580C';

  // MODE A: Warm Paper Editorial Quote + Floating 3D Tea Cup Cutout
  if (beat.visual === 'no-smoke' || beat.highlightPhrase) {
    const markSweep = interpolate(local, [12, 34], [0, 100], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.cubic),
    });
    const cupPop = spring({ frame: Math.max(0, local - 6), fps, config: { damping: 13, stiffness: 180 } });

    return (
      <TransitionStage styleType={beat.transition ?? 'paper-slide'} local={local} total={total} accentColor={accent} background={bg}>
        {/* Subtle editorial notebook paper margin line */}
        <div style={{ position: 'absolute', left: 52, top: 0, bottom: 0, width: 2, background: 'rgba(217,56,30,0.16)' }} />
        <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'center', padding: '180px 128px 240px 84px', gap: 26 }}>
          {propUrl && (
            <div style={{ position: 'relative', alignSelf: 'flex-end', marginBottom: -10, transform: `scale(${0.7 + cupPop * 0.3}) translateY(${Math.sin(local / 12) * 6}px)`, opacity: cupPop }}>
              {/* Animated delicate steam wisps above real 3D tea cup */}
              <svg width="240" height="72" viewBox="0 0 240 72" style={{ display: 'block', marginBottom: -14 }}>
                <path d={`M 92 64 Q ${82 + Math.sin(local / 7) * 12} 36, 98 8`} fill="none" stroke="#B45309" strokeOpacity="0.45" strokeWidth="4" strokeLinecap="round" />
                <path d={`M 132 68 Q ${144 + Math.cos(local / 6) * 12} 36, 126 12`} fill="none" stroke="#D97706" strokeOpacity="0.38" strokeWidth="3.5" strokeLinecap="round" />
              </svg>
              <Img src={propUrl} style={{ width: 230, height: 180, objectFit: 'contain', filter: 'drop-shadow(0 20px 28px rgba(45,25,10,0.22))' }} />
            </div>
          )}

          <MaskedLine local={local} delay={5}>
            <div style={{ fontFamily: FONTS.mono, fontSize: 20, fontWeight: 800, letterSpacing: '0.16em', color: '#D9381E' }}>
              {beat.tag ?? 'KESAKSIAN LANGSUNG'}
            </div>
          </MaskedLine>

          <div style={{ fontFamily: FONTS.serif, fontStyle: 'italic', fontSize: 58, lineHeight: 1.24, color: ink }}>
            <MaskedLine local={local} delay={8}>
              <span>“{beat.title}</span>
            </MaskedLine>{' '}
            {beat.highlightPhrase && (
              <span style={{ position: 'relative', display: 'inline-block', padding: '0 10px' }}>
                <span
                  style={{
                    position: 'absolute',
                    left: 0,
                    bottom: 6,
                    height: '46%',
                    width: `${markSweep}%`,
                    background: '#FACC15',
                    zIndex: -1,
                    borderRadius: 6,
                  }}
                />
                <span style={{ fontWeight: 700 }}>{beat.highlightPhrase}”</span>
              </span>
            )}
          </div>

          {beat.subtitle && (
            <MaskedLine local={local} delay={14}>
              <div style={{ fontFamily: FONTS.sans, fontSize: 28, fontWeight: 600, color: '#57534E', lineHeight: 1.4 }}>
                {beat.subtitle}
              </div>
            </MaskedLine>
          )}

          {beat.author && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 4 }}>
              <div style={{ width: 34, height: 3, background: '#D9381E', borderRadius: 2 }} />
              <span style={{ fontFamily: FONTS.mono, fontSize: 21, fontWeight: 700, color: '#D9381E' }}>{beat.author}</span>
            </div>
          )}
        </div>
      </TransitionStage>
    );
  }

  // MODE B: Bright White Keynote Cycling Route + Real 3D Road Bike Gliding Along Path (`KM 280`)
  if (beat.visual === 'route') {
    const roll = interpolate(local, [8, Math.min(48, total * 0.62)], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.cubic),
    });
    const numVal = Math.round(interpolate(roll, [0, 1], [beat.fromNum ?? 0, beat.toNum ?? 280]));
    const bikeX = interpolate(roll, [0, 1], [-80, 385]);
    const bikeY = interpolate(roll, [0, 0.6, 1], [68, 2, -62]);
    const bikeTilt = interpolate(roll, [0, 0.8, 1], [-10, -14, -8]);

    return (
      <TransitionStage styleType={beat.transition ?? 'iris-pop'} local={local} total={total} accentColor={accent} background={bg}>
        {/* Clean subtle architectural dot pattern */}
        <AbsoluteFill
          style={{
            backgroundImage: 'radial-gradient(rgba(18,19,22,0.12) 1.5px, transparent 1.5px)',
            backgroundSize: '34px 34px',
            pointerEvents: 'none',
          }}
        />
        <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'center', padding: '180px 110px 240px 76px', gap: 14 }}>
          <MaskedLine local={local} delay={5}>
            <div style={{ fontFamily: FONTS.mono, fontSize: 21, fontWeight: 800, letterSpacing: '0.16em', color: accent }}>
              {beat.tag ?? 'TITIK BALIK'}
            </div>
          </MaskedLine>

          {/* Animated Route Line + Real 3D Road Bike Cutout */}
          <div style={{ position: 'relative', height: 340, width: '100%', margin: '10px 0 6px' }}>
            <svg width="880" height="300" viewBox="0 0 880 300" style={{ position: 'absolute', left: 0, bottom: 0, overflow: 'visible' }}>
              <path d="M 10 260 C 210 250, 380 180, 560 138 C 680 110, 770 96, 840 72" fill="none" stroke="rgba(18,19,22,0.12)" strokeWidth="10" strokeLinecap="round" strokeDasharray="16 14" />
              <path
                d="M 10 260 C 210 250, 380 180, 560 138 C 680 110, 770 96, 840 72"
                fill="none"
                stroke={accent}
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray="960"
                strokeDashoffset={960 * (1 - roll)}
              />
              {roll > 0.85 && <circle cx="840" cy="72" r={16 + Math.sin(local / 4) * 5} fill={accent} />}
            </svg>

            {propUrl && (
              <Img
                src={propUrl}
                style={{
                  position: 'absolute',
                  left: bikeX,
                  top: 14 + bikeY,
                  width: 390,
                  height: 225,
                  objectFit: 'contain',
                  transform: `rotate(${bikeTilt.toFixed(1)}deg)`,
                  filter: 'drop-shadow(0 24px 26px rgba(15,23,42,0.22))',
                }}
              />
            )}
          </div>

          {/* Giant Editorial Odometer Number */}
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 18 }}>
            <div style={{ position: 'relative', display: 'inline-block', padding: '0 14px' }}>
              <span style={{ fontFamily: FONTS.display, fontSize: 210, lineHeight: 0.86, color: ink, letterSpacing: '-0.02em' }}>
                {numVal}
              </span>
              <HandDrawnMarker kind="circle" color={accent} local={local} delay={36} width={360} height={190} strokeWidth={8} />
            </div>
            <span style={{ fontFamily: FONTS.display, fontSize: 88, color: accent }}>{beat.unit ?? 'KM'}</span>
          </div>

          <MaskedLine local={local} delay={16}>
            <div style={{ fontFamily: FONTS.display, fontSize: 68, lineHeight: 0.96, color: accent, textTransform: 'uppercase', marginTop: 10 }}>
              {beat.title}
            </div>
          </MaskedLine>

          {beat.subtitle && (
            <MaskedLine local={local} delay={22}>
              <div style={{ fontFamily: FONTS.sans, fontSize: 29, fontWeight: 600, color: '#475569', lineHeight: 1.38 }}>
                {beat.subtitle}
              </div>
            </MaskedLine>
          )}
        </div>
      </TransitionStage>
    );
  }

  // MODE C: Pure White Keynote Gauge + Live Rounded-Square Speaker PiP (`VO2max 41`)
  const roll = interpolate(local, [10, Math.min(54, total * 0.6)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const numVal = Math.round(interpolate(roll, [0, 1], [beat.fromNum ?? 62, beat.toNum ?? 41]));
  const gaugeArc = interpolate(roll, [0, 1], [0.78, 0.31]);
  const gaugeColor = roll > 0.5 ? '#E11D48' : '#10B981';

  return (
    <TransitionStage styleType={beat.transition ?? 'wipe-up'} local={local} total={total} accentColor={accent} background={bg}>
      <div style={{ display: 'flex', flexDirection: 'column', height: '100%', alignItems: 'center', justifyContent: 'center', padding: '170px 96px 220px 76px', gap: 24, textAlign: 'center' }}>
        {beat.showPip && <SpeakerPipBubble videoSrc={videoSrc} startFrame={startFrame} accent={gaugeColor} local={local} fps={fps} />}

        <MaskedLine local={local} delay={6}>
          <div style={{ fontFamily: FONTS.mono, fontSize: 21, fontWeight: 800, letterSpacing: '0.16em', color: '#64748B' }}>
            {beat.tag ?? 'HASIL TES LAB'}
          </div>
        </MaskedLine>

        {/* Open-Canvas Semicircular Oxygen Gauge (Zero Card Border!) */}
        <div style={{ position: 'relative', width: 640, height: 340, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
          <svg width="640" height="340" viewBox="0 0 640 340" style={{ position: 'absolute', inset: 0 }}>
            <path d="M 60 300 A 260 260 0 0 1 580 300" fill="none" stroke="#E2E8F0" strokeWidth="36" strokeLinecap="round" />
            <path
              d="M 60 300 A 260 260 0 0 1 580 300"
              fill="none"
              stroke={gaugeColor}
              strokeWidth="36"
              strokeLinecap="round"
              strokeDasharray="816"
              strokeDashoffset={816 * (1 - gaugeArc)}
            />
          </svg>
          <div style={{ position: 'relative', padding: '6px 26px', marginBottom: 14 }}>
            <div style={{ fontFamily: FONTS.display, fontSize: 196, lineHeight: 0.85, color: ink }}>{numVal}</div>
            <HandDrawnMarker kind="circle" color="#E11D48" local={local} delay={42} width={240} height={160} strokeWidth={8} />
          </div>
        </div>

        <MaskedLine local={local} delay={12}>
          <div style={{ fontFamily: FONTS.mono, fontSize: 26, fontWeight: 900, letterSpacing: '0.14em', color: gaugeColor }}>
            {beat.unit ?? 'VO2MAX'} · ZONA KRITIS
          </div>
        </MaskedLine>

        <MaskedLine local={local} delay={18}>
          <div style={{ fontFamily: FONTS.display, fontSize: 78, lineHeight: 0.94, color: ink, textTransform: 'uppercase' }}>
            {beat.title}
          </div>
        </MaskedLine>

        {beat.subtitle && (
          <MaskedLine local={local} delay={24}>
            <div style={{ fontFamily: FONTS.sans, fontSize: 29, fontWeight: 600, color: '#475569', maxWidth: 740, lineHeight: 1.38 }}>
              {beat.subtitle}
            </div>
          </MaskedLine>
        )}
      </div>
    </TransitionStage>
  );
};

/**
 * 6. INTERACTIVE CURSOR VERDICT + REAL 3D LUNGS CUTOUT (`cursor-verdict`)
 * Inspired by `orange-juicy` interactive cursor strike + toggle, paired with real transparent 3D `lungs-3d.png`!
 */
export const CursorVerdictStage: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
  fps: number;
}> = ({ beat, local, total, fps }) => {
  const propUrl = resolveAsset(beat.propSrc);
  const strikeFrame = Math.round(total * 0.34);
  const flipFrame = Math.round(total * 0.56);
  const scanY = interpolate(local, [4, strikeFrame], [12, 92], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const isFlipped = local >= flipFrame;
  const lungsPop = spring({ frame: Math.max(0, local - 4), fps, config: { damping: 14, stiffness: 170 } });

  // Animated Apple-style cursor moving smoothly from Myth -> Reality toggle
  const cursorX = interpolate(local, [strikeFrame - 10, strikeFrame + 4, flipFrame - 8, flipFrame + 4], [760, 480, 620, 740], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const cursorY = interpolate(local, [strikeFrame - 10, strikeFrame + 4, flipFrame - 8, flipFrame + 4], [1080, 1115, 1160, 1295], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const clicking =
    (local >= strikeFrame - 2 && local <= strikeFrame + 5) ||
    (local >= flipFrame - 2 && local <= flipFrame + 5);

  return (
    <TransitionStage
      styleType={beat.transition ?? 'split-curtain'}
      local={local}
      total={total}
      accentColor="#E11D48"
      background="linear-gradient(180deg, #F8FAFC 0%, #F1F5F9 100%)"
    >
      <div style={{ display: 'flex', flexDirection: 'column', height: '100%', padding: '185px 104px 220px 76px', justifyContent: 'center', gap: 28 }}>
        <MaskedLine local={local} delay={4}>
          <div style={{ fontFamily: FONTS.mono, fontSize: 20, fontWeight: 800, letterSpacing: '0.16em', color: isFlipped ? '#E11D48' : '#0284C7' }}>
            {isFlipped ? 'HASIL SPIROMETRI · TERUNGKAP' : (beat.tag ?? 'PEMERIKSAAN MEDIS')}
          </div>
        </MaskedLine>

        {/* Real Transparent 3D Lungs Cutout Floating Openly on Clean Stage (NO CARD BOX!) */}
        <div style={{ position: 'relative', height: 500, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {propUrl && (
            <Img
              src={propUrl}
              style={{
                width: 470,
                height: 470,
                objectFit: 'contain',
                transform: `scale(${(0.84 + lungsPop * 0.16 + (isFlipped ? Math.sin(local / 4) * 0.025 : 0)).toFixed(4)})`,
                filter: isFlipped
                  ? 'drop-shadow(0 26px 40px rgba(225,29,72,0.34)) saturate(1.25)'
                  : 'drop-shadow(0 24px 36px rgba(15,23,42,0.22))',
              }}
            />
          )}
          {/* Laser scan beam sweeping across 3D lungs during X-ray phase */}
          {!isFlipped && (
            <div
              style={{
                position: 'absolute',
                left: 110,
                right: 110,
                top: `${scanY}%`,
                height: 5,
                background: 'linear-gradient(90deg, transparent, #0284C7, transparent)',
                boxShadow: '0 0 24px rgba(2,132,199,0.75)',
              }}
            />
          )}
        </div>

        {/* Open-Canvas Interactive Checklist (No heavy dark cards — crisp minimalist horizontal rows) */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '18px 0', borderBottom: '2px solid rgba(15,23,42,0.12)' }}>
            <div style={{ position: 'relative', display: 'inline-block' }}>
              <span style={{ fontFamily: FONTS.sans, fontSize: 40, fontWeight: 800, color: local >= strikeFrame ? '#94A3B8' : '#0F172A' }}>
                {beat.leftTitle ?? 'Rontgen Bersih = Aman'}
              </span>
              {local >= strikeFrame && (
                <HandDrawnMarker kind="strike" color="#E11D48" local={local} delay={strikeFrame} width={520} strokeWidth={8} />
              )}
            </div>
            <span style={{ fontFamily: FONTS.mono, fontSize: 20, fontWeight: 900, color: local >= strikeFrame ? '#E11D48' : '#0284C7' }}>
              {local >= strikeFrame ? 'MITOS' : 'X-RAY'}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '18px 0' }}>
            <div>
              <div style={{ fontFamily: FONTS.display, fontSize: 66, lineHeight: 0.94, color: isFlipped ? '#E11D48' : '#94A3B8', textTransform: 'uppercase' }}>
                {beat.rightTitle ?? 'BRONKITIS KRONIS'}
              </div>
              {beat.rightDetail && isFlipped && (
                <MaskedLine local={local} delay={flipFrame}>
                  <div style={{ fontFamily: FONTS.sans, fontSize: 25, fontWeight: 600, color: '#334155', marginTop: 6 }}>
                    {beat.rightDetail}
                  </div>
                </MaskedLine>
              )}
            </div>
            {/* Clean iOS Toggle Switch */}
            <div
              style={{
                width: 96,
                height: 52,
                borderRadius: 999,
                background: isFlipped ? '#E11D48' : '#CBD5E1',
                padding: 6,
                display: 'flex',
                justifyContent: isFlipped ? 'flex-end' : 'flex-start',
                flexShrink: 0,
              }}
            >
              <div style={{ width: 40, height: 40, borderRadius: '50%', background: '#FFFFFF', boxShadow: '0 4px 10px rgba(0,0,0,0.22)' }} />
            </div>
          </div>
        </div>
      </div>

      {/* Live Animated Pointer Cursor */}
      <PointerCursor x={cursorX} y={cursorY} clicking={clicking} />
    </TransitionStage>
  );
};

/**
 * 7. BRIGHT BOUNCY VICTORY STAGE + LIVE SPEAKER PIP + REAL 3D STOPWATCH (`victory-pip-stage`)
 * Inspired by `green-smooth-bounce` — crisp bright emerald/white energy, ZERO dark card boxes!
 */
export const VictoryPipStage: React.FC<{
  beat: OverlayBeat;
  videoSrc?: string;
  startFrame: number;
  local: number;
  total: number;
  fps: number;
}> = ({ beat, videoSrc, startFrame, local, total, fps }) => {
  const propUrl = resolveAsset(beat.propSrc);
  const watchPop = spring({ frame: Math.max(0, local - 6), fps, config: { damping: 11, stiffness: 190, mass: 0.7 } });
  const badgePop = spring({ frame: Math.max(0, local - 24), fps, config: { damping: 10, stiffness: 220 } });
  const ringSweep = interpolate(local, [10, Math.min(54, total * 0.52)], [0, 0.94], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const totalSecTarget = 113; // 1:53
  const shown = Math.round(interpolate(ringSweep, [0, 0.94], [60, totalSecTarget]));
  const mm = Math.floor(shown / 60);
  const ss = String(shown % 60).padStart(2, '0');

  return (
    <TransitionStage
      styleType={beat.transition ?? 'iris-pop'}
      local={local}
      total={total}
      accentColor="#10B981"
      background="radial-gradient(circle at 50% 35%, #FFFFFF 0%, #ECFDF5 58%, #D1FAE5 100%)"
    >
      <div style={{ display: 'flex', flexDirection: 'column', height: '100%', alignItems: 'center', justifyContent: 'center', padding: '165px 96px 210px 76px', gap: 20, textAlign: 'center' }}>
        {/* Live Rounded-Square Speaker PiP Avatar (green-smooth-bounce signature!) */}
        <SpeakerPipBubble videoSrc={videoSrc} startFrame={startFrame} accent="#10B981" local={local} fps={fps} size={220} />

        <MaskedLine local={local} delay={6}>
          <div style={{ fontFamily: FONTS.mono, fontSize: 21, fontWeight: 900, letterSpacing: '0.16em', color: '#047857' }}>
            {beat.tag ?? '6 BULAN BERHENTI MEROKOK'}
          </div>
        </MaskedLine>

        {/* Real 3D Titanium-Emerald Stopwatch Cutout + Animated Radial Victory Halo */}
        <div style={{ position: 'relative', width: 410, height: 390, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <svg width="390" height="390" viewBox="0 0 390 390" style={{ position: 'absolute', transform: 'rotate(-90deg)' }}>
            <circle cx="195" cy="195" r="172" fill="none" stroke="rgba(16,185,129,0.16)" strokeWidth="14" />
            <circle
              cx="195"
              cy="195"
              r="172"
              fill="none"
              stroke="#10B981"
              strokeWidth="16"
              strokeLinecap="round"
              strokeDasharray="1080"
              strokeDashoffset={1080 * (1 - ringSweep)}
            />
          </svg>
          {propUrl && (
            <Img
              src={propUrl}
              style={{
                width: 280,
                height: 315,
                objectFit: 'contain',
                transform: `scale(${(0.7 + watchPop * 0.3).toFixed(3)}) rotate(${((1 - watchPop) * -18 + Math.sin(local / 14) * 2.5).toFixed(1)}deg)`,
                filter: 'drop-shadow(0 24px 30px rgba(4,120,87,0.28))',
              }}
            />
          )}
        </div>

        {/* Hero Time Readout + Bouncy Lime Pill Badge */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 22 }}>
          <div style={{ fontFamily: FONTS.display, fontSize: 168, lineHeight: 0.84, color: '#064E3B', letterSpacing: '0.02em' }}>
            {ringSweep >= 0.93 ? (beat.targetTime ?? '1:53') : `${mm}:${ss}`}
          </div>
          <div
            style={{
              padding: '12px 24px',
              borderRadius: 999,
              background: '#84CC16',
              color: '#052E16',
              fontFamily: FONTS.display,
              fontSize: 44,
              letterSpacing: '0.04em',
              transform: `scale(${(0.65 + badgePop * 0.35).toFixed(3)}) rotate(-3deg)`,
              opacity: Math.min(1, badgePop * 1.5),
              boxShadow: '0 12px 28px rgba(132, 204, 22, 0.42)',
            }}
          >
            HM SUB-2
          </div>
        </div>

        {beat.subtitle && (
          <MaskedLine local={local} delay={22}>
            <div style={{ fontFamily: FONTS.sans, fontSize: 28, fontWeight: 700, color: '#1E293B', maxWidth: 740, lineHeight: 1.38 }}>
              {beat.subtitle}
            </div>
          </MaskedLine>
        )}
      </div>
    </TransitionStage>
  );
};
