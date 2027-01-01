import React from 'react';
import { Easing, Img, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { SAFE_9_16, SPRING_PRESETS, cameraBreath, fitType } from './KineticMotionKit';

/**
 * EditorialDataKit — 8 Non-SaaS Editorial Visual Languages (Styles 32–39).
 * All foreground copy, charts, grids, callouts & verdict slabs strictly sit inside
 * SAFE_9_16 (x: 72..888, y: 252..1390) so uploads never clip under TikTok/Reels/Shorts UI.
 * No card carries its own copy: every word and number on screen comes from a prop, so a
 * forgotten prop leaves the element out instead of printing something nobody said.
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

const GentleDrift: React.FC<{ amp?: number; children: React.ReactNode }> = ({ amp = 0.5, children }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const b = cameraBreath(f, fps, 6 * amp, 4 * amp, 0.012 * amp);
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
  const x0 = yLabels ? 96 : 12;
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
                    <line x1="0" y1={y} x2={W} y2={y} stroke={zero ? '#2A221E' : '#DFC9B8'} strokeWidth={zero ? 4 : 2} />
                    {lbl ? <text x="0" y={y - 10} fill="#7A655A" fontFamily="NyuwanMono" fontSize="28">{lbl}</text> : null}
                  </React.Fragment>
                );
              })}
              <g clipPath="url(#ft-line-clip)">
                <path d={areaD} fill={`${accent}26`} />
                <path d={lineD} fill="none" stroke={accent} strokeWidth="11" strokeLinejoin="round" strokeLinecap="round" />
              </g>
              {peakLabel ? (
                <g opacity={interpolate(prog, [0.55, 0.85], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })}>
                  <line x1={px} y1="48" x2={px} y2={BASE} stroke="#1A1614" strokeWidth="3" strokeDasharray="7 7" />
                  <circle cx={px} cy={py} r="14" fill={accent} stroke={paperColor} strokeWidth="5" />
                  <text x={px + (peakRight ? -16 : 16)} y="62" textAnchor={peakRight ? 'end' : 'start'} fill="#1A1614" fontFamily="NyuwanMono" fontWeight="700" fontSize="32">{peakLabel.toUpperCase()}</text>
                </g>
              ) : null}
              {noteLabel && nIdx !== peakIdx ? (
                <g opacity={notePop}>
                  <circle cx={nx} cy={ny} r="13" fill="#1A1614" stroke={paperColor} strokeWidth="5" />
                  <text x={Math.min(W - 130, Math.max(130, nx))} y={ny + 62 > BASE - 10 ? ny - 32 : ny + 62} textAnchor="middle" fill={accent} fontFamily="NyuwanMono" fontWeight="700" fontSize="30">{noteLabel.toUpperCase()}</text>
                </g>
              ) : null}
              {xLabels ? (
                <>
                  <text x={x0} y="670" fill="#6E5A4F" fontFamily="NyuwanMono" fontSize="30">{xLabels[0].toUpperCase()}</text>
                  <text x={x1} y="670" textAnchor="end" fill="#6E5A4F" fontFamily="NyuwanMono" fontSize="30">{xLabels[1].toUpperCase()}</text>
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

/** Style 33 — Unit Waffle / Dot Grid (The Pudding tactile 10x10 proportion matrix). */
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

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(10, 1fr)', gap: '9px 0px', justifyItems: 'center' }}>
            {Array.from({ length: 100 }).map((_, i) => {
              const active = i < count;
              const dly = active ? Math.min(32, (i / Math.max(1, count)) * 32) : Math.min(24, Math.floor(i / 10) * 2);
              const pop = spring({ frame: Math.max(0, f - dly), fps, config: SPRING_PRESETS.snappy });
              return (
                <div
                  key={i}
                  style={{
                    width: 64,
                    height: 64,
                    borderRadius: active ? 17 : 99,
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

/** Style 34 — Depth-Behind-Speaker Type (giant text sandwiched between footage and RVM-HR foreground!). */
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
  fontSize = fitType(heroWord, 300, 120, 1, 888, 0.55),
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
          left: SAFE_9_16.left,
          right: 120,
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

/** Style 35 — Split Photo Duel (50/50 full-bleed photos; all copy kept strictly inside SAFE_9_16!). */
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

  return (
    <div style={{ position: 'absolute', inset: 0, background: '#0B0C0E', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 0, top: 0, width: 540, height: 1920, overflow: 'hidden', transform: `translateX(${((1 - p) * -120).toFixed(1)}px)` }}>
        <Img src={leftImg} style={{ width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${zoom.toFixed(4)})`, filter: `contrast(1.06) brightness(${leftWin ? 0.92 : 0.76})` }} />
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(8,10,14,0.74) 0%, transparent 32%, transparent 52%, rgba(8,10,14,0.92) 100%)' }} />
        <div style={{ position: 'absolute', left: SAFE_9_16.left + 6, right: 26, top: SAFE_9_16.top + 8 }}>
          {leftTag ? <div style={{ fontFamily: 'NyuwanMono', fontSize: 28, letterSpacing: 2, color: leftWin ? accent : '#DCE4EE' }}>{leftTag.toUpperCase()}</div> : null}
          <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: fitType(leftTitle, 88, 44, 2, 400), color: leftWin ? accent : '#FFF', letterSpacing: -2.2, lineHeight: 0.94, marginTop: 8 }}>{leftTitle}</div>
        </div>
        {leftStat || leftNote ? (
          <div style={{ position: 'absolute', left: SAFE_9_16.left + 6, right: 26, bottom: SAFE_9_16.bottom + 18 }}>
            {leftStat ? <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 64, lineHeight: 1, color: leftWin ? accent : '#FFF' }}>{leftStat}</div> : null}
            {leftNote ? <div style={{ fontFamily: 'NyuwanSerif', fontStyle: 'italic', fontSize: 38, lineHeight: 1.1, color: 'rgba(255,255,255,0.82)', marginTop: 4 }}>{leftNote}</div> : null}
          </div>
        ) : null}
      </div>

      <div style={{ position: 'absolute', right: 0, top: 0, width: 540, height: 1920, overflow: 'hidden', transform: `translateX(${((1 - p) * 120).toFixed(1)}px)` }}>
        <Img src={rightImg} style={{ width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${zoom.toFixed(4)})`, filter: `contrast(1.08) brightness(${rightWin ? 0.92 : 0.76})` }} />
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(8,10,14,0.74) 0%, transparent 32%, transparent 52%, rgba(8,10,14,0.92) 100%)' }} />
        <div style={{ position: 'absolute', left: 26, right: SAFE_9_16.right + 14, top: SAFE_9_16.top + 8, textAlign: 'right' }}>
          {rightTag ? <div style={{ fontFamily: 'NyuwanMono', fontSize: 28, letterSpacing: 2, color: rightWin ? accent : '#DCE4EE' }}>{rightTag.toUpperCase()}</div> : null}
          <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: fitType(rightTitle, 88, 44, 2, 400), color: rightWin ? accent : '#FFF', letterSpacing: -2.2, lineHeight: 0.94, marginTop: 8 }}>{rightTitle}</div>
        </div>
        {rightStat || rightNote ? (
          <div style={{ position: 'absolute', left: 26, right: SAFE_9_16.right + 14, bottom: SAFE_9_16.bottom + 18, textAlign: 'right' }}>
            {rightStat ? <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 64, lineHeight: 1, color: rightWin ? accent : '#FFF' }}>{rightStat}</div> : null}
            {rightNote ? <div style={{ fontFamily: 'NyuwanSerif', fontStyle: 'italic', fontSize: 38, lineHeight: 1.1, color: 'rgba(255,255,255,0.86)', marginTop: 4 }}>{rightNote}</div> : null}
          </div>
        ) : null}
      </div>

      <div style={{ position: 'absolute', left: 537, top: 0, width: 6, height: `${(p * 100).toFixed(1)}%`, background: '#FAF8F4' }} />
      <div style={{ position: 'absolute', left: 486, top: 820, width: 108, height: 108, borderRadius: 99, background: '#FAF8F4', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 34, color: '#0B0C0E', boxShadow: '0 14px 40px rgba(0,0,0,0.65)', transform: `scale(${pop.toFixed(3)})` }}>
        {badgeText}
      </div>
    </div>
  );
};

