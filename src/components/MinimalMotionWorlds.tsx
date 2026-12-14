import React from 'react';
import { Easing, interpolate } from 'remotion';
import { FONTS } from '../themes';
import type { OverlayBeat } from '../types';
import { MOTION_CURVES } from './MotionPhysics';
import { SceneTransition } from './SceneTransition';

/** Deterministic PRNG for organic hairline branching & twinkling starfields. */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const VIBRANT_PALETTES = {
  tension: {
    bgTop: '#1B2428',
    bgBot: '#0D1316',
    primary: '#E8A849',
    secondary: '#D4653E',
    tertiary: '#77A894',
    glow: 'rgba(232, 168, 73, 0.24)',
    ink: '#F5F0E6',
  },
  victory: {
    bgTop: '#132629',
    bgBot: '#091416',
    primary: '#10B981',
    secondary: '#38BDF8',
    tertiary: '#E8A849',
    glow: 'rgba(16, 185, 129, 0.24)',
    ink: '#F8FAFC',
  },
  danger: {
    bgTop: '#241215',
    bgBot: '#0E0708',
    primary: '#E11D48',
    secondary: '#F97316',
    tertiary: '#FACC15',
    glow: 'rgba(225, 29, 72, 0.24)',
    ink: '#F8FAFC',
  },
  neutral: {
    bgTop: '#141B29',
    bgBot: '#0A0E16',
    primary: '#2563EB',
    secondary: '#0EA5E9',
    tertiary: '#E8A849',
    glow: 'rgba(37, 99, 235, 0.24)',
    ink: '#F8FAFC',
  },
};

function getPal(mood?: OverlayBeat['mood'], ribbonColors?: [string, string]) {
  const base = VIBRANT_PALETTES[mood ?? 'neutral'] ?? VIBRANT_PALETTES.neutral;
  if (!ribbonColors) return base;
  return { ...base, primary: ribbonColors[0], secondary: ribbonColors[1] };
}

/** Subtle editorial studio backdrop (matte charcoal, warm archival paper, or crisp white studio). */
const EditorialStudioBg: React.FC<{ isLight?: boolean; isWhite?: boolean; accent: string }> = ({
  isLight = false,
  isWhite = false,
  accent,
}) => (
  <div
    style={{
      position: 'absolute',
      inset: 0,
      background: isWhite
        ? `radial-gradient(circle at 50% 35%, #FFFFFF 0%, #EEF2F6 100%)`
        : isLight
          ? `radial-gradient(circle at 50% 35%, #FBF9F5 0%, #EFECE4 100%)`
          : `radial-gradient(circle at 50% 35%, #16181F 0%, #0A0B0F 100%)`,
    }}
  >
    <div
      style={{
        position: 'absolute',
        left: '50%',
        top: '45%',
        width: 680,
        height: 680,
        transform: 'translate(-50%, -50%)',
        borderRadius: '50%',
        background: `radial-gradient(circle, ${accent}1F 0%, transparent 68%)`,
        filter: 'blur(30px)',
      }}
    />
  </div>
);

/** Rich cosmic gradient backdrop + twinkling stars — ONLY for Kurzgesagt space/science scenes. */
const ColorfulBackdrop: React.FC<{
  bgTop: string;
  bgBot: string;
  primary: string;
  secondary: string;
  local: number;
  seed?: number;
}> = ({ bgTop, bgBot, primary, secondary, local, seed = 42 }) => {
  const stars = React.useMemo(() => {
    const rng = mulberry32(seed * 131 + 7);
    return Array.from({ length: 42 }, (_, i) => ({
      x: rng() * 1080,
      y: rng() * 1920,
      r: 1.4 + rng() * 2.8,
      phase: rng() * Math.PI * 2,
      col: i % 5 === 0 ? primary : i % 7 === 0 ? secondary : '#E2E8F0',
    }));
  }, [seed, primary, secondary]);

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        background: `radial-gradient(circle at 50% 44%, ${bgTop} 0%, ${bgBot} 78%)`,
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: '48%',
          width: 760,
          height: 760,
          transform: 'translate(-50%, -50%)',
          borderRadius: '50%',
          background: `radial-gradient(circle, ${primary}2E 0%, ${secondary}16 42%, transparent 72%)`,
          filter: 'blur(26px)',
        }}
      />
      <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }}>
        {stars.map((s, i) => {
          const tw = 0.28 + 0.62 * (0.5 + 0.5 * Math.sin(local * 0.12 + s.phase));
          return <circle key={i} cx={s.x} cy={s.y} r={s.r} fill={s.col} opacity={tw} />;
        })}
      </svg>
    </div>
  );
};

/** Clean expressive headline swap with accent pill payoff. */
const ExpressiveLineSwap: React.FC<{
  line1: string;
  line2?: string;
  local: number;
  swapFrame: number;
  ink: string;
  accent: string;
}> = ({ line1, line2, local, swapFrame, ink, accent }) => {
  const in1 = interpolate(local, [4, 20], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: MOTION_CURVES.expoOut,
  });
  const swap = line2
    ? interpolate(local, [swapFrame - 8, swapFrame + 10], [0, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
        easing: Easing.inOut(Easing.cubic),
      })
    : 0;

  return (
    <div
      style={{
        position: 'absolute',
        top: 310,
        left: 88,
        right: 88,
        height: 110,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
      }}
    >
      <div
        style={{
          position: 'absolute',
          fontFamily: FONTS.sans,
          fontSize: 44,
          fontWeight: 600,
          letterSpacing: '-0.02em',
          color: ink,
          opacity: in1 * (1 - swap),
          transform: `translateY(${((1 - in1) * 16 - swap * 16).toFixed(1)}px)`,
          textShadow: '0 8px 28px rgba(0,0,0,0.55)',
        }}
      >
        {line1}
      </div>
      {line2 && (
        <div
          style={{
            position: 'absolute',
            fontFamily: FONTS.display,
            fontSize: 48,
            fontWeight: 800,
            letterSpacing: '-0.015em',
            color: '#090A0D',
            background: accent,
            padding: '10px 26px',
            borderRadius: 14,
            boxShadow: `0 14px 36px ${accent}55`,
            opacity: swap,
            transform: `translateY(${((1 - swap) * 16).toFixed(1)}px) scale(${(0.94 + swap * 0.06).toFixed(3)})`,
          }}
        >
          {line2}
        </div>
      )}
    </div>
  );
};

/**
 * 1. COLORFUL LUMINOUS BRANCHING TREE (`anim-dan-koe`)
 * Deep midnight cosmos + gradient branching tree + multi-color glowing crown blossoms + pulse rings.
 */
export const AnimDanKoe: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
}> = ({ beat, local, total }) => {
  const pal = getPal(beat.mood ?? 'tension', beat.ribbonColors);
  const depth = 7;

  const branches = React.useMemo(() => {
    const rng = mulberry32((beat.fromNum ?? 5) * 97 + 13);
    const out: Array<{ x1: number; y1: number; x2: number; y2: number; level: number }> = [];
    const tips: Array<{ x: number; y: number; colIdx: number }> = [];
    const walk = (x: number, y: number, angle: number, len: number, level: number) => {
      const x2 = x + Math.cos(angle) * len;
      const y2 = y + Math.sin(angle) * len;
      out.push({ x1: x, y1: y, x2, y2, level });
      if (level >= depth) {
        tips.push({ x: x2, y: y2, colIdx: Math.floor(rng() * 3) });
        return;
      }
      const spread = (0.34 - level * 0.026) * (0.85 + rng() * 0.3);
      const decay = 0.77 + rng() * 0.06;
      walk(x2, y2, angle - spread, len * decay, level + 1);
      walk(x2, y2, angle + spread, len * decay, level + 1);
    };
    walk(540, 1290, -Math.PI / 2, 168, 0);
    return { out, tips };
  }, [beat.fromNum]);

  const growEnd = Math.round(total * 0.6);
  const pulseP = interpolate(local, [growEnd - 4, total - 10], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: MOTION_CURVES.expoOut,
  });
  const tipCols = [pal.primary, pal.secondary, pal.tertiary];

  return (
    <SceneTransition
      styleType={beat.transition ?? 'iris-portal'}
      local={local}
      total={total}
      ribbonA={pal.primary}
      ribbonB={pal.secondary}
      bg={pal.bgBot}
    >
      <EditorialStudioBg isLight={beat.surface === 'paper' || beat.surface === 'white'} accent={pal.primary} />
      <ExpressiveLineSwap
        line1={beat.title ?? 'satu pilihan.'}
        line2={beat.highlightPhrase}
        local={local}
        swapFrame={growEnd}
        ink={pal.ink}
        accent={pal.primary}
      />

      <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }}>
        <defs>
          <linearGradient id="treeBranchGrad" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stopColor={pal.primary} />
            <stop offset="55%" stopColor={pal.secondary} />
            <stop offset="100%" stopColor={pal.tertiary} />
          </linearGradient>
        </defs>

        {/* Glowing dual root rings */}
        <circle cx={540} cy={1290} r={116 + pulseP * 44} fill="none" stroke={pal.primary} strokeOpacity={0.42 * (1 - pulseP * 0.45)} strokeWidth={2.2} />
        <circle cx={540} cy={1290} r={76 + pulseP * 22} fill="none" stroke={pal.secondary} strokeOpacity={0.32} strokeWidth={1.6} strokeDasharray="5 8" />
        <circle cx={540} cy={1290} r={14} fill={pal.primary} />
        <circle cx={540} cy={1290} r={6} fill="#FFFFFF" />

        {/* Luminous gradient branches */}
        {branches.out.map((b, i) => {
          const levelStart = 6 + (b.level / (depth + 1)) * (growEnd - 12);
          const levelEnd = levelStart + Math.max(8, (growEnd - 12) / (depth + 1));
          const p = interpolate(local, [levelStart, levelEnd], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: MOTION_CURVES.expoOut,
          });
          if (p <= 0.001) return null;
          return (
            <line
              key={i}
              x1={b.x1}
              y1={b.y1}
              x2={b.x1 + (b.x2 - b.x1) * p}
              y2={b.y1 + (b.y2 - b.y1) * p}
              stroke="url(#treeBranchGrad)"
              strokeOpacity={Math.max(0.42, 0.96 - b.level * 0.06)}
              strokeWidth={Math.max(1.2, 3.2 - b.level * 0.25)}
              strokeLinecap="round"
            />
          );
        })}

        {/* Multi-color glowing crown blossoms */}
        {pulseP > 0 &&
          branches.tips.map((tip, i) => {
            const driftY = (i % 5 === 0 ? -1 : 0) * pulseP * (24 + (i % 19));
            const c = tipCols[tip.colIdx];
            return (
              <g key={i} opacity={Math.min(1, pulseP * 2.2)}>
                {i % 3 === 0 && <circle cx={tip.x} cy={tip.y + driftY} r={8} fill={c} opacity={0.28} />}
                <circle cx={tip.x} cy={tip.y + driftY} r={i % 4 === 0 ? 4.4 : 2.8} fill={c} />
              </g>
            );
          })}
      </svg>
    </SceneTransition>
  );
};

