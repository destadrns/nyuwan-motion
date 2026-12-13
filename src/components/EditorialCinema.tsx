import React from 'react';
import { RemotionIcon as IconifyIcon } from './RemotionIcon';
import { noise2D } from '@remotion/noise';
import {
  AbsoluteFill,
  Img,
  interpolate,
  staticFile,
  useCurrentFrame,
} from 'remotion';
import { FONTS } from '../themes';
import type { OverlayBeat } from '../types';
import { HandDrawnMarker } from './KineticMotion';
import {
  GOLDEN_SAFE,
  MOTION_CURVES,
  anticipateIn,
  exitRamp,
  staggeredReveal,
} from './MotionPhysics';

/** Unified Warm Archival Documentary Palette (Vox x Johnny Harris x Ordinary Folk) */
const PALETTE = {
  charcoal: '#111214',
  cream: '#F3EFE6',
  stone: '#B4AEA6',
  vermilion: '#E63946',
  amber: '#E9A84C',
  emerald: '#2A9D8F',
  gold: '#E9C46A',
};

const resolveAsset = (src?: string) => {
  if (!src) return undefined;
  if (src.startsWith('http://') || src.startsWith('https://') || src.startsWith('data:')) return src;
  return staticFile(src.replace(/^\/+/, ''));
};

/** Smooth optical softness only during peak arrival/exit frames (zero stepped ghosting). */
const BurstShutterBlur: React.FC<{
  local: number;
  total: number;
  children: React.ReactNode;
}> = ({ children }) => <>{children}</>;

/** Continuous living 2.5D parallax camera with silky ease-in-out enter/exit & 8fps analog ink boil. */
function useEditorialCamera(local: number, total: number, seed: string) {
  const frame = useCurrentFrame();
  const enter = interpolate(local, [0, 22], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: MOTION_CURVES.expoOut,
  });
  const exit = exitRamp(local, total, 18);
  const opacity = Math.min(interpolate(local, [0, 14], [0, 1], { extrapolateRight: 'clamp' }), 1 - exit);

  const whipScale = interpolate(enter, [0, 1], [1.045, 1.0]) * interpolate(exit, [0, 1], [1.0, 0.985]);
  const kenBurns = interpolate(local, [0, total], [1.02, 1.09], { extrapolateRight: 'clamp' });
  const dx = noise2D(`${seed}-x`, frame / 90, 0) * 14;
  const dy = noise2D(`${seed}-y`, frame / 100, 1) * 10;
  const rot = noise2D(`${seed}-r`, frame / 130, 2) * 0.45;
  const boilStep = Math.floor(frame / 7);
  const boilX = noise2D(`${seed}-bx`, boilStep * 0.7, 0) * 1.1;
  const boilY = noise2D(`${seed}-by`, boilStep * 0.7, 2) * 1.1;

  return {
    enter,
    exit,
    opacity,
    bgTransform: `translate(${(dx * 0.4).toFixed(1)}px, ${(dy * 0.4).toFixed(1)}px) scale(${(kenBurns * whipScale).toFixed(4)}) rotate(${(rot * 0.35).toFixed(2)}deg)`,
    midTransform: `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(${whipScale.toFixed(4)})`,
    fgTransform: `translate(${(dx * 1.25 + boilX).toFixed(1)}px, ${(dy * 1.25 + boilY).toFixed(1)}px)`,
  };
}

/** Staggered masked typography reveal enforcing overlapping action (elements never freeze together). */
const StaggerMask: React.FC<{
  local: number;
  order: number;
  step?: number;
  children: React.ReactNode;
}> = ({ local, order, step = 5, children }) => {
  const p = staggeredReveal(local, order, step, 15);
  return (
    <div style={{ overflow: 'hidden', display: 'inline-block' }}>
      <div style={{ transform: `translateY(${((1 - p) * 106).toFixed(1)}%)`, opacity: Math.min(1, p * 1.5) }}>
        {children}
      </div>
    </div>
  );
};

