import React from 'react';
import { AbsoluteFill, Img, OffthreadVideo, interpolate, spring, staticFile, useCurrentFrame } from 'remotion';
import { FONTS } from '../themes';
import type { OverlayBeat, SceneMood } from '../types';
import { HandDrawnMarker } from './KineticMotion';
import { MOTION_CURVES, staggeredReveal } from './MotionPhysics';
import { RemotionIcon as IconifyIcon } from './RemotionIcon';
import { SceneTransition } from './SceneTransition';

const resolveAsset = (src?: string) => {
  if (!src) return undefined;
  if (src.startsWith('http://') || src.startsWith('https://') || src.startsWith('data:')) return src;
  return staticFile(src.replace(/^\/+/, ''));
};

/** Refined editorial cinema palette — matte obsidian & archival paper with restrained accents. */
function editorialPalette(mood?: SceneMood, surface?: OverlayBeat['surface'], ribbons?: [string, string]) {
  if (surface === 'paper') {
    return {
      bg: 'rgba(244, 241, 234, 0.94)',
      card: 'rgba(20, 21, 24, 0.045)',
      border: 'rgba(20, 21, 24, 0.12)',
      ink: '#141518',
      muted: '#57534E',
      accent: '#C2410C',
      secondary: '#D97706',
      glow: 'rgba(194, 65, 12, 0.09)',
      ribbonA: ribbons?.[0] ?? '#D97706',
      ribbonB: ribbons?.[1] ?? '#F4F1EA',
      isLight: true,
    };
  }
  const accent =
    mood === 'danger'
      ? '#EF4444'
      : mood === 'victory'
        ? '#10B981'
        : mood === 'tension'
          ? '#F59E0B'
          : '#38BDF8';
  const secondary =
    mood === 'danger'
      ? '#FCA5A5'
      : mood === 'victory'
        ? '#6EE7B7'
        : mood === 'tension'
          ? '#FDE68A'
          : '#BAE6FD';
  return {
    bg: 'rgba(9, 10, 13, 0.78)',
    card: 'rgba(255, 255, 255, 0.05)',
    border: 'rgba(255, 255, 255, 0.11)',
    ink: '#F8FAFC',
    muted: '#94A3B8',
    accent,
    secondary,
    glow: `${accent}22`,
    ribbonA: ribbons?.[0] ?? accent,
    ribbonB: ribbons?.[1] ?? secondary,
    isLight: false,
  };
}

/** Architectural micro-grid + subtle radial spotlight (replaces noisy floating orbs/sunbursts). */
const EditorialBackdrop: React.FC<{ accent: string; glow: string; isLight: boolean }> = ({ accent, glow, isLight }) => (
  <>
    <AbsoluteFill
      style={{
        background: `radial-gradient(circle at 50% 38%, ${glow} 0%, transparent 62%)`,
        pointerEvents: 'none',
      }}
    />
    <AbsoluteFill
      style={{
        backgroundImage: isLight
          ? 'linear-gradient(to right, rgba(20,21,24,0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(20,21,24,0.04) 1px, transparent 1px)'
          : 'linear-gradient(to right, rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.035) 1px, transparent 1px)',
        backgroundSize: '72px 72px',
        maskImage: 'radial-gradient(circle at 50% 44%, black 20%, transparent 78%)',
        WebkitMaskImage: 'radial-gradient(circle at 50% 44%, black 20%, transparent 78%)',
        pointerEvents: 'none',
      }}
    />
    <div
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: 4,
        background: `linear-gradient(90deg, transparent 10%, ${accent} 50%, transparent 90%)`,
        opacity: 0.7,
        pointerEvents: 'none',
      }}
    />
  </>
);

/** Clean glass icon badge or custom transparent prop (zero spinning dashed rings). */
const EditorialEmblem: React.FC<{
  propSrc?: string;
  iconifyIcon?: string;
  accent: string;
  isLight: boolean;
  size?: number;
}> = ({ propSrc, iconifyIcon, accent, isLight, size = 112 }) => {
  const propUrl = resolveAsset(propSrc);
  if (propUrl) {
    return (
      <Img
        src={propUrl}
        style={{
          width: size * 1.45,
          height: size * 1.45,
          objectFit: 'contain',
          filter: 'drop-shadow(0 18px 28px rgba(0,0,0,0.35))',
        }}
      />
    );
  }
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: 28,
        background: isLight ? 'rgba(20,21,24,0.05)' : 'rgba(255,255,255,0.05)',
        border: `1px solid ${accent}55`,
        boxShadow: `0 16px 40px -12px ${accent}33`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <IconifyIcon icon={iconifyIcon ?? 'ph:sparkle-duotone'} width={size * 0.52} height={size * 0.52} color={accent} />
    </div>
  );
};

