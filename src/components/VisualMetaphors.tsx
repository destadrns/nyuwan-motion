import React from 'react';
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { SAFE_9_16, SPRING_PRESETS, cameraBreath, pendulumDeg } from './KineticMotionKit';

/**
 * @deprecated Retired from default rotation — prefer EditorialDataKit.tsx (Styles 32–39:
 * FtSalmonChart, UnitWaffleGrid, DepthBehindType, SplitPhotoDuel, MagnatesCutoutStage,
 * VoxHighlighterTear, NytFrameAnnotate, BrutalistSwissPoster). Kept only for legacy batches.
 *
 * Editorial Studio Metaphors (redesigned — zero bare MS-Paint stick figures on empty black void!).
 * Backward-compatible prop contracts keep existing compositions working while upgrading every
 * scene to layered architectural grids, calibrated ticks, frosted surfaces, specular highlights,
 * contact shadows, and continuous cameraBreath motion.
 */

const StudioBackdrop: React.FC<{ accent: string; secondary?: string; light?: boolean }> = ({
  accent,
  secondary = '#3B82F6',
  light = false,
}) => {
  const f = useCurrentFrame();
  const driftX = Math.sin(f * 0.04) * 24;
  const driftY = Math.cos(f * 0.032) * 16;
  const base = light ? '#F2ECE1' : '#0B0F14';
  const gridCol = light ? 'rgba(20,18,15,0.065)' : 'rgba(255,255,255,0.055)';
  return (
    <div style={{ position: 'absolute', inset: 0, background: base, overflow: 'hidden', pointerEvents: 'none' }}>
      <div
        style={{
          position: 'absolute',
          inset: -100,
          background: `radial-gradient(ellipse 68% 52% at ${30 + driftX * 0.12}% ${34 + driftY * 0.1}%, ${accent}${light ? '22' : '30'} 0%, transparent 64%), radial-gradient(ellipse 58% 48% at ${76 - driftX * 0.1}% ${72 - driftY * 0.08}%, ${secondary}${light ? '1A' : '24'} 0%, transparent 64%)`,
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: `linear-gradient(${gridCol} 1px, transparent 1px), linear-gradient(90deg, ${gridCol} 1px, transparent 1px)`,
          backgroundSize: '64px 64px',
        }}
      />
      <div style={{ position: 'absolute', inset: 0, backgroundImage: `radial-gradient(${light ? 'rgba(20,18,15,0.1)' : 'rgba(255,255,255,0.09)'} 1.2px, transparent 1.3px)`, backgroundSize: '32px 32px', opacity: 0.55 }} />
      <div style={{ position: 'absolute', inset: 0, boxShadow: light ? 'inset 0 0 120px rgba(24,20,16,0.14)' : 'inset 0 0 140px rgba(0,0,0,0.68)' }} />
    </div>
  );
};

const BreathFrame: React.FC<{ amp?: number; children: React.ReactNode }> = ({ amp = 0.55, children }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const b = cameraBreath(f, fps, 6 * amp, 4 * amp, 0.012 * amp);
  return (
    <div style={{ position: 'absolute', inset: 0, transform: `translate3d(${b.x.toFixed(1)}px,${b.y.toFixed(1)}px,0) scale(${b.scale.toFixed(4)})` }}>
      {children}
    </div>
  );
};

const TopRule: React.FC<{ kicker: string; rightTag: string; accent: string; light?: boolean }> = ({
  kicker,
  rightTag,
  accent,
  light = false,
}) => (
  <div style={{ position: 'absolute', left: SAFE_9_16.left, right: SAFE_9_16.right, top: SAFE_9_16.top, borderTop: `3px solid ${accent}`, paddingTop: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontFamily: 'NyuwanMono', fontSize: 19, letterSpacing: 2.5, color: light ? '#4B463F' : 'rgba(244,241,234,0.72)' }}>
    <span style={{ color: accent, fontWeight: 700 }}>{kicker.toUpperCase()}</span>
    <span>{rightTag.toUpperCase()}</span>
  </div>
);

