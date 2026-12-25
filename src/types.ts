export type SfxKind =
  // Core Universal (13)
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
  | 'slam'
  // Editorial / Documentary / Archival (7)
  | 'paper_flip'
  | 'paper_tear'
  | 'shutter_snap'
  | 'typewriter_clack'
  | 'marker_scribble'
  | 'clock_tick'
  | 'vinyl_drop'
  // Cartoon / Stick-Figure / Pop (6)
  | 'boing'
  | 'cartoon_zip'
  | 'bubble_pop'
  | 'woodblock'
  | 'comedy_ding'
  | 'whip_crack'
  // Cosmic / Kurzgesagt / Science (6)
  | 'cosmic_swell'
  | 'crystal_chime'
  | 'laser_sweep'
  | 'sonar_ping'
  | 'orbit_pulse'
  | 'star_twinkle'
  // Tech / Finance / 3D Breakdown (6)
  | 'glass_tap'
  | 'coin_clink'
  | 'cash_register'
  | 'servo_slide'
  | 'notif_double'
  | 'radar_scan'
  // Retro / Minecraft Voxel / Low-Poly (5)
  | 'pixel_coin'
  | 'voxel_place'
  | 'retro_powerup'
  | 'pixel_jump'
  | 'crt_static'
  // Drama / Tension / Verdict (5)
  | 'sub_boom'
  | 'reverse_cymbal'
  | 'tension_sting'
  | 'glass_shatter'
  | 'deep_whoosh';

export type AmbientBedKind =
  | 'bed_lofi_warm'
  | 'bed_cosmic_drone'
  | 'bed_tension_pulse'
  | 'bed_editorial_room'
  | 'bed_documentary_marimba'
  | 'bed_comedy_pizzicato'
  | 'bed_emotional_piano'
  | 'bed_cyber_synth'
  | 'bed_retro_chiptune'
  | 'bed_cinematic_strings'
  | 'bed_jazz_cafe'
  | 'bed_dark_thriller';

export interface SfxCue {
  sec: number;
  kind?: SfxKind;
  src?: string;
  volume?: number;
  durationSec?: number;
}

export interface AmbientBedConfig {
  kind?: AmbientBedKind;
  src?: string;
  volume?: number;
}

export type CaptionStyle =
  | 'auto'
  | 'calm-clean'
  | 'calm-serif'
  | 'calm-underline'
  | 'bold-pop'
  | 'editorial-serif'
  | 'glass-pill'
  | 'karaoke-box'
  | 'kinetic-minimal'
  | 'pixel-arcade';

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
  | 'senja-bara'
  | 'arsip-kertas'
  | 'bahari-malam'
  | 'kunyit-hangat'
  | 'pandan-tenang'
  | 'kurzgesagt-cosmos'
  | 'cartoon-pop';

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
  /** Local time of the visual event, in seconds from startSec. */
  cueSec?: number;
  contextReason?: string;
  startSec: number;
  endSec: number;
  mood?: SceneMood;
  transition?: TransitionStyle;
  suppressCaptions?: boolean;
  surface?: 'paper' | 'white' | 'emerald' | 'dark';
  propSrc?: string;
  bgSrc?: string;
  clipSrc?: string;
  lottieSrc?: string;
  query?: string;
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
    | 'adaptive-shutter-freeze'
    | 'adaptive-road-reenactment'
    | 'adaptive-absurd-filmstrip'
    | 'adaptive-playoff-gate'
    | 'adaptive-scouting-paper'
    | 'adaptive-tunnel-fork'
    | 'adaptive-duel-compare'
    | 'adaptive-clip-cutaway'
    | 'adaptive-editorial-stage'
    | 'living-search-scan'
    | 'living-rule-breaker'
    | 'living-lottie-stage'
    | 'living-lottie-badge'
    | 'living-chat-convo'
    | 'living-news-reel'
    | 'living-score-race'
    | 'living-mind-map'
    | 'narrative-journey-path'
    | 'narrative-morph-shift'
    | 'narrative-doc-annotate'
    | 'kinetic-word-flash'
    | 'kinetic-rack-focus'
    | 'kinetic-editorial-roll'
    | 'studio-broll-kinetic'
    | 'studio-fluid-clay'
    | 'scene-sleepy-cup'
    | 'scene-cafe-order'
    | 'scene-donut-clock'
    | 'studio-editorial-collage'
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
    | 'anim-audience-stage'
    | 'anim-earth-bed'
    | 'anim-dystopia-books'
    | 'anim-iqra-timeline'
    | 'anim-cake-lab'
    | 'anim-cake-why'
    | 'anim-gobekli-pillar'
    | 'anim-archaeology-timeline'
    | 'anim-ultraman-timer'
    | 'anim-lactic-flush';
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

export interface WatermarkConfig {
  src?: string;
  text?: string;
  position?: 'top-left' | 'top-center' | 'above-caption' | 'center';
  opacity?: number;
  size?: number;
  fontSize?: number;
  rounded?: boolean;
}

export type TalkingHeadProps = {
  theme: TalkingHeadThemeId;
  captionStyle?: CaptionStyle;
  durationSec: number;
  fps?: number;
  videoSrc?: string;
  foregroundMaskSrc?: string;
  foregroundWindows?: ForegroundWindow[];
  audioSrc?: string;
  bgBed?: AmbientBedConfig;
  bgm?: { src: string; volume?: number };
  watermark?: WatermarkConfig;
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
  watermark?: WatermarkConfig;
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
