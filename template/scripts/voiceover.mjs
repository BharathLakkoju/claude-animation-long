// Narration -> audio + word timings -> src/timeline.json
//   node scripts/voiceover.mjs              (only re-synthesizes scenes whose text/voice changed)
//   node scripts/voiceover.mjs --force      (redo everything)
//   node scripts/voiceover.mjs --voices     (list English voices)
// Uses Microsoft Edge's free neural TTS (msedge-tts). Needs internet, no API key.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {MsEdgeTTS, OUTPUT_FORMAT} from 'msedge-tts';
import {loadVideo, flattenScenes, writeJSON, readJSON, SRC, PUBLIC, FPS, fmtTime, findPhrase, collectCues, DEFAULT_RATE, MIN_MINUTES, TARGET_MAX_MINUTES, HARD_MAX_MINUTES} from './shared.mjs';
import {writeYoutubeMeta} from './youtube.mjs';

const args = process.argv.slice(2);
const FORCE = args.includes('--force');
const AUDIO_DIR = path.join(PUBLIC, 'audio');
fs.mkdirSync(AUDIO_DIR, {recursive: true});

if (args.includes('--voices')) {
  const tts = new MsEdgeTTS();
  const voices = await tts.getVoices();
  voices.filter((v) => v.Locale.startsWith('en-')).forEach((v) => console.log(`${v.ShortName.padEnd(36)} ${v.Gender}`));
  process.exit(0);
}

const video = loadVideo();
const VOICE = video.voice?.name || 'en-US-AndrewMultilingualNeural';
const RATE = video.voice?.rate || DEFAULT_RATE;
const PITCH = video.voice?.pitch || '+0Hz';
const LEAD = 0.12; // seconds of silence before narration starts in each scene (short = brisk pace)
const BITRATE = 48000; // AUDIO_24KHZ_48KBITRATE_MONO_MP3 is CBR -> duration = bytes*8/bitrate

const xmlEscape = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');

// Edge TTS occasionally drops a socket mid-request; msedge-tts then raises from its socket handler,
// outside our promise. Don't let that kill the run: the request times out below and is retried.
process.on('uncaughtException', (e) => {
  if (/Edge TTS|synthesis completed|WebSocket/i.test(String(e?.message))) console.warn('  (tts connection dropped, retrying)');
  else {
    console.error(e);
    process.exit(1);
  }
});

// Speak text -> {mp3 Buffer, words:[{w,s,e}]}
async function synth(text) {
  return await Promise.race([
    synthOnce(text),
    new Promise((_, rej) => setTimeout(() => rej(new Error('TTS timed out')), 45000)),
  ]);
}
async function synthOnce(text) {
  const tts = new MsEdgeTTS();
  await tts.setMetadata(VOICE, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3, {wordBoundaryEnabled: true});
  const {audioStream, metadataStream} = tts.toStream(xmlEscape(text), {rate: RATE, pitch: PITCH});
  const chunks = [];
  const meta = [];
  await new Promise((resolve, reject) => {
    let done = 0;
    const fin = () => ++done === 2 && resolve();
    audioStream.on('data', (d) => chunks.push(d));
    audioStream.on('close', fin);
    audioStream.on('error', reject);
    if (metadataStream) {
      metadataStream.on('data', (d) => {
        try {
          const j = JSON.parse(d.toString());
          (j.Metadata || []).forEach((m) => m.Type === 'WordBoundary' && meta.push(m.Data));
        } catch {}
      });
      metadataStream.on('close', fin);
      metadataStream.on('error', reject);
    } else fin();
  });
  tts.close?.();
  const mp3 = Buffer.concat(chunks);
  if (mp3.length < 1000) throw new Error('TTS returned no audio');
  const raw = meta.map((m) => ({w: m.text?.Text ?? m.Text ?? '', s: m.Offset / 1e7, e: (m.Offset + m.Duration) / 1e7}));
  return {mp3, raw, words: attachPunctuation(raw, text)};
}

// Align Edge word boundaries back to the script tokens:
//  - re-attaches punctuation so captions read naturally
//  - re-inserts tokens Edge gives no boundary for (it skips numbers like "1978", "50,000")
//    with timings interpolated between their neighbours, so captions and cues keep them.
function attachPunctuation(raw, text) {
  const tokens = text.split(/\s+/).filter(Boolean);
  const n = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  const bounds = raw.filter((r) => n(r.w));
  const out = [];
  let bi = 0;
  const pending = []; // tokens with no boundary yet
  const flush = (nextStart) => {
    if (!pending.length) return;
    const prevEnd = out.length ? out[out.length - 1].e : 0;
    const end = nextStart ?? prevEnd + 0.35 * pending.length;
    const step = Math.max(0.05, (end - prevEnd) / pending.length);
    pending.forEach((tok, i) => out.push({w: tok, s: +(prevEnd + i * step).toFixed(3), e: +(prevEnd + (i + 1) * step).toFixed(3)}));
    pending.length = 0;
  };
  for (const tok of tokens) {
    const nt = n(tok);
    if (!nt) continue;
    // does this token match the next boundary (or one a couple ahead, when Edge splits a token)?
    let matched = -1;
    for (let k = bi; k < Math.min(bounds.length, bi + 3); k++) {
      const b = n(bounds[k].w);
      if (b && (nt.startsWith(b) || b.startsWith(nt))) {
        matched = k;
        break;
      }
    }
    if (matched === -1) {
      pending.push(tok);
      continue;
    }
    flush(bounds[matched].s);
    // a token Edge split into several boundaries ("U.S." -> "U", "S") spans all of them
    let last = matched;
    while (last + 1 < bounds.length && nt.startsWith(n(bounds[matched].w) + n(bounds[last + 1].w)) && n(bounds[last + 1].w)) last++;
    out.push({w: tok, s: bounds[matched].s, e: bounds[last].e});
    bi = last + 1;
  }
  flush(bounds.length ? bounds[bounds.length - 1].e + 0.4 : null);
  return out.length ? out : bounds;
}