/** Architectural balance-beam comparison stage (zero stick figures!). */
export const BalanceScaleMetaphor: React.FC<{
  leftLabel: string;
  rightLabel: string;
  tiltDeg?: number;
  accent?: string;
  secondary?: string;
  kicker?: string;
}> = ({
  leftLabel,
  rightLabel,
  tiltDeg = 11,
  accent = '#27C492',
  secondary = '#E85A34',
  kicker = 'PERBANDINGAN',
}) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame: f, fps, config: SPRING_PRESETS.smooth });
  const swing = tiltDeg + pendulumDeg(f / fps, -tiltDeg * 1.15, 6.4, 2.0);
  const rad = (swing * Math.PI) / 180;
  const cx = 540;
  const cy = 690;
  const arm = 315;
  const lx = cx - Math.cos(rad) * arm;
  const ly = cy - Math.sin(rad) * arm;
  const rx = cx + Math.cos(rad) * arm;
  const ry = cy + Math.sin(rad) * arm;
  const leftHeavy = tiltDeg < 0;
  const winner = leftHeavy ? leftLabel : rightLabel;
  const winCol = leftHeavy ? secondary : accent;
  const leftWeight = leftHeavy ? 72 : 34;
  const rightWeight = leftHeavy ? 34 : 72;

  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
      <StudioBackdrop accent={accent} secondary={secondary} />
      <BreathFrame>
        <TopRule kicker={kicker} rightTag="OPSI A VS B" accent={accent} />

        <div style={{ position: 'absolute', left: SAFE_9_16.left, right: SAFE_9_16.right, top: 292, textAlign: 'center', opacity: enter, transform: `translateY(${((1 - enter) * 20).toFixed(1)}px)` }}>
          <div style={{ fontFamily: 'NyuwanSerif', fontStyle: 'italic', fontSize: 44, color: 'rgba(244,241,234,0.82)' }}>lebih berat ke mana?</div>
          <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 78, color: '#FAF8F4', letterSpacing: -2.2, lineHeight: 0.98, marginTop: 6 }}>
            <span style={{ color: secondary }}>{leftLabel}</span>
            <span style={{ fontFamily: 'NyuwanMono', fontSize: 28, color: 'rgba(255,255,255,0.42)', margin: '0 22px', verticalAlign: 'middle' }}>VS</span>
            <span style={{ color: accent }}>{rightLabel}</span>
          </div>
        </div>

        {/* Precision machined scale assembly */}
        <svg viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
          {/* Calibrated degree arc */}
          <path d="M 330 690 A 210 210 0 0 1 750 690" fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="2.5" strokeDasharray="6 8" />
          {[-15, -10, -5, 0, 5, 10, 15].map((deg) => {
            const a = ((deg - 90) * Math.PI) / 180;
            return (
              <line
                key={deg}
                x1={cx + Math.cos(a) * 198}
                y1={cy + Math.sin(a) * 198}
                x2={cx + Math.cos(a) * (deg === 0 ? 226 : 216)}
                y2={cy + Math.sin(a) * (deg === 0 ? 226 : 216)}
                stroke={deg === 0 ? accent : 'rgba(255,255,255,0.34)'}
                strokeWidth={deg === 0 ? 3.5 : 2}
              />
            );
          })}
          {/* Ground pedestal & pillar */}
          <rect x="370" y="1062" width="340" height="18" rx="9" fill="rgba(255,255,255,0.12)" />
          <rect x="405" y="1044" width="270" height="22" rx="11" fill="#E6E1D6" />
          <rect x="528" y="690" width="24" height="360" rx="12" fill="url(#pillarGrad)" />
          <defs>
            <linearGradient id="pillarGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#9DA3AE" />
              <stop offset="45%" stopColor="#F5F2EB" />
              <stop offset="100%" stopColor="#646C78" />
            </linearGradient>
          </defs>
          {/* Tapered beam */}
          <line x1={lx} y1={ly} x2={rx} y2={ry} stroke="#F5F2EB" strokeWidth="14" strokeLinecap="round" />
          <line x1={lx} y1={ly} x2={rx} y2={ry} stroke="rgba(11,15,20,0.45)" strokeWidth="4" strokeLinecap="round" />
          {/* Left tray */}
          <line x1={lx} y1={ly} x2={lx - 90} y2={ly + 150} stroke="rgba(255,255,255,0.45)" strokeWidth="3" />
          <line x1={lx} y1={ly} x2={lx + 90} y2={ly + 150} stroke="rgba(255,255,255,0.45)" strokeWidth="3" />
          <rect x={lx - 114} y={ly + 148} width="228" height="14" rx="7" fill={secondary} />
          <rect x={lx - 78} y={ly + 150 - leftWeight} width="156" height={leftWeight} rx="14" fill={`${secondary}36`} stroke={secondary} strokeWidth="3.5" />
          <text x={lx} y={ly + 150 - leftWeight / 2 + 12} textAnchor="middle" fill="#FAF8F4" fontFamily="NyuwanMono" fontWeight="700" fontSize="26">
            {leftLabel.slice(0, 10).toUpperCase()}
          </text>
          {/* Right tray */}
          <line x1={rx} y1={ry} x2={rx - 90} y2={ry + 150} stroke="rgba(255,255,255,0.45)" strokeWidth="3" />
          <line x1={rx} y1={ry} x2={rx + 90} y2={ry + 150} stroke="rgba(255,255,255,0.45)" strokeWidth="3" />
          <rect x={rx - 114} y={ry + 148} width="228" height="14" rx="7" fill={accent} />
          <rect x={rx - 86} y={ry + 150 - rightWeight} width="172" height={rightWeight} rx="14" fill={`${accent}40`} stroke={accent} strokeWidth="3.5" />
          <text x={rx} y={ry + 150 - rightWeight / 2 + 12} textAnchor="middle" fill="#FAF8F4" fontFamily="NyuwanMono" fontWeight="700" fontSize="26">
            {rightLabel.slice(0, 10).toUpperCase()}
          </text>
          {/* Center pivot */}
          <circle cx={cx} cy={cy} r="28" fill="#0B0F14" stroke="#F5F2EB" strokeWidth="6" />
          <circle cx={cx} cy={cy} r="10" fill={winCol} />
        </svg>

        {/* Bottom editorial comparison strip */}
        <div style={{ position: 'absolute', left: SAFE_9_16.left, right: SAFE_9_16.right, top: 1126, background: 'rgba(19,25,34,0.88)', backdropFilter: 'blur(18px)', border: '1.5px solid rgba(255,255,255,0.14)', borderRadius: 24, padding: '24px 30px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', boxShadow: '0 24px 54px rgba(0,0,0,0.48)' }}>
          <div>
            <div style={{ fontFamily: 'NyuwanMono', fontSize: 18, letterSpacing: 2.5, color: 'rgba(255,255,255,0.55)' }}>BOBOT DOMINAN</div>
            <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 44, color: winCol, letterSpacing: -1.2, marginTop: 4 }}>{winner}</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontFamily: 'NyuwanMono', fontSize: 18, letterSpacing: 2, color: 'rgba(255,255,255,0.55)' }}>KEMIRINGAN</div>
            <div style={{ fontFamily: 'NyuwanMono', fontWeight: 700, fontSize: 36, color: '#FAF8F4', fontVariantNumeric: 'tabular-nums', marginTop: 4 }}>{Math.abs(Math.round(swing))}°</div>
          </div>
        </div>
      </BreathFrame>
    </div>
  );
};