/** 1. ADAPTIVE MYTH BUSTER (`adaptive-myth-buster`) — Sleek editorial scanner reveal. */
export const AdaptiveMythBuster: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
  fps: number;
}> = ({ beat, local, total, fps }) => {
  const pal = editorialPalette(beat.mood ?? 'danger', beat.surface, beat.ribbonColors);
  const scanStart = Math.round(total * 0.22);
  const scanEnd = Math.round(total * 0.54);
  const splitPct = interpolate(local, [scanStart, scanEnd], [96, 4], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: MOTION_CURVES.dramaticS,
  });
  const isRevealed = splitPct < 50;
  const revPop = spring({ frame: Math.max(0, local - Math.round((scanStart + scanEnd) * 0.45)), fps, config: { damping: 16, stiffness: 160 } });

  return (
    <SceneTransition
      styleType={beat.transition ?? 'color-sweep'}
      local={local}
      total={total}
      ribbonA={pal.ribbonA}
      ribbonB={pal.ribbonB}
      bg={pal.bg}
    >
      <EditorialBackdrop accent={pal.accent} glow={pal.glow} isLight={pal.isLight} />
      <div
        style={{
          position: 'absolute',
          left: 110,
          right: 110,
          top: 280,
          bottom: 540,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: 36,
        }}
      >
        <div
          style={{
            position: 'relative',
            width: '100%',
            height: 360,
            borderRadius: 24,
            overflow: 'hidden',
            border: `1px solid ${pal.border}`,
            background: pal.card,
          }}
        >
          <AbsoluteFill style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 18 }}>
            <EditorialEmblem propSrc={beat.propSrc} iconifyIcon={beat.rightIcon ?? beat.iconifyIcon ?? 'ph:check-circle-duotone'} accent={pal.accent} isLight={pal.isLight} size={116} />
            <div style={{ fontFamily: FONTS.mono, fontSize: 18, fontWeight: 700, letterSpacing: '0.2em', color: pal.accent }}>
              {beat.tag ?? 'FAKTA SEBENARNYA'}
            </div>
          </AbsoluteFill>

          <AbsoluteFill
            style={{
              background: pal.isLight ? '#E7E5E4' : '#111319',
              clipPath: `inset(0% ${(100 - splitPct).toFixed(1)}% 0% 0%)`,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 18,
            }}
          >
            <EditorialEmblem iconifyIcon={beat.leftIcon ?? 'ph:warning-circle-duotone'} accent={pal.muted} isLight={pal.isLight} size={116} />
            <div style={{ fontFamily: FONTS.mono, fontSize: 18, fontWeight: 700, letterSpacing: '0.2em', color: pal.muted }}>
              ANGGAPAN UMUM
            </div>
          </AbsoluteFill>

          <div
            style={{
              position: 'absolute',
              top: 0,
              bottom: 0,
              left: `${splitPct.toFixed(1)}%`,
              width: 2,
              background: pal.accent,
              boxShadow: `0 0 20px ${pal.accent}`,
              transform: 'translateX(-50%)',
            }}
          />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ position: 'relative', display: 'inline-block', alignSelf: 'flex-start' }}>
            <span style={{ fontFamily: FONTS.sans, fontSize: 34, fontWeight: 600, color: isRevealed ? pal.muted : pal.ink, opacity: isRevealed ? 0.55 : 0.9 }}>
              {beat.leftTitle ?? 'Mitos yang sering dipercaya'}
            </span>
            {isRevealed && (
              <HandDrawnMarker
                kind="strike"
                color={pal.accent}
                local={local}
                delay={Math.round((scanStart + scanEnd) * 0.45)}
                width={Math.max(240, Math.min(760, (beat.leftTitle ?? 'Mitos yang sering dipercaya').length * 19))}
                strokeWidth={6}
              />
            )}
          </div>

          <div style={{ overflow: 'hidden' }}>
            <div
              style={{
                fontFamily: FONTS.display,
                fontSize: 84,
                lineHeight: 0.95,
                color: pal.ink,
                textTransform: 'uppercase',
                letterSpacing: '0.01em',
                transform: `translateY(${((1 - revPop) * 105).toFixed(1)}%)`,
              }}
            >
              {beat.rightTitle ?? beat.title ?? 'FAKTA SEBENARNYA'}
            </div>
          </div>

          {(beat.rightDetail ?? beat.subtitle) && isRevealed && (
            <div style={{ fontFamily: FONTS.sans, fontSize: 27, fontWeight: 500, color: pal.muted, lineHeight: 1.45, opacity: revPop }}>
              {beat.rightDetail ?? beat.subtitle}
            </div>
          )}
        </div>
      </div>
    </SceneTransition>
  );
};

