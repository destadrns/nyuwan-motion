import React from 'react';
import {
  evolvePath,
  getLength,
  getPointAtLength,
  interpolatePath,
} from '@remotion/paths';
import {
  AbsoluteFill,
  Easing,
  Img,
  interpolate,
  spring,
  staticFile,
} from 'remotion';
import { FONTS } from '../themes';
import type { OverlayBeat, SceneMood } from '../types';
import { LivingLottieIcon } from './LivingKineticEngines';
import { MOTION_CURVES } from './MotionPhysics';
import { RemotionIcon } from './RemotionIcon';
import { SceneTransition } from './SceneTransition';

const resolveMedia = (src?: string) => {
  if (!src) return undefined;
  if (src.startsWith('http://') || src.startsWith('https://') || src.startsWith('data:')) return src;
  return staticFile(src.replace(/^\/+/, ''));
};

function narrativePalette(mood?: SceneMood, surface?: OverlayBeat['surface'], ribbons?: [string, string]) {
  const isLight = surface === 'paper' || surface === 'white';
  if (isLight) {
    const accent = mood === 'danger' ? '#C83E3B' : mood === 'victory' ? '#0F766E' : mood === 'tension' ? '#B45309' : '#1D4ED8';
    const secondary = mood === 'danger' ? '#D97706' : mood === 'victory' ? '#D97706' : '#0F766E';
    return {
      isLight: true,
      bg: surface === 'white' ? '#F8F9FB' : '#F5F0E6',
      bgGrad:
        surface === 'white'
          ? 'radial-gradient(circle at 50% 35%, #FFFFFF 0%, #EEF2F7 100%)'
          : 'radial-gradient(circle at 50% 30%, #FBF8F1 0%, #EFE7D8 70%, #E5DAC6 100%)',
      ink: '#161618',
      muted: '#57534E',
      accent,
      secondary,
      ribbonA: ribbons?.[0] ?? accent,
      ribbonB: ribbons?.[1] ?? secondary,
    };
  }
  const accent = mood === 'danger' ? '#FB7185' : mood === 'victory' ? '#34D399' : mood === 'tension' ? '#F5B951' : '#60A5FA';
  const secondary = mood === 'danger' ? '#F5B951' : mood === 'victory' ? '#60A5FA' : '#34D399';
  return {
    isLight: false,
    bg: '#0C1018',
    bgGrad:
      mood === 'danger'
        ? 'radial-gradient(circle at 50% 35%, #231117 0%, #10090D 62%, #070609 100%)'
        : mood === 'victory'
          ? 'radial-gradient(circle at 50% 35%, #0D2220 0%, #081314 62%, #05090B 100%)'
          : 'radial-gradient(circle at 50% 35%, #121D31 0%, #0A101B 62%, #060910 100%)',
    ink: '#F8F7F4',
    muted: 'rgba(248, 247, 244, 0.72)',
    accent,
    secondary,
    ribbonA: ribbons?.[0] ?? accent,
    ribbonB: ribbons?.[1] ?? secondary,
  };
}

/**
 * 1. NARRATIVE JOURNEY PATH (`narrative-journey-path`)
 * True story-driven SVG choreography using `@remotion/paths` (`evolvePath` + `getPointAtLength`):
 * An organic S-curve draws live stroke-by-stroke while a glowing beacon glides along the exact path,
 * unlocking 3 borderless story milestones in rhythm with the speaker. Zero boxy cards!
 */
