import React, { createContext, useContext } from 'react';
import { AbsoluteFill, Easing, OffthreadVideo, Sequence, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { CalmCaptions, useNyuwanFonts, type SubPhrase } from './KineticABDKit';

/**
 * What every podcast batch needs before its own drawings: the footage layer with small camera moves, the
 * subtitles, and the helpers the scenes are drawn with. Import it in art.tsx instead of copying them per project.
 * Times are seconds. Nothing here contains words of its own.
 */
export const FPS = 30;
export const fAt = (s: number) => Math.round(s * FPS);
/** Clamped, eased interpolation in local seconds. */
export const tw = (t: number, a: number, b: number, from = 0, to = 1, ease: (n: number) => number = Easing.bezier(0.22, 1, 0.36, 1)) =>
  interpolate(t, [a, b], [from, to], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease });
export const useT = () => useCurrentFrame() / useVideoConfig().fps;
export const pop = (t: number, at: number, damping = 12, stiffness = 210) => (t < at ? 0 : spring({ frame: (t - at) * FPS, fps: FPS, config: { damping, stiffness, mass: 0.8 } }));
export const osc = (t: number, hz: number, ph = 0) => Math.sin(t * hz * Math.PI * 2 + ph);
export const mix = (a: number, b: number, p: number) => a + (b - a) * p;
export const N = (n: number) => Array.from({ length: n }, (_, i) => i);
export const DISPLAY = 'NyuwanDisplay';
export const INK = '#15131A';
export const ink = (w = 9) => ({ stroke: INK, strokeWidth: w, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const });
export const at2 = (x: number, y: number, s = 1, r = 0) => `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${r.toFixed(2)}) scale(${s.toFixed(4)})`;
const io = Easing.inOut(Easing.cubic);

/* ------------------------------------------------------------ footage */
/**
 * Small camera moves for a stretch of plain talk. They only ever go closer, so the face never gets smaller.
 * push: slow zoom, let go at the end. punch: jumps in on a word and holds; end it on a camera cut. focus: the room
 * goes darker around the face. shake: a short jolt. x and y point at the face in the 1080x1920 picture.
 */
export type Move = { from: number; to: number; kind: 'push' | 'punch' | 'focus' | 'shake'; x?: number; y?: number; by?: number };
export interface Range { from: number; to: number; hideSubs?: boolean; capY?: number }
const Media = createContext('');

