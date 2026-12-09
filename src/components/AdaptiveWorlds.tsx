import React from 'react';
import { noise2D } from '@remotion/noise';
import { AbsoluteFill, Img, OffthreadVideo, interpolate, spring, staticFile, useCurrentFrame } from 'remotion';
import { FONTS } from '../themes';
import type { OverlayBeat, SceneMood } from '../types';
import { HandDrawnMarker } from './KineticMotion';
import { GOLDEN_SAFE, MOTION_CURVES, anticipateIn, staggeredReveal } from './MotionPhysics';
import { RemotionIcon as IconifyIcon } from './RemotionIcon';
import { SceneTransition } from './SceneTransition';

const resolveAsset = (src?: string) => {
  if (!src) return undefined;
  if (src.startsWith('http://') || src.startsWith('https://') || src.startsWith('data:')) return src;
  return staticFile(src.replace(/^\/+/, ''));
};

/** Vibrant mood-driven color scripts that adapt naturally to ANY video topic. */
function moodPalette(mood?: SceneMood, surface?: OverlayBeat['surface'], ribbons?: [string, string]) {
  if (surface === 'paper') {
    return {
      bg: 'linear-gradient(168deg, #FFFBEB 0%, #FEF3C7 52%, #FDE68A 100%)',
      ink: '#1C1917',
      muted: '#78350F',
      accent: '#EA580C',
      secondary: '#F59E0B',
      ribbonA: ribbons?.[0] ?? '#F59E0B',
      ribbonB: ribbons?.[1] ?? '#FEF3C7',
      isLight: true,
    };
  }
  if (mood === 'danger') {
    return {
      bg: 'linear-gradient(170deg, #1E1028 0%, #4C102B 48%, #7F1D1D 100%)',
      ink: '#FFFFFF',
      muted: '#FECDD3',
      accent: '#FF4D6D',
      secondary: '#FDE047',
      ribbonA: ribbons?.[0] ?? '#F43F5E',
      ribbonB: ribbons?.[1] ?? '#FB923C',
      isLight: false,
    };
  }
  if (mood === 'victory') {
    return {
      bg: 'linear-gradient(170deg, #052E2B 0%, #065F46 50%, #0F766E 100%)',
      ink: '#FFFFFF',
      muted: '#D1FAE5',
      accent: '#34D399',
      secondary: '#FDE047',
      ribbonA: ribbons?.[0] ?? '#10B981',
      ribbonB: ribbons?.[1] ?? '#FDE047',
      isLight: false,
    };
  }
  if (mood === 'tension') {
    return {
      bg: 'linear-gradient(170deg, #1E1B4B 0%, #43185E 52%, #9A3412 100%)',
      ink: '#FFFFFF',
      muted: '#FED7AA',
      accent: '#FB923C',
      secondary: '#FDE047',
      ribbonA: ribbons?.[0] ?? '#F97316',
      ribbonB: ribbons?.[1] ?? '#FDE047',
      isLight: false,
    };
  }
  return {
    bg: 'linear-gradient(170deg, #0C1B33 0%, #10325A 52%, #1E293B 100%)',
    ink: '#FFFFFF',
    muted: '#BAE6FD',
    accent: '#38BDF8',
    secondary: '#FDE047',
    ribbonA: ribbons?.[0] ?? '#0EA5E9',
    ribbonB: ribbons?.[1] ?? '#38BDF8',
    isLight: false,
  };
}

