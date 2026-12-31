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
import { ASIA_MAP } from '../data/asiaMapData';

export type StyleLayerMode = 'overlay-transparent' | 'full-scene';
export type IndexLayoutVariant = 'editorial' | 'stacked-cards' | 'offset-poster';

export interface AdaptiveStyleMeta {
  id: number;
  key: string;
  label: string;
  group: 'kinetic' | 'multi-speaker' | 'data-story' | 'editorial' | 'cinematic';
  surface: 'dark' | 'light' | 'live';
  layerMode: StyleLayerMode;
  speakerMode: 'solo' | 'multi' | 'any';
  triggers: string[];
}

export const ADAPTIVE_STYLES_30: readonly AdaptiveStyleMeta[] = [
  { id: 1, key: 'liquid-glass', label: 'Liquid Glass', group: 'kinetic', surface: 'live', layerMode: 'overlay-transparent', speakerMode: 'any', triggers: ['hook', 'angka', 'finansial', 'teknologi'] },
  { id: 2, key: 'halftone-riso', label: 'Halftone Riso', group: 'kinetic', surface: 'light', layerMode: 'full-scene', speakerMode: 'any', triggers: ['opini', 'studi kasus', 'budaya'] },
  { id: 3, key: 'cinema-mono', label: 'Cinema Mono', group: 'kinetic', surface: 'dark', layerMode: 'overlay-transparent', speakerMode: 'any', triggers: ['klimaks', 'refleksi', 'verdict'] },
  { id: 4, key: 'talk-show-hud', label: 'Talk-Show HUD', group: 'multi-speaker', surface: 'live', layerMode: 'overlay-transparent', speakerMode: 'multi', triggers: ['podcast', 'intro', 'host', 'tamu'] },
  { id: 5, key: 'chat-banter', label: 'Chat Banter', group: 'multi-speaker', surface: 'live', layerMode: 'overlay-transparent', speakerMode: 'multi', triggers: ['candaan', 'balasan', 'dialog', 'debat'] },
  { id: 6, key: 'evidence-pip', label: 'Evidence + PiP', group: 'multi-speaker', surface: 'light', layerMode: 'full-scene', speakerMode: 'multi', triggers: ['bukti', 'postingan', 'kutipan', 'fakta'] },
  { id: 7, key: 'versus-scoreboard', label: 'Versus Scoreboard', group: 'multi-speaker', surface: 'live', layerMode: 'overlay-transparent', speakerMode: 'multi', triggers: ['versus', 'kubu', 'banding', 'skor'] },
  { id: 8, key: 'micro-accent', label: 'Micro Accent', group: 'multi-speaker', surface: 'live', layerMode: 'overlay-transparent', speakerMode: 'any', triggers: ['poin', 'ringkas', 'taktik'] },
  { id: 9, key: 'story-insert', label: 'Story Insert', group: 'editorial', surface: 'light', layerMode: 'full-scene', speakerMode: 'any', triggers: ['viral', 'sosmed', 'aplikasi', 'feed'] },
  { id: 10, key: 'atlas-route-map', label: 'Atlas Route Map', group: 'data-story', surface: 'light', layerMode: 'full-scene', speakerMode: 'any', triggers: ['kota', 'negara', 'rute', 'perjalanan', 'jarak'] },
  { id: 11, key: 'timeline-reel', label: 'Timeline Reel', group: 'data-story', surface: 'live', layerMode: 'overlay-transparent', speakerMode: 'any', triggers: ['tahun', 'kronologi', 'sejarah', 'fase'] },
  { id: 12, key: 'studio-spec-sheet', label: 'Studio Spec Sheet', group: 'data-story', surface: 'dark', layerMode: 'full-scene', speakerMode: 'any', triggers: ['proses', 'sistem', 'tahap', 'metrik'] },
  { id: 13, key: 'terminal-stream', label: 'Terminal Stream', group: 'data-story', surface: 'dark', layerMode: 'overlay-transparent', speakerMode: 'any', triggers: ['kode', 'ai', 'software', 'log', 'audit'] },
  { id: 14, key: 'mood-waveform', label: 'Mood Waveform', group: 'cinematic', surface: 'dark', layerMode: 'overlay-transparent', speakerMode: 'any', triggers: ['hening', 'curhat', 'emosi', 'pengakuan'] },
  { id: 15, key: 'polaroid-memory', label: 'Polaroid Memory', group: 'editorial', surface: 'light', layerMode: 'full-scene', speakerMode: 'any', triggers: ['kenangan', 'dulu', 'foto', 'nostalgia'] },
  { id: 16, key: 'market-wave', label: 'Market Wave', group: 'data-story', surface: 'dark', layerMode: 'overlay-transparent', speakerMode: 'any', triggers: ['grafik', 'saham', 'crypto', 'persen', 'pertumbuhan'] },
  { id: 17, key: 'breaking-chyron', label: 'Breaking Chyron', group: 'multi-speaker', surface: 'live', layerMode: 'overlay-transparent', speakerMode: 'multi', triggers: ['intro', 'hook', 'topik', 'berita', 'kabar', 'isu', 'trending', 'klarifikasi'] },
  { id: 18, key: 'social-thread', label: 'Social Thread', group: 'editorial', surface: 'dark', layerMode: 'overlay-transparent', speakerMode: 'any', triggers: ['komentar', 'netizen', 'thread', 'reaksi'] },
  { id: 19, key: 'match-stat', label: 'Match Stat', group: 'data-story', surface: 'dark', layerMode: 'full-scene', speakerMode: 'any', triggers: ['bola', 'statistik', 'pertandingan', 'performa'] },
  { id: 20, key: 'thermal-receipt', label: 'Thermal Receipt', group: 'data-story', surface: 'light', layerMode: 'full-scene', speakerMode: 'any', triggers: ['harga', 'biaya', 'pengeluaran', 'total', 'struk'] },
  { id: 21, key: 'magazine-cover', label: 'Magazine Cover', group: 'editorial', surface: 'live', layerMode: 'overlay-transparent', speakerMode: 'any', triggers: ['opini', 'editorial', 'sorotan', 'figur'] },
  { id: 22, key: 'quiz-poll', label: 'Quiz Poll', group: 'editorial', surface: 'dark', layerMode: 'overlay-transparent', speakerMode: 'any', triggers: ['pilihan', 'tebak', 'pertanyaan', 'poll'] },
  { id: 23, key: 'chapter-card', label: 'Chapter Card', group: 'cinematic', surface: 'dark', layerMode: 'overlay-transparent', speakerMode: 'any', triggers: ['babak', 'bagian', 'transisi', 'cerita'] },
  { id: 24, key: 'phone-call-ui', label: 'Phone Call UI', group: 'editorial', surface: 'dark', layerMode: 'overlay-transparent', speakerMode: 'any', triggers: ['telepon', 'panggilan', 'misteri', 'kabar'] },
  { id: 25, key: 'habit-heatmap', label: 'Habit Heatmap', group: 'data-story', surface: 'dark', layerMode: 'full-scene', speakerMode: 'any', triggers: ['hari', 'rutin', 'streak', 'konsisten'] },
  { id: 26, key: 'kinetic-index', label: 'Kinetic Index', group: 'editorial', surface: 'light', layerMode: 'full-scene', speakerMode: 'any', triggers: ['daftar', 'ringkasan', 'langkah', 'kunci'] },
  { id: 27, key: 'archival-press', label: 'Archival Press', group: 'editorial', surface: 'light', layerMode: 'full-scene', speakerMode: 'any', triggers: ['arsip', 'kasus', 'koran', 'lama', 'fakta'] },
  { id: 28, key: 'ticket-pass', label: 'Ticket / Pass', group: 'editorial', surface: 'dark', layerMode: 'full-scene', speakerMode: 'any', triggers: ['tiket', 'event', 'jadwal', 'bandara', 'penerbangan'] },
  { id: 29, key: 'kinetic-fork', label: 'Kinetic Fork', group: 'cinematic', surface: 'dark', layerMode: 'overlay-transparent', speakerMode: 'any', triggers: ['keputusan', 'cabang', 'pivot', 'opsi'] },
  { id: 30, key: 'depth-wash-quote', label: 'Depth Wash Quote', group: 'cinematic', surface: 'dark', layerMode: 'overlay-transparent', speakerMode: 'any', triggers: ['quote', 'penutup', 'pesan', 'hikmah'] },
] as const;

