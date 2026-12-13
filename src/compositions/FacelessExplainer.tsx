import React from 'react';
import {
  AbsoluteFill,
  Audio,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { SafeZoneOverlay } from '../components/SafeZoneOverlay';
import { SfxTrack } from '../components/SfxTrack';
import { WatermarkOverlay } from '../components/WatermarkOverlay';
import { FONTS, resolveExplainerPalette, type ExplainerPalette } from '../themes';
import type { ExplainerScene, FacelessExplainerProps } from '../types';

const PendantLamp: React.FC<{ color: string; tint: string }> = ({ color, tint }) => (
  <div style={{ position: 'absolute', top: 0, left: '50%', transform: 'translateX(-50%)', pointerEvents: 'none' }}>
    <svg width="900" height="760" viewBox="0 0 900 760" style={{ overflow: 'visible' }}>
      <defs>
        <radialGradient id="lampCone" cx="50%" cy="10%" r="72%">
          <stop offset="0%" stopColor={tint} />
          <stop offset="55%" stopColor={tint} stopOpacity="0.22" />
          <stop offset="100%" stopColor="transparent" />
        </radialGradient>
      </defs>
      <polygon points="405,74 495,74 860,740 40,740" fill="url(#lampCone)" />
      <line x1="450" y1="0" x2="450" y2="56" stroke="#334155" strokeWidth="4" />
      <path d="M402 78 C402 52 498 52 498 78 Z" fill="#1E293B" stroke={color} strokeWidth="2.5" />
      <ellipse cx="450" cy="78" rx="44" ry="8" fill={color} opacity="0.9" />
    </svg>
  </div>
);

const SilhouetteAvatar: React.FC<{ accent: string; mood?: 'stressed' | 'happy' }> = ({
  accent,
  mood = 'happy',
}) => (
  <svg width="160" height="190" viewBox="0 0 160 190">
    <circle cx="80" cy="54" r="34" fill="#FFFFFF" />
    <rect x="48" y="34" width="64" height="10" rx="5" fill={accent} />
    <path d="M26 186 C26 122 46 96 80 96 C114 96 134 122 134 186 Z" fill="#FFFFFF" />
    <path d="M48 112 L112 112 L118 186 L42 186 Z" fill={accent} opacity="0.92" />
    {mood === 'stressed' && (
      <g stroke="#FB7185" strokeWidth="4" strokeLinecap="round">
        <line x1="20" y1="36" x2="36" y2="48" />
        <line x1="140" y1="36" x2="124" y2="48" />
        <line x1="80" y1="4" x2="80" y2="16" />
      </g>
    )}
  </svg>
);

const SceneStage: React.FC<{
  scene: ExplainerScene;
  palette: ExplainerPalette;
  localFrame: number;
  fps: number;
}> = ({ scene, palette, localFrame, fps }) => {
  const enter = spring({ frame: localFrame, fps, config: { damping: 14, stiffness: 170 } });

  if (scene.layout === 'hook') {
    return (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 34,
          transform: `scale(${0.9 + enter * 0.1})`,
          opacity: enter,
        }}
      >
        <div
          style={{
            width: 220,
            height: 220,
            borderRadius: 48,
            background: `linear-gradient(145deg, ${palette.surface}, #0B0B14)`,
            border: `2.5px solid ${palette.accent}`,
            boxShadow: `0 0 70px ${palette.accentGlow}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <SilhouetteAvatar accent={palette.accent} mood="happy" />
        </div>
        {scene.badge && (
          <div
            style={{
              padding: '14px 30px',
              borderRadius: 999,
              background: palette.accentGlow,
              border: `2px solid ${palette.accent}`,
              fontFamily: FONTS.mono,
              fontSize: 28,
              fontWeight: 700,
              color: palette.text,
            }}
          >
            {scene.badge}
          </div>
        )}
      </div>
    );
  }

  if (scene.layout === 'grid-problem') {
    const cards = scene.cards ?? [];
    return (
      <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 24, alignItems: 'center' }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 20,
            width: '100%',
          }}
        >
          {cards.slice(0, 4).map((card, i) => {
            const pop = spring({
              frame: Math.max(0, localFrame - i * 5),
              fps,
              config: { damping: 13, stiffness: 190 },
            });
            const borderColor =
              card.status === 'error'
                ? palette.error
                : card.status === 'ok'
                  ? palette.ok
                  : palette.accent;
            return (
              <div
                key={`${card.title}-${i}`}
                style={{
                  background: palette.surface,
                  border: `2px solid ${borderColor}`,
                  borderRadius: 24,
                  padding: '28px 24px',
                  position: 'relative',
                  transform: `scale(${0.86 + pop * 0.14})`,
                  opacity: pop,
                  boxShadow: '0 18px 40px rgba(0,0,0,0.45)',
                }}
              >
                <div
                  style={{
                    position: 'absolute',
                    top: 16,
                    right: 16,
                    width: 34,
                    height: 34,
                    borderRadius: '50%',
                    background: borderColor,
                    color: '#09090E',
                    fontFamily: FONTS.mono,
                    fontSize: 20,
                    fontWeight: 900,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {card.status === 'error' ? '✕' : '✓'}
                </div>
                <div style={{ fontFamily: FONTS.mono, fontSize: 20, color: palette.muted, marginBottom: 8 }}>
                  {card.tag ?? `0${i + 1}`}
                </div>
                <div style={{ fontFamily: FONTS.sans, fontSize: 32, fontWeight: 800, color: palette.text }}>
                  {card.title}
                </div>
                {card.detail && (
                  <div style={{ fontFamily: FONTS.sans, fontSize: 22, color: palette.muted, marginTop: 8 }}>
                    {card.detail}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        {scene.badge && (
          <div
            style={{
              padding: '12px 26px',
              borderRadius: 16,
              background: palette.accentGlow,
              border: `1.5px solid ${palette.accent}`,
              fontFamily: FONTS.mono,
              fontSize: 24,
              fontWeight: 700,
              color: palette.text,
            }}
          >
            {scene.badge}
          </div>
        )}
      </div>
    );
  }

  if (scene.layout === 'split-compare') {
    const left = scene.left;
    const right = scene.right;
    return (
      <div style={{ width: '100%', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 22 }}>
        {[
          { side: left, border: palette.error, badge: 'SEBELUM' },
          { side: right, border: palette.ok, badge: 'SESUDAH' },
        ].map(({ side, border, badge }, idx) => {
          if (!side) return null;
          const pop = spring({
            frame: Math.max(0, localFrame - idx * 8),
            fps,
            config: { damping: 14, stiffness: 180 },
          });
          return (
            <div
              key={badge}
              style={{
                background: palette.surface,
                border: `2px solid ${border}`,
                borderRadius: 26,
                padding: '28px 22px',
                opacity: pop,
                transform: `translateY(${(1 - pop) * 32}px)`,
              }}
            >
              <div
                style={{
                  display: 'inline-block',
                  fontFamily: FONTS.mono,
                  fontSize: 18,
                  fontWeight: 800,
                  padding: '5px 14px',
                  borderRadius: 999,
                  background: border,
                  color: '#08080D',
                  marginBottom: 14,
                }}
              >
                {badge}
              </div>
              <div style={{ fontFamily: FONTS.sans, fontSize: 30, fontWeight: 800, color: palette.text, marginBottom: 16 }}>
                {side.title}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {side.points.map((pt) => (
                  <div key={pt} style={{ fontFamily: FONTS.sans, fontSize: 22, color: palette.muted, lineHeight: 1.35 }}>
                    • {pt}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  if (scene.layout === 'node-diagram') {
    const nodes = scene.nodes ?? ['YT Shorts', 'TikTok', 'FB Reels', 'Podcast'];
    const lineDraw = interpolate(localFrame, [6, 26], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
    return (
      <div style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 24 }}>
        <div
          style={{
            padding: '24px 44px',
            borderRadius: 24,
            background: `linear-gradient(135deg, ${palette.accent}, ${palette.surface})`,
            border: `2.5px solid ${palette.accent}`,
            boxShadow: `0 0 50px ${palette.accentGlow}`,
            fontFamily: FONTS.mono,
            fontSize: 34,
            fontWeight: 900,
            color: '#FFFFFF',
            transform: `scale(${0.85 + enter * 0.15})`,
          }}
        >
          {scene.centerNode ?? 'CORE HUB'}
        </div>

        <svg width="720" height="86" viewBox="0 0 720 86">
          {nodes.slice(0, 4).map((_, i) => {
            const targetX = 90 + i * 180;
            return (
              <path
                key={i}
                d={`M 360 4 C 360 44, ${targetX} 36, ${targetX} 82`}
                fill="none"
                stroke={palette.accent}
                strokeWidth="4"
                strokeDasharray="240"
                strokeDashoffset={240 * (1 - lineDraw)}
              />
            );
          })}
        </svg>

        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.min(4, nodes.length)}, 1fr)`, gap: 14, width: '100%' }}>
          {nodes.slice(0, 4).map((node, i) => {
            const pop = spring({
              frame: Math.max(0, localFrame - 12 - i * 4),
              fps,
              config: { damping: 14, stiffness: 190 },
            });
            return (
              <div
                key={node}
                style={{
                  background: palette.surface,
                  border: `1.5px solid ${palette.accent}`,
                  borderRadius: 18,
                  padding: '20px 12px',
                  textAlign: 'center',
                  fontFamily: FONTS.mono,
                  fontSize: 21,
                  fontWeight: 700,
                  color: palette.text,
                  opacity: pop,
                  transform: `translateY(${(1 - pop) * 20}px)`,
                }}
              >
                {node}
              </div>
            );
          })}
        </div>
        {scene.badge && (
          <div style={{ fontFamily: FONTS.mono, fontSize: 22, color: palette.ok, fontWeight: 700 }}>
            {scene.badge}
          </div>
        )}
      </div>
    );
  }

  if (scene.layout === 'scan-reveal') {
    const scanY = interpolate(localFrame, [6, 36], [12, 240], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
    const done = localFrame >= 36;
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 26 }}>
        <div
          style={{
            width: 340,
            height: 270,
            borderRadius: 28,
            background: '#FFFFFF',
            color: '#0F172A',
            position: 'relative',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: `0 0 70px ${done ? 'rgba(52,211,153,0.45)' : palette.accentGlow}`,
            transform: `scale(${0.9 + enter * 0.1})`,
          }}
        >
          <div style={{ fontFamily: FONTS.mono, fontSize: 24, fontWeight: 800, color: '#475569' }}>
            {scene.eyebrow ?? 'UNIFIED STANDARD'}
          </div>
          <div style={{ fontFamily: FONTS.display, fontSize: 92, color: '#0F172A', lineHeight: 1 }}>
            {scene.centerNode ?? '1 PROTOCOL'}
          </div>
          {!done && (
            <div
              style={{
                position: 'absolute',
                left: 16,
                right: 16,
                top: scanY,
                height: 6,
                borderRadius: 999,
                background: palette.accent,
                boxShadow: `0 0 20px ${palette.accent}`,
              }}
            />
          )}
        </div>
        <div
          style={{
            padding: '12px 28px',
            borderRadius: 999,
            background: done ? palette.ok : palette.surface,
            color: done ? '#05150D' : palette.muted,
            border: `2px solid ${done ? palette.ok : palette.accent}`,
            fontFamily: FONTS.mono,
            fontSize: 24,
            fontWeight: 800,
          }}
        >
          {done ? (scene.badge ?? 'VERIFIED READY') : 'SCANNING...'}
        </div>
      </div>
    );
  }

  if (scene.layout === 'terminal-demo' && scene.terminal) {
    const cmd = scene.terminal.command;
    const typedLen = Math.min(cmd.length, Math.floor(localFrame * 1.4));
    const showOut = localFrame > cmd.length / 1.4 + 8;
    return (
      <div
        style={{
          width: '100%',
          background: '#0A0D14',
          borderRadius: 24,
          border: `2px solid ${palette.accent}`,
          overflow: 'hidden',
          boxShadow: `0 24px 64px rgba(0,0,0,0.65), 0 0 42px ${palette.accentGlow}`,
          transform: `scale(${0.92 + enter * 0.08})`,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '16px 22px',
            background: '#131824',
            borderBottom: '1px solid rgba(255,255,255,0.08)',
          }}
        >
          <span style={{ width: 14, height: 14, borderRadius: '50%', background: '#EF4444' }} />
          <span style={{ width: 14, height: 14, borderRadius: '50%', background: '#F59E0B' }} />
          <span style={{ width: 14, height: 14, borderRadius: '50%', background: '#22C55E' }} />
          <span style={{ fontFamily: FONTS.mono, fontSize: 18, color: palette.muted, marginLeft: 12 }}>
            terminal — clip-studio
          </span>
        </div>
        <div style={{ padding: '26px 28px', fontFamily: FONTS.mono, fontSize: 24, lineHeight: 1.65 }}>
          <div style={{ color: '#FFFFFF' }}>
            <span style={{ color: palette.accent }}>$ </span>
            {cmd.slice(0, typedLen)}
            <span style={{ color: palette.accent, opacity: localFrame % 18 < 9 ? 1 : 0 }}>█</span>
          </div>
          {showOut &&
            scene.terminal.output.map((line, i) => (
              <div key={i} style={{ color: '#CBD5E1', marginTop: 8 }}>
                {line}
              </div>
            ))}
          {showOut && scene.terminal.statusText && (
            <div
              style={{
                marginTop: 22,
                padding: '14px 20px',
                borderRadius: 14,
                background: 'rgba(52, 211, 153, 0.16)',
                border: `1.5px solid ${palette.ok}`,
                color: palette.ok,
                fontWeight: 800,
              }}
            >
              ✓ {scene.terminal.statusText}
            </div>
          )}
        </div>
      </div>
    );
  }

  if (scene.layout === 'checklist') {
    const cards = scene.cards ?? [];
    return (
      <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 18 }}>
        {cards.map((card, i) => {
          const pop = spring({
            frame: Math.max(0, localFrame - i * 8),
            fps,
            config: { damping: 14, stiffness: 185 },
          });
          return (
            <div
              key={`${card.title}-${i}`}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 20,
                background: palette.surface,
                border: `1.5px solid ${palette.accent}`,
                borderRadius: 22,
                padding: '22px 26px',
                opacity: pop,
                transform: `translateX(${(1 - pop) * -40}px)`,
              }}
            >
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 14,
                  background: palette.accent,
                  color: '#09090E',
                  fontFamily: FONTS.mono,
                  fontSize: 24,
                  fontWeight: 900,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                {i + 1}
              </div>
              <div>
                <div style={{ fontFamily: FONTS.sans, fontSize: 30, fontWeight: 800, color: palette.text }}>
                  {card.title}
                </div>
                {card.detail && (
                  <div style={{ fontFamily: FONTS.sans, fontSize: 22, color: palette.muted, marginTop: 4 }}>
                    {card.detail}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  // outro-cta
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 26,
        transform: `scale(${0.88 + enter * 0.12})`,
      }}
    >
      <div
        style={{
          fontFamily: FONTS.display,
          fontSize: 132,
          color: '#FFFFFF',
          letterSpacing: '0.04em',
          textShadow: `0 0 42px ${palette.accentGlow}`,
        }}
      >
        {scene.centerNode ?? 'MULAI.'}
      </div>
      {scene.cta && (
        <div
          style={{
            padding: '18px 34px',
            borderRadius: 999,
            background: palette.accent,
            color: '#09080E',
            fontFamily: FONTS.mono,
            fontSize: 26,
            fontWeight: 900,
            boxShadow: `0 0 40px ${palette.accentGlow}`,
          }}
        >
          {scene.cta}
        </div>
      )}
    </div>
  );
};

