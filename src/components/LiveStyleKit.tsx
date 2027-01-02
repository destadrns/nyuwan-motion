import React from 'react';
import { AbsoluteFill, Easing, OffthreadVideo, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { fitType } from './KineticMotionKit';

/**
 * Four looks that keep the speaker on screen at full size: a live sticker, comic lettering, a painted street banner and
 * tunnel vision. All words come from the clip: pass them in, nothing is built in. Times are seconds inside the Sequence.
 */
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const DISPLAY: React.CSSProperties = { fontFamily: 'NyuwanDisplay', fontWeight: 800 };
const INK = '#15131A';

/**
 * The speaker becomes a die-cut sticker and the studio is replaced by children, which move behind.
 * src is a transparent WebM from video_matte.py that starts where this Sequence starts. front covers the lower edge of the cut-out.
 */
export const LiveSticker: React.FC<{ src: string; bg: string; durationInFrames: number; edge?: number; front?: React.ReactNode; children: React.ReactNode }> = ({ src, bg, durationInFrames, edge = 11, front, children }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const stick = spring({ frame: f, fps, config: { damping: 11, stiffness: 190, mass: 0.7 } });
  const open = interpolate(f, [0, 9], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const shut = interpolate(f, [durationInFrames - 8, durationInFrames], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) });
  const show = open * (1 - shut);
  const tilt = Math.sin(f / 17) * 0.55 * show;
  const line = edge * Math.min(1.25, stick) * (1 - shut);
  // Hands, mugs and the table are where a cut-out breaks, so the real footage comes back below the chest.
  const fade = 'linear-gradient(180deg, #000 70%, transparent 76%)';
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ maskImage: fade, WebkitMaskImage: fade }}>
      <svg width={0} height={0} style={{ position: 'absolute' }}>
        <filter id="live-sticker" x="-5%" y="-5%" width="110%" height="110%" colorInterpolationFilters="sRGB">
          <feMorphology in="SourceAlpha" operator="dilate" radius={Math.max(0.01, line)} result="fat" />
          <feGaussianBlur in="fat" stdDeviation={1.6} result="soft" />
          <feComponentTransfer in="soft" result="hard"><feFuncA type="linear" slope={3} intercept={-1} /></feComponentTransfer>
          <feFlood floodColor="#FFFFFF" /><feComposite in2="hard" operator="in" result="paper" />
          <feGaussianBlur in="hard" stdDeviation={9} result="far" /><feOffset in="far" dx={9} dy={14} result="moved" />
          <feFlood floodColor="#000000" floodOpacity={0.45} /><feComposite in2="moved" operator="in" result="shade" />
          <feMerge><feMergeNode in="shade" /><feMergeNode in="paper" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </svg>
      <AbsoluteFill style={{ background: bg, overflow: 'hidden', clipPath: `inset(${((1 - open) * 100).toFixed(2)}% 0 ${(shut * 100).toFixed(2)}% 0)` }}>{children}</AbsoluteFill>
      <AbsoluteFill style={{ filter: 'url(#live-sticker)', transform: `rotate(${tilt.toFixed(3)}deg) scale(${(1 + 0.035 * Math.sin(Math.min(1, stick) * Math.PI)).toFixed(4)})`, transformOrigin: '50% 80%' }}>
        <OffthreadVideo muted transparent src={staticFile(src)} style={{ width: '100%', height: '100%' }} />
      </AbsoluteFill>
      </AbsoluteFill>
      {front ? <AbsoluteFill style={{ transform: `translateY(${((1 - show) * 700).toFixed(1)}px)` }}>{front}</AbsoluteFill> : null}
    </AbsoluteFill>
  );
};

