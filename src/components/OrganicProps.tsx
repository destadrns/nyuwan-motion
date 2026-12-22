import React from 'react';
import {contactShadow} from './OrganicMotion';

/**
 * OrganicProps — potongan visual reusable yang membuat prop terasa punya
 * material dan kontak dengan footage (improve 2026-12-20).
 *
 * Larangan yang dijaga komponen ini:
 * - Tidak ada panel/band generik: permukaan selalu berupa benda spesifik
 *   (kertas, kain, logam) dengan tepi, gradasi, dan arah cahaya.
 * - Setiap prop yang "diletakkan" wajib punya ContactShadow reaktif.
 * - Coretan memakai InkStroke (digambar mengikuti tangan), bukan garis
 *   vektor sempurna yang muncul utuh.
 */

export const ContactShadow: React.FC<{
  cx: number;
  cy: number;
  width: number;
  /** 0 menempel permukaan, 1 jauh di atasnya. */
  lift: number;
  /** Denyut kontak 0..1 — bayangan menajam sesaat saat menyentuh. */
  pulse?: number;
}> = ({cx, cy, width, lift, pulse = 0}) => {
  const s = contactShadow(lift);
  const w = width * s.scale * (1 - pulse * 0.08);
  const h = w * 0.16;
  return (
    <div
      style={{
        position: 'absolute',
        left: cx - w / 2,
        top: cy - h / 2,
        width: w,
        height: h,
        borderRadius: '50%',
        background:
          'radial-gradient(ellipse at center, rgba(20,14,8,0.85) 0%, rgba(20,14,8,0.35) 55%, rgba(20,14,8,0) 78%)',
        opacity: Math.min(1, s.opacity + pulse * 0.25),
        filter: `blur(${Math.max(2, s.blur * (1 - pulse * 0.45))}px)`,
        pointerEvents: 'none',
      }}
    />
  );
};

/**
 * Lembar kertas fisik: gradasi cahaya dari kiri-atas, tepi bawah lebih gelap
 * (ketebalan), bayangan jatuh mengikuti lift. Anak-anaknya adalah isi kertas.
 */
export const PaperSheet: React.FC<{
  width: number;
  height: number;
  lift?: number;
  tone?: string;
  children?: React.ReactNode;
}> = ({width, height, lift = 0, tone = '#f7f1e3', children}) => (
  <div
    style={{
      position: 'relative',
      width,
      height,
      borderRadius: 6,
      background: `linear-gradient(135deg, #fffdf6 0%, ${tone} 46%, #e7dcc4 100%)`,
      boxShadow: `${10 + lift * 26}px ${16 + lift * 40}px ${28 + lift * 46}px rgba(24,16,8,${0.34 - lift * 0.1}), inset 0 -3px 0 rgba(120,96,58,0.35), inset 0 1px 0 rgba(255,255,255,0.9)`,
      overflow: 'hidden',
    }}
  >
    {/* Serat kertas halus */}
    <div
      style={{
        position: 'absolute',
        inset: 0,
        opacity: 0.5,
        backgroundImage:
          'repeating-linear-gradient(0deg, rgba(140,116,78,0.05) 0 1px, transparent 1px 5px), repeating-linear-gradient(90deg, rgba(140,116,78,0.04) 0 1px, transparent 1px 7px)',
      }}
    />
    {children}
  </div>
);

/**
 * Coretan tinta yang digambar tangan: path SVG dengan dashoffset mengikuti
 * progress, ujung membulat, lebar garis tidak seragam (dua lapis).
 */
export const InkStroke: React.FC<{
  d: string;
  /** Panjang path pendekatan (px) untuk dasharray. */
  length: number;
  progress: number;
  color?: string;
  width?: number;
  viewBox?: string;
  style?: React.CSSProperties;
}> = ({d, length, progress, color = '#c93a22', width = 13, viewBox = '0 0 1080 1920', style}) => {
  const p = Math.min(1, Math.max(0, progress));
  return (
    <svg
      viewBox={viewBox}
      style={{position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', ...style}}
    >
      <path
        d={d}
        fill="none"
        stroke={color}
        strokeWidth={width}
        strokeLinecap="round"
        strokeDasharray={length}
        strokeDashoffset={length * (1 - p)}
        opacity={0.88}
      />
      <path
        d={d}
        fill="none"
        stroke={color}
        strokeWidth={width * 0.45}
        strokeLinecap="round"
        strokeDasharray={length}
        strokeDashoffset={length * (1 - p)}
        opacity={0.55}
        transform="translate(2.5 3)"
      />
    </svg>
  );
};

/** Permukaan logam/kain dengan highlight searah cahaya footage (kiri-atas). */
export const materialGradient = (
  kind: 'metal' | 'cloth' | 'leather' | 'denim',
  base: string,
): string => {
  switch (kind) {
    case 'metal':
      return `linear-gradient(115deg, rgba(255,255,255,0.55) 0%, ${base} 34%, rgba(0,0,0,0.28) 78%, ${base} 100%)`;
    case 'cloth':
      return `linear-gradient(160deg, rgba(255,255,255,0.16) 0%, ${base} 52%, rgba(0,0,0,0.22) 100%)`;
    case 'leather':
      return `radial-gradient(120% 90% at 30% 18%, rgba(255,255,255,0.28) 0%, ${base} 55%, rgba(0,0,0,0.34) 100%)`;
    case 'denim':
      return `linear-gradient(150deg, rgba(255,255,255,0.14) 0%, ${base} 48%, rgba(0,0,0,0.3) 100%), repeating-linear-gradient(45deg, rgba(255,255,255,0.05) 0 2px, transparent 2px 5px)`;
  }
};
