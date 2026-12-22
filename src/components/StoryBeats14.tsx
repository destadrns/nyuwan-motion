import React from 'react';
import {AbsoluteFill, Easing, interpolate} from 'remotion';
import type {OverlayBeat} from '../types';
import {
  arcPath,
  contactPulse,
  followThrough,
  materialSpring,
  pendulumSwing,
  physicalEnter,
  physicalExit,
  squashStretch,
} from './OrganicMotion';
import {ContactShadow, InkStroke, PaperSheet, materialGradient} from './OrganicProps';

/**
 * Beat fisik khusus clip 14-pressure-rrq (Pa Apuy / RRQ Hoshi).
 * Tiga insert diorama full-screen singkat, tanpa teks overlay:
 * 1) gerbang playoff: tiga panji kain jatuh, jeruji logam turun kontak.
 * 2) clipboard scouting: centang tinta di ikon, pena ragu di baris kosong.
 * 3) lorong bercabang: pemain berhenti di simpang make it or break it.
 * Gerak dari primitives organik: spring per material, arcPath, kontak,
 * follow-through, bayangan kontak reaktif. Secondary motion meluruh.
 */

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const easeOut = Easing.bezier(0.22, 1, 0.36, 1);

type BeatProps = {beat: OverlayBeat; local: number; total: number; fps: number};

const fadeIO = (local: number, total: number, fps: number) =>
  interpolate(local, [0, fps * 0.55], [0, 1], {...clamp, easing: easeOut}) *
  interpolate(local, [total - fps * 0.8, total], [1, 0], {...clamp, easing: easeOut});

/** Lorong arena bersama: dinding perspektif, lantai, cahaya ujung. */
const TunnelShell: React.FC<{dim: number; warm?: number}> = ({dim, warm = 1}) => (
  <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0}}>
    <defs>
      <linearGradient id="tunWall14" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#241a12" />
        <stop offset="50%" stopColor="#3d2c1c" />
        <stop offset="100%" stopColor="#1d140d" />
      </linearGradient>
      <linearGradient id="tunFloor14" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#4a3826" />
        <stop offset="100%" stopColor="#17100a" />
      </linearGradient>
      <radialGradient id="tunGlow14" cx="50%" cy="38%" r="55%">
        <stop offset="0%" stopColor="#ffd98f" stopOpacity={0.55 * warm} />
        <stop offset="55%" stopColor="#e8a34c" stopOpacity={0.18 * warm} />
        <stop offset="100%" stopColor="#000000" stopOpacity="0" />
      </radialGradient>
    </defs>
    <rect x="0" y="0" width="1080" height="1920" fill="url(#tunWall14)" />
    {/* panel kayu vertikal mengikuti studio sumber */}
    {Array.from({length: 15}, (_, i) => (
      <line key={i} x1={40 + i * 72} y1="0" x2={40 + i * 72} y2="1240"
        stroke="rgba(0,0,0,0.35)" strokeWidth="5" />
    ))}
    <polygon points="0,1240 1080,1240 1080,1920 0,1920" fill="url(#tunFloor14)" />
    {/* garis lantai perspektif menuju gerbang */}
    {[-420, -210, 0, 210, 420].map((dx) => (
      <line key={dx} x1={540 + dx * 0.28} y1="1240" x2={540 + dx * 1.7} y2="1920"
        stroke="rgba(255,214,150,0.14)" strokeWidth="6" />
    ))}
    <rect x="0" y="0" width="1080" height="1920" fill="url(#tunGlow14)" />
    <rect x="0" y="0" width="1080" height="1920" fill="#060403" opacity={dim * 0.55} />
  </svg>
);

