import React, {useMemo} from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import type {Word} from '../lib';
import type {Theme} from '../theme';

// Phrase-level captions for 16:9 long-form: 3-8 words, broken at punctuation,
// never leaving a tiny word dangling at the end of a phrase.
const SMALL = new Set(['the', 'a', 'an', 'of', 'to', 'and', 'in', 'on', 'at', 'for', 'by', 'with', 'or', 'but', 'its', 'his', 'her', 'their', 'as', 'from']);

export const chunkWords = (words: Word[], max = 7) => {
  const chunks: Word[][] = [];
  let cur: Word[] = [];
  words.forEach((w, i) => {
    cur.push(w);
    const punct = /[.,;:!?…—]$/.test(w.w);
    const tooLong = cur.length >= max;
    const next = words[i + 1];
    const gap = next ? next.s - w.e > 0.45 : true;
    if ((punct && cur.length >= 2) || gap || (tooLong && !SMALL.has(w.w.toLowerCase()))) {
      chunks.push(cur);
      cur = [];
    }
  });
  if (cur.length) chunks.push(cur);
  return chunks;
};

export const Captions: React.FC<{words: Word[]; theme: Theme}> = ({words, theme}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const chunks = useMemo(() => chunkWords(words), [words]);
  const active = chunks.find((c, i) => {
    const start = c[0].s - 0.05;
    const nextStart = chunks[i + 1] ? chunks[i + 1][0].s - 0.05 : c[c.length - 1].e + 0.5;
    const end = Math.min(c[c.length - 1].e + 0.6, nextStart);
    return t >= start && t < end;
  });
  if (!active) return null;
  return (
    <div style={{position: 'absolute', bottom: 46, left: 0, right: 0, display: 'flex', justifyContent: 'center'}}>
      <div
        style={{
          maxWidth: 1500,
          background: 'rgba(10,10,14,0.72)',
          color: '#fff',
          fontFamily: '"Inter", sans-serif',
          fontWeight: 600,
          fontSize: 40,
          lineHeight: 1.25,
          padding: '12px 28px',
          borderRadius: 14,
          textAlign: 'center',
        }}
      >
        {active.map((w, i) => (
          <span key={i} style={{color: t >= w.s ? '#fff' : 'rgba(255,255,255,0.55)'}}>
            {w.w.replace(/[—]/g, ' — ')}
            {i < active.length - 1 ? ' ' : ''}
          </span>
        ))}
      </div>
    </div>
  );
};
