import React from 'react';
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { FONTS, resolveMoodColors, type TalkingHeadTheme } from '../themes';
import type { CaptionPhrase, CaptionStyle, WordToken } from '../types';
import { CurvedUnderline, SparkleStar } from './MotionPrimitives';

const pixelToneColor = (tone: WordToken['tone'], theme: TalkingHeadTheme) => {
  if (tone === 'warn') return theme.secondary;
  if (tone === 'danger') return theme.danger;
  if (tone === 'positive') return '#4ADE80';
  return theme.accent;
};

function buildWordTimings(active: CaptionPhrase, text: string, start: number, end: number): WordToken[] {
  const parts = text.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return [];
  const dur = Math.max(0.15, end - start);
  return parts.map((word, i) => ({
    word,
    startSec: start + (i / parts.length) * dur,
    endSec: start + ((i + 1) / parts.length) * dur,
    emphasis: active.highlight?.toLowerCase().includes(word.toLowerCase()),
  }));
}

function resolveCaptionStyle(theme: TalkingHeadTheme, explicit?: CaptionStyle): Exclude<CaptionStyle, 'auto'> | 'clean-underline' {
  if (explicit && explicit !== 'auto') return explicit;
  if (theme.id === 'kurzgesagt-cosmos') return 'glass-pill';
  if (theme.id === 'cartoon-pop' || theme.id === 'fresh-bounce') return 'karaoke-box';
  if (theme.id === 'editorial-ivory') return 'editorial-serif';
  if (theme.id === 'monochrome-ink') return 'kinetic-minimal';
  if (theme.id === 'clean-citrus') return 'clean-underline';
  if (theme.id === 'arcade-pixel') return 'pixel-arcade';
  return 'bold-pop';
}

