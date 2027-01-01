import React, { useEffect, useState } from 'react';
import {
  AbsoluteFill,
  Audio,
  Easing,
  Img,
  OffthreadVideo,
  Sequence,
  continueRender,
  delayRender,
  interpolate,
  random,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {
  Card3D,
  KineticSceneStage,
  LightSweep,
  MaskedWords,
  SPRING_PRESETS,
  cameraBreath,
  resolveAdaptivePalette,
  squashScale,
  type AdaptivePalette,
} from './KineticMotionKit';

export interface SubWord {
  text: string;
  at: number;
}
export interface SubPhrase {
  start: number;
  end: number;
  words: SubWord[];
}

export interface SfxCue {
  at: number;
  src: string;
  vol: number;
}

const GRAIN_SVG = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.88' numOctaves='2'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>`
)}`;

export const ABD_INK = '#111214';
export const ABD_ALERT = '#E63B2E';
export const ABD_RISO_BLUE = '#1D38C4';
export const ABD_BONE = '#F5F0E8';

export const loadNyuwanFonts = async () => {
  const specs: Array<[string, string, string]> = [
    ['NyuwanDisplay', 'fonts/nyuwan/BricolageGrotesque.ttf', '400 800'],
    ['NyuwanSerif', 'fonts/nyuwan/InstrumentSerif-Italic.ttf', '400'],
    ['NyuwanMono', 'fonts/nyuwan/SpaceMono-Bold.ttf', '700'],
    ['NyuwanSans', 'fonts/dm-sans/DM-Sans.ttf', '400 700'],
  ];
  await Promise.all(
    specs.map(async ([family, relPath, weight]) => {
      const ff = new FontFace(family, `url(${staticFile(relPath)})`, {
        weight,
        style: family === 'NyuwanSerif' ? 'italic' : 'normal',
      });
      await ff.load();
      document.fonts.add(ff);
    })
  );
};

export const useNyuwanFonts = (tag: string) => {
  const [h] = useState(() => delayRender(tag));
  useEffect(() => {
    loadNyuwanFonts()
      .then(() => continueRender(h))
      .catch(() => continueRender(h));
  }, [h]);
};

export const GlassSurface: React.FC<{ style?: React.CSSProperties; children: React.ReactNode }> = ({ style, children }) => (
  <div
    style={{
      background: 'linear-gradient(145deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0.04) 100%)',
      border: '1.5px solid rgba(255,255,255,0.28)',
      backdropFilter: 'blur(30px)',
      WebkitBackdropFilter: 'blur(30px)',
      boxShadow: '0 34px 80px rgba(0,0,0,0.52), inset 0 1px 0 rgba(255,255,255,0.42)',
      overflow: 'hidden',
      position: 'relative',
      ...style,
    }}
  >
    {children}
  </div>
);

export const BrandBadge: React.FC<{ src: string; onLight: boolean }> = ({ src, onLight }) => (
  <div
    style={{
      position: 'absolute',
      right: 58,
      top: 96,
      width: 96,
      opacity: 0.34,
      filter: onLight ? 'grayscale(1) brightness(0.15)' : 'drop-shadow(0 2px 10px rgba(0,0,0,0.48))',
      pointerEvents: 'none',
    }}
  >
    <Img src={staticFile(src)} style={{ width: '100%' }} />
  </div>
);

export const CalmCaptions: React.FC<{ phrases: SubPhrase[]; sec: number; accent: string; y?: number; onLight?: boolean }> = ({
  phrases,
  sec,
  accent,
  y = 1310,
  onLight = false,
}) => {
  const line = phrases.find((s) => sec >= s.start && sec < s.end);
  if (!line) return null;
  const age = sec - line.start;
  const op = line.end - line.start < 0.45 ? 1 : interpolate(age, [0, 0.14], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const tailFade = interpolate(line.end - sec, [0, 0.10], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const baseInk = onLight ? '#141311' : '#FCFAF5';
  const activeInk = onLight ? '#B91C1C' : accent;
  const shadow = onLight ? '0 2px 12px rgba(255,255,255,0.65)' : '0 3px 18px rgba(0,0,0,0.86)';
  return (
    <div
      style={{
        position: 'absolute',
        left: 72,
        right: 92,
        top: y,
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'center',
        gap: '6px 13px',
        opacity: Math.min(op, tailFade),
        transform: `translateY(${((1 - op) * 8).toFixed(1)}px)`,
        fontFamily: 'NyuwanSans',
        fontWeight: onLight ? 650 : 550,
        fontSize: 50,
        lineHeight: 1.2,
        textAlign: 'center',
        textShadow: shadow,
        pointerEvents: 'none',
      }}
    >
      {line.words.map((w, i) => {
        const active = sec >= w.at && (i === line.words.length - 1 || sec < line.words[i + 1].at);
        return (
          <span key={i} style={{ color: active ? activeInk : baseInk }}>
            {w.text}
          </span>
        );
      })}
    </div>
  );
};

/** Style A — Top liquid-glass hook notification over live speaker */
export const GlassHookPill: React.FC<{
  badge: string;
  title: string;
  subtitle: string;
  rightText: string;
  pal: AdaptivePalette;
  sec: number;
  startSec: number;
  endSec: number;
  sweepAtSec?: number;
}> = ({ badge, title, subtitle, rightText, pal, sec, startSec, endSec, sweepAtSec }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (sec < startSec || sec >= endSec) return null;
  const p = spring({ frame: Math.max(0, frame - Math.round(startSec * fps)), fps, config: SPRING_PRESETS.snappy });
  const exit = interpolate(endSec - sec, [0, 0.22], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const op = Math.min(p, exit);
  return (
    <GlassSurface
      style={{
        position: 'absolute',
        left: 64,
        right: 64,
        top: 215,
        borderRadius: 34,
        padding: '22px 28px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        transform: `translateY(${((1 - p) * -72).toFixed(1)}px)`,
        opacity: op,
        pointerEvents: 'none',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
        <div
          style={{
            minWidth: 58,
            height: 58,
            padding: '0 10px',
            borderRadius: 16,
            background: `linear-gradient(135deg, ${pal.accentBright}, ${pal.accent})`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: 'NyuwanMono',
            fontSize: badge.length >= 3 ? 17 : 22,
            color: '#051510',
            flexShrink: 0,
          }}
        >
          {badge}
        </div>
        <div>
          <div style={{ fontFamily: 'NyuwanSans', fontWeight: 700, fontSize: 26, color: '#FFFFFF' }}>{title}</div>
          <div style={{ fontFamily: 'NyuwanSans', fontSize: 21, color: 'rgba(255,255,255,0.68)' }}>{subtitle}</div>
        </div>
      </div>
      <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 34, color: pal.accentBright, marginLeft: 14, whiteSpace: 'nowrap' }}>
        {rightText}
      </div>
      {sweepAtSec !== undefined && (
        <LightSweep frame={frame} startFrame={Math.round(sweepAtSec * fps)} durationFrames={18} opacity={0.30} />
      )}
    </GlassSurface>
  );
};

/** Style A — Lower floating pill banner above captions */
export const GlassLowerPill: React.FC<{
  left: string;
  chip: string;
  pal: AdaptivePalette;
  sec: number;
  startSec: number;
  endSec: number;
}> = ({ left, chip, pal, sec, startSec, endSec }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (sec < startSec || sec >= endSec) return null;
  const p = spring({ frame: Math.max(0, frame - Math.round(startSec * fps)), fps, config: SPRING_PRESETS.punchy });
  const exit = interpolate(endSec - sec, [0, 0.22], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <GlassSurface
      style={{
        position: 'absolute',
        left: 64,
        right: 64,
        top: 1095,
        borderRadius: 28,
        padding: '20px 28px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        transform: `translateY(${((1 - p) * 56).toFixed(1)}px)`,
        opacity: Math.min(p, exit),
        pointerEvents: 'none',
      }}
    >
      <span style={{ fontFamily: 'NyuwanMono', fontSize: 22, color: 'rgba(255,255,255,0.88)' }}>{left}</span>
      <span style={{ fontFamily: 'NyuwanMono', fontSize: 20, color: '#062017', background: pal.accentBright, padding: '8px 18px', borderRadius: 99, whiteSpace: 'nowrap' }}>
        {chip}
      </span>
    </GlassSurface>
  );
};

/** Style A — Full-screen frosted Glass Dashboard with comparison bars */
export const GlassDashboardScene: React.FC<{
  id: string;
  duration: number;
  videoSrc: string;
  videoStartFrame: number;
  pal: AdaptivePalette;
  eyebrow: string;
  chip: string;
  heroValue: string;
  bars: Array<{ label: string; valueText: string; pct: number; highlight?: boolean }>;
  footerLeft: string;
  footerRight: string;
  bottomLeft?: string;
  bottomRight?: string;
  enterKind?: 'iris' | 'whip-up' | 'whip-left';
  exitKind?: 'whip-up' | 'whip-right' | 'iris';
}> = ({
  id,
  duration,
  videoSrc,
  videoStartFrame,
  pal,
  eyebrow,
  chip,
  heroValue,
  bars,
  footerLeft,
  footerRight,
  bottomLeft,
  bottomRight,
  enterKind = 'iris',
  exitKind = 'whip-up',
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cardIn = spring({ frame: Math.max(0, frame - 2), fps, config: SPRING_PRESETS.snappy });

  return (
    <KineticSceneStage kind={enterKind} exitKind={exitKind} frame={frame} duration={duration} id={id} accent={pal.accentBright}>
      <AbsoluteFill style={{ background: pal.darkBg, overflow: 'hidden' }}>
        <OffthreadVideo
          src={staticFile(videoSrc)}
          startFrom={videoStartFrame}
          muted
          style={{ width: '100%', height: '100%', objectFit: 'cover', transform: 'scale(1.08)', filter: 'brightness(0.42) blur(16px)' }}
        />
        <div style={{ position: 'absolute', left: '50%', top: '48%', width: 780, height: 540, transform: 'translate(-50%,-50%)', borderRadius: '50%', background: `radial-gradient(circle, ${pal.accentBright}52 0%, transparent 68%)`, filter: 'blur(34px)' }} />

        <GlassSurface style={{ position: 'absolute', left: 64, right: 64, top: 270, borderRadius: 42, padding: '44px 42px 48px', transform: `translateY(${((1 - cardIn) * 76).toFixed(1)}px)`, opacity: cardIn }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 22 }}>
            <span style={{ fontFamily: 'NyuwanMono', fontSize: 21, letterSpacing: 3, color: 'rgba(255,255,255,0.70)' }}>{eyebrow}</span>
            <span style={{ fontFamily: 'NyuwanMono', fontSize: 20, color: '#062017', background: pal.accentBright, padding: '7px 16px', borderRadius: 99 }}>{chip}</span>
          </div>

          <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: heroValue.length > 8 ? 96 : 122, letterSpacing: -5, lineHeight: 0.96, background: `linear-gradient(180deg, #FFFFFF 24%, ${pal.accentBright} 100%)`, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            {heroValue}
          </div>

          <div style={{ marginTop: 42, display: 'flex', flexDirection: 'column', gap: 28 }}>
            {bars.map((b, i) => {
              const bp = spring({ frame: Math.max(0, frame - (6 + i * 16)), fps, config: SPRING_PRESETS.punchy });
              return (
                <div key={b.label}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'NyuwanSans', fontSize: 25, color: b.highlight ? pal.accentBright : 'rgba(255,255,255,0.82)', marginBottom: 11 }}>
                    <span>{b.label}</span>
                    <span style={{ fontWeight: 700, color: b.highlight ? pal.accentBright : '#FFFFFF' }}>{b.valueText}</span>
                  </div>
                  <div style={{ height: 26, borderRadius: 99, background: 'rgba(255,255,255,0.12)', overflow: 'hidden' }}>
                    <div
                      style={{
                        height: '100%',
                        width: b.pct <= 0 ? '0%' : `${Math.max(2, Math.min(100, b.pct * Math.min(1, bp))).toFixed(1)}%`,
                        borderRadius: 99,
                        background: b.highlight ? `linear-gradient(90deg, ${pal.accent}, ${pal.accentBright})` : 'rgba(255,255,255,0.88)',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div style={{ marginTop: 42, paddingTop: 26, borderTop: '1px solid rgba(255,255,255,0.16)', display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 16 }}>
            <span style={{ fontFamily: 'NyuwanMono', fontSize: 21, color: 'rgba(255,255,255,0.65)' }}>{footerLeft}</span>
            <span style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 54, color: pal.accentBright, letterSpacing: -2, whiteSpace: 'nowrap' }}>{footerRight}</span>
          </div>
          <LightSweep frame={frame} startFrame={16} durationFrames={22} opacity={0.28} />
        </GlassSurface>

        {bottomLeft && bottomRight && (
          <GlassSurface style={{ position: 'absolute', left: 64, right: 64, top: 1110, borderRadius: 30, padding: '26px 34px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontFamily: 'NyuwanSans', fontSize: 26, color: 'rgba(255,255,255,0.84)' }}>{bottomLeft}</span>
            <span style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 38, color: pal.accent2, whiteSpace: 'nowrap' }}>{bottomRight}</span>
          </GlassSurface>
        )}
      </AbsoluteFill>
    </KineticSceneStage>
  );
};

/** Style B — Halftone Risograph Two-Card Comparison / Flow Scene */
export const RisoCardsScene: React.FC<{
  id: string;
  duration: number;
  pal: AdaptivePalette;
  eyebrow: string;
  titleLine1: string;
  titleLine2: string;
  card1: { head: string; tag: string; strike?: string; value: string; cta: string; delayFrames?: number };
  card2: { head: string; tag: string; strike?: string; value: string; cta: string; delayFrames?: number };
  switchAtSec?: number;
  tapeLeft: string;
  tapeRight: string;
  inkCircleColor?: string;
  accentColor?: string;
  enterKind?: 'whip-left' | 'whip-right' | 'whip-up';
  exitKind?: 'shutter' | 'whip-left' | 'whip-right';
}> = ({
  id,
  duration,
  pal,
  eyebrow,
  titleLine1,
  titleLine2,
  card1,
  card2,
  switchAtSec = 1.8,
  tapeLeft,
  tapeRight,
  inkCircleColor = ABD_RISO_BLUE,
  accentColor = ABD_ALERT,
  enterKind = 'whip-left',
  exitKind = 'shutter',
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sec = frame / fps;
  const breath = cameraBreath(frame, fps, 4, 3, 0.012);
  const c1In = spring({ frame: Math.max(0, frame - (card1.delayFrames ?? 6)), fps, config: SPRING_PRESETS.punchy });
  const rightActive = sec >= switchAtSec;
  const arrowDraw = interpolate(sec, [Math.max(0.2, switchAtSec - 0.35), switchAtSec + 0.2], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.bezier(0.16, 1, 0.3, 1) });
  const mis = interpolate(frame, [0, 14], [11, 5], { extrapolateRight: 'clamp' });

  return (
    <KineticSceneStage kind={enterKind} exitKind={exitKind} frame={frame} duration={duration} id={id} accent={accentColor}>
      <AbsoluteFill style={{ background: pal.lightBg, overflow: 'hidden', transform: `translate(${breath.x.toFixed(1)}px, ${breath.y.toFixed(1)}px) scale(${breath.scale.toFixed(4)})` }}>
        <AbsoluteFill style={{ backgroundImage: `radial-gradient(${inkCircleColor} 1.8px, transparent 2px)`, backgroundSize: '18px 18px', opacity: 0.14 }} />
        <div style={{ position: 'absolute', left: -170, top: 580, width: 780, height: 780, borderRadius: '50%', background: inkCircleColor, opacity: 0.90, transform: `scale(${interpolate(c1In, [0, 1], [0.65, 1])})` }} />

        <div style={{ position: 'absolute', left: 64, right: 64, top: 196 }}>
          <div style={{ fontFamily: 'NyuwanMono', fontSize: 22, color: ABD_INK, letterSpacing: 4, marginBottom: 12 }}>{eyebrow}</div>
          <div style={{ position: 'relative' }}>
            <div style={{ position: 'absolute', left: mis, top: mis * 0.8, fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 96, lineHeight: 0.9, letterSpacing: -4, color: inkCircleColor, opacity: 0.50 }}>
              {titleLine1}
              <br />
              {titleLine2}
            </div>
            <div style={{ position: 'relative', fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 96, lineHeight: 0.9, letterSpacing: -4, color: accentColor }}>
              {titleLine1}
              <br />
              {titleLine2}
            </div>
          </div>
        </div>

        <div style={{ position: 'absolute', left: 68, top: 555 }}>
          <Card3D id={`${id}-c1`} frame={frame} fps={fps} delay={card1.delayFrames ?? 6} fromY={250} fromX={-90} restRotateY={10} restRotateZ={-2.0} scale={rightActive ? 0.94 : 1.0}>
            <div style={{ width: 412, background: '#FFFDF7', border: `6px solid ${ABD_INK}`, boxShadow: `10px 10px 0 ${ABD_INK}`, padding: '28px 26px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: `4px solid ${ABD_INK}`, paddingBottom: 12, fontFamily: 'NyuwanMono', fontSize: 21, color: ABD_INK }}>
                <span>{card1.head}</span>
                <span style={{ color: accentColor }}>{card1.tag}</span>
              </div>
              {card1.strike && <div style={{ marginTop: 22, fontFamily: 'NyuwanMono', fontSize: 20, color: 'rgba(17,18,20,0.52)', textDecoration: 'line-through' }}>{card1.strike}</div>}
              <div style={{ marginTop: card1.strike ? 6 : 26, fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: card1.value.length > 8 ? 48 : 58, color: ABD_INK, letterSpacing: -2 }}>{card1.value}</div>
              <div style={{ marginTop: 22, background: !rightActive ? accentColor : ABD_INK, color: '#FFFDF7', padding: '14px', textAlign: 'center', fontFamily: 'NyuwanMono', fontSize: 20 }}>
                {card1.cta}
              </div>
            </div>
          </Card3D>
        </div>

        <div style={{ position: 'absolute', right: 74, top: 900 }}>
          <Card3D id={`${id}-c2`} frame={frame} fps={fps} delay={card2.delayFrames ?? Math.round(switchAtSec * fps)} fromY={250} fromX={110} restRotateY={-10} restRotateZ={1.8} scale={rightActive ? 1.01 : 0.93}>
            <div style={{ width: 416, background: ABD_INK, border: `6px solid ${ABD_INK}`, boxShadow: `10px 10px 0 ${accentColor}`, padding: '28px 26px', color: pal.lightBg }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: `4px solid ${pal.lightBg}`, paddingBottom: 12, fontFamily: 'NyuwanMono', fontSize: 21 }}>
                <span>{card2.head}</span>
                <span style={{ color: '#FFD84D' }}>{card2.tag}</span>
              </div>
              {card2.strike && <div style={{ marginTop: 22, fontFamily: 'NyuwanMono', fontSize: 20, color: 'rgba(244,241,234,0.56)', textDecoration: 'line-through' }}>{card2.strike}</div>}
              <div style={{ marginTop: card2.strike ? 6 : 26, fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: card2.value.length > 8 ? 48 : 58, color: '#FFD84D', letterSpacing: -2 }}>{card2.value}</div>
              <div style={{ marginTop: 22, background: '#FFD84D', color: ABD_INK, padding: '14px', textAlign: 'center', fontFamily: 'NyuwanMono', fontSize: 20 }}>
                {card2.cta}
              </div>
            </div>
          </Card3D>
        </div>

        <svg width="240" height="175" viewBox="0 0 260 190" style={{ position: 'absolute', left: 322, top: 800, overflow: 'visible' }}>
          <path d="M 40 20 Q 15 150 215 160" fill="none" stroke={accentColor} strokeWidth="14" strokeLinecap="round" strokeDasharray="340" strokeDashoffset={340 * (1 - arrowDraw)} />
          {arrowDraw > 0.8 && <path d="M 185 130 L 222 160 L 185 186" fill="none" stroke={accentColor} strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" />}
        </svg>

        <div style={{ position: 'absolute', left: 68, right: 68, bottom: 375, background: ABD_INK, color: pal.lightBg, padding: '22px 30px', transform: 'rotate(-0.9deg)', fontFamily: 'NyuwanMono', fontSize: 22, display: 'flex', justifyContent: 'space-between', gap: 16 }}>
          <span>{tapeLeft}</span>
          <span style={{ color: '#FFD84D', whiteSpace: 'nowrap' }}>{tapeRight}</span>
        </div>
        <AbsoluteFill style={{ backgroundImage: `url("${GRAIN_SVG}")`, backgroundSize: '200px 200px', opacity: 0.08, mixBlendMode: 'multiply', pointerEvents: 'none' }} />
      </AbsoluteFill>
    </KineticSceneStage>
  );
};

/** Style B — Halftone Risograph Dossier + Xerox Portrait + Radar Dial + 4 Animated Tabs */
export const RisoDossierScene: React.FC<{
  id: string;
  duration: number;
  videoSrc: string;
  videoStartFrame: number;
  pal: AdaptivePalette;
  eyebrow: string;
  titleLine1: string;
  titleLine2: string;
  dialLabel: string;
  dialValueFn: (progress: number) => string;
  tabs: string[];
  tabTriggerLocalSecs: number[];
  inkCircleColor?: string;
  accentColor?: string;
}> = ({
  id,
  duration,
  videoSrc,
  videoStartFrame,
  pal,
  eyebrow,
  titleLine1,
  titleLine2,
  dialLabel,
  dialValueFn,
  tabs,
  tabTriggerLocalSecs,
  inkCircleColor = ABD_RISO_BLUE,
  accentColor = ABD_ALERT,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sec = frame / fps;
  const durSec = duration / fps;
  const sweep = (sec * 180) % 360;
  const prog = interpolate(sec, [0.3, Math.max(0.8, durSec * 0.65)], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.bezier(0.16, 1, 0.3, 1) });
  let tabIdx = -1;
  for (let i = 0; i < tabTriggerLocalSecs.length; i++) {
    if (sec >= tabTriggerLocalSecs[i]) tabIdx = i;
  }

  return (
    <KineticSceneStage kind="whip-left" exitKind="whip-right" frame={frame} duration={duration} id={id} accent={accentColor}>
      <AbsoluteFill style={{ background: pal.lightBg, overflow: 'hidden' }}>
        <AbsoluteFill style={{ backgroundImage: `radial-gradient(${inkCircleColor} 1.8px, transparent 2px)`, backgroundSize: '18px 18px', opacity: 0.14 }} />
        <div style={{ position: 'absolute', left: -120, top: 610, width: 760, height: 760, borderRadius: '50%', background: inkCircleColor, opacity: 0.90 }} />

        <div style={{ position: 'absolute', left: 56, right: 56, top: 180 }}>
          <div style={{ fontFamily: 'NyuwanMono', fontSize: 22, color: ABD_INK, letterSpacing: 4, marginBottom: 10 }}>{eyebrow}</div>
          <div style={{ position: 'relative' }}>
            <div style={{ position: 'absolute', left: 6, top: 5, fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 104, lineHeight: 0.88, letterSpacing: -5, color: inkCircleColor, opacity: 0.52 }}>
              {titleLine1}
              <br />
              {titleLine2}
            </div>
            <div style={{ position: 'relative', fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 104, lineHeight: 0.88, letterSpacing: -5, color: accentColor }}>
              {titleLine1}
              <br />
              {titleLine2}
            </div>
          </div>
        </div>

        <div style={{ position: 'absolute', right: 54, top: 470, width: 470, height: 550, border: `6px solid ${ABD_INK}`, transform: 'rotate(2.4deg)', background: accentColor, overflow: 'hidden' }}>
          <OffthreadVideo
            src={staticFile(videoSrc)}
            startFrom={videoStartFrame}
            muted
            style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'grayscale(1) contrast(1.62) brightness(1.04)', mixBlendMode: 'multiply' }}
          />
        </div>

        <div style={{ position: 'absolute', left: 72, top: 720, width: 380, height: 380, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <svg width="380" height="380" viewBox="-190 -190 380 380">
            <circle r="172" fill={ABD_INK} />
            <g transform={`rotate(${sweep})`}>
              <path d="M 0 0 L 0 -164 A 164 164 0 0 1 110 -122 Z" fill="rgba(255,216,77,0.34)" />
              <line x1="0" y1="0" x2="0" y2="-164" stroke="#FFD84D" strokeWidth="5" />
            </g>
            <circle r="164" fill="none" stroke={accentColor} strokeWidth="10" strokeDasharray={2 * Math.PI * 164} strokeDashoffset={2 * Math.PI * 164 * (1 - prog)} transform="rotate(-90)" />
            <circle r="110" fill={ABD_INK} />
          </svg>
          <div style={{ position: 'absolute', textAlign: 'center', color: pal.lightBg }}>
            <div style={{ fontFamily: 'NyuwanMono', fontSize: 18, color: '#FFD84D', letterSpacing: 3 }}>{dialLabel}</div>
            <div style={{ fontFamily: 'NyuwanMono', fontSize: 58, lineHeight: 1.05 }}>{dialValueFn(prog)}</div>
          </div>
        </div>

        <div style={{ position: 'absolute', left: 54, right: 54, bottom: 365, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          {tabs.slice(0, 4).map((label, i) => {
            const active = tabIdx === i;
            const hitFrame = Math.round((tabTriggerLocalSecs[i] ?? 0) * fps);
            const [tbX, tbY] = active ? squashScale(frame, hitFrame, 0.14) : [1, 1];
            return (
              <div
                key={label}
                style={{
                  background: active ? accentColor : ABD_INK,
                  color: active ? '#FFFFFF' : pal.lightBg,
                  border: `4px solid ${ABD_INK}`,
                  padding: '22px 24px',
                  fontFamily: 'NyuwanMono',
                  fontSize: 25,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  transform: `rotate(${i % 2 === 0 ? -1 : 1}deg) scale(${((active ? 1.04 : 1) * tbX).toFixed(3)}, ${((active ? 1.04 : 1) * tbY).toFixed(3)})`,
                  boxShadow: active ? `8px 8px 0 ${inkCircleColor}` : 'none',
                }}
              >
                <span>{label}</span>
                <span style={{ color: active ? '#FFD84D' : 'rgba(244,241,234,0.45)' }}>{active ? '◀' : `0${i + 1}`}</span>
              </div>
            );
          })}
        </div>
        <AbsoluteFill style={{ backgroundImage: `url("${GRAIN_SVG}")`, backgroundSize: '200px 200px', opacity: 0.08, mixBlendMode: 'multiply', pointerEvents: 'none' }} />
      </AbsoluteFill>
    </KineticSceneStage>
  );
};

/** Style D — Cinema Mono Beat (A24 Obsidian + Surgical Gold Accent + Explicit 2-Line Stack) */
export const CinemaBeatScene: React.FC<{
  id: string;
  duration: number;
  videoSrc: string;
  videoStartFrame: number;
  pal: AdaptivePalette;
  eyebrow: string;
  italicSetup: string;
  line1: string;
  line2: string;
  monoSub: string;
  bottomQuote?: string;
  footerLeft?: string;
  footerRight?: string;
  enterKind?: 'shutter' | 'whip-up' | 'iris' | 'whip-left';
  exitKind?: 'iris' | 'whip-left' | 'whip-right' | 'whip-up';
}> = ({
  id,
  duration,
  videoSrc,
  videoStartFrame,
  pal,
  eyebrow,
  italicSetup,
  line1,
  line2,
  monoSub,
  bottomQuote,
  footerLeft,
  footerRight,
  enterKind = 'whip-up',
  exitKind = 'whip-left',
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sec = frame / fps;
  const lineIn = interpolate(frame, [0, 14], [0, 1], { extrapolateRight: 'clamp', easing: Easing.bezier(0.16, 1, 0.3, 1) });
  const ruleP = spring({ frame: Math.max(0, frame - 10), fps, config: SPRING_PRESETS.smooth });
  const subIn = interpolate(frame, [12, 22], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const zoom = interpolate(sec, [0, duration / fps], [1.05, 1.13], { extrapolateRight: 'clamp' });

  return (
    <KineticSceneStage kind={enterKind} exitKind={exitKind} frame={frame} duration={duration} id={id} accent={pal.accent2}>
      <AbsoluteFill style={{ background: '#060607', overflow: 'hidden' }}>
        <OffthreadVideo
          src={staticFile(videoSrc)}
          startFrom={videoStartFrame}
          muted
          style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'grayscale(1) brightness(0.42) contrast(1.24)', transform: `scale(${zoom.toFixed(4)})` }}
        />
        <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 42%, rgba(6,6,7,0.12) 0%, rgba(6,6,7,0.92) 78%)' }} />
        <div style={{ position: 'absolute', left: 88, top: 150, bottom: 340, width: 1.5, background: 'rgba(245,240,232,0.18)', transformOrigin: 'top', transform: `scaleY(${lineIn.toFixed(3)})` }} />
        <div style={{ position: 'absolute', left: 118, top: 146, fontFamily: 'NyuwanMono', fontSize: 21, letterSpacing: 5, color: 'rgba(245,240,232,0.58)' }}>
          {eyebrow}
        </div>

        <div style={{ position: 'absolute', left: 118, right: 72, top: 590 }}>
          <div style={{ fontFamily: 'NyuwanSerif', fontStyle: 'italic', fontSize: 74, color: 'rgba(245,240,232,0.84)', lineHeight: 1.02, marginBottom: 14 }}>
            {italicSetup}
          </div>
          <MaskedWords
            words={line1.split(' ')}
            frame={frame}
            fps={fps}
            startFrame={2}
            stagger={2}
            fontSize={line1.length > 10 ? 112 : 142}
            color={ABD_BONE}
            lineHeight={0.91}
            letterSpacing={-5}
            textShadow="0 12px 40px rgba(0,0,0,0.68)"
          />
          <MaskedWords
            words={line2.split(' ')}
            frame={frame}
            fps={fps}
            startFrame={6}
            stagger={2}
            fontSize={line2.length > 10 ? 118 : 152}
            color={pal.accent2}
            lineHeight={0.91}
            letterSpacing={-6}
            textShadow="0 12px 40px rgba(0,0,0,0.68)"
          />
          <div style={{ width: `${(210 * ruleP).toFixed(0)}px`, height: 3, background: pal.accent2, marginTop: 36 }} />
          <div style={{ fontFamily: 'NyuwanMono', fontSize: 24, letterSpacing: 4, color: 'rgba(245,240,232,0.72)', marginTop: 24, opacity: subIn, transform: `translateY(${((1 - subIn) * 14).toFixed(1)}px)` }}>
            {monoSub}
          </div>
        </div>

        {bottomQuote && (
          <div style={{ position: 'absolute', left: 118, right: 72, bottom: 365, fontFamily: 'NyuwanSans', fontSize: 32, color: 'rgba(245,240,232,0.78)', opacity: subIn }}>
            {bottomQuote}
          </div>
        )}
        {footerLeft && footerRight && (
          <div style={{ position: 'absolute', left: 118, right: 88, bottom: 365, paddingTop: 22, borderTop: '1px solid rgba(245,240,232,0.20)', display: 'flex', justifyContent: 'space-between', fontFamily: 'NyuwanMono', fontSize: 21, letterSpacing: 3 }}>
            <span style={{ color: 'rgba(245,240,232,0.58)' }}>{footerLeft}</span>
            <span style={{ color: pal.accent2 }}>{footerRight}</span>
          </div>
        )}
        <AbsoluteFill style={{ backgroundImage: `url("${GRAIN_SVG}")`, backgroundSize: '200px 200px', opacity: 0.06, mixBlendMode: 'screen', pointerEvents: 'none' }} />
      </AbsoluteFill>
    </KineticSceneStage>
  );
};

/** Style D — Cinema Mono Countdown Lock (e.g. 23:57 -> 00:00) */
export const CinemaClockScene: React.FC<{
  id: string;
  duration: number;
  videoSrc: string;
  videoStartFrame: number;
  pal: AdaptivePalette;
  eyebrow: string;
  italicWait: string;
  italicHit: string;
  steps: Array<{ atLocalSec: number; text: string }>;
  hitLocalSec: number;
  subWait: string;
  subHit: string;
  footerLeft: string;
  footerWait: string;
  footerHit: string;
}> = ({
  id,
  duration,
  videoSrc,
  videoStartFrame,
  pal,
  eyebrow,
  italicWait,
  italicHit,
  steps,
  hitLocalSec,
  subWait,
  subHit,
  footerLeft,
  footerWait,
  footerHit,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sec = frame / fps;
  const hit = sec >= hitLocalSec;
  const hitP = spring({ frame: Math.max(0, frame - Math.round(hitLocalSec * fps)), fps, config: SPRING_PRESETS.smooth });
  const lineIn = interpolate(frame, [0, 16], [0, 1], { extrapolateRight: 'clamp', easing: Easing.bezier(0.16, 1, 0.3, 1) });
  let shown = steps[0]?.text ?? '00:00';
  for (const s of steps) {
    if (sec >= s.atLocalSec) shown = s.text;
  }
  const zoom = interpolate(sec, [0, duration / fps], [1.04, 1.12], { extrapolateRight: 'clamp' });

  return (
    <KineticSceneStage kind="shutter" exitKind="iris" frame={frame} duration={duration} id={id} accent={pal.accent2}>
      <AbsoluteFill style={{ background: '#060607', overflow: 'hidden' }}>
        <OffthreadVideo
          src={staticFile(videoSrc)}
          startFrom={videoStartFrame}
          muted
          style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'grayscale(1) brightness(0.30) contrast(1.24)', transform: `scale(${zoom.toFixed(4)})` }}
        />
        <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 44%, rgba(6,6,7,0.18) 0%, rgba(6,6,7,0.92) 76%)' }} />
        {hit && (
          <div style={{ position: 'absolute', left: '50%', top: '46%', width: 780, height: 520, transform: 'translate(-50%,-50%)', borderRadius: '50%', background: `radial-gradient(circle, ${pal.accent2}3D 0%, transparent 68%)`, filter: 'blur(38px)' }} />
        )}
        <div style={{ position: 'absolute', left: 88, top: 150, bottom: 340, width: 1.5, background: 'rgba(245,240,232,0.18)', transformOrigin: 'top', transform: `scaleY(${lineIn.toFixed(3)})` }} />
        <div style={{ position: 'absolute', left: 118, top: 146, fontFamily: 'NyuwanMono', fontSize: 21, letterSpacing: 5, color: 'rgba(245,240,232,0.58)' }}>{eyebrow}</div>

        <div style={{ position: 'absolute', left: 118, right: 88, top: 615 }}>
          <div style={{ fontFamily: 'NyuwanSerif', fontStyle: 'italic', fontSize: 64, color: 'rgba(245,240,232,0.78)', lineHeight: 1.05, marginBottom: 14 }}>
            {hit ? italicHit : italicWait}
          </div>
          <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 204, letterSpacing: -9, lineHeight: 0.9, color: hit ? pal.accent2 : ABD_BONE, transform: `scale(${hit ? interpolate(hitP, [0, 1], [1.08, 1]).toFixed(3) : '1'})`, transformOrigin: 'left center' }}>
            {shown}
          </div>
          <div style={{ width: hit ? `${(240 * hitP).toFixed(0)}px` : '100px', height: 3, background: hit ? pal.accent2 : 'rgba(245,240,232,0.34)', marginTop: 34 }} />
          <div style={{ marginTop: 28, fontFamily: 'NyuwanDisplay', fontWeight: 700, fontSize: 52, letterSpacing: -1.5, color: hit ? ABD_BONE : 'rgba(245,240,232,0.62)' }}>
            {hit ? subHit : subWait}
          </div>
        </div>

        <div style={{ position: 'absolute', left: 118, right: 88, bottom: 365, paddingTop: 24, borderTop: '1px solid rgba(245,240,232,0.20)', display: 'flex', justifyContent: 'space-between', fontFamily: 'NyuwanMono', fontSize: 21, letterSpacing: 3 }}>
          <span style={{ color: 'rgba(245,240,232,0.58)' }}>{footerLeft}</span>
          <span style={{ color: hit ? pal.accent2 : 'rgba(245,240,232,0.58)' }}>{hit ? footerHit : footerWait}</span>
        </div>
        <AbsoluteFill style={{ backgroundImage: `url("${GRAIN_SVG}")`, backgroundSize: '200px 200px', opacity: 0.06, mixBlendMode: 'screen', pointerEvents: 'none' }} />
      </AbsoluteFill>
    </KineticSceneStage>
  );
};

