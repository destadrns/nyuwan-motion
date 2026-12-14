import React from 'react';
import { Easing, interpolate, spring } from 'remotion';
import { FONTS } from '../themes';
import type { OverlayBeat } from '../types';
import { MOTION_CURVES } from './MotionPhysics';
import { SceneTransition } from './SceneTransition';

const FPS = 30;

/**
 * 1. SATIRICAL EARTH VS SQUARE BED (`anim-earth-bed`)
 * Free-floating kinetic stage (zero boxy cards): spinning globe & wobbling disc fly apart
 * as an elastic 3D-shaded bed + pillows bounce into center with comic burst rays & angled stamp.
 */
export const AnimEarthBed: React.FC<{ beat: OverlayBeat; local: number; total: number }> = ({ beat, local, total }) => {
  const intro = spring({ frame: local, fps: FPS, config: { damping: 14, stiffness: 120 } });
  const punchFrame = Math.round(total * 0.34);
  const punch = spring({ frame: Math.max(0, local - punchFrame), fps: FPS, config: { damping: 10, stiffness: 150, mass: 0.9 } });
  const stamp = spring({ frame: Math.max(0, local - punchFrame - 10), fps: FPS, config: { damping: 11, stiffness: 180 } });

  const globeSpin = (local * 1.6) % 360;
  const floatA = Math.sin(local * 0.11) * 10;
  const floatB = Math.cos(local * 0.1) * 10;
  const bedBounce = Math.sin(local * 0.14) * 6;
  const splitX = punch * 145;

  return (
    <SceneTransition styleType={beat.transition ?? 'color-sweep'} local={local} total={total} ribbonA="#1E3A8A" ribbonB="#E11D48" bg="#F4F7FB">
      {/* Open editorial sky-paper canvas with soft organic blobs (no borders) */}
      <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(circle at 50% 44%, #FFFFFF 0%, #E9EFF7 100%)' }} />

      <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }}>
        {/* Soft organic ambient shape */}
        <circle cx={540} cy={950} r={340 + Math.sin(local * 0.08) * 16} fill="#DBEAFE" opacity={0.45} />
        <circle cx={540} cy={950} r={240 * punch} fill="#FFE4E6" opacity={0.55 * punch} />

        {/* Comic kinetic speed rays radiating behind bed punchline */}
        {punch > 0.05 &&
          Array.from({ length: 12 }).map((_, i) => {
            const ang = (i * 30 + local * 0.4) * (Math.PI / 180);
            const r1 = 235 + (i % 2) * 20;
            const r2 = r1 + 95 * punch;
            return (
              <line
                key={i}
                x1={540 + Math.cos(ang) * r1}
                y1={960 + Math.sin(ang) * r1}
                x2={540 + Math.cos(ang) * r2}
                y2={960 + Math.sin(ang) * r2}
                stroke="#E11D48"
                strokeOpacity={0.35 * punch}
                strokeWidth={i % 2 === 0 ? 5 : 3}
                strokeLinecap="round"
              />
            );
          })}

        {/* Floating Spinning Globe (left -> drifts aside on punch) */}
        <g
          opacity={intro * (1 - punch * 0.35)}
          transform={`translate(${(320 - splitX).toFixed(1)}, ${(640 + floatA).toFixed(1)}) scale(${(0.85 + intro * 0.15 - punch * 0.22).toFixed(3)})`}
        >
          <ellipse cx={0} cy={102} rx={68} ry={14} fill="#1E3A8A" opacity={0.12} />
          <circle cx={0} cy={0} r={78} fill="#3B82F6" />
          <path d="M -42 -28 Q -12 -44, 18 -18 Q 36 0, 12 28 Q -18 42, -45 14 Z" fill="#10B981" opacity={0.85} transform={`translate(${Math.sin(globeSpin * 0.04) * 14}, 0)`} />
          <circle cx={0} cy={0} r={78} fill="none" stroke="#1E3A8A" strokeWidth={5} />
          <ellipse cx={0} cy={0} rx={36} ry={78} fill="none" stroke="#FFFFFF" strokeOpacity={0.45} strokeWidth={2.5} />
          <line x1={-78} y1={0} x2={78} y2={0} stroke="#FFFFFF" strokeOpacity={0.45} strokeWidth={2.5} />
          <text x={0} y={138} textAnchor="middle" fill="#1E3A8A" fontFamily={FONTS.mono} fontSize={24} fontWeight={800}>BULAT</text>
        </g>

        {/* Floating Wobbling Flat Disc (right -> drifts aside on punch) */}
        <g
          opacity={intro * (1 - punch * 0.35)}
          transform={`translate(${(760 + splitX).toFixed(1)}, ${(640 + floatB).toFixed(1)}) rotate(${(Math.sin(local * 0.12) * 5).toFixed(1)}) scale(${(0.85 + intro * 0.15 - punch * 0.22).toFixed(3)})`}
        >
          <ellipse cx={0} cy={92} rx={86} ry={14} fill="#334155" opacity={0.12} />
          <ellipse cx={0} cy={14} rx={96} ry={30} fill="#64748B" />
          <ellipse cx={0} cy={0} rx={96} ry={30} fill="#93C5FD" stroke="#1E3A8A" strokeWidth={4.5} />
          <ellipse cx={-12} cy={-4} rx={36} ry={12} fill="#34D399" opacity={0.9} />
          <text x={0} y={138} textAnchor="middle" fill="#475569" fontFamily={FONTS.mono} fontSize={24} fontWeight={800}>DATAR</text>
        </g>

        {/* Hero Free-Floating Isometric Bed & Pillows (zero card cage!) */}
        <g
          opacity={punch}
          transform={`translate(540, ${(980 + bedBounce).toFixed(1)}) scale(${(0.4 + punch * 0.65).toFixed(3)}) rotate(${((1 - punch) * -8).toFixed(1)})`}
        >
          {/* Soft floor shadow */}
          <ellipse cx={0} cy={175} rx={245} ry={40} fill="#0F172A" opacity={0.14} />
          {/* Wooden bed frame base */}
          <path d="M -220 55 L 220 55 L 245 145 L -245 145 Z" fill="#92400E" />
          <rect x={-230} y={132} width={28} height={36} rx={6} fill="#78350F" />
          <rect x={202} y={132} width={28} height={36} rx={6} fill="#78350F" />
          {/* Tall curved headboard */}
          <rect x={-205} y={-135} width={410} height={125} rx={26} fill="#1E3A8A" />
          <rect x={-185} y={-115} width={370} height={85} rx={18} fill="#2563EB" opacity={0.45} />
          {/* Fluffy tilted pillows */}
          <rect x={-172} y={-76} width={156} height={74} rx={24} fill="#FFFFFF" stroke="#CBD5E1" strokeWidth={4} transform="rotate(-3 -94 -39)" />
          <rect x={16} y={-76} width={156} height={74} rx={24} fill="#FFFFFF" stroke="#CBD5E1" strokeWidth={4} transform="rotate(3 94 -39)" />
          {/* Plush mattress + crimson duvet */}
          <path d="M -215 -14 L 215 -14 L 242 92 L -242 92 Z" fill="#FFF1F2" stroke="#E11D48" strokeWidth={5} strokeLinejoin="round" />
          <path d="M -226 32 Q 0 14, 226 32 L 246 122 Q 0 138, -246 122 Z" fill="#E11D48" />
          <text x={0} y={96} textAnchor="middle" fill="#FFFFFF" fontFamily={FONTS.display} fontSize={44} letterSpacing="0.03em">
            RANJANG = KOTAK!
          </text>
        </g>
      </svg>

      {/* Top asymmetric editorial headline (no rigid template) */}
      <div style={{ position: 'absolute', top: 265, left: 88, right: 88, textAlign: 'center', opacity: intro, transform: `translateY(${((1 - intro) * 24).toFixed(1)}px)` }}>
        <div style={{ fontFamily: FONTS.mono, fontSize: 21, fontWeight: 800, letterSpacing: '0.22em', color: '#1E3A8A' }}>
          {beat.tag ?? 'LOGIKA AYAT "FIRASY"'}
        </div>
        <div style={{ fontFamily: FONTS.display, fontSize: 64, lineHeight: 0.96, color: '#0F172A', marginTop: 10 }}>
          {beat.title ?? 'DATAR ATAU BULAT?'}
        </div>
      </div>

      {/* Tilted editorial stamp payoff (organic angle, not stiff centered pill) */}
      <div
        style={{
          position: 'absolute',
          bottom: 540,
          left: 88,
          right: 88,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          opacity: stamp,
          transform: `scale(${(1.25 - stamp * 0.25).toFixed(3)}) rotate(-2.5deg)`,
        }}
      >
        <div style={{ fontFamily: FONTS.display, fontSize: 48, color: '#E11D48', border: '5px solid #E11D48', padding: '6px 32px', borderRadius: 16, background: 'rgba(255,255,255,0.88)' }}>
          {beat.highlightPhrase ?? 'ITU BARU COCOKLOGI!'}
        </div>
        {beat.subtitle && (
          <div style={{ fontFamily: FONTS.sans, fontSize: 26, fontWeight: 700, color: '#334155', marginTop: 14, transform: 'rotate(2.5deg)' }}>
            {beat.subtitle}
          </div>
        )}
      </div>
    </SceneTransition>
  );
};

