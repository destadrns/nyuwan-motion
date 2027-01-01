import React from 'react';
import { AbsoluteFill, Easing, interpolate, random, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { SAFE_9_16, Unbroken, coverBump, fitType } from './KineticMotionKit';

/**
 * Openers for the first seconds, next to BreakingChyron. Each keeps the speaker's face in view and names the topic.
 * All words come from the clip: pass them in, nothing is built in.
 * Frame 0 is the cover most apps show, so the topic is complete there and only bumps afterwards.
 */
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const DISPLAY: React.CSSProperties = { fontFamily: 'NyuwanDisplay', fontWeight: 800, textWrap: 'balance' };

/** The strongest line lands word by word as it is spoken. Hide the subtitles while it runs. */
export const PunchOpen: React.FC<{
  topic: string;
  words: Array<{ text: string; at: number }>;
  accent: string;
  durationInFrames: number;
  /** Words drawn in the accent colour. */
  strong?: string[];
}> = ({ topic, words, accent, durationInFrames, strong = [] }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const size = fitType(words.map((w) => w.text).join(' '), 128, 60, 3, SAFE_9_16.width, 0.52);
  const out = interpolate(f, [durationInFrames - 7, durationInFrames], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) });
  return (
    <AbsoluteFill style={{ background: `linear-gradient(180deg, transparent 44%, rgba(5,7,10,${(0.58 * (1 - out)).toFixed(3)}) 72%)` }}>
      <div style={{ position: 'absolute', left: SAFE_9_16.left, width: SAFE_9_16.width, bottom: SAFE_9_16.bottom, opacity: 1 - out, transform: `translateY(${(out * 60).toFixed(1)}px)` }}>
        <div style={{ marginBottom: 24, textWrap: 'balance', transformOrigin: 'left bottom', transform: `scale(${(1 + 0.05 * coverBump(f)).toFixed(3)})` }}>
          <span style={{ ...DISPLAY, background: accent, color: '#0B0D10', fontSize: fitType(topic, 92, 54, 2, SAFE_9_16.width - 40, 0.52), lineHeight: 1.22, letterSpacing: -1, padding: '2px 20px', boxDecorationBreak: 'clone', WebkitBoxDecorationBreak: 'clone' }}><Unbroken text={topic} /></span>
        </div>
        <div style={{ ...DISPLAY, fontSize: size, lineHeight: 1, letterSpacing: -size * 0.02, display: 'flex', flexWrap: 'wrap', columnGap: size * 0.24, rowGap: size * 0.06 }}>
          {words.map((w, i) => {
            const at = Math.round(w.at * fps);
            const hit = spring({ frame: f - at, fps, config: { damping: 13, stiffness: 260, mass: 0.6 } });
            const tilt = (random(`${w.text}${i}`) - 0.5) * 9;
            return (
              <span key={i} style={{ display: 'inline-block', opacity: f >= at ? 1 : 0, color: strong.includes(w.text) ? accent : '#FFF', textShadow: '0 6px 26px rgba(0,0,0,0.55)', transform: `scale(${(1.7 - 0.7 * hit).toFixed(3)}) rotate(${((1 - hit) * tilt).toFixed(2)}deg)` }}>{w.text}</span>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};

/**
 * Covers a teaser cut: the clip starts on its best reaction, then the tape rewinds to the beginning.
 * The topic sits above the subtitles and stays put while the tape runs back behind it.
 * teaserFrames is the length of "teaser" in clips.json; the rewind ends exactly on that cut.
 */
export const RewindOpen: React.FC<{ topic: string; accent: string; teaserFrames: number; durationInFrames: number }> = ({ topic, accent, teaserFrames, durationInFrames }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const from = teaserFrames - 11;
  const back = f >= from && f < teaserFrames + 3;
  const line = spring({ frame: f - teaserFrames - 1, fps, config: { damping: 18, stiffness: 160 } });
  const out = interpolate(f, [durationInFrames - 8, durationInFrames], [0, 1], clamp);
  const size = fitType(topic, 88, 54, 3, SAFE_9_16.width, 0.52);
  return (
    <AbsoluteFill>
      {back ? (
        <AbsoluteFill style={{ overflow: 'hidden', backdropFilter: 'saturate(0.5) contrast(1.15) blur(3px)' }}>
          {Array.from({ length: 11 }, (_, i) => {
            const y = (random(`y${i}`) * 2100 + (f - from) * (90 + random(`v${i}`) * 170)) % 2100;
            return <div key={i} style={{ position: 'absolute', left: -60 + random(`x${i}${f}`) * 90, width: 1200, top: y - 90, height: 8 + random(`h${i}`) * 44, background: i % 3 ? 'rgba(235,240,245,0.5)' : accent, opacity: 0.75, transform: 'skewY(-1.2deg)' }} />;
          })}
          <svg viewBox="0 0 220 140" style={{ position: 'absolute', left: 400, top: 800, width: 280 }}>
            <path d="M100 10 L10 70 L100 130 Z M205 10 L115 70 L205 130 Z" fill="#FFF" opacity={Math.floor((f - from) / 3) % 2 ? 0.55 : 1} />
          </svg>
        </AbsoluteFill>
      ) : null}
      <div style={{ position: 'absolute', left: SAFE_9_16.left, width: SAFE_9_16.width, zIndex: 1, bottom: SAFE_9_16.bottom + 115, opacity: 1 - out, transformOrigin: 'left bottom', transform: `scale(${(1 + 0.05 * coverBump(f) + 0.05 * coverBump(f - teaserFrames)).toFixed(3)})` }}>
        <div style={{ ...DISPLAY, fontSize: size, lineHeight: 1.04, color: '#FFF', textShadow: '0 4px 22px rgba(0,0,0,0.85), 0 0 60px rgba(0,0,0,0.6)' }}><Unbroken text={topic} /></div>
        <div style={{ height: 10, marginTop: 20, background: accent, transformOrigin: 'left', transform: `scaleX(${line.toFixed(3)})` }} />
      </div>
    </AbsoluteFill>
  );
};

/** A note slapped on the lower corner; it peels off when the talk takes over. */
export const NoteOpen: React.FC<{ topic: string; paper?: string; ink?: string; durationInFrames: number }> = ({ topic, paper = '#FFD84D', ink = '#1B1710', durationInFrames }) => {
  const f = useCurrentFrame();
  const lift = coverBump(f);
  const peel = interpolate(f, [durationInFrames - 11, durationInFrames], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
  const sway = Math.sin(f / 9) * 0.5;
  const size = fitType(topic, 88, 48, 3, 600);
  return (
    <div style={{ position: 'absolute', left: SAFE_9_16.left + 20, bottom: SAFE_9_16.bottom + 10, width: 690, transformOrigin: '50% 0%', transform: `perspective(1400px) translateY(${(peel * 900).toFixed(1)}px) rotate(${(-3.2 + sway + peel * 24).toFixed(2)}deg) rotateX(${(peel * -38).toFixed(1)}deg) scale(${(1 + 0.07 * lift).toFixed(3)})` }}>
      <div style={{ position: 'relative', background: `linear-gradient(176deg, ${paper} 62%, rgba(0,0,0,0.10) 100%), ${paper}`, padding: '46px 40px 36px', boxShadow: `0 ${(22 + 20 * lift).toFixed(0)}px 50px rgba(0,0,0,0.42)`, borderRadius: '3px 3px 44px 3px / 3px 3px 14px 3px' }}>
        <div style={{ position: 'absolute', left: 250, top: -24, width: 190, height: 50, background: 'rgba(255,255,255,0.5)', transform: 'rotate(2deg)', boxShadow: '0 2px 6px rgba(0,0,0,0.14)' }} />
        <div style={{ ...DISPLAY, color: ink, fontSize: size, lineHeight: 1.04, letterSpacing: -1 }}><Unbroken text={topic} /></div>
      </div>
    </div>
  );
};
