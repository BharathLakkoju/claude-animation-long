import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {geoGraticule10, geoMercator, geoPath, geoCentroid} from 'd3-geo';
import {feature} from 'topojson-client';
// @ts-ignore json import
import world from 'world-atlas/countries-50m.json';
import {appearAt, ease, findPhrase, resolveCues, useScene} from '../lib';
import {color} from '../theme';
import {SceneHeading, onColor} from '../components/common';

// ---------- map ----------
// Real-geography animated map (modern borders from Natural Earth via world-atlas).
// {type:"map", title?,
//  center:[lon,lat], zoom: 1 (whole world) .. 12 (a small country),
//  moveTo?: {center:[lon,lat], zoom, cue?},            // camera flight during the scene
//  highlight?: [{countries:["Italy"], color?, label?, cue?}],   // fill modern countries
//  regions?: [{points:[[lon,lat],...], color?, label?, cue?}],  // hand-drawn areas: empires, provinces, battle zones
//  markers?: [{label, lon, lat, cue?, icon?, color?}],          // cities, battles, sites
//  arrows?: [{from:[lon,lat], to:[lon,lat], label?, color?, cue?, icon?, bend?}], // campaigns, trade, migration
//    icon: emoji that keeps travelling along the finished route (caravan, ship, army); flowing dashes show direction
//  labels?: [{text, lon, lat, size?, cue?}]}                    // seas, regions (no dot)

const W = 1920;
const H = 1080;
const proj = geoMercator()
  .scale(W / (2 * Math.PI))
  .translate([W / 2, H / 2]);
const path = geoPath(proj);
const FEATURES: any[] = (feature(world as any, (world as any).objects.countries) as any).features.filter(
  (f: any) => f.properties?.name !== 'Antarctica'
);
// Projected bounding boxes let each frame draw only the countries in view (big render-time win when zoomed in).
const COUNTRIES = FEATURES.map((f) => ({name: f.properties.name as string, d: path(f) || '', f, b: path.bounds(f) as [[number, number], [number, number]]}));
const GRATICULE = path(geoGraticule10()) || '';

const ALIASES: Record<string, string> = {
  usa: 'United States of America',
  us: 'United States of America',
  'united states': 'United States of America',
  america: 'United States of America',
  uk: 'United Kingdom',
  britain: 'United Kingdom',
  'great britain': 'United Kingdom',
  england: 'United Kingdom',
  russia: 'Russia',
  turkey: 'Turkey',
  türkiye: 'Turkey',
  turkiye: 'Turkey',
  'czech republic': 'Czechia',
  drc: 'Dem. Rep. Congo',
  'democratic republic of the congo': 'Dem. Rep. Congo',
  'south korea': 'South Korea',
  'north korea': 'North Korea',
  'ivory coast': "Côte d'Ivoire",
  uae: 'United Arab Emirates',
  'bosnia': 'Bosnia and Herz.',
  'bosnia and herzegovina': 'Bosnia and Herz.',
  'central african republic': 'Central African Rep.',
  'south sudan': 'S. Sudan',
  'dominican republic': 'Dominican Rep.',
  'western sahara': 'W. Sahara',
  'north macedonia': 'Macedonia',
  eswatini: 'eSwatini',
};

export const findCountry = (name: string) => {
  const n = name.toLowerCase().trim();
  const target = (ALIASES[n] || name).toLowerCase();
  return COUNTRIES.find((c) => c.name.toLowerCase() === target) || COUNTRIES.find((c) => c.name.toLowerCase().startsWith(target));
};
export const COUNTRY_NAMES = COUNTRIES.map((c) => c.name);

const P = (lon: number, lat: number) => proj([lon, lat]) as [number, number];

