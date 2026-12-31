import React from 'react';
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import {
  BoilFilter,
  Card3D,
  LightSweep,
  MaskedWords,
  SAFE_9_16,
  SPRING_PRESETS,
  SceneTexture,
  cameraBreath,
  pendulumDeg,
  posterizeFrame,
} from './KineticMotionKit';

const HALFTONE_LIGHT = 'radial-gradient(rgba(17,18,20,0.085) 1.5px, transparent 1.5px)';
const DOT_DARK = 'radial-gradient(rgba(255,255,255,0.06) 1.5px, transparent 1.5px)';

const Breath: React.FC<{ amp?: number; children: React.ReactNode }> = ({ amp = 0.7, children }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const b = cameraBreath(f, fps, 6 * amp, 4 * amp, 0.012 * amp);
  return (
    <div style={{ position: 'absolute', inset: 0, transform: `translate3d(${b.x.toFixed(1)}px,${b.y.toFixed(1)}px,0) scale(${b.scale.toFixed(4)}) rotate(${(b.rot * 0.6 * amp).toFixed(2)}deg)` }}>
      {children}
    </div>
  );
};

const Glow: React.FC<{ color: string; size: number; left: string; top: string; phase?: number }> = ({
  color, size, left, top, phase = 0,
}) => {
  const f = useCurrentFrame();
  return (
    <div style={{ position: 'absolute', left, top, width: size, height: size, borderRadius: '50%', background: `radial-gradient(circle, ${color} 0%, transparent 72%)`, transform: `translate(${(Math.sin(f * 0.05 + phase) * 24).toFixed(1)}px, ${(Math.cos(f * 0.04 + phase) * 20).toFixed(1)}px)`, pointerEvents: 'none' }} />
  );
};

const Fade: React.FC<{ durF?: number; children: React.ReactNode }> = ({ durF = 90, children }) => {
  const f = useCurrentFrame();
  const op = Math.min(
    interpolate(f, [0, 7], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }),
    interpolate(f, [Math.max(0, durF - 8), durF], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }),
  );
  return <div style={{ position: 'absolute', inset: 0, opacity: op, pointerEvents: 'none' }}>{children}</div>;
};

/** Style 06 — Evidence + PiP (full-scene halftone evidence clipping + tilted highlight + live PiP slot). */
export const EvidencePip: React.FC<{
  source: string;
  quote: string;
  highlight: string;
  tag?: string;
  accent?: string;
  pip?: React.ReactNode;
}> = ({ source, quote, highlight, tag = 'ARSIP BUKTI', accent = '#F0B429', pip }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sf = f;
  const hi = interpolate(sf, [10, 28], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  const parts = quote.split(highlight);
  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
      <SceneTexture kind="photocopy-boil" frame={f} accent={accent} />
      <BoilFilter id="ev-boil" frame={f} targetFps={10} scale={3} />
      <Glow color={`${accent}34`} size={540} left="420px" top="840px" />
      <Breath amp={0.65}>
        <div style={{ position: 'absolute', left: SAFE_9_16.left, right: SAFE_9_16.right, top: SAFE_9_16.top }}>
          <div style={{ display: 'inline-block', background: '#111214', color: accent, fontFamily: 'NyuwanMono', fontSize: 19, letterSpacing: 2.5, padding: '8px 18px', borderRadius: 99, transform: 'rotate(-2deg)', marginBottom: 24 }}>{tag}</div>
          <Card3D id="ev-card" frame={f} fps={fps} delay={0} fromY={40} restRotateY={3} restRotateX={2}>
            <div style={{ background: '#FFFDF8', border: '4px solid #111214', borderRadius: 28, padding: '40px 38px', transform: 'rotate(-1.2deg)', boxShadow: '12px 12px 0 #111214', position: 'relative', overflow: 'hidden' }}>
              <div style={{ fontFamily: 'NyuwanMono', fontSize: 19, color: '#64748B', letterSpacing: 2, marginBottom: 20 }}>{source.toUpperCase()}</div>
              <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 700, fontSize: 54, lineHeight: 1.18, color: '#111214' }}>
                {parts[0]}
                <span style={{ background: `linear-gradient(transparent 14%, ${accent} ${(hi * 100).toFixed(0)}%, transparent ${(hi * 100 + 2).toFixed(0)}%)`, padding: '0 8px' }}>{highlight}</span>
                {parts.slice(1).join(highlight)}
              </div>
              <LightSweep frame={f} startFrame={16} durationFrames={20} opacity={0.22} />
            </div>
          </Card3D>
          <div style={{ marginTop: 48, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 32 }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontFamily: 'NyuwanSerif', fontStyle: 'italic', fontSize: 48, lineHeight: 1.12, color: 'rgba(17,18,20,0.82)', transform: 'rotate(0.8deg)' }}>
                “Konteks asli tetap dijaga utuh.”
              </div>
              <div style={{ marginTop: 28, display: 'inline-flex', alignItems: 'center', gap: 12, background: '#111214', color: '#FFF', padding: '10px 22px', borderRadius: 99, fontFamily: 'NyuwanMono', fontSize: 20, letterSpacing: 1.5 }}>
                <span style={{ width: 10, height: 10, borderRadius: 99, background: accent }} />
                <span>TERVERIFIKASI</span>
              </div>
            </div>
            {pip ? (
              <div style={{ width: 340, height: 420, borderRadius: 24, border: '6px solid #111214', overflow: 'hidden', transform: `rotate(${pendulumDeg(sf / fps, 4, 6, 2.2).toFixed(2)}deg)`, boxShadow: '12px 12px 0 #111214', flexShrink: 0, filter: 'url(#ev-boil)' }}>
                {pip}
              </div>
            ) : null}
          </div>
          <div style={{ marginTop: 54, borderTop: '3px dashed rgba(17,18,20,0.34)', paddingTop: 26, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 20 }}>
            <div>
              <div style={{ fontFamily: 'NyuwanMono', fontSize: 19, color: '#475569', letterSpacing: 2 }}>DOKUMEN SUMBER</div>
              <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 700, fontSize: 32, color: '#111214' }}>Potongan Asli Tanpa Rekayasa</div>
            </div>
            <div style={{ width: 176, height: 54, flexShrink: 0, background: 'repeating-linear-gradient(90deg, #111214 0 5px, transparent 5px 10px, #111214 10px 17px, transparent 17px 22px)' }} />
          </div>
        </div>
      </Breath>
    </div>
  );
};

