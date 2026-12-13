import React from 'react';
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { FONTS, resolveMoodColors, type TalkingHeadTheme } from '../themes';
import type { CaptionPhrase, WordToken } from '../types';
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

export const Captions: React.FC<{
  phrases?: CaptionPhrase[];
  theme: TalkingHeadTheme;
  visibility?: number;
}> = ({ phrases, theme, visibility = 1 }) => {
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

  // Editorial Cinema / Documentary themes (swiss-amber, editorial-ivory, cobalt-studio, monochrome-ink, noir-crimson)
  if (
    theme.id === 'swiss-amber' ||
    theme.id === 'editorial-ivory' ||
    theme.id === 'cobalt-studio' ||
    theme.id === 'monochrome-ink' ||
    theme.id === 'noir-crimson'
  ) {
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
                    fontSize: 44,
                    fontWeight: 700,
                    color: isNow ? setupTextColor : 'rgba(255,255,255,0.82)',
                    letterSpacing: '-0.01em',
                    textShadow: '0 4px 18px rgba(0,0,0,0.95)',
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
                fontSize: 66,
                fontWeight: 900,
                lineHeight: 1.04,
                letterSpacing: '-0.025em',
                textTransform: 'uppercase',
                color: accentColor,
                textShadow:
                  theme.id === 'noir-crimson'
                    ? `0 0 24px ${accentColor}88, 0 8px 24px rgba(0,0,0,0.92)`
                    : '0 6px 22px rgba(0,0,0,0.88)',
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

  if (theme.id === 'clean-citrus') {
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

  if (theme.id === 'fresh-bounce') {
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
                  color: isSpeaking ? '#0A1504' : '#FFFFFF',
                  transform: `scale(${isSpeaking ? 1.08 : 1})`,
                  textShadow: isSpeaking ? 'none' : '0 5px 18px rgba(0,0,0,0.9)',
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
