import React from 'react';
import { CameraMotionBlur } from '@remotion/motion-blur';
import { noise2D } from '@remotion/noise';
import {
  AbsoluteFill,
  Easing,
  interpolate,
  spring,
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

/**
 * Ordinary Folk / Ben Marriott Multi-Ribbon Angled Color-Sweep Transition Bridge.
 * Physically paints the live video away into the animated world (and sweeps cleanly back out),
 * eliminating the "pasted image on top of video" feel completely.
 */
const ColorSweepStage: React.FC<{
  local: number;
  total: number;
  ribbonA: string;
  ribbonB: string;
  bg: string;
  children: React.ReactNode;
}> = ({ local, total, ribbonA, ribbonB, bg, children }) => {
  const enter = interpolate(local, [0, 16], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: MOTION_CURVES.dramaticS,
  });
  const exit = exitRamp(local, total, 12);

  // Diagonal clip reveal of the world content synced tightly with the leading paint ribbons
  const contentIn = interpolate(local, [0, 15], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: MOTION_CURVES.dramaticS,
  });
  const contentOut = exitRamp(local, total, 11);
  // Leading edge position (0 -> 100%) so angled dual-tone ribbons ride EXACTLY on the wipe edge
  const edgeEnter = contentIn * 116;
  const edgeExit = contentOut * 116;
  const clipLeft = contentOut > 0 ? edgeExit : 0;
  const clipRight = contentIn < 1 ? Math.max(0, 100 - edgeEnter) : 0;

  const isBurst = local < 17 || local > total - 13;
  const stageScale = interpolate(enter, [0, 1], [1.07, 1.0]) * interpolate(exit, [0, 1], [1.0, 1.05]);

  const inner = (
    <AbsoluteFill style={{ zIndex: 34, overflow: 'hidden' }}>
      {/* Living World Container clipped cleanly right behind the leading paint ribbons */}
      <AbsoluteFill
        style={{
          background: bg,
          clipPath:
            clipRight > 0.2 || clipLeft > 0.2
              ? `polygon(${clipLeft}% 0%, ${100 - clipRight}% 0%, ${100 - clipRight - 14}% 100%, ${clipLeft - 14}% 100%)`
              : undefined,
          transform: `scale(${stageScale.toFixed(4)})`,
        }}
      >
        {children}
      </AbsoluteFill>

      {/* Leading Dual-Tone Paint Ribbons riding directly on the entry wipe edge */}
      {local < 17 && (
        <>
          <div
            style={{
              position: 'absolute',
              top: -220,
              bottom: -220,
              width: 240,
              left: `${(edgeEnter - 12).toFixed(1)}%`,
              background: ribbonA,
              transform: 'skewX(-10deg)',
              boxShadow: '0 0 42px rgba(0,0,0,0.32)',
              pointerEvents: 'none',
            }}
          />
          <div
            style={{
              position: 'absolute',
              top: -220,
              bottom: -220,
              width: 110,
              left: `${(edgeEnter + 4).toFixed(1)}%`,
              background: ribbonB,
              transform: 'skewX(-10deg)',
              pointerEvents: 'none',
            }}
          />
        </>
      )}

      {/* Exit Paint Ribbon riding directly on the exit wipe edge */}
      {local >= total - 12 && (
        <div
          style={{
            position: 'absolute',
            top: -220,
            bottom: -220,
            width: 260,
            left: `${(edgeExit - 18).toFixed(1)}%`,
            background: ribbonA,
            transform: 'skewX(-10deg)',
            pointerEvents: 'none',
          }}
        />
      )}
    </AbsoluteFill>
  );

  if (!isBurst) return inner;
  return (
    <CameraMotionBlur shutterAngle={150} samples={4}>
      {inner}
    </CameraMotionBlur>
  );
};

/**
 * 1. LIVING CYCLING SUNSET WORLD (`world-cycling-collapse`)
 * Zero static JPEG! Vibrant indigo-to-coral-gold sunset sky, scrolling parallax mountain ranges,
 * moving asphalt road lanes, animated vector road cyclist with spinning spoked wheels & pumping pedals,
 * live odometer climbing 0 -> 280 KM, then dramatic heart-shock collapse pulse!
 */
