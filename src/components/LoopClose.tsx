import React from 'react';
import { AbsoluteFill, Easing, Freeze, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';

/**
 * Wrap the whole clip: its last frames carry the first picture back in, so a repeat starts without a jump.
 * The last frame equals frame 0. Leave about 0.5 s after the final word or laugh for it.
 */
export const LoopClose: React.FC<{ children: React.ReactNode; how?: 'left' | 'right' | 'zoom'; frames?: number }> = ({ children, how = 'right', frames = 10 }) => {
  const f = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const from = durationInFrames - frames;
  const p = interpolate(f, [from, durationInFrames - 1], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic) });
  const side = how === 'left' ? -1 : 1;
  const smear = Math.sin(p * Math.PI) * 14;
  const leave = how === 'zoom' ? `scale(${(1 + 0.25 * p).toFixed(4)})` : `translateX(${(-side * 30 * p).toFixed(2)}%)`;
  const arrive = how === 'zoom' ? `scale(${(1.3 - 0.3 * p).toFixed(4)})` : `translateX(${(side * 100 * (1 - p)).toFixed(2)}%)`;
  return (
    <AbsoluteFill style={{ background: '#000', overflow: 'hidden' }}>
      <AbsoluteFill style={p > 0 ? { transform: leave, filter: `blur(${smear.toFixed(1)}px)` } : undefined}>{children}</AbsoluteFill>
      {f >= from ? (
        <AbsoluteFill style={{ transform: arrive, opacity: how === 'zoom' ? Math.min(1, p * 2.5) : 1, filter: smear > 0.1 ? `blur(${smear.toFixed(1)}px)` : undefined, overflow: 'hidden' }}>
          <Freeze frame={0}>{children}</Freeze>
        </AbsoluteFill>
      ) : null}
    </AbsoluteFill>
  );
};
