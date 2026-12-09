import React from 'react';
import { CameraMotionBlur } from '@remotion/motion-blur';
import { AbsoluteFill, interpolate } from 'remotion';
import type { TransitionStyle } from '../types';
import { MOTION_CURVES, exitRamp } from './MotionPhysics';

/**
 * Universal Broadcast Scene Transition Wrapper (Nyuwanlex).
 * Guarantees EVERY cutaway on ANY video topic enters & exits with real kinetic motion blur,
 * never a flat abrupt cut or pasted static image.
 */
export const SceneTransition: React.FC<{
  styleType?: TransitionStyle;
  local: number;
  total: number;
  ribbonA?: string;
  ribbonB?: string;
  bg: string;
  zIndex?: number;
  children: React.ReactNode;
}> = ({
  styleType = 'color-sweep',
  local,
  total,
  ribbonA = '#F97316',
  ribbonB = '#FDE047',
  bg,
  zIndex = 34,
  children,
}) => {
  const contentIn = interpolate(local, [0, 15], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: MOTION_CURVES.dramaticS,
  });
  const contentOut = exitRamp(local, total, 11);
  const isBurst = local < 17 || local > total - 13;

  const stageScale =
    interpolate(contentIn, [0, 1], [1.07, 1.0]) * interpolate(contentOut, [0, 1], [1.0, 1.05]);

  let clipPath: string | undefined;
  let transform = `scale(${stageScale.toFixed(4)})`;
  let opacity = 1;
  let overlayRibbons: React.ReactNode = null;

  if (styleType === 'iris-portal' || styleType === 'iris-pop') {
    const p = contentIn * (1 - contentOut);
    const radius = (p * 128).toFixed(2);
    clipPath = `circle(${radius}% at 50% 48%)`;
    if (p > 0.04 && p < 0.96) {
      overlayRibbons = (
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: '48%',
            width: `${(p * 240).toFixed(1)}%`,
            aspectRatio: '1 / 1',
            transform: 'translate(-50%, -50%)',
            borderRadius: '50%',
            border: `14px solid ${ribbonA}`,
            boxShadow: `0 0 38px ${ribbonB}`,
            pointerEvents: 'none',
          }}
        />
      );
    }
  } else if (styleType === 'shutter-split' || styleType === 'split-curtain') {
    const p = contentIn * (1 - contentOut);
    const edge = ((1 - p) * 50).toFixed(2);
    clipPath = `inset(${edge}% 0% ${edge}% 0%)`;
    if (p > 0.04 && p < 0.96) {
      overlayRibbons = (
        <>
          <div style={{ position: 'absolute', left: 0, right: 0, top: `${edge}%`, height: 8, background: ribbonA, pointerEvents: 'none' }} />
          <div style={{ position: 'absolute', left: 0, right: 0, bottom: `${edge}%`, height: 8, background: ribbonB, pointerEvents: 'none' }} />
        </>
      );
    }
  } else if (styleType === 'whip-slide' || styleType === 'paper-slide') {
    const tx = (1 - contentIn) * 1080 - contentOut * 1080;
    transform = `translateX(${tx.toFixed(1)}px) scale(${stageScale.toFixed(4)})`;
  } else if (styleType === 'fade') {
    opacity = Math.min(contentIn * 1.4, 1 - contentOut);
  } else {
    // Default: 'color-sweep' — dual-tone angled paint ribbons riding right on the leading clip edge
    const edgeEnter = contentIn * 116;
    const edgeExit = contentOut * 116;
    const clipLeft = contentOut > 0 ? edgeExit : 0;
    const clipRight = contentIn < 1 ? Math.max(0, 100 - edgeEnter) : 0;
    if (clipRight > 0.2 || clipLeft > 0.2) {
      clipPath = `polygon(${clipLeft}% 0%, ${100 - clipRight}% 0%, ${100 - clipRight - 14}% 100%, ${clipLeft - 14}% 100%)`;
    }
    overlayRibbons = (
      <>
        {local < 17 && (
          <>
            <div
              style={{
                position: 'absolute',
                top: -220,
                bottom: -220,
                width: 230,
                left: `${(edgeEnter - 12).toFixed(1)}%`,
                background: ribbonA,
                transform: 'skewX(-10deg)',
                boxShadow: '0 0 42px rgba(0,0,0,0.3)',
                pointerEvents: 'none',
              }}
            />
            <div
              style={{
                position: 'absolute',
                top: -220,
                bottom: -220,
                width: 105,
                left: `${(edgeEnter + 4).toFixed(1)}%`,
                background: ribbonB,
                transform: 'skewX(-10deg)',
                pointerEvents: 'none',
              }}
            />
          </>
        )}
        {local >= total - 12 && (
          <div
            style={{
              position: 'absolute',
              top: -220,
              bottom: -220,
              width: 250,
              left: `${(edgeExit - 18).toFixed(1)}%`,
              background: ribbonA,
              transform: 'skewX(-10deg)',
              pointerEvents: 'none',
            }}
          />
        )}
      </>
    );
  }

  const content = (
    <AbsoluteFill style={{ zIndex, overflow: 'hidden', opacity }}>
      <AbsoluteFill style={{ background: bg, clipPath, transform }}>{children}</AbsoluteFill>
      {overlayRibbons}
    </AbsoluteFill>
  );

  if (!isBurst) return content;
  return (
    <CameraMotionBlur shutterAngle={150} samples={4}>
      {content}
    </CameraMotionBlur>
  );
};
