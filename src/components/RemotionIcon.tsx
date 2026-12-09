import React, { useEffect, useState } from 'react';
import { Icon as IconifyIcon, iconLoaded, loadIcon } from '@iconify/react';
import { Sparkles } from 'lucide-react';
import { continueRender, delayRender } from 'remotion';

/**
 * Remotion-safe Iconify wrapper: holds headless Chromium via delayRender() until the
 * SVG icon data finishes loading, with a bounded timeout + Lucide fallback offline.
 */
export const RemotionIcon: React.FC<{
  icon: string;
  width?: number;
  height?: number;
  color?: string;
  style?: React.CSSProperties;
}> = ({ icon, width = 48, height = 48, color = '#FFFFFF', style }) => {
  const [status, setStatus] = useState<'ready' | 'loading' | 'fallback'>(() =>
    iconLoaded(icon) ? 'ready' : 'loading',
  );

  useEffect(() => {
    if (iconLoaded(icon)) {
      setStatus('ready');
      return;
    }
    let active = true;
    let settled = false;
    const handle = delayRender(`iconify:${icon}`);
    const finish = (next: 'ready' | 'fallback') => {
      if (settled) return;
      settled = true;
      if (active) setStatus(next);
      continueRender(handle);
    };

    const timer = setTimeout(() => finish('fallback'), 4500);
    loadIcon(icon)
      .then((data) => finish(data ? 'ready' : 'fallback'))
      .catch(() => finish('fallback'));

    return () => {
      active = false;
      clearTimeout(timer);
      if (!settled) {
        settled = true;
        continueRender(handle);
      }
    };
  }, [icon]);

  if (status === 'fallback') {
    return <Sparkles size={width} color={color} style={style} />;
  }
  return <IconifyIcon icon={icon} width={width} height={height} color={color} style={style} />;
};
