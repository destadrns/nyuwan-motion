import { loadFont as loadDisplay } from '@remotion/google-fonts/BricolageGrotesque';
import { loadFont as loadCaptionBold } from '@remotion/google-fonts/Montserrat';
import { loadFont as loadSans } from '@remotion/google-fonts/PlusJakartaSans';
import { cancelRender, continueRender, delayRender, staticFile } from 'remotion';
import { loadFont as loadCalmSerif } from '@remotion/google-fonts/Lora';
import { loadFont as loadJetBrains } from '@remotion/google-fonts/JetBrainsMono';
import { loadFont as loadSerif } from '@remotion/google-fonts/Fraunces';
import { loadFont as loadCondensed } from '@remotion/google-fonts/Oswald';
import { loadFont as loadPixel } from '@remotion/google-fonts/PressStart2P';
import type {
  CodeLyricThemeId,
  ExplainerPresetId,
  SceneMood,
  TalkingHeadThemeId,
} from './types';

const calmFamily = 'DM Sans';
if (typeof document !== 'undefined') {
  const handle = delayRender('Loading DM Sans');
  const face = new FontFace(calmFamily, 'url("' + staticFile('fonts/dm-sans/DM-Sans.ttf') + '")', { weight: '100 1000' });
  document.fonts.add(face);
  face.load().then(() => continueRender(handle)).catch(cancelRender);
}

export const FONTS = {
  display: loadDisplay('normal', { weights: ['700', '800'], subsets: ['latin'] }).fontFamily,
  captionBold: loadCaptionBold('normal', { weights: ['800', '900'], subsets: ['latin'] }).fontFamily,
  sans: loadSans('normal', { weights: ['500', '600', '700', '800'], subsets: ['latin'] }).fontFamily,
  calm: calmFamily,
  calmSerif: loadCalmSerif('normal', { weights: ['500', '600', '700'], subsets: ['latin'] }).fontFamily,
  calmSerifItalic: loadCalmSerif('italic', { weights: ['500', '600', '700'], subsets: ['latin'] }).fontFamily,
  mono: loadJetBrains('normal', { weights: ['500', '700', '800'], subsets: ['latin'] }).fontFamily,
  serif: loadSerif('italic', { weights: ['700', '800'], subsets: ['latin'] }).fontFamily,
  condensed: loadCondensed('normal', { weights: ['600', '700'], subsets: ['latin'] }).fontFamily,
  pixel: loadPixel('normal', { weights: ['400'], subsets: ['latin'] }).fontFamily,
};

export const SAFE_ZONE = {
  width: 1080,
  height: 1920,
  top: 170,
  bottom: 1560,
  left: 64,
  right: 910,
  contentWidth: 846,
};

export interface TalkingHeadTheme {
  id: TalkingHeadThemeId;
  isLight: boolean;
  bg: string;
  cutawayBg: string;
  surface: string;
  surfaceBorder: string;
  text: string;
  inkOnCard: string;
  muted: string;
  accent: string;
  accentSoft: string;
  secondary: string;
  danger: string;
  victory: string;
  displayFont: string;
  bodyFont: string;
  monoFont: string;
  captionY: number;
  radius: number;
  pixelMode: boolean;
}