/** A speech balloon inked over the footage. Its tail points at the speaker. shout makes the edge jagged. Keep it off the face. */
export const ComicBalloon: React.FC<{ lines: string[]; x: number; y: number; w: number; tail: [number, number]; at?: number; until?: number; shout?: boolean; fill?: string; color?: string; size?: number }> = ({
  lines, x, y, w, tail, at = 0, until = 999, shout = false, fill = '#FFFFFF', color = INK, size,
}) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (f < at * fps || f >= until * fps) return null;
  const p = spring({ frame: f - at * fps, fps, config: { damping: shout ? 9 : 12, stiffness: 260, mass: 0.6 } });
  const gone = interpolate(f, [until * fps - 5, until * fps], [1, 0], clamp);
  const fs = size ?? Math.min(...lines.map((l) => fitType(l, 96, 40, 1, w - 90, 0.58)));
  const h = lines.length * fs * 1.06 + (shout ? 130 : 84);
  const wob = Math.sin(f / 11 + x) * (shout ? 1.4 : 0.6);
  const [tx, ty] = [tail[0] - x, tail[1] - y];
  const a = Math.atan2(ty, tx);
  const base = [Math.cos(a) * w * 0.3, Math.sin(a) * h * 0.34];
  const [nx, ny] = [-Math.sin(a) * 34, Math.cos(a) * 34];
  const spikes = 26;
  const body = shout
    ? `M${Array.from({ length: spikes * 2 }, (_, i) => {
      const q = (i / (spikes * 2)) * Math.PI * 2;
      const r = i % 2 ? 1 : 1.2 + random(`${lines[0]}${i}`) * 0.2 + 0.03 * Math.sin(f / 4 + i);
      return `${(Math.cos(q) * (w / 2) * r).toFixed(1)},${(Math.sin(q) * (h / 2) * r).toFixed(1)}`;
    }).join(' L')} Z`
    : `M${-w / 2},0 C${-w / 2},${-h * 0.62} ${w / 2},${-h * 0.62} ${w / 2},0 C${w / 2},${h * 0.62} ${-w / 2},${h * 0.62} ${-w / 2},0 Z`;
  const point = `M${base[0] + nx},${base[1] + ny} Q${tx * 0.72 + nx * 0.4},${ty * 0.72 + ny * 0.4} ${tx},${ty} Q${tx * 0.66 - nx * 0.5},${ty * 0.66 - ny * 0.5} ${base[0] - nx},${base[1] - ny} Z`;
  return (
    <svg viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', overflow: 'visible', opacity: gone }}>
      <g transform={`translate(${x} ${y}) rotate(${wob.toFixed(2)}) scale(${Math.max(0.01, p).toFixed(3)})`} style={{ filter: 'drop-shadow(9px 11px 0 rgba(0,0,0,0.5))' }}>
        <path d={point} fill={fill} stroke={INK} strokeWidth={10} strokeLinejoin="round" />
        <path d={body} fill={fill} stroke={INK} strokeWidth={10} strokeLinejoin="round" />
        <path d={point} fill={fill} />
        <g transform="skewX(-7)">{lines.map((l, i) => (
          <text key={i} x={0} y={(i - (lines.length - 1) / 2) * fs * 1.06 + fs * 0.34} textAnchor="middle" fontSize={fs} fill={color} style={{ ...DISPLAY, letterSpacing: -fs * 0.02 }}>{l}</text>
        ))}</g>
      </g>
    </svg>
  );
};

/** Ink lines rushing toward a point. rx and ry keep the face and hair free. */
export const ShockLines: React.FC<{ x: number; y: number; rx?: number; ry?: number; durationInFrames: number; color?: string; count?: number }> = ({ x, y, rx = 330, ry = 420, durationInFrames, color = '#FFFFFF', count = 54 }) => {
  const f = useCurrentFrame();
  const p = interpolate(f, [0, 5], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) }) * interpolate(f, [durationInFrames - 6, durationInFrames], [1, 0], clamp);
  return (
    <svg viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: p }}>
      {Array.from({ length: count }, (_, i) => {
        const a = ((i + random(`a${i}`) * 0.7) / count) * Math.PI * 2;
        const gap = 1 + random(`g${i}`) * 0.42 + 0.07 * Math.sin(f * 0.9 + i * 2.1) + (1 - p) * 0.6;
        const thick = 0.008 + random(`t${i}`) * 0.021;
        const far = 1900;
        return <path key={i} fill={color} d={`M${x + Math.cos(a) * rx * gap},${y + Math.sin(a) * ry * gap} L${x + Math.cos(a - thick) * far},${y + Math.sin(a - thick) * far} L${x + Math.cos(a + thick) * far},${y + Math.sin(a + thick) * far} Z`} />;
      })}
    </svg>
  );
};

