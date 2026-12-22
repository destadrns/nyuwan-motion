import React from 'react';
import {AbsoluteFill, Easing, Img, interpolate, staticFile} from 'remotion';
import type {OverlayBeat} from '../types';

/**
 * Beat fisik khusus cerita clip 07, digambar sebagai adegan di bawah caption
 * (wajah hidup tetap bebas). Bukan template teks: pembuka memerankan
 * jalan -> mobil berhenti -> turun -> konfrontasi; penutup berupa filmstrip
 * momen absurd yang dicoret lalu tetap dicentang "harus foto".
 * Pacing tenang sesuai kritik Boss: build terbaca, jeda, hold, exit lembut.
 */

const ease = Easing.bezier(0.22, 1, 0.36, 1);
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

const Person: React.FC<{
  x: number;
  y: number;
  shirt: string;
  flip?: boolean;
  step?: number;
  opacity?: number;
  scale?: number;
}> = ({x, y, shirt, flip = false, step = 0, opacity = 1, scale = 1}) => (
  <g transform={`translate(${x} ${y}) scale(${(flip ? -1 : 1) * scale} ${scale})`} opacity={opacity}>
    <circle cx="0" cy="-118" r="27" fill="#F2C49B" />
    <path d="M-27 -124 Q0 -158 28 -124 Q18 -142 0 -141 Q-19 -142 -27 -124" fill="#191919" />
    <path d="M-30 -88 Q0 -102 30 -88 L24 -8 L-24 -8 Z" fill={shirt} />
    <path d="M-24 -78 L-58 -34" stroke={shirt} strokeWidth="17" strokeLinecap="round" />
    <path d="M24 -78 L58 -44" stroke={shirt} strokeWidth="17" strokeLinecap="round" />
    <path
      d={`M-13 -8 L${-24 - step * 18} 62 M13 -8 L${22 + step * 14} 62`}
      stroke="#20242B"
      strokeWidth="18"
      strokeLinecap="round"
    />
    <path d={`M${-34 - step * 18} 66 L${-8 - step * 18} 66 M${12 + step * 14} 66 L${40 + step * 14} 66`} stroke="#111" strokeWidth="10" strokeLinecap="round" />
  </g>
);