export const TALKING_HEAD_THEMES: Record<TalkingHeadThemeId, TalkingHeadTheme> = {
  'swiss-amber': {
    id: 'swiss-amber',
    isLight: false,
    bg: '#0D1016',
    cutawayBg: 'radial-gradient(circle at 46% 34%, #1B212C 0%, #0D1016 62%, #07090D 100%)',
    surface: 'rgba(17, 21, 29, 0.92)',
    surfaceBorder: 'rgba(245, 158, 11, 0.42)',
    text: '#F7F3EA',
    inkOnCard: '#F7F3EA',
    muted: '#B5BAC4',
    accent: '#E9A84C',
    accentSoft: 'rgba(233, 168, 76, 0.24)',
    secondary: '#E9C46A',
    danger: '#E63946',
    victory: '#2A9D8F',
    displayFont: FONTS.display,
    bodyFont: FONTS.sans,
    monoFont: FONTS.mono,
    captionY: 1215,
    radius: 20,
    pixelMode: false,
  },
  'editorial-ivory': {
    id: 'editorial-ivory',
    isLight: true,
    bg: '#F4EFE6',
    cutawayBg: 'radial-gradient(circle at 50% 30%, #FAF6EE 0%, #F1E9DC 68%, #E6DCCB 100%)',
    surface: '#FFFDF8',
    surfaceBorder: 'rgba(20, 20, 19, 0.18)',
    text: '#141413',
    inkOnCard: '#141413',
    muted: '#57534E',
    accent: '#D9381E',
    accentSoft: 'rgba(217, 56, 30, 0.16)',
    secondary: '#EAB308',
    danger: '#DC2626',
    victory: '#059669',
    displayFont: FONTS.display,
    bodyFont: FONTS.sans,
    monoFont: FONTS.mono,
    captionY: 1215,
    radius: 16,
    pixelMode: false,
  },
  'cobalt-studio': {
    id: 'cobalt-studio',
    isLight: false,
    bg: '#081121',
    cutawayBg: 'radial-gradient(circle at 46% 36%, #12264A 0%, #091326 60%, #040914 100%)',
    surface: 'rgba(11, 22, 43, 0.92)',
    surfaceBorder: 'rgba(251, 191, 36, 0.42)',
    text: '#F8FAFC',
    inkOnCard: '#F8FAFC',
    muted: '#94A3B8',
    accent: '#FBBF24',
    accentSoft: 'rgba(251, 191, 36, 0.24)',
    secondary: '#38BDF8',
    danger: '#F43F5E',
    victory: '#34D399',
    displayFont: FONTS.display,
    bodyFont: FONTS.sans,
    monoFont: FONTS.mono,
    captionY: 1215,
    radius: 22,
    pixelMode: false,
  },
  'monochrome-ink': {
    id: 'monochrome-ink',
    isLight: false,
    bg: '#09090B',
    cutawayBg: 'radial-gradient(circle at 50% 36%, #1C1C21 0%, #0B0B0E 64%, #050507 100%)',
    surface: 'rgba(18, 18, 22, 0.94)',
    surfaceBorder: 'rgba(245, 245, 244, 0.2)',
    text: '#F5F5F4',
    inkOnCard: '#F5F5F4',
    muted: '#A1A1AA',
    accent: '#EAB308',
    accentSoft: 'rgba(234, 179, 8, 0.22)',
    secondary: '#D4D4D8',
    danger: '#EF4444',
    victory: '#22C55E',
    displayFont: FONTS.display,
    bodyFont: FONTS.sans,
    monoFont: FONTS.mono,
    captionY: 1215,
    radius: 14,
    pixelMode: false,
  },
  'senja-bara': {
    id: 'senja-bara',
    isLight: false,
    bg: '#140B09',
    cutawayBg: 'radial-gradient(circle at 48% 34%, #2B1510 0%, #140B09 60%, #0A0605 100%)',
    surface: 'rgba(26, 15, 12, 0.90)',
    surfaceBorder: 'rgba(232, 90, 52, 0.42)',
    text: '#FBF5EC',
    inkOnCard: '#FBF5EC',
    muted: '#C9B4A6',
    accent: '#E85A34',
    accentSoft: 'rgba(232, 90, 52, 0.22)',
    secondary: '#E2AF34',
    danger: '#D94330',
    victory: '#5FA882',
    displayFont: FONTS.display,
    bodyFont: FONTS.sans,
    monoFont: FONTS.mono,
    captionY: 1320,
    radius: 10,
    pixelMode: false,
  },
  'arsip-kertas': {
    id: 'arsip-kertas',
    isLight: true,
    bg: '#16110C',
    cutawayBg: 'radial-gradient(circle at 50% 32%, #FAF4E8 0%, #F1E6D4 65%, #E3D4BC 100%)',
    surface: '#FFFBF2',
    surfaceBorder: 'rgba(201, 122, 43, 0.36)',
    text: '#1B140E',
    inkOnCard: '#1B140E',
    muted: '#6B5A49',
    accent: '#C97A2B',
    accentSoft: 'rgba(201, 122, 43, 0.16)',
    secondary: '#E85A34',
    danger: '#B83824',
    victory: '#4E8C6C',
    displayFont: FONTS.display,
    bodyFont: FONTS.sans,
    monoFont: FONTS.mono,
    captionY: 1300,
    radius: 8,
    pixelMode: false,
  },
  'bahari-malam': {
    id: 'bahari-malam',
    isLight: false,
    bg: '#081115',
    cutawayBg: 'radial-gradient(circle at 46% 34%, #10252C 0%, #081115 62%, #050A0D 100%)',
    surface: 'rgba(11, 24, 29, 0.90)',
    surfaceBorder: 'rgba(72, 169, 166, 0.42)',
    text: '#F3ECE1',
    inkOnCard: '#F3ECE1',
    muted: '#9FB6B8',
    accent: '#48A9A6',
    accentSoft: 'rgba(72, 169, 166, 0.22)',
    secondary: '#E2AF34',
    danger: '#D9534F',
    victory: '#5FA882',
    displayFont: FONTS.display,
    bodyFont: FONTS.sans,
    monoFont: FONTS.mono,
    captionY: 1320,
    radius: 8,
    pixelMode: false,
  },
  'kunyit-hangat': {
    id: 'kunyit-hangat',
    isLight: false,
    bg: '#120F09',
    cutawayBg: 'radial-gradient(circle at 50% 34%, #261E11 0%, #120F09 62%, #090704 100%)',
    surface: 'rgba(24, 19, 11, 0.90)',
    surfaceBorder: 'rgba(226, 175, 52, 0.42)',
    text: '#FBF6EC',
    inkOnCard: '#120F09',
    muted: '#C8B99C',
    accent: '#E2AF34',
    accentSoft: 'rgba(226, 175, 52, 0.22)',
    secondary: '#E85A34',
    danger: '#D9534F',
    victory: '#5FA882',
    displayFont: FONTS.display,
    bodyFont: FONTS.sans,
    monoFont: FONTS.mono,
    captionY: 1215,
    radius: 10,
    pixelMode: false,
  },
  'pandan-tenang': {
    id: 'pandan-tenang',
    isLight: false,
    bg: '#0A130F',
    cutawayBg: 'radial-gradient(circle at 48% 36%, #13261D 0%, #0A130F 62%, #050A08 100%)',
    surface: 'rgba(13, 25, 19, 0.90)',
    surfaceBorder: 'rgba(95, 168, 130, 0.42)',
    text: '#F5F3EC',
    inkOnCard: '#0A130F',
    muted: '#A8BFB1',
    accent: '#5FA882',
    accentSoft: 'rgba(95, 168, 130, 0.20)',
    secondary: '#E2AF34',
    danger: '#D9534F',
    victory: '#7BC49D',
    displayFont: FONTS.display,
    bodyFont: FONTS.sans,
    monoFont: FONTS.mono,
    captionY: 1215,
    radius: 10,
    pixelMode: false,
  },
  'kurzgesagt-cosmos': {
    id: 'kurzgesagt-cosmos',
    isLight: false,
    bg: '#120B38',
    cutawayBg: 'linear-gradient(172deg, #160D45 0%, #0E0833 54%, #1E1154 100%)',
    surface: 'rgba(24, 16, 68, 0.92)',
    surfaceBorder: 'rgba(56, 189, 248, 0.48)',
    text: '#FFFFFF',
    inkOnCard: '#FFFFFF',
    muted: '#C7D2FE',
    accent: '#FF4D8D',
    accentSoft: 'rgba(255, 77, 141, 0.24)',
    secondary: '#38BDF8',
    danger: '#FF3B5C',
    victory: '#22C55E',
    displayFont: FONTS.display,
    bodyFont: FONTS.sans,
    monoFont: FONTS.mono,
    captionY: 1215,
    radius: 26,
    pixelMode: false,
  },
  'cartoon-pop': {
    id: 'cartoon-pop',
    isLight: false,
    bg: '#162B54',
    cutawayBg: 'linear-gradient(170deg, #1E3A73 0%, #152850 56%, #0F1D3A 100%)',
    surface: '#FFFFFF',
    surfaceBorder: 'rgba(250, 204, 21, 0.65)',
    text: '#FFFFFF',
    inkOnCard: '#111827',
    muted: '#BAE6FD',
    accent: '#FF5A36',
    accentSoft: 'rgba(255, 90, 54, 0.24)',
    secondary: '#FACC15',
    danger: '#F43F5E',
    victory: '#22C55E',
    displayFont: FONTS.display,
    bodyFont: FONTS.sans,
    monoFont: FONTS.mono,
    captionY: 1215,
    radius: 26,
    pixelMode: false,
  },
};

