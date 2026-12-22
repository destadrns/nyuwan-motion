import React from 'react';
import { AbsoluteFill, Easing, Img, interpolate, spring, staticFile } from 'remotion';
import type { OverlayBeat } from '../types';
import { FONTS } from '../themes';
import { SceneTransition } from './SceneTransition';
import { MOTION_CURVES, staggeredReveal } from './MotionPhysics';

/**
 * Bespoke Topic-Adaptive Motion Worlds (Nyuwanlex).
 * Vertically balanced around the center of the 9:16 mobile frame (y ≈ 500..1400),
 * with rich topic-literal illustrations rather than generic boxes or recycled route arcs.
 */

// 1. COSMIC DESCENT (Manusia = Ekstraterestrial: glowing human figure descending from Heaven -> Earth)
export const AnimCosmicDescent: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
  fps: number;
}> = ({ beat, local, total, fps }) => {
  const headIn = staggeredReveal(local, 0, 0, 14);
  const footIn = staggeredReveal(local, 2, 10, 16);
  const descent = interpolate(local, [8, Math.round(total * 0.62)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: MOTION_CURVES.expoOut,
  });
  const orbitDeg = (local / Math.max(1, fps)) * 22;
  const pulse = 0.5 + 0.5 * Math.sin((local / Math.max(1, fps)) * 6.5);
  const figY = interpolate(descent, [0, 1], [620, 965]);
  const bgUrl = beat.bgSrc ? (beat.bgSrc.startsWith('http') ? beat.bgSrc : staticFile(beat.bgSrc)) : undefined;

  return (
    <SceneTransition styleType={beat.transition ?? 'iris-portal'} local={local} total={total} ribbonA="#38BDF8" ribbonB="#F59E0B" bg="#050811">
      {bgUrl && (
        <Img
          src={bgUrl}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            opacity: 0.52,
            transform: `scale(${(1.06 + descent * 0.08).toFixed(4)})`,
            filter: 'contrast(1.12) saturate(1.18)',
          }}
        />
      )}
      <AbsoluteFill style={{ background: 'radial-gradient(circle at 50% 52%, rgba(8,18,38,0.16) 0%, rgba(5,8,17,0.88) 78%)' }} />

      {/* Centered Header */}
      <div style={{ position: 'absolute', top: 315, left: 88, right: 110, textAlign: 'center', opacity: headIn }}>
        <div style={{ fontFamily: FONTS.mono, fontSize: 22, fontWeight: 800, letterSpacing: '0.24em', color: '#38BDF8' }}>
          {beat.tag ?? 'EKSTRATERESTRIAL · ORIGIN SCAN'}
        </div>
        <div style={{ fontFamily: FONTS.display, fontSize: 68, fontWeight: 800, color: '#FFFFFF', marginTop: 10, textTransform: 'uppercase', textShadow: '0 8px 30px rgba(0,0,0,0.88)' }}>
          {beat.title ?? 'MANUSIA ITU ALIEN!'}
        </div>
      </div>

      {/* Centerpiece: Celestial Beam + Descending Human Silhouette into Earth Orbital Reticle */}
      <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
        <defs>
          <linearGradient id="skyBeam" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.65" />
            <stop offset="65%" stopColor="#38BDF8" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#F59E0B" stopOpacity="0.0" />
          </linearGradient>
          <radialGradient id="humanGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#E0F2FE" stopOpacity="0.95" />
            <stop offset="45%" stopColor="#38BDF8" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Celestial entry beam */}
        <polygon points="480,540 600,540 660,1040 420,1040" fill="url(#skyBeam)" opacity={0.45 + pulse * 0.2} />

        {/* Orbital radar rings */}
        <g transform={`translate(540, 995) rotate(${orbitDeg.toFixed(1)})`}>
          <circle r="295" fill="none" stroke="rgba(56,189,248,0.34)" strokeWidth="2.5" strokeDasharray="16 14" />
          <circle r="215" fill="none" stroke="rgba(245,158,11,0.42)" strokeWidth="2.5" strokeDasharray="8 16" />
        </g>

        {/* Origin label */}
        <circle cx="540" cy="545" r="9" fill="#38BDF8" />
        <text x="540" y="520" textAnchor="middle" fill="#BAE6FD" fontFamily={FONTS.mono} fontSize="22" fontWeight="800" letterSpacing="3">
          ORIGIN: LANGIT
        </text>

        {/* Glowing Human Silhouette descending */}
        <g transform={`translate(540, ${figY.toFixed(1)})`}>
          <circle r={72 + pulse * 14} fill="url(#humanGlow)" />
          {/* Head */}
          <circle cx="0" cy="-46" r="18" fill="#FFFFFF" />
          {/* Torso & outstretched descending arms/legs */}
          <path
            d="M -22 -22 Q 0 -28 22 -22 L 42 4 Q 36 12 28 8 L 16 -8 L 16 26 L 26 66 Q 18 70 12 64 L 0 34 L -12 64 Q -18 70 -26 66 L -16 26 L -16 -8 L -28 8 Q -36 12 -42 4 Z"
            fill="#FFFFFF"
            stroke="#38BDF8"
            strokeWidth="2.5"
          />
        </g>

        {/* Earth target reticle */}
        <circle cx="540" cy="995" r={64 + pulse * 12} fill="none" stroke="#F59E0B" strokeWidth="3.5" opacity={0.45 + descent * 0.5} />
        <text x="540" y="1140" textAnchor="middle" fill="#FDE68A" fontFamily={FONTS.mono} fontSize="25" fontWeight="900" letterSpacing="3">
          TARGET: BUMI (NON-NATIVE)
        </text>
      </svg>

      {/* Centered Footer */}
      <div style={{ position: 'absolute', bottom: 420, left: 88, right: 110, textAlign: 'center', opacity: footIn }}>
        {beat.highlightPhrase && (
          <div style={{ display: 'inline-block', padding: '14px 32px', borderRadius: 999, background: 'rgba(56,189,248,0.18)', border: '2.5px solid #38BDF8', fontFamily: FONTS.display, fontSize: 36, fontWeight: 800, color: '#FFFFFF', letterSpacing: '0.03em' }}>
            {beat.highlightPhrase}
          </div>
        )}
        {beat.subtitle && (
          <div style={{ fontFamily: FONTS.sans, fontSize: 28, color: 'rgba(255,255,255,0.86)', marginTop: 18 }}>
            {beat.subtitle}
          </div>
        )}
      </div>
    </SceneTransition>
  );
};

