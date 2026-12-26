import {EverydayScene} from '../components/EverydayScenes';
import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Easing,
  OffthreadVideo,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {
  LivingChatConvo,
  LivingLottieBadge,
  LivingLottieStage,
  LivingMindMap,
  LivingNewsReel,
  LivingRuleBreaker,
  LivingScoreRace,
  LivingSearchScan,
} from '../components/LivingKineticEngines';
import {
  NarrativeDocAnnotate,
  NarrativeJourneyPath,
  NarrativeMorphShift,
} from '../components/NarrativeStoryFlow';
import {
  KineticEditorialRoll,
  KineticRackFocus,
  KineticWordFlash,
} from '../components/KineticTypographyWorlds';
import {
  StudioBrollKinetic,
  StudioEditorialCollage,
  StudioFluidClay,
} from '../components/StudioRealWorlds';
import {
  AdaptiveClipCutaway,
  AdaptiveDuelCompare,
  AdaptiveEditorialStage,
  AdaptiveMeterShift,
  AdaptiveMythBuster,
  AdaptiveProcessFlow,
  AdaptiveStatImpact,
  AdaptiveStoryQuote,
} from '../components/AdaptiveWorlds';
import {
  AnimDanKoe,
  AnimDigitalShelf,
  AnimExplodedBreakdown,
  AnimHourglassMeaning,
  AnimKurzgesagt,
  AnimLifeMilestone,
  AnimMealClock,
  AnimAudienceStage,
  AnimMinimalGraph,
  AnimMinimalSteps,
  AnimStomachAcid,
} from '../components/MinimalMotionWorlds';
import {
  AnimArchaeologyTimeline,
  AnimCakeLab,
  AnimCakeWhy,
  AnimDystopiaBooks,
  AnimEarthBed,
  AnimGobekliPillar,
  AnimIqraTimeline,
} from '../components/PutbalMotionWorlds';
import { AnimLacticFlush, AnimUltramanTimer } from '../components/SportMotionWorlds';
import {
  BrokenHabitScene,
  GrowthChartScene,
  NotifStackScene,
  QuoteHighlightScene,
  TimelineJourneyScene,
  VerdictScaleScene,
  VoiceWaveWidget,
} from '../components/AssetLibrary';
import { Captions } from '../components/Captions';
import { ShutterFreeze } from '../components/ShutterFreeze';
import { AbsurdFilmstrip, RoadReenactment } from '../components/StoryBeats07';
import { PlayoffGate, ScoutingPaper, TunnelFork } from '../components/StoryBeats14';
import {
  CinemaRackGaugeScene,
  CinemaRadiologyVerdictScene,
  CinemaRoadStoryScene,
  CinemaTornQuoteScene,
  CinemaVictoryTrackScene,
} from '../components/CinematicScenes';
import {
  EditorialElevationStage,
  EditorialHabitBreak,
  EditorialPaperQuote,
  EditorialPointer,
  EditorialRackDial,
  EditorialTicker,
  EditorialVictoryChrono,
  EditorialXrayFilm,
} from '../components/EditorialCinema';
import {
  WorldCyclingCollapse,
  WorldMarathonTape,
  WorldOxygenDrain,
  WorldWarmTea,
  WorldXrayScanner,
} from '../components/LivingMotionWorlds';
import {
  BorderlessEcgRibbon,
  CursorVerdictStage,
  FloatingPropScene,
  KeynotePropStage,
  KineticCalloutScene,
  PixelStaminaHud,
  VictoryPipStage,
} from '../components/KineticMotion';
import { PixelHeart, PointerCursor, SparkleStar } from '../components/MotionPrimitives';
import { SafeZoneOverlay } from '../components/SafeZoneOverlay';
import { AmbientBedTrack, SfxTrack } from '../components/SfxTrack';
import { WatermarkOverlay } from '../components/WatermarkOverlay';
import {
  CinemaAtmosphere,
  DirectionalBlurLayer,
  EcgCollapseScene,
  FloatingStamp,
  StatSlamScene,
  StopwatchVictoryScene,
  XrayVsSpiroScene,
} from '../components/VisualScenes';
import { FONTS, TALKING_HEAD_THEMES, resolveMoodColors, type TalkingHeadTheme } from '../themes';
import type { CameraBeat, OverlayBeat, TalkingHeadProps } from '../types';

const resolveMedia = (src?: string) => {
  if (!src) return undefined;
  if (src.startsWith('http://') || src.startsWith('https://') || src.startsWith('data:')) {
    return src;
  }
  return staticFile(src.replace(/^\/+/, ''));
};

/**
 * Silky S-curve Steadicam camera rig: smooth cubic ease-in-out zoom ramps (zero abrupt snap),
 * golden-ratio organic handheld breathe, and velocity-coupled directional motion blur.
 */
