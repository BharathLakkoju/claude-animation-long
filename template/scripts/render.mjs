// Render stills (QA), the thumbnail, and the full video. Bundles once per run.
//   node scripts/render.mjs stills [--scale 0.5]     -> out/stills/<scene>.jpg at ~70% of every scene
//   node scripts/render.mjs stills --scenes s1,s4    -> only those scenes
//   node scripts/render.mjs thumb                    -> out/thumbnail.png (1280x720)
//   node scripts/render.mjs video [--frames 0-899]   -> out/video.mp4 (1920x1080, 30fps, h264 + aac)
//   node scripts/render.mjs all                      -> thumb + video
// Env: BROWSER_EXECUTABLE=path to Chrome/Edge (auto-detected), CONCURRENCY=n
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {bundle} from '@remotion/bundler';
import {openBrowser, renderMedia, renderStill, selectComposition} from '@remotion/renderer';
import {ROOT, SRC, OUT, readJSON, fmtTime, loadVideo, HARD_MAX_MINUTES} from './shared.mjs';

const args = process.argv.slice(2);
const mode = args[0] || 'all';
const opt = (name, def) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : def;
};

const findBrowser = () => {
  if (process.env.BROWSER_EXECUTABLE) return process.env.BROWSER_EXECUTABLE;
  const c = [];
  if (process.platform === 'win32') {
    const pf = process.env['ProgramFiles'] || 'C:\\Program Files';
    const pf86 = process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)';
    const la = process.env.LOCALAPPDATA || '';
    c.push(`${pf}\\Google\\Chrome\\Application\\chrome.exe`, `${pf86}\\Google\\Chrome\\Application\\chrome.exe`, `${la}\\Google\\Chrome\\Application\\chrome.exe`, `${pf86}\\Microsoft\\Edge\\Application\\msedge.exe`, `${pf}\\Microsoft\\Edge\\Application\\msedge.exe`);
  } else if (process.platform === 'darwin') {
    c.push('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge');
  } else {
    c.push('/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/microsoft-edge');
  }
  return c.find((p) => p && fs.existsSync(p)) || null; // null -> Remotion downloads its own headless shell
};

const timeline = readJSON(path.join(SRC, 'timeline.json'));
const video = loadVideo();
if (!timeline.totalFrames || timeline.totalFrames < 60) {
  console.error('timeline.json is empty. Run `node scripts/voiceover.mjs` first.');
  process.exit(1);
}
const minutes = timeline.totalFrames / timeline.fps / 60;
if ((mode === 'video' || mode === 'all') && minutes > HARD_MAX_MINUTES && !video.allowOverLength && !opt('frames')) {
  console.error(`Runtime ${minutes.toFixed(1)} min is over the ${HARD_MAX_MINUTES}-minute cap. Split into parts or set "allowOverLength": true (only if the user explicitly asked for one long video).`);
  process.exit(3);
}

const browserExecutable = findBrowser();
const chromiumOptions = {gl: 'angle'};
const concurrency = Number(process.env.CONCURRENCY || Math.max(1, Math.min(8, Math.floor(os.cpus().length / 2))));
fs.mkdirSync(OUT, {recursive: true});

console.log(`Bundling... (browser: ${browserExecutable || 'remotion default'})`);
const serveUrl = await bundle({entryPoint: path.join(SRC, 'index.ts'), publicDir: path.join(ROOT, 'public')});

// Browser console output (React/three warnings) is noise during long renders: count it, don't print it.
let browserLogs = 0;
// VERBOSE=1 prints them (use when a render fails or hangs).
const quiet = process.env.VERBOSE ? {logLevel: 'verbose', onBrowserLog: (l) => console.log('[browser]', l.type, l.text)} : {logLevel: 'error', onBrowserLog: () => browserLogs++};
// Generous timeout: a busy machine can take >28s (Remotion's default) to load a heavy page.
quiet.timeoutInMilliseconds = 120000;
const comp = async (id) => selectComposition({serveUrl, id, browserExecutable, chromiumOptions, inputProps: {}, ...quiet});

