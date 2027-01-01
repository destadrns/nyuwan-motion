import React from 'react';
import { Easing, Img, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { SAFE_9_16, SPRING_PRESETS, cameraBreath, fitType } from './KineticMotionKit';

/**
 * EditorialDataKit — 8 Non-SaaS Editorial Visual Languages (Styles 32–39).
 * Built on symmetric centered SAFE_9_16 (left/right: 88, cx=540, width: 904px,
 * top: 236, bottom: 515) so every scene feels bold, centered, and full-presence.
 * Zero invented copy: every word and number comes from props passed from the dialogue.
 */

/** Safe-area column: content is spread over the whole height, so short copy never leaves a void. */
const SafeColumn: React.FC<{ gap?: number; justify?: React.CSSProperties['justifyContent']; children: React.ReactNode }> = ({ gap = 48, justify = 'center', children }) => (
  <div style={{ position: 'absolute', left: SAFE_9_16.left, right: SAFE_9_16.right, top: SAFE_9_16.top, bottom: SAFE_9_16.bottom, display: 'flex', flexDirection: 'column', justifyContent: justify, gap }}>
    {children}
  </div>
);

const PaperGrain: React.FC<{ opacity?: number; dark?: boolean }> = ({ opacity = 0.06, dark = false }) => (
  <div
    style={{
      position: 'absolute',
      inset: 0,
      pointerEvents: 'none',
      opacity,
      backgroundImage: dark
        ? 'radial-gradient(rgba(255,255,255,0.65) 1px, transparent 1.2px), radial-gradient(rgba(255,255,255,0.35) 1px, transparent 1.2px)'
        : 'radial-gradient(rgba(28,22,18,0.55) 1px, transparent 1.2px), linear-gradient(0deg, rgba(28,22,18,0.12) 1px, transparent 1px)',
      backgroundSize: dark ? '29px 29px, 53px 53px' : '19px 19px, 100% 7px',
      backgroundPosition: '0 0, 11px 17px',
    }}
  />
);

const GentleDrift: React.FC<{ amp?: number; children: React.ReactNode }> = ({ amp = 0.45, children }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const b = cameraBreath(f, fps, 5 * amp, 3.5 * amp, 0.01 * amp);
  return (
    <div style={{ position: 'absolute', inset: 0, transform: `translate3d(${b.x.toFixed(1)}px,${b.y.toFixed(1)}px,0) scale(${b.scale.toFixed(4)})` }}>
      {children}
    </div>
  );
};

/** Style 32 — FT Salmon Data Sheet (Financial Times open newsprint chart + inline annotations). */
export const FtSalmonChart: React.FC<{
  kicker?: string;
  headline: string;
  accentWord?: string;
  subtitle?: string;
  /** At least two values taken from the dialogue. */
  points: number[];
  /** Real axis values, top to bottom. Without them the chart is labelled as an illustration. */
  yLabels?: string[];
  xLabels?: [string, string];
  peakLabel?: string;
  noteLabel?: string;
  noteIndex?: number;
  source?: string;
  accent?: string;
  paperColor?: string;
}> = ({
  kicker,
  headline,
  accentWord,
  subtitle,
  points,
  yLabels,
  xLabels,
  peakLabel,
  noteLabel,
  noteIndex,
  source = yLabels ? undefined : 'Ilustrasi',
  accent = '#990F3D',
  paperColor = '#FFF1E5',
}) => {
  if (points.length < 2) throw new Error('FtSalmonChart: points butuh minimal dua nilai dari dialog');
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame: f, fps, config: SPRING_PRESETS.smooth });
  const prog = interpolate(f, [6, 42], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  const W = SAFE_9_16.width;
  const TOP = 70;
  const BASE = 620;
  const x0 = yLabels ? 112 : 12;
  const x1 = W - 22;
  const maxV = Math.max(...points, 0) || 1;
  const coords = points.map((v, i) => [x0 + (i / (points.length - 1)) * (x1 - x0), BASE - (Math.max(0, v) / maxV) * (BASE - TOP - 20)] as const);
  const lineD = coords.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const areaD = `${lineD} L${x1},${BASE} L${x0},${BASE} Z`;
  const peakIdx = points.indexOf(Math.max(...points));
  const [px, py] = coords[peakIdx];
  const nIdx = Math.max(0, Math.min(coords.length - 1, noteIndex ?? peakIdx + 2));
  const [nx, ny] = coords[nIdx];
  const notePop = interpolate(f, [28, 42], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const peakRight = px > W / 2;
  // Prevent peakLabel colliding with top Y-axis tick when curve declines from index 0
  const peakTextX = peakIdx === 0 ? x0 + 18 : px + (peakRight ? -16 : 16);
  const peakTextY = peakIdx === 0 ? 44 : 62;
  const noteAnchor = nIdx === coords.length - 1 ? 'end' : nIdx === 0 ? 'start' : 'middle';

  return (
    <div style={{ position: 'absolute', inset: 0, background: paperColor, overflow: 'hidden' }}>
      <PaperGrain opacity={0.07} />
      <GentleDrift amp={0.35}>
        <div style={{ position: 'absolute', left: SAFE_9_16.left, right: SAFE_9_16.right, top: SAFE_9_16.top, height: 6, background: '#1A1A1A' }} />
        <div style={{ position: 'absolute', left: SAFE_9_16.left, width: 132, top: SAFE_9_16.top, height: 18, background: accent }} />
        <SafeColumn justify="space-between">
          <div style={{ paddingTop: 48, opacity: enter, transform: `translateY(${((1 - enter) * 20).toFixed(1)}px)` }}>
            {kicker ? <div style={{ fontFamily: 'NyuwanMono', fontSize: 28, letterSpacing: 2, color: accent, fontWeight: 700, marginBottom: 14 }}>{kicker.toUpperCase()}</div> : null}
            <div style={{ fontFamily: 'NyuwanSerif', fontWeight: 700, fontSize: fitType(`${headline} ${accentWord ?? ''}`, 118, 60, 2, W, 0.47), lineHeight: 1.0, letterSpacing: -2, color: '#1A1614', textWrap: 'balance' }}>
              {headline}
              {accentWord ? <span style={{ color: accent, fontStyle: 'italic' }}> {accentWord}</span> : null}
            </div>
            {subtitle ? <div style={{ fontFamily: 'DM Sans, NyuwanDisplay', fontSize: 36, color: '#5A4A42', marginTop: 18, lineHeight: 1.28 }}>{subtitle}</div> : null}
          </div>

          <div>
            <svg viewBox={`0 0 ${W} ${xLabels ? 690 : 640}`} style={{ width: W, display: 'block', overflow: 'visible' }}>
              <defs>
                <clipPath id="ft-line-clip">
                  <rect x="0" y="0" width={Math.max(40, W * prog)} height="690" />
                </clipPath>
              </defs>
              {(yLabels ?? ['', '', '', '']).map((lbl, i, all) => {
                const y = TOP + 20 + (i / Math.max(1, all.length - 1)) * (BASE - TOP - 20);
                const zero = i === all.length - 1;
                return (
                  <React.Fragment key={`${lbl}-${i}`}>
                    <line x1={yLabels ? x0 - 8 : 0} y1={y} x2={W} y2={y} stroke={zero ? '#2A221E' : '#DFC9B8'} strokeWidth={zero ? 4 : 2} />
                    {lbl ? <text x="0" y={y + 8} fill="#7A655A" fontFamily="NyuwanMono" fontSize="26">{lbl}</text> : null}
                  </React.Fragment>
                );
              })}
              <g clipPath="url(#ft-line-clip)">
                <path d={areaD} fill={`${accent}26`} />
                <path d={lineD} fill="none" stroke={accent} strokeWidth="11" strokeLinejoin="round" strokeLinecap="round" />
              </g>
              {peakLabel ? (
                <g opacity={interpolate(prog, [0.45, 0.8], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })}>
                  <line x1={px} y1="48" x2={px} y2={BASE} stroke="#1A1614" strokeWidth="3" strokeDasharray="7 7" />
                  <circle cx={px} cy={py} r="14" fill={accent} stroke={paperColor} strokeWidth="5" />
                  <text x={peakTextX} y={peakTextY} textAnchor={peakRight ? 'end' : 'start'} fill="#1A1614" fontFamily="NyuwanMono" fontWeight="700" fontSize="30">{peakLabel.toUpperCase()}</text>
                </g>
              ) : null}
              {noteLabel && nIdx !== peakIdx ? (
                <g opacity={notePop}>
                  <circle cx={nx} cy={ny} r="13" fill="#1A1614" stroke={paperColor} strokeWidth="5" />
                  <text x={noteAnchor === 'end' ? Math.min(x1, nx) : Math.max(x0 + 10, nx)} y={ny + 62 > BASE - 10 ? ny - 32 : ny + 62} textAnchor={noteAnchor} fill={accent} fontFamily="NyuwanMono" fontWeight="700" fontSize="28">{noteLabel.toUpperCase()}</text>
                </g>
              ) : null}
              {xLabels ? (
                <>
                  <text x={x0} y="670" fill="#6E5A4F" fontFamily="NyuwanMono" fontSize="28">{xLabels[0].toUpperCase()}</text>
                  <text x={x1} y="670" textAnchor="end" fill="#6E5A4F" fontFamily="NyuwanMono" fontSize="28">{xLabels[1].toUpperCase()}</text>
                </>
              ) : null}
            </svg>
            {source ? <div style={{ marginTop: 18, fontFamily: 'NyuwanMono', fontSize: 26, color: '#7A655A' }}>{source}</div> : null}
          </div>
        </SafeColumn>
      </GentleDrift>
    </div>
  );
};