/**
 * 2. DYSTOPIA BOOKS: 1984 VS BRAVE NEW WORLD (`anim-dystopia-books`)
 * Full-bleed diagonal split world (ZERO white bordered cards):
 * Left terracotta tint: censor stamp slamming flying books.
 * Right sage-parchment tint: swaying tower of unread books + drifting Zzz.
 */
export const AnimDystopiaBooks: React.FC<{ beat: OverlayBeat; local: number; total: number }> = ({ beat, local, total }) => {
  const leftP = spring({ frame: Math.max(0, local - 6), fps: FPS, config: { damping: 13, stiffness: 130 } });
  const rightP = spring({ frame: Math.max(0, local - 22), fps: FPS, config: { damping: 13, stiffness: 130 } });
  const stampP = spring({ frame: Math.max(0, local - 18), fps: FPS, config: { damping: 9, stiffness: 190 } });
  const footP = spring({ frame: Math.max(0, local - 38), fps: FPS, config: { damping: 14, stiffness: 120 } });

  const sway = Math.sin(local * 0.09) * 4;
  const zDrift = (local * 1.4) % 55;

  return (
    <SceneTransition styleType={beat.transition ?? 'color-sweep'} local={local} total={total} ribbonA="#C2410C" ribbonB="#0F766E" bg="#FAF6EE">
      {/* Full-bleed diagonal organic two-tone editorial backdrop */}
      <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }}>
        <rect x={0} y={0} width={1080} height={1920} fill="#FAF5EC" />
        <path d="M 560 0 L 1080 0 L 1080 1920 L 500 1920 Z" fill="#EDF4F1" />
        <line x1={560} y1={430} x2={505} y2={1410} stroke="#18181B" strokeOpacity={0.1} strokeWidth={3} strokeDasharray="10 10" />

        {/* LEFT ILLUSTRATION: 1984 Flying Censored Books + Slammed Red X */}
        <g opacity={leftP} transform={`translate(285, ${(920 + Math.sin(local * 0.1) * 8).toFixed(1)})`}>
          <ellipse cx={0} cy={145} rx={130} ry={22} fill="#C2410C" opacity={0.12} />
          {/* Tilted flying hardcover books */}
          <g transform={`rotate(${(-14 + Math.sin(local * 0.08) * 3).toFixed(1)})`}>
            <rect x={-95} y={-90} width={135} height={170} rx={12} fill="#FED7AA" stroke="#C2410C" strokeWidth={5} />
            <line x1={-68} y1={-90} x2={-68} y2={80} stroke="#C2410C" strokeWidth={4} />
            <line x1={-46} y1={-35} x2={16} y2={-35} stroke="#C2410C" strokeOpacity={0.45} strokeWidth={5} strokeLinecap="round" />
            <line x1={-46} y1={-10} x2={4} y2={-10} stroke="#C2410C" strokeOpacity={0.45} strokeWidth={5} strokeLinecap="round" />
          </g>
          <g transform={`translate(48, 22) rotate(${(12 - Math.sin(local * 0.08) * 3).toFixed(1)})`}>
            <rect x={-55} y={-75} width={120} height={152} rx={12} fill="#FECACA" stroke="#B91C1C" strokeWidth={5} />
            <line x1={-32} y1={-75} x2={-32} y2={77} stroke="#B91C1C" strokeWidth={4} />
          </g>
          {/* Slammed circular CENSORED stamp */}
          <g opacity={stampP} transform={`scale(${(1.5 - stampP * 0.5).toFixed(3)}) rotate(-12)`}>
            <circle cx={0} cy={0} r={92} fill="rgba(255,255,255,0.86)" stroke="#DC2626" strokeWidth={8} strokeDasharray="16 6" />
            <line x1={-44} y1={-44} x2={44} y2={44} stroke="#DC2626" strokeWidth={12} strokeLinecap="round" />
            <line x1={44} y1={-44} x2={-44} y2={44} stroke="#DC2626" strokeWidth={12} strokeLinecap="round" />
          </g>
        </g>

        {/* RIGHT ILLUSTRATION: Brave New World Swaying Tower of Untouched Books + Zzz */}
        <g opacity={rightP} transform={`translate(795, 935)`}>
          <ellipse cx={0} cy={135} rx={145} ry={22} fill="#0F766E" opacity={0.12} />
          {/* 4 playfully tilted stacked books */}
          <rect x={-110} y={76} width={220} height={42} rx={10} fill="#99F6E4" stroke="#0F766E" strokeWidth={4.5} />
          <rect x={-96} y={30} width={198} height={42} rx={10} fill="#FDE68A" stroke="#B45309" strokeWidth={4.5} transform={`rotate(${(sway * 0.4).toFixed(1)} 0 51)`} />
          <rect x={-104} y={-16} width={206} height={42} rx={10} fill="#CCFBF1" stroke="#0F766E" strokeWidth={4.5} transform={`rotate(${(-sway * 0.6).toFixed(1)} 0 5)`} />
          <rect x={-86} y={-62} width={174} height={42} rx={10} fill="#FED7AA" stroke="#C2410C" strokeWidth={4.5} transform={`rotate(${(sway * 0.9).toFixed(1)} 0 -41)`} />
          {/* Floating Zzz dust */}
          <text x={36} y={-92 - zDrift * 0.6} fill="#0F766E" opacity={1 - zDrift / 55} fontFamily={FONTS.mono} fontSize={26} fontWeight={800}>Z</text>
          <text x={68} y={-124 - zDrift * 0.8} fill="#0F766E" opacity={0.85 - zDrift / 65} fontFamily={FONTS.mono} fontSize={34} fontWeight={800}>Z</text>
          <text x={12} y={-148 - zDrift} fill="#64748B" opacity={0.7 - zDrift / 75} fontFamily={FONTS.mono} fontSize={22} fontWeight={800}>z</text>
        </g>
      </svg>

      {/* Top headline */}
      <div style={{ position: 'absolute', top: 255, left: 72, right: 72, textAlign: 'center', opacity: leftP }}>
        <div style={{ fontFamily: FONTS.mono, fontSize: 20, fontWeight: 800, letterSpacing: '0.22em', color: '#C2410C' }}>
          {beat.tag ?? '2 DISTOPIA LITERASI'}
        </div>
        <div style={{ fontFamily: FONTS.display, fontSize: 58, lineHeight: 0.98, color: '#18181B', marginTop: 10 }}>
          {beat.title ?? '1984 VS BRAVE NEW WORLD'}
        </div>
      </div>

      {/* Left & Right free-floating editorial labels (no boxes!) */}
      <div style={{ position: 'absolute', top: 530, left: 56, width: 450, textAlign: 'center', opacity: leftP }}>
        <div style={{ fontFamily: FONTS.mono, fontSize: 19, fontWeight: 800, color: '#C2410C', letterSpacing: '0.16em' }}>GEORGE ORWELL</div>
        <div style={{ fontFamily: FONTS.display, fontSize: 72, color: '#18181B', lineHeight: 0.95, marginTop: 4 }}>1984</div>
      </div>
      <div style={{ position: 'absolute', top: 1125, left: 56, width: 450, textAlign: 'center', opacity: leftP }}>
        <div style={{ fontFamily: FONTS.display, fontSize: 36, color: '#C2410C' }}>DILARANG BACA</div>
        <div style={{ fontFamily: FONTS.sans, fontSize: 22, fontWeight: 600, color: '#52525B', marginTop: 6 }}>Buku ditarik & pembaca ditangkap</div>
      </div>

      <div style={{ position: 'absolute', top: 530, right: 56, width: 450, textAlign: 'center', opacity: rightP }}>
        <div style={{ fontFamily: FONTS.mono, fontSize: 19, fontWeight: 800, color: '#0F766E', letterSpacing: '0.16em' }}>ALDOUS HUXLEY</div>
        <div style={{ fontFamily: FONTS.display, fontSize: 44, color: '#18181B', lineHeight: 1.0, marginTop: 12 }}>BRAVE NEW WORLD</div>
      </div>
      <div style={{ position: 'absolute', top: 1125, right: 56, width: 450, textAlign: 'center', opacity: rightP }}>
        <div style={{ fontFamily: FONTS.display, fontSize: 36, color: '#0F766E' }}>MALAS BACA</div>
        <div style={{ fontFamily: FONTS.sans, fontSize: 22, fontWeight: 600, color: '#52525B', marginTop: 6 }}>Buku melimpah, tak ada yang baca</div>
      </div>

      {/* Bottom payoff */}
      <div style={{ position: 'absolute', bottom: 540, left: 88, right: 88, textAlign: 'center', opacity: footP, transform: `translateY(${((1 - footP) * 20).toFixed(1)}px)` }}>
        <div style={{ fontFamily: FONTS.display, fontSize: 46, color: '#18181B', textDecoration: 'underline', textDecorationColor: '#C2410C', textDecorationThickness: '6px', textUnderlineOffset: '10px' }}>
          {beat.highlightPhrase ?? 'TERJADI SEMUA HARI INI!'}
        </div>
        {beat.subtitle && <div style={{ fontFamily: FONTS.sans, fontSize: 25, fontWeight: 600, color: '#52525B', marginTop: 16 }}>{beat.subtitle}</div>}
      </div>
    </SceneTransition>
  );
};