/** Floating animated hero visual: renders custom transparent PNG prop OR any of 200,000+ Iconify icons. */
const AdaptiveHeroVisual: React.FC<{
  propSrc?: string;
  iconifyIcon?: string;
  accent: string;
  secondary: string;
  size?: number;
}> = ({ propSrc, iconifyIcon, accent, secondary, size = 190 }) => {
  const frame = useCurrentFrame();
  const propUrl = resolveAsset(propSrc);
  const floatY = noise2D('hero-y', frame / 28, 0) * 10;
  const rot = noise2D('hero-r', frame / 45, 2) * 3.5;

  return (
    <div
      style={{
        position: 'relative',
        width: size + 84,
        height: size + 84,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        transform: `translateY(${floatY.toFixed(1)}px) rotate(${rot.toFixed(2)}deg)`,
      }}
    >
      {/* Animated rotating dashed kinetic halo */}
      <svg
        width={size + 84}
        height={size + 84}
        viewBox="0 0 280 280"
        style={{ position: 'absolute', inset: 0, transform: `rotate(${(frame * 0.8) % 360}deg)` }}
      >
        <circle cx="140" cy="140" r="126" fill="none" stroke={accent} strokeOpacity="0.34" strokeWidth="3.5" strokeDasharray="18 14" />
        <circle cx="140" cy="140" r="102" fill={accent} fillOpacity="0.14" />
      </svg>

      {propUrl ? (
        <Img
          src={propUrl}
          style={{
            width: size,
            height: size,
            objectFit: 'contain',
            position: 'relative',
            filter: 'drop-shadow(0 20px 30px rgba(0,0,0,0.45))',
          }}
        />
      ) : (
        <div style={{ position: 'relative', filter: `drop-shadow(0 12px 24px rgba(0,0,0,0.4))` }}>
          <IconifyIcon icon={iconifyIcon ?? 'ph:sparkle-duotone'} width={size * 0.72} height={size * 0.72} color={secondary} />
        </div>
      )}
    </div>
  );
};

/** Subtle animated floating orbs so no background is ever dead still. */
const AmbientOrbs: React.FC<{ color: string; count?: number }> = ({ color, count = 14 }) => {
  const frame = useCurrentFrame();
  return (
    <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
      {Array.from({ length: count }).map((_, i) => {
        const x = ((i * 173 + 80) % 920) + 80 + noise2D(`orb-${i}`, frame / 70, i) * 34;
        const y = ((1920 - ((frame * (1.8 + (i % 4) * 0.6) + i * 210) % 1920)));
        const r = 5 + (i % 4) * 4;
        return <circle key={i} cx={x} cy={y} r={r} fill={color} fillOpacity={0.14 + (i % 3) * 0.06} />;
      })}
    </svg>
  );
};

/**
 * 1. ADAPTIVE MYTH BUSTER (`adaptive-myth-buster`)
 * Works for ANY debunked myth or contrast (food/MSG, sleep, money, psychology, tech, health).
 * A luminous vertical scanner bar sweeps across revealing the real truth & slashing the myth!
 */