export const Base: React.FC<{
  src: string; media: string; end: number; caps: SubPhrase[]; accent: string; ranges?: Range[]; moves?: Move[];
  /** Extra CSS on the footage, for a scene that tips, tears or drops the picture itself. */
  footage?: (t: number) => React.CSSProperties;
  children: React.ReactNode;
}> = ({ src, media, end, caps, accent, ranges = [], moves = [], footage, children }) => {
  useNyuwanFonts(src);
  const t = useT();
  const r = ranges.find((q) => t >= q.from && t < q.to);
  const m = moves.find((q) => t >= q.from && t < q.to);
  const { x = 540, y = 620 } = m ?? {};
  const by = m?.by ?? (m?.kind === 'push' ? 0.13 : m?.kind === 'punch' ? 0.2 : 0);
  const zoom = !m ? 1
    : m.kind === 'push' ? 1 + by * tw(t, m.from, m.to - 0.25, 0, 1, Easing.inOut(Easing.quad)) * (1 - tw(t, m.to - 0.25, m.to, 0, 1, io))
    : m.kind === 'punch' ? 1 + by * tw(t, m.from, m.from + 0.16) : m.kind === 'shake' ? 1.05 : 1;
  const jolt = m?.kind === 'shake' ? 22 * (1 - tw(t, m.from, m.to, 0, 1, Easing.out(Easing.quad))) : 0;
  const dim = m?.kind === 'focus' ? tw(t, m.from, m.from + 0.7, 0, 1, io) * (1 - tw(t, m.to - 0.5, m.to, 0, 1, io)) : 0;
  return (
    <Media.Provider value={media}>
      <AbsoluteFill style={{ background: '#0b0d10' }}>
        <AbsoluteFill data-footage style={{ transform: zoom !== 1 ? `translate(${(jolt * osc(t, 11)).toFixed(1)}px, ${(jolt * osc(t, 8.3, 1)).toFixed(1)}px) scale(${zoom.toFixed(4)})` : undefined, transformOrigin: `${x}px ${y}px`, ...footage?.(t) }}>
          <Sequence durationInFrames={fAt(end)}><OffthreadVideo src={staticFile(`media/${media}/${src}.mp4`)} style={{ width: '100%', height: '100%' }} /></Sequence>
        </AbsoluteFill>
        {dim > 0 ? <AbsoluteFill style={{ background: `radial-gradient(ellipse 900px 1250px at ${x}px ${y + 60}px, rgba(6,6,12,0) 28%, rgba(6,6,12,${(0.34 * dim).toFixed(3)}) 52%, rgba(6,6,12,${(0.7 * dim).toFixed(3)}) 100%)` }} /> : null}
        <AbsoluteFill style={{ isolation: 'isolate' }}>{children}</AbsoluteFill>
        {r?.hideSubs ? null : <AbsoluteFill style={{ background: 'linear-gradient(180deg, transparent 54%, rgba(5,7,10,0.55) 67%, rgba(5,7,10,0.8) 100%)' }} />}
        {r?.hideSubs ? null : <CalmCaptions phrases={caps} sec={t} accent={accent} y={r?.capY ?? 1290} />}
      </AbsoluteFill>
    </Media.Provider>
  );
};
/** Speaker cut-out from video_matte.py, laid back over whatever was drawn behind. skip drops frames from its start. */
export const Fg: React.FC<{ src: string; skip?: number }> = ({ src, skip = 0 }) => <OffthreadVideo muted transparent trimBefore={skip} src={staticFile(`media/${useContext(Media)}/${src}-fg.webm`)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />;

/* ------------------------------------------------------------ drawing */
export const Svg: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <svg viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', overflow: 'visible', ...style }}>{children}</svg>
);
/** A drawn scene that fills the frame. The audit counts its seconds as time without the speaker. */
export const Scene: React.FC<{ dur: number; from?: 'left' | 'up' | 'iris'; bg: string; children: React.ReactNode }> = ({ dur, from = 'left', bg, children }) => {
  const t = useT();
  const i = tw(t, 0, 0.24);
  const o = tw(t, dur - 0.2, dur, 0, 1, Easing.in(Easing.cubic));
  const clip = from === 'iris' ? `circle(${(i * (1 - o) * 118).toFixed(2)}% at 50% 42%)` : from === 'up' ? `inset(${((1 - i) * 100).toFixed(2)}% 0 ${(o * 100).toFixed(2)}% 0)` : `inset(0 ${((1 - i) * 100).toFixed(2)}% 0 ${(o * 100).toFixed(2)}%)`;
  return <AbsoluteFill style={{ background: bg, clipPath: clip, overflow: 'hidden' }}>{children}</AbsoluteFill>;
};
/** Drawing laid over the live footage; it fades at both ends. */
export const Over: React.FC<{ dur: number; children: React.ReactNode }> = ({ dur, children }) => { const t = useT(); return <Svg style={{ opacity: tw(t, 0, 0.14) * (1 - tw(t, dur - 0.18, dur)) }}>{children}</Svg>; };
export const Word: React.FC<{ x: number; y: number; size: number; color?: string; anchor?: 'start' | 'middle' | 'end'; o?: number; line?: number; children: React.ReactNode }> = ({ x, y, size, color = '#fff', anchor = 'middle', o = 1, line = 0, children }) => (
  <text x={x} y={y} fontSize={size} fill={color} textAnchor={anchor} opacity={o} stroke={line ? INK : undefined} strokeWidth={line || undefined} paintOrder="stroke" strokeLinejoin="round" style={{ fontFamily: DISPLAY, fontWeight: 800, letterSpacing: -size * 0.02 }}>{children}</text>
);
/** Darkens the lower half so a drawing or quote reads over a bright shirt. */
export const Shade: React.FC<{ o?: number }> = ({ o = 0.55 }) => <AbsoluteFill style={{ background: `linear-gradient(180deg, transparent 40%, rgba(5,7,10,${o}) 54%, rgba(5,7,10,${o}) 100%)` }} />;