export const Captions: React.FC<{
  phrases?: CaptionPhrase[];
  theme: TalkingHeadTheme;
  captionStyle?: CaptionStyle;
  visibility?: number;
}> = ({ phrases, theme, captionStyle = 'auto', visibility = 1 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (!phrases || phrases.length === 0 || visibility <= 0.02) return null;

  const nowSec = frame / fps;
  const active = phrases.find((p) => nowSec >= p.startSec && nowSec < p.endSec);
  if (!active) return null;

  const mood = resolveMoodColors(theme, active.mood);
  const localFrame = Math.max(0, Math.round((nowSec - active.startSec) * fps));
  const remFrame = Math.max(0, Math.round((active.endSec - nowSec) * fps));
  const enter = interpolate(localFrame, [0, 12], [0, 1], {
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const enterOpacity = interpolate(localFrame, [0, 9], [0, 1], {
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const exitOpacity = interpolate(remFrame, [0, 9], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const opacity = Math.min(enterOpacity, exitOpacity) * visibility;
  const hideShift = (1 - visibility) * 16 - (1 - exitOpacity) * 6;
  const styleMode = resolveCaptionStyle(theme, captionStyle);

  // 1. EDITORIAL SERIF (Borderless floating documentary typography — ZERO clunky box/card!)
  if (styleMode === 'editorial-serif') {
    const words =
      active.words ??
      buildWordTimings(active, `${active.setup ?? ''} ${active.highlight ?? ''}`, active.startSec, active.endSec);
    const barAccent = active.mood ? mood.accent : theme.accent;
    const textAccent = theme.id === 'editorial-ivory' && !active.mood ? '#F5C56B' : barAccent;
    return (
      <div
        style={{
          position: 'absolute',
          left: 84,
          right: 84,
          top: theme.captionY,
          textAlign: 'center',
          opacity,
          transform: `translateY(${(1 - enter) * 14 + hideShift}px)`,
          zIndex: 32,
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            alignItems: 'baseline',
            gap: '6px 14px',
            maxWidth: 880,
          }}
        >
          {words.map((token, idx) => {
            const isNow = nowSec >= token.startSec && nowSec < token.endSec;
            const isHi = token.emphasis || idx === words.length - 1;
            return (
              <span
                key={`${token.word}-${idx}`}
                style={{
                  fontFamily: isHi ? FONTS.serif : theme.bodyFont,
                  fontStyle: isHi ? 'italic' : 'normal',
                  fontSize: isHi ? 56 : 48,
                  fontWeight: 800,
                  letterSpacing: isHi ? '-0.01em' : '-0.02em',
                  color: isNow || isHi ? textAccent : '#FFFFFF',
                  transform: `translateY(${isNow ? -4 : 0}px) scale(${isNow ? 1.07 : 1})`,
                  display: 'inline-block',
                  WebkitTextStroke: '3px rgba(10, 10, 12, 0.85)',
                  paintOrder: 'stroke fill',
                  textShadow: isNow
                    ? `0 4px 18px rgba(0,0,0,0.95), 0 0 22px ${textAccent}55`
                    : '0 5px 18px rgba(0,0,0,0.94), 0 10px 28px rgba(0,0,0,0.72)',
                }}
              >
                {token.word}
              </span>
            );
          })}
        </div>
      </div>
    );
  }

  // 2. GLASS PILL (Borderless vibrant kinetic glow — ZERO enclosing dark card!)
  if (styleMode === 'glass-pill') {
    const words =
      active.words ??
      buildWordTimings(active, `${active.setup ?? ''} ${active.highlight ?? ''}`, active.startSec, active.endSec);
    const accentColor = active.mood ? mood.accent : theme.secondary;
    return (
      <div
        style={{
          position: 'absolute',
          left: 84,
          right: 84,
          top: theme.captionY,
          display: 'flex',
          justifyContent: 'center',
          opacity,
          transform: `translateY(${(1 - enter) * 16 + hideShift}px) scale(${0.95 + enter * 0.05})`,
          zIndex: 32,
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            gap: '8px 16px',
            maxWidth: 880,
          }}
        >
          {words.map((token, idx) => {
            const isNow = nowSec >= token.startSec && nowSec < token.endSec;
            return (
              <span
                key={`${token.word}-${idx}`}
                style={{
                  fontFamily: theme.displayFont,
                  fontSize: isNow ? 54 : 48,
                  fontWeight: 800,
                  letterSpacing: '-0.02em',
                  color: isNow ? accentColor : '#FFFFFF',
                  transform: `translateY(${isNow ? -4 : 0}px) scale(${isNow ? 1.08 : 1})`,
                  display: 'inline-block',
                  WebkitTextStroke: '3.5px rgba(8, 10, 20, 0.88)',
                  paintOrder: 'stroke fill',
                  textShadow: isNow
                    ? `0 0 24px ${accentColor}99, 0 6px 20px rgba(0,0,0,0.92)`
                    : '0 5px 18px rgba(0,0,0,0.94)',
                }}
              >
                {token.word}
              </span>
            );
          })}
        </div>
      </div>
    );
  }

  // 3. KINETIC MINIMAL (Dan Koe / ultra-clean high-contrast surgical mono-accent)
  if (styleMode === 'kinetic-minimal') {
    const words =
      active.words ??
      buildWordTimings(active, `${active.setup ?? ''} ${active.highlight ?? ''}`, active.startSec, active.endSec);
    const accentColor = active.mood ? mood.accent : theme.accent;
    return (
      <div
        style={{
          position: 'absolute',
          left: 96,
          right: 96,
          top: theme.captionY + 14,
          textAlign: 'center',
          opacity,
          transform: `translateY(${(1 - enter) * 14 + hideShift}px)`,
          zIndex: 32,
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '4px 12px' }}>
          {words.map((token, idx) => {
            const isNow = nowSec >= token.startSec && nowSec < token.endSec;
            const spoken = nowSec >= token.startSec;
            return (
              <span
                key={`${token.word}-${idx}`}
                style={{
                  fontFamily: theme.bodyFont,
                  fontSize: 48,
                  fontWeight: isNow ? 800 : 700,
                  letterSpacing: '-0.02em',
                  color: isNow ? accentColor : spoken ? '#FFFFFF' : 'rgba(255,255,255,0.55)',
                  borderBottom: isNow ? `4px solid ${accentColor}` : '4px solid transparent',
                  paddingBottom: 3,
                  WebkitTextStroke: '3px rgba(0,0,0,0.85)',
                  paintOrder: 'stroke fill',
                  textShadow: '0 5px 18px rgba(0,0,0,0.95)',
                  display: 'inline-block',
                }}
              >
                {token.word}
              </span>
            );
          })}
        </div>
      </div>
    );
  }

  // 4. BOLD POP (Swiss Broadcast / Documentary two-tier Display punchline)
  if (styleMode === 'bold-pop') {
    const setupEnd = active.highlight
      ? active.startSec + (active.endSec - active.startSec) * 0.56
      : active.endSec;
    const setupWords = active.setup ? buildWordTimings(active, active.setup, active.startSec, setupEnd) : [];
    const hiStart = active.setup ? setupEnd - 0.08 : active.startSec;
    const hiLocal = Math.max(0, Math.round((nowSec - hiStart) * fps));
    const hiPop = spring({ frame: hiLocal, fps, config: { damping: 13, stiffness: 230, mass: 0.65 } });
    const accentColor = active.mood ? mood.accent : theme.accent;
    const setupTextColor = theme.id === 'editorial-ivory' && !active.mood ? '#F8FAFC' : '#FFFFFF';

    return (
      <div
        style={{
          position: 'absolute',
          left: 96,
          right: 96,
          top: theme.captionY,
          textAlign: 'center',
          opacity,
          transform: `translateY(${(1 - enter) * 20 + hideShift}px)`,
          zIndex: 32,
        }}
      >
        {setupWords.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0 12px', marginBottom: 6 }}>
            {setupWords.map((w, idx) => {
              const wf = Math.max(0, Math.round((nowSec - w.startSec) * fps));
              const wEnter =
                nowSec >= w.startSec - 0.06
                  ? interpolate(wf, [0, 7], [0, 1], { extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) })
                  : 0;
              const isNow = nowSec >= w.startSec && nowSec < w.endSec;
              return (
                <span
                  key={`${w.word}-${idx}`}
                  style={{
                    fontFamily: theme.bodyFont,
                    fontSize: 46,
                    fontWeight: 800,
                    color: isNow ? setupTextColor : 'rgba(255,255,255,0.88)',
                    letterSpacing: '-0.02em',
                    WebkitTextStroke: '3px rgba(0,0,0,0.85)',
                    paintOrder: 'stroke fill',
                    textShadow: '0 5px 18px rgba(0,0,0,0.95)',
                    transform: `translateY(${(1 - wEnter) * 14 + (isNow ? -2 : 0)}px)`,
                    opacity: wEnter,
                    display: 'inline-block',
                  }}
                >
                  {w.word}
                </span>
              );
            })}
          </div>
        )}
        {active.highlight && nowSec >= hiStart - 0.04 && (
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'flex-start',
              justifyContent: 'center',
              gap: 8,
              transform: `scale(${0.86 + hiPop * 0.14}) translateY(${(1 - hiPop) * 14}px)`,
              opacity: Math.min(1, hiPop * 1.5),
            }}
          >
            <span
              style={{
                fontFamily: theme.displayFont,
                fontSize: 68,
                fontWeight: 800,
                lineHeight: 1.04,
                letterSpacing: '-0.025em',
                textTransform: 'uppercase',
                color: accentColor,
                WebkitTextStroke: '4px rgba(0,0,0,0.88)',
                paintOrder: 'stroke fill',
                textShadow:
                  theme.id === 'noir-crimson'
                    ? `0 0 24px ${accentColor}88, 0 8px 24px rgba(0,0,0,0.92)`
                    : '0 6px 22px rgba(0,0,0,0.92)',
              }}
            >
              {active.highlight}
            </span>
            {theme.id === 'noir-crimson' && <SparkleStar color={theme.secondary} size={26} delayFrames={2} />}
          </div>
        )}
      </div>
    );
  }

  if (styleMode === 'clean-underline') {
    const setupEnd = active.highlight
      ? active.startSec + (active.endSec - active.startSec) * 0.54
      : active.endSec;
    const setupWords = active.setup ? buildWordTimings(active, active.setup, active.startSec, setupEnd) : [];
    const hiStart = active.setup ? setupEnd - 0.08 : active.startSec;
    const hiLocal = Math.max(0, Math.round((nowSec - hiStart) * fps));
    const hiPop = spring({ frame: hiLocal, fps, config: { damping: 12, stiffness: 230, mass: 0.62 } });
    const hiColor =
      active.mood === 'danger' ? '#FF4D6D' : active.mood === 'victory' ? '#4ADE80' : '#FFB020';
    const underColor =
      active.mood === 'danger' ? '#EF4444' : active.mood === 'victory' ? '#10B981' : theme.accent;

    return (
      <div
        style={{
          position: 'absolute',
          left: 96,
          right: 96,
          top: theme.captionY,
          textAlign: 'center',
          opacity,
          transform: `translateY(${(1 - enter) * 18 + hideShift}px)`,
          zIndex: 32,
        }}
      >
        {setupWords.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0 12px', marginBottom: 4 }}>
            {setupWords.map((w, idx) => {
              const wf = Math.max(0, Math.round((nowSec - w.startSec) * fps));
              const wEnter =
                nowSec >= w.startSec - 0.06
                  ? interpolate(wf, [0, 7], [0, 1], { extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) })
                  : 0;
              return (
                <span
                  key={`${w.word}-${idx}`}
                  style={{
                    fontFamily: theme.bodyFont,
                    fontSize: 44,
                    fontWeight: 700,
                    fontStyle: 'italic',
                    color: '#FFFFFF',
                    textShadow: '0 4px 16px rgba(0,0,0,0.9)',
                    transform: `translateY(${(1 - wEnter) * 12}px)`,
                    opacity: wEnter,
                    display: 'inline-block',
                  }}
                >
                  {w.word}
                </span>
              );
            })}
          </div>
        )}
        {active.highlight && nowSec >= hiStart - 0.04 && (
          <div
            style={{
              display: 'inline-block',
              transform: `scale(${0.84 + hiPop * 0.16}) translateY(${(1 - hiPop) * 14}px)`,
              opacity: Math.min(1, hiPop * 1.5),
            }}
          >
            <div
              style={{
                fontFamily: theme.bodyFont,
                fontSize: 70,
                fontWeight: 900,
                textTransform: 'uppercase',
                letterSpacing: '-0.02em',
                color: hiColor,
                WebkitTextStroke: '2px rgba(17,19,24,0.72)',
                textShadow: '0 6px 22px rgba(0,0,0,0.85)',
                lineHeight: 1.04,
              }}
            >
              {active.highlight}
            </div>
            <CurvedUnderline color={underColor} width={280} startFrame={Math.round(hiStart * fps)} />
          </div>
        )}
      </div>
    );
  }

  if (styleMode === 'karaoke-box') {
    const words =
      active.words ??
      buildWordTimings(active, `${active.setup ?? ''} ${active.highlight ?? ''}`, active.startSec, active.endSec);

    return (
      <div
        style={{
          position: 'absolute',
          left: 84,
          right: 84,
          top: theme.captionY,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 12,
          opacity,
          transform: `scale(${0.88 + enter * 0.12})`,
          zIndex: 32,
        }}
      >
        {active.badge && (
          <div style={{ fontFamily: FONTS.mono, fontSize: 22, fontWeight: 700, color: '#0A1504', background: theme.accent, padding: '6px 16px', borderRadius: 999, boxShadow: '0 8px 20px rgba(0,0,0,0.45)' }}>
            {active.badge}
          </div>
        )}
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '10px 14px', maxWidth: 820 }}>
          {words.map((token, idx) => {
            const isSpeaking = nowSec >= token.startSec && nowSec < token.endSec;
            const pop = isSpeaking || token.emphasis;
            return (
              <span
                key={`${token.word}-${idx}`}
                style={{
                  fontFamily: theme.bodyFont,
                  fontSize: 52,
                  fontWeight: 800,
                  lineHeight: 1.12,
                  padding: pop ? '6px 18px' : '6px 4px',
                  borderRadius: 18,
                  background: isSpeaking ? theme.accent : 'transparent',
                  color: isSpeaking ? (theme.id === 'fresh-bounce' ? '#0A1504' : '#FFFFFF') : '#FFFFFF',
                  transform: `scale(${isSpeaking ? 1.08 : 1})`,
                  WebkitTextStroke: isSpeaking ? '0px transparent' : '3px rgba(0,0,0,0.85)',
                  paintOrder: 'stroke fill',
                  textShadow: isSpeaking ? 'none' : '0 5px 18px rgba(0,0,0,0.92)',
                }}
              >
                {token.word}
              </span>
            );
          })}
        </div>
      </div>
    );
  }

  // arcade-pixel
  const pixelWords =
    active.words ??
    buildWordTimings(active, `${active.setup ?? ''} ${active.highlight ?? ''}`, active.startSec, active.endSec);

  return (
    <div style={{ position: 'absolute', left: 84, right: 84, top: theme.captionY, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '12px 12px', opacity, zIndex: 32 }}>
      {pixelWords.map((token, idx) => {
        const isSpeaking = nowSec >= token.startSec && nowSec < token.endSec;
        const blockColor = pixelToneColor(token.tone, theme);
        return (
          <span
            key={`${token.word}-${idx}`}
            style={{
              fontFamily: FONTS.mono,
              fontSize: 44,
              fontWeight: 800,
              textTransform: 'uppercase',
              padding: '8px 14px',
              background: isSpeaking ? blockColor : 'rgba(11, 16, 38, 0.85)',
              color: isSpeaking ? '#070B1A' : '#FFFFFF',
              border: `3px solid ${isSpeaking ? '#FFFFFF' : 'rgba(255,255,255,0.18)'}`,
              boxShadow: isSpeaking ? '6px 6px 0px #000000' : '4px 4px 0px #000000',
            }}
          >
            {token.word}
          </span>
        );
      })}
    </div>
  );
};
