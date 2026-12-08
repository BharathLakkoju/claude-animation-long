import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig, Easing} from 'remotion';
import {findPhrase, pop, rand, useScene} from '../lib';
import type {Theme} from '../theme';

const dark = (t: Theme) => ['midnight', 'neon', 'chalk'].includes(t.name);

// Background that is always moving: drifting colour blobs, a scrolling dot grid and floating outline shapes.
export const Background: React.FC<{theme: Theme; calm?: boolean}> = ({theme, calm}) => {
  const frame = useCurrentFrame();
  const d = dark(theme);
  const k = calm ? 0.5 : 1;
  const blobs = [theme.accent, theme.accent2, theme.accent3];
  return (
    <AbsoluteFill style={{background: `radial-gradient(ellipse at 50% 40%, ${theme.bg} 0%, ${theme.bg} 40%, ${theme.bg2} 100%)`, overflow: 'hidden'}}>
      {blobs.map((c, i) => {
        const x = 960 + Math.sin(frame / (160 + i * 40) + i * 2) * 700;
        const y = 540 + Math.cos(frame / (190 + i * 30) + i) * 380;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: x - 450,
              top: y - 450,
              width: 900,
              height: 900,
              borderRadius: 450,
              background: `radial-gradient(circle, ${c} 0%, rgba(0,0,0,0) 65%)`,
              opacity: (d ? 0.16 : 0.1) * k,
            }}
          />
        );
      })}
      <svg width="1920" height="1080" style={{position: 'absolute', inset: 0}}>
        <defs>
          <pattern id="dotgrid" width="48" height="48" patternUnits="userSpaceOnUse" patternTransform={`translate(${(frame * 0.6) % 48} ${(frame * 0.3) % 48})`}>
            <circle cx="2" cy="2" r="2" fill={d ? theme.ink : theme.muted} />
          </pattern>
        </defs>
        <rect width="1920" height="1080" fill="url(#dotgrid)" opacity={(d ? 0.07 : 0.06) * k} />
        {Array.from({length: 10}).map((_, i) => {
          const sp = 0.25 + rand(i + 11) * 0.5;
          const x = ((rand(i + 1) * 2100 + frame * sp * k) % 2200) - 140;
          const y = rand(i + 3) * 1080 + Math.sin(frame / 45 + i) * 18;
          const s = 18 + rand(i + 5) * 34;
          const r = frame * (0.3 + rand(i + 2)) * (i % 2 ? 1 : -1);
          const col = [theme.accent, theme.accent2, theme.accent3][i % 3];
          const op = (d ? 0.22 : 0.16) * k;
          const shape = i % 4;
          return (
            <g key={i} transform={`translate(${x} ${y}) rotate(${r})`} opacity={op} fill="none" stroke={col} strokeWidth={3}>
              {shape === 0 && <circle r={s} />}
              {shape === 1 && <path d={`M0,${-s} L${s * 0.87},${s / 2} L${-s * 0.87},${s / 2} Z`} />}
              {shape === 2 && <rect x={-s / 2} y={-s / 2} width={s} height={s} rx={4} />}
              {shape === 3 && <path d={`M${-s / 2},0 L${s / 2},0 M0,${-s / 2} L0,${s / 2}`} strokeLinecap="round" />}
            </g>
          );
        })}
      </svg>
      <AbsoluteFill style={{background: `radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(0,0,0,${d ? 0.45 : 0.16}) 100%)`}} />
    </AbsoluteFill>
  );
};

// Camera: continuous push + drift + slight roll, plus quick punch-ins on `scene.punch` words.
// scene.camera: "push" (default) | "pull" | "pan-left" | "pan-right" | "still" | "none"
export const Camera: React.FC<{children: React.ReactNode; mode?: string}> = ({children, mode}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {durationInFrames, scene, words} = useScene();
  const p = frame / Math.max(1, durationInFrames);
  let scale = 1;
  let x = Math.sin(frame / 80) * 6;
  const y = Math.sin(frame / 60) * 5;
  const roll = Math.sin(frame / 110) * 0.35;
  switch (mode || 'push') {
    case 'pull':
      scale = interpolate(p, [0, 1], [1.12, 1.0]);
      break;
    case 'pan-left':
      scale = 1.08;
      x += interpolate(p, [0, 1], [70, -70]);
      break;
    case 'pan-right':
      scale = 1.08;
      x += interpolate(p, [0, 1], [-70, 70]);
      break;
    case 'still':
      scale = 1 + p * 0.02;
      break;
    default:
      scale = interpolate(p, [0, 1], [1.0, 1.1], {easing: Easing.inOut(Easing.quad)});
  }
  // punch-ins: brief 5% zoom on chosen words
  for (const w of scene.punch || []) {
    const at = typeof w === 'number' ? w : findPhrase(words, w);
    if (at === null) continue;
    const dt = frame / fps - at;
    if (dt >= 0 && dt < 0.6) scale *= 1 + 0.05 * Math.sin((dt / 0.6) * Math.PI);
  }
  return (
    <AbsoluteFill style={{transform: `translate(${x}px, ${y}px) scale(${scale}) rotate(${roll}deg)`, transformOrigin: '50% 50%'}}>
      {children}
    </AbsoluteFill>
  );
};