/** Style 09 — Story Insert (tactile tilted phone mockup + floating swinging stickers on halftone ground). */
export const StoryInsert: React.FC<{
  headline: string;
  accentWord: string;
  stickers: [string, string, string];
  accent?: string;
  media?: React.ReactNode;
}> = ({ headline, accentWord, stickers, accent = '#0E8A63', media }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sf = f;
  const pop = (d: number) => spring({ frame: Math.max(0, sf - d), fps, config: SPRING_PRESETS.punchy });
  const words = headline.split(' ');
  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
      <SceneTexture kind="crumpled-grid" frame={f} accent={accent} />
      <Glow color={`${accent}30`} size={620} left="280px" top="520px" />
      <Breath amp={0.7}>
        <div style={{ position: 'absolute', left: SAFE_9_16.left, right: SAFE_9_16.right, top: SAFE_9_16.top, textAlign: 'center' }}>
          <MaskedWords words={words} frame={f} fps={fps} fontSize={66} color="#111214" accentWord={accentWord} accentColor={accent} italicWord={accentWord} align="center" />
        </div>
        <div style={{ position: 'absolute', left: 240, top: 470 }}>
          <Card3D id="story-phone" frame={f} fps={fps} delay={4} fromY={60} restRotateY={-4} restRotateX={2}>
            <div style={{ width: 460, height: 720, borderRadius: 52, background: '#111214', padding: 18, boxShadow: '0 32px 72px rgba(17,18,20,0.32)', transform: 'rotate(1.4deg)' }}>
              <div style={{ width: '100%', height: '100%', borderRadius: 36, overflow: 'hidden', background: '#FAF6F1', position: 'relative' }}>
                {media ?? <div style={{ width: '100%', height: '100%', background: `linear-gradient(155deg, ${accent} 0%, #111214 100%)` }} />}
                <LightSweep frame={f} startFrame={14} durationFrames={22} opacity={0.25} />
              </div>
            </div>
          </Card3D>
        </div>
        <div style={{ position: 'absolute', left: SAFE_9_16.left, top: 615, background: '#FFFDF8', border: '4px solid #111214', padding: '12px 22px', borderRadius: 20, fontFamily: 'NyuwanMono', fontSize: 22, color: '#E63B2E', boxShadow: '5px 5px 0 #111214', transform: `rotate(${(-4 + pendulumDeg(sf / fps, 4, 7, 2.5)).toFixed(1)}deg) scale(${pop(8)})` }}>{stickers[0]}</div>
        <div style={{ position: 'absolute', right: SAFE_9_16.right, top: 580, background: '#F0B429', border: '4px solid #111214', padding: '12px 22px', borderRadius: 20, fontFamily: 'NyuwanMono', fontSize: 22, color: '#111214', boxShadow: '5px 5px 0 #111214', transform: `rotate(${(3.5 + pendulumDeg(sf / fps, 3, 6, 2.4)).toFixed(1)}deg) scale(${pop(14)})` }}>{stickers[1]}</div>
        <div style={{ position: 'absolute', right: SAFE_9_16.right, top: 1060, background: accent, border: '4px solid #111214', padding: '12px 22px', borderRadius: 20, fontFamily: 'NyuwanMono', fontSize: 22, color: '#FFF', boxShadow: '5px 5px 0 #111214', transform: `rotate(${(-2.5 + pendulumDeg(sf / fps, 3, 6, 2.3)).toFixed(1)}deg) scale(${pop(20)})` }}>{stickers[2]}</div>
        <div style={{ position: 'absolute', left: SAFE_9_16.left, bottom: SAFE_9_16.bottom, right: SAFE_9_16.right, display: 'flex', justifyContent: 'center' }}>
          <div style={{ background: '#111214', color: '#FFFDF8', borderRadius: 99, padding: '14px 32px', fontFamily: 'NyuwanMono', fontSize: 22, letterSpacing: 2, boxShadow: `0 12px 28px rgba(17,18,20,0.24)` }}>♥ 42K · ↻ 8.1K</div>
        </div>
      </Breath>
    </div>
  );
};

