// Shared helpers for the Node scripts (plan, voiceover, render, youtube).
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const SRC = path.join(ROOT, 'src');
export const PUBLIC = path.join(ROOT, 'public');
export const OUT = path.join(ROOT, 'out');

export const FPS = 30;
// Length policy (minutes). See SKILL.md "Length policy".
export const MIN_MINUTES = 4;
export const TARGET_MAX_MINUTES = 10;
export const HARD_MAX_MINUTES = 12;

export const readJSON = (p, fallback) => {
  try {
    return JSON.parse(fs.readFileSync(p, 'utf8'));
  } catch (e) {
    if (fallback !== undefined) return fallback;
    throw new Error(`Could not read ${p}: ${e.message}`);
  }
};
export const writeJSON = (p, data) => {
  fs.mkdirSync(path.dirname(p), {recursive: true});
  fs.writeFileSync(p, JSON.stringify(data, null, 2));
};

export const loadVideo = () => readJSON(path.join(SRC, 'video.json'));

export const flattenScenes = (video) =>
  (video.chapters || []).flatMap((ch, ci) => (ch.scenes || []).map((s) => ({...s, chapterId: ch.id, chapterIndex: ci, chapterTitle: ch.title})));

export const countWords = (s = '') => s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

export const fmtTime = (sec) => {
  sec = Math.max(0, Math.round(sec));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`;
};

export const norm = (s) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

// Same matching rule as src/lib.ts findPhrase.
export const findPhrase = (words, phrase) => {
  const target = norm(phrase).split(' ').filter(Boolean);
  if (!target.length) return null;
  const ws = words.map((w) => norm(w.w));
  for (let i = 0; i < ws.length; i++) {
    let ok = true;
    for (let j = 0; j < target.length; j++) {
      const got = ws[i + j];
      if (got === undefined || !(got === target[j] || got.startsWith(target[j]) || (target[j].startsWith(got) && got.length > 2))) {
        ok = false;
        break;
      }
    }
    if (ok) return words[i].s;
  }
  return null;
};

// Collect every string cue inside a scene's visual spec (for validation).
export const collectCues = (visual) => {
  const out = [];
  const walk = (o) => {
    if (!o || typeof o !== 'object') return;
    if (Array.isArray(o)) return o.forEach(walk);
    for (const [k, val] of Object.entries(o)) {
      if ((k === 'cue' || k === 'speechCue' || k === 'exitCue') && typeof val === 'string' && !/^\+\d/.test(val)) out.push(val);
      else walk(val);
    }
  };
  walk(visual);
  return out;
};

export const BUILTIN_TYPES = ['title', 'chapter', 'kinetic', 'list', 'comparison', 'quote', 'stat', 'image', 'timeline', 'chart', 'diagram', 'map'];
// Custom per-video scene types registered in src/custom/index.ts (CUSTOM_SCENES = {name: Component, ...})
export const customTypes = () => {
  try {
    const src = fs.readFileSync(path.join(SRC, 'custom', 'index.ts'), 'utf8').replace(/\/\/.*$/gm, '');
    const m = src.match(/CUSTOM_SCENES[^=]*=\s*\{([\s\S]*?)\}/);
    if (!m) return [];
    return m[1]
      .split(',')
      .map((x) => x.split(':')[0].trim().replace(/['"]/g, ''))
      .filter((x) => /^[A-Za-z_$][\w$]*$/.test(x));
  } catch {
    return [];
  }
};
export const SCENE_TYPES = [...BUILTIN_TYPES, ...customTypes()];
// Default speaking rate. Edge voices at +0% are ~146 wpm, which feels slow for YouTube explainers.
export const DEFAULT_RATE = '+12%';

export const countryNames = () => {
  try {
    const w = readJSON(path.join(ROOT, 'node_modules', 'world-atlas', 'countries-50m.json'));
    return w.objects.countries.geometries.map((g) => g.properties?.name).filter(Boolean);
  } catch {
    return null;
  }
};