// Fast entrance transitions between scenes (no dip to black, which slows the pace).
// scene.transition: "slide" | "whip" | "zoom" | "rise" | "wipe" | "cut"   (default rotates by scene index)
const ORDER = ['slide', 'zoom', 'whip', 'rise', 'slide', 'wipe'];
export const SceneTransition: React.FC<{children: React.ReactNode; index: number; kind?: string}> = ({children, index, kind}) => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useScene();
  const k = kind || ORDER[index % ORDER.length];
  const IN = k === 'whip' ? 7 : 10;
  const e = interpolate(frame, [0, IN], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
  const out = interpolate(frame, [durationInFrames - 5, durationInFrames], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.in(Easing.cubic)});
  let transform = '';
  let filter = '';
  let clip: string | undefined;
  let opacity = 1;
  switch (k) {
    case 'cut':
      break;
    case 'whip':
      transform = `translateX(${(1 - e) * 700}px)`;
      filter = `blur(${(1 - e) * 26}px)`;
      break;
    case 'zoom':
      transform = `scale(${1.25 - 0.25 * e})`;
      opacity = e;
      break;
    case 'rise':
      transform = `translateY(${(1 - e) * 140}px)`;
      opacity = e;
      break;
    case 'wipe':
      clip = `inset(0 ${(1 - e) * 100}% 0 0)`;
      break;
    default:
      transform = `translateX(${(1 - e) * 220}px)`;
      filter = `blur(${(1 - e) * 10}px)`;
      opacity = e;
  }
  // quick exit: slight push + blur in the last 5 frames, so cuts feel like motion
  if (k !== 'cut') {
    transform += ` scale(${1 + out * 0.05})`;
    if (out > 0) filter += ` blur(${out * 6}px)`;
  }
  return <AbsoluteFill style={{transform, filter: filter || undefined, clipPath: clip, opacity}}>{children}</AbsoluteFill>;
};

// Heading: words drop in one by one, underline sweeps, then it gently floats.
export const SceneHeading: React.FC<{text?: string; sub?: string; theme: Theme; top?: number}> = ({text, sub, theme, top = 64}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (!text) return null;
  const ws = text.split(/\s+/);
  const ul = pop(frame, fps, 0.1 + ws.length * 0.06);
  return (
    <div style={{position: 'absolute', top, left: 0, right: 0, textAlign: 'center', transform: `translateY(${Math.sin(frame / 40) * 3}px)`}}>
      <div style={{fontFamily: theme.headingFont, fontSize: 66, fontWeight: 800, color: theme.ink, letterSpacing: 1}}>
        {ws.map((w, i) => {
          const p = pop(frame, fps, 0.05 + i * 0.06, {from: 0.6, rot: 0});
          return (
            <span key={i} style={{display: 'inline-block', opacity: p.opacity, transform: `translateY(${-p.y * 0.8}px) scale(${p.scale})`, marginRight: 18}}>
              {w}
            </span>
          );
        })}
      </div>
      <div style={{margin: '16px auto 0', height: 6, width: 180 * ul.s, background: theme.accent, borderRadius: 3}} />
      {sub && <div style={{fontFamily: theme.bodyFont, fontSize: 30, color: theme.muted, marginTop: 12, opacity: ul.opacity}}>{sub}</div>}
    </div>
  );
};

export const Pill: React.FC<{text: string; bg: string; fg: string; size?: number; style?: React.CSSProperties}> = ({text, bg, fg, size = 28, style}) => (
  <div
    style={{
      display: 'inline-block',
      background: bg,
      color: fg,
      fontFamily: '"Inter", sans-serif',
      fontWeight: 700,
      fontSize: size,
      padding: `${size * 0.3}px ${size * 0.7}px`,
      borderRadius: size,
      whiteSpace: 'nowrap',
      boxShadow: '0 6px 18px rgba(0,0,0,0.18)',
      ...style,
    }}
  >
    {text}
  </div>
);

export const onColor = (hex: string) => {
  const c = hex.replace('#', '');
  if (c.length < 6) return '#fff';
  const r = parseInt(c.slice(0, 2), 16);
  const g = parseInt(c.slice(2, 4), 16);
  const b = parseInt(c.slice(4, 6), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b > 160 ? '#1a1a1a' : '#ffffff';
};

export const useFrameSec = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return frame / fps;
};
