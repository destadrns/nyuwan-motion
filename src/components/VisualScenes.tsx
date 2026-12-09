import React from 'react';
import {
  Activity,
  AlertTriangle,
  Bell,
  Bike,
  CheckCircle2,
  CigaretteOff,
  Coffee,
  Flame,
  HeartPulse,
  Quote,
  ScanLine,
  ShieldAlert,
  Stethoscope,
  Timer,
  TrendingUp,
  Trophy,
  XCircle,
  Zap,
} from 'lucide-react';
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame } from 'remotion';
import { FONTS, resolveMoodColors, type TalkingHeadTheme } from '../themes';
import type { IconName, OverlayBeat } from '../types';

export const StoryIcon: React.FC<{ name?: IconName; color: string; size?: number }> = ({
  name,
  color,
  size = 36,
}) => {
  const props = { color, size, strokeWidth: 2.3 };
  switch (name) {
    case 'heart':
      return <HeartPulse {...props} />;
    case 'activity':
      return <Activity {...props} />;
    case 'alert':
      return <AlertTriangle {...props} />;
    case 'stethoscope':
      return <Stethoscope {...props} />;
    case 'bike':
      return <Bike {...props} />;
    case 'no-smoke':
      return <CigaretteOff {...props} />;
    case 'flame':
      return <Flame {...props} />;
    case 'timer':
      return <Timer {...props} />;
    case 'trophy':
      return <Trophy {...props} />;
    case 'shield':
      return <ShieldAlert {...props} />;
    case 'scan':
      return <ScanLine {...props} />;
    case 'coffee':
      return <Coffee {...props} />;
    case 'trending':
      return <TrendingUp {...props} />;
    case 'quote':
      return <Quote {...props} />;
    case 'bell':
      return <Bell {...props} />;
    case 'check':
      return <CheckCircle2 {...props} />;
    case 'x':
      return <XCircle {...props} />;
    default:
      return <Zap {...props} />;
  }
};

/**
 * Wraps any scene or floating asset with real velocity-driven directional SVG motion blur
 * during spring entrance and whip exit so transitions feel fluid, never stiff.
 */
export const DirectionalBlurLayer: React.FC<{
  id: string;
  blurX: number;
  blurY: number;
  children: React.ReactNode;
}> = ({ id, blurX, blurY, children }) => {
  const active = blurX > 0.35 || blurY > 0.35;
  return (
    <>
      {active && (
        <svg width="0" height="0" style={{ position: 'absolute' }}>
          <defs>
            <filter id={id} x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation={`${blurX.toFixed(2)} ${blurY.toFixed(2)}`} />
            </filter>
          </defs>
        </svg>
      )}
      <div style={{ width: '100%', height: '100%', filter: active ? `url(#${id})` : undefined }}>
        {children}
      </div>
    </>
  );
};