export const AdaptiveMythBuster: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
  fps: number;
}> = ({ beat, local, total, fps }) => {
  const frame = useCurrentFrame();
  const pal = moodPalette(beat.mood ?? 'danger', beat.surface, beat.ribbonColors);
  const scanStart = Math.round(total * 0.24);
  const scanEnd = Math.round(total * 0.58);
  const splitPct = interpolate(local, [scanStart, scanEnd], [94, 6], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: MOTION_CURVES.dramaticS,
  });
  const reveal = interpolate(splitPct, [6, 94], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const isRevealed = reveal > 0.5;
  const revPop = spring({ frame: Math.max(0, local - Math.round((scanStart + scanEnd) * 0.45)), fps, config: { damping: 12, stiffness: 200 } });

  return (
    <SceneTransition
      styleType={beat.transition ?? 'color-sweep'}
      local={local}
      total={total}
      ribbonA={pal.ribbonA}
      ribbonB={pal.ribbonB}
      bg="linear-gradient(170deg, #0A192F 0%, #172554 48%, #3B0764 100%)"
    >
      <AmbientOrbs color={isRevealed ? pal.accent : '#38BDF8'} />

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
          gap: 34,
        }}
      >
        {/* LIVE DUAL-WORLD SCANNER STAGE (Topic-Agnostic Iconify / Prop Transform!) */}
        <div
          style={{
            position: 'relative',
            width: '100%',
            height: 430,
            borderRadius: 28,
            overflow: 'hidden',
            boxShadow: '0 26px 60px rgba(0,0,0,0.42)',
            border: '2px solid rgba(255,255,255,0.16)',
          }}
        >
          {/* TRUTH LAYER (Revealed as scanner sweeps across) */}
          <AbsoluteFill
            style={{
              background: pal.bg,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 14,
            }}
          >
            <AdaptiveHeroVisual
              propSrc={beat.propSrc}
              iconifyIcon={beat.rightIcon ?? beat.iconifyIcon ?? 'ph:check-circle-duotone'}
              accent={pal.accent}
              secondary={pal.secondary}
              size={180}
            />
            <div style={{ fontFamily: FONTS.mono, fontSize: 20, fontWeight: 800, letterSpacing: '0.16em', color: pal.secondary }}>
              {beat.tag ?? 'FAKTA SEBENARNYA'}
            </div>
          </AbsoluteFill>

          {/* MYTH LAYER (Clipped away dynamically by sweeping scanner bar) */}
          <AbsoluteFill
            style={{
              background: 'linear-gradient(160deg, #0E2A47 0%, #1D4ED8 100%)',
              clipPath: `inset(0% ${(100 - splitPct).toFixed(1)}% 0% 0%)`,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 14,
            }}
          >
            <AdaptiveHeroVisual
              iconifyIcon={beat.leftIcon ?? 'ph:warning-circle-duotone'}
              accent="#38BDF8"
              secondary="#E0F2FE"
              size={180}
            />
            <div style={{ fontFamily: FONTS.mono, fontSize: 20, fontWeight: 800, letterSpacing: '0.16em', color: '#BAE6FD' }}>
              ANGGAPAN UMUM
            </div>
          </AbsoluteFill>

          {/* Glowing Scanner Laser Curtain */}
          <div
            style={{
              position: 'absolute',
              top: 0,
              bottom: 0,
              left: `${splitPct.toFixed(1)}%`,
              width: 6,
              background: '#FFFFFF',
              boxShadow: `0 0 24px #38BDF8, 0 0 40px ${pal.accent}`,
              transform: 'translateX(-50%)',
            }}
          >
            <div
              style={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                width: 24,
                height: 24,
                borderRadius: '50%',
                background: '#FFFFFF',
                border: `5px solid ${pal.accent}`,
                transform: `translate(-50%, -50%) scale(${(1 + Math.sin(frame / 4) * 0.14).toFixed(3)})`,
              }}
            />
          </div>
        </div>

        {/* Verdict Typography strictly inside Golden Safe Canvas */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ position: 'relative', display: 'inline-block', alignSelf: 'flex-start' }}>
            <span style={{ fontFamily: FONTS.sans, fontSize: 36, fontWeight: 700, color: isRevealed ? 'rgba(226,232,240,0.48)' : '#E0F2FE' }}>
              {beat.leftTitle ?? 'Mitos yang sering dipercaya'}
            </span>
            {isRevealed && (
              <HandDrawnMarker
                kind="strike"
                color="#FF4D6D"
                local={local}
                delay={Math.round((scanStart + scanEnd) * 0.45)}
                width={Math.max(260, Math.min(760, (beat.leftTitle ?? 'Mitos yang sering dipercaya').length * 21))}
                strokeWidth={8}
              />
            )}
          </div>

          <div style={{ overflow: 'hidden' }}>
            <div
              style={{
                fontFamily: FONTS.display,
                fontSize: 84,
                lineHeight: 0.94,
                color: pal.secondary,
                textTransform: 'uppercase',
                transform: `translateY(${((1 - revPop) * 105).toFixed(1)}%)`,
              }}
            >
              {beat.rightTitle ?? beat.title ?? 'FAKTA SEBENARNYA'}
            </div>
          </div>

          {(beat.rightDetail ?? beat.subtitle) && isRevealed && (
            <div style={{ fontFamily: FONTS.sans, fontSize: 27, fontWeight: 600, color: '#F8FAFC', lineHeight: 1.4, opacity: revPop }}>
              {beat.rightDetail ?? beat.subtitle}
            </div>
          )}
        </div>
      </div>
    </SceneTransition>
  );
};