async function stills() {
  const main = await comp('Main');
  const dir = path.join(OUT, 'stills');
  fs.mkdirSync(dir, {recursive: true});
  const only = opt('scenes') ? opt('scenes').split(',') : null;
  const at = Number(opt('at', 0.7));
  const scale = Number(opt('scale', 0.5));
  const list = timeline.scenes.filter((s) => !only || only.includes(s.id));
  // One shared browser, a few stills in parallel (much faster than relaunching per still).
  const browser = await openBrowser('chrome', {browserExecutable, chromiumOptions, logLevel: quiet.logLevel});
  const queue = [...list];
  const worker = async () => {
    while (queue.length) {
      const s = queue.shift();
      const frame = s.from + Math.min(s.durationInFrames - 1, Math.round(s.durationInFrames * at));
      const output = path.join(dir, `${s.id}.jpg`);
      await renderStill({composition: main, serveUrl, frame, output, imageFormat: 'jpeg', jpegQuality: 80, scale, puppeteerInstance: browser, chromiumOptions, ...quiet});
      console.log(`  still ${s.id} @ ${fmtTime(frame / timeline.fps)} -> out/stills/${s.id}.jpg`);
    }
  };
  await Promise.all(Array.from({length: Math.min(3, concurrency)}, worker));
  await browser.close({silent: true});
  if (args.includes('--no-sheet')) return;
  // Full pass -> contact_N.jpg (old ones removed). Partial pass (--scenes) -> contact_scenes_N.jpg, leaving the full set alone.
  const prefix = only ? 'contact_scenes_' : 'contact_';
  for (const f of fs.readdirSync(OUT)) if (f.startsWith(prefix) && f.endsWith('.jpg') && (only || !f.startsWith('contact_scenes_'))) fs.rmSync(path.join(OUT, f));
  // Contact sheets: 12 stills per image, labelled "id type @time". Cheap to review in one look.
  const qaDir = path.join(ROOT, 'public', '_qa');
  fs.rmSync(qaDir, {recursive: true, force: true});
  fs.mkdirSync(qaDir, {recursive: true});
  const types = Object.fromEntries((video.chapters || []).flatMap((c) => c.scenes || []).map((s) => [s.id, s.visual?.type]));
  const items = list.map((s) => {
    fs.copyFileSync(path.join(dir, `${s.id}.jpg`), path.join(qaDir, `${s.id}.jpg`));
    const frame = s.from + Math.round(s.durationInFrames * at);
    return {file: `_qa/${s.id}.jpg`, label: `${s.id} · ${types[s.id] || ''} · ${fmtTime(frame / timeline.fps)}`};
  });
  const sheetUrl = await bundle({entryPoint: path.join(SRC, 'index.ts'), publicDir: path.join(ROOT, 'public')});
  for (let i = 0; i * 12 < items.length; i++) {
    const page = items.slice(i * 12, i * 12 + 12);
    const c = await selectComposition({serveUrl: sheetUrl, id: 'ContactSheet', inputProps: {items: page}, browserExecutable, chromiumOptions, ...quiet});
    const output = path.join(OUT, `${prefix}${i + 1}.jpg`);
    await renderStill({composition: c, serveUrl: sheetUrl, frame: 0, output, inputProps: {items: page}, imageFormat: 'jpeg', jpegQuality: 80, browserExecutable, chromiumOptions, ...quiet});
    console.log(`  contact sheet -> out/${prefix}${i + 1}.jpg (${page.map((p) => p.file.slice(4, -4)).join(', ')})`);
  }
  fs.rmSync(qaDir, {recursive: true, force: true});
}

async function thumb() {
  const c = await comp('Thumbnail');
  const output = path.join(OUT, 'thumbnail.png');
  await renderStill({composition: c, serveUrl, frame: c.durationInFrames - 1, output, imageFormat: 'png', browserExecutable, chromiumOptions, ...quiet});
  console.log('  thumbnail -> out/thumbnail.png');
}

async function vid() {
  const main = await comp('Main');
  const fr = opt('frames');
  const frameRange = fr ? fr.split('-').map(Number) : null;
  const output = path.join(OUT, fr ? `preview_${fr}.mp4` : 'video.mp4');
  const t0 = Date.now();
  let last = -1;
  await renderMedia({
    composition: main,
    serveUrl,
    codec: 'h264',
    crf: 18,
    audioCodec: 'aac',
    audioBitrate: '192k',
    outputLocation: output,
    frameRange,
    concurrency,
    browserExecutable,
    chromiumOptions,
    ...quiet,
    imageFormat: 'jpeg',
    jpegQuality: 90,
    onProgress: ({progress}) => {
      const pct = Math.floor(progress * 100);
      if (pct >= last + 5) {
        last = pct;
        const el = (Date.now() - t0) / 1000;
        const eta = progress > 0.01 ? (el / progress) * (1 - progress) : 0;
        console.log(`  render ${pct}%  elapsed ${fmtTime(el)}  eta ${fmtTime(eta)}`);
      }
    },
  });
  console.log(`  video -> ${path.relative(ROOT, output)} (${fmtTime((Date.now() - t0) / 1000)} to render)`);
}

if (mode === 'stills') await stills();
else if (mode === 'thumb') await thumb();
else if (mode === 'video') await vid();
else if (mode === 'all') {
  await thumb();
  await vid();
} else {
  console.error(`unknown mode ${mode}`);
  process.exit(1);
}
