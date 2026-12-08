// Validate src/video.json and estimate the runtime BEFORE spending time on voiceover/rendering.
//   node scripts/plan.mjs            -> report + length verdict
//   node scripts/plan.mjs --wpm 150  -> override speaking rate
// Exit code 2 when the spec has errors.
import {loadVideo, flattenScenes, countWords, fmtTime, collectCues, SCENE_TYPES, BUILTIN_TYPES, DEFAULT_RATE, countryNames, MIN_MINUTES, TARGET_MAX_MINUTES, HARD_MAX_MINUTES} from './shared.mjs';

const args = process.argv.slice(2);
const wpmArg = args.indexOf('--wpm');
const video = loadVideo();
// Edge "Andrew"/"Guy"/"Aria" at rate +0% speak ~150-165 wpm. Adjust for rate.
const rate = parseFloat(String(video.voice?.rate || DEFAULT_RATE).replace('%', '')) || 0;
const WPM = wpmArg >= 0 ? Number(args[wpmArg + 1]) : 146 * (1 + rate / 100);

const errors = [];
const warns = [];
const scenes = flattenScenes(video);
const ids = new Set();
const names = countryNames();
const nameSet = names ? new Set(names.map((n) => n.toLowerCase())) : null;
const ALIASES = ['usa', 'us', 'united states', 'america', 'uk', 'britain', 'great britain', 'england', 'turkey', 'türkiye', 'turkiye', 'czech republic', 'drc', 'democratic republic of the congo', 'ivory coast', 'uae', 'bosnia', 'bosnia and herzegovina', 'central african republic', 'south sudan', 'dominican republic', 'western sahara', 'north macedonia', 'eswatini'];

if (!video.title) errors.push('video.title is missing');
if (!(video.chapters || []).length) errors.push('video.chapters is empty');

let totalSec = 0;
const perChapter = [];
let prevType = null;
let prevPrevType = null;
for (const ch of video.chapters || []) {
  let chSec = 0;
  let chWords = 0;
  for (const s of ch.scenes || []) {
    if (!s.id) errors.push(`a scene in chapter "${ch.title}" has no id`);
    else if (ids.has(s.id)) errors.push(`duplicate scene id "${s.id}"`);
    ids.add(s.id);
    const type = s.visual?.type;
    if (!SCENE_TYPES.includes(type)) errors.push(`${s.id}: unknown visual.type "${type}" (valid: ${SCENE_TYPES.join(', ')})`);
    const w = countWords(s.narration);
    chWords += w;
    const sec = s.narration ? (w / WPM) * 60 + 0.4 : s.duration ?? (type === 'title' ? 3 : type === 'chapter' ? 2 : 3);
    chSec += sec;
    if (w > 45) warns.push(`${s.id}: ${w} words (~${Math.round(sec)}s) on one visual. Split it so the picture changes every 6-15s.`);
    if (s.narration && w < 6 && !['chapter', 'title', 'kinetic'].includes(type)) warns.push(`${s.id}: only ${w} words; the scene will flash by.`);
    if (type === 'chapter' && s.narration && /^s*(chapter|part)/i.test(s.narration)) warns.push(`${s.id}: narration reads the chapter number aloud. Leave chapter cards silent (no narration) to keep the pace up.`);
    if (prevType === type && prevPrevType === type) warns.push(`${s.id}: third '${type}' scene in a row. Vary the visuals (custom element, map, kinetic, chart...).`);
    prevPrevType = prevType;
    prevType = type;
    // cues
    const narr = (s.narration || '').toLowerCase();
    for (const c of collectCues(s.visual)) {
      const firstWord = c.toLowerCase().split(/\s+/)[0].replace(/[^\p{L}\p{N}]/gu, '');
      if (firstWord && !narr.includes(firstWord)) warns.push(`${s.id}: cue "${c}" is not in the narration, so it will fall back to auto-timing.`);
    }
    // map countries
    if (type === 'map' && nameSet) {
      for (const hl of s.visual.highlight || []) {
        for (const c of hl.countries || []) {
          const lc = c.toLowerCase();
          if (!nameSet.has(lc) && !ALIASES.includes(lc) && ![...nameSet].some((n) => n.startsWith(lc)))
            warns.push(`${s.id}: country "${c}" not found in world-atlas (modern names, e.g. "Italy", "United Kingdom", "Dem. Rep. Congo").`);
        }
      }
    }
    if (type === 'image' && !s.visual.src) errors.push(`${s.id}: image scene needs visual.src (a file inside public/)`);
  }
  totalSec += chSec;
  perChapter.push({title: ch.title, sec: chSec, words: chWords, scenes: (ch.scenes || []).length});
}

const totalWords = scenes.reduce((a, s) => a + countWords(s.narration), 0);
const minutes = totalSec / 60;

console.log(`\n${video.title}`);
{
  const custom = scenes.filter((x) => !BUILTIN_TYPES.includes(x.visual?.type)).length;
  if (custom === 0) warns.push('No custom scenes. Real things the narration talks about (objects, places, people, machines) should be built as accurate custom elements in src/custom (see references/elements.md).');
  else console.log(`custom element scenes: ${custom}/${scenes.length}`);
}
console.log(`${scenes.length} scenes, ${perChapter.length} chapters, ${totalWords} narration words @ ${Math.round(WPM)} wpm\n`);
for (const c of perChapter) console.log(`  ${fmtTime(c.sec).padStart(6)}  ${String(c.scenes).padStart(3)} scenes  ${String(c.words).padStart(5)} words  ${c.title}`);
console.log(`\n  Estimated runtime: ${fmtTime(totalSec)} (${minutes.toFixed(1)} min)`);

let verdict;
if (minutes > HARD_MAX_MINUTES) {
  verdict = video.allowOverLength
    ? `OVER ${HARD_MAX_MINUTES} MIN but allowOverLength=true (the user explicitly asked for one long video). OK.`
    : `OVER ${HARD_MAX_MINUTES} MIN. Do not render as-is: propose a two-part split to the user, or trim. (Set "allowOverLength": true only if the user explicitly asked for a single long video.)`;
} else if (minutes > TARGET_MAX_MINUTES) verdict = `Long (${TARGET_MAX_MINUTES}-${HARD_MAX_MINUTES} min). Acceptable for a big topic; make sure every chapter earns its time.`;
else if (minutes < MIN_MINUTES) verdict = `SHORT (< ${MIN_MINUTES} min). Long-form needs 4+ minutes: deepen chapters (causes, consequences, examples, a surprising detail).`;
else verdict = `Within the ${MIN_MINUTES}-${TARGET_MAX_MINUTES} min target.`;
console.log(`  Length verdict: ${verdict}\n`);

if (warns.length) {
  console.log('Warnings:');
  warns.forEach((w) => console.log('  - ' + w));
}
if (errors.length) {
  console.log('\nErrors:');
  errors.forEach((e) => console.log('  ✗ ' + e));
  process.exit(2);
}