/** Subtle atmospheric cinema motes harmonized to warm documentary film stock. */
const WarmFilmMotes: React.FC<{ color?: string; count?: number }> = ({ color = PALETTE.cream, count = 11 }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ pointerEvents: 'none', overflow: 'hidden' }}>
      {Array.from({ length: count }).map((_, i) => {
        const bx = ((i * 211 + 96) % 880) + 100;
        const by = (i * 283 + 180) % 1680;
        const y = ((by - frame * (0.55 + (i % 3) * 0.32)) % 1920 + 1920) % 1920;
        const x = bx + noise2D(`mote-${i}`, frame / 85, i) * 32;
        const size = 3 + (i % 3) * 2.5;
        const op = 0.12 + 0.24 * (0.5 + 0.5 * Math.sin(frame / 26 + i));
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: x,
              top: y,
              width: size,
              height: size,
              borderRadius: '50%',
              background: color,
              opacity: op,
              filter: size > 6 ? 'blur(2px)' : 'blur(0.6px)',
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

/**
 * 1. EDITORIAL TELEMETRY TICKER (`editorial-ticker`)
 * Minimal, dignified documentary line at Golden Safe Top (y: 252, x: 88).
 * Replaces clashing pixel HUDs & crooked floating stickers on live talking-head beats.
 */
export const EditorialTicker: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
}> = ({ beat, local, total }) => {
  const frame = useCurrentFrame();
  const enter = staggeredReveal(local, 0, 0, 18);
  const exit = exitRamp(local, total, 16);
  const accent =
    beat.mood === 'danger' ? PALETTE.vermilion : beat.mood === 'victory' ? PALETTE.emerald : PALETTE.amber;
  const hasRange = typeof beat.fromNum === 'number' && typeof beat.toNum === 'number';
  const progress = interpolate(local, [6, Math.max(18, total * 0.72)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: MOTION_CURVES.dramaticS,
  });
  const currentNum = hasRange ? Math.round(interpolate(progress, [0, 1], [beat.fromNum!, beat.toNum!])) : null;
  const isBar = beat.unit === '%';

  return (
    <div
      style={{
        position: 'absolute',
        left: GOLDEN_SAFE.left,
        top: 194,
        zIndex: 26,
        opacity: Math.min(enter * 1.4, 1 - exit),
        transform: `translateY(${((1 - enter) * -14).toFixed(1)}px)`,
        pointerEvents: 'none',
        filter: 'drop-shadow(0 3px 12px rgba(0,0,0,0.85))',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <span
          style={{
            width: 10,
            height: 10,
            borderRadius: '50%',
            background: accent,
            opacity: 0.6 + 0.4 * Math.sin(frame / 6),
          }}
        />
        <span
          style={{
            fontFamily: FONTS.mono,
            fontSize: 19,
            fontWeight: 700,
            letterSpacing: '0.14em',
            color: PALETTE.cream,
            textTransform: 'uppercase',
          }}
        >
          {beat.tag ?? beat.title}
        </span>
        {currentNum !== null && !isBar && (
          <span
            style={{
              fontFamily: FONTS.mono,
              fontSize: 21,
              fontWeight: 800,
              color: accent,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {currentNum} {beat.unit ?? ''}
          </span>
        )}
      </div>

      {/* Subtle hairline divider or shrinking capacity bar */}
      <div style={{ marginTop: 9, width: 280, height: isBar ? 5 : 2, background: 'rgba(243,239,230,0.22)', borderRadius: 4, overflow: 'hidden' }}>
        <div
          style={{
            width: isBar && currentNum !== null ? `${Math.max(8, currentNum)}%` : `${(enter * 100).toFixed(1)}%`,
            height: '100%',
            background: accent,
            borderRadius: 4,
          }}
        />
      </div>
    </div>
  );
};

/**
 * 2. EDITORIAL NEGATIVE-SPACE POINTER (`editorial-pointer`)
 * Refined Vox hairline L-callout with anticipation + overlapping stagger + zero head collision.
 */
export const EditorialPointer: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
}> = ({ beat, local, total }) => {
  const frame = useCurrentFrame();
  const accent =
    beat.mood === 'danger' ? PALETTE.vermilion : beat.mood === 'victory' ? PALETTE.emerald : PALETTE.amber;
  const lineDraw = staggeredReveal(local, 0, 0, 13);
  const textIn = staggeredReveal(local, 1, 5, 14);
  const subIn = staggeredReveal(local, 2, 5, 14);
  const exit = exitRamp(local, total, 8);

  const ax = beat.anchorX ?? 468;
  const tx = beat.targetX ?? 548;
  const ty = beat.targetY ?? 280;
  const goingRight = tx >= ax;
  const boxWidth = 260;
  const maxLeft = 1080 - 88 - boxWidth;
  const boxLeft = goingRight
    ? Math.max(GOLDEN_SAFE.left, Math.min(maxLeft, tx))
    : Math.max(GOLDEN_SAFE.left, Math.min(maxLeft, tx - boxWidth));
  const alignRight = boxLeft >= maxLeft - 140;
  const lineStartX = alignRight ? 1080 - 88 : boxLeft;
  const lineEndX = alignRight ? 1080 - 88 - boxWidth : boxLeft + boxWidth;
  const pathD = `M ${lineStartX} ${ty} L ${lineEndX} ${ty}`;

  const titleLen = beat.title?.length ?? 0;
  const hlLen = beat.highlightPhrase?.length ?? 0;
  const titleSize = titleLen > 16 ? 40 : titleLen > 12 ? 46 : 52;
  const hlSize = hlLen > 16 ? 34 : hlLen > 12 ? 42 : hlLen > 9 ? 48 : 54;

  return (
    <AbsoluteFill style={{ pointerEvents: 'none', zIndex: 25, opacity: 1 - exit }}>
      <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }}>
        <circle cx={lineStartX} cy={ty} r={10 + Math.sin(frame / 5) * 2} fill={accent} opacity={0.25 * lineDraw} />
        <circle cx={lineStartX} cy={ty} r={4.5} fill={PALETTE.cream} stroke={accent} strokeWidth={2.5} opacity={lineDraw} />
        <path
          d={pathD}
          fill="none"
          stroke={accent}
          strokeWidth={3}
          strokeLinecap="round"
          strokeDasharray={boxWidth}
          strokeDashoffset={boxWidth * (1 - lineDraw)}
          style={{ filter: 'drop-shadow(0 3px 8px rgba(0,0,0,0.75))' }}
        />
      </svg>

      <div
        style={{
          position: 'absolute',
          ...(alignRight ? { right: 88, left: 88 } : { left: boxLeft, right: 88 }),
          top: ty + 16,
          display: 'flex',
          flexDirection: 'column',
          alignItems: alignRight ? 'flex-end' : 'flex-start',
          textAlign: alignRight ? 'right' : 'left',
          transform: `translateY(${((1 - textIn) * 14).toFixed(1)}px)`,
          opacity: Math.min(1, textIn * 1.4),
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: alignRight ? 'flex-end' : 'flex-start', maxWidth: 480 }}>
          <div style={{ position: 'relative', display: 'inline-block', maxWidth: '100%' }}>
            <div style={{ overflow: 'hidden' }}>
              <div
                style={{
                  fontFamily: FONTS.display,
                  fontSize: titleSize,
                  lineHeight: 0.98,
                  letterSpacing: '0.01em',
                  color: PALETTE.cream,
                  textTransform: 'uppercase',
                  whiteSpace: beat.strikeText && !beat.highlightPhrase ? 'nowrap' : undefined,
                  textShadow: '0 6px 20px rgba(0,0,0,0.92)',
                  transform: `translateY(${((1 - textIn) * 105).toFixed(1)}%)`,
                  opacity: Math.min(1, textIn * 1.4),
                }}
              >
                {beat.title}
              </div>
            </div>
            {beat.strikeText && !beat.highlightPhrase && (
              <HandDrawnMarker kind="strike" color={PALETTE.vermilion} local={local} delay={15} width={280} strokeWidth={7} />
            )}
          </div>
          {beat.highlightPhrase && (
            <div style={{ position: 'relative', display: 'inline-block', marginTop: 6, maxWidth: '100%' }}>
              <div style={{ overflow: 'hidden' }}>
                <div
                  style={{
                    fontFamily: FONTS.display,
                    fontSize: hlSize,
                    lineHeight: 0.98,
                    letterSpacing: '0.01em',
                    color: '#090A0D',
                    background: accent,
                    padding: '6px 14px 4px 14px',
                    borderRadius: 7,
                    textTransform: 'uppercase',
                    whiteSpace: 'nowrap',
                    boxShadow: `0 8px 22px rgba(0,0,0,0.55)`,
                    transform: `translateY(${((1 - textIn) * 105).toFixed(1)}%)`,
                    opacity: Math.min(1, textIn * 1.4),
                  }}
                >
                  {beat.highlightPhrase}
                </div>
              </div>
              {beat.strikeText && (
                <HandDrawnMarker kind="strike" color={PALETTE.vermilion} local={local} delay={15} width={200} strokeWidth={8} />
              )}
            </div>
          )}
        </div>

        {beat.subtitle && (
          <div
            style={{
              fontFamily: FONTS.sans,
              fontSize: 24,
              fontWeight: 600,
              color: '#E7E5E4',
              marginTop: 10,
              textShadow: '0 3px 14px rgba(0,0,0,0.95)',
              transform: `translateY(${((1 - subIn) * 18).toFixed(1)}px)`,
              opacity: subIn,
            }}
          >
            {beat.subtitle}
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
};

/**
 * 3. EDITORIAL ELEVATION PHOTO-ESSAY (`editorial-elevation`)
 * Vox/Strava documentary data journalism over graded mountain dawn road — ZERO photobashed PNG sticker!
 * Strictly structured inside Golden Safe Zone (y: 280..1330).
 */
export const EditorialElevationStage: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
}> = ({ beat, local, total }) => {
  const frame = useCurrentFrame();
  const cam = useEditorialCamera(local, total, 'elev');
  const bgUrl = resolveAsset(beat.bgSrc);

  const climb = interpolate(local, [5, Math.min(54, total * 0.56)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: MOTION_CURVES.dramaticS,
  });
  const peakFrame = Math.min(54, Math.round(total * 0.56));
  const shake =
    local >= peakFrame && local < peakFrame + 14
      ? Math.sin((local - peakFrame) * 3.6) * Math.exp(-(local - peakFrame) * 0.25) * 10
      : 0;
  const fromVal = beat.fromNum ?? 0;
  const toVal = beat.toNum ?? 100;
  const unitSuffix = beat.unit ? ` ${beat.unit}` : '';
  const numVal = Math.round(interpolate(climb, [0, 1], [fromVal, toVal]));
  const axisMarkers = [0, 0.33, 0.67, 1].map((frac, idx) => ({
    x: [10, 270, 540, 775][idx],
    lbl: `${Math.round(fromVal + (toVal - fromVal) * frac)}${unitSuffix}`,
    isPeak: idx === 3,
  }));
  const numPop = anticipateIn(local, 4, 20);

  return (
    <AbsoluteFill style={{ zIndex: 34, opacity: cam.opacity, overflow: 'hidden', background: PALETTE.charcoal }}>
      <BurstShutterBlur local={local} total={total}>
        <AbsoluteFill style={{ transform: `translateX(${shake.toFixed(1)}px)` }}>
          {bgUrl && (
            <AbsoluteFill style={{ transform: cam.bgTransform }}>
              <Img
                src={bgUrl}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  filter: 'saturate(0.68) contrast(1.08) brightness(0.52)',
                }}
              />
            </AbsoluteFill>
          )}
          <AbsoluteFill
            style={{
              background:
                'linear-gradient(180deg, rgba(17,18,20,0.58) 0%, rgba(17,18,20,0.28) 38%, rgba(17,18,20,0.82) 76%, rgba(17,18,20,0.96) 100%)',
            }}
          />
          <WarmFilmMotes color={PALETTE.amber} count={10} />

          {/* Strictly Centered Golden Safe Column (y: 340..1310, x: 88..912) */}
          <div
            style={{
              position: 'absolute',
              left: GOLDEN_SAFE.left,
              right: 1080 - GOLDEN_SAFE.right,
              top: 340,
              bottom: 580,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              gap: 36,
              transform: cam.midTransform,
            }}
          >
            {/* Vox-Style Topographic Elevation Profile Graph (Authentic Data Journalism) */}
            <div style={{ width: '100%', height: 290, position: 'relative' }}>
              <svg width="832" height="290" viewBox="0 0 832 290" style={{ width: '100%', height: '100%', overflow: 'visible' }}>
                <defs>
                  <linearGradient id="elevFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={PALETTE.vermilion} stopOpacity="0.42" />
                    <stop offset="100%" stopColor={PALETTE.vermilion} stopOpacity="0.02" />
                  </linearGradient>
                  <linearGradient id="elevStroke" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor={PALETTE.amber} />
                    <stop offset="70%" stopColor={PALETTE.vermilion} />
                    <stop offset="100%" stopColor="#FF5A5F" />
                  </linearGradient>
                  <clipPath id="elevReveal">
                    <rect x="0" y="0" width={832 * climb} height="290" />
                  </clipPath>
                </defs>

                {/* Subtle archival altitude reference lines */}
                {[55, 135, 215].map((gy) => (
                  <line key={gy} x1="0" y1={gy} x2="832" y2={gy} stroke="rgba(243,239,230,0.12)" strokeWidth="1.5" strokeDasharray="6 10" />
                ))}
                <line x1="0" y1="242" x2="832" y2="242" stroke="rgba(243,239,230,0.28)" strokeWidth="2" />

                {/* Filled mountain elevation area */}
                <path
                  d="M 8 242 L 8 224 C 130 218, 210 185, 310 176 C 420 166, 510 105, 625 84 C 710 68, 765 56, 808 38 L 808 242 Z"
                  fill="url(#elevFill)"
                  clipPath="url(#elevReveal)"
                />
                {/* Crisp elevation path */}
                <path
                  d="M 8 224 C 130 218, 210 185, 310 176 C 420 166, 510 105, 625 84 C 710 68, 765 56, 808 38"
                  fill="none"
                  stroke="url(#elevStroke)"
                  strokeWidth="6"
                  strokeLinecap="round"
                  clipPath="url(#elevReveal)"
                />

                {/* Dynamic axis markers derived from fromNum..toNum */}
                {axisMarkers.map((m) => (
                  <text key={m.lbl} x={m.x} y="274" fill={m.isPeak ? PALETTE.vermilion : PALETTE.stone} fontFamily={FONTS.mono} fontSize="18" fontWeight="700">
                    {m.lbl}
                  </text>
                ))}

                {/* Pulsing summit collapse beacon */}
                {climb > 0.88 && (
                  <>
                    <circle cx="808" cy="38" r={26 + Math.sin(frame / 4) * 7} fill="rgba(230,57,70,0.28)" />
                    <circle cx="808" cy="38" r="10" fill={PALETTE.vermilion} stroke={PALETTE.cream} strokeWidth="3.5" />
                  </>
                )}
              </svg>
            </div>

            {/* Hero Focal Scale Number (Passes Squint Test Instantly) */}
            <div style={{ transform: cam.fgTransform }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'baseline',
                  gap: 20,
                  transform: `scale(${(0.92 + Math.max(0, numPop) * 0.08).toFixed(4)})`,
                  transformOrigin: 'left bottom',
                }}
              >
                <div style={{ position: 'relative', display: 'inline-block', padding: '0 14px' }}>
                  <span style={{ fontFamily: FONTS.display, fontSize: 220, lineHeight: 0.84, color: PALETTE.cream, fontVariantNumeric: 'tabular-nums' }}>
                    {numVal}
                  </span>
                  <HandDrawnMarker kind="circle" color={PALETTE.vermilion} local={local} delay={peakFrame - 8} width={370} height={195} strokeWidth={8} />
                </div>
                {beat.unit && <span style={{ fontFamily: FONTS.display, fontSize: 88, color: PALETTE.vermilion }}>{beat.unit}</span>}
              </div>

              <div style={{ marginTop: 18 }}>
                <StaggerMask local={local} order={2} step={6}>
                  <div style={{ fontFamily: FONTS.display, fontSize: 80, lineHeight: 0.94, color: PALETTE.cream, textTransform: 'uppercase' }}>
                    {beat.title ?? 'TITIK BALIK'}
                  </div>
                </StaggerMask>
              </div>

              {beat.subtitle && (
                <div style={{ marginTop: 10 }}>
                  <StaggerMask local={local} order={3} step={6}>
                    <div style={{ fontFamily: FONTS.sans, fontSize: 28, fontWeight: 600, color: PALETTE.stone, lineHeight: 1.4 }}>
                      {beat.subtitle}
                    </div>
                  </StaggerMask>
                </div>
              )}
            </div>
          </div>
        </AbsoluteFill>
      </BurstShutterBlur>
    </AbsoluteFill>
  );
};

/**
 * 4. EDITORIAL ARCHIVAL PAPER QUOTE (`editorial-paper-quote`)
 * Refined Johnny Harris editorial paper card over warm blurred wooden-window atmosphere.
 * Integrated sepia ink cup line-art inside paper (ZERO mismatched glossy PNG sticker or jagged zig-zag!).
 */
export const EditorialPaperQuote: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
}> = ({ beat, local, total }) => {
  const frame = useCurrentFrame();
  const cam = useEditorialCamera(local, total, 'paper');
  const bgUrl = resolveAsset(beat.bgSrc);

  const sheetIn = anticipateIn(local, 2, 20);
  const markSweep = interpolate(local, [14, 38], [0, 100], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: MOTION_CURVES.expoOut,
  });

  return (
    <AbsoluteFill style={{ zIndex: 34, opacity: cam.opacity, overflow: 'hidden', background: PALETTE.charcoal }}>
      <BurstShutterBlur local={local} total={total}>
        {bgUrl && (
          <AbsoluteFill style={{ transform: cam.bgTransform }}>
            <Img
              src={bgUrl}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                filter: 'blur(4px) brightness(0.56) sepia(0.18)',
              }}
            />
          </AbsoluteFill>
        )}
        <AbsoluteFill style={{ background: 'radial-gradient(circle at 50% 44%, rgba(17,18,20,0.2) 0%, rgba(17,18,20,0.78) 100%)' }} />
        <WarmFilmMotes color={PALETTE.gold} count={10} />

        {/* Centered Strictly Inside Golden Safe Canvas (y: 430..1210, x: 88..920) */}
        <div
          style={{
            position: 'absolute',
            left: GOLDEN_SAFE.left,
            right: 1080 - GOLDEN_SAFE.right,
            top: 470,
            transform: `${cam.midTransform} translateY(${((1 - sheetIn) * 65).toFixed(1)}px) rotate(${(-0.9 + Math.sin(frame / 45) * 0.28).toFixed(2)}deg)`,
            background: '#F4EFE5',
            borderRadius: 6,
            padding: '50px 52px 54px',
            boxShadow: '0 32px 72px rgba(0, 0, 0, 0.58), 0 0 0 1px rgba(24,21,18,0.08)',
          }}
        >
          {/* Editorial fine left margin rule */}
          <div style={{ position: 'absolute', left: 26, top: 28, bottom: 28, width: 2, background: 'rgba(230,57,70,0.28)' }} />

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <div style={{ width: 32, height: 3, background: PALETTE.vermilion }} />
              <span style={{ fontFamily: FONTS.mono, fontSize: 18, fontWeight: 800, letterSpacing: '0.12em', color: PALETTE.vermilion }}>
                {beat.author ?? beat.tag ?? 'CATATAN'}
              </span>
            </div>
            {beat.iconifyIcon ? (
              <IconifyIcon icon={beat.iconifyIcon} width={48} height={48} color="#292524" style={{ opacity: 0.78 }} />
            ) : beat.visual === 'no-smoke' ? (
              <svg width="56" height="56" viewBox="0 0 56 56" style={{ opacity: 0.72 }}>
                <path d={`M 20 18 Q ${17 + Math.sin(frame / 10) * 4} 11, 21 5`} fill="none" stroke="#78716C" strokeWidth="2.2" strokeLinecap="round" />
                <path d={`M 30 17 Q ${33 + Math.cos(frame / 9) * 4} 10, 29 4`} fill="none" stroke="#78716C" strokeWidth="2.2" strokeLinecap="round" />
                <path d="M 10 24 L 40 24 L 37 44 C 36 48, 32 50, 25 50 C 18 50, 14 48, 13 44 Z" fill="none" stroke="#292524" strokeWidth="2.5" strokeLinejoin="round" />
                <path d="M 40 28 C 47 28, 48 39, 39 40" fill="none" stroke="#292524" strokeWidth="2.5" strokeLinecap="round" />
              </svg>
            ) : (
              <IconifyIcon icon="ph:quotes-duotone" width={46} height={46} color="#78716C" style={{ opacity: 0.72 }} />
            )}
          </div>

          <div style={{ fontFamily: FONTS.serif, fontStyle: 'italic', fontSize: 54, lineHeight: 1.26, color: '#1A1816' }}>
            “{beat.title}
            {beat.highlightPhrase ? (
              <>
                {' '}
                <span style={{ position: 'relative', display: 'inline-block', padding: '0 10px' }}>
                  <span
                    style={{
                      position: 'absolute',
                      left: 0,
                      bottom: 6,
                      height: '46%',
                      width: `${markSweep}%`,
                      background: PALETTE.gold,
                      zIndex: 0,
                      borderRadius: 4,
                    }}
                  />
                  <span style={{ position: 'relative', zIndex: 1, fontWeight: 700 }}>{beat.highlightPhrase}”</span>
                </span>
              </>
            ) : (
              '”'
            )}
          </div>

          {beat.subtitle && (
            <div style={{ marginTop: 22 }}>
              <StaggerMask local={local} order={2} step={6}>
                <div style={{ fontFamily: FONTS.sans, fontSize: 26, fontWeight: 600, color: '#57534E', lineHeight: 1.42 }}>
                  {beat.subtitle}
                </div>
              </StaggerMask>
            </div>
          )}
        </div>
      </BurstShutterBlur>
    </AbsoluteFill>
  );
};