function computeCameraTransform(
  frame: number,
  fps: number,
  durationInFrames: number,
  cameraPush: boolean,
  beats: CameraBeat[],
) {
  const nowSec = frame / fps;
  let scale = cameraPush
    ? interpolate(frame, [0, durationInFrames], [1, 1.035], { easing: Easing.inOut(Easing.sin), extrapolateRight: 'clamp' })
    : 1.0;
  let tx = 0, ty = 0, rot = 0;
  let blurX = 0;

  for (const b of beats) {
    if (nowSec < b.startSec || nowSec >= b.endSec) continue;
    const local = Math.max(0, (nowSec - b.startSec) * fps);
    const total = Math.max(1, (b.endSec - b.startSec) * fps);
    const intensity = b.intensity ?? 1;

    if (b.mode === 'punch-in') {
      const rampIn = Math.min(fps, total * 0.4);
      const rampOut = Math.min(fps * 1.1, total * 0.4);
      const inCurve = interpolate(local, [0, rampIn], [0, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
        easing: Easing.inOut(Easing.cubic),
      });
      const outCurve = interpolate(local, [total - rampOut, total], [1, 0], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
        easing: Easing.inOut(Easing.cubic),
      });
      scale += inCurve * outCurve * 0.065 * intensity;
    } else if (b.mode === 'impact-shake') {
      const decay = Math.exp(-local * 0.24) * intensity;
      tx += Math.sin(local * 3.8) * 12 * decay;
      ty += Math.cos(local * 4.6) * 9 * decay;
      rot += Math.sin(local * 3.1) * 1.1 * decay;
      blurX = Math.max(blurX, 7 * decay);
    } else if (b.mode === 'zoom-out') {
      const p = interpolate(local, [0, total*.25, total], [b.startSec <= 0 ? .07 : 0, .07, 0], {
        easing: Easing.inOut(Easing.sin),
      });
      scale += p * intensity;
    } else if (b.mode === 'whip-blur') {
      const env = Math.sin((local / total) * Math.PI);
      scale += 0.055 * env * intensity;
      blurX = Math.max(blurX, 7 * env * intensity);
      tx += (0.5 - local / total) * 14 * env;
    } else if (b.mode === 'slow-drift') {
      const p = Math.sin(Math.PI * local / total) ** 2;
      tx += p * 10 * intensity;
      scale += p * .021 * Math.abs(intensity);
    }
  }

  return { scale, tx, ty, rot, blurX };
}

const StudioBackdropFallback: React.FC<{ theme: TalkingHeadTheme }> = ({ theme }) => {
  const frame = useCurrentFrame();
  const pulse = 0.85 + Math.sin(frame / 28) * 0.12;
  return (
    <AbsoluteFill style={{ background: theme.cutawayBg }}>
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: 560,
          width: 680,
          height: 680,
          transform: `translate(-50%, -50%) scale(${pulse})`,
          borderRadius: '50%',
          background: `radial-gradient(circle, ${theme.accentSoft} 0%, transparent 70%)`,
        }}
      />
      <svg
        width="560"
        height="780"
        viewBox="0 0 560 780"
        style={{ position: 'absolute', left: '50%', top: 430, transform: 'translateX(-50%)', opacity: 0.9 }}
      >
        <defs>
          <linearGradient id="speakerGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#262936" />
            <stop offset="100%" stopColor="#0E1017" />
          </linearGradient>
        </defs>
        <circle cx="280" cy="185" r="115" fill="url(#speakerGrad)" stroke={theme.accent} strokeOpacity="0.35" strokeWidth="3" />
        <path
          d="M70 780 C70 500 140 365 280 365 C420 365 490 500 490 780 Z"
          fill="url(#speakerGrad)"
          stroke={theme.accent}
          strokeOpacity="0.28"
          strokeWidth="3"
        />
      </svg>
    </AbsoluteFill>
  );
};

const FULL_STAGE_OVERLAYS = new Set<OverlayBeat['type']>([
  'anim-dan-koe',
  'anim-minimal-steps',
  'anim-minimal-graph',
  'anim-exploded-breakdown',
  'anim-kurzgesagt',
  'anim-life-milestone',
  'anim-hourglass-meaning',
  'anim-digital-shelf',
  'anim-stomach-acid',
  'anim-meal-clock',
  'anim-audience-stage',
  'anim-earth-bed',
  'anim-dystopia-books',
  'anim-iqra-timeline',
  'anim-cake-lab',
  'anim-cake-why',
  'anim-gobekli-pillar',
  'anim-archaeology-timeline',
  'anim-ultraman-timer',
  'anim-lactic-flush',
  'adaptive-myth-buster',
  'adaptive-stat-impact',
  'adaptive-story-quote',
  'adaptive-process-flow',
  'adaptive-meter-shift',
  'adaptive-duel-compare',
  'adaptive-clip-cutaway',
  'adaptive-editorial-stage',
  'adaptive-playoff-gate',
  'adaptive-scouting-paper',
  'adaptive-tunnel-fork',
  'living-search-scan',
  'living-rule-breaker',
  'living-lottie-stage',
  'living-chat-convo',
  'living-news-reel',
  'living-score-race',
  'living-mind-map',
  'narrative-journey-path',
  'narrative-morph-shift',
  'narrative-doc-annotate',
  'kinetic-word-flash',
  'kinetic-rack-focus',
  'kinetic-editorial-roll',
  'studio-broll-kinetic',
  'studio-fluid-clay',
  'scene-sleepy-cup',
  'scene-cafe-order',
  'scene-donut-clock',
  'studio-editorial-collage',
  'world-cycling-collapse',
  'world-warm-tea',
  'world-oxygen-drain',
  'world-xray-scanner',
  'world-marathon-tape',
  'editorial-elevation',
  'editorial-paper-quote',
  'editorial-rack-dial',
  'editorial-xray-film',
  'editorial-victory-chrono',
  'cinema-road-story',
  'cinema-torn-quote',
  'cinema-rack-gauge',
  'cinema-radiology-verdict',
  'cinema-victory-track',
  'keynote-prop-stage',
  'cursor-verdict',
  'victory-pip-stage',
  'quote-highlight',
  'stat-slam',
  'xray-vs-spiro',
  'stopwatch-victory',
  'verdict-scale',
  'growth-chart',
  'timeline-journey',
  'bento-compare',
  'cutaway-card',
]);

function computeCaptionVisibility(nowSec: number, overlays: OverlayBeat[]): number {
  let vis = 1;
  const fade = 0.28;
  for (const b of overlays) {
    const suppresses = b.suppressCaptions ?? FULL_STAGE_OVERLAYS.has(b.type);
    if (!suppresses) continue;
    if (nowSec >= b.startSec + fade && nowSec <= b.endSec - fade) return 0;
    if (nowSec >= b.startSec - fade && nowSec < b.startSec + fade) {
      vis = Math.min(
        vis,
        interpolate(nowSec, [b.startSec - fade, b.startSec + fade], [1, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: Easing.inOut(Easing.cubic),
        }),
      );
    } else if (nowSec > b.endSec - fade && nowSec <= b.endSec + fade) {
      vis = Math.min(
        vis,
        interpolate(nowSec, [b.endSec - fade, b.endSec + fade], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: Easing.inOut(Easing.cubic),
        }),
      );
    }
  }
  return vis;
}