export const MapScene: React.FC = () => {
  const {scene, theme, words, durationInFrames} = useScene();
  const v = scene.visual;
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const dur = durationInFrames / fps;

  // camera
  const c0 = v.center || [12, 42];
  const z0 = v.zoom || 3;
  let center = c0;
  let zoom = z0;
  if (v.moveTo) {
    let mt = typeof v.moveTo.cue === 'number' ? v.moveTo.cue : typeof v.moveTo.cue === 'string' ? findPhrase(words, v.moveTo.cue) : null;
    if (mt === null || mt === undefined) mt = dur * 0.35;
    const p = ease(frame, [mt * fps, (mt + 2.2) * fps], [0, 1]);
    const c1 = v.moveTo.center || c0;
    const z1 = v.moveTo.zoom || z0;
    center = [c0[0] + (c1[0] - c0[0]) * p, c0[1] + (c1[1] - c0[1]) * p];
    zoom = Math.exp(Math.log(z0) + (Math.log(z1) - Math.log(z0)) * p);
  }
  // slow creep so holds stay alive
  zoom *= 1 + (frame / Math.max(1, durationInFrames)) * 0.05;
  const [cx, cy] = P(center[0], center[1]);
  const k = zoom;
  const inv = 1 / k;
  // visible area in projected coordinates (+25% margin)
  const vx0 = cx - (W / 2 / k) * 1.25;
  const vx1 = cx + (W / 2 / k) * 1.25;
  const vy0 = cy - (H / 2 / k) * 1.25;
  const vy1 = cy + (H / 2 / k) * 1.25;

  const all = [
    ...(v.highlight || []).map((x: any) => ({...x, _k: 'h'})),
    ...(v.regions || []).map((x: any) => ({...x, _k: 'r'})),
    ...(v.markers || []).map((x: any) => ({...x, _k: 'm'})),
    ...(v.arrows || []).map((x: any) => ({...x, _k: 'a'})),
    ...(v.labels || []).map((x: any) => ({...x, _k: 'l'})),
  ];
  const times = resolveCues(all, words, dur, {spread: 0.75});
  const tOf = (item: any) => times[all.indexOf(item)];
  const items = (kind: string) => all.filter((x) => x._k === kind);

  const dark = ['midnight', 'neon', 'chalk'].includes(theme.name);

  return (
    <AbsoluteFill style={{background: theme.sea}}>
      <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
        <g transform={`translate(${W / 2} ${H / 2}) scale(${k}) translate(${-cx} ${-cy})`}>
          <path d={GRATICULE} fill="none" stroke={theme.border} strokeOpacity={0.25} strokeWidth={1} vectorEffect="non-scaling-stroke" />
          {COUNTRIES.filter((c) => c.b[1][0] >= vx0 && c.b[0][0] <= vx1 && c.b[1][1] >= vy0 && c.b[0][1] <= vy1).map((c, i) => (
            <path key={c.name + i} d={c.d} fill={theme.land} stroke={theme.border} strokeWidth={1.1} strokeOpacity={0.7} vectorEffect="non-scaling-stroke" />
          ))}
          {/* highlighted modern countries */}
          {items('h').map((hl: any, i: number) => {
            const a = appearAt(frame, fps, tOf(hl), 22);
            const col = color(theme, hl.color, i);
            return (hl.countries || []).map((name: string, j: number) => {
              const c = findCountry(name);
              if (!c) return null;
              return <path key={`${i}-${j}`} d={c.d} fill={col} fillOpacity={0.75 * a} stroke={col} strokeWidth={2} strokeOpacity={a} vectorEffect="non-scaling-stroke" />;
            });
          })}
          {/* drawn regions */}
          {items('r').map((r: any, i: number) => {
            const pts = (r.points || []).map((p: number[]) => P(p[0], p[1]));
            if (pts.length < 3) return null;
            const a = appearAt(frame, fps, tOf(r), 20);
            const mx = pts.reduce((s: number, p: number[]) => s + p[0], 0) / pts.length;
            const my = pts.reduce((s: number, p: number[]) => s + p[1], 0) / pts.length;
            const col = color(theme, r.color, i + 2);
            const d = 'M' + pts.map((p: number[]) => `${p[0]},${p[1]}`).join(' L') + ' Z';
            const s = 0.7 + 0.3 * a;
            return (
              <path
                key={i}
                d={d}
                transform={`translate(${mx} ${my}) scale(${s}) translate(${-mx} ${-my})`}
                fill={col}
                fillOpacity={0.5 * a}
                stroke={col}
                strokeWidth={3}
                strokeOpacity={a}
                strokeLinejoin="round"
                strokeDasharray="10 6"
                vectorEffect="non-scaling-stroke"
              />
            );
          })}
          {/* arrows */}
          {items('a').map((ar: any, i: number) => {
            const [x1, y1] = P(ar.from[0], ar.from[1]);
            const [x2, y2] = P(ar.to[0], ar.to[1]);
            const t0 = tOf(ar);
            const p = ease(frame, [t0 * fps, (t0 + 1.4) * fps], [0, 1]);
            const mx = (x1 + x2) / 2;
            const my = (y1 + y2) / 2;
            const dx = x2 - x1;
            const dy = y2 - y1;
            const bend = ar.bend ?? 0.25;
            const qx = mx - dy * bend;
            const qy = my + dx * bend;
            // point on quadratic at p
            const bx = (1 - p) * (1 - p) * x1 + 2 * (1 - p) * p * qx + p * p * x2;
            const by = (1 - p) * (1 - p) * y1 + 2 * (1 - p) * p * qy + p * p * y2;
            // tangent for arrowhead
            const tx = 2 * (1 - p) * (qx - x1) + 2 * p * (x2 - qx);
            const ty = 2 * (1 - p) * (qy - y1) + 2 * p * (y2 - qy);
            const ang = (Math.atan2(ty, tx) * 180) / Math.PI;
            // partial curve via sub-division (de Casteljau)
            const q1x = x1 + (qx - x1) * p;
            const q1y = y1 + (qy - y1) * p;
            const col = color(theme, ar.color || 'accent');
            return (
              <g key={i} opacity={p > 0 ? 1 : 0}>
                <path d={`M${x1},${y1} Q${q1x},${q1y} ${bx},${by}`} fill="none" stroke={col} strokeOpacity={0.3} strokeWidth={14} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                <path d={`M${x1},${y1} Q${q1x},${q1y} ${bx},${by}`} fill="none" stroke={col} strokeWidth={6} strokeLinecap="round" strokeDasharray={p >= 1 ? '22 14' : undefined} strokeDashoffset={-frame * 1.6} vectorEffect="non-scaling-stroke" />
                {p >= 1 &&
                  (() => {
                    // traveller keeps moving along the route once it is drawn
                    const u = (((frame / fps - t0 - 1.4) * 0.22 + i * 0.37) % 1 + 1) % 1;
                    const ux = (1 - u) * (1 - u) * x1 + 2 * (1 - u) * u * qx + u * u * x2;
                    const uy = (1 - u) * (1 - u) * y1 + 2 * (1 - u) * u * qy + u * u * y2;
                    return (
                      <g transform={`translate(${ux} ${uy}) scale(${inv})`} opacity={Math.min(1, Math.sin(u * Math.PI) * 3)}>
                        {ar.icon ? (
                          <text textAnchor="middle" y={14} fontSize={46} transform={`translate(0 ${Math.sin(frame / 4) * 3})`}>
                            {ar.icon}
                          </text>
                        ) : (
                          <circle r={10} fill={theme.bg} stroke={col} strokeWidth={5} />
                        )}
                      </g>
                    );
                  })()}
                <g transform={`translate(${bx} ${by}) rotate(${ang}) scale(${inv})`}>
                  <path d="M-26,-16 L6,0 L-26,16 Z" fill={col} />
                </g>
                {ar.label && p > 0.5 && (
                  <g transform={`translate(${qx} ${qy}) scale(${inv})`} opacity={(p - 0.5) * 2}>
                    <text textAnchor="middle" fontFamily="Inter" fontWeight={800} fontSize={30} fill={theme.ink} stroke={theme.land} strokeWidth={6} paintOrder="stroke">
                      {ar.label}
                    </text>
                  </g>
                )}
              </g>
            );
          })}
          {/* country/region labels */}
          {items('h').map((hl: any, i: number) => {
            if (!hl.label) return null;
            const a = appearAt(frame, fps, tOf(hl) + 0.3);
            let pt: [number, number];
            if (hl.lon !== undefined) pt = P(hl.lon, hl.lat);
            else {
              const c = findCountry(hl.countries?.[0] || '');
              if (!c) return null;
              const g = geoCentroid(c.f);
              pt = P(g[0], g[1]);
            }
            const col = color(theme, hl.color, i);
            return (
              <g key={`hl${i}`} transform={`translate(${pt[0]} ${pt[1]}) scale(${inv * (0.8 + 0.2 * a)})`} opacity={a}>
                <LabelPill text={hl.label} bg={col} />
              </g>
            );
          })}
          {items('r').map((r: any, i: number) => {
            if (!r.label) return null;
            const pts = (r.points || []).map((p: number[]) => P(p[0], p[1]));
            if (!pts.length) return null;
            const a = appearAt(frame, fps, tOf(r) + 0.3);
            const pt = r.lon !== undefined ? P(r.lon, r.lat) : [pts.reduce((s: number, p: number[]) => s + p[0], 0) / pts.length, pts.reduce((s: number, p: number[]) => s + p[1], 0) / pts.length];
            return (
              <g key={`rl${i}`} transform={`translate(${pt[0]} ${pt[1]}) scale(${inv * (0.8 + 0.2 * a)})`} opacity={a}>
                <LabelPill text={r.label} bg={color(theme, r.color, i + 2)} />
              </g>
            );
          })}
          {items('l').map((l: any, i: number) => {
            const [x, y] = P(l.lon, l.lat);
            const a = appearAt(frame, fps, tOf(l));
            return (
              <g key={`l${i}`} transform={`translate(${x} ${y}) scale(${inv})`} opacity={a * 0.85}>
                <text textAnchor="middle" fontFamily={theme.headingFont} fontStyle="italic" fontSize={l.size || 34} fill={dark ? theme.ink : theme.muted} letterSpacing={3}>
                  {l.text}
                </text>
              </g>
            );
          })}
          {/* markers */}
          {items('m').map((m: any, i: number) => {
            const [x, y] = P(m.lon, m.lat);
            const t0 = tOf(m);
            const a = appearAt(frame, fps, t0, 8);
            const ring = ((frame - t0 * fps) % 45) / 45;
            const col = color(theme, m.color || 'accent');
            return (
              <g key={`m${i}`} transform={`translate(${x} ${y}) scale(${inv})`} opacity={a > 0.01 ? 1 : 0}>
                <circle r={14 + ring * 26} fill="none" stroke={col} strokeWidth={3} opacity={(1 - ring) * 0.8 * a} />
                <circle r={14 + ((ring + 0.5) % 1) * 26} fill="none" stroke={col} strokeWidth={2} opacity={(1 - ((ring + 0.5) % 1)) * 0.5 * a} />
                <circle r={13 * a} fill={col} stroke={theme.bg} strokeWidth={4} />
                {m.icon && (
                  <text y={-30 + Math.sin(frame / 12 + i) * 4} textAnchor="middle" fontSize={44} opacity={a}>
                    {m.icon}
                  </text>
                )}
                <g transform={`translate(0 ${m.icon ? -78 : -32})`} opacity={a}>
                  <text textAnchor="middle" fontFamily="Inter" fontWeight={800} fontSize={32} fill={theme.ink} stroke={theme.land} strokeWidth={7} paintOrder="stroke">
                    {m.label}
                  </text>
                </g>
              </g>
            );
          })}
        </g>
      </svg>
      <AbsoluteFill style={{background: `radial-gradient(ellipse at center, rgba(0,0,0,0) 60%, rgba(0,0,0,${dark ? 0.5 : 0.22}) 100%)`}} />
      {v.title && (
        <div style={{position: 'absolute', top: 40, left: 60}}>
          <div
            style={{
              fontFamily: theme.headingFont,
              fontSize: 52,
              fontWeight: 800,
              color: theme.ink,
              background: theme.bg,
              padding: '10px 28px',
              borderRadius: 14,
              borderLeft: `10px solid ${theme.accent}`,
              boxShadow: '0 8px 24px rgba(0,0,0,0.2)',
            }}
          >
            {v.title}
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};

const LabelPill: React.FC<{text: string; bg: string}> = ({text, bg}) => {
  const w = text.length * 19 + 44;
  return (
    <g>
      <rect x={-w / 2} y={-28} width={w} height={56} rx={28} fill={bg} stroke="#fff" strokeOpacity={0.6} strokeWidth={2} />
      <text y={11} textAnchor="middle" fontFamily="Inter" fontWeight={800} fontSize={30} fill={onColor(bg)}>
        {text}
      </text>
    </g>
  );
};
