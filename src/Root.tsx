import React from 'react';
import { Composition } from 'remotion';
import { CodeLyric } from './compositions/CodeLyric';
import { FacelessExplainer } from './compositions/FacelessExplainer';
import { TalkingHead } from './compositions/TalkingHead';
import { DemoOrganicMotion } from './compositions/DemoOrganicMotion';
import { KineticDiscountDemo, DEMO_DURATION_SEC } from './compositions/KineticDiscountDemo';
import { KineticStyleBoard } from './compositions/KineticStyleBoard';
import { KineticABCShowcase, ABC_DURATION_SEC } from './compositions/KineticABCShowcase';
import type {
  CodeLyricProps,
  FacelessExplainerProps,
  TalkingHeadProps,
} from './types';

const DEFAULT_TALKING: TalkingHeadProps = {
  theme: 'senja-bara',
  durationSec: 8,
  fps: 30,
  cameraPush: false,
  showSafeZones: false,
  behindHead: [{ startSec: 0, endSec: 4, text: 'USIA MUDA', eyebrow: 'ATURAN #01' }],
  overlays: [{ startSec: 0, endSec: 4, type: 'hud-tag', tag: '[ ATURAN #01 ]' }],
  captions: [
    { startSec: 0, endSec: 4, setup: 'Kalian bisa', highlight: 'MULAI SEKARANG' },
    { startSec: 4, endSec: 8, setup: 'Tanpa tunggu', highlight: 'SEMPURNA' },
  ],
  sfx: [
    { sec: 0.1, kind: 'whoosh' },
    { sec: 4.0, kind: 'thud' },
  ],
};

const DEFAULT_EXPLAINER: FacelessExplainerProps = {
  preset: 'obsidian-lavender',
  durationSec: 10,
  fps: 60,
  showSafeZones: false,
  scenes: [
    {
      startSec: 0,
      endSec: 5,
      layout: 'hook',
      eyebrow: 'SHORT-FORM PIPELINE',
      headline: '1 Engine Untuk 3 Platform',
      badge: 'YT SHORTS · TIKTOK · FB REELS',
      caption: 'Semua 9:16 60fps otomatis aman dari tombol UI.',
    },
    {
      startSec: 5,
      endSec: 10,
      layout: 'outro-cta',
      headline: 'Siap Produksi Konsisten',
      centerNode: 'GASPOL.',
      cta: 'SIMPAN · BUAT CLIP PERTAMAMU',
    },
  ],
  sfx: [
    { sec: 0.1, kind: 'whoosh' },
    { sec: 5.0, kind: 'chime' },
  ],
};

const DEFAULT_LYRIC: CodeLyricProps = {
  theme: 'midnight-rose',
  language: 'rust',
  fileName: 'midnight.rs',
  folderPath: 'src',
  branch: 'main*',
  watermark: '@clip-studio',
  durationSec: 10,
  fps: 60,
  showSafeZones: false,
  lines: [
    { startSec: 0.3, endSec: 2.4, code: 'async fn midnight(heart: Heart) {' },
    {
      startSec: 2.6,
      endSec: 5.0,
      code: '  pain.is_never("permanent");',
      diagnostic: { text: '✓ not permanent', tone: 'ok' },
    },
    {
      startSec: 5.2,
      endSec: 7.4,
      code: '  return Err("too quiet tonight");',
      squiggly: 'Err("too quiet tonight")',
      diagnostic: { text: '! hurts', tone: 'error' },
    },
  ],
  outroStartSec: 7.6,
  terminalLogs: [
    { startSec: 7.8, text: 'dev@oled ~/clip (main*) $ cargo run midnight.rs', tone: 'cmd' },
    { startSec: 8.6, text: 'err E0505: cannot drop(memory) while borrowed', tone: 'error' },
  ],
  sfx: [
    { sec: 0.4, kind: 'keystroke' },
    { sec: 7.7, kind: 'chime' },
  ],
};

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="TalkingHead"
        component={TalkingHead}
        width={1080}
        height={1920}
        fps={30}
        durationInFrames={240}
        defaultProps={DEFAULT_TALKING}
        calculateMetadata={({ props }) => {
          const fps = props.fps ?? 30;
          return {
            fps,
            durationInFrames: Math.max(1, Math.round(props.durationSec * fps)),
          };
        }}
      />
      <Composition
        id="KineticABDShowcase"
        component={KineticABCShowcase}
        width={1080}
        height={1920}
        fps={30}
        durationInFrames={Math.round(ABC_DURATION_SEC * 30)}
        defaultProps={{ variant: 'ABD' as const }}
      />
      <Composition
        id="KineticABCShowcase"
        component={KineticABCShowcase}
        width={1080}
        height={1920}
        fps={30}
        durationInFrames={Math.round(ABC_DURATION_SEC * 30)}
        defaultProps={{ variant: 'ABC' as const }}
      />
      <Composition
        id="KineticStyleBoard"
        component={KineticStyleBoard}
        width={1080}
        height={1920}
        fps={30}
        durationInFrames={4}
      />
      <Composition
        id="KineticDiscountDemo"
        component={KineticDiscountDemo}
        width={1080}
        height={1920}
        fps={30}
        durationInFrames={Math.round(DEMO_DURATION_SEC * 30)}
      />
      <Composition
        id="DemoOrganicMotion"
        component={DemoOrganicMotion}
        width={1080}
        height={1920}
        fps={30}
        durationInFrames={360}
      />
      <Composition
        id="FacelessExplainer"
        component={FacelessExplainer}
        width={1080}
        height={1920}
        fps={60}
        durationInFrames={600}
        defaultProps={DEFAULT_EXPLAINER}
        calculateMetadata={({ props }) => {
          const fps = props.fps ?? 60;
          return {
            fps,
            durationInFrames: Math.max(1, Math.round(props.durationSec * fps)),
          };
        }}
      />
      <Composition
        id="CodeLyric"
        component={CodeLyric}
        width={1080}
        height={1920}
        fps={60}
        durationInFrames={600}
        defaultProps={DEFAULT_LYRIC}
        calculateMetadata={({ props }) => {
          const fps = props.fps ?? 60;
          return {
            fps,
            durationInFrames: Math.max(1, Math.round(props.durationSec * fps)),
          };
        }}
      />
    </>
  );
};