// 2. BLINK DUEL (Ornate Golden Throne teleporting during a single 0.3s eye blink — QS. An-Naml)
export const AnimBlinkDuel: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
  fps: number;
}> = ({ beat, local, total, fps }) => {
  const headIn = staggeredReveal(local, 0, 0, 12);
  const blinkClose = interpolate(local, [Math.round(total * 0.26), Math.round(total * 0.36), Math.round(total * 0.46)], [1, 0.04, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const teleported = local >= Math.round(total * 0.36);
  const snapPop = spring({ frame: Math.max(0, local - Math.round(total * 0.36)), fps, config: { damping: 11, stiffness: 210 } });
  const ifritPct = interpolate(local, [6, Math.round(total * 0.85)], [0, 34], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const humanPct = teleported ? 100 : interpolate(local, [6, Math.round(total * 0.36)], [0, 100], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.in(Easing.exp) });
  const lidRx = 165;
  const lidRy = 86 * blinkClose;

  // Ornate royal throne SVG path group
  const renderThrone = (fill: string, stroke: string, dashed?: boolean) => (
    <g>
      {/* Royal arched backrest */}
      <path d="M -64 10 L -64 -58 Q 0 -108 64 -58 L 64 10 Z" fill={fill} stroke={stroke} strokeWidth="5" strokeDasharray={dashed ? '10 8' : undefined} />
      {/* Crown finial */}
      <path d="M -26 -80 L -14 -106 L 0 -90 L 14 -106 L 26 -80" fill="none" stroke={stroke} strokeWidth="5.5" strokeLinejoin="round" />
      {/* Seat & carved armrests */}
      <rect x="-82" y="-12" width="164" height="30" rx="8" fill={fill} stroke={stroke} strokeWidth="5" strokeDasharray={dashed ? '10 8' : undefined} />
      {/* Base legs */}
      <rect x="-68" y="18" width="22" height="26" rx="4" fill={stroke} />
      <rect x="46" y="18" width="22" height="26" rx="4" fill={stroke} />
    </g>
  );

  return (
    <SceneTransition styleType={beat.transition ?? 'shutter-split'} local={local} total={total} ribbonA="#D97706" ribbonB="#059669" bg="#FAF6EE">
      <AbsoluteFill style={{ background: 'radial-gradient(circle at 50% 45%, #FFFDF8 0%, #EFE3CC 100%)' }} />

      {/* Centered Header */}
      <div style={{ position: 'absolute', top: 310, left: 88, right: 110, textAlign: 'center', opacity: headIn }}>
        <div style={{ fontFamily: FONTS.mono, fontSize: 22, fontWeight: 800, letterSpacing: '0.22em', color: '#B45309' }}>
          {beat.tag ?? 'DUEL KECEPATAN · QS. AN-NAML'}
        </div>
        <div style={{ fontFamily: FONTS.display, fontSize: 64, fontWeight: 800, color: '#1C1917', marginTop: 8, textTransform: 'uppercase' }}>
          {beat.title ?? '1 KEDIPAN MATA!'}
        </div>
      </div>

      {/* Centerpiece: Eye Blink + Ornate Royal Throne Teleportation */}
      <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
        {/* Golden Eye centered at y=785 */}
        <g transform="translate(540, 785)">
          {/* Radial shock rays when teleport snaps */}
          {teleported && (
            <g opacity={(1 - Math.min(1, (local - total * 0.36) / 28)) * 0.65}>
              {[-40, -20, 0, 20, 40].map((ang) => (
                <line key={ang} x1="0" y1="-115" x2="0" y2="-165" stroke="#059669" strokeWidth="5" strokeLinecap="round" transform={`rotate(${ang})`} />
              ))}
            </g>
          )}
          <path
            d={`M ${-lidRx} 0 Q 0 ${-lidRy * 1.9} ${lidRx} 0 Q 0 ${lidRy * 1.9} ${-lidRx} 0 Z`}
            fill="#FFFFFF"
            stroke="#1C1917"
            strokeWidth="8.5"
          />
          {blinkClose > 0.16 && (
            <>
              <circle r={48 * Math.min(1, blinkClose * 1.3)} fill="#D97706" />
              <circle r={22 * Math.min(1, blinkClose * 1.3)} fill="#1C1917" />
              <circle cx="-13" cy="-14" r="8" fill="#FFFFFF" />
            </>
          )}
          <text y="138" textAnchor="middle" fill={teleported ? '#059669' : '#B45309'} fontFamily={FONTS.mono} fontSize="27" fontWeight="900" letterSpacing="3">
            {teleported ? '0.3 DETIK — SUDAH PINDAH!' : 'SEBELUM KAMU KEDIP...'}
          </text>
        </g>

        {/* Left: Negeri Saba */}
        <g transform="translate(265, 1135)" opacity={teleported ? 0.22 : 1}>
          {renderThrone('rgba(217,119,6,0.22)', '#B45309', teleported)}
          <text y="82" textAnchor="middle" fill="#57534E" fontFamily={FONTS.mono} fontSize="22" fontWeight="800">NEGERI SABA</text>
        </g>

        {/* Teleportation golden-emerald bolt */}
        <path
          d="M 385 1120 L 500 1085 L 485 1135 L 690 1110"
          fill="none"
          stroke={teleported ? '#059669' : '#D97706'}
          strokeWidth={teleported ? 8 : 4}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={teleported ? 0.95 : 0.35}
        />

        {/* Right: Istana Sulaiman */}
        <g transform={`translate(815, 1135) scale(${teleported ? (0.72 + snapPop * 0.28).toFixed(3) : '0.86'})`} opacity={teleported ? 1 : 0.18}>
          {renderThrone(teleported ? 'rgba(5,150,105,0.24)' : 'none', '#059669', !teleported)}
          <text y="82" textAnchor="middle" fill="#065F46" fontFamily={FONTS.mono} fontSize="22" fontWeight="900">ISTANA SULAIMAN</text>
        </g>
      </svg>

      {/* Bottom Live Speed Comparison */}
      <div style={{ position: 'absolute', bottom: 380, left: 100, right: 110, display: 'flex', flexDirection: 'column', gap: 22 }}>
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: FONTS.mono, fontSize: 22, fontWeight: 800, color: '#991B1B', marginBottom: 8 }}>
            <span>JIN IFRIT ("Sebelum kau berdiri")</span>
            <span>{Math.round(ifritPct)}%</span>
          </div>
          <div style={{ height: 20, borderRadius: 99, background: 'rgba(28,25,23,0.1)', overflow: 'hidden' }}>
            <div style={{ width: `${ifritPct.toFixed(1)}%`, height: '100%', background: '#DC2626', borderRadius: 99 }} />
          </div>
        </div>
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: FONTS.mono, fontSize: 22, fontWeight: 900, color: '#065F46', marginBottom: 8 }}>
            <span>MANUSIA BERILMU ("1 Kedipan Mata!")</span>
            <span>{Math.round(humanPct)}%</span>
          </div>
          <div style={{ height: 20, borderRadius: 99, background: 'rgba(28,25,23,0.1)', overflow: 'hidden' }}>
            <div style={{ width: `${humanPct.toFixed(1)}%`, height: '100%', background: '#059669', borderRadius: 99 }} />
          </div>
        </div>
      </div>
    </SceneTransition>
  );
};

