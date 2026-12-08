#!/usr/bin/env node
// Create a new video project from the skill's Remotion template and install dependencies.
//   node <skill>/scripts/new_project.mjs <dest-dir> [--no-install]
// Copies template/ (minus node_modules, out, audio) and runs `npm install`.
// If <dest-dir> already has node_modules from an earlier project, they are kept, which makes it fast.
import fs from 'node:fs';
import path from 'node:path';
import {execSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const template = path.resolve(here, '..', 'template');
const dest = process.argv[2];
if (!dest) {
  console.error('usage: node new_project.mjs <dest-dir> [--no-install]');
  process.exit(1);
}
const abs = path.resolve(dest);
const SKIP = new Set(['node_modules', 'out', '.cache']);

const copy = (src, dst) => {
  const st = fs.statSync(src);
  if (st.isDirectory()) {
    fs.mkdirSync(dst, {recursive: true});
    for (const f of fs.readdirSync(src)) {
      if (SKIP.has(f)) continue;
      copy(path.join(src, f), path.join(dst, f));
    }
  } else {
    // don't carry the sample's generated audio into new projects
    if (/[\\/]public[\\/]audio[\\/].+\.(mp3|json)$/.test(src)) return;
    fs.copyFileSync(src, dst);
  }
};

copy(template, abs);
fs.mkdirSync(path.join(abs, 'public', 'audio'), {recursive: true});
fs.mkdirSync(path.join(abs, 'out'), {recursive: true});
console.log(`Project created at ${abs}`);

if (!process.argv.includes('--no-install')) {
  console.log('Installing dependencies (one-time, ~1-2 min)...');
  execSync('npm install --no-audit --no-fund --loglevel=error', {cwd: abs, stdio: 'inherit'});
}
console.log('\nNext: write src/video.json, then run:\n  node scripts/plan.mjs\n  node scripts/voiceover.mjs\n  node scripts/render.mjs stills\n  node scripts/render.mjs all');