/**
 * 5. EDITORIAL OPTICAL RACK-FOCUS DIAL (`editorial-rack-dial`)
 * Seamless optical rack-focus over live 60fps speaker + precision calibrated radial medical dial.
 */
export const EditorialRackDial: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
}> = ({ beat, local, total }) => {
  const frame = useCurrentFrame();
  const cam = useEditorialCamera(local, total, 'dial');
  const depth = cam.enter * (1 - cam.exit);
  const blurPx = interpolate(depth, [0, 1], [0, 16]);

  const drop = interpolate(local, [7, Math.min(54, total * 0.54)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: MOTION_CURVES.dramaticS,
  });
  const numVal = Math.round(interpolate(drop, [0, 1], [beat.fromNum ?? 62, beat.toNum ?? 41]));
  const frac = interpolate(drop, [0, 1], [0.76, 0.28]) + Math.sin(frame / 14) * 0.008;
  const arcColor = drop > 0.45 ? PALETTE.vermilion : PALETTE.emerald;
  const dialPop = anticipateIn(local, 2, 18);

  const ticks = Array.from({ length: 19 }).map((_, idx) => {
    const a = (-180 + idx * 10) * (Math.PI / 180);
    const r1 = 248;
    const r2 = idx % 3 === 0 ? 224 : 235;
    return {
      x1: 320 + Math.cos(a) * r1,
      y1: 310 + Math.sin(a) * r1,
      x2: 320 + Math.cos(a) * r2,
      y2: 310 + Math.sin(a) * r2,
      major: idx % 3 === 0,
    };
  });

  return (
    <AbsoluteFill style={{ zIndex: 34, overflow: 'hidden' }}>
      <AbsoluteFill
        style={{
          backdropFilter: `blur(${blurPx.toFixed(1)}px) brightness(${(1 - depth * 0.5).toFixed(2)}) saturate(${(1 - depth * 0.25).toFixed(2)})`,
          WebkitBackdropFilter: `blur(${blurPx.toFixed(1)}px) brightness(${(1 - depth * 0.5).toFixed(2)})`,
          background: `radial-gradient(circle at 50% 42%, rgba(17,18,20,${(depth * 0.34).toFixed(2)}) 0%, rgba(17,18,20,${(depth * 0.82).toFixed(2)}) 100%)`,
        }}
      />

      <AbsoluteFill style={{ opacity: cam.opacity }}>
        <div
          style={{
            position: 'absolute',
            left: GOLDEN_SAFE.left,
            right: 1080 - GOLDEN_SAFE.right,
            top: 360,
            bottom: 560,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 22,
            textAlign: 'center',
            transform: `${cam.midTransform} scale(${(0.9 + Math.max(0, dialPop) * 0.1).toFixed(4)})`,
          }}
        >
          <div style={{ position: 'relative', width: 640, height: 350, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
            <svg width="640" height="350" viewBox="0 0 640 350" style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
              {ticks.map((t, i) => (
                <line
                  key={i}
                  x1={t.x1}
                  y1={t.y1}
                  x2={t.x2}
                  y2={t.y2}
                  stroke={t.major ? 'rgba(243,239,230,0.45)' : 'rgba(243,239,230,0.18)'}
                  strokeWidth={t.major ? 3 : 2}
                  strokeLinecap="round"
                />
              ))}
              <path d="M 48 310 A 272 272 0 0 1 592 310" fill="none" stroke="rgba(243,239,230,0.14)" strokeWidth="26" strokeLinecap="round" />
              <path
                d="M 48 310 A 272 272 0 0 1 592 310"
                fill="none"
                stroke={arcColor}
                strokeWidth="26"
                strokeLinecap="round"
                strokeDasharray="855"
                strokeDashoffset={855 * (1 - frac)}
              />
            </svg>

            <div style={{ position: 'relative', padding: '0 28px', marginBottom: 8, transform: cam.fgTransform }}>
              <div style={{ fontFamily: FONTS.display, fontSize: 210, lineHeight: 0.84, color: PALETTE.cream, fontVariantNumeric: 'tabular-nums' }}>
                {numVal}
              </div>
              <HandDrawnMarker kind="circle" color={PALETTE.vermilion} local={local} delay={40} width={255} height={170} strokeWidth={8} />
            </div>
          </div>

          <StaggerMask local={local} order={1} step={5}>
            <div style={{ fontFamily: FONTS.mono, fontSize: 22, fontWeight: 800, letterSpacing: '0.16em', color: PALETTE.stone }}>
              {beat.unit ?? 'INDEKS'}{beat.tag ? ` · ${beat.tag}` : ''}
            </div>
          </StaggerMask>

          <StaggerMask local={local} order={2} step={6}>
            <div style={{ fontFamily: FONTS.display, fontSize: 88, lineHeight: 0.94, color: PALETTE.vermilion, textTransform: 'uppercase' }}>
              {beat.title ?? 'ZONA KRITIS'}
            </div>
          </StaggerMask>

          {beat.subtitle && (
            <StaggerMask local={local} order={3} step={6}>
              <div style={{ fontFamily: FONTS.sans, fontSize: 28, fontWeight: 600, color: PALETTE.cream, maxWidth: 680, lineHeight: 1.4 }}>
                {beat.subtitle}
              </div>
            </StaggerMask>
          )}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/**
 * 6. EDITORIAL X-RAY FILM LIGHTBOX (`editorial-xray-film`)
 * Homogenizes translucent 3D lungs directly onto the backlit lightbox (mixBlendMode screen)
 * + clean documentary editorial verdict strictly inside Golden Safe Zone — ZERO iOS toggle slop!
 */
export const EditorialXrayFilm: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
}> = ({ beat, local, total }) => {
  const frame = useCurrentFrame();
  const cam = useEditorialCamera(local, total, 'xray2');
  const bgUrl = resolveAsset(beat.bgSrc);
  const propUrl = resolveAsset(beat.propSrc);

  const strikeFrame = Math.round(total * 0.38);
  const revealFrame = Math.round(total * 0.46);
  const scanY = interpolate(local, [4, strikeFrame], [8, 92], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const isRevealed = local >= revealFrame;
  const breathe = 1 + Math.sin(frame / 16) * 0.022;
  const revealProg = staggeredReveal(local - revealFrame, 0, 0, 16);

  return (
    <AbsoluteFill style={{ zIndex: 34, opacity: cam.opacity, overflow: 'hidden', background: '#0B1014' }}>
      <BurstShutterBlur local={local} total={total}>
        {bgUrl && (
          <AbsoluteFill style={{ transform: cam.bgTransform }}>
            <Img
              src={bgUrl}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                filter: 'brightness(0.76) contrast(1.08) saturate(0.8)',
              }}
            />
          </AbsoluteFill>
        )}
        <AbsoluteFill
          style={{
            background: isRevealed
              ? 'radial-gradient(circle at 50% 42%, rgba(230,57,70,0.18) 0%, rgba(11,16,20,0.74) 64%, rgba(11,16,20,0.96) 100%)'
              : 'linear-gradient(180deg, rgba(11,16,20,0.46) 0%, rgba(11,16,20,0.18) 44%, rgba(11,16,20,0.92) 82%)',
          }}
        />

        {/* Upper-Mid Golden Stage: Lungs optically blended into the backlit lightbox */}
        <div
          style={{
            position: 'absolute',
            left: GOLDEN_SAFE.left,
            right: 1080 - GOLDEN_SAFE.right,
            top: 340,
            height: 510,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transform: cam.midTransform,
          }}
        >
          {propUrl && (
            <Img
              src={propUrl}
              style={{
                width: 470,
                height: 470,
                objectFit: 'contain',
                mixBlendMode: 'screen',
                opacity: 0.92,
                transform: `scale(${breathe.toFixed(4)})`,
                filter: isRevealed
                  ? 'contrast(1.18) saturate(1.35) drop-shadow(0 0 36px rgba(230,57,70,0.52))'
                  : 'grayscale(0.35) contrast(1.12) brightness(1.06) drop-shadow(0 0 28px rgba(147,197,253,0.4))',
              }}
            />
          )}
          {!isRevealed && (
            <div
              style={{
                position: 'absolute',
                left: 110,
                right: 110,
                top: `${scanY}%`,
                height: 3,
                background: 'linear-gradient(90deg, transparent, #93C5FD, #FFFFFF, #93C5FD, transparent)',
                boxShadow: '0 0 20px rgba(147,197,253,0.85)',
              }}
            />
          )}
        </div>

        {/* Lower Golden Anchor (y: 940..1310 — 100% ABOVE TikTok/Reels bottom UI!) */}
        <div
          style={{
            position: 'absolute',
            left: GOLDEN_SAFE.left,
            right: 1080 - GOLDEN_SAFE.right,
            top: 930,
            display: 'flex',
            flexDirection: 'column',
            gap: 20,
            transform: cam.fgTransform,
          }}
        >
          <div style={{ position: 'relative', display: 'inline-block', alignSelf: 'flex-start' }}>
            <span
              style={{
                fontFamily: FONTS.sans,
                fontSize: 38,
                fontWeight: 700,
                color: local >= strikeFrame ? 'rgba(180,174,166,0.52)' : PALETTE.cream,
              }}
            >
              {beat.leftTitle ?? 'YANG TERLIHAT'}
            </span>
            {local >= strikeFrame && (
              <HandDrawnMarker kind="strike" color={PALETTE.vermilion} local={local} delay={strikeFrame} width={460} strokeWidth={8} />
            )}
          </div>

          <div style={{ width: '100%', height: 1.5, background: 'rgba(243,239,230,0.18)' }} />

          <div style={{ overflow: 'hidden' }}>
            <div
              style={{
                fontFamily: FONTS.display,
                fontSize: 88,
                lineHeight: 0.94,
                color: PALETTE.vermilion,
                textTransform: 'uppercase',
                transform: `translateY(${((1 - revealProg) * 105).toFixed(1)}%)`,
                opacity: Math.min(1, revealProg * 1.5),
              }}
            >
              {beat.rightTitle ?? 'FAKTA NYATA'}
            </div>
          </div>

          {beat.rightDetail && isRevealed && (
            <div
              style={{
                fontFamily: FONTS.sans,
                fontSize: 27,
                fontWeight: 600,
                color: PALETTE.cream,
                lineHeight: 1.4,
                opacity: staggeredReveal(local - revealFrame, 1, 5, 14),
              }}
            >
              {beat.rightDetail}
            </div>
          )}
        </div>
      </BurstShutterBlur>
    </AbsoluteFill>
  );
};

/**
 * 7. EDITORIAL HABIT BREAK (`editorial-habit-break`)
 * Minimal monochrome cream vector cigarette snapping with emerald slash over live speaker (y: 930..1130).
 * Replaces awkward giant photorealistic cigarette sticker floating across speaker's jeans!
 */
export const EditorialHabitBreak: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
}> = ({ beat, local, total }) => {
  const enter = staggeredReveal(local, 0, 0, 13);
  const exit = exitRamp(local, total, 8);
  const snap = interpolate(local, [12, 28], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: MOTION_CURVES.overshoot,
  });
  const txt = staggeredReveal(local, 2, 6, 14);
  const leftRot = -snap * 16;
  const rightRot = snap * 18;
  const gap = snap * 20;

  return (
    <div
      style={{
        position: 'absolute',
        left: GOLDEN_SAFE.left,
        right: 1080 - GOLDEN_SAFE.right,
        top: 935,
        zIndex: 26,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 18,
        opacity: Math.min(enter * 1.5, 1 - exit),
        transform: `translateY(${((1 - enter) * 28).toFixed(1)}px)`,
        pointerEvents: 'none',
        filter: 'drop-shadow(0 8px 24px rgba(0,0,0,0.88))',
      }}
    >
      {/* Cohesive minimal archival-cream editorial line-art cigarette snapping cleanly */}
      <svg width="360" height="84" viewBox="0 0 360 84" style={{ overflow: 'visible' }}>
        <g transform={`translate(${-gap}, 0) rotate(${leftRot}, 172, 42)`}>
          <rect x="44" y="30" width="54" height="22" rx="3" fill={PALETTE.amber} />
          <rect x="98" y="30" width="76" height="22" fill={PALETTE.cream} />
        </g>
        <g transform={`translate(${gap}, 0) rotate(${rightRot}, 188, 42)`}>
          <rect x="184" y="30" width="122" height="22" fill={PALETTE.cream} />
          <rect x="306" y="30" width="12" height="22" rx="2" fill={snap > 0.5 ? '#64748B' : PALETTE.vermilion} />
        </g>
        {snap > 0.25 && (
          <path
            d="M 150 72 L 210 10"
            fill="none"
            stroke={PALETTE.emerald}
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray="100"
            strokeDashoffset={100 * (1 - Math.min(1, (snap - 0.25) * 1.8))}
          />
        )}
      </svg>

      <div style={{ overflow: 'hidden' }}>
        <div
          style={{
            fontFamily: FONTS.display,
            fontSize: 64,
            lineHeight: 0.94,
            letterSpacing: '0.04em',
            color: PALETTE.cream,
            textTransform: 'uppercase',
            transform: `translateY(${((1 - txt) * 105).toFixed(1)}%)`,
          }}
        >
          <span style={{ color: PALETTE.emerald }}>● </span>
          {beat.title ?? 'BERHENTI TOTAL'}
        </div>
      </div>
    </div>
  );
};

