import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {ease, idle, pop, pulseAt, useCueTimes, useScene} from '../lib';
import {spring} from 'remotion';
import {color} from '../theme';
import {SceneHeading, onColor} from '../components/common';

// ---------- timeline ----------
// {type:"timeline", title?, events:[{year, label, sub?, icon?, cue?, color?}]}
// Events alternate above/below the line. The view pans so the newest event stays on screen.
export const TimelineScene: React.FC = () => {
  const {scene, theme} = useScene();
  const v = scene.visual;
  const events = v.events || [];
  const times = useCueTimes(events, {spread: 0.8});
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const spacing = 360;
  const total = Math.max(1, events.length - 1) * spacing;
  const fits = total <= 1500;
  const startX = fits ? 960 - total / 2 : 260;
  // which event is "current" -> pan to keep it visible
  const t = frame / fps;
  let cur = 0;
  times.forEach((tt, i) => {
    if (t >= tt) cur = i;
  });
  const panTarget = fits ? 0 : Math.min(0, 1300 - (startX + cur * spacing));
  const prevTarget = fits ? 0 : Math.min(0, 1300 - (startX + Math.max(0, cur - 1) * spacing));
  const sinceCur = t - (times[cur] ?? 0);
  const pan = interpolate(sinceCur, [0, 0.8], [prevTarget, panTarget], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const lineP = ease(frame, [0, 1.0 * fps], [0, 1]);
  const y = 560;
  return (
    <AbsoluteFill>
      <SceneHeading text={v.title} theme={theme} />
      <div style={{position: 'absolute', inset: 0, transform: `translateX(${pan}px)`}}>
        <svg width={Math.max(1920, startX + total + 400)} height="1080" style={{position: 'absolute', left: 0, top: 0}}>
          <line x1={startX - 120} y1={y} x2={startX - 120 + (total + 240) * lineP} y2={y} stroke={theme.ink} strokeOpacity={0.35} strokeWidth={6} strokeLinecap="round" />
          {/* progress line + playhead travelling to the event being narrated */}
          {(() => {
            const prevX = startX + Math.max(0, cur - 1) * spacing;
            const curX = startX + cur * spacing;
            const t0 = times[0] ?? 0;
            const hx =
              t < t0
                ? startX - 120 + 120 * Math.min(1, t / Math.max(0.1, t0))
                : interpolate(sinceCur, [0, 0.6], [cur === 0 ? startX : prevX, curX], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
            return (
              <>
                <line x1={startX - 120} y1={y} x2={hx} y2={y} stroke={theme.accent} strokeWidth={8} strokeLinecap="round" />
                <circle cx={hx} cy={y} r={16 + Math.sin(frame / 6) * 3} fill={theme.accent} />
                <circle cx={hx} cy={y} r={30 + (frame % 30)} fill="none" stroke={theme.accent} strokeWidth={3} opacity={1 - (frame % 30) / 30} />
              </>
            );
          })()}
        </svg>
        {events.map((e: any, i: number) => {
          const up = i % 2 === 0;
          const pp = pop(frame, fps, times[i], {from: 0.3, rot: up ? -8 : 8});
          const a = pp.s;
          const pu = pulseAt(frame, fps, times[i], 0.45);
          const id = idle(frame, i, 0.7);
          const x = startX + i * spacing;
          const c = color(theme, e.color, i);
          const on = i === cur && t >= (times[i] ?? 0);
          return (
            <React.Fragment key={i}>
              <div
                style={{
                  position: 'absolute',
                  left: x - 22,
                  top: y - 22,
                  width: 44,
                  height: 44,
                  borderRadius: 22,
                  background: c,
                  border: `6px solid ${theme.bg}`,
                  boxShadow: `0 0 0 ${pu * 18}px ${c}55`,
                  transform: `scale(${pp.scale * (1 + pu * 0.4)})`,
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  left: x - 2,
                  top: up ? y - 110 * Math.min(1, a) : y,
                  width: 4,
                  height: 110 * Math.min(1, a),
                  background: c,
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  left: x - 170,
                  width: 340,
                  top: up ? y - 330 : y + 120,
                  textAlign: 'center',
                  opacity: pp.opacity * (on || cur < i ? 1 : 0.7),
                  transform: `translateY(${(1 - pp.s) * (up ? 60 : -60) + id.y}px) scale(${pp.scale * (on ? 1.06 : 1)}) rotate(${pp.rot + id.rot}deg)`,
                }}
              >
                {e.icon && <div style={{fontSize: 56, transform: `rotate(${Math.sin(frame / 14 + i) * 8}deg)`}}>{e.icon}</div>}
                <div style={{fontFamily: theme.headingFont, fontWeight: 800, fontSize: 54, color: c}}>{e.year}</div>
                <div style={{fontFamily: theme.bodyFont, fontWeight: 700, fontSize: 32, color: theme.ink, lineHeight: 1.2}}>{e.label}</div>
                {e.sub && <div style={{fontFamily: theme.bodyFont, fontSize: 24, color: theme.muted, marginTop: 4}}>{e.sub}</div>}
              </div>
            </React.Fragment>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

// ---------- chart ----------
// {type:"chart", kind:"bar"|"line", title?, labels:[...], values:[...], unit?, prefix?, highlight?: index, source?}
export const ChartScene: React.FC = () => {
  const {scene, theme} = useScene();
  const v = scene.visual;
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const values: number[] = (v.values || []).map(Number);
  const labels: string[] = v.labels || values.map((_, i) => String(i + 1));
  // round the axis top to a nice number so gridline labels read cleanly (100, 250, 500k...)
  const rawMax = Math.max(...values, 0) * 1.08 || 1;
  const mag = Math.pow(10, Math.floor(Math.log10(rawMax)));
  const max = [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].map((m) => m * mag).find((m) => m >= rawMax) || rawMax;
  const [t0] = useCueTimes([{cue: v.cue}]);
  const W = 1500;
  const H = 600;
  const x0 = 210;
  const y0 = 800;
  const fmt = (n: number) => `${v.prefix || ''}${n >= 100 ? Math.round(n).toLocaleString('en-US') : n.toFixed(n % 1 ? 1 : 0)}${v.unit || ''}`;
  const axis = ease(frame, [t0 * fps, (t0 + 0.6) * fps], [0, 1]);
  return (
    <AbsoluteFill>
      <SceneHeading text={v.title} sub={v.subtitle} theme={theme} />
      <svg width="1920" height="1080" style={{position: 'absolute'}}>
        {[0.25, 0.5, 0.75, 1].map((g, gi) => (
          <g key={gi} opacity={ease(frame, [(t0 + gi * 0.08) * fps, (t0 + 0.4 + gi * 0.08) * fps], [0, 0.5])}>
            <line x1={x0} y1={y0 - H * g} x2={x0 + W * axis} y2={y0 - H * g} stroke={theme.muted} strokeWidth={2} strokeDasharray="6 10" strokeDashoffset={-frame * 0.8} />
            <text x={x0 - 18} y={y0 - H * g + 9} textAnchor="end" fontFamily="Inter" fontSize={22} fill={theme.muted}>
              {fmt(max * g)}
            </text>
          </g>
        ))}
        <line x1={x0} y1={y0} x2={x0 + W * axis} y2={y0} stroke={theme.ink} strokeWidth={4} />
        {v.kind === 'line'
          ? (() => {
              const step = W / Math.max(1, values.length - 1);
              const pts = values.map((val, i) => [x0 + i * step, y0 - (val / max) * H]);
              const p = ease(frame, [(t0 + 0.3) * fps, (t0 + 2.6) * fps], [0, 1]);
              const d = pts.map((pt, i) => `${i ? 'L' : 'M'}${pt[0]},${pt[1]}`).join(' ');
              const len = pts.reduce((acc, pt, i) => (i ? acc + Math.hypot(pt[0] - pts[i - 1][0], pt[1] - pts[i - 1][1]) : 0), 0);
              return (
                <>
                  {(() => {
                    // filled area under the drawn part + glowing dot riding the tip
                    if (pts.length < 2 || p <= 0) return null;
                    const seg = p * (pts.length - 1);
                    const k = Math.min(pts.length - 2, Math.floor(seg));
                    const f2 = seg - k;
                    const tx = pts[k][0] + (pts[k + 1][0] - pts[k][0]) * f2;
                    const ty = pts[k][1] + (pts[k + 1][1] - pts[k][1]) * f2;
                    const area = pts.slice(0, k + 1).map((pt, i) => `${i ? 'L' : 'M'}${pt[0]},${pt[1]}`).join(' ') + ` L${tx},${ty} L${tx},${y0} L${pts[0][0]},${y0} Z`;
                    return (
                      <>
                        <path d={area} fill={theme.accent} opacity={0.13} />
                        <circle cx={tx} cy={ty} r={20 + Math.sin(frame / 5) * 4} fill={theme.accent} opacity={0.45} />
                      </>
                    );
                  })()}
                  <path d={d} fill="none" stroke={theme.accent} strokeWidth={9} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={len} strokeDashoffset={len * (1 - p)} />
                  {pts.map((pt, i) => {
                    const on = p >= i / Math.max(1, values.length - 1) - 0.001;
                    const hl = v.highlight === i || i === pts.length - 1;
                    return (
                      <g key={i} opacity={on ? 1 : 0}>
                        <circle cx={pt[0]} cy={pt[1]} r={hl ? 14 : 9} fill={hl ? theme.accent : theme.ink} />
                        {(hl || values.length <= 8) && (
                          <text x={pt[0]} y={pt[1] - 26} textAnchor="middle" fontFamily="Inter" fontWeight={800} fontSize={30} fill={theme.ink}>
                            {fmt(values[i])}
                          </text>
                        )}
                        <text x={pt[0]} y={y0 + 46} textAnchor="middle" fontFamily="Inter" fontSize={26} fill={theme.muted}>
                          {labels[i]}
                        </text>
                      </g>
                    );
                  })}
                </>
              );
            })()
          : values.map((val, i) => {
              const n = values.length;
              const slot = W / n;
              const bw = Math.min(170, slot * 0.62);
              const x = x0 + slot * i + (slot - bw) / 2;
              // spring with overshoot: bars shoot up past their value and settle
              const g = spring({frame: frame - Math.round((t0 + 0.25 + i * 0.14) * fps), fps, config: {damping: 11, mass: 0.7, stiffness: 110}});
              const bh = Math.max(0, (val / max) * H * g);
              const hl = v.highlight === undefined ? false : v.highlight === i;
              const c = hl ? theme.accent : v.highlight === undefined ? color(theme, undefined, i) : theme.muted;
              return (
                <g key={i}>
                  {hl && <rect x={x - 10} y={y0 - bh - 10} width={bw + 20} height={bh + 10} rx={16} fill={theme.accent} opacity={0.18 + Math.sin(frame / 8) * 0.08} />}
                  <rect x={x} y={y0 - bh} width={bw} height={bh} rx={10} fill={c} />
                  <rect x={x} y={y0 - bh} width={bw * 0.3} height={bh} rx={10} fill="#fff" opacity={0.12} />
                  <text x={x + bw / 2} y={y0 - bh - 18} textAnchor="middle" fontFamily="Inter" fontWeight={800} fontSize={32} fill={theme.ink} opacity={Math.min(1, g)}>
                    {fmt(val * Math.min(1, g))}
                  </text>
                  <text x={x + bw / 2} y={y0 + 46} textAnchor="middle" fontFamily="Inter" fontWeight={600} fontSize={28} fill={theme.muted} opacity={axis}>
                    {labels[i]}
                  </text>
                </g>
              );
            })}
      </svg>
      {v.source && (
        <div style={{position: 'absolute', right: 120, top: 826, fontFamily: theme.bodyFont, fontSize: 22, color: theme.muted}}>Source: {v.source}</div>
      )}
    </AbsoluteFill>
  );
};

// ---------- diagram: boxes + arrows (cause/effect, process, hierarchy) ----------
// {type:"diagram", title?, layout?: "row"|"column"|"cycle"|"manual",
//  nodes:[{id, label, sub?, icon?, color?, x?, y?, cue?}],   // x,y in % of frame for layout "manual"
//  edges:[{from, to, label?, cue?}]}
export const DiagramScene: React.FC = () => {
  const {scene, theme} = useScene();
  const v = scene.visual;
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const nodes = v.nodes || [];
  const edges = v.edges || [];
  const nodeTimes = useCueTimes(nodes, {spread: 0.65});
  const n = nodes.length;
  const layout = v.layout || (n <= 5 ? 'row' : 'cycle');
  const top = v.title ? 200 : 80;
  const pos: Record<string, [number, number]> = {};
  nodes.forEach((nd: any, i: number) => {
    let x = 960;
    let y = 560;
    if (layout === 'manual' && nd.x !== undefined) {
      x = (nd.x / 100) * 1920;
      y = (nd.y / 100) * 1080;
    } else if (layout === 'row') {
      x = 960 + (i - (n - 1) / 2) * Math.min(400, 1600 / Math.max(1, n - 1 || 1));
      y = 540 + top / 3;
    } else if (layout === 'column') {
      x = 960;
      y = top + 90 + i * ((1000 - top - 180) / Math.max(1, n - 1));
    } else {
      const ang = -Math.PI / 2 + (i / n) * Math.PI * 2;
      x = 960 + Math.cos(ang) * 520;
      y = 560 + top / 4 + Math.sin(ang) * 300;
    }
    pos[nd.id] = [x, y];
  });
  const idx = (id: string) => nodes.findIndex((nd: any) => nd.id === id);
  const edgeTimes = edges.map((e: any, i: number) => {
    const after = Math.max(nodeTimes[idx(e.from)] ?? 0, nodeTimes[idx(e.to)] ?? 0) + 0.25;
    return typeof e.cue === 'number' ? e.cue : after;
  });
  const BW = layout === 'column' ? 520 : 300;
  const BH = 150;
  return (
    <AbsoluteFill>
      <SceneHeading text={v.title} theme={theme} />
      <svg width="1920" height="1080" style={{position: 'absolute'}}>
        <defs>
          <marker id="arrowhead" markerWidth="12" markerHeight="12" refX="10" refY="6" orient="auto">
            <path d="M0,0 L12,6 L0,12 z" fill={theme.ink} />
          </marker>
        </defs>
        {edges.map((e: any, i: number) => {
          const a = pos[e.from];
          const b = pos[e.to];
          if (!a || !b) return null;
          const p = ease(frame, [edgeTimes[i] * fps, (edgeTimes[i] + 0.6) * fps], [0, 1]);
          const dx = b[0] - a[0];
          const dy = b[1] - a[1];
          const L = Math.hypot(dx, dy) || 1;
          const ux = dx / L;
          const uy = dy / L;
          const padA = Math.abs(ux) > Math.abs(uy) ? BW / 2 + 14 : BH / 2 + 14;
          const sx = a[0] + ux * padA;
          const sy = a[1] + uy * padA;
          const ex = b[0] - ux * padA;
          const ey = b[1] - uy * padA;
          const cx = sx + (ex - sx) * p;
          const cy = sy + (ey - sy) * p;
          return (
            <g key={i}>
              <line x1={sx} y1={sy} x2={cx} y2={cy} stroke={theme.ink} strokeOpacity={0.2} strokeWidth={12} strokeLinecap="round" />
              <line x1={sx} y1={sy} x2={cx} y2={cy} stroke={theme.ink} strokeWidth={5} strokeDasharray="18 12" strokeDashoffset={-frame * 2.2} markerEnd={p > 0.05 ? 'url(#arrowhead)' : undefined} />
              {p >= 1 &&
                [0, 1, 2].map((q) => {
                  const u = ((frame / fps) * 0.7 + q / 3) % 1;
                  return <circle key={q} cx={sx + (ex - sx) * u} cy={sy + (ey - sy) * u} r={9} fill={color(theme, undefined, i + 1)} opacity={Math.sin(u * Math.PI)} />;
                })}
              {e.label && (
                <text x={(sx + ex) / 2} y={(sy + ey) / 2 - 18} textAnchor="middle" fontFamily="Inter" fontWeight={700} fontSize={26} fill={theme.muted} opacity={p}>
                  {e.label}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      {nodes.map((nd: any, i: number) => {
        const [x, y] = pos[nd.id];
        const pp = pop(frame, fps, nodeTimes[i], {from: 0.3, rot: i % 2 ? 6 : -6});
        const id = idle(frame, i, 0.8);
        const pu = pulseAt(frame, fps, nodeTimes[i] + 0.1, 0.4);
        const c = color(theme, nd.color, i);
        return (
          <div
            key={nd.id}
            style={{
              position: 'absolute',
              left: x - BW / 2,
              top: y - BH / 2,
              width: BW,
              height: BH,
              borderRadius: 26,
              background: c,
              color: onColor(c),
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              textAlign: 'center',
              padding: 12,
              boxSizing: 'border-box',
              boxShadow: `0 12px 30px rgba(0,0,0,0.2), 0 0 0 ${pu * 16}px ${c}55`,
              transform: `translateY(${id.y}px) scale(${pp.scale * id.scale}) rotate(${pp.rot + id.rot}deg)`,
              opacity: pp.opacity,
            }}
          >
            {nd.icon && <div style={{fontSize: 44, lineHeight: 1}}>{nd.icon}</div>}
            <div style={{fontFamily: theme.bodyFont, fontWeight: 800, fontSize: nd.label?.length > 18 ? 28 : 34, lineHeight: 1.15}}>{nd.label}</div>
            {nd.sub && <div style={{fontFamily: theme.bodyFont, fontSize: 22, opacity: 0.85}}>{nd.sub}</div>}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