export const NarrativeJourneyPath: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
  fps: number;
}> = ({ beat, local, total, fps }) => {
  const pal = narrativePalette(beat.mood ?? 'neutral', beat.surface ?? 'paper', beat.ribbonColors);
  const items = (beat.items ?? []).slice(0, 3);
  const pathD = 'M 210 560 C 210 730, 820 710, 820 900 C 820 1090, 220 1060, 220 1260';
  const totalLen = getLength(pathD);

  const drawP = interpolate(local, [8, Math.round(total * 0.78)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const evolved = evolvePath(drawP, pathD);
  const pt = getPointAtLength(pathD, Math.max(0.01, totalLen * drawP));
  const headIn = spring({ frame: local, fps, config: { damping: 16, stiffness: 160 } });

  const anchors = [
    { x: 210, y: 560, textLeft: 278, align: 'left' as const, at: 0.08 },
    { x: 820, y: 900, textRight: 320, align: 'right' as const, at: 0.46 },
    { x: 220, y: 1260, textLeft: 288, align: 'left' as const, at: 0.78 },
  ];

  return (
    <SceneTransition
      styleType={beat.transition ?? 'color-sweep'}
      local={local}
      total={total}
      ribbonA={pal.ribbonA}
      ribbonB={pal.ribbonB}
      bg={pal.bg}
    >
      <AbsoluteFill style={{ background: pal.bgGrad, overflow: 'hidden' }}>
        {beat.bgSrc && (
          <>
            <Img
              src={resolveMedia(beat.bgSrc)!}
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                opacity: pal.isLight ? 0.14 : 0.22,
                filter: 'blur(3px) saturate(0.88)',
                transform: `scale(${(1.04 + drawP * 0.08).toFixed(4)})`,
              }}
            />
            <AbsoluteFill
              style={{
                background: pal.isLight
                  ? 'radial-gradient(circle at 50% 45%, rgba(245,240,230,0.72) 0%, rgba(245,240,230,0.92) 100%)'
                  : 'radial-gradient(circle at 50% 45%, rgba(10,14,22,0.52) 0%, rgba(7,10,16,0.88) 100%)',
              }}
            />
          </>
        )}
      </AbsoluteFill>

      {/* Header */}
      <div
        style={{
          position: 'absolute',
          left: 88,
          right: 110,
          top: 255,
          opacity: headIn,
          transform: `translateY(${((1 - headIn) * 18).toFixed(1)}px)`,
        }}
      >
        <div style={{ fontFamily: FONTS.mono, fontSize: 19, fontWeight: 700, letterSpacing: '0.2em', color: pal.accent, textTransform: 'uppercase' }}>
          {beat.tag ?? 'ALUR CERITA'}
        </div>
        <div style={{ fontFamily: FONTS.display, fontSize: 54, fontWeight: 800, color: pal.ink, marginTop: 8, lineHeight: 1.05 }}>
          {beat.title ?? 'PERJALANAN'}
        </div>
      </div>

      {/* Live SVG path drawn via @remotion/paths evolvePath + traveler beacon via getPointAtLength */}
      <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }}>
        {/* Ghost trajectory guide */}
        <path
          d={pathD}
          fill="none"
          stroke={pal.ink}
          strokeOpacity={pal.isLight ? 0.1 : 0.14}
          strokeWidth={4}
          strokeDasharray="10 14"
          strokeLinecap="round"
        />
        {/* Live evolved story curve */}
        <path
          d={pathD}
          fill="none"
          stroke={pal.accent}
          strokeWidth={8}
          strokeLinecap="round"
          strokeDasharray={evolved.strokeDasharray}
          strokeDashoffset={evolved.strokeDashoffset}
        />
        {/* Milestone nodes unlocked as beacon arrives */}
        {anchors.slice(0, items.length).map((anc, idx) => {
          const hitFrame = Math.round(8 + (total * 0.7 - 8) * anc.at);
          const pop = spring({ frame: Math.max(0, local - hitFrame), fps, config: { damping: 13, stiffness: 190 } });
          return (
            <g key={idx} transform={`translate(${anc.x}, ${anc.y}) scale(${(0.3 + pop * 0.7).toFixed(3)})`} opacity={local >= hitFrame ? 1 : 0.18}>
              <circle r={42} fill={pal.bg} stroke={pal.accent} strokeWidth={5} />
              <circle r={14} fill={pal.secondary} />
            </g>
          );
        })}
        {/* Traveling glowing story beacon */}
        {pt && drawP > 0.01 && (
          <g transform={`translate(${pt.x.toFixed(1)}, ${pt.y.toFixed(1)})`}>
            <circle r={24} fill={pal.secondary} opacity={0.28} />
            <circle r={11} fill={pal.secondary} stroke={pal.bg} strokeWidth={3} />
          </g>
        )}
      </svg>

      {/* Borderless floating story milestone typography */}
      {items.map((item, idx) => {
        const anc = anchors[idx];
        const hitFrame = Math.round(8 + (total * 0.7 - 8) * anc.at);
        const pop = spring({ frame: Math.max(0, local - hitFrame), fps, config: { damping: 14, stiffness: 190 } });
        return (
          <div
            key={`${item.label}-${idx}`}
            style={{
              position: 'absolute',
              top: anc.y - 54,
              left: anc.align === 'left' ? anc.textLeft : 88,
              right: anc.align === 'right' ? anc.textRight : 108,
              textAlign: anc.align,
              opacity: local >= hitFrame ? Math.min(1, pop * 1.5) : 0,
              transform: `translateY(${((1 - pop) * 20).toFixed(1)}px)`,
            }}
          >
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10, flexDirection: anc.align === 'right' ? 'row-reverse' : 'row' }}>
              {item.icon && <RemotionIcon icon={item.icon} width={28} height={28} color={pal.accent} />}
              {item.time && (
                <span style={{ fontFamily: FONTS.mono, fontSize: 18, fontWeight: 800, color: pal.accent, letterSpacing: '0.14em' }}>
                  {item.time}
                </span>
              )}
            </div>
            <div style={{ fontFamily: FONTS.display, fontSize: 38, fontWeight: 800, color: pal.ink, lineHeight: 1.12, marginTop: 4 }}>
              {item.label}
            </div>
            {item.detail && (
              <div style={{ fontFamily: FONTS.calm, fontSize: 23, fontWeight: 500, color: pal.muted, marginTop: 6, lineHeight: 1.35 }}>
                {item.detail}
              </div>
            )}
          </div>
        );
      })}

      {/* Climax Lottie reaction at bottom right when story finishes */}
      {beat.lottieSrc && drawP > 0.7 && (
        <div style={{ position: 'absolute', right: 112, top: 1200 }}>
          <LivingLottieIcon src={beat.lottieSrc} size={135} playbackRate={1.15} onDark={!pal.isLight} />
        </div>
      )}
    </SceneTransition>
  );
};

