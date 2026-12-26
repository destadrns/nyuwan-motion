import React from 'react';
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { BoilFilter, pendulumDeg } from './KineticMotionKit';

/**
 * Non-verbal physics metaphors — explain cause/effect, balance, loss, and
 * capacity purely through animated shape physics (zero sentences to read!).
 */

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
  tiltDeg = 13,
  accent = '#27C492',
  secondary = '#E85A34',
  kicker = 'TIMBANGAN',
}) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sf = f;
  const swing = tiltDeg + pendulumDeg(sf / fps, -tiltDeg * 1.4, 7.2, 2.1);
  const rad = (swing * Math.PI) / 180;
  const cx = 540;
  const cy = 760;
  const arm = 310;
  const lx = cx - Math.cos(rad) * arm;
  const ly = cy - Math.sin(rad) * arm;
  const rx = cx + Math.cos(rad) * arm;
  const ry = cy + Math.sin(rad) * arm;
  return (
    <div style={{ position: 'absolute', inset: 0, background: '#101417', overflow: 'hidden' }}>
      <BoilFilter id="meta-bal" frame={f} targetFps={10} scale={3} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: 245, textAlign: 'center', fontFamily: 'NyuwanMono', fontSize: 22, letterSpacing: 4, color: accent }}>
        {kicker.toUpperCase()}
      </div>
      <svg viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', filter: 'url(#meta-bal)' }}>
        <path d="M540,1260 L540,760" stroke="#F4EFE3" strokeWidth="18" strokeLinecap="round" />
        <path d="M405,1275 L675,1275" stroke="#F4EFE3" strokeWidth="22" strokeLinecap="round" />
        <path d={`M${lx.toFixed(1)},${ly.toFixed(1)} L${rx.toFixed(1)},${ry.toFixed(1)}`} stroke="#F4EFE3" strokeWidth="16" strokeLinecap="round" />
        <circle cx={cx} cy={cy} r="28" fill={accent} stroke="#F4EFE3" strokeWidth="8" />
        {/* Left hanging pan (lighter) */}
        <line x1={lx} y1={ly} x2={lx - 72} y2={ly + 145} stroke="rgba(244,239,227,0.75)" strokeWidth="5" />
        <line x1={lx} y1={ly} x2={lx + 72} y2={ly + 145} stroke="rgba(244,239,227,0.75)" strokeWidth="5" />
        <path d={`M${lx - 96},${ly + 145} Q${lx},${ly + 188} ${lx + 96},${ly + 145} Z`} fill={secondary} />
        <circle cx={lx} cy={ly + 112} r="32" fill={secondary} />
        {/* Right hanging pan (heavier) */}
        <line x1={rx} y1={ry} x2={rx - 72} y2={ry + 145} stroke="rgba(244,239,227,0.75)" strokeWidth="5" />
        <line x1={rx} y1={ry} x2={rx + 72} y2={ry + 145} stroke="rgba(244,239,227,0.75)" strokeWidth="5" />
        <path d={`M${rx - 108},${ry + 145} Q${rx},${ry + 194} ${rx + 108},${ry + 145} Z`} fill={accent} />
        <rect x={rx - 62} y={ry + 50} width="124" height="96" rx="18" fill={accent} />
        <text x={lx} y={ly + 245} textAnchor="middle" fill="#F4EFE3" fontFamily="NyuwanDisplay" fontWeight="800" fontSize="54">{leftLabel}</text>
        <text x={rx} y={ry + 252} textAnchor="middle" fill={accent} fontFamily="NyuwanDisplay" fontWeight="800" fontSize="64">{rightLabel}</text>
      </svg>
    </div>
  );
};