/** 2. ADAPTIVE STAT IMPACT (`adaptive-stat-impact`) — Monumental Apple Keynote typography. */
export const AdaptiveStatImpact: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
}> = ({ beat, local, total }) => {
  const pal = editorialPalette(beat.mood ?? 'tension', beat.surface, beat.ribbonColors);
  const peakFrame = Math.min(48, Math.round(total * 0.48));
  const roll = interpolate(local, [6, peakFrame], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: MOTION_CURVES.expoOut,
  });
  const val = Math.round(interpolate(roll, [0, 1], [beat.fromNum ?? 0, beat.toNum ?? 100]));
  const numIn = staggeredReveal(local, 0, 0, 18);
  const landPunch = interpolate(local, [peakFrame - 4, peakFrame + 2, peakFrame + 16], [1, 1.065, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: MOTION_CURVES.expoOut,
  });
  const ruleW = interpolate(local, [10, 36], [0, 100], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: MOTION_CURVES.expoOut,
  });
  const headIn = staggeredReveal(local, 1, 8, 18);
  const subIn = staggeredReveal(local, 2, 10, 18);

  return (
    <SceneTransition
      styleType={beat.transition ?? 'iris-portal'}
      local={local}
      total={total}
      ribbonA={pal.ribbonA}
      ribbonB={pal.ribbonB}
      bg={pal.bg}
    >
      <EditorialBackdrop accent={pal.accent} glow={pal.glow} isLight={pal.isLight} />
      <div
        style={{
          position: 'absolute',
          left: 110,
          right: 110,
          top: 280,
          bottom: 540,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          gap: 28,
        }}
      >
        <div style={{ opacity: numIn, transform: `translateY(${((1 - numIn) * 16).toFixed(1)}px)` }}>
          <EditorialEmblem propSrc={beat.propSrc} iconifyIcon={beat.iconifyIcon ?? 'ph:chart-line-up-duotone'} accent={pal.accent} isLight={pal.isLight} size={104} />
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'baseline',
            justifyContent: 'center',
            gap: 10,
            opacity: numIn,
            transform: `translateY(${((1 - numIn) * 26).toFixed(1)}px) scale(${landPunch.toFixed(4)})`,
          }}
        >
          {beat.prefix && (
            <span style={{ fontFamily: FONTS.display, fontSize: 76, color: pal.accent }}>{beat.prefix}</span>
          )}
          <span
            style={{
              fontFamily: FONTS.display,
              fontSize: 224,
              lineHeight: 0.84,
              color: pal.ink,
              fontVariantNumeric: 'tabular-nums',
              letterSpacing: '-0.02em',
            }}
          >
            {val}
          </span>
          {beat.unit && (
            <span style={{ fontFamily: FONTS.display, fontSize: 78, color: pal.accent }}>{beat.unit}</span>
          )}
        </div>

        <div style={{ width: 140, height: 3, background: pal.border, borderRadius: 4, overflow: 'hidden' }}>
          <div style={{ width: `${ruleW}%`, height: '100%', background: pal.accent }} />
        </div>

        {beat.title && (
          <div style={{ overflow: 'hidden' }}>
            <div
              style={{
                fontFamily: FONTS.display,
                fontSize: 78,
                lineHeight: 0.96,
                color: pal.ink,
                textTransform: 'uppercase',
                letterSpacing: '0.02em',
                transform: `translateY(${((1 - headIn) * 105).toFixed(1)}%)`,
              }}
            >
              {beat.title}
            </div>
          </div>
        )}

        {beat.subtitle && (
          <div style={{ overflow: 'hidden' }}>
            <div
              style={{
                fontFamily: FONTS.sans,
                fontSize: 28,
                fontWeight: 500,
                color: pal.muted,
                maxWidth: 680,
                lineHeight: 1.45,
                transform: `translateY(${((1 - subIn) * 105).toFixed(1)}%)`,
              }}
            >
              {beat.subtitle}
            </div>
          </div>
        )}
      </div>
    </SceneTransition>
  );
};