const HALFTONE_BG = 'radial-gradient(rgba(17,18,20,0.09) 1.6px, transparent 1.6px)';

/**
 * Compute CSS object-fit cover framing locked to normalized face center (cx, cy)
 * from YuNet / track.json so wide/square/PiP crops never slice off heads or eyes.
 */
export const faceCropStyle = (
  boxW: number,
  boxH: number,
  cx = 0.5,
  cy = 0.38,
  srcW = 1080,
  srcH = 1920,
  extra?: React.CSSProperties,
): React.CSSProperties => {
  const clamp = (v: number) => Math.max(0, Math.min(100, v));
  const boxRatio = boxW / Math.max(1, boxH);
  const srcRatio = srcW / Math.max(1, srcH);

  let px = 50;
  let py = 50;
  if (srcRatio < boxRatio) {
    const scaledH = srcH * (boxW / srcW);
    const overflow = scaledH - boxH;
    py = overflow > 1 ? clamp(((cy * scaledH - boxH / 2) / overflow) * 100) : 50;
    px = clamp(cx * 100);
  } else {
    const scaledW = srcW * (boxH / srcH);
    const overflow = scaledW - boxW;
    px = overflow > 1 ? clamp(((cx * scaledW - boxW / 2) / overflow) * 100) : 50;
    py = clamp(cy * 100);
  }

  return {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    objectPosition: `${px.toFixed(1)}% ${py.toFixed(1)}%`,
    transformOrigin: `${(cx * 100).toFixed(1)}% ${(cy * 100).toFixed(1)}%`,
    ...extra,
  };
};

/** Continuous handheld drift wrapper so full-scene holds stay alive like real cinema. */
const BreathLayer: React.FC<{ amp?: number; children: React.ReactNode; style?: React.CSSProperties }> = ({
  amp = 1,
  children,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const b = cameraBreath(frame, fps, 6 * amp, 5 * amp, 0.014 * amp);
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        transform: `translate3d(${b.x.toFixed(1)}px, ${b.y.toFixed(1)}px, 0) scale(${b.scale.toFixed(4)}) rotate(${(b.rot * 0.65 * amp).toFixed(2)}deg)`,
        transformOrigin: '50% 44%',
        ...style,
      }}
    >
      {children}
    </div>
  );
};

/** Subtle fade-in/out wrapper so transparent overlays never pop harshly or hide live footage. */
const OverlayFade: React.FC<{ durF: number; children: React.ReactNode }> = ({ durF, children }) => {
  const f = useCurrentFrame();
  const enter = interpolate(f, [0, 8], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const exit = interpolate(f, [Math.max(0, durF - 9), durF], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return <div style={{ position: 'absolute', inset: 0, opacity: Math.min(enter, exit), pointerEvents: 'none' }}>{children}</div>;
};

/** Floating ambient accent blob to add living organic depth behind cards. */
const AmbientBlob: React.FC<{ color: string; size: number; x: string; y: string; phase?: number }> = ({
  color,
  size,
  x,
  y,
  phase = 0,
}) => {
  const f = useCurrentFrame();
  const dx = Math.sin(f * 0.045 + phase) * 28;
  const dy = Math.cos(f * 0.038 + phase) * 22;
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width: size,
        height: size,
        borderRadius: '50%',
        background: `radial-gradient(circle, ${color} 0%, transparent 72%)`,
        transform: `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`,
        pointerEvents: 'none',
      }}
    />
  );
};

export const TalkShowHud: React.FC<{ name: string; role: string; accent?: string }> = ({
  name,
  role,
  accent = '#27C492',
}) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame: f, fps, config: SPRING_PRESETS.snappy });
  return (
    <div
      style={{
        position: 'absolute',
        left: SAFE_9_16.left,
        top: SAFE_9_16.top,
        display: 'flex',
        alignItems: 'center',
        gap: 18,
        borderLeft: `6px solid ${accent}`,
        paddingLeft: 20,
        transform: `translateX(${((1 - p) * -42).toFixed(1)}px)`,
        opacity: p,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 5, height: 34 }}>
        {[0, 1, 2, 3].map((i) => (
          <div key={i} style={{ width: 6, height: 10 + Math.abs(Math.sin((f + i * 7) * 0.34)) * 24, borderRadius: 4, background: accent }} />
        ))}
      </div>
      <div>
        <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 38, color: '#FFF', lineHeight: 1.0, textShadow: '0 4px 18px rgba(0,0,0,0.85)' }}>{name}</div>
        <div style={{ fontFamily: 'NyuwanMono', fontSize: 19, color: accent, letterSpacing: 2.5, marginTop: 4, textShadow: '0 2px 12px rgba(0,0,0,0.9)' }}>{role.toUpperCase()}</div>
      </div>
    </div>
  );
};

