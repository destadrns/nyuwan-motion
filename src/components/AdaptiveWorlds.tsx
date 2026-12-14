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

/** 1. ADAPTIVE MYTH BUSTER (`adaptive-myth-buster`) — Full-bleed borderless curtain scanner (ZERO cards!). */
export const AdaptiveMythBuster: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
  fps: number;
}> = ({ beat, local, total, fps }) => {
  const pal = editorialPalette(beat.mood ?? 'danger', beat.surface, beat.ribbonColors);
  const bgUrl = resolveAsset(beat.bgSrc);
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

      {/* Full-bleed contextual background photo with editorial scrim (Zero box/card!) */}
      {bgUrl && (
        <AbsoluteFill style={{ opacity: pal.isLight ? 0.14 : 0.24 }}>
          <Img
            src={bgUrl}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              transform: `scale(${interpolate(local, [0, total], [1.04, 1.12]).toFixed(4)})`,
              filter: isRevealed ? 'saturate(1.05)' : 'grayscale(0.85) contrast(1.08)',
            }}
          />
          <AbsoluteFill
            style={{
              background: pal.isLight
                ? 'linear-gradient(180deg, rgba(244,239,230,0.88) 0%, rgba(244,239,230,0.68) 50%, rgba(244,239,230,0.92) 100%)'
                : 'linear-gradient(180deg, rgba(10,12,18,0.86) 0%, rgba(10,12,18,0.64) 50%, rgba(10,12,18,0.92) 100%)',
            }}
          />
        </AbsoluteFill>
      )}

      {/* Full-bleed curtain wipe layer (sweeps across entire 1080x1920 stage) */}
      <AbsoluteFill
        style={{
          background: pal.isLight ? 'rgba(220,214,203,0.72)' : 'rgba(8,10,16,0.76)',
          clipPath: `inset(0% ${(100 - splitPct).toFixed(1)}% 0% 0%)`,
        }}
      />

      {/* Edge-to-edge glowing vertical scan beam */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          bottom: 0,
          left: `${splitPct.toFixed(1)}%`,
          width: 3,
          background: pal.accent,
          boxShadow: `0 0 28px ${pal.accent}`,
          transform: 'translateX(-50%)',
          opacity: splitPct > 5 && splitPct < 95 ? 0.95 : 0,
        }}
      />

      {/* Open-canvas borderless kinetic typography + floating emblem */}
      <div
        style={{
          position: 'absolute',
          left: 88,
          right: 112,
          top: 230,
          bottom: 470,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: 34,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 22 }}>
          <EditorialEmblem
            propSrc={beat.propSrc}
            iconifyIcon={isRevealed ? (beat.rightIcon ?? beat.iconifyIcon ?? 'ph:check-circle-duotone') : (beat.leftIcon ?? 'ph:warning-circle-duotone')}
            accent={isRevealed ? pal.accent : pal.muted}
            isLight={pal.isLight}
            size={96}
          />
          <div>
            <div style={{ fontFamily: FONTS.mono, fontSize: 19, fontWeight: 800, letterSpacing: '0.2em', color: isRevealed ? pal.accent : pal.muted }}>
              {isRevealed ? (beat.tag ?? 'FAKTA SEBENARNYA') : 'ANGGAPAN UMUM'}
            </div>
            <div style={{ width: 64, height: 3, background: isRevealed ? pal.accent : pal.border, marginTop: 10 }} />
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ position: 'relative', display: 'inline-block', alignSelf: 'flex-start' }}>
            <span style={{ fontFamily: FONTS.sans, fontSize: 36, fontWeight: 600, color: isRevealed ? pal.muted : pal.ink, opacity: isRevealed ? 0.52 : 0.92 }}>
              {beat.leftTitle ?? 'Mitos yang sering dipercaya'}
            </span>
            {isRevealed && (
              <HandDrawnMarker
                kind="strike"
                color={pal.accent}
                local={local}
                delay={Math.round((scanStart + scanEnd) * 0.45)}
                width={Math.max(240, Math.min(760, (beat.leftTitle ?? 'Mitos yang sering dipercaya').length * 20))}
                strokeWidth={6}
              />
            )}
          </div>

          <div style={{ overflow: 'hidden' }}>
            <div
              style={{
                fontFamily: FONTS.display,
                fontSize: 88,
                lineHeight: 0.94,
                color: pal.ink,
                textTransform: 'uppercase',
                letterSpacing: '-0.01em',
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

/** 6. ADAPTIVE DUEL COMPARE (`adaptive-duel-compare`) — Full-bleed Vox diagonal split typography (ZERO cards!). */
export const AdaptiveDuelCompare: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
  fps: number;
}> = ({ beat, local, total, fps }) => {
  const pal = editorialPalette(beat.mood, beat.surface, beat.ribbonColors);
  const switchFrame = Math.min(44, Math.round(total * 0.34));
  const topPop = spring({ frame: Math.max(0, local - 5), fps, config: { damping: 16, stiffness: 160 } });
  const botPop = spring({ frame: Math.max(0, local - switchFrame), fps, config: { damping: 15, stiffness: 145 } });
  const focusShift = interpolate(local, [switchFrame - 4, switchFrame + 22], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: MOTION_CURVES.expoOut,
  });

  // Dynamic diagonal split plane rises dramatically when Option B overtakes Option A
  const splitLeftY = interpolate(focusShift, [0, 1], [62, 42]);
  const splitRightY = interpolate(focusShift, [0, 1], [54, 34]);
  const markSweep = interpolate(local, [switchFrame + 6, switchFrame + 26], [0, 100], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: MOTION_CURVES.expoOut,
  });
  const topOp = topPop * interpolate(focusShift, [0, 1], [1.0, 0.44]);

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

      {/* Lower dynamic diagonal plane — full-bleed color wash (Zero card rectangles!) */}
      <AbsoluteFill
        style={{
          background: pal.isLight
            ? `linear-gradient(155deg, ${pal.accent}22 0%, ${pal.accent}0E 100%)`
            : `linear-gradient(155deg, ${pal.accent}26 0%, rgba(7,10,16,0.92) 100%)`,
          clipPath: `polygon(0% ${splitLeftY.toFixed(1)}%, 100% ${splitRightY.toFixed(1)}%, 100% 100%, 0% 100%)`,
        }}
      />

      {/* Glowing diagonal architectural divider slash */}
      <svg
        width="1080"
        height="1920"
        viewBox="0 0 1080 1920"
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
      >
        <line
          x1="0"
          y1={(splitLeftY / 100) * 1920}
          x2="1080"
          y2={(splitRightY / 100) * 1920}
          stroke={pal.accent}
          strokeWidth="3.5"
          opacity={0.85}
        />
      </svg>

      {/* Top Zone: Option A (recedes + ink strike as Option B rises) */}
      <div
        style={{
          position: 'absolute',
          left: 88,
          right: 112,
          top: 320,
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
          opacity: topOp,
          transform: `translateY(${((1 - topPop) * 32 - focusShift * 18).toFixed(1)}px)`,
        }}
      >
        {beat.title && (
          <div style={{ fontFamily: FONTS.mono, fontSize: 19, fontWeight: 800, letterSpacing: '0.2em', color: pal.accent, textTransform: 'uppercase', marginBottom: 6 }}>
            {beat.title}
          </div>
        )}
        <div style={{ position: 'relative', display: 'flex', alignItems: 'baseline', gap: 18 }}>
          <span style={{ fontFamily: FONTS.mono, fontSize: 22, fontWeight: 800, color: pal.muted }}>01</span>
          <div style={{ position: 'relative', display: 'inline-block' }}>
            <div style={{ fontFamily: FONTS.display, fontSize: 66, lineHeight: 0.96, color: pal.ink, letterSpacing: '-0.02em' }}>
              {beat.leftTitle}
            </div>
            {focusShift > 0.25 && (
              <HandDrawnMarker
                kind="strike"
                color="#EF4444"
                local={local}
                delay={switchFrame}
                width={Math.max(220, Math.min(720, (beat.leftTitle ?? '').length * 32))}
                strokeWidth={7}
              />
            )}
          </div>
        </div>
        {beat.leftDetail && (
          <div style={{ fontFamily: FONTS.sans, fontSize: 25, fontWeight: 500, color: pal.muted, paddingLeft: 44, lineHeight: 1.4, maxWidth: 740 }}>
            {beat.leftDetail}
          </div>
        )}
      </div>

      {/* Bottom Zone: Option B (dominant full-bleed kinetic typography + highlighter sweep) */}
      <div
        style={{
          position: 'absolute',
          left: 88,
          right: 112,
          top: 900,
          display: 'flex',
          flexDirection: 'column',
          gap: 18,
          opacity: botPop,
          transform: `translateY(${((1 - botPop) * 44).toFixed(1)}px)`,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <IconifyIcon icon={beat.rightIcon ?? 'ph:arrow-up-right-bold'} width={30} height={30} color={pal.accent} />
          <span style={{ fontFamily: FONTS.mono, fontSize: 20, fontWeight: 800, letterSpacing: '0.2em', color: pal.accent }}>
            02 · YANG BERDAMPAK
          </span>
        </div>

        <div style={{ position: 'relative', display: 'inline-block', alignSelf: 'flex-start' }}>
          <span
            style={{
              position: 'absolute',
              left: -8,
              bottom: 6,
              height: '40%',
              width: `${markSweep.toFixed(1)}%`,
              background: pal.isLight ? `${pal.accent}35` : `${pal.accent}2E`,
              zIndex: 0,
            }}
          />
          <div style={{ position: 'relative', zIndex: 1, fontFamily: FONTS.display, fontSize: 84, lineHeight: 0.94, color: pal.ink, letterSpacing: '-0.02em' }}>
            {beat.rightTitle}
          </div>
        </div>

        {beat.rightDetail && (
          <div style={{ fontFamily: FONTS.sans, fontSize: 29, fontWeight: 600, color: pal.secondary, lineHeight: 1.4, maxWidth: 780 }}>
            {beat.rightDetail}
          </div>
        )}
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
            top: 260,
            left: '50%',
            transform: 'translateX(-50%)',
            padding: '8px 22px',
            borderRadius: 999,
            background: 'rgba(10, 12, 22, 0.72)',
            border: `1.5px solid ${pal.accent}`,
            fontFamily: FONTS.mono,
            fontSize: 26,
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

/**
 * 8. ADAPTIVE REAL-OBJECT EDITORIAL STAGE (`adaptive-editorial-stage`)
 * High-craft broadcast cutaway combining a real atmospheric 9:16 photo (`bgSrc`),
 * a real studio transparent cutout prop (`propSrc`), optional animated route arc (`leftTitle` -> `rightTitle`),
 * volumetric spotlight sweep, and modern Bricolage Grotesque + Fraunces typography. Zero stickmen, zero wireframe slop.
 */
export const AdaptiveEditorialStage: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
  fps: number;
}> = ({ beat, local, total, fps }) => {
  const pal = editorialPalette(beat.mood ?? 'neutral', beat.surface, beat.ribbonColors);
  const bgUrl = resolveAsset(beat.bgSrc);
  const propUrl = resolveAsset(beat.propSrc);

  const kenBurns = interpolate(local, [0, Math.max(1, total)], [1.04, 1.13], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const bgPanY = interpolate(local, [0, Math.max(1, total)], [10, -18], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const headIn = staggeredReveal(local, 0, 0, 16);
  const propSpring = spring({
    frame: Math.max(0, local - 6),
    fps,
    config: { damping: 14, stiffness: 150, mass: 0.75 },
  });
  const propBob = Math.sin((local / Math.max(1, fps)) * 2.6) * 10;
  const propTilt = Math.sin((local / Math.max(1, fps)) * 1.9) * 2.4;
  const subIn = staggeredReveal(local, 2, 10, 18);

  const hasRoute = Boolean(beat.leftTitle && beat.rightTitle);
  const routeP = interpolate(local, [8, Math.round(total * 0.52)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: MOTION_CURVES.expoOut,
  });
  const inv = 1 - routeP;
  const pinX = inv * inv * 210 + 2 * inv * routeP * 540 + routeP * routeP * 870;
  const pinY = inv * inv * 525 + 2 * inv * routeP * 440 + routeP * routeP * 525;
  const beamShift = Math.sin((local / Math.max(1, fps)) * 1.4) * 34;

  return (
    <SceneTransition
      styleType={beat.transition ?? 'color-sweep'}
      local={local}
      total={total}
      ribbonA={pal.ribbonA}
      ribbonB={pal.ribbonB}
      bg="#0C0D10"
    >
      {/* Full-bleed atmospheric real editorial backdrop with Ken Burns motion */}
      <AbsoluteFill style={{ overflow: 'hidden', background: '#0C0D10' }}>
        {bgUrl && (
          <Img
            src={bgUrl}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              transform: `scale(${kenBurns.toFixed(4)}) translateY(${bgPanY.toFixed(1)}px)`,
              filter: 'brightness(0.76) contrast(1.06) saturate(1.08)',
            }}
          />
        )}
        {/* Warm cinematic top/bottom vignette for guaranteed text legibility */}
        <AbsoluteFill
          style={{
            background:
              'linear-gradient(180deg, rgba(10,10,14,0.82) 0%, rgba(10,10,14,0.28) 32%, rgba(10,10,14,0.22) 60%, rgba(10,10,14,0.88) 100%)',
          }}
        />
        {/* Subtle volumetric golden spotlight sweep */}
        <div
          style={{
            position: 'absolute',
            top: -120,
            left: '50%',
            width: 740,
            height: 1180,
            transform: `translateX(${(-370 + beamShift).toFixed(1)}px) rotate(-6deg)`,
            background: `radial-gradient(ellipse at 50% 24%, ${pal.accent}30 0%, rgba(245,197,107,0.08) 45%, transparent 72%)`,
            pointerEvents: 'none',
          }}
        />
      </AbsoluteFill>

      {/* Top editorial header inside Golden Safe Canvas */}
      <div
        style={{
          position: 'absolute',
          top: 255,
          left: 88,
          right: 110,
          textAlign: 'center',
          opacity: headIn,
          transform: `translateY(${((1 - headIn) * 20).toFixed(1)}px)`,
        }}
      >
        {beat.tag && (
          <div
            style={{
              fontFamily: FONTS.mono,
              fontSize: 21,
              fontWeight: 800,
              letterSpacing: '0.2em',
              color: '#F5C56B',
              textTransform: 'uppercase',
              textShadow: '0 4px 16px rgba(0,0,0,0.9)',
            }}
          >
            {beat.tag}
          </div>
        )}
        {beat.title && (
          <div
            style={{
              fontFamily: FONTS.display,
              fontSize: 64,
              fontWeight: 800,
              lineHeight: 1.02,
              letterSpacing: '-0.02em',
              color: '#FFFFFF',
              marginTop: 10,
              textTransform: 'uppercase',
              WebkitTextStroke: '2.5px rgba(0,0,0,0.65)',
              paintOrder: 'stroke fill',
              textShadow: '0 8px 28px rgba(0,0,0,0.88)',
            }}
          >
            {beat.title}
          </div>
        )}
      </div>

      {/* Optional animated route arc (e.g. BIMA -> JAKARTA) */}
      {hasRoute && (
        <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
          <path d="M 210 525 Q 540 440 870 525" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth={3.5} strokeDasharray="10 10" />
          <path
            d="M 210 525 Q 540 440 870 525"
            fill="none"
            stroke="#F5C56B"
            strokeWidth={5}
            strokeLinecap="round"
            strokeDasharray={`${(routeP * 710).toFixed(1)} 900`}
          />
          <circle cx={210} cy={525} r={10} fill="#F5C56B" stroke="#141418" strokeWidth={3.5} />
          <text x={210} y={564} textAnchor="middle" fill="#FFFFFF" fontFamily={FONTS.mono} fontSize={21} fontWeight={800}>
            {beat.leftTitle}
          </text>
          <circle cx={870} cy={525} r={10} fill={routeP > 0.88 ? '#EF4444' : '#94A3B8'} stroke="#141418" strokeWidth={3.5} />
          <text x={870} y={564} textAnchor="middle" fill="#FFFFFF" fontFamily={FONTS.mono} fontSize={21} fontWeight={800}>
            {beat.rightTitle}
          </text>
          <circle cx={pinX} cy={pinY} r={16} fill="#F5C56B" opacity={0.28} />
          <circle cx={pinX} cy={pinY} r={7.5} fill="#FFFFFF" stroke="#D97706" strokeWidth={3} />
        </svg>
      )}

      {/* Centerpiece real high-detail transparent PNG prop */}
      {propUrl && (
        <div
          style={{
            position: 'absolute',
            top: hasRoute ? 610 : 540,
            left: '50%',
            width: 560,
            height: 560,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transform: `translate(-50%, ${propBob.toFixed(1)}px) scale(${(0.72 + propSpring * 0.28).toFixed(4)}) rotate(${propTilt.toFixed(2)}deg)`,
            opacity: Math.min(1, propSpring * 1.4),
          }}
        >
          {/* Warm rim halo behind physical prop */}
          <div
            style={{
              position: 'absolute',
              width: 440,
              height: 440,
              borderRadius: '50%',
              background: `radial-gradient(circle, ${pal.accent}42 0%, rgba(245,197,107,0.14) 45%, transparent 72%)`,
              filter: 'blur(14px)',
            }}
          />
          <Img
            src={propUrl}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'contain',
              filter: 'drop-shadow(0 30px 44px rgba(0,0,0,0.78))',
            }}
          />
        </div>
      )}

      {/* Bottom punchline + Fraunces editorial takeaway inside Golden Safe Canvas */}
      <div
        style={{
          position: 'absolute',
          top: 1205,
          left: 88,
          right: 110,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          opacity: subIn,
          transform: `translateY(${((1 - subIn) * 18).toFixed(1)}px)`,
        }}
      >
        {beat.highlightPhrase && (
          <div
            style={{
              fontFamily: FONTS.display,
              fontSize: 38,
              fontWeight: 800,
              color: '#141416',
              background: '#F5C56B',
              padding: '10px 28px',
              borderRadius: 12,
              boxShadow: '0 16px 36px rgba(0,0,0,0.55)',
              textTransform: 'uppercase',
              letterSpacing: '0.02em',
            }}
          >
            {beat.highlightPhrase}
          </div>
        )}
        {beat.subtitle && (
          <div
            style={{
              fontFamily: FONTS.serif,
              fontStyle: 'italic',
              fontSize: 34,
              fontWeight: 700,
              color: '#F7F3EA',
              marginTop: 16,
              lineHeight: 1.32,
              maxWidth: 780,
              textShadow: '0 4px 18px rgba(0,0,0,0.94)',
            }}
          >
            {beat.subtitle}
          </div>
        )}
      </div>
    </SceneTransition>
  );
};