/**
 * 2. ADAPTIVE STAT IMPACT (`adaptive-stat-impact`)
 * Works for ANY number, percentage, rupiah, hours, grams, or year across ANY video topic!
 * Animated rotating sunburst + dynamic Iconify/3D prop hero + rolling odometer + boiling marker loop.
 */
export const AdaptiveStatImpact: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
}> = ({ beat, local, total }) => {
  const frame = useCurrentFrame();
  const pal = moodPalette(beat.mood ?? 'tension', beat.surface, beat.ribbonColors);
  const peakFrame = Math.min(54, Math.round(total * 0.54));
  const roll = interpolate(local, [5, peakFrame], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: MOTION_CURVES.dramaticS,
  });
  const val = Math.round(interpolate(roll, [0, 1], [beat.fromNum ?? 0, beat.toNum ?? 100]));
  const numPop = anticipateIn(local, 5, 18);
  const headIn = staggeredReveal(local, 2, 6, 15);
  const subIn = staggeredReveal(local, 3, 6, 15);

  return (
    <SceneTransition
      styleType={beat.transition ?? 'iris-portal'}
      local={local}
      total={total}
      ribbonA={pal.ribbonA}
      ribbonB={pal.ribbonB}
      bg={pal.bg}
    >
      {/* Slowly rotating subtle radial sunburst */}
      <svg
        width="1400"
        height="1400"
        viewBox="0 0 1400 1400"
        style={{
          position: 'absolute',
          left: '50%',
          top: '44%',
          transform: `translate(-50%, -50%) rotate(${(frame * 0.35) % 360}deg)`,
          opacity: 0.08,
          pointerEvents: 'none',
        }}
      >
        {Array.from({ length: 12 }).map((_, i) => (
          <polygon key={i} points="700,700 650,0 750,0" fill={pal.secondary} transform={`rotate(${i * 30} 700 700)`} />
        ))}
      </svg>

      <AmbientOrbs color={pal.secondary} />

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
          gap: 24,
        }}
      >
        <AdaptiveHeroVisual
          propSrc={beat.propSrc}
          iconifyIcon={beat.iconifyIcon ?? 'ph:chart-line-up-duotone'}
          accent={pal.accent}
          secondary={pal.secondary}
          size={195}
        />

        <div
          style={{
            display: 'flex',
            alignItems: 'baseline',
            justifyContent: 'center',
            gap: 14,
            transform: `scale(${(0.9 + Math.max(0, numPop) * 0.1).toFixed(4)})`,
          }}
        >
          {beat.prefix && (
            <span style={{ fontFamily: FONTS.display, fontSize: 82, color: pal.secondary }}>{beat.prefix}</span>
          )}
          <div style={{ position: 'relative', display: 'inline-block', padding: '0 22px' }}>
            <span
              style={{
                fontFamily: FONTS.display,
                fontSize: 210,
                lineHeight: 0.84,
                color: pal.ink,
                fontVariantNumeric: 'tabular-nums',
                textShadow: pal.isLight ? 'none' : '0 14px 36px rgba(0,0,0,0.45)',
              }}
            >
              {val}
            </span>
            <HandDrawnMarker kind="circle" color={pal.accent} local={local} delay={peakFrame - 8} width={340} height={180} strokeWidth={9} />
          </div>
          {beat.unit && (
            <span style={{ fontFamily: FONTS.display, fontSize: 82, color: pal.secondary }}>{beat.unit}</span>
          )}
        </div>

        {beat.title && (
          <div style={{ overflow: 'hidden' }}>
            <div
              style={{
                fontFamily: FONTS.display,
                fontSize: 84,
                lineHeight: 0.94,
                color: pal.secondary,
                textTransform: 'uppercase',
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
                fontWeight: 600,
                color: pal.muted,
                maxWidth: 700,
                lineHeight: 1.4,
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

/**
 * 3. ADAPTIVE STORY QUOTE (`adaptive-story-quote`)
 * Warm, expressive quote stage for ANY topic (zero hardcoded teacup!).
 * Uses any Iconify emblem / prop + drifting light shafts + animated brush highlighter.
 */
export const AdaptiveStoryQuote: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
}> = ({ beat, local, total }) => {
  const pal = moodPalette(beat.mood, beat.surface ?? 'paper', beat.ribbonColors);
  const markSweep = interpolate(local, [14, 40], [0, 100], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: MOTION_CURVES.expoOut,
  });
  const quoteIn = staggeredReveal(local, 1, 6, 15);
  const subIn = staggeredReveal(local, 2, 7, 15);

  return (
    <SceneTransition
      styleType={beat.transition ?? 'whip-slide'}
      local={local}
      total={total}
      ribbonA={pal.ribbonA}
      ribbonB={pal.ribbonB}
      bg={pal.bg}
    >
      <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
        <polygon points="100,0 520,0 1080,1020 1080,1520" fill={pal.accent} opacity={pal.isLight ? 0.08 : 0.11} />
      </svg>
      <AmbientOrbs color={pal.accent} count={10} />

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
        {(beat.iconifyIcon || beat.propSrc) && (
          <div style={{ alignSelf: 'flex-start', marginLeft: -12 }}>
            <AdaptiveHeroVisual
              propSrc={beat.propSrc}
              iconifyIcon={beat.iconifyIcon ?? 'ph:quotes-duotone'}
              accent={pal.accent}
              secondary={pal.isLight ? pal.accent : pal.secondary}
              size={130}
            />
          </div>
        )}

        <div
          style={{
            fontFamily: FONTS.serif,
            fontStyle: 'italic',
            fontSize: 58,
            lineHeight: 1.24,
            color: pal.ink,
            transform: `translateY(${((1 - quoteIn) * 30).toFixed(1)}px)`,
            opacity: quoteIn,
          }}
        >
          “{beat.title}
          {beat.highlightPhrase ? (
            <>
              {' '}
              <span style={{ position: 'relative', display: 'inline-block', padding: '0 12px' }}>
                <span
                  style={{
                    position: 'absolute',
                    left: 0,
                    bottom: 6,
                    height: '46%',
                    width: `${markSweep}%`,
                    background: pal.secondary,
                    opacity: pal.isLight ? 0.65 : 0.35,
                    zIndex: 0,
                    borderRadius: 6,
                  }}
                />
                <span style={{ position: 'relative', zIndex: 1, fontWeight: 700 }}>{beat.highlightPhrase}”</span>
              </span>
            </>
          ) : (
            '”'
          )}
        </div>

        {beat.subtitle && (
          <div style={{ fontFamily: FONTS.sans, fontSize: 28, fontWeight: 600, color: pal.muted, lineHeight: 1.4, opacity: subIn }}>
            {beat.subtitle}
          </div>
        )}

        {beat.author && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{ width: 38, height: 4, background: pal.accent, borderRadius: 2 }} />
            <span style={{ fontFamily: FONTS.mono, fontSize: 20, fontWeight: 800, color: pal.accent, letterSpacing: '0.12em' }}>
              {beat.author}
            </span>
          </div>
        )}
      </div>
    </SceneTransition>
  );
};