export const WorldCyclingCollapse: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
  fps: number;
}> = ({ beat, local, total, fps }) => {
  const frame = useCurrentFrame();
  const peakFrame = Math.min(64, Math.round(total * 0.56));
  const isCollapsed = local >= peakFrame;

  const progress = interpolate(local, [4, peakFrame], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: MOTION_CURVES.dramaticS,
  });
  const numVal = Math.round(interpolate(progress, [0, 1], [beat.fromNum ?? 0, beat.toNum ?? 280]));

  // Wheel rotation & scrolling speed decelerate smoothly when hitting collapse at peakFrame
  const wheelAngle = isCollapsed
    ? peakFrame * 24 + interpolate(local - peakFrame, [0, 22], [0, 95], { extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) })
    : local * 24;
  const roadScroll = isCollapsed
    ? peakFrame * 34 + interpolate(local - peakFrame, [0, 22], [0, 130], { extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) })
    : local * 34;
  const hillBackScroll = (roadScroll * 0.12) % 1080;
  const hillMidScroll = (roadScroll * 0.34) % 1080;

  const pedalRad = (wheelAngle * Math.PI) / 180;
  const pedalX = Math.cos(pedalRad) * 26;
  const pedalY = Math.sin(pedalRad) * 26;
  const bikeBob = isCollapsed ? 0 : Math.sin(pedalRad * 2) * 4;
  const bikeTilt = isCollapsed
    ? interpolate(local - peakFrame, [0, 12], [-4, 14], { extrapolateRight: 'clamp', easing: MOTION_CURVES.overshoot })
    : -6 + Math.sin(frame / 10) * 1.2;

  const shockShake =
    isCollapsed && local < peakFrame + 16
      ? Math.sin((local - peakFrame) * 4.2) * Math.exp(-(local - peakFrame) * 0.24) * 14
      : 0;
  const shockRing = isCollapsed
    ? interpolate(local - peakFrame, [0, 26], [0, 1], { extrapolateRight: 'clamp', easing: MOTION_CURVES.expoOut })
    : 0;

  const headlineIn = staggeredReveal(local, 2, 6, 15);
  const subIn = staggeredReveal(local, 3, 6, 15);
  const numScale = anticipateIn(local, 6, 18);

  return (
    <ColorSweepStage
      local={local}
      total={total}
      ribbonA="#F97316"
      ribbonB="#FB7185"
      bg="linear-gradient(180deg, #1E1B4B 0%, #6D28D9 22%, #BE185D 48%, #F97316 74%, #FDE047 100%)"
    >
      <AbsoluteFill style={{ transform: `translateX(${shockShake.toFixed(1)}px)` }}>
        {/* Glowing Setting Sun & Warm Atmospheric Rays */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 410 + noise2D('sun', frame / 90, 0) * 12,
            width: 440,
            height: 440,
            borderRadius: '50%',
            transform: 'translateX(-50%)',
            background: 'radial-gradient(circle, #FEF08A 0%, #FB923C 52%, rgba(251,146,60,0) 76%)',
            opacity: 0.92,
          }}
        />

        {/* Scrolling Parallax Illustrated Mountain Ranges (Kurzgesagt / Ordinary Folk style) */}
        <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }}>
          {/* Distant Indigo Mountain Range (slow parallax) */}
          <g transform={`translate(${-hillBackScroll}, 0)`}>
            {[0, 1080].map((ox) => (
              <path
                key={ox}
                d={`M ${ox} 920 L ${ox + 180} 670 L ${ox + 390} 790 L ${ox + 640} 610 L ${ox + 890} 760 L ${ox + 1080} 680 L ${ox + 1080} 1120 L ${ox} 1120 Z`}
                fill="#312E81"
                opacity="0.78"
              />
            ))}
          </g>

          {/* Mid-Ground Plum/Burgundy Hills (medium parallax) */}
          <g transform={`translate(${-hillMidScroll}, 0)`}>
            {[0, 1080].map((ox) => (
              <path
                key={ox}
                d={`M ${ox} 960 Q ${ox + 220} 770, ${ox + 460} 875 T ${ox + 940} 810 L ${ox + 1080} 855 L ${ox + 1080} 1180 L ${ox} 1180 Z`}
                fill="#4C1D48"
              />
            ))}
          </g>

          {/* Dynamic Moving Asphalt Road Surface */}
          <path d="M 0 960 L 1080 870 L 1080 1920 L 0 1920 Z" fill="#181824" />
          <path d="M 0 960 L 1080 870 L 1080 890 L 0 980 Z" fill="#FB923C" opacity="0.55" />

          {/* Racing Road Dashed Centerline */}
          <g transform="rotate(-4.8 540 940)">
            {Array.from({ length: 12 }).map((_, i) => {
              const x = (((i * 150 - roadScroll) % 1800) + 1800) % 1800 - 240;
              return <rect key={i} x={x} y="975" width="76" height="10" rx="5" fill="#FDE047" opacity="0.72" />;
            })}
          </g>

          {/* Speed Wind Streaks behind Cyclist */}
          {!isCollapsed &&
            [0, 1, 2, 3].map((i) => {
              const wx = (((900 - frame * (28 + i * 7) + i * 290) % 1180) + 1180) % 1180 - 100;
              const wy = 640 + i * 68;
              return <line key={i} x1={wx} y1={wy} x2={wx + 115} y2={wy - 8} stroke="#FEF08A" strokeOpacity="0.48" strokeWidth="4" strokeLinecap="round" />;
            })}

          {/* ANIMATED VECTOR ROAD CYCLIST (Spinning Spoked Wheels + Pumping Legs!) */}
          <g transform={`translate(490, ${845 + bikeBob}) rotate(${bikeTilt})`}>
            {/* Contact shadow on road */}
            <ellipse cx="10" cy="108" rx="145" ry="16" fill="rgba(0,0,0,0.52)" />

            {/* Rear & Front Spinning Spoked Wheels */}
            {[-92, 108].map((wx, wi) => (
              <g key={wi} transform={`translate(${wx}, 42)`}>
                <circle r="60" fill="none" stroke="#F8FAFC" strokeWidth="11" />
                <circle r="52" fill="none" stroke="#FB923C" strokeWidth="4" />
                <g transform={`rotate(${wheelAngle})`}>
                  {[0, 45, 90, 135].map((ang) => (
                    <line key={ang} x1="-50" y1="0" x2="50" y2="0" stroke="rgba(255,255,255,0.55)" strokeWidth="2.5" transform={`rotate(${ang})`} />
                  ))}
                </g>
                <circle r="8" fill="#FDE047" />
              </g>
            ))}

            {/* Sleek Carbon Racing Bike Frame */}
            <path d="M -92 42 L -6 42 L 66 -38 L -38 -42 Z" fill="none" stroke="#FF4D5E" strokeWidth="9" strokeLinejoin="round" />
            <line x1="-6" y1="42" x2="-46" y2="-66" stroke="#FF4D5E" strokeWidth="8" strokeLinecap="round" />
            <line x1="66" y1="-38" x2="108" y2="42" stroke="#F8FAFC" strokeWidth="8" strokeLinecap="round" />
            {/* Saddle + Aero Drop Handlebars */}
            <line x1="-66" y1="-68" x2="-26" y2="-68" stroke="#F8FAFC" strokeWidth="8" strokeLinecap="round" />
            <path d="M 60 -52 L 94 -52 C 110 -52, 112 -24, 90 -24" fill="none" stroke="#F8FAFC" strokeWidth="7" strokeLinecap="round" />

            {/* Stylized Cyclist Silhouette Pumping Pedals */}
            {/* Back leg */}
            <path
              d={`M -42 -72 L ${-18 - pedalX * 0.4} ${-10 - pedalY * 0.5} L ${-6 - pedalX} ${42 - pedalY}`}
              fill="none"
              stroke="#FCA5A5"
              strokeWidth="15"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Front leg */}
            <path
              d={`M -42 -72 L ${-8 + pedalX * 0.5} ${-8 + pedalY * 0.45} L ${-6 + pedalX} ${42 + pedalY}`}
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="16"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Torso leaning aero + Helmet + Arms */}
            <path d="M -44 -72 L 32 -128" fill="none" stroke="#FDE047" strokeWidth="26" strokeLinecap="round" />
            <path d="M 24 -122 L 88 -50" fill="none" stroke="#FFFFFF" strokeWidth="13" strokeLinecap="round" />
            <circle cx="58" cy="-148" r="24" fill="#FFFFFF" />
            <path d="M 38 -156 Q 60 -178, 86 -150 L 76 -142 Z" fill="#FF4D5E" />

            {/* Collapse Heartbeat Shockwave Ring bursting from Cyclist Chest at 280 KM */}
            {isCollapsed && (
              <>
                <circle cx="34" cy="-120" r={22 + shockRing * 240} fill="none" stroke="#FF2E43" strokeWidth={12 * (1 - shockRing)} opacity={1 - shockRing} />
                <circle cx="34" cy="-120" r={10 + shockRing * 150} fill="none" stroke="#FDE047" strokeWidth={8 * (1 - shockRing)} opacity={1 - shockRing} />
              </>
            )}
          </g>
        </svg>

        {/* GOLDEN SAFE TOP: Live Elevation Progress Bar */}
        <div style={{ position: 'absolute', left: GOLDEN_SAFE.left, right: 1080 - GOLDEN_SAFE.right, top: 270 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: FONTS.mono, fontSize: 19, fontWeight: 800, color: '#FEF3C7', marginBottom: 10 }}>
            <span>START · 0 KM</span>
            <span style={{ color: '#FDE047' }}>{numVal} / {beat.toNum ?? 280} KM</span>
          </div>
          <div style={{ height: 10, borderRadius: 99, background: 'rgba(255,255,255,0.2)', overflow: 'hidden' }}>
            <div style={{ width: `${(progress * 100).toFixed(1)}%`, height: '100%', background: 'linear-gradient(90deg, #FDE047, #FB923C, #EF4444)', borderRadius: 99 }} />
          </div>
        </div>

        {/* GOLDEN SAFE LOWER-MID: Giant Odometer + Collapse Callout (100% ABOVE bottom 510px UI!) */}
        <div style={{ position: 'absolute', left: GOLDEN_SAFE.left, right: 1080 - GOLDEN_SAFE.right, top: 985 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'baseline',
              gap: 20,
              transform: `scale(${(0.9 + Math.max(0, numScale) * 0.1).toFixed(4)})`,
              transformOrigin: 'left bottom',
            }}
          >
            <div style={{ position: 'relative', display: 'inline-block', padding: '0 14px' }}>
              <span style={{ fontFamily: FONTS.display, fontSize: 215, lineHeight: 0.84, color: '#FFFFFF', fontVariantNumeric: 'tabular-nums', textShadow: '0 12px 34px rgba(0,0,0,0.55)' }}>
                {numVal}
              </span>
              <HandDrawnMarker kind="circle" color="#FF3B5C" local={local} delay={peakFrame - 8} width={370} height={190} strokeWidth={9} />
            </div>
            <span style={{ fontFamily: FONTS.display, fontSize: 90, color: '#FDE047' }}>{beat.unit ?? 'KM'}</span>
          </div>

          <div style={{ marginTop: 18, overflow: 'hidden' }}>
            <div
              style={{
                fontFamily: FONTS.display,
                fontSize: 82,
                lineHeight: 0.94,
                color: '#FF5A6E',
                textTransform: 'uppercase',
                transform: `translateY(${((1 - headlineIn) * 105).toFixed(1)}%)`,
              }}
            >
              {beat.title ?? 'COLLAPSE & PINGSAN'}
            </div>
          </div>

          {beat.subtitle && (
            <div style={{ marginTop: 8, overflow: 'hidden' }}>
              <div
                style={{
                  fontFamily: FONTS.sans,
                  fontSize: 28,
                  fontWeight: 600,
                  color: '#F1F5F9',
                  lineHeight: 1.38,
                  transform: `translateY(${((1 - subIn) * 105).toFixed(1)}%)`,
                }}
              >
                {beat.subtitle}
              </div>
            </div>
          )}
        </div>
      </AbsoluteFill>
    </ColorSweepStage>
  );
};

