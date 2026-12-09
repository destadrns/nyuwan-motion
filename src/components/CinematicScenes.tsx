import React from 'react';
import { RemotionIcon as IconifyIcon } from './RemotionIcon';
import { CameraMotionBlur } from '@remotion/motion-blur';
import { noise2D } from '@remotion/noise';
import {
  AbsoluteFill,
  Easing,
  Img,
  OffthreadVideo,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
} from 'remotion';
import { FONTS } from '../themes';
import type { OverlayBeat } from '../types';
import { HandDrawnMarker, MaskedLine } from './KineticMotion';
import { PointerCursor } from './MotionPrimitives';

const resolveAsset = (src?: string) => {
  if (!src) return undefined;
  if (src.startsWith('http://') || src.startsWith('https://') || src.startsWith('data:')) return src;
  return staticFile(src.replace(/^\/+/, ''));
};

/**
 * Multi-sample optical shutter blur wrapper active ONLY on high-velocity entrance/exit frames
 * so fast whip-zooms feel like After Effects while steady frames render at full speed.
 */
const FastShutterBlur: React.FC<{
  local: number;
  total: number;
  children: React.ReactNode;
}> = ({ local, total, children }) => {
  const isBurst = local < 12 || local > total - 9;
  if (!isBurst) return <>{children}</>;
  return (
    <CameraMotionBlur shutterAngle={155} samples={4}>
      {children}
    </CameraMotionBlur>
  );
};

/**
 * Continuous living handheld Ken Burns camera using @remotion/noise (nothing ever freezes dead still).
 */
function useLivingParallax(local: number, total: number, seed: string) {
  const frame = useCurrentFrame();
  const enter = interpolate(local, [0, 14], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.exp),
  });
  const exit =
    local > total - 9
      ? interpolate(local, [total - 9, total], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: Easing.in(Easing.cubic),
        })
      : 0;

  // Match-cut whip zoom in -> continuous slow documentary push -> smooth whip out
  const whipInScale = interpolate(enter, [0, 1], [1.26, 1.0]);
  const whipOutScale = interpolate(exit, [0, 1], [1.0, 1.14]);
  const kenBurns = interpolate(local, [0, total], [1.02, 1.11], { extrapolateRight: 'clamp' });
  const driftX = noise2D(`${seed}-x`, frame / 85, 0) * 16;
  const driftY = noise2D(`${seed}-y`, frame / 95, 1) * 12;
  const rot = noise2D(`${seed}-r`, frame / 110, 2) * 0.65;
  const opacity = Math.min(interpolate(local, [0, 6], [0, 1], { extrapolateRight: 'clamp' }), 1 - exit);

  // Subtle 8fps organic documentary line boil for hand-drawn strokes
  const boilStep = Math.floor(frame / 7);
  const boilX = noise2D(`${seed}-bx`, boilStep * 0.7, 0) * 1.4;
  const boilY = noise2D(`${seed}-by`, boilStep * 0.7, 3) * 1.4;

  return {
    enter,
    exit,
    opacity,
    bgTransform: `translate(${(driftX * 0.45).toFixed(1)}px, ${(driftY * 0.45).toFixed(1)}px) scale(${(kenBurns * whipInScale * whipOutScale).toFixed(4)}) rotate(${(rot * 0.4).toFixed(2)}deg)`,
    midTransform: `translate(${driftX.toFixed(1)}px, ${driftY.toFixed(1)}px) scale(${(whipInScale * whipOutScale).toFixed(4)})`,
    fgTransform: `translate(${(driftX * 1.35 + boilX).toFixed(1)}px, ${(driftY * 1.35 + boilY).toFixed(1)}px)`,
  };
}

/**
 * Ambient atmospheric cinema bokeh / dust motes drifting continuously across depth planes.
 */
const CinemaDustLayer: React.FC<{ color: string; count?: number; speed?: number }> = ({
  color,
  count = 14,
  speed = 1.0,
}) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ pointerEvents: 'none', overflow: 'hidden' }}>
      {Array.from({ length: count }).map((_, i) => {
        const baseX = ((i * 197 + 83) % 980) + 50;
        const baseY = (i * 271 + 140) % 1820;
        const size = 4 + (i % 4) * 3.5;
        const y = ((baseY - frame * speed * (0.7 + (i % 3) * 0.45)) % 1920 + 1920) % 1920;
        const x = baseX + noise2D(`dust-${i}`, frame / 70, i) * 42;
        const op = 0.16 + 0.34 * (0.5 + 0.5 * Math.sin(frame / 22 + i * 1.3));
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
              filter: size > 9 ? 'blur(3px)' : 'blur(0.8px)',
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

/**
 * Lip-synced live speaker documentary inset bubble (close-up face crop).
 */
const CinemaPipInset: React.FC<{
  videoSrc?: string;
  startFrame: number;
  accent: string;
  local: number;
  fps: number;
  size?: number;
}> = ({ videoSrc, startFrame, accent, local, fps, size = 216 }) => {
  const pop = spring({ frame: Math.max(0, local - 5), fps, config: { damping: 13, stiffness: 185, mass: 0.7 } });
  const resolved = resolveAsset(videoSrc);
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: 38,
        overflow: 'hidden',
        border: `5px solid ${accent}`,
        background: '#0B1218',
        boxShadow: '0 24px 54px rgba(0, 0, 0, 0.52)',
        transform: `scale(${(0.78 + pop * 0.22).toFixed(4)})`,
        opacity: Math.min(1, pop * 1.5),
        flexShrink: 0,
      }}
    >
      {resolved && (
        <OffthreadVideo
          src={resolved}
          startFrom={startFrame}
          muted
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition: '50% 18%',
            transform: 'scale(1.42)',
            transformOrigin: '48% 18%',
          }}
        />
      )}
    </div>
  );
};