export const RoadReenactment: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
  fps: number;
}> = ({beat, local, total, fps}) => {
  const cue = Math.round((beat.cueSec ?? 2.84) * fps); // kata "turun"
  const fadeIn = interpolate(local, [0, fps * 0.9], [0, 1], {...clamp, easing: ease});
  const fadeOut = interpolate(local, [total - fps * 1.0, total], [1, 0], {...clamp, easing: ease});
  const opacity = fadeIn * fadeOut;

  // Mobil masuk perlahan dari kiri dan berhenti sebelum kata "turun".
  const carX = interpolate(local, [0, cue - fps * 0.25], [-620, 34], {...clamp, easing: ease});
  const wheelTurn = interpolate(local, [0, cue - fps * 0.25], [0, 540], {...clamp, easing: ease});
  const brakeDip = interpolate(local, [cue - fps * 0.35, cue, cue + fps * 0.45], [0, 5, 0], clamp);
  // Pintu membuka setelah cue, tokoh keluar dan berjalan menghadapi lawan.
  const door = interpolate(local, [cue, cue + fps * 1.05], [0, 1], {...clamp, easing: ease});
  const exitWalk = interpolate(local, [cue + fps * 0.55, cue + fps * 2.15], [0, 1], {...clamp, easing: ease});
  const heroX = 552 + exitWalk * 218;
  const heroStep = Math.sin(exitWalk * Math.PI * 3) * (exitWalk > 0 && exitWalk < 1 ? 1 : 0);
  const rivalIn = interpolate(local, [fps * 1.15, fps * 2.15], [0, 1], {...clamp, easing: ease});
  const anger = interpolate(local, [cue + fps * 2.05, cue + fps * 2.75], [0, 1], {...clamp, easing: ease});
  const laneShift = interpolate(local, [0, cue - fps * 0.25], [0, -260], {...clamp, easing: ease});

  return (
    <AbsoluteFill style={{pointerEvents: 'none', zIndex: 23, opacity}}>
      <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0}}>
        <defs>
          <linearGradient id="roadFade07" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#101318" stopOpacity="0" />
            <stop offset="22%" stopColor="#101318" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#0B0D10" stopOpacity="0.94" />
          </linearGradient>
        </defs>
        <rect x="0" y="1392" width="1080" height="356" fill="url(#roadFade07)" />
        {/* permukaan jalan + marka yang melambat bersama mobil */}
        <path d="M0 1668 L1080 1648 L1080 1748 L0 1748 Z" fill="#22262D" />
        <g stroke="#F5D08A" strokeWidth="10" strokeLinecap="round" opacity="0.9">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <line key={i} x1={-80 + i * 230 + laneShift} y1="1704" x2={42 + i * 230 + laneShift} y2="1701" />
          ))}
        </g>
        <line x1="0" y1="1662" x2="1080" y2="1642" stroke="rgba(255,255,255,0.5)" strokeWidth="5" />

        {/* lawan bicara menunggu di kanan jalan */}
        <Person x={948} y={1608} shirt="#167A72" flip opacity={rivalIn} scale={1.3} />

        {/* mobil merah tampak samping */}
        <g transform={`translate(${carX} ${1472 + brakeDip}) scale(1.24)`}>
          <ellipse cx="250" cy="158" rx="255" ry="24" fill="rgba(0,0,0,0.42)" />
          <path d="M18 118 Q28 72 96 62 L150 18 Q168 4 205 4 L330 4 Q368 4 402 38 L452 72 Q492 84 494 112 L490 136 Q488 150 468 150 L430 150 A58 58 0 0 0 316 150 L190 150 A58 58 0 0 0 76 150 L38 150 Q14 148 18 118Z" fill="#C62828" />
          <path d="M166 58 L202 22 L262 22 L262 58 Z M278 22 L326 22 Q352 22 380 52 L386 58 L278 58 Z" fill="#BFE3F2" opacity="0.95" />
          <path d="M262 16 L262 146 M150 62 L402 62" stroke="rgba(90,10,10,0.45)" strokeWidth="5" />
          {/* pintu yang membuka ke arah penonton (skew + geser) */}
          <g transform={`translate(${262 + door * 34} 58) skewY(${door * -7}) scale(${1 - door * 0.22} 1)`}>
            <path d="M0 0 L118 0 L132 88 L6 88 Z" fill="#A91F1F" stroke="rgba(255,255,255,0.35)" strokeWidth="4" />
            <rect x="78" y="24" width="30" height="9" rx="4" fill="#F3D9C8" />
          </g>
          <circle cx="472" cy="104" r="13" fill="#FFE9A8" />
          {[133, 373].map((cx) => (
            <g key={cx} transform={`translate(${cx} 150) rotate(${wheelTurn})`}>
              <circle r="43" fill="#111318" />
              <circle r="24" fill="#D7DBE0" />
              <path d="M-22 0 L22 0 M0 -22 L0 22 M-16 -16 L16 16 M16 -16 L-16 16" stroke="#59616B" strokeWidth="7" />
            </g>
          ))}
        </g>

        {/* tokoh turun dari mobil lalu menghadapi lawan */}
        <Person x={heroX} y={1608} shirt="#D92323" step={heroStep} scale={1.3} opacity={interpolate(local, [cue + fps * 0.35, cue + fps * 0.95], [0, 1], clamp)} />

        {/* tanda marah muncul perlahan di antara keduanya, tanpa teks */}
        <g opacity={anger} stroke="#FF3B30" strokeWidth="11" strokeLinecap="round">
          <path d="M838 1428 L866 1464 M866 1428 L838 1464" />
          <path d="M888 1408 L912 1440 M912 1408 L888 1440" opacity="0.75" />
        </g>
      </svg>
    </AbsoluteFill>
  );
};