/**
 * 4. ADAPTIVE PROCESS FLOW (`adaptive-process-flow`)
 * Animated cause-and-effect chain or step-by-step mechanism for ANY topic!
 * Glowing energy line flows sequentially through each node as items illuminate with overshoot pop.
 */
export const AdaptiveProcessFlow: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
  fps: number;
}> = ({ beat, local, total, fps }) => {
  const pal = moodPalette(beat.mood, beat.surface, beat.ribbonColors);
  const items = beat.items ?? [
    { label: 'Pemicu Awal', detail: 'Langkah pertama mekanisme' },
    { label: 'Reaksi Proses', detail: 'Perubahan yang terjadi' },
    { label: 'Hasil Akhir', detail: 'Dampak nyata yang dirasakan' },
  ];
  const lineProg = interpolate(local, [8, Math.min(total * 0.72, items.length * 22 + 12)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: MOTION_CURVES.dramaticS,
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
      <AmbientOrbs color={pal.accent} count={10} />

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
          gap: 32,
        }}
      >
        {beat.title && (
          <div style={{ fontFamily: FONTS.display, fontSize: 82, lineHeight: 0.94, color: pal.ink, textTransform: 'uppercase' }}>
            {beat.title}
          </div>
        )}

        <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: 28, paddingLeft: 20 }}>
          {/* Vertical glowing energy rail connecting all nodes */}
          <div style={{ position: 'absolute', left: 52, top: 34, bottom: 34, width: 6, background: 'rgba(255,255,255,0.16)', borderRadius: 6 }}>
            <div
              style={{
                width: '100%',
                height: `${(lineProg * 100).toFixed(1)}%`,
                background: `linear-gradient(180deg, ${pal.accent}, ${pal.secondary})`,
                borderRadius: 6,
                boxShadow: `0 0 18px ${pal.accent}`,
              }}
            />
          </div>

          {items.map((item, i) => {
            const pop = spring({ frame: Math.max(0, local - 8 - i * 16), fps, config: { damping: 12, stiffness: 195 } });
            const nodeColor = item.status === 'bad' ? '#FB7185' : item.status === 'good' ? '#34D399' : pal.secondary;
            return (
              <div
                key={`${item.label}-${i}`}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 24,
                  opacity: Math.min(1, pop * 1.5),
                  transform: `translateX(${((1 - pop) * 44).toFixed(1)}px)`,
                }}
              >
                <div
                  style={{
                    width: 68,
                    height: 68,
                    borderRadius: 20,
                    background: pal.isLight ? '#FFFBEB' : '#0F223D',
                    border: `3px solid ${nodeColor}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                    position: 'relative',
                    zIndex: 2,
                    boxShadow: `0 10px 26px rgba(0,0,0,0.35)`,
                  }}
                >
                  {item.icon ? (
                    <IconifyIcon icon={item.icon} width={36} height={36} color={nodeColor} />
                  ) : (
                    <span style={{ fontFamily: FONTS.display, fontSize: 40, color: nodeColor }}>{i + 1}</span>
                  )}
                </div>
                <div>
                  <div style={{ fontFamily: FONTS.sans, fontSize: 34, fontWeight: 800, color: pal.ink, lineHeight: 1.15 }}>
                    {item.label}
                  </div>
                  {item.detail && (
                    <div style={{ fontFamily: FONTS.sans, fontSize: 23, fontWeight: 600, color: pal.muted, marginTop: 4, lineHeight: 1.35 }}>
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

/**
 * 5. ADAPTIVE LIQUID METER SHIFT (`adaptive-meter-shift`)
 * Topic-agnostic rising or draining sloshing liquid orb/battery/tank (works for sleep, battery, dopamine,
 * budget, cortisol, hydration, productivity — NEVER hardcoded to lungs!).
 */
export const AdaptiveMeterShift: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
}> = ({ beat, local, total }) => {
  const frame = useCurrentFrame();
  const pal = moodPalette(beat.mood ?? 'tension', beat.surface, beat.ribbonColors);
  const fromN = beat.fromNum ?? 85;
  const toN = beat.toNum ?? 30;
  const shift = interpolate(local, [8, Math.min(60, total * 0.56)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: MOTION_CURVES.dramaticS,
  });
  const currentVal = Math.round(interpolate(shift, [0, 1], [fromN, toN]));
  const maxRef = Math.max(fromN, toN);
  const rawPct = beat.unit === '%' || (maxRef <= 100 && maxRef >= 15) ? currentVal : (currentVal / Math.max(1, maxRef)) * 86;
  const pct = Math.max(10, Math.min(94, rawPct));
  const liquidY = interpolate(pct, [0, 100], [310, 45]);
  const waveShift = (frame * 7) % 240;
  const headIn = staggeredReveal(local, 2, 6, 15);
  const subIn = staggeredReveal(local, 3, 6, 15);

  return (
    <SceneTransition
      styleType={beat.transition ?? 'color-sweep'}
      local={local}
      total={total}
      ribbonA={pal.ribbonA}
      ribbonB={pal.ribbonB}
      bg={pal.bg}
    >
      <AmbientOrbs color={pal.accent} />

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
          gap: 24,
          textAlign: 'center',
        }}
      >
        {/* Sloshing Liquid Circular Gauge Vessel + Center Iconify Emblem */}
        <div style={{ position: 'relative', width: 360, height: 360 }}>
          <svg width="360" height="360" viewBox="0 0 360 360" style={{ overflow: 'visible' }}>
            <defs>
              <clipPath id={`orb-clip-${beat.startSec}`}>
                <circle cx="180" cy="180" r="154" />
              </clipPath>
              <linearGradient id={`orb-liq-${beat.startSec}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={pal.secondary} />
                <stop offset="100%" stopColor={pal.accent} />
              </linearGradient>
            </defs>

            <circle cx="180" cy="180" r="158" fill="rgba(255,255,255,0.08)" stroke="rgba(255,255,255,0.28)" strokeWidth="6" />
            <g clipPath={`url(#orb-clip-${beat.startSec})`}>
              <path
                d={`M ${-240 + waveShift} ${liquidY} Q ${-180 + waveShift} ${liquidY - 22}, ${-120 + waveShift} ${liquidY} T ${waveShift} ${liquidY} T ${120 + waveShift} ${liquidY} T ${240 + waveShift} ${liquidY} T ${360 + waveShift} ${liquidY} T ${480 + waveShift} ${liquidY} L 480 380 L -240 380 Z`}
                fill={`url(#orb-liq-${beat.startSec})`}
                opacity="0.88"
              />
            </g>
            <circle cx="180" cy="180" r="158" fill="none" stroke={pal.accent} strokeWidth="7" />
          </svg>

          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
            }}
          >
            {beat.iconifyIcon && <IconifyIcon icon={beat.iconifyIcon} width={54} height={54} color="#FFFFFF" />}
            <div style={{ fontFamily: FONTS.display, fontSize: 136, lineHeight: 0.86, color: '#FFFFFF', fontVariantNumeric: 'tabular-nums', textShadow: '0 8px 24px rgba(0,0,0,0.45)' }}>
              {currentVal}
              <span style={{ fontSize: 54 }}>{beat.unit ?? '%'}</span>
            </div>
          </div>
        </div>

        {beat.title && (
          <div style={{ overflow: 'hidden' }}>
            <div style={{ fontFamily: FONTS.display, fontSize: 84, lineHeight: 0.94, color: pal.secondary, textTransform: 'uppercase', transform: `translateY(${((1 - headIn) * 105).toFixed(1)}%)` }}>
              {beat.title}
            </div>
          </div>
        )}

        {beat.subtitle && (
          <div style={{ overflow: 'hidden' }}>
            <div style={{ fontFamily: FONTS.sans, fontSize: 28, fontWeight: 600, color: pal.muted, maxWidth: 680, lineHeight: 1.4, transform: `translateY(${((1 - subIn) * 105).toFixed(1)}%)` }}>
              {beat.subtitle}
            </div>
          </div>
        )}
      </div>
    </SceneTransition>
  );
};

