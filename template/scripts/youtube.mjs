// Writes out/youtube.md: title, description with chapter timestamps, tags.
// Called automatically by voiceover.mjs; can also be run alone: node scripts/youtube.mjs
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {OUT, SRC, readJSON, fmtTime, loadVideo} from './shared.mjs';

export function writeYoutubeMeta(video, tl) {
  const fps = tl.fps || 30;
  const yt = video.youtube || {};
  // YouTube chapters: first must be 0:00, at least 3, each >= 10s.
  const chapters = [];
  (tl.chapters || []).forEach((c, i) => {
    const t = i === 0 ? 0 : c.from / fps;
    const prev = chapters[chapters.length - 1];
    if (prev && t - prev.t < 10) return;
    chapters.push({t, title: i === 0 && video.chapters?.[0]?.youtubeTitle ? video.chapters[0].youtubeTitle : c.title});
  });
  const lines = [];
  lines.push(`# ${yt.title || video.title}`, '');
  lines.push(`Runtime: ${fmtTime((tl.totalFrames || 0) / fps)}`, '');
  lines.push('## Description', '');
  if (yt.description) lines.push(yt.description.trim(), '');
  if (chapters.length >= 3) {
    lines.push('Chapters:');
    chapters.forEach((c) => lines.push(`${fmtTime(c.t)} ${c.title}`));
    lines.push('');
  }
  if (yt.sources?.length) {
    lines.push('Sources:');
    yt.sources.forEach((s) => lines.push(`- ${s}`));
    lines.push('');
  }
  lines.push('Narration: AI voice (Microsoft Edge neural TTS). Animation made with Remotion.', '');
  if (yt.tags?.length) lines.push('## Tags', '', yt.tags.join(', '), '');
  if (video.part) lines.push(`## Series`, '', `Part ${video.part.number} of ${video.part.of}${video.part.next ? ` — next: ${video.part.next}` : ''}`, '');
  fs.mkdirSync(OUT, {recursive: true});
  fs.writeFileSync(path.join(OUT, 'youtube.md'), lines.join('\n'));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  writeYoutubeMeta(loadVideo(), readJSON(path.join(SRC, 'timeline.json')));
  console.log('wrote out/youtube.md');
}