/** Style 11 — Timeline Reel (transparent horizontal year rail over live speaker). */
export const TimelineReel: React.FC<{ years: string[]; activeIdx?: number; caption: string; accent?: string; durF?: number }> = ({
  years, activeIdx = 2, caption, accent = '#F0B429', durF = 90,
}) => {
  const f = useCurrentFrame();
  const slotW = 210;
  const shift = interpolate(f, [0, 28], [slotW * 1.4, -activeIdx * slotW], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  return (
    <Fade durF={durF}>
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(10,12,16,0.82) 0%, rgba(10,12,16,0.22) 38%, rgba(10,12,16,0.52) 100%)' }} />
      <div style={{ position: 'absolute', left: SAFE_9_16.left, right: SAFE_9_16.right, top: SAFE_9_16.top }}>
        <div style={{ position: 'relative', overflow: 'hidden', WebkitMaskImage: 'linear-gradient(90deg, transparent 0%, #000 18%, #000 82%, transparent 100%)', maskImage: 'linear-gradient(90deg, transparent 0%, #000 18%, #000 82%, transparent 100%)' }}>
          <div style={{ display: 'flex', alignItems: 'baseline', marginLeft: '50%', transform: `translateX(${(shift - slotW / 2).toFixed(1)}px)` }}>
            {years.map((yr, i) => (
              <div key={yr} style={{ width: slotW, flexShrink: 0, textAlign: 'center', fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: i === activeIdx ? 92 : 60, color: i === activeIdx ? accent : 'rgba(255,255,255,0.48)', whiteSpace: 'nowrap' }}>{yr}</div>
            ))}
          </div>
        </div>
        <div style={{ height: 4, background: 'rgba(255,255,255,0.24)', margin: '18px 24px 0', position: 'relative' }}>
          <div style={{ position: 'absolute', left: '50%', top: -9, width: 22, height: 22, borderRadius: 99, background: accent, transform: 'translateX(-50%)', boxShadow: `0 0 24px ${accent}` }} />
        </div>
        <div style={{ textAlign: 'center', fontFamily: 'NyuwanSerif', fontStyle: 'italic', fontSize: 52, color: '#FFF', marginTop: 24, textShadow: '0 4px 18px rgba(0,0,0,0.68)' }}>{caption}</div>
      </div>
    </Fade>
  );
};

/** Style 13 — Terminal Stream (translucent tilted code console over live speaker). */
export const TerminalStream: React.FC<{ command: string; lines: Array<[string, string, string]>; durF?: number; bottom?: number }> = ({
  command, lines, durF = 90, bottom = SAFE_9_16.overlayBottom,
}) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <Fade durF={durF}>
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(6,10,16,0.34) 0%, rgba(6,10,16,0.68) 65%, rgba(6,10,16,0.9) 100%)' }} />
      <div style={{ position: 'absolute', left: SAFE_9_16.left, right: SAFE_9_16.right, bottom }}>
        <Card3D id="term" frame={f} fps={fps} delay={0} fromY={48} restRotateY={-2} restRotateX={1}>
          <div style={{ background: 'rgba(13,17,24,0.88)', backdropFilter: 'blur(20px)', border: '1.5px solid rgba(91,147,255,0.34)', borderRadius: 28, padding: '28px 32px', transform: 'rotate(-0.6deg)', boxShadow: '0 26px 60px rgba(0,0,0,0.52)', overflow: 'hidden', position: 'relative' }}>
            <div style={{ display: 'flex', gap: 10, marginBottom: 22 }}>
              <span style={{ width: 16, height: 16, borderRadius: 99, background: '#EF4444' }} />
              <span style={{ width: 16, height: 16, borderRadius: 99, background: '#F59E0B' }} />
              <span style={{ width: 16, height: 16, borderRadius: 99, background: '#22C55E' }} />
            </div>
            <div style={{ fontFamily: 'NyuwanMono', fontSize: 28, color: '#5B93FF', marginBottom: 18 }}>$ {command}<span style={{ opacity: f % 14 < 7 ? 1 : 0 }}>_</span></div>
            {lines.map(([tag, msg, col], i) => (
              <div key={msg} style={{ fontFamily: 'NyuwanMono', fontSize: 26, color: '#E2E8F0', marginBottom: 10, opacity: f > 8 + i * 10 ? 1 : 0, transform: `translateX(${f > 8 + i * 10 ? 0 : -14}px)` }}>
                <span style={{ color: col }}>[{tag}]</span> {msg}
              </div>
            ))}
            <LightSweep frame={f} startFrame={16} durationFrames={20} opacity={0.18} />
          </div>
        </Card3D>
      </div>
    </Fade>
  );
};

/** Style 15 — Polaroid Memory (2 tactile tilted photo cards + tape + handwritten captions). */
export const PolaroidMemory: React.FC<{
  caption1: string;
  caption2: string;
  photo1: React.ReactNode;
  photo2: React.ReactNode;
}> = ({ caption1, caption2, photo1, photo2 }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sf = f;
  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
      <SceneTexture kind="film-sprocket" frame={f} accent="#D47A53" />
      <Glow color="rgba(212,122,83,0.28)" size={600} left="360px" top="260px" />
      <Breath amp={0.7}>
        <svg viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
          <path d="M560,640 C780,660 800,710 740,785" fill="none" stroke="#1B1410" strokeWidth="6" strokeDasharray="16 12" strokeLinecap="round" opacity={0.48} />
        </svg>
        <div style={{ position: 'absolute', left: 108, top: 245, width: 426 }}>
          <Card3D id="pol-1" frame={sf} fps={fps} delay={0} fromY={48} restRotateY={3}>
            <div style={{ background: '#FFFDF8', padding: '20px 20px 44px', boxShadow: '0 24px 52px rgba(0,0,0,0.22)', transform: 'rotate(-2.8deg)', position: 'relative' }}>
              <div style={{ position: 'absolute', top: -14, left: '34%', width: 120, height: 28, background: 'rgba(218,198,158,0.82)', transform: 'rotate(2deg)' }} />
              <div style={{ height: 420, overflow: 'hidden', background: '#222' }}>{photo1}</div>
              <div style={{ fontFamily: 'NyuwanSerif', fontStyle: 'italic', fontSize: 38, color: '#1B1410', textAlign: 'center', marginTop: 18 }}>{caption1}</div>
            </div>
          </Card3D>
        </div>
        <div style={{ position: 'absolute', right: 108, top: 760, width: 426 }}>
          <Card3D id="pol-2" frame={sf} fps={fps} delay={12} fromY={56} restRotateY={-3}>
            <div style={{ background: '#FFFDF8', padding: '20px 20px 44px', boxShadow: '0 28px 58px rgba(0,0,0,0.26)', transform: 'rotate(2.6deg)', position: 'relative' }}>
              <div style={{ position: 'absolute', top: -14, left: '34%', width: 120, height: 28, background: 'rgba(218,198,158,0.82)', transform: 'rotate(-2deg)' }} />
              <div style={{ height: 420, overflow: 'hidden', background: '#222' }}>{photo2}</div>
              <div style={{ fontFamily: 'NyuwanSerif', fontStyle: 'italic', fontSize: 38, color: '#1B1410', textAlign: 'center', marginTop: 18 }}>{caption2}</div>
            </div>
          </Card3D>
        </div>
        <div style={{ position: 'absolute', left: 108, top: 1055, background: '#1B1410', color: '#F5EDE1', padding: '16px 26px', borderRadius: 18, transform: 'rotate(-1.8deg)', boxShadow: '0 16px 36px rgba(0,0,0,0.22)' }}>
          <div style={{ fontFamily: 'NyuwanMono', fontSize: 18, color: '#D47A53', letterSpacing: 2 }}>ALBUM KENANGAN</div>
          <div style={{ fontFamily: 'NyuwanSerif', fontStyle: 'italic', fontSize: 38, marginTop: 2 }}>Dulu vs Sekarang</div>
        </div>
      </Breath>
    </div>
  );
};

