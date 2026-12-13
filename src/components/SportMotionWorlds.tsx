import React from 'react';
import { Easing, interpolate, spring } from 'remotion';
import { FONTS } from '../themes';
import type { OverlayBeat } from '../types';
import { SceneTransition } from './SceneTransition';

const FPS = 30;

/**
 * 1. ULTRAMAN COLOR TIMER CRAMP (`anim-ultraman-timer`)
 * Cohesive Crisp Athletic Ivory (#F6F8FB) -> pulsing Color Timer shifting from calm cyan (4 KM awal)
 * to urgent flashing crimson ("TUING! TUING! TUING!") with animated muscle-cramp lightning bolts.
 */
export const AnimUltramanTimer: React.FC<{ beat: OverlayBeat; local: number; total: number }> = ({ beat, local, total }) => {
  const intro = spring({ frame: local, fps: FPS, config: { damping: 13, stiffness: 130 } });
  const dangerStart = Math.round(total * 0.34);
  const dangerP = interpolate(local, [dangerStart, dangerStart + 14], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  // Rhythmic "TUING-TUING-TUING" blink once timer hits critical
  const blink = dangerP > 0.3 ? 0.45 + 0.55 * Math.abs(Math.sin((local - dangerStart) * 0.42)) : 1;
  const ringExpand = ((local - dangerStart) * 5) % 130;
  const coreColor = dangerP > 0.5 ? '#E11D48' : '#0284C7';
  const glowColor = dangerP > 0.5 ? '#FB7185' : '#38BDF8';
  const gaugeFill = interpolate(local, [6, dangerStart + 8], [0.85, 0.14], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.quad),
  });

  return (
    <SceneTransition styleType={beat.transition ?? 'iris-portal'} local={local} total={total} ribbonA="#0284C7" ribbonB="#E11D48" bg="#F4F7FB">
      <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(circle at 50% 48%, #FFFFFF 0%, #E7EEF6 100%)' }} />

      <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }}>
        {/* Expanding "TUING!" sonar pulse rings */}
        {dangerP > 0.3 && (
          <>
            <circle
              cx={540}
              cy={905}
              r={145 + ringExpand}
              fill="none"
              stroke="#E11D48"
              strokeOpacity={Math.max(0, 0.55 - ringExpand / 220)}
              strokeWidth={5}
            />
            <circle
              cx={540}
              cy={905}
              r={145 + ((ringExpand + 65) % 130)}
              fill="none"
              stroke="#E11D48"
              strokeOpacity={Math.max(0, 0.45 - ((ringExpand + 65) % 130) / 220)}
              strokeWidth={3.5}
            />
          </>
        )}

        {/* Athletic chest armor V-silhouette (subtle, borderless) */}
        <g opacity={intro}>
          <path d="M 220 715 L 430 840 L 650 840 L 860 715 L 820 1090 L 540 1190 L 260 1090 Z" fill="#1E293B" opacity={0.07} />
          <path d="M 285 755 L 445 855 L 635 855 L 795 755" fill="none" stroke="#334155" strokeOpacity={0.22} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />

          {/* Outer metallic bezel */}
          <circle cx={540} cy={905} r={148} fill="#FFFFFF" stroke="#1E293B" strokeWidth={10} />
          {/* Draining stamina ring */}
          <circle
            cx={540}
            cy={905}
            r={124}
            fill="none"
            stroke="#E2E8F0"
            strokeWidth={14}
          />
          <circle
            cx={540}
            cy={905}
            r={124}
            fill="none"
            stroke={coreColor}
            strokeWidth={14}
            strokeLinecap="round"
            strokeDasharray={`${(2 * Math.PI * 124 * gaugeFill).toFixed(1)} 1000`}
            transform="rotate(-90 540 905)"
          />
          {/* Glowing faceted Color Timer crystal core */}
          <circle cx={540} cy={905} r={96} fill={coreColor} opacity={blink} />
          <circle cx={540} cy={905} r={68} fill={glowColor} opacity={blink * 0.72} />
          <ellipse cx={512} cy={872} rx={28} ry={16} fill="#FFFFFF" opacity={0.55 * blink} transform="rotate(-25 512 872)" />
        </g>

        {/* Cramp lightning bolts flanking timer when critical */}
        {dangerP > 0.3 && (
          <g opacity={dangerP * blink}>
            <path d="M 320 850 L 265 905 L 302 905 L 258 970" fill="none" stroke="#E11D48" strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />
            <path d="M 760 850 L 815 905 L 778 905 L 822 970" fill="none" stroke="#E11D48" strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />
            <text x={540} y={1135} textAnchor="middle" fill="#E11D48" fontFamily={FONTS.display} fontSize={44} letterSpacing="0.06em">
              TUING! TUING! TUING!
            </text>
          </g>
        )}

        {/* Top phase comparison labels (borderless) */}
        <g opacity={intro}>
          <text x={245} y={675} textAnchor="middle" fill="#0284C7" fontFamily={FONTS.mono} fontSize={22} fontWeight={800}>4 KM AWAL</text>
          <text x={245} y={705} textAnchor="middle" fill="#475569" fontFamily={FONTS.sans} fontSize={20} fontWeight={700}>Ngebut Zona 4</text>
          <text x={835} y={675} textAnchor="middle" fill="#E11D48" fontFamily={FONTS.mono} fontSize={22} fontWeight={800}>4 KM AKHIR</text>
          <text x={835} y={705} textAnchor="middle" fill="#475569" fontFamily={FONTS.sans} fontSize={20} fontWeight={700}>Otot Mentok!</text>
        </g>
      </svg>

      <div style={{ position: 'absolute', top: 260, left: 88, right: 88, textAlign: 'center', opacity: intro }}>
        <div style={{ fontFamily: FONTS.mono, fontSize: 20, fontWeight: 800, letterSpacing: '0.22em', color: coreColor }}>
          {beat.tag ?? 'KAPASITAS OTOT MENTOK'}
        </div>
        <div style={{ fontFamily: FONTS.display, fontSize: 60, lineHeight: 0.98, color: '#0F172A', marginTop: 10 }}>
          {beat.title ?? 'KAYAK ULTRAMAN!'}
        </div>
      </div>

      <div style={{ position: 'absolute', bottom: 295, left: 88, right: 88, textAlign: 'center', opacity: dangerP }}>
        <div style={{ fontFamily: FONTS.display, fontSize: 44, color: '#E11D48' }}>
          {beat.highlightPhrase ?? 'ASAM LAKTAT NUMPUK → KRAM!'}
        </div>
        {beat.subtitle && <div style={{ fontFamily: FONTS.sans, fontSize: 25, fontWeight: 600, color: '#475569', marginTop: 10 }}>{beat.subtitle}</div>}
      </div>
    </SceneTransition>
  );
};