/**
 * 2. VIBRANT STEP CLIMB & ORBIT (`anim-minimal-steps`)
 * Colorful glowing glass bars rising with luminous rims, radiant energy orb hopping to a ringed peak.
 */
export const AnimMinimalSteps: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
}> = ({ beat, local, total }) => {
  const pal = getPal(beat.mood ?? 'victory', beat.ribbonColors);
  const count = 5;
  const barW = 112;
  const gap = 22;
  const totalW = count * barW + (count - 1) * gap;
  const startX = (1080 - totalW) / 2;
  const baseY = 1480;
  const heights = [190, 320, 450, 580, 710];
  const stepColors = ['#38BDF8', '#60A5FA', '#A78BFA', '#F472B6', pal.primary];

  const riseEnd = Math.round(total * 0.24);
  const hopEnd = Math.round(total * 0.66);
  const hopProg = interpolate(local, [riseEnd, hopEnd], [0, count - 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.quad),
  });
  const seg = Math.min(count - 2, Math.floor(hopProg));
  const frac = hopProg - seg;
  const stepCenterX = (idx: number) => startX + idx * (barW + gap) + barW / 2;
  const stepTopY = (idx: number) => baseY - heights[idx];

  const dotX = interpolate(frac, [0, 1], [stepCenterX(seg), stepCenterX(seg + 1)]);
  const linearY = interpolate(frac, [0, 1], [stepTopY(seg), stepTopY(seg + 1)]);
  const arcY = Math.sin(frac * Math.PI) * 115;
  const dotY = local < riseEnd ? stepTopY(0) - 28 : linearY - arcY - 28;
  const dotVis = interpolate(local, [riseEnd - 6, riseEnd + 4], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const orbitP = interpolate(local, [hopEnd, hopEnd + 24], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: MOTION_CURVES.expoOut,
  });

  const topX = stepCenterX(count - 1);
  const topY = stepTopY(count - 1) - 28;

  return (
    <SceneTransition
      styleType={beat.transition ?? 'color-sweep'}
      local={local}
      total={total}
      ribbonA={pal.primary}
      ribbonB={pal.secondary}
      bg={pal.bgBot}
    >
      <EditorialStudioBg isLight={beat.surface === 'paper' || beat.surface === 'white'} accent={pal.primary} />
      <ExpressiveLineSwap
        line1={beat.title ?? 'langkah kecil hari ini.'}
        line2={beat.highlightPhrase}
        local={local}
        swapFrame={hopEnd}
        ink={pal.ink}
        accent={pal.primary}
      />

      <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }}>
        {/* Colorful glowing gradient bars */}
        {heights.map((h, i) => {
          const p = interpolate(local, [4 + i * 4, riseEnd + i * 2], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: MOTION_CURVES.expoOut,
          });
          const curH = h * p;
          const c = stepColors[i];
          const x = startX + i * (barW + gap);
          const y = baseY - curH;
          return (
            <g key={i}>
              <rect x={x} y={y} width={barW} height={curH} rx={12} fill={c} fillOpacity={0.16} stroke={c} strokeOpacity={0.78} strokeWidth={2.2} />
              <line x1={x + 12} y1={y + 2} x2={x + barW - 12} y2={y + 2} stroke="#FFFFFF" strokeOpacity={0.85} strokeWidth={3} strokeLinecap="round" />
            </g>
          );
        })}

        {/* Radiant orbital rings & colorful sparks at peak */}
        {orbitP > 0 && (
          <g opacity={orbitP}>
            <ellipse cx={topX} cy={topY} rx={138 * orbitP} ry={38 * orbitP} fill="none" stroke={pal.primary} strokeOpacity={0.85} strokeWidth={2.4} />
            <circle cx={topX} cy={topY} r={90 * orbitP} fill="none" stroke={pal.secondary} strokeOpacity={0.55} strokeWidth={1.8} strokeDasharray="5 8" />
            {[
              [-112, -74, pal.primary],
              [98, -90, pal.secondary],
              [-138, 40, pal.tertiary],
              [128, 54, '#FACC15'],
              [20, -120, '#F472B6'],
              [-54, 96, pal.primary],
            ].map(([dx, dy, col], idx) => (
              <circle key={idx} cx={topX + (dx as number) * orbitP} cy={topY + (dy as number) * orbitP} r={idx % 2 === 0 ? 5 : 3.4} fill={col as string} />
            ))}
          </g>
        )}

        {/* Glowing energy orb */}
        <g opacity={dotVis}>
          <circle cx={dotX} cy={dotY} r={34} fill={pal.primary} opacity={0.28} />
          <circle cx={dotX} cy={dotY} r={19} fill={pal.primary} />
          <circle cx={dotX - 5} cy={dotY - 5} r={6} fill="#FFFFFF" opacity={0.9} />
        </g>
      </svg>
    </SceneTransition>
  );
};

/**
 * 3. KURZGESAGT COSMOS / FLAT-VECTOR ORB STACK (`anim-kurzgesagt`)
 * Inspired by claude-animation-skills /kurzgesagt: starry deep indigo space, flat-vector glowing orbs
 * with crisp crescent shadows, orbital rings, and vibrant color-coded pill labels.
 */