/** Style 16 — Market Wave (floating Bloomberg/FT frosted chart card; never slices speaker's face/mic!). */
export const MarketWave: React.FC<{
  value: string;
  subtitle: string;
  accent?: string;
  durF?: number;
  variant?: 'rally' | 'volatile' | 'drop';
  kicker?: string;
  bottom?: number;
}> = ({ value, subtitle, accent = '#27C492', durF = 90, variant, kicker = 'PERGERAKAN NILAI', bottom = SAFE_9_16.overlayBottom }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame: f, fps, config: SPRING_PRESETS.snappy });
  const prog = interpolate(f, [4, 38], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  // Auto-detect honest curve direction from text so "bisa jebol / turun / rugi" NEVER renders a blind green rally!
  const mode = variant ?? (
    /jebol|anjlok|turun|rugi|crash|jatuh|minus|bawah|drop|risiko/i.test(`${value} ${subtitle}`)
      ? (/naik|puncak|tajam|lonjak/i.test(subtitle) ? 'volatile' : 'drop')
      : 'rally'
  );
  const strokeCol = mode === 'drop' ? '#EF4444' : mode === 'volatile' ? '#F59E0B' : accent;
  const badgeText = mode === 'drop' ? '▼ TURUN' : mode === 'volatile' ? '▲▼ VOLATIL' : '▲ NAIK';
  const linePath = mode === 'drop'
    ? 'M20,38 C130,44 210,72 300,96 C380,118 465,152 570,178 C675,204 755,212 860,224'
    : mode === 'volatile'
      ? 'M20,192 C110,178 195,128 285,84 C365,44 435,28 505,46 C590,68 655,168 745,196 C790,210 825,186 860,152'
      : 'M20,212 C160,198 280,164 410,136 C550,104 690,64 860,30';
  const areaPath = `${linePath} L860,236 L20,236 Z`;
  const peakPt = mode === 'volatile' ? [478, 40] : mode === 'drop' ? [20, 38] : [860, 30];

  return (
    <Fade durF={durF}>
      <div style={{ position: 'absolute', left: SAFE_9_16.left, right: SAFE_9_16.right, bottom, transform: `translateY(${((1 - p) * 34).toFixed(1)}px)` }}>
        <div
          style={{
            background: 'rgba(11,15,20,0.88)',
            backdropFilter: 'blur(22px)',
            border: `1.5px solid ${strokeCol}66`,
            borderRadius: 28,
            padding: '20px 26px 18px',
            boxShadow: '0 26px 60px rgba(0,0,0,0.56)',
            overflow: 'hidden',
            position: 'relative',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, marginBottom: 10 }}>
            <div>
              <div style={{ fontFamily: 'NyuwanMono', fontSize: 17, letterSpacing: 2.5, color: 'rgba(255,255,255,0.58)' }}>{kicker.toUpperCase()}</div>
              <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 66, color: '#FAF8F4', letterSpacing: -2.8, lineHeight: 0.96, marginTop: 4, fontVariantNumeric: 'tabular-nums' }}>{value}</div>
              <div style={{ fontFamily: 'NyuwanSerif', fontStyle: 'italic', fontSize: 32, color: strokeCol, marginTop: 4 }}>{subtitle}</div>
            </div>
            <div style={{ background: `${strokeCol}22`, border: `1.5px solid ${strokeCol}AA`, color: strokeCol, fontFamily: 'NyuwanMono', fontSize: 18, fontWeight: 700, letterSpacing: 1.5, padding: '8px 16px', borderRadius: 99, whiteSpace: 'nowrap', marginTop: 4 }}>
              {badgeText}
            </div>
          </div>
          <svg viewBox="0 0 880 246" style={{ width: '100%', height: 176, display: 'block' }}>
            <defs>
              <clipPath id={`mw-clip-${mode}`}>
                <rect x="0" y="0" width={Math.max(20, 880 * prog)} height="246" />
              </clipPath>
              <linearGradient id={`mw-fill-${mode}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={strokeCol} stopOpacity="0.42" />
                <stop offset="100%" stopColor={strokeCol} stopOpacity="0.0" />
              </linearGradient>
            </defs>
            {[42, 92, 142, 192].map((gy) => (
              <line key={gy} x1="20" y1={gy} x2="860" y2={gy} stroke="rgba(255,255,255,0.1)" strokeWidth="1.5" strokeDasharray="6 8" />
            ))}
            {mode === 'volatile' ? (
              <line x1="20" y1="40" x2="860" y2="40" stroke="rgba(239,68,68,0.45)" strokeWidth="2" strokeDasharray="10 8" />
            ) : null}
            <g clipPath={`url(#mw-clip-${mode})`}>
              <path d={areaPath} fill={`url(#mw-fill-${mode})`} />
              <path d={linePath} fill="none" stroke={strokeCol} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
            </g>
            {prog > (mode === 'volatile' ? 0.56 : mode === 'drop' ? 0.05 : 0.94) ? (
              <>
                <circle cx={peakPt[0]} cy={peakPt[1]} r="16" fill={`${strokeCol}44`} />
                <circle cx={peakPt[0]} cy={peakPt[1]} r="8" fill={strokeCol} stroke="#FAF8F4" strokeWidth="3" />
              </>
            ) : null}
          </svg>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'NyuwanMono', fontSize: 16, letterSpacing: 1.8, color: 'rgba(255,255,255,0.46)', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: 10 }}>
            <span>AWAL</span>
            <span>{mode === 'volatile' ? 'PUNCAK · RISIKO KOREKSI' : mode === 'drop' ? 'TEKANAN TURUN' : 'TREN NAIK'}</span>
            <span>AKHIR</span>
          </div>
          <LightSweep frame={f} startFrame={12} durationFrames={20} opacity={0.14} />
        </div>
      </div>
    </Fade>
  );
};