/** 3. ADAPTIVE STORY QUOTE (`adaptive-story-quote`) — Magazine editorial quote stage. */
export const AdaptiveStoryQuote: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
}> = ({ beat, local, total }) => {
  const pal = editorialPalette(beat.mood, beat.surface ?? 'paper', beat.ribbonColors);
  const markSweep = interpolate(local, [18, 46], [0, 100], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: MOTION_CURVES.expoOut,
  });
  const quoteIn = staggeredReveal(local, 0, 0, 20);
  const subIn = staggeredReveal(local, 1, 10, 20);
  const glyphDrift = interpolate(local, [0, Math.max(1, total)], [8, -14], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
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
      <EditorialBackdrop accent={pal.accent} glow={pal.glow} isLight={pal.isLight} />
      <div
        style={{
          position: 'absolute',
          left: 110,
          right: 110,
          top: 280,
          bottom: 540,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: 30,
        }}
      >
        <div
          style={{
            fontFamily: FONTS.serif,
            fontSize: 140,
            lineHeight: 0.55,
            color: pal.accent,
            opacity: 0.32 * quoteIn,
            transform: `translateY(${glyphDrift.toFixed(1)}px)`,
            userSelect: 'none',
          }}
        >
          “
        </div>

        <div
          style={{
            fontFamily: FONTS.serif,
            fontStyle: 'italic',
            fontSize: 56,
            lineHeight: 1.28,
            color: pal.ink,
            transform: `translateY(${((1 - quoteIn) * 24).toFixed(1)}px)`,
            opacity: quoteIn,
          }}
        >
          {beat.title}
          {beat.highlightPhrase && (
            <>
              {' '}
              <span style={{ position: 'relative', display: 'inline-block', padding: '0 10px' }}>
                <span
                  style={{
                    position: 'absolute',
                    left: 0,
                    bottom: 6,
                    height: '38%',
                    width: `${markSweep}%`,
                    background: pal.accent,
                    opacity: pal.isLight ? 0.22 : 0.3,
                    zIndex: 0,
                    borderRadius: 4,
                  }}
                />
                <span style={{ position: 'relative', zIndex: 1, fontWeight: 700, color: pal.isLight ? pal.accent : pal.secondary }}>
                  {beat.highlightPhrase}
                </span>
              </span>
            </>
          )}
        </div>

        {beat.subtitle && (
          <div style={{ fontFamily: FONTS.sans, fontSize: 26, fontWeight: 500, color: pal.muted, lineHeight: 1.48, opacity: subIn }}>
            {beat.subtitle}
          </div>
        )}

        {beat.author && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, paddingTop: 10, borderTop: `1px solid ${pal.border}`, opacity: subIn }}>
            <div style={{ width: 28, height: 2, background: pal.accent }} />
            <span style={{ fontFamily: FONTS.mono, fontSize: 19, fontWeight: 700, color: pal.accent, letterSpacing: '0.16em' }}>
              {beat.author}
            </span>
          </div>
        )}
      </div>
    </SceneTransition>
  );
};

