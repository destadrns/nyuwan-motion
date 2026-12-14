import React from 'react';
import { Bell, Quote, TrendingUp } from 'lucide-react';
import { evolvePath } from '@remotion/paths';
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame } from 'remotion';
import { FONTS, resolveMoodColors, type TalkingHeadTheme } from '../themes';
import type { OverlayBeat } from '../types';
import { SceneTransition } from './SceneTransition';
import { DirectionalBlurLayer, StoryIcon } from './VisualScenes';

/**
 * Editorial Magazine Quote Stage with animated brush-highlighter sweep & audio spectrum.
 */
export const QuoteHighlightScene: React.FC<{
  beat: OverlayBeat;
  theme: TalkingHeadTheme;
  local: number;
  total: number;
  fps: number;
}> = ({ beat, theme, local, total }) => {
  const mood = resolveMoodColors(theme, beat.mood);
  const markSweep = interpolate(local, [10, 32], [0, 100], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const isPaper = theme.isLight || beat.mood === 'neutral';
  const bg = isPaper ? '#F4EFE6' : mood.stageBg;
  const ink = isPaper ? '#141413' : '#F8FAFC';
  const markColor = isPaper ? '#FACC15' : mood.accent;

  return (
    <SceneTransition
      styleType={beat.transition ?? 'whip-slide'}
      local={local}
      total={total}
      ribbonA={beat.ribbonColors?.[0] ?? (isPaper ? '#D9381E' : mood.accent)}
      ribbonB={beat.ribbonColors?.[1] ?? markColor}
      bg={bg}
      zIndex={34}
    >
      <AbsoluteFill style={{ padding: '240px 156px 460px 84px' }}>
        <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'center', gap: 26 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <Quote size={40} color={isPaper ? '#D9381E' : mood.accent} strokeWidth={2.5} />
            <span style={{ fontFamily: FONTS.mono, fontSize: 20, fontWeight: 800, letterSpacing: '0.14em', color: isPaper ? '#78716C' : mood.secondary }}>
              {beat.tag ?? 'EDITORIAL NOTE'}
            </span>
          </div>

          <div style={{ fontFamily: FONTS.serif, fontStyle: 'italic', fontSize: 56, lineHeight: 1.24, color: ink }}>
            “{beat.title}
            {beat.highlightPhrase ? (
              <>
                {' '}
                <span style={{ position: 'relative', display: 'inline-block', padding: '0 10px' }}>
                  <span
                    style={{
                      position: 'absolute',
                      left: 0,
                      bottom: 6,
                      height: '44%',
                      width: `${markSweep}%`,
                      background: markColor,
                      opacity: isPaper ? 0.85 : 0.38,
                      zIndex: -1,
                      borderRadius: 6,
                    }}
                  />
                  <span style={{ fontWeight: 700 }}>{beat.highlightPhrase}”</span>
                </span>
              </>
            ) : (
              '”'
            )}
          </div>

          {beat.subtitle && (
            <div style={{ fontFamily: FONTS.sans, fontSize: 28, fontWeight: 600, color: isPaper ? '#57534E' : '#CBD5E1', lineHeight: 1.4 }}>
              {beat.subtitle}
            </div>
          )}

          {beat.author && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 8 }}>
              <div style={{ width: 32, height: 3, background: isPaper ? '#D9381E' : mood.accent, borderRadius: 2 }} />
              <div style={{ fontFamily: FONTS.mono, fontSize: 20, fontWeight: 700, color: isPaper ? '#D9381E' : mood.accent }}>
                {beat.author}
              </div>
            </div>
          )}
        </div>
      </AbsoluteFill>
    </SceneTransition>
  );
};

/**
 * Custom Animated SVG Broken Cigarette / Quit-Habit Visual (snaps cleanly in two + smoke dissipates)
 */
