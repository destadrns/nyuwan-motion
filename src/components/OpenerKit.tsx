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
  /** Shrinks the whole block toward the lower left when a tall title would reach the mouth. */
  scale?: number;
}> = ({ topic, words, accent, durationInFrames, strong = [], scale = 1 }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const size = fitType(words.map((w) => w.text).join(' '), 128, 60, 3, SAFE_9_16.width, 0.52);
  const out = interpolate(f, [durationInFrames - 7, durationInFrames], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) });
  return (
    <AbsoluteFill style={{ background: `linear-gradient(180deg, transparent 44%, rgba(5,7,10,${(0.58 * (1 - out)).toFixed(3)}) 72%)` }}>
      <div style={{ position: 'absolute', left: SAFE_9_16.left, width: SAFE_9_16.width, bottom: SAFE_9_16.bottom, opacity: 1 - out, transformOrigin: 'left bottom', transform: `translateY(${(out * 60).toFixed(1)}px) scale(${scale})` }}>
        <div style={{ marginBottom: 24, textWrap: 'balance', transformOrigin: 'left bottom', transform: `scale(${(1 + 0.05 * coverBump(f)).toFixed(3)})` }}>
          <span style={{ ...DISPLAY, background: accent, color: '#0B0D10', fontSize: fitType(topic, 92, 54, 2, SAFE_9_16.width - 40, 0.52), lineHeight: 1.22, letterSpacing: -1, padding: '2px 20px', boxDecorationBreak: 'clone', WebkitBoxDecorationBreak: 'clone' }}><Unbroken text={topic} /></span>
        </div>
        <div style={{ ...DISPLAY, fontSize: size, lineHeight: 1, letterSpacing: -size * 0.02, display: 'flex', flexWrap: 'wrap', columnGap: size * 0.24, rowGap: size * 0.06 }}>
          {words.map((w, i) => {
            const at = Math.round(w.at * fps);
            const hit = spring({ frame: f - at, fps, config: { damping: 13, stiffness: 260, mass: 0.6 } });
            const tilt = (random(`${w.text}${i}`) - 0.5) * 9;
            return (
              <span key={i} style={{ display: 'inline-block', opacity: f >= at ? 1 : 0, color: strong.includes(w.text) ? accent : '#FFF', textShadow: '0 6px 26px rgba(0,0,0,0.55)', transformOrigin: i ? undefined : 'left top', transform: `scale(${(1.7 - 0.7 * hit).toFixed(3)}) rotate(${((1 - hit) * tilt).toFixed(2)}deg)` }}>{w.text}</span>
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

/** A marker rings the speaker's face and an arrow ties it to the topic. x, y, rx and ry fit the head on the opening shot. */
export const CircleOpen: React.FC<{ topic: string; accent: string; x: number; y: number; rx?: number; ry?: number; durationInFrames: number }> = ({ topic, accent, x, y, rx = 270, ry = 350, durationInFrames }) => {
  const f = useCurrentFrame();
  const out = interpolate(f, [durationInFrames - 7, durationInFrames], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) });
  const size = fitType(topic, 100, 56, 3, SAFE_9_16.width, 0.52);
  const bump = coverBump(f);
  // The line is redrawn a few times a second, like ink on moving film.
  const wob = (i: number) => (random(`${Math.floor(f / 4)}${i}`) - 0.5) * 9;
  const ring = Array.from({ length: 25 }, (_, i) => {
    const a = -2.2 + (i / 22) * Math.PI * 2;
    const r = 1 + (i / 24) * 0.07;
    return [x + Math.cos(a) * rx * r + wob(i), y + Math.sin(a) * ry * r + wob(i + 40)];
  }).map(([px, py], i, all) => {
    const [nx, ny] = all[i + 1] ?? [px, py];
    return `${i ? 'Q' : 'M'}${px.toFixed(1)},${py.toFixed(1)}${i ? ` ${((px + nx) / 2).toFixed(1)},${((py + ny) / 2).toFixed(1)}` : ''}`;
  }).join(' ');
  const [sx, sy] = [SAFE_9_16.left + 60, 1920 - SAFE_9_16.bottom - size * 2.5];
  const [ex, ey] = [x - rx * 0.86, y + ry * 0.66];
  const pen = { fill: 'none', stroke: accent, strokeWidth: 15, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  return (
    <AbsoluteFill style={{ opacity: 1 - out, background: 'linear-gradient(180deg, transparent 48%, rgba(5,7,10,0.62) 72%)' }}>
      <svg viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.45))' }}>
        <path d={ring} {...pen} transform={`translate(${x} ${y}) scale(${(1 + 0.05 * bump).toFixed(3)}) translate(${-x} ${-y})`} />
        <path d={`M${sx},${sy} Q${sx - 46 + wob(80)},${(sy + ey) / 2} ${ex - 26},${ey + 30}`} {...pen} />
        <path d={`M${ex - 84},${ey + 40} L${ex - 20},${ey + 24} L${ex - 30},${ey + 92}`} {...pen} />
      </svg>
      <div style={{ ...DISPLAY, position: 'absolute', left: SAFE_9_16.left, width: SAFE_9_16.width, bottom: SAFE_9_16.bottom, fontSize: size, lineHeight: 1.02, letterSpacing: -2, color: '#FFF', textShadow: '0 5px 24px rgba(0,0,0,0.8)' }}><Unbroken text={topic} /></div>
    </AbsoluteFill>
  );
};

/** The viewer's question on a story sticker. answer is typed in from answerAt, in seconds, in the words the speaker uses. */
export const AskOpen: React.FC<{ question: string; label: string; answer?: string; answerAt?: number; accent: string; durationInFrames: number }> = ({ question, label, answer, answerAt = 1, accent, durationInFrames }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const out = interpolate(f, [durationInFrames - 8, durationInFrames], [0, 1], { ...clamp, easing: Easing.in(Easing.back(1.6)) });
  const typed = answer ? answer.slice(0, Math.max(0, Math.round((f / fps - answerAt) * 26))) : '';
  const blink = Math.floor(f / 9) % 2 === 0;
  return (
    <div style={{ position: 'absolute', left: SAFE_9_16.left + 52, width: 800, bottom: SAFE_9_16.bottom, transformOrigin: '50% 100%', opacity: 1 - out, transform: `rotate(${(-1.6 + Math.sin(f / 19) * 0.5).toFixed(2)}deg) scale(${((1 + 0.05 * coverBump(f)) * (1 - 0.35 * out)).toFixed(3)})`, borderRadius: 42, overflow: 'hidden', boxShadow: '0 26px 60px rgba(0,0,0,0.45)' }}>
      <div style={{ ...DISPLAY, background: accent, color: '#0B0D10', padding: '20px 40px', fontSize: 40, textAlign: 'center' }}>{label}</div>
      <div style={{ background: '#FFF', padding: '30px 40px 36px', textAlign: 'center' }}>
        <div style={{ ...DISPLAY, color: '#15131A', fontSize: fitType(question, 84, 50, 3, 720, 0.54), lineHeight: 1.04, letterSpacing: -1 }}><Unbroken text={question} /></div>
        {answer ? <div style={{ marginTop: 26, background: '#ECEDF1', borderRadius: 20, padding: '16px 26px', fontFamily: 'NyuwanSans', fontWeight: 650, fontSize: fitType(answer, 50, 34, 1, 660, 0.54), color: '#15131A', textAlign: 'left', whiteSpace: 'pre' }}>{typed}<span style={{ opacity: blink ? 1 : 0, color: accent }}>|</span></div> : null}
      </div>
    </div>
  );
};

/** A strip ripped out of a newspaper page. It is torn away in two halves when the talk takes over. */
export const TornOpen: React.FC<{ topic: string; accent: string; paper?: string; durationInFrames: number }> = ({ topic, accent, paper = '#F6EFDD', durationInFrames }) => {
  const f = useCurrentFrame();
  const rip = interpolate(f, [durationInFrames - 10, durationInFrames], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) });
  const size = fitType(topic, 104, 54, 3, 680, 0.54);
  const H = 400;
  const edge = (y: number, seed: string, amp: number) => Array.from({ length: 41 }, (_, i) => `${(i * 28 - 20).toFixed(0)}px ${(y + (random(`${seed}${i}`) - 0.5) * amp).toFixed(1)}px`);
  const shape = (pad: number) => `polygon(${[...edge(26 - pad, 'a', 30), ...edge(H - 26 + pad, 'b', 34).reverse()].join(', ')})`;
  const seam = Array.from({ length: 15 }, (_, i) => `${(540 + (random(`s${i}`) - 0.5) * 66).toFixed(0)}px ${(i * (H / 14)).toFixed(0)}px`);
  const strip = (
    <>
      <div style={{ position: 'absolute', inset: 0, background: '#FFFFFF', clipPath: shape(9) }} />
      <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(180deg, rgba(0,0,0,0.05), transparent 30%, rgba(0,0,0,0.07)), ${paper}`, clipPath: shape(0), display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ ...DISPLAY, width: 680, textAlign: 'center', color: '#15131A', fontSize: size, lineHeight: 1.02, letterSpacing: -2 }}>
          <Unbroken text={topic} />
          <div style={{ height: 12, width: 240, margin: '22px auto 0', background: accent, transform: 'rotate(-1deg)' }} />
        </div>
      </div>
    </>
  );
  return (
    <div style={{ position: 'absolute', left: 0, width: 1080, height: H, bottom: SAFE_9_16.bottom - 10, transform: `rotate(-2deg) scale(${(1 + 0.05 * coverBump(f)).toFixed(3)})`, filter: 'drop-shadow(0 16px 22px rgba(0,0,0,0.5))' }}>
      <div style={{ position: 'absolute', inset: 0, clipPath: rip > 0 ? `polygon(-40px 0px, ${seam.join(', ')}, -40px ${H}px)` : undefined, transform: `translate(${(-rip * 760).toFixed(0)}px, ${(rip * 90).toFixed(0)}px) rotate(${(-rip * 16).toFixed(1)}deg)` }}>{strip}</div>
      {rip > 0 ? <div style={{ position: 'absolute', inset: 0, clipPath: `polygon(1120px 0px, ${seam.join(', ')}, 1120px ${H}px)`, transform: `translate(${(rip * 760).toFixed(0)}px, ${(rip * 130).toFixed(0)}px) rotate(${(rip * 18).toFixed(1)}deg)` }}>{strip}</div> : null}
    </div>
  );
};