export const AnimKurzgesagt: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
}> = ({ beat, local, total }) => {
  const pal = getPal(beat.mood ?? 'neutral', beat.ribbonColors);
  const items = (beat.items ?? []).slice(0, 4);
  const orbColors = [
    { main: '#38BDF8', shadow: '#1D4ED8', pill: '#0284C7' },
    { main: '#F59E0B', shadow: '#B45309', pill: '#D97706' },
    { main: '#F43F5E', shadow: '#9F1239', pill: '#E11D48' },
    { main: '#10B981', shadow: '#047857', pill: '#059669' },
  ];

  const badgeIn = interpolate(local, [4, 20], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: MOTION_CURVES.expoOut,
  });

  return (
    <SceneTransition
      styleType={beat.transition ?? 'iris-portal'}
      local={local}
      total={total}
      ribbonA="#F43F5E"
      ribbonB="#38BDF8"
      bg="#0C0B28"
    >
      <ColorfulBackdrop bgTop="#1D1652" bgBot="#0B0A24" primary="#F59E0B" secondary="#38BDF8" local={local} seed={77} />

      {/* Top vibrant Kurzgesagt pill banner */}
      <div
        style={{
          position: 'absolute',
          top: 280,
          left: 88,
          right: 88,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          opacity: badgeIn,
          transform: `translateY(${((1 - badgeIn) * 20).toFixed(1)}px)`,
        }}
      >
        {beat.tag && (
          <div
            style={{
              fontFamily: FONTS.sans,
              fontSize: 24,
              fontWeight: 800,
              color: '#0B0A24',
              background: '#FACC15',
              padding: '8px 24px',
              borderRadius: 999,
              boxShadow: '0 10px 28px rgba(250,204,21,0.42)',
              marginBottom: 16,
            }}
          >
            {beat.tag}
          </div>
        )}
        {beat.title && (
          <div
            style={{
              fontFamily: FONTS.display,
              fontSize: 58,
              lineHeight: 1.0,
              color: '#FFFFFF',
              textTransform: 'uppercase',
              textShadow: '0 8px 26px rgba(0,0,0,0.55)',
            }}
          >
            {beat.title}
          </div>
        )}
      </div>

      {/* Stacked flat-vector planets with crescent shadows + alternating colored pill tags */}
      <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }}>
        {/* Central vertical orbit spine */}
        <line x1={540} y1={520} x2={540} y2={1400} stroke="#A78BFA" strokeOpacity={0.28} strokeWidth={2.5} strokeDasharray="6 10" />

        {items.map((item, i) => {
          const cy = 620 + i * 235;
          const r = i === 1 ? 82 : i === 0 ? 64 : 68;
          const pop = interpolate(local, [10 + i * 10, 28 + i * 10], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: MOTION_CURVES.expoOut,
          });
          const oc = orbColors[i % orbColors.length];
          const onLeft = i % 2 === 0;
          const floatY = Math.sin(local * 0.08 + i * 1.4) * 6;
          return (
            <g key={i} opacity={pop} transform={`translate(0, ${((1 - pop) * 32 + floatY).toFixed(1)})`}>
              {/* Outer aura glow */}
              <circle cx={540} cy={cy} r={r + 24} fill={oc.main} opacity={0.18} />
              {/* Saturn ring on second orb */}
              {i === 1 && (
                <ellipse
                  cx={540}
                  cy={cy}
                  rx={148}
                  ry={34}
                  fill="none"
                  stroke="#FDE68A"
                  strokeWidth={9}
                  strokeOpacity={0.85}
                  transform={`rotate(-11 540 ${cy})`}
                />
              )}
              {/* Flat-vector planet body + dark crescent shadow */}
              <circle cx={540} cy={cy} r={r} fill={oc.main} />
              <path
                d={`M 540 ${cy - r} A ${r} ${r} 0 1 0 540 ${cy + r} A ${r * 0.65} ${r} 0 1 1 540 ${cy - r} Z`}
                fill={oc.shadow}
                opacity={0.72}
              />
              {/* Connector hairline to side pill */}
              <line
                x1={onLeft ? 540 - r - 12 : 540 + r + 12}
                y1={cy}
                x2={onLeft ? 390 : 690}
                y2={cy}
                stroke={oc.main}
                strokeWidth={2.5}
                strokeOpacity={0.85}
              />
              <circle cx={onLeft ? 390 : 690} cy={cy} r={5} fill="#FFFFFF" />
            </g>
          );
        })}
      </svg>

      {/* Crisp rounded Kurzgesagt pill labels flanking the planets */}
      {items.map((item, i) => {
        const cy = 620 + i * 235;
        const pop = interpolate(local, [14 + i * 10, 30 + i * 10], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: MOTION_CURVES.expoOut,
        });
        const oc = orbColors[i % orbColors.length];
        const onLeft = i % 2 === 0;
        return (
          <div
            key={`pill-${i}`}
            style={{
              position: 'absolute',
              top: cy - 38,
              ...(onLeft ? { left: 64, width: 315, alignItems: 'flex-end', textAlign: 'right' } : { right: 64, width: 315, alignItems: 'flex-start', textAlign: 'left' }),
              display: 'flex',
              flexDirection: 'column',
              opacity: pop,
              transform: `translateX(${((1 - pop) * (onLeft ? -18 : 18)).toFixed(1)}px)`,
            }}
          >
            <div
              style={{
                fontFamily: FONTS.sans,
                fontSize: 23,
                fontWeight: 800,
                color: '#FFFFFF',
                background: oc.pill,
                padding: '7px 16px',
                borderRadius: 12,
                boxShadow: `0 8px 22px ${oc.pill}66`,
                lineHeight: 1.15,
              }}
            >
              {item.label}
            </div>
            {item.detail && (
              <div style={{ fontFamily: FONTS.sans, fontSize: 19, fontWeight: 500, color: '#CBD5E1', marginTop: 6, lineHeight: 1.3 }}>
                {item.detail}
              </div>
            )}
          </div>
        );
      })}

      {/* Bottom payoff caption inside scene */}
      {beat.subtitle && (
        <div
          style={{
            position: 'absolute',
            bottom: 540,
            left: 110,
            right: 110,
            textAlign: 'center',
            fontFamily: FONTS.sans,
            fontSize: 30,
            fontWeight: 600,
            color: '#F8FAFC',
            opacity: badgeIn,
          }}
        >
          {beat.subtitle}
        </div>
      )}
    </SceneTransition>
  );
};

/**
 * 4. COLORFUL LINE GRAPH (`anim-minimal-graph`)
 * Vibrant gradient curve + soft area glow + giant tabular counter.
 */
export const AnimMinimalGraph: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
}> = ({ beat, local, total }) => {
  const pal = getPal(beat.mood ?? 'victory', beat.ribbonColors);
  const pts =
    beat.points && beat.points.length >= 2
      ? beat.points
      : [
          { label: '01', value: beat.fromNum ?? 1 },
          { label: '02', value: Math.round(((beat.fromNum ?? 1) + (beat.toNum ?? 100)) * 0.2) },
          { label: '03', value: Math.round(((beat.fromNum ?? 1) + (beat.toNum ?? 100)) * 0.5) },
          { label: '04', value: beat.toNum ?? 100 },
        ];

  const maxV = Math.max(...pts.map((p) => p.value), 1);
  const left = 110;
  const right = 970;
  const top = 740;
  const bottom = 1320;
  const plotW = right - left;
  const plotH = bottom - top;

  const coords = pts.map((p, i) => ({
    x: left + (i / (pts.length - 1)) * plotW,
    y: bottom - (p.value / maxV) * plotH,
    label: p.label,
    value: p.value,
  }));

  const drawP = interpolate(local, [8, Math.round(total * 0.68)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const segFloat = drawP * (coords.length - 1);
  const segIdx = Math.min(coords.length - 2, Math.floor(segFloat));
  const segFrac = segFloat - segIdx;
  const tipX = interpolate(segFrac, [0, 1], [coords[segIdx].x, coords[segIdx + 1].x]);
  const tipY = interpolate(segFrac, [0, 1], [coords[segIdx].y, coords[segIdx + 1].y]);
  const liveVal = Math.round(interpolate(segFrac, [0, 1], [coords[segIdx].value, coords[segIdx + 1].value]));

  let d = `M ${coords[0].x} ${coords[0].y}`;
  for (let i = 0; i < coords.length - 1; i++) {
    const c0 = coords[i];
    const c1 = coords[i + 1];
    const mx = (c0.x + c1.x) / 2;
    d += ` C ${mx} ${c0.y}, ${mx} ${c1.y}, ${c1.x} ${c1.y}`;
  }
  const areaD = `${d} L ${coords[coords.length - 1].x} ${bottom} L ${coords[0].x} ${bottom} Z`;

  return (
    <SceneTransition
      styleType={beat.transition ?? 'color-sweep'}
      local={local}
      total={total}
      ribbonA={pal.primary}
      ribbonB={pal.secondary}
      bg={pal.bgBot}
    >
      <EditorialStudioBg isLight={beat.surface === 'paper' || beat.surface === 'white'} accent={pal.primary} />
      <div style={{ position: 'absolute', left: 110, right: 110, top: 340 }}>
        <div style={{ fontFamily: FONTS.sans, fontSize: 30, fontWeight: 600, color: pal.primary, marginBottom: 10 }}>
          {beat.title ?? 'Pertumbuhan'}
        </div>
        <div style={{ fontFamily: FONTS.display, fontSize: 120, lineHeight: 0.95, letterSpacing: '-0.03em', color: '#FFFFFF', fontVariantNumeric: 'tabular-nums' }}>
          {beat.prefix ?? ''}
          {liveVal.toLocaleString('id-ID')}
          {beat.unit ?? ''}
        </div>
      </div>

      <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }}>
        <defs>
          <linearGradient id="graphStrokeGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={pal.secondary} />
            <stop offset="100%" stopColor={pal.primary} />
          </linearGradient>
          <linearGradient id="graphAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={pal.primary} stopOpacity="0.34" />
            <stop offset="100%" stopColor={pal.primary} stopOpacity="0" />
          </linearGradient>
          <clipPath id="graphRevealClip">
            <rect x={left - 10} y={top - 30} width={Math.max(0, tipX - left + 12)} height={plotH + 60} />
          </clipPath>
        </defs>

        {[0, 0.25, 0.5, 0.75, 1].map((g) => (
          <line key={g} x1={left} y1={bottom - g * plotH} x2={right} y2={bottom - g * plotH} stroke="rgba(255,255,255,0.12)" strokeWidth={1.5} />
        ))}
        <path d={areaD} fill="url(#graphAreaGrad)" clipPath="url(#graphRevealClip)" />
        <path d={d} fill="none" stroke="url(#graphStrokeGrad)" strokeWidth={6.5} strokeLinecap="round" clipPath="url(#graphRevealClip)" />

        <line x1={tipX} y1={tipY} x2={tipX} y2={bottom} stroke={pal.primary} strokeOpacity={0.55} strokeWidth={2} strokeDasharray="5 6" />
        <circle cx={tipX} cy={tipY} r={22} fill={pal.primary} opacity={0.28} />
        <circle cx={tipX} cy={tipY} r={11} fill="#FFFFFF" stroke={pal.primary} strokeWidth={4} />

        {coords.map((c, i) => (
          <text key={i} x={c.x} y={bottom + 46} textAnchor="middle" fill="#CBD5E1" fontFamily={FONTS.sans} fontSize={22} fontWeight={600}>
            {c.label}
          </text>
        ))}
      </svg>
    </SceneTransition>
  );
};