export const VersusScoreboard: React.FC<{
  leftLabel: string;
  rightLabel: string;
  leftScore: number;
  rightScore: number;
  centerTag?: string;
  leftColor?: string;
  rightColor?: string;
}> = ({ leftLabel, rightLabel, leftScore, rightScore, centerTag = 'DEBAT', leftColor = '#E63B2E', rightColor = '#27C492' }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame: f, fps, config: SPRING_PRESETS.punchy });
  const total = Math.max(1, leftScore + rightScore);
  const ratio = leftScore / total;
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 420, background: 'linear-gradient(180deg, rgba(6,8,12,0.82) 0%, rgba(6,8,12,0.42) 60%, transparent 100%)', pointerEvents: 'none' }}>
      <div style={{ position: 'absolute', left: SAFE_9_16.left, right: SAFE_9_16.right, top: SAFE_9_16.top, transform: `translateY(${((1 - p) * -36).toFixed(1)}px)` }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
          <div>
            <div style={{ fontFamily: 'NyuwanMono', fontSize: 20, letterSpacing: 2, color: leftColor, textShadow: '0 2px 12px rgba(0,0,0,0.9)' }}>{leftLabel.toUpperCase()}</div>
            <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 84, color: '#FFF', lineHeight: 0.88, letterSpacing: -3, textShadow: '0 6px 26px rgba(0,0,0,0.75)' }}>{String(leftScore).padStart(2, '0')}</div>
          </div>
          <div style={{ fontFamily: 'NyuwanSerif', fontStyle: 'italic', fontSize: 42, color: '#FFF', paddingBottom: 14, transform: `rotate(${pendulumDeg(f / fps, 6, 8, 3).toFixed(2)}deg)`, textShadow: '0 4px 18px rgba(0,0,0,0.85)' }}>
            {centerTag.toLowerCase()}
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontFamily: 'NyuwanMono', fontSize: 20, letterSpacing: 2, color: rightColor, textShadow: '0 2px 12px rgba(0,0,0,0.9)' }}>{rightLabel.toUpperCase()}</div>
            <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 84, color: '#FFF', lineHeight: 0.88, letterSpacing: -3, textShadow: '0 6px 26px rgba(0,0,0,0.75)' }}>{String(rightScore).padStart(2, '0')}</div>
          </div>
        </div>
        <div style={{ marginTop: 18, height: 10, borderRadius: 99, background: rightColor, overflow: 'hidden', transform: 'skewX(-18deg)', boxShadow: '0 6px 18px rgba(0,0,0,0.48)' }}>
          <div style={{ width: `${(ratio * 100 * p).toFixed(1)}%`, height: '100%', background: leftColor }} />
        </div>
      </div>
    </div>
  );
};

export const MicroAccent: React.FC<{ index: string; kicker: string; headline: string; accent?: string }> = ({
  index,
  kicker,
  headline,
  accent = '#F0B429',
}) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const line = interpolate(f, [2, 24], [0, 290], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  return (
    <div style={{ position: 'absolute', left: SAFE_9_16.left, top: SAFE_9_16.top, maxWidth: 480, transform: `translateY(${Math.sin(f * 0.06) * 4}px)` }}>
      <div style={{ fontFamily: 'NyuwanMono', fontSize: 22, letterSpacing: 3, color: accent }}>
        {index} <span style={{ color: '#FFF' }}>{kicker}</span>
      </div>
      <MaskedWords words={[headline]} frame={f} fps={fps} startFrame={4} fontSize={74} color="#FFF" letterSpacing={-2} textShadow="0 6px 24px rgba(0,0,0,0.48)" />
      <svg width={320} height={18} style={{ marginTop: 8, overflow: 'visible' }}>
        <path d={`M0,10 Q${(line * 0.5).toFixed(1)},2 ${line.toFixed(1)},9`} fill="none" stroke={accent} strokeWidth={7} strokeLinecap="round" />
      </svg>
    </div>
  );
};

export const ChatBanter: React.FC<{
  leftSpeaker: string;
  leftText: string;
  rightSpeaker: string;
  rightText: string;
  accent?: string;
  bottom?: number;
}> = ({ leftSpeaker, leftText, rightSpeaker, rightText, accent = '#F0B429', bottom = SAFE_9_16.overlayBottom }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const bob = Math.sin(f * 0.07) * 5;
  return (
    <div style={{ position: 'absolute', left: SAFE_9_16.left, right: SAFE_9_16.right, bottom, display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ alignSelf: 'flex-start', maxWidth: 680 }}>
        <Card3D id="chat-l" frame={f} fps={fps} delay={0} fromY={46} restRotateY={3} restRotateX={1}>
          <div style={{ background: 'rgba(12,14,18,0.84)', backdropFilter: 'blur(20px)', border: '1.5px solid rgba(255,255,255,0.24)', borderRadius: '26px 26px 26px 8px', padding: '20px 26px', transform: `rotate(-0.7deg) translateY(${bob.toFixed(1)}px)`, boxShadow: '0 22px 48px rgba(0,0,0,0.42)' }}>
            <div style={{ fontFamily: 'NyuwanMono', fontSize: 18, color: accent, marginBottom: 6 }}>{leftSpeaker.toUpperCase()}</div>
            <div style={{ fontFamily: 'NyuwanSans', fontWeight: 600, fontSize: 36, color: '#FFF', lineHeight: 1.22, textWrap: 'balance' }}>{leftText}</div>
          </div>
        </Card3D>
      </div>
      <div style={{ alignSelf: 'flex-end', maxWidth: 680, paddingRight: 6 }}>
        <Card3D id="chat-r" frame={f} fps={fps} delay={16} fromY={46} restRotateY={-3} restRotateX={1}>
          <div style={{ background: accent, borderRadius: '26px 26px 8px 26px', padding: '20px 26px', transform: `rotate(0.7deg) translateY(${(-bob).toFixed(1)}px)`, boxShadow: '0 24px 52px rgba(0,0,0,0.36)', position: 'relative', overflow: 'hidden' }}>
            <div style={{ fontFamily: 'NyuwanMono', fontSize: 18, color: '#111214', marginBottom: 6 }}>{rightSpeaker.toUpperCase()}</div>
            <div style={{ fontFamily: 'NyuwanSans', fontWeight: 700, fontSize: 36, color: '#111214', lineHeight: 1.22, textWrap: 'balance' }}>{rightText}</div>
            <LightSweep frame={f} startFrame={22} durationFrames={18} opacity={0.28} />
          </div>
        </Card3D>
      </div>
    </div>
  );
};

