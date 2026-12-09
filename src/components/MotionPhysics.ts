import { Easing, interpolate } from 'remotion';

/**
 * Expert Motion-Design Easing Curves (After Effects Speed-Graph Equivalents)
 * Eliminates linear/robotic motion across all Nyuwanlex compositions.
 */
export const MOTION_CURVES = {
  /** Confident arrival: fast initial energy, long graceful deceleration (After Effects classic). */
  expoOut: Easing.bezier(0.16, 1, 0.3, 1),
  /** Dramatic Speed-Graph S-curve: slow start, rapid peak middle, silky settle. */
  dramaticS: Easing.bezier(0.76, 0, 0.24, 1),
  /** Subtle organic inertia overshoot (~4% past target then graceful settle). */
  overshoot: Easing.bezier(0.34, 1.38, 0.64, 1),
  /** Quick crisp exit faster than entrance (never lingers like latency). */
  crispExit: Easing.bezier(0.65, 0, 0.9, 0.45),
  /** Slight pull-back anticipation before exit launch. */
  anticipateExit: Easing.bezier(0.36, 0, 0.66, -0.3),
};

/**
 * Golden Safe Canvas for 1080x1920 vertical video (YouTube Shorts, TikTok, Instagram/FB Reels).
 * Clears top 250px chrome, bottom 510px captions/handle, and right 160px action buttons.
 */
export const GOLDEN_SAFE = {
  top: 250,
  bottom: 1390,
  left: 88,
  right: 920,
  width: 832,
  height: 1140,
  captionTop: 1215,
};

/**
 * Two-phase Anticipation + Follow-Through progress (0 -> -0.05 dip -> 1.0 with subtle settle).
 * Prevents objects from popping in stiffly without physical weight.
 */
export function anticipateIn(localFrame: number, delay = 0, duration = 18): number {
  const f = localFrame - delay;
  if (f <= 0) return 0;
  const dipEnd = Math.max(3, Math.round(duration * 0.22));
  if (f < dipEnd) {
    return interpolate(f, [0, dipEnd], [0, -0.06], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.inOut(Easing.quad),
    });
  }
  return interpolate(f, [dipEnd, duration], [-0.06, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: MOTION_CURVES.overshoot,
  });
}

/**
 * Clean Expo-Out progress with overlapping-action stagger index (elements never stop on same frame).
 */
export function staggeredReveal(localFrame: number, orderIndex: number, stepFrames = 5, duration = 16): number {
  const delay = orderIndex * stepFrames;
  return interpolate(localFrame - delay, [0, duration], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: MOTION_CURVES.expoOut,
  });
}

/**
 * Faster exit ramp than entrance (per Impeccable + School of Motion timing rules).
 */
export function exitRamp(localFrame: number, totalFrames: number, exitFrames = 9): number {
  if (localFrame <= totalFrames - exitFrames) return 0;
  return interpolate(localFrame, [totalFrames - exitFrames, totalFrames], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: MOTION_CURVES.crispExit,
  });
}