/**
 * 1. CINEMA ROAD STORY (`cinema-road-story`)
 * Full-bleed atmospheric mountain cycling road + multi-plane 3D parallax + glowing elevation curve
 * + leaning 3D road bike with suspension rumble + giant watermark + boiling red marker circle.
 */
export const CinemaRoadStoryScene: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
  fps: number;
}> = ({ beat, local, total, fps }) => {
  const frame = useCurrentFrame();
  const p = useLivingParallax(local, total, 'road');
  const bgUrl = resolveAsset(beat.bgSrc);
  const propUrl = resolveAsset(beat.propSrc);

  const climb = interpolate(local, [6, Math.min(58, total * 0.56)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const peakFrame = Math.min(58, Math.round(total * 0.56));
  const impactShake =
    local >= peakFrame && local < peakFrame + 16
      ? Math.sin((local - peakFrame) * 3.8) * Math.exp(-(local - peakFrame) * 0.22) * 14
      : 0;
  const numVal = Math.round(interpolate(climb, [0, 1], [beat.fromNum ?? 0, beat.toNum ?? 280]));

  // Continuous living climb + rumble even after odometer settles (never static!)
  const bikeX = interpolate(climb, [0, 1], [-60, 410]) + interpolate(local, [peakFrame, total], [0, 26], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const bikeY = interpolate(climb, [0, 0.55, 1], [115, 22, -48]) + noise2D('bike-rumble', frame / 5, 0) * 4.5;
  const bikeTilt = interpolate(climb, [0, 0.8, 1], [-12, -16, -9]) + noise2D('bike-tilt', frame / 10, 1) * 1.5;

  const badgePop = spring({ frame: Math.max(0, local - peakFrame + 4), fps, config: { damping: 11, stiffness: 220 } });

  return (
    <AbsoluteFill style={{ zIndex: 34, opacity: p.opacity, overflow: 'hidden', background: '#0A0D10' }}>
      <FastShutterBlur local={local} total={total}>
        <AbsoluteFill style={{ transform: `translateX(${impactShake.toFixed(1)}px)` }}>
          {/* BACK PLANE: Full-bleed moody mountain dawn photograph */}
          {bgUrl && (
            <AbsoluteFill style={{ transform: p.bgTransform }}>
              <Img src={bgUrl} style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'contrast(1.06) brightness(0.76)' }} />
            </AbsoluteFill>
          )}

          {/* Cinematic atmospheric color grade & lower readability scrim */}
          <AbsoluteFill
            style={{
              background:
                'linear-gradient(180deg, rgba(16,10,12,0.42) 0%, rgba(16,12,14,0.16) 36%, rgba(10,11,15,0.68) 70%, rgba(8,9,12,0.94) 100%)',
            }}
          />

          {/* Giant sweeping translucent atmospheric watermark */}
          <div
            style={{
              position: 'absolute',
              top: 230,
              left: -40 + interpolate(local, [0, total], [30, -55]),
              fontFamily: FONTS.display,
              fontSize: 340,
              lineHeight: 0.8,
              color: 'rgba(255, 232, 210, 0.09)',
              whiteSpace: 'nowrap',
              letterSpacing: '0.03em',
              pointerEvents: 'none',
            }}
          >
            KM {beat.toNum ?? 280} · ENDURANCE
          </div>

          <CinemaDustLayer color="#FDBA74" count={16} speed={1.5} />

          {/* MID PLANE: Glowing red GPS route trace + leaning 3D road bicycle */}
          <div style={{ position: 'absolute', inset: 0, transform: p.midTransform }}>
            <div style={{ position: 'absolute', left: 54, right: 64, top: 690, height: 390 }}>
              <svg width="960" height="360" viewBox="0 0 960 360" style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
                <defs>
                  <linearGradient id="routeGrad" x1="0%" y1="100%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#F59E0B" />
                    <stop offset="65%" stopColor="#FB7185" />
                    <stop offset="100%" stopColor="#EF4444" />
                  </linearGradient>
                </defs>
                {/* Subtle road horizon dashed guide */}
                <path d="M 10 300 C 240 288, 430 200, 620 144 C 745 108, 840 94, 910 66" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="6" strokeDasharray="14 14" />
                {/* Active glowing route climb */}
                <path
                  d="M 10 300 C 240 288, 430 200, 620 144 C 745 108, 840 94, 910 66"
                  fill="none"
                  stroke="url(#routeGrad)"
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray="1040"
                  strokeDashoffset={1040 * (1 - climb)}
                  style={{ filter: 'drop-shadow(0 0 18px rgba(239,68,68,0.85))' }}
                />
                {/* Speed wind streaks trailing bike */}
                {climb > 0.15 && (
                  <g stroke="rgba(255,255,255,0.45)" strokeWidth="3" strokeLinecap="round">
                    <line x1={bikeX - 65} y1={165 + bikeY} x2={bikeX - 15} y2={155 + bikeY} />
                    <line x1={bikeX - 95} y1={195 + bikeY} x2={bikeX - 30} y2={182 + bikeY} />
                  </g>
                )}
                {/* Peak danger beacon */}
                {climb > 0.85 && (
                  <>
                    <circle cx="910" cy="66" r={28 + Math.sin(frame / 3) * 8} fill="rgba(239,68,68,0.28)" />
                    <circle cx="910" cy="66" r={13} fill="#EF4444" stroke="#FFFFFF" strokeWidth="4" />
                  </>
                )}
              </svg>

              {propUrl && (
                <Img
                  src={propUrl}
                  style={{
                    position: 'absolute',
                    left: bikeX,
                    top: 12 + bikeY,
                    width: 410,
                    height: 235,
                    objectFit: 'contain',
                    transform: `rotate(${bikeTilt.toFixed(1)}deg)`,
                    filter: 'drop-shadow(0 28px 34px rgba(0,0,0,0.85))',
                  }}
                />
              )}
            </div>
          </div>

          {/* FRONT PLANE: Bold Documentary Typography (Zero banned eyebrow slop!) */}
          <div
            style={{
              position: 'absolute',
              left: 72,
              right: 124,
              bottom: 330,
              transform: p.fgTransform,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 20 }}>
              <div style={{ position: 'relative', display: 'inline-block', padding: '0 14px' }}>
                <span
                  style={{
                    fontFamily: FONTS.display,
                    fontSize: 230,
                    lineHeight: 0.84,
                    color: '#FAF7F0',
                    textShadow: '0 14px 40px rgba(0,0,0,0.85)',
                  }}
                >
                  {numVal}
                </span>
                <HandDrawnMarker kind="circle" color="#FF3B4E" local={local} delay={peakFrame - 8} width={380} height={200} strokeWidth={9} />
              </div>
              <span style={{ fontFamily: FONTS.display, fontSize: 94, color: '#FF5A5F', textShadow: '0 8px 26px rgba(0,0,0,0.8)' }}>
                {beat.unit ?? 'KM'}
              </span>
            </div>

            <div style={{ marginTop: 18, transform: `scale(${(0.9 + badgePop * 0.1).toFixed(3)})`, transformOrigin: 'left center' }}>
              <MaskedLine local={local} delay={12}>
                <div
                  style={{
                    fontFamily: FONTS.display,
                    fontSize: 84,
                    lineHeight: 0.94,
                    color: '#FF4D5E',
                    textTransform: 'uppercase',
                    textShadow: '0 8px 28px rgba(0,0,0,0.9)',
                  }}
                >
                  {beat.title ?? 'COLLAPSE & PINGSAN'}
                </div>
              </MaskedLine>
            </div>

            {beat.subtitle && (
              <MaskedLine local={local} delay={18}>
                <div
                  style={{
                    fontFamily: FONTS.sans,
                    fontSize: 30,
                    fontWeight: 600,
                    color: '#E2E8F0',
                    lineHeight: 1.38,
                    marginTop: 8,
                    textShadow: '0 4px 16px rgba(0,0,0,0.95)',
                  }}
                >
                  {beat.subtitle}
                </div>
              </MaskedLine>
            )}
          </div>
        </AbsoluteFill>
      </FastShutterBlur>
    </AbsoluteFill>
  );
};

/**
 * 2. CINEMA TORN-PAPER DOCUMENTARY QUOTE (`cinema-torn-quote`)
 * Cozy full-bleed warm rainy wooden house backdrop + real 3D steaming teacup sitting on the wooden table
 * + tactile jagged torn archival paper documentary clipping sweeping smoothly across frame.
 */
export const CinemaTornQuoteScene: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
  fps: number;
}> = ({ beat, local, total, fps }) => {
  const frame = useCurrentFrame();
  const p = useLivingParallax(local, total, 'tea');
  const bgUrl = resolveAsset(beat.bgSrc);
  const propUrl = resolveAsset(beat.propSrc);

  const paperPop = spring({ frame: Math.max(0, local - 4), fps, config: { damping: 14, stiffness: 160, mass: 0.85 } });
  const markSweep = interpolate(local, [14, 38], [0, 100], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const cupPop = spring({ frame: Math.max(0, local - 6), fps, config: { damping: 13, stiffness: 170 } });

  return (
    <AbsoluteFill style={{ zIndex: 34, opacity: p.opacity, overflow: 'hidden', background: '#140D08' }}>
      <FastShutterBlur local={local} total={total}>
        {/* BACK PLANE: Warm Indonesian rain-window & teak wooden table */}
        {bgUrl && (
          <AbsoluteFill style={{ transform: p.bgTransform }}>
            <Img src={bgUrl} style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'brightness(0.84) contrast(1.05)' }} />
          </AbsoluteFill>
        )}
        <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(18,11,6,0.48) 0%, rgba(18,11,6,0.22) 48%, rgba(12,7,4,0.68) 100%)' }} />
        <CinemaDustLayer color="#FDE68A" count={14} speed={0.65} />

        {/* MID PLANE: Tactile Deckled Torn-Paper Documentary Clipping */}
        <div
          style={{
            position: 'absolute',
            left: 56,
            right: 88,
            top: 410,
            transform: `${p.midTransform} translateY(${((1 - paperPop) * 90).toFixed(1)}px) rotate(${(-1.6 + Math.sin(frame / 40) * 0.35).toFixed(2)}deg)`,
            filter: 'drop-shadow(0 28px 46px rgba(0,0,0,0.62))',
          }}
        >
          {/* Jagged torn top paper edge */}
          <svg width="100%" height="26" viewBox="0 0 940 26" preserveAspectRatio="none" style={{ display: 'block', marginBottom: -1 }}>
            <path d="M0 26 L0 12 L28 6 L64 16 L108 4 L152 14 L204 5 L258 17 L316 6 L372 15 L430 3 L486 15 L546 6 L608 16 L672 5 L736 15 L802 4 L868 14 L914 7 L940 13 L940 26 Z" fill="#F5EFE4" />
          </svg>
          <div style={{ background: '#F5EFE4', padding: '44px 48px 48px', position: 'relative' }}>
            {/* Subtle vintage notebook red margin rule */}
            <div style={{ position: 'absolute', left: 26, top: 0, bottom: 0, width: 2, background: 'rgba(217,56,30,0.22)' }} />

            <div style={{ fontFamily: FONTS.serif, fontStyle: 'italic', fontSize: 54, lineHeight: 1.24, color: '#181512' }}>
              “{beat.title}
              {beat.highlightPhrase ? (
                <>
                  {' '}
                  <span style={{ position: 'relative', display: 'inline-block', padding: '0 10px' }}>
                    <span
                      style={{
                        position: 'absolute',
                        left: 0,
                        bottom: 5,
                        height: '48%',
                        width: `${markSweep}%`,
                        background: '#FACC15',
                        zIndex: 0,
                        borderRadius: 5,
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
              <div style={{ fontFamily: FONTS.sans, fontSize: 26, fontWeight: 600, color: '#57534E', marginTop: 18, lineHeight: 1.38 }}>
                {beat.subtitle}
              </div>
            )}

            {beat.author && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 22 }}>
                <div style={{ width: 32, height: 3, background: '#D9381E', borderRadius: 2 }} />
                <span style={{ fontFamily: FONTS.mono, fontSize: 20, fontWeight: 800, color: '#D9381E' }}>{beat.author}</span>
              </div>
            )}
          </div>
          {/* Jagged torn bottom paper edge */}
          <svg width="100%" height="26" viewBox="0 0 940 26" preserveAspectRatio="none" style={{ display: 'block', marginTop: -1 }}>
            <path d="M0 0 L940 0 L940 12 L898 20 L842 9 L782 22 L722 10 L658 21 L596 9 L532 22 L470 11 L406 23 L344 10 L282 21 L222 10 L164 22 L106 11 L52 20 L0 12 Z" fill="#F5EFE4" />
          </svg>
        </div>

        {/* FOREGROUND PLANE: Real 3D Ceramic Tea Cup resting on the dark wooden table with rising animated steam */}
        {propUrl && (
          <div
            style={{
              position: 'absolute',
              right: 112,
              bottom: 245,
              transform: `${p.fgTransform} scale(${(0.84 + cupPop * 0.16).toFixed(3)})`,
              opacity: Math.min(1, cupPop * 1.5),
            }}
          >
            <svg width="260" height="108" viewBox="0 0 260 108" style={{ display: 'block', marginBottom: -20, overflow: 'visible' }}>
              <path
                d={`M 96 102 Q ${76 + Math.sin(frame / 10) * 18} 54, ${102 + Math.cos(frame / 12) * 12} 8`}
                fill="none"
                stroke="#FDE68A"
                strokeOpacity="0.52"
                strokeWidth="5"
                strokeLinecap="round"
                style={{ filter: 'blur(2.5px)' }}
              />
              <path
                d={`M 142 106 Q ${162 + Math.cos(frame / 9) * 18} 56, ${136 + Math.sin(frame / 11) * 12} 14`}
                fill="none"
                stroke="#FEF3C7"
                strokeOpacity="0.44"
                strokeWidth="4"
                strokeLinecap="round"
                style={{ filter: 'blur(2.5px)' }}
              />
            </svg>
            <Img src={propUrl} style={{ width: 290, height: 220, objectFit: 'contain', filter: 'drop-shadow(0 28px 26px rgba(0,0,0,0.88))' }} />
          </div>
        )}
      </FastShutterBlur>
    </AbsoluteFill>
  );
};