export const OverlayCard: React.FC<{
  beat: OverlayBeat;
  theme: TalkingHeadTheme;
  videoSrc?: string;
}> = ({ beat, theme, videoSrc }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const startFrame = Math.round(beat.startSec * fps);
  const endFrame = Math.round(beat.endSec * fps);
  const local = frame;
  const remaining = endFrame - startFrame - frame;
  const total = Math.max(1, endFrame - startFrame);
  if (local < 0 || remaining <= 0) return null;

  if (beat.type === 'anim-dan-koe') return <AnimDanKoe beat={beat} local={local} total={total} />;
  if (beat.type === 'anim-minimal-steps') return <AnimMinimalSteps beat={beat} local={local} total={total} />;
  if (beat.type === 'anim-minimal-graph') return <AnimMinimalGraph beat={beat} local={local} total={total} />;
  if (beat.type === 'anim-exploded-breakdown') return <AnimExplodedBreakdown beat={beat} local={local} total={total} />;
  if (beat.type === 'anim-kurzgesagt') return <AnimKurzgesagt beat={beat} local={local} total={total} />;
  if (beat.type === 'anim-life-milestone') return <AnimLifeMilestone beat={beat} local={local} total={total} />;
  if (beat.type === 'anim-hourglass-meaning') return <AnimHourglassMeaning beat={beat} local={local} total={total} />;
  if (beat.type === 'anim-digital-shelf') return <AnimDigitalShelf beat={beat} local={local} total={total} />;
  if (beat.type === 'anim-stomach-acid') return <AnimStomachAcid beat={beat} local={local} total={total} />;
  if (beat.type === 'anim-meal-clock') return <AnimMealClock beat={beat} local={local} total={total} />;
  if (beat.type === 'anim-audience-stage') return <AnimAudienceStage beat={beat} local={local} total={total} />;
  if (beat.type === 'anim-earth-bed') return <AnimEarthBed beat={beat} local={local} total={total} />;
  if (beat.type === 'anim-dystopia-books') return <AnimDystopiaBooks beat={beat} local={local} total={total} />;
  if (beat.type === 'anim-iqra-timeline') return <AnimIqraTimeline beat={beat} local={local} total={total} />;
  if (beat.type === 'anim-cake-lab') return <AnimCakeLab beat={beat} local={local} total={total} />;
  if (beat.type === 'anim-cake-why') return <AnimCakeWhy beat={beat} local={local} total={total} />;
  if (beat.type === 'anim-gobekli-pillar') return <AnimGobekliPillar beat={beat} local={local} total={total} />;
  if (beat.type === 'anim-archaeology-timeline') return <AnimArchaeologyTimeline beat={beat} local={local} total={total} />;
  if (beat.type === 'anim-ultraman-timer') return <AnimUltramanTimer beat={beat} local={local} total={total} />;
  if (beat.type === 'anim-lactic-flush') return <AnimLacticFlush beat={beat} local={local} total={total} />;

  if (beat.type === 'adaptive-myth-buster') return <AdaptiveMythBuster beat={beat} local={local} total={total} fps={fps} />;
  if (beat.type === 'adaptive-stat-impact') return <AdaptiveStatImpact beat={beat} local={local} total={total} />;
  if (beat.type === 'adaptive-story-quote') return <AdaptiveStoryQuote beat={beat} local={local} total={total} />;
  if (beat.type === 'adaptive-process-flow') return <AdaptiveProcessFlow beat={beat} local={local} total={total} fps={fps} />;
  if (beat.type === 'adaptive-meter-shift') return <AdaptiveMeterShift beat={beat} local={local} total={total} />;
  if (beat.type === 'adaptive-duel-compare') return <AdaptiveDuelCompare beat={beat} local={local} total={total} fps={fps} />;
  if (beat.type === 'adaptive-clip-cutaway') return <AdaptiveClipCutaway beat={beat} local={local} total={total} />;
  if (beat.type === 'adaptive-editorial-stage') return <AdaptiveEditorialStage beat={beat} local={local} total={total} fps={fps} />;
  if (beat.type === 'living-search-scan') return <LivingSearchScan beat={beat} local={local} total={total} fps={fps} />;
  if (beat.type === 'living-rule-breaker') return <LivingRuleBreaker beat={beat} local={local} total={total} fps={fps} />;
  if (beat.type === 'living-lottie-stage') return <LivingLottieStage beat={beat} local={local} total={total} fps={fps} />;
  if (beat.type === 'living-lottie-badge') return <LivingLottieBadge beat={beat} local={local} total={total} fps={fps} />;
  if (beat.type === 'living-chat-convo') return <LivingChatConvo beat={beat} local={local} total={total} fps={fps} />;
  if (beat.type === 'living-news-reel') return <LivingNewsReel beat={beat} local={local} total={total} fps={fps} />;
  if (beat.type === 'living-score-race') return <LivingScoreRace beat={beat} local={local} total={total} fps={fps} />;
  if (beat.type === 'living-mind-map') return <LivingMindMap beat={beat} local={local} total={total} fps={fps} />;
  if (beat.type === 'narrative-journey-path') return <NarrativeJourneyPath beat={beat} local={local} total={total} fps={fps} />;
  if (beat.type === 'narrative-morph-shift') return <NarrativeMorphShift beat={beat} local={local} total={total} fps={fps} />;
  if (beat.type === 'narrative-doc-annotate') return <NarrativeDocAnnotate beat={beat} local={local} total={total} fps={fps} />;
  if (beat.type === 'adaptive-shutter-freeze') return <ShutterFreeze beat={beat} local={local} total={total} fps={fps} />;
  if (beat.type === 'adaptive-road-reenactment') return <RoadReenactment beat={beat} local={local} total={total} fps={fps} />;
  if (beat.type === 'adaptive-absurd-filmstrip') return <AbsurdFilmstrip beat={beat} local={local} total={total} fps={fps} />;
  if (beat.type === 'adaptive-playoff-gate') return <PlayoffGate beat={beat} local={local} total={total} fps={fps} />;
  if (beat.type === 'adaptive-scouting-paper') return <ScoutingPaper beat={beat} local={local} total={total} fps={fps} />;
  if (beat.type === 'adaptive-tunnel-fork') return <TunnelFork beat={beat} local={local} total={total} fps={fps} />;
  if (beat.type === 'kinetic-word-flash') return <KineticWordFlash beat={beat} local={local} total={total} fps={fps} />;
  if (beat.type === 'kinetic-rack-focus') return <KineticRackFocus beat={beat} local={local} total={total} fps={fps} />;
  if (beat.type === 'kinetic-editorial-roll') return <KineticEditorialRoll beat={beat} local={local} total={total} fps={fps} />;
  if (beat.type === 'studio-broll-kinetic') return <StudioBrollKinetic beat={beat} local={local} total={total} fps={fps} />;
  if (beat.type === 'scene-sleepy-cup' || beat.type === 'scene-cafe-order' || beat.type === 'scene-donut-clock') return <EverydayScene beat={beat} local={local} fps={fps} />;
  if (beat.type === 'studio-fluid-clay') return <StudioFluidClay beat={beat} local={local} total={total} fps={fps} />;
  if (beat.type === 'studio-editorial-collage') return <StudioEditorialCollage beat={beat} local={local} total={total} fps={fps} />;

  if (beat.type === 'world-cycling-collapse') return <WorldCyclingCollapse beat={beat} local={local} total={total} fps={fps} />;
  if (beat.type === 'world-warm-tea') return <WorldWarmTea beat={beat} local={local} total={total} fps={fps} />;
  if (beat.type === 'world-oxygen-drain') return <WorldOxygenDrain beat={beat} local={local} total={total} />;
  if (beat.type === 'world-xray-scanner') return <WorldXrayScanner beat={beat} local={local} total={total} />;
  if (beat.type === 'world-marathon-tape') return <WorldMarathonTape beat={beat} local={local} total={total} fps={fps} />;

  if (beat.type === 'editorial-ticker') return <EditorialTicker beat={beat} local={local} total={total} />;
  if (beat.type === 'editorial-pointer') return <EditorialPointer beat={beat} local={local} total={total} />;
  if (beat.type === 'editorial-elevation') return <EditorialElevationStage beat={beat} local={local} total={total} />;
  if (beat.type === 'editorial-paper-quote') return <EditorialPaperQuote beat={beat} local={local} total={total} />;
  if (beat.type === 'editorial-rack-dial') return <EditorialRackDial beat={beat} local={local} total={total} />;
  if (beat.type === 'editorial-xray-film') return <EditorialXrayFilm beat={beat} local={local} total={total} />;
  if (beat.type === 'editorial-habit-break') return <EditorialHabitBreak beat={beat} local={local} total={total} />;
  if (beat.type === 'editorial-victory-chrono') return <EditorialVictoryChrono beat={beat} local={local} total={total} />;

  if (beat.type === 'cinema-road-story') return <CinemaRoadStoryScene beat={beat} local={local} total={total} fps={fps} />;
  if (beat.type === 'cinema-torn-quote') return <CinemaTornQuoteScene beat={beat} local={local} total={total} fps={fps} />;
  if (beat.type === 'cinema-rack-gauge') return <CinemaRackGaugeScene beat={beat} videoSrc={videoSrc} startFrame={startFrame} local={local} total={total} fps={fps} />;
  if (beat.type === 'cinema-radiology-verdict') return <CinemaRadiologyVerdictScene beat={beat} local={local} total={total} fps={fps} />;
  if (beat.type === 'cinema-victory-track') return <CinemaVictoryTrackScene beat={beat} videoSrc={videoSrc} startFrame={startFrame} local={local} total={total} fps={fps} />;

  if (beat.type === 'kinetic-callout') return <KineticCalloutScene beat={beat} theme={theme} local={local} total={total} fps={fps} />;
  if (beat.type === 'prop-float') return <FloatingPropScene beat={beat} theme={theme} local={local} total={total} fps={fps} />;
  if (beat.type === 'keynote-prop-stage') return <KeynotePropStage beat={beat} theme={theme} videoSrc={videoSrc} startFrame={startFrame} local={local} total={total} fps={fps} />;
  if (beat.type === 'ecg-ribbon') return <BorderlessEcgRibbon beat={beat} local={local} total={total} />;
  if (beat.type === 'pixel-stamina') return <PixelStaminaHud beat={beat} local={local} total={total} />;
  if (beat.type === 'cursor-verdict') return <CursorVerdictStage beat={beat} local={local} total={total} fps={fps} />;
  if (beat.type === 'victory-pip-stage') return <VictoryPipStage beat={beat} videoSrc={videoSrc} startFrame={startFrame} local={local} total={total} fps={fps} />;

  if (beat.type === 'ecg-collapse') return <EcgCollapseScene beat={beat} theme={theme} local={local} total={total} fps={fps} />;
  if (beat.type === 'xray-vs-spiro') return <XrayVsSpiroScene beat={beat} theme={theme} local={local} total={total} fps={fps} />;
  if (beat.type === 'stat-slam') return <StatSlamScene beat={beat} theme={theme} local={local} total={total} fps={fps} />;
  if (beat.type === 'stopwatch-victory') return <StopwatchVictoryScene beat={beat} theme={theme} local={local} total={total} fps={fps} />;
  if (beat.type === 'floating-stamp') return <FloatingStamp beat={beat} theme={theme} local={local} total={total} fps={fps} />;
  if (beat.type === 'quote-highlight') return <QuoteHighlightScene beat={beat} theme={theme} local={local} total={total} fps={fps} />;
  if (beat.type === 'broken-habit') return <BrokenHabitScene beat={beat} theme={theme} local={local} total={total} fps={fps} />;
  if (beat.type === 'verdict-scale') return <VerdictScaleScene beat={beat} theme={theme} local={local} total={total} fps={fps} />;
  if (beat.type === 'growth-chart') return <GrowthChartScene beat={beat} theme={theme} local={local} total={total} />;
  if (beat.type === 'timeline-journey') return <TimelineJourneyScene beat={beat} theme={theme} local={local} total={total} fps={fps} />;
  if (beat.type === 'notif-stack') return <NotifStackScene beat={beat} theme={theme} local={local} total={total} fps={fps} />;
  if (beat.type === 'voice-wave') return <VoiceWaveWidget beat={beat} theme={theme} local={local} />;

  const mood = resolveMoodColors(theme, beat.mood);
  const enter = interpolate(local, [0, 12], [0, 1], { extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  const prevEnter = interpolate(Math.max(0, local - 1), [0, 12], [0, 1], { extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  const exitSlide = remaining < 9 ? interpolate(remaining, [0, 9], [1, 0]) : 0;
  const motionBlurY = Math.min(14, Math.abs(enter - prevEnter) * 110 + exitSlide * 12);

  if (beat.type === 'hud-tag') {
    return (
      <div
        style={{
          position: 'absolute',
          top: 260,
          width: 'max-content',
          maxWidth: 760,
          left: '50%',
          transform: `translate(-50%, ${(1 - enter) * -28}px)`,
          opacity: Math.min(enter * 1.4, 1 - exitSlide),
          zIndex: 25,
          padding: theme.pixelMode ? '10px 22px' : '11px 26px',
          borderRadius: theme.pixelMode ? 4 : 999,
          background: theme.id === 'arsip-kertas' ? theme.accent : theme.id === 'bahari-malam' ? '#0B1A20' : 'rgba(20, 11, 9, 0.88)',
          border: `2px solid ${mood.accent}`,
          boxShadow: theme.pixelMode ? `6px 6px 0px #000000` : `0 10px 30px rgba(0,0,0,0.45)`,
          display: 'inline-flex',
          alignItems: 'center',
          gap: 10,
        }}
      >
        <SparkleStar color={theme.id === 'arsip-kertas' ? '#FFFFFF' : mood.accent} size={20} />
        <span style={{ fontFamily: theme.pixelMode ? FONTS.pixel : theme.monoFont, fontSize: theme.pixelMode ? 17 : 22, fontWeight: 700, letterSpacing: '0.08em', color: '#FFFFFF', textTransform: 'uppercase' }}>
          {beat.tag ?? beat.title}
        </span>
      </div>
    );
  }

  if (beat.type === 'ios-toggle') {
    const items = beat.items ?? [];
    const activeIdx = Math.min(items.length - 1, Math.floor((local / total) * (items.length + 0.35)));
    const cursorY = 128 + activeIdx * 92;
    const clicking = (local % Math.max(12, Math.round(total / Math.max(1, items.length)))) < 5;

    return (
      <div
        style={{
          position: 'absolute',
          left: 88,
          right: 140,
          top: 420,
          background: '#111318',
          borderRadius: 30,
          padding: '30px 34px',
          border: `1.5px solid rgba(255,255,255,0.12)`,
          boxShadow: '0 28px 64px rgba(0,0,0,0.65)',
          transform: `translateX(${exitSlide * 900}px) scale(${0.9 + enter * 0.1})`,
          zIndex: 26,
        }}
      >
        <div style={{ fontFamily: FONTS.mono, fontSize: 18, color: mood.accent, letterSpacing: '0.12em', textTransform: 'uppercase', marginBottom: 18 }}>
          {beat.title ?? 'SYSTEM SETTINGS'}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {items.map((item, i) => {
            const triggered = i <= activeIdx;
            const isStrike = item.status === 'strike' && triggered;
            const isOn = item.status === 'on' && triggered;
            return (
              <div
                key={item.label}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '20px 24px',
                  borderRadius: 20,
                  background: isOn ? mood.glow : 'rgba(255,255,255,0.05)',
                  border: `1.5px solid ${isOn ? mood.accent : 'rgba(255,255,255,0.08)'}`,
                }}
              >
                <span style={{ fontFamily: FONTS.sans, fontSize: 30, fontWeight: 700, color: isStrike ? '#94A3B8' : '#FFFFFF', textDecoration: isStrike ? 'line-through' : 'none', textDecorationColor: '#EF4444', textDecorationThickness: '4px' }}>
                  {item.label}
                </span>
                <div style={{ width: 78, height: 44, borderRadius: 999, background: isOn ? mood.accent : '#2B2F3A', padding: 5, display: 'flex', justifyContent: isOn ? 'flex-end' : 'flex-start' }}>
                  <div style={{ width: 34, height: 34, borderRadius: '50%', background: '#FFFFFF' }} />
                </div>
              </div>
            );
          })}
        </div>
        <PointerCursor x={560} y={cursorY} clicking={clicking} />
      </div>
    );
  }

  if (beat.type === 'progress-card') {
    const items = beat.items ?? [];
    return (
      <div
        style={{
          position: 'absolute',
          left: 72,
          right: 170,
          top: 760,
          background: theme.isLight && (!beat.mood || beat.mood === 'neutral') ? '#171B24' : mood.cardBg,
          borderRadius: theme.radius,
          padding: '32px 34px',
          border: `1.5px solid ${mood.accent}`,
          boxShadow: '0 24px 60px rgba(0,0,0,0.58)',
          transform: `translateY(${(1 - enter) * 60 + exitSlide * -80}px) rotate(-1.5deg)`,
          opacity: Math.min(enter * 1.4, 1 - exitSlide),
          zIndex: 25,
        }}
      >
        <DirectionalBlurLayer id={`prog-blur-${beat.startSec}`} blurX={0} blurY={motionBlurY}>
          <div style={{ fontFamily: theme.bodyFont, fontSize: 34, fontWeight: 800, color: '#FFFFFF', marginBottom: 22 }}>{beat.title}</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {items.map((item, idx) => {
              const fill = interpolate(local - idx * 6, [0, 22], [0, item.value ?? 75], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
              return (
                <div key={item.label}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: FONTS.mono, fontSize: 22, color: '#E2E8F0', marginBottom: 8 }}>
                    <span>{item.label}</span>
                    <span style={{ color: mood.accent }}>{Math.round(fill)}%</span>
                  </div>
                  <div style={{ height: 16, borderRadius: 999, background: 'rgba(255,255,255,0.1)', overflow: 'hidden' }}>
                    <div style={{ width: `${fill}%`, height: '100%', borderRadius: 999, background: `linear-gradient(90deg, ${mood.accent}, ${mood.secondary})` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </DirectionalBlurLayer>
      </div>
    );
  }

  if (beat.type === 'health-bar') {
    const totalHearts = beat.heartsTotal ?? 3;
    const rem = beat.heartsRemaining ?? 1;
    const currentHearts = local > 18 ? rem : Math.min(totalHearts, rem + 1);
    return (
      <div style={{ position: 'absolute', left: 88, top: 290, background: '#0C122B', border: `4px solid ${theme.accent}`, boxShadow: '8px 8px 0px #000000', padding: '18px 24px', transform: `scale(${0.88 + enter * 0.12})`, zIndex: 28 }}>
        <div style={{ fontFamily: FONTS.pixel, fontSize: 23, color: '#FFF2B5', marginBottom: 12 }}>
          {beat.title ?? 'ENERGY'} {currentHearts}/{totalHearts}
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          {Array.from({ length: totalHearts }).map((_, i) => (
            <PixelHeart key={i} filled={i < currentHearts} size={36} />
          ))}
        </div>
      </div>
    );
  }

  if (beat.type === 'toast') {
    return (
      <div style={{ position: 'absolute', right: 160, top: 300, maxWidth: 810, background: '#111938', border: `4px solid ${theme.secondary}`, boxShadow: '8px 8px 0px #000000', padding: '16px 22px', transform: `translateX(${(1 - enter) * 180}px)`, zIndex: 28 }}>
        <div style={{ fontFamily: FONTS.pixel, fontSize: 23, color: '#FFF2B5' }}>{beat.title}</div>
        {beat.subtitle && <div style={{ fontFamily: FONTS.mono, fontSize: 28, color: '#FFFFFF', marginTop: 8 }}>{beat.subtitle}</div>}
      </div>
    );
  }

  if (beat.type === 'bento-compare') {
    const items = beat.items ?? [];
    return (
      <AbsoluteFill style={{ background: theme.cutawayBg, padding: '210px 72px 360px 72px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 26, zIndex: 22 }}>
        {beat.showPip && (
          <div style={{ width: 210, height: 210, borderRadius: 36, overflow: 'hidden', border: `5px solid ${theme.accent}`, background: '#142608', boxShadow: '0 20px 44px rgba(0,0,0,0.45)' }}>
            {videoSrc ? (
              <OffthreadVideo src={resolveMedia(videoSrc)!} startFrom={startFrame} style={{ width: '100%', height: '100%', objectFit: 'cover' }} muted />
            ) : (
              <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONTS.mono, fontSize: 22, color: theme.accent }}>PIP CAM</div>
            )}
          </div>
        )}
        <div style={{ background: '#FFFFFF', color: '#0B1604', padding: '24px 34px', borderRadius: 28, width: '100%', textAlign: 'center', boxShadow: '0 20px 50px rgba(0,0,0,0.38)' }}>
          <div style={{ fontFamily: FONTS.sans, fontSize: 42, fontWeight: 900 }}>{beat.title}</div>
          {beat.subtitle && <div style={{ fontFamily: FONTS.sans, fontSize: 26, color: '#3F6212', marginTop: 6, fontWeight: 700 }}>{beat.subtitle}</div>}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, width: '100%' }}>
          {items.map((item, idx) => {
            const isBad = item.status === 'bad';
            const reveal = interpolate(local, [0, total * 0.65], [0, items.length], {
              extrapolateRight: 'clamp',
            });
            const progress = Easing.out(Easing.cubic)(Math.min(1, Math.max(0, reveal - idx)));
            return (
              <div key={`${item.label}-${idx}`} style={{ opacity: progress, transform: `translateY(${(1-progress)*32}px)`, background: isBad ? '#1F1116' : '#132609', border: `2px solid ${isBad ? '#FB7185' : theme.accent}`, borderRadius: 24, padding: '24px 28px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ fontFamily: FONTS.sans, fontSize: 32, fontWeight: 800, color: '#FFFFFF' }}>{item.label}</div>
                  {item.detail && <div style={{ fontFamily: FONTS.sans, fontSize: 22, color: '#CBD5E1', marginTop: 4 }}>{item.detail}</div>}
                </div>
                <span style={{ fontFamily: FONTS.mono, fontSize: 20, fontWeight: 800, padding: '8px 16px', borderRadius: 999, background: isBad ? '#FB7185' : theme.accent, color: '#0A1404' }}>
                  {isBad ? 'SKIP' : 'FOKUS'}
                </span>
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
    );
  }

  // cutaway-card
  return (
    <AbsoluteFill
      style={{
        background: mood.stageBg,
        justifyContent: 'center',
        alignItems: 'center',
        padding: '220px 156px 380px 76px',
        zIndex: 22,
        opacity: Math.min(enter * 1.5, 1 - exitSlide),
        transform: `translateY(${(1 - enter) * 80 - exitSlide * 100}px) scale(${0.94 + enter * 0.06})`,
      }}
    >
      <DirectionalBlurLayer id={`cut-blur-${beat.startSec}`} blurX={0} blurY={motionBlurY}>
        <div
          style={{
            position: 'relative',
            width: '100%',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
            textAlign: 'center',
            padding: '54px 42px',
            borderRadius: theme.radius,
            background: mood.cardBg,
            border: `${theme.pixelMode ? 4 : 2}px solid ${mood.accent}`,
            boxShadow: theme.pixelMode ? '12px 12px 0px #000000' : '0 30px 70px rgba(0,0,0,0.45)',
          }}
        >
          {beat.tag && (
            <div style={{ fontFamily: theme.monoFont, fontSize: 22, fontWeight: 700, color: mood.accent, letterSpacing: '0.14em', textTransform: 'uppercase', marginBottom: 18 }}>
              {beat.tag}
            </div>
          )}
          <div style={{ fontFamily: theme.displayFont, fontSize: theme.pixelMode ? 46 : 92, lineHeight: theme.pixelMode ? 1.35 : 1.02, fontWeight: 900, color: mood.ink, textTransform: 'uppercase' }}>
            {beat.title}
          </div>
          {beat.subtitle && (
            <div style={{ fontFamily: FONTS.serif, fontStyle: 'italic', fontSize: 34, color: mood.secondary, marginTop: 22, lineHeight: 1.35 }}>
              {beat.subtitle}
            </div>
          )}
        </div>
      </DirectionalBlurLayer>
    </AbsoluteFill>
  );
};

export const TalkingHead: React.FC<TalkingHeadProps> = ({
  theme: themeId,
  captionStyle = 'auto',
  videoSrc,
  foregroundMaskSrc,
  foregroundWindows = [],
  audioSrc,
  bgBed,
  bgm,
  watermark,
  showSafeZones = false,
  cameraPush = false,
  cameraBeats = [],
  behindHead = [],
  overlays = [],
  captions = [],
  sfx = [],
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const theme = TALKING_HEAD_THEMES[themeId] ?? TALKING_HEAD_THEMES['swiss-amber'];
  const nowSec = frame / fps;

  const cam = computeCameraTransform(frame, fps, durationInFrames, cameraPush, cameraBeats);
  const camStyle: React.CSSProperties = {
    transform: `translate(${cam.tx.toFixed(2)}px, ${cam.ty.toFixed(2)}px) scale(${cam.scale.toFixed(4)}) rotate(${cam.rot.toFixed(2)}deg)`,
  };

  const activeBehind = behindHead.find((b) => nowSec >= b.startSec && nowSec < b.endSec);
  const captionVisibility = computeCaptionVisibility(nowSec, overlays);
  const resolvedVideo = resolveMedia(videoSrc);
  const resolvedMask = resolveMedia(foregroundMaskSrc);
  const resolvedAudio = resolveMedia(audioSrc);
  const resolvedBgm = resolveMedia(bgm?.src);
  const bgmVol = bgm?.volume ?? 0.12;

  return (
    <AbsoluteFill style={{ backgroundColor: theme.bg, overflow: 'hidden' }}>
      {/* Layer 1: Smooth-Tracked Speaker Video + Cinema Camera Rig + Velocity Blur */}
      <DirectionalBlurLayer id="cam-motion-blur" blurX={cam.blurX} blurY={0}>
        <AbsoluteFill style={camStyle}>
          {resolvedVideo ? (
            <OffthreadVideo
              src={resolvedVideo}
              muted={Boolean(resolvedAudio)}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          ) : (
            <StudioBackdropFallback theme={theme} />
          )}
        </AbsoluteFill>
      </DirectionalBlurLayer>

      {/* Subtle Cinema Vignette & Bottom Caption Scrim (lighter & cleaner for bright themes) */}
      <AbsoluteFill
        style={{
          background: theme.isLight
            ? 'linear-gradient(180deg, rgba(12,16,24,0.18) 0%, transparent 18%, transparent 66%, rgba(10,14,22,0.74) 100%)'
            : 'radial-gradient(circle at 46% 36%, transparent 38%, rgba(8, 10, 14, 0.58) 100%), linear-gradient(180deg, rgba(8,10,14,0.32) 0%, transparent 22%, transparent 62%, rgba(6,8,12,0.88) 100%)',
          pointerEvents: 'none',
          zIndex: 6,
        }}
      />

      {/* Layer 2: Silky Behind-Head Editorial Typography (Parallax-Tracked, Layout-Aware!) */}
      {activeBehind && (() => {
        const local = Math.max(0, (nowSec - activeBehind.startSec) * fps);
        const total = Math.max(1, (activeBehind.endSec - activeBehind.startSec) * fps);
        const enter = interpolate(local, [0, 18], [0, 1], { extrapolateRight: 'clamp', easing: Easing.out(Easing.exp) });
        const prevEnter = interpolate(Math.max(0, local - 1), [0, 18], [0, 1], { extrapolateRight: 'clamp', easing: Easing.out(Easing.exp) });
        const exit = interpolate(local, [total - 14, total], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.in(Easing.cubic) });
        const driftX = interpolate(local, [0, total], [0, activeBehind.align === 'right' ? -18 : 18]);
        const blurX = Math.min(14, Math.abs(enter - prevEnter) * 140 + exit * 10);
        const bMood = resolveMoodColors(theme, activeBehind.mood);
        const lines = activeBehind.lines ?? [activeBehind.text];
        const align = activeBehind.align ?? 'center';
        const fSize = activeBehind.fontSize ?? (lines.length > 1 ? 168 : 196);

        return (
          <div
            style={{
              position: 'absolute',
              left: 48,
              right: 48,
              top: activeBehind.y ?? 210,
              textAlign: align,
              transform: `translate(${((activeBehind.xOffset ?? 0) + (1 - enter) * (align === 'right' ? 90 : -90) + driftX).toFixed(1)}px, ${(exit * -24).toFixed(1)}px) scale(${(0.95 + enter * 0.05).toFixed(4)})`,
              opacity: Math.min(enter * 1.6, 1 - exit),
              zIndex: 9,
            }}
          >
            <DirectionalBlurLayer id="behind-head-blur" blurX={blurX} blurY={0}>
              {activeBehind.eyebrow && (
                <div
                  style={{
                    display: 'inline-block',
                    padding: '7px 20px',
                    borderRadius: 10,
                    background: bMood.accent,
                    color: '#0A0D12',
                    fontFamily: theme.monoFont,
                    fontSize: 22,
                    fontWeight: 900,
                    letterSpacing: '0.1em',
                    marginBottom: 8,
                  }}
                >
                  {activeBehind.eyebrow}
                </div>
              )}
              {lines.map((line, idx) => (
                <div
                  key={`${line}-${idx}`}
                  style={{
                    fontFamily: theme.displayFont,
                    fontSize: fSize,
                    lineHeight: 0.88,
                    fontWeight: 900,
                    textTransform: 'uppercase',
                    letterSpacing: '0.025em',
                    color: idx === lines.length - 1 && lines.length > 1 ? bMood.accent : '#FAF7F0',
                    textShadow: `0 12px 38px rgba(0,0,0,0.68)`,
                  }}
                >
                  {line}
                </div>
              ))}
            </DirectionalBlurLayer>
          </div>
        );
      })()}

      {/* Layer 3: Full-FPS Feathered Foreground Speaker Cutouts (Pixel-Locked to CameraRig) */}
      {resolvedMask && (
        <DirectionalBlurLayer id="fg-mask-blur" blurX={cam.blurX} blurY={0}>
          <AbsoluteFill style={{ ...camStyle, zIndex: 12, pointerEvents: 'none' }}>
            <OffthreadVideo src={resolvedMask} transparent muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          </AbsoluteFill>
        </DirectionalBlurLayer>
      )}
      {foregroundWindows.map((win, i) => {
        const from = Math.max(0, Math.round(win.startSec * fps));
        const dur = Math.max(1, Math.round((win.endSec - win.startSec) * fps));
        const src = resolveMedia(win.src);
        if (!src) return null;
        const winLocal = frame - from;
        const winOpacity =
          winLocal < 0 || winLocal >= dur
            ? 0
            : Math.min(
                interpolate(winLocal, [0, 6], [0, 1], { extrapolateRight: 'clamp' }),
                interpolate(winLocal, [dur - 6, dur], [1, 0], { extrapolateLeft: 'clamp' }),
              );
        return (
          <Sequence key={`${win.src}-${i}`} from={from} durationInFrames={dur}>
            <DirectionalBlurLayer id={`fg-win-blur-${i}`} blurX={cam.blurX} blurY={0}>
              <AbsoluteFill
                style={{
                  ...camStyle,
                  zIndex: 12,
                  pointerEvents: 'none',
                  opacity: winOpacity,
                  filter: 'drop-shadow(0 10px 26px rgba(0,0,0,0.48))',
                }}
              >
                <OffthreadVideo src={src} transparent muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              </AbsoluteFill>
            </DirectionalBlurLayer>
          </Sequence>
        );
      })}

      {/* Unified 12fps Analog Film Grain + Warm Cohesion Emulsion (ties live video & graphics into one film stock) */}
      <AbsoluteFill
        style={{
          pointerEvents: 'none',
          zIndex: 38,
          background: 'radial-gradient(circle at 50% 42%, rgba(233,196,106,0.03) 0%, rgba(17,18,20,0.18) 100%)',
        }}
      />
      <AbsoluteFill
        style={{
          pointerEvents: 'none',
          zIndex: 39,
          opacity: 0.045,
          backgroundImage:
            'repeating-radial-gradient(circle at 19% 34%, rgba(243,239,230,0.65) 0, rgba(243,239,230,0.65) 1px, transparent 1px, transparent 4px)',
          transform: `translate(${(Math.floor(frame / 5) % 4) * 4}px, ${((Math.floor(frame / 5) + 1) % 4) * 3}px)`,
        }}
      />

      {/* Layer 4: Bespoke Visual Storytelling Scenes & Overlays */}
      {overlays.map((beat, idx) => (
        <Sequence key={`${beat.type}-${idx}`} layout="none" from={Math.round(beat.startSec * fps)}
          durationInFrames={Math.max(1, Math.round(beat.endSec * fps) - Math.round(beat.startSec * fps))}>
          <OverlayCard beat={beat} theme={theme} videoSrc={videoSrc} />
        </Sequence>
      ))}

      {/* Layer 5: Elastic Word-Synced Captions (auto-fades cleanly when full-stage motion graphics enter) */}
      <Captions phrases={captions} theme={theme} captionStyle={captionStyle} visibility={captionVisibility} />

      {/* Layer 6: Cross-Platform Transparent Watermark (Universal Safe Zone, subtle 15-30% opacity) */}
      <WatermarkOverlay watermark={watermark} />

      {/* Audio, Subtle Ambient Bed / BGM (auto-faded) & Auto-Ducked Adaptive SFX */}
      {resolvedAudio && <Audio src={resolvedAudio} />}
      <AmbientBedTrack bed={bgBed} />
      {resolvedBgm && (
        <Audio
          src={resolvedBgm}
          loop
          volume={(f) => {
            const fadeIn = interpolate(f, [0, Math.round(fps * 1.5)], [0, 1], { extrapolateRight: 'clamp' });
            const fadeOut = interpolate(f, [Math.max(0, durationInFrames - Math.round(fps * 2.0)), durationInFrames], [1, 0], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            });
            return bgmVol * fadeIn * fadeOut;
          }}
        />
      )}
      <SfxTrack cues={sfx} duckUnderVoice />

      <SafeZoneOverlay visible={showSafeZones} />
    </AbsoluteFill>
  );
};