/** Style 36 — MagnatesMedia 2.5D Archival Cutout (noir desk + angled sepia ledger + parallax cutouts). */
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
      <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 80% 62% at 45% 44%, #3B281A 0%, #17120F 54%, #090807 100%)' }} />
      <PaperGrain opacity={0.09} dark />
      <div style={{ position: 'absolute', left: -20, right: -20, top: SAFE_9_16.top + 30, textAlign: 'center', fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: fitType(ghostWord, 250, 90, 1, 1000, 0.6), letterSpacing: -8, color: accent, opacity: 0.22, transform: `scale(${(1 + push * 0.04).toFixed(4)}) translateY(${(push * -14).toFixed(1)}px)` }}>
        {ghostWord.toUpperCase()}
      </div>
      <div
        style={{
          position: 'absolute',
          left: SAFE_9_16.left + 4,
          top: 405,
          width: SAFE_9_16.width - 8,
          height: 590,
          background: '#D9C7AE',
          transform: `rotate(${(-4.2 + push * 1.2).toFixed(2)}deg) translateY(${((1 - enter) * 70).toFixed(1)}px) scale(${(0.96 + push * 0.05).toFixed(4)})`,
          boxShadow: '0 36px 80px rgba(0,0,0,0.78)',
          padding: '38px 42px',
          color: '#2A2018',
          opacity: enter,
        }}
      >
        {ledgerKicker ? <div style={{ fontFamily: 'NyuwanMono', fontSize: 28, letterSpacing: 2.4, borderBottom: '3px solid #2A2018', paddingBottom: 10, marginBottom: 20 }}>{ledgerKicker.toUpperCase()}</div> : null}
        <div style={{ fontFamily: 'NyuwanSerif', fontWeight: 700, fontSize: fitType(ledgerQuote, 120, 50, 3, secondaryImg ? 500 : 700, 0.47), lineHeight: 1.04, opacity: 0.92, maxWidth: secondaryImg ? 500 : 700 }}>
          {ledgerQuote}
        </div>
        {ledgerFooter ? <div style={{ fontFamily: 'NyuwanMono', fontSize: 26, opacity: 0.66, position: 'absolute', left: primaryImg ? 470 : 42, right: 42, bottom: 38 }}>{ledgerFooter.toUpperCase()}</div> : null}
      </div>
      {primaryImg ? (
        <Img
          src={primaryImg}
          style={{
            position: 'absolute',
            left: SAFE_9_16.left + 6,
            top: 760,
            width: 440,
            transform: `rotate(${(-7 + push * 2.2).toFixed(2)}deg) scale(${(0.96 + push * 0.08).toFixed(4)}) translateY(${((1 - enter) * 100).toFixed(1)}px)`,
            filter: 'drop-shadow(0 34px 42px rgba(0,0,0,0.86)) brightness(0.94)',
          }}
        />
      ) : null}
      {secondaryImg ? (
        <Img
          src={secondaryImg}
          style={{
            position: 'absolute',
            right: SAFE_9_16.right - 26,
            top: 560,
            width: 330,
            transform: `rotate(${(12 - push * 2.8).toFixed(2)}deg) scale(${(0.94 + push * 0.1).toFixed(4)}) translateY(${((1 - enter) * -80).toFixed(1)}px)`,
            filter: 'drop-shadow(0 40px 48px rgba(0,0,0,0.88))',
          }}
        />
      ) : null}
      <div style={{ position: 'absolute', left: SAFE_9_16.left, right: SAFE_9_16.right, bottom: SAFE_9_16.bottom, opacity: interpolate(f, [8, 22], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) }}>
        {kicker ? <div style={{ fontFamily: 'NyuwanMono', fontSize: 28, letterSpacing: 3, color: accent }}>{kicker.toUpperCase()}</div> : null}
        <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: fitType(verdict, 132, 72, 2), color: '#FAF4E8', letterSpacing: -4.5, lineHeight: 0.9, marginTop: 8, textShadow: '0 10px 30px rgba(0,0,0,0.85)' }}>
          {verdict.replace(/\.$/, '')}
          <span style={{ color: accent }}>.</span>
        </div>
      </div>
    </div>
  );
};