/**
 * 3. IQRA -> +12 YEARS -> SALAT FLOWING RIBBON (`anim-iqra-timeline`)
 * Borderless sweeping S-curve timeline drawn live with opening book rays & golden crescent arch.
 */
export const AnimIqraTimeline: React.FC<{ beat: OverlayBeat; local: number; total: number }> = ({ beat, local, total }) => {
  const s1 = spring({ frame: Math.max(0, local - 6), fps: FPS, config: { damping: 13, stiffness: 130 } });
  const curveP = interpolate(local, [18, 52], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic) });
  const s2 = spring({ frame: Math.max(0, local - 46), fps: FPS, config: { damping: 13, stiffness: 130 } });
  const rayPulse = 0.7 + Math.sin(local * 0.14) * 0.3;

  return (
    <SceneTransition styleType={beat.transition ?? 'iris-portal'} local={local} total={total} ribbonA="#0F766E" ribbonB="#C2410C" bg="#FAF5EC">
      <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(circle at 30% 34%, #FFFFFF 0%, #EDE5D6 100%)' }} />

      <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }}>
        {/* Flowing S-curve path connecting Tahun 0 -> +12 Tahun */}
        <path
          d="M 275 695 C 275 880, 805 835, 805 1065"
          fill="none"
          stroke="#C2410C"
          strokeWidth={7}
          strokeLinecap="round"
          strokeDasharray="900"
          strokeDashoffset={(900 * (1 - curveP)).toFixed(1)}
        />

        {/* Animated glowing +12 TAHUN badge riding center of S-curve */}
        <g opacity={curveP} transform={`translate(540, 880) scale(${(0.75 + curveP * 0.25).toFixed(3)})`}>
          <circle cx={0} cy={0} r={76} fill="#FEF3C7" stroke="#D97706" strokeWidth={5} />
          <text x={0} y={-4} textAnchor="middle" fill="#B45309" fontFamily={FONTS.display} fontSize={40}>+12</text>
          <text x={0} y={28} textAnchor="middle" fill="#92400E" fontFamily={FONTS.mono} fontSize={18} fontWeight={800}>TAHUN</text>
        </g>

        {/* NODE 1 (Top-Left): Animated Opening Book with Radiating Light Rays */}
        <g opacity={s1} transform={`translate(275, ${(655 + Math.sin(local * 0.1) * 6).toFixed(1)}) scale(${(0.7 + s1 * 0.3).toFixed(3)})`}>
          <circle cx={0} cy={0} r={126} fill="#0F766E" opacity={0.1 * rayPulse} />
          {/* Sunburst light rays from open pages */}
          {[-45, -18, 18, 45].map((ang, i) => {
            const rad = ((ang - 90) * Math.PI) / 180;
            return (
              <line
                key={i}
                x1={Math.cos(rad) * 76}
                y1={Math.sin(rad) * 76 - 10}
                x2={Math.cos(rad) * (108 + rayPulse * 14)}
                y2={Math.sin(rad) * (108 + rayPulse * 14) - 10}
                stroke="#0F766E"
                strokeWidth={5}
                strokeLinecap="round"
              />
            );
          })}
          {/* Open book curved pages */}
          <path d="M 0 38 Q -58 14, -95 28 L -95 -46 Q -55 -60, 0 -32 Z" fill="#FFFFFF" stroke="#0F766E" strokeWidth={5.5} strokeLinejoin="round" />
          <path d="M 0 38 Q 58 14, 95 28 L 95 -46 Q 55 -60, 0 -32 Z" fill="#CCFBF1" stroke="#0F766E" strokeWidth={5.5} strokeLinejoin="round" />
        </g>

        {/* NODE 2 (Bottom-Right): Elegant Arch + Crescent for Salat */}
        <g opacity={s2} transform={`translate(805, ${(1130 + Math.cos(local * 0.1) * 6).toFixed(1)}) scale(${(0.7 + s2 * 0.3).toFixed(3)})`}>
          <circle cx={0} cy={0} r={116} fill="#C2410C" opacity={0.1} />
          <path d="M -68 70 L -68 -12 Q 0 -98, 68 -12 L 68 70 Z" fill="#FFF7ED" stroke="#C2410C" strokeWidth={5.5} strokeLinejoin="round" />
          <path d="M 12 -32 A 28 28 0 1 0 12 24 A 22 22 0 1 1 12 -32 Z" fill="#C2410C" />
        </g>
      </svg>

      {/* Top headline */}
      <div style={{ position: 'absolute', top: 255, left: 88, right: 88, textAlign: 'center', opacity: s1 }}>
        <div style={{ fontFamily: FONTS.mono, fontSize: 20, fontWeight: 800, letterSpacing: '0.22em', color: '#0F766E' }}>
          {beat.tag ?? 'URUTAN WAHYU PERTAMA'}
        </div>
        <div style={{ fontFamily: FONTS.display, fontSize: 60, lineHeight: 0.98, color: '#18181B', marginTop: 10 }}>
          {beat.title ?? 'CIRI PERTAMA MUSLIM'}
        </div>
      </div>

      {/* Asymmetric free-floating text callouts next to nodes */}
      <div style={{ position: 'absolute', top: 575, left: 430, right: 80, opacity: s1, transform: `translateX(${((1 - s1) * 24).toFixed(1)}px)` }}>
        <div style={{ fontFamily: FONTS.mono, fontSize: 20, fontWeight: 800, color: '#0F766E', letterSpacing: '0.14em' }}>TAHUN KE-0 · WAHYU #1</div>
        <div style={{ fontFamily: FONTS.display, fontSize: 54, color: '#18181B', lineHeight: 1.0, marginTop: 4 }}>IQRA! (BACA)</div>
        <div style={{ fontFamily: FONTS.sans, fontSize: 24, fontWeight: 600, color: '#52525B', marginTop: 6 }}>Perintah pertama = literasi & ilmu</div>
      </div>

      <div style={{ position: 'absolute', top: 1055, left: 88, right: 420, textAlign: 'right', opacity: s2, transform: `translateX(${((1 - s2) * -24).toFixed(1)}px)` }}>
        <div style={{ fontFamily: FONTS.mono, fontSize: 20, fontWeight: 800, color: '#C2410C', letterSpacing: '0.14em' }}>TAHUN KE-12 · ISRA MI&apos;RAJ</div>
        <div style={{ fontFamily: FONTS.display, fontSize: 52, color: '#18181B', lineHeight: 1.0, marginTop: 4 }}>PERINTAH SALAT</div>
        <div style={{ fontFamily: FONTS.sans, fontSize: 24, fontWeight: 600, color: '#52525B', marginTop: 6 }}>Turun setelah umat diajak membaca</div>
      </div>

      <div style={{ position: 'absolute', bottom: 540, left: 88, right: 88, textAlign: 'center', opacity: s2 }}>
        <div style={{ fontFamily: FONTS.display, fontSize: 44, color: '#0F766E' }}>
          {beat.highlightPhrase ?? 'FIRST & FOREMOST: BACA!'}
        </div>
        {beat.subtitle && <div style={{ fontFamily: FONTS.sans, fontSize: 25, fontWeight: 600, color: '#52525B', marginTop: 10 }}>{beat.subtitle}</div>}
      </div>
    </SceneTransition>
  );
};

