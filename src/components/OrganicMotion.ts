import {Easing, interpolate, spring} from 'remotion';

/**
 * OrganicMotion — fondasi gerak organik Nyuwanlex (improve 2026-12-20).
 *
 * Kenapa file ini ada: motion v1/v2 clip 11–13 ditolak Boss sebagai kaku,
 * aneh, dan slop. Diagnosisnya bukan "kurang efek", tapi geraknya tidak
 * punya sebab fisik: prop bergeser lurus dengan satu spring yang sama untuk
 * semua material, tanpa ancang-ancang, tanpa kontak, tanpa gerak susulan,
 * dan bayangan (kalau ada) tidak bereaksi terhadap ketinggian prop.
 *
 * Aturan pakai:
 * - Pilih material prop dulu (kertas ≠ logam ≠ kain). Spring mengikuti
 *   massa/damping material itu, bukan satu preset untuk semua.
 * - Perpindahan memakai lintasan melengkung (arcPath), bukan geser lurus,
 *   kecuali mekanismenya memang rel/piston/penunjuk data.
 * - Setiap kedatangan punya kontak: squash sesaat + bayangan kontak yang
 *   menajam saat prop menyentuh permukaan, lalu redam dan diam.
 * - Bagian lentur (ujung kertas, tali, tas, ekor) tertinggal 1–3 frame
 *   lewat followThrough(), tidak bergerak serempak dengan badan utama.
 * - Masuk/keluar harus punya sebab: jatuh karena gravitasi, berayun dari
 *   engsel, meluncur lalu berhenti karena gesekan, terlipat dari engsel.
 *   Fade polos hanya untuk elemen pendukung.
 */

export type Material =
  | 'paper' // ringan, cepat, sedikit overshoot, mudah menekuk
  | 'cloth' // kain/tali: lambat, banyak lag, redam panjang
  | 'rubber' // memantul, squash besar
  | 'wood' // sedang, overshoot kecil
  | 'metal' // berat, hampir tanpa overshoot, berhenti tegas
  | 'glass' // kaku, presisi, tanpa squash
  | 'ink'; // coretan tangan: mengikuti kecepatan tangan

export const MATERIAL_SPRINGS: Record<
  Material,
  {mass: number; damping: number; stiffness: number; overshootClamping: boolean}
> = {
  paper: {mass: 0.55, damping: 13, stiffness: 120, overshootClamping: false},
  cloth: {mass: 0.9, damping: 11, stiffness: 62, overshootClamping: false},
  rubber: {mass: 0.7, damping: 8, stiffness: 150, overshootClamping: false},
  wood: {mass: 1.1, damping: 17, stiffness: 110, overshootClamping: false},
  metal: {mass: 1.8, damping: 24, stiffness: 130, overshootClamping: true},
  glass: {mass: 1.2, damping: 26, stiffness: 170, overshootClamping: true},
  ink: {mass: 0.45, damping: 15, stiffness: 140, overshootClamping: false},
};

/** Spring 0→1 dengan fisika material. delay dalam frame. */
export function materialSpring(
  frame: number,
  fps: number,
  material: Material,
  delay = 0,
): number {
  return spring({
    frame: frame - delay,
    fps,
    config: MATERIAL_SPRINGS[material],
  });
}

/**
 * Ancang-ancang: gerak kecil berlawanan arah sebelum aksi utama.
 * Kembalikan offset -amount..0 yang kembali ke 0 tepat saat aksi mulai,
 * supaya mata membaca "benda bersiap", bukan pop-in.
 */
export function anticipation(
  frame: number,
  startFrame: number,
  amount = 10,
  frames = 4,
): number {
  const f = frame - (startFrame - frames);
  if (f <= 0 || f >= frames) return 0;
  const t = f / frames;
  return -amount * Math.sin(t * Math.PI);
}

export interface ArcPoint {
  x: number;
  y: number;
  /** Sudut garis singgung lintasan (derajat) — prop miring mengikuti arah gerak. */
  angle: number;
}

/**
 * Lintasan melengkung kuadratik dari (x0,y0) ke (x1,y1) dengan titik kontrol
 * digeser tegak lurus sejauh `bow` px. bow positif = melengkung ke satu sisi.
 * Ini pengganti translate lurus: benda yang dilempar/diangkat/diletakkan
 * manusia hampir tidak pernah bergerak segaris.
 */
export function arcPath(
  progress: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  bow = 90,
): ArcPoint {
  const t = Math.min(1, Math.max(0, progress));
  const mx = (x0 + x1) / 2;
  const my = (y0 + y1) / 2;
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy) || 1;
  const cx = mx + (-dy / len) * bow;
  const cy = my + (dx / len) * bow;
  const u = 1 - t;
  const x = u * u * x0 + 2 * u * t * cx + t * t * x1;
  const y = u * u * y0 + 2 * u * t * cy + t * t * y1;
  const tx = 2 * u * (cx - x0) + 2 * t * (x1 - cx);
  const ty = 2 * u * (cy - y0) + 2 * t * (y1 - cy);
  return {x, y, angle: (Math.atan2(ty, tx) * 180) / Math.PI};
}

/**
 * Squash & stretch penjaga volume. `impact` 0..1 = kekuatan kontak saat ini.
 * Benda menekan ke bawah (sy<1) dan melebar (sx>1) sebanding material:
 * karet/kertas besar, logam/kaca nyaris nol.
 */
export function squashStretch(
  impact: number,
  material: Material,
): {sx: number; sy: number} {
  const amount: Record<Material, number> = {
    paper: 0.1,
    cloth: 0.14,
    rubber: 0.24,
    wood: 0.05,
    metal: 0.015,
    glass: 0,
    ink: 0.04,
  };
  const a = amount[material] * Math.min(1, Math.max(0, impact));
  return {sx: 1 + a, sy: 1 - a};
}

