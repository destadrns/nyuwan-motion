import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';

export const SparkleStar: React.FC<{
  color: string;
  size?: number;
  delayFrames?: number;
}> = ({ color, size = 34, delayFrames = 0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const scale = spring({
    frame: Math.max(0, frame - delayFrames),
    fps,
    config: { damping: 12, stiffness: 200 },
  });
  const rotate = interpolate(frame, [0, 60], [0, 45]);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      style={{
        transform: `scale(${scale}) rotate(${rotate}deg)`,
        filter: `drop-shadow(0 0 10px ${color})`,
        flexShrink: 0,
      }}
    >
      <path
        d="M16 1 C17.2 10.5 21.5 14.8 31 16 C21.5 17.2 17.2 21.5 16 31 C14.8 21.5 10.5 17.2 1 16 C10.5 14.8 14.8 10.5 16 1 Z"
        fill={color}
      />
    </svg>
  );
};

export const CurvedUnderline: React.FC<{
  color: string;
  width?: number;
  startFrame?: number;
}> = ({ color, width = 260, startFrame = 0 }) => {
  const frame = useCurrentFrame();
  const progress = interpolate(frame - startFrame, [0, 14], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const dashLen = 320;

  return (
    <svg
      width={width}
      height={20}
      viewBox="0 0 260 20"
      style={{ display: 'block', margin: '4px auto 0' }}
    >
      <path
        d="M 8 15 Q 130 2 252 13"
        fill="none"
        stroke={color}
        strokeWidth={6}
        strokeLinecap="round"
        strokeDasharray={dashLen}
        strokeDashoffset={dashLen * (1 - progress)}
      />
    </svg>
  );
};

export const PointerCursor: React.FC<{
  x: number;
  y: number;
  clicking?: boolean;
}> = ({ x, y, clicking }) => (
  <div
    style={{
      position: 'absolute',
      left: x,
      top: y,
      transform: `scale(${clicking ? 0.86 : 1})`,
      filter: 'drop-shadow(0 6px 14px rgba(0,0,0,0.45))',
      pointerEvents: 'none',
      zIndex: 40,
    }}
  >
    <svg width="42" height="42" viewBox="0 0 36 36">
      <path
        d="M6 3 L6 28 L13 21 L18 32 L22 30 L17 19 L27 19 Z"
        fill="#FFFFFF"
        stroke="#0F172A"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
    </svg>
  </div>
);

export const PixelHeart: React.FC<{ filled: boolean; size?: number }> = ({
  filled,
  size = 34,
}) => (
  <svg width={size} height={size} viewBox="0 0 16 14" style={{ imageRendering: 'pixelated' }}>
    <path
      d="M2 1h4v1h1v1h2V2h1V1h4v1h1v4h-1v2h-1v1h-1v1h-1v1h-1v1H9v1H7v-1H6v-1H5v-1H4V9H3V8H2V6H1V2h1V1z"
      fill={filled ? '#FB7185' : '#1E293B'}
      stroke="#0F172A"
      strokeWidth="1"
    />
  </svg>
);