// 3. HAJAR ASWAD TRANSFORMATION (Iconic Silver Bezel + Milk-White Celestial Stone -> 5 Facets -> Obsidian)
export const AnimHajarTransform: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
  fps: number;
}> = ({ beat, local, total, fps }) => {
  const headIn = staggeredReveal(local, 0, 0, 14);
  const darken = interpolate(local, [Math.round(total * 0.36), Math.round(total * 0.78)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const crack = interpolate(local, [Math.round(total * 0.24), Math.round(total * 0.64)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: MOTION_CURVES.expoOut,
  });
  const floatY = Math.sin((local / Math.max(1, fps)) * 2.2) * 8;
  const r = Math.round(interpolate(darken, [0, 1], [252, 24]));
  const g = Math.round(interpolate(darken, [0, 1], [249, 23]));
  const b = Math.round(interpolate(darken, [0, 1], [240, 28]));
  const stoneFill = `rgb(${r},${g},${b})`;
  const bgUrl = beat.bgSrc ? (beat.bgSrc.startsWith('http') ? beat.bgSrc : staticFile(beat.bgSrc)) : undefined;

  const fragments = [
    { dx: -30, dy: -26, d: 'M -86 -108 Q -20 -138 14 -116 L 8 -14 L -102 -20 Z' },
    { dx: 32, dy: -22, d: 'M 20 -114 Q 88 -92 106 -16 L 94 12 L 14 -10 Z' },
    { dx: -28, dy: 28, d: 'M -100 -10 L 6 -6 L -12 108 Q -78 96 -94 34 Z' },
    { dx: 28, dy: 30, d: 'M 14 -2 L 96 18 Q 84 96 10 112 L -6 106 Z' },
    { dx: 0, dy: 2, d: 'M -24 -24 L 28 -20 L 22 28 L -28 24 Z' },
  ];

  return (
    <SceneTransition styleType={beat.transition ?? 'color-sweep'} local={local} total={total} ribbonA="#E9A84C" ribbonB="#F8FAFC" bg="#0D0D11">
      {bgUrl && (
        <Img
          src={bgUrl}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            opacity: 0.34,
            filter: 'brightness(0.75) saturate(0.85)',
          }}
        />
      )}
      <AbsoluteFill style={{ background: 'radial-gradient(circle at 50% 50%, rgba(255,248,230,0.14) 0%, rgba(11,11,15,0.92) 72%)' }} />

      {/* Centered Header */}
      <div style={{ position: 'absolute', top: 305, left: 88, right: 110, textAlign: 'center', opacity: headIn }}>
        <div style={{ fontFamily: FONTS.mono, fontSize: 22, fontWeight: 800, letterSpacing: '0.22em', color: '#E9A84C' }}>
          {beat.tag ?? 'HADIS NABI MUHAMMAD SAW'}
        </div>
        <div style={{ fontFamily: FONTS.display, fontSize: 64, fontWeight: 800, color: '#FFFFFF', marginTop: 10, textTransform: 'uppercase' }}>
          {beat.title ?? 'ASLINYA PUTIH SUSU!'}
        </div>
      </div>

      {/* Centerpiece: Iconic Silver Bezel of Hajar Aswad + Transforming Celestial Fragments */}
      <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
        <defs>
          <linearGradient id="silverBezel" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#F1F5F9" />
            <stop offset="45%" stopColor="#94A3B8" />
            <stop offset="100%" stopColor="#E2E8F0" />
          </linearGradient>
        </defs>

        <g transform={`translate(540, ${(950 + floatY).toFixed(1)})`}>
          {/* Celestial glow */}
          <ellipse rx="275" ry="315" fill="rgba(255,250,235,0.24)" opacity={(1 - darken * 0.7).toFixed(2)} />
          {/* Outer iconic silver frame */}
          <ellipse rx="225" ry="270" fill="none" stroke="url(#silverBezel)" strokeWidth="26" />
          <ellipse rx="198" ry="242" fill="#141418" stroke="#E9A84C" strokeWidth="3" opacity="0.9" />

          {/* 5 Meteorite Stone Fragments */}
          {fragments.map((f, i) => (
            <g key={i} transform={`translate(${(f.dx * crack * 0.52).toFixed(1)}, ${(f.dy * crack * 0.52).toFixed(1)})`}>
              <path d={f.d} fill={stoneFill} stroke="#E9A84C" strokeWidth={2.5 + crack * 2} strokeLinejoin="round" />
              {/* Specular facet sheen */}
              <path d={f.d} fill="rgba(255,255,255,0.14)" transform="scale(0.68)" />
            </g>
          ))}
        </g>

        <text x="540" y="1295" textAnchor="middle" fill={darken > 0.55 ? '#F59E0B' : '#FFFFFF'} fontFamily={FONTS.mono} fontSize="27" fontWeight="900" letterSpacing="3">
          {darken < 0.35 ? 'FASE 1 · PUTIH SEPERTI SUSU' : darken < 0.7 ? 'TERPECAH JADI 5 FRAGMEN' : 'FASE 2 · HITAM (SIMBOLIK DOSA)'}
        </text>
      </svg>

      <div style={{ position: 'absolute', bottom: 400, left: 88, right: 110, textAlign: 'center' }}>
        {beat.subtitle && (
          <div style={{ fontFamily: FONTS.sans, fontSize: 28, color: 'rgba(255,255,255,0.88)', lineHeight: 1.38 }}>
            {beat.subtitle}
          </div>
        )}
      </div>
    </SceneTransition>
  );
};