/**
 * 8. EDITORIAL VICTORY CHRONOMETER (`editorial-victory-chrono`)
 * Cohesive Netflix Sports Documentary finale — ZERO green-wall square clash, ZERO neon lime web pill!
 * Strictly structured on Vertical Rule-of-Thirds inside Golden Safe Canvas (y: 300..1320).
 */
export const EditorialVictoryChrono: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
}> = ({ beat, local, total }) => {
  const cam = useEditorialCamera(local, total, 'chrono');
  const bgUrl = resolveAsset(beat.bgSrc);

  const lineSweep = interpolate(local, [4, 34], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: MOTION_CURVES.expoOut,
  });
  const dialSweep = interpolate(local, [8, Math.min(58, total * 0.5)], [0, 0.94], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: MOTION_CURVES.dramaticS,
  });
  const numPop = anticipateIn(local, 10, 20);
  const timeMatch = beat.targetTime?.match(/^(\d+):(\d{2})$/);
  const targetSecs = timeMatch ? Number(timeMatch[1]) * 60 + Number(timeMatch[2]) : null;
  let centerDisplay: string;
  if (targetSecs !== null) {
    const shown = Math.round(interpolate(dialSweep, [0, 0.94], [Math.round(targetSecs * 0.5), targetSecs]));
    const mm = Math.floor(shown / 60);
    const ss = String(shown % 60).padStart(2, '0');
    centerDisplay = dialSweep >= 0.93 ? beat.targetTime! : `${mm}:${ss}`;
  } else if (beat.toNum !== undefined) {
    const shown = Math.round(interpolate(dialSweep, [0, 0.94], [beat.fromNum ?? 0, beat.toNum]));
    centerDisplay = `${beat.prefix ?? ''}${shown}${beat.unit ?? ''}`;
  } else {
    centerDisplay = beat.targetTime ?? '100%';
  }

  const dialTicks = Array.from({ length: 60 }).map((_, i) => {
    const a = (i * 6 - 90) * (Math.PI / 180);
    const major = i % 5 === 0;
    const r1 = 212;
    const r2 = major ? 192 : 202;
    return {
      x1: 230 + Math.cos(a) * r1,
      y1: 230 + Math.sin(a) * r1,
      x2: 230 + Math.cos(a) * r2,
      y2: 230 + Math.sin(a) * r2,
      major,
    };
  });

  return (
    <AbsoluteFill style={{ zIndex: 34, opacity: cam.opacity, overflow: 'hidden', background: '#0A120F' }}>
      <BurstShutterBlur local={local} total={total}>
        {bgUrl && (
          <AbsoluteFill style={{ transform: cam.bgTransform }}>
            <Img
              src={bgUrl}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                filter: 'saturate(0.82) contrast(1.08) brightness(0.56)',
              }}
            />
          </AbsoluteFill>
        )}
        <AbsoluteFill
          style={{
            background:
              'linear-gradient(180deg, rgba(10,18,15,0.64) 0%, rgba(10,18,15,0.34) 44%, rgba(10,18,15,0.88) 78%, rgba(10,18,15,0.97) 100%)',
          }}
        />
        <WarmFilmMotes color={PALETTE.gold} count={14} />

        {/* Vertical Rule-of-Thirds Golden Safe Stack (y: 310..1310) */}
        <div
          style={{
            position: 'absolute',
            left: GOLDEN_SAFE.left,
            right: 1080 - GOLDEN_SAFE.right,
            top: 310,
            bottom: 580,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'space-between',
            textAlign: 'center',
            transform: cam.midTransform,
          }}
        >
          {/* TOP THIRD: Animated 6-Month Transformation Track */}
          <div style={{ width: '100%', paddingTop: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: FONTS.mono, fontSize: 18, fontWeight: 700, letterSpacing: '0.1em', marginBottom: 14 }}>
              <span style={{ color: PALETTE.stone }}>{beat.leftTitle ?? 'MULAI'}</span>
              <span style={{ color: PALETTE.gold }}>{beat.rightTitle ?? 'CAPAIAN'}</span>
            </div>
            <div style={{ position: 'relative', height: 4, background: 'rgba(243,239,230,0.18)', borderRadius: 4 }}>
              <div style={{ width: `${(lineSweep * 100).toFixed(1)}%`, height: '100%', background: `linear-gradient(90deg, ${PALETTE.emerald}, ${PALETTE.gold})`, borderRadius: 4 }} />
              <div style={{ position: 'absolute', left: `${(lineSweep * 100).toFixed(1)}%`, top: -6, width: 16, height: 16, borderRadius: '50%', background: PALETTE.gold, transform: 'translateX(-50%)', boxShadow: '0 0 18px rgba(233,196,106,0.85)' }} />
            </div>
          </div>

          {/* CENTER FOCAL HERO: Precision Editorial Chronometer framing 1:53 */}
          <div style={{ position: 'relative', width: 460, height: 460, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="460" height="460" viewBox="0 0 460 460" style={{ position: 'absolute', inset: 0 }}>
              {dialTicks.map((t, idx) => (
                <line
                  key={idx}
                  x1={t.x1}
                  y1={t.y1}
                  x2={t.x2}
                  y2={t.y2}
                  stroke={t.major ? 'rgba(243,239,230,0.5)' : 'rgba(243,239,230,0.16)'}
                  strokeWidth={t.major ? 2.5 : 1.5}
                />
              ))}
              <circle cx="230" cy="230" r="176" fill="none" stroke="rgba(243,239,230,0.12)" strokeWidth="10" />
              <circle
                cx="230"
                cy="230"
                r="176"
                fill="none"
                stroke={PALETTE.emerald}
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray="1106"
                strokeDashoffset={1106 * (1 - dialSweep)}
                transform="rotate(-90 230 230)"
              />
            </svg>

            <div style={{ transform: `${cam.fgTransform} scale(${(0.9 + Math.max(0, numPop) * 0.1).toFixed(4)})` }}>
              <div
                style={{
                  fontFamily: FONTS.display,
                  fontSize: 196,
                  lineHeight: 0.85,
                  color: PALETTE.cream,
                  fontVariantNumeric: 'tabular-nums',
                  textShadow: '0 10px 32px rgba(0,0,0,0.72)',
                }}
              >
                {centerDisplay}
              </div>
              <div style={{ fontFamily: FONTS.mono, fontSize: 19, fontWeight: 700, letterSpacing: '0.18em', color: PALETTE.gold, marginTop: 8 }}>
                {beat.tag ?? beat.unit ?? 'TARGET'}
              </div>
            </div>
          </div>

          {/* LOWER GOLDEN ANCHOR: Dignified Warm-Gold Badge & Closing Narrative */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18 }}>
            <StaggerMask local={local} order={2} step={7}>
              <div
                style={{
                  padding: '10px 30px',
                  border: `2px solid ${PALETTE.gold}`,
                  borderRadius: 6,
                  background: 'rgba(17, 18, 20, 0.55)',
                  fontFamily: FONTS.display,
                  fontSize: 52,
                  letterSpacing: '0.08em',
                  color: PALETTE.gold,
                }}
              >
                {beat.title ?? 'TERCAPAI'}
              </div>
            </StaggerMask>

            {beat.subtitle && (
              <StaggerMask local={local} order={3} step={7}>
                <div style={{ fontFamily: FONTS.sans, fontSize: 27, fontWeight: 600, color: PALETTE.cream, maxWidth: 680, lineHeight: 1.42 }}>
                  {beat.subtitle}
                </div>
              </StaggerMask>
            )}
          </div>
        </div>
      </BurstShutterBlur>
    </AbsoluteFill>
  );
};