/**
 * Denyut kontak: 1 tepat di frame kontak, meluruh dalam `decayFrames`.
 * Pakai untuk squash, bayangan menajam, dan getaran kecil permukaan.
 */
export function contactPulse(
  frame: number,
  contactFrame: number,
  decayFrames = 7,
): number {
  const f = frame - contactFrame;
  if (f < 0) return 0;
  return Math.exp(-f / (decayFrames / 2.2));
}

/**
 * Follow-through berjenjang: bagian ke-i tertinggal i*lagFrames dan
 * amplitudonya mengecil. Kembalikan array progress per bagian.
 * Contoh: pangkal tali (0), tengah (1), ujung bebas (2).
 */
export function followThrough(
  frame: number,
  fps: number,
  material: Material,
  parts: number,
  lagFrames = 2,
  delay = 0,
): number[] {
  return Array.from({length: parts}, (_, i) =>
    materialSpring(frame, fps, material, delay + i * lagFrames),
  );
}

/**
 * Ayunan bandul teredam untuk benda tergantung (tas di tangan, papan gantung,
 * meteran). Sudut derajat; berhenti sendiri, tidak goyang selamanya.
 */
export function pendulumSwing(
  frame: number,
  fps: number,
  startFrame: number,
  amplitudeDeg = 9,
  periodSec = 1.15,
  decaySec = 1.6,
): number {
  const t = (frame - startFrame) / fps;
  if (t <= 0) return 0;
  return (
    amplitudeDeg *
    Math.exp(-t / decaySec) *
    Math.sin((2 * Math.PI * t) / periodSec)
  );
}

/**
 * Bayangan kontak reaktif. `lift` 0 = menempel permukaan, 1 = jauh di atas.
 * Semakin tinggi prop, bayangan semakin besar, pudar, dan blur — inilah yang
 * membuat prop terasa berada DI DALAM footage, bukan stiker melayang.
 */
export function contactShadow(lift: number): {
  scale: number;
  opacity: number;
  blur: number;
} {
  const l = Math.min(1, Math.max(0, lift));
  return {
    scale: 1 + l * 0.55,
    opacity: 0.42 * (1 - l * 0.72),
    blur: 6 + l * 26,
  };
}

/**
 * Parallax lapisan: depth 0 = latar jauh (hampir diam), 1 = foreground.
 * cameraX/cameraY adalah gerak kamera semu dalam px (kecil saja, ≤24px).
 */
export function parallaxOffset(
  depth: number,
  cameraX: number,
  cameraY: number,
): {x: number; y: number} {
  const d = Math.min(1, Math.max(0, depth));
  return {x: -cameraX * d * d, y: -cameraY * d * d};
}

export type PhysicalCause =
  | 'drop' // jatuh gravitasi lalu kontak
  | 'swing-in' // berayun masuk dari engsel di atas
  | 'slide-friction' // meluncur lalu berhenti karena gesekan
  | 'unfold' // terbuka dari engsel (kertas/pintu/buku)
  | 'rise-settle'; // terangkat pelan lalu diletakkan

/**
 * Progress masuk 0→1 yang bentuk kurvanya mengikuti sebab fisiknya,
 * bukan satu ease untuk semua. durationFrames = lama masuk.
 */
export function physicalEnter(
  frame: number,
  fps: number,
  cause: PhysicalCause,
  material: Material,
  delay = 0,
  durationFrames = 22,
): number {
  const f = frame - delay;
  if (f <= 0) return 0;
  switch (cause) {
    case 'drop':
      // Percepatan gravitasi: lambat di awal, cepat menjelang kontak,
      // lalu spring material mengambil alih untuk redaman.
      return f < durationFrames
        ? interpolate(f, [0, durationFrames], [0, 1], {
            extrapolateRight: 'clamp',
            easing: Easing.in(Easing.quad),
          })
        : materialSpring(frame, fps, material, delay + durationFrames - 4);
    case 'swing-in':
    case 'unfold':
      return materialSpring(frame, fps, material, delay);
    case 'slide-friction':
      return interpolate(f, [0, durationFrames], [0, 1], {
        extrapolateRight: 'clamp',
        easing: Easing.out(Easing.cubic),
      });
    case 'rise-settle':
      return interpolate(f, [0, durationFrames], [0, 1], {
        extrapolateRight: 'clamp',
        easing: Easing.inOut(Easing.cubic),
      });
  }
}

/**
 * Keluar dengan sebab: kebalikan masuknya. `exitStart` frame mulai keluar.
 * Mengembalikan 0 (masih di tempat) → 1 (sudah pergi).
 */
export function physicalExit(
  frame: number,
  exitStart: number,
  cause: PhysicalCause,
  durationFrames = 26,
): number {
  const f = frame - exitStart;
  if (f <= 0) return 0;
  const easing =
    cause === 'drop'
      ? Easing.in(Easing.quad) // terangkat melawan gravitasi, makin cepat
      : cause === 'slide-friction'
        ? Easing.in(Easing.cubic)
        : Easing.inOut(Easing.cubic);
  return interpolate(f, [0, durationFrames], [0, 1], {
    extrapolateRight: 'clamp',
    easing,
  });
}

/** Napas visual sangat pelan untuk hold panjang — amplitudo kecil, berhenti saat exit. */
export function idleBreath(frame: number, fps: number, amount = 3): number {
  return Math.sin((frame / fps) * Math.PI * 0.9) * amount;
}
