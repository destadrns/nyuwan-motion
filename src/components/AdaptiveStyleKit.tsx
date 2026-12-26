import React from 'react';
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { MaskedWords, SPRING_PRESETS } from './KineticMotionKit';
import { ASIA_MAP } from '../data/asiaMapData';

export interface AdaptiveStyleMeta {
  id: number;
  key: string;
  label: string;
  group: 'kinetic' | 'multi-speaker' | 'data-story' | 'editorial' | 'cinematic';
  surface: 'dark' | 'light' | 'live';
  speakerMode: 'solo' | 'multi' | 'any';
  triggers: string[];
}

export const ADAPTIVE_STYLES_30: readonly AdaptiveStyleMeta[] = [
  { id: 1, key: 'liquid-glass', label: 'Liquid Glass', group: 'kinetic', surface: 'live', speakerMode: 'any', triggers: ['hook', 'angka', 'finansial', 'teknologi'] },
  { id: 2, key: 'halftone-riso', label: 'Halftone Riso', group: 'kinetic', surface: 'light', speakerMode: 'any', triggers: ['opini', 'studi kasus', 'budaya'] },
  { id: 3, key: 'cinema-mono', label: 'Cinema Mono', group: 'kinetic', surface: 'dark', speakerMode: 'any', triggers: ['klimaks', 'refleksi', 'verdict'] },
  { id: 4, key: 'talk-show-hud', label: 'Talk-Show HUD', group: 'multi-speaker', surface: 'live', speakerMode: 'multi', triggers: ['podcast', 'intro', 'host', 'tamu'] },
  { id: 5, key: 'chat-banter', label: 'Chat Banter', group: 'multi-speaker', surface: 'live', speakerMode: 'multi', triggers: ['candaan', 'balasan', 'dialog', 'debat'] },
  { id: 6, key: 'evidence-pip', label: 'Evidence + PiP', group: 'multi-speaker', surface: 'light', speakerMode: 'multi', triggers: ['bukti', 'postingan', 'kutipan', 'fakta'] },
  { id: 7, key: 'versus-scoreboard', label: 'Versus Scoreboard', group: 'multi-speaker', surface: 'live', speakerMode: 'multi', triggers: ['versus', 'kubu', 'banding', 'skor'] },
  { id: 8, key: 'micro-accent', label: 'Micro Accent', group: 'multi-speaker', surface: 'live', speakerMode: 'any', triggers: ['poin', 'ringkas', 'taktik'] },
  { id: 9, key: 'story-insert', label: 'Story Insert', group: 'editorial', surface: 'light', speakerMode: 'any', triggers: ['viral', 'sosmed', 'aplikasi', 'feed'] },
  { id: 10, key: 'atlas-route-map', label: 'Atlas Route Map', group: 'data-story', surface: 'light', speakerMode: 'any', triggers: ['kota', 'negara', 'rute', 'perjalanan', 'jarak'] },
  { id: 11, key: 'timeline-reel', label: 'Timeline Reel', group: 'data-story', surface: 'live', speakerMode: 'any', triggers: ['tahun', 'kronologi', 'sejarah', 'fase'] },
  { id: 12, key: 'studio-spec-sheet', label: 'Studio Spec Sheet', group: 'data-story', surface: 'dark', speakerMode: 'any', triggers: ['proses', 'sistem', 'tahap', 'metrik'] },
  { id: 13, key: 'terminal-stream', label: 'Terminal Stream', group: 'data-story', surface: 'dark', speakerMode: 'any', triggers: ['kode', 'ai', 'software', 'log', 'audit'] },
  { id: 14, key: 'mood-waveform', label: 'Mood Waveform', group: 'cinematic', surface: 'dark', speakerMode: 'any', triggers: ['hening', 'curhat', 'emosi', 'pengakuan'] },
  { id: 15, key: 'polaroid-memory', label: 'Polaroid Memory', group: 'editorial', surface: 'light', speakerMode: 'any', triggers: ['kenangan', 'dulu', 'foto', 'nostalgia'] },
  { id: 16, key: 'market-wave', label: 'Market Wave', group: 'data-story', surface: 'dark', speakerMode: 'any', triggers: ['grafik', 'naik', 'turun', 'persen', 'pertumbuhan'] },
  { id: 17, key: 'breaking-chyron', label: 'Breaking Chyron', group: 'multi-speaker', surface: 'live', speakerMode: 'multi', triggers: ['intro', 'hook', 'topik', 'berita', 'kabar', 'isu', 'trending', 'klarifikasi'] },
  { id: 18, key: 'social-thread', label: 'Social Thread', group: 'editorial', surface: 'dark', speakerMode: 'any', triggers: ['komentar', 'netizen', 'thread', 'reaksi'] },
  { id: 19, key: 'match-stat', label: 'Match Stat', group: 'data-story', surface: 'dark', speakerMode: 'any', triggers: ['bola', 'statistik', 'pertandingan', 'performa'] },
  { id: 20, key: 'thermal-receipt', label: 'Thermal Receipt', group: 'data-story', surface: 'light', speakerMode: 'any', triggers: ['harga', 'biaya', 'pengeluaran', 'total', 'struk'] },
  { id: 21, key: 'magazine-cover', label: 'Magazine Cover', group: 'editorial', surface: 'live', speakerMode: 'any', triggers: ['opini', 'editorial', 'sorotan', 'figur'] },
  { id: 22, key: 'quiz-poll', label: 'Quiz Poll', group: 'editorial', surface: 'dark', speakerMode: 'any', triggers: ['pilihan', 'tebak', 'pertanyaan', 'poll'] },
  { id: 23, key: 'chapter-card', label: 'Chapter Card', group: 'cinematic', surface: 'dark', speakerMode: 'any', triggers: ['babak', 'bagian', 'transisi', 'cerita'] },
  { id: 24, key: 'phone-call-ui', label: 'Phone Call UI', group: 'editorial', surface: 'dark', speakerMode: 'any', triggers: ['telepon', 'panggilan', 'misteri', 'kabar'] },
  { id: 25, key: 'habit-heatmap', label: 'Habit Heatmap', group: 'data-story', surface: 'dark', speakerMode: 'any', triggers: ['hari', 'rutin', 'streak', 'konsisten'] },
  { id: 26, key: 'kinetic-index', label: 'Kinetic Index', group: 'editorial', surface: 'light', speakerMode: 'any', triggers: ['daftar', 'ringkasan', 'langkah', 'kunci'] },
  { id: 27, key: 'archival-press', label: 'Archival Press', group: 'editorial', surface: 'light', speakerMode: 'any', triggers: ['arsip', 'kasus', 'koran', 'lama', 'fakta'] },
  { id: 28, key: 'ticket-pass', label: 'Ticket / Pass', group: 'editorial', surface: 'dark', speakerMode: 'any', triggers: ['tiket', 'event', 'jadwal', 'bandara', 'penerbangan'] },
  { id: 29, key: 'kinetic-fork', label: 'Kinetic Fork', group: 'cinematic', surface: 'dark', speakerMode: 'any', triggers: ['keputusan', 'cabang', 'pivot', 'opsi'] },
  { id: 30, key: 'depth-wash-quote', label: 'Depth Wash Quote', group: 'cinematic', surface: 'dark', speakerMode: 'any', triggers: ['quote', 'penutup', 'pesan', 'hikmah'] },
] as const;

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
    // Portrait source in wider box (e.g., Archival Press): solve vertical crop offset.
    const scaledH = srcH * (boxW / srcW);
    const overflow = scaledH - boxH;
    py = overflow > 1 ? clamp(((cy * scaledH - boxH / 2) / overflow) * 100) : 50;
    px = clamp(cx * 100);
  } else {
    // Landscape source in narrower box: solve horizontal crop offset.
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
        left: 60,
        top: 170,
        display: 'flex',
        alignItems: 'center',
        gap: 18,
        padding: '18px 28px',
        borderRadius: 24,
        background: 'rgba(10,14,16,0.72)',
        border: '1px solid rgba(255,255,255,0.2)',
        backdropFilter: 'blur(22px)',
        transform: `translateY(${((1 - p) * -28).toFixed(1)}px)`,
        opacity: p,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 5, height: 32 }}>
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            style={{
              width: 6,
              height: 10 + Math.abs(Math.sin((f + i * 7) * 0.34)) * 22,
              borderRadius: 4,
              background: accent,
            }}
          />
        ))}
      </div>
      <div>
        <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 700, fontSize: 32, color: '#FFF' }}>{name}</div>
        <div style={{ fontFamily: 'NyuwanMono', fontSize: 18, color: accent, letterSpacing: 2 }}>{role.toUpperCase()}</div>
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
  const total = Math.max(1, leftScore + rightScore);
  const ratio = leftScore / total;
  return (
    <div
      style={{
        position: 'absolute',
        left: 60,
        right: 60,
        top: 170,
        background: 'rgba(11,14,18,0.84)',
        backdropFilter: 'blur(20px)',
        borderRadius: 28,
        border: '1px solid rgba(255,255,255,0.16)',
        padding: '26px 32px',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <div style={{ fontFamily: 'NyuwanMono', fontSize: 19, color: leftColor }}>{leftLabel.toUpperCase()}</div>
          <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 56, color: '#FFF' }}>{String(leftScore).padStart(2, '0')}</div>
        </div>
        <div style={{ fontFamily: 'NyuwanMono', fontSize: 18, color: '#FFF', padding: '10px 18px', borderRadius: 99, background: 'rgba(255,255,255,0.12)' }}>{centerTag.toUpperCase()}</div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontFamily: 'NyuwanMono', fontSize: 19, color: rightColor }}>{rightLabel.toUpperCase()}</div>
          <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 56, color: '#FFF' }}>{String(rightScore).padStart(2, '0')}</div>
        </div>
      </div>
      <div style={{ marginTop: 18, height: 14, borderRadius: 99, background: rightColor, overflow: 'hidden' }}>
        <div style={{ width: `${(ratio * 100).toFixed(1)}%`, height: '100%', background: leftColor }} />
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
  const line = interpolate(f, [2, 24], [0, 320], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  return (
    <div style={{ position: 'absolute', left: 68, top: 210, maxWidth: 480 }}>
      <div style={{ fontFamily: 'NyuwanMono', fontSize: 22, letterSpacing: 3, color: accent }}>
        {index} <span style={{ color: '#FFF' }}>{kicker}</span>
      </div>
      <MaskedWords words={[headline]} frame={f} fps={fps} startFrame={4} fontSize={74} color="#FFF" letterSpacing={-2} />
      <div style={{ width: `${line}px`, height: 6, background: accent, marginTop: 12, borderRadius: 4 }} />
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
    <div style={{ position: 'absolute', inset: 0, background: '#DCE6EA' }}>
      <svg viewBox="0 0 520 580" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} preserveAspectRatio="xMidYMid meet">
        <g dangerouslySetInnerHTML={{ __html: ASIA_MAP.paths }} />
        <path d={arc} fill="none" stroke="rgba(20,32,36,0.16)" strokeWidth="7" strokeLinecap="round" />
        <path d={arc} fill="none" stroke={accent} strokeWidth="4" strokeLinecap="round" strokeDasharray={620} strokeDashoffset={620 * (1 - draw)} />
        <circle cx={x1} cy={y1} r={8} fill="#0E8A63" stroke="#FFF" strokeWidth={3} />
        <circle cx={x2} cy={y2} r={9} fill={accent} stroke="#FFF" strokeWidth={3} />
        <circle cx={mx} cy={my} r={10} fill="#162024" stroke="#FFF" strokeWidth={3} />
      </svg>
      <div
        style={{
          position: 'absolute',
          left: 60,
          right: 60,
          top: 170,
          background: '#FFFFFF',
          borderRadius: 28,
          padding: '28px 34px',
          boxShadow: '0 22px 60px rgba(15,23,42,0.12)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          transform: `translateY(${((1 - p) * -28).toFixed(1)}px)`,
        }}
      >
        <div>
          <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 52, color: '#0F172A' }}>{fromCode}</div>
          <div style={{ fontFamily: 'NyuwanMono', fontSize: 20, color: '#64748B' }}>{fromCity.toUpperCase()}</div>
        </div>
        <div style={{ fontFamily: 'NyuwanMono', fontSize: 24, color: accent }}>
          {Math.round(distanceKm * draw).toLocaleString('id-ID')} KM
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 52, color: '#0F172A' }}>{toCode}</div>
          <div style={{ fontFamily: 'NyuwanMono', fontSize: 20, color: '#64748B' }}>{toCity.toUpperCase()}</div>
        </div>
      </div>
    </div>
  );
};