/**
 * 2. LIVING WARM RAINY TEA WORLD (`world-warm-tea`)
 * Rich honey-amber & warm cream animated scene: falling rain streaks outside window panes,
 * animated illustrated cup with rippling golden tea & rising organic steam curls,
 * kinetic editorial quote with sweeping golden marker!
 */
export const WorldWarmTea: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
  fps: number;
}> = ({ beat, local, total, fps }) => {
  const frame = useCurrentFrame();
  const cupPop = spring({ frame: Math.max(0, local - 6), fps, config: { damping: 12, stiffness: 170 } });
  const markSweep = interpolate(local, [14, 40], [0, 100], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: MOTION_CURVES.expoOut,
  });
  const quoteIn = staggeredReveal(local, 1, 6, 15);
  const subIn = staggeredReveal(local, 2, 7, 15);

  return (
    <ColorSweepStage
      local={local}
      total={total}
      ribbonA="#F59E0B"
      ribbonB="#FEF3C7"
      bg="linear-gradient(168deg, #FFFBEB 0%, #FEF3C7 48%, #FDE68A 100%)"
    >
      {/* Subtle Animated Rain Window Light Beams & Droplets */}
      <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
        {/* Warm diagonal sunlit window shafts */}
        <polygon points="120,0 540,0 1080,1040 1080,1520" fill="#F59E0B" opacity="0.09" />
        <polygon points="620,0 920,0 1080,460 1080,760" fill="#FFFFFF" opacity="0.28" />

        {/* Falling rain streaks outside softly visible */}
        {Array.from({ length: 18 }).map((_, i) => {
          const rx = ((i * 113 + 70) % 980) + 40;
          const ry = ((i * 210 + frame * (14 + (i % 4) * 3)) % 1920);
          return (
            <line
              key={i}
              x1={rx}
              y1={ry}
              x2={rx - 14}
              y2={ry + 44}
              stroke="#D97706"
              strokeOpacity="0.16"
              strokeWidth="3"
              strokeLinecap="round"
            />
          );
        })}
      </svg>

      {/* Golden Safe Vertical Stack (y: 280..1340) */}
      <div
        style={{
          position: 'absolute',
          left: GOLDEN_SAFE.left,
          right: 1080 - GOLDEN_SAFE.right,
          top: 290,
          bottom: 560,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: 32,
        }}
      >
        {/* LIVING ILLUSTRATED STEAMING GOLDEN TEA CUP (Rippling liquid + curling steam!) */}
        <div
          style={{
            alignSelf: 'center',
            transform: `scale(${(0.78 + cupPop * 0.22).toFixed(3)}) translateY(${Math.sin(frame / 16) * 6}px)`,
            opacity: Math.min(1, cupPop * 1.5),
          }}
        >
          <svg width="340" height="290" viewBox="0 0 340 290" style={{ overflow: 'visible' }}>
            {/* Rising curling organic steam ribbons */}
            {[0, 1, 2].map((s) => {
              const sx = 128 + s * 36;
              const phase = frame / 10 + s * 1.6;
              return (
                <path
                  key={s}
                  d={`M ${sx} 118 Q ${sx - 18 + Math.sin(phase) * 16} 76, ${sx + 8 + Math.cos(phase) * 14} 42 T ${sx + Math.sin(phase * 0.8) * 14} 4`}
                  fill="none"
                  stroke="#D97706"
                  strokeOpacity={0.34 + 0.16 * Math.sin(phase)}
                  strokeWidth={6 - s}
                  strokeLinecap="round"
                />
              );
            })}
            {/* Saucer shadow & terracotta saucer */}
            <ellipse cx="166" cy="256" rx="126" ry="20" fill="rgba(120,53,15,0.16)" />
            <ellipse cx="166" cy="244" rx="112" ry="18" fill="#FDE68A" stroke="#92400E" strokeWidth="5" />
            {/* Cup handle */}
            <path d="M 244 152 C 294 152, 294 218, 238 220" fill="none" stroke="#92400E" strokeWidth="14" strokeLinecap="round" />
            <path d="M 244 152 C 294 152, 294 218, 238 220" fill="none" stroke="#FFFBEB" strokeWidth="6" strokeLinecap="round" />
            {/* Ceramic cup body */}
            <path d="M 84 134 L 248 134 L 236 226 C 232 244, 204 252, 166 252 C 128 252, 100 244, 96 226 Z" fill="#FFFFFF" stroke="#92400E" strokeWidth="6" strokeLinejoin="round" />
            {/* Terracotta decorative band */}
            <path d="M 90 176 Q 166 190, 242 176" fill="none" stroke="#EA580C" strokeWidth="8" opacity="0.85" />
            {/* Glowing Amber Tea Surface with animated gentle ripple! */}
            <ellipse cx="166" cy="134" rx="82" ry="22" fill="#D97706" stroke="#92400E" strokeWidth="5" />
            <ellipse
              cx="166"
              cy="135"
              rx={46 + Math.sin(frame / 8) * 8}
              ry={9 + Math.sin(frame / 8) * 2}
              fill="none"
              stroke="#FEF08A"
              strokeWidth="3.5"
              opacity="0.7"
            />
          </svg>
        </div>

        {/* Playfair Italic Quote + Animated Honey-Gold Marker */}
        <div
          style={{
            fontFamily: FONTS.serif,
            fontStyle: 'italic',
            fontSize: 58,
            lineHeight: 1.24,
            color: '#1C1917',
            transform: `translateY(${((1 - quoteIn) * 32).toFixed(1)}px)`,
            opacity: quoteIn,
          }}
        >
          “{beat.title}
          {beat.highlightPhrase ? (
            <>
              {' '}
              <span style={{ position: 'relative', display: 'inline-block', padding: '0 12px' }}>
                <span
                  style={{
                    position: 'absolute',
                    left: 0,
                    bottom: 6,
                    height: '46%',
                    width: `${markSweep}%`,
                    background: '#F59E0B',
                    opacity: 0.65,
                    zIndex: 0,
                    borderRadius: 6,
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
          <div
            style={{
              fontFamily: FONTS.sans,
              fontSize: 28,
              fontWeight: 600,
              color: '#78350F',
              lineHeight: 1.4,
              transform: `translateY(${((1 - subIn) * 20).toFixed(1)}px)`,
              opacity: subIn,
            }}
          >
            {beat.subtitle}
          </div>
        )}

        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ width: 38, height: 4, background: '#EA580C', borderRadius: 2 }} />
          <span style={{ fontFamily: FONTS.mono, fontSize: 20, fontWeight: 800, color: '#EA580C', letterSpacing: '0.12em' }}>
            {beat.author ?? 'DR. TIRTA'}
          </span>
        </div>
      </div>
    </ColorSweepStage>
  );
};