/**
 * 6. ADAPTIVE DUEL COMPARE (`adaptive-duel-compare`)
 * High-impact 2-side contrast (Before vs After, Habit A vs Habit B, Option 1 vs Option 2).
 */
export const AdaptiveDuelCompare: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
  fps: number;
}> = ({ beat, local, total, fps }) => {
  const pal = moodPalette(beat.mood, beat.surface, beat.ribbonColors);
  const topPop = spring({ frame: Math.max(0, local - 6), fps, config: { damping: 13, stiffness: 195 } });
  const vsPop = spring({ frame: Math.max(0, local - 14), fps, config: { damping: 10, stiffness: 230 } });
  const botPop = spring({ frame: Math.max(0, local - 20), fps, config: { damping: 13, stiffness: 195 } });

  return (
    <SceneTransition
      styleType={beat.transition ?? 'shutter-split'}
      local={local}
      total={total}
      ribbonA={pal.ribbonA}
      ribbonB={pal.ribbonB}
      bg={pal.bg}
    >
      <AmbientOrbs color={pal.secondary} count={10} />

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
          gap: 24,
        }}
      >
        {beat.title && (
          <div style={{ fontFamily: FONTS.display, fontSize: 78, lineHeight: 0.94, color: pal.ink, textTransform: 'uppercase', textAlign: 'center' }}>
            {beat.title}
          </div>
        )}

        {/* Option A */}
        <div
          style={{
            padding: '32px 34px',
            borderRadius: 24,
            background: 'rgba(244, 63, 94, 0.16)',
            border: '2.5px solid #FB7185',
            display: 'flex',
            alignItems: 'center',
            gap: 24,
            transform: `translateX(${((1 - topPop) * -110).toFixed(1)}px)`,
            opacity: topPop,
          }}
        >
          <div style={{ flexShrink: 0 }}>
            <IconifyIcon icon={beat.leftIcon ?? 'ph:x-circle-duotone'} width={64} height={64} color="#FB7185" />
          </div>
          <div>
            <div style={{ fontFamily: FONTS.sans, fontSize: 34, fontWeight: 800, color: '#FFFFFF' }}>{beat.leftTitle}</div>
            {beat.leftDetail && <div style={{ fontFamily: FONTS.sans, fontSize: 23, color: '#FECDD3', marginTop: 4 }}>{beat.leftDetail}</div>}
          </div>
        </div>

        {/* Dynamic VS Clash Pill */}
        <div
          style={{
            alignSelf: 'center',
            padding: '6px 26px',
            borderRadius: 999,
            background: pal.secondary,
            color: '#111214',
            fontFamily: FONTS.display,
            fontSize: 44,
            letterSpacing: '0.08em',
            transform: `scale(${(0.6 + vsPop * 0.4).toFixed(3)}) rotate(-3deg)`,
            opacity: vsPop,
          }}
        >
          VS
        </div>

        {/* Option B */}
        <div
          style={{
            padding: '32px 34px',
            borderRadius: 24,
            background: 'rgba(16, 185, 129, 0.18)',
            border: '2.5px solid #34D399',
            display: 'flex',
            alignItems: 'center',
            gap: 24,
            transform: `translateX(${((1 - botPop) * 110).toFixed(1)}px)`,
            opacity: botPop,
          }}
        >
          <div style={{ flexShrink: 0 }}>
            <IconifyIcon icon={beat.rightIcon ?? 'ph:check-circle-duotone'} width={64} height={64} color="#34D399" />
          </div>
          <div>
            <div style={{ fontFamily: FONTS.sans, fontSize: 34, fontWeight: 800, color: '#FFFFFF' }}>{beat.rightTitle}</div>
            {beat.rightDetail && <div style={{ fontFamily: FONTS.sans, fontSize: 23, color: '#D1FAE5', marginTop: 4 }}>{beat.rightDetail}</div>}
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
  const pal = moodPalette(beat.mood, beat.surface, beat.ribbonColors);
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