// 4. KA'BAH ARCHITECTURAL BLUEPRINT MORPH (Kiswah Cube -> Historical Irregular Rectangle + Hijr Ismail)
export const AnimKaabaBlueprint: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
  fps: number;
}> = ({ beat, local, total }) => {
  const headIn = staggeredReveal(local, 0, 0, 14);
  const morph = interpolate(local, [Math.round(total * 0.25), Math.round(total * 0.7)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: MOTION_CURVES.expoOut,
  });
  const rectW = interpolate(morph, [0, 1], [340, 470]);
  const rectX = 540 - rectW / 2 - morph * 36;

  return (
    <SceneTransition styleType={beat.transition ?? 'shutter-split'} local={local} total={total} ribbonA="#B45309" ribbonB="#0F766E" bg="#F7F3EA">
      <AbsoluteFill
        style={{
          backgroundImage:
            'linear-gradient(rgba(120,100,70,0.09) 1px, transparent 1px), linear-gradient(90deg, rgba(120,100,70,0.09) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
      />

      {/* Centered Header */}
      <div style={{ position: 'absolute', top: 310, left: 88, right: 110, textAlign: 'center', opacity: headIn }}>
        <div style={{ fontFamily: FONTS.mono, fontSize: 22, fontWeight: 800, letterSpacing: '0.22em', color: '#B45309' }}>
          {beat.tag ?? "ARSITEKTUR SEJARAH · KA'BAH"}
        </div>
        <div style={{ fontFamily: FONTS.display, fontSize: 60, fontWeight: 800, color: '#1C1917', marginTop: 10, textTransform: 'uppercase' }}>
          {beat.title ?? 'BENTUK ASLINYA BUKAN KUBUS!'}
        </div>
      </div>

      {/* Centerpiece: Kiswah Plan with Gold Hizam Band -> Morphs to Irregular Rectangle + Hijr Ismail */}
      <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
        <text x="540" y="750" textAnchor="middle" fill="#78716C" fontFamily={FONTS.mono} fontSize="22" fontWeight="800" letterSpacing="2">
          {morph < 0.5 ? 'BENTUK SEKARANG (KUBUS)' : 'BENTUK ASLI (IRREGULAR RECTANGLE)'}
        </text>

        {/* Ghost outline of modern cube */}
        <rect x="370" y="780" width="340" height="340" fill="none" stroke="rgba(28,25,23,0.22)" strokeWidth="4" strokeDasharray="12 10" />

        {/* Morphing Ka'bah Kiswah with Golden Hizam Border */}
        <rect x={rectX} y="780" width={rectW} height="340" rx="8" fill="#171614" stroke="#D97706" strokeWidth="7" />
        {/* Inner golden Hizam embroidery trim */}
        <rect x={rectX + 20} y="800" width={rectW - 40} height="300" rx="4" fill="none" stroke="#F59E0B" strokeWidth="2.5" strokeDasharray="16 8" opacity="0.7" />
        {/* Golden Ka'bah Door marker on bottom wall */}
        <rect x={rectX + 75} y="1112" width="54" height="14" rx="3" fill="#F59E0B" />

        {/* Hijr Ismail semi-circular stone wall */}
        <path
          d={`M ${rectX + rectW} 805 A 145 145 0 0 1 ${rectX + rectW} 1095`}
          fill="rgba(217,119,6,0.16)"
          stroke="#B45309"
          strokeWidth="7"
          strokeDasharray="12 8"
          opacity={morph.toFixed(2)}
        />
        {morph > 0.55 && (
          <text x={rectX + rectW + 76} y="956" textAnchor="middle" fill="#92400E" fontFamily={FONTS.mono} fontSize="19" fontWeight="900">
            HIJR ISMAIL
          </text>
        )}

        {/* Hajar Aswad cornerstone pin */}
        <circle cx={rectX + 12} cy="1108" r="18" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="5" />
        <text x={rectX + 12} y="1172" textAnchor="middle" fill="#B45309" fontFamily={FONTS.mono} fontSize="22" fontWeight="900">
          HAJAR ASWAD (PERNAH DIMALING)
        </text>

        {/* Dimension bar */}
        <line x1={rectX} y1="1220" x2={rectX + rectW} y2="1220" stroke="#1C1917" strokeWidth="3.5" />
        <text x="540" y="1264" textAnchor="middle" fill="#1C1917" fontFamily={FONTS.mono} fontSize="25" fontWeight="900" letterSpacing="2">
          {morph > 0.6 ? 'PERSEGI PANJANG + HIJR ISMAIL' : '12M × 10M'}
        </text>
      </svg>

      <div style={{ position: 'absolute', bottom: 400, left: 88, right: 110, textAlign: 'center' }}>
        {beat.subtitle && (
          <div style={{ fontFamily: FONTS.sans, fontSize: 28, fontWeight: 600, color: '#44403C', lineHeight: 1.38 }}>
            {beat.subtitle}
          </div>
        )}
      </div>
    </SceneTransition>
  );
};

// 5. CHEF'S PLATE ("Because I'm The Cook — Meals For Everybody: Fans & Haters")
export const AnimChefPlate: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
  fps: number;
}> = ({ beat, local, total, fps }) => {
  const headIn = staggeredReveal(local, 0, 0, 12);
  const lift = spring({ frame: Math.max(0, local - 12), fps, config: { damping: 14, stiffness: 120 } });
  const domeY = interpolate(lift, [0, 1], [0, -250]);
  const domeOp = interpolate(lift, [0.5, 1], [1, 0.18], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const steamShift = Math.sin((local / Math.max(1, fps)) * 3.2) * 14;
  const bgUrl = beat.bgSrc ? (beat.bgSrc.startsWith('http') ? beat.bgSrc : staticFile(beat.bgSrc)) : undefined;

  return (
    <SceneTransition styleType={beat.transition ?? 'iris-portal'} local={local} total={total} ribbonA="#DC2626" ribbonB="#F59E0B" bg="#120B09">
      {bgUrl && (
        <Img
          src={bgUrl}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            opacity: 0.42,
            transform: `scale(${(1.05 + lift * 0.06).toFixed(4)})`,
            filter: 'brightness(0.68) contrast(1.12) saturate(1.1)',
          }}
        />
      )}
      <AbsoluteFill style={{ background: 'radial-gradient(circle at 50% 50%, rgba(18,11,9,0.28) 0%, rgba(18,11,9,0.9) 76%)' }} />

      <div style={{ position: 'absolute', top: 310, left: 88, right: 110, textAlign: 'center', opacity: headIn }}>
        <div style={{ fontFamily: FONTS.mono, fontSize: 22, fontWeight: 800, letterSpacing: '0.24em', color: '#F59E0B' }}>
          {beat.tag ?? 'STRATEGI SOSMED · BY DESIGN'}
        </div>
        <div style={{ fontFamily: FONTS.display, fontSize: 64, fontWeight: 800, color: '#FFFFFF', marginTop: 10, textTransform: 'uppercase' }}>
          {beat.title ?? "I'M THE COOK!"}
        </div>
      </div>

      {/* Centerpiece: Lifting Silver Cloche revealing Split Plate (Fans vs Haters) */}
      <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
        <defs>
          <linearGradient id="clocheSilver" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#F8FAFC" />
            <stop offset="50%" stopColor="#94A3B8" />
            <stop offset="100%" stopColor="#475569" />
          </linearGradient>
        </defs>

        {/* Rising steam wisps once cloche lifts */}
        <g opacity={(lift * 0.45).toFixed(2)} transform={`translate(${steamShift.toFixed(1)}, 0)`}>
          <path d="M 460 880 Q 435 810 470 750" fill="none" stroke="#F59E0B" strokeWidth="5" strokeLinecap="round" />
          <path d="M 540 860 Q 565 790 530 725" fill="none" stroke="#F8FAFC" strokeWidth="5" strokeLinecap="round" />
          <path d="M 620 880 Q 645 810 610 750" fill="none" stroke="#EF4444" strokeWidth="5" strokeLinecap="round" />
        </g>

        {/* Split Ceramic Serving Plate centered at y=1020 */}
        <g transform="translate(540, 1020)">
          <circle r="245" fill="#1C1917" stroke="#E2E8F0" strokeWidth="10" />
          <circle r="205" fill="none" stroke="rgba(245,158,11,0.35)" strokeWidth="3" strokeDasharray="10 8" />
          {/* Left half: FANS */}
          <path d="M 0 -195 A 195 195 0 0 0 0 195 Z" fill="rgba(16,185,129,0.22)" />
          {/* Right half: HATERS */}
          <path d="M 0 -195 A 195 195 0 0 1 0 195 Z" fill="rgba(220,38,38,0.28)" />
          <line x1="0" y1="-195" x2="0" y2="195" stroke="#F59E0B" strokeWidth="4" />

          <text x="-95" y="-12" textAnchor="middle" fill="#6EE7B7" fontFamily={FONTS.mono} fontSize="22" fontWeight="900">FANS</text>
          <text x="-95" y="24" textAnchor="middle" fill="#FFFFFF" fontFamily={FONTS.display} fontSize="30" fontWeight="800">KARYA</text>

          <text x="95" y="-12" textAnchor="middle" fill="#FCA5A5" fontFamily={FONTS.mono} fontSize="22" fontWeight="900">HATERS</text>
          <text x="95" y="24" textAnchor="middle" fill="#FFFFFF" fontFamily={FONTS.display} fontSize="30" fontWeight="800">BAHAN</text>
        </g>

        {/* Lifting Silver Cloche Dome */}
        <g transform={`translate(540, ${(1020 + domeY).toFixed(1)})`} opacity={domeOp.toFixed(2)}>
          <path d="M -255 15 A 255 240 0 0 1 255 15 Z" fill="url(#clocheSilver)" stroke="#E2E8F0" strokeWidth="6" />
          <circle cx="0" cy="-232" r="24" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="5" />
          <rect x="-270" y="10" width="540" height="22" rx="11" fill="#CBD5E1" />
        </g>
      </svg>

      <div style={{ position: 'absolute', bottom: 400, left: 88, right: 110, textAlign: 'center' }}>
        {beat.highlightPhrase && (
          <div style={{ display: 'inline-block', padding: '14px 32px', borderRadius: 999, background: '#DC2626', fontFamily: FONTS.display, fontSize: 34, fontWeight: 800, color: '#FFFFFF', letterSpacing: '0.03em' }}>
            {beat.highlightPhrase}
          </div>
        )}
        {beat.subtitle && (
          <div style={{ fontFamily: FONTS.sans, fontSize: 27, color: 'rgba(255,255,255,0.85)', marginTop: 18 }}>
            {beat.subtitle}
          </div>
        )}
      </div>
    </SceneTransition>
  );
};