/**
 * 3. LIVING LIQUID OXYGEN DRAIN WORLD (`world-oxygen-drain`)
 * Vibrant cobalt-to-coral Kurzgesagt/Ordinary-Folk animated oxygen chamber!
 * Animated wave-sloshing liquid inside bold lungs silhouette visibly drains 62% -> 41%
 * with rising bubbles & calibrated side scale!
 */
export const WorldOxygenDrain: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
}> = ({ beat, local, total }) => {
  const frame = useCurrentFrame();
  const drain = interpolate(local, [8, Math.min(62, total * 0.56)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: MOTION_CURVES.dramaticS,
  });
  const numVal = Math.round(interpolate(drain, [0, 1], [beat.fromNum ?? 62, beat.toNum ?? 41]));
  const liquidTopY = interpolate(drain, [0, 1], [150, 290]);
  const liquidColor = drain > 0.5 ? '#FB7185' : '#38BDF8';
  const liquidDeep = drain > 0.5 ? '#E11D48' : '#0284C7';
  const waveShift = (frame * 8) % 240;

  const headIn = staggeredReveal(local, 2, 6, 15);
  const subIn = staggeredReveal(local, 3, 6, 15);
  const numPop = anticipateIn(local, 6, 18);

  return (
    <ColorSweepStage
      local={local}
      total={total}
      ribbonA="#0284C7"
      ribbonB="#FB7185"
      bg="linear-gradient(170deg, #0C1B33 0%, #0F294A 48%, #1E1B3A 100%)"
    >
      {/* Floating Oxygen Bubbles rising gently across background */}
      <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
        {Array.from({ length: 16 }).map((_, i) => {
          const bx = ((i * 157 + 80) % 920) + 80;
          const by = ((1920 - ((frame * (2.6 + (i % 4) * 0.9) + i * 190) % 1920)));
          const r = 6 + (i % 4) * 5;
          return <circle key={i} cx={bx + Math.sin(frame / 18 + i) * 18} cy={by} r={r} fill="none" stroke={liquidColor} strokeOpacity="0.22" strokeWidth="2.5" />;
        })}
      </svg>

      {/* Golden Safe Stack (y: 270..1360) */}
      <div
        style={{
          position: 'absolute',
          left: GOLDEN_SAFE.left,
          right: 1080 - GOLDEN_SAFE.right,
          top: 280,
          bottom: 540,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 24,
          textAlign: 'center',
        }}
      >
        {/* LIVING ANIMATED LIQUID-DRAINING LUNGS VESSEL */}
        <svg width="520" height="440" viewBox="0 0 520 440" style={{ overflow: 'visible' }}>
          <defs>
            <clipPath id="lungsTankClip">
              {/* Left lung lobe */}
              <path d="M 235 128 C 165 110, 74 176, 62 290 C 52 385, 118 416, 178 402 C 218 392, 236 355, 236 300 Z" />
              {/* Right lung lobe */}
              <path d="M 285 128 C 355 110, 446 176, 458 290 C 468 385, 402 416, 342 402 C 302 392, 284 355, 284 300 Z" />
            </clipPath>
            <linearGradient id="oxyLiq" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={liquidColor} />
              <stop offset="100%" stopColor={liquidDeep} />
            </linearGradient>
          </defs>

          {/* Trachea + Glowing Oxygen Flow Particles rushing down */}
          <path d="M 260 20 L 260 142 M 260 128 L 210 175 M 260 128 L 310 175" fill="none" stroke="#93C5FD" strokeWidth="22" strokeLinecap="round" />
          {[0, 1, 2].map((b) => {
            const py = 24 + ((frame * 4 + b * 42) % 116);
            return <circle key={b} cx="260" cy={py} r="6" fill="#FFFFFF" opacity="0.85" />;
          })}

          {/* Glass Lungs Background Shell */}
          <g fill="rgba(255,255,255,0.08)" stroke="rgba(186,230,253,0.48)" strokeWidth="5">
            <path d="M 235 128 C 165 110, 74 176, 62 290 C 52 385, 118 416, 178 402 C 218 392, 236 355, 236 300 Z" />
            <path d="M 285 128 C 355 110, 446 176, 458 290 C 468 385, 402 416, 342 402 C 302 392, 284 355, 284 300 Z" />
          </g>

          {/* Sloshing Animated Liquid Wave Draining Inside Lungs! */}
          <g clipPath="url(#lungsTankClip)">
            <path
              d={`M ${-240 + waveShift} ${liquidTopY} Q ${-180 + waveShift} ${liquidTopY - 22}, ${-120 + waveShift} ${liquidTopY} T ${waveShift} ${liquidTopY} T ${120 + waveShift} ${liquidTopY} T ${240 + waveShift} ${liquidTopY} T ${360 + waveShift} ${liquidTopY} T ${480 + waveShift} ${liquidTopY} T ${600 + waveShift} ${liquidTopY} L 600 440 L -240 440 Z`}
              fill="url(#oxyLiq)"
            />
            {/* Rising bubbles inside liquid */}
            {[135, 185, 335, 390].map((bx, bi) => {
              const by = 410 - ((frame * (3 + bi * 0.7) + bi * 55) % Math.max(40, 410 - liquidTopY));
              return <circle key={bi} cx={bx} cy={by} r={5 + (bi % 2) * 3} fill="#FFFFFF" opacity="0.55" />;
            })}
          </g>

          {/* Outer crisp contour highlight */}
          <g fill="none" stroke={liquidColor} strokeWidth="6">
            <path d="M 235 128 C 165 110, 74 176, 62 290 C 52 385, 118 416, 178 402 C 218 392, 236 355, 236 300 Z" />
            <path d="M 285 128 C 355 110, 446 176, 458 290 C 468 385, 402 416, 342 402 C 302 392, 284 355, 284 300 Z" />
          </g>
        </svg>

        {/* Giant Kinetic Readout */}
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 18, transform: `scale(${(0.9 + Math.max(0, numPop) * 0.1).toFixed(4)})` }}>
          <div style={{ position: 'relative', display: 'inline-block', padding: '0 22px' }}>
            <span style={{ fontFamily: FONTS.display, fontSize: 196, lineHeight: 0.84, color: '#FFFFFF', fontVariantNumeric: 'tabular-nums' }}>
              {numVal}
            </span>
            <HandDrawnMarker kind="circle" color="#FB7185" local={local} delay={44} width={250} height={160} strokeWidth={8} />
          </div>
          <span style={{ fontFamily: FONTS.display, fontSize: 66, color: liquidColor }}>{beat.unit ?? 'VO2MAX'}</span>
        </div>

        <div style={{ overflow: 'hidden' }}>
          <div style={{ fontFamily: FONTS.display, fontSize: 84, lineHeight: 0.94, color: '#FB7185', textTransform: 'uppercase', transform: `translateY(${((1 - headIn) * 105).toFixed(1)}%)` }}>
            {beat.title ?? 'HANCUR LEBUR'}
          </div>
        </div>

        {beat.subtitle && (
          <div style={{ overflow: 'hidden' }}>
            <div style={{ fontFamily: FONTS.sans, fontSize: 28, fontWeight: 600, color: '#DBEAFE', maxWidth: 680, lineHeight: 1.4, transform: `translateY(${((1 - subIn) * 105).toFixed(1)}%)` }}>
              {beat.subtitle}
            </div>
          </div>
        )}
      </div>
    </ColorSweepStage>
  );
};