/** Style 18 — Social Thread (tilted translucent reply cards over live speaker). */
export const SocialThread: React.FC<{
  handle1: string; text1: string;
  handle2: string; text2: string;
  accent?: string; durF?: number; bottom?: number;
}> = ({ handle1, text1, handle2, text2, accent = '#5B93FF', durF = 90, bottom = SAFE_9_16.overlayBottom }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <Fade durF={durF}>
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(10,12,18,0.2) 0%, rgba(10,12,18,0.68) 65%, rgba(10,12,18,0.92) 100%)' }} />
      <div style={{ position: 'absolute', left: SAFE_9_16.left, right: SAFE_9_16.right, bottom, display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div style={{ alignSelf: 'flex-start', maxWidth: '86%' }}>
          <Card3D id="st-1" frame={f} fps={fps} delay={0} fromY={46} restRotateY={2}>
            <div style={{ background: 'rgba(255,255,255,0.94)', color: '#111214', borderRadius: 26, padding: '24px 28px', transform: 'rotate(-0.7deg)', boxShadow: '0 22px 48px rgba(0,0,0,0.4)', display: 'flex', gap: 18, alignItems: 'flex-start' }}>
              <div style={{ width: 52, height: 52, borderRadius: 99, background: '#111214', color: '#FFF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 26, flexShrink: 0 }}>{handle1.replace('@', '').charAt(0).toUpperCase()}</div>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ fontFamily: 'NyuwanMono', fontSize: 21, color: accent, marginBottom: 6 }}>{handle1}</div>
                <div style={{ fontFamily: 'NyuwanSans', fontWeight: 600, fontSize: 33, lineHeight: 1.24, textWrap: 'balance' }}>“{text1}”</div>
              </div>
            </div>
          </Card3D>
        </div>
        <div style={{ alignSelf: 'flex-end', maxWidth: '86%', paddingRight: 4 }}>
          <Card3D id="st-2" frame={f} fps={fps} delay={12} fromY={46} restRotateY={-2}>
            <div style={{ background: 'rgba(18,24,38,0.9)', backdropFilter: 'blur(18px)', border: `2px solid ${accent}88`, color: '#FFF', borderRadius: 26, padding: '24px 28px', transform: 'rotate(0.7deg)', boxShadow: '0 22px 48px rgba(0,0,0,0.45)', display: 'flex', gap: 18, alignItems: 'flex-start' }}>
              <div style={{ width: 52, height: 52, borderRadius: 99, background: accent, color: '#0B1018', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 26, flexShrink: 0 }}>{handle2.replace('@', '').charAt(0).toUpperCase()}</div>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ fontFamily: 'NyuwanMono', fontSize: 21, color: accent, marginBottom: 6 }}>{handle2}</div>
                <div style={{ fontFamily: 'NyuwanSans', fontWeight: 600, fontSize: 33, lineHeight: 1.24, textWrap: 'balance' }}>“{text2}”</div>
              </div>
            </div>
          </Card3D>
        </div>
      </div>
    </Fade>
  );
};

