import React, { useEffect, useState } from 'react';
import { Lottie, type LottieAnimationData } from '@remotion/lottie';
import {
  AbsoluteFill,
  Easing,
  continueRender,
  delayRender,
  interpolate,
  spring,
  staticFile,
  useVideoConfig,
} from 'remotion';
import { FONTS } from '../themes';
import type { OverlayBeat, SceneMood } from '../types';
import { MOTION_CURVES, staggeredReveal } from './MotionPhysics';
import { RemotionIcon } from './RemotionIcon';
import { SceneTransition } from './SceneTransition';

const lottieCache = new Map<string, LottieAnimationData>();

const resolveLottieUrl = (src?: string) => {
  if (!src) return undefined;
  if (src.startsWith('http://') || src.startsWith('https://')) return src;
  return staticFile(src.replace(/^\/+/, ''));
};

/**
 * Frame-accurate Remotion Lottie loader with delayRender() & in-memory caching.
 * Guarantees zero blank frames in headless Chromium renders.
 */
export const LivingLottieIcon: React.FC<{
  src?: string;
  size?: number;
  playbackRate?: number;
  loop?: boolean;
  style?: React.CSSProperties;
}> = ({ src, size = 180, playbackRate = 1, loop = true, style }) => {
  const url = resolveLottieUrl(src);
  const [data, setData] = useState<LottieAnimationData | null>(() =>
    url && lottieCache.has(url) ? lottieCache.get(url)! : null,
  );

  useEffect(() => {
    if (!url) return;
    if (lottieCache.has(url)) {
      setData(lottieCache.get(url)!);
      return;
    }
    const handle = delayRender(`Loading Lottie ${url}`);
    let cancelled = false;
    fetch(url)
      .then((r) => r.json())
      .then((json: LottieAnimationData) => {
        lottieCache.set(url, json);
        if (!cancelled) setData(json);
      })
      .catch(() => {
        // Soft fallback if network/asset unavailable
      })
      .finally(() => {
        continueRender(handle);
      });
    return () => {
      cancelled = true;
    };
  }, [url]);

  if (!data) return null;
  return (
    <div style={{ width: size, height: size, display: 'flex', alignItems: 'center', justifyContent: 'center', ...style }}>
      <Lottie
        animationData={data}
        loop={loop}
        playbackRate={playbackRate}
        style={{ width: size, height: size }}
      />
    </div>
  );
};

function livingPalette(mood?: SceneMood, surface?: OverlayBeat['surface'], ribbons?: [string, string]) {
  if (surface === 'paper' || surface === 'white') {
    const accent = mood === 'danger' ? '#DC2626' : mood === 'victory' ? '#0D9488' : mood === 'tension' ? '#D97706' : '#C8553D';
    return {
      isLight: true,
      bg: surface === 'white' ? '#F8F9FB' : '#F4EFE6',
      bgGrad: surface === 'white'
        ? 'radial-gradient(circle at 50% 30%, #FFFFFF 0%, #EFF2F7 100%)'
        : 'radial-gradient(circle at 50% 28%, #FAF6EE 0%, #EFE6D6 65%, #E5D9C3 100%)',
      panel: '#FFFFFF',
      panelSoft: 'rgba(20, 21, 24, 0.05)',
      border: 'rgba(20, 21, 24, 0.14)',
      ink: '#141518',
      muted: '#57534E',
      accent,
      secondary: mood === 'danger' ? '#F59E0B' : '#1F5673',
      ribbonA: ribbons?.[0] ?? accent,
      ribbonB: ribbons?.[1] ?? '#141518',
    };
  }
  const accent =
    mood === 'danger' ? '#F43F5E'
    : mood === 'victory' ? '#10B981'
    : mood === 'tension' ? '#F59E0B'
    : '#38BDF8';
  const secondary = mood === 'danger' ? '#F5C56B' : mood === 'victory' ? '#F5C56B' : '#F59E0B';
  return {
    isLight: false,
    bg: '#0B0D12',
    bgGrad:
      mood === 'danger'
        ? 'radial-gradient(circle at 50% 30%, #270A12 0%, #0D090C 62%, #070608 100%)'
        : mood === 'victory'
          ? 'radial-gradient(circle at 50% 30%, #0B241E 0%, #0A0E12 64%, #06080A 100%)'
          : 'radial-gradient(circle at 50% 30%, #101D33 0%, #0A0D14 64%, #06080C 100%)',
    panel: 'rgba(20, 22, 30, 0.92)',
    panelSoft: 'rgba(255, 255, 255, 0.06)',
    border: 'rgba(255, 255, 255, 0.14)',
    ink: '#F8FAFC',
    muted: '#A1A8B8',
    accent,
    secondary,
    ribbonA: ribbons?.[0] ?? accent,
    ribbonB: ribbons?.[1] ?? secondary,
  };
}