export const FacelessExplainer: React.FC<FacelessExplainerProps> = ({
  preset = 'obsidian-lavender',
  customColors,
  audioSrc,
  watermark,
  showSafeZones = false,
  scenes,
  sfx = [],
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const palette = resolveExplainerPalette(preset, customColors);
  const nowSec = frame / fps;

  const activeScene =
    scenes.find((s) => nowSec >= s.startSec && nowSec < s.endSec) ?? scenes[scenes.length - 1];
  const localFrame = activeScene ? Math.max(0, Math.round((nowSec - activeScene.startSec) * fps)) : 0;
  const headerEnter = spring({ frame: localFrame, fps, config: { damping: 16, stiffness: 190 } });

  return (
    <AbsoluteFill style={{ backgroundColor: palette.bg, overflow: 'hidden' }}>
      {/* Subtle diagonal dot-grid surface */}
      <AbsoluteFill
        style={{
          backgroundImage:
            'radial-gradient(rgba(255,255,255,0.08) 1.5px, transparent 1.5px)',
          backgroundSize: '34px 34px',
          opacity: 0.55,
        }}
      />

      {/* Warm top pendant spotlight */}
      <PendantLamp color={palette.accent} tint={palette.lampTint} />

      {activeScene && (
        <>
          {/* Top Header Zone (within safe zone y >= 180) */}
          <div
            style={{
              position: 'absolute',
              top: 205,
              left: 96,
              right: 96,
              textAlign: 'center',
              opacity: headerEnter,
              transform: `translateY(${(1 - headerEnter) * -22}px)`,
            }}
          >
            {activeScene.eyebrow && (
              <div
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 22,
                  fontWeight: 700,
                  color: palette.accent,
                  letterSpacing: '0.14em',
                  textTransform: 'uppercase',
                  marginBottom: 12,
                }}
              >
                {activeScene.eyebrow}
              </div>
            )}
            <div
              style={{
                fontFamily: FONTS.sans,
                fontSize: 58,
                fontWeight: 900,
                lineHeight: 1.1,
                color: palette.text,
                letterSpacing: '-0.02em',
              }}
            >
              {activeScene.headline}
            </div>
            {activeScene.subheadline && (
              <div
                style={{
                  fontFamily: FONTS.serif,
                  fontStyle: 'italic',
                  fontSize: 32,
                  color: palette.muted,
                  marginTop: 10,
                }}
              >
                {activeScene.subheadline}
              </div>
            )}
          </div>

          {/* Center Visual Stage (y: 480..1310) */}
          <div
            style={{
              position: 'absolute',
              top: 470,
              left: 96,
              right: 96,
              height: 820,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <SceneStage
              scene={activeScene}
              palette={palette}
              localFrame={localFrame}
              fps={fps}
            />
          </div>

          {/* Bottom Safe-Zone Caption (y: 1380..1530) */}
          {activeScene.caption && (
            <div
              style={{
                position: 'absolute',
                top: 1385,
                left: 96,
                right: 96,
                textAlign: 'center',
              }}
            >
              <span
                style={{
                  display: 'inline-block',
                  padding: '14px 26px',
                  borderRadius: 18,
                  background: 'rgba(10, 10, 16, 0.84)',
                  border: `1.5px solid rgba(255,255,255,0.12)`,
                  fontFamily: FONTS.sans,
                  fontSize: 34,
                  fontWeight: 700,
                  color: palette.text,
                  lineHeight: 1.3,
                }}
              >
                {activeScene.caption}
              </span>
            </div>
          )}
        </>
      )}

      {audioSrc && <Audio src={staticFile(audioSrc.replace(/^\/+/, ''))} />}
      <SfxTrack cues={sfx} duckUnderVoice />
      <WatermarkOverlay watermark={watermark} />
      <SafeZoneOverlay visible={showSafeZones} />
    </AbsoluteFill>
  );
};