/** Style 33 — Unit Waffle / Dot Grid (The Pudding tactile 10x10 proportion matrix, centered & full). */
export const UnitWaffleGrid: React.FC<{
  kicker?: string;
  activeCount: number;
  headline?: string;
  subtitle: string;
  activeLabel?: string;
  restLabel?: string;
  accent?: string;
  paperColor?: string;
}> = ({
  kicker,
  activeCount,
  headline,
  subtitle,
  activeLabel,
  restLabel,
  accent = '#D13B2E',
  paperColor = '#F6F3EB',
}) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const count = Math.max(0, Math.min(100, Math.round(activeCount)));
  const shown = Math.round(interpolate(f, [2, 34], [0, count], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) }));
  const enter = spring({ frame: f, fps, config: SPRING_PRESETS.smooth });
  const legend = [activeLabel ? [`${shown}%`, activeLabel, accent] : null, restLabel ? [`${100 - shown}%`, restLabel, '#141311'] : null].filter((x): x is string[] => x !== null);

  return (
    <div style={{ position: 'absolute', inset: 0, background: paperColor, overflow: 'hidden' }}>
      <PaperGrain opacity={0.05} />
      <GentleDrift amp={0.3}>
        <SafeColumn justify="space-between" gap={28}>
          <div style={{ opacity: enter, transform: `translateY(${((1 - enter) * 18).toFixed(1)}px)` }}>
            {kicker ? <div style={{ fontFamily: 'NyuwanMono', fontSize: 28, letterSpacing: 2.5, color: accent, fontWeight: 700, marginBottom: 10 }}>{kicker.toUpperCase()}</div> : null}
            <div style={{ fontFamily: 'NyuwanSerif', fontWeight: 700, fontSize: headline ? fitType(headline, 128, 60, 1, SAFE_9_16.width, 0.47) : 128, letterSpacing: -3.5, color: '#141311', lineHeight: 0.92, fontVariantNumeric: 'tabular-nums' }}>
              {headline ?? `${shown} dari 100`}
            </div>
            <div style={{ fontFamily: 'NyuwanDisplay', fontSize: 42, color: '#4B463F', marginTop: 14, lineHeight: 1.16, textWrap: 'balance' }}>{subtitle}</div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(10, 1fr)', gap: '10px 0px', justifyItems: 'center' }}>
            {Array.from({ length: 100 }).map((_, i) => {
              const active = i < count;
              const dly = active ? Math.min(32, (i / Math.max(1, count)) * 32) : Math.min(24, Math.floor(i / 10) * 2);
              const pop = spring({ frame: Math.max(0, f - dly), fps, config: SPRING_PRESETS.snappy });
              return (
                <div
                  key={i}
                  style={{
                    width: 68,
                    height: 68,
                    borderRadius: active ? 18 : 99,
                    background: active ? accent : '#DDD6C9',
                    boxShadow: active ? `0 6px 14px ${accent}48` : 'inset 0 2px 4px rgba(0,0,0,0.08)',
                    transform: `scale(${(0.35 + 0.65 * pop).toFixed(3)})`,
                    opacity: pop,
                  }}
                />
              );
            })}
          </div>

          {legend.length ? (
            <div style={{ display: 'flex', gap: 56, borderTop: '3px solid #141311', paddingTop: 16 }}>
              {legend.map(([pct, label, color]) => (
                <div key={label}>
                  <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 64, color, lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>{pct}</div>
                  <div style={{ fontFamily: 'NyuwanMono', fontSize: 28, color: '#5A534A', marginTop: 4 }}>{label.toUpperCase()}</div>
                </div>
              ))}
            </div>
          ) : null}
        </SafeColumn>
      </GentleDrift>
    </div>
  );
};