/** Style 30 — Transparent duotone light-leak quote overlay directly over live speaker. */
export const DepthWashQuote: React.FC<{
  top: string;
  accentWord: string;
  bottom?: string;
  accent?: string;
  secondary?: string;
  ghostTag?: string;
  durF?: number;
  bottomOffset?: number;
}> = ({ top, accentWord, bottom, accent = '#27C492', secondary = '#E85A34', ghostTag, durF = 110, bottomOffset = SAFE_9_16.overlayBottom }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const line = interpolate(f, [10, 36], [0, 340], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  const drift = Math.sin(f * 0.05) * 20;
  return (
    <OverlayFade durF={durF}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: `radial-gradient(ellipse at ${18 + drift * 0.25}% 24%, ${secondary}44, transparent 52%), radial-gradient(ellipse at 86% 74%, ${accent}42, transparent 54%), linear-gradient(180deg, rgba(10,12,12,0.12) 0%, rgba(10,12,12,0.28) 46%, rgba(10,12,12,0.86) 84%, rgba(8,10,10,0.94) 100%)`,
        }}
      />
      {ghostTag ? (
        <div style={{ position: 'absolute', right: 64, top: 245 + drift * 0.5, fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 185, lineHeight: 0.85, color: 'rgba(255,248,238,0.14)', letterSpacing: -8, transform: `rotate(${(drift * 0.08).toFixed(2)}deg)` }}>
          {ghostTag}
        </div>
      ) : null}
      <div style={{ position: 'absolute', left: SAFE_9_16.left, right: SAFE_9_16.right, bottom: bottomOffset, transform: `translateY(${(Math.sin(f * 0.055) * 4).toFixed(1)}px)` }}>
        <MaskedWords words={top.split(' ')} frame={f} fps={fps} startFrame={2} fontSize={82} fontFamily="NyuwanSerif" color="#FAF6EE" letterSpacing={-1} textShadow="0 4px 24px rgba(0,0,0,0.65)" />
        <MaskedWords words={[accentWord]} frame={f} fps={fps} startFrame={11} fontSize={90} color={accent} letterSpacing={-3} textShadow="0 6px 28px rgba(0,0,0,0.65)" />
        {bottom ? <div style={{ fontFamily: 'NyuwanMono', fontSize: 24, letterSpacing: 3, color: '#EAE5DA', marginTop: 18 }}>{bottom}</div> : null}
        <svg width={360} height={20} style={{ marginTop: 12, overflow: 'visible' }}>
          <path d={`M0,10 Q${(line * 0.5).toFixed(1)},2 ${line.toFixed(1)},9`} fill="none" stroke={secondary} strokeWidth={8} strokeLinecap="round" />
        </svg>
      </div>
    </OverlayFade>
  );
};

/** Style 14 — Translucent reactive audio-waveform quote overlay over live speaker. */
export const MoodWaveform: React.FC<{ quote: string; speaker?: string; accent?: string; durF?: number; bottom?: number }> = ({
  quote,
  speaker = 'PENGAKUAN',
  accent = '#D47A53',
  durF = 120,
  bottom = SAFE_9_16.overlayBottom,
}) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame: f, fps, config: SPRING_PRESETS.smooth });
  return (
    <OverlayFade durF={durF}>
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(10,16,14,0.18) 0%, rgba(10,16,14,0.52) 54%, rgba(8,12,10,0.92) 100%)' }} />
      <div style={{ position: 'absolute', left: SAFE_9_16.left, right: SAFE_9_16.right, bottom }}>
        <div style={{ fontFamily: 'NyuwanMono', fontSize: 20, letterSpacing: 3, color: accent, marginBottom: 14 }}>{speaker.toUpperCase()}</div>
        <div style={{ fontFamily: 'NyuwanSerif', fontStyle: 'italic', fontSize: 56, lineHeight: 1.16, color: '#F6F2EA', maxWidth: 900, textWrap: 'balance', opacity: p, transform: `translateY(${((1 - p) * 24).toFixed(1)}px)`, textShadow: '0 4px 20px rgba(0,0,0,0.72)' }}>
          “{quote}”
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 9, height: 84, marginTop: 32 }}>
          {Array.from({ length: 24 }).map((_, i) => (
            <div key={i} style={{ flex: 1, borderRadius: 99, background: i % 3 === 0 ? accent : 'rgba(246,242,234,0.74)', height: 14 + Math.abs(Math.sin(f * 0.25 + i * 0.65)) * 68 }} />
          ))}
        </div>
      </div>
    </OverlayFade>
  );
};

