import React from 'react';
import { AbsoluteFill, Easing, Img, interpolate, spring, staticFile } from 'remotion';
import { FONTS } from '../themes';
import type { OverlayBeat } from '../types';

/**
 * adaptive-shutter-freeze — punchline foto/kamera di atas wajah hidup.
 * Viewfinder mengunci wajah, shutter flash di cueSec (kata trigger),
 * polaroid hasil jepretan masuk perlahan + stamp. Bukan cutaway:
 * ekspresi dan caption tetap jalan.
 *
 * Pacing (kritik Boss 2026-12-18: versi pertama terlalu cepat):
 * build viewfinder/AF terbaca, lock selesai lalu jeda sebelum shutter,
 * polaroid/stamp easing lembut, hold hasil lama, exit fade perlahan.
 * Jangan kembali ke spring snappy / exit 10 frame.
 */
export const ShutterFreeze: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
  fps: number;
}> = ({ beat, local, total, fps }) => {
  const cue = Math.round((beat.cueSec ?? total / fps * 0.35) * fps);
  const ease = Easing.bezier(0.22, 1, 0.36, 1);
  // Exit fade 1,4 dtk: hasil sempat di-hold, lalu pergi perlahan.
  const exit = interpolate(local, [total - Math.round(fps * 1.4), total], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: ease,
  });
  // Viewfinder muncul bertahap selama 1,2 dtk, bukan pop-in.
  const draw = interpolate(local, [0, Math.round(fps * 1.2)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: ease,
  });
  // AF menyempit perlahan dan selesai 0,6 dtk sebelum shutter,
  // sehingga ada jeda terkunci yang terbaca sebelum jepret.
  const lockEnd = Math.max(1, cue - Math.round(fps * 0.6));
  const lock = interpolate(local, [0, lockEnd], [46, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: ease,
  });
  const locked = local >= lockEnd;
  // Setelah polaroid/stamp terbaca, viewfinder meredup agar hold terasa tenang.
  const viewfinderDim = interpolate(
    local,
    [cue + Math.round(fps * 2.2), cue + Math.round(fps * 3.4)],
    [1, 0.45],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease },
  );
  const flash =
    local >= cue
      ? interpolate(local - cue, [0, 3, Math.round(fps * 0.6)], [0, 0.62, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: ease,
        })
      : 0;
  // Jeda 0,4 dtk setelah shutter; polaroid naik dari jarak pendek
  // dengan spring sangat teredam (tanpa overshoot/snappy).
  const polaroidIn = spring({
    frame: local - cue - Math.round(fps * 0.4),
    fps,
    config: { damping: 30, stiffness: 42, mass: 1.15 },
  });
  // Stamp baru datang 1,8 dtk setelah shutter dan mendarat lembut.
  const stampIn = spring({
    frame: local - cue - Math.round(fps * 1.8),
    fps,
    config: { damping: 26, stiffness: 52, mass: 1 },
  });
  const corner = (x: number, y: number, sx: number, sy: number) => (
    <svg
      width="92"
      height="92"
      viewBox="0 0 92 92"
      style={{
        position: 'absolute',
        left: x,
        top: y,
        transform: `scale(${sx}, ${sy})`,
        opacity: draw * viewfinderDim * exit,
      }}
    >
      <path
        d="M6 86 L6 22 Q6 6 22 6 L86 6"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="9"
        strokeLinecap="round"
        style={{ filter: 'drop-shadow(0 3px 8px rgba(0,0,0,0.55))' }}
      />
    </svg>
  );
  const L = 96 - lock;
  const R = 1080 - 96 - 92 + lock;
  const T = 268 - lock * 0.6;
  const B = 1390 - 92 + lock * 0.6;
  return (
    <AbsoluteFill style={{ pointerEvents: 'none', zIndex: 24 }}>
      {corner(L, T, 1, 1)}
      {corner(R, T, -1, 1)}
      {corner(L, B, 1, -1)}
      {corner(R, B, -1, -1)}
      {/* label viewfinder */}
      <div
        style={{
          position: 'absolute',
          top: 292,
          left: 128,
          opacity: draw * viewfinderDim * exit,
          fontFamily: FONTS.mono,
          fontSize: 27,
          fontWeight: 800,
          letterSpacing: '0.22em',
          color: '#FFFFFF',
          textShadow: '0 2px 10px rgba(0,0,0,0.7)',
        }}
      >
        <span style={{ color: '#FF3B30' }}>●</span> {beat.tag ?? 'MINTA FOTO'}
      </div>
      {/* AF box di tengah wajah */}
      <div
        style={{
          position: 'absolute',
          left: 440,
          top: 560,
          width: 200,
          height: 200,
          border: `4px solid ${locked ? '#FFD60A' : 'rgba(255,255,255,0.85)'}`,
          borderRadius: 10,
          opacity: draw * exit * (local >= cue ? 0 : 0.9),
          transform: `scale(${1 + lock / 220})`,
          boxShadow: '0 0 0 1px rgba(0,0,0,0.25)',
        }}
      />
      {/* shutter flash */}
      <AbsoluteFill style={{ background: '#FFFFFF', opacity: flash }} />
      {/* polaroid hasil jepretan */}
      {beat.propSrc && local > cue ? (
        <div
          style={{
            position: 'absolute',
            right: 56,
            bottom: 760,
            width: 330,
            padding: '16px 16px 58px 16px',
            background: '#FDFBF6',
            borderRadius: 6,
            boxShadow: '0 26px 60px rgba(0,0,0,0.5)',
            opacity: Math.min(1, polaroidIn * 1.25) * exit,
            transform: `translateY(${(1 - polaroidIn) * 250}px) rotate(${-7 + (1 - polaroidIn) * 4}deg)`,
          }}
        >
          <Img
            src={staticFile(beat.propSrc)}
            style={{ width: '100%', height: 340, objectFit: 'cover', display: 'block' }}
          />
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 12,
              textAlign: 'center',
              fontFamily: FONTS.mono,
              fontSize: 24,
              fontWeight: 700,
              letterSpacing: '0.14em',
              color: '#3A3630',
            }}
          >
            {beat.subtitle ?? 'hasil jepretan'}
          </div>
          {/* stamp */}
          <div
            style={{
              position: 'absolute',
              left: '50%',
              top: '42%',
              transform: `translate(-50%,-50%) rotate(-11deg) scale(${1.55 - stampIn * 0.55})`,
              opacity: Math.min(1, stampIn * 1.35) * exit,
              border: '6px solid #D92323',
              borderRadius: 10,
              padding: '4px 20px',
              fontFamily: FONTS.display,
              fontSize: 54,
              fontWeight: 900,
              letterSpacing: '0.04em',
              color: '#D92323',
              background: 'rgba(253,251,246,0.55)',
              whiteSpace: 'nowrap',
            }}
          >
            {beat.title ?? 'LAGI MARAH'}
          </div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