/** Style D — Dramatic Vertical List Lighting Up Word-By-Word (great for enumerations!) */
export const CinemaListScene: React.FC<{
  id: string;
  duration: number;
  videoSrc: string;
  videoStartFrame: number;
  pal: AdaptivePalette;
  eyebrow: string;
  italicSetup: string;
  rows: Array<{ label: string; tag: string; atLocalSec: number }>;
  verdictText?: string;
}> = ({ id, duration, videoSrc, videoStartFrame, pal, eyebrow, italicSetup, rows, verdictText }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sec = frame / fps;
  const zoom = interpolate(sec, [0, duration / fps], [1.04, 1.11], { extrapolateRight: 'clamp' });

  return (
    <KineticSceneStage kind="whip-up" exitKind="iris" frame={frame} duration={duration} id={id} accent={pal.accent2}>
      <AbsoluteFill style={{ background: '#060607', overflow: 'hidden' }}>
        <OffthreadVideo
          src={staticFile(videoSrc)}
          startFrom={videoStartFrame}
          muted
          style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'grayscale(1) brightness(0.24) contrast(1.22)', transform: `scale(${zoom.toFixed(4)})` }}
        />
        <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(6,6,7,0.82) 0%, rgba(6,6,7,0.54) 45%, rgba(6,6,7,0.92) 100%)' }} />
        <div style={{ position: 'absolute', left: 88, top: 150, bottom: 340, width: 1.5, background: 'rgba(245,240,232,0.18)' }} />
        <div style={{ position: 'absolute', left: 118, top: 146, fontFamily: 'NyuwanMono', fontSize: 21, letterSpacing: 5, color: 'rgba(245,240,232,0.58)' }}>{eyebrow}</div>
        <div style={{ position: 'absolute', left: 118, right: 80, top: 235, fontFamily: 'NyuwanSerif', fontStyle: 'italic', fontSize: 64, color: pal.accent2, lineHeight: 1.04 }}>{italicSetup}</div>

        <div style={{ position: 'absolute', left: 118, right: 84, top: 375, display: 'flex', flexDirection: 'column', gap: 18 }}>
          {rows.map((r, i) => {
            const on = sec >= r.atLocalSec;
            const p = spring({ frame: Math.max(0, frame - Math.round(r.atLocalSec * fps)), fps, config: SPRING_PRESETS.snappy });
            return (
              <div
                key={r.label}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  paddingBottom: 14,
                  borderBottom: `1.5px solid ${on ? pal.accent2 : 'rgba(245,240,232,0.14)'}`,
                  opacity: on ? Math.max(0.3, p) : 0.20,
                  transform: `translateX(${on ? ((1 - p) * 28).toFixed(1) : '0'}px)`,
                }}
              >
                <span style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: rows.length > 6 ? 56 : 68, letterSpacing: -2, color: on ? (i === rows.length - 1 ? pal.accent2 : ABD_BONE) : 'rgba(245,240,232,0.45)' }}>
                  {r.label}
                </span>
                <span style={{ fontFamily: 'NyuwanMono', fontSize: 20, letterSpacing: 2, color: on ? pal.accent2 : 'rgba(245,240,232,0.35)' }}>
                  {r.tag}
                </span>
              </div>
            );
          })}
        </div>

        {verdictText && (
          <div style={{ position: 'absolute', left: 118, right: 84, bottom: 365, fontFamily: 'NyuwanMono', fontSize: 23, letterSpacing: 3, color: pal.accent2 }}>
            {verdictText}
          </div>
        )}
        <AbsoluteFill style={{ backgroundImage: `url("${GRAIN_SVG}")`, backgroundSize: '200px 200px', opacity: 0.06, mixBlendMode: 'screen', pointerEvents: 'none' }} />
      </AbsoluteFill>
    </KineticSceneStage>
  );
};

