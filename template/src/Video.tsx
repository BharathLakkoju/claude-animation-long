import React from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig, interpolate} from 'remotion';
import {SceneCtx} from './lib';
import {getTheme} from './theme';
import {Background, Camera, SceneTransition} from './components/common';
import {Captions} from './components/Captions';
import {TitleScene, ChapterScene, ListScene, ComparisonScene, QuoteScene, StatScene, ImageScene, KineticScene} from './scenes/TextScenes';
import {TimelineScene, ChartScene, DiagramScene} from './scenes/DataScenes';
import {MapScene} from './scenes/MapScene';
import {CUSTOM_SCENES} from './custom';

// Generic layouts ship with the skill; everything subject-specific lives in src/custom (written per video).
export const SCENES: Record<string, React.FC> = {
  title: TitleScene,
  chapter: ChapterScene,
  list: ListScene,
  comparison: ComparisonScene,
  quote: QuoteScene,
  stat: StatScene,
  image: ImageScene,
  kinetic: KineticScene,
  timeline: TimelineScene,
  chart: ChartScene,
  diagram: DiagramScene,
  map: MapScene,
  ...CUSTOM_SCENES,
};

// Scenes that draw their own full-frame background / camera
const OWN_BG = new Set(['map']);
const NO_CAMERA = new Set(['map']);
// On-screen text already says what is narrated -> no captions
const NO_CAPTIONS = new Set(['title', 'chapter', 'quote', 'kinetic']);

export const flattenScenes = (video: any) =>
  (video.chapters || []).flatMap((ch: any, ci: number) => (ch.scenes || []).map((s: any) => ({...s, chapterId: ch.id, chapterIndex: ci})));

export const SceneView: React.FC<{scene: any; words: any[]; durationInFrames: number; theme: any; captions: boolean; index?: number}> = ({
  scene,
  words,
  durationInFrames,
  theme,
  captions,
  index = 0,
}) => {
  const type = scene.visual?.type || 'title';
  const Comp = SCENES[type] || TitleScene;
  // Custom scenes may opt out: visual.background === false (draws its own), scene.camera === "none"
  const bg = !OWN_BG.has(type) && scene.visual?.background !== false;
  const cam = !NO_CAMERA.has(type) && scene.camera !== 'none';
  return (
    <SceneCtx.Provider value={{scene, words, theme, durationInFrames}}>
      <AbsoluteFill>
        {bg && <Background theme={theme} calm={scene.visual?.calmBackground} />}
        <SceneTransition index={index} kind={scene.transition}>
          {cam ? (
            <Camera mode={scene.camera}>
              <Comp />
            </Camera>
          ) : (
            <Comp />
          )}
        </SceneTransition>
        {captions && !NO_CAPTIONS.has(type) && scene.captions !== false && words.length > 0 && <Captions words={words} theme={theme} />}
      </AbsoluteFill>
    </SceneCtx.Provider>
  );
};
export const Main: React.FC<{video: any; timeline: any}> = ({video, timeline}) => {
  const theme = getTheme(video.style?.palette);
  const scenes = flattenScenes(video);
  const byId: Record<string, any> = Object.fromEntries(scenes.map((s: any) => [s.id, s]));
  const captions = video.style?.captions !== false;
  return (
    <AbsoluteFill style={{background: theme.bg}}>
      {(timeline.scenes || []).map((ts: any, i: number) => {
        const scene = byId[ts.id];
        if (!scene) return null;
        return (
          <Sequence key={ts.id} from={ts.from} durationInFrames={ts.durationInFrames} name={`${ts.id} ${scene.visual?.type || ''}`}>
            <SceneView scene={scene} words={ts.words || []} durationInFrames={ts.durationInFrames} theme={theme} captions={captions} index={i} />
            {ts.audio && (
              <Sequence from={ts.audioOffset || 0} layout="none">
                <Audio src={staticFile(ts.audio)} />
              </Sequence>
            )}
          </Sequence>
        );
      })}
      {video.music?.file && <Music file={video.music.file} volume={video.music.volume ?? 0.1} />}
      <ChapterTag timeline={timeline} theme={theme} />
    </AbsoluteFill>
  );
};

const Music: React.FC<{file: string; volume: number}> = ({file, volume}) => {
  const {durationInFrames, fps} = useVideoConfig();
  return (
    <Audio
      src={staticFile(file)}
      loop
      volume={(f) =>
        volume *
        interpolate(f, [0, fps * 2, durationInFrames - fps * 3, durationInFrames], [0, 1, 1, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        })
      }
    />
  );
};

// Small chapter label in the top-right corner, so viewers who skip around know where they are.
const ChapterTag: React.FC<{timeline: any; theme: any}> = ({timeline, theme}) => {
  const frame = useCurrentFrame();
  const chapters = timeline.chapters || [];
  let cur: any = null;
  chapters.forEach((c: any) => {
    if (frame >= c.from) cur = c;
  });
  if (!cur || cur.hideTag) return null;
  const since = frame - cur.from;
  // hidden during the chapter card itself
  const o = interpolate(since, [70, 85], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  if (o <= 0) return null;
  return (
    <div
      style={{
        position: 'absolute',
        top: 34,
        right: 40,
        opacity: o * 0.85,
        fontFamily: '"Inter", sans-serif',
        fontWeight: 700,
        fontSize: 22,
        color: theme.ink,
        background: theme.bg,
        border: `2px solid ${theme.border}`,
        padding: '6px 16px',
        borderRadius: 20,
        letterSpacing: 1,
        textTransform: 'uppercase',
      }}
    >
      {cur.title}
    </div>
  );
};
