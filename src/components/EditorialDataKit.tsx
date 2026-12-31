import React from 'react';
import { Easing, Img, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { SAFE_9_16, SPRING_PRESETS, cameraBreath } from './KineticMotionKit';

/**
 * EditorialDataKit — 8 Non-SaaS Editorial Visual Languages (Styles 32–39).
 * All foreground copy, charts, grids, callouts & verdict slabs strictly sit inside
 * SAFE_9_16 (x: 72..888, y: 252..1390) so uploads never clip under TikTok/Reels/Shorts UI.
 */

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
  points: number[];
  yLabels?: string[];
  xLabels?: [string, string];
  peakLabel?: string;
  noteLabel?: string;
  noteIndex?: number;
  source?: string;
  accent?: string;
  paperColor?: string;
}> = ({
  kicker = 'PASAR & DATA',
  headline,
  accentWord,
  subtitle,
  points,
  yLabels = ['1,5 M', '1,0 M', '0,5 M', '0'],
  xLabels = ['AWAL', 'AKHIR'],
  peakLabel,
  noteLabel,
  noteIndex,
  source = 'SKEMA ILUSTRATIF',
  accent = '#990F3D',
  paperColor = '#FFF1E5',
}) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame: f, fps, config: SPRING_PRESETS.smooth });
  const prog = interpolate(f, [6, 42], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  const safePts = points.length >= 2 ? points : [0.15, 0.45, 0.92, 0.35, 0.55];
  const maxV = Math.max(1, ...safePts);
  const svgW = SAFE_9_16.width;
  const coords = safePts.map((v, i) => {
    const x = 76 + (i / (safePts.length - 1)) * (svgW - 102);
    const y = 450 - (v / maxV) * 355;
    return [x, y] as const;
  });
  const lineD = coords.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const areaD = `${lineD} L${coords[coords.length - 1][0].toFixed(1)},450 L${coords[0][0].toFixed(1)},450 Z`;
  const peakIdx = safePts.indexOf(Math.max(...safePts));
  const [px, py] = coords[peakIdx];
  const nIdx = noteIndex !== undefined ? Math.max(0, Math.min(coords.length - 1, noteIndex)) : Math.min(coords.length - 1, peakIdx + 2);
  const [nx, ny] = coords[nIdx];
  const notePop = interpolate(f, [28, 42], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  return (
    <div style={{ position: 'absolute', inset: 0, background: paperColor, overflow: 'hidden' }}>
      <PaperGrain opacity={0.07} />
      <GentleDrift amp={0.35}>
        <div style={{ position: 'absolute', left: SAFE_9_16.left, right: SAFE_9_16.right, top: SAFE_9_16.top, height: 6, background: '#1A1A1A' }} />
        <div style={{ position: 'absolute', left: SAFE_9_16.left, width: 132, top: SAFE_9_16.top + 14, height: 10, background: accent }} />
        <div style={{ position: 'absolute', left: SAFE_9_16.left, right: SAFE_9_16.right, top: SAFE_9_16.top + 42, display: 'flex', justifyContent: 'space-between', fontFamily: 'NyuwanMono', fontSize: 19, letterSpacing: 2, color: '#6E5A4F' }}>
          <span style={{ color: accent, fontWeight: 700 }}>{kicker.toUpperCase()}</span>
          <span>DATA EDITORIAL</span>
        </div>

        <div style={{ position: 'absolute', left: SAFE_9_16.left, right: SAFE_9_16.right, top: 348, opacity: enter, transform: `translateY(${((1 - enter) * 20).toFixed(1)}px)` }}>
          <div style={{ fontFamily: 'NyuwanSerif', fontWeight: 700, fontSize: 64, lineHeight: 1.03, letterSpacing: -1.8, color: '#1A1614', textWrap: 'balance' }}>
            {headline}
            {accentWord ? <span style={{ color: accent, fontStyle: 'italic' }}> {accentWord}</span> : null}
          </div>
          {subtitle ? (
            <div style={{ fontFamily: 'DM Sans, NyuwanDisplay', fontSize: 27, color: '#5A4A42', marginTop: 16, lineHeight: 1.32 }}>
              {subtitle}
            </div>
          ) : null}
        </div>

        <svg viewBox={`0 0 ${svgW} 525`} style={{ position: 'absolute', left: SAFE_9_16.left, top: 730, width: svgW, height: 525 }}>
          <defs>
            <clipPath id="ft-line-clip">
              <rect x="0" y="0" width={Math.max(40, svgW * prog)} height="525" />
            </clipPath>
          </defs>
          {yLabels.map((lbl, i) => {
            const y = 90 + (i / Math.max(1, yLabels.length - 1)) * 360;
            const zero = i === yLabels.length - 1;
            return (
              <React.Fragment key={`${lbl}-${i}`}>
                <line x1="0" y1={y} x2={svgW} y2={y} stroke={zero ? '#2A221E' : '#DFC9B8'} strokeWidth={zero ? 3 : 2} />
                <text x="0" y={y - 10} fill="#7A655A" fontFamily="NyuwanMono" fontSize="20">{lbl}</text>
              </React.Fragment>
            );
          })}
          <g clipPath="url(#ft-line-clip)">
            {peakIdx < coords.length - 1 ? <rect x={px} y="90" width={Math.max(0, svgW - 26 - px)} height="360" fill={`${accent}14`} /> : null}
            <path d={areaD} fill={`${accent}1E`} />
            <path d={lineD} fill="none" stroke={accent} strokeWidth="6.5" strokeLinejoin="round" strokeLinecap="round" />
          </g>
          {peakLabel && prog > 0.55 ? (
            <g opacity={interpolate(prog, [0.55, 0.85], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })}>
              <line x1={px} y1="48" x2={px} y2="450" stroke="#1A1614" strokeWidth="2.5" strokeDasharray="7 7" />
              <circle cx={px} cy={py} r="10" fill={accent} stroke={paperColor} strokeWidth="4.5" />
              <text x={Math.min(svgW - 190, px + 14)} y="64" fill="#1A1614" fontFamily="NyuwanMono" fontWeight="700" fontSize="20">{peakLabel.toUpperCase()}</text>
            </g>
          ) : null}
          {noteLabel && nIdx !== peakIdx ? (
            <g opacity={notePop}>
              <circle cx={nx} cy={ny} r="9" fill="#1A1614" stroke={paperColor} strokeWidth="4" />
              <line x1={nx} y1={ny + 10} x2={nx} y2={Math.min(404, ny + 62)} stroke="#1A1614" strokeWidth="2.5" />
              <text x={Math.min(svgW - 105, Math.max(105, nx))} y={Math.min(432, ny + 90)} textAnchor="middle" fill={accent} fontFamily="NyuwanMono" fontWeight="700" fontSize="19">{noteLabel.toUpperCase()}</text>
            </g>
          ) : null}
          <text x="76" y="492" fill="#6E5A4F" fontFamily="NyuwanMono" fontSize="19">{xLabels[0].toUpperCase()}</text>
          <text x={svgW - 26} y="492" textAnchor="end" fill="#6E5A4F" fontFamily="NyuwanMono" fontSize="19">{xLabels[1].toUpperCase()}</text>
        </svg>

        <div style={{ position: 'absolute', left: SAFE_9_16.left, right: SAFE_9_16.right, bottom: SAFE_9_16.bottom + 12, borderTop: '2px solid #D5C0AF', paddingTop: 14, display: 'flex', justifyContent: 'space-between', fontFamily: 'NyuwanMono', fontSize: 17, color: '#7A655A' }}>
          <span>{kicker.toUpperCase()}</span>
          <span>{source.toUpperCase()}</span>
        </div>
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
  kicker = 'PROPORSI NYATA',
  activeCount,
  headline,
  subtitle,
  activeLabel = 'RISIKO TINGGI',
  restLabel = 'TETAP AMAN',
  accent = '#D13B2E',
  paperColor = '#F6F3EB',
}) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const count = Math.max(0, Math.min(100, Math.round(activeCount)));
  const shown = Math.round(interpolate(f, [2, 34], [0, count], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) }));
  const enter = spring({ frame: f, fps, config: SPRING_PRESETS.smooth });
  const cellW = 81;
  const dotSz = 62;
  const bracketW = count <= 10 ? Math.max(82, count * cellW + 4) : cellW * 10 + 4;
  const bracketH = count <= 10 ? 80 : Math.ceil(count / 10) * 73 + 12;

  return (
    <div style={{ position: 'absolute', inset: 0, background: paperColor, overflow: 'hidden' }}>
      <PaperGrain opacity={0.05} />
      <GentleDrift amp={0.3}>
        <div style={{ position: 'absolute', left: SAFE_9_16.left, right: SAFE_9_16.right, top: SAFE_9_16.top + 8, opacity: enter, transform: `translateY(${((1 - enter) * 18).toFixed(1)}px)` }}>
          <div style={{ fontFamily: 'NyuwanMono', fontSize: 19, letterSpacing: 2.5, color: accent, fontWeight: 700 }}>{kicker.toUpperCase()}</div>
          <div style={{ fontFamily: 'NyuwanSerif', fontWeight: 700, fontSize: 88, letterSpacing: -2.8, color: '#141311', lineHeight: 0.94, marginTop: 12, fontVariantNumeric: 'tabular-nums' }}>
            {headline ?? `${shown} dari 100.`}
          </div>
          <div style={{ fontFamily: 'NyuwanDisplay', fontSize: 28, color: '#4B463F', marginTop: 12, lineHeight: 1.26 }}>{subtitle}</div>
        </div>

        <div style={{ position: 'absolute', left: SAFE_9_16.left, top: 506, fontFamily: 'NyuwanMono', fontSize: 19, fontWeight: 700, color: accent, letterSpacing: 1.2, opacity: interpolate(f, [14, 28], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) }}>
          ↓ {count}% {activeLabel.toUpperCase()} ({count} KEPING)
        </div>
        {count > 0 ? (
          <div style={{ position: 'absolute', left: SAFE_9_16.left - 4, top: 540, width: bracketW, height: bracketH, border: `3.5px solid ${accent}`, borderRadius: 16, background: `${accent}10`, opacity: interpolate(f, [10, 24], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) }} />
        ) : null}

        <div style={{ position: 'absolute', left: SAFE_9_16.left + 8, top: 549, display: 'grid', gridTemplateColumns: `repeat(10, ${cellW}px)`, gap: '11px 0px' }}>
          {Array.from({ length: 100 }).map((_, i) => {
            const active = i < count;
            const dly = active ? i * 2.5 : Math.min(24, Math.floor(i / 10) * 2);
            const pop = spring({ frame: Math.max(0, f - dly), fps, config: SPRING_PRESETS.snappy });
            return (
              <div
                key={i}
                style={{
                  width: dotSz,
                  height: dotSz,
                  borderRadius: active ? 17 : 99,
                  background: active ? accent : '#DDD6C9',
                  boxShadow: active ? `0 6px 14px ${accent}48` : 'inset 0 2px 4px rgba(0,0,0,0.08)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontFamily: 'NyuwanMono',
                  fontSize: 18,
                  fontWeight: 700,
                  color: '#FFF',
                  transform: `scale(${(0.35 + 0.65 * pop).toFixed(3)})`,
                  opacity: pop,
                }}
              >
                {active && count <= 15 ? String(i + 1).padStart(2, '0') : ''}
              </div>
            );
          })}
        </div>

        <div style={{ position: 'absolute', left: SAFE_9_16.left, right: SAFE_9_16.right, bottom: SAFE_9_16.bottom + 10, display: 'flex', gap: 44, borderTop: '2.5px solid #141311', paddingTop: 18 }}>
          <div>
            <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 48, color: accent, lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>{shown}%</div>
            <div style={{ fontFamily: 'NyuwanMono', fontSize: 17, color: '#5A534A', marginTop: 6 }}>{activeLabel.toUpperCase()}</div>
          </div>
          <div>
            <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 48, color: '#141311', lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>{100 - shown}%</div>
            <div style={{ fontFamily: 'NyuwanMono', fontSize: 17, color: '#5A534A', marginTop: 6 }}>{restLabel.toUpperCase()}</div>
          </div>
        </div>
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
  fontSize = 278,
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
        {kicker ? <div style={{ fontFamily: 'NyuwanMono', fontSize: 21, letterSpacing: 4.5, color: accent, marginBottom: 8 }}>{kicker.toUpperCase()}</div> : null}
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
  leftTag = 'OPSI A',
  rightTag = 'OPSI B',
  leftTitle,
  rightTitle,
  leftStat,
  rightStat,
  leftNote,
  rightNote,
  winner = 'right',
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
          <div style={{ fontFamily: 'NyuwanMono', fontSize: 19, letterSpacing: 2.2, color: leftWin ? accent : '#B8C4D4' }}>{leftTag.toUpperCase()}{leftWin ? ' ✓' : ''}</div>
          <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 60, color: leftWin ? accent : '#FFF', letterSpacing: -2.2, lineHeight: 0.94, marginTop: 8 }}>{leftTitle}</div>
        </div>
        {leftStat || leftNote ? (
          <div style={{ position: 'absolute', left: SAFE_9_16.left + 6, right: 26, bottom: SAFE_9_16.bottom + 18 }}>
            {leftStat ? <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 46, color: leftWin ? accent : '#FFF' }}>{leftStat}</div> : null}
            {leftNote ? <div style={{ fontFamily: 'NyuwanSerif', fontStyle: 'italic', fontSize: 26, color: 'rgba(255,255,255,0.82)', marginTop: 4 }}>{leftNote}</div> : null}
          </div>
        ) : null}
      </div>

      <div style={{ position: 'absolute', right: 0, top: 0, width: 540, height: 1920, overflow: 'hidden', transform: `translateX(${((1 - p) * 120).toFixed(1)}px)` }}>
        <Img src={rightImg} style={{ width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${zoom.toFixed(4)})`, filter: `contrast(1.08) brightness(${rightWin ? 0.92 : 0.76})` }} />
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(8,10,14,0.74) 0%, transparent 32%, transparent 52%, rgba(8,10,14,0.92) 100%)' }} />
        <div style={{ position: 'absolute', left: 26, right: SAFE_9_16.right + 14, top: SAFE_9_16.top + 8, textAlign: 'right' }}>
          <div style={{ fontFamily: 'NyuwanMono', fontSize: 19, letterSpacing: 2.2, color: rightWin ? accent : '#B8C4D4' }}>{rightTag.toUpperCase()}{rightWin ? ' ✓' : ''}</div>
          <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 60, color: rightWin ? accent : '#FFF', letterSpacing: -2.2, lineHeight: 0.94, marginTop: 8 }}>{rightTitle}</div>
        </div>
        {rightStat || rightNote ? (
          <div style={{ position: 'absolute', left: 26, right: SAFE_9_16.right + 14, bottom: SAFE_9_16.bottom + 18, textAlign: 'right' }}>
            {rightStat ? <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 46, color: rightWin ? accent : '#FFF' }}>{rightStat}</div> : null}
            {rightNote ? <div style={{ fontFamily: 'NyuwanSerif', fontStyle: 'italic', fontSize: 26, color: 'rgba(255,255,255,0.86)', marginTop: 4 }}>{rightNote}</div> : null}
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
  ledgerKicker = 'ARSIP CATATAN',
  ledgerQuote,
  ledgerFooter,
  verdict,
  kicker = 'ANALISIS RISIKO',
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
      <div style={{ position: 'absolute', left: -20, right: -20, top: SAFE_9_16.top + 30, textAlign: 'center', fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 224, letterSpacing: -12, color: accent, opacity: 0.14, transform: `scale(${(1 + push * 0.04).toFixed(4)}) translateY(${(push * -14).toFixed(1)}px)` }}>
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
        <div style={{ fontFamily: 'NyuwanMono', fontSize: 18, letterSpacing: 2.6, borderBottom: '2px solid #2A2018', paddingBottom: 10 }}>{ledgerKicker.toUpperCase()}</div>
        <div style={{ fontFamily: 'NyuwanSerif', fontWeight: 700, fontSize: 48, marginTop: 22, lineHeight: 1.08, opacity: 0.88, maxWidth: 590 }}>
          {ledgerQuote}
        </div>
        {ledgerFooter ? <div style={{ fontFamily: 'NyuwanMono', fontSize: 17, opacity: 0.56, position: 'absolute', left: 42, bottom: 38 }}>{ledgerFooter.toUpperCase()}</div> : null}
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
        <div style={{ fontFamily: 'NyuwanMono', fontSize: 19, letterSpacing: 3, color: accent }}>{kicker.toUpperCase()}</div>
        <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 108, color: '#FAF4E8', letterSpacing: -4.5, lineHeight: 0.9, marginTop: 8, textShadow: '0 10px 30px rgba(0,0,0,0.85)' }}>
          {verdict.replace(/\.$/, '')}
          <span style={{ color: accent }}>.</span>
        </div>
      </div>
    </div>
  );
};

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
  kicker = 'KUTIPAN KUNCI',
  docHeader = 'CATATAN EDITORIAL',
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
        <div style={{ position: 'absolute', left: SAFE_9_16.left, right: SAFE_9_16.right, top: SAFE_9_16.top, fontFamily: 'NyuwanMono', fontSize: 19, letterSpacing: 2.6, color: '#5A4F42' }}>
          {kicker.toUpperCase()}
        </div>

        <div style={{ position: 'absolute', left: SAFE_9_16.left, right: SAFE_9_16.right, top: 345, transform: `rotate(-1.5deg) translateY(${((1 - drop) * 84).toFixed(1)}px) scale(${(0.94 + 0.06 * drop).toFixed(3)})`, filter: 'drop-shadow(0 28px 34px rgba(32,24,16,0.28))' }}>
          <div style={{ position: 'absolute', left: 68, top: -22, width: 150, height: 44, background: 'rgba(248,236,196,0.82)', transform: 'rotate(-6deg)', zIndex: 4, boxShadow: '0 3px 6px rgba(0,0,0,0.12)' }} />
          <div style={{ position: 'absolute', right: 64, top: -20, width: 140, height: 42, background: 'rgba(248,236,196,0.82)', transform: 'rotate(8deg)', zIndex: 4, boxShadow: '0 3px 6px rgba(0,0,0,0.12)' }} />
          <svg viewBox="0 0 816 860" style={{ width: '100%', display: 'block' }}>
            <path
              d="M0,18 L34,6 L72,22 L116,8 L164,20 L216,4 L268,22 L326,6 L384,24 L444,10 L504,22 L566,4 L628,20 L688,8 L748,24 L788,10 L816,20 L816,836 L770,854 L718,836 L662,852 L606,834 L548,850 L486,834 L424,852 L362,836 L300,854 L236,838 L178,854 L120,834 L64,852 L0,838 Z"
              fill="#FBF8F1"
            />
          </svg>
          <div style={{ position: 'absolute', inset: '78px 54px 66px', color: '#1B1815' }}>
            <div style={{ fontFamily: 'NyuwanMono', fontSize: 18, letterSpacing: 2.2, color: '#7D7265', borderBottom: '2px solid #D9D1C2', paddingBottom: 12 }}>
              {docHeader.toUpperCase()}
            </div>
            <div style={{ fontFamily: 'NyuwanSerif', fontSize: 45, lineHeight: 1.36, marginTop: 38 }}>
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
            {marginNote ? (
              <div style={{ marginTop: 52, display: 'flex', justifyContent: 'flex-end', opacity: drawU }}>
                <span style={{ fontFamily: 'NyuwanSerif', fontStyle: 'italic', fontSize: 34, color: accent, transform: 'rotate(-3deg)' }}>{marginNote}</span>
              </div>
            ) : null}
          </div>
        </div>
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
  timecode = '00:00.00',
  targetX,
  targetY,
  calloutKicker,
  calloutTitle,
  calloutX = 330,
  calloutY = 446,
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
          points={`${targetX},${targetY - 76} ${targetX},${calloutY + 58} ${safeCalloutX},${calloutY + 58}`}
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

      <div style={{ position: 'absolute', left: SAFE_9_16.left, top: SAFE_9_16.top + 10, fontFamily: 'NyuwanMono', fontSize: 19, letterSpacing: 2.2, color: accent, fontWeight: 700, opacity: p }}>
        ● {timecode} · ANALISIS FRAME
      </div>

      <div style={{ position: 'absolute', left: safeCalloutX + 4, top: calloutY, background: 'rgba(10,12,14,0.84)', borderLeft: `4px solid ${accent}`, padding: '12px 18px', opacity: lineP, transform: `translateX(${((1 - lineP) * -18).toFixed(1)}px)` }}>
        <div style={{ fontFamily: 'NyuwanMono', fontSize: 17, color: accent, letterSpacing: 2 }}>{calloutKicker.toUpperCase()}</div>
        <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 700, fontSize: 30, color: '#FFF' }}>{calloutTitle}</div>
      </div>

      {secondaryX !== undefined && secondaryY !== undefined && secondaryLabel ? (
        <div style={{ position: 'absolute', left: safeSecLeft, top: secondaryY - 146, fontFamily: 'NyuwanMono', fontSize: 17, color: '#FFF', background: 'rgba(10,12,14,0.84)', border: '1px solid rgba(255,255,255,0.35)', padding: '8px 12px', opacity: lineP, maxWidth: 235 }}>
          {secondaryLabel.toUpperCase()}
        </div>
      ) : null}

      {summary ? (
        <div style={{ position: 'absolute', left: SAFE_9_16.left, right: SAFE_9_16.right, bottom: SAFE_9_16.bottom + 8, borderTop: '2px solid rgba(255,255,255,0.72)', paddingTop: 14, opacity: p }}>
          <div style={{ fontFamily: 'NyuwanSerif', fontSize: 37, color: '#FFF', lineHeight: 1.18, textShadow: '0 4px 16px rgba(0,0,0,0.85)' }}>{summary}</div>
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
}> = ({
  kicker = 'HIGH IMPACT',
  tag = 'FIG. 01',
  lines,
  ribbonText,
  verdictLabel = 'VERDICT',
  verdict,
  footLeft = 'EDITORIAL',
  footRight = 'NO FLUFF',
  bgColor = '#FF4F17',
}) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const slam1 = spring({ frame: f, fps, config: SPRING_PRESETS.snappy });
  const slam2 = spring({ frame: Math.max(0, f - 6), fps, config: SPRING_PRESETS.snappy });
  const slab = spring({ frame: Math.max(0, f - 14), fps, config: SPRING_PRESETS.snappy });

  return (
    <div style={{ position: 'absolute', inset: 0, background: bgColor, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 0, right: 0, top: SAFE_9_16.top, height: 60, background: '#0B0B0B', display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingLeft: SAFE_9_16.left, paddingRight: SAFE_9_16.right, fontFamily: 'NyuwanMono', fontSize: 20, letterSpacing: 2.5, color: '#FAF8F4', fontWeight: 700 }}>
        <span>{kicker.toUpperCase()}</span>
        <span>{tag.toUpperCase()}</span>
      </div>

      <div style={{ position: 'absolute', left: SAFE_9_16.left, right: SAFE_9_16.right, top: 344, fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 268, lineHeight: 0.82, letterSpacing: -14, color: '#0B0B0B' }}>
        <div style={{ transform: `translateX(${((1 - slam1) * -180).toFixed(1)}px)` }}>{lines[0]}</div>
        <div style={{ transform: `translateX(${((1 - slam2) * 180).toFixed(1)}px)` }}>{lines[1]}</div>
      </div>

      <div style={{ position: 'absolute', left: -30, right: -30, top: 830, background: '#0B0B0B', padding: `20px ${SAFE_9_16.right}px 20px ${SAFE_9_16.left + 30}px`, transform: `rotate(-3.5deg) scaleX(${slam2.toFixed(3)})` }}>
        <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 54, color: bgColor, letterSpacing: -1.8, textAlign: 'center' }}>
          {ribbonText.toUpperCase()}
        </div>
      </div>

      <div style={{ position: 'absolute', left: SAFE_9_16.left, right: SAFE_9_16.right + 16, bottom: SAFE_9_16.bottom + 20, border: '6px solid #0B0B0B', background: '#FAF8F4', padding: '26px 32px', boxShadow: '16px 16px 0px #0B0B0B', transform: `translateY(${((1 - slab) * 100).toFixed(1)}px)`, opacity: slab }}>
        <div style={{ fontFamily: 'NyuwanMono', fontSize: 20, letterSpacing: 3, color: '#0B0B0B', fontWeight: 700 }}>{verdictLabel.toUpperCase()}</div>
        <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 82, color: '#0B0B0B', letterSpacing: -3.5, lineHeight: 0.92, marginTop: 6 }}>{verdict.toUpperCase()}</div>
        <div style={{ fontFamily: 'NyuwanMono', fontSize: 20, color: '#0B0B0B', marginTop: 18, borderTop: '4px solid #0B0B0B', paddingTop: 14, display: 'flex', justifyContent: 'space-between' }}>
          <span>{footLeft.toUpperCase()}</span>
          <span>{footRight.toUpperCase()}</span>
        </div>
      </div>
    </div>
  );
};
