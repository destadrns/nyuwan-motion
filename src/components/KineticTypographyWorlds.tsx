import React from 'react';
import { evolvePath } from '@remotion/paths';
import { AbsoluteFill, Easing, Img, interpolate, spring, staticFile } from 'remotion';
import { FONTS } from '../themes';
import type { OverlayBeat, SceneMood } from '../types';
import { MOTION_CURVES } from './MotionPhysics';
import { SceneTransition } from './SceneTransition';

/**
 * Open-Source Kinetic Typography & Editorial Motion Worlds (`KineticTypographyWorlds.tsx`)
 *
 * ZERO-CARD ARCHITECTURE inspired by:
 *   - iart-ai/motion-skills (Avoid Slide-Deck Default, Kinetic Word Flash, Word Carousel, Rack Focus)
 *   - diegolopezislas13-jpg/remotion-kinetic-kit (Focus-Pull blur+rise, LightSweep breath, Film Grain)
 *   - haidrrrry/claude-remotion-skill (60/30/10 color rule, single glow element, stillness holds)
 *   - lifeprompt-team/remotion-scenes (RollerAnimations / TextAnimations)
 *
 * Exports 3 borderless full-stage engines:
 *   1. KineticWordFlash (`kinetic-word-flash`) — Rhythmic focus-pull word bursts + climax glow hold
 *   2. KineticRackFocus (`kinetic-rack-focus`) — 3-layer optical lens rack-focus shift + highlighter sweep
 *   3. KineticEditorialRoll (`kinetic-editorial-roll`) — Mechanical slot-roller predicate + live ink underline
 */

const GRAIN_SVG = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>`
)}`;

const resolveAsset = (src?: string) => {
  if (!src) return undefined;
  if (src.startsWith('http://') || src.startsWith('https://') || src.startsWith('data:')) return src;
  return staticFile(src.replace(/^\/+/, ''));
};

function kineticPalette(mood: SceneMood | undefined, surface: OverlayBeat['surface']) {
  const isLight = surface === 'paper' || surface === 'white';
  if (isLight) {
    const hero = mood === 'danger' ? '#DC2626' : mood === 'victory' ? '#0F766E' : mood === 'tension' ? '#D97706' : '#1D4ED8';
    return {
      isLight: true,
      bg: surface === 'white' ? '#FAF9F6' : '#F4EFE6',
      ink: '#141413',
      muted: '#57534E',
      hero,
      hlBg: mood === 'danger' ? 'rgba(220,38,38,0.18)' : 'rgba(250,204,21,0.44)',
      ribbonA: hero,
      ribbonB: '#141413',
    };
  }
  const hero = mood === 'danger' ? '#F43F5E' : mood === 'victory' ? '#34D399' : mood === 'tension' ? '#F59E0B' : '#38BDF8';
  return {
    isLight: false,
    bg: mood === 'danger' ? '#0D090B' : mood === 'victory' ? '#07110E' : '#090B10',
    ink: '#F8FAFC',
    muted: 'rgba(248,250,252,0.58)',
    hero,
    hlBg: `${hero}2E`,
    ribbonA: hero,
    ribbonB: '#0F172A',
  };
}