/** Style 34 — Depth-Behind-Speaker Type (dead-center giant text sandwiched behind RVM-HR foreground!). */
export const DepthBehindType: React.FC<{
  heroWord: string;
  leadItalic?: string;
  kicker?: string;
  accent?: string;
  wordColor?: string;
  bgLayer?: React.ReactNode;
  fgLayer: React.ReactNode;
  top?: number;
  fontSize?: number;
}> = ({
  heroWord,
  leadItalic,
  kicker,
  accent = '#F5C451',
  wordColor = '#FAF6EE',
  bgLayer,
  fgLayer,
  top = SAFE_9_16.top,
  fontSize = fitType(heroWord, 310, 120, 1, SAFE_9_16.width, 0.55),
}) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const rise = spring({ frame: f, fps, config: SPRING_PRESETS.heavy });
  const drift = Math.sin(f * 0.04) * 8;
  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
      {bgLayer ? <div style={{ position: 'absolute', inset: 0, zIndex: 1 }}>{bgLayer}</div> : null}
      <div style={{ position: 'absolute', left: -120, right: -120, top: top - 40, height: 800, background: `radial-gradient(ellipse 65% 48% at 50% 48%, ${accent}34 0%, transparent 72%)`, zIndex: 1, pointerEvents: 'none' }} />
      <div
        style={{
          position: 'absolute',
          left: 44,
          right: 44,
          top,
          textAlign: 'center',
          zIndex: 2,
          transform: `translate3d(0, ${((1 - rise) * 86 + drift).toFixed(1)}px, 0) scale(${(0.92 + 0.08 * rise).toFixed(3)})`,
          opacity: Math.min(1, rise * 1.4),
        }}
      >
        {kicker ? <div style={{ fontFamily: 'NyuwanMono', fontSize: 30, letterSpacing: 4, color: accent, marginBottom: 8 }}>{kicker.toUpperCase()}</div> : null}
        {leadItalic ? <div style={{ fontFamily: 'NyuwanSerif', fontStyle: 'italic', fontSize: 68, color: accent, lineHeight: 0.96, marginBottom: 4 }}>{leadItalic}</div> : null}
        <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize, lineHeight: 0.84, letterSpacing: -12, color: wordColor, textShadow: '0 22px 60px rgba(0,0,0,0.45)' }}>
          {heroWord}
        </div>
      </div>
      <div style={{ position: 'absolute', inset: 0, zIndex: 3, pointerEvents: 'none' }}>{fgLayer}</div>
    </div>
  );
};