export const LeakyPipeMetaphor: React.FC<{
  sourceLabel?: string;
  leakLabel?: string;
  accent?: string;
  leakColor?: string;
}> = ({ sourceLabel = 'INPUT', leakLabel = 'BOCOR', accent = '#27C492', leakColor = '#E85A34' }) => {
  const f = useCurrentFrame();
  const sf = f;
  return (
    <div style={{ position: 'absolute', inset: 0, background: '#111618', overflow: 'hidden' }}>
      <BoilFilter id="meta-pipe" frame={f} targetFps={10} scale={2.6} />
      <svg viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', filter: 'url(#meta-pipe)' }}>
        <rect x="70" y="640" width="940" height="128" rx="28" fill="#1E292E" stroke="#F4EFE3" strokeWidth="10" />
        <rect x="110" y="616" width="52" height="176" rx="12" fill="#F4EFE3" />
        <rect x="918" y="616" width="52" height="176" rx="12" fill="#F4EFE3" />
        {Array.from({ length: 7 }).map((_, i) => {
          const x = 180 + (((sf * 18 + i * 118) % 720));
          return <circle key={i} cx={x} cy={704} r={i < 3 ? 22 : 13} fill={accent} opacity={x > 560 ? 0.52 : 0.96} />;
        })}
        {/* Crack & dripping loss */}
        <path d="M510,768 L528,742 L546,768" fill="#111618" stroke={leakColor} strokeWidth="6" />
        {[0, 1, 2].map((i) => {
          const t = ((sf * 0.08 + i * 0.34) % 1);
          const dy = 786 + t * t * 395;
          const r = interpolate(t, [0, 0.8, 1], [22, 16, 6]);
          return <circle key={i} cx={528 + (i - 1) * 14} cy={dy} r={r} fill={leakColor} />;
        })}
        <ellipse cx="528" cy="1192" rx={120 + Math.sin(sf * 0.3) * 16} ry="28" fill={leakColor} opacity="0.88" />
        <text x="176" y="575" fill="#F4EFE3" fontFamily="NyuwanMono" fontSize="34" fontWeight="700">{sourceLabel}</text>
        <text x="528" y="1285" textAnchor="middle" fill={leakColor} fontFamily="NyuwanDisplay" fontWeight="800" fontSize="72">{leakLabel}</text>
      </svg>
    </div>
  );
};

export const DominoChainMetaphor: React.FC<{
  label?: string;
  accent?: string;
  count?: number;
}> = ({ label = 'EFEK BERANTAI', accent = '#F0B429', count = 5 }) => {
  const f = useCurrentFrame();
  const sf = f;
  const startX = 165;
  const gap = 168;
  return (
    <div style={{ position: 'absolute', inset: 0, background: '#EDE6D8', overflow: 'hidden' }}>
      <BoilFilter id="meta-dom" frame={f} targetFps={10} scale={3} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: 270, textAlign: 'center', fontFamily: 'NyuwanMono', fontSize: 24, letterSpacing: 4, color: '#171512' }}>
        {label.toUpperCase()}
      </div>
      <svg viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', filter: 'url(#meta-dom)' }}>
        <line x1="70" y1="1120" x2="1010" y2="1120" stroke="#171512" strokeWidth="14" strokeLinecap="round" />
        {Array.from({ length: count }).map((_, i) => {
          const hitAt = 4 + i * 7;
          const p = interpolate(sf, [hitAt, hitAt + 11], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.in(Easing.quad) });
          const maxAng = i === count - 1 ? 82 : 23;
          const ang = p * maxAng;
          const px = startX + i * gap;
          const col = i === 0 ? '#E85A34' : i === count - 1 ? accent : '#171512';
          return (
            <g key={i} transform={`translate(${px}, 1114) rotate(${ang.toFixed(1)})`}>
              <rect x="-26" y="-330" width="52" height="330" rx="12" fill={col} />
              <circle cx="0" cy="-265" r="9" fill="#F4EFE3" />
              <circle cx="0" cy="-65" r="9" fill="#F4EFE3" />
            </g>
          );
        })}
      </svg>
    </div>
  );
};

export const FillGaugeMetaphor: React.FC<{
  targetPct?: number;
  label?: string;
  accent?: string;
}> = ({ targetPct = 86, label = 'KAPASITAS PENUH', accent = '#E85A34' }) => {
  const f = useCurrentFrame();
  const sf = f;
  const lvl = interpolate(sf, [2, 36], [12, targetPct], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  const tankTop = 390;
  const tankH = 740;
  const fillY = tankTop + tankH * (1 - lvl / 100);
  const wave = Array.from({ length: 13 }).map((_, i) => {
    const x = 310 + (i / 12) * 460;
    const y = fillY + Math.sin(sf * 0.45 + i * 0.8) * 14;
    return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');
  return (
    <div style={{ position: 'absolute', inset: 0, background: '#0E1318', overflow: 'hidden' }}>
      <BoilFilter id="meta-fill" frame={f} targetFps={10} scale={2.4} />
      <svg viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', filter: 'url(#meta-fill)' }}>
        <defs>
          <clipPath id="tank-clip">
            <rect x="310" y={tankTop} width="460" height={tankH} rx="64" />
          </clipPath>
        </defs>
        <g clipPath="url(#tank-clip)">
          <path d={`${wave} L770,1150 L310,1150 Z`} fill={accent} />
          {[0, 1, 2, 3].map((b) => (
            <circle
              key={b}
              cx={390 + b * 95}
              cy={1120 - (((sf * 14 + b * 170) % (tankH * (lvl / 100) + 40)))}
              r={10 + (b % 2) * 8}
              fill="rgba(255,255,255,0.42)"
            />
          ))}
        </g>
        <rect x="310" y={tankTop} width="460" height={tankH} rx="64" fill="none" stroke="#F4EFE3" strokeWidth="14" />
        <text x="540" y="790" textAnchor="middle" fill="#FFFFFF" fontFamily="NyuwanDisplay" fontWeight="800" fontSize="148">{Math.round(lvl)}%</text>
        <text x="540" y="1245" textAnchor="middle" fill={accent} fontFamily="NyuwanMono" fontSize="34" letterSpacing="4">{label.toUpperCase()}</text>
      </svg>
    </div>
  );
};