/**
 * 3. CINEMA RACK-FOCUS GAUGE OVER LIVE VIDEO (`cinema-rack-gauge`)
 * Speaker stays ALIVE in the background as camera smoothly rack-focuses (blur 0 -> 14px -> 0)
 * while glowing telemetry oxygen arc + Iconify lungs + circled critical metric float in 3D depth!
 */
export const CinemaRackGaugeScene: React.FC<{
  beat: OverlayBeat;
  videoSrc?: string;
  startFrame: number;
  local: number;
  total: number;
  fps: number;
}> = ({ beat, local, total, fps }) => {
  const frame = useCurrentFrame();
  const p = useLivingParallax(local, total, 'rack');

  const depth = p.enter * (1 - p.exit);
  const blurPx = interpolate(depth, [0, 1], [0, 15]);
  const roll = interpolate(local, [8, Math.min(54, total * 0.52)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const numVal = Math.round(interpolate(roll, [0, 1], [beat.fromNum ?? 62, beat.toNum ?? 41]));
  const gaugeArc = interpolate(roll, [0, 1], [0.8, 0.31]) + Math.sin(frame / 10) * 0.012;
  const gaugeColor = roll > 0.45 ? '#FF3B5C' : '#34D399';
  const pop = spring({ frame: Math.max(0, local - 4), fps, config: { damping: 13, stiffness: 185 } });

  return (
    <AbsoluteFill style={{ zIndex: 34, overflow: 'hidden' }}>
      {/* Seamless optical rack-focus blurring the LIVE speaker video underneath with zero cut/jump */}
      <AbsoluteFill
        style={{
          backdropFilter: `blur(${blurPx.toFixed(1)}px) brightness(${(1 - depth * 0.44).toFixed(2)}) saturate(${(1 - depth * 0.18).toFixed(2)})`,
          WebkitBackdropFilter: `blur(${blurPx.toFixed(1)}px) brightness(${(1 - depth * 0.44).toFixed(2)})`,
          background: `radial-gradient(circle at 50% 44%, rgba(12,24,38,${(depth * 0.32).toFixed(2)}) 0%, rgba(7,12,20,${(depth * 0.78).toFixed(2)}) 100%)`,
        }}
      />
      <AbsoluteFill style={{ opacity: p.opacity }}>
        <CinemaDustLayer color="#38BDF8" count={12} speed={0.8} />

      {/* MID + FRONT PLANE: Glowing open-air semicircular oxygen arc + Iconify lungs + boiling circle */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          height: '100%',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '180px 92px 260px 76px',
          gap: 24,
          textAlign: 'center',
          transform: `${p.midTransform} scale(${(0.86 + pop * 0.14).toFixed(4)})`,
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 12,
            color: '#93C5FD',
            fontFamily: FONTS.mono,
            fontSize: 22,
            fontWeight: 800,
            letterSpacing: '0.14em',
            textShadow: '0 4px 16px rgba(0,0,0,0.9)',
          }}
        >
          <IconifyIcon icon={beat.iconifyIcon ?? 'mdi:lungs'} width={34} height={34} color={gaugeColor} />
          <span>{beat.unit ?? 'VO2MAX'} TELEMETRY</span>
        </div>

        <div style={{ position: 'relative', width: 690, height: 370, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
          <svg width="690" height="370" viewBox="0 0 690 370" style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
            <path d="M 65 320 A 280 280 0 0 1 625 320" fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="36" strokeLinecap="round" />
            <path
              d="M 65 320 A 280 280 0 0 1 625 320"
              fill="none"
              stroke={gaugeColor}
              strokeWidth="36"
              strokeLinecap="round"
              strokeDasharray="880"
              strokeDashoffset={880 * (1 - gaugeArc)}
              style={{ filter: `drop-shadow(0 0 22px ${gaugeColor})` }}
            />
          </svg>

          <div style={{ position: 'relative', padding: '4px 30px', marginBottom: 14, transform: p.fgTransform }}>
            <div style={{ fontFamily: FONTS.display, fontSize: 215, lineHeight: 0.84, color: '#FFFFFF', textShadow: '0 14px 36px rgba(0,0,0,0.85)' }}>
              {numVal}
            </div>
            <HandDrawnMarker kind="circle" color="#FF3B5C" local={local} delay={40} width={270} height={175} strokeWidth={9} />
          </div>
        </div>

        <MaskedLine local={local} delay={14}>
          <div style={{ fontFamily: FONTS.display, fontSize: 92, lineHeight: 0.94, color: '#FF4D6D', textTransform: 'uppercase', textShadow: '0 8px 28px rgba(0,0,0,0.9)' }}>
            {beat.title ?? 'HANCUR LEBUR'}
          </div>
        </MaskedLine>

        {beat.subtitle && (
          <MaskedLine local={local} delay={20}>
            <div style={{ fontFamily: FONTS.sans, fontSize: 30, fontWeight: 600, color: '#E2E8F0', maxWidth: 740, lineHeight: 1.38, textShadow: '0 4px 18px rgba(0,0,0,0.95)' }}>
              {beat.subtitle}
            </div>
          </MaskedLine>
        )}
      </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/**
 * 4. CINEMA RADIOLOGY VERDICT (`cinema-radiology-verdict`)
 * Dark glowing hospital radiology lightbox backdrop + breathing translucent 3D lungs cutout
 * + laser X-ray scan + animated pointer cursor slashing the myth & activating reality.
 */
export const CinemaRadiologyVerdictScene: React.FC<{
  beat: OverlayBeat;
  local: number;
  total: number;
  fps: number;
}> = ({ beat, local, total, fps }) => {
  const frame = useCurrentFrame();
  const p = useLivingParallax(local, total, 'xray');
  const bgUrl = resolveAsset(beat.bgSrc);
  const propUrl = resolveAsset(beat.propSrc);

  const strikeFrame = Math.round(total * 0.34);
  const flipFrame = Math.round(total * 0.56);
  const scanY = interpolate(local, [4, strikeFrame], [8, 92], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const isFlipped = local >= flipFrame;
  const lungsPop = spring({ frame: Math.max(0, local - 4), fps, config: { damping: 14, stiffness: 175 } });
  const breathe = 1 + Math.sin(frame / 14) * 0.025;

  const cursorX = interpolate(local, [strikeFrame - 10, strikeFrame + 4, flipFrame - 8, flipFrame + 4], [780, 460, 620, 770], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const cursorY = interpolate(local, [strikeFrame - 10, strikeFrame + 4, flipFrame - 8, flipFrame + 4], [1160, 1205, 1275, 1390], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const clicking =
    (local >= strikeFrame - 2 && local <= strikeFrame + 5) ||
    (local >= flipFrame - 2 && local <= flipFrame + 5);

  return (
    <AbsoluteFill style={{ zIndex: 34, opacity: p.opacity, overflow: 'hidden', background: '#070E12' }}>
      <FastShutterBlur local={local} total={total}>
        {/* BACK PLANE: Moody backlit medical radiology room */}
        {bgUrl && (
          <AbsoluteFill style={{ transform: p.bgTransform }}>
            <Img src={bgUrl} style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'brightness(0.86) contrast(1.08)' }} />
          </AbsoluteFill>
        )}
        <AbsoluteFill
          style={{
            background: isFlipped
              ? 'radial-gradient(circle at 50% 42%, rgba(225,29,72,0.18) 0%, rgba(7,11,16,0.72) 68%, rgba(5,8,12,0.95) 100%)'
              : 'linear-gradient(180deg, rgba(6,14,18,0.42) 0%, rgba(6,14,18,0.16) 46%, rgba(5,9,13,0.92) 86%)',
          }}
        />
        <CinemaDustLayer color={isFlipped ? '#FB7185' : '#67E8F9'} count={14} speed={0.75} />

        {/* MID PLANE: Translucent 3D Lungs suspended directly in front of the glowing X-ray lightbox */}
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: 390,
            height: 560,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transform: p.midTransform,
          }}
        >
          {propUrl && (
            <Img
              src={propUrl}
              style={{
                width: 520,
                height: 520,
                objectFit: 'contain',
                transform: `scale(${((0.84 + lungsPop * 0.16) * breathe).toFixed(4)})`,
                filter: isFlipped
                  ? 'drop-shadow(0 0 46px rgba(244,63,94,0.65)) saturate(1.3)'
                  : 'drop-shadow(0 0 38px rgba(56,189,248,0.48))',
              }}
            />
          )}
          {!isFlipped && (
            <div
              style={{
                position: 'absolute',
                left: 160,
                right: 160,
                top: `${scanY}%`,
                height: 5,
                background: 'linear-gradient(90deg, transparent, #38BDF8, #E0F2FE, #38BDF8, transparent)',
                boxShadow: '0 0 28px rgba(56,189,248,0.95)',
              }}
            />
          )}
        </div>

        {/* FOREGROUND PLANE: Crisp Interactive Diagnostic Verdict directly over dark cinema bottom */}
        <div
          style={{
            position: 'absolute',
            left: 72,
            right: 112,
            bottom: 320,
            display: 'flex',
            flexDirection: 'column',
            gap: 24,
            transform: p.fgTransform,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 20, borderBottom: '2px solid rgba(255,255,255,0.16)' }}>
            <div style={{ position: 'relative', display: 'inline-block' }}>
              <span
                style={{
                  fontFamily: FONTS.sans,
                  fontSize: 40,
                  fontWeight: 800,
                  color: local >= strikeFrame ? 'rgba(203,213,225,0.52)' : '#F8FAFC',
                  textShadow: '0 4px 16px rgba(0,0,0,0.9)',
                }}
              >
                {beat.leftTitle ?? 'Rontgen Bersih = Aman'}
              </span>
              {local >= strikeFrame && (
                <HandDrawnMarker kind="strike" color="#FF3B5C" local={local} delay={strikeFrame} width={520} strokeWidth={9} />
              )}
            </div>
            <span style={{ fontFamily: FONTS.mono, fontSize: 20, fontWeight: 900, color: local >= strikeFrame ? '#FB7185' : '#38BDF8' }}>
              {local >= strikeFrame ? 'MITOS' : 'X-RAY'}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <div
                style={{
                  fontFamily: FONTS.display,
                  fontSize: 78,
                  lineHeight: 0.92,
                  color: isFlipped ? '#FF4D6D' : 'rgba(148,163,184,0.5)',
                  textTransform: 'uppercase',
                  textShadow: isFlipped ? '0 0 28px rgba(244,63,94,0.6), 0 6px 20px rgba(0,0,0,0.9)' : 'none',
                }}
              >
                {beat.rightTitle ?? 'BRONKITIS KRONIS'}
              </div>
              {beat.rightDetail && isFlipped && (
                <MaskedLine local={local} delay={flipFrame}>
                  <div style={{ fontFamily: FONTS.sans, fontSize: 26, fontWeight: 600, color: '#E2E8F0', marginTop: 8, textShadow: '0 3px 14px rgba(0,0,0,0.95)' }}>
                    {beat.rightDetail}
                  </div>
                </MaskedLine>
              )}
            </div>
            <div
              style={{
                width: 96,
                height: 52,
                borderRadius: 999,
                background: isFlipped ? '#F43F5E' : 'rgba(255,255,255,0.18)',
                padding: 6,
                display: 'flex',
                justifyContent: isFlipped ? 'flex-end' : 'flex-start',
                boxShadow: isFlipped ? '0 0 26px rgba(244,63,94,0.65)' : 'none',
                flexShrink: 0,
              }}
            >
              <div style={{ width: 40, height: 40, borderRadius: '50%', background: '#FFFFFF' }} />
            </div>
          </div>
        </div>

        <PointerCursor x={cursorX} y={cursorY} clicking={clicking} />
      </FastShutterBlur>
    </AbsoluteFill>
  );
};

/**
 * 5. CINEMA VICTORY MARATHON TRACK (`cinema-victory-track`)
 * Epic golden-emerald sunrise athletics track pushing forward + drifting golden sun-dust
 * + live lip-synced speaker PiP inset + real 3D stopwatch + giant 1:53 & lime HM SUB-2 stamp!
 */
export const CinemaVictoryTrackScene: React.FC<{
  beat: OverlayBeat;
  videoSrc?: string;
  startFrame: number;
  local: number;
  total: number;
  fps: number;
}> = ({ beat, videoSrc, startFrame, local, total, fps }) => {
  const frame = useCurrentFrame();
  const p = useLivingParallax(local, total, 'win');
  const bgUrl = resolveAsset(beat.bgSrc);
  const propUrl = resolveAsset(beat.propSrc);

  const watchPop = spring({ frame: Math.max(0, local - 5), fps, config: { damping: 11, stiffness: 195, mass: 0.7 } });
  const badgePop = spring({ frame: Math.max(0, local - 22), fps, config: { damping: 10, stiffness: 225 } });
  const ringSweep = interpolate(local, [8, Math.min(54, total * 0.48)], [0, 0.94], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const shown = Math.round(interpolate(ringSweep, [0, 0.94], [60, 113]));
  const mm = Math.floor(shown / 60);
  const ss = String(shown % 60).padStart(2, '0');

  return (
    <AbsoluteFill style={{ zIndex: 34, opacity: p.opacity, overflow: 'hidden', background: '#07140E' }}>
      <FastShutterBlur local={local} total={total}>
        {/* BACK PLANE: Golden-emerald sunrise marathon track pushing continuously forward */}
        {bgUrl && (
          <AbsoluteFill style={{ transform: p.bgTransform }}>
            <Img src={bgUrl} style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'brightness(0.76) contrast(1.08) saturate(1.12)' }} />
          </AbsoluteFill>
        )}
        <AbsoluteFill
          style={{
            background:
              'linear-gradient(180deg, rgba(6,24,18,0.44) 0%, rgba(10,30,22,0.28) 42%, rgba(5,18,14,0.88) 78%, rgba(4,12,10,0.96) 100%)',
          }}
        />

        {/* Giant sweeping kinetic watermark behind sunrise */}
        <div
          style={{
            position: 'absolute',
            top: 250,
            left: interpolate(local, [0, total], [-20, -140]),
            fontFamily: FONTS.display,
            fontSize: 330,
            lineHeight: 0.82,
            color: 'rgba(167, 243, 208, 0.1)',
            whiteSpace: 'nowrap',
            pointerEvents: 'none',
          }}
        >
          6 BULAN · SUB-2 FINISHER
        </div>

        <CinemaDustLayer color="#FDE68A" count={18} speed={1.3} />

        {/* MID + FOREGROUND PLANE */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            height: '100%',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '170px 86px 210px 76px',
            gap: 20,
            textAlign: 'center',
            transform: p.midTransform,
          }}
        >
          <div style={{ height: 216 }} />

          {/* Real 3D Titanium-Emerald Stopwatch + Glowing Radial Progress Arc */}
          <div style={{ position: 'relative', width: 410, height: 390, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="390" height="390" viewBox="0 0 390 390" style={{ position: 'absolute', transform: 'rotate(-90deg)' }}>
              <circle cx="195" cy="195" r="172" fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="14" />
              <circle
                cx="195"
                cy="195"
                r="172"
                fill="none"
                stroke="#34D399"
                strokeWidth="16"
                strokeLinecap="round"
                strokeDasharray="1080"
                strokeDashoffset={1080 * (1 - ringSweep)}
                style={{ filter: 'drop-shadow(0 0 20px rgba(52,211,153,0.9))' }}
              />
            </svg>
            {propUrl && (
              <>
                <div
                  style={{
                    position: 'absolute',
                    width: 214,
                    height: 214,
                    borderRadius: '50%',
                    transform: `translateY(20px) scale(${(0.72 + watchPop * 0.28).toFixed(3)})`,
                    background: 'radial-gradient(circle, #F8FAFC 55%, #CBD5E1 100%)',
                  }}
                />
                <Img
                  src={propUrl}
                  style={{
                    position: 'relative',
                    width: 285,
                    height: 320,
                    objectFit: 'contain',
                    transform: `scale(${(0.72 + watchPop * 0.28).toFixed(3)}) rotate(${((1 - watchPop) * -18 + Math.sin(frame / 16) * 2.8).toFixed(1)}deg)`,
                    filter: 'drop-shadow(0 26px 34px rgba(0,0,0,0.72))',
                  }}
                />
              </>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 22, transform: p.fgTransform }}>
            <div
              style={{
                fontFamily: FONTS.display,
                fontSize: 184,
                lineHeight: 0.84,
                color: '#FFFFFF',
                textShadow: '0 12px 36px rgba(0,0,0,0.85), 0 0 28px rgba(52,211,153,0.35)',
              }}
            >
              {ringSweep >= 0.93 ? (beat.targetTime ?? '1:53') : `${mm}:${ss}`}
            </div>
            <div
              style={{
                padding: '12px 26px',
                borderRadius: 999,
                background: '#A3E635',
                color: '#052E16',
                fontFamily: FONTS.display,
                fontSize: 48,
                letterSpacing: '0.04em',
                transform: `scale(${(0.65 + badgePop * 0.35).toFixed(3)}) rotate(-3deg)`,
                opacity: Math.min(1, badgePop * 1.5),
                boxShadow: '0 14px 36px rgba(163, 230, 53, 0.45)',
              }}
            >
              HM SUB-2
            </div>
          </div>

          {beat.subtitle && (
            <MaskedLine local={local} delay={20}>
              <div style={{ fontFamily: FONTS.sans, fontSize: 29, fontWeight: 700, color: '#ECFDF5', maxWidth: 740, lineHeight: 1.38, textShadow: '0 4px 18px rgba(0,0,0,0.92)' }}>
                {beat.subtitle}
              </div>
            </MaskedLine>
          )}
        </div>
      </FastShutterBlur>

      {/* Lip-synced speaker inset outside multi-sample blur so video decoding stays fast & crisp */}
      <div
        style={{
          position: 'absolute',
          top: 396,
          left: '50%',
          transform: `translateX(-50%) ${p.midTransform}`,
          zIndex: 5,
        }}
      >
        <CinemaPipInset videoSrc={videoSrc} startFrame={startFrame} accent="#34D399" local={local} fps={fps} size={216} />
      </div>
    </AbsoluteFill>
  );
};