/**
 * 2. NARRATIVE MORPH SHIFT (`narrative-morph-shift`)
 * True vector transformation using `@remotion/paths` (`interpolatePaths`):
 * A central conceptual shape physically morphs from rigid jagged conflict (Setup) into an open
 * radiant bloom (Breakthrough/Truth) synchronized to the speaker's turning point. Zero cards!
 */
export const NarrativeMorphShift: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
  fps: number;
}> = ({ beat, local, total, fps }) => {
  const pal = narrativePalette(beat.mood ?? 'victory', beat.surface ?? 'dark', beat.ribbonColors);
  const pivotFrame = Math.round(total * 0.44);
  const morphP = interpolate(local, [pivotFrame - 6, pivotFrame + 18], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  // 8-vertex closed polygon paths (compatible structure for smooth interpolatePaths morphing)
  const shapeBefore =
    'M 540 620 L 660 720 L 760 840 L 650 960 L 540 1060 L 430 960 L 320 840 L 420 720 Z';
  const shapeAfter =
    'M 540 640 C 660 640 740 720 740 840 C 740 960 660 1040 540 1040 C 420 1040 340 960 340 840 C 340 720 420 640 540 640 Z';
  const morphedD = interpolatePath(morphP, shapeBefore, shapeAfter);

  const intro = spring({ frame: local, fps, config: { damping: 14, stiffness: 170 } });
  const afterPop = spring({ frame: Math.max(0, local - pivotFrame), fps, config: { damping: 13, stiffness: 190 } });
  const rotDeg = interpolate(morphP, [0, 1], [-14, 0]);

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
        {beat.bgSrc && (
          <>
            <Img
              src={resolveMedia(beat.bgSrc)!}
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                opacity: pal.isLight ? 0.14 : 0.22,
                filter: 'blur(3px) saturate(0.88)',
                transform: `scale(${(1.04 + morphP * 0.08).toFixed(4)})`,
              }}
            />
            <AbsoluteFill
              style={{
                background: pal.isLight
                  ? 'radial-gradient(circle at 50% 45%, rgba(245,240,230,0.72) 0%, rgba(245,240,230,0.92) 100%)'
                  : 'radial-gradient(circle at 50% 45%, rgba(10,14,22,0.52) 0%, rgba(7,10,16,0.88) 100%)',
              }}
            />
          </>
        )}
      </AbsoluteFill>

      {/* Top narrative cue */}
      <div style={{ position: 'absolute', left: 88, right: 108, top: 315, textAlign: 'center', opacity: intro }}>
        <div style={{ fontFamily: FONTS.mono, fontSize: 19, fontWeight: 700, letterSpacing: '0.22em', color: pal.accent, textTransform: 'uppercase' }}>
          {beat.tag ?? 'TITIK BALIK'}
        </div>
        <div style={{ fontFamily: FONTS.display, fontSize: 54, fontWeight: 800, color: pal.ink, marginTop: 10, lineHeight: 1.06 }}>
          {beat.title ?? 'PERUBAHAN SUDUT PANDANG'}
        </div>
      </div>

      {/* Center morphing SVG sculpture */}
      <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }}>
        <g transform={`rotate(${rotDeg.toFixed(2)} 540 840)`} opacity={intro}>
          <path
            d={morphedD}
            fill={morphP < 0.5 ? '#EF444424' : `${pal.accent}2A`}
            stroke={morphP < 0.5 ? '#EF4444' : pal.accent}
            strokeWidth={7}
          />
        </g>
      </svg>

      {/* Center emblem shifting from old icon to new icon/Lottie */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 745,
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        {morphP < 0.5 ? (
          <div style={{ opacity: 1 - morphP * 2, transform: `scale(${(1 - morphP * 0.4).toFixed(3)})` }}>
            <RemotionIcon icon={beat.leftIcon ?? 'ph:x-circle-duotone'} width={150} height={150} color="#EF4444" />
          </div>
        ) : beat.lottieSrc ? (
          <div style={{ opacity: Math.min(1, (morphP - 0.5) * 2.2), transform: `scale(${(0.7 + afterPop * 0.3).toFixed(3)})` }}>
            <LivingLottieIcon src={beat.lottieSrc} size={185} playbackRate={1.15} onDark={!pal.isLight} />
          </div>
        ) : (
          <div style={{ opacity: Math.min(1, (morphP - 0.5) * 2.2), transform: `scale(${(0.7 + afterPop * 0.3).toFixed(3)})` }}>
            <RemotionIcon icon={beat.rightIcon ?? 'ph:check-circle-duotone'} width={155} height={155} color={pal.accent} />
          </div>
        )}
      </div>

      {/* Lower narrative transformation text (Before -> After) */}
      <div style={{ position: 'absolute', left: 96, right: 108, top: 1120, textAlign: 'center' }}>
        {morphP < 0.55 ? (
          <div style={{ opacity: 1 - Math.max(0, (morphP - 0.35) * 5) }}>
            <div style={{ fontFamily: FONTS.mono, fontSize: 19, fontWeight: 700, color: '#EF4444', letterSpacing: '0.18em' }}>
              {beat.leftTitle ?? 'ANGGAPAN LAMA'}
            </div>
            <div style={{ fontFamily: FONTS.calmSerif, fontSize: 42, fontWeight: 600, color: pal.ink, marginTop: 10, lineHeight: 1.25 }}>
              {beat.leftDetail ?? beat.subtitle}
            </div>
          </div>
        ) : (
          <div style={{ opacity: Math.min(1, afterPop * 1.4), transform: `translateY(${((1 - afterPop) * 18).toFixed(1)}px)` }}>
            <div style={{ fontFamily: FONTS.mono, fontSize: 19, fontWeight: 700, color: pal.accent, letterSpacing: '0.18em' }}>
              {beat.rightTitle ?? 'FAKTA SEBENARNYA'}
            </div>
            <div style={{ fontFamily: FONTS.calmSerifItalic, fontStyle: 'italic', fontSize: 46, fontWeight: 700, color: pal.secondary, marginTop: 10, lineHeight: 1.2 }}>
              {beat.highlightPhrase ?? beat.rightDetail}
            </div>
          </div>
        )}
      </div>
    </SceneTransition>
  );
};

