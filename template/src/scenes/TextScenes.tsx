import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig, Img, staticFile} from 'remotion';
import {activeIndex, appearAt, ease, findPhrase, idle, pop, pulseAt, rand, useAppear, useCueTimes, useScene} from '../lib';
import {color} from '../theme';
import {Pill, SceneHeading, onColor} from '../components/common';

// Letters/words that drop in with overshoot. Used by title, chapter and kinetic scenes.
const KineticWords: React.FC<{text: string; at: number; step?: number; style: React.CSSProperties; highlight?: string[]; hl?: string}> = ({
  text,
  at,
  step = 0.07,
  style,
  highlight = [],
  hl,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const hs = highlight.map((h) => h.toLowerCase());
  return (
    <div style={style}>
      {text.split(/\s+/).map((w, i) => {
        const p = pop(frame, fps, at + i * step, {from: 0.3, rot: i % 2 ? 8 : -8});
        const isH = hs.some((h) => w.toLowerCase().replace(/[^a-z0-9]/g, '').startsWith(h.replace(/[^a-z0-9]/g, '')));
        return (
          <span
            key={i}
            style={{
              display: 'inline-block',
              marginRight: '0.25em',
              opacity: p.opacity,
              transform: `translateY(${-p.y * 1.2}px) scale(${p.scale}) rotate(${p.rot}deg)`,
              color: isH ? hl : undefined,
            }}
          >
            {w}
          </span>
        );
      })}
    </div>
  );
};

// ---------- title: opening card ----------
// {type:"title", title, subtitle?, kicker?, highlight?:[words]}
export const TitleScene: React.FC = () => {
  const {scene, theme} = useScene();
  const v = scene.visual;
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const n = (v.title || '').split(/\s+/).length;
  const b = appearAt(frame, fps, 0.25 + n * 0.07);
  const k = pop(frame, fps, 0.05);
  return (
    <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', textAlign: 'center'}}>
      <svg width="1920" height="1080" style={{position: 'absolute'}}>
        {[0, 1, 2, 3].map((i) => (
          <circle
            key={i}
            cx={960}
            cy={540}
            r={(220 + i * 140) * ease(frame, [i * 3, 20 + i * 3], [0.3, 1]) + Math.sin(frame / 30 + i) * 12}
            fill="none"
            stroke={[theme.accent, theme.accent2, theme.accent3][i % 3]}
            strokeOpacity={0.22 - i * 0.04}
            strokeWidth={4}
            strokeDasharray={`${30 + i * 20} ${18 + i * 6}`}
            transform={`rotate(${frame * (0.4 + i * 0.15) * (i % 2 ? -1 : 1)} 960 540)`}
          />
        ))}
      </svg>
      {v.kicker && (
        <div style={{opacity: k.opacity, transform: `scale(${k.scale})`, marginBottom: 24}}>
          <Pill text={v.kicker} bg={theme.accent} fg={onColor(theme.accent)} size={30} />
        </div>
      )}
      <KineticWords
        text={v.title || ''}
        at={0.15}
        highlight={v.highlight}
        hl={theme.accent}
        style={{fontFamily: theme.headingFont, fontWeight: 800, fontSize: v.title?.length > 28 ? 104 : 132, lineHeight: 1.08, color: theme.ink, maxWidth: 1600}}
      />
      <div style={{height: 8, width: 300 * b, background: theme.accent, borderRadius: 4, margin: '28px 0'}} />
      {v.subtitle && (
        <div style={{fontFamily: theme.bodyFont, fontSize: 42, color: theme.muted, opacity: b, transform: `translateY(${(1 - b) * 30}px)`, maxWidth: 1400}}>
          {v.subtitle}
        </div>
      )}
    </AbsoluteFill>
  );
};

// ---------- chapter: section divider (short, ~2s, usually silent) ----------
// {type:"chapter", number, title, subtitle?}
export const ChapterScene: React.FC = () => {
  const {scene, theme} = useScene();
  const v = scene.visual;
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const bar = ease(frame, [0, 0.35 * fps], [0, 1]);
  const num = pop(frame, fps, 0.05, {from: 0.2, rot: -14});
  return (
    <AbsoluteFill style={{justifyContent: 'center', alignItems: 'flex-start', paddingLeft: 220}}>
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            left: 0,
            top: 300 + i * 180,
            height: 120,
            width: `${bar * (70 - i * 18)}%`,
            background: [theme.accent, theme.accent2, theme.accent3][i],
            opacity: 0.14,
            transform: `skewX(-20deg) translateX(${-80 + Math.sin(frame / 20 + i) * 20}px)`,
          }}
        />
      ))}
      <div
        style={{
          position: 'absolute',
          right: 200,
          top: 230,
          fontFamily: theme.headingFont,
          fontWeight: 900,
          fontSize: 520,
          color: theme.accent,
          opacity: 0.18 * num.opacity,
          transform: `scale(${num.scale}) rotate(${num.rot}deg)`,
        }}
      >
        {v.number}
      </div>
      <div style={{fontFamily: theme.headingFont, fontSize: 50, color: theme.accent, letterSpacing: 8 * bar, textTransform: 'uppercase', opacity: bar}}>
        {v.label || 'Chapter'} {v.number}
      </div>
      <KineticWords
        text={v.title || ''}
        at={0.12}
        step={0.06}
        style={{fontFamily: theme.headingFont, fontWeight: 800, fontSize: 124, lineHeight: 1.05, color: theme.ink, maxWidth: 1400}}
      />
      {v.subtitle && (
        <div style={{fontFamily: theme.bodyFont, fontSize: 40, color: theme.muted, marginTop: 20, opacity: appearAt(frame, fps, 0.5)}}>{v.subtitle}</div>
      )}
    </AbsoluteFill>
  );
};