/** Hand-painted cloth banner like the ones on street food stalls. It drops in on two ropes and keeps swaying. top and bottom are the small bands. */
export const Spanduk: React.FC<{ title: string[]; top?: string; bottom?: string; y?: number; colors?: string[]; durationInFrames: number; art?: React.ReactNode }> = ({
  title, top, bottom, y = 850, colors = ['#D8232A', '#0E7C3A', '#1B4FC0'], durationInFrames, art,
}) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const drop = spring({ frame: f, fps, config: { damping: 9, stiffness: 95, mass: 0.9 } });
  const out = interpolate(f, [durationInFrames - 8, durationInFrames], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) });
  const size = Math.min(...title.map((w) => fitType(w, 190, 70, 1, 690, 0.62)));
  const H = 70 * (top ? 1 : 0) + title.length * size * 0.98 + 60 + 62 * (bottom ? 1 : 0);
  const from = top ? 70 : 0;
  const W = 904;
  const cloth = (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ display: 'block' }}>
      <rect width={W} height={H} fill="#FBF6E6" />
      {top ? <g><rect width={W} height={70} fill={colors[0]} /><text x={W / 2} y={52} textAnchor="middle" fontSize={fitType(top, 50, 28, 1, W - 60, 0.6)} fill="#FFE23B" style={{ ...DISPLAY, letterSpacing: 2 }}>{top}</text></g> : null}
      {bottom ? <g><rect y={H - 62} width={W} height={62} fill={colors[2] ?? colors[0]} /><text x={W / 2} y={H - 17} textAnchor="middle" fontSize={fitType(bottom, 44, 26, 1, W - 60, 0.6)} fill="#FFF" style={{ ...DISPLAY, letterSpacing: 1 }}>{bottom}</text></g> : null}
      {art}
      {title.map((word, i) => {
        const c = colors[i % colors.length];
        const at = { x: W / 2, y: from + 26 + (i + 0.83) * size * 0.98, textAnchor: 'middle' as const, fontSize: size, style: { ...DISPLAY, letterSpacing: size * 0.01 } };
        return (
          <g key={i}>
            <text {...at} transform="translate(9 10)" fill={INK} stroke={INK} strokeWidth={26} strokeLinejoin="round">{word}</text>
            <text {...at} fill="#FFE23B" stroke="#FFE23B" strokeWidth={24} strokeLinejoin="round">{word}</text>
            <text {...at} fill={c} stroke={c} strokeWidth={5}>{word}</text>
          </g>
        );
      })}
      <rect x={6} y={6} width={W - 12} height={H - 12} fill="none" stroke="rgba(80,60,20,0.35)" strokeWidth={3} strokeDasharray="16 10" />
    </svg>
  );
  const strips = 150;
  const left = (1080 - W) / 2;
  const lift = -(1 - drop) * 1150 - out * 1350;
  const wave = (i: number) => Math.sin(i * 0.0674 - f * 0.13) * 11 * Math.sin((i / strips) * Math.PI);
  return (
    <AbsoluteFill style={{ transform: `translateY(${lift.toFixed(1)}px) rotate(${(Math.sin(f / 21) * 0.5 + (1 - drop) * 5).toFixed(3)}deg)`, transformOrigin: '50% 0%' }}>
      <svg viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', overflow: 'visible' }}>
        {[left + 14, left + W - 14].map((x, i) => <path key={x} d={`M${x},${y + 16} L${i ? 1120 : -40},${y - 190}`} stroke="#E9E2CF" strokeWidth={9} strokeLinecap="round" />)}
      </svg>
      <div style={{ position: 'absolute', left, top: y, width: W, height: H, filter: 'drop-shadow(0 20px 22px rgba(0,0,0,0.5))' }}>
        {Array.from({ length: strips }, (_, i) => (
          <div key={i} style={{ position: 'absolute', left: (i * W) / strips, width: W / strips + 1, top: 0, height: H, overflow: 'hidden', transform: `translateY(${wave(i).toFixed(2)}px)` }}>
            <div style={{ position: 'absolute', left: (-i * W) / strips }}>{cloth}</div>
            <div style={{ position: 'absolute', inset: 0, background: `rgba(30,20,0,${Math.max(0, 0.13 * Math.cos(i * 0.0674 - f * 0.13)).toFixed(3)})` }} />
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

/** The picture narrows to what the speaker describes. stops give the radius in pixels at each second; blur softens what is left. */
export const TunnelVision: React.FC<{ x: number; y: number; stops: Array<[number, number]>; blur?: Array<[number, number]>; dark?: string }> = ({ x, y, stops, blur, dark = '4,4,6' }) => {
  const t = useCurrentFrame() / useVideoConfig().fps;
  const along = (pairs: Array<[number, number]>) => interpolate(t, pairs.map((p) => p[0]), pairs.map((p) => p[1]), { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const r = along(stops);
  const soft = blur ? along(blur) : 0;
  const full = Math.max(0, Math.min(1, (1500 - r) / 500));
  return (
    <AbsoluteFill>
      {soft > 0.2 ? <AbsoluteFill style={{ backdropFilter: `blur(${soft.toFixed(1)}px) brightness(${(1 - soft / 90).toFixed(3)})` }} /> : null}
      <AbsoluteFill style={{ background: `radial-gradient(circle ${(r * 1.35).toFixed(1)}px at ${x}px ${y}px, rgba(${dark},0) 0%, rgba(${dark},0) 62%, rgba(${dark},${(0.72 * full).toFixed(3)}) 78%, rgba(${dark},${(0.985 * full).toFixed(3)}) 100%)` }} />
    </AbsoluteFill>
  );
};