/* ------------------------------------------------------------------ */
/* Beat 1 — gerbang playoff                                            */
/* local: panji jatuh 0.64/1.20/2.16, gerbang kontak 4.05, exit akhir */
/* ------------------------------------------------------------------ */
export const PlayoffGate: React.FC<BeatProps> = ({local, total, fps}) => {
  const opacity = fadeIO(local, total, fps);
  const gateStart = Math.round(3.05 * fps);
  const gateContact = Math.round(4.05 * fps);
  const gateP = physicalEnter(local, fps, 'drop', 'metal', gateStart, Math.round(0.95 * fps));
  const gateY = interpolate(gateP, [0, 1], [-1420, 0], clamp);
  const pulse = contactPulse(local, gateContact, 8);
  const dim = interpolate(local, [gateContact, gateContact + fps * 0.9], [0, 1], clamp);
  const falls = [0.64, 1.2, 2.16].map((s) => Math.round(s * fps));
  const hangX = [252, 540, 828];
  const landX = [300, 520, 760];

  return (
    <AbsoluteFill style={{pointerEvents: 'none', zIndex: 23, opacity}}>
      <TunnelShell dim={dim} warm={1 - dim * 0.7} />
      <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0}}>
        <defs>
          <linearGradient id="clothRed14" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#e0342b" />
            <stop offset="60%" stopColor="#b81f1f" />
            <stop offset="100%" stopColor="#7d1216" />
          </linearGradient>
          <linearGradient id="gateMetal14" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#8b939c" />
            <stop offset="45%" stopColor="#d7dde2" />
            <stop offset="100%" stopColor="#5c646c" />
          </linearGradient>
        </defs>

        {/* kusen gerbang di ujung lorong + cahaya arena & siluet penonton */}
        <rect x="150" y="330" width="780" height="920" fill="rgba(10,7,4,0.55)" />
        <ellipse cx="540" cy="760" rx="330" ry="400" fill="#ffca7a"
          opacity={0.20 * (1 - dim * 0.85)} />
        {Array.from({length: 5}, (_, r) =>
          Array.from({length: 11}, (_, c) => (
            <circle key={`${r}-${c}`}
              cx={235 + c * 62 + (r % 2) * 28} cy={880 + r * 66} r="17"
              fill="#120c07" opacity={0.34 - r * 0.04} />
          )))}
        {[-260, -90, 90, 260].map((dx) => (
          <g key={dx} opacity={1 - dim * 0.8}>
            <circle cx={540 + dx} cy="430" r="17" fill="#ffe2a8" />
            <circle cx={540 + dx} cy="430" r="42" fill="#ffca7a" opacity="0.25" />
          </g>
        ))}
        <rect x="150" y="330" width="780" height="920" fill="none" stroke="#6b4c2c" strokeWidth="26" />
        <rect x="150" y="330" width="780" height="920" fill="none" stroke="rgba(255,214,150,0.25)" strokeWidth="4" />

        {/* tali panji melengkung, kendur bertambah tiap panji jatuh */}
        <path
          d={`M90 400 Q540 ${470 + falls.filter((f) => local > f).length * 26} 990 400`}
          fill="none" stroke="#d8c9a8" strokeWidth="7" strokeLinecap="round" />

        {/* jeruji logam turun dari atas kusen */}
        <g transform={`translate(0 ${gateY})`}>
          {Array.from({length: 9}, (_, i) => (
            <g key={i}>
              <rect x={205 + i * 84} y="345" width="34" height="880" rx="14" fill="url(#gateMetal14)" />
              <polygon points={`${205 + i * 84},1225 ${239 + i * 84},1225 ${222 + i * 84},1285`}
                fill="#454c53" />
            </g>
          ))}
          <rect x="175" y="470" width="730" height="44" rx="10" fill="url(#gateMetal14)" />
          <rect x="175" y="900" width="730" height="44" rx="10" fill="url(#gateMetal14)" />
        </g>
        {/* debu kontak di kaki gerbang */}
        {pulse > 0.02 &&
          [-330, -180, -40, 110, 260, 360].map((dx, i) => (
            <circle key={i} cx={540 + dx} cy={1285 - (i % 3) * 16}
              r={26 + (1 - pulse) * 64} fill="#e8d3a8" opacity={pulse * 0.28} />
          ))}

        {/* tiga panji kain */}
        {hangX.map((hx, i) => {
          const fallAt = falls[i];
          const p = physicalEnter(local, fps, 'drop', 'cloth', fallAt, Math.round(0.85 * fps));
          const sway = pendulumSwing(local, fps, Math.max(0, fallAt - Math.round(0.5 * fps)), 5, 1.3, 1.1);
          const pt = arcPath(p, hx, 452, landX[i], 1330, i === 1 ? 60 : i === 0 ? 130 : -130);
          const tipLag = followThrough(local, fps, 'cloth', 2, 3, fallAt)[1];
          const rot = p < 1 ? sway + pt.angle * 0.12 * p : (i - 1) * 16;
          const sq = squashStretch(contactPulse(local, fallAt + Math.round(0.85 * fps), 7), 'cloth');
          const lift = 1 - p;
          return (
            <g key={i}>
              <ellipse cx={pt.x} cy={1420} rx={120 * (1.5 - lift * 0.6)} ry={20}
                fill="rgba(0,0,0,0.5)" opacity={0.25 + p * 0.45} />
              <g transform={`translate(${pt.x} ${pt.y}) rotate(${rot}) scale(${sq.sx} ${sq.sy})`}>
                <path
                  d={`M-105 0 L105 0 L${28 + (tipLag - p) * 60} 250 L-20 205 L-105 250 Z`}
                  fill="url(#clothRed14)" stroke="rgba(60,5,5,0.55)" strokeWidth="5" />
                <path d="M-105 0 L105 0 L60 90 L-60 90 Z" fill="rgba(255,255,255,0.14)" />
                <circle cx="0" cy="78" r="34" fill="none" stroke="#f5d08a" strokeWidth="9" opacity="0.9" />
                <circle cx="0" cy="78" r="12" fill="#f5d08a" opacity="0.9" />
              </g>
            </g>
          );
        })}
      </svg>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