/** Editorial capital / energy / time leakage conduit (zero cartoon plumbing!). */
export const LeakyPipeMetaphor: React.FC<{
  sourceLabel?: string;
  leakLabel?: string;
  accent?: string;
  leakColor?: string;
}> = ({ sourceLabel = 'ALIRAN', leakLabel = 'BOCOR', accent = '#3B82F6', leakColor = '#EF4444' }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame: f, fps, config: SPRING_PRESETS.smooth });
  const lossPct = Math.round(interpolate(f, [6, 48], [18, 52], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) }));
  const keepPct = 100 - lossPct;
  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
      <StudioBackdrop accent={leakColor} secondary={accent} />
      <BreathFrame>
        <TopRule kicker="ARUS & RISIKO" rightTag="KEBOCORAN" accent={leakColor} />

        <div style={{ position: 'absolute', left: SAFE_9_16.left, right: SAFE_9_16.right, top: 300, opacity: enter, transform: `translateY(${((1 - enter) * 20).toFixed(1)}px)` }}>
          <div style={{ fontFamily: 'NyuwanMono', fontSize: 22, letterSpacing: 3, color: accent }}>{sourceLabel.toUpperCase()}</div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 22, marginTop: 6 }}>
            <span style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 112, color: leakColor, letterSpacing: -4, lineHeight: 0.9, fontVariantNumeric: 'tabular-nums' }}>-{lossPct}%</span>
            <span style={{ fontFamily: 'NyuwanSerif', fontStyle: 'italic', fontSize: 48, color: 'rgba(255,255,255,0.88)' }}>{leakLabel.toLowerCase()}</span>
          </div>
        </div>

        {/* Sleek glass flow conduit + split outflow meter */}
        <svg viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
          {/* Main frosted horizontal channel */}
          <rect x="64" y="540" width="952" height="122" rx="28" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.22)" strokeWidth="2.5" />
          <rect x="68" y="544" width={Math.max(120, 468)} height="114" rx="24" fill={`${accent}28`} />
          <rect x="536" y="544" width={476} height="114" rx="24" fill={`${leakColor}16`} />
          {/* Flowing crisp directional chevrons */}
          {Array.from({ length: 8 }).map((_, i) => {
            const x = 90 + (((f * 7 + i * 116) % 900));
            const col = x < 540 ? accent : 'rgba(255,255,255,0.34)';
            return (
              <path
                key={i}
                d={`M${x},580 L${x + 22},601 L${x},622`}
                fill="none"
                stroke={col}
                strokeWidth="7"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            );
          })}
          {/* Vertical fracture notch & calibrated outflow streams */}
          <line x1="540" y1="534" x2="540" y2="672" stroke={leakColor} strokeWidth="5" strokeDasharray="10 6" />
          {[0, 1, 2].map((i) => {
            const bx = 496 + i * 44;
            const prog = ((f * 0.045 + i * 0.33) % 1);
            const dropY = 682 + prog * 280;
            const dropH = 38 + (i === 1 ? 26 : 0);
            return (
              <React.Fragment key={i}>
                <line x1={bx} y1="672" x2={bx} y2="965" stroke={`${leakColor}2A`} strokeWidth="4" strokeDasharray="8 10" />
                <rect x={bx - 8} y={dropY} width="16" height={dropH} rx="8" fill={leakColor} opacity={1 - prog * 0.55} />
              </React.Fragment>
            );
          })}
          <circle cx="540" cy="662" r={22 + Math.sin(f * 0.25) * 6} fill={`${leakColor}44`} />
          <circle cx="540" cy="662" r="10" fill={leakColor} />
        </svg>

        {/* Bottom split readout card (retained vs lost) */}
        <div style={{ position: 'absolute', left: SAFE_9_16.left, right: SAFE_9_16.right, top: 992, background: 'rgba(18,22,30,0.9)', backdropFilter: 'blur(20px)', border: `1.5px solid ${leakColor}55`, borderRadius: 28, padding: '28px 34px', boxShadow: '0 26px 56px rgba(0,0,0,0.5)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
            <div>
              <div style={{ fontFamily: 'NyuwanMono', fontSize: 18, color: accent, letterSpacing: 2 }}>TERSISA AMAN</div>
              <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 56, color: '#FAF8F4', fontVariantNumeric: 'tabular-nums' }}>{keepPct}%</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontFamily: 'NyuwanMono', fontSize: 18, color: leakColor, letterSpacing: 2 }}>{leakLabel.toUpperCase()}</div>
              <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 56, color: leakColor, fontVariantNumeric: 'tabular-nums' }}>{lossPct}%</div>
            </div>
          </div>
          <div style={{ height: 18, borderRadius: 99, background: 'rgba(255,255,255,0.1)', overflow: 'hidden', display: 'flex' }}>
            <div style={{ width: `${keepPct}%`, height: '100%', background: accent }} />
            <div style={{ width: `${lossPct}%`, height: '100%', background: leakColor }} />
          </div>
          <div style={{ marginTop: 18, fontFamily: 'NyuwanMono', fontSize: 18, letterSpacing: 1.8, color: 'rgba(255,255,255,0.6)', display: 'flex', justifyContent: 'space-between' }}>
            <span>INPUT 100%</span>
            <span style={{ color: leakColor }}>● PERLU DITAHAN</span>
          </div>
        </div>
      </BreathFrame>
    </div>
  );
};

