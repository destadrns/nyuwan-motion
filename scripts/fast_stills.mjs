#!/usr/bin/env node
/**
 * Fast batch still renderer for Nyuwanlex Remotion pre-audit & final audit.
 * Reuses ONE Chromium browser + ONE loaded bundle across all stills
 * (~6-10x faster than spawning `npx remotion still` per frame).
 *
 * Usage:
 *   node scripts/fast_stills.mjs <bundleDir> <jobs.json> [--gl=angle] [--jpeg-quality=90]
 *
 * jobs.json: [{ "composition": "comp-id", "frame": 45, "output": "path/to/0.jpg" }, ...]
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { openBrowser, renderStill, selectComposition } from '@remotion/renderer';

const args = process.argv.slice(2);
const positional = args.filter((a) => !a.startsWith('--'));
if (positional.length < 2) {
  console.error('Usage: node scripts/fast_stills.mjs <bundleDir> <jobs.json> [--gl=angle] [--jpeg-quality=90]');
  process.exit(2);
}

const [bundleDir, jobsPath] = positional.map((p) => path.resolve(p));
const glArg = args.find((a) => a.startsWith('--gl='));
const gl = glArg ? glArg.slice(5) : (process.platform === 'win32' || process.platform === 'darwin' ? 'angle' : 'swangle');
const qArg = args.find((a) => a.startsWith('--jpeg-quality='));
const jpegQuality = qArg ? Number(qArg.slice(15)) : 90;

const jobs = JSON.parse(fs.readFileSync(jobsPath, 'utf8'));
if (!Array.isArray(jobs) || jobs.length === 0) {
  console.error('jobs.json must be a non-empty array');
  process.exit(2);
}

// Remotion leaves a copy of the source video in the temp folder for every still.
// Give this run its own temp folder and remove it on exit, including after a crash.
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nyuwan-stills-'));
process.env.TEMP = process.env.TMP = process.env.TMPDIR = tmp;
process.on('exit', () => {
  try {
    fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  } catch (error) {
    console.error(`Could not remove ${tmp}: ${error.message}`);
  }
});

const t0 = Date.now();
const browser = await openBrowser('chrome', {
  chromiumOptions: { gl },
});
try {
  const compCache = new Map();
  for (const job of jobs) {
    const outPath = path.resolve(job.output);
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    let comp = compCache.get(job.composition);
    if (!comp) {
      comp = await selectComposition({
        serveUrl: bundleDir,
        id: job.composition,
        puppeteerInstance: browser,
        chromiumOptions: { gl },
      });
      compCache.set(job.composition, comp);
    }
    const ext = path.extname(outPath).toLowerCase();
    const imageFormat = ext === '.jpg' || ext === '.jpeg' ? 'jpeg' : 'png';
    await renderStill({
      serveUrl: bundleDir,
      composition: comp,
      frame: job.frame,
      output: outPath,
      imageFormat,
      ...(imageFormat === 'jpeg' ? { jpegQuality } : {}),
      puppeteerInstance: browser,
      chromiumOptions: { gl },
      overwrite: true,
    });
  }
  const dt = ((Date.now() - t0) / 1000).toFixed(2);
  console.log(`OK fast_stills: ${jobs.length} stills in ${dt}s (gl=${gl})`);
} finally {
  await browser.close({ silent: true });
}