/** Style 19 — Match Stat (borderless sports scoreboard with living glow & tilted comparison bars). */
export const MatchStat: React.FC<{
  homeScore: string; awayScore: string; homeLabel?: string; awayLabel?: string;
  stats: Array<[string, number, string, string]>; accent?: string;
}> = ({ homeScore, awayScore, homeLabel = 'TIM A', awayLabel = 'TIM B', stats, accent = '#A3E635' }) => {
  const f = useCurrentFrame();
  const grow = interpolate(f, [6, 36], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
      <SceneTexture kind="pitch-turf" frame={f} accent={accent} />
      <Glow color={`${accent}34`} size={640} left="160px" top="260px" />
      <Breath amp={0.7}>
        <div style={{ padding: `${SAFE_9_16.top}px ${SAFE_9_16.right}px 0 ${SAFE_9_16.left}px` }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 70 }}>
            <div>
              <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 210, color: accent, lineHeight: 0.85, transform: 'rotate(-2deg)' }}>{homeScore}</div>
              <div style={{ fontFamily: 'NyuwanMono', fontSize: 20, color: 'rgba(255,255,255,0.68)', marginTop: 12 }}>{homeLabel}</div>
            </div>
            <div style={{ fontFamily: 'NyuwanMono', fontSize: 26, letterSpacing: 4, color: 'rgba(255,255,255,0.52)' }}>VS</div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 210, color: '#FFF', lineHeight: 0.85, transform: 'rotate(2deg)' }}>{awayScore}</div>
              <div style={{ fontFamily: 'NyuwanMono', fontSize: 20, color: 'rgba(255,255,255,0.68)', marginTop: 12 }}>{awayLabel}</div>
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 50 }}>
            {stats.map(([label, pct, lVal, rVal]) => (
              <div key={label}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'NyuwanMono', fontSize: 28, color: '#FFF', marginBottom: 16 }}>
                  <span style={{ color: accent }}>{lVal}</span>
                  <span style={{ fontSize: 22, letterSpacing: 3, color: 'rgba(255,255,255,0.68)' }}>{label}</span>
                  <span>{rVal}</span>
                </div>
                <div style={{ height: 18, borderRadius: 99, background: 'rgba(255,255,255,0.14)', overflow: 'hidden' }}>
                  <div style={{ width: `${(pct * grow).toFixed(1)}%`, height: '100%', background: accent, borderRadius: 99 }} />
                </div>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 72, borderRadius: 28, background: 'rgba(255,255,255,0.05)', border: '1.5px solid rgba(255,255,255,0.14)', padding: '30px 32px', transform: 'rotate(-0.8deg)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'NyuwanMono', fontSize: 20, color: accent, letterSpacing: 2, marginBottom: 22 }}>
              <span>MOMENTUM LAGA</span>
              <span>90&apos;</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, height: 112 }}>
              {Array.from({ length: 18 }).map((_, i) => {
                const up = i % 3 !== 1;
                const h = (26 + ((i * 19) % 58)) * grow;
                return (
                  <div key={i} style={{ flex: 1, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
                    <div style={{ width: '100%', height: Math.max(8, h), borderRadius: 6, background: up ? accent : 'rgba(255,255,255,0.52)', transform: `translateY(${(up ? -h * 0.28 : h * 0.28).toFixed(1)}px)` }} />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </Breath>
    </div>
  );
};

/** Style 20 — Thermal Receipt (tilted serrated paper printing down with total stamp). */
export const ThermalReceipt: React.FC<{
  header: string; items: Array<[string, string]>; total: string; multiplyNote: string; accent?: string;
}> = ({ header, items, total, multiplyNote, accent = '#E63B2E' }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
      <SceneTexture kind="desk-mat" frame={f} accent={accent} />
      <Glow color="rgba(230,59,46,0.18)" size={540} left="460px" top="840px" />
      <Breath amp={0.65}>
        <div style={{ position: 'absolute', left: SAFE_9_16.left, right: SAFE_9_16.right, top: SAFE_9_16.top }}>
          <Card3D id="rcpt" frame={f} fps={fps} delay={0} fromY={-60} restRotateY={1.5}>
            <div style={{ background: '#FFFDF8', color: '#1A1815', padding: '48px 44px 46px', boxShadow: '0 34px 72px rgba(0,0,0,0.22)', transform: 'rotate(-0.9deg)', fontFamily: 'NyuwanMono', borderTop: '8px dashed #1A1815', borderBottom: '8px dashed #1A1815', position: 'relative', overflow: 'hidden' }}>
              <div style={{ textAlign: 'center', fontSize: 19, letterSpacing: 3, color: '#64748B', marginBottom: 10 }}>NO. 0418 · ARSIP BIAYA</div>
              <div style={{ textAlign: 'center', fontSize: 34, letterSpacing: 4, marginBottom: 34, borderBottom: '4px solid #1A1815', paddingBottom: 22 }}>{header.toUpperCase()}</div>
              {items.map(([k, v], i) => (
                <div key={k} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 32, padding: '20px 0', borderBottom: '1.5px dotted rgba(26,24,21,0.28)', opacity: f > i * 6 ? 1 : 0 }}>
                  <span>{k}</span><span>{v}</span>
                </div>
              ))}
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 44, fontWeight: 700, borderTop: '4px double #1A1815', marginTop: 28, paddingTop: 24 }}>
                <span>TOTAL</span><span>{total}</span>
              </div>
              <div style={{ marginTop: 34, background: '#1A1815', color: accent, padding: '22px 24px', textAlign: 'center', fontSize: 32, transform: 'rotate(0.8deg)' }}>{multiplyNote}</div>
              <div style={{ marginTop: 42, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 28 }}>
                <div style={{ border: `5px solid ${accent}`, color: accent, fontSize: 28, fontWeight: 700, padding: '8px 20px', letterSpacing: 3, transform: 'rotate(-8deg)', opacity: 0.9 }}>TERCATAT</div>
                <div style={{ flex: 1, height: 74, background: 'repeating-linear-gradient(90deg, #1A1815 0 5px, transparent 5px 10px, #1A1815 10px 18px, transparent 18px 24px)' }} />
              </div>
              <div style={{ textAlign: 'center', fontSize: 18, letterSpacing: 3, color: '#64748B', marginTop: 22 }}>SIMPAN STRUK SEBAGAI REFERENSI</div>
              <LightSweep frame={f} startFrame={18} durationFrames={20} opacity={0.22} />
            </div>
          </Card3D>
        </div>
      </Breath>
    </div>
  );
};