/** Style 22 — Tactile tilted frosted poll overlay over live speaker with animated vote fill. */
export const QuizPoll: React.FC<{
  kicker?: string;
  question: string;
  options: Array<[string, string, boolean]>;
  accent?: string;
  durF?: number;
  bottom?: number;
}> = ({ kicker = 'TANPA SCRIPT', question, options, accent = '#F0C429', durF = 160, bottom = SAFE_9_16.overlayBottom }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const picked = f > Math.round(durF * 0.42);
  const pickProg = interpolate(f, [Math.round(durF * 0.42), Math.round(durF * 0.66)], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  return (
    <OverlayFade durF={durF}>
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(12,14,18,0.14) 0%, rgba(12,14,18,0.44) 48%, rgba(12,14,18,0.92) 86%)' }} />
      <div style={{ position: 'absolute', left: SAFE_9_16.left, right: SAFE_9_16.right, bottom }}>
        <div style={{ display: 'inline-block', background: accent, color: '#111214', fontFamily: 'NyuwanMono', fontSize: 19, letterSpacing: 2.5, padding: '6px 16px', borderRadius: 99, marginBottom: 14, transform: 'rotate(-1.8deg)' }}>
          {kicker.toUpperCase()}
        </div>
        <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 60, color: '#FFF', lineHeight: 1.05, marginBottom: 26, textShadow: '0 4px 20px rgba(0,0,0,0.62)' }}>
          {question}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
          {options.map(([k, txt, win], i) => {
            const fillPct = picked ? (win ? 82 * pickProg : 18 * pickProg) : 0;
            const enter = spring({ frame: Math.max(0, f - i * 7), fps, config: SPRING_PRESETS.snappy });
            return (
              <div key={k} style={{ opacity: enter, transform: `translateX(${((1 - enter) * -36).toFixed(1)}px)` }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
                    <span style={{ width: 52, height: 52, borderRadius: 99, background: picked && win ? accent : 'rgba(255,255,255,0.16)', color: picked && win ? '#111214' : '#FFF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'NyuwanMono', fontSize: 26, fontWeight: 700, border: `2px solid ${picked && win ? accent : 'rgba(255,255,255,0.4)'}` }}>
                      {k}
                    </span>
                    <span style={{ fontFamily: 'NyuwanDisplay', fontWeight: 700, fontSize: 40, color: '#FFF', textShadow: '0 4px 16px rgba(0,0,0,0.8)' }}>
                      {txt}
                    </span>
                  </div>
                  <span style={{ fontFamily: 'NyuwanMono', fontSize: 32, fontWeight: 700, color: win && picked ? accent : 'rgba(255,255,255,0.85)', textShadow: '0 2px 14px rgba(0,0,0,0.8)' }}>
                    {picked ? `${Math.round(fillPct)}%` : ''}
                  </span>
                </div>
                <div style={{ height: 10, borderRadius: 99, background: 'rgba(255,255,255,0.2)', overflow: 'hidden' }}>
                  <div style={{ width: `${fillPct}%`, height: '100%', background: win ? accent : 'rgba(255,255,255,0.62)', borderRadius: 99 }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </OverlayFade>
  );
};

/** Style 29 — Organic branching decision fork floating over live speaker. */
export const KineticFork: React.FC<{
  yesLabel: string;
  noLabel: string;
  middle: string;
  accent?: string;
  durF?: number;
}> = ({ yesLabel, noLabel, middle, accent = '#27C492', durF = 115 }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const draw = interpolate(f, [4, 34], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  const pulse = 0.5 + 0.5 * Math.sin(f * 0.28);
  const tagRot = pendulumDeg(f / fps, 5, 7, 2.2);
  return (
    <OverlayFade durF={durF}>
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(156deg, rgba(10,16,14,0.62) 0%, rgba(10,14,12,0.42) 48%, rgba(8,10,10,0.82) 100%)' }} />
      <svg viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
        <path d="M520,1520 C520,1340 510,1240 510,1115" fill="none" stroke="rgba(255,255,255,0.34)" strokeWidth="8" strokeLinecap="round" />
        <path d="M510,1115 C510,890 210,770 210,415" fill="none" stroke={accent} strokeWidth="15" strokeLinecap="round" strokeDasharray="820" strokeDashoffset={820 * (1 - draw)} />
        <path d="M510,1115 C510,1040 820,1020 820,1205" fill="none" stroke="rgba(244,241,234,0.48)" strokeWidth="6" strokeDasharray="16 14" />
        <circle cx="210" cy="415" r={18 + pulse * 14} fill={`${accent}40`} opacity={draw} />
        <circle cx="210" cy="415" r="18" fill={accent} opacity={draw} />
        <circle cx="510" cy="1115" r="15" fill="#FFF" />
      </svg>
      <div style={{ position: 'absolute', left: 90, top: 250, width: 240, textAlign: 'center', fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 108, lineHeight: 0.9, letterSpacing: -4, color: accent, transform: 'rotate(-1.2deg)', textShadow: '0 8px 28px rgba(0,0,0,0.55)' }}>
        {yesLabel}
      </div>
      <div style={{ position: 'absolute', left: 380, width: 260, top: 1072, textAlign: 'center', transform: `rotate(${tagRot.toFixed(2)}deg)` }}>
        <span style={{ fontFamily: 'NyuwanSerif', fontStyle: 'italic', fontSize: 60, color: '#FFF', background: 'rgba(11,16,14,0.92)', padding: '6px 32px', borderRadius: 99, border: '1.5px solid rgba(255,255,255,0.22)', boxShadow: '0 16px 38px rgba(0,0,0,0.45)' }}>
          {middle}
        </span>
      </div>
      <div style={{ position: 'absolute', left: 685, width: 270, top: 1235, textAlign: 'center', fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 64, color: 'rgba(255,255,255,0.78)', textDecoration: 'line-through', textDecorationColor: '#E63B2E', transform: 'rotate(1.4deg)' }}>
        {noLabel}
      </div>
    </OverlayFade>
  );
};

/**
 * Style 26 — Kinetic Index with 3 DISTINCT structural silhouettes (`editorial`,
 * `stacked-cards`, `offset-poster`) + living cameraBreath + parallax ghost + custom SVG slot.
 * Never stamp the same PPT skeleton across multiple clips in a batch!
 */
export const KineticIndex: React.FC<{
  kicker: string;
  items: Array<[string, string, string?]>;
  variant?: IndexLayoutVariant;
  bg?: string;
  ink?: string;
  accent?: string;
  ghostNumber?: string;
  footerLeft?: string;
  footerRight?: string;
  illustration?: React.ReactNode;
}> = ({
  kicker,
  items,
  variant = 'editorial',
  bg = '#F4F1EA',
  ink = '#111214',
  accent = '#E85A34',
  ghostNumber,
  illustration,
}) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const bgShift = Math.sin(f * 0.04) * 20;

  return (
    <div style={{ position: 'absolute', inset: 0, background: variant === 'offset-poster' ? '#121318' : bg, backgroundImage: variant === 'offset-poster' ? 'radial-gradient(rgba(255,255,255,0.06) 1.5px, transparent 1.5px)' : HALFTONE_BG, backgroundSize: '20px 20px', overflow: 'hidden' }}>
      {variant === 'editorial' ? <SceneTexture kind="photocopy-boil" frame={f} accent={accent} /> : null}
      {variant === 'editorial' ? <BoilFilter id="idx-ed-boil" frame={f} targetFps={10} scale={3} /> : null}
      <AmbientBlob color={`${accent}2E`} size={580} x={variant === 'stacked-cards' ? '-120px' : '540px'} y={variant === 'editorial' ? '920px' : '180px'} phase={0.7} />
      <AmbientBlob color={variant === 'offset-poster' ? '#A3E63524' : `${ink}12`} size={460} x={variant === 'offset-poster' ? '-80px' : '40px'} y={variant === 'stacked-cards' ? '1040px' : '820px'} phase={2.1} />

      {ghostNumber ? (
        <div
          style={{
            position: 'absolute',
            left: variant === 'offset-poster' ? undefined : 38,
            right: variant === 'offset-poster' ? 28 : undefined,
            bottom: variant === 'stacked-cards' ? 375 : 420,
            fontFamily: 'NyuwanDisplay',
            fontWeight: 800,
            fontSize: variant === 'offset-poster' ? 380 : 340,
            lineHeight: 0.78,
            color: variant === 'offset-poster' ? 'rgba(255,255,255,0.07)' : `${ink}0D`,
            letterSpacing: -14,
            transform: `translateX(${bgShift.toFixed(1)}px) rotate(${variant === 'stacked-cards' ? '-6deg' : '0deg'})`,
          }}
        >
          {ghostNumber}
        </div>
      ) : null}

      <BreathLayer amp={0.75}>
        {variant === 'stacked-cards' ? (
          <div style={{ padding: `${SAFE_9_16.top}px ${SAFE_9_16.right}px 0 ${SAFE_9_16.left}px`, display: 'flex', flexDirection: 'column', minHeight: 1380 }}>
            <div style={{ alignSelf: 'flex-start', display: 'inline-block', background: accent, color: '#FFF', fontFamily: 'NyuwanMono', fontSize: 20, letterSpacing: 2.5, padding: '8px 20px', borderRadius: 99, transform: 'rotate(-1deg)', marginBottom: 34 }}>
              {kicker.toUpperCase()}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 30 }}>
              {items.map(([num, label, sub], i) => {
                const rot = i % 2 === 0 ? -0.9 : 0.9;
                const ml = i % 2 === 0 ? 0 : 18;
                const mr = i % 2 === 0 ? 18 : 0;
                return (
                  <Card3D id={`idx-sc-${num}`} key={num} frame={f} fps={fps} delay={i * 7} fromY={42} restRotateY={i % 2 === 0 ? 2 : -2}>
                    <div
                      style={{
                        marginLeft: ml,
                        marginRight: mr,
                        background: i === 1 ? accent : '#FFFDF8',
                        color: i === 1 ? '#FFF' : ink,
                        border: `4px solid ${ink}`,
                        borderRadius: 26,
                        padding: '32px 30px',
                        transform: `rotate(${rot}deg)`,
                        boxShadow: `8px 8px 0 ${ink}`,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 22,
                        position: 'relative',
                        overflow: 'hidden',
                      }}
                    >
                      <span style={{ fontFamily: 'NyuwanMono', fontSize: 36, fontWeight: 700, opacity: 0.78, flexShrink: 0 }}>{num}</span>
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: label.length > 16 ? 46 : 52, lineHeight: 1.02, letterSpacing: -1.4, textWrap: 'balance' }}>{label}</div>
                        {sub ? <div style={{ fontFamily: 'NyuwanSans', fontSize: 27, opacity: 0.88, marginTop: 8, lineHeight: 1.2 }}>{sub}</div> : null}
                      </div>
                      <LightSweep frame={f} startFrame={12 + i * 6} durationFrames={16} opacity={0.2} />
                    </div>
                  </Card3D>
                );
              })}
            </div>
            <div style={{ marginTop: 68, marginRight: 10, transform: 'rotate(-0.6deg)' }}>
              {illustration ?? (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: ink, color: '#FFFDF8', borderRadius: 26, padding: '28px 34px', boxShadow: `10px 10px 0 ${accent}` }}>
                  <div>
                    <div style={{ fontFamily: 'NyuwanMono', fontSize: 19, color: accent, letterSpacing: 2 }}>INTISARI</div>
                    <div style={{ fontFamily: 'NyuwanSerif', fontStyle: 'italic', fontSize: 42, lineHeight: 1.08, marginTop: 4 }}>{items.length} langkah saling mengunci</div>
                  </div>
                  <div style={{ display: 'flex', gap: 10 }}>
                    {items.map(([n], k) => (
                      <span key={n} style={{ width: 46, height: 46, borderRadius: 99, background: k === items.length - 1 ? accent : 'rgba(255,255,255,0.16)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'NyuwanMono', fontSize: 20, fontWeight: 700 }}>{n}</span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : variant === 'offset-poster' ? (
          <div style={{ padding: `${SAFE_9_16.top}px ${SAFE_9_16.right}px 0 ${SAFE_9_16.left}px` }}>
            <div style={{ fontFamily: 'NyuwanMono', fontSize: 22, letterSpacing: 4, color: accent, marginBottom: 32 }}>{kicker.toUpperCase()}</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 54, marginBottom: 70 }}>
              {items.map(([num, label, sub], i) => {
                const p = spring({ frame: Math.max(0, f - i * 8), fps, config: SPRING_PRESETS.punchy });
                return (
                  <div key={num} style={{ display: 'flex', alignItems: 'flex-start', gap: 22, paddingLeft: Math.min(i * 26, 52), transform: `translateX(${((1 - p) * -60).toFixed(1)}px)`, opacity: p }}>
                    <span style={{ fontFamily: 'NyuwanMono', fontSize: 26, color: '#121318', background: i === 0 ? accent : '#F3F3EE', borderRadius: 14, padding: '10px 16px', fontWeight: 700, flexShrink: 0 }}>{num}</span>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: label.length > 15 ? 58 : 66, color: '#F7F7F2', letterSpacing: -2.2, lineHeight: 0.96, textWrap: 'balance' }}>{label}</div>
                      {sub ? <div style={{ fontFamily: 'NyuwanSerif', fontStyle: 'italic', fontSize: 34, color: 'rgba(247,247,242,0.78)', marginTop: 8 }}>{sub}</div> : null}
                    </div>
                  </div>
                );
              })}
            </div>
            <div style={{ marginTop: 18 }}>
              {illustration ?? (
                <div style={{ borderTop: '2px solid rgba(255,255,255,0.18)', paddingTop: 34 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 20 }}>
                    <span style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 48, color: accent, letterSpacing: -1.5 }}>{items.length} POIN · SIAP JALAN</span>
                    <span style={{ fontFamily: 'NyuwanMono', fontSize: 24, color: 'rgba(255,255,255,0.68)' }}>100%</span>
                  </div>
                  <div style={{ height: 18, borderRadius: 99, background: 'rgba(255,255,255,0.1)', overflow: 'hidden' }}>
                    <div style={{ width: `${Math.min(100, Math.round(interpolate(f, [6, 38], [15, 100], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })))}%`, height: '100%', background: `linear-gradient(90deg, ${accent}, #A3E635)`, borderRadius: 99 }} />
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div style={{ padding: `${SAFE_9_16.top}px ${SAFE_9_16.right}px 0 ${SAFE_9_16.left}px` }}>
            <div style={{ fontFamily: 'NyuwanMono', fontSize: 24, letterSpacing: 3, color: accent, marginBottom: 38 }}>{kicker.toUpperCase()}</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 46 }}>
              {items.map(([num, label, sub], i) => {
                const p = spring({ frame: Math.max(0, f - i * 8), fps, config: SPRING_PRESETS.snappy });
                return (
                  <div
                    key={num}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 28,
                      padding: '26px 0 28px',
                      borderLeft: `9px solid ${i === 0 ? accent : ink}`,
                      paddingLeft: 28,
                      transform: `translateX(${((1 - p) * 58).toFixed(1)}px) rotate(${(i % 2 === 0 ? -0.6 : 0.5).toFixed(1)}deg)`,
                      opacity: p,
                    }}
                  >
                    <span style={{ fontFamily: 'NyuwanSerif', fontStyle: 'italic', fontSize: 82, color: accent, minWidth: 86 }}>{num}</span>
                    <div>
                      <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 64, color: ink, letterSpacing: -2.2, lineHeight: 1.0 }}>{label}</div>
                      {sub ? <div style={{ fontFamily: 'NyuwanSans', fontSize: 30, color: `${ink}A8`, marginTop: 8 }}>{sub}</div> : null}
                    </div>
                  </div>
                );
              })}
            </div>
            <div style={{ marginTop: 84, transform: 'rotate(-0.8deg)' }}>
              {illustration ?? (
                <div style={{ borderTop: `3px solid ${ink}`, paddingTop: 30 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    {items.map(([n], k) => (
                      <React.Fragment key={n}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <span style={{ width: 20, height: 20, borderRadius: 99, background: k === 0 ? accent : ink }} />
                          <span style={{ fontFamily: 'NyuwanMono', fontSize: 24, color: ink, fontWeight: 700 }}>TAHAP {n}</span>
                        </div>
                        {k < items.length - 1 ? <div style={{ flex: 1, height: 3, background: `${ink}38`, margin: '0 16px' }} /> : null}
                      </React.Fragment>
                    ))}
                  </div>
                  <svg viewBox="0 0 880 78" style={{ width: '100%', height: 78, marginTop: 22, filter: 'url(#idx-ed-boil)' }}>
                    <path d="M0,60 Q220,10 440,42 T880,18" fill="none" stroke={accent} strokeWidth="9" strokeLinecap="round" strokeDasharray="960" strokeDashoffset={960 * (1 - interpolate(f, [8, 40], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) }))} />
                  </svg>
                </div>
              )}
            </div>
          </div>
        )}
      </BreathLayer>
    </div>
  );
};