export function resolveMoodColors(theme: TalkingHeadTheme, mood: SceneMood = 'neutral') {
  if (mood === 'danger') {
    return {
      accent: theme.danger,
      glow: 'rgba(239, 68, 68, 0.34)',
      stageBg: 'radial-gradient(circle at 46% 38%, #340810 0%, #100407 58%, #050203 100%)',
      secondary: '#FCA5A5',
      ink: '#FFFFFF',
      cardBg: 'rgba(22, 6, 10, 0.92)',
    };
  }
  if (mood === 'victory') {
    return {
      accent: '#F5C56B',
      glow: 'rgba(245, 197, 107, 0.34)',
      stageBg: 'radial-gradient(circle at 46% 36%, #1D2616 0%, #0C120E 58%, #050807 100%)',
      secondary: theme.victory,
      ink: '#F8FAFC',
      cardBg: 'rgba(13, 22, 18, 0.92)',
    };
  }
  if (mood === 'tension') {
    return {
      accent: '#F59E0B',
      glow: 'rgba(245, 158, 11, 0.3)',
      stageBg: 'radial-gradient(circle at 46% 36%, #261B0D 0%, #0E0C0A 60%, #060505 100%)',
      secondary: '#FDE68A',
      ink: '#FAF8F5',
      cardBg: 'rgba(22, 16, 10, 0.92)',
    };
  }
  return {
    accent: theme.accent,
    glow: theme.accentSoft,
    stageBg: theme.cutawayBg,
    secondary: theme.secondary,
    ink: theme.text,
    cardBg: theme.surface,
  };
}