// 6. AI VS HUMAN SOUL (Cold flatline algorithm vs Organic pulsing human heartbeat & brushstroke)
export const AnimAiVsSoul: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
  fps: number;
}> = ({ beat, local, total, fps }) => {
  const headIn = staggeredReveal(local, 0, 0, 12);
  const drawP = interpolate(local, [6, Math.round(total * 0.65)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: MOTION_CURVES.expoOut,
  });
  const beatPulse = 1 + 0.08 * Math.sin((local / Math.max(1, fps)) * 8.5);
  const bgUrl = beat.bgSrc ? (beat.bgSrc.startsWith('http') ? beat.bgSrc : staticFile(beat.bgSrc)) : undefined;

  return (
    <SceneTransition styleType={beat.transition ?? 'shutter-split'} local={local} total={total} ribbonA="#B91C1C" ribbonB="#0284C7" bg="#F6F1E7">
      {bgUrl && (
        <Img
          src={bgUrl}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            opacity: 0.22,
            transform: `scale(${(1.04 + drawP * 0.06).toFixed(4)})`,
            filter: 'sepia(0.28) contrast(1.06)',
          }}
        />
      )}
      <AbsoluteFill style={{ background: 'radial-gradient(circle at 50% 50%, rgba(255,253,249,0.72) 0%, rgba(236,227,211,0.92) 100%)' }} />

      <div style={{ position: 'absolute', top: 310, left: 88, right: 110, textAlign: 'center', opacity: headIn }}>
        <div style={{ fontFamily: FONTS.mono, fontSize: 22, fontWeight: 800, letterSpacing: '0.22em', color: '#B91C1C' }}>
          {beat.tag ?? 'ALGORITMA VS RASA'}
        </div>
        <div style={{ fontFamily: FONTS.display, fontSize: 60, fontWeight: 800, color: '#1C1917', marginTop: 10, textTransform: 'uppercase' }}>
          {beat.title ?? 'AI TAK BISA GANTIKAN SENI!'}
        </div>
      </div>

      {/* Centerpiece: Sterile AI Square Wave vs Pulsing Human ECG + Brushstroke */}
      <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
        {/* Top panel: AI Flat Algorithm */}
        <g transform="translate(0, 725)">
          <text x="115" y="-26" fill="#0369A1" fontFamily={FONTS.mono} fontSize="22" fontWeight="900" letterSpacing="2">
            MESIN AI · 010101 · TANPA LUKA
          </text>
          <path
            d="M 115 45 L 220 45 L 220 10 L 325 10 L 325 45 L 430 45 L 430 10 L 535 10 L 535 45 L 955 45"
            fill="none"
            stroke="#0284C7"
            strokeWidth="6"
            strokeDasharray={`${(drawP * 1100).toFixed(1)} 1200`}
            opacity="0.72"
          />
          <text x="955" y="92" textAnchor="end" fill="#64748B" fontFamily={FONTS.mono} fontSize="20" fontWeight="700">
            STERIL · TANPA PENGALAMAN HIDUP
          </text>
        </g>

        <line x1="115" y1="905" x2="955" y2="905" stroke="rgba(28,25,23,0.14)" strokeWidth="2.5" strokeDasharray="8 8" />

        {/* Bottom panel: Organic Human Soul Heartbeat */}
        <g transform="translate(0, 1045)">
          <text x="115" y="-56" fill="#B91C1C" fontFamily={FONTS.mono} fontSize="23" fontWeight="900" letterSpacing="2">
            SENIMAN MANUSIA · DARK SIDE & JIWA
          </text>
          {/* Expressive painted ink wash behind ECG */}
          <path
            d="M 115 30 Q 330 -25 540 35 T 955 20"
            fill="none"
            stroke="rgba(185,28,28,0.16)"
            strokeWidth="44"
            strokeLinecap="round"
            strokeDasharray={`${(drawP * 1000).toFixed(1)} 1200`}
          />
          {/* Live ECG Heartbeat Spike */}
          <path
            d="M 115 30 L 340 30 L 385 -45 L 435 95 L 495 -95 L 555 80 L 605 5 L 650 30 L 955 30"
            fill="none"
            stroke="#DC2626"
            strokeWidth="8"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={`${(drawP * 1400).toFixed(1)} 1500`}
          />
          {/* Pulsing heart dot */}
          <circle cx="495" cy="-95" r={(15 * beatPulse).toFixed(1)} fill="#DC2626" opacity={drawP > 0.45 ? 1 : 0} />
          <text x="955" y="138" textAnchor="end" fill="#991B1B" fontFamily={FONTS.mono} fontSize="22" fontWeight="900">
            PENULIS · PELUKIS · MUSISI
          </text>
        </g>
      </svg>

      <div style={{ position: 'absolute', bottom: 400, left: 88, right: 110, textAlign: 'center' }}>
        {beat.highlightPhrase && (
          <div style={{ display: 'inline-block', padding: '14px 30px', borderRadius: 12, background: '#1C1917', fontFamily: FONTS.display, fontSize: 32, fontWeight: 800, color: '#FEF3C7' }}>
            {beat.highlightPhrase}
          </div>
        )}
      </div>
    </SceneTransition>
  );
};