/**
 * 4. SCIENCE CAKE LAB (`anim-cake-lab`) — SAINS = HOW
 * Open borderless stage: rich curved multi-layer cake with swaying strawberry,
 * animated orbiting magnifying glass & curved hand-drawn leader lines (zero cage box!).
 */
export const AnimCakeLab: React.FC<{ beat: OverlayBeat; local: number; total: number }> = ({ beat, local, total }) => {
  const cakeIn = spring({ frame: Math.max(0, local - 4), fps: FPS, config: { damping: 12, stiffness: 130 } });
  const lineP = interpolate(local, [16, 44], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: MOTION_CURVES.expoOut });
  const orbitAng = local * 0.09;
  const lensX = 540 + Math.cos(orbitAng) * 145;
  const lensY = 930 + Math.sin(orbitAng) * 75;
  const bob = Math.sin(local * 0.1) * 7;

  return (
    <SceneTransition styleType={beat.transition ?? 'color-sweep'} local={local} total={total} ribbonA="#0D9488" ribbonB="#38BDF8" bg="#F3FAF8">
      <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(circle at 50% 48%, #FFFFFF 0%, #E2F1EE 100%)' }} />

      <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }}>
        {/* Soft organic teal halo */}
        <circle cx={540} cy={950} r={280} fill="#0D9488" opacity={0.07} />

        {/* Free-floating curved layered cake */}
        <g opacity={cakeIn} transform={`translate(540, ${(980 + bob).toFixed(1)}) scale(${(0.72 + cakeIn * 0.28).toFixed(3)})`}>
          <ellipse cx={0} cy={130} rx={215} ry={34} fill="#0F766E" opacity={0.14} />
          {/* Ceramic cake stand plate */}
          <ellipse cx={0} cy={104} rx={210} ry={32} fill="#FFFFFF" stroke="#0D9488" strokeWidth={4.5} />
          {/* Bottom golden sponge */}
          <rect x={-165} y={14} width={330} height={88} rx={22} fill="#FDE68A" stroke="#B45309" strokeWidth={4.5} />
          {/* Cream middle layer */}
          <rect x={-165} y={-58} width={330} height={78} rx={22} fill="#FECDD3" stroke="#BE123C" strokeWidth={4.5} />
          {/* Curved icing drips */}
          <path d="M -165 -44 Q -120 4, -82 -44 T 0 -44 T 82 -44 T 165 -44 L 165 -68 Q 165 -86, 145 -86 L -145 -86 Q -165 -86, -165 -68 Z" fill="#FFFFFF" stroke="#0D9488" strokeWidth={4} />
          {/* Glossy strawberry + green leaf */}
          <path d="M -18 -118 Q 0 -138, 18 -118" fill="none" stroke="#0D9488" strokeWidth={7} strokeLinecap="round" />
          <circle cx={0} cy={-102} r={28} fill="#E11D48" />
          <circle cx={-8} cy={-110} r={7} fill="#FFFFFF" opacity={0.55} />
        </g>

        {/* Curved organic pointer leader lines (no boxes!) */}
        <g opacity={lineP}>
          <path d="M 390 885 Q 290 820, 210 780" fill="none" stroke="#0D9488" strokeWidth={3.5} strokeDasharray="300" strokeDashoffset={(300 * (1 - lineP)).toFixed(1)} />
          <circle cx={210} cy={780} r={7} fill="#0D9488" />
          <text x={200} y={745} textAnchor="middle" fill="#0F766E" fontFamily={FONTS.mono} fontSize={23} fontWeight={800}>KOMPOSISI</text>

          <path d="M 690 885 Q 790 820, 870 780" fill="none" stroke="#0D9488" strokeWidth={3.5} strokeDasharray="300" strokeDashoffset={(300 * (1 - lineP)).toFixed(1)} />
          <circle cx={870} cy={780} r={7} fill="#0D9488" />
          <text x={875} y={745} textAnchor="middle" fill="#0F766E" fontFamily={FONTS.mono} fontSize={23} fontWeight={800}>SUHU &amp; RESEP</text>

          <path d="M 540 1125 Q 540 1180, 540 1215" fill="none" stroke="#0D9488" strokeWidth={3.5} strokeDasharray="150" strokeDashoffset={(150 * (1 - lineP)).toFixed(1)} />
          <text x={540} y={1255} textAnchor="middle" fill="#0F766E" fontFamily={FONTS.mono} fontSize={24} fontWeight={800}>CARA MEMBUATNYA ✓</text>
        </g>

        {/* Orbiting Animated Magnifying Glass */}
        <g opacity={cakeIn} transform={`translate(${lensX.toFixed(1)}, ${lensY.toFixed(1)}) rotate(-28)`}>
          <line x1={52} y1={52} x2={112} y2={112} stroke="#0F172A" strokeWidth={16} strokeLinecap="round" />
          <circle cx={0} cy={0} r={72} fill="rgba(56,189,248,0.18)" stroke="#0D9488" strokeWidth={10} />
          <path d="M -38 -24 A 46 46 0 0 1 12 -44" fill="none" stroke="#FFFFFF" strokeWidth={6} strokeLinecap="round" opacity={0.85} />
        </g>
      </svg>

      <div style={{ position: 'absolute', top: 260, left: 88, right: 88, textAlign: 'center', opacity: cakeIn }}>
        <div style={{ fontFamily: FONTS.mono, fontSize: 20, fontWeight: 800, letterSpacing: '0.22em', color: '#0D9488' }}>
          {beat.tag ?? 'ANALOGI KUE DI LABORATORIUM'}
        </div>
        <div style={{ fontFamily: FONTS.display, fontSize: 60, lineHeight: 0.98, color: '#0F172A', marginTop: 10 }}>
          {beat.title ?? 'SAINS MENJAWAB "HOW"'}
        </div>
      </div>

      <div style={{ position: 'absolute', bottom: 540, left: 88, right: 88, textAlign: 'center', opacity: lineP }}>
        <div style={{ fontFamily: FONTS.display, fontSize: 48, color: '#0D9488' }}>
          {beat.highlightPhrase ?? 'ITULAH SAINS = HOW'}
        </div>
        {beat.subtitle && <div style={{ fontFamily: FONTS.sans, fontSize: 25, fontWeight: 600, color: '#475569', marginTop: 10 }}>{beat.subtitle}</div>}
      </div>
    </SceneTransition>
  );
};