/** Living animated geometric wave & moving dot-matrix backdrop (never a dead static wallpaper). */
const AnimatedKineticBg: React.FC<{
  pal: ReturnType<typeof livingPalette>;
  local: number;
  fps: number;
}> = ({ pal, local, fps }) => {
  const t = local / Math.max(1, fps);
  const gridShiftY = (t * 28) % 64;
  const ringR1 = 220 + ((t * 95) % 440);
  const ringO1 = Math.max(0, 1 - (ringR1 - 220) / 440) * (pal.isLight ? 0.14 : 0.2);
  const ringR2 = 220 + (((t + 2.2) * 95) % 440);
  const ringO2 = Math.max(0, 1 - (ringR2 - 220) / 440) * (pal.isLight ? 0.14 : 0.2);

  return (
    <AbsoluteFill style={{ background: pal.bgGrad, overflow: 'hidden' }}>
      {/* Slowly scrolling editorial coordinate grid */}
      <div
        style={{
          position: 'absolute',
          inset: -64,
          backgroundImage: pal.isLight
            ? 'linear-gradient(to right, rgba(20,21,24,0.045) 1px, transparent 1px), linear-gradient(to bottom, rgba(20,21,24,0.045) 1px, transparent 1px)'
            : 'linear-gradient(to right, rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.04) 1px, transparent 1px)',
          backgroundSize: '64px 64px',
          transform: `translateY(${gridShiftY.toFixed(1)}px)`,
        }}
      />
      {/* Continuously expanding living radar ripples + undulating horizon wave */}
      <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
        <circle cx={540} cy={820} r={ringR1} fill="none" stroke={pal.accent} strokeWidth={2.5} opacity={ringO1} />
        <circle cx={540} cy={820} r={ringR2} fill="none" stroke={pal.secondary} strokeWidth={2} opacity={ringO2} />
        <path
          d={`M 0 1440 Q 270 ${(1380 + Math.sin(t * 2.4) * 36).toFixed(1)} 540 1440 T 1080 1440`}
          fill="none"
          stroke={pal.accent}
          strokeOpacity={pal.isLight ? 0.18 : 0.24}
          strokeWidth={3}
        />
        <path
          d={`M 0 1485 Q 270 ${(1535 + Math.cos(t * 2.1) * 30).toFixed(1)} 540 1485 T 1080 1485`}
          fill="none"
          stroke={pal.secondary}
          strokeOpacity={pal.isLight ? 0.14 : 0.18}
          strokeWidth={2}
        />
      </svg>
    </AbsoluteFill>
  );
};

/**
 * 1. LIVING SEARCH & DOSSIER SCAN (`living-search-scan`)
 * Real animated typing in a live search bar -> animated cursor click -> progress sweep ->
 * cascading dossier results scanned by a moving laser beam + live Lottie animation + final verdict stamp slam.
 */
