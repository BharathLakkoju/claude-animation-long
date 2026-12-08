import React from 'react';
import {AbsoluteFill, Composition, continueRender, delayRender, Img, staticFile} from 'remotion';
import '@fontsource/inter/400.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource/inter/800.css';
import '@fontsource/playfair-display/700.css';
import '@fontsource/playfair-display/800.css';
import '@fontsource/playfair-display/700-italic.css';
import '@fontsource/bebas-neue/400.css';
import video from './video.json';
import timeline from './timeline.json';
import {Main, SceneView, flattenScenes} from './Video';
import {CUSTOM_SCENES} from './custom';
const CUSTOM_TYPES = Object.keys(CUSTOM_SCENES);
import {getTheme} from './theme';

// Make sure web fonts are loaded before any frame is captured.
const fontHandle = delayRender('Loading fonts');
Promise.all(
  ['700 40px "Inter"', '800 40px "Inter"', '400 40px "Inter"', '700 40px "Playfair Display"', '800 40px "Playfair Display"', '400 40px "Bebas Neue"'].map((f) =>
    document.fonts.load(f)
  )
)
  .catch(() => undefined)
  .then(() => continueRender(fontHandle));

const FPS = (timeline as any).fps || 30;

// Thumbnail: 1280x720 still. video.json -> thumbnail: {text, sub?, sceneId?, frame?}
// The composition is as long as the chosen background scene; render.mjs captures its LAST frame,
// which is the chosen moment of that scene (default 80% through).
const thumbPick = () => {
  const v: any = video;
  const th = v.thumbnail || {};
  const scenes = flattenScenes(v);
  const bgScene = scenes.find((s: any) => s.id === th.sceneId) || scenes.find((s: any) => CUSTOM_TYPES.includes(s.visual?.type)) || scenes.find((s: any) => s.visual?.type === 'map');
  const ts = (timeline as any).scenes?.find((s: any) => s.id === bgScene?.id);
  const frame = ts ? Math.max(0, Math.min(th.frame ?? Math.round(ts.durationInFrames * 0.8), ts.durationInFrames - 1)) : 0;
  return {bgScene, ts, frame};
};
const THUMB = thumbPick();

const Thumbnail: React.FC = () => {
  const v: any = video;
  const theme = getTheme(v.style?.palette);
  const th = v.thumbnail || {};
  const {bgScene, ts} = THUMB;
  return (
    <AbsoluteFill style={{background: theme.bg}}>
      {bgScene && ts && (
        <AbsoluteFill style={{transform: 'scale(0.6667)', transformOrigin: '0 0', width: 1920, height: 1080}}>
          <SceneView scene={{...bgScene, visual: {...bgScene.visual, title: undefined, caption: undefined}}} words={ts.words || []} durationInFrames={ts.durationInFrames} theme={theme} captions={false} />
        </AbsoluteFill>
      )}
      <AbsoluteFill style={{background: 'linear-gradient(90deg, rgba(0,0,0,0.78) 0%, rgba(0,0,0,0.45) 55%, rgba(0,0,0,0) 100%)'}} />
      <div style={{position: 'absolute', left: 60, top: 0, bottom: 0, width: 760, display: 'flex', flexDirection: 'column', justifyContent: 'center'}}>
        <div
          style={{
            fontFamily: theme.headingFont,
            fontWeight: 900,
            fontSize: (th.text || v.title || '').length > 22 ? 84 : 104,
            lineHeight: 1.02,
            color: '#fff',
            textTransform: 'uppercase',
            textShadow: '0 6px 0 rgba(0,0,0,0.35)',
          }}
        >
          {th.text || v.title}
        </div>
        {th.sub && (
          <div style={{marginTop: 22, display: 'inline-block', alignSelf: 'flex-start', background: theme.accent, color: '#fff', fontFamily: 'Inter', fontWeight: 800, fontSize: 40, padding: '8px 22px', borderRadius: 10}}>
            {th.sub}
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
};

// QA contact sheet: 4x3 grid of stills rendered by scripts/render.mjs stills.
const ContactSheet: React.FC<{items?: {file: string; label: string}[]}> = ({items = []}) => (
  <AbsoluteFill style={{background: '#111', display: 'grid', gridTemplateColumns: 'repeat(4, 480px)', gridAutoRows: '306px'}}>
    {items.map((it, i) => (
      <div key={i} style={{position: 'relative', width: 480, height: 306}}>
        <Img src={staticFile(it.file)} style={{width: 480, height: 270, display: 'block'}} />
        <div style={{height: 36, background: '#222', color: '#fff', fontFamily: 'Inter', fontWeight: 700, fontSize: 20, lineHeight: '36px', padding: '0 10px', whiteSpace: 'nowrap', overflow: 'hidden'}}>
          {it.label}
        </div>
      </div>
    ))}
  </AbsoluteFill>
);

export const Root: React.FC = () => {
  const total = Math.max(30, (timeline as any).totalFrames || 30);
  return (
    <>
      <Composition id="Main" component={Main as any} durationInFrames={total} fps={FPS} width={1920} height={1080} defaultProps={{video, timeline}} />
      <Composition id="Thumbnail" component={Thumbnail} durationInFrames={THUMB.frame + 1} fps={FPS} width={1280} height={720} />
      <Composition id="ContactSheet" component={ContactSheet as any} durationInFrames={1} fps={FPS} width={1920} height={918} defaultProps={{items: []}} />
    </>
  );
};