/** Style 21 — Magazine Cover (transparent bold editorial masthead + italic pull quote over live portrait). */
export const MagazineCover: React.FC<{ masthead: string; quote: string; issue?: string; accent?: string; durF?: number; bottom?: number }> = ({
  masthead, quote, issue = 'EDISI SPESIAL', accent = '#F0B429', durF = 90, bottom = SAFE_9_16.overlayBottom,
}) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame: f, fps, config: SPRING_PRESETS.snappy });
  return (
    <Fade durF={durF}>
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(8,10,12,0.52) 0%, rgba(8,10,12,0) 34%, rgba(8,10,12,0.06) 62%, rgba(8,10,12,0.84) 100%)' }} />
      <div style={{ position: 'absolute', left: SAFE_9_16.left, right: SAFE_9_16.right, top: SAFE_9_16.top, textAlign: 'center', transform: `scale(${(0.95 + p * 0.05).toFixed(3)})` }}>
        <div style={{ fontFamily: 'NyuwanMono', fontSize: 21, letterSpacing: 4, color: accent, marginBottom: 10 }}>{issue}</div>
        <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: masthead.length > 9 ? 96 : 118, color: '#FFF', letterSpacing: -4, lineHeight: 0.88, textShadow: '0 8px 28px rgba(0,0,0,0.45)' }}>{masthead}</div>
      </div>
      <div style={{ position: 'absolute', left: SAFE_9_16.left, right: SAFE_9_16.right, bottom, textAlign: 'center', fontFamily: 'NyuwanSerif', fontStyle: 'italic', fontSize: 52, color: '#FFF', lineHeight: 1.12, textWrap: 'balance', textShadow: '0 4px 20px rgba(0,0,0,0.78)' }}>
        “{quote}”
      </div>
    </Fade>
  );
};

/** Style 23 — Chapter Card (transparent monochrome atmospheric chapter divider over live speaker). */
export const ChapterCard: React.FC<{ label: string; title: string; accent?: string; durF?: number; paddingBottom?: number }> = ({
  label, title, accent = '#F5D08A', durF = 90, paddingBottom = SAFE_9_16.overlayBottom,
}) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame: f, fps, config: SPRING_PRESETS.smooth });
  return (
    <Fade durF={durF}>
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(6,8,10,0.12) 0%, rgba(6,8,10,0.08) 46%, rgba(6,8,10,0.88) 84%, rgba(6,8,10,0.96) 100%)', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', alignItems: 'center', padding: `0 ${SAFE_9_16.right}px ${paddingBottom}px ${SAFE_9_16.left}px` }}>
        <div style={{ fontFamily: 'NyuwanMono', fontSize: 24, letterSpacing: 6, color: accent, marginBottom: 14 }}>{label.toUpperCase()}</div>
        <div style={{ fontFamily: 'NyuwanSerif', fontStyle: 'italic', fontSize: 118, color: '#FFF', lineHeight: 0.96, textAlign: 'center', transform: `translateY(${((1 - p) * 26).toFixed(1)}px)`, textShadow: '0 8px 34px rgba(0,0,0,0.75)' }}>{title}</div>
      </div>
    </Fade>
  );
};

/** Style 24 — Phone Call UI (translucent glowing active call overlay over live speaker). */
export const PhoneCallUi: React.FC<{ caller: string; quote: string; timer?: string; accent?: string; durF?: number; paddingBottom?: number }> = ({
  caller, quote, timer = '00:13', accent = '#27C492', durF = 90, paddingBottom = SAFE_9_16.overlayBottom,
}) => {
  const f = useCurrentFrame();
  const pulse = 1 + 0.08 * Math.sin(f * 0.25);
  return (
    <Fade durF={durF}>
      <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(180deg, rgba(8,10,14,0.06) 0%, rgba(8,10,14,0.12) 45%, ${accent}22 68%, rgba(8,10,14,0.92) 90%)`, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', alignItems: 'center', padding: `0 ${SAFE_9_16.right}px ${paddingBottom}px ${SAFE_9_16.left}px` }}>
        <div style={{ fontFamily: 'NyuwanMono', fontSize: 22, letterSpacing: 4, color: accent, marginBottom: 22, textShadow: '0 2px 14px rgba(0,0,0,0.95)', background: 'rgba(8,10,14,0.52)', padding: '6px 18px', borderRadius: 99 }}>● PANGGILAN AKTIF · {timer}</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 30, width: '100%' }}>
          <div style={{ position: 'relative', width: 124, height: 124, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <div style={{ position: 'absolute', inset: -16, borderRadius: '50%', border: `3px solid ${accent}`, opacity: 0.45, transform: `scale(${(0.95 + 0.16 * Math.sin(f * 0.25)).toFixed(3)})` }} />
            <div style={{ width: 120, height: 120, borderRadius: '50%', background: `${accent}36`, border: `4px solid ${accent}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'NyuwanDisplay', fontSize: 62, color: '#FFF', transform: `scale(${pulse.toFixed(3)})`, boxShadow: `0 0 44px ${accent}66` }}>?</div>
          </div>
          <div>
            <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 64, color: '#FFF', lineHeight: 0.96, textShadow: '0 6px 24px rgba(0,0,0,0.85)' }}>{caller}</div>
            <div style={{ fontFamily: 'NyuwanSerif', fontStyle: 'italic', fontSize: 44, color: 'rgba(255,255,255,0.94)', marginTop: 8, lineHeight: 1.08, textShadow: '0 4px 18px rgba(0,0,0,0.85)' }}>“{quote}”</div>
          </div>
        </div>
      </div>
    </Fade>
  );
};

