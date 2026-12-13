export type SfxKind =
  | 'whoosh'
  | 'pop'
  | 'click'
  | 'tick'
  | 'thud'
  | 'chime'
  | 'glitch'
  | 'sparkle'
  | 'keystroke'
  | 'heartbeat'
  | 'flatline'
  | 'riser'
  | 'slam';

export interface SfxCue {
  sec: number;
  kind: SfxKind;
  volume?: number;
}

export interface WordToken {
  word: string;
  startSec: number;
  endSec: number;
  emphasis?: boolean;
  tone?: 'neutral' | 'accent' | 'warn' | 'danger' | 'positive';
}

export interface CaptionPhrase {
  startSec: number;
  endSec: number;
  setup?: string;
  highlight?: string;
  words?: WordToken[];
  badge?: string;
  mood?: SceneMood;
}

export type TalkingHeadThemeId =
  | 'swiss-amber'
  | 'editorial-ivory'
  | 'cobalt-studio'
  | 'monochrome-ink'
  | 'noir-crimson'
  | 'clean-citrus'
  | 'fresh-bounce'
  | 'arcade-pixel';

export type SceneMood = 'neutral' | 'tension' | 'danger' | 'victory';

export type TransitionStyle =
  | 'color-sweep'
  | 'iris-portal'
  | 'shutter-split'
  | 'whip-slide'
  | 'wipe-up'
  | 'wipe-right'
  | 'iris-pop'
  | 'split-curtain'
  | 'paper-slide'
  | 'whip-zoom'
  | 'fade';

export interface BehindHeadBeat {
  startSec: number;
  endSec: number;
  text: string;
  lines?: string[];
  eyebrow?: string;
  y?: number;
  xOffset?: number;
  align?: 'left' | 'center' | 'right';
  fontSize?: number;
  mood?: SceneMood;
}

export interface CameraBeat {
  startSec: number;
  endSec: number;
  mode: 'punch-in' | 'impact-shake' | 'zoom-out' | 'whip-blur' | 'slow-drift';
  intensity?: number;
}

export interface ForegroundWindow {
  src: string;
  startSec: number;
  endSec: number;
}

export type IconName =
  | 'heart'
  | 'activity'
  | 'alert'
  | 'stethoscope'
  | 'bike'
  | 'no-smoke'
  | 'flame'
  | 'timer'
  | 'trophy'
  | 'shield'
  | 'scan'
  | 'zap'
  | 'coffee'
  | 'trending'
  | 'quote'
  | 'bell'
  | 'check'
  | 'x';

export interface OverlayBeat {
  startSec: number;
  endSec: number;
  mood?: SceneMood;
  transition?: TransitionStyle;
  suppressCaptions?: boolean;
  surface?: 'paper' | 'white' | 'emerald' | 'dark';
  propSrc?: string;
  bgSrc?: string;
  lottieSrc?: string;
  iconifyIcon?: string;
  leftIcon?: string;
  rightIcon?: string;
  prefix?: string;
  ribbonColors?: [string, string];
  anchorX?: number;
  anchorY?: number;
  targetX?: number;
  targetY?: number;
  strikeText?: boolean;
  snapProp?: boolean;
  type:
    | 'hud-tag'
    | 'cutaway-card'
    | 'ios-toggle'
    | 'progress-card'
    | 'health-bar'
    | 'bento-compare'
    | 'toast'
    | 'ecg-collapse'
    | 'xray-vs-spiro'
    | 'stat-slam'
    | 'stopwatch-victory'
    | 'floating-stamp'
    | 'quote-highlight'
    | 'broken-habit'
    | 'verdict-scale'
    | 'growth-chart'
    | 'timeline-journey'
    | 'notif-stack'
    | 'voice-wave'
    | 'kinetic-callout'
    | 'prop-float'
    | 'keynote-prop-stage'
    | 'ecg-ribbon'
    | 'pixel-stamina'
    | 'cursor-verdict'
    | 'victory-pip-stage'
    | 'cinema-road-story'
    | 'cinema-torn-quote'
    | 'cinema-rack-gauge'
    | 'cinema-radiology-verdict'
    | 'cinema-victory-track'
    | 'editorial-ticker'
    | 'editorial-pointer'
    | 'editorial-elevation'
    | 'editorial-paper-quote'
    | 'editorial-rack-dial'
    | 'editorial-xray-film'
    | 'editorial-habit-break'
    | 'editorial-victory-chrono'
    | 'world-cycling-collapse'
    | 'world-warm-tea'
    | 'world-oxygen-drain'
    | 'world-xray-scanner'
    | 'world-marathon-tape'
    | 'adaptive-myth-buster'
    | 'adaptive-stat-impact'
    | 'adaptive-story-quote'
    | 'adaptive-process-flow'
    | 'adaptive-meter-shift'
    | 'adaptive-duel-compare'
    | 'anim-dan-koe'
    | 'anim-minimal-steps'
    | 'anim-minimal-graph'
    | 'anim-exploded-breakdown'
    | 'anim-kurzgesagt'
    | 'anim-life-milestone'
    | 'anim-hourglass-meaning'
    | 'anim-digital-shelf'
    | 'anim-stomach-acid'
    | 'anim-meal-clock'
    | 'anim-earth-bed'
    | 'anim-dystopia-books'
    | 'anim-iqra-timeline'
    | 'anim-cake-lab'
    | 'anim-cake-why'
    | 'anim-gobekli-pillar'
    | 'anim-archaeology-timeline';
  title?: string;
  subtitle?: string;
  tag?: string;
  icon?: IconName;
  visual?: 'route' | 'gauge' | 'no-smoke' | 'lungs' | 'circle' | 'bar' | 'battery' | 'heart' | 'brain';
  fromNum?: number;
  toNum?: number;
  unit?: string;
  peakBpm?: number;
  flatlineAtFrac?: number;
  floating?: boolean;
  position?: 'top-left' | 'top-right' | 'mid-left' | 'mid-right' | 'lower-center';
  tilt?: number;
  targetTime?: string;
  timelineLabel?: string;
  highlightPhrase?: string;
  author?: string;
  leftTitle?: string;
  leftDetail?: string;
  rightTitle?: string;
  rightDetail?: string;
  points?: Array<{ label: string; value: number }>;
  items?: Array<{
    label: string;
    value?: number;
    status?: 'off' | 'on' | 'strike' | 'bad' | 'good';
    detail?: string;
    time?: string;
    icon?: string;
  }>;
  heartsTotal?: number;
  heartsRemaining?: number;
  showPip?: boolean;
}