export type Pose = { lean?: number; armL?: [number, number]; armR?: [number, number]; legL?: [number, number]; legR?: [number, number]; lift?: number };
const limb = (x: number, y: number, a: number, b: number, l: number) => {
  const p = [x + Math.sin(a) * l, y + Math.cos(a) * l]; const q = [p[0] + Math.sin(b) * l, p[1] + Math.cos(b) * l];
  return { d: `M${x},${y} L${p[0].toFixed(1)},${p[1].toFixed(1)} L${q[0].toFixed(1)},${q[1].toFixed(1)}`, q };
};
export const running = (c: number): Pose => ({
  lean: 12, lift: Math.abs(Math.sin(c)) * 13,
  legL: [Math.sin(c) * 0.95, Math.sin(c) * 0.95 - 0.5 - Math.max(0, Math.cos(c)) * 1.0], legR: [-Math.sin(c) * 0.95, -Math.sin(c) * 0.95 - 0.5 - Math.max(0, -Math.cos(c)) * 1.0],
  armL: [-Math.sin(c) * 1.0, -Math.sin(c) * 1.0 + 1.5], armR: [Math.sin(c) * 1.0, Math.sin(c) * 1.0 + 1.5],
});
/** Small inked person, origin between the feet, about 200 tall. */
export const Mini: React.FC<{ x: number; y: number; s?: number; r?: number; shirt: string; pants?: string; skin?: string; hair?: string; pose?: Pose; face?: 'awake' | 'sleep'; cap?: string; children?: React.ReactNode }> = ({ x, y, s = 1, r = 0, shirt, pants = '#2B3350', skin = '#D9A273', hair = '#1E1B22', pose = {}, face = 'awake', cap, children }) => {
  const { lean = 0, lift = 0, legL = [0.1, 0.02], legR = [-0.1, -0.02], armL = [0.25, 0.1], armR = [-0.25, -0.1] } = pose;
  const L = limb(-9, -92, legL[0], legL[1], 46); const R = limb(9, -92, legR[0], legR[1], 46);
  const a = limb(-20, -160, armL[0], armL[1], 36); const b = limb(20, -160, armR[0], armR[1], 36);
  const stroke = (d: string, c: string, w: number) => <g fill="none" strokeLinecap="round" strokeLinejoin="round"><path d={d} stroke={INK} strokeWidth={w + 9} /><path d={d} stroke={c} strokeWidth={w} /></g>;
  return <g transform={`translate(${x.toFixed(1)} ${(y - lift * s).toFixed(1)}) rotate(${r}) scale(${s})`}>
    {stroke(R.d, pants, 19)}<ellipse cx={R.q[0] + 7} cy={R.q[1] + 2} rx={17} ry={9} fill="#F5F1E6" {...ink(5)} />
    <g transform={`rotate(${lean} 0 -92)`}>{stroke(a.d, skin, 13)}</g>
    {stroke(L.d, pants, 19)}<ellipse cx={L.q[0] + 7} cy={L.q[1] + 2} rx={17} ry={9} fill="#F5F1E6" {...ink(5)} />
    <g transform={`rotate(${lean} 0 -92)`}>
      <path d="M-25,-88 L-29,-158 Q-26,-178 0,-179 Q26,-178 29,-158 L25,-88 Z" fill={shirt} {...ink(5)} />
      {stroke(b.d, skin, 13)}
      <circle cx={3} cy={-208} r={31} fill={skin} {...ink(5)} />
      <path d="M-29,-206 Q-33,-243 4,-242 Q35,-241 34,-214 Q16,-226 -4,-224 Q-14,-214 -20,-200 Z" fill={hair} {...ink(4)} />
      {cap ? <path d="M-29,-216 Q-26,-250 4,-250 Q33,-250 35,-216 Z" fill={cap} {...ink(5)} /> : null}
      {face === 'sleep' ? <path d="M9,-206 q6,6 12,0 M27,-206 q3,4 6,0" fill="none" {...ink(4)} /> : <g fill={INK}><circle cx={16} cy={-208} r={4.2} /><circle cx={28} cy={-208} r={3.8} /></g>}
      <path d="M17,-192 q7,5 12,-1" fill="none" {...ink(4)} />
      {children}
    </g>
  </g>;
};