export const CinemaAtmosphere: React.FC<{ accent: string; secondary: string }> = ({
  accent,
  secondary,
}) => {
  const frame = useCurrentFrame();
  const particles = [
    { x: 140, y: 420, s: 5, sp: 0.9, ph: 0.4, c: accent },
    { x: 820, y: 620, s: 4, sp: 1.2, ph: 1.8, c: secondary },
    { x: 260, y: 1120, s: 6, sp: 0.7, ph: 2.9, c: accent },
    { x: 740, y: 980, s: 4, sp: 1.1, ph: 4.1, c: '#FFFFFF' },
    { x: 480, y: 310, s: 5, sp: 0.85, ph: 5.2, c: secondary },
    { x: 640, y: 1380, s: 5, sp: 1.0, ph: 0.9, c: accent },
  ];

  return (
    <AbsoluteFill style={{ pointerEvents: 'none', overflow: 'hidden', zIndex: 18 }}>
      {/* Breathing top/bottom cinematic light leak */}
      <div
        style={{
          position: 'absolute',
          top: -120,
          left: '15%',
          width: 760,
          height: 360,
          borderRadius: '50%',
          background: `radial-gradient(circle, ${accent}33 0%, transparent 70%)`,
          transform: `translateX(${Math.sin(frame / 45) * 40}px)`,
          opacity: 0.45 + Math.sin(frame / 30) * 0.15,
        }}
      />
      {particles.map((p, i) => {
        const y = ((p.y - frame * p.sp * 1.4) % 1920 + 1920) % 1920;
        const x = p.x + Math.sin(frame / 28 + p.ph) * 28;
        const op = 0.2 + 0.35 * (0.5 + 0.5 * Math.sin(frame / 20 + p.ph));
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: x,
              top: y,
              width: p.s,
              height: p.s,
              borderRadius: '50%',
              background: p.c,
              opacity: op,
              boxShadow: `0 0 ${p.s * 3}px ${p.c}`,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

/**
 * Live Cardiac ECG Telemetry Monitor (220 BPM surge -> flatline drop)
 */
export const EcgCollapseScene: React.FC<{
  beat: OverlayBeat;
  theme: TalkingHeadTheme;
  local: number;
  total: number;
  fps: number;
}> = ({ beat, theme, local, total, fps }) => {
  const progress = Math.min(1, Math.max(0, local / Math.max(1, total)));
  const flatAt = beat.flatlineAtFrac ?? 0.58;
  const isFlat = progress >= flatAt;
  const peakBpm = beat.peakBpm ?? 220;

  const enter = spring({ frame: local, fps, config: { damping: 14, stiffness: 210 } });
  const prevEnter = spring({ frame: Math.max(0, local - 1), fps, config: { damping: 14, stiffness: 210 } });
  const exitT = local > total - 10 ? interpolate(local, [total - 10, total], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) : 0;
  const blurY = Math.min(18, Math.abs(enter - prevEnter) * 140 + exitT * 14);

  const bpm = isFlat
    ? 0
    : Math.round(
        interpolate(progress, [0, flatAt * 0.72, flatAt], [134, peakBpm, peakBpm], {
          extrapolateRight: 'clamp',
        }),
      );

  // Build authentic PQRST cardiac trace across 760px width
  const pts: string[] = [];
  const headX = Math.min(740, progress * 760);
  const flatX = flatAt * 760;
  const step = 4;
  for (let x = 0; x <= headX; x += step) {
    let y = 110;
    if (x < flatX) {
      const cycle = 74;
      const u = (x % cycle) / cycle;
      if (u > 0.12 && u < 0.22) y -= Math.sin(((u - 0.12) / 0.1) * Math.PI) * 14;
      else if (u >= 0.28 && u < 0.33) y += ((u - 0.28) / 0.05) * 18;
      else if (u >= 0.33 && u < 0.4) y -= Math.sin(((u - 0.33) / 0.07) * Math.PI) * 86;
      else if (u >= 0.4 && u < 0.46) y += Math.sin(((u - 0.4) / 0.06) * Math.PI) * 34;
      else if (u >= 0.56 && u < 0.72) y -= Math.sin(((u - 0.56) / 0.16) * Math.PI) * 22;
    } else {
      y = 110 + (x - flatX < 18 ? Math.sin(x * 0.8) * 6 : 0);
    }
    pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }

  const headY = pts.length > 0 ? Number(pts[pts.length - 1].split(',')[1]) : 110;
  const pulseHeart = isFlat ? 1 : 1 + Math.max(0, Math.sin(local * 0.72)) * 0.24;
  const alarmFlash = isFlat ? 0.32 + 0.2 * Math.sin(local * 0.6) : 0.14 + 0.08 * Math.sin(local * 0.5);

  const floating = beat.floating ?? true;

  return (
    <div
      style={{
        position: 'absolute',
        left: 64,
        right: 162,
        top: floating ? 730 : 470,
        zIndex: 27,
        transform: `translateY(${(1 - enter) * 120 + exitT * -110}px) scale(${0.92 + enter * 0.08}) rotate(${floating ? -1.4 : 0}deg)`,
        opacity: Math.min(enter * 1.4, 1 - exitT),
      }}
    >
      <DirectionalBlurLayer id={`ecg-blur-${beat.startSec}`} blurX={0} blurY={blurY}>
        <div
          style={{
            background: 'rgba(10, 4, 7, 0.92)',
            borderRadius: 26,
            border: `2px solid ${isFlat ? '#EF4444' : theme.accent}`,
            boxShadow: `0 26px 70px rgba(0,0,0,0.75), inset 0 0 60px rgba(244,63,94,${alarmFlash})`,
            padding: '24px 28px 22px',
            overflow: 'hidden',
          }}
        >
          {/* Header Row */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ transform: `scale(${pulseHeart})` }}>
                <HeartPulse size={34} color={isFlat ? '#EF4444' : theme.accent} strokeWidth={2.5} />
              </div>
              <div>
                <div style={{ fontFamily: FONTS.mono, fontSize: 17, color: theme.muted, letterSpacing: '0.12em' }}>
                  {beat.tag ?? 'CARDIAC MONITOR · LIVE'}
                </div>
                <div style={{ fontFamily: FONTS.sans, fontSize: 24, fontWeight: 800, color: '#FFFFFF' }}>
                  {beat.title ?? 'DETIK-DETIK COLLAPSE'}
                </div>
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div
                style={{
                  fontFamily: FONTS.display,
                  fontSize: 78,
                  lineHeight: 0.88,
                  color: isFlat ? '#EF4444' : theme.accent,
                  textShadow: `0 0 24px ${theme.accent}`,
                }}
              >
                {isFlat ? '---' : bpm}
              </div>
              <div style={{ fontFamily: FONTS.mono, fontSize: 16, fontWeight: 700, color: isFlat ? '#FCA5A5' : theme.secondary }}>
                {isFlat ? 'SIGNAL LOST' : 'BPM · DANGER'}
              </div>
            </div>
          </div>

          {/* ECG Grid + Animated Trace */}
          <div
            style={{
              position: 'relative',
              height: 190,
              borderRadius: 16,
              background: '#050204',
              border: '1px solid rgba(244,63,94,0.22)',
              backgroundImage:
                'linear-gradient(rgba(244,63,94,0.11) 1px, transparent 1px), linear-gradient(90deg, rgba(244,63,94,0.11) 1px, transparent 1px)',
              backgroundSize: '26px 26px',
              overflow: 'hidden',
            }}
          >
            <svg width="100%" height="100%" viewBox="0 0 760 190" preserveAspectRatio="none">
              <defs>
                <filter id="ecgGlow">
                  <feGaussianBlur stdDeviation="4" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>
              {pts.length > 1 && (
                <polyline
                  points={pts.join(' ')}
                  fill="none"
                  stroke={isFlat ? '#EF4444' : '#FF3358'}
                  strokeWidth="4.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  filter="url(#ecgGlow)"
                />
              )}
              <circle cx={headX} cy={headY} r="7" fill="#FFFFFF" filter="url(#ecgGlow)" />
            </svg>
            {isFlat && (
              <div
                style={{
                  position: 'absolute',
                  right: 16,
                  bottom: 14,
                  padding: '6px 14px',
                  borderRadius: 8,
                  background: '#DC2626',
                  fontFamily: FONTS.mono,
                  fontSize: 17,
                  fontWeight: 800,
                  color: '#FFFFFF',
                  letterSpacing: '0.08em',
                }}
              >
                PINGSAN · BLACKOUT
              </div>
            )}
          </div>
        </div>
      </DirectionalBlurLayer>
    </div>
  );
};

/**
 * Illustrated Anatomical SVG Lungs: X-Ray Scan ("BERSIH") -> Glitch Fracture -> Spirometry Collapse ("BRONKITIS KRONIS")
 */
export const XrayVsSpiroScene: React.FC<{
  beat: OverlayBeat;
  theme: TalkingHeadTheme;
  local: number;
  total: number;
  fps: number;
}> = ({ beat, theme, local, total, fps }) => {
  const progress = Math.min(1, Math.max(0, local / Math.max(1, total)));
  const revealAt = 0.44;
  const revealed = progress >= revealAt;

  const enter = spring({ frame: local, fps, config: { damping: 14, stiffness: 200 } });
  const prevEnter = spring({ frame: Math.max(0, local - 1), fps, config: { damping: 14, stiffness: 200 } });
  const exitT = local > total - 9 ? interpolate(local, [total - 9, total], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) : 0;
  const blurX = Math.min(20, Math.abs(enter - prevEnter) * 160 + exitT * 18);

  const scanY = interpolate(progress, [0.05, revealAt - 0.04], [24, 340], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const spiroBar = interpolate(progress, [revealAt, revealAt + 0.25], [96, 26], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const glitchJitter =
    progress >= revealAt - 0.03 && progress <= revealAt + 0.06
      ? Math.sin(local * 4.5) * 14
      : 0;

  return (
    <AbsoluteFill
      style={{
        background: 'radial-gradient(circle at 46% 38%, #1A0810 0%, #070407 68%, #020102 100%)',
        padding: '205px 150px 380px 72px',
        zIndex: 24,
        opacity: Math.min(enter * 1.6, 1 - exitT),
        transform: `translateX(${(1 - enter) * 240 - exitT * 260 + glitchJitter}px)`,
      }}
    >
      <DirectionalBlurLayer id={`xray-blur-${beat.startSec}`} blurX={blurX} blurY={0}>
        <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'center', gap: 26 }}>
          {/* Eyebrow + Headline */}
          <div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10, fontFamily: FONTS.mono, fontSize: 20, fontWeight: 700, color: revealed ? '#FB7185' : '#38BDF8', letterSpacing: '0.14em' }}>
              <ScanLine size={22} />
              {revealed ? 'HASIL SPIROMETRI · FAKTA SEBENARNYA' : 'JEBAKAN RONTGEN PARU'}
            </div>
            <div style={{ fontFamily: FONTS.display, fontSize: 82, lineHeight: 0.96, color: '#FFFFFF', marginTop: 10, letterSpacing: '0.02em' }}>
              {revealed ? 'PARU HANCUR LEBUR' : 'DI RONTGEN TERLIHAT BERSIH'}
            </div>
          </div>

          {/* Central Illustrated Anatomical Lungs Lightbox */}
          <div
            style={{
              position: 'relative',
              height: 410,
              borderRadius: 28,
              background: revealed ? 'linear-gradient(155deg, #21070E 0%, #0C0306 100%)' : 'linear-gradient(155deg, #071926 0%, #050B12 100%)',
              border: `2px solid ${revealed ? '#F43F5E' : '#38BDF8'}`,
              boxShadow: revealed ? '0 0 60px rgba(244,63,94,0.3)' : '0 0 50px rgba(56,189,248,0.22)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden',
            }}
          >
            {/* Anatomical SVG Lungs */}
            <svg width="360" height="350" viewBox="0 0 360 350">
              <defs>
                <radialGradient id="lungInflame" cx="50%" cy="55%" r="55%">
                  <stop offset="0%" stopColor={revealed ? '#F43F5E' : '#38BDF8'} stopOpacity="0.65" />
                  <stop offset="100%" stopColor={revealed ? '#4C0519' : '#0C4A6E'} stopOpacity="0.12" />
                </radialGradient>
              </defs>
              {/* Trachea & Bronchi */}
              <path
                d="M180 24 L180 112 M180 112 L134 156 M180 112 L226 156 M134 156 L106 205 M134 156 L142 222 M226 156 L254 205 M226 156 L218 222"
                fill="none"
                stroke={revealed ? '#FDA4AF' : '#BAE6FD'}
                strokeWidth="7"
                strokeLinecap="round"
              />
              {/* Left Lung Lobe */}
              <path
                d="M158 92 C110 86 64 134 54 208 C46 266 64 316 112 318 C144 320 162 292 162 252 L162 118 C162 102 161 94 158 92 Z"
                fill="url(#lungInflame)"
                stroke={revealed ? '#F43F5E' : '#7DD3FC'}
                strokeWidth="4"
              />
              {/* Right Lung Lobe */}
              <path
                d="M202 92 C250 86 296 134 306 208 C314 266 296 316 248 318 C216 320 198 292 198 252 L198 118 C198 102 199 94 202 92 Z"
                fill="url(#lungInflame)"
                stroke={revealed ? '#F43F5E' : '#7DD3FC'}
                strokeWidth="4"
              />
              {/* Inflammation / Obstruction Spots on Reveal */}
              {revealed && (
                <g opacity="0.88">
                  <circle cx="105" cy="235" r="24" fill="#EF4444" opacity="0.55" />
                  <circle cx="252" cy="220" r="28" fill="#EF4444" opacity="0.55" />
                  <circle cx="128" cy="182" r="14" fill="#F59E0B" opacity="0.65" />
                  <circle cx="235" cy="272" r="18" fill="#F43F5E" opacity="0.65" />
                </g>
              )}
            </svg>

            {/* Sweeping X-Ray Laser Line */}
            {!revealed && (
              <div
                style={{
                  position: 'absolute',
                  left: 24,
                  right: 24,
                  top: scanY,
                  height: 5,
                  background: '#38BDF8',
                  boxShadow: '0 0 26px #38BDF8, 0 0 10px #FFFFFF',
                }}
              />
            )}

            {/* Status Stamp */}
            <div
              style={{
                position: 'absolute',
                top: 22,
                right: 22,
                padding: '10px 20px',
                borderRadius: 12,
                background: revealed ? '#DC2626' : '#059669',
                border: '2px solid rgba(255,255,255,0.35)',
                fontFamily: FONTS.mono,
                fontSize: 20,
                fontWeight: 900,
                color: '#FFFFFF',
                transform: `rotate(${revealed ? -4 : 2}deg)`,
                boxShadow: '0 10px 30px rgba(0,0,0,0.6)',
              }}
            >
              {revealed ? 'SUSPECT BRONKITIS KRONIS' : 'RONTGEN: BERSIH ✓'}
            </div>
          </div>

          {/* Spirometry Capacity Bar Collapse */}
          <div
            style={{
              background: 'rgba(18, 6, 11, 0.92)',
              borderRadius: 22,
              padding: '22px 26px',
              border: `1.5px solid ${revealed ? '#F43F5E' : 'rgba(148,163,184,0.28)'}`,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: FONTS.mono, fontSize: 21, marginBottom: 12 }}>
              <span style={{ color: '#E2E8F0' }}>KAPASITAS PARU (SPIROMETRI)</span>
              <span style={{ color: revealed ? '#FB7185' : '#34D399', fontWeight: 900 }}>
                {Math.round(spiroBar)}%
              </span>
            </div>
            <div style={{ height: 20, borderRadius: 999, background: 'rgba(255,255,255,0.1)', overflow: 'hidden' }}>
              <div
                style={{
                  width: `${spiroBar}%`,
                  height: '100%',
                  borderRadius: 999,
                  background: revealed
                    ? 'linear-gradient(90deg, #DC2626, #F43F5E)'
                    : 'linear-gradient(90deg, #0EA5E9, #34D399)',
                }}
              />
            </div>
          </div>
        </div>
      </DirectionalBlurLayer>
    </AbsoluteFill>
  );
};

/**
 * Editorial Full-Impact Kinetic Stat Slam (Odometer Counter + Custom Prop Visual + Motion-Blur Slam)
 */
export const StatSlamScene: React.FC<{
  beat: OverlayBeat;
  theme: TalkingHeadTheme;
  local: number;
  total: number;
  fps: number;
}> = ({ beat, theme, local, total, fps }) => {
  const mood = resolveMoodColors(theme, beat.mood);
  const enter = interpolate(local, [0, 14], [0, 1], { extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  const prevEnter = interpolate(Math.max(0, local - 1), [0, 14], [0, 1], { extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  const exitT = local > total - 9 ? interpolate(local, [total - 9, total], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) : 0;
  const blurY = Math.min(18, Math.abs(enter - prevEnter) * 140 + exitT * 14);

  const countProgress = interpolate(local, [4, Math.min(38, total * 0.55)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const currentNum = Math.round(
    interpolate(countProgress, [0, 1], [beat.fromNum ?? 0, beat.toNum ?? 280]),
  );

  const shakeAmt = local < 12 ? Math.exp(-local * 0.28) * 7 : 0;
  const shakeX = Math.sin(local * 3.8) * shakeAmt;
  const shakeY = Math.cos(local * 4.7) * shakeAmt;

  return (
    <AbsoluteFill
      style={{
        background: mood.stageBg,
        padding: '220px 150px 380px 76px',
        zIndex: 24,
        opacity: Math.min(enter * 1.6, 1 - exitT),
        transform: `translate(${shakeX}px, ${(1 - enter) * 110 - exitT * 140 + shakeY}px) scale(${0.92 + enter * 0.08})`,
      }}
    >
      <DirectionalBlurLayer id={`slam-blur-${beat.startSec}`} blurX={0} blurY={blurY}>
        <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'center', alignItems: 'flex-start', gap: 18 }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 12,
              padding: '10px 22px',
              borderRadius: 12,
              background: mood.glow,
              border: `1.5px solid ${mood.accent}`,
              fontFamily: FONTS.mono,
              fontSize: 21,
              fontWeight: 800,
              color: mood.secondary,
              letterSpacing: '0.12em',
            }}
          >
            <StoryIcon name={beat.icon} color={mood.accent} size={26} />
            {beat.tag}
          </div>

          <div style={{ display: 'flex', alignItems: 'baseline', gap: 18 }}>
            <span
              style={{
                fontFamily: FONTS.display,
                fontSize: 210,
                lineHeight: 0.84,
                color: mood.ink,
                textShadow: `0 0 42px ${mood.glow}, 0 12px 30px rgba(0,0,0,0.85)`,
              }}
            >
              {currentNum}
            </span>
            {beat.unit && (
              <span style={{ fontFamily: FONTS.display, fontSize: 82, color: mood.accent, letterSpacing: '0.04em' }}>
                {beat.unit}
              </span>
            )}
          </div>

          {beat.visual === 'route' && (
            <svg width="760" height="120" viewBox="0 0 760 120" style={{ overflow: 'visible' }}>
              <path
                d="M 10 92 Q 160 18, 310 66 T 610 38 L 720 82"
                fill="none"
                stroke="rgba(255,255,255,0.16)"
                strokeWidth="7"
                strokeLinecap="round"
              />
              <path
                d="M 10 92 Q 160 18, 310 66 T 610 38 L 720 82"
                fill="none"
                stroke={mood.accent}
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray="820"
                strokeDashoffset={820 * (1 - countProgress)}
              />
              <circle cx="720" cy="82" r={countProgress > 0.92 ? 14 : 0} fill={mood.accent} />
            </svg>
          )}

          {beat.visual === 'gauge' && (
            <div style={{ width: '100%' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: FONTS.mono, fontSize: 19, color: '#CBD5E1', marginBottom: 10 }}>
                <span>KONDISI PARU & OKSIGEN</span>
                <span style={{ color: mood.accent, fontWeight: 800 }}>CRITICAL ZONE</span>
              </div>
              <div style={{ height: 24, borderRadius: 12, background: 'rgba(255,255,255,0.1)', overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${interpolate(countProgress, [0, 1], [84, 34])}%`,
                    height: '100%',
                    background: `linear-gradient(90deg, ${mood.accent}, ${mood.secondary})`,
                  }}
                />
              </div>
            </div>
          )}

          <div style={{ fontFamily: FONTS.display, fontSize: 82, lineHeight: 0.95, color: mood.accent, textTransform: 'uppercase' }}>
            {beat.title}
          </div>
          {beat.subtitle && (
            <div style={{ fontFamily: FONTS.serif, fontStyle: 'italic', fontSize: 34, color: mood.secondary, lineHeight: 1.3 }}>
              {beat.subtitle}
            </div>
          )}
        </div>
      </DirectionalBlurLayer>
    </AbsoluteFill>
  );
};

/**
 * Animated Chronometer Victory Arc (6 Bulan Berhenti -> 1:53 Sub-2 Half Marathon)
 */
export const StopwatchVictoryScene: React.FC<{
  beat: OverlayBeat;
  theme: TalkingHeadTheme;
  local: number;
  total: number;
  fps: number;
}> = ({ beat, theme, local, total, fps }) => {
  const enter = spring({ frame: local, fps, config: { damping: 13, stiffness: 180 } });
  const prevEnter = spring({ frame: Math.max(0, local - 1), fps, config: { damping: 13, stiffness: 180 } });
  const blurY = Math.min(18, Math.abs(enter - prevEnter) * 140);

  const sweep = interpolate(local, [8, Math.min(90, total * 0.55)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  // Roll clock down from 2:28 -> 1:53
  const minsTotal = Math.round(interpolate(sweep, [0, 1], [148, 113]));
  const hrs = Math.floor(minsTotal / 60);
  const mins = minsTotal % 60;
  const clockDisplay = sweep >= 0.99 ? (beat.targetTime ?? '1:53') : `${hrs}:${String(mins).padStart(2, '0')}`;
  const locked = sweep >= 0.98;

  const r = 178;
  const circ = 2 * Math.PI * r;

  return (
    <AbsoluteFill
      style={{
        background: 'radial-gradient(circle at 46% 40%, #2D1907 0%, #0E0608 58%, #040203 100%)',
        padding: '205px 150px 380px 76px',
        zIndex: 24,
        opacity: enter,
        transform: `scale(${0.9 + enter * 0.1})`,
      }}
    >
      <DirectionalBlurLayer id={`watch-blur-${beat.startSec}`} blurX={0} blurY={blurY}>
        <div style={{ display: 'flex', flexDirection: 'column', height: '100%', alignItems: 'center', justifyContent: 'center', gap: 26 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10, fontFamily: FONTS.mono, fontSize: 21, fontWeight: 800, color: theme.secondary, letterSpacing: '0.14em' }}>
            <Trophy size={24} color={theme.secondary} />
            {beat.tag ?? '6 BULAN BERHENTI MEROKOK'}
          </div>

          {/* Circular Chronometer Ring */}
          <div style={{ position: 'relative', width: 410, height: 410, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="410" height="410" viewBox="0 0 410 410" style={{ position: 'absolute', inset: 0, transform: 'rotate(-90deg)' }}>
              <circle cx="205" cy="205" r={r} fill="rgba(255,255,255,0.03)" stroke="rgba(245,197,107,0.18)" strokeWidth="14" />
              <circle
                cx="205"
                cy="205"
                r={r}
                fill="none"
                stroke={locked ? '#F5C56B' : theme.accent}
                strokeWidth="14"
                strokeLinecap="round"
                strokeDasharray={circ}
                strokeDashoffset={circ * (1 - sweep * 0.88)}
              />
            </svg>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontFamily: FONTS.mono, fontSize: 20, color: '#CBD5E1', letterSpacing: '0.16em' }}>
                HALF MARATHON
              </div>
              <div
                style={{
                  fontFamily: FONTS.display,
                  fontSize: 152,
                  lineHeight: 0.9,
                  color: locked ? '#F5C56B' : '#FFFFFF',
                  textShadow: locked ? '0 0 42px rgba(245,197,107,0.65)' : 'none',
                }}
              >
                {clockDisplay}
              </div>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '6px 18px',
                  borderRadius: 999,
                  background: locked ? '#F5C56B' : 'rgba(255,255,255,0.1)',
                  color: locked ? '#120A03' : '#FFFFFF',
                  fontFamily: FONTS.mono,
                  fontSize: 20,
                  fontWeight: 900,
                }}
              >
                <Flame size={18} />
                {locked ? 'SUB-2 UNLOCKED' : 'SPEEDING UP'}
              </div>
            </div>
          </div>

          {/* 6-Month Recovery Timeline */}
          <div style={{ width: '100%' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: FONTS.mono, fontSize: 18, color: theme.secondary, marginBottom: 10 }}>
              <span>HARI 0 · BERHENTI TOTAL</span>
              <span>BULAN 6 · SUB-2</span>
            </div>
            <div style={{ height: 14, borderRadius: 999, background: 'rgba(255,255,255,0.1)', overflow: 'hidden' }}>
              <div
                style={{
                  width: `${sweep * 100}%`,
                  height: '100%',
                  background: 'linear-gradient(90deg, #F43F5E, #F5C56B)',
                }}
              />
            </div>
          </div>

          {beat.subtitle && (
            <div style={{ fontFamily: FONTS.serif, fontStyle: 'italic', fontSize: 30, color: '#E2E8F0', textAlign: 'center', lineHeight: 1.35 }}>
              {beat.subtitle}
            </div>
          )}
        </div>
      </DirectionalBlurLayer>
    </AbsoluteFill>
  );
};

/**
 * Non-blocking Floating Kinetic Stamp / Sticker over live speaker video
 */
export const FloatingStamp: React.FC<{
  beat: OverlayBeat;
  theme: TalkingHeadTheme;
  local: number;
  total: number;
  fps: number;
}> = ({ beat, theme, local, total, fps }) => {
  const mood = resolveMoodColors(theme, beat.mood);
  const enter = interpolate(local, [0, 12], [0, 1], { extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  const prevEnter = interpolate(Math.max(0, local - 1), [0, 12], [0, 1], { extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  const exitT = local > total - 9 ? interpolate(local, [total - 9, total], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) : 0;
  const blurX = Math.min(16, Math.abs(enter - prevEnter) * 140 + exitT * 14);

  const posMap: Record<NonNullable<OverlayBeat['position']>, React.CSSProperties> = {
    'top-left': { top: 280, left: 60 },
    'top-right': { top: 280, right: 135 },
    'mid-left': { top: 820, left: 60 },
    'mid-right': { top: 820, right: 160 },
    'lower-center': { top: 960, left: 72, right: 160 },
  };
  const anchor = posMap[beat.position ?? 'mid-left'];
  const fromLeft = (beat.position ?? 'mid-left').includes('left');
  const slideX = (fromLeft ? -1 : 1) * ((1 - enter) * 220 + exitT * 220);
  const floatY = Math.sin(local / 18) * 4;

  return (
    <div
      style={{
        position: 'absolute',
        ...anchor,
        zIndex: 28,
        transform: `translate(${slideX}px, ${floatY}px) rotate(${beat.tilt ?? (fromLeft ? -2.0 : 2.0)}deg)`,
        opacity: Math.min(enter * 1.4, 1 - exitT),
      }}
    >
      <DirectionalBlurLayer id={`stamp-blur-${beat.startSec}`} blurX={blurX} blurY={0}>
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 16,
            padding: '18px 24px',
            borderRadius: 20,
            background: mood.cardBg,
            border: `2px solid ${mood.accent}`,
            boxShadow: '0 20px 44px rgba(0,0,0,0.65)',
          }}
        >
          <div
            style={{
              width: 54,
              height: 54,
              borderRadius: 14,
              background: mood.glow,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <StoryIcon name={beat.icon} color={mood.accent} size={30} />
          </div>
          <div>
            {beat.tag && (
              <div style={{ fontFamily: FONTS.mono, fontSize: 15, fontWeight: 700, color: mood.secondary, letterSpacing: '0.1em' }}>
                {beat.tag}
              </div>
            )}
            <div style={{ fontFamily: FONTS.sans, fontSize: 28, fontWeight: 900, color: '#FFFFFF', lineHeight: 1.1 }}>
              {beat.title}
            </div>
            {beat.subtitle && (
              <div style={{ fontFamily: FONTS.sans, fontSize: 19, color: '#CBD5E1', marginTop: 3 }}>
                {beat.subtitle}
              </div>
            )}
          </div>
        </div>
      </DirectionalBlurLayer>
    </div>
  );
};