export interface ExplainerPalette {
  bg: string;
  surface: string;
  accent: string;
  accentGlow: string;
  text: string;
  muted: string;
  ok: string;
  error: string;
  lampTint: string;
}

export const EXPLAINER_PRESETS: Record<ExplainerPresetId, ExplainerPalette> = {
  'obsidian-lavender': {
    bg: '#09080E',
    surface: '#141220',
    accent: '#A78BFA',
    accentGlow: 'rgba(167, 139, 250, 0.32)',
    text: '#F8FAFC',
    muted: '#A1A1B5',
    ok: '#34D399',
    error: '#FB7185',
    lampTint: 'rgba(196, 181, 253, 0.24)',
  },
  'midnight-amber': {
    bg: '#0A0907',
    surface: '#171410',
    accent: '#F59E0B',
    accentGlow: 'rgba(245, 158, 11, 0.3)',
    text: '#FAFAF9',
    muted: '#A8A29E',
    ok: '#4ADE80',
    error: '#F87171',
    lampTint: 'rgba(251, 191, 36, 0.24)',
  },
  'slate-emerald': {
    bg: '#070D0B',
    surface: '#0F1C17',
    accent: '#34D399',
    accentGlow: 'rgba(52, 211, 153, 0.28)',
    text: '#F0FDF4',
    muted: '#9CA3AF',
    ok: '#4ADE80',
    error: '#FB7185',
    lampTint: 'rgba(52, 211, 153, 0.22)',
  },
  'void-cyan': {
    bg: '#060A10',
    surface: '#0E1724',
    accent: '#38BDF8',
    accentGlow: 'rgba(56, 189, 248, 0.3)',
    text: '#F0F9FF',
    muted: '#94A3B8',
    ok: '#34D399',
    error: '#F43F5E',
    lampTint: 'rgba(56, 189, 248, 0.22)',
  },
  'espresso-coral': {
    bg: '#0E0909',
    surface: '#1C1313',
    accent: '#FB7185',
    accentGlow: 'rgba(251, 113, 133, 0.3)',
    text: '#FFF1F2',
    muted: '#B59D9F',
    ok: '#34D399',
    error: '#EF4444',
    lampTint: 'rgba(251, 113, 133, 0.22)',
  },
};