/** Style 35 — Split Photo Duel (50/50 mirrored full-bleed photos; symmetric typography around center seam!). */
export const SplitPhotoDuel: React.FC<{
  leftImg: string;
  rightImg: string;
  leftTag?: string;
  rightTag?: string;
  leftTitle: string;
  rightTitle: string;
  leftStat?: string;
  rightStat?: string;
  leftNote?: string;
  rightNote?: string;
  winner?: 'left' | 'right' | 'none';
  accent?: string;
  badgeText?: string;
}> = ({
  leftImg,
  rightImg,
  leftTag,
  rightTag,
  leftTitle,
  rightTitle,
  leftStat,
  rightStat,
  leftNote,
  rightNote,
  winner = 'none',
  accent = '#F5C451',
  badgeText = 'VS',
}) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame: f, fps, config: SPRING_PRESETS.snappy });
  const pop = spring({ frame: Math.max(0, f - 10), fps, config: SPRING_PRESETS.snappy });
  const zoom = interpolate(f, [0, 150], [1.0, 1.08], { extrapolateRight: 'clamp' });
  const leftWin = winner === 'left';
  const rightWin = winner === 'right';
  const outerPad = 76;

  return (
    <div style={{ position: 'absolute', inset: 0, background: '#0B0C0E', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 0, top: 0, width: 540, height: 1920, overflow: 'hidden', transform: `translateX(${((1 - p) * -120).toFixed(1)}px)` }}>
        <Img src={leftImg} style={{ width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${zoom.toFixed(4)})`, filter: `contrast(1.06) brightness(${leftWin ? 0.92 : 0.78})` }} />
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(8,10,14,0.74) 0%, transparent 32%, transparent 52%, rgba(8,10,14,0.92) 100%)' }} />
        <div style={{ position: 'absolute', left: outerPad, right: 32, top: SAFE_9_16.top + 10 }}>
          {leftTag ? <div style={{ fontFamily: 'NyuwanMono', fontSize: 26, letterSpacing: 2, color: leftWin ? accent : '#DCE4EE' }}>{leftTag.toUpperCase()}</div> : null}
          <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: fitType(leftTitle, 88, 44, 2, 420), color: leftWin ? accent : '#FFF', letterSpacing: -2.2, lineHeight: 0.94, marginTop: 8 }}>{leftTitle}</div>
        </div>
        {leftStat || leftNote ? (
          <div style={{ position: 'absolute', left: outerPad, right: 32, bottom: SAFE_9_16.bottom + 20 }}>
            {leftStat ? <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 64, lineHeight: 1, color: leftWin ? accent : '#FFF' }}>{leftStat}</div> : null}
            {leftNote ? <div style={{ fontFamily: 'NyuwanSerif', fontStyle: 'italic', fontSize: 38, lineHeight: 1.1, color: 'rgba(255,255,255,0.86)', marginTop: 4 }}>{leftNote}</div> : null}
          </div>
        ) : null}
      </div>

      <div style={{ position: 'absolute', right: 0, top: 0, width: 540, height: 1920, overflow: 'hidden', transform: `translateX(${((1 - p) * 120).toFixed(1)}px)` }}>
        <Img src={rightImg} style={{ width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${zoom.toFixed(4)})`, filter: `contrast(1.08) brightness(${rightWin ? 0.92 : 0.78})` }} />
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(8,10,14,0.74) 0%, transparent 32%, transparent 52%, rgba(8,10,14,0.92) 100%)' }} />
        <div style={{ position: 'absolute', left: 32, right: outerPad, top: SAFE_9_16.top + 10, textAlign: 'right' }}>
          {rightTag ? <div style={{ fontFamily: 'NyuwanMono', fontSize: 26, letterSpacing: 2, color: rightWin ? accent : '#DCE4EE' }}>{rightTag.toUpperCase()}</div> : null}
          <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: fitType(rightTitle, 88, 44, 2, 420), color: rightWin ? accent : '#FFF', letterSpacing: -2.2, lineHeight: 0.94, marginTop: 8 }}>{rightTitle}</div>
        </div>
        {rightStat || rightNote ? (
          <div style={{ position: 'absolute', left: 32, right: outerPad, bottom: SAFE_9_16.bottom + 20, textAlign: 'right' }}>
            {rightStat ? <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 64, lineHeight: 1, color: rightWin ? accent : '#FFF' }}>{rightStat}</div> : null}
            {rightNote ? <div style={{ fontFamily: 'NyuwanSerif', fontStyle: 'italic', fontSize: 38, lineHeight: 1.1, color: 'rgba(255,255,255,0.88)', marginTop: 4 }}>{rightNote}</div> : null}
          </div>
        ) : null}
      </div>

      <div style={{ position: 'absolute', left: 537, top: 0, width: 6, height: `${(p * 100).toFixed(1)}%`, background: '#FAF8F4' }} />
      <div style={{ position: 'absolute', left: 484, top: 820, width: 112, height: 112, borderRadius: 99, background: '#FAF8F4', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 36, color: '#0B0C0E', boxShadow: '0 14px 40px rgba(0,0,0,0.65)', transform: `scale(${pop.toFixed(3)})` }}>
        {badgeText}
      </div>
    </div>
  );
};