/** Style 12 — Living hardware telemetry dashboard with breathing depth, tilted cards, and live scope. */
export const StudioSpecSheet: React.FC<{
  kicker?: string;
  title: string;
  rows: Array<[string, number, string, string?]>;
  accent?: string;
  bg?: string;
  footerLeft?: string;
  footerRight?: string;
  illustration?: React.ReactNode;
}> = ({
  kicker = 'DATA LAPANGAN',
  title,
  rows,
  accent = '#27C492',
  bg = '#0B1612',
  illustration,
}) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <div style={{ position: 'absolute', inset: 0, background: bg, overflow: 'hidden' }}>
      <SceneTexture kind="blueprint" frame={f} accent={accent} />
      <AmbientBlob color={`${accent}30`} size={560} x="520px" y="180px" />
      <BreathLayer amp={0.7}>
        <div style={{ padding: `${SAFE_9_16.top}px ${SAFE_9_16.right}px 0 ${SAFE_9_16.left}px` }}>
          <div style={{ fontFamily: 'NyuwanMono', fontSize: 22, letterSpacing: 3, color: accent, marginBottom: 14 }}>{kicker.toUpperCase()}</div>
          <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 88, color: '#FFF', lineHeight: 0.94, marginBottom: 42, letterSpacing: -3 }}>{title}</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 26 }}>
            {rows.map(([label, pct, col, note], idx) => {
              const fill = interpolate(f, [6 + idx * 8, 34 + idx * 8], [0, pct], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
              return (
                <Card3D id={`spec-${idx}`} key={label} frame={f} fps={fps} delay={idx * 6} fromY={34} restRotateY={idx % 2 === 0 ? 3 : -3}>
                  <div style={{ background: 'rgba(255,255,255,0.07)', backdropFilter: 'blur(12px)', border: '1px solid rgba(255,255,255,0.16)', borderRadius: 26, padding: '26px 32px', transform: `rotate(${(idx % 2 === 0 ? -0.7 : 0.7).toFixed(1)}deg)`, boxShadow: '0 18px 42px rgba(0,0,0,0.34)', position: 'relative', overflow: 'hidden' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 16 }}>
                      <div>
                        <span style={{ fontFamily: 'NyuwanSans', fontWeight: 600, fontSize: 34, color: '#F5F2EB' }}>{label}</span>
                        {note ? <span style={{ fontFamily: 'NyuwanMono', fontSize: 21, color: 'rgba(255,255,255,0.74)', marginLeft: 14 }}>{note}</span> : null}
                      </div>
                      <span style={{ fontFamily: 'NyuwanMono', fontSize: 32, color: col }}>{Math.round(fill)}%</span>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(12, 1fr)', gap: 8 }}>
                      {Array.from({ length: 12 }).map((_, k) => (
                        <div key={k} style={{ height: 28, borderRadius: 6, background: k < Math.round((fill / 100) * 12) ? col : 'rgba(255,255,255,0.09)', transform: k === Math.round((fill / 100) * 12) - 1 ? 'scaleY(1.18)' : undefined }} />
                      ))}
                    </div>
                    <LightSweep frame={f} startFrame={16 + idx * 8} durationFrames={18} opacity={0.18} />
                  </div>
                </Card3D>
              );
            })}
          </div>
          <div style={{ marginTop: 42, background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.14)', borderRadius: 24, padding: '22px 26px', transform: 'rotate(-0.6deg)' }}>
            {illustration ?? (
              <svg viewBox="0 0 600 100" style={{ width: '100%', height: 100 }}>
                <polyline
                  fill="none"
                  stroke={accent}
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={Array.from({ length: 30 }).map((_, i) => {
                    const x = (i / 29) * 600;
                    const y = 50 + Math.sin(i * 0.6 + f * 0.25) * (18 + (i % 4) * 6);
                    return `${x.toFixed(1)},${y.toFixed(1)}`;
                  }).join(' ')}
                />
              </svg>
            )}
          </div>
        </div>
      </BreathLayer>
    </div>
  );
};

