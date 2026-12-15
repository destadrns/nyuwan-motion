import React from 'react';
import { AbsoluteFill, Easing, interpolate } from 'remotion';
import type { TransitionStyle } from '../types';
import { MOTION_CURVES } from './MotionPhysics';

/**
 * Silky Cinema Scene Transition Wrapper (Nyuwanlex).
 * Smooth cubic/expo ease-in-out, feathered opacity crossfade, gentle micro-scale settle,
 * and zero stepped motion-blur ghosting or harsh neon flashes.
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
  const inFrames = Math.min(26, Math.max(12, Math.round(total * 0.16)));
  const outFrames = Math.min(24, Math.max(12, Math.round(total * 0.15)));

  const contentIn = interpolate(local, [0, inFrames], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: MOTION_CURVES.expoOut,
  });
  const contentOut = interpolate(local, [total - outFrames, total], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  // Soft opacity envelope so every transition melts into & out of live footage
  const enterOpacity = interpolate(local, [0, Math.round(inFrames * 0.72)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const exitOpacity = interpolate(local, [total - outFrames, total], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  // Subtle depth settle + continuous Ken Burns micro-drift so scene never freezes statically
  const kenBurns = interpolate(local, [0, Math.max(1, total)], [1.0, 1.036], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const stageScale =
    interpolate(contentIn, [0, 1], [1.032, 1.0]) * interpolate(contentOut, [0, 1], [1.0, 0.985]) * kenBurns;

  // Subtle optical softness only during peak transition, smoothly decaying to 0px
  const blurPx = (1 - enterOpacity) * 3.5 + (1 - exitOpacity) * 3.5;

  let clipPath: string | undefined;
  let transform = `scale(${stageScale.toFixed(4)})`;
  let opacity = 1;
  let overlaySheen: React.ReactNode = null;

  if (styleType === 'iris-portal' || styleType === 'iris-pop') {
    const p = contentIn * (1 - contentOut);
    const radius = (p * 125).toFixed(2);
    clipPath = `circle(${radius}% at 50% 48%)`;
    const ringOp = Math.sin(p * Math.PI) * 0.52;
    if (ringOp > 0.01) {
      overlaySheen = (
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: '48%',
            width: `${(p * 238).toFixed(1)}%`,
            aspectRatio: '1 / 1',
            transform: 'translate(-50%, -50%)',
            borderRadius: '50%',
            border: `4px solid ${ribbonA}`,
            boxShadow: `0 0 28px ${ribbonB}66`,
            opacity: ringOp,
            pointerEvents: 'none',
          }}
        />
      );
    }
  } else if (styleType === 'shutter-split' || styleType === 'split-curtain') {
    const p = contentIn * (1 - contentOut);
    const edge = ((1 - p) * 50).toFixed(2);
    clipPath = `inset(${edge}% 0% ${edge}% 0%)`;
    const lineOp = Math.sin(p * Math.PI) * 0.55;
    if (lineOp > 0.01) {
      overlaySheen = (
        <>
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: `${edge}%`,
              height: 3,
              background: ribbonA,
              boxShadow: `0 0 18px ${ribbonA}`,
              opacity: lineOp,
              pointerEvents: 'none',
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: `${edge}%`,
              height: 3,
              background: ribbonB,
              boxShadow: `0 0 18px ${ribbonB}`,
              opacity: lineOp,
              pointerEvents: 'none',
            }}
          />
        </>
      );
    }
  } else if (styleType === 'wipe-up') {
    const topClip = contentIn < 1 ? ((1 - contentIn) * 100).toFixed(2) : '0';
    const bottomClip = contentOut > 0 ? (contentOut * 100).toFixed(2) : '0';
    clipPath = `inset(${topClip}% 0% ${bottomClip}% 0%)`;
  } else if (styleType === 'wipe-right') {
    const rightClip = contentIn < 1 ? ((1 - contentIn) * 100).toFixed(2) : '0';
    const leftClip = contentOut > 0 ? (contentOut * 100).toFixed(2) : '0';
    clipPath = `inset(0% ${rightClip}% 0% ${leftClip}%)`;
  } else if (styleType === 'whip-slide' || styleType === 'paper-slide') {
    const tx = (1 - contentIn) * 1080 - contentOut * 1080;
    transform = `translateX(${tx.toFixed(1)}px) scale(${stageScale.toFixed(4)})`;
  } else if (styleType === 'fade') {
    opacity = Math.min(enterOpacity, exitOpacity);
    const ty = (1 - contentIn) * 24 - contentOut * 18;
    transform = `translateY(${ty.toFixed(1)}px) scale(${stageScale.toFixed(4)})`;
  } else {
    // Default: 'color-sweep' — crisp diagonal wipe with zero right-edge gap and zero ghosting
    const edgeEnter = contentIn * 116;
    const edgeExit = contentOut * 116;
    if (contentIn < 1) {
      const rTop = Math.min(100, edgeEnter);
      const rBot = Math.max(0, Math.min(100, edgeEnter - 10));
      clipPath = `polygon(0% 0%, ${rTop}% 0%, ${rBot}% 100%, 0% 100%)`;
    } else if (contentOut > 0) {
      const lTop = Math.min(100, edgeExit);
      const lBot = Math.max(0, Math.min(100, edgeExit - 10));
      clipPath = `polygon(${lTop}% 0%, 100% 0%, 100% 100%, ${lBot}% 100%)`;
    }
    const enterSheenOp = Math.sin(contentIn * Math.PI) * 0.45;
    const exitSheenOp = Math.sin(contentOut * Math.PI) * 0.4;
    overlaySheen = (
      <>
        {enterSheenOp > 0.01 && (
          <div
            style={{
              position: 'absolute',
              top: -180,
              bottom: -180,
              width: 240,
              left: `${(edgeEnter - 12).toFixed(1)}%`,
              background: `linear-gradient(90deg, transparent 0%, ${ribbonA}88 45%, ${ribbonB}66 70%, transparent 100%)`,
              transform: 'skewX(-8deg)',
              opacity: enterSheenOp,
              pointerEvents: 'none',
            }}
          />
        )}
        {exitSheenOp > 0.01 && (
          <div
            style={{
              position: 'absolute',
              top: -180,
              bottom: -180,
              width: 240,
              left: `${(edgeExit - 14).toFixed(1)}%`,
              background: `linear-gradient(90deg, transparent 0%, ${ribbonA}77 50%, transparent 100%)`,
              transform: 'skewX(-8deg)',
              opacity: exitSheenOp,
              pointerEvents: 'none',
            }}
          />
        )}
      </>
    );
  }

  return (
    <AbsoluteFill
      style={{
        zIndex,
        overflow: 'hidden',
        opacity,
        filter: styleType === 'fade' && blurPx > 0.15 ? `blur(${blurPx.toFixed(2)}px)` : undefined,
      }}
    >
      <AbsoluteFill
        style={{
          background: bg,
          backdropFilter: bg.startsWith('rgba(') ? 'blur(18px) saturate(1.15)' : undefined,
          WebkitBackdropFilter: bg.startsWith('rgba(') ? 'blur(18px) saturate(1.15)' : undefined,
          clipPath,
          transform,
        }}
      >
        {children}
      </AbsoluteFill>
      {overlaySheen}
    </AbsoluteFill>
  );
};