/**
 * 4. LIVING SWEEPING X-RAY -> SPIROMETRY SCANNER (`world-xray-scanner`)
 * Pure Vox × Ordinary Folk visual metaphor! A luminous vertical scanner bar physically sweeps across
 * breathing anatomical lungs: left side shows electric-cyan clean X-Ray ribs, right side erupts into
 * thermal coral-red pulsing inflamed bronchi + spirometry waveform collapse!
 */
export const WorldXrayScanner: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
}> = ({ beat, local, total }) => {
  const frame = useCurrentFrame();
  const scanStart = Math.round(total * 0.24);
  const scanEnd = Math.round(total * 0.62);
  // Scanner sweeps smoothly across lungs from right (100% cyan X-ray) to left (revealing 100% crimson spirometry!)
  const splitX = interpolate(local, [scanStart, scanEnd], [620, 40], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: MOTION_CURVES.dramaticS,
  });
  const revealRatio = interpolate(splitX, [40, 620], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const breathe = 1 + Math.sin(frame / 14) * 0.025;
  const isRevealed = revealRatio > 0.55;
  const revIn = staggeredReveal(local - Math.round((scanStart + scanEnd) * 0.5), 0, 0, 16);

  return (
    <ColorSweepStage
      local={local}
      total={total}
      ribbonA="#0EA5E9"
      ribbonB="#EF4444"
      bg="linear-gradient(172deg, #071929 0%, #0B253A 46%, #230F1A 100%)"
    >
      <div
        style={{
          position: 'absolute',
          left: GOLDEN_SAFE.left,
          right: 1080 - GOLDEN_SAFE.right,
          top: 280,
          bottom: 540,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: 32,
        }}
      >
        {/* LIVE DUAL-VISION ANATOMICAL LUNGS SCANNER (Electric Cyan X-Ray vs Thermal Red Bronchitis!) */}
        <div style={{ position: 'relative', width: 660, height: 500, alignSelf: 'center' }}>
          <svg width="660" height="500" viewBox="0 0 660 500" style={{ width: '100%', height: '100%', overflow: 'visible' }}>
            <defs>
              <clipPath id="xrayCyanSide">
                <rect x="0" y="0" width={splitX} height="500" />
              </clipPath>
              <clipPath id="spiroRedSide">
                <rect x={splitX} y="0" width={660 - splitX} height="500" />
              </clipPath>
            </defs>

            {/* SIDE A (LEFT OF SCANNER): Cool Electric-Cyan X-Ray Vision — looks clean */}
            <g clipPath="url(#xrayCyanSide)" transform={`translate(330, 250) scale(${breathe}) translate(-330, -250)`}>
              {/* Clean ribcage lines */}
              {[155, 205, 255, 305, 355].map((ry) => (
                <path key={ry} d={`M 120 ${ry} Q 330 ${ry - 24}, 540 ${ry}`} fill="none" stroke="rgba(186,230,253,0.28)" strokeWidth="10" strokeLinecap="round" />
              ))}
              {/* Spine & Trachea */}
              <line x1="330" y1="35" x2="330" y2="415" stroke="#7DD3FC" strokeWidth="18" strokeLinecap="round" opacity="0.45" />
              {/* Clean Cyan Lungs */}
              <path d="M 304 128 C 224 108, 128 182, 114 304 C 102 406, 174 440, 240 424 C 282 414, 304 374, 304 316 Z" fill="rgba(56,189,248,0.24)" stroke="#38BDF8" strokeWidth="6" />
              <path d="M 356 128 C 436 108, 532 182, 546 304 C 558 406, 486 440, 420 424 C 378 414, 356 374, 356 316 Z" fill="rgba(56,189,248,0.24)" stroke="#38BDF8" strokeWidth="6" />
              {/* Calm white clean bronchial lines */}
              <path d="M 330 60 L 330 165 M 330 155 L 250 225 L 195 280 M 250 225 L 245 315 M 330 155 L 410 225 L 465 280 M 410 225 L 415 315" fill="none" stroke="#E0F2FE" strokeWidth="8" strokeLinecap="round" />
            </g>

            {/* SIDE B (RIGHT OF SCANNER): Glowing Coral-Crimson Spirometry Thermal Truth! */}
            <g clipPath="url(#spiroRedSide)" transform={`translate(330, 250) scale(${breathe}) translate(-330, -250)`}>
              {/* Shrunken inflamed lungs */}
              <path d="M 306 146 C 234 134, 152 198, 144 302 C 136 388, 194 418, 250 404 C 286 394, 306 362, 306 310 Z" fill="rgba(239,68,68,0.34)" stroke="#FB7185" strokeWidth="6" />
              <path d="M 354 146 C 426 134, 508 198, 516 302 C 524 388, 466 418, 410 404 C 374 394, 354 362, 354 310 Z" fill="rgba(239,68,68,0.34)" stroke="#FB7185" strokeWidth="6" />
              {/* Swollen glowing orange-red bronchial tree */}
              <path d="M 330 60 L 330 165 M 330 155 L 254 222 L 204 276 M 254 222 L 248 312 M 330 155 L 406 222 L 456 276 M 406 222 L 412 312" fill="none" stroke="#F97316" strokeWidth="14" strokeLinecap="round" />
              {/* Pulsing inflammation warning nodes */}
              {[
                { x: 248, y: 230 },
                { x: 214, y: 292 },
                { x: 412, y: 230 },
                { x: 446, y: 292 },
              ].map((n, ni) => (
                <g key={ni}>
                  <circle cx={n.x} cy={n.y} r={22 + Math.sin(frame / 4 + ni) * 7} fill="rgba(239,68,68,0.42)" />
                  <circle cx={n.x} cy={n.y} r="8" fill="#FEF08A" stroke="#EF4444" strokeWidth="4" />
                </g>
              ))}
            </g>

            {/* Glowing Vertical Scanner Curtain Bar sweeping smoothly right-to-left */}
            <line
              x1={splitX}
              y1="20"
              x2={splitX}
              y2="475"
              stroke="#FFFFFF"
              strokeWidth="5"
              style={{ filter: 'drop-shadow(0 0 18px #38BDF8) drop-shadow(0 0 32px #F97316)' }}
            />
            <circle cx={splitX} cy="248" r="14" fill="#FFFFFF" stroke="#F97316" strokeWidth="5" />

            {/* Live Mode Labels tracking above the scanner */}
            <text x="112" y="54" fill="#7DD3FC" fontFamily={FONTS.mono} fontSize="20" fontWeight="800" opacity={1 - revealRatio * 0.65}>
              X-RAY: BERSIH
            </text>
            <text x="415" y="54" fill="#FB7185" fontFamily={FONTS.mono} fontSize="20" fontWeight="800" opacity={0.35 + revealRatio * 0.65}>
              SPIROMETRI: RUSAK
            </text>
          </svg>
        </div>

        {/* Lower Golden Verdict Typography (strictly inside y <= 1350!) */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ position: 'relative', display: 'inline-block', alignSelf: 'flex-start' }}>
            <span style={{ fontFamily: FONTS.sans, fontSize: 38, fontWeight: 700, color: isRevealed ? 'rgba(203,213,225,0.5)' : '#E0F2FE' }}>
              {beat.leftTitle ?? 'Rontgen tampak bersih'}
            </span>
            {isRevealed && <HandDrawnMarker kind="strike" color="#FF4D5E" local={local} delay={Math.round((scanStart + scanEnd) * 0.5)} width={450} strokeWidth={8} />}
          </div>

          <div style={{ overflow: 'hidden' }}>
            <div
              style={{
                fontFamily: FONTS.display,
                fontSize: 90,
                lineHeight: 0.94,
                color: '#FF5A6E',
                textTransform: 'uppercase',
                transform: `translateY(${((1 - revIn) * 105).toFixed(1)}%)`,
              }}
            >
              {beat.rightTitle ?? 'BRONKITIS KRONIS'}
            </div>
          </div>

          {beat.rightDetail && isRevealed && (
            <div style={{ fontFamily: FONTS.sans, fontSize: 28, fontWeight: 600, color: '#F8FAFC', lineHeight: 1.4, opacity: revIn }}>
              {beat.rightDetail}
            </div>
          )}
        </div>
      </div>
    </ColorSweepStage>
  );
};