/** Torn top and bottom edges in px, so the paper can grow with its text. */
const TORN_EDGE = (() => {
  const jag = [18, 6, 22, 8, 20, 4, 22, 6, 24, 10, 22, 4, 20, 8, 24, 10, 20];
  const at = (i: number) => ((i / (jag.length - 1)) * 100).toFixed(1);
  return `polygon(${jag.map((y, i) => `${at(i)}% ${y}px`).join(', ')}, ${jag.map((y, i) => `${at(jag.length - 1 - i)}% calc(100% - ${y}px)`).join(', ')})`;
})();

/** Style 37 — Vox Highlighter Tear-Out (taped ripped memo + animated yellow marker swipe + red underline). */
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
  const swipe = interpolate(f, [14, 34], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  const drawU = interpolate(f, [28, 44], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });

  return (
    <div style={{ position: 'absolute', inset: 0, background: '#DFD6C7', overflow: 'hidden' }}>
      <PaperGrain opacity={0.09} />
      <GentleDrift amp={0.3}>
        <SafeColumn gap={40}>
          {kicker ? <div style={{ fontFamily: 'NyuwanMono', fontSize: 30, letterSpacing: 2.6, color: '#5A4F42' }}>{kicker.toUpperCase()}</div> : null}
          <div style={{ position: 'relative', transform: `rotate(-1.5deg) translateY(${((1 - drop) * 84).toFixed(1)}px) scale(${(0.94 + 0.06 * drop).toFixed(3)})`, filter: 'drop-shadow(0 28px 34px rgba(32,24,16,0.28))' }}>
            <div style={{ position: 'absolute', left: 68, top: -20, width: 150, height: 44, background: 'rgba(248,236,196,0.82)', transform: 'rotate(-6deg)', zIndex: 4 }} />
            <div style={{ position: 'absolute', right: 64, top: -18, width: 140, height: 42, background: 'rgba(248,236,196,0.82)', transform: 'rotate(8deg)', zIndex: 4 }} />
            <div style={{ background: '#FBF8F1', color: '#1B1815', padding: '76px 54px 84px', clipPath: TORN_EDGE }}>
              {docHeader ? <div style={{ fontFamily: 'NyuwanMono', fontSize: 28, letterSpacing: 2, color: '#7D7265', borderBottom: '2px solid #D9D1C2', paddingBottom: 12, marginBottom: 34 }}>{docHeader.toUpperCase()}</div> : null}
              <div style={{ fontFamily: 'NyuwanSerif', fontSize: fitType(`${beforeText} ${highlightText} ${afterText} ${underlineWord ?? ''}`, 112, 54, 5, 708, 0.47), lineHeight: 1.22 }}>
              “{beforeText}{' '}
              <span
                style={{
                  backgroundImage: `linear-gradient(104deg, ${markerColor} 0%, ${markerColor} 100%)`,
                  backgroundRepeat: 'no-repeat',
                  backgroundSize: `${(swipe * 100).toFixed(1)}% 86%`,
                  backgroundPosition: '0 62%',
                  padding: '2px 8px',
                  fontWeight: 700,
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
                    <svg viewBox="0 0 220 34" style={{ position: 'absolute', left: -8, right: -8, bottom: -14, width: '112%', height: 30 }}>
                      <path d="M6,22 Q105,4 214,18" fill="none" stroke={accent} strokeWidth="6" strokeLinecap="round" strokeDasharray={240} strokeDashoffset={240 * (1 - drawU)} />
                    </svg>
                  </span>
                </>
              ) : null}
              ”
              </div>
              {marginNote ? <div style={{ marginTop: 40, textAlign: 'right', opacity: drawU, fontFamily: 'NyuwanSerif', fontStyle: 'italic', fontSize: 50, color: accent, transform: 'rotate(-3deg)' }}>{marginNote}</div> : null}
            </div>
          </div>
        </SafeColumn>
      </GentleDrift>
    </div>
  );
};

