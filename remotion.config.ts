import { Config } from '@remotion/cli/config';

// Fast + anti-compression 1080x1920 master export (YouTube Shorts, TikTok, Facebook Reels):
// GPU ANGLE compositing + hardware encoding when available + 50% CPU concurrency + 1 GB frame cache
// cuts render time ~2x while keeping CRF 16 yuv420p JPEG-95 + 320k AAC master quality intact.
const defaultGl = process.platform === 'win32' || process.platform === 'darwin' ? 'angle' : 'swangle';
Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(95);
Config.setOverwriteOutput(true);
Config.setPixelFormat('yuv420p');
Config.setCodec('h264');
Config.setCrf(16);
Config.setX264Preset('veryfast');
Config.setHardwareAcceleration('if-possible');
Config.setChromiumOpenGlRenderer((process.env.NYUWANLEX_GL as 'angle' | 'swangle' | 'egl' | 'swiftshader' | 'vulkan' | 'angle-egl') || defaultGl);
Config.setConcurrency('50%');
Config.setOffthreadVideoCacheSizeInBytes(1024 * 1024 * 1024);
Config.setAudioBitrate('320k');