/**
 * 3. NARRATIVE DOCUMENTARY ANNOTATE (`narrative-doc-annotate`)
 * Real fetched documentary photo (`bgSrc`) + smooth Ken Burns camera + hand-drawn `@remotion/paths`
 * spotlight circle & leader arrow drawing onto the exact focal point (`targetX`, `targetY`).
 */
export const NarrativeDocAnnotate: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
  fps: number;
}> = ({ beat, local, total, fps }) => {
  const pal = narrativePalette(beat.mood ?? 'tension', 'dark', beat.ribbonColors);
  const bgUrl = resolveMedia(beat.bgSrc);
  const kb = interpolate(local, [0, Math.max(1, total)], [1.04, 1.12], { extrapolateRight: 'clamp' });
  const tx = beat.targetX ?? 540;
  const ty = beat.targetY ?? 880;
  const ringD = `M ${tx} ${ty - 115} A 115 115 0 1 1 ${tx - 0.1} ${ty - 115}`;
  const arrowD = `M ${tx + 96} ${ty - 70} Q ${tx + 170} ${ty - 190} 540 530`;

  const ringP = interpolate(local, [10, 32], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.expoOut });
  const arrowP = interpolate(local, [22, 42], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.expoOut });
  const ringEv = evolvePath(ringP, ringD);
  const arrowEv = evolvePath(arrowP, arrowD);
  const labelPop = spring({ frame: Math.max(0, local - 26), fps, config: { damping: 14, stiffness: 180 } });

  return (
    <SceneTransition
      styleType={beat.transition ?? 'shutter-split'}
      local={local}
      total={total}
      ribbonA={pal.ribbonA}
      ribbonB={pal.ribbonB}
      bg="#0A0D12"
    >
      <AbsoluteFill style={{ background: '#0A0D12', overflow: 'hidden' }}>
        {bgUrl && (
          <Img
            src={bgUrl}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              transform: `scale(${kb.toFixed(4)})`,
              filter: 'brightness(0.68) contrast(1.08)',
            }}
          />
        )}
        <AbsoluteFill
          style={{
            background: 'linear-gradient(180deg, rgba(8,10,14,0.82) 0%, rgba(8,10,14,0.22) 45%, rgba(8,10,14,0.88) 100%)',
          }}
        />
      </AbsoluteFill>

      {/* Hand-drawn SVG focus circle & leader line */}
      <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }}>
        <path
          d={ringD}
          fill="none"
          stroke={pal.accent}
          strokeWidth={6}
          strokeLinecap="round"
          strokeDasharray={ringEv.strokeDasharray}
          strokeDashoffset={ringEv.strokeDashoffset}
        />
        <path
          d={arrowD}
          fill="none"
          stroke={pal.secondary}
          strokeWidth={4}
          strokeLinecap="round"
          strokeDasharray={arrowEv.strokeDasharray}
          strokeDashoffset={arrowEv.strokeDashoffset}
        />
      </svg>

      {/* Archival headline */}
      <div style={{ position: 'absolute', left: 88, right: 110, top: 270, textAlign: 'center', opacity: Math.min(1, labelPop * 1.4) }}>
        <div style={{ fontFamily: FONTS.mono, fontSize: 19, fontWeight: 700, letterSpacing: '0.2em', color: pal.accent, textTransform: 'uppercase' }}>
          {beat.tag ?? 'ARSIP DOKUMENTER'}
        </div>
        <div style={{ fontFamily: FONTS.display, fontSize: 52, fontWeight: 800, color: '#FFFFFF', marginTop: 8, textShadow: '0 4px 18px rgba(0,0,0,0.8)' }}>
          {beat.title}
        </div>
      </div>

      {/* Bottom documentary insight */}
      <div style={{ position: 'absolute', left: 96, right: 108, top: 1200, textAlign: 'center', opacity: labelPop }}>
        {beat.highlightPhrase && (
          <div style={{ fontFamily: FONTS.calmSerifItalic, fontStyle: 'italic', fontSize: 44, fontWeight: 700, color: pal.accent, textShadow: '0 4px 16px rgba(0,0,0,0.85)' }}>
            {beat.highlightPhrase}
          </div>
        )}
        {beat.subtitle && (
          <div style={{ fontFamily: FONTS.calm, fontSize: 25, fontWeight: 500, color: '#F5F2EB', marginTop: 10, lineHeight: 1.4, textShadow: '0 2px 12px rgba(0,0,0,0.9)' }}>
            {beat.subtitle}
          </div>
        )}
      </div>
    </SceneTransition>
  );
};