/** Style 25 — Habit Heatmap (breathing dark streak grid filling organically with glow). */
export const HabitHeatmap: React.FC<{ kicker: string; headline: string; totalCells?: number; accent?: string; accent2?: string }> = ({
  kicker, headline, totalCells = 30, accent = '#27C492', accent2 = '#F0B429',
}) => {
  const f = useCurrentFrame();
  const filled = Math.round(interpolate(f, [4, 42], [2, Math.min(26, totalCells)], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }));
  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
      <SceneTexture kind="scanlines" frame={f} accent={accent} />
      <Glow color={`${accent}34`} size={620} left="420px" top="760px" />
      <Breath amp={0.7}>
        <div style={{ padding: `${SAFE_9_16.top}px ${SAFE_9_16.right}px 0 ${SAFE_9_16.left}px` }}>
          <div style={{ fontFamily: 'NyuwanMono', fontSize: 22, letterSpacing: 3, color: accent }}>{kicker.toUpperCase()}</div>
          <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 88, color: '#FFF', lineHeight: 0.96, margin: '14px 0 46px', letterSpacing: -3 }}>
            {filled} {headline}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 18 }}>
            {Array.from({ length: totalCells }).map((_, i) => (
              <div
                key={i}
                style={{
                  aspectRatio: '1',
                  borderRadius: 18,
                  background: i < filled ? (i === filled - 1 ? accent2 : accent) : 'rgba(255,255,255,0.08)',
                  border: i < filled ? 'none' : '1px solid rgba(255,255,255,0.12)',
                  transform: i === filled - 1 ? 'scale(1.08)' : undefined,
                  boxShadow: i === filled - 1 ? `0 0 28px ${accent2}66` : undefined,
                }}
              />
            ))}
          </div>
          <div style={{ marginTop: 52, background: 'rgba(255,255,255,0.06)', border: '1.5px solid rgba(255,255,255,0.14)', borderRadius: 24, padding: '26px 32px', transform: 'rotate(0.7deg)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontFamily: 'NyuwanMono', fontSize: 21, color: '#FFF', marginBottom: 16 }}>
              <span style={{ color: accent }}>TARGET {totalCells} HARI</span>
              <span>{Math.round((filled / totalCells) * 100)}%</span>
            </div>
            <div style={{ height: 14, borderRadius: 99, background: 'rgba(255,255,255,0.12)', overflow: 'hidden' }}>
              <div style={{ width: `${Math.round((filled / totalCells) * 100)}%`, height: '100%', background: `linear-gradient(90deg, ${accent}, ${accent2})`, borderRadius: 99 }} />
            </div>
          </div>
        </div>
      </Breath>
    </div>
  );
};

/** Style 28 — Ticket / Pass (tilted tactile boarding pass with sweeping barcode scan beam). */
export const TicketPass: React.FC<{ from: string; to: string; gate: string; seat: string; time: string; tier?: string; accent?: string }> = ({
  from, to, gate, seat, time, tier = 'VIP 01', accent = '#E85A34',
}) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const scan = interpolate(f, [8, 44], [0, 100], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
      <SceneTexture kind="runway" frame={f} accent={accent} />
      <Glow color={`${accent}38`} size={620} left="200px" top="540px" />
      <Breath amp={0.7}>
        <div style={{ position: 'absolute', left: SAFE_9_16.left, right: SAFE_9_16.right, top: SAFE_9_16.top + 8 }}>
          <Card3D id="tkt" frame={f} fps={fps} delay={0} fromY={80} restRotateY={-2} restRotateX={1}>
            <div style={{ borderRadius: 38, overflow: 'hidden', background: '#F7F1E6', color: '#1A1412', transform: 'rotate(-1.1deg)', boxShadow: '0 34px 72px rgba(0,0,0,0.48)' }}>
              <div style={{ background: accent, color: '#FFF', padding: '32px 42px', fontFamily: 'NyuwanMono', fontSize: 25, letterSpacing: 4, display: 'flex', justifyContent: 'space-between' }}>
                <span>BOARDING PASS</span><span>{tier}</span>
              </div>
              <div style={{ padding: '44px 44px 48px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
                  <span style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 96, letterSpacing: -2 }}>{from}</span>
                  <span style={{ fontFamily: 'NyuwanMono', fontSize: 34, color: accent }}>···▸</span>
                  <span style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 96, letterSpacing: -2 }}>{to}</span>
                </div>
                <div style={{ borderTop: '4px dashed #C7BBAE', margin: '40px 0 34px', paddingTop: 28, display: 'flex', justifyContent: 'space-between', fontFamily: 'NyuwanMono', fontSize: 27 }}>
                  <span>{gate}</span><span>{seat}</span><span>{time}</span>
                </div>
                <div style={{ position: 'relative', height: 104, background: 'repeating-linear-gradient(90deg,#1A1412 0 10px,transparent 10px 18px,#1A1412 18px 24px,transparent 24px 36px)' }}>
                  <div style={{ position: 'absolute', top: -10, bottom: -10, left: `${scan}%`, width: 9, background: accent, boxShadow: `0 0 26px ${accent}` }} />
                </div>
              </div>
            </div>
          </Card3D>
          <div style={{ marginTop: 40, background: '#1F1A17', border: `2px dashed ${accent}AA`, borderRadius: 32, padding: '34px 40px', transform: 'rotate(1.0deg)', boxShadow: '0 24px 52px rgba(0,0,0,0.42)', color: '#F7F1E6' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'NyuwanMono', fontSize: 20, color: accent, letterSpacing: 2.5, marginBottom: 16 }}>
              <span>TEAR-OFF STUB</span>
              <span>● SIAP NAIK</span>
            </div>
            <svg viewBox="0 0 600 96" style={{ width: '100%', height: 96 }}>
              <path d="M24,72 Q300,-12 576,72" fill="none" stroke="rgba(247,241,230,0.28)" strokeWidth="5" strokeDasharray="12 10" />
              <path d="M24,72 Q300,-12 576,72" fill="none" stroke={accent} strokeWidth="6" strokeDasharray="620" strokeDashoffset={620 * (1 - scan / 100)} strokeLinecap="round" />
              <circle cx="24" cy="72" r="10" fill="#F7F1E6" />
              <circle cx="576" cy="72" r="10" fill={accent} />
            </svg>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'NyuwanDisplay', fontWeight: 700, fontSize: 34 }}>
              <span>{from} · BERANGKAT</span>
              <span style={{ color: accent }}>{time}</span>
            </div>
          </div>
        </div>
      </Breath>
    </div>
  );
};