export const AtlasRouteMap: React.FC<{
  fromCode: string;
  fromCity: string;
  toCode: string;
  toCity: string;
  distanceKm: number;
  accent?: string;
}> = ({ fromCode, fromCity, toCode, toCity, distanceKm, accent = '#C8282B' }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const draw = interpolate(f, [6, 36], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic) });
  const p = spring({ frame: f, fps, config: SPRING_PRESETS.snappy });
  const [x1, y1] = ASIA_MAP.jkt;
  const [x2, y2] = ASIA_MAP.tyo;
  const cx = (x1 + x2) / 2 - 72;
  const cy = (y1 + y2) / 2 - 42;
  const arc = `M${x1},${y1} Q${cx},${cy} ${x2},${y2}`;
  const q = (t: number, a: number, b: number, c: number) => (1 - t) * (1 - t) * a + 2 * (1 - t) * t * b + t * t * c;
  const mx = q(draw, x1, cx, x2);
  const my = q(draw, y1, cy, y2);
  return (
    <div style={{ position: 'absolute', inset: 0, background: '#DCE6EA', overflow: 'hidden' }}>
      <BreathLayer amp={0.6}>
        <svg viewBox="0 0 520 580" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} preserveAspectRatio="xMidYMid meet">
          <g dangerouslySetInnerHTML={{ __html: ASIA_MAP.paths }} />
          <path d={arc} fill="none" stroke="rgba(20,32,36,0.16)" strokeWidth="7" strokeLinecap="round" />
          <path d={arc} fill="none" stroke={accent} strokeWidth="4" strokeLinecap="round" strokeDasharray={620} strokeDashoffset={620 * (1 - draw)} />
          <circle cx={x1} cy={y1} r={8} fill="#0E8A63" stroke="#FFF" strokeWidth={3} />
          <circle cx={x2} cy={y2} r={9} fill={accent} stroke="#FFF" strokeWidth={3} />
          <circle cx={mx} cy={my} r={10} fill="#162024" stroke="#FFF" strokeWidth={3} />
        </svg>
      </BreathLayer>
      <div style={{ position: 'absolute', left: SAFE_9_16.left, right: SAFE_9_16.right, top: SAFE_9_16.top, background: '#FFFFFF', borderRadius: 28, padding: '24px 30px', boxShadow: '0 22px 60px rgba(15,23,42,0.14)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', transform: `translateY(${((1 - p) * -28).toFixed(1)}px)` }}>
        <div>
          <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 52, color: '#0F172A' }}>{fromCode}</div>
          <div style={{ fontFamily: 'NyuwanMono', fontSize: 20, color: '#64748B' }}>{fromCity.toUpperCase()}</div>
        </div>
        <div style={{ fontFamily: 'NyuwanMono', fontSize: 24, color: accent }}>{Math.round(distanceKm * draw).toLocaleString('id-ID')} KM</div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 52, color: '#0F172A' }}>{toCode}</div>
          <div style={{ fontFamily: 'NyuwanMono', fontSize: 20, color: '#64748B' }}>{toCity.toUpperCase()}</div>
        </div>
      </div>
      <div style={{ position: 'absolute', left: SAFE_9_16.left, bottom: SAFE_9_16.bottom, display: 'inline-flex', alignItems: 'center', gap: 12, background: '#0F172A', color: '#FFF', borderRadius: 99, padding: '14px 26px', fontFamily: 'NyuwanMono', fontSize: 21, letterSpacing: 1.5, boxShadow: '0 16px 38px rgba(15,23,42,0.28)' }}>
        <span style={{ width: 12, height: 12, borderRadius: 99, background: accent }} />
        <span>RUTE AKTIF · {fromCode} ▸ {toCode}</span>
      </div>
    </div>
  );
};