/** Style 36 — MagnatesMedia 2.5D Archival Cutout (centered noir desk + full ledger + parallax cutouts). */
export const MagnatesCutoutStage: React.FC<{
  ghostWord: string;
  ledgerKicker?: string;
  ledgerQuote: string;
  ledgerFooter?: string;
  verdict: string;
  kicker?: string;
  primaryImg?: string;
  secondaryImg?: string;
  accent?: string;
}> = ({
  ghostWord,
  ledgerKicker,
  ledgerQuote,
  ledgerFooter,
  verdict,
  kicker,
  primaryImg,
  secondaryImg,
  accent = '#E85A34',
}) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame: f, fps, config: SPRING_PRESETS.smooth });
  const push = interpolate(f, [0, 150], [0, 1], { extrapolateRight: 'clamp' });

  return (
    <div style={{ position: 'absolute', inset: 0, background: '#0B0908', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 84% 66% at 50% 45%, #3B281A 0%, #17120F 54%, #090807 100%)' }} />
      <PaperGrain opacity={0.09} dark />
      <div style={{ position: 'absolute', left: -20, right: -20, top: SAFE_9_16.top + 10, textAlign: 'center', fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: fitType(ghostWord, 250, 90, 1, 1000, 0.6), letterSpacing: -8, color: accent, opacity: 0.22, transform: `scale(${(1 + push * 0.04).toFixed(4)}) translateY(${(push * -14).toFixed(1)}px)` }}>
        {ghostWord.toUpperCase()}
      </div>
      <div
        style={{
          position: 'absolute',
          left: SAFE_9_16.left,
          right: SAFE_9_16.right,
          top: 385,
          height: 670,
          background: '#D9C7AE',
          transform: `rotate(${(-3.4 + push * 1.1).toFixed(2)}deg) translateY(${((1 - enter) * 70).toFixed(1)}px) scale(${(0.96 + push * 0.05).toFixed(4)})`,
          boxShadow: '0 36px 84px rgba(0,0,0,0.78)',
          padding: '44px 48px',
          color: '#2A2018',
          opacity: enter,
        }}
      >
        {ledgerKicker ? <div style={{ fontFamily: 'NyuwanMono', fontSize: 28, letterSpacing: 2.4, borderBottom: '3px solid #2A2018', paddingBottom: 10, marginBottom: 20 }}>{ledgerKicker.toUpperCase()}</div> : null}
        <div style={{ fontFamily: 'NyuwanSerif', fontWeight: 700, fontSize: fitType(ledgerQuote, 120, 52, 3, secondaryImg ? 560 : 780, 0.47), lineHeight: 1.04, opacity: 0.92, maxWidth: secondaryImg ? 560 : 780 }}>
          {ledgerQuote}
        </div>
        {ledgerFooter ? <div style={{ fontFamily: 'NyuwanMono', fontSize: 26, opacity: 0.66, position: 'absolute', left: primaryImg && secondaryImg ? 470 : 48, right: 48, bottom: 38 }}>{ledgerFooter.toUpperCase()}</div> : null}
      </div>
      {primaryImg ? (
        <Img
          src={primaryImg}
          style={{
            position: 'absolute',
            left: secondaryImg ? SAFE_9_16.left + 8 : '50%',
            marginLeft: secondaryImg ? 0 : -245,
            top: 760,
            width: 490,
            transform: `rotate(${(-6 + push * 2.0).toFixed(2)}deg) scale(${(0.96 + push * 0.08).toFixed(4)}) translateY(${((1 - enter) * 100).toFixed(1)}px)`,
            filter: 'drop-shadow(0 34px 42px rgba(0,0,0,0.86)) brightness(0.95)',
          }}
        />
      ) : null}
      {secondaryImg ? (
        <Img
          src={secondaryImg}
          style={{
            position: 'absolute',
            right: SAFE_9_16.right - 10,
            top: 560,
            width: 380,
            transform: `rotate(${(12 - push * 2.8).toFixed(2)}deg) scale(${(0.94 + push * 0.1).toFixed(4)}) translateY(${((1 - enter) * -80).toFixed(1)}px)`,
            filter: 'drop-shadow(0 40px 48px rgba(0,0,0,0.88))',
          }}
        />
      ) : null}
      <div style={{ position: 'absolute', left: SAFE_9_16.left, right: SAFE_9_16.right, bottom: SAFE_9_16.bottom, opacity: interpolate(f, [8, 22], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) }}>
        {kicker ? <div style={{ fontFamily: 'NyuwanMono', fontSize: 28, letterSpacing: 3, color: accent }}>{kicker.toUpperCase()}</div> : null}
        <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: fitType(verdict, 132, 72, 2, SAFE_9_16.width), color: '#FAF4E8', letterSpacing: -4.5, lineHeight: 0.9, marginTop: 8, textShadow: '0 10px 30px rgba(0,0,0,0.85)' }}>
          {verdict.replace(/\.$/, '')}
          <span style={{ color: accent }}>.</span>
        </div>
      </div>
    </div>
  );
};