/** Grounded architectural cause-effect domino sequence with contact shadows & shockwaves. */
export const DominoChainMetaphor: React.FC<{
  label?: string;
  accent?: string;
  count?: number;
}> = ({ label = 'EFEK BERANTAI', accent = '#F0B429', count = 5 }) => {
  const f = useCurrentFrame();
  const safeCount = Math.max(3, Math.min(6, count));
  const startX = 148;
  const gap = Math.round(570 / Math.max(1, safeCount - 1));
  const blockH = 300;
  const activeStep = Math.min(safeCount, Math.max(1, Math.floor((f - 2) / 7) + 1));
  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
      <StudioBackdrop accent={accent} secondary="#E85A34" light />
      <BreathFrame>
        <TopRule kicker={label} rightTag={`0${activeStep} / 0${safeCount}`} accent="#C8282B" light />

        <div style={{ position: 'absolute', left: SAFE_9_16.left, right: SAFE_9_16.right, top: 300 }}>
          <div style={{ fontFamily: 'NyuwanSerif', fontStyle: 'italic', fontSize: 48, color: '#3F3A34' }}>satu pemicu memicu sisanya</div>
          <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 82, color: '#141311', letterSpacing: -2.8, lineHeight: 0.96, marginTop: 6 }}>{label.toUpperCase()}</div>
        </div>

        <svg viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
          {/* Grounded shadow plane */}
          <rect x="64" y="1032" width="952" height="22" rx="11" fill="rgba(20,19,17,0.12)" />
          <line x1="64" y1="1032" x2="1016" y2="1032" stroke="#141311" strokeWidth="6" strokeLinecap="round" />

          {Array.from({ length: safeCount }).map((_, i) => {
            const hitAt = 4 + i * 7;
            const p = interpolate(f, [hitAt, hitAt + 11], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.in(Easing.quad) });
            const maxAng = i === safeCount - 1 ? 76 : 24;
            const ang = p * maxAng;
            const px = startX + i * gap;
            const isFirst = i === 0;
            const isLast = i === safeCount - 1;
            const col = isFirst ? '#C8282B' : isLast ? accent : '#1C1D22';
            const textCol = isLast ? '#141311' : '#FAF8F4';
            const shock = p > 0.7 ? interpolate(p, [0.7, 1], [1, 0]) : 0;
            return (
              <React.Fragment key={i}>
                <ellipse cx={px + 18 + p * 36} cy="1038" rx={44 + p * 22} ry="10" fill="rgba(20,19,17,0.2)" />
                <g transform={`translate(${px}, 1030) rotate(${ang.toFixed(1)})`}>
                  <rect x="-31" y={-blockH} width="62" height={blockH} rx="13" fill={col} />
                  <rect x="-31" y={-blockH} width="13" height={blockH} rx="6" fill="rgba(255,255,255,0.16)" />
                  <text x="0" y="-238" textAnchor="middle" fill={textCol} fontFamily="NyuwanMono" fontWeight="700" fontSize="24">
                    0{i + 1}
                  </text>
                  <line x1="-16" y1="-156" x2="16" y2="-156" stroke={textCol} strokeOpacity="0.3" strokeWidth="3" />
                  <circle cx="0" cy="-72" r="8" fill={isFirst ? '#FAF8F4' : isLast ? '#141311' : accent} />
                </g>
                {shock > 0 && !isLast ? (
                  <circle cx={px + 58} cy="805" r={16 + (1 - shock) * 40} fill="none" stroke={accent} strokeWidth="4" opacity={shock} />
                ) : null}
              </React.Fragment>
            );
          })}
        </svg>

        {/* Bottom step progress strip */}
        <div style={{ position: 'absolute', left: SAFE_9_16.left, right: SAFE_9_16.right, top: 1110, display: 'flex', gap: 14 }}>
          {Array.from({ length: safeCount }).map((_, i) => {
            const lit = i < activeStep;
            return (
              <div key={i} style={{ flex: 1 }}>
                <div style={{ height: 10, borderRadius: 99, background: lit ? (i === 0 ? '#C8282B' : i === safeCount - 1 ? accent : '#141311') : 'rgba(20,19,17,0.16)' }} />
                <div style={{ fontFamily: 'NyuwanMono', fontSize: 18, color: lit ? '#141311' : 'rgba(20,19,17,0.42)', marginTop: 10 }}>0{i + 1}</div>
              </div>
            );
          })}
        </div>
      </BreathFrame>
    </div>
  );
};

