// Per-video custom scenes, written fresh for each video (see the skill's references/elements.md).
// Anything real that the video shows (Earth, a GPS satellite, a Roman legionary, a Bactrian camel, a jet engine...)
// gets its own component here, built to match the real thing, then registered below by type name:
//
//   import {EarthOrbit} from './EarthOrbit';
//   export const CUSTOM_SCENES = {earthOrbit: EarthOrbit};
//
// In video.json:  {"visual": {"type": "earthOrbit", ...your props}}
// A custom scene reads its props with useScene().scene.visual and times things with useCueTimes / appearAt.
import type React from 'react';

export const CUSTOM_SCENES: Record<string, React.FC> = {};
