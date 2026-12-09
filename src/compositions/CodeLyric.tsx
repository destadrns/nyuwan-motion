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
import { CODE_LYRIC_THEMES, FONTS, type CodeLyricPalette } from '../themes';
import type { CodeLanguage, CodeLyricProps } from '../types';

const KEYWORDS: Record<CodeLanguage, Set<string>> = {
  typescript: new Set(['async', 'await', 'const', 'let', 'function', 'return', 'if', 'else', 'export', 'new', 'throw', 'try', 'catch']),
  python: new Set(['async', 'await', 'def', 'return', 'if', 'else', 'elif', 'for', 'in', 'from', 'import', 'raise', 'with', 'as', 'True', 'False', 'None']),
  rust: new Set(['async', 'await', 'fn', 'let', 'mut', 'return', 'if', 'else', 'match', 'pub', 'use', 'struct', 'Ok', 'Err', 'Some', 'None']),
  cpp: new Set(['auto', 'const', 'void', 'int', 'return', 'if', 'else', 'struct', 'class', 'std', 'true', 'false', 'nullptr']),
  swift: new Set(['async', 'await', 'func', 'let', 'var', 'return', 'if', 'else', 'guard', 'throw', 'try', 'struct', 'nil']),
};

function tokenizeLine(code: string, lang: CodeLanguage, palette: CodeLyricPalette) {
  const trimmed = code.trim();
  if (trimmed.startsWith('//') || trimmed.startsWith('#')) {
    return [{ text: code, color: palette.comment }];
  }

  const kw = KEYWORDS[lang];
  const regex = /(".*?"|'.*?'|`.*?`|\b[A-Za-z_][A-Za-z0-9_]*\b|\/\/.*$|#.*$|\s+|[^\s\w"']+)/g;
  const parts = code.match(regex) ?? [code];

  return parts.map((part, idx) => {
    if (part.startsWith('"') || part.startsWith("'") || part.startsWith('`')) {
      return { text: part, color: palette.string };
    }
    if (part.startsWith('//') || part.startsWith('#')) {
      return { text: part, color: palette.comment };
    }
    if (kw.has(part)) {
      return { text: part, color: palette.keyword };
    }
    if (/^[A-Z][A-Za-z0-9_]*$/.test(part)) {
      return { text: part, color: palette.type };
    }
    const next = parts[idx + 1] ?? '';
    if (/^[a-z_][A-Za-z0-9_]*$/.test(part) && next.startsWith('(')) {
      return { text: part, color: palette.fn };
    }
    return { text: part, color: palette.text };
  });
}

const diagColors = {
  error: { bg: 'rgba(244,63,94,0.22)', border: '#FB7185', text: '#FDA4AF' },
  warn: { bg: 'rgba(245,158,11,0.22)', border: '#FBBF24', text: '#FDE68A' },
  ok: { bg: 'rgba(52,211,153,0.2)', border: '#34D399', text: '#6EE7B7' },
  info: { bg: 'rgba(99,102,241,0.22)', border: '#818CF8', text: '#C7D2FE' },
};

export const CodeLyric: React.FC<CodeLyricProps> = ({
  theme: themeId,
  language,
  fileName,
  folderPath = 'src',
  branch = 'main*',
  watermark = '@clip-studio',
  audioSrc,
  audioStartSec = 0,
  showSafeZones = false,
  lines,
  terminalLogs = [],
  outroStartSec,
  sfx = [],
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const palette = CODE_LYRIC_THEMES[themeId] ?? CODE_LYRIC_THEMES['midnight-rose'];
  const nowSec = frame / fps;

  const activeLineIdx = lines.reduce((acc, l, idx) => (nowSec >= l.startSec ? idx : acc), 0);
  const outroAt = outroStartSec ?? (lines.length > 0 ? lines[lines.length - 1].endSec : 12);
  const inOutro = nowSec >= outroAt;

  const outroProgress = spring({
    frame: inOutro ? Math.round((nowSec - outroAt) * fps) : 0,
    fps,
    config: { damping: 16, stiffness: 110 },
  });

  const camScale = interpolate(outroProgress, [0, 1], [1.14, 0.94]);
  const rotateX = interpolate(outroProgress, [0, 1], [7, 2]);
  const rotateY = interpolate(outroProgress, [0, 1], [-5, 0]);
  const lineTrackOffset = interpolate(outroProgress, [0, 1], [Math.max(0, activeLineIdx - 4) * -46, 0]);

  const activeLineObj = lines[activeLineIdx];
  const activeTypedText = activeLineObj
    ? activeLineObj.code.slice(
        0,
        Math.round(
          interpolate(nowSec, [activeLineObj.startSec, activeLineObj.endSec], [0, activeLineObj.code.length], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          }),
        ),
      )
    : '';

  return (
    <AbsoluteFill style={{ backgroundColor: palette.bg, overflow: 'hidden' }}>
      {/* Subtle OLED radial ambient glow */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(circle at 50% 45%, ${palette.activeLine} 0%, transparent 62%)`,
        }}
      />

      {/* 3D Perspective Code Window */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          perspective: 1400,
          padding: '190px 56px 360px 56px',
        }}
      >
        <div
          style={{
            width: '100%',
            background: palette.windowBg,
            borderRadius: 24,
            border: `1.5px solid ${palette.border}`,
            boxShadow: `0 40px 100px rgba(0,0,0,0.95), 0 0 60px ${palette.activeLine}`,
            overflow: 'hidden',
            transform: `scale(${camScale}) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`,
            transformStyle: 'preserve-3d',
          }}
        >
          {/* Window Chrome */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '16px 22px',
              background: 'rgba(255,255,255,0.03)',
              borderBottom: '1px solid rgba(255,255,255,0.07)',
            }}
          >
            <div style={{ display: 'flex', gap: 9 }}>
              <span style={{ width: 13, height: 13, borderRadius: '50%', background: '#FF5F56' }} />
              <span style={{ width: 13, height: 13, borderRadius: '50%', background: '#FFBD2E' }} />
              <span style={{ width: 13, height: 13, borderRadius: '50%', background: '#27C93F' }} />
            </div>
            <div
              style={{
                padding: '5px 18px',
                borderRadius: 999,
                background: 'rgba(255,255,255,0.05)',
                fontFamily: FONTS.mono,
                fontSize: 17,
                color: '#CBD5E1',
              }}
            >
              {fileName} · {watermark}
            </div>
            <div style={{ fontFamily: FONTS.mono, fontSize: 15, color: palette.accent }}>
              {language.toUpperCase()}
            </div>
          </div>

          {/* Breadcrumb */}
          <div
            style={{
              padding: '10px 24px',
              fontFamily: FONTS.mono,
              fontSize: 16,
              color: '#64748B',
              borderBottom: '1px solid rgba(255,255,255,0.05)',
            }}
          >
            {folderPath} › {fileName}
          </div>

          {/* Code Body */}
          <div
            style={{
              padding: '24px 20px 28px 16px',
              minHeight: 580,
              maxHeight: 680,
              overflow: 'hidden',
            }}
          >
            <div style={{ transform: `translateY(${lineTrackOffset}px)` }}>
              {lines.map((line, idx) => {
                const started = nowSec >= line.startSec;
                const isActive = idx === activeLineIdx && !inOutro;
                const chars = started
                  ? Math.round(
                      interpolate(nowSec, [line.startSec, line.endSec], [0, line.code.length], {
                        extrapolateLeft: 'clamp',
                        extrapolateRight: 'clamp',
                      }),
                    )
                  : 0;
                const visibleCode = line.code.slice(0, chars);
                const tokens = tokenizeLine(visibleCode, language, palette);
                const finished = chars >= line.code.length;

                return (
                  <div
                    key={idx}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      minHeight: 46,
                      padding: '4px 12px',
                      borderRadius: 10,
                      background: isActive ? palette.activeLine : 'transparent',
                      opacity: started ? 1 : 0.14,
                    }}
                  >
                    <span
                      style={{
                        width: 4,
                        height: 26,
                        borderRadius: 2,
                        background: started ? palette.gutter : 'transparent',
                        marginRight: 14,
                        flexShrink: 0,
                      }}
                    />
                    <span
                      style={{
                        width: 34,
                        fontFamily: FONTS.mono,
                        fontSize: 18,
                        color: isActive ? palette.accent : '#475569',
                        flexShrink: 0,
                      }}
                    >
                      {idx + 1}
                    </span>
                    <div
                      style={{
                        fontFamily: FONTS.mono,
                        fontSize: 23,
                        lineHeight: 1.45,
                        whiteSpace: 'pre-wrap',
                        wordBreak: 'break-word',
                        textShadow: isActive ? `0 0 16px ${palette.accent}` : 'none',
                      }}
                    >
                      {tokens.map((t, ti) => {
                        const isSquiggly =
                          Boolean(line.squiggly) &&
                          t.text.trim().length > 0 &&
                          line.squiggly!.includes(t.text.trim());
                        return (
                          <span
                            key={ti}
                            style={{
                              color: t.color,
                              textDecoration: isSquiggly ? 'underline wavy #FB7185' : 'none',
                              textUnderlineOffset: '5px',
                            }}
                          >
                            {t.text}
                          </span>
                        );
                      })}
                      {isActive && (
                        <span
                          style={{
                            display: 'inline-block',
                            width: 3,
                            height: 26,
                            verticalAlign: 'middle',
                            marginLeft: 2,
                            background: palette.cursor,
                            boxShadow: `0 0 14px ${palette.accent}`,
                            opacity: frame % 20 < 12 ? 1 : 0.2,
                          }}
                        />
                      )}
                      {finished && line.diagnostic && (
                        <span
                          style={{
                            marginLeft: 14,
                            padding: '3px 10px',
                            borderRadius: 8,
                            fontSize: 16,
                            fontWeight: 700,
                            background: diagColors[line.diagnostic.tone].bg,
                            border: `1px solid ${diagColors[line.diagnostic.tone].border}`,
                            color: diagColors[line.diagnostic.tone].text,
                          }}
                        >
                          {line.diagnostic.text}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Terminal Execution Outro Drawer */}
          {inOutro && terminalLogs.length > 0 && (
            <div
              style={{
                borderTop: `1px solid ${palette.border}`,
                background: '#05060A',
                padding: '18px 24px 22px 24px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  gap: 20,
                  fontFamily: FONTS.mono,
                  fontSize: 15,
                  color: '#64748B',
                  marginBottom: 12,
                }}
              >
                <span>PROBLEMS</span>
                <span>OUTPUT</span>
                <span style={{ color: palette.accent, borderBottom: `2px solid ${palette.accent}`, paddingBottom: 4 }}>
                  TERMINAL
                </span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontFamily: FONTS.mono, fontSize: 19 }}>
                {terminalLogs.map((log, i) => {
                  if (nowSec < log.startSec) return null;
                  const color =
                    log.tone === 'error'
                      ? '#FB7185'
                      : log.tone === 'warn'
                        ? '#93C5FD'
                        : log.tone === 'ok'
                          ? '#34D399'
                          : log.tone === 'cmd'
                            ? '#FFFFFF'
                            : '#94A3B8';
                  return (
                    <div key={i} style={{ color }}>
                      {log.text}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Status Bar */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              padding: '10px 22px',
              background: 'rgba(255,255,255,0.03)',
              borderTop: '1px solid rgba(255,255,255,0.06)',
              fontFamily: FONTS.mono,
              fontSize: 15,
              color: '#94A3B8',
            }}
          >
            <span>⎇ {branch}</span>
            <span style={{ color: palette.accent }}>UTF-8 · 60FPS OLED</span>
          </div>
        </div>

        {/* Soft OLED Floor Mirror Reflection */}
        {!inOutro && activeTypedText && (
          <div
            style={{
              marginTop: 22,
              fontFamily: FONTS.mono,
              fontSize: 22,
              color: palette.accent,
              transform: 'scaleY(-1)',
              opacity: 0.24,
              filter: 'blur(2.2px)',
              maskImage: 'linear-gradient(to bottom, rgba(0,0,0,0.8), transparent)',
              WebkitMaskImage: 'linear-gradient(to bottom, rgba(0,0,0,0.8), transparent)',
              maxWidth: '88%',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {activeTypedText}
          </div>
        )}
      </div>

      {audioSrc && (
        <Audio
          src={staticFile(audioSrc.replace(/^\/+/, ''))}
          startFrom={Math.round(audioStartSec * fps)}
        />
      )}
      <SfxTrack cues={sfx} duckUnderVoice={false} />
      <SafeZoneOverlay visible={showSafeZones} />
    </AbsoluteFill>
  );
};