export const LivingSearchScan: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
  fps: number;
}> = ({ beat, local, total, fps }) => {
  const pal = livingPalette(beat.mood ?? 'danger', beat.surface, beat.ribbonColors);
  const query = beat.query ?? beat.title ?? 'Searching data...';
  const items = (beat.items ?? []).slice(0, 3);

  const headIn = staggeredReveal(local, 0, 0, 14);
  const typeEnd = Math.max(18, Math.round(total * 0.34));
  const typedChars = Math.round(
    interpolate(local, [5, typeEnd], [0, query.length], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    }),
  );
  const caretOn = Math.floor(local / Math.max(4, Math.round(fps * 0.22))) % 2 === 0;
  const searchProgress = interpolate(local, [typeEnd - 2, Math.round(total * 0.52)], [0, 100], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const scanY = interpolate(local, [Math.round(total * 0.36), Math.round(total * 0.78)], [0, 420], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const scanVisible = local >= Math.round(total * 0.36) && local <= Math.round(total * 0.8);

  const stampStart = Math.round(total * 0.66);
  const stampPop = spring({
    frame: Math.max(0, local - stampStart),
    fps,
    config: { damping: 11, stiffness: 240, mass: 0.7 },
  });
  const showStamp = local >= stampStart;

  return (
    <SceneTransition
      styleType={beat.transition ?? 'shutter-split'}
      local={local}
      total={total}
      ribbonA={pal.ribbonA}
      ribbonB={pal.ribbonB}
      bg={pal.bg}
    >
      <AnimatedKineticBg pal={pal} local={local} fps={fps} />

      <div
        style={{
          position: 'absolute',
          left: 88,
          right: 110,
          top: 255,
          display: 'flex',
          flexDirection: 'column',
          gap: 24,
        }}
      >
        {/* Header row with live frame-synced Lottie character/icon */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 20,
            opacity: headIn,
            transform: `translateY(${((1 - headIn) * 18).toFixed(1)}px)`,
          }}
        >
          <div style={{ flex: 1 }}>
            <div style={{ fontFamily: FONTS.mono, fontSize: 20, fontWeight: 800, letterSpacing: '0.2em', color: pal.accent, textTransform: 'uppercase' }}>
              {beat.tag ?? 'LIVE SEARCH SCAN'}
            </div>
            <div style={{ fontFamily: FONTS.display, fontSize: 54, fontWeight: 800, lineHeight: 1.02, color: pal.ink, marginTop: 6, textTransform: 'uppercase' }}>
              {beat.title ?? 'CARI BAHAN'}
            </div>
          </div>
          {beat.lottieSrc && <LivingLottieIcon src={beat.lottieSrc} size={132} playbackRate={1.15} />}
        </div>

        {/* Live Interactive Search Bar with character-by-character typing */}
        <div
          style={{
            background: pal.panel,
            borderRadius: 22,
            border: `2px solid ${pal.accent}88`,
            boxShadow: pal.isLight ? '0 18px 40px rgba(0,0,0,0.09)' : `0 20px 44px rgba(0,0,0,0.55), 0 0 28px ${pal.accent}22`,
            overflow: 'hidden',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '22px 26px' }}>
            <RemotionIcon icon="mdi:magnify" width={36} height={36} color={pal.accent} />
            <div style={{ flex: 1, fontFamily: FONTS.mono, fontSize: 28, fontWeight: 700, color: pal.ink, whiteSpace: 'nowrap', overflow: 'hidden' }}>
              {query.slice(0, typedChars)}
              <span style={{ color: pal.accent, opacity: caretOn ? 1 : 0 }}>|</span>
            </div>
            <div
              style={{
                padding: '10px 20px',
                borderRadius: 12,
                background: local >= typeEnd ? pal.accent : pal.panelSoft,
                color: local >= typeEnd ? '#FFFFFF' : pal.muted,
                fontFamily: FONTS.mono,
                fontSize: 18,
                fontWeight: 800,
                letterSpacing: '0.08em',
                transform: `scale(${local >= typeEnd && local < typeEnd + 5 ? 0.92 : 1})`,
              }}
            >
              CARI
            </div>
          </div>
          {/* Animated loading sweep bar */}
          <div style={{ height: 5, background: pal.panelSoft, width: '100%' }}>
            <div style={{ width: `${searchProgress.toFixed(1)}%`, height: '100%', background: `linear-gradient(90deg, ${pal.secondary}, ${pal.accent})` }} />
          </div>
        </div>

        {/* Cascading Dossier Results + Optical Laser Scanline */}
        <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: 16, marginTop: 4 }}>
          {items.map((item, idx) => {
            const rowStart = Math.round(total * (0.35 + idx * 0.1));
            const rowPop = spring({
              frame: Math.max(0, local - rowStart),
              fps,
              config: { damping: 14, stiffness: 180, mass: 0.7 },
            });
            const isVisible = local >= rowStart;
            const badgeColor =
              item.status === 'bad' || item.status === 'strike'
                ? '#EF4444'
                : item.status === 'good'
                  ? '#10B981'
                  : pal.secondary;

            return (
              <div
                key={`${item.label}-${idx}`}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 18,
                  padding: '22px 26px',
                  borderRadius: 18,
                  background: pal.panel,
                  border: `1.5px solid ${pal.border}`,
                  boxShadow: pal.isLight ? '0 10px 26px rgba(0,0,0,0.06)' : '0 14px 30px rgba(0,0,0,0.4)',
                  opacity: isVisible ? Math.min(1, rowPop * 1.4) : 0,
                  transform: `translateX(${((1 - rowPop) * 56).toFixed(1)}px)`,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                  <div
                    style={{
                      width: 52,
                      height: 52,
                      borderRadius: 14,
                      background: `${badgeColor}1F`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <RemotionIcon icon={item.icon ?? 'mdi:file-document-outline'} width={28} height={28} color={badgeColor} />
                  </div>
                  <div>
                    <div style={{ fontFamily: FONTS.sans, fontSize: 28, fontWeight: 800, color: pal.ink }}>
                      {item.label}
                    </div>
                    {item.detail && (
                      <div style={{ fontFamily: FONTS.sans, fontSize: 21, fontWeight: 500, color: pal.muted, marginTop: 3 }}>
                        {item.detail}
                      </div>
                    )}
                  </div>
                </div>
                {item.time && (
                  <div
                    style={{
                      padding: '7px 14px',
                      borderRadius: 10,
                      background: `${badgeColor}22`,
                      border: `1.5px solid ${badgeColor}88`,
                      fontFamily: FONTS.mono,
                      fontSize: 18,
                      fontWeight: 800,
                      color: badgeColor,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {item.time}
                  </div>
                )}
              </div>
            );
          })}

          {/* Moving optical laser scan beam */}
          {scanVisible && (
            <div
              style={{
                position: 'absolute',
                left: -12,
                right: -12,
                top: scanY,
                height: 4,
                background: pal.accent,
                boxShadow: `0 0 24px 6px ${pal.accent}AA`,
                borderRadius: 4,
                pointerEvents: 'none',
              }}
            />
          )}
        </div>

        {/* Final Verdict Stamp Slam */}
        {beat.highlightPhrase && showStamp && (
          <div
            style={{
              marginTop: 14,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              textAlign: 'center',
              transform: `scale(${(1.45 - stampPop * 0.45).toFixed(4)}) rotate(-2.2deg)`,
              opacity: Math.min(1, stampPop * 1.6),
            }}
          >
            <div
              style={{
                padding: '14px 34px',
                borderRadius: 14,
                background: pal.accent,
                color: '#FFFFFF',
                fontFamily: FONTS.display,
                fontSize: 42,
                fontWeight: 800,
                letterSpacing: '0.03em',
                textTransform: 'uppercase',
                boxShadow: `0 18px 42px ${pal.accent}55`,
              }}
            >
              {beat.highlightPhrase}
            </div>
            {beat.subtitle && (
              <div style={{ fontFamily: FONTS.serif, fontStyle: 'italic', fontSize: 30, fontWeight: 700, color: pal.ink, marginTop: 14 }}>
                {beat.subtitle}
              </div>
            )}
          </div>
        )}
      </div>
    </SceneTransition>
  );
};

/**
 * 2. LIVING RULE-BREAKER & SWITCH OVERRIDE (`living-rule-breaker`)
 * Interactive checklist rules animate in with locked red switches -> bold animated diagonal slash breaks through ->
 * final verdict flips ON with live vector Lottie animation.
 */
export const LivingRuleBreaker: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
  fps: number;
}> = ({ beat, local, total, fps }) => {
  const pal = livingPalette(beat.mood ?? 'danger', beat.surface, beat.ribbonColors);
  const items = (beat.items ?? []).slice(0, 3);
  const headIn = staggeredReveal(local, 0, 0, 14);
  const breakStart = Math.round(total * 0.48);
  const breakP = interpolate(local, [breakStart, breakStart + 14], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: MOTION_CURVES.expoOut,
  });
  const verdictStart = Math.round(total * 0.56);
  const verdictPop = spring({
    frame: Math.max(0, local - verdictStart),
    fps,
    config: { damping: 12, stiffness: 200, mass: 0.72 },
  });

  return (
    <SceneTransition
      styleType={beat.transition ?? 'whip-slide'}
      local={local}
      total={total}
      ribbonA={pal.ribbonA}
      ribbonB={pal.ribbonB}
      bg={pal.bg}
    >
      <AnimatedKineticBg pal={pal} local={local} fps={fps} />

      <div style={{ position: 'absolute', left: 88, right: 110, top: 260, display: 'flex', flexDirection: 'column', gap: 22 }}>
        <div style={{ opacity: headIn, transform: `translateY(${((1 - headIn) * 16).toFixed(1)}px)` }}>
          <div style={{ fontFamily: FONTS.mono, fontSize: 20, fontWeight: 800, letterSpacing: '0.2em', color: pal.secondary, textTransform: 'uppercase' }}>
            {beat.tag ?? 'ATURAN VS REALITA'}
          </div>
          <div style={{ fontFamily: FONTS.display, fontSize: 58, fontWeight: 800, lineHeight: 1.0, color: pal.ink, marginTop: 8, textTransform: 'uppercase' }}>
            {beat.title ?? "DO'S & DON'TS"}
          </div>
        </div>

        {/* Rule checklist rows with animated switches + diagonal break slash */}
        <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: 16 }}>
          {items.map((item, idx) => {
            const rowIn = spring({
              frame: Math.max(0, local - (6 + idx * 7)),
              fps,
              config: { damping: 15, stiffness: 200, mass: 0.7 },
            });
            const dimmed = 1 - breakP * 0.58;
            return (
              <div
                key={`${item.label}-${idx}`}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '22px 26px',
                  borderRadius: 18,
                  background: pal.panel,
                  border: `1.5px solid ${pal.border}`,
                  opacity: Math.min(1, rowIn * 1.4) * dimmed,
                  transform: `translateY(${((1 - rowIn) * 28).toFixed(1)}px)`,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                  <RemotionIcon icon={item.icon ?? 'mdi:cancel'} width={32} height={32} color="#EF4444" />
                  <span
                    style={{
                      fontFamily: FONTS.sans,
                      fontSize: 30,
                      fontWeight: 800,
                      color: pal.ink,
                      textDecoration: breakP > 0.4 ? 'line-through' : 'none',
                      textDecorationColor: '#EF4444',
                      textDecorationThickness: '4px',
                    }}
                  >
                    {item.label}
                  </span>
                </div>
                {/* Animated toggle flipping OFF as rule breaks */}
                <div
                  style={{
                    width: 74,
                    height: 40,
                    borderRadius: 999,
                    background: breakP > 0.35 ? '#334155' : '#EF4444',
                    padding: 4,
                    display: 'flex',
                    alignItems: 'center',
                  }}
                >
                  <div
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: '50%',
                      background: '#FFFFFF',
                      transform: `translateX(${((1 - breakP) * 34).toFixed(1)}px)`,
                    }}
                  />
                </div>
              </div>
            );
          })}

          {/* Sweeping diagonal slash across broken rules */}
          {breakP > 0 && (
            <svg width="882" height="360" viewBox="0 0 882 360" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
              <line
                x1={30}
                y1={320}
                x2={30 + breakP * 820}
                y2={320 - breakP * 290}
                stroke={pal.accent}
                strokeWidth={11}
                strokeLinecap="round"
                opacity={0.92}
              />
            </svg>
          )}
        </div>

        {/* Verdict Hero with live frame-synced Lottie animation */}
        {local >= verdictStart && (
          <div
            style={{
              marginTop: 18,
              display: 'flex',
              alignItems: 'center',
              gap: 24,
              padding: '26px 30px',
              borderRadius: 24,
              background: pal.panel,
              border: `2.5px solid ${pal.secondary}`,
              boxShadow: `0 22px 48px rgba(0,0,0,0.52)`,
              opacity: Math.min(1, verdictPop * 1.5),
              transform: `scale(${(0.84 + verdictPop * 0.16).toFixed(4)}) translateY(${((1 - verdictPop) * 28).toFixed(1)}px)`,
            }}
          >
            {beat.lottieSrc && <LivingLottieIcon src={beat.lottieSrc} size={134} playbackRate={1.15} />}
            <div style={{ flex: 1 }}>
              <div style={{ fontFamily: FONTS.display, fontSize: 44, fontWeight: 800, lineHeight: 1.04, color: pal.secondary, textTransform: 'uppercase' }}>
                {beat.highlightPhrase ?? 'LEPAS AJA!'}
              </div>
              {beat.subtitle && (
                <div style={{ fontFamily: FONTS.serif, fontStyle: 'italic', fontSize: 28, fontWeight: 700, color: pal.ink, marginTop: 8, lineHeight: 1.3 }}>
                  {beat.subtitle}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </SceneTransition>
  );
};

/**
 * 3. LIVING LOTTIE KINETIC STAGE (`living-lottie-stage`)
 * Living animated equalizer/wave backdrop + large frame-synced vector Lottie animation +
 * word-by-word kinetic typography reveal. Zero static images!
 */
export const LivingLottieStage: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
  fps: number;
}> = ({ beat, local, total, fps }) => {
  const pal = livingPalette(beat.mood ?? 'victory', beat.surface, beat.ribbonColors);
  const headIn = staggeredReveal(local, 0, 0, 14);
  const lottiePop = spring({ frame: Math.max(0, local - 4), fps, config: { damping: 13, stiffness: 170, mass: 0.7 } });
  const words = (beat.title ?? '').split(/\s+/).filter(Boolean);
  const hiStart = Math.round(total * 0.42);
  const hiPop = spring({ frame: Math.max(0, local - hiStart), fps, config: { damping: 12, stiffness: 210, mass: 0.65 } });
  const t = local / Math.max(1, fps);

  return (
    <SceneTransition
      styleType={beat.transition ?? 'iris-portal'}
      local={local}
      total={total}
      ribbonA={pal.ribbonA}
      ribbonB={pal.ribbonB}
      bg={pal.bg}
    >
      <AnimatedKineticBg pal={pal} local={local} fps={fps} />

      <div
        style={{
          position: 'absolute',
          left: 88,
          right: 110,
          top: 280,
          bottom: 530,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          gap: 28,
        }}
      >
        {beat.tag && (
          <div style={{ fontFamily: FONTS.mono, fontSize: 21, fontWeight: 800, letterSpacing: '0.22em', color: pal.accent, textTransform: 'uppercase', opacity: headIn }}>
            {beat.tag}
          </div>
        )}

        {/* Large live frame-synced vector Lottie animation */}
        <div
          style={{
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transform: `scale(${(0.7 + lottiePop * 0.3).toFixed(4)})`,
            opacity: Math.min(1, lottiePop * 1.5),
          }}
        >
          <div
            style={{
              position: 'absolute',
              width: 310,
              height: 310,
              borderRadius: '50%',
              background: `radial-gradient(circle, ${pal.accent}38 0%, transparent 72%)`,
              transform: `scale(${(1 + Math.sin(t * 4) * 0.08).toFixed(3)})`,
            }}
          />
          <LivingLottieIcon src={beat.lottieSrc} size={290} playbackRate={1.1} />
        </div>

        {/* Word-by-word kinetic setup line */}
        {words.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '6px 14px', maxWidth: 820 }}>
            {words.map((w, idx) => {
              const wp = spring({ frame: Math.max(0, local - (8 + idx * 4)), fps, config: { damping: 14, stiffness: 220, mass: 0.65 } });
              return (
                <span
                  key={`${w}-${idx}`}
                  style={{
                    fontFamily: FONTS.display,
                    fontSize: 56,
                    fontWeight: 800,
                    color: pal.ink,
                    lineHeight: 1.08,
                    display: 'inline-block',
                    opacity: Math.min(1, wp * 1.5),
                    transform: `translateY(${((1 - wp) * 24).toFixed(1)}px)`,
                  }}
                >
                  {w}
                </span>
              );
            })}
          </div>
        )}

        {/* Highlight punchline */}
        {beat.highlightPhrase && local >= hiStart && (
          <div
            style={{
              fontFamily: FONTS.serif,
              fontStyle: 'italic',
              fontSize: 58,
              fontWeight: 800,
              color: pal.secondary,
              lineHeight: 1.08,
              padding: '8px 26px',
              borderRadius: 14,
              background: `${pal.accent}22`,
              borderBottom: `4px solid ${pal.accent}`,
              transform: `scale(${(0.82 + hiPop * 0.18).toFixed(4)})`,
              opacity: Math.min(1, hiPop * 1.6),
            }}
          >
            {beat.highlightPhrase}
          </div>
        )}

        {beat.subtitle && (
          <div style={{ fontFamily: FONTS.sans, fontSize: 26, fontWeight: 600, color: pal.muted, maxWidth: 740, opacity: hiPop }}>
            {beat.subtitle}
          </div>
        )}
      </div>
    </SceneTransition>
  );
};

