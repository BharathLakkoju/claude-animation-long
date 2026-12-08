// Palettes. Pick one per video in video.json -> style.palette.
// Every scene reads colors from here, so a whole video re-skins by changing one word.

export type Theme = {
  name: string;
  bg: string; // main background
  bg2: string; // secondary background (gradient end, panels)
  ink: string; // primary text / outlines
  muted: string; // secondary text
  accent: string; // highlights, key items
  accent2: string; // second highlight
  accent3: string; // third highlight
  land: string; // map land
  sea: string; // map sea
  border: string; // map borders / thin lines
  headingFont: string;
  bodyFont: string;
  outline: string; // character outline color
  series: string[]; // categorical colors for charts, figures, regions
};

const body = '"Inter", "Segoe UI", sans-serif';

export const THEMES: Record<string, Theme> = {
  // Warm old-paper look: history, biographies, ancient civilisations, wars.
  parchment: {
    name: 'parchment',
    bg: '#efe2c4',
    bg2: '#e2cfa5',
    ink: '#2b2118',
    muted: '#6b5a45',
    accent: '#a8322a',
    accent2: '#2f5d62',
    accent3: '#c08a1e',
    land: '#e9d6ab',
    sea: '#9fb9b3',
    border: '#8a7357',
    headingFont: '"Playfair Display", Georgia, serif',
    bodyFont: body,
    outline: '#2b2118',
    series: ['#a8322a', '#2f5d62', '#c08a1e', '#5b4a8a', '#3f7d3a', '#b5651d', '#7a2e4d'],
  },
  // Deep navy: space, physics, astronomy, big-picture science.
  midnight: {
    name: 'midnight',
    bg: '#0d1b2a',
    bg2: '#1b263b',
    ink: '#eef1f5',
    muted: '#9aa7b8',
    accent: '#ffb703',
    accent2: '#4cc9f0',
    accent3: '#f15bb5',
    land: '#2a3d55',
    sea: '#0f2236',
    border: '#4a6283',
    headingFont: '"Bebas Neue", "Impact", sans-serif',
    bodyFont: body,
    outline: '#0a1320',
    series: ['#ffb703', '#4cc9f0', '#f15bb5', '#80ed99', '#fb8500', '#b8c0ff', '#ff6b6b'],
  },
  // Clean light editorial: business, economics, how-things-work, biographies of companies.
  paper: {
    name: 'paper',
    bg: '#f7f5f0',
    bg2: '#ebe7dd',
    ink: '#1d1d1f',
    muted: '#6e6e73',
    accent: '#ff5a36',
    accent2: '#2a6fdb',
    accent3: '#1aa179',
    land: '#e4e0d5',
    sea: '#cfdde6',
    border: '#a39e93',
    headingFont: body,
    bodyFont: body,
    outline: '#1d1d1f',
    series: ['#ff5a36', '#2a6fdb', '#1aa179', '#f2b705', '#8e44ad', '#e84393', '#00a8cc'],
  },
  // Chalkboard: maths, education, step-by-step concepts.
  chalk: {
    name: 'chalk',
    bg: '#22313f',
    bg2: '#1a2632',
    ink: '#f4f1e8',
    muted: '#b8c2c9',
    accent: '#ffd166',
    accent2: '#06d6a0',
    accent3: '#ef476f',
    land: '#2f4252',
    sea: '#1b2733',
    border: '#7d8f9c',
    headingFont: '"Bebas Neue", "Impact", sans-serif',
    bodyFont: body,
    outline: '#11181f',
    series: ['#ffd166', '#06d6a0', '#ef476f', '#118ab2', '#f78c6b', '#c3aed6', '#83d483'],
  },
  // Dark neon: technology, AI, internet culture, crypto, the future.
  neon: {
    name: 'neon',
    bg: '#0b0b14',
    bg2: '#151528',
    ink: '#f0f0ff',
    muted: '#9a9ab8',
    accent: '#ff2e88',
    accent2: '#00e5ff',
    accent3: '#b4ff39',
    land: '#1c1c36',
    sea: '#0b0b14',
    border: '#3d3d70',
    headingFont: '"Bebas Neue", "Impact", sans-serif',
    bodyFont: body,
    outline: '#05050a',
    series: ['#ff2e88', '#00e5ff', '#b4ff39', '#ffc300', '#9d4edd', '#ff6d00', '#4361ee'],
  },
};

export const getTheme = (name?: string): Theme => THEMES[name || 'parchment'] || THEMES.parchment;

// Lets a scene refer to colors by role ("accent", "series2") or by hex.
export const color = (t: Theme, c?: string, fallbackIndex = 0): string => {
  if (!c) return t.series[fallbackIndex % t.series.length];
  if (c.startsWith('#') || c.startsWith('rgb')) return c;
  const m = c.match(/^series(\d+)$/);
  if (m) return t.series[(parseInt(m[1], 10) - 1) % t.series.length];
  return (t as any)[c] || c;
};