/**
 * 5. VIBRANT EXPLODED 3D BREAKDOWN (`anim-exploded-breakdown`)
 * Multi-color glowing isometric glass slabs separating cleanly along Z with numbered callouts.
 */
export const AnimExplodedBreakdown: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
}> = ({ beat, local, total }) => {
  const pal = getPal(beat.mood ?? 'neutral', beat.ribbonColors);
  const isWhite = beat.surface === 'white';
  const isLight = isWhite || beat.surface === 'paper';
  const items = (beat.items ?? []).slice(0, 4);
  const slabColors = isLight
    ? ['#2563EB', '#EC4899', '#F59E0B', '#0D9488']
    : ['#38BDF8', '#EC4899', '#F59E0B', '#10B981'];
  const expand = interpolate(local, [8, Math.round(total * 0.42)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: MOTION_CURVES.expoOut,
  });

  return (
    <SceneTransition
      styleType={beat.transition ?? 'iris-portal'}
      local={local}
      total={total}
      ribbonA={pal.primary}
      ribbonB={pal.secondary}
      bg={isWhite ? '#EEF2F6' : isLight ? '#EFECE4' : pal.bgBot}
    >
      <EditorialStudioBg isLight={isLight} isWhite={isWhite} accent={pal.primary} />

      <div style={{ position: 'absolute', left: 96, right: 96, top: 280 }}>
        <div style={{ fontFamily: FONTS.mono, fontSize: 19, fontWeight: 700, letterSpacing: '0.2em', color: pal.primary, textTransform: 'uppercase' }}>
          {beat.tag ?? 'EXPLODED BREAKDOWN'}
        </div>
        {beat.title && (
          <div style={{ fontFamily: FONTS.display, fontSize: 64, lineHeight: 0.98, color: isLight ? '#0F172A' : '#FFFFFF', marginTop: 10, textTransform: 'uppercase' }}>
            {beat.title}
          </div>
        )}
      </div>

      <div style={{ position: 'absolute', left: 96, right: 96, top: 550, height: 840 }}>
        {items.map((item, i) => {
          const yCenter = 100 + i * (165 * expand + 26);
          const itemIn = interpolate(local, [10 + i * 7, 26 + i * 7], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: MOTION_CURVES.expoOut,
          });
          const accent = item.status === 'bad' ? '#E11D48' : item.status === 'good' ? (isLight ? '#0D9488' : '#10B981') : slabColors[i % slabColors.length];
          return (
            <div
              key={`${item.label}-${i}`}
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: yCenter,
                display: 'flex',
                alignItems: 'center',
                gap: 28,
                opacity: itemIn,
              }}
            >
              <div style={{ width: 280, height: 112, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <div
                  style={{
                    width: 215,
                    height: 120,
                    borderRadius: 20,
                    background: isLight
                      ? `linear-gradient(135deg, ${accent}38, ${accent}12)`
                      : `linear-gradient(135deg, ${accent}55, ${accent}14)`,
                    border: `2.6px solid ${accent}`,
                    boxShadow: isLight ? `0 16px 32px ${accent}24` : `0 18px 38px ${accent}33`,
                    transform: 'perspective(900px) rotateX(54deg) rotateZ(-32deg)',
                  }}
                />
              </div>

              <div style={{ width: 64 * itemIn, height: 2.2, background: accent, flexShrink: 0 }} />

              <div>
                <div style={{ fontFamily: FONTS.mono, fontSize: 19, fontWeight: 800, color: accent, letterSpacing: '0.16em' }}>
                  0{i + 1}
                </div>
                <div style={{ fontFamily: FONTS.sans, fontSize: 31, fontWeight: 800, color: isLight ? '#0F172A' : '#FFFFFF', lineHeight: 1.18, marginTop: 2 }}>
                  {item.label}
                </div>
                {item.detail && (
                  <div style={{ fontFamily: FONTS.sans, fontSize: 21, fontWeight: 500, color: isLight ? '#475569' : '#CBD5E1', marginTop: 4, lineHeight: 1.35 }}>
                    {item.detail}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </SceneTransition>
  );
};

/**
 * 6. ILLUSTRATED LIFE MILESTONE (`anim-life-milestone`)
 * 2D cartoon/flat-vector character walking along a colorful twilight road (20 -> 30 -> 40),
 * pausing under a warm streetlamp at milestone "40" with a pulsing thought bubble.
 */
export const AnimLifeMilestone: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
}> = ({ beat, local, total }) => {
  const walkEnd = Math.round(total * 0.56);
  const walkP = interpolate(local, [4, walkEnd], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const charX = interpolate(walkP, [0, 1], [150, 725]);
  const isWalking = local < walkEnd;
  const stride = isWalking ? Math.sin(local * 0.55) : 0;
  const bob = isWalking ? Math.abs(Math.sin(local * 0.55)) * 10 : 0;
  const bubbleP = interpolate(local, [walkEnd - 4, walkEnd + 14], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: MOTION_CURVES.expoOut,
  });
  const headIn = interpolate(local, [4, 20], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.expoOut });

  return (
    <SceneTransition styleType={beat.transition ?? 'iris-portal'} local={local} total={total} ribbonA="#C8553D" ribbonB="#1F5673" bg="#F3EDE2">
      {/* Warm Archival Parchment & Golden-Hour Editorial Sky (zero AI purple) */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'linear-gradient(180deg, #F6F1E7 0%, #EFE6D5 52%, #E5D4BA 80%, #1F2429 100%)',
        }}
      />

      {/* Top clean headline */}
      <div
        style={{
          position: 'absolute',
          top: 290,
          left: 88,
          right: 88,
          textAlign: 'center',
          opacity: headIn,
          transform: `translateY(${((1 - headIn) * 18).toFixed(1)}px)`,
        }}
      >
        <div style={{ fontFamily: FONTS.mono, fontSize: 20, fontWeight: 700, letterSpacing: '0.2em', color: '#C8553D' }}>
          {beat.tag ?? 'USIA 40 TAHUN'}
        </div>
        <div style={{ fontFamily: FONTS.display, fontSize: 60, lineHeight: 1.0, color: '#16181C', marginTop: 10, textTransform: 'uppercase' }}>
          {beat.title ?? 'SUDAH BERARTI HIDUPMU?'}
        </div>
      </div>

      <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }}>
        {/* Layered Studio Ghibli / Editorial sage & slate hills */}
        <path d="M 0 1220 Q 260 1080 540 1180 T 1080 1140 L 1080 1560 L 0 1560 Z" fill="#C9C0AE" />
        <path d="M 0 1290 Q 340 1210 680 1280 T 1080 1250 L 1080 1560 L 0 1560 Z" fill="#5D736B" />

        {/* Warm terracotta sun */}
        <circle cx={810} cy={990} r={108} fill="#D97B48" opacity={0.18} />
        <circle cx={810} cy={990} r={64} fill="#D4653E" opacity={0.92} />

        {/* Deep charcoal asphalt road & warm ivory dashes */}
        <rect x={0} y={1330} width={1080} height={600} fill="#1E2227" />
        <line x1={0} y1={1330} x2={1080} y2={1330} stroke="#C8553D" strokeOpacity={0.75} strokeWidth={3.5} />
        <line x1={60} y1={1435} x2={1020} y2={1435} stroke="#EFE6D5" strokeOpacity={0.35} strokeWidth={5} strokeDasharray="34 28" />

        {/* Decade milestones: 20 -> 30 -> 40 */}
        {[
          { x: 240, lbl: '20', active: walkP > 0.15 },
          { x: 500, lbl: '30', active: walkP > 0.55 },
          { x: 810, lbl: '40', active: walkP > 0.92 },
        ].map((m, idx) => (
          <g key={idx}>
            <line x1={m.x} y1={1330} x2={m.x} y2={1215} stroke={m.active ? '#16181C' : '#64748B'} strokeWidth={6} strokeLinecap="round" />
            <rect
              x={m.x - 42}
              y={1160}
              width={84}
              height={54}
              rx={12}
              fill={m.active ? '#C8553D' : '#E5DEC9'}
              stroke={m.active ? '#16181C' : '#8A8172'}
              strokeWidth={2.5}
            />
            <text x={m.x} y={1197} textAnchor="middle" fill={m.active ? '#F6F1E7' : '#52525B'} fontFamily={FONTS.display} fontSize={32} fontWeight={800}>
              {m.lbl}
            </text>
          </g>
        ))}

        {/* Warm golden-hour glow cone over milestone 40 */}
        <path d="M 810 1050 L 660 1330 L 960 1330 Z" fill="#E6A147" opacity={0.14 + bubbleP * 0.14} />

        {/* 2D Animated Character in deep teal jacket + warm ivory pants */}
        <g transform={`translate(${charX.toFixed(1)}, ${(1245 - bob).toFixed(1)})`}>
          <line x1={0} y1={28} x2={stride * 24} y2={85} stroke="#16181C" strokeWidth={9} strokeLinecap="round" />
          <line x1={0} y1={28} x2={-stride * 24} y2={85} stroke="#3F444E" strokeWidth={9} strokeLinecap="round" />
          <rect x={-18} y={-32} width={36} height={64} rx={16} fill="#1F5673" />
          <line x1={0} y1={-16} x2={-stride * 22} y2={26} stroke="#16181C" strokeWidth={8} strokeLinecap="round" />
          <line x1={0} y1={-16} x2={stride * 22} y2={26} stroke="#3F444E" strokeWidth={8} strokeLinecap="round" />
          <circle cx={0} cy={-62} r={26} fill="#F2C9A0" />
          <path d="M -26 -64 Q -24 -94 0 -92 Q 24 -94 26 -64 Q 12 -74 -26 -64 Z" fill="#1C1917" />
          <circle cx={10} cy={-62} r={3.2} fill="#16181C" />
        </g>

        {/* Crisp charcoal thought bubble at milestone 40 */}
        {bubbleP > 0 && (
          <g opacity={bubbleP} transform={`translate(725, ${(1070 - (1 - bubbleP) * 18).toFixed(1)})`}>
            <circle cx={-12} cy={78} r={7} fill="#16181C" />
            <circle cx={-2} cy={58} r={11} fill="#16181C" />
            <rect x={-165} y={-44} width={330} height={84} rx={42} fill="#16181C" />
            <text x={0} y={8} textAnchor="middle" fill="#F6F1E7" fontFamily={FONTS.display} fontSize={30} fontWeight={800}>
              {beat.highlightPhrase ?? 'SUDAH BERARTI?'}
            </text>
          </g>
        )}
      </svg>

      {beat.subtitle && (
        <div
          style={{
            position: 'absolute',
            bottom: 540,
            left: 110,
            right: 110,
            textAlign: 'center',
            fontFamily: FONTS.sans,
            fontSize: 28,
            fontWeight: 500,
            color: '#EFE6D5',
            opacity: headIn,
          }}
        >
          {beat.subtitle}
        </div>
      )}
    </SceneTransition>
  );
};