/* Beat 2 — clipboard scouting                                         */
/* local: centang 0.75 & 2.11, pena ragu 3.1-3.9, kertas pergi 3.9+   */
/* ------------------------------------------------------------------ */
const RowIcon: React.FC<{kind: number; x: number; y: number}> = ({kind, x, y}) => (
  <g transform={`translate(${x} ${y})`} stroke="#4a3a26" strokeWidth="11"
    fill="none" strokeLinecap="round" strokeLinejoin="round">
    {kind === 0 && (
      <>
        <path d="M-78 18 Q-88 -42 -30 -46 L30 -46 Q88 -42 78 18 Q72 52 34 40 L16 24 L-16 24 L-34 40 Q-72 52 -78 18Z"
          fill="rgba(74,58,38,0.10)" />
        <path d="M-46 -8 L-46 20 M-60 6 L-32 6" />
        <circle cx="38" cy="-14" r="7" fill="#c93a22" stroke="none" />
        <circle cx="58" cy="6" r="7" fill="#e8a34c" stroke="none" />
      </>
    )}
    {kind === 1 && (
      <>
        <path d="M-34 -58 L0 -6 L34 -58" stroke="#b81f1f" />
        <circle cx="0" cy="26" r="42" fill="rgba(232,163,76,0.35)" />
        <circle cx="0" cy="26" r="27" stroke="#e8a34c" />
        <path d="M0 8 L7 22 L22 24 L11 34 L14 48 L0 40 L-14 48 L-11 34 L-22 24 L-7 22Z"
          fill="#e8a34c" stroke="none" />
      </>
    )}
    {kind === 2 && (
      <>
        <path d="M-44 -52 L44 -52 L38 6 Q34 38 0 42 Q-34 38 -38 6Z"
          fill="rgba(232,163,76,0.30)" />
        <path d="M-44 -38 Q-86 -34 -74 2 Q-64 30 -34 24 M44 -38 Q86 -34 74 2 Q64 30 34 24" />
        <path d="M0 42 L0 62 M-34 78 L34 78 M-22 62 L22 62 L28 78 L-28 78Z" />
      </>
    )}
  </g>
);