/** Style 38 — NYT Frame-by-Frame Annotation (all copy & callouts strictly inside SAFE_9_16!). */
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
  // Above the target when there is room: a point on the head must not drop its label over the face.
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
  const safeCalloutX = Math.min(590, Math.max(SAFE_9_16.left, calloutX));
  const safeSecLeft = secondaryX !== undefined ? Math.min(640, Math.max(SAFE_9_16.left, secondaryX + 70)) : 600;

  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, background: 'rgba(10,12,16,0.16)' }} />
      <svg viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
        <path d={`M${SAFE_9_16.left},${SAFE_9_16.top + 38} L${SAFE_9_16.left},${SAFE_9_16.top - 10} L${SAFE_9_16.left + 44},${SAFE_9_16.top - 10} M${1080 - SAFE_9_16.right},${SAFE_9_16.top + 38} L${1080 - SAFE_9_16.right},${SAFE_9_16.top - 10} L${1080 - SAFE_9_16.right - 44},${SAFE_9_16.top - 10}`} fill="none" stroke="rgba(255,255,255,0.52)" strokeWidth="2.5" />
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
              points={`${secondaryX},${secondaryY} ${secondaryX + 38},${secondaryY - 122} ${safeSecLeft},${secondaryY - 122}`}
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

      <div style={{ position: 'absolute', left: safeCalloutX + 4, top: calloutY, background: 'rgba(10,12,14,0.84)', borderLeft: `4px solid ${accent}`, padding: '14px 22px', maxWidth: 1080 - SAFE_9_16.right - safeCalloutX - 4, opacity: lineP, transform: `translateX(${((1 - lineP) * -18).toFixed(1)}px)` }}>
        <div style={{ fontFamily: 'NyuwanMono', fontSize: 28, color: accent, letterSpacing: 2 }}>{calloutKicker.toUpperCase()}</div>
        <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 700, fontSize: 50, lineHeight: 1.05, color: '#FFF' }}>{calloutTitle}</div>
      </div>

      {secondaryX !== undefined && secondaryY !== undefined && secondaryLabel ? (
        <div style={{ position: 'absolute', left: safeSecLeft, top: secondaryY - 146, fontFamily: 'NyuwanMono', fontSize: 28, color: '#FFF', background: 'rgba(10,12,14,0.84)', border: '1px solid rgba(255,255,255,0.35)', padding: '8px 12px', opacity: lineP, maxWidth: 235 }}>
          {secondaryLabel.toUpperCase()}
        </div>
      ) : null}

      {summary ? (
        <div style={{ position: 'absolute', left: SAFE_9_16.left, right: SAFE_9_16.right, bottom: SAFE_9_16.bottom + 8, borderTop: '2px solid rgba(255,255,255,0.72)', paddingTop: 14, opacity: p }}>
          <div style={{ fontFamily: 'NyuwanSerif', fontSize: 50, color: '#FFF', lineHeight: 1.12, textShadow: '0 4px 16px rgba(0,0,0,0.85)' }}>{summary}</div>
        </div>
      ) : null}
    </div>
  );
};

/** Style 39 — Neo-Brutalist Swiss Poster (zero radius, high contrast, all copy inside SAFE_9_16!). */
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
  // Each line fills the width on its own, so a short word gets as loud as the space allows.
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
        <div style={{ marginRight: 16, marginBottom: 20, border: '6px solid #0B0B0B', background: '#FAF8F4', padding: '30px 32px', boxShadow: '16px 16px 0px #0B0B0B', transform: `translateY(${((1 - slab) * 100).toFixed(1)}px)`, opacity: slab, color: '#0B0B0B' }}>
          {verdictLabel ? <div style={{ fontFamily: 'NyuwanMono', fontSize: 28, letterSpacing: 3, fontWeight: 700, marginBottom: 8 }}>{verdictLabel.toUpperCase()}</div> : null}
          <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: fitType(verdict, 140, 64, 2, 724, 0.64), letterSpacing: -3.5, lineHeight: 0.92 }}>{verdict.toUpperCase()}</div>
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