// ---------- kinetic: big punchy words in sync with the narration ----------
// {type:"kinetic", text?:"WORDS ON SCREEN", highlight?:[words], align?:"center"|"left"}
// Without `text`, the narration itself is shown, word by word, as it is spoken.
export const KineticScene: React.FC = () => {
  const {scene, theme, words} = useScene();
  const v = scene.visual;
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const text: string[] = (v.text || words.map((w) => w.w).join(' ')).split(/\s+/).filter(Boolean);
  // reveal each on-screen word when the narrator says it (or steadily if it is not narrated)
  const times = text.map((w, i) => {
    const f = findPhrase(words, w);
    return f !== null && !v.steady ? f : 0.2 + i * 0.22;
  });
  // keep it monotonic
  for (let i = 1; i < times.length; i++) times[i] = Math.max(times[i], times[i - 1] + 0.05);
  const hs = (v.highlight || []).map((h: string) => h.toLowerCase());
  const size = text.length > 14 ? 84 : text.length > 7 ? 110 : 150;
  return (
    <AbsoluteFill style={{justifyContent: 'center', alignItems: v.align === 'left' ? 'flex-start' : 'center', padding: '0 180px'}}>
      <div style={{fontFamily: theme.headingFont, fontWeight: 900, fontSize: size, lineHeight: 1.12, color: theme.ink, textAlign: v.align === 'left' ? 'left' : 'center', textTransform: v.upper === false ? 'none' : 'uppercase'}}>
        {text.map((w, i) => {
          const p = pop(frame, fps, times[i], {from: 1.8, rot: 0});
          const isH = hs.some((h: string) => w.toLowerCase().startsWith(h));
          const pu = pulseAt(frame, fps, times[i], 0.35);
          return (
            <span
              key={i}
              style={{
                display: 'inline-block',
                marginRight: '0.28em',
                opacity: t < times[i] - 0.02 ? 0 : p.opacity,
                transform: `scale(${p.scale * (1 + pu * 0.04)})`,
                color: isH ? theme.accent : undefined,
                background: isH ? `linear-gradient(transparent 62%, ${theme.accent2}55 62%)` : undefined,
              }}
            >
              {w}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

// ---------- list: key points with icons; the point being talked about is spotlit ----------
// {type:"list", title?, items:[{icon?, text, sub?, cue?}], layout?: "column"|"grid"}
export const ListScene: React.FC = () => {
  const {scene, theme} = useScene();
  const v = scene.visual;
  const items = v.items || [];
  const times = useCueTimes(items);
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const act = activeIndex(times, frame / fps);
  const grid = v.layout === 'grid' || items.length > 5;
  return (
    <AbsoluteFill>
      <SceneHeading text={v.title} sub={v.subtitle} theme={theme} />
      <div
        style={{
          position: 'absolute',
          top: v.title ? 260 : 140,
          left: 180,
          right: 180,
          bottom: 150,
          display: 'grid',
          gridTemplateColumns: grid ? '1fr 1fr' : '1fr',
          gap: grid ? '28px 60px' : 26,
          alignContent: 'center',
        }}
      >
        {items.map((it: any, i: number) => {
          const p = pop(frame, fps, times[i], {from: 0.5, rot: 0});
          const c = color(theme, it.color, i);
          const on = i === act;
          const fo = on ? 1 : act > i ? 0.55 : 1;
          const id = idle(frame, i, 0.6);
          const pu = pulseAt(frame, fps, times[i] + 0.05, 0.4);
          return (
            <div
              key={i}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 28,
                padding: '12px 20px',
                borderRadius: 26,
                background: on ? `${c}22` : 'transparent',
                opacity: p.opacity * fo,
                transform: `translateX(${(1 - p.s) * 120}px) scale(${on ? 1.03 : 1})`,
              }}
            >
              <div
                style={{
                  flex: '0 0 auto',
                  width: 92,
                  height: 92,
                  borderRadius: 24,
                  background: c,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 50,
                  color: onColor(c),
                  fontFamily: theme.headingFont,
                  fontWeight: 800,
                  boxShadow: `0 8px 20px rgba(0,0,0,0.18), 0 0 0 ${pu * 14}px ${c}55`,
                  transform: `scale(${p.scale * (1 + pu * 0.15)}) rotate(${p.rot * 3 + id.rot * 2}deg) translateY(${id.y}px)`,
                }}
              >
                {it.icon || i + 1}
              </div>
              <div>
                <div style={{fontFamily: theme.bodyFont, fontWeight: 700, fontSize: 44, color: theme.ink}}>{it.text}</div>
                {it.sub && <div style={{fontFamily: theme.bodyFont, fontSize: 30, color: theme.muted, marginTop: 4}}>{it.sub}</div>}
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

// ---------- comparison: two cards that flip in, VS badge slams between ----------
// {type:"comparison", title?, left:{title, icon?, color?, points:[...], cue?}, right:{...}, vs?: "VS"}
export const ComparisonScene: React.FC = () => {
  const {scene, theme} = useScene();
  const v = scene.visual;
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const sides = [v.left || {}, v.right || {}];
  const allPoints = sides.flatMap((s: any) => (s.points || []).map((p: any) => (typeof p === 'string' ? {text: p} : p)));
  const times = useCueTimes([{cue: sides[0].cue}, {cue: sides[1].cue}, ...allPoints], {spread: 0.75});
  let k = 2;
  const vs = pop(frame, fps, Math.max(times[0], times[1]) + 0.15, {from: 3, rot: 30});
  return (
    <AbsoluteFill>
      <SceneHeading text={v.title} theme={theme} />
      <div style={{position: 'absolute', top: v.title ? 240 : 130, left: 120, right: 120, bottom: 170, display: 'flex', gap: 120, alignItems: 'center', perspective: 1400}}>
        {sides.map((s: any, si: number) => {
          const c = color(theme, s.color, si);
          const a = appearAt(frame, fps, times[si], 12);
          const id = idle(frame, si * 3, 0.5);
          const pts = (s.points || []).map((p: any) => (typeof p === 'string' ? {text: p} : p));
          return (
            <div
              key={si}
              style={{
                flex: 1,
                background: theme.bg2,
                borderRadius: 32,
                borderTop: `14px solid ${c}`,
                padding: '40px 48px',
                minHeight: 380,
                boxSizing: 'border-box',
                opacity: Math.min(1, a * 1.5),
                transform: `rotateY(${(1 - a) * (si ? -80 : 80)}deg) translateY(${id.y}px) rotate(${id.rot * 0.5}deg)`,
                boxShadow: '0 14px 40px rgba(0,0,0,0.18)',
              }}
            >
              <div style={{display: 'flex', alignItems: 'center', gap: 20, marginBottom: 28}}>
                {s.icon && <div style={{fontSize: 70, transform: `rotate(${Math.sin(frame / 15 + si) * 6}deg)`}}>{s.icon}</div>}
                <div style={{fontFamily: theme.headingFont, fontSize: 60, fontWeight: 800, color: c}}>{s.title}</div>
              </div>
              {pts.map((p: any, pi: number) => {
                const t = times[k++];
                const pp = pop(frame, fps, t, {from: 0.6, rot: 0});
                return (
                  <div
                    key={pi}
                    style={{display: 'flex', gap: 18, alignItems: 'baseline', fontFamily: theme.bodyFont, fontSize: 38, color: theme.ink, marginBottom: 20, opacity: pp.opacity, transform: `translateX(${(1 - pp.s) * 60}px)`}}
                  >
                    <span style={{color: c, fontWeight: 900, display: 'inline-block', transform: `scale(${1 + pulseAt(frame, fps, t, 0.4) * 0.8})`}}>●</span>
                    <span>{p.text}</span>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
      <div
        style={{
          position: 'absolute',
          left: 960 - 60,
          top: 540 - 40,
          width: 120,
          height: 120,
          borderRadius: 60,
          background: theme.ink,
          color: theme.bg,
          fontFamily: theme.headingFont,
          fontWeight: 900,
          fontSize: 46,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          opacity: vs.opacity,
          transform: `scale(${vs.scale * (1 + Math.sin(frame / 12) * 0.03)}) rotate(${vs.rot}deg)`,
        }}
      >
        {v.vs || 'VS'}
      </div>
    </AbsoluteFill>
  );
};

// ---------- quote: words light up as they are spoken ----------
// {type:"quote", quote, author?, role?}
export const QuoteScene: React.FC = () => {
  const {scene, theme, words} = useScene();
  const v = scene.visual;
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const qWords = (v.quote || '').split(/\s+/);
  const start = findPhrase(words, qWords.slice(0, 3).join(' '));
  const per = start !== null ? null : 0.12;
  const a = useAppear(0.1);
  const mark = pop(frame, fps, 0.05, {from: 0.2, rot: -20});
  return (
    <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', padding: '0 220px'}}>
      <div
        style={{
          fontFamily: theme.headingFont,
          fontSize: 300,
          color: theme.accent,
          opacity: 0.3 * mark.opacity,
          position: 'absolute',
          top: 90,
          left: 170,
          transform: `scale(${mark.scale}) rotate(${mark.rot + Math.sin(frame / 30) * 3}deg)`,
        }}
      >
        “
      </div>
      <div style={{fontFamily: theme.headingFont, fontSize: qWords.length > 30 ? 54 : 68, lineHeight: 1.3, color: theme.ink, textAlign: 'center'}}>
        {qWords.map((w: string, i: number) => {
          let at: number;
          if (per !== null) at = 0.3 + i * per;
          else {
            const idx = words.findIndex((x) => x.s >= (start as number) - 0.01);
            at = words[idx + i]?.s ?? (start as number) + i * 0.3;
          }
          const o = interpolate(t, [at - 0.05, at + 0.15], [0.12, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
          const lift = interpolate(t, [at - 0.05, at + 0.15], [10, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
          return (
            <span key={i} style={{opacity: o, display: 'inline-block', transform: `translateY(${lift}px)`, marginRight: '0.25em'}}>
              {w}
            </span>
          );
        })}
      </div>
      {v.author && (
        <div style={{marginTop: 50, fontFamily: theme.bodyFont, fontSize: 36, color: theme.muted, opacity: a, transform: `translateY(${(1 - a) * 20}px)`}}>
          — <b style={{color: theme.ink}}>{v.author}</b>
          {v.role ? `, ${v.role}` : ''}
        </div>
      )}
    </AbsoluteFill>
  );
};

// ---------- stat: number counts up, ring fills, burst on landing ----------
// {type:"stat", value, prefix?, suffix?, decimals?, label, context?, cue?, ring?: 0..1 (fraction to fill, default 1)}
export const StatScene: React.FC = () => {
  const {scene, theme} = useScene();
  const v = scene.visual;
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const [t0] = useCueTimes([{cue: v.cue}], {start: 0.15});
  const p = ease(frame, [t0 * fps, (t0 + 0.9) * fps], [0, 1]);
  const value = Number(v.value) * p;
  const dec = v.decimals ?? (Number(v.value) % 1 ? 1 : 0);
  const shown = value.toLocaleString('en-US', {minimumFractionDigits: dec, maximumFractionDigits: dec});
  const land = t0 + 0.9;
  const pu = pulseAt(frame, fps, land, 0.35);
  const lab = pop(frame, fps, t0 + 0.35, {from: 0.7, rot: 0});
  const burst = ease(frame, [land * fps, (land + 0.6) * fps], [0, 1]);
  const R = 340;
  const full = `${v.prefix || ''}${Number(v.value).toLocaleString('en-US', {minimumFractionDigits: dec, maximumFractionDigits: dec})}${v.suffix || ''}`;
  const numSize = Math.min(210, Math.round(1150 / Math.max(3, full.length)));
  const ringP = p * (v.ring ?? 1);
  return (
    <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', textAlign: 'center'}}>
      <svg width="1920" height="1080" style={{position: 'absolute'}}>
        <g transform={`rotate(${-90 + frame * 0.2} 960 500)`}>
          <circle cx={960} cy={500} r={R} fill="none" stroke={theme.muted} strokeOpacity={0.15} strokeWidth={18} />
          <circle cx={960} cy={500} r={R} fill="none" stroke={theme.accent} strokeWidth={18} strokeLinecap="round" strokeDasharray={`${2 * Math.PI * R * ringP} 9999`} />
        </g>
        {burst > 0 &&
          burst < 1 &&
          Array.from({length: 16}).map((_, i) => {
            const a = (i / 16) * Math.PI * 2;
            const r1 = R + 20 + burst * 60;
            const r2 = r1 + 40 * (1 - burst);
            return (
              <line
                key={i}
                x1={960 + Math.cos(a) * r1}
                y1={500 + Math.sin(a) * r1}
                x2={960 + Math.cos(a) * r2}
                y2={500 + Math.sin(a) * r2}
                stroke={[theme.accent, theme.accent2, theme.accent3][i % 3]}
                strokeWidth={8}
                strokeLinecap="round"
                opacity={1 - burst}
              />
            );
          })}
        {Array.from({length: 8}).map((_, i) => {
          const a = frame / 50 + (i / 8) * Math.PI * 2;
          return <circle key={i} cx={960 + Math.cos(a) * (R + 70)} cy={500 + Math.sin(a) * (R + 70)} r={6 + rand(i) * 6} fill={theme.accent2} opacity={0.35 * p} />;
        })}
      </svg>
      <div style={{marginTop: -60, fontFamily: theme.headingFont, fontWeight: 900, fontSize: numSize, lineHeight: 1, color: theme.accent, transform: `scale(${0.7 + 0.3 * Math.min(1, p * 2) + pu * 0.12})`}}>
        {v.prefix || ''}
        {shown}
        {v.suffix || ''}
      </div>
      <div style={{fontFamily: theme.bodyFont, fontWeight: 700, fontSize: 44, color: theme.ink, opacity: lab.opacity, transform: `translateY(${lab.y}px) scale(${lab.scale})`, marginTop: 14, maxWidth: 560}}>
        {v.label}
      </div>
      {v.context && (
        <div style={{position: 'absolute', top: 70, fontFamily: theme.bodyFont, fontSize: 34, color: theme.muted, opacity: lab.opacity, maxWidth: 1300}}>{v.context}</div>
      )}
    </AbsoluteFill>
  );
};

// ---------- image: user-supplied picture with Ken Burns + parallax tilt ----------
// {type:"image", src:"images/foo.jpg" (inside public/), caption?, credit?}
export const ImageScene: React.FC = () => {
  const {scene, theme, durationInFrames} = useScene();
  const v = scene.visual;
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = interpolate(frame, [0, durationInFrames], [1.04, 1.18]);
  const x = interpolate(frame, [0, durationInFrames], [-30, 30]);
  const a = pop(frame, fps, 0, {from: 0.85, rot: -2});
  return (
    <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', perspective: 1600}}>
      <div
        style={{
          width: 1500,
          height: 840,
          overflow: 'hidden',
          borderRadius: 24,
          boxShadow: '0 20px 60px rgba(0,0,0,0.35)',
          border: `8px solid ${theme.bg2}`,
          opacity: a.opacity,
          transform: `scale(${a.scale}) rotate(${a.rot}deg) rotateY(${Math.sin(frame / 60) * 3}deg)`,
        }}
      >
        <Img src={staticFile(v.src)} style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${s}) translateX(${x}px)`}} />
      </div>
      {v.caption && <div style={{position: 'absolute', top: 40, fontFamily: theme.headingFont, fontSize: 48, color: theme.ink}}>{v.caption}</div>}
      {v.credit && (
        <div style={{position: 'absolute', right: 230, bottom: 135, fontFamily: theme.bodyFont, fontSize: 20, color: '#fff', opacity: 0.8}}>{v.credit}</div>
      )}
    </AbsoluteFill>
  );
};
