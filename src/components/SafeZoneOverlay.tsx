import React from 'react';
import { AbsoluteFill } from 'remotion';
import { FONTS, SAFE_ZONE } from '../themes';

export const SafeZoneOverlay: React.FC<{ visible?: boolean }> = ({ visible }) => {
  if (!visible) return null;

  return (
    <AbsoluteFill style={{ pointerEvents: 'none', zIndex: 999 }}>
      {/* Top platform header danger zone */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: SAFE_ZONE.top,
          background: 'rgba(239, 68, 68, 0.18)',
          borderBottom: '2px dashed rgba(248, 113, 113, 0.7)',
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'center',
          paddingBottom: 10,
          fontFamily: FONTS.mono,
          fontSize: 20,
          color: '#FCA5A5',
        }}
      >
        TOP DANGER ZONE (YT / TIKTOK / REELS HEADER)
      </div>

      {/* Right action rail (Like / Comment / Share) */}
      <div
        style={{
          position: 'absolute',
          top: 820,
          right: 0,
          width: SAFE_ZONE.width - SAFE_ZONE.right,
          height: SAFE_ZONE.bottom - 820,
          background: 'rgba(245, 158, 11, 0.18)',
          borderLeft: '2px dashed rgba(251, 191, 36, 0.7)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          writingMode: 'vertical-rl',
          fontFamily: FONTS.mono,
          fontSize: 18,
          color: '#FDE68A',
        }}
      >
        RIGHT BUTTON RAIL
      </div>

      {/* Bottom caption / username danger zone */}
      <div
        style={{
          position: 'absolute',
          top: SAFE_ZONE.bottom,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(239, 68, 68, 0.18)',
          borderTop: '2px dashed rgba(248, 113, 113, 0.7)',
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'center',
          paddingTop: 14,
          fontFamily: FONTS.mono,
          fontSize: 20,
          color: '#FCA5A5',
        }}
      >
        BOTTOM DANGER ZONE (ACCOUNT / DESCRIPTION / AUDIO BAR)
      </div>
    </AbsoluteFill>
  );
};