export const ArchivalPressFrame: React.FC<{
  masthead: string;
  headline: React.ReactNode;
  caption: string;
  photoHeight?: number;
  children: React.ReactNode;
}> = ({ masthead, headline, caption, photoHeight = 560, children }) => (
  <div style={{ position: 'absolute', inset: 0, background: '#EFE9DC', color: '#171512', padding: '185px 64px 0' }}>
    <div style={{ borderTop: '8px solid #171512', borderBottom: '3px solid #171512', padding: '14px 0', textAlign: 'center', fontFamily: 'NyuwanSerif', fontStyle: 'italic', fontSize: 64 }}>
      {masthead}
    </div>
    <div style={{ fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 72, lineHeight: 1.0, textAlign: 'center', margin: '34px 0' }}>
      {headline}
    </div>
    <div style={{ height: photoHeight, border: '5px solid #171512', overflow: 'hidden', position: 'relative' }}>
      {children}
    </div>
    <div style={{ marginTop: 38, background: '#171512', color: '#EFE9DC', padding: '34px 36px', fontFamily: 'NyuwanSerif', fontStyle: 'italic', fontSize: 48, lineHeight: 1.12 }}>
      {caption}
    </div>
  </div>
);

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
    <div style={{ position: 'absolute', left: 56, right: 56, bottom: 365, opacity: 1 - exit, transform: `translateX(${x.toFixed(1)}px)` }}>
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10, background: accent, color: '#FFF', padding: '8px 18px', fontFamily: 'NyuwanMono', fontSize: 19, letterSpacing: 2, borderRadius: '12px 12px 0 0' }}>
        {dot ? <span style={{ width: 9, height: 9, borderRadius: 99, background: '#FFF' }} /> : null}
        {kicker.toUpperCase()}
      </div>
      <div style={{ background: '#F8F7F4', color: '#111214', padding: '16px 26px', borderRadius: '0 18px 18px 18px', fontFamily: 'NyuwanDisplay', fontWeight: 800, fontSize: 36, lineHeight: 1.15, boxShadow: '0 18px 42px rgba(0,0,0,0.42)' }}>
        {headline}
      </div>
    </div>
  );
};