export function resolveExplainerPalette(
  preset: ExplainerPresetId = 'obsidian-lavender',
  custom?: { bg: string; accent: string },
): ExplainerPalette {
  const base = EXPLAINER_PRESETS[preset] ?? EXPLAINER_PRESETS['obsidian-lavender'];
  if (!custom) return base;
  return {
    ...base,
    bg: custom.bg,
    accent: custom.accent,
    accentGlow: `${custom.accent}4D`,
    lampTint: `${custom.accent}38`,
  };
}

export interface CodeLyricPalette {
  bg: string;
  windowBg: string;
  border: string;
  activeLine: string;
  accent: string;
  keyword: string;
  string: string;
  fn: string;
  comment: string;
  type: string;
  text: string;
  cursor: string;
  gutter: string;
}

export const CODE_LYRIC_THEMES: Record<CodeLyricThemeId, CodeLyricPalette> = {
  'midnight-rose': {
    bg: '#000000',
    windowBg: '#09090E',
    border: 'rgba(244, 63, 94, 0.28)',
    activeLine: 'rgba(244, 63, 94, 0.14)',
    accent: '#FB7185',
    keyword: '#F472B6',
    string: '#FDA4AF',
    fn: '#93C5FD',
    comment: '#64748B',
    type: '#FCD34D',
    text: '#F1F5F9',
    cursor: '#FFE4E6',
    gutter: '#F43F5E',
  },
  'neon-violet': {
    bg: '#000000',
    windowBg: '#090812',
    border: 'rgba(167, 139, 250, 0.3)',
    activeLine: 'rgba(139, 92, 246, 0.16)',
    accent: '#A78BFA',
    keyword: '#C084FC',
    string: '#67E8F9',
    fn: '#60A5FA',
    comment: '#6B7280',
    type: '#F472B6',
    text: '#F8FAFC',
    cursor: '#DDD6FE',
    gutter: '#8B5CF6',
  },
  'amber-lofi': {
    bg: '#000000',
    windowBg: '#0C0A07',
    border: 'rgba(245, 158, 11, 0.28)',
    activeLine: 'rgba(245, 158, 11, 0.14)',
    accent: '#FBBF24',
    keyword: '#F59E0B',
    string: '#FDE68A',
    fn: '#FB923C',
    comment: '#78716C',
    type: '#A3E635',
    text: '#FAFAF9',
    cursor: '#FEF3C7',
    gutter: '#F59E0B',
  },
  'ice-noir': {
    bg: '#000000',
    windowBg: '#060A10',
    border: 'rgba(56, 189, 248, 0.28)',
    activeLine: 'rgba(56, 189, 248, 0.15)',
    accent: '#38BDF8',
    keyword: '#7DD3FC',
    string: '#A5F3FC',
    fn: '#818CF8',
    comment: '#64748B',
    type: '#C4B5FD',
    text: '#F0F9FF',
    cursor: '#E0F2FE',
    gutter: '#38BDF8',
  },
  'emerald-terminal': {
    bg: '#000000',
    windowBg: '#050C09',
    border: 'rgba(52, 211, 153, 0.28)',
    activeLine: 'rgba(16, 185, 129, 0.15)',
    accent: '#34D399',
    keyword: '#10B981',
    string: '#A7F3D0',
    fn: '#38BDF8',
    comment: '#6B7280',
    type: '#FBBF24',
    text: '#ECFDF5',
    cursor: '#D1FAE5',
    gutter: '#10B981',
  },
  'crimson-pulse': {
    bg: '#000000',
    windowBg: '#0B0607',
    border: 'rgba(239, 68, 68, 0.3)',
    activeLine: 'rgba(239, 68, 68, 0.15)',
    accent: '#F87171',
    keyword: '#EF4444',
    string: '#FCA5A5',
    fn: '#FBBF24',
    comment: '#71717A',
    type: '#E879F9',
    text: '#FEF2F2',
    cursor: '#FEE2E2',
    gutter: '#EF4444',
  },
};
