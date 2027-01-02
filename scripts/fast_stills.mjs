#!/usr/bin/env node
/**
 * Fast batch still renderer for Nyuwanlex Remotion pre-audit & final audit.
 * Reuses ONE Chromium browser + ONE loaded bundle across all stills
 * (~6-10x faster than spawning `npx remotion still` per frame).
 *
 * Usage:
 *   node scripts/fast_stills.mjs <bundleDir> <jobs.json> [--gl=angle] [--jpeg-quality=90] [--text=boxes.json] [--at-once=3]
 *
 * jobs.json: [{ "composition": "comp-id", "frame": 45, "output": "path/to/0.jpg" }, ...]
 * --text also writes { "<output>": [{ text, box: [x0, y0, x1, y1] }] }, every readable text as it sits on that still.
 */
import { AsyncLocalStorage } from 'node:async_hooks';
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

const textArg = args.find((a) => a.startsWith('--text='));
const textPath = textArg && path.resolve(textArg.slice(7));

const atOnce = Math.max(1, Number(args.find((a) => a.startsWith('--at-once='))?.slice(10)) || 3);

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

/** Runs inside the page, after the picture is taken. */
const readText = () => {
  // Overlays ignore the pointer, which would hide them from elementsFromPoint.
  const style = document.createElement('style');
  style.textContent = '*{pointer-events:auto!important}';
  document.head.append(style);
  const found = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const el = node.parentElement;
    const text = node.textContent.trim();
    if (!text || ['STYLE', 'SCRIPT', 'TITLE'].includes(el.tagName)) continue;
    let seen = 1;
    for (let up = el; up; up = up.parentElement) seen *= Number(getComputedStyle(up).opacity);
    if (seen < 0.35 || getComputedStyle(el).visibility === 'hidden') continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    const rects = el instanceof SVGElement ? [el.getBoundingClientRect()] : [...range.getClientRects()];
    for (const b of rects) {
      // Clipped and off-screen text has nothing under its middle.
      if (b.width < 1 || !document.elementsFromPoint((b.left + b.right) / 2, (b.top + b.bottom) / 2).includes(el)) continue;
      found.push({ text, box: [b.left, b.top, b.right, b.bottom].map(Math.round) });
    }
  }
  return found;
};

const t0 = Date.now();
const browser = await openBrowser('chrome', {
  chromiumOptions: { gl },
});
const texts = {};
const current = new AsyncLocalStorage(); // which still a page belongs to
if (textPath) {
  const newPage = browser.newPage.bind(browser);
  browser.newPage = async (options) => {
    const output = current.getStore();
    const page = await newPage(options);
    const close = page.close.bind(page);
    page.close = async (...rest) => {
      if (output) texts[output] = await page.evaluate(readText);
      return close(...rest);
    };
    return page;
  };
}
try {
  const compCache = new Map();
  const composition = (id) => {
    if (!compCache.has(id)) {
      compCache.set(id, selectComposition({ serveUrl: bundleDir, id, puppeteerInstance: browser, chromiumOptions: { gl } }));
    }
    return compCache.get(id);
  };
  const draw = async (job) => {
    const outPath = path.resolve(job.output);
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    const comp = await composition(job.composition);
    const ext = path.extname(outPath).toLowerCase();
    const imageFormat = ext === '.jpg' || ext === '.jpeg' ? 'jpeg' : 'png';
    await current.run(job.output, () => renderStill({
      serveUrl: bundleDir,
      composition: comp,
      frame: job.frame,
      output: outPath,
      imageFormat,
      ...(imageFormat === 'jpeg' ? { jpegQuality } : {}),
      puppeteerInstance: browser,
      chromiumOptions: { gl },
      overwrite: true,
    }));
  };
  const failed = [];
  const waiting = [...jobs];
  await Promise.all(Array.from({ length: Math.min(atOnce, jobs.length) }, async () => {
    while (waiting.length) {
      const job = waiting.shift();
      try {
        await draw(job);
      } catch (error) {
        // The browser runs out of network buffers now and then, which passes. An error in a component does not.
        job.tries = (job.tries ?? 0) + 1;
        if (/net::|timeout|timed out|Target closed|ECONN/i.test(`${error.message}`) && job.tries < 4) {
          compCache.delete(job.composition);
          await new Promise((done) => setTimeout(done, 1500 * job.tries));
          waiting.push(job);
        } else {
          failed.push(`${job.composition} frame ${job.frame}: ${`${error.message}`.split('\n')[0]}`);
        }
      }
    }
  }));
  if (textPath) fs.writeFileSync(textPath, JSON.stringify(texts));
  const dt = ((Date.now() - t0) / 1000).toFixed(2);
  if (failed.length) {
    console.error(`FAILED ${failed.length} of ${jobs.length} stills:\n${failed.join('\n')}`);
    process.exitCode = 1;
  } else {
    console.log(`OK fast_stills: ${jobs.length} stills in ${dt}s (gl=${gl})`);
  }
} finally {
  await browser.close({ silent: true });
}