/** Precision Swiss radial + calibrated bar gauge instrument (zero wobbly rectangles!). */
export const FillGaugeMetaphor: React.FC<{
  targetPct?: number;
  label?: string;
  accent?: string;
}> = ({ targetPct = 86, label = 'KAPASITAS PENUH', accent = '#27C492' }) => {
  const f = useCurrentFrame();
  const clamped = Math.max(0, Math.min(100, targetPct));
  const lvl = interpolate(f, [2, 34], [0, clamped], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  const r = 250;
  const circ = 2 * Math.PI * r;
  const dash = circ * 0.75; // 270° instrument arc
  const offset = dash * (1 - lvl / 100);
  const segs = 20;
  const litSegs = Math.round((lvl / 100) * segs);
  const status = clamped <= 15 ? 'KONSERVATIF' : clamped <= 50 ? 'TERUKUR' : 'TINGGI';

  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
      <StudioBackdrop accent={accent} secondary={clamped >= 75 ? '#EF4444' : '#3B82F6'} />
      <BreathFrame>
        <TopRule kicker="UKURAN ALOKASI" rightTag={`STATUS · ${status}`} accent={accent} />

        {/* Central radial precision dial */}
        <div style={{ position: 'absolute', left: 0, right: 0, top: 270, height: 640, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <svg viewBox="0 0 640 640" style={{ width: 640, height: 640 }}>
            <circle cx="320" cy="320" r={r + 36} fill="rgba(19,25,34,0.72)" stroke="rgba(255,255,255,0.12)" strokeWidth="2" />
            {Array.from({ length: 21 }).map((_, i) => {
              const a = ((135 + i * 13.5) * Math.PI) / 180;
              const maj = i % 5 === 0;
              return (
                <line
                  key={i}
                  x1={320 + Math.cos(a) * (r + (maj ? 12 : 18))}
                  y1={320 + Math.sin(a) * (r + (maj ? 12 : 18))}
                  x2={320 + Math.cos(a) * (r + 30)}
                  y2={320 + Math.sin(a) * (r + 30)}
                  stroke={i <= litSegs ? accent : 'rgba(255,255,255,0.28)'}
                  strokeWidth={maj ? 4 : 2}
                  strokeLinecap="round"
                />
              );
            })}
            {/* Background track + active arc */}
            <circle cx="320" cy="320" r={r} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="34" strokeDasharray={`${dash} ${circ}`} strokeLinecap="round" transform="rotate(135 320 320)" />
            <circle cx="320" cy="320" r={r} fill="none" stroke={accent} strokeWidth="34" strokeDasharray={`${dash} ${circ}`} strokeDashoffset={offset} strokeLinecap="round" transform="rotate(135 320 320)" />
            <text x="320" y="346" textAnchor="middle" fill="#FAF8F4" fontFamily="NyuwanDisplay" fontWeight="800" fontSize="148" letterSpacing="-6">
              {Math.round(lvl)}%
            </text>
            <text x="320" y="406" textAnchor="middle" fill={accent} fontFamily="NyuwanMono" fontSize="22" letterSpacing="4">
              {clamped}% / 100%
            </text>
          </svg>
        </div>

        {/* Lower glass spec card with segmented scale */}
        <div style={{ position: 'absolute', left: SAFE_9_16.left, right: SAFE_9_16.right, top: 960, background: 'rgba(18,24,33,0.9)', backdropFilter: 'blur(20px)', border: '1.5px solid rgba(255,255,255,0.15)', borderRadius: 28, padding: '28px 32px', boxShadow: '0 24px 54px rgba(0,0,0,0.48)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
            <span style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 38, color: '#FAF8F4', letterSpacing: -0.8 }}>{label.toUpperCase()}</span>
            <span style={{ fontFamily: 'NyuwanMono', fontSize: 20, color: accent, border: `1.5px solid ${accent}88`, borderRadius: 99, padding: '6px 16px' }}>{status}</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: `repeat(${segs}, 1fr)`, gap: 6, height: 34 }}>
            {Array.from({ length: segs }).map((_, i) => (
              <div key={i} style={{ borderRadius: 6, background: i < litSegs ? accent : 'rgba(255,255,255,0.1)', opacity: i < litSegs ? 0.55 + (i / segs) * 0.45 : 1 }} />
            ))}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'NyuwanMono', fontSize: 17, color: 'rgba(255,255,255,0.5)', marginTop: 12 }}>
            <span>0% AMAN</span>
            <span>50% SEDANG</span>
            <span>100% PENUH</span>
          </div>
        </div>
      </BreathFrame>
    </div>
  );
};