const AtmosphericLayer: React.FC<{
  bgSrc?: string;
  isLight: boolean;
  hero: string;
  local: number;
  total: number;
}> = ({ bgSrc, isLight, hero, local, total }) => {
  const url = resolveAsset(bgSrc);
  const scale = interpolate(local, [0, Math.max(1, total)], [1.03, 1.1], { extrapolateRight: 'clamp' });
  const driftX = Math.sin(local / 42) * 30;
  return (
    <AbsoluteFill style={{ pointerEvents: 'none', overflow: 'hidden' }}>
      {url && (
        <AbsoluteFill style={{ opacity: isLight ? 0.14 : 0.24 }}>
          <Img
            src={url}
            style={{ width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${scale.toFixed(4)})` }}
          />
          <AbsoluteFill
            style={{
              background: isLight
                ? 'radial-gradient(ellipse at 50% 44%, rgba(244,239,230,0.72) 0%, rgba(244,239,230,0.95) 82%)'
                : 'radial-gradient(ellipse at 50% 44%, rgba(9,11,16,0.58) 0%, rgba(9,11,16,0.94) 84%)',
            }}
          />
        </AbsoluteFill>
      )}
      <div
        style={{
          position: 'absolute',
          left: `${50 + driftX * 0.15}%`,
          top: '38%',
          width: 760,
          height: 760,
          transform: 'translate(-50%, -50%)',
          borderRadius: '50%',
          background: `radial-gradient(circle, ${hero}${isLight ? '18' : '24'} 0%, transparent 68%)`,
        }}
      />
      <AbsoluteFill
        style={{
          backgroundImage: `url("${GRAIN_SVG}")`,
          backgroundSize: '180px 180px',
          opacity: isLight ? 0.035 : 0.05,
          mixBlendMode: isLight ? 'multiply' : 'overlay',
        }}
      />
    </AbsoluteFill>
  );
};

/**
 * 1. KINETIC WORD FLASH (`kinetic-word-flash`)
 * Rapid rhythmic borderless word bursts with focus-pull blur+rise (remotion-kinetic-kit),
 * landing on a crisp stillness hold on the climax word with single-element hero glow.
 */
export const KineticWordFlash: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
  fps: number;
}> = ({ beat, local, total, fps }) => {
  const pal = kineticPalette(beat.mood, beat.surface);
  const rawWords =
    beat.items && beat.items.length >= 2
      ? beat.items.map((x) => x.label)
      : (beat.title ?? 'BUKAN TREN · TAPI KARYA').split(/\s+/).filter(Boolean);
  const words = rawWords.slice(0, 6);
  const n = Math.max(1, words.length);

  // Allocate first 65% of clip to rhythmic flashes, final 35% to a confident hold on the final climax word
  const flashSpan = Math.max(n * 8, Math.round(total * 0.65));
  const stepFrames = Math.max(7, Math.floor(flashSpan / n));
  const activeIdx = Math.min(n - 1, Math.floor(Math.max(0, local - 4) / stepFrames));
  const wordLocal = Math.max(0, local - 4 - activeIdx * stepFrames);
  const isClimax = activeIdx === n - 1;

  // Focus-pull entrance (blur 12 -> 0 + rise + subtle scale)
  const pull = spring({
    frame: wordLocal,
    fps,
    config: { damping: 20, stiffness: 220, mass: 0.6 },
  });
  const blur = interpolate(wordLocal, [0, 9], [12, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const lightBreath = isClimax
    ? interpolate(wordLocal, [0, 8, 22], [0, 0.24, 0.08], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
    : 0;
  const currentWord = words[activeIdx] ?? '';
  const fontSize = currentWord.length <= 7 ? 132 : currentWord.length <= 13 ? 98 : 76;

  return (
    <SceneTransition
      styleType={beat.transition ?? 'whip-slide'}
      local={local}
      total={total}
      ribbonA={pal.ribbonA}
      ribbonB={pal.ribbonB}
      bg={pal.bg}
      zIndex={35}
    >
      <AtmosphericLayer bgSrc={beat.bgSrc} isLight={pal.isLight} hero={pal.hero} local={local} total={total} />

      {/* Quiet LightSweep breath on climax landing */}
      {lightBreath > 0.005 && (
        <AbsoluteFill
          style={{
            background: `radial-gradient(circle at 50% 45%, ${pal.hero}88 0%, transparent 65%)`,
            opacity: lightBreath,
            pointerEvents: 'none',
          }}
        />
      )}

      <div
        style={{
          position: 'absolute',
          left: 84,
          right: 100,
          top: 220,
          bottom: 470,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          gap: 24,
        }}
      >
        {beat.tag && (
          <div style={{ fontFamily: FONTS.mono, fontSize: 18, fontWeight: 800, letterSpacing: '0.24em', color: pal.muted }}>
            {beat.tag} · {String(activeIdx + 1).padStart(2, '0')}/{String(n).padStart(2, '0')}
          </div>
        )}

        <div
          style={{
            fontFamily: FONTS.display,
            fontSize,
            lineHeight: 0.94,
            letterSpacing: '-0.03em',
            textTransform: 'uppercase',
            color: isClimax ? pal.hero : pal.ink,
            filter: `blur(${blur.toFixed(1)}px)`,
            opacity: pull,
            transform: `translateY(${((1 - pull) * 32).toFixed(1)}px) scale(${(0.92 + pull * 0.08).toFixed(4)})`,
            textShadow: isClimax && !pal.isLight ? `0 0 64px ${pal.hero}66` : 'none',
          }}
        >
          {currentWord}
        </div>

        {isClimax && beat.subtitle && (
          <div
            style={{
              fontFamily: FONTS.sans,
              fontSize: 28,
              fontWeight: 600,
              color: pal.muted,
              maxWidth: 740,
              lineHeight: 1.4,
              opacity: interpolate(wordLocal, [8, 20], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }),
              transform: `translateY(${interpolate(wordLocal, [8, 20], [16, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }).toFixed(1)}px)`,
            }}
          >
            {beat.subtitle}
          </div>
        )}

        {/* Minimal progress pips (zero boxes) */}
        <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
          {words.map((_, i) => (
            <div
              key={i}
              style={{
                width: i === activeIdx ? 38 : 10,
                height: 5,
                borderRadius: 999,
                background: i === activeIdx ? pal.hero : pal.muted,
                opacity: i <= activeIdx ? 0.95 : 0.25,
              }}
            />
          ))}
        </div>
      </div>
    </SceneTransition>
  );
};

/**
 * 2. KINETIC RACK FOCUS (`kinetic-rack-focus`)
 * Cinematic optical rack-focus between two borderless editorial planes:
 * Statement A starts crisp & pulls out of focus (blur 0 -> 10px) while Statement B
 * snaps into razor-sharp lens focus with an animated Vox highlighter sweep.
 */
export const KineticRackFocus: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
  fps: number;
}> = ({ beat, local, total, fps }) => {
  const pal = kineticPalette(beat.mood, beat.surface);
  const shiftAt = Math.min(44, Math.round(total * 0.36));
  const enterA = spring({ frame: Math.max(0, local - 4), fps, config: { damping: 18, stiffness: 170 } });
  const rack = interpolate(local, [shiftAt, shiftAt + 20], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: MOTION_CURVES.expoOut,
  });
  const sweep = interpolate(local, [shiftAt + 8, shiftAt + 28], [0, 100], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const blurA = interpolate(rack, [0, 1], [0, 9]);
  const scaleA = interpolate(rack, [0, 1], [1.0, 0.9]);
  const opA = enterA * interpolate(rack, [0, 1], [1, 0.34]);

  const blurB = interpolate(rack, [0, 1], [11, 0]);
  const scaleB = interpolate(rack, [0, 1], [1.08, 1.0]);
  const opB = interpolate(rack, [0, 0.25, 1], [0.16, 0.65, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  return (
    <SceneTransition
      styleType={beat.transition ?? 'iris-portal'}
      local={local}
      total={total}
      ribbonA={pal.ribbonA}
      ribbonB={pal.ribbonB}
      bg={pal.bg}
      zIndex={35}
    >
      <AtmosphericLayer bgSrc={beat.bgSrc} isLight={pal.isLight} hero={pal.hero} local={local} total={total} />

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
          gap: 54,
        }}
      >
        {beat.tag && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 28, height: 3, background: pal.hero }} />
            <span style={{ fontFamily: FONTS.mono, fontSize: 18, fontWeight: 800, letterSpacing: '0.2em', color: pal.hero }}>
              {beat.tag}
            </span>
          </div>
        )}

        {/* Plane A: starts crisp, pulls into background bokeh */}
        <div
          style={{
            opacity: opA,
            filter: `blur(${blurA.toFixed(1)}px)`,
            transform: `scale(${scaleA.toFixed(4)}) translateY(${((1 - enterA) * 26).toFixed(1)}px)`,
            transformOrigin: 'left center',
          }}
        >
          <div style={{ fontFamily: FONTS.sans, fontSize: 44, fontWeight: 600, lineHeight: 1.15, color: pal.ink }}>
            {beat.leftTitle ?? beat.title}
          </div>
          {beat.leftDetail && (
            <div style={{ fontFamily: FONTS.sans, fontSize: 24, color: pal.muted, marginTop: 8 }}>{beat.leftDetail}</div>
          )}
        </div>

        {/* Minimal hairline focus rule */}
        <div style={{ width: `${interpolate(rack, [0, 1], [18, 100]).toFixed(1)}%`, height: 2, background: pal.hero, opacity: 0.7 }} />

        {/* Plane B: snaps into crisp foreground focus with highlighter sweep */}
        <div
          style={{
            opacity: opB,
            filter: `blur(${blurB.toFixed(1)}px)`,
            transform: `scale(${scaleB.toFixed(4)})`,
            transformOrigin: 'left center',
          }}
        >
          <div style={{ position: 'relative', display: 'inline-block' }}>
            <span
              style={{
                position: 'absolute',
                left: -8,
                bottom: 4,
                height: '42%',
                width: `${sweep.toFixed(1)}%`,
                background: pal.hlBg,
                zIndex: 0,
              }}
            />
            <div
              style={{
                position: 'relative',
                zIndex: 1,
                fontFamily: FONTS.display,
                fontSize: 76,
                lineHeight: 0.96,
                letterSpacing: '-0.02em',
                color: pal.ink,
              }}
            >
              {beat.rightTitle ?? beat.highlightPhrase ?? 'TITIK BALIKNYA'}
            </div>
          </div>
          {(beat.rightDetail ?? beat.subtitle) && (
            <div style={{ fontFamily: FONTS.sans, fontSize: 27, fontWeight: 500, color: pal.muted, marginTop: 14, lineHeight: 1.42 }}>
              {beat.rightDetail ?? beat.subtitle}
            </div>
          )}
        </div>
      </div>
    </SceneTransition>
  );
};

/**
 * 3. KINETIC EDITORIAL ROLL (`kinetic-editorial-roll`)
 * Word-carousel / mechanical slot roller (iart motion-catalog + remotion-scenes RollerAnimations):
 * Oversized borderless prefix + vertically rolling slot through `items[].label`, locking onto
 * the final highlighted truth with a live SVG ink underline (`evolvePath`). ZERO cards!
 */
export const KineticEditorialRoll: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
  fps: number;
}> = ({ beat, local, total, fps }) => {
  const pal = kineticPalette(beat.mood, beat.surface);
  const slots =
    beat.items && beat.items.length >= 2
      ? beat.items.map((x) => x.label)
      : ['TREN', 'ANGKA', 'VIRAL', beat.highlightPhrase ?? 'KARYA'];
  const rowH = 112;
  const rollEnd = Math.min(Math.round(total * 0.58), 64);
  const rollProg = interpolate(local, [8, rollEnd], [0, slots.length - 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.exp),
  });
  const settle = spring({ frame: Math.max(0, local - rollEnd + 4), fps, config: { damping: 14, stiffness: 180 } });
  const underlineProg = interpolate(local, [rollEnd - 2, rollEnd + 16], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const lineD = 'M 4 14 Q 260 2, 540 12';
  const lineEvo = evolvePath(underlineProg, lineD);

  return (
    <SceneTransition
      styleType={beat.transition ?? 'color-sweep'}
      local={local}
      total={total}
      ribbonA={pal.ribbonA}
      ribbonB={pal.ribbonB}
      bg={pal.bg}
      zIndex={35}
    >
      <AtmosphericLayer bgSrc={beat.bgSrc} isLight={pal.isLight} hero={pal.hero} local={local} total={total} />

      <div
        style={{
          position: 'absolute',
          left: 88,
          right: 100,
          top: 220,
          bottom: 470,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: 18,
        }}
      >
        {beat.tag && (
          <div style={{ fontFamily: FONTS.mono, fontSize: 18, fontWeight: 800, letterSpacing: '0.22em', color: pal.muted }}>
            {beat.tag}
          </div>
        )}

        {/* Fixed borderless anchor headline */}
        <div style={{ fontFamily: FONTS.display, fontSize: 72, lineHeight: 0.98, color: pal.ink, letterSpacing: '-0.02em' }}>
          {beat.title ?? 'YANG BERTAHAN ADALAH'}
        </div>

        {/* Mechanical rolling slot window (ZERO card border — pure masked typography!) */}
        <div style={{ position: 'relative', height: rowH, overflow: 'hidden' }}>
          <div
            style={{
              transform: `translateY(${(-rollProg * rowH).toFixed(1)}px)`,
            }}
          >
            {slots.map((word, idx) => {
              const isFinal = idx === slots.length - 1;
              return (
                <div
                  key={`${word}-${idx}`}
                  style={{
                    height: rowH,
                    display: 'flex',
                    alignItems: 'center',
                    fontFamily: FONTS.display,
                    fontSize: word.length <= 10 ? 96 : 74,
                    lineHeight: 1,
                    letterSpacing: '-0.02em',
                    textTransform: 'uppercase',
                    color: isFinal ? pal.hero : pal.muted,
                    transform: isFinal ? `scale(${(0.96 + settle * 0.04).toFixed(4)})` : 'none',
                    transformOrigin: 'left center',
                    textShadow: isFinal && !pal.isLight ? `0 0 54px ${pal.hero}55` : 'none',
                  }}
                >
                  {word}
                </div>
              );
            })}
          </div>
        </div>

        {/* Live hand-drawn ink underline under final locked word */}
        <svg width="548" height="22" viewBox="0 0 548 22" style={{ overflow: 'visible', marginTop: -8 }}>
          <path
            d={lineD}
            fill="none"
            stroke={pal.hero}
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={lineEvo.strokeDasharray}
            strokeDashoffset={lineEvo.strokeDashoffset}
          />
        </svg>

        {beat.subtitle && (
          <div
            style={{
              fontFamily: FONTS.sans,
              fontSize: 27,
              fontWeight: 500,
              color: pal.muted,
              maxWidth: 760,
              lineHeight: 1.45,
              marginTop: 12,
              opacity: interpolate(local, [rollEnd, rollEnd + 16], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }),
            }}
          >
            {beat.subtitle}
          </div>
        )}
      </div>
    </SceneTransition>
  );
};