/**
 * 7. ILLUSTRATED GOLDEN HOURGLASS & MEANING (`anim-hourglass-meaning`)
 * Colorful flat-vector golden hourglass with falling amber sand transforming into glowing hearts/sparks
 * illuminating silhouettes of loved ones below — literally visualizes "usahakan arti selagi masih ada waktu".
 */
export const AnimHourglassMeaning: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
}> = ({ beat, local, total }) => {
  const sandP = interpolate(local, [6, total - 10], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.quad),
  });
  const headIn = interpolate(local, [4, 20], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.expoOut });
  const glowP = interpolate(local, [Math.round(total * 0.25), Math.round(total * 0.72)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: MOTION_CURVES.expoOut,
  });

  return (
    <SceneTransition styleType={beat.transition ?? 'color-sweep'} local={local} total={total} ribbonA="#D98A2B" ribbonB="#5D736B" bg="#0D1618">
      {/* A24 Cinema Deep Pine Slate & Warm Tungsten Gold (zero AI purple) */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'radial-gradient(circle at 50% 42%, #1B2D30 0%, #0E181A 65%, #090F11 100%)',
        }}
      />

      {/* Top headline */}
      <div
        style={{
          position: 'absolute',
          top: 285,
          left: 88,
          right: 88,
          textAlign: 'center',
          opacity: headIn,
          transform: `translateY(${((1 - headIn) * 18).toFixed(1)}px)`,
        }}
      >
        <div style={{ fontFamily: FONTS.mono, fontSize: 20, fontWeight: 700, letterSpacing: '0.2em', color: '#E8A849' }}>
          {beat.tag ?? 'WAKTU TERUS BERJALAN'}
        </div>
        <div style={{ fontFamily: FONTS.display, fontSize: 58, lineHeight: 1.0, color: '#F5F0E6', marginTop: 10, textTransform: 'uppercase' }}>
          {beat.title ?? 'MENGUSAHAKAN ARTI'}
        </div>
      </div>

      <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0, transform: 'translateY(-135px)' }}>
        {/* Warm tungsten aura behind hourglass */}
        <circle cx={540} cy={880} r={245} fill="#E8A849" opacity={0.12 + glowP * 0.08} />

        {/* Brass top & bottom caps */}
        <rect x={375} y={595} width={330} height={28} rx={14} fill="#D98A2B" />
        <rect x={375} y={1137} width={330} height={28} rx={14} fill="#D98A2B" />

        {/* Glass bulbs */}
        <path
          d="M 410 623 L 670 623 C 670 760 568 835 552 880 C 568 925 670 1000 670 1137 L 410 1137 C 410 1000 512 925 528 880 C 512 835 410 760 410 623 Z"
          fill="rgba(245,240,230,0.06)"
          stroke="#EED9B7"
          strokeOpacity={0.7}
          strokeWidth={4}
        />

        {/* Upper sand shrinking */}
        <path
          d={`M ${435 + sandP * 70} ${680 + sandP * 140} L ${645 - sandP * 70} ${680 + sandP * 140} L 540 865 Z`}
          fill="#E8A849"
          opacity={0.92}
        />

        {/* Falling sand stream */}
        <line x1={540} y1={868} x2={540} y2={1120} stroke="#F5E1B9" strokeWidth={5} strokeDasharray="10 8" strokeDashoffset={-local * 4} />

        {/* Lower sand mound growing */}
        <path
          d={`M 426 1132 L 654 1132 L 540 ${(1120 - sandP * 145).toFixed(1)} Z`}
          fill="#D98A2B"
        />

        {/* Curated earthy editorial silhouettes (terracotta, ochre, sage, ivory) */}
        {[
          { x: 250, y: 1290, col: '#D4653E', delay: 0 },
          { x: 390, y: 1320, col: '#E8A849', delay: 6 },
          { x: 690, y: 1320, col: '#77A894', delay: 10 },
          { x: 830, y: 1290, col: '#E8DFD1', delay: 14 },
        ].map((p, idx) => {
          const lit = interpolate(local, [14 + p.delay, 34 + p.delay], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: MOTION_CURVES.expoOut,
          });
          return (
            <g key={idx} opacity={0.35 + lit * 0.65}>
              <circle cx={p.x} cy={p.y} r={52 * lit} fill={p.col} opacity={0.16} />
              <circle cx={p.x} cy={p.y - 22} r={20} fill={p.col} />
              <path d={`M ${p.x - 32} ${p.y + 42} C ${p.x - 32} ${p.y + 4} ${p.x + 32} ${p.y + 4} ${p.x + 32} ${p.y + 42} Z`} fill={p.col} />
              <path
                d={`M 540 1140 Q ${(540 + p.x) / 2} ${1210} ${p.x} ${p.y - 48}`}
                fill="none"
                stroke={p.col}
                strokeOpacity={0.55 * lit}
                strokeWidth={2.5}
                strokeDasharray="6 8"
              />
            </g>
          );
        })}
      </svg>

      {/* Bottom punchline badge */}
      <div
        style={{
          position: 'absolute',
          bottom: 540,
          left: 88,
          right: 88,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          opacity: glowP,
          transform: `translateY(${((1 - glowP) * 16).toFixed(1)}px)`,
        }}
      >
        <div
          style={{
            fontFamily: FONTS.display,
            fontSize: 40,
            color: '#0D1618',
            background: '#E8A849',
            padding: '10px 26px',
            borderRadius: 12,
            boxShadow: '0 12px 30px rgba(232,168,73,0.35)',
          }}
        >
          {beat.highlightPhrase ?? 'BUKAN SEKADAR TAK MATI.'}
        </div>
        {beat.subtitle && (
          <div style={{ fontFamily: FONTS.sans, fontSize: 25, fontWeight: 500, color: '#D6D3C9', marginTop: 14 }}>
            {beat.subtitle}
          </div>
        )}
      </div>
    </SceneTransition>
  );
};

/**
 * 8. ILLUSTRATED DIGITAL ALBUM SHELF (`anim-digital-shelf`)
 * Topic-specific branding illustration: 3x3 grid of muted beige/sepia covers on a crisp studio shelf,
 * then the center vivid bold cover pops out in 3D with electric color contrast ("STAND OUT DULUAN!").
 */