/**
 * 5. RELIGION CAKE GIFT (`anim-cake-why`) — AGAMA = WHY
 * Matching Clean Mint-Ivory stage: animated bouncing gift lid popping open to release
 * warm floating golden hearts & radial sunbeams (zero cage box!).
 */
export const AnimCakeWhy: React.FC<{ beat: OverlayBeat; local: number; total: number }> = ({ beat, local, total }) => {
  const boxIn = spring({ frame: Math.max(0, local - 4), fps: FPS, config: { damping: 11, stiffness: 130 } });
  const openP = spring({ frame: Math.max(0, local - 18), fps: FPS, config: { damping: 10, stiffness: 140 } });
  const lidFloat = Math.sin(local * 0.14) * 6;
  const beamRot = local * 0.35;

  return (
    <SceneTransition styleType={beat.transition ?? 'iris-portal'} local={local} total={total} ribbonA="#D97706" ribbonB="#0D9488" bg="#F3FAF8">
      <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(circle at 50% 48%, #FFFDF7 0%, #E2F1EE 100%)' }} />

      <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }}>
        {/* Rotating warm golden sunbeams behind gift */}
        <g opacity={openP * 0.4} transform={`translate(540, 920) rotate(${beamRot.toFixed(1)})`}>
          {Array.from({ length: 10 }).map((_, i) => {
            const ang = (i * 36 * Math.PI) / 180;
            return (
              <line
                key={i}
                x1={Math.cos(ang) * 165}
                y1={Math.sin(ang) * 165}
                x2={Math.cos(ang) * 335}
                y2={Math.sin(ang) * 335}
                stroke="#F59E0B"
                strokeWidth={7}
                strokeLinecap="round"
              />
            );
          })}
        </g>

        {/* Floating golden hearts & sparkles escaping open gift */}
        {openP > 0.05 &&
          [
            { dx: -95, dy: -165, s: 1.0, phase: 0 },
            { dx: 0, dy: -225, s: 1.25, phase: 1.2 },
            { dx: 102, dy: -155, s: 0.9, phase: 2.3 },
          ].map((h, i) => {
            const floatY = Math.sin(local * 0.12 + h.phase) * 14;
            return (
              <g
                key={i}
                opacity={openP}
                transform={`translate(${540 + h.dx * openP}, ${(910 + h.dy * openP + floatY).toFixed(1)}) scale(${(h.s * openP).toFixed(2)})`}
              >
                <path
                  d="M 0 18 C -26 -2, -32 -28, -14 -34 C -4 -37, 0 -26, 0 -22 C 0 -26, 4 -37, 14 -34 C 32 -28, 26 -2, 0 18 Z"
                  fill={i === 1 ? '#E11D48' : '#F59E0B'}
                />
              </g>
            );
          })}

        {/* Free-floating animated gift box */}
        <g opacity={boxIn} transform={`translate(540, 985) scale(${(0.7 + boxIn * 0.3).toFixed(3)})`}>
          <ellipse cx={0} cy={138} rx={195} ry={30} fill="#B45309" opacity={0.14} />
          {/* Box body */}
          <rect x={-165} y={-40} width={330} height={168} rx={24} fill="#FEF3C7" stroke="#D97706" strokeWidth={6} />
          <rect x={-26} y={-40} width={52} height={168} fill="#D97706" />
          {/* Popping & hovering lid + ribbon bow */}
          <g transform={`translate(0, ${(-44 - openP * 54 + lidFloat).toFixed(1)}) rotate(${(-openP * 9).toFixed(1)})`}>
            <rect x={-184} y={-32} width={368} height={58} rx={16} fill="#FDE68A" stroke="#D97706" strokeWidth={6} />
            <rect x={-28} y={-32} width={56} height={58} fill="#D97706" />
            <ellipse cx={-48} cy={-56} rx={52} ry={26} fill="none" stroke="#D97706" strokeWidth={10} transform="rotate(-18 -48 -56)" />
            <ellipse cx={48} cy={-56} rx={52} ry={26} fill="none" stroke="#D97706" strokeWidth={10} transform="rotate(18 48 -56)" />
          </g>
        </g>

        {/* Handwritten-style curved question callout */}
        <text x={540} y={1225} textAnchor="middle" fill="#B45309" opacity={openP} fontFamily={FONTS.serif} fontStyle="italic" fontSize={40} fontWeight={700}>
          &ldquo;Kenapa kue ini diberikan?&rdquo;
        </text>
      </svg>

      <div style={{ position: 'absolute', top: 260, left: 88, right: 88, textAlign: 'center', opacity: boxIn }}>
        <div style={{ fontFamily: FONTS.mono, fontSize: 20, fontWeight: 800, letterSpacing: '0.22em', color: '#D97706' }}>
          {beat.tag ?? 'BATAS LABORATORIUM'}
        </div>
        <div style={{ fontFamily: FONTS.display, fontSize: 60, lineHeight: 0.98, color: '#0F172A', marginTop: 10 }}>
          {beat.title ?? 'AGAMA MENJAWAB "WHY"'}
        </div>
      </div>

      <div style={{ position: 'absolute', bottom: 540, left: 88, right: 88, textAlign: 'center', opacity: openP }}>
        <div style={{ fontFamily: FONTS.display, fontSize: 48, color: '#D97706' }}>
          {beat.highlightPhrase ?? 'ITULAH AGAMA = WHY'}
        </div>
        {beat.subtitle && <div style={{ fontFamily: FONTS.sans, fontSize: 25, fontWeight: 600, color: '#475569', marginTop: 10 }}>{beat.subtitle}</div>}
      </div>
    </SceneTransition>
  );
};