/** 4. ADAPTIVE PROCESS FLOW (`adaptive-process-flow`) — Clean architectural timeline. */
export const AdaptiveProcessFlow: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
  fps: number;
}> = ({ beat, local, total, fps }) => {
  const pal = editorialPalette(beat.mood, beat.surface, beat.ribbonColors);
  const items = beat.items ?? [
    { label: 'Pemicu Awal', detail: 'Langkah pertama mekanisme' },
    { label: 'Reaksi Proses', detail: 'Perubahan yang terjadi' },
    { label: 'Hasil Akhir', detail: 'Dampak nyata yang dirasakan' },
  ];
  const lineProg = interpolate(local, [8, Math.min(total * 0.68, items.length * 20 + 12)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: MOTION_CURVES.expoOut,
  });

  return (
    <SceneTransition
      styleType={beat.transition ?? 'shutter-split'}
      local={local}
      total={total}
      ribbonA={pal.ribbonA}
      ribbonB={pal.ribbonB}
      bg={pal.bg}
    >
      <EditorialBackdrop accent={pal.accent} glow={pal.glow} isLight={pal.isLight} />
      <div
        style={{
          position: 'absolute',
          left: 110,
          right: 110,
          top: 280,
          bottom: 540,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: 36,
        }}
      >
        {beat.title && (
          <div style={{ fontFamily: FONTS.display, fontSize: 78, lineHeight: 0.95, color: pal.ink, textTransform: 'uppercase' }}>
            {beat.title}
          </div>
        )}

        <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: 28, paddingLeft: 12 }}>
          <div style={{ position: 'absolute', left: 42, top: 32, bottom: 32, width: 2, background: pal.border }}>
            <div style={{ width: '100%', height: `${(lineProg * 100).toFixed(1)}%`, background: pal.accent }} />
          </div>

          {items.map((item, i) => {
            const pop = spring({ frame: Math.max(0, local - 8 - i * 14), fps, config: { damping: 16, stiffness: 170 } });
            const nodeColor = item.status === 'bad' ? '#EF4444' : item.status === 'good' ? '#10B981' : pal.accent;
            return (
              <div
                key={`${item.label}-${i}`}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 24,
                  opacity: pop,
                  transform: `translateY(${((1 - pop) * 20).toFixed(1)}px)`,
                }}
              >
                <div
                  style={{
                    width: 62,
                    height: 62,
                    borderRadius: 18,
                    background: pal.bg,
                    border: `1.5px solid ${nodeColor}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                    position: 'relative',
                    zIndex: 2,
                  }}
                >
                  {item.icon ? (
                    <IconifyIcon icon={item.icon} width={30} height={30} color={nodeColor} />
                  ) : (
                    <span style={{ fontFamily: FONTS.mono, fontSize: 22, fontWeight: 700, color: nodeColor }}>0{i + 1}</span>
                  )}
                </div>
                <div>
                  <div style={{ fontFamily: FONTS.sans, fontSize: 32, fontWeight: 700, color: pal.ink, lineHeight: 1.2 }}>
                    {item.label}
                  </div>
                  {item.detail && (
                    <div style={{ fontFamily: FONTS.sans, fontSize: 22, fontWeight: 500, color: pal.muted, marginTop: 4, lineHeight: 1.4 }}>
                      {item.detail}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </SceneTransition>
  );
};

/** 5. ADAPTIVE METER SHIFT (`adaptive-meter-shift`) — Minimal precision ring gauge. */
export const AdaptiveMeterShift: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
}> = ({ beat, local, total }) => {
  const pal = editorialPalette(beat.mood ?? 'tension', beat.surface, beat.ribbonColors);
  const fromN = beat.fromNum ?? 85;
  const toN = beat.toNum ?? 30;
  const shift = interpolate(local, [8, Math.min(56, total * 0.54)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: MOTION_CURVES.expoOut,
  });
  const currentVal = Math.round(interpolate(shift, [0, 1], [fromN, toN]));
  const maxRef = Math.max(fromN, toN, 1);
  const pct = Math.max(0.08, Math.min(0.96, currentVal / maxRef));
  const r = 172;
  const circ = 2 * Math.PI * r;
  const valDigits = String(currentVal).length;
  const valFontSize = valDigits <= 3 ? 92 : valDigits === 4 ? 74 : 58;
  const headIn = staggeredReveal(local, 1, 6, 18);
  const subIn = staggeredReveal(local, 2, 6, 18);

  return (
    <SceneTransition
      styleType={beat.transition ?? 'color-sweep'}
      local={local}
      total={total}
      ribbonA={pal.ribbonA}
      ribbonB={pal.ribbonB}
      bg={pal.bg}
    >
      <EditorialBackdrop accent={pal.accent} glow={pal.glow} isLight={pal.isLight} />
      <div
        style={{
          position: 'absolute',
          left: 110,
          right: 110,
          top: 280,
          bottom: 540,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 28,
          textAlign: 'center',
        }}
      >
        <div style={{ position: 'relative', width: 380, height: 380 }}>
          <svg width="380" height="380" viewBox="0 0 380 380">
            <circle cx="190" cy="190" r={r} fill="none" stroke={pal.border} strokeWidth="8" />
            <circle
              cx="190"
              cy="190"
              r={r}
              fill="none"
              stroke={pal.accent}
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={circ}
              strokeDashoffset={circ * (1 - pct)}
              transform="rotate(-90 190 190)"
            />
          </svg>
          <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10, padding: 36 }}>
            {beat.iconifyIcon && <IconifyIcon icon={beat.iconifyIcon} width={40} height={40} color={pal.accent} />}
            <div style={{ fontFamily: FONTS.display, fontSize: valFontSize, lineHeight: 0.92, color: pal.ink, fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.03em' }}>
              {currentVal}
            </div>
            <div style={{ fontFamily: FONTS.mono, fontSize: 22, fontWeight: 700, letterSpacing: '0.16em', color: pal.accent, lineHeight: 1 }}>
              {beat.unit ?? '%'}
            </div>
          </div>
        </div>

        {beat.title && (
          <div style={{ overflow: 'hidden' }}>
            <div style={{ fontFamily: FONTS.display, fontSize: 78, lineHeight: 0.96, color: pal.ink, textTransform: 'uppercase', transform: `translateY(${((1 - headIn) * 105).toFixed(1)}%)` }}>
              {beat.title}
            </div>
          </div>
        )}

        {beat.subtitle && (
          <div style={{ overflow: 'hidden' }}>
            <div style={{ fontFamily: FONTS.sans, fontSize: 27, fontWeight: 500, color: pal.muted, maxWidth: 660, lineHeight: 1.45, transform: `translateY(${((1 - subIn) * 105).toFixed(1)}%)` }}>
              {beat.subtitle}
            </div>
          </div>
        )}
      </div>
    </SceneTransition>
  );
};

/** 6. ADAPTIVE DUEL COMPARE (`adaptive-duel-compare`) — Clean editorial contrast (zero loud neon cards). */
export const AdaptiveDuelCompare: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
  fps: number;
}> = ({ beat, local, total, fps }) => {
  const pal = editorialPalette(beat.mood, beat.surface, beat.ribbonColors);
  const switchFrame = Math.min(48, Math.round(total * 0.34));
  const topPop = spring({ frame: Math.max(0, local - 6), fps, config: { damping: 18, stiffness: 150 } });
  const botPop = spring({ frame: Math.max(0, local - switchFrame), fps, config: { damping: 18, stiffness: 150 } });
  // 2-stage editorial focus shift: Option A dims & recedes right as Option B takes focus
  const focusShift = interpolate(local, [switchFrame - 4, switchFrame + 18], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: MOTION_CURVES.expoOut,
  });
  const topScale = interpolate(focusShift, [0, 1], [1.0, 0.965]);
  const topOp = topPop * interpolate(focusShift, [0, 1], [1.0, 0.48]);
  const botScale = interpolate(botPop, [0, 1], [0.95, 1.015]);

  return (
    <SceneTransition
      styleType={beat.transition ?? 'shutter-split'}
      local={local}
      total={total}
      ribbonA={pal.ribbonA}
      ribbonB={pal.ribbonB}
      bg={pal.bg}
    >
      <EditorialBackdrop accent={pal.accent} glow={pal.glow} isLight={pal.isLight} />
      <div
        style={{
          position: 'absolute',
          left: 110,
          right: 110,
          top: 280,
          bottom: 540,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: 28,
        }}
      >
        {beat.title && (
          <div style={{ fontFamily: FONTS.mono, fontSize: 20, fontWeight: 700, letterSpacing: '0.2em', color: pal.accent, textTransform: 'uppercase', textAlign: 'center' }}>
            {beat.title}
          </div>
        )}

        {/* Option A — Muted / Conventional */}
        <div
          style={{
            padding: '32px 34px',
            borderRadius: 22,
            background: pal.card,
            border: `1px solid ${pal.border}`,
            display: 'flex',
            alignItems: 'center',
            gap: 26,
            transform: `translateY(${((1 - topPop) * 26).toFixed(1)}px) scale(${topScale.toFixed(4)})`,
            opacity: topOp,
          }}
        >
          <div style={{ width: 68, height: 68, borderRadius: 18, background: 'rgba(255,255,255,0.05)', border: `1px solid ${pal.border}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <IconifyIcon icon={beat.leftIcon ?? 'ph:x-circle-duotone'} width={36} height={36} color={pal.muted} />
          </div>
          <div>
            <div style={{ fontFamily: FONTS.sans, fontSize: 34, fontWeight: 700, color: pal.ink }}>{beat.leftTitle}</div>
            {beat.leftDetail && <div style={{ fontFamily: FONTS.sans, fontSize: 23, fontWeight: 500, color: pal.muted, marginTop: 6, lineHeight: 1.4 }}>{beat.leftDetail}</div>}
          </div>
        </div>

        {/* Hairline Divider */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 18, opacity: botPop }}>
          <div style={{ flex: 1, height: 1, background: pal.border }} />
          <span style={{ fontFamily: FONTS.mono, fontSize: 16, fontWeight: 700, letterSpacing: '0.24em', color: pal.muted }}>VS</span>
          <div style={{ flex: 1, height: 1, background: pal.border }} />
        </div>

        {/* Option B — Highlighted Editorial Focus */}
        <div
          style={{
            padding: '34px 34px',
            borderRadius: 22,
            background: pal.isLight ? 'rgba(20,21,24,0.06)' : 'rgba(255,255,255,0.06)',
            border: `1px solid ${pal.accent}88`,
            boxShadow: `0 22px 50px -18px ${pal.accent}44`,
            display: 'flex',
            alignItems: 'center',
            gap: 26,
            transform: `translateY(${((1 - botPop) * 26).toFixed(1)}px) scale(${botScale.toFixed(4)})`,
            opacity: botPop,
          }}
        >
          <div style={{ width: 68, height: 68, borderRadius: 18, background: `${pal.accent}1A`, border: `1px solid ${pal.accent}66`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <IconifyIcon icon={beat.rightIcon ?? 'ph:check-circle-duotone'} width={36} height={36} color={pal.accent} />
          </div>
          <div>
            <div style={{ fontFamily: FONTS.sans, fontSize: 36, fontWeight: 800, color: pal.ink }}>{beat.rightTitle}</div>
            {beat.rightDetail && <div style={{ fontFamily: FONTS.sans, fontSize: 23, fontWeight: 500, color: pal.secondary, marginTop: 6, lineHeight: 1.4 }}>{beat.rightDetail}</div>}
          </div>
        </div>
      </div>
    </SceneTransition>
  );
};

/**
 * 7. ADAPTIVE 2D/3D ANIMATION CLIP CUTAWAY (`adaptive-clip-cutaway`)
 * Seamlessly embeds a rendered 9:16 animation MP4 from `animations/styles/<style>/`
 * (Kurzgesagt, 3D Map Route, 3D Breakdown, Low-Poly, Minecraft, Stick-Figure, Zach-3D-Films, Graph, Dan Koe)
 * inside our silky `SceneTransition` so speaker voiceover stays continuous across vibrant 3D/vector cutaways.
 */
export const AdaptiveClipCutaway: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
}> = ({ beat, local, total }) => {
  const pal = editorialPalette(beat.mood, beat.surface, beat.ribbonColors);
  const clipUrl = resolveAsset(beat.clipSrc ?? beat.bgSrc);

  return (
    <SceneTransition
      styleType={beat.transition ?? 'color-sweep'}
      local={local}
      total={total}
      ribbonA={pal.ribbonA}
      ribbonB={pal.ribbonB}
      bg={pal.bg}
    >
      {clipUrl && (
        <OffthreadVideo
          src={clipUrl}
          muted
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
        />
      )}
      {beat.tag && (
        <div
          style={{
            position: 'absolute',
            top: 215,
            left: '50%',
            transform: 'translateX(-50%)',
            padding: '8px 22px',
            borderRadius: 999,
            background: 'rgba(10, 12, 22, 0.72)',
            border: `1.5px solid ${pal.accent}`,
            fontFamily: FONTS.mono,
            fontSize: 18,
            fontWeight: 800,
            letterSpacing: '0.14em',
            color: '#FFFFFF',
            textTransform: 'uppercase',
          }}
        >
          {beat.tag}
        </div>
      )}
    </SceneTransition>
  );
};
