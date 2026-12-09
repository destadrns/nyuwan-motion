import React from 'react';
import { Audio, Sequence, interpolate, staticFile, useVideoConfig } from 'remotion';
import type { AmbientBedConfig, SfxCue } from '../types';

const resolveAudioSrc = (src?: string, kind?: string) => {
  if (src) {
    if (src.startsWith('http://') || src.startsWith('https://') || src.startsWith('data:')) return src;
    return staticFile(src.replace(/^\/+/, ''));
  }
  if (kind) return staticFile(`sfx/${kind}.wav`);
  return undefined;
};

export const SfxTrack: React.FC<{
  cues?: SfxCue[];
  duckUnderVoice?: boolean;
}> = ({ cues, duckUnderVoice = true }) => {
  const { fps } = useVideoConfig();
  if (!cues || cues.length === 0) return null;

  const duckFactor = duckUnderVoice ? 0.44 : 0.78;

  return (
    <>
      {cues.map((cue, idx) => {
        const audioUrl = resolveAudioSrc(cue.src, cue.kind);
        if (!audioUrl) return null;
        const from = Math.max(0, Math.round(cue.sec * fps));
        const dur = Math.max(12, Math.round(fps * (cue.durationSec ?? 1.8)));
        const vol = Math.min(1, (cue.volume ?? 0.55) * duckFactor);
        return (
          <Sequence key={`${cue.kind ?? cue.src}-${idx}-${from}`} from={from} durationInFrames={dur}>
            <Audio src={audioUrl} volume={vol} />
          </Sequence>
        );
      })}
    </>
  );
};

/**
 * Subtle loopable mood background bed (auto-fades cleanly in/out, sits quietly under speech).
 */
export const AmbientBedTrack: React.FC<{
  bed?: AmbientBedConfig;
}> = ({ bed }) => {
  const { fps, durationInFrames } = useVideoConfig();
  const audioUrl = resolveAudioSrc(bed?.src, bed?.kind);
  if (!audioUrl) return null;

  const baseVol = Math.min(0.32, Math.max(0.02, bed?.volume ?? 0.12));
  const fadeIn = Math.round(fps * 0.6);
  const fadeOut = Math.round(fps * 0.8);

  return (
    <Audio
      src={audioUrl}
      loop
      volume={(f) => {
        const inEnv = interpolate(f, [0, fadeIn], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
        const outEnv = interpolate(f, [durationInFrames - fadeOut, durationInFrames], [1, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });
        return baseVol * inEnv * outEnv;
      }}
    />
  );
};