/** Style 27 — Tactile tilted archival newspaper clipping with tape, depth shadow, and breathing camera. */
export const ArchivalPressFrame: React.FC<{
  masthead: string;
  headline: React.ReactNode;
  caption: string;
  photoHeight?: number;
  edition?: string;
  columnNote?: string;
  children: React.ReactNode;
}> = ({
  masthead,
  headline,
  caption,
  photoHeight = 560,
  edition = 'DOKUMEN ARSIP',
  columnNote = 'Catatan tersimpan sebagai bagian dari cerita utama tanpa pengubahan konteks.',
  children,
}) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sf = f;
  const p = spring({ frame: sf, fps, config: SPRING_PRESETS.smooth });
  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
      <SceneTexture kind="photocopy-boil" frame={f} />
      <BreathLayer amp={0.65}>
        <div
          style={{
            position: 'absolute',
            left: SAFE_9_16.left,
            right: SAFE_9_16.right,
            top: SAFE_9_16.top,
            background: '#F4EFE3',
            color: '#171512',
            padding: '32px 36px 40px',
            transform: `rotate(${(-0.6 + (1 - p) * -1.4).toFixed(2)}deg) translateY(${((1 - p) * 44).toFixed(1)}px)`,
            boxShadow: '0 32px 72px rgba(23,21,18,0.28)',
            border: '2px solid rgba(23,21,18,0.18)',
          }}
        >
          {/* Masking tape accent */}
          <div style={{ position: 'absolute', top: -18, left: '38%', width: 170, height: 38, background: 'rgba(218,200,160,0.78)', transform: 'rotate(-2.5deg)', boxShadow: '0 4px 10px rgba(0,0,0,0.08)' }} />
          <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'NyuwanMono', fontSize: 16, letterSpacing: 2, marginBottom: 8, opacity: 0.68 }}>
            <span>{edition}</span>
            <span>EDISI KHUSUS</span>
          </div>
          <div style={{ borderTop: '7px solid #171512', borderBottom: '2.5px solid #171512', padding: '10px 0', textAlign: 'center', fontFamily: 'NyuwanSerif', fontStyle: 'italic', fontSize: 60 }}>
            {masthead}
          </div>
          <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 68, lineHeight: 0.98, textAlign: 'center', margin: '26px 0' }}>
            {headline}
          </div>
          <div style={{ height: photoHeight, border: '5px solid #171512', overflow: 'hidden', position: 'relative' }}>
            {children}
          </div>
          <div style={{ marginTop: 28, background: '#171512', color: '#F4EFE3', padding: '26px 30px', fontFamily: 'NyuwanSerif', fontStyle: 'italic', fontSize: 42, lineHeight: 1.14, transform: 'rotate(0.6deg)' }}>
            {caption}
          </div>
          <div style={{ marginTop: 24, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, borderTop: '2px solid rgba(23,21,18,0.28)', paddingTop: 18 }}>
            <div style={{ fontFamily: 'NyuwanSans', fontSize: 21, lineHeight: 1.35, color: 'rgba(23,21,18,0.78)' }}>{columnNote}</div>
            <div style={{ height: 58, alignSelf: 'center', background: 'repeating-linear-gradient(90deg, rgba(23,21,18,0.85) 0 4px, transparent 4px 9px, rgba(23,21,18,0.85) 9px 15px, transparent 15px 20px)' }} />
          </div>
        </div>
      </BreathLayer>
    </div>
  );
};

export const BreakingChyron: React.FC<{
  kicker: string;
  headline: string;
  accent?: string;
  durationInFrames?: number;
  dot?: boolean;
}> = ({ kicker, headline, accent = '#E63B2E', durationInFrames = 90, dot = false }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (f < 0 || f >= durationInFrames) return null;
  const enter = spring({ frame: f, fps, config: SPRING_PRESETS.snappy });
  const exit = interpolate(f, [Math.max(0, durationInFrames - 10), durationInFrames], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.in(Easing.cubic),
  });
  const x = (1 - enter) * -120 + exit * -140;
  return (
    <div style={{ position: 'absolute', left: SAFE_9_16.left, right: SAFE_9_16.right, bottom: SAFE_9_16.bottom, opacity: 1 - exit, transform: `translateX(${x.toFixed(1)}px)` }}>
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10, background: accent, color: '#FFF', padding: '8px 18px', fontFamily: 'NyuwanMono', fontSize: 19, letterSpacing: 2, borderRadius: '12px 12px 0 0' }}>
        {dot ? <span style={{ width: 9, height: 9, borderRadius: 99, background: '#FFF' }} /> : null}
        {kicker.toUpperCase()}
      </div>
      <div style={{ background: '#F8F7F4', color: '#111214', padding: '16px 26px', borderRadius: '0 18px 18px 18px', fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 36, lineHeight: 1.15, boxShadow: '0 18px 42px rgba(0,0,0,0.42)', overflow: 'hidden', position: 'relative' }}>
        {headline}
        <LightSweep frame={f} startFrame={6} durationFrames={18} opacity={0.2} />
      </div>
    </div>
  );
};

export * from './AdaptiveStyleKitMore';
export * from './EditorialDataKit';
export * from './VisualMetaphors';
export * from './SubMographKit';