/**
 * 6. GOBEKLI TEPE DESERT VISTA (`anim-gobekli-pillar`)
 * Full-bleed atmospheric sandstone vista: rising golden sun, drifting dust motes,
 * parallax rolling Anatolian hills, sculpted T-pillars emerging organically.
 */
export const AnimGobekliPillar: React.FC<{ beat: OverlayBeat; local: number; total: number }> = ({ beat, local, total }) => {
  const rise = spring({ frame: Math.max(0, local - 6), fps: FPS, config: { damping: 16, stiffness: 85 } });
  const badge = spring({ frame: Math.max(0, local - 26), fps: FPS, config: { damping: 14, stiffness: 120 } });
  const drift = local * 0.6;

  return (
    <SceneTransition styleType={beat.transition ?? 'color-sweep'} local={local} total={total} ribbonA="#B45309" ribbonB="#1E293B" bg="#F7EFE0">
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #FBF4E6 0%, #EFE1C6 58%, #DCC59F 100%)' }} />

      <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }}>
        {/* Rising desert sun */}
        <circle cx={540} cy={835 - rise * 45} r={215} fill="#F59E0B" opacity={0.16} />
        <circle cx={540} cy={835 - rise * 45} r={125} fill="#D97706" opacity={0.28} />

        {/* Soft drifting clouds */}
        <ellipse cx={220 + drift} cy={620} rx={115} ry={22} fill="#FFFFFF" opacity={0.48} />
        <ellipse cx={830 - drift * 0.7} cy={670} rx={140} ry={24} fill="#FFFFFF" opacity={0.42} />

        {/* Distant Anatolian dunes */}
        <path d="M 0 1095 Q 290 990, 580 1075 T 1080 1045 L 1080 1400 L 0 1400 Z" fill="#D5BE9A" />

        {/* Side T-pillars emerging with stagger */}
        <g opacity={rise * 0.82} transform={`translate(0, ${((1 - rise) * 110).toFixed(1)})`}>
          <rect x={210} y={840} width={150} height={60} rx={10} fill="#E4D4B7" stroke="#92400E" strokeWidth={4} />
          <rect x={252} y={900} width={66} height={240} rx={6} fill="#DAC7A5" stroke="#92400E" strokeWidth={4} />
          <rect x={720} y={840} width={150} height={60} rx={10} fill="#E4D4B7" stroke="#92400E" strokeWidth={4} />
          <rect x={762} y={900} width={66} height={240} rx={6} fill="#DAC7A5" stroke="#92400E" strokeWidth={4} />
        </g>

        {/* Hero Center Megalith T-Pillar */}
        <g opacity={rise} transform={`translate(0, ${((1 - rise) * 170).toFixed(1)})`}>
          <rect x={380} y={660} width={320} height={102} rx={14} fill="#F4EAD7" stroke="#B45309" strokeWidth={6} />
          <rect x={470} y={762} width={140} height={395} rx={8} fill="#EADBC0" stroke="#B45309" strokeWidth={6} />
          <line x1={422} y1={712} x2={658} y2={712} stroke="#B45309" strokeOpacity={0.4} strokeWidth={4} strokeDasharray="18 12" />
          <path d="M 510 855 L 540 825 L 570 855 L 540 935 Z" fill="none" stroke="#92400E" strokeOpacity={0.55} strokeWidth={4.5} />
          <circle cx={540} cy={875} r={14} fill="#B45309" opacity={0.45} />
        </g>

        {/* Foreground warm dune covering base */}
        <path d="M 0 1165 Q 540 1095, 1080 1175 L 1080 1920 L 0 1920 Z" fill="#C4A87E" />

        {/* Floating warm desert dust motes */}
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <circle
            key={i}
            cx={(160 + i * 165 + local * (1.2 + (i % 3) * 0.5)) % 1080}
            cy={740 + (i % 3) * 120 + Math.sin(local * 0.1 + i) * 16}
            r={4 + (i % 2) * 3}
            fill="#FFFBEB"
            opacity={0.65}
          />
        ))}

        {/* Clean engraved horizon age text (no black rectangle box) */}
        <text x={540} y={1255} textAnchor="middle" fill="#451A03" opacity={badge} fontFamily={FONTS.mono} fontSize={28} fontWeight={800} letterSpacing="0.16em">
          ± 11.000 TAHUN LALU
        </text>
      </svg>

      <div style={{ position: 'absolute', top: 260, left: 88, right: 88, textAlign: 'center', opacity: rise }}>
        <div style={{ fontFamily: FONTS.mono, fontSize: 20, fontWeight: 800, letterSpacing: '0.22em', color: '#B45309' }}>
          {beat.tag ?? 'SITUS ARKEOLOGI TURKI'}
        </div>
        <div style={{ fontFamily: FONTS.display, fontSize: 64, lineHeight: 0.98, color: '#1E293B', marginTop: 10 }}>
          {beat.title ?? 'GÖBEKLI TEPE'}
        </div>
      </div>

      <div style={{ position: 'absolute', bottom: 540, left: 88, right: 88, textAlign: 'center', opacity: badge }}>
        <div style={{ fontFamily: FONTS.display, fontSize: 48, color: '#1E293B' }}>
          {beat.highlightPhrase ?? 'THE FIRST TEMPLE'}
        </div>
        {beat.subtitle && <div style={{ fontFamily: FONTS.sans, fontSize: 25, fontWeight: 700, color: '#451A03', marginTop: 10 }}>{beat.subtitle}</div>}
      </div>
    </SceneTransition>
  );
};