/** Style 37 — Vox Highlighter Tear-Out (dense multi-layer Vox/Johnny Harris clipping, zero blank void, zero invented copy!). */
export const VoxHighlighterTear: React.FC<{
  kicker?: string;
  docHeader?: string;
  beforeText: string;
  highlightText: string;
  afterText: string;
  underlineWord?: string;
  marginNote?: string;
  accent?: string;
  markerColor?: string;
}> = ({
  kicker,
  docHeader,
  beforeText,
  highlightText,
  afterText,
  underlineWord,
  marginNote,
  accent = '#C8282B',
  markerColor = '#FFE43D',
}) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const drop = spring({ frame: f, fps, config: SPRING_PRESETS.smooth });
  const zoom = interpolate(f, [0, 150], [1.0, 1.065], { extrapolateRight: 'clamp' });
  const swipe = interpolate(f, [12, 32], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  const drawU = interpolate(f, [26, 42], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  const stampPop = spring({ frame: Math.max(0, f - 28), fps, config: SPRING_PRESETS.punchy });
  const fullQuote = `${beforeText} ${highlightText} ${afterText} ${underlineWord ?? ''}`;
  const quoteSize = fitType(fullQuote, 78, 48, 4, 730, 0.47);
  const bgLinesTop = [92, 100, 74];
  const bgLinesBotLeft = [96, 88, 92, 64];
  const bgLinesBotRight = [84, 96, 78, 52];

  return (
    <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 85% 70% at 50% 45%, #D8CEBC 0%, #BFAEA0 64%, #9C8B7C 100%)', overflow: 'hidden' }}>
      <PaperGrain opacity={0.12} />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: 'linear-gradient(rgba(34,26,18,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(34,26,18,0.06) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
          pointerEvents: 'none',
        }}
      />
      <GentleDrift amp={0.28}>
        {kicker ? (
          <div style={{ position: 'absolute', left: SAFE_9_16.left, right: SAFE_9_16.right, top: SAFE_9_16.top, fontFamily: 'NyuwanMono', fontSize: 26, letterSpacing: 2.8, color: '#3F352B', fontWeight: 700 }}>
            ● {kicker.toUpperCase()}
          </div>
        ) : null}

        <div
          style={{
            position: 'absolute',
            left: SAFE_9_16.left,
            right: SAFE_9_16.right,
            top: 330,
            height: 1045,
            transform: `scale(${zoom.toFixed(4)}) translateY(${((1 - drop) * 76).toFixed(1)}px)`,
          }}
        >
          {/* Under-sheet: second newsprint article peeking behind at +2.4deg */}
          <div
            style={{
              position: 'absolute',
              inset: '14px -8px -10px 10px',
              background: '#EAE0CC',
              transform: 'rotate(2.4deg)',
              boxShadow: '0 22px 46px rgba(24,18,12,0.28)',
              border: '1.5px solid rgba(34,26,18,0.16)',
              padding: '38px 44px',
              opacity: 0.94,
            }}
          >
            <div style={{ borderTop: '4px solid rgba(28,24,20,0.35)', borderBottom: '1.5px solid rgba(28,24,20,0.22)', height: 22 }} />
          </div>

          {/* Primary torn newsprint clipping */}
          <div style={{ position: 'relative', width: '100%', height: '100%', transform: 'rotate(-1.2deg)', filter: 'drop-shadow(0 28px 38px rgba(24,18,12,0.34))' }}>
            <div style={{ position: 'absolute', left: 74, top: -24, width: 176, height: 46, background: 'rgba(246,232,188,0.86)', transform: 'rotate(-6deg)', zIndex: 5, boxShadow: '0 3px 8px rgba(0,0,0,0.14)' }} />
            <div style={{ position: 'absolute', right: 74, top: -20, width: 166, height: 44, background: 'rgba(246,232,188,0.86)', transform: 'rotate(7deg)', zIndex: 5, boxShadow: '0 3px 8px rgba(0,0,0,0.14)' }} />

            <svg viewBox="0 0 904 1060" preserveAspectRatio="none" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' }}>
              <path
                d="M0,18 L38,6 L78,22 L126,8 L178,20 L236,4 L298,22 L362,6 L428,24 L496,10 L562,22 L630,4 L698,20 L768,8 L842,24 L878,10 L904,20 L904,1036 L854,1054 L796,1036 L732,1052 L668,1034 L602,1050 L530,1034 L460,1052 L388,1036 L318,1054 L246,1038 L178,1054 L112,1034 L54,1052 L0,1038 Z"
                fill="#FBF7EE"
              />
            </svg>

            <div style={{ position: 'absolute', inset: '58px 56px 64px', color: '#1A1714', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <div style={{ borderTop: '6px solid #1A1714', borderBottom: '2px solid #1A1714', padding: '10px 0', minHeight: 28, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  {docHeader ? <span style={{ fontFamily: 'NyuwanMono', fontWeight: 700, fontSize: 22, letterSpacing: 2.4, color: '#1A1714' }}>{docHeader.toUpperCase()}</span> : <span />}
                  <span style={{ width: 54, height: 8, background: accent, display: 'inline-block' }} />
                </div>

                <div style={{ marginTop: 28, display: 'flex', flexDirection: 'column', gap: 12, opacity: 0.2 }}>
                  {bgLinesTop.map((w, idx) => (
                    <div key={idx} style={{ height: 14, width: `${w}%`, borderRadius: 2, background: '#1A1714' }} />
                  ))}
                </div>
              </div>

              <div style={{ position: 'relative', borderLeft: `6px solid ${accent}`, paddingLeft: 28, margin: '12px 0' }}>
                <div style={{ position: 'absolute', right: 8, top: -64, fontFamily: 'NyuwanSerif', fontSize: 280, lineHeight: 0.8, color: '#1A1714', opacity: 0.055, pointerEvents: 'none', userSelect: 'none' }}>”</div>
                <div style={{ fontFamily: 'NyuwanSerif', fontSize: quoteSize, lineHeight: 1.24, letterSpacing: -1, color: '#141210' }}>
                  “{beforeText}{' '}
                  <span
                    style={{
                      backgroundImage: `linear-gradient(104deg, ${markerColor} 0%, ${markerColor} 100%)`,
                      backgroundRepeat: 'no-repeat',
                      backgroundSize: `${(swipe * 100).toFixed(1)}% 88%`,
                      backgroundPosition: '0 64%',
                      padding: '2px 8px',
                      fontWeight: 700,
                      boxDecorationBreak: 'clone',
                      WebkitBoxDecorationBreak: 'clone',
                    }}
                  >
                    {highlightText}
                  </span>{' '}
                  {afterText}
                  {underlineWord ? (
                    <>
                      {' '}
                      <span style={{ position: 'relative', display: 'inline-block', fontStyle: 'italic' }}>
                        {underlineWord}
                        <svg viewBox="0 0 220 34" style={{ position: 'absolute', left: -6, right: -6, bottom: -14, width: '108%', height: 32 }}>
                          <path d="M6,22 Q105,4 214,18" fill="none" stroke={accent} strokeWidth="7" strokeLinecap="round" strokeDasharray={240} strokeDashoffset={240 * (1 - drawU)} />
                        </svg>
                      </span>
                    </>
                  ) : null}
                  ”
                </div>
              </div>

              <div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 28, opacity: 0.18, marginBottom: 26 }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
                    {bgLinesBotLeft.map((w, idx) => (
                      <div key={idx} style={{ height: 12, width: `${w}%`, borderRadius: 2, background: '#1A1714' }} />
                    ))}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
                    {bgLinesBotRight.map((w, idx) => (
                      <div key={idx} style={{ height: 12, width: `${w}%`, borderRadius: 2, background: '#1A1714' }} />
                    ))}
                  </div>
                </div>

                <div style={{ borderTop: '2.5px solid #1A1714', paddingTop: 22, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 20 }}>
                  <div style={{ width: 176, height: 50, background: 'repeating-linear-gradient(90deg, #1A1714 0 4px, transparent 4px 8px, #1A1714 8px 14px, transparent 14px 19px)' }} />
                  {marginNote ? (
                    <div
                      style={{
                        border: `4.5px solid ${accent}`,
                        color: accent,
                        padding: '8px 20px',
                        fontFamily: 'NyuwanMono',
                        fontWeight: 700,
                        fontSize: 24,
                        letterSpacing: 2.2,
                        transform: `rotate(-4deg) scale(${(0.75 + 0.25 * stampPop).toFixed(3)})`,
                        opacity: stampPop,
                        background: `${accent}0E`,
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {marginNote.replace(/^←\s*/, '').toUpperCase()}
                    </div>
                  ) : null}
                </div>
              </div>
            </div>
          </div>
        </div>
      </GentleDrift>
    </div>
  );
};

/** Style 38 — NYT Frame-by-Frame Annotation (symmetric viewfinder & smart callouts over live footage). */
export const NytFrameAnnotate: React.FC<{
  timecode?: string;
  targetX: number;
  targetY: number;
  calloutKicker: string;
  calloutTitle: string;
  calloutX?: number;
  calloutY?: number;
  secondaryX?: number;
  secondaryY?: number;
  secondaryLabel?: string;
  summary?: string;
  accent?: string;
}> = ({
  timecode,
  targetX,
  targetY,
  calloutKicker,
  calloutTitle,
  calloutX = targetX > 540 ? SAFE_9_16.left : 470,
  calloutY = targetY > 900 ? targetY - 330 : targetY >= 460 ? SAFE_9_16.top : targetY + 200,
  secondaryX,
  secondaryY,
  secondaryLabel,
  summary,
  accent = '#FFD646',
}) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame: f, fps, config: SPRING_PRESETS.snappy });
  const pulse = 1 + Math.sin(f * 0.22) * 0.06;
  const lineP = interpolate(f, [4, 20], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  const below = calloutY > targetY;
  const safeCalloutX = Math.min(640, Math.max(SAFE_9_16.left, calloutX));
  const safeSecLeft = secondaryX !== undefined ? Math.min(720, Math.max(SAFE_9_16.left, secondaryX + 80)) : 660;
  const rightEdge = 1080 - SAFE_9_16.right;

  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, background: 'rgba(10,12,16,0.16)' }} />
      <svg viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
        <path d={`M${SAFE_9_16.left},${SAFE_9_16.top + 38} L${SAFE_9_16.left},${SAFE_9_16.top - 10} L${SAFE_9_16.left + 44},${SAFE_9_16.top - 10} M${rightEdge},${SAFE_9_16.top + 38} L${rightEdge},${SAFE_9_16.top - 10} L${rightEdge - 44},${SAFE_9_16.top - 10}`} fill="none" stroke="rgba(255,255,255,0.52)" strokeWidth="2.5" />
        <circle cx={targetX} cy={targetY} r={74 * pulse} fill="none" stroke={accent} strokeWidth="3.5" strokeDasharray="10 8" opacity={p} />
        <circle cx={targetX} cy={targetY} r="7" fill={accent} opacity={p} />
        <polyline
          points={`${targetX},${targetY + (below ? 76 : -76)} ${targetX},${calloutY + 58} ${safeCalloutX},${calloutY + 58}`}
          fill="none"
          stroke={accent}
          strokeWidth="3"
          strokeDasharray={900}
          strokeDashoffset={900 * (1 - lineP)}
        />
        {secondaryX !== undefined && secondaryY !== undefined && secondaryLabel ? (
          <>
            <polyline
              points={`${secondaryX},${secondaryY} ${secondaryX + 46},${secondaryY - 122} ${safeSecLeft},${secondaryY - 122}`}
              fill="none"
              stroke="rgba(255,255,255,0.75)"
              strokeWidth="2.5"
              opacity={lineP}
            />
            <circle cx={secondaryX} cy={secondaryY} r="6" fill="#FFF" opacity={lineP} />
          </>
        ) : null}
      </svg>

      {timecode ? <div style={{ position: 'absolute', left: SAFE_9_16.left, top: SAFE_9_16.top + 10, fontFamily: 'NyuwanMono', fontSize: 28, letterSpacing: 2, color: accent, fontWeight: 700, opacity: p }}>● {timecode}</div> : null}

      <div style={{ position: 'absolute', left: safeCalloutX + 4, top: calloutY, background: 'rgba(10,12,14,0.84)', borderLeft: `4px solid ${accent}`, padding: '14px 22px', maxWidth: rightEdge - safeCalloutX - 4, opacity: lineP, transform: `translateX(${((1 - lineP) * -18).toFixed(1)}px)` }}>
        <div style={{ fontFamily: 'NyuwanMono', fontSize: 26, color: accent, letterSpacing: 2 }}>{calloutKicker.toUpperCase()}</div>
        <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 700, fontSize: 48, lineHeight: 1.05, color: '#FFF' }}>{calloutTitle}</div>
      </div>

      {secondaryX !== undefined && secondaryY !== undefined && secondaryLabel ? (
        <div style={{ position: 'absolute', left: safeSecLeft, top: secondaryY - 146, fontFamily: 'NyuwanMono', fontSize: 26, color: '#FFF', background: 'rgba(10,12,14,0.84)', border: '1px solid rgba(255,255,255,0.35)', padding: '8px 14px', opacity: lineP, maxWidth: 260 }}>
          {secondaryLabel.toUpperCase()}
        </div>
      ) : null}

      {summary ? (
        <div style={{ position: 'absolute', left: SAFE_9_16.left, right: SAFE_9_16.right, bottom: SAFE_9_16.bottom + 10, borderTop: '2px solid rgba(255,255,255,0.72)', paddingTop: 14, opacity: p }}>
          <div style={{ fontFamily: 'NyuwanSerif', fontSize: 48, color: '#FFF', lineHeight: 1.14, textShadow: '0 4px 16px rgba(0,0,0,0.85)' }}>{summary}</div>
        </div>
      ) : null}
    </div>
  );
};