async function withRetry(fn, tries = 6) {
  let last;
  for (let i = 0; i < tries; i++) {
    try {
      return await fn();
    } catch (e) {
      last = e;
      await new Promise((r) => setTimeout(r, 1500 * (i + 1)));
    }
  }
  throw last;
}

const scenes = flattenScenes(video);
const results = new Array(scenes.length);
let synthCount = 0;
const queue = scenes.map((s, i) => [s, i]);
const CONC = 3;

async function worker() {
  while (queue.length) {
    const [s, i] = queue.shift();
    if (!s.narration?.trim()) {
      results[i] = {words: [], audioSec: 0, audio: null};
      continue;
    }
    const hash = crypto.createHash('sha1').update(`${VOICE}|${RATE}|${PITCH}|${s.narration}`).digest('hex').slice(0, 16);
    const mp3Path = path.join(AUDIO_DIR, `${s.id}.mp3`);
    const metaPath = path.join(AUDIO_DIR, `${s.id}.json`);
    const cached = readJSON(metaPath, null);
    if (!FORCE && cached?.hash === hash && fs.existsSync(mp3Path)) {
      // re-align from the raw boundaries, so alignment fixes apply without re-synthesizing
      const words = cached.raw ? attachPunctuation(cached.raw, s.narration.trim()) : cached.words;
      results[i] = {...cached, words, audio: `audio/${s.id}.mp3`};
      continue;
    }
    const {mp3, raw, words} = await withRetry(() => synth(s.narration.trim()));
    fs.writeFileSync(mp3Path, mp3);
    const audioSec = (mp3.length * 8) / BITRATE;
    const rec = {hash, raw, words, audioSec};
    writeJSON(metaPath, rec);
    results[i] = {...rec, audio: `audio/${s.id}.mp3`};
    synthCount++;
    process.stdout.write(`  voiced ${s.id} (${audioSec.toFixed(1)}s)\n`);
  }
}
await Promise.all(Array.from({length: CONC}, worker));

// Build the timeline
let from = 0;
const tl = {fps: FPS, voice: VOICE, scenes: [], chapters: []};
const warns = [];
let lastChapter = null;
scenes.forEach((s, i) => {
  const r = results[i];
  const type = s.visual?.type;
  let sec;
  if (r.audio) {
    const tail = s.pause ?? (type === 'chapter' || type === 'title' ? 0.5 : 0.25);
    sec = LEAD + r.audioSec + tail;
  } else sec = s.duration ?? (type === 'title' ? 3 : type === 'chapter' ? 2 : 3);
  if (s.minDuration) sec = Math.max(sec, s.minDuration);
  const durationInFrames = Math.round(sec * FPS);
  const words = (r.words || []).map((w) => ({w: w.w, s: +(w.s + LEAD).toFixed(3), e: +(w.e + LEAD).toFixed(3)}));
  if (s.chapterId !== lastChapter) {
    tl.chapters.push({id: s.chapterId, title: s.chapterTitle, from});
    lastChapter = s.chapterId;
  }
  for (const c of collectCues(s.visual)) if (findPhrase(words, c) === null) warns.push(`${s.id}: cue "${c}" not heard in narration -> auto-timed`);
  if (sec > 20) warns.push(`${s.id}: ${sec.toFixed(0)}s on one visual; consider splitting.`);
  tl.scenes.push({id: s.id, from, durationInFrames, audio: r.audio, audioOffset: Math.round(LEAD * FPS), words});
  from += durationInFrames;
});
tl.totalFrames = from;
writeJSON(path.join(SRC, 'timeline.json'), tl);

const total = from / FPS;
console.log(`\nVoice: ${VOICE} (${RATE})  |  synthesized ${synthCount}, cached ${scenes.filter((s) => s.narration).length - synthCount}`);
console.log('Chapters:');
tl.chapters.forEach((c) => console.log(`  ${fmtTime(c.from / FPS).padStart(6)}  ${c.title}`));
console.log(`\nACTUAL RUNTIME: ${fmtTime(total)} (${(total / 60).toFixed(2)} min)`);
const m = total / 60;
if (m > HARD_MAX_MINUTES && !video.allowOverLength) console.log(`!! Over the ${HARD_MAX_MINUTES}-minute cap. Trim or split into two parts before rendering (unless the user explicitly asked for one long video -> set "allowOverLength": true).`);
else if (m < MIN_MINUTES) console.log(`!! Under ${MIN_MINUTES} minutes. Deepen the script before rendering.`);
else if (m > TARGET_MAX_MINUTES) console.log(`Note: longer than the ${TARGET_MAX_MINUTES}-minute target but under the cap.`);
if (warns.length) {
  console.log('\nWarnings:');
  warns.forEach((w) => console.log('  - ' + w));
}
writeYoutubeMeta(video, tl);