export const BrokenHabitScene: React.FC<{
  beat: OverlayBeat;
  theme: TalkingHeadTheme;
  local: number;
  total: number;
  fps: number;
}> = ({ beat, theme, local, total, fps }) => {
  const mood = resolveMoodColors(theme, beat.mood ?? 'victory');
  const enter = interpolate(local, [0, 12], [0, 1], { extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  const exit = local > total - 9 ? interpolate(local, [total - 9, total], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) : 0;

  const snap = spring({ frame: Math.max(0, local - 12), fps, config: { damping: 11, stiffness: 220, mass: 0.7 } });
  const leftRot = -snap * 18;
  const rightRot = snap * 20;
  const gap = snap * 22;
  const smokeFade = Math.max(0, 1 - snap * 1.15);

  const floating = beat.floating ?? true;

  return (
    <div
      style={{
        position: 'absolute',
        left: 68,
        right: 160,
        top: floating ? 720 : 470,
        zIndex: 27,
        opacity: Math.min(enter * 1.5, 1 - exit),
        transform: `translateY(${(1 - enter) * 80 - exit * 70}px) rotate(${floating ? -1.2 : 0}deg)`,
      }}
    >
      <DirectionalBlurLayer id={`habit-blur-${beat.startSec}`} blurX={0} blurY={(1 - enter) * 12 + exit * 12}>
        <div
          style={{
            background: 'rgba(13, 18, 22, 0.93)',
            borderRadius: 26,
            border: `2px solid ${mood.secondary}`,
            boxShadow: '0 26px 64px rgba(0,0,0,0.72)',
            padding: '26px 28px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <span style={{ fontFamily: FONTS.mono, fontSize: 17, fontWeight: 800, color: mood.secondary, letterSpacing: '0.12em' }}>
              {beat.tag ?? 'KEPUTUSAN TEGAS'}
            </span>
            <span
              style={{
                padding: '6px 14px',
                borderRadius: 999,
                background: snap > 0.7 ? '#10B981' : '#EF4444',
                color: '#06120D',
                fontFamily: FONTS.mono,
                fontSize: 16,
                fontWeight: 900,
              }}
            >
              {snap > 0.7 ? 'BERHENTI TOTAL' : '17 TAHUN'}
            </span>
          </div>

          {/* Animated Snapping Cigarette SVG */}
          <svg width="100%" height="152" viewBox="0 0 680 152" style={{ overflow: 'visible' }}>
            {/* Rising smoke wisps fading as cigarette snaps */}
            <g opacity={smokeFade * 0.7}>
              <path
                d={`M 555 28 Q ${565 + Math.sin(local / 6) * 14} 10, 548 -6`}
                fill="none"
                stroke="#94A3B8"
                strokeWidth="5"
                strokeLinecap="round"
              />
              <path
                d={`M 572 30 Q ${586 + Math.cos(local / 7) * 14} 14, 578 0`}
                fill="none"
                stroke="#CBD5E1"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
            </g>
            {/* Left Half (Filter + Paper) */}
            <g transform={`translate(${-gap}, 0) rotate(${leftRot}, 320, 48)`}>
              <rect x="85" y="32" width="102" height="32" rx="6" fill="#D97706" />
              <rect x="187" y="32" width="142" height="32" fill="#F8FAFC" />
              <line x1="187" y1="32" x2="187" y2="64" stroke="#B45309" strokeWidth="4" />
            </g>
            {/* Right Half (Paper + Ember) */}
            <g transform={`translate(${gap}, 0) rotate(${rightRot}, 345, 48)`}>
              <rect x="335" y="32" width="205" height="32" fill="#F1F5F9" />
              <rect x="540" y="32" width="28" height="32" rx="4" fill={snap > 0.6 ? '#475569' : '#EF4444'} />
            </g>
            {/* Impact Crack Sparks */}
            {snap > 0.15 && snap < 0.95 && (
              <g stroke="#F5C56B" strokeWidth="4" strokeLinecap="round">
                <line x1="332" y1="18" x2="322" y2="2" />
                <line x1="336" y1="16" x2="352" y2="4" />
                <line x1="334" y1="78" x2="320" y2="98" />
              </g>
            )}
          </svg>

          <div style={{ fontFamily: FONTS.display, fontSize: 56, lineHeight: 0.95, color: '#FFFFFF', marginTop: 14 }}>
            {beat.title ?? 'DETIK ITU JUGA STOP TOTAL'}
          </div>
          {beat.subtitle && (
            <div style={{ fontFamily: FONTS.sans, fontSize: 22, color: '#CBD5E1', marginTop: 6 }}>
              {beat.subtitle}
            </div>
          )}
        </div>
      </DirectionalBlurLayer>
    </div>
  );
};

/**
 * Borderless Editorial Balance Scale (`verdict-scale`) — ZERO cards/boxes!
 * Real animated SVG mechanical balance beam that physically tilts under weight,
 * paired with oversized Vox-style borderless kinetic typography, live ink strike,
 * and highlighter marker sweep.
 */
export const VerdictScaleScene: React.FC<{
  beat: OverlayBeat;
  theme: TalkingHeadTheme;
  local: number;
  total: number;
  fps: number;
}> = ({ beat, theme, local, total, fps }) => {
  const mood = resolveMoodColors(theme, beat.mood);
  const headIn = spring({ frame: Math.max(0, local - 3), fps, config: { damping: 16, stiffness: 180 } });
  const leftIn = spring({ frame: Math.max(0, local - 10), fps, config: { damping: 15, stiffness: 170 } });
  const tipFrame = Math.min(34, Math.round(total * 0.28));
  const tipSpring = spring({ frame: Math.max(0, local - tipFrame), fps, config: { damping: 11, stiffness: 115, mass: 1.1 } });

  // Physical scale beam angle: starts level/slightly left (-6deg), physically tips right (+13deg)
  const beamDeg = interpolate(tipSpring, [0, 1], [-5.5, 13.5]);
  const beamRad = (beamDeg * Math.PI) / 180;
  const armLen = 250;
  const cx = 420;
  const cy = 158;
  const lx = cx - Math.cos(beamRad) * armLen;
  const ly = cy - Math.sin(beamRad) * armLen;
  const rx = cx + Math.cos(beamRad) * armLen;
  const ry = cy + Math.sin(beamRad) * armLen;

  // Live SVG hand-drawn red strike path on left side & highlighter sweep on right side
  const strikeProg = interpolate(local, [tipFrame + 4, tipFrame + 20], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const markSweep = interpolate(local, [tipFrame + 6, tipFrame + 26], [0, 100], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const strikeD = 'M 6 24 C 120 15, 250 28, 390 12';
  const strikeEvo = evolvePath(strikeProg, strikeD);
  const ink = theme.isLight ? '#141413' : '#F8FAFC';
  const mutedInk = theme.isLight ? '#57534E' : 'rgba(248,250,252,0.62)';
  const dangerCol = '#DC2626';
  const winCol = theme.isLight ? '#0F766E' : '#34D399';
  const hlBg = theme.isLight ? 'rgba(250, 204, 21, 0.42)' : 'rgba(52, 211, 153, 0.24)';

  return (
    <SceneTransition
      styleType={beat.transition ?? 'shutter-split'}
      local={local}
      total={total}
      ribbonA={beat.ribbonColors?.[0] ?? dangerCol}
      ribbonB={beat.ribbonColors?.[1] ?? winCol}
      bg={theme.cutawayBg}
      zIndex={34}
    >
      <AbsoluteFill style={{ padding: '240px 104px 460px 84px', justifyContent: 'center' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
          {/* Editorial Eyebrow + Oversized Borderless Display Headline */}
          <div style={{ opacity: headIn, transform: `translateY(${(1 - headIn) * 28}px)` }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 }}>
              <div style={{ width: 32, height: 3, background: mood.accent }} />
              <span style={{ fontFamily: FONTS.mono, fontSize: 19, fontWeight: 800, color: mood.accent, letterSpacing: '0.18em' }}>
                {beat.tag ?? 'TIMBANGAN FAKTA'}
              </span>
            </div>
            <div style={{ fontFamily: FONTS.display, fontSize: 80, lineHeight: 0.94, color: ink, letterSpacing: '-0.02em' }}>
              {beat.title}
            </div>
          </div>

          {/* Real Physical SVG Balance Scale Beam (ZERO cards!) */}
          <svg width="840" height="310" viewBox="0 0 840 310" style={{ overflow: 'visible', alignSelf: 'center' }}>
            {/* Fulcrum pillar & base */}
            <line x1={cx} y1={cy + 6} x2={cx} y2={288} stroke={ink} strokeWidth="5" strokeLinecap="round" opacity={0.85} />
            <polygon points={`${cx},${cy - 8} ${cx - 22},${cy + 26} ${cx + 22},${cy + 26}`} fill={mood.accent} />
            <line x1={cx - 88} y1={288} x2={cx + 88} y2={288} stroke={ink} strokeWidth="6" strokeLinecap="round" />

            {/* Tilting crossbar beam */}
            <line x1={lx} y1={ly} x2={rx} y2={ry} stroke={ink} strokeWidth="7" strokeLinecap="round" />
            <circle cx={cx} cy={cy} r="10" fill={theme.cutawayBg} stroke={ink} strokeWidth="5" />

            {/* Left pan (lighter / rises up) */}
            <g opacity={leftIn}>
              <line x1={lx} y1={ly} x2={lx - 44} y2={ly + 76} stroke={mutedInk} strokeWidth="2.5" />
              <line x1={lx} y1={ly} x2={lx + 44} y2={ly + 76} stroke={mutedInk} strokeWidth="2.5" />
              <path d={`M ${lx - 54} ${ly + 76} Q ${lx} ${ly + 104} ${lx + 54} ${ly + 76} Z`} fill={dangerCol} opacity={0.85} />
              <circle cx={lx} cy={ly} r="6" fill={dangerCol} />
            </g>

            {/* Right pan (heavier / sinks down with impact weight) */}
            <g opacity={interpolate(tipSpring, [0, 0.25], [0.4, 1], { extrapolateRight: 'clamp' })}>
              <line x1={rx} y1={ry} x2={rx - 52} y2={ry + 80} stroke={winCol} strokeWidth="3" />
              <line x1={rx} y1={ry} x2={rx + 52} y2={ry + 80} stroke={winCol} strokeWidth="3" />
              <path d={`M ${rx - 64} ${ry + 80} Q ${rx} ${ry + 114} ${rx + 64} ${ry + 80} Z`} fill={winCol} />
              <circle cx={rx} cy={ry} r="7" fill={winCol} />
            </g>
          </svg>

          {/* Open-Canvas Borderless Typographic Contrast (Zero Boxes / Zero Borders) */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 38, alignItems: 'start', paddingTop: 6 }}>
            {/* Left side: recedes & struck through with live ink path */}
            <div
              style={{
                opacity: leftIn * interpolate(tipSpring, [0, 1], [1, 0.56]),
                transform: `translateY(${interpolate(tipSpring, [0, 1], [0, -10]).toFixed(1)}px)`,
              }}
            >
              <div style={{ fontFamily: FONTS.mono, fontSize: 17, fontWeight: 800, color: dangerCol, letterSpacing: '0.16em', marginBottom: 8 }}>
                01 · YANG TERLIHAT
              </div>
              <div style={{ position: 'relative', display: 'inline-block' }}>
                <div style={{ fontFamily: FONTS.display, fontSize: 44, lineHeight: 1.04, color: ink }}>
                  {beat.leftTitle}
                </div>
                <svg
                  width="105%"
                  height="38"
                  viewBox="0 0 400 38"
                  preserveAspectRatio="none"
                  style={{ position: 'absolute', left: -4, top: '34%', pointerEvents: 'none' }}
                >
                  <path
                    d={strikeD}
                    fill="none"
                    stroke={dangerCol}
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray={strikeEvo.strokeDasharray}
                    strokeDashoffset={strikeEvo.strokeDashoffset}
                  />
                </svg>
              </div>
              {beat.leftDetail && (
                <div style={{ fontFamily: FONTS.sans, fontSize: 22, color: mutedInk, marginTop: 10, lineHeight: 1.4 }}>
                  {beat.leftDetail}
                </div>
              )}
            </div>

            {/* Right side: heavier winning reality with highlighter marker sweep */}
            <div
              style={{
                borderLeft: `3px solid ${winCol}`,
                paddingLeft: 24,
                opacity: interpolate(tipSpring, [0, 0.3], [0.25, 1], { extrapolateRight: 'clamp' }),
                transform: `translateY(${interpolate(tipSpring, [0, 1], [24, 0]).toFixed(1)}px)`,
              }}
            >
              <div style={{ fontFamily: FONTS.mono, fontSize: 17, fontWeight: 800, color: winCol, letterSpacing: '0.16em', marginBottom: 8 }}>
                02 · YANG MENENTUKAN
              </div>
              <div style={{ position: 'relative', display: 'inline-block' }}>
                <span
                  style={{
                    position: 'absolute',
                    left: -6,
                    bottom: 2,
                    height: '44%',
                    width: `${markSweep.toFixed(1)}%`,
                    background: hlBg,
                    zIndex: 0,
                  }}
                />
                <div style={{ position: 'relative', zIndex: 1, fontFamily: FONTS.display, fontSize: 50, lineHeight: 1.02, color: ink }}>
                  {beat.rightTitle}
                </div>
              </div>
              {beat.rightDetail && (
                <div style={{ fontFamily: FONTS.sans, fontSize: 23, fontWeight: 600, color: ink, opacity: 0.85, marginTop: 10, lineHeight: 1.4 }}>
                  {beat.rightDetail}
                </div>
              )}
            </div>
          </div>
        </div>
      </AbsoluteFill>
    </SceneTransition>
  );
};

/**
 * Animated Editorial Area/Line Growth Chart (for metrics, progress, revenue, fitness gains)
 */
export const GrowthChartScene: React.FC<{
  beat: OverlayBeat;
  theme: TalkingHeadTheme;
  local: number;
  total: number;
}> = ({ beat, theme, local, total }) => {
  const mood = resolveMoodColors(theme, beat.mood);
  const draw = interpolate(local, [10, Math.min(52, total * 0.65)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const pts = beat.points?.length ? beat.points : [
    { label: 'B1', value: 25 },
    { label: 'B2', value: 40 },
    { label: 'B3', value: 56 },
    { label: 'B4', value: 72 },
    { label: 'B6', value: 96 },
  ];
  const w = 720;
  const h = 300;
  const coords = pts.map((p, i) => ({
    x: (i / Math.max(1, pts.length - 1)) * (w - 60) + 30,
    y: h - 30 - (Math.min(100, Math.max(0, p.value)) / 100) * (h - 70),
    label: p.label,
  }));
  const poly = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
  const area = `${coords[0].x},${h - 30} ${poly} ${coords[coords.length - 1].x},${h - 30}`;

  return (
    <SceneTransition
      styleType={beat.transition ?? 'color-sweep'}
      local={local}
      total={total}
      ribbonA={beat.ribbonColors?.[0] ?? mood.accent}
      ribbonB={beat.ribbonColors?.[1] ?? mood.secondary}
      bg={mood.stageBg}
      zIndex={34}
    >
      <AbsoluteFill style={{ padding: '240px 156px 460px 84px' }}>
        <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'center', gap: 22 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontFamily: FONTS.mono, fontSize: 20, fontWeight: 800, color: mood.accent }}>
            <TrendingUp size={24} />
            {beat.tag ?? 'PROGRES'}
          </div>
          <div style={{ fontFamily: FONTS.display, fontSize: 78, lineHeight: 0.96, color: mood.ink }}>{beat.title}</div>
          <div style={{ padding: '16px 0 8px', borderBottom: `2px solid ${mood.accent}44` }}>
            <svg width="100%" height="300" viewBox={`0 0 ${w} ${h}`}>
              <defs>
                <linearGradient id={`chartFill-${beat.startSec}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={mood.accent} stopOpacity="0.42" />
                  <stop offset="100%" stopColor={mood.accent} stopOpacity="0.02" />
                </linearGradient>
                <clipPath id={`clip-${beat.startSec}`}>
                  <rect x="0" y="0" width={w * draw} height={h} />
                </clipPath>
              </defs>
              <g clipPath={`url(#clip-${beat.startSec})`}>
                <polygon points={area} fill={`url(#chartFill-${beat.startSec})`} />
                <polyline points={poly} fill="none" stroke={mood.accent} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
                {coords.map((c, idx) => (
                  <circle key={idx} cx={c.x} cy={c.y} r={idx === coords.length - 1 ? 10 : 6} fill="#FFFFFF" stroke={mood.accent} strokeWidth="4" />
                ))}
              </g>
              {coords.map((c, idx) => (
                <text key={idx} x={c.x} y={h - 6} textAnchor="middle" fill="#94A3B8" fontFamily={FONTS.mono} fontSize="18">
                  {c.label}
                </text>
              ))}
            </svg>
          </div>
        </div>
      </AbsoluteFill>
    </SceneTransition>
  );
};

/**
 * Animated Vertical Story Timeline (Before -> Turning Point -> Outcome)
 */
export const TimelineJourneyScene: React.FC<{
  beat: OverlayBeat;
  theme: TalkingHeadTheme;
  local: number;
  total: number;
  fps: number;
}> = ({ beat, theme, local, total, fps }) => {
  const mood = resolveMoodColors(theme, beat.mood);
  const items = beat.items ?? [];
  const lineFill = interpolate(local, [8, 46], [0, 100], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });

  return (
    <SceneTransition
      styleType={beat.transition ?? 'color-sweep'}
      local={local}
      total={total}
      ribbonA={beat.ribbonColors?.[0] ?? mood.accent}
      ribbonB={beat.ribbonColors?.[1] ?? mood.secondary}
      bg={mood.stageBg}
      zIndex={34}
    >
      <AbsoluteFill style={{ padding: '240px 156px 460px 84px' }}>
        <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'center', gap: 26 }}>
          <div style={{ fontFamily: FONTS.mono, fontSize: 20, fontWeight: 800, color: mood.accent, letterSpacing: '0.14em' }}>
            {beat.tag ?? 'TIMELINE PERUBAHAN'}
          </div>
          <div style={{ fontFamily: FONTS.display, fontSize: 78, lineHeight: 0.96, color: mood.ink }}>{beat.title}</div>
          <div style={{ position: 'relative', paddingLeft: 44, display: 'flex', flexDirection: 'column', gap: 24 }}>
            <div style={{ position: 'absolute', left: 14, top: 14, bottom: 14, width: 4, background: 'rgba(255,255,255,0.12)' }}>
              <div style={{ width: '100%', height: `${lineFill}%`, background: mood.accent }} />
            </div>
            {items.map((item, i) => {
              const pop = spring({ frame: Math.max(0, local - 6 - i * 10), fps, config: { damping: 14, stiffness: 190 } });
              return (
                <div
                  key={i}
                  style={{
                    position: 'relative',
                    background: mood.cardBg,
                    border: `1.5px solid ${item.status === 'good' ? '#10B981' : item.status === 'bad' ? '#EF4444' : mood.accent}`,
                    borderRadius: 20,
                    padding: '20px 24px',
                    opacity: pop,
                    transform: `translateX(${(1 - pop) * 50}px)`,
                  }}
                >
                  <div
                    style={{
                      position: 'absolute',
                      left: -38,
                      top: 26,
                      width: 18,
                      height: 18,
                      borderRadius: '50%',
                      background: item.status === 'good' ? '#10B981' : item.status === 'bad' ? '#EF4444' : mood.accent,
                      border: '3px solid #0B0D12',
                    }}
                  />
                  {item.time && <div style={{ fontFamily: FONTS.mono, fontSize: 16, fontWeight: 700, color: mood.secondary }}>{item.time}</div>}
                  <div style={{ fontFamily: FONTS.sans, fontSize: 28, fontWeight: 800, color: mood.ink }}>{item.label}</div>
                  {item.detail && <div style={{ fontFamily: FONTS.sans, fontSize: 21, color: theme.muted, marginTop: 4 }}>{item.detail}</div>}
                </div>
              );
            })}
          </div>
        </div>
      </AbsoluteFill>
    </SceneTransition>
  );
};

/**
 * Cascading Notification Stack (Medical / Social / Real-world alerts floating cleanly over speaker)
 */
export const NotifStackScene: React.FC<{
  beat: OverlayBeat;
  theme: TalkingHeadTheme;
  local: number;
  total: number;
  fps: number;
}> = ({ beat, theme, local, total, fps }) => {
  const mood = resolveMoodColors(theme, beat.mood);
  const items = beat.items ?? [];
  const exit = local > total - 9 ? interpolate(local, [total - 9, total], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) : 0;

  return (
    <div
      style={{
        position: 'absolute',
        left: 64,
        right: 160,
        top: 940,
        display: 'flex',
        flexDirection: 'column',
        gap: 14,
        zIndex: 28,
        opacity: 1 - exit,
        transform: `translateY(${exit * -70}px)`,
      }}
    >
      {items.map((item, i) => {
        const pop = spring({ frame: Math.max(0, local - i * 8), fps, config: { damping: 12, stiffness: 220 } });
        return (
          <div
            key={i}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 16,
              padding: '18px 22px',
              borderRadius: 20,
              background: 'rgba(13, 16, 22, 0.92)',
              border: `1.5px solid ${item.status === 'bad' ? '#EF4444' : mood.accent}`,
              boxShadow: '0 18px 42px rgba(0,0,0,0.6)',
              opacity: pop,
              transform: `translateY(${(1 - pop) * 55}px) scale(${0.92 + pop * 0.08})`,
            }}
          >
            <div style={{ width: 46, height: 46, borderRadius: 14, background: `${mood.accent}28`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              {beat.icon ? <StoryIcon name={beat.icon} color={mood.accent} size={24} /> : <Bell size={24} color={mood.accent} />}
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontFamily: FONTS.sans, fontSize: 24, fontWeight: 800, color: '#FFFFFF' }}>{item.label}</span>
                {item.time && <span style={{ fontFamily: FONTS.mono, fontSize: 15, color: '#94A3B8' }}>{item.time}</span>}
              </div>
              {item.detail && <div style={{ fontFamily: FONTS.sans, fontSize: 19, color: '#CBD5E1', marginTop: 2 }}>{item.detail}</div>}
            </div>
          </div>
        );
      })}
    </div>
  );
};

/**
 * Live Multi-Bar Studio Audio Equalizer Badge (adds subtle continuous motion energy)
 */
export const VoiceWaveWidget: React.FC<{
  beat: OverlayBeat;
  theme: TalkingHeadTheme;
  local: number;
}> = ({ beat, theme, local }) => {
  const frame = useCurrentFrame();
  const mood = resolveMoodColors(theme, beat.mood);
  const bars = [0.6, 1.0, 0.75, 0.9, 0.55, 0.85, 0.65];

  return (
    <div
      style={{
        position: 'absolute',
        top: 260,
        left: 88,
        display: 'inline-flex',
        alignItems: 'center',
        gap: 12,
        padding: '6px 0',
        zIndex: 26,
        opacity: Math.min(1, local / 10),
        filter: 'drop-shadow(0 3px 10px rgba(0,0,0,0.9))',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 4, height: 24 }}>
        {bars.map((amp, i) => {
          const h = 6 + 18 * amp * (0.45 + 0.55 * Math.abs(Math.sin(frame * 0.28 + i * 1.1)));
          return <span key={i} style={{ width: 4, height: h, borderRadius: 2, background: mood.accent }} />;
        })}
      </div>
      <span style={{ fontFamily: FONTS.mono, fontSize: 26, fontWeight: 800, color: '#F8FAFC', letterSpacing: '0.1em' }}>
        {beat.tag ?? beat.title ?? 'LIVE PODCAST'}
      </span>
    </div>
  );
};
