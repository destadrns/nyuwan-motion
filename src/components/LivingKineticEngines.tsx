import React, { useEffect, useState } from 'react';
import { Lottie, type LottieAnimationData } from '@remotion/lottie';
import {
  AbsoluteFill,
  Easing,
  Img,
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
 * Automatically inverts monochrome MIT `useAnimations` (`ua-*`) icons on dark surfaces so all 302 icons stay crisp!
 */
export const LivingLottieIcon: React.FC<{
  src?: string;
  size?: number;
  playbackRate?: number;
  loop?: boolean;
  onDark?: boolean;
  style?: React.CSSProperties;
}> = ({ src, size = 180, playbackRate = 1, loop = true, onDark = true, style }) => {
  const url = resolveLottieUrl(src);
  const isMonoUseAnim = Boolean(src && /(^|\/)ua-[^/]+\.json$/i.test(src));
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
  const monoFilter = isMonoUseAnim && onDark ? 'invert(1) brightness(1.18)' : undefined;
  return (
    <div style={{ width: size, height: size, display: 'flex', alignItems: 'center', justifyContent: 'center', filter: monoFilter, ...style }}>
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

/** Living animated geometric wave, subtle contextual photo blend & moving dot-matrix backdrop (never a dead static wallpaper or empty void). */
const AnimatedKineticBg: React.FC<{
  pal: ReturnType<typeof livingPalette>;
  local: number;
  fps: number;
  bgSrc?: string;
}> = ({ pal, local, fps, bgSrc }) => {
  const t = local / Math.max(1, fps);
  const gridShiftY = (t * 28) % 64;
  const ringR1 = 220 + ((t * 95) % 440);
  const ringO1 = Math.max(0, 1 - (ringR1 - 220) / 440) * (pal.isLight ? 0.14 : 0.2);
  const ringR2 = 220 + (((t + 2.2) * 95) % 440);
  const ringO2 = Math.max(0, 1 - (ringR2 - 220) / 440) * (pal.isLight ? 0.14 : 0.2);
  const bgUrl = bgSrc ? resolveLottieUrl(bgSrc) : undefined;
  const kb = 1.04 + Math.min(0.08, t * 0.018);

  return (
    <AbsoluteFill style={{ background: pal.bgGrad, overflow: 'hidden' }}>
      {/* Optional contextual documentary photo blended subtly behind the stage for rich topic grounding */}
      {bgUrl && (
        <Img
          src={bgUrl}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            opacity: pal.isLight ? 0.13 : 0.22,
            filter: 'blur(3px) saturate(0.85)',
            transform: `scale(${kb.toFixed(4)})`,
          }}
        />
      )}
      {bgUrl && (
        <AbsoluteFill
          style={{
            background: pal.isLight
              ? 'radial-gradient(circle at 50% 45%, rgba(244,239,230,0.68) 0%, rgba(244,239,230,0.92) 100%)'
              : 'radial-gradient(circle at 50% 45%, rgba(10,12,18,0.52) 0%, rgba(7,8,12,0.88) 100%)',
          }}
        />
      )}
      {/* Soft ambient focal spotlight behind optical center */}
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: '44%',
          width: 780,
          height: 780,
          transform: 'translate(-50%, -50%)',
          borderRadius: '50%',
          background: `radial-gradient(circle, ${pal.accent}${pal.isLight ? '16' : '22'} 0%, transparent 68%)`,
          pointerEvents: 'none',
        }}
      />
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
        <circle cx={540} cy={860} r={ringR1} fill="none" stroke={pal.accent} strokeWidth={2.5} opacity={ringO1} />
        <circle cx={540} cy={860} r={ringR2} fill="none" stroke={pal.secondary} strokeWidth={2} opacity={ringO2} />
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
      <AnimatedKineticBg pal={pal} local={local} fps={fps} bgSrc={beat.bgSrc} />

      <div
        style={{
          position: 'absolute',
          left: 88,
          right: 108,
          top: 220,
          bottom: 470,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: 26,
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
          {beat.lottieSrc && <LivingLottieIcon src={beat.lottieSrc} size={132} playbackRate={1.15} onDark={!pal.isLight} />}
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
      <AnimatedKineticBg pal={pal} local={local} fps={fps} bgSrc={beat.bgSrc} />

      <div style={{ position: 'absolute', left: 88, right: 108, top: 220, bottom: 470, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 24 }}>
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
            {beat.lottieSrc && <LivingLottieIcon src={beat.lottieSrc} size={134} playbackRate={1.15} onDark={!pal.isLight} />}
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
      <AnimatedKineticBg pal={pal} local={local} fps={fps} bgSrc={beat.bgSrc} />

      <div
        style={{
          position: 'absolute',
          left: 88,
          right: 108,
          top: 230,
          bottom: 470,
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
          <LivingLottieIcon src={beat.lottieSrc} size={290} playbackRate={1.1} onDark={!pal.isLight} />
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
      <LivingLottieIcon src={beat.lottieSrc} size={108} playbackRate={1.15} onDark />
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

/**
 * 5. LIVING CHAT & DIALOGUE CONVO (`living-chat-convo`)
 * Animated bouncing typing indicator (...) -> staggered left/right chat bubbles popping in with
 * anticipation spring, speaker tags, checkmarks, and a live vector Lottie reaction on the punchline.
 */
export const LivingChatConvo: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
  fps: number;
}> = ({ beat, local, total, fps }) => {
  const pal = livingPalette(beat.mood ?? 'neutral', beat.surface, beat.ribbonColors);
  const items = (beat.items ?? []).slice(0, 4);
  const headIn = staggeredReveal(local, 0, 0, 14);
  const t = local / Math.max(1, fps);
  const lastStart = Math.round(total * (0.16 + Math.max(0, items.length - 1) * 0.16));
  const typingDone = local >= lastStart;

  return (
    <SceneTransition
      styleType={beat.transition ?? 'color-sweep'}
      local={local}
      total={total}
      ribbonA={pal.ribbonA}
      ribbonB={pal.ribbonB}
      bg={pal.bg}
    >
      <AnimatedKineticBg pal={pal} local={local} fps={fps} bgSrc={beat.bgSrc} />

      <div style={{ position: 'absolute', left: 88, right: 108, top: 220, bottom: 470, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 26 }}>
        {/* Header + live Lottie */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', opacity: headIn }}>
          <div>
            <div style={{ fontFamily: FONTS.mono, fontSize: 19, fontWeight: 800, letterSpacing: '0.2em', color: pal.accent, textTransform: 'uppercase' }}>
              {beat.tag ?? 'PERCAKAPAN NYATA'}
            </div>
            <div style={{ fontFamily: FONTS.display, fontSize: 52, fontWeight: 800, color: pal.ink, marginTop: 6, textTransform: 'uppercase' }}>
              {beat.title ?? 'DIALOG'}
            </div>
          </div>
          {beat.lottieSrc && <LivingLottieIcon src={beat.lottieSrc} size={118} playbackRate={1.15} onDark={!pal.isLight} />}
        </div>

        {/* Sequential chat bubbles inside sleek translucent thread stage (prevents empty hollow feeling) */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 20,
            padding: '28px 26px',
            borderRadius: 26,
            background: pal.isLight ? 'rgba(255,255,255,0.72)' : 'rgba(255,255,255,0.035)',
            border: `1.5px solid ${pal.border}`,
            boxShadow: pal.isLight ? '0 18px 42px rgba(0,0,0,0.07)' : '0 22px 52px rgba(0,0,0,0.45)',
          }}
        >
          {items.map((item, idx) => {
            const start = Math.round(total * (0.12 + idx * 0.17));
            const pop = spring({
              frame: Math.max(0, local - start),
              fps,
              config: { damping: 13, stiffness: 210, mass: 0.65 },
            });
            const isRight = item.status === 'on' || item.status === 'good' || idx % 2 === 1;
            const visible = local >= start;
            return (
              <div
                key={`${item.label}-${idx}`}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: isRight ? 'flex-end' : 'flex-start',
                  opacity: visible ? Math.min(1, pop * 1.5) : 0,
                  transform: `translateY(${((1 - pop) * 26).toFixed(1)}px) scale(${(0.88 + pop * 0.12).toFixed(4)})`,
                }}
              >
                {item.time && (
                  <div style={{ fontFamily: FONTS.mono, fontSize: 16, fontWeight: 700, color: pal.muted, marginBottom: 6, padding: '0 8px' }}>
                    {item.time}
                  </div>
                )}
                <div
                  style={{
                    maxWidth: '84%',
                    padding: '20px 26px',
                    borderRadius: isRight ? '24px 24px 6px 24px' : '24px 24px 24px 6px',
                    background: isRight ? pal.accent : pal.panel,
                    border: isRight ? 'none' : `1.5px solid ${pal.border}`,
                    color: isRight ? '#FFFFFF' : pal.ink,
                    boxShadow: pal.isLight ? '0 12px 28px rgba(0,0,0,0.08)' : '0 14px 32px rgba(0,0,0,0.45)',
                  }}
                >
                  <div style={{ fontFamily: FONTS.sans, fontSize: 30, fontWeight: 700, lineHeight: 1.28 }}>
                    {item.label}
                  </div>
                  {item.detail && (
                    <div style={{ fontFamily: FONTS.sans, fontSize: 21, opacity: 0.82, marginTop: 6 }}>
                      {item.detail}
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {/* Live animated 3-dot typing indicator while messages are still arriving */}
          {!typingDone && (
            <div
              style={{
                alignSelf: 'flex-start',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '16px 24px',
                borderRadius: 999,
                background: pal.panel,
                border: `1.5px solid ${pal.border}`,
              }}
            >
              {[0, 1, 2].map((d) => (
                <div
                  key={d}
                  style={{
                    width: 11,
                    height: 11,
                    borderRadius: '50%',
                    background: pal.accent,
                    transform: `translateY(${(Math.sin(t * 9 + d * 1.1) * 5).toFixed(1)}px)`,
                  }}
                />
              ))}
            </div>
          )}
        </div>

        {beat.highlightPhrase && typingDone && (
          <div style={{ textAlign: 'center', marginTop: 12 }}>
            <div style={{ fontFamily: FONTS.serif, fontStyle: 'italic', fontSize: 38, fontWeight: 800, color: pal.secondary }}>
              {beat.highlightPhrase}
            </div>
          </div>
        )}
      </div>
    </SceneTransition>
  );
};

/**
 * 6. LIVING EDITORIAL NEWS REEL (`living-news-reel`)
 * Unfolding archival front-page headline with continuously scrolling broadcast ticker,
 * animated highlighter sweep across key fact, and live vector Lottie emblem.
 */
export const LivingNewsReel: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
  fps: number;
}> = ({ beat, local, total, fps }) => {
  const pal = livingPalette(beat.mood ?? 'tension', beat.surface ?? 'paper', beat.ribbonColors);
  const t = local / Math.max(1, fps);
  const tickerX = -((t * 155) % 900);
  const sheetIn = spring({ frame: local, fps, config: { damping: 14, stiffness: 170, mass: 0.75 } });
  const hiSweep = interpolate(local, [Math.round(total * 0.28), Math.round(total * 0.58)], [0, 100], {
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
      <AnimatedKineticBg pal={pal} local={local} fps={fps} bgSrc={beat.bgSrc} />

      {/* Live scrolling breaking-news ticker strip */}
      <div
        style={{
          position: 'absolute',
          top: 250,
          left: 0,
          right: 0,
          height: 52,
          background: pal.accent,
          display: 'flex',
          alignItems: 'center',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            display: 'flex',
            gap: 44,
            whiteSpace: 'nowrap',
            transform: `translateX(${tickerX.toFixed(1)}px)`,
            fontFamily: FONTS.mono,
            fontSize: 20,
            fontWeight: 800,
            letterSpacing: '0.18em',
            color: '#FFFFFF',
            textTransform: 'uppercase',
          }}
        >
          {Array.from({ length: 6 }).map((_, i) => (
            <span key={i}>● {beat.tag ?? 'FAKTA TERVERIFIKASI'}</span>
          ))}
        </div>
      </div>

      {/* Editorial front-page sheet (optically centered inside Golden Safe Zone) */}
      <div
        style={{
          position: 'absolute',
          left: 88,
          right: 108,
          top: 320,
          bottom: 470,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
        }}
      >
        <div
          style={{
            padding: '44px 42px',
            borderRadius: 24,
            background: pal.panel,
            border: `2px solid ${pal.border}`,
            boxShadow: pal.isLight ? '0 26px 60px rgba(0,0,0,0.12)' : '0 28px 66px rgba(0,0,0,0.62)',
            transform: `translateY(${((1 - sheetIn) * 60).toFixed(1)}px) rotate(${((1 - sheetIn) * -2).toFixed(2)}deg)`,
            opacity: Math.min(1, sheetIn * 1.4),
          }}
        >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: `2px solid ${pal.border}`, paddingBottom: 20, marginBottom: 28 }}>
          <div>
            <div style={{ fontFamily: FONTS.mono, fontSize: 18, fontWeight: 800, color: pal.accent, letterSpacing: '0.2em' }}>
              ARSIP EDITORIAL
            </div>
            <div style={{ fontFamily: FONTS.mono, fontSize: 16, color: pal.muted, marginTop: 4 }}>
              {beat.timelineLabel ?? 'EDISI KHUSUS'}
            </div>
          </div>
          {beat.lottieSrc && <LivingLottieIcon src={beat.lottieSrc} size={110} playbackRate={1.1} onDark={!pal.isLight} />}
        </div>

        <div style={{ fontFamily: FONTS.display, fontSize: 56, fontWeight: 800, lineHeight: 1.06, color: pal.ink }}>
          {beat.title}
        </div>

        {beat.highlightPhrase && (
          <div style={{ position: 'relative', display: 'inline-block', marginTop: 22 }}>
            <div
              style={{
                position: 'absolute',
                left: -8,
                top: 4,
                bottom: 2,
                width: `calc(${hiSweep.toFixed(1)}% + 16px)`,
                background: `${pal.secondary}44`,
                borderRadius: 8,
              }}
            />
            <span style={{ position: 'relative', fontFamily: FONTS.serif, fontStyle: 'italic', fontSize: 48, fontWeight: 800, color: pal.accent }}>
              {beat.highlightPhrase}
            </span>
          </div>
        )}

        {beat.subtitle && (
          <div style={{ fontFamily: FONTS.sans, fontSize: 27, fontWeight: 500, color: pal.muted, marginTop: 24, lineHeight: 1.45 }}>
            {beat.subtitle}
          </div>
        )}
        </div>
      </div>
    </SceneTransition>
  );
};

/**
 * 7. LIVING SCORE & METRIC RACE (`living-score-race`)
 * Multi-bar racing comparison chart with smooth cubic acceleration, live tabular numeric counters,
 * winning bar glow, and live vector Lottie burst.
 */
export const LivingScoreRace: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
  fps: number;
}> = ({ beat, local, total, fps }) => {
  const pal = livingPalette(beat.mood ?? 'victory', beat.surface, beat.ribbonColors);
  const items = (beat.items ?? []).slice(0, 4);
  const headIn = staggeredReveal(local, 0, 0, 14);
  const raceP = interpolate(local, [8, Math.round(total * 0.62)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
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
      <AnimatedKineticBg pal={pal} local={local} fps={fps} bgSrc={beat.bgSrc} />

      <div style={{ position: 'absolute', left: 88, right: 108, top: 220, bottom: 470, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 30 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', opacity: headIn }}>
          <div>
            <div style={{ fontFamily: FONTS.mono, fontSize: 20, fontWeight: 800, letterSpacing: '0.2em', color: pal.accent, textTransform: 'uppercase' }}>
              {beat.tag ?? 'PERBANDINGAN DATA'}
            </div>
            <div style={{ fontFamily: FONTS.display, fontSize: 54, fontWeight: 800, color: pal.ink, marginTop: 6, textTransform: 'uppercase' }}>
              {beat.title ?? 'STATISTIK NYATA'}
            </div>
          </div>
          {beat.lottieSrc && <LivingLottieIcon src={beat.lottieSrc} size={120} playbackRate={1.1} onDark={!pal.isLight} />}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 24, marginTop: 8 }}>
          {items.map((item, idx) => {
            const targetVal = Math.max(5, Math.min(100, item.value ?? 75));
            const curVal = targetVal * raceP;
            const barColor =
              item.status === 'bad'
                ? '#EF4444'
                : item.status === 'good'
                  ? '#10B981'
                  : idx === 0
                    ? pal.accent
                    : pal.secondary;

            return (
              <div key={`${item.label}-${idx}`} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                  <span style={{ fontFamily: FONTS.sans, fontSize: 30, fontWeight: 800, color: pal.ink }}>
                    {item.label}
                  </span>
                  <span style={{ fontFamily: FONTS.mono, fontSize: 32, fontWeight: 800, color: barColor, fontVariantNumeric: 'tabular-nums' }}>
                    {item.time ? (raceP > 0.85 ? item.time : `${Math.round(curVal)}%`) : `${Math.round(curVal)}${beat.unit ?? '%'}`}
                  </span>
                </div>
                <div style={{ height: 34, borderRadius: 12, background: pal.panelSoft, border: `1px solid ${pal.border}`, overflow: 'hidden', padding: 3 }}>
                  <div
                    style={{
                      width: `${curVal.toFixed(1)}%`,
                      height: '100%',
                      borderRadius: 9,
                      background: `linear-gradient(90deg, ${barColor}CC, ${barColor})`,
                      boxShadow: `0 0 20px ${barColor}55`,
                    }}
                  />
                </div>
                {item.detail && (
                  <div style={{ fontFamily: FONTS.sans, fontSize: 21, color: pal.muted }}>{item.detail}</div>
                )}
              </div>
            );
          })}
        </div>

        {beat.highlightPhrase && (
          <div style={{ marginTop: 10, textAlign: 'center', fontFamily: FONTS.serif, fontStyle: 'italic', fontSize: 38, fontWeight: 800, color: pal.secondary }}>
            {beat.highlightPhrase}
          </div>
        )}
      </div>
    </SceneTransition>
  );
};

/**
 * 8. LIVING MIND-MAP NETWORK (`living-mind-map`)
 * Central live Lottie hub -> animated Bezier energy wires drawing outward with traveling pulse beads ->
 * 3-4 satellite concept nodes popping in sequentially. Ideal for mindset, frameworks, & psychology.
 */
export const LivingMindMap: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
  fps: number;
}> = ({ beat, local, total, fps }) => {
  const pal = livingPalette(beat.mood ?? 'neutral', beat.surface, beat.ribbonColors);
  const items = (beat.items ?? []).slice(0, 4);
  const headIn = staggeredReveal(local, 0, 0, 14);
  const hubPop = spring({ frame: Math.max(0, local - 3), fps, config: { damping: 13, stiffness: 190, mass: 0.7 } });
  const wireP = interpolate(local, [10, Math.round(total * 0.45)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: MOTION_CURVES.expoOut,
  });
  const t = local / Math.max(1, fps);

  return (
    <SceneTransition
      styleType={beat.transition ?? 'color-sweep'}
      local={local}
      total={total}
      ribbonA={pal.ribbonA}
      ribbonB={pal.ribbonB}
      bg={pal.bg}
    >
      <AnimatedKineticBg pal={pal} local={local} fps={fps} bgSrc={beat.bgSrc} />

      <div style={{ position: 'absolute', left: 88, right: 108, top: 295, textAlign: 'center', opacity: headIn }}>
        <div style={{ fontFamily: FONTS.mono, fontSize: 20, fontWeight: 800, letterSpacing: '0.2em', color: pal.accent, textTransform: 'uppercase' }}>
          {beat.tag ?? 'PETA KONSEP'}
        </div>
        <div style={{ fontFamily: FONTS.display, fontSize: 54, fontWeight: 800, color: pal.ink, marginTop: 6, textTransform: 'uppercase' }}>
          {beat.title ?? 'CARA KERJANYA'}
        </div>
      </div>

      {/* Central Lottie hub + branching energy lines */}
      <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
        {items.map((_, idx) => {
          const yTarget = 725 + idx * 126;
          const d = `M 235 610 C 235 ${yTarget}, 260 ${yTarget}, 330 ${yTarget}`;
          const u = (t * 0.9 + idx * 0.25) % 1;
          const inv = 1 - u;
          const bx = inv ** 3 * 235 + 3 * inv ** 2 * u * 235 + 3 * inv * u ** 2 * 260 + u ** 3 * 330;
          const by = inv ** 3 * 610 + 3 * inv ** 2 * u * yTarget + 3 * inv * u ** 2 * yTarget + u ** 3 * yTarget;
          return (
            <g key={idx}>
              <path
                d={d}
                fill="none"
                stroke={pal.accent}
                strokeWidth={4}
                strokeLinecap="round"
                strokeDasharray={`${(wireP * 520).toFixed(1)} 700`}
                opacity={0.75}
              />
              {wireP > 0.7 && <circle cx={bx} cy={by} r={6} fill={pal.secondary} />}
            </g>
          );
        })}
      </svg>

      {/* Central Hub */}
      <div
        style={{
          position: 'absolute',
          left: 115,
          top: 470,
          width: 240,
          height: 240,
          borderRadius: '50%',
          background: pal.panel,
          border: `3px solid ${pal.accent}`,
          boxShadow: `0 18px 44px ${pal.accent}33`,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          transform: `scale(${(0.7 + hubPop * 0.3).toFixed(4)})`,
          opacity: Math.min(1, hubPop * 1.5),
        }}
      >
        <LivingLottieIcon src={beat.lottieSrc} size={135} playbackRate={1.1} onDark={!pal.isLight} />
        <div style={{ fontFamily: FONTS.mono, fontSize: 17, fontWeight: 800, color: pal.accent, letterSpacing: '0.12em', marginTop: 2 }}>
          {beat.highlightPhrase ?? 'INTI'}
        </div>
      </div>

      {/* Satellite concept nodes */}
      <div style={{ position: 'absolute', left: 335, right: 98, top: 675, display: 'flex', flexDirection: 'column', gap: 26 }}>
        {items.map((item, idx) => {
          const nStart = Math.round(total * (0.22 + idx * 0.12));
          const pop = spring({
            frame: Math.max(0, local - nStart),
            fps,
            config: { damping: 14, stiffness: 200, mass: 0.7 },
          });
          return (
            <div
              key={`${item.label}-${idx}`}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 16,
                padding: '20px 24px',
                borderRadius: 18,
                background: pal.panel,
                border: `1.5px solid ${pal.border}`,
                boxShadow: pal.isLight ? '0 10px 24px rgba(0,0,0,0.06)' : '0 14px 28px rgba(0,0,0,0.42)',
                opacity: local >= nStart ? Math.min(1, pop * 1.5) : 0,
                transform: `translateX(${((1 - pop) * 44).toFixed(1)}px)`,
              }}
            >
              <div style={{ width: 48, height: 48, borderRadius: 12, background: `${pal.accent}22`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <RemotionIcon icon={item.icon ?? 'mdi:lightbulb-on-outline'} width={26} height={26} color={pal.accent} />
              </div>
              <div>
                <div style={{ fontFamily: FONTS.sans, fontSize: 27, fontWeight: 800, color: pal.ink }}>{item.label}</div>
                {item.detail && <div style={{ fontFamily: FONTS.sans, fontSize: 20, color: pal.muted, marginTop: 2 }}>{item.detail}</div>}
              </div>
            </div>
          );
        })}
      </div>
    </SceneTransition>
  );
};

