import React from 'react';
import { Img, staticFile } from 'remotion';
import { FONTS } from '../themes';
import type { WatermarkConfig } from '../types';

const resolveWatermark = (src?: string) => {
  if (!src) return undefined;
  if (src.startsWith('http://') || src.startsWith('https://') || src.startsWith('data:')) return src;
  return staticFile(src.replace(/^\/+/, ''));
};

/**
 * Cross-Platform Transparent Watermark Overlay (YouTube Shorts · TikTok · Facebook Reels)
 *
 * Researched Universal Safe-Zone positioning on 1080x1920:
 *   - 'top-left' (default): left 64, top 155 — clear of right action rail (150-205px)
 *     and bottom captions/handle (510-672px), and never obscures faces.
 *   - 'top-center': centered at top 150 — ideal when source video already has a top-left channel bug.
 *   - 'above-caption': centered at top 1135 — anti-crop protection subtly sitting above subtitles.
 *   - 'center': centered at top 1085 — below mid-frame, above subtitles.
 * Opacity defaults to 0.24 (sweet spot 15-30%): visibly protects content without distracting viewers.
 */
export const WatermarkOverlay: React.FC<{ watermark?: WatermarkConfig }> = ({ watermark }) => {
  if (!watermark || (!watermark.src && !watermark.text)) return null;

  const pos = watermark.position ?? 'top-left';
  const opacity = Math.max(0.08, Math.min(0.45, watermark.opacity ?? 0.24));
  const imgSize = watermark.size ?? 124;
  const imgUrl = resolveWatermark(watermark.src);

  const posStyle: React.CSSProperties =
    pos === 'center'
      ? { top: 1085, left: 0, right: 0, justifyContent: 'center' }
      : pos === 'top-center'
        ? { top: 150, left: 0, right: 0, justifyContent: 'center' }
        : pos === 'above-caption'
          ? { top: 1135, left: 0, right: 0, justifyContent: 'center' }
          : { top: 155, left: 64, justifyContent: 'flex-start' };

  return (
    <div
      style={{
        position: 'absolute',
        ...posStyle,
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        opacity,
        zIndex: 48,
        pointerEvents: 'none',
        filter: 'drop-shadow(0 1px 5px rgba(0,0,0,0.58))',
      }}
    >
      {imgUrl && (
        <Img
          src={imgUrl}
          style={{
            width: imgSize,
            height: 'auto',
            maxHeight: imgSize,
            objectFit: 'contain',
            borderRadius: watermark.rounded ? 999 : 10,
          }}
        />
      )}
      {watermark.text && (
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            fontFamily: FONTS.calm,
            fontSize: watermark.fontSize ?? 25,
            fontWeight: 600,
            letterSpacing: '0.04em',
            color: '#FFFFFF',
            textShadow: '0 1px 6px rgba(0,0,0,0.75)',
          }}
        >
          {!imgUrl && pos !== 'center' && (
            <span
              style={{
                width: 4,
                height: 22,
                borderRadius: 999,
                background: '#FFFFFF',
                display: 'inline-block',
              }}
            />
          )}
          <span>{watermark.text}</span>
        </div>
      )}
    </div>
  );
};
