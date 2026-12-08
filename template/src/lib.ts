import React, {createContext, useContext} from 'react';
import {Easing, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import type {Theme} from './theme';

export type Word = {w: string; s: number; e: number}; // seconds, relative to scene start

export type SceneCtxValue = {
  scene: any;
  words: Word[];
  theme: Theme;
  durationInFrames: number;
};

export const SceneCtx = createContext<SceneCtxValue>(null as any);
export const useScene = () => useContext(SceneCtx);

export const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

// A cue says WHEN something appears inside a scene.
//   number -> seconds after scene start
//   string -> the moment the narrator starts saying that word/phrase (first match)
//   "+2.5" -> 2.5 seconds after the previous item's cue (handled by caller via resolveCues)
// Returns seconds, or null when the phrase is not in the narration.
export const findPhrase = (words: Word[], phrase: string): number | null => {
  const target = norm(phrase).split(' ').filter(Boolean);
  if (!target.length) return null;
  const ws = words.map((w) => norm(w.w));
  for (let i = 0; i < ws.length; i++) {
    let ok = true;
    for (let j = 0; j < target.length; j++) {
      const got = ws[i + j];
      if (got === undefined) {
        ok = false;
        break;
      }
      // allow plurals / possessives / numbers glued to words
      if (!(got === target[j] || got.startsWith(target[j]) || target[j].startsWith(got) && got.length > 2)) {
        ok = false;
        break;
      }
    }
    if (ok) return words[i].s;
  }
  return null;
};

// Resolve cues for a list of items. Items without a cue are spread evenly across
// the narrated part of the scene so nothing sits frozen.
export const resolveCues = (
  items: any[],
  words: Word[],
  durationSec: number,
  opts: {start?: number; spread?: number} = {}
): number[] => {
  const start = opts.start ?? 0.4;
  const spreadEnd = Math.max(start + 0.5, (opts.spread ?? 0.7) * durationSec);
  const n = items.length;
  let prev = start;
  return items.map((it, i) => {
    const c = it?.cue;
    let t: number | null = null;
    if (typeof c === 'number') t = c;
    else if (typeof c === 'string' && /^\+\d/.test(c)) t = prev + parseFloat(c.slice(1));
    else if (typeof c === 'string') t = findPhrase(words, c);
    if (t === null || Number.isNaN(t)) t = n <= 1 ? start : start + ((spreadEnd - start) * i) / (n - 1);
    t = Math.max(0, Math.min(t, Math.max(0, durationSec - 0.5)));
    prev = t;
    return t;
  });
};

export const useCueTimes = (items: any[] = [], opts?: {start?: number; spread?: number}) => {
  const {words, durationInFrames} = useScene();
  const {fps} = useVideoConfig();
  return resolveCues(items, words, durationInFrames / fps, opts);
};

// 0 -> 1 spring that starts at `atSec`.
export const useAppear = (atSec: number, cfg: {damping?: number; durationInFrames?: number} = {}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return spring({
    frame: frame - Math.round(atSec * fps),
    fps,
    config: {damping: cfg.damping ?? 16, mass: 0.7, stiffness: 120},
    durationInFrames: cfg.durationInFrames,
  });
};

export const appearAt = (frame: number, fps: number, atSec: number, damping = 16) =>
  spring({frame: frame - Math.round(atSec * fps), fps, config: {damping, mass: 0.7, stiffness: 120}});

export const ease = (frame: number, range: [number, number], out: [number, number]) =>
  interpolate(frame, range, out, {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.45, 0, 0.2, 1),
  });

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

// Deterministic pseudo-random (renders must be identical frame to frame).
export const rand = (seed: number) => {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};

export const h = React.createElement;

// ---------- motion helpers (use these in every scene, including custom ones) ----------
// Elements should never sit still: pop in with overshoot, then keep a gentle idle motion.

// Bouncy entrance. Returns values for a transform: scale, y offset, rotation, opacity.
export const pop = (frame: number, fps: number, atSec: number, opts: {from?: number; rot?: number} = {}) => {
  const s = spring({frame: frame - Math.round(atSec * fps), fps, config: {damping: 9, mass: 0.6, stiffness: 140}});
  const o = Math.min(1, spring({frame: frame - Math.round(atSec * fps), fps, config: {damping: 20}}) * 1.4);
  return {
    s,
    opacity: o,
    scale: (opts.from ?? 0.4) + (1 - (opts.from ?? 0.4)) * s,
    y: (1 - s) * 50,
    rot: (1 - s) * (opts.rot ?? -6),
  };
};
export const popStyle = (frame: number, fps: number, atSec: number, opts?: {from?: number; rot?: number}): React.CSSProperties => {
  const p = pop(frame, fps, atSec, opts);
  return {opacity: p.opacity, transform: `translateY(${p.y}px) scale(${p.scale}) rotate(${p.rot}deg)`};
};

// Idle motion after an element has appeared: small float + sway, phase-shifted per index.
export const idle = (frame: number, i = 0, amp = 1) => ({
  y: Math.sin(frame / 22 + i * 1.7) * 6 * amp,
  rot: Math.sin(frame / 37 + i) * 1.2 * amp,
  scale: 1 + Math.sin(frame / 29 + i * 2.1) * 0.012 * amp,
});
export const idleStyle = (frame: number, i = 0, amp = 1): React.CSSProperties => {
  const d = idle(frame, i, amp);
  return {transform: `translateY(${d.y}px) rotate(${d.rot}deg) scale(${d.scale})`};
};

// Pulse that fires once at atSec (0 -> 1 -> 0 over ~0.5s). Good for emphasis on a cue.
export const pulseAt = (frame: number, fps: number, atSec: number, len = 0.5) => {
  const x = (frame / fps - atSec) / len;
  return x < 0 || x > 1 ? 0 : Math.sin(x * Math.PI);
};

// Index of the item currently being talked about (the last one whose cue has passed).
export const activeIndex = (times: number[], tSec: number) => {
  let a = -1;
  times.forEach((t, i) => {
    if (tSec >= t) a = i;
  });
  return a;
};