/**
 * 2. LACTIC ACID VEIN FLUSH RECOVERY (`anim-lactic-flush`)
 * Matching Crisp Athletic Ivory (#F4F7FB) — zero contrast jump!
 * Animated calf-muscle vein circulation clearing red lactic-acid particles into calm emerald flow
 * as the runner pauses & takes glucose/caffeine.
 */
export const AnimLacticFlush: React.FC<{ beat: OverlayBeat; local: number; total: number }> = ({ beat, local, total }) => {
  const intro = spring({ frame: local, fps: FPS, config: { damping: 14, stiffness: 120 } });
  const flushP = interpolate(local, [12, Math.round(total * 0.72)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const step1 = spring({ frame: Math.max(0, local - 6), fps: FPS, config: { damping: 14, stiffness: 140 } });
  const step2 = spring({ frame: Math.max(0, local - 22), fps: FPS, config: { damping: 14, stiffness: 140 } });
  const step3 = spring({ frame: Math.max(0, local - 38), fps: FPS, config: { damping: 14, stiffness: 140 } });

  const lacticPct = Math.round(interpolate(flushP, [0, 1], [92, 14]));
  const barColor = flushP > 0.55 ? '#0D9488' : '#E11D48';

  return (
    <SceneTransition styleType={beat.transition ?? 'shutter-split'} local={local} total={total} ribbonA="#0D9488" ribbonB="#38BDF8" bg="#F4F7FB">
      <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(circle at 50% 48%, #FFFFFF 0%, #E7EEF6 100%)' }} />

      <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }}>
        {/* Stylized athletic calf/vein circulation silhouette (left side, borderless) */}
        <g opacity={intro}>
          {/* Smooth curved leg/calf muscle silhouette */}
          <path
            d="M 215 620 C 175 745, 165 895, 225 1030 L 245 1170 L 345 1170 L 365 1010 C 425 895, 415 745, 360 620 Z"
            fill="#FFFFFF"
            stroke="#CBD5E1"
            strokeWidth={5}
          />
          {/* Animated vein path flowing upward out of calf */}
          <path
            d="M 295 1140 C 280 1010, 325 900, 290 770 C 275 710, 290 660, 295 630"
            fill="none"
            stroke={barColor}
            strokeOpacity={0.32}
            strokeWidth={22}
            strokeLinecap="round"
          />
          {/* Flowing blood/lactic particles rising & turning emerald as they clear */}
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const t = ((local * 0.025 + i / 6) % 1);
            const py = interpolate(t, [0, 1], [1120, 645]);
            const px = 295 + Math.sin(t * Math.PI * 2.5) * 18;
            const isCleared = t < flushP;
            return (
              <circle
                key={i}
                cx={px}
                cy={py}
                r={isCleared ? 9 : 11}
                fill={isCleared ? '#0D9488' : '#E11D48'}
                opacity={0.9}
              />
            );
          })}

          {/* Live Lactic Acid Meter under calf */}
          <text x={290} y={1225} textAnchor="middle" fill={barColor} fontFamily={FONTS.mono} fontSize={24} fontWeight={800}>
            LAKTAT: {lacticPct}%
          </text>
        </g>

        {/* Curved organic connector arcs to 3 recovery steps on right */}
        {[
          { y: 710, num: '01', title: 'DIAM DULU', desc: 'Stop lari, biarin darah mengolah', p: step1, col: '#0D9488' },
          { y: 905, num: '02', title: 'GULA / KAFEIN', desc: 'Fruktosa, sukrosa, atau kafein', p: step2, col: '#0284C7' },
          { y: 1100, num: '03', title: 'JALAN LAGI', desc: 'Kram hilang, otot pulih normal', p: step3, col: '#059669' },
        ].map((s, i) => (
          <g key={i} opacity={s.p} transform={`translate(${((1 - s.p) * 32).toFixed(1)}, 0)`}>
            <circle cx={495} cy={s.y} r={34} fill={s.col} />
            <text x={495} y={s.y + 10} textAnchor="middle" fill="#FFFFFF" fontFamily={FONTS.mono} fontSize={24} fontWeight={800}>{s.num}</text>
            <text x={555} y={s.y - 4} fill="#0F172A" fontFamily={FONTS.display} fontSize={40}>{s.title}</text>
            <text x={555} y={s.y + 30} fill="#475569" fontFamily={FONTS.sans} fontSize={22} fontWeight={600}>{s.desc}</text>
          </g>
        ))}
      </svg>

      <div style={{ position: 'absolute', top: 260, left: 88, right: 88, textAlign: 'center', opacity: intro }}>
        <div style={{ fontFamily: FONTS.mono, fontSize: 20, fontWeight: 800, letterSpacing: '0.22em', color: '#0D9488' }}>
          {beat.tag ?? 'SOLUSI DR. TIRTA'}
        </div>
        <div style={{ fontFamily: FONTS.display, fontSize: 60, lineHeight: 0.98, color: '#0F172A', marginTop: 10 }}>
          {beat.title ?? 'CARA HILANGKAN KRAM'}
        </div>
      </div>

      <div style={{ position: 'absolute', bottom: 295, left: 88, right: 88, textAlign: 'center', opacity: step3 }}>
        <div style={{ fontFamily: FONTS.display, fontSize: 46, color: '#0D9488' }}>
          {beat.highlightPhrase ?? 'SOLUSI KRAM = DIAM!'}
        </div>
        {beat.subtitle && <div style={{ fontFamily: FONTS.sans, fontSize: 25, fontWeight: 600, color: '#475569', marginTop: 10 }}>{beat.subtitle}</div>}
      </div>
    </SceneTransition>
  );
};
