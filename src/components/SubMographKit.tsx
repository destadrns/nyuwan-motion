import React from 'react';
import { Easing, interpolate, interpolateColors, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { BoilFilter, SAFE_9_16, SceneTexture, SPRING_PRESETS, pendulumDeg } from './KineticMotionKit';

/**
 * 7 Sub-Motion-Graphics Disciplines beyond kinetic typography/cards.
 * Built strictly inside SAFE_9_16 (x: 72..888, y: 252..1390) on 1080x1920.
 */

/** 1. Paper Collage / Mixed-Media (Vox / Johnny Harris style, 12 fps stop-motion). */
export const PaperCollageScene: React.FC<{
  kicker?: string;
  headline: string;
  highlight: string;
  leftTag: string;
  rightTag: string;
  leftMedia: React.ReactNode;
  rightMedia: React.ReactNode;
  accent?: string;
  threadColor?: string;
}> = ({
  kicker = 'ARSIP INVESTIGASI',
  headline,
  highlight,
  leftTag,
  rightTag,
  leftMedia,
  rightMedia,
  accent = '#F0C429',
  threadColor = '#C8282B',
}) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = (d: number) => spring({ frame: Math.max(0, f - d), fps, config: SPRING_PRESETS.snappy });
  const draw = interpolate(f, [6, 36], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  const floatL = Math.sin(f * 0.06) * 4;
  const floatR = Math.cos(f * 0.055) * 4;
  const parts = headline.split(highlight);
  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
      <SceneTexture kind="photocopy-boil" frame={f} accent={accent} />
      <BoilFilter id="col-boil" frame={f} scale={1.1} freq={0.028} />

      <div style={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(rgba(23,21,18,0.09) 1.5px, transparent 1.5px)', backgroundSize: '20px 20px', opacity: 0.55, pointerEvents: 'none' }} />
      {/* Subtle torn newsprint backing scrap behind headline */}
      <div style={{ position: 'absolute', left: SAFE_9_16.left - 12, right: SAFE_9_16.right - 12, top: SAFE_9_16.top - 12, height: 245, background: 'rgba(255,252,244,0.68)', transform: 'rotate(-0.8deg)', clipPath: 'polygon(0% 4%, 18% 0%, 44% 3%, 72% 0%, 100% 4%, 99% 96%, 76% 100%, 48% 96%, 16% 100%, 1% 95%)' }} />
      <div style={{ position: 'absolute', left: SAFE_9_16.left, right: SAFE_9_16.right, top: SAFE_9_16.top }}>
        <div style={{ fontFamily: 'NyuwanMono', fontSize: 21, letterSpacing: 3, color: threadColor, marginBottom: 14 }}>{kicker.toUpperCase()}</div>
        <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 64, lineHeight: 1.06, color: '#171512', textWrap: 'balance' }}>
          {parts[0]}
          <span style={{ background: `linear-gradient(transparent 14%, ${accent} ${(draw * 100).toFixed(0)}%, transparent ${(draw * 100 + 2).toFixed(0)}%)`, padding: '0 8px' }}>
            {highlight}
          </span>
          {parts.slice(1).join(highlight)}
        </div>
      </div>

      {/* Left torn-paper cutout */}
      <div style={{ position: 'absolute', left: 68, top: 470, width: 416, transform: `translateY(${floatL.toFixed(1)}px) rotate(-2.2deg) scale(${(0.88 + pop(2) * 0.12).toFixed(3)})`, filter: 'drop-shadow(0 20px 30px rgba(23,21,18,0.28))' }}>
        <div style={{ position: 'absolute', top: -18, left: 26, width: 112, height: 28, background: 'rgba(218,198,158,0.85)', transform: 'rotate(-14deg)', zIndex: 3 }} />
        <div style={{ background: '#FFFDF8', padding: 14, clipPath: 'polygon(1% 2%, 24% 0%, 52% 2%, 81% 0%, 99% 3%, 98% 97%, 72% 100%, 40% 97%, 12% 100%, 0% 96%)' }}>
          <div style={{ height: 420, overflow: 'hidden', background: '#222' }}>{leftMedia}</div>
          <div style={{ fontFamily: 'NyuwanMono', fontSize: 20, color: '#171512', textAlign: 'center', paddingTop: 12, letterSpacing: 1.5 }}>{leftTag.toUpperCase()}</div>
        </div>
        <div style={{ position: 'absolute', top: -12, left: '50%', width: 28, height: 28, marginLeft: -14, borderRadius: '50%', background: threadColor, boxShadow: '0 5px 10px rgba(0,0,0,0.35)', border: '3px solid #FFFDF8' }} />
      </div>

      {/* Right torn-paper cutout */}
      <div style={{ position: 'absolute', right: SAFE_9_16.right, top: 695, width: 376, transform: `translateY(${floatR.toFixed(1)}px) rotate(2.0deg) scale(${(0.88 + pop(10) * 0.12).toFixed(3)})`, filter: 'drop-shadow(0 22px 34px rgba(23,21,18,0.30))' }}>
        <div style={{ position: 'absolute', top: -16, right: 24, width: 112, height: 28, background: 'rgba(218,198,158,0.85)', transform: 'rotate(12deg)', zIndex: 3 }} />
        <div style={{ background: '#FFFDF8', padding: 14, clipPath: 'polygon(0% 1%, 32% 3%, 66% 0%, 100% 2%, 99% 98%, 74% 96%, 45% 100%, 18% 97%, 1% 99%)' }}>
          <div style={{ height: 390, overflow: 'hidden', background: '#222' }}>{rightMedia}</div>
          <div style={{ fontFamily: 'NyuwanMono', fontSize: 20, color: '#171512', textAlign: 'center', paddingTop: 12, letterSpacing: 1.5 }}>{rightTag.toUpperCase()}</div>
        </div>
        <div style={{ position: 'absolute', top: -12, left: '50%', width: 28, height: 28, marginLeft: -14, borderRadius: '50%', background: threadColor, boxShadow: '0 5px 10px rgba(0,0,0,0.35)', border: '3px solid #FFFDF8' }} />
      </div>

      {/* Red yarn string connecting pushpins */}
      <svg viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', filter: 'url(#col-boil)' }}>
        <path
          d="M276,472 Q520,645 804,698"
          fill="none"
          stroke={threadColor}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray="640"
          strokeDashoffset={640 * (1 - draw)}
        />
        <path d="M68,1072 Q190,1045 318,1068" fill="none" stroke={accent} strokeWidth="14" strokeLinecap="round" opacity={draw * 0.65} />
      </svg>

      {/* Handwritten quote + bottom dossier clue strip so lower band feels like a real desk board */}
      <div style={{ position: 'absolute', left: 68, top: 1005, maxWidth: 400, fontFamily: 'NyuwanSerif', fontStyle: 'italic', fontSize: 40, lineHeight: 1.15, color: 'rgba(23,21,18,0.88)', transform: 'rotate(-1deg)' }}>
        “Dua fakta ini saling terhubung.”
      </div>
      <div style={{ position: 'absolute', left: SAFE_9_16.left, right: SAFE_9_16.right, top: 1200, display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '3px dashed rgba(23,21,18,0.34)', borderBottom: '3px dashed rgba(23,21,18,0.34)', padding: '22px 0' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <span style={{ border: `4px solid ${threadColor}`, color: threadColor, fontFamily: 'NyuwanMono', fontSize: 21, fontWeight: 700, padding: '6px 16px', transform: 'rotate(-3deg)' }}>COCOK</span>
          <span style={{ fontFamily: 'NyuwanMono', fontSize: 20, color: '#332E29', letterSpacing: 1.5 }}>2 POTONGAN · 1 GARIS</span>
        </div>
        <div style={{ width: 140, height: 44, background: 'repeating-linear-gradient(90deg, #171512 0 4px, transparent 4px 9px, #171512 9px 14px, transparent 14px 20px)' }} />
      </div>
      <div style={{ position: 'absolute', left: SAFE_9_16.left, right: SAFE_9_16.right, top: 1318, display: 'flex', justifyContent: 'space-between', fontFamily: 'NyuwanMono', fontSize: 17, letterSpacing: 2, color: 'rgba(23,21,18,0.52)' }}>
        <span>|··|··|··|··|··|··|··|</span>
        <span>FILE 01–02</span>
        <span>|··|··|··|··|··|··|··|</span>
      </div>
    </div>
  );
};

/** 2. Shape Morph / Icon Explainer (Kurzgesagt-inspired geometric morph with rich layered depth). */
export const ShapeMorphScene: React.FC<{
  stages: [string, string, string];
  subtitles?: [string, string, string];
  headline?: string;
  kicker?: string;
  accent?: string;
  accent2?: string;
  bg?: string;
}> = ({
  stages,
  subtitles = ['Mulai dari jam yang kamu punya', 'Ubah konsistensi jadi hasil nyata', 'Tentukan arah tanpa ragu'],
  headline = 'Satu proses, tiga wujud',
  kicker = 'TRANSFORMASI NILAI',
  accent = '#27C492',
  accent2 = '#F0C429',
  bg = '#0C1420',
}) => {
  const f = useCurrentFrame();
  const t = interpolate(f, [0, 72], [0, 2], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic) });
  const stageIdx = Math.min(2, Math.round(t));
  const rad = t <= 1 ? interpolate(t, [0, 1], [172, 58]) : interpolate(t, [1, 2], [58, 34]);
  const rot = t <= 1 ? interpolate(t, [0, 1], [0, 0]) : interpolate(t, [1, 2], [0, 45]);
  const scale = 1 + 0.04 * Math.sin(t * Math.PI * 2);
  const fill = interpolateColors(t, [0, 1, 2], [accent, '#4FD1C5', accent2]);
  const handAng = (f * 3.6) % 360;
  // Smooth crossfade weights so icons & words melt smoothly instead of popping!
  const w0 = interpolate(t, [0, 0.35, 0.72], [1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const w1 = interpolate(t, [0.32, 0.85, 1.15, 1.65], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const w2 = interpolate(t, [1.28, 1.68, 2], [0, 1, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const weights = [w0, w1, w2];
  return (
    <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(circle at 50% 44%, #162436 0%, ${bg} 72%, #070B12 100%)`, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(rgba(255,255,255,0.12) 1.6px, transparent 1.6px)', backgroundSize: '36px 36px', opacity: 0.55 }} />
      <div style={{ position: 'absolute', left: '50%', top: 730, width: 680, height: 680, marginLeft: -340, marginTop: -340, borderRadius: '50%', background: fill, opacity: 0.2, filter: 'blur(96px)' }} />
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 520, background: `linear-gradient(180deg, transparent 0%, ${fill} 100%)`, opacity: 0.12 }} />

      <div style={{ position: 'absolute', left: SAFE_9_16.left, right: SAFE_9_16.right, top: SAFE_9_16.top }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <span style={{ fontFamily: 'NyuwanMono', fontSize: 21, letterSpacing: 3, color: fill }}>{kicker.toUpperCase()}</span>
          <span style={{ fontFamily: 'NyuwanMono', fontSize: 21, letterSpacing: 2, color: 'rgba(255,255,255,0.76)', border: '1.5px solid rgba(255,255,255,0.28)', borderRadius: 99, padding: '4px 16px' }}>0{stageIdx + 1} / 03</span>
        </div>
        <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 58, color: '#FFF', lineHeight: 1.05, letterSpacing: -2, textWrap: 'balance' }}>{headline}</div>
      </div>

      <div style={{ position: 'absolute', left: 0, right: 0, top: 430, textAlign: 'center', fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 360, lineHeight: 0.9, color: 'rgba(255,255,255,0.085)', letterSpacing: -16 }}>
        0{stageIdx + 1}
      </div>

      <svg viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
        <circle cx="540" cy="735" r="320" fill="none" stroke="rgba(255,255,255,0.24)" strokeWidth="2.5" strokeDasharray="10 14" transform={`rotate(${(f * 0.4).toFixed(1)} 540 735)`} />
        <circle cx="540" cy="735" r="388" fill="none" stroke={fill} strokeOpacity={0.42} strokeWidth="2" />
        <circle cx="540" cy="735" r="258" fill="none" stroke={fill} strokeWidth="7" strokeDasharray={1622} strokeDashoffset={1622 * (1 - (stageIdx + 1) / 3)} transform="rotate(-90 540 735)" opacity="0.9" />
        {Array.from({ length: 24 }).map((_, i) => {
          const a = (i / 24) * Math.PI * 2;
          const r1 = i % 6 === 0 ? 344 : 356;
          const r2 = 374;
          return (
            <line
              key={i}
              x1={540 + Math.cos(a) * r1}
              y1={735 + Math.sin(a) * r1}
              x2={540 + Math.cos(a) * r2}
              y2={735 + Math.sin(a) * r2}
              stroke={i % 6 === 0 ? fill : 'rgba(255,255,255,0.36)'}
              strokeWidth={i % 6 === 0 ? 5 : 2.5}
              strokeLinecap="round"
            />
          );
        })}
        <circle cx={540 + Math.cos((handAng * Math.PI) / 180) * 320} cy={735 + Math.sin((handAng * Math.PI) / 180) * 320} r="13" fill={fill} />
        <polygon points="150,490 176,536 124,536" fill="none" stroke={accent} strokeWidth="4" opacity="0.7" transform={`rotate(${(f * 1.2).toFixed(1)} 150 518)`} />
        <rect x="890" y="920" width="38" height="38" rx="8" fill="none" stroke={accent2} strokeWidth="4" opacity="0.7" transform={`rotate(${(-f * 1.0).toFixed(1)} 909 939)`} />
        <path d="M902,495 L938,495 M920,477 L920,513" stroke="rgba(255,255,255,0.58)" strokeWidth="5" strokeLinecap="round" />
        <path d="M132,960 L168,960 M150,942 L150,978" stroke={fill} strokeWidth="5" strokeLinecap="round" opacity="0.72" />
      </svg>

      <div style={{ position: 'absolute', left: '50%', top: 735, width: 420, height: 420, marginLeft: -210, marginTop: -210, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div
          style={{
            position: 'absolute',
            width: 396,
            height: 396,
            borderRadius: rad,
            border: `4px solid ${fill}`,
            opacity: 0.42,
            transform: `rotate(${(-rot * 0.4).toFixed(1)}deg) scale(${(scale * 1.04).toFixed(3)})`,
          }}
        />
        <div
          style={{
            width: 344,
            height: 344,
            borderRadius: rad,
            background: fill,
            transform: `rotate(${rot.toFixed(1)}deg) scale(${scale.toFixed(3)})`,
            boxShadow: `0 24px 64px rgba(0,0,0,0.45)`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            position: 'relative',
          }}
        >
          <div style={{ position: 'relative', width: 204, height: 204, transform: `rotate(${(-rot).toFixed(1)}deg)` }}>
            <svg viewBox="0 0 200 200" style={{ position: 'absolute', inset: 0, opacity: w0, transform: `scale(${(0.8 + 0.2 * w0).toFixed(3)})` }}>
              <circle cx="100" cy="100" r="74" fill="none" stroke="#0C1420" strokeWidth="14" />
              <line x1="100" y1="100" x2="100" y2="52" stroke="#0C1420" strokeWidth="14" strokeLinecap="round" transform={`rotate(${handAng} 100 100)`} />
              <line x1="100" y1="100" x2="138" y2="100" stroke="#0C1420" strokeWidth="14" strokeLinecap="round" />
              <circle cx="100" cy="100" r="12" fill="#0C1420" />
            </svg>
            <svg viewBox="0 0 200 200" style={{ position: 'absolute', inset: 0, opacity: w1, transform: `scale(${(0.8 + 0.2 * w1).toFixed(3)})` }}>
              <rect x="34" y="96" width="34" height="68" rx="8" fill="#0C1420" />
              <rect x="83" y="66" width="34" height="98" rx="8" fill="#0C1420" />
              <rect x="132" y="36" width="34" height="128" rx="8" fill="#0C1420" />
            </svg>
            <svg viewBox="0 0 200 200" style={{ position: 'absolute', inset: 0, opacity: w2, transform: `scale(${(0.8 + 0.2 * w2).toFixed(3)})` }}>
              <circle cx="100" cy="100" r="72" fill="none" stroke="#0C1420" strokeWidth="12" />
              <polygon points="100,36 122,100 100,164 78,100" fill="#0C1420" />
              <circle cx="100" cy="100" r="10" fill={fill} />
            </svg>
          </div>
        </div>
      </div>

      <div style={{ position: 'absolute', left: SAFE_9_16.left, right: SAFE_9_16.right, top: 1095, textAlign: 'center' }}>
        <div style={{ position: 'relative', height: 156 }}>
          {stages.map((s, i) => (
            <div key={s} style={{ position: 'absolute', left: 0, right: 0, top: 0, opacity: weights[i], transform: `translateY(${((1 - weights[i]) * 18).toFixed(1)}px)` }}>
              <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 102, color: '#FFF', letterSpacing: -3, lineHeight: 0.96 }}>{s}</div>
              <div style={{ fontFamily: 'NyuwanSerif', fontStyle: 'italic', fontSize: 38, color: 'rgba(255,255,255,0.86)', marginTop: 10 }}>{subtitles[i]}</div>
            </div>
          ))}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16, marginTop: 34 }}>
          {stages.map((s, i) => {
            const barFill = Math.max(0, Math.min(1, t - (i - 1)));
            return (
              <div key={s} style={{ textAlign: 'left' }}>
                <div style={{ height: 8, borderRadius: 99, background: 'rgba(255,255,255,0.18)', marginBottom: 10, overflow: 'hidden' }}>
                  <div style={{ width: `${(i === 0 ? 1 : barFill) * 100}%`, height: '100%', background: fill, borderRadius: 99 }} />
                </div>
                <div style={{ fontFamily: 'NyuwanMono', fontSize: 20, color: i === stageIdx ? '#FFF' : 'rgba(255,255,255,0.52)', letterSpacing: 1.5 }}>0{i + 1} {s}</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/** 3. Doodle / Line-Boil hand-drawn annotations directly over live speaker reactions (10 fps). */
export const DoodleBoilOverlay: React.FC<{
  note: string;
  mark?: string;
  accent?: string;
  durF?: number;
}> = ({ note, mark = '!', accent = '#FFD84D', durF = 90 }) => {
  const f = useCurrentFrame();
  const draw = interpolate(f, [4, 28], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  const op = Math.min(
    interpolate(f, [0, 8], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }),
    interpolate(f, [Math.max(0, durF - 9), durF], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }),
  );
  return (
    <div style={{ position: 'absolute', inset: 0, opacity: op, pointerEvents: 'none' }}>
      <BoilFilter id="doodle-boil" frame={f} scale={1.3} freq={0.032} />
      <svg viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', filter: 'url(#doodle-boil)' }}>
        {/* Expressive sunburst ticks top-right (clears face & watermark!) */}
        <line x1="775" y1="455" x2="830" y2="412" stroke={accent} strokeWidth="12" strokeLinecap="round" opacity={draw} />
        <line x1="798" y1="528" x2="838" y2="522" stroke={accent} strokeWidth="12" strokeLinecap="round" opacity={draw} />
        <line x1="786" y1="600" x2="834" y2="628" stroke={accent} strokeWidth="12" strokeLinecap="round" opacity={draw} />
        {/* Wobbly pointer arrow from top-left note down toward reaction */}
        <path
          d="M210,330 Q265,420 355,445"
          fill="none"
          stroke={accent}
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray="240"
          strokeDashoffset={240 * (1 - draw)}
        />
        <path d="M322,418 L360,446 L318,468" fill="none" stroke={accent} strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" opacity={draw > 0.7 ? 1 : 0} />
        {/* Loose hand-drawn oval highlight around short handwritten mark */}
        <ellipse cx="905" cy="525" rx="54" ry="54" fill="none" stroke="#FFFFFF" strokeWidth="7" opacity={draw} />
      </svg>
      <div style={{ position: 'absolute', left: SAFE_9_16.left, top: SAFE_9_16.top, maxWidth: 420, fontFamily: 'NyuwanSerif', fontStyle: 'italic', fontSize: 64, lineHeight: 1.0, color: accent, transform: `rotate(${(-4 + pendulumDeg(f / 30, 3, 6, 2)).toFixed(1)}deg)`, textShadow: '0 6px 22px rgba(0,0,0,0.85)' }}>
        {note}
      </div>
      <div style={{ position: 'absolute', left: 778, top: 472, width: 86, textAlign: 'center', fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 78, color: '#FFF', textShadow: '0 6px 20px rgba(0,0,0,0.85)' }}>
        {mark}
      </div>
    </div>
  );
};

/** 4. 2.5D Parallax / Multi-Plane Diorama with distinct depth velocities. */
export const ParallaxDioramaScene: React.FC<{
  bgYear: string;
  title: string;
  milestone: string;
  subject: React.ReactNode;
  accent?: string;
}> = ({ bgYear, title, milestone, subject, accent = '#27C492' }) => {
  const f = useCurrentFrame();
  const pan = interpolate(f, [0, 90], [-1, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.sin) });
  return (
    <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #0E1B28 0%, #1F3B4D 44%, #112432 72%, #080E14 100%)', overflow: 'hidden' }}>
      {/* Atmospheric horizon glow & subtle drifting dust */}
      <div style={{ position: 'absolute', left: '50%', top: 740, width: 920, height: 520, marginLeft: -460, marginTop: -260, borderRadius: '50%', background: `radial-gradient(ellipse, ${accent}38 0%, transparent 66%)` }} />
      {/* Plane 0: dual misty ridge silhouettes (0.25x & 0.4x) */}
      <svg viewBox="0 0 1280 1920" style={{ position: 'absolute', left: -100 + pan * 14, top: 0, width: 1280, height: 1920, opacity: 0.58 }}>
        <path d="M0,1040 L210,760 L430,930 L690,640 L940,910 L1180,740 L1280,860 L1280,1920 L0,1920 Z" fill="#132533" />
        <path d="M0,1260 L260,1020 L540,1180 L840,960 L1120,1140 L1280,1050 L1280,1920 L0,1920 Z" fill="#0B1620" />
      </svg>
      {/* Topographic rings + dust motes */}
      <svg viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', opacity: 0.34 }}>
        <ellipse cx={540 + pan * 24} cy={780} rx={480} ry={220} fill="none" stroke={accent} strokeWidth="2" strokeDasharray="8 12" />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <circle key={i} cx={140 + i * 165 - pan * (18 + i * 6)} cy={320 + (i % 3) * 340 + Math.sin(f * 0.06 + i) * 18} r={4 + (i % 2) * 3} fill="#FFFFFF" opacity="0.55" />
        ))}
      </svg>

      {/* Plane 1: oversized mid-far year (0.55x) */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: 235, textAlign: 'center', fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 310, lineHeight: 0.85, color: 'rgba(255,255,255,0.14)', letterSpacing: -14, transform: `translateX(${(pan * -36).toFixed(1)}px)` }}>
        {bgYear}
      </div>

      {/* Plane 2: hero subject frame + caption (1.0x) */}
      <div style={{ position: 'absolute', left: 190, right: 190, top: 430, height: 670, borderRadius: 42, overflow: 'hidden', border: `3px solid ${accent}99`, boxShadow: `0 40px 90px rgba(0,0,0,0.58), 0 0 60px ${accent}22`, transform: `translateX(${(pan * 18).toFixed(1)}px) scale(${(1.0 + Math.abs(pan) * 0.025).toFixed(3)})` }}>
        {subject}
      </div>
      <div style={{ position: 'absolute', left: SAFE_9_16.left, right: SAFE_9_16.right, top: 1138, textAlign: 'center', transform: `translateX(${(pan * 20).toFixed(1)}px)` }}>
        <div style={{ display: 'inline-block', background: accent, color: '#0A1215', fontFamily: 'NyuwanMono', fontSize: 20, letterSpacing: 2.5, padding: '6px 20px', borderRadius: 99, marginBottom: 12 }}>{milestone.toUpperCase()}</div>
        <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 52, color: '#FFF', letterSpacing: -1.6, lineHeight: 1.06, textWrap: 'balance' }}>{title}</div>
      </div>
      {/* Lower depth calibration bar */}
      <div style={{ position: 'absolute', left: SAFE_9_16.left, right: SAFE_9_16.right, top: 1280, display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1.5px solid rgba(255,255,255,0.18)', paddingTop: 18, fontFamily: 'NyuwanMono', fontSize: 18, letterSpacing: 2, color: 'rgba(255,255,255,0.58)' }}>
        <span>Z-0 LATAR</span>
        <span style={{ color: accent }}>Z-2 SUBJEK</span>
        <span>Z-3 BOKEH</span>
      </div>

      {/* Plane 3: blurred foreground bokeh leaves/edges (1.8x) */}
      <div style={{ position: 'absolute', left: -75 - pan * 62, bottom: 240, width: 230, height: 560, borderRadius: '0 140px 140px 0', background: 'rgba(4,10,16,0.9)', filter: 'blur(12px)' }} />
      <div style={{ position: 'absolute', right: -75 - pan * 62, top: 530, width: 200, height: 460, borderRadius: '140px 0 0 140px', background: 'rgba(4,10,16,0.84)', filter: 'blur(12px)' }} />
    </div>
  );
};

/** 5. Zoom-Out Data Storytelling (FT / NYT editorial style scaling from short to long view). */
export const ZoomOutChartScene: React.FC<{
  kicker?: string;
  headline: string;
  shortLabel: string;
  longLabel: string;
  endValue: string;
  accent?: string;
}> = ({
  kicker = 'PERSPEKTIF SKALA',
  headline,
  shortLabel = 'BULAN 1',
  longLabel = 'TAHUN 10',
  endValue = '+412%',
  accent = '#B91C1C',
}) => {
  const f = useCurrentFrame();
  const z = interpolate(f, [6, 44], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic) });
  // Smoothly expand visible data tail from tiny flat start to soaring long-term curve
  const allPts: Array<[number, number]> = [
    [128, 980], [216, 968], [304, 956], [392, 948], [480, 922],
    [568, 886], [656, 818], [744, 726], [832, 622], [920, 502], [1004, 392],
  ];
  const fullLine = allPts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x},${y}`).join(' ');
  const fullArea = `${fullLine} L1004,1060 L128,1060 Z`;
  // Smooth continuous clip reveal — zero discrete segment jumping!
  const clipRight = interpolate(z, [0, 1], [310, 1020]);
  const fIdx = z * (allPts.length - 1);
  const i0 = Math.min(allPts.length - 2, Math.floor(fIdx));
  const frac = fIdx - i0;
  const tipX = allPts[i0][0] + (allPts[i0 + 1][0] - allPts[i0][0]) * frac;
  const tipY = allPts[i0][1] + (allPts[i0 + 1][1] - allPts[i0][1]) * frac;
  const last: [number, number] = [tipX, tipY];
  return (
    <div style={{ position: 'absolute', inset: 0, background: '#F6E9DA', overflow: 'hidden' }}>
      {/* Editorial newsprint top rule */}
      <div style={{ position: 'absolute', left: SAFE_9_16.left, right: SAFE_9_16.right, top: SAFE_9_16.top, borderTop: `5px solid ${accent}`, paddingTop: 14, display: 'flex', justifyContent: 'space-between', fontFamily: 'NyuwanMono', fontSize: 19, letterSpacing: 2.5, color: '#57534E' }}>
        <span style={{ color: accent, fontWeight: 700 }}>{kicker.toUpperCase()}</span>
        <span>LAPORAN DATA</span>
      </div>
      <div style={{ position: 'absolute', left: SAFE_9_16.left, right: SAFE_9_16.right, top: SAFE_9_16.top + 52 }}>
        <div style={{ fontFamily: 'NyuwanSerif', fontStyle: 'italic', fontSize: 64, lineHeight: 1.06, color: '#1C1917', textWrap: 'balance' }}>{headline}</div>
      </div>

      <svg viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
        <defs>
          <clipPath id="zo-reveal">
            <rect x="0" y="0" width={Math.max(128, Math.min(1020, clipRight > tipX ? tipX + 2 : clipRight))} height="1920" />
          </clipPath>
        </defs>
        {([
          [500, '400%'], [640, '300%'], [780, '200%'], [920, '100%'], [1060, '0%'],
        ] as Array<[number, string]>).map(([y, lbl]) => (
          <React.Fragment key={y}>
            <line x1="128" y1={y} x2="1004" y2={y} stroke="rgba(28,25,23,0.14)" strokeWidth="2" />
            <text x="64" y={y + 7} fill="#78716C" fontFamily="NyuwanMono" fontSize="19">{lbl}</text>
          </React.Fragment>
        ))}
        <line x1="128" y1="955" x2="1004" y2="955" stroke="rgba(28,25,23,0.34)" strokeWidth="3" strokeDasharray="10 10" />
        <text x="136" y="942" fill="#57534E" fontFamily="NyuwanMono" fontSize="18">RATA-RATA PENDEK</text>
        <g clipPath="url(#zo-reveal)">
          <path d={fullArea} fill={`${accent}26`} />
          <path d={fullLine} fill="none" stroke={accent} strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
        </g>
        <circle cx={last[0]} cy={last[1]} r="16" fill={accent} stroke="#F6E9DA" strokeWidth="6" />
        <line x1={last[0]} y1={last[1]} x2={last[0]} y2="1060" stroke={accent} strokeWidth="3" strokeDasharray="8 8" opacity={0.65} />
        <rect x="64" y="420" width="940" height="2" fill="rgba(28,25,23,0.18)" />
      </svg>

      <div style={{ position: 'absolute', left: 128, right: SAFE_9_16.right, top: 1082, display: 'flex', justifyContent: 'space-between', fontFamily: 'NyuwanMono', fontSize: 21, color: '#57534E' }}>
        <span>{shortLabel}</span>
        <span style={{ color: accent, fontWeight: 700 }}>{z > 0.65 ? longLabel : '...'}</span>
      </div>

      {/* Rich 3-column editorial stat strip */}
      <div style={{ position: 'absolute', left: SAFE_9_16.left, right: SAFE_9_16.right, top: 1152, borderTop: '3px solid #1C1917', borderBottom: '2px solid rgba(28,25,23,0.22)', padding: '24px 0', display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 20 }}>
        <div>
          <div style={{ fontFamily: 'NyuwanMono', fontSize: 17, color: '#78716C', letterSpacing: 1.5 }}>{shortLabel}</div>
          <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 44, color: '#1C1917' }}>+4%</div>
        </div>
        <div style={{ borderLeft: '1.5px solid rgba(28,25,23,0.2)', paddingLeft: 20 }}>
          <div style={{ fontFamily: 'NyuwanMono', fontSize: 17, color: '#78716C', letterSpacing: 1.5 }}>TITIK BALIK</div>
          <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 44, color: '#1C1917' }}>THN 4</div>
        </div>
        <div style={{ borderLeft: '1.5px solid rgba(28,25,23,0.2)', paddingLeft: 20, textAlign: 'right' }}>
          <div style={{ fontFamily: 'NyuwanMono', fontSize: 17, color: accent, letterSpacing: 1.5 }}>PUNCAK</div>
          <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 48, color: accent, letterSpacing: -1.5 }}>{z > 0.55 ? endValue : '+4%'}</div>
        </div>
      </div>
    </div>
  );
};

/** 6. Analog Film / Super-8 / Zine overlay directly over live nostalgic footage (12 fps). */
export const AnalogFilmOverlay: React.FC<{
  caption: string;
  dateStamp?: string;
  accent?: string;
  bottom?: number;
}> = ({ caption, dateStamp = "'26 12 26", accent = '#FF8A3D', bottom = SAFE_9_16.overlayBottom }) => {
  const f = useCurrentFrame();
  const scroll = (f * 1.1) % 60;
  const leak = 0.16 + 0.08 * Math.sin(f * 0.09);
  const op = interpolate(f, [0, 8], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden', opacity: op }}>
      <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(ellipse at 12% 22%, rgba(255,140,60,${leak.toFixed(2)}) 0%, transparent 48%), linear-gradient(180deg, rgba(20,12,6,0.28) 0%, transparent 28%, transparent 64%, rgba(16,10,6,0.72) 100%)` }} />
      <div style={{ position: 'absolute', inset: 0, border: '44px solid #0C0907', boxSizing: 'border-box' }} />
      <div style={{ position: 'absolute', inset: 44, borderRadius: 28, boxShadow: '0 0 0 40px #0C0907, inset 0 0 38px rgba(0,0,0,0.55)' }} />
      {[340, 960, 1580].map((y) => (
        <div key={y} style={{ position: 'absolute', left: 10, top: y + scroll - 30, width: 22, height: 42, borderRadius: 5, background: 'rgba(244,239,227,0.55)' }} />
      ))}
      <div style={{ position: 'absolute', left: SAFE_9_16.left, right: SAFE_9_16.right, bottom, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 24 }}>
        <div style={{ fontFamily: 'NyuwanSerif', fontStyle: 'italic', fontSize: 52, lineHeight: 1.12, color: '#FFF6E8', maxWidth: 640, textWrap: 'balance', textShadow: '0 4px 20px rgba(0,0,0,0.82)' }}>
          {caption}
        </div>
        <div style={{ fontFamily: 'NyuwanMono', fontSize: 28, letterSpacing: 2, color: accent, textShadow: `0 0 14px ${accent}99`, whiteSpace: 'nowrap' }}>
          {dateStamp}
        </div>
      </div>
    </div>
  );
};