/**
 * 4. LIVING LOTTIE REACTION BADGE (`living-lottie-badge`)
 * Non-blocking moving vector Lottie reaction + crisp borderless kinetic label in top negative space above live speaker!
 */
export const LivingLottieBadge: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
  fps: number;
}> = ({ beat, local, total, fps }) => {
  const pal = livingPalette(beat.mood ?? 'danger', 'dark', beat.ribbonColors);
  const pop = spring({ frame: local, fps, config: { damping: 13, stiffness: 210, mass: 0.65 } });
  const exit = interpolate(total - local, [0, 10], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const isRight = (beat.anchorX ?? 88) > 540;
  const topY = beat.targetY ?? 155;

  return (
    <div
      style={{
        position: 'absolute',
        top: topY,
        left: isRight ? undefined : 76,
        right: isRight ? 88 : undefined,
        display: 'flex',
        flexDirection: isRight ? 'row-reverse' : 'row',
        alignItems: 'center',
        gap: 14,
        opacity: Math.min(1, pop * 1.5) * exit,
        transform: `translateY(${((1 - pop) * -22).toFixed(1)}px) scale(${(0.84 + pop * 0.16).toFixed(4)})`,
        zIndex: 28,
        pointerEvents: 'none',
      }}
    >
      <LivingLottieIcon src={beat.lottieSrc} size={108} playbackRate={1.15} />
      <div style={{ textAlign: isRight ? 'right' : 'left' }}>
        {beat.title && (
          <div
            style={{
              fontFamily: FONTS.mono,
              fontSize: 21,
              fontWeight: 800,
              letterSpacing: '0.14em',
              color: '#F5C56B',
              textTransform: 'uppercase',
              WebkitTextStroke: '2.5px rgba(0,0,0,0.85)',
              paintOrder: 'stroke fill',
              textShadow: '0 4px 14px rgba(0,0,0,0.92)',
            }}
          >
            {beat.title}
          </div>
        )}
        {beat.highlightPhrase && (
          <div
            style={{
              fontFamily: FONTS.display,
              fontSize: 38,
              fontWeight: 800,
              color: '#FFFFFF',
              textTransform: 'uppercase',
              lineHeight: 1.05,
              WebkitTextStroke: '3px rgba(0,0,0,0.88)',
              paintOrder: 'stroke fill',
              textShadow: `0 6px 20px rgba(0,0,0,0.92), 0 0 18px ${pal.accent}55`,
            }}
          >
            {beat.highlightPhrase}
          </div>
        )}
      </div>
    </div>
  );
};
