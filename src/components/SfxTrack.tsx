import React from 'react';
import { Audio, Sequence, staticFile, useVideoConfig } from 'remotion';
import type { SfxCue } from '../types';

export const SfxTrack: React.FC<{
  cues?: SfxCue[];
  duckUnderVoice?: boolean;
}> = ({ cues, duckUnderVoice = true }) => {
  const { fps } = useVideoConfig();
  if (!cues || cues.length === 0) return null;

  const duckFactor = duckUnderVoice ? 0.42 : 0.75;

  return (
    <>
      {cues.map((cue, idx) => {
        const from = Math.max(0, Math.round(cue.sec * fps));
        const vol = Math.min(1, (cue.volume ?? 0.55) * duckFactor);
        return (
          <Sequence key={`${cue.kind}-${idx}-${from}`} from={from} durationInFrames={Math.round(fps * 1.2)}>
            <Audio src={staticFile(`sfx/${cue.kind}.wav`)} volume={vol} />
          </Sequence>
        );
      })}
    </>
  );
};