// 7. MULTI-ERA WAVE (Fading TikTok Trends vs Steady Golden Reza Arap Line 2008 -> 2026)
export const AnimEraWave: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
  fps: number;
}> = ({ beat, local, total }) => {
  const headIn = staggeredReveal(local, 0, 0, 12);
  const lineP = interpolate(local, [6, Math.round(total * 0.72)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: MOTION_CURVES.expoOut,
  });

  const eras = [
    { x: 175, y: 890, year: '2008', label: 'KASKUS' },
    { x: 420, y: 845, year: '2013', label: 'YOUTUBE' },
    { x: 665, y: 805, year: '2016', label: 'WEIRD GENIUS' },
    { x: 905, y: 765, year: '2026', label: 'MARAPTON' },
  ];
  const bgUrl = beat.bgSrc ? (beat.bgSrc.startsWith('http') ? beat.bgSrc : staticFile(beat.bgSrc)) : undefined;

  return (
    <SceneTransition styleType={beat.transition ?? 'color-sweep'} local={local} total={total} ribbonA="#F59E0B" ribbonB="#38BDF8" bg="#07101F">
      {bgUrl && (
        <Img
          src={bgUrl}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            opacity: 0.42,
            transform: `scale(${(1.05 + lineP * 0.07).toFixed(4)})`,
            filter: 'brightness(0.65) contrast(1.12) saturate(1.18)',
          }}
        />
      )}
      <AbsoluteFill style={{ background: 'radial-gradient(circle at 50% 45%, rgba(16,35,66,0.34) 0%, rgba(7,16,31,0.92) 78%)' }} />

      <div style={{ position: 'absolute', top: 310, left: 88, right: 110, textAlign: 'center', opacity: headIn }}>
        <div style={{ fontFamily: FONTS.mono, fontSize: 22, fontWeight: 800, letterSpacing: '0.22em', color: '#38BDF8' }}>
          {beat.tag ?? 'RELEVANSI LINTAS ERA'}
        </div>
        <div style={{ fontFamily: FONTS.display, fontSize: 60, fontWeight: 800, color: '#FFFFFF', marginTop: 10, textTransform: 'uppercase' }}>
          {beat.title ?? 'TREN MATI, KARYA ABADI'}
        </div>
      </div>

      {/* Centerpiece: Crashing TikTok Trend Spikes vs Steady Golden Career Line */}
      <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
        {/* Baseline grid */}
        <line x1="120" y1="1180" x2="960" y2="1180" stroke="rgba(148,163,184,0.3)" strokeWidth="3" />
        <line x1="120" y1="980" x2="960" y2="980" stroke="rgba(148,163,184,0.12)" strokeWidth="2" strokeDasharray="8 8" />

        {/* Crashing viral trend spikes (dim cyan dashed) */}
        <path
          d="M 140 1180 Q 250 930 330 1180 Q 490 950 580 1180 Q 740 940 840 1180"
          fill="none"
          stroke="#38BDF8"
          strokeWidth="4.5"
          strokeDasharray="10 10"
          opacity="0.48"
        />
        <text x="540" y="1232" textAnchor="middle" fill="#7DD3FC" fontFamily={FONTS.mono} fontSize="21" fontWeight="700">
          TREN VIRAL & DANCE TIKTOK (NAIK → MATI)
        </text>

        {/* Steady Golden Reza Arap Line */}
        <path
          d="M 175 890 L 420 845 L 665 805 L 905 765"
          fill="none"
          stroke="#F59E0B"
          strokeWidth="9"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={`${(lineP * 900).toFixed(1)} 1000`}
        />

        {/* 4 Era Milestones */}
        {eras.map((e, idx) => {
          const shown = lineP >= idx * 0.28;
          return (
            <g key={e.year} opacity={shown ? 1 : 0.15}>
              <circle cx={e.x} cy={e.y} r="18" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="5" />
              <text x={e.x} y={e.y - 34} textAnchor="middle" fill="#FDE68A" fontFamily={FONTS.mono} fontSize="22" fontWeight="900">
                {e.year}
              </text>
              <text x={e.x} y={e.y + 46} textAnchor="middle" fill="#FFFFFF" fontFamily={FONTS.display} fontSize="22" fontWeight="800">
                {e.label}
              </text>
            </g>
          );
        })}
      </svg>

      <div style={{ position: 'absolute', bottom: 400, left: 88, right: 110, textAlign: 'center' }}>
        {beat.highlightPhrase && (
          <div style={{ display: 'inline-block', padding: '14px 32px', borderRadius: 999, background: 'rgba(245,158,11,0.18)', border: '2.5px solid #F59E0B', fontFamily: FONTS.display, fontSize: 33, fontWeight: 800, color: '#FFFFFF' }}>
            {beat.highlightPhrase}
          </div>
        )}
      </div>
    </SceneTransition>
  );
};