/** 7. Minimal Negative Space — calm crafted editorial title card with warm light aura & radial emblem. */
export const MinimalBreathScene: React.FC<{
  line: string;
  sub?: string;
  note?: string;
  accent?: string;
  dark?: boolean;
}> = ({ line, sub, note = 'Tarik · tahan · lepas', accent = '#27C492', dark = true }) => {
  const f = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const breath = 1 + 0.08 * Math.sin(f * 0.08);
  const progress = interpolate(f, [0, Math.max(1, durationInFrames)], [0, 100], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const bg = dark
    ? 'radial-gradient(ellipse at 50% 42%, #182924 0%, #0E1514 58%, #090C0C 100%)'
    : 'radial-gradient(ellipse at 50% 42%, #FFFDF8 0%, #F1ECE1 68%, #E4DDD0 100%)';
  const ink = dark ? '#F5F2EB' : '#141311';
  const lineCol = dark ? 'rgba(245,242,235,0.24)' : 'rgba(20,19,17,0.22)';
  return (
    <div style={{ position: 'absolute', inset: 0, background: bg, overflow: 'hidden', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', padding: '0 96px 120px' }}>
      <div style={{ position: 'absolute', left: '16%', top: '24%', width: 460, height: 460, borderRadius: '50%', background: 'radial-gradient(circle, rgba(212,164,89,0.16) 0%, transparent 68%)', transform: `translateY(${Math.sin(f * 0.05) * 20}px)`, pointerEvents: 'none' }} />
      <div style={{ position: 'absolute', left: '50%', top: '44%', width: 780, height: 780, marginLeft: -390, marginTop: -390, borderRadius: '50%', background: `radial-gradient(circle, ${accent}32 0%, transparent 64%)`, transform: `scale(${breath.toFixed(3)})`, pointerEvents: 'none' }} />

      <div style={{ position: 'absolute', left: SAFE_9_16.left, right: SAFE_9_16.right, top: SAFE_9_16.top, bottom: SAFE_9_16.bottom, border: `1.5px solid ${lineCol}`, borderRadius: 30, pointerEvents: 'none' }} />
      <div style={{ position: 'absolute', left: SAFE_9_16.left + 32, right: SAFE_9_16.right + 32, top: SAFE_9_16.top + 32, display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontFamily: 'NyuwanMono', fontSize: 19, letterSpacing: 3, color: dark ? 'rgba(245,242,235,0.68)' : 'rgba(20,19,17,0.68)' }}>
        <span style={{ color: accent }}>● JEDA · TENANG</span>
        <span>01 / 01</span>
      </div>

      <div style={{ position: 'relative', width: 320, height: 320, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 56 }}>
        <svg viewBox="0 0 320 320" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', transform: `rotate(${(f * 0.35).toFixed(1)}deg)` }}>
          {Array.from({ length: 24 }).map((_, i) => {
            const a = (i / 24) * Math.PI * 2;
            const len = i % 3 === 0 ? 18 : 10;
            return (
              <line
                key={i}
                x1={160 + Math.cos(a) * 124}
                y1={160 + Math.sin(a) * 124}
                x2={160 + Math.cos(a) * (124 + len)}
                y2={160 + Math.sin(a) * (124 + len)}
                stroke={i % 3 === 0 ? accent : lineCol}
                strokeWidth={i % 3 === 0 ? 3.5 : 2}
                strokeLinecap="round"
              />
            );
          })}
          <circle cx="160" cy="160" r="108" fill="none" stroke={accent} strokeWidth="3" strokeDasharray="190 480" opacity="0.85" />
        </svg>
        <div style={{ position: 'absolute', width: 170, height: 170, borderRadius: '50%', border: `2px solid ${accent}66`, transform: `scale(${(breath * 1.06).toFixed(3)})` }} />
        <div style={{ width: 92, height: 92, borderRadius: '50%', border: `3px solid ${accent}`, transform: `scale(${breath.toFixed(3)})`, display: 'flex', alignItems: 'center', justifyContent: 'center', background: `${accent}18` }}>
          <div style={{ width: 22, height: 22, borderRadius: '50%', background: accent, boxShadow: `0 0 32px ${accent}` }} />
        </div>
      </div>

      <div style={{ width: 140, height: 2.5, background: accent, opacity: 0.8, marginBottom: 34 }} />
      <div style={{ fontFamily: 'NyuwanSerif', fontStyle: 'italic', fontSize: 66, lineHeight: 1.22, color: ink, textAlign: 'center', textWrap: 'balance', maxWidth: 800, textShadow: '0 4px 24px rgba(0,0,0,0.35)' }}>
        {line}
      </div>
      {sub ? (
        <div style={{ fontFamily: 'NyuwanMono', fontSize: 22, letterSpacing: 4, color: accent, marginTop: 32 }}>
          {sub.toUpperCase()}
        </div>
      ) : null}

      <div style={{ position: 'absolute', left: SAFE_9_16.left + 40, right: SAFE_9_16.right + 40, bottom: SAFE_9_16.bottom + 36 }}>
        <div style={{ height: 3, borderRadius: 99, background: lineCol, position: 'relative', overflow: 'visible' }}>
          <div style={{ width: `${progress}%`, height: '100%', background: accent, borderRadius: 99 }} />
          <div style={{ position: 'absolute', left: `${progress}%`, top: -6, width: 15, height: 15, marginLeft: -7.5, borderRadius: '50%', background: accent, boxShadow: `0 0 18px ${accent}` }} />
        </div>
        <div style={{ fontFamily: 'NyuwanSerif', fontStyle: 'italic', fontSize: 30, color: dark ? 'rgba(245,242,235,0.62)' : 'rgba(20,19,17,0.62)', textAlign: 'center', marginTop: 18 }}>
          {note}
        </div>
      </div>
    </div>
  );
};
