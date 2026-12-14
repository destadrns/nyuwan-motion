import { Config } from '@remotion/cli/config';

// Anti-compression 1080x1920 master export (YouTube Shorts, TikTok, Facebook Reels):
// High JPEG frame quality + CRF 16 H.264 yuv420p (~12-16 Mbps @ 30fps) + 320k AAC audio
// prevents macro-blocking / blurry text after platform re-encoding.
Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(95);
Config.setOverwriteOutput(true);
Config.setPixelFormat('yuv420p');
Config.setCodec('h264');
Config.setCrf(16);
Config.setX264Preset('medium');
Config.setAudioBitrate('320k');