export const AnimDigitalShelf: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
}> = ({ beat, local, total }) => {
  const headIn = interpolate(local, [4, 20], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.expoOut });
  const popStart = Math.round(total * 0.34);
  const pop = interpolate(local, [popStart, popStart + 22], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: MOTION_CURVES.expoOut,
  });
  const mutedCovers = ['#D6CFC2', '#C7BFA9', '#CFC6B8', '#BEB5A4', '#FACC15', '#CBC3B3', '#C2B9A8', '#D3CCC0', '#C5BCA9'];

  return (
    <SceneTransition styleType={beat.transition ?? 'color-sweep'} local={local} total={total} ribbonA="#2563EB" ribbonB="#EC4899" bg="#F8F9FB">
      {/* Crisp Studio Paper backdrop (Design / Agency vibe — totally different from Reflection palette) */}
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #FFFFFF 0%, #F1F5F9 100%)' }} />

      {/* Top clean agency typography */}
      <div
        style={{
          position: 'absolute',
          top: 270,
          left: 88,
          right: 88,
          textAlign: 'center',
          opacity: headIn,
          transform: `translateY(${((1 - headIn) * 16).toFixed(1)}px)`,
        }}
      >
        <div style={{ fontFamily: FONTS.mono, fontSize: 20, fontWeight: 800, letterSpacing: '0.2em', color: '#2563EB' }}>
          {beat.tag ?? 'KATALOG RAK DIGITAL'}
        </div>
        <div style={{ fontFamily: FONTS.display, fontSize: 58, lineHeight: 1.0, color: '#0F172A', marginTop: 10, textTransform: 'uppercase' }}>
          {beat.title ?? 'WARNA KALEM = NYARU'}
        </div>
      </div>

      {/* 3x3 Digital Store Album Shelf */}
      <div
        style={{
          position: 'absolute',
          left: 155,
          right: 155,
          top: 470,
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: 28,
        }}
      >
        {mutedCovers.map((col, idx) => {
          const isHero = idx === 4;
          const tileIn = interpolate(local, [6 + idx * 2, 20 + idx * 2], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: MOTION_CURVES.expoOut,
          });
          const dimOthers = isHero ? 1 : 1 - pop * 0.48;
          const scale = isHero ? 1 + pop * 0.2 : 1 - pop * 0.04;
          return (
            <div
              key={idx}
              style={{
                aspectRatio: '1 / 1',
                borderRadius: 20,
                background: isHero ? 'linear-gradient(135deg, #2563EB 0%, #EC4899 55%, #FACC15 100%)' : col,
                border: isHero ? '4px solid #0F172A' : '1.5px solid rgba(15,23,42,0.1)',
                boxShadow: isHero
                  ? `0 ${Math.round(16 + pop * 28)}px ${Math.round(30 + pop * 36)}px rgba(37,99,235,${(0.28 + pop * 0.24).toFixed(2)})`
                  : '0 6px 16px rgba(15,23,42,0.06)',
                opacity: tileIn * dimOthers,
                transform: `scale(${(scale * (0.88 + tileIn * 0.12)).toFixed(3)}) rotate(${isHero ? (-3 * pop).toFixed(2) : 0}deg)`,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                position: 'relative',
                zIndex: isHero ? 10 : 1,
                padding: 16,
              }}
            >
              {isHero ? (
                <>
                  <div style={{ fontFamily: FONTS.mono, fontSize: 16, fontWeight: 800, color: '#0F172A', background: '#FACC15', padding: '4px 10px', borderRadius: 6 }}>
                    BOLD
                  </div>
                  <div style={{ fontFamily: FONTS.display, fontSize: 34, color: '#FFFFFF', marginTop: 8, letterSpacing: '0.02em', textShadow: '0 4px 12px rgba(0,0,0,0.35)' }}>
                    FSTVLST
                  </div>
                </>
              ) : (
                <>
                  <div style={{ width: '58%', height: 12, borderRadius: 6, background: 'rgba(15,23,42,0.12)' }} />
                  <div style={{ width: '36%', height: 8, borderRadius: 4, background: 'rgba(15,23,42,0.08)', marginTop: 10 }} />
                </>
              )}
            </div>
          );
        })}
      </div>

      {/* Bottom punchline badge */}
      <div
        style={{
          position: 'absolute',
          bottom: 540,
          left: 88,
          right: 88,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          opacity: pop,
          transform: `translateY(${((1 - pop) * 18).toFixed(1)}px)`,
        }}
      >
        <div
          style={{
            fontFamily: FONTS.display,
            fontSize: 42,
            color: '#FFFFFF',
            background: '#2563EB',
            padding: '10px 28px',
            borderRadius: 12,
            boxShadow: '0 14px 32px rgba(37,99,235,0.38)',
          }}
        >
          {beat.highlightPhrase ?? 'STAND OUT DULUAN!'}
        </div>
        {beat.subtitle && (
          <div style={{ fontFamily: FONTS.sans, fontSize: 25, fontWeight: 600, color: '#475569', marginTop: 12 }}>
            {beat.subtitle}
          </div>
        )}
      </div>
    </SceneTransition>
  );
};

/**
 * 9. CLINICAL STOMACH ACID REFLUX (`anim-stomach-acid`)
 * Clinical Warm Ivory (#F8F7F4) + Medical Crimson (#DC2626) + Amber (#F59E0B).
 * Stylized flat-vector stomach filling with animated acid waves & esophageal reflux warning.
 */