/** Style D — Live Closing / Accent Verdict Words (fast stagger, zero card boxes) */
export const CinemaVerdictOverlay: React.FC<{
  italicLead: string;
  words: string[];
  accentWord: string;
  pal: AdaptivePalette;
  sec: number;
  startSec: number;
  endSec?: number;
  top?: number;
}> = ({ italicLead, words, accentWord, pal, sec, startSec, endSec = 9999, top = 1205 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (sec < startSec || sec >= endSec) return null;
  const vIn = spring({ frame: Math.max(0, frame - Math.round(startSec * fps)), fps, config: SPRING_PRESETS.snappy });
  const exit = endSec < 999 ? interpolate(endSec - sec, [0, 0.2], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) : 1;
  return (
    <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(6,6,7,0.12) 0%, rgba(6,6,7,0.04) 45%, rgba(6,6,7,0.92) 100%)', opacity: exit, pointerEvents: 'none' }}>
      <div style={{ position: 'absolute', left: 88, right: 88, top, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <div style={{ width: `${(160 * vIn).toFixed(0)}px`, height: 3, background: pal.accent2, marginBottom: 18 }} />
        <div style={{ fontFamily: 'NyuwanSerif', fontStyle: 'italic', fontSize: 44, color: 'rgba(245,240,232,0.88)', marginBottom: 8, opacity: vIn }}>
          {italicLead}
        </div>
        <MaskedWords
          words={words}
          frame={frame}
          fps={fps}
          startFrame={Math.round(startSec * fps)}
          stagger={2}
          fontSize={words.join('').length > 18 ? 72 : 84}
          color={ABD_BONE}
          accentWord={accentWord}
          accentColor={pal.accent2}
          align="center"
          lineHeight={0.94}
          letterSpacing={-3}
          textShadow="0 10px 38px rgba(0,0,0,0.88)"
        />
      </div>
    </AbsoluteFill>
  );
};

/** Helper to mount real CC0 SFX cues cleanly inside any composition */
export const RealSfxTrack: React.FC<{ cues: SfxCue[] }> = ({ cues }) => {
  const { fps } = useVideoConfig();
  return (
    <>
      {cues.map((c, idx) => (
        <Sequence key={`${idx}-${c.src}`} from={Math.max(0, Math.round(c.at * fps))}>
          {/* A repeated sound comes back a little higher or lower, as a real one would. */}
          <Audio src={staticFile(c.src)} volume={c.vol} playbackRate={0.93 + 0.15 * random(`${c.src}${idx}`)} />
        </Sequence>
      ))}
    </>
  );
};

/** Reusable live-video + optional calm subtitle base with gentle breathing zoom */
export const LiveSpeakerBase: React.FC<{
  videoSrc: string;
  zoom?: number;
  vignette?: 'none' | 'soft' | 'deep';
}> = ({ videoSrc, zoom = 1.02, vignette = 'soft' }) => (
  <>
    <AbsoluteFill style={{ transform: `scale(${zoom.toFixed(4)})` }}>
      <OffthreadVideo src={staticFile(videoSrc)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
    </AbsoluteFill>
    {vignette !== 'none' && (
      <AbsoluteFill
        style={{
          background:
            vignette === 'deep'
              ? 'linear-gradient(180deg, rgba(6,8,10,0.62) 0%, rgba(6,8,10,0.08) 42%, rgba(6,8,10,0.84) 100%)'
              : 'linear-gradient(180deg, rgba(6,8,10,0.44) 0%, rgba(6,8,10,0.04) 44%, rgba(6,8,10,0.68) 100%)',
          pointerEvents: 'none',
        }}
      />
    )}
  </>
);

export const resolvePal = resolveAdaptivePalette;