export const AbsurdFilmstrip: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
  fps: number;
}> = ({beat, local, total, fps}) => {
  const cue = Math.round((beat.cueSec ?? 1.78) * fps); // kata "sewajarnya"
  const rise = interpolate(local, [0, fps * 1.15], [150, 0], {...clamp, easing: ease});
  const opacity = interpolate(local, [0, fps * 0.8], [0, 1], {...clamp, easing: ease});
  const frame2 = interpolate(local, [fps * 0.55, fps * 1.45], [0, 1], {...clamp, easing: ease});
  const slash = interpolate(local, [cue, cue + fps * 0.95], [0, 1], {...clamp, easing: ease});
  const frame3 = interpolate(local, [cue + fps * 0.85, cue + fps * 1.65], [0, 1], {...clamp, easing: ease});
  // "harus foto" di 43,18 = start 39,80 + 3,38
  const checkAt = Math.round(3.38 * fps);
  const check = interpolate(local, [checkAt, checkAt + fps * 0.65], [0, 1], {...clamp, easing: ease});
  const settle = interpolate(local, [total - fps * 0.45, total], [1, 0.96], clamp);

  const frameBox = (x: number, shown: number, children: React.ReactNode) => (
    <g opacity={shown} transform={`translate(0 ${(1 - shown) * 26})`}>
      <rect x={x} y="1470" width="272" height="196" rx="8" fill="#F7F1E3" />
      {children}
    </g>
  );

  return (
    <AbsoluteFill style={{pointerEvents: 'none', zIndex: 23, opacity: opacity * settle}}>
      <svg
        width="1080"
        height="1920"
        viewBox="0 0 1080 1920"
        style={{position: 'absolute', inset: 0, transform: `translateY(${rise}px) rotate(-1.2deg)`, transformOrigin: '540px 1570px'}}
      >
        {/* strip film */}
        <rect x="54" y="1438" width="972" height="262" rx="18" fill="#111318" opacity="0.96" />
        {Array.from({length: 12}).map((_, i) => (
          <g key={i} fill="#F7F1E3" opacity="0.9">
            <rect x={82 + i * 80} y="1452" width="34" height="18" rx="4" />
            <rect x={82 + i * 80} y="1668" width="34" height="18" rx="4" />
          </g>
        ))}

        {/* frame 1: jalan + mobil */}
        {frameBox(
          82,
          1,
          <>
            <rect x="96" y="1484" width="244" height="168" fill="#26313D" />
            <path d="M96 1608 L340 1592 L340 1652 L96 1652Z" fill="#171B20" />
            <path d="M112 1628 L168 1625 M205 1623 L262 1620 M292 1618 L330 1616" stroke="#F5D08A" strokeWidth="7" strokeLinecap="round" />
            <path d="M132 1592 Q140 1564 176 1558 L198 1538 L262 1538 L292 1560 Q318 1568 316 1592 L310 1602 L292 1602 A24 24 0 0 0 244 1602 L196 1602 A24 24 0 0 0 148 1602 L136 1602Z" fill="#C62828" />
            <circle cx="172" cy="1602" r="17" fill="#111" />
            <circle cx="268" cy="1602" r="17" fill="#111" />
          </>,
        )}

        {/* frame 2: wajah marah (foto beku yang sama dengan punchline tengah) */}
        {frameBox(
          404,
          frame2,
          <>
            <clipPath id="filmFace07">
              <rect x="418" y="1484" width="244" height="168" />
            </clipPath>
            {beat.propSrc ? (
              <image
                href={staticFile(beat.propSrc)}
                x="418"
                y="1484"
                width="244"
                height="168"
                preserveAspectRatio="xMidYMid slice"
                clipPath="url(#filmFace07)"
              />
            ) : null}
            <path
              d="M424 1646 L656 1490"
              stroke="#D92323"
              strokeWidth="15"
              strokeLinecap="round"
              strokeDasharray="300"
              strokeDashoffset={300 * (1 - slash)}
            />
          </>,
        )}

        {/* frame 3: pose foto paksa + centang */}
        {frameBox(
          726,
          frame3,
          <>
            <rect x="740" y="1484" width="244" height="168" fill="#334155" />
            <circle cx="812" cy="1548" r="30" fill="#F2C49B" />
            <path d="M776 1652 Q782 1584 812 1578 Q844 1584 850 1652Z" fill="#D92323" />
            <circle cx="918" cy="1548" r="30" fill="#E8B58C" />
            <path d="M882 1652 Q888 1584 918 1578 Q950 1584 956 1652Z" fill="#167A72" />
            <path d="M842 1604 L888 1604" stroke="#F2C49B" strokeWidth="13" strokeLinecap="round" />
            <g transform="translate(864 1518)">
              <rect x="-34" y="-20" width="68" height="42" rx="8" fill="#111318" />
              <circle r="14" fill="#BFE3F2" stroke="#F7F1E3" strokeWidth="5" />
              <rect x="-12" y="-30" width="24" height="12" rx="3" fill="#111318" />
            </g>
          </>,
        )}

        {/* centang besar digambar saat "harus foto" */}
        <path
          d="M806 1588 L874 1658 L992 1496"
          fill="none"
          stroke="#22C55E"
          strokeWidth="24"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="300"
          strokeDashoffset={300 * (1 - check)}
          style={{filter: 'drop-shadow(0 5px 10px rgba(0,0,0,0.55))'}}
        />
      </svg>
      {/* Img tersembunyi memastikan aset ikut ter-preload Remotion */}
      {beat.propSrc ? <Img src={staticFile(beat.propSrc)} style={{display: 'none'}} /> : null}
    </AbsoluteFill>
  );
};