export const ScoutingPaper: React.FC<BeatProps> = ({local, total, fps}) => {
  const opacity = fadeIO(local, total, fps);
  const enter = physicalEnter(local, fps, 'slide-friction', 'paper', 0, Math.round(0.7 * fps));
  const exit = physicalExit(local, Math.round(3.9 * fps), 'slide-friction', Math.round(0.55 * fps));
  const slideX = interpolate(enter, [0, 1], [-760, 0], clamp) + exit * 900;
  const slideY = interpolate(enter, [0, 1], [180, 0], clamp) + exit * 260;
  const tilt = -4 + enter * 1.5 + exit * 7;
  const ticks = [0.75, 2.11].map(
    (s) => materialSpring(local, fps, 'ink', Math.round(s * fps)));
  // pena: dari baris 1 ke baris 2 ke baris 3, lalu ragu (getar meluruh)
  const penPts = [
    arcPath(materialSpring(local, fps, 'wood', Math.round(0.55 * fps)), 250, 560, 700, 585, -70),
    arcPath(materialSpring(local, fps, 'wood', Math.round(1.75 * fps)), 700, 585, 700, 845, -90),
    arcPath(materialSpring(local, fps, 'wood', Math.round(2.75 * fps)), 700, 845, 655, 1105, -60),
  ];
  const pen = local < 1.75 * fps ? penPts[0] : local < 2.75 * fps ? penPts[1] : penPts[2];
  const hesitate =
    local > 3.1 * fps && local < 3.9 * fps
      ? Math.sin((local - 3.1 * fps) * 0.9) * 5 * Math.exp(-(local - 3.1 * fps) / (fps * 0.55))
      : 0;
  const buckle = interpolate(local, [3.1 * fps, 3.7 * fps], [0, 1], clamp) * (1 - exit);

  return (
    <AbsoluteFill style={{pointerEvents: 'none', zIndex: 23, opacity}}>
      {/* meja kayu + cahaya lampu kiri-atas seperti studio */}
      <AbsoluteFill style={{
        background:
          'radial-gradient(90% 60% at 22% 12%, rgba(255,205,130,0.5) 0%, rgba(120,80,40,0.25) 42%, rgba(0,0,0,0) 70%), repeating-linear-gradient(93deg, #4c3620 0 118px, #43301d 118px 122px, #543d24 122px 240px)',
      }} />
      <AbsoluteFill style={{
        background: 'radial-gradient(120% 90% at 50% 45%, rgba(0,0,0,0) 55%, rgba(8,5,2,0.55) 100%)',
      }} />
      <div style={{
        position: 'absolute', left: 150, top: 330,
        transform: `translate(${slideX}px ${slideY}px) rotate(${tilt}deg) skewX(${buckle * -1.6}deg)`,
      }}>
        <ContactShadow cx={390} cy={1010} width={720} lift={0.12 + exit * 0.3} />
        {/* papan clipboard */}
        <div style={{
          position: 'absolute', left: -26, top: -26, width: 832, height: 1032,
          borderRadius: 26,
          background: materialGradient('leather', '#6e4a2a'),
          boxShadow: '26px 38px 60px rgba(10,6,2,0.55), inset 0 2px 0 rgba(255,230,190,0.35)',
        }} />
        <PaperSheet width={780} height={980} lift={0.1}>
          <svg width="780" height="980" viewBox="0 0 780 980"
            style={{position: 'absolute', inset: 0}}>
            {[210, 470, 730].map((y, i) => (
              <g key={i}>
                <line x1="70" y1={y + 105} x2="710" y2={y + 105}
                  stroke="rgba(120,96,58,0.4)" strokeWidth="4" strokeLinecap="round" />
                <RowIcon kind={i} x={185} y={y} />
                {/* garis isian kosong, tanpa teks */}
                <line x1="330" y1={y - 28} x2="560" y2={y - 28}
                  stroke="rgba(74,58,38,0.28)" strokeWidth="13" strokeLinecap="round" />
                <line x1="330" y1={y + 22} x2="480" y2={y + 22}
                  stroke="rgba(74,58,38,0.18)" strokeWidth="13" strokeLinecap="round" />
              </g>
            ))}
            {/* baris ketiga kosong dilingkari samar saat pena ragu */}
            <ellipse cx="470" cy="730" rx="235" ry="118" fill="none"
              stroke="#c93a22" strokeWidth="8" strokeLinecap="round"
              strokeDasharray="1150" strokeDashoffset={1150 * (1 - buckle * 0.85)}
              opacity={0.75} transform="rotate(-3 470 730)" />
          </svg>
          {/* centang tinta */}
          <InkStroke d="M585 215 L645 282 L745 150" length={215}
            progress={ticks[0]} viewBox="0 0 780 980" width={17} />
          <InkStroke d="M585 475 L645 542 L745 410" length={215}
            progress={ticks[1]} viewBox="0 0 780 980" width={17} />
        </PaperSheet>
        {/* klip logam clipboard */}
        <div style={{
          position: 'absolute', left: 300, top: -58, width: 180, height: 92,
          borderRadius: 18,
          background: materialGradient('metal', '#9aa3ab'),
          boxShadow: '0 14px 26px rgba(10,6,2,0.45), inset 0 2px 0 rgba(255,255,255,0.7)',
        }}>
          <div style={{
            position: 'absolute', left: 58, top: 16, width: 64, height: 34,
            borderRadius: 17, border: '9px solid #6c757d',
          }} />
        </div>
      </div>
      {/* pensil mengikuti centang, ujung di titik tinta */}
      <svg width="1080" height="1920" viewBox="0 0 1080 1920"
        style={{position: 'absolute', inset: 0, opacity: 1 - exit}}>
        <g transform={`translate(${pen.x + hesitate} ${pen.y}) rotate(38)`}>
          <polygon points="0,0 26,-92 -26,-92" fill="#e8c39a" />
          <polygon points="0,0 9,-34 -9,-34" fill="#2b2b2b" />
          <rect x="-26" y="-330" width="52" height="240" rx="10" fill="#d92323" />
          <rect x="-26" y="-330" width="16" height="240" fill="rgba(255,255,255,0.35)" />
          <rect x="-26" y="-362" width="52" height="34" rx="8" fill="#c9ced4" />
          <rect x="-26" y="-392" width="52" height="32" rx="10" fill="#e8a0a8" />
        </g>
      </svg>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
/* Beat 3 — lorong bercabang                                           */
/* local: jalan 0.5-2.24, berhenti make 2.24, retak break 2.68        */
/* ------------------------------------------------------------------ */
export const TunnelFork: React.FC<BeatProps> = ({local, total, fps}) => {
  const opacity = fadeIO(local, total, fps);
  const walk = physicalEnter(local, fps, 'rise-settle', 'cloth',
    Math.round(0.35 * fps), Math.round(1.9 * fps));
  const stopAt = Math.round(2.24 * fps);
  const sag = materialSpring(local, fps, 'cloth', stopAt);
  const crack = materialSpring(local, fps, 'ink', Math.round(2.68 * fps));
  const gold = materialSpring(local, fps, 'glass', stopAt);
  // pemain berjalan menjauh ke simpang: naik + mengecil (perspektif)
  const px = 540;
  const py = interpolate(walk, [0, 1], [1400, 1105], clamp);
  const pScale = interpolate(walk, [0, 1], [1.62, 1.2], clamp);
  const stride = Math.sin(walk * Math.PI * 7) * (walk > 0 && walk < 1 ? 1 : 0);
  const bob = Math.abs(Math.sin(walk * Math.PI * 7)) * -14 * (walk < 1 ? 1 : 0);
  const shoulder = sag * 26;

  return (
    <AbsoluteFill style={{pointerEvents: 'none', zIndex: 23, opacity}}>
      <TunnelShell dim={0.15} warm={0.8} />
      <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0}}>
        <defs>
          <radialGradient id="goldDoor14" cx="50%" cy="42%" r="65%">
            <stop offset="0%" stopColor="#ffe6ae" />
            <stop offset="60%" stopColor="#e8a34c" />
            <stop offset="100%" stopColor="#8a5a1e" />
          </radialGradient>
          <linearGradient id="darkDoor14" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2a2d33" />
            <stop offset="100%" stopColor="#0c0d10" />
          </linearGradient>
          <linearGradient id="jersey14" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#e0342b" />
            <stop offset="100%" stopColor="#8f1418" />
          </linearGradient>
        </defs>

        {/* dua mulut lorong */}
        <path d="M110 1250 L110 620 Q110 400 300 400 Q490 400 490 620 L490 1250Z"
          fill="url(#goldDoor14)" opacity={0.55 + gold * 0.45} />
        <path d="M590 1250 L590 620 Q590 400 780 400 Q970 400 970 620 L970 1250Z"
          fill="url(#darkDoor14)" />
        <path d="M110 1250 L110 620 Q110 400 300 400 Q490 400 490 620 L490 1250"
          fill="none" stroke="#6b4c2c" strokeWidth="24" />
        <path d="M590 1250 L590 620 Q590 400 780 400 Q970 400 970 620 L970 1250"
          fill="none" stroke="#4a4038" strokeWidth="24" />
        {/* pilar tengah */}
        <rect x="490" y="380" width="100" height="880" fill="#332619" />
        <rect x="490" y="380" width="14" height="880" fill="rgba(255,214,150,0.3)" />

        {/* retakan di lorong gelap saat kata break */}
        <g stroke="#9fb4c4" strokeWidth="7" fill="none" strokeLinecap="round" opacity="0.85">
          <path d="M780 470 L745 590 L800 690 L752 820 L795 950"
            strokeDasharray="560" strokeDashoffset={560 * (1 - crack)} />
          <path d="M752 820 L680 880 M800 690 L875 735"
            strokeDasharray="240" strokeDashoffset={240 * (1 - crack)} />
        </g>
        {/* cahaya emas menyapu lantai kiri */}
        <polygon points="150,1250 460,1250 620,1920 40,1920"
          fill="#ffd98f" opacity={0.10 + gold * 0.16} />

        {/* spotlight menyempit ke pemain, dua lapis lembut */}
        <polygon
          points={`${540 - 340 + sag * 90},140 ${540 + 340 - sag * 90},140 ${px + 260},${py + 380} ${px - 260},${py + 380}`}
          fill="#ffe9bb" opacity={0.07 + sag * 0.05} />
        <polygon
          points={`${540 - 210 + sag * 60},140 ${540 + 210 - sag * 60},140 ${px + 185},${py + 370} ${px - 185},${py + 370}`}
          fill="#ffe9bb" opacity={0.10 + sag * 0.06} />
        {/* anak tangga menuju dua mulut lorong */}
        {[0, 1, 2].map((i) => (
          <g key={i} opacity={0.5 - i * 0.12}>
            <rect x={120 - i * 26} y={1250 + i * 52} width={360 + i * 52} height="26" fill="#5a4230" />
            <rect x={600 - i * 26} y={1250 + i * 52} width={360 + i * 52} height="26" fill="#3d3833" />
          </g>
        ))}

        {/* bayangan kontak pemain */}
        <ellipse cx={px} cy={py + 335 * pScale} rx={175 * pScale} ry={30 * pScale}
          fill="rgba(0,0,0,0.55)" />
        {/* pemain dari belakang, jersey merah tanpa logo */}
        <g transform={`translate(${px} ${py + bob}) scale(${pScale})`}>
          {/* kaki melangkah bergantian, berhenti saat walk selesai */}
          <path d={`M-34 150 L${-52 - stride * 46} 300`} stroke="#1d2126"
            strokeWidth="46" strokeLinecap="round" />
          <path d={`M34 150 L${52 + stride * 46} 300`} stroke="#262b31"
            strokeWidth="46" strokeLinecap="round" />
          <path d={`M${-78 - stride * 46} 308 L${-26 - stride * 46} 308`} stroke="#101215"
            strokeWidth="26" strokeLinecap="round" />
          <path d={`M${26 + stride * 46} 308 L${78 + stride * 46} 308`} stroke="#101215"
            strokeWidth="26" strokeLinecap="round" />
          {/* torso jersey, bahu turun saat berhenti */}
          <path d={`M-92 ${-58 + shoulder} Q0 ${-92 + shoulder} 92 ${-58 + shoulder} L74 168 Q0 192 -74 168Z`}
            fill="url(#jersey14)" />
          <path d={`M-92 ${-58 + shoulder} Q0 ${-92 + shoulder} 92 ${-58 + shoulder} L86 10 Q0 -22 -86 10Z`}
            fill="rgba(255,255,255,0.16)" />
          {/* lengan berayun berlawanan kaki, lalu menggantung */}
          <path d={`M-88 ${-40 + shoulder} L${-138 + stride * 34} ${96 + sag * 30}`}
            stroke="#b81f1f" strokeWidth="42" strokeLinecap="round" />
          <path d={`M88 ${-40 + shoulder} L${138 - stride * 34} ${96 + sag * 30}`}
            stroke="#a51b1b" strokeWidth="42" strokeLinecap="round" />
          <circle cx={-142 + stride * 34} cy={112 + sag * 30} r="24" fill="#e0aa7e" />
          <circle cx={142 - stride * 34} cy={112 + sag * 30} r="24" fill="#e0aa7e" />
          {/* kepala menunduk sedikit saat sag */}
          <g transform={`translate(0 ${sag * 16})`}>
            <circle cx="0" cy="-138" r="56" fill="#e0aa7e" />
            <path d="M-56 -146 Q-50 -204 0 -206 Q50 -204 56 -146 Q30 -172 0 -170 Q-30 -172 -56 -146Z"
              fill="#191919" />
          </g>
        </g>
      </svg>
    </AbsoluteFill>
  );
};