/**
 * 7. ARCHAEOLOGY STRATUM TIMELINE (`anim-archaeology-timeline`)
 * Organic excavation depth-line shooting downward with animated counter (-3.400 -> -9.000 SM)
 * & pulsing archaeological sonar rings (zero boxy progress cards!).
 */
export const AnimArchaeologyTimeline: React.FC<{ beat: OverlayBeat; local: number; total: number }> = ({ beat, local, total }) => {
  const dropP = interpolate(local, [10, 52], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic) });
  const liveYear = Math.round(interpolate(dropP, [0, 1], [3400, 9000]));
  const endPop = spring({ frame: Math.max(0, local - 46), fps: FPS, config: { damping: 12, stiffness: 130 } });
  const sonar = (local * 2.5) % 80;

  const yTop = 620;
  const yBot = 1140;
  const curY = interpolate(dropP, [0, 1], [yTop, yBot]);

  return (
    <SceneTransition styleType={beat.transition ?? 'iris-portal'} local={local} total={total} ribbonA="#B45309" ribbonB="#D97706" bg="#F7EFE0">
      {/* Layered geological stratum waves (no boxes!) */}
      <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }}>
        <rect x={0} y={0} width={1080} height={1920} fill="#FAF4E8" />
        <path d="M 0 760 Q 320 720, 640 770 T 1080 745 L 1080 1920 L 0 1920 Z" fill="#F2E6D0" />
        <path d="M 0 980 Q 360 940, 720 995 T 1080 965 L 1080 1920 L 0 1920 Z" fill="#E7D4B5" />
        <path d="M 0 1190 Q 340 1155, 680 1205 T 1080 1180 L 1080 1920 L 0 1920 Z" fill="#D9BF96" />

        {/* Vertical excavation axis line */}
        <line x1={270} y1={yTop} x2={270} y2={yBot} stroke="#B45309" strokeOpacity={0.22} strokeWidth={6} strokeDasharray="10 12" />
        <line x1={270} y1={yTop} x2={270} y2={curY} stroke="#B45309" strokeWidth={8} strokeLinecap="round" />

        {/* Top Node: Mesopotamia -3.400 SM */}
        <circle cx={270} cy={yTop} r={18} fill="#64748B" stroke="#FFFFFF" strokeWidth={5} />
        <text x={335} y={yTop - 8} fill="#64748B" fontFamily={FONTS.mono} fontSize={24} fontWeight={800}>-3.400 SM</text>
        <text x={335} y={yTop + 34} fill="#334155" fontFamily={FONTS.display} fontSize={44}>MESOPOTAMIA</text>
        <text x={335} y={yTop + 68} fill="#64748B" fontFamily={FONTS.sans} fontSize={22} fontWeight={600}>Buku sejarah lama</text>

        {/* Live traveling marker + huge tabular year counter */}
        <circle cx={270} cy={curY} r={16 + sonar * 0.6} fill="none" stroke="#B45309" strokeOpacity={Math.max(0, 0.55 - sonar / 140)} strokeWidth={3.5} />
        <circle cx={270} cy={curY} r={22} fill="#B45309" stroke="#FFFFFF" strokeWidth={6} />

        {/* Live depth counter in right open stratum */}
        <text x={335} y={915} fill="#B45309" fontFamily={FONTS.display} fontSize={92} opacity={0.22}>
          -{liveYear.toLocaleString('id-ID')} SM
        </text>

        {/* Bottom Discovery Node: Göbekli Tepe -9.000 SM */}
        <g opacity={endPop} transform={`translate(0, ${((1 - endPop) * 20).toFixed(1)})`}>
          <text x={335} y={yBot - 12} fill="#B45309" fontFamily={FONTS.mono} fontSize={26} fontWeight={800}>-9.000 SM · PENEMUAN BARU</text>
          <text x={335} y={yBot + 36} fill="#1E293B" fontFamily={FONTS.display} fontSize={52}>GÖBEKLI TEPE</text>
          <text x={335} y={yBot + 72} fill="#451A03" fontFamily={FONTS.sans} fontSize={23} fontWeight={700}>5.600 tahun lebih tua!</text>
        </g>
      </svg>

      <div style={{ position: 'absolute', top: 260, left: 88, right: 88, textAlign: 'center' }}>
        <div style={{ fontFamily: FONTS.mono, fontSize: 20, fontWeight: 800, letterSpacing: '0.22em', color: '#B45309' }}>
          {beat.tag ?? 'GARIS WAKTU PERADABAN'}
        </div>
        <div style={{ fontFamily: FONTS.display, fontSize: 58, lineHeight: 0.98, color: '#1E293B', marginTop: 10 }}>
          {beat.title ?? 'TULIS ULANG SEJARAH?'}
        </div>
      </div>

      <div style={{ position: 'absolute', bottom: 540, left: 88, right: 88, textAlign: 'center', opacity: endPop }}>
        <div style={{ fontFamily: FONTS.display, fontSize: 48, color: '#B45309' }}>
          {beat.highlightPhrase ?? '5.600 TAHUN LEBIH TUA!'}
        </div>
        {beat.subtitle && <div style={{ fontFamily: FONTS.sans, fontSize: 25, fontWeight: 700, color: '#451A03', marginTop: 10 }}>{beat.subtitle}</div>}
      </div>
    </SceneTransition>
  );
};