export const AnimStomachAcid: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
}> = ({ beat, local, total }) => {
  const headIn = interpolate(local, [4, 18], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.expoOut });
  const fillP = interpolate(local, [10, Math.round(total * 0.62)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const refluxP = interpolate(local, [Math.round(total * 0.56), Math.round(total * 0.78)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: MOTION_CURVES.expoOut,
  });
  const waveShift = (local * 7) % 160;
  const acidY = interpolate(fillP, [0, 1], [1165, 845]);
  const stomachPath =
    'M 495 620 L 495 785 C 435 815, 365 895, 372 1020 C 378 1150, 480 1225, 598 1212 C 698 1200, 745 1118, 722 1030 C 708 975, 650 960, 622 930 C 590 895, 575 835, 565 785 L 565 620 Z';

  return (
    <SceneTransition styleType={beat.transition ?? 'color-sweep'} local={local} total={total} ribbonA="#DC2626" ribbonB="#F59E0B" bg="#F8F7F4">
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #FAF9F6 0%, #F1EFE9 100%)' }} />

      {/* Top clinical header */}
      <div style={{ position: 'absolute', top: 270, left: 88, right: 88, textAlign: 'center', opacity: headIn, transform: `translateY(${((1 - headIn) * 16).toFixed(1)}px)` }}>
        <div style={{ fontFamily: FONTS.mono, fontSize: 20, fontWeight: 800, letterSpacing: '0.2em', color: '#DC2626' }}>
          {beat.tag ?? 'PREDIKSI ASAM LAMBUNG'}
        </div>
        <div style={{ fontFamily: FONTS.display, fontSize: 58, lineHeight: 1.0, color: '#18181B', marginTop: 10, textTransform: 'uppercase' }}>
          {beat.title ?? 'PERUT KOSONG = REFLUKS'}
        </div>
      </div>

      {/* Editorial flat-vector stomach + rising acid */}
      <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }}>
        <defs>
          <clipPath id="stomachSacClip">
            <path d={stomachPath} />
          </clipPath>
          <linearGradient id="acidLiquidGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F59E0B" />
            <stop offset="45%" stopColor="#EF4444" />
            <stop offset="100%" stopColor="#B91C1C" />
          </linearGradient>
        </defs>

        {/* Soft rose studio halo */}
        <circle cx={545} cy={980} r={260} fill="#DC2626" opacity={0.07} />

        {/* Stomach interior */}
        <path d={stomachPath} fill="#FFF5F5" />

        {/* Animated rising acid wave clipped inside stomach */}
        <g clipPath="url(#stomachSacClip)">
          <path
            d={`M ${260 - waveShift} ${acidY} Q ${340 - waveShift} ${acidY - 20}, ${420 - waveShift} ${acidY} T ${580 - waveShift} ${acidY} T ${740 - waveShift} ${acidY} T ${900 - waveShift} ${acidY} L 920 1300 L 240 1300 Z`}
            fill="url(#acidLiquidGrad)"
            opacity={0.92}
          />
          {/* Rising acid bubbles */}
          {[0, 1, 2, 3, 4].map((b) => {
            const bx = 435 + b * 55;
            const by = acidY + 25 + ((b * 43 + local * 3.5) % 150);
            return <circle key={b} cx={bx} cy={by} r={6 + (b % 3) * 3} fill="#FEF3C7" opacity={0.62} />;
          })}
        </g>

        {/* Stomach editorial outline */}
        <path d={stomachPath} fill="none" stroke="#DC2626" strokeWidth={7} strokeLinejoin="round" />

        {/* Esophageal reflux warning arrow */}
        {refluxP > 0.02 && (
          <g opacity={refluxP} transform={`translate(0, ${((1 - refluxP) * 32).toFixed(1)})`}>
            <line x1={530} y1={810} x2={530} y2={655} stroke="#DC2626" strokeWidth={8} strokeLinecap="round" />
            <polygon points="530,625 508,668 552,668" fill="#DC2626" />
          </g>
        )}

        {/* Right callout pill: 07:00 ASAM KELUAR */}
        <g opacity={headIn}>
          <line x1={610} y1={720} x2={690} y2={720} stroke="#D97706" strokeWidth={3} strokeDasharray="6 6" />
          <rect x={690} y={684} width={270} height={72} rx={14} fill="#FFFFFF" stroke="#F59E0B" strokeWidth={2.5} />
          <text x={825} y={716} textAnchor="middle" fill="#B45309" fontFamily={FONTS.mono} fontSize={20} fontWeight={800}>
            07:00 — KELUAR
          </text>
          <text x={825} y={742} textAnchor="middle" fill="#52525B" fontFamily={FONTS.sans} fontSize={18} fontWeight={600}>
            Prediksi jam makan
          </text>
        </g>

        {/* Left callout pill: REFLUKS NAIK */}
        <g opacity={refluxP}>
          <line x1={385} y1={910} x2={310} y2={910} stroke="#DC2626" strokeWidth={3} strokeDasharray="6 6" />
          <rect x={92} y={874} width={218} height={72} rx={14} fill="#DC2626" />
          <text x={201} y={906} textAnchor="middle" fill="#FFFFFF" fontFamily={FONTS.mono} fontSize={20} fontWeight={800}>
            REFLUKS!
          </text>
          <text x={201} y={932} textAnchor="middle" fill="#FEE2E2" fontFamily={FONTS.sans} fontSize={17} fontWeight={600}>
            Perut masih kosong
          </text>
        </g>
      </svg>

      {/* Bottom punchline badge */}
      <div style={{ position: 'absolute', bottom: 540, left: 88, right: 88, display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', opacity: refluxP, transform: `translateY(${((1 - refluxP) * 18).toFixed(1)}px)` }}>
        <div style={{ fontFamily: FONTS.display, fontSize: 40, color: '#FFFFFF', background: '#DC2626', padding: '10px 28px', borderRadius: 12, boxShadow: '0 14px 30px rgba(220,38,38,0.28)' }}>
          {beat.highlightPhrase ?? 'AWAL DISPEPSIA & GERD'}
        </div>
        {beat.subtitle && (
          <div style={{ fontFamily: FONTS.sans, fontSize: 25, fontWeight: 600, color: '#52525B', marginTop: 12 }}>
            {beat.subtitle}
          </div>
        )}
      </div>
    </SceneTransition>
  );
};

/**
 * 10. CLINICAL DAILY MEAL RHYTHM CLOCK (`anim-meal-clock`)
 * Matching Clinical Warm Ivory (#F8F7F4) + Medical Emerald (#0D9488) — zero contrast jump from AnimStomachAcid!
 */
export const AnimMealClock: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
}> = ({ beat, local, total }) => {
  const headIn = interpolate(local, [4, 18], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.expoOut });
  const sweepP = interpolate(local, [10, Math.round(total * 0.68)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const doneP = interpolate(local, [Math.round(total * 0.62), Math.round(total * 0.82)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: MOTION_CURVES.expoOut,
  });

  const cx = 540;
  const cy = 920;
  const r = 215;
  const handAngle = interpolate(sweepP, [0, 1], [-120, 195]);
  const slots = [
    { angle: -120, time: '08:00', label: 'SARAPAN', at: 0.12, tx: 220, ty: 740 },
    { angle: 30, time: '13:00', label: 'MAKAN SIANG', at: 0.45, tx: 860, ty: 940 },
    { angle: 165, time: '19:00', label: 'MAKAN MALAM', at: 0.78, tx: 220, ty: 1100 },
  ];

  return (
    <SceneTransition styleType={beat.transition ?? 'iris-portal'} local={local} total={total} ribbonA="#0D9488" ribbonB="#10B981" bg="#F8F7F4">
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #FAF9F6 0%, #F1EFE9 100%)' }} />

      {/* Top header */}
      <div style={{ position: 'absolute', top: 270, left: 88, right: 88, textAlign: 'center', opacity: headIn, transform: `translateY(${((1 - headIn) * 16).toFixed(1)}px)` }}>
        <div style={{ fontFamily: FONTS.mono, fontSize: 20, fontWeight: 800, letterSpacing: '0.2em', color: '#0D9488' }}>
          {beat.tag ?? 'SOLUSI DR. TIRTA'}
        </div>
        <div style={{ fontFamily: FONTS.display, fontSize: 58, lineHeight: 1.0, color: '#18181B', marginTop: 10, textTransform: 'uppercase' }}>
          {beat.title ?? 'RAPIKAN JAM MAKAN'}
        </div>
      </div>

      {/* Editorial emerald rhythm clock */}
      <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }}>
        <circle cx={cx} cy={cy} r={r + 45} fill="#0D9488" opacity={0.07} />
        <circle cx={cx} cy={cy} r={r} fill="#FFFFFF" stroke="#0D9488" strokeWidth={8} />

        {/* Progress arc */}
        <circle
          cx={cx}
          cy={cy}
          r={r - 20}
          fill="none"
          stroke="#10B981"
          strokeOpacity={0.28}
          strokeWidth={14}
          strokeDasharray={`${(2 * Math.PI * (r - 20) * sweepP).toFixed(1)} 2000`}
          transform={`rotate(-90 ${cx} ${cy})`}
        />

        {/* 12 clock ticks */}
        {Array.from({ length: 12 }).map((_, i) => {
          const rad = (i * 30 * Math.PI) / 180;
          const x1 = cx + Math.cos(rad) * (r - 28);
          const y1 = cy + Math.sin(rad) * (r - 28);
          const x2 = cx + Math.cos(rad) * (r - 10);
          const y2 = cy + Math.sin(rad) * (r - 10);
          return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#94A3B8" strokeWidth={i % 3 === 0 ? 5 : 2.5} strokeLinecap="round" />;
        })}

        {/* Sweeping emerald hand */}
        <g transform={`rotate(${handAngle.toFixed(1)} ${cx} ${cy})`}>
          <line x1={cx} y1={cy} x2={cx} y2={cy - 145} stroke="#0F766E" strokeWidth={9} strokeLinecap="round" />
        </g>
        <circle cx={cx} cy={cy} r={14} fill="#0D9488" />
        <circle cx={cx} cy={cy} r={6} fill="#FFFFFF" />

        {/* 3 locked meal schedule badges */}
        {slots.map((s, idx) => {
          const on = sweepP >= s.at;
          const rad = ((s.angle - 90) * Math.PI) / 180;
          const px = cx + Math.cos(rad) * r;
          const py = cy + Math.sin(rad) * r;
          return (
            <g key={idx} opacity={on ? 1 : 0.25}>
              <circle cx={px} cy={py} r={14} fill={on ? '#0D9488' : '#CBD5E1'} stroke="#FFFFFF" strokeWidth={4} />
              <rect x={s.tx - 118} y={s.ty - 38} width={236} height={76} rx={16} fill={on ? '#FFFFFF' : '#F4F4F5'} stroke={on ? '#0D9488' : '#D4D4D8'} strokeWidth={2.5} />
              <text x={s.tx} y={s.ty - 4} textAnchor="middle" fill={on ? '#0F766E' : '#71717A'} fontFamily={FONTS.mono} fontSize={22} fontWeight={800}>
                {s.time} {on ? '✓' : ''}
              </text>
              <text x={s.tx} y={s.ty + 22} textAnchor="middle" fill="#3F3F46" fontFamily={FONTS.sans} fontSize={18} fontWeight={700}>
                {s.label}
              </text>
            </g>
          );
        })}
      </svg>

      {/* Bottom calm emerald takeaway */}
      <div style={{ position: 'absolute', bottom: 540, left: 88, right: 88, display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', opacity: doneP, transform: `translateY(${((1 - doneP) * 18).toFixed(1)}px)` }}>
        <div style={{ fontFamily: FONTS.display, fontSize: 40, color: '#FFFFFF', background: '#0D9488', padding: '10px 28px', borderRadius: 12, boxShadow: '0 14px 30px rgba(13,148,136,0.28)' }}>
          {beat.highlightPhrase ?? 'LAMBUNG STABIL ✓'}
        </div>
        {beat.subtitle && (
          <div style={{ fontFamily: FONTS.sans, fontSize: 25, fontWeight: 600, color: '#52525B', marginTop: 12 }}>
            {beat.subtitle}
          </div>
        )}
      </div>
    </SceneTransition>
  );
};

/**
 * 11. LIVE TV STAGE & AUDIENCE JOURNEY (`anim-audience-stage`)
 * Warm Archival Parchment (#F6F1E7) + Terracotta (#C8553D) + Deep Pine (#1F5673) editorial illustration:
 * Route arc (BIMA -> JAKARTA) above a live broadcast comedy stage with sweeping spotlights,
 * pulsing ON AIR indicator, and a highlighted front-row spectator holding a gleaming cooking pot (panci).
 */
export const AnimAudienceStage: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
}> = ({ beat, local, total }) => {
  const headIn = interpolate(local, [4, 20], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: MOTION_CURVES.expoOut,
  });
  const routeP = interpolate(local, [8, Math.round(total * 0.48)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const potRise = interpolate(local, [Math.round(total * 0.24), Math.round(total * 0.56)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: MOTION_CURVES.expoOut,
  });
  const tagIn = interpolate(local, [Math.round(total * 0.45), Math.round(total * 0.68)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: MOTION_CURVES.expoOut,
  });
  const livePulse = 0.55 + 0.45 * Math.sin(local * 0.26);
  const beamSwing = Math.sin(local * 0.08) * 14;
  const potBob = Math.sin(local * 0.16) * 6 * potRise;

  // Quadratic Bezier point along Bima (200, 565) -> control (520, 465) -> Jakarta (840, 565)
  const t = routeP;
  const inv = 1 - t;
  const pinX = inv * inv * 200 + 2 * inv * t * 520 + t * t * 840;
  const pinY = inv * inv * 565 + 2 * inv * t * 465 + t * t * 565;

  return (
    <SceneTransition
      styleType={beat.transition ?? 'color-sweep'}
      local={local}
      total={total}
      ribbonA="#C8553D"
      ribbonB="#1F5673"
      bg="#F6F1E7"
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'linear-gradient(180deg, #FAF6EE 0%, #F2E9D8 58%, #E9DEC9 100%)',
        }}
      />

      {/* Editorial header inside golden safe zone */}
      <div
        style={{
          position: 'absolute',
          top: 265,
          left: 88,
          right: 110,
          textAlign: 'center',
          opacity: headIn,
          transform: `translateY(${((1 - headIn) * 18).toFixed(1)}px)`,
        }}
      >
        <div
          style={{
            fontFamily: FONTS.mono,
            fontSize: 20,
            fontWeight: 800,
            letterSpacing: '0.2em',
            color: '#C8553D',
            textTransform: 'uppercase',
          }}
        >
          {beat.tag ?? 'OVJ LIVE · SUBUH SAHUR'}
        </div>
        <div
          style={{
            fontFamily: FONTS.display,
            fontSize: 58,
            lineHeight: 1.02,
            color: '#16181C',
            marginTop: 10,
            textTransform: 'uppercase',
          }}
        >
          {beat.title ?? 'RIGEN BAWA PANCI'}
        </div>
      </div>

      <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }}>
        {/* Travel arc: BIMA -> JAKARTA */}
        <path
          d="M 200 565 Q 520 465 840 565"
          fill="none"
          stroke="#CBD5E1"
          strokeWidth={4}
          strokeDasharray="10 10"
        />
        <path
          d="M 200 565 Q 520 465 840 565"
          fill="none"
          stroke="#C8553D"
          strokeWidth={5}
          strokeLinecap="round"
          strokeDasharray={`${(routeP * 690).toFixed(1)} 900`}
        />
        {/* Origin BIMA */}
        <circle cx={200} cy={565} r={11} fill="#1F5673" stroke="#FAF6EE" strokeWidth={4} />
        <text x={200} y={604} textAnchor="middle" fill="#1F5673" fontFamily={FONTS.mono} fontSize={20} fontWeight={800}>
          {beat.leftTitle ?? 'BIMA'}
        </text>
        {/* Destination JAKARTA */}
        <circle cx={840} cy={565} r={11} fill={routeP > 0.9 ? '#C8553D' : '#94A3B8'} stroke="#FAF6EE" strokeWidth={4} />
        <text x={840} y={604} textAnchor="middle" fill="#16181C" fontFamily={FONTS.mono} fontSize={20} fontWeight={800}>
          {beat.rightTitle ?? 'JAKARTA'}
        </text>
        {/* Moving travel bead */}
        <circle cx={pinX} cy={pinY} r={14} fill="#C8553D" opacity={0.22} />
        <circle cx={pinX} cy={pinY} r={7} fill="#C8553D" />

        {/* Live TV Broadcast Stage Frame (centered inside x: 96..920) */}
        <rect
          x={96}
          y={645}
          width={836}
          height={565}
          rx={28}
          fill="#1A222B"
          stroke="#16181C"
          strokeWidth={4}
        />

        {/* Studio truss & lights */}
        <line x1={128} y1={688} x2={900} y2={688} stroke="#334155" strokeWidth={6} strokeLinecap="round" />
        {/* Pulsing ON AIR pill */}
        <rect x={712} y={666} width={192} height={42} rx={21} fill="#2A1215" stroke="#DC2626" strokeWidth={2} />
        <circle cx={740} cy={687} r={7} fill="#EF4444" opacity={livePulse} />
        <text x={758} y={694} fill="#FECACA" fontFamily={FONTS.mono} fontSize={18} fontWeight={800} letterSpacing="0.1em">
          LIVE 03:30
        </text>

        {/* Sweeping warm spotlight cones */}
        <polygon
          points={`280,688 ${(175 + beamSwing).toFixed(1)},1045 ${(445 + beamSwing).toFixed(1)},1045`}
          fill="#F59E0B"
          opacity={0.14}
        />
        <polygon
          points={`690,688 ${(545 - beamSwing).toFixed(1)},1045 ${(815 - beamSwing).toFixed(1)},1045`}
          fill="#E8A849"
          opacity={0.16}
        />
        <circle cx={280} cy={692} r={10} fill="#FBBF24" />
        <circle cx={690} cy={692} r={10} fill="#FBBF24" />

        {/* Wooden TV comedy stage floor */}
        <path d="M 140 995 L 888 995 L 928 1062 L 100 1062 Z" fill="#C8553D" opacity={0.88} />
        <line x1={140} y1={995} x2={888} y2={995} stroke="#FDE68A" strokeWidth={3} strokeOpacity={0.7} />

        {/* Stage silhouettes (comedians performing on OVJ stage) */}
        {[350, 485, 615].map((sx, idx) => (
          <g key={idx} opacity={0.85}>
            <circle cx={sx} cy={878} r={22} fill="#F6F1E7" />
            <rect x={sx - 24} y={904} width={48} height={74} rx={18} fill={idx === 1 ? '#E8A849' : '#334155'} />
            <line x1={sx} y1={978} x2={sx - 10} y2={1008} stroke="#F6F1E7" strokeWidth={7} strokeLinecap="round" />
            <line x1={sx} y1={978} x2={sx + 10} y2={1008} stroke="#F6F1E7" strokeWidth={7} strokeLinecap="round" />
          </g>
        ))}

        {/* Audience pit (lower stage foreground) */}
        <rect x={100} y={1062} width={828} height={144} rx={12} fill="#111820" />
        {[170, 260, 350, 680, 770, 855].map((ax, idx) => (
          <g key={idx} opacity={0.42}>
            <circle cx={ax} cy={1130} r={20} fill="#5D736B" />
            <path d={`M ${ax - 28} 1206 Q ${ax} 1148 ${ax + 28} 1206 Z`} fill="#1F5673" />
          </g>
        ))}

        {/* Highlighted spectator (Rigen) raising gleaming stainless PANCI */}
        <g transform={`translate(514, ${(1112 - potBob).toFixed(1)})`}>
          {/* Warm halo behind spectator + pot */}
          <circle cx={0} cy={-48} r={88 * potRise} fill="#F59E0B" opacity={0.18} />
          {/* Raised arms */}
          <line x1={-22} y1={22} x2={-54} y2={-38 * potRise} stroke="#E8A849" strokeWidth={11} strokeLinecap="round" />
          <line x1={22} y1={22} x2={54} y2={-38 * potRise} stroke="#E8A849" strokeWidth={11} strokeLinecap="round" />
          {/* Body & head */}
          <path d="M -38 94 Q 0 18 38 94 Z" fill="#C8553D" />
          <circle cx={0} cy={14} r={24} fill="#F2C9A0" />
          <path d="M -24 10 Q -20 -16 0 -14 Q 20 -16 24 10 Z" fill="#16181C" />

          {/* Illustrated stainless steel PANCI (cooking pot with handles + lid + specular shine) */}
          <g transform={`translate(0, ${(-52 * potRise).toFixed(1)}) scale(${(0.35 + potRise * 0.65).toFixed(3)})`}>
            {/* Side handles */}
            <path d="M -60 -12 C -80 -12, -80 12, -60 12" fill="none" stroke="#CBD5E1" strokeWidth={7} strokeLinecap="round" />
            <path d="M 60 -12 C 80 -12, 80 12, 60 12" fill="none" stroke="#CBD5E1" strokeWidth={7} strokeLinecap="round" />
            {/* Pot body */}
            <rect x={-58} y={-24} width={116} height={68} rx={14} fill="#E2E8F0" stroke="#475569" strokeWidth={3.5} />
            <rect x={-40} y={-16} width={18} height={50} rx={8} fill="#FFFFFF" opacity={0.8} />
            {/* Lid + knob */}
            <path d="M -64 -24 Q 0 -52 64 -24 Z" fill="#CBD5E1" stroke="#475569" strokeWidth={3.5} />
            <rect x={-14} y={-50} width={28} height={11} rx={5} fill="#C8553D" />
            {/* Sparkles around pot */}
            <circle cx={-82} cy={-44} r={5} fill="#FBBF24" opacity={tagIn} />
            <circle cx={84} cy={-38} r={6} fill="#FBBF24" opacity={tagIn} />
            <circle cx={72} cy={-64} r={4} fill="#FDE68A" opacity={tagIn} />
          </g>
        </g>
      </svg>

      {/* Bottom editorial takeaway inside safe zone */}
      <div
        style={{
          position: 'absolute',
          top: 1246,
          left: 88,
          right: 110,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          opacity: tagIn,
          transform: `translateY(${((1 - tagIn) * 16).toFixed(1)}px)`,
        }}
      >
        <div
          style={{
            fontFamily: FONTS.display,
            fontSize: 36,
            color: '#FAF6EE',
            background: '#C8553D',
            padding: '10px 28px',
            borderRadius: 12,
            boxShadow: '0 14px 30px rgba(200,85,61,0.28)',
          }}
        >
          {beat.highlightPhrase ?? 'PENONTON UNDIAN PANCI'}
        </div>
        {beat.subtitle && (
          <div
            style={{
              fontFamily: FONTS.sans,
              fontSize: 25,
              fontWeight: 600,
              color: '#3F3F46',
              marginTop: 12,
              lineHeight: 1.35,
            }}
          >
            {beat.subtitle}
          </div>
        )}
      </div>
    </SceneTransition>
  );
};