/** Style 39 — Neo-Brutalist Swiss Poster (centered, full-width bold impact across top..bottom!). */
export const BrutalistSwissPoster: React.FC<{
  kicker?: string;
  tag?: string;
  lines: [string, string];
  ribbonText: string;
  verdictLabel?: string;
  verdict: string;
  footLeft?: string;
  footRight?: string;
  bgColor?: string;
}> = ({ kicker, tag, lines, ribbonText, verdictLabel, verdict, footLeft, footRight, bgColor = '#FF4F17' }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const slam1 = spring({ frame: f, fps, config: SPRING_PRESETS.snappy });
  const slam2 = spring({ frame: Math.max(0, f - 6), fps, config: SPRING_PRESETS.snappy });
  const slab = spring({ frame: Math.max(0, f - 14), fps, config: SPRING_PRESETS.snappy });
  const size = lines.map((l) => fitType(l, 380, 90, 1, SAFE_9_16.width, 0.58));

  return (
    <div style={{ position: 'absolute', inset: 0, background: bgColor, overflow: 'hidden' }}>
      <SafeColumn justify="space-between" gap={36}>
        {kicker || tag ? (
          <div style={{ margin: `0 -${SAFE_9_16.right}px 0 -${SAFE_9_16.left}px`, padding: `14px ${SAFE_9_16.right}px 14px ${SAFE_9_16.left}px`, background: '#0B0B0B', display: 'flex', justifyContent: 'space-between', fontFamily: 'NyuwanMono', fontSize: 30, letterSpacing: 2.5, color: '#FAF8F4', fontWeight: 700 }}>
            <span>{kicker?.toUpperCase()}</span>
            <span>{tag?.toUpperCase()}</span>
          </div>
        ) : null}
        <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, lineHeight: 0.84, color: '#0B0B0B', whiteSpace: 'nowrap' }}>
          <div style={{ fontSize: size[0], letterSpacing: `${-size[0] * 0.05}px`, transform: `translateX(${((1 - slam1) * -180).toFixed(1)}px)` }}>{lines[0]}</div>
          <div style={{ fontSize: size[1], letterSpacing: `${-size[1] * 0.05}px`, transform: `translateX(${((1 - slam2) * 180).toFixed(1)}px)` }}>{lines[1]}</div>
        </div>
        <div style={{ margin: `0 -${SAFE_9_16.right + 30}px 0 -${SAFE_9_16.left + 30}px`, background: '#0B0B0B', padding: `24px ${SAFE_9_16.right + 30}px 24px ${SAFE_9_16.left + 30}px`, transform: `rotate(-3.5deg) scaleX(${slam2.toFixed(3)})`, fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: fitType(ribbonText, 84, 48, 1, SAFE_9_16.width, 0.66), color: bgColor, letterSpacing: -1.8, textAlign: 'center', whiteSpace: 'nowrap' }}>
          {ribbonText.toUpperCase()}
        </div>
        <div style={{ marginRight: 16, marginBottom: 16, border: '6px solid #0B0B0B', background: '#FAF8F4', padding: '30px 34px', boxShadow: '16px 16px 0px #0B0B0B', transform: `translateY(${((1 - slab) * 100).toFixed(1)}px)`, opacity: slab, color: '#0B0B0B' }}>
          {verdictLabel ? <div style={{ fontFamily: 'NyuwanMono', fontSize: 28, letterSpacing: 3, fontWeight: 700, marginBottom: 8 }}>{verdictLabel.toUpperCase()}</div> : null}
          <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: fitType(verdict, 140, 64, 2, SAFE_9_16.width - 92, 0.64), letterSpacing: -3.5, lineHeight: 0.92 }}>{verdict.toUpperCase()}</div>
          {footLeft || footRight ? (
            <div style={{ fontFamily: 'NyuwanMono', fontSize: 28, marginTop: 18, borderTop: '4px solid #0B0B0B', paddingTop: 14, display: 'flex', justifyContent: 'space-between' }}>
              <span>{footLeft?.toUpperCase()}</span>
              <span>{footRight?.toUpperCase()}</span>
            </div>
          ) : null}
        </div>
      </SafeColumn>
    </div>
  );
};