export type TalkingHeadProps = {
  theme: TalkingHeadThemeId;
  durationSec: number;
  fps?: number;
  videoSrc?: string;
  foregroundMaskSrc?: string;
  foregroundWindows?: ForegroundWindow[];
  audioSrc?: string;
  bgm?: { src: string; volume?: number };
  showSafeZones?: boolean;
  cameraPush?: boolean;
  cameraBeats?: CameraBeat[];
  behindHead?: BehindHeadBeat[];
  overlays?: OverlayBeat[];
  captions?: CaptionPhrase[];
  sfx?: SfxCue[];
};

export type ExplainerPresetId =
  | 'obsidian-lavender'
  | 'midnight-amber'
  | 'slate-emerald'
  | 'void-cyan'
  | 'espresso-coral';

export interface ExplainerScene {
  startSec: number;
  endSec: number;
  layout:
    | 'hook'
    | 'grid-problem'
    | 'split-compare'
    | 'node-diagram'
    | 'scan-reveal'
    | 'terminal-demo'
    | 'checklist'
    | 'outro-cta';
  eyebrow?: string;
  headline: string;
  subheadline?: string;
  accentWord?: string;
  badge?: string;
  caption?: string;
  cards?: Array<{
    title: string;
    detail?: string;
    status?: 'ok' | 'error' | 'accent';
    tag?: string;
  }>;
  left?: { title: string; points: string[]; tone?: 'bad' | 'neutral' };
  right?: { title: string; points: string[]; tone?: 'good' | 'accent' };
  centerNode?: string;
  nodes?: string[];
  terminal?: {
    command: string;
    output: string[];
    statusText?: string;
  };
  cta?: string;
}

export type FacelessExplainerProps = {
  preset?: ExplainerPresetId;
  customColors?: {
    bg: string;
    accent: string;
  };
  durationSec: number;
  fps?: number;
  audioSrc?: string;
  bgm?: { src: string; volume?: number };
  showSafeZones?: boolean;
  scenes: ExplainerScene[];
  sfx?: SfxCue[];
};

export type CodeLyricThemeId =
  | 'midnight-rose'
  | 'neon-violet'
  | 'amber-lofi'
  | 'ice-noir'
  | 'emerald-terminal'
  | 'crimson-pulse';

export type CodeLanguage = 'typescript' | 'python' | 'rust' | 'cpp' | 'swift';

export interface CodeLyricLine {
  startSec: number;
  endSec: number;
  code: string;
  diagnostic?: {
    text: string;
    tone: 'error' | 'warn' | 'ok' | 'info';
  };
  squiggly?: string;
}

export interface TerminalLog {
  startSec: number;
  text: string;
  tone?: 'cmd' | 'warn' | 'error' | 'ok' | 'muted';
}

export type CodeLyricProps = {
  theme: CodeLyricThemeId;
  language: CodeLanguage;
  fileName: string;
  folderPath?: string;
  branch?: string;
  watermark?: string;
  durationSec: number;
  fps?: number;
  audioSrc?: string;
  audioStartSec?: number;
  showSafeZones?: boolean;
  lines: CodeLyricLine[];
  terminalLogs?: TerminalLog[];
  outroStartSec?: number;
  sfx?: SfxCue[];
};