/**
 * 5. LIVING MARATHON FINISH-TAPE BREAKTHROUGH (`world-marathon-tape`)
 * Radiant vibrant emerald-gold sunrise world: animated skyline, moving track lanes,
 * sprinting vector runner PHYSICALLY BREAKING THROUGH THE FINISH TAPE with fluttering ribbons
 * and warm celebration confetti bursts as chronometer locks 1:53!
 */
export const WorldMarathonTape: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
  fps: number;
}> = ({ beat, local, total, fps }) => {
  const frame = useCurrentFrame();
  const breakFrame = Math.min(44, Math.round(total * 0.36));
  const broken = local >= breakFrame;

  const sprintX = interpolate(local, [4, breakFrame, total], [120, 535, 695], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const stridePhase = frame * 0.42;
  const legA = Math.sin(stridePhase) * 34;
  const legB = Math.sin(stridePhase + Math.PI) * 34;
  const runnerBob = Math.abs(Math.cos(stridePhase)) * -14;

  const tapeSplit = broken
    ? spring({ frame: local - breakFrame, fps, config: { damping: 11, stiffness: 190 } })
    : 0;
  const clockProg = interpolate(local, [6, breakFrame + 12], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: MOTION_CURVES.dramaticS,
  });
  const shown = Math.round(interpolate(clockProg, [0, 1], [60, 113]));
  const mm = Math.floor(shown / 60);
  const ss = String(shown % 60).padStart(2, '0');

  const badgePop = spring({ frame: Math.max(0, local - breakFrame - 4), fps, config: { damping: 11, stiffness: 210 } });
  const subIn = staggeredReveal(local - breakFrame, 1, 6, 15);

  return (
    <ColorSweepStage
      local={local}
      total={total}
      ribbonA="#10B981"
      ribbonB="#FDE047"
      bg="linear-gradient(175deg, #064E3B 0%, #059669 36%, #34D399 66%, #FEF08A 100%)"
    >
      {/* Radiant Morning Sun + Animated City Horizon + Scrolling Track + Sprinting Runner Breaking Tape! */}
      <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }}>
        {/* Golden Morning Sunburst */}
        <circle cx="540" cy="560" r="240" fill="#FEF08A" opacity="0.45" />
        <circle cx="540" cy="560" r="145" fill="#FFFBEB" opacity="0.82" />

        {/* Parallax City Skyline Silhouette */}
        <g fill="#065F46" opacity="0.48" transform={`translate(${-(local * 1.4) % 240}, 0)`}>
          {[60, 180, 290, 410, 560, 680, 810, 940, 1070].map((bx, i) => {
            const bh = 120 + ((i * 53) % 150);
            return <rect key={i} x={bx} y={760 - bh} width={74 + (i % 3) * 24} height={bh} rx="4" />;
          })}
        </g>

        {/* Vibrant Deep-Teal Athletics Track Ground */}
        <rect x="0" y="750" width="1080" height="1170" fill="#062E24" />
        {/* Moving crisp white track lane stripes */}
        {[780, 825, 875].map((ly) => (
          <line key={ly} x1="0" y1={ly} x2="1080" y2={ly} stroke="rgba(255,255,255,0.22)" strokeWidth="4" />
        ))}

        {/* Finish Line Vertical Posts */}
        <rect x="524" y="610" width="12" height="235" rx="4" fill="#FEF08A" />

        {/* SNAPPING FINISH TAPE (Intact before breakFrame -> Fluttering split ribbons after!) */}
        {!broken ? (
          <line x1="530" y1="670" x2="530" y2="758" stroke="#FFFFFF" strokeWidth="14" strokeLinecap="round" />
        ) : (
          <>
            <path
              d={`M 530 672 Q ${580 + tapeSplit * 95} ${650 + Math.sin(frame / 4) * 18}, ${640 + tapeSplit * 165} ${675 - tapeSplit * 30}`}
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="12"
              strokeLinecap="round"
            />
            <path
              d={`M 530 742 Q ${585 + tapeSplit * 105} ${770 + Math.cos(frame / 4) * 16}, ${650 + tapeSplit * 175} ${748 + tapeSplit * 36}`}
              fill="none"
              stroke="#FDE047"
              strokeWidth="12"
              strokeLinecap="round"
            />
          </>
        )}

        {/* ANIMATED SPRINTING MARATHON RUNNER SILHOUETTE */}
        <g transform={`translate(${sprintX}, ${710 + runnerBob})`}>
          <ellipse cx="0" cy="118" rx="48" ry="11" fill="rgba(0,0,0,0.42)" />
          {/* Back leg */}
          <path d={`M -6 22 L ${legB * 0.7} 66 L ${legB} 106`} fill="none" stroke="#6EE7B7" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
          {/* Front leg */}
          <path d={`M -6 22 L ${legA * 0.8 + 14} 64 L ${legA} 106`} fill="none" stroke="#FFFFFF" strokeWidth="17" strokeLinecap="round" strokeLinejoin="round" />
          {/* Torso leaning triumphant forward */}
          <path d="M -8 24 L 18 -38" fill="none" stroke="#FDE047" strokeWidth="26" strokeLinecap="round" />
          {/* Pumping arms (raise triumphantly after breaking tape!) */}
          <path
            d={broken ? 'M 14 -28 L 54 -76' : `M 14 -28 L ${34 + legB * 0.5} -4`}
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="13"
            strokeLinecap="round"
          />
          <path
            d={broken ? 'M 10 -28 L -32 -72' : `M 10 -28 L ${-14 + legA * 0.5} -2`}
            fill="none"
            stroke="#6EE7B7"
            strokeWidth="13"
            strokeLinecap="round"
          />
          {/* Head */}
          <circle cx="28" cy="-64" r="22" fill="#FFFFFF" />
        </g>

        {/* Celebration Gold & Emerald Sparks exploding when runner breaks the finish tape! */}
        {broken &&
          Array.from({ length: 18 }).map((_, i) => {
            const ang = (i / 18) * Math.PI * 2;
            const t = Math.min(1, (local - breakFrame) / 36);
            const dist = 40 + t * (190 + (i % 4) * 65);
            const cx = 540 + Math.cos(ang) * dist;
            const cy = 690 + Math.sin(ang) * dist + t * t * 90;
            return (
              <circle
                key={i}
                cx={cx}
                cy={cy}
                r={5 + (i % 3) * 3}
                fill={i % 2 === 0 ? '#FDE047' : '#34D399'}
                opacity={1 - t * 0.85}
              />
            );
          })}
      </svg>

      {/* GOLDEN SAFE TOP: 6-Month Journey Bar */}
      <div style={{ position: 'absolute', left: GOLDEN_SAFE.left, right: 1080 - GOLDEN_SAFE.right, top: 270 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: FONTS.mono, fontSize: 19, fontWeight: 800, color: '#ECFDF5', marginBottom: 10 }}>
          <span>BULAN 0 · BRONKITIS</span>
          <span style={{ color: '#FDE047' }}>BULAN 6 · SUB-2</span>
        </div>
        <div style={{ height: 8, borderRadius: 99, background: 'rgba(255,255,255,0.22)' }}>
          <div style={{ width: `${(clockProg * 100).toFixed(1)}%`, height: '100%', borderRadius: 99, background: 'linear-gradient(90deg, #34D399, #FDE047)' }} />
        </div>
      </div>

      {/* GOLDEN SAFE LOWER-MID: Giant 1:53 Chronometer & Victory Stamp (y: 910..1330) */}
      <div
        style={{
          position: 'absolute',
          left: GOLDEN_SAFE.left,
          right: 1080 - GOLDEN_SAFE.right,
          top: 905,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          gap: 18,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 22 }}>
          <div
            style={{
              fontFamily: FONTS.display,
              fontSize: 215,
              lineHeight: 0.84,
              color: '#FFFFFF',
              fontVariantNumeric: 'tabular-nums',
              textShadow: '0 12px 34px rgba(0,0,0,0.45)',
            }}
          >
            {clockProg >= 0.96 ? (beat.targetTime ?? '1:53') : `${mm}:${ss}`}
          </div>
          <div
            style={{
              padding: '12px 26px',
              borderRadius: 12,
              background: '#FDE047',
              color: '#064E3B',
              fontFamily: FONTS.display,
              fontSize: 52,
              letterSpacing: '0.05em',
              transform: `scale(${(0.7 + badgePop * 0.3).toFixed(3)}) rotate(-2.5deg)`,
              opacity: Math.min(1, badgePop * 1.5),
              boxShadow: '0 14px 36px rgba(0,0,0,0.35)',
            }}
          >
            HM SUB-2
          </div>
        </div>

        {beat.subtitle && (
          <div
            style={{
              fontFamily: FONTS.sans,
              fontSize: 28,
              fontWeight: 600,
              color: '#ECFDF5',
              maxWidth: 700,
              lineHeight: 1.4,
              opacity: subIn,
              transform: `translateY(${((1 - subIn) * 18).toFixed(1)}px)`,
            }}
          >
            {beat.subtitle}
          </div>
        )}
      </div>
    </ColorSweepStage>
  );
};
