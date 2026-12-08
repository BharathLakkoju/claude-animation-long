# Style guide: picking a look per topic

The user asked for the style to be chosen per topic: 2D, 3D, or a mix. Decide once per video, write it into `style`, and stay consistent.

## Palette by topic

| Topic family | Palette | Mode | Scene mix (rough share) |
|---|---|---|---|
| Ancient, medieval or modern history; wars; empires; biographies | `parchment` | 2D | map 30%, characters 25%, timeline 10%, diagram/comparison 15%, stat/chart/quote/list 20% |
| Geography, borders, "why is X shaped like that" | `parchment` or `paper` | 2D | map 50%+, chart, comparison |
| Space, astronomy, physics, "how big is the universe" | `midnight` | mixed | scene3d 25% (orbit, globe, atom), diagram, stat, chart, characters (backdrop `space` or `lab`) |
| Chemistry, biology, medicine | `midnight` or `chalk` | mixed | scene3d atom/shapes 15%, diagram 30%, list, chart |
| Maths, logic, learning a concept | `chalk` | 2D | diagram 35%, list, comparison, stat, chart |
| Business, economics, company stories, "how X makes money" | `paper` | 2D | chart 25%, diagram 25%, characters (`office`), comparison, stat, timeline, map for global expansion |
| Technology, AI, the internet, crypto, the future | `neon` | mixed | diagram 30%, scene3d blocks/shapes 15%, chart, comparison, characters (`office`/`lab`) |
| Mythology, legends, folklore | `parchment` | 2D | characters 40%, map, quote, timeline |

Mode only tells you how many `scene3d` scenes to use; set `style.mode` as a note (`"2d"`, `"3d"` or `"mixed"`). "3D" heavy means 30-40% `scene3d` at most. 3D renders more slowly and has fewer layouts, so 2D scenes still carry the explanations.

## Visual consistency
- One palette per video. Use `accent` for "our protagonist" (Rome, the company, the hero idea) and `accent2` for the main rival or the contrast, and keep that meaning across every scene. Viewers learn the color code.
- Keep characters recognisable from scene to scene: the same `name`, `color` and `accessory` every time a person reappears.
- Use roughly one emoji style for icons; don't mix many.

## Thumbnail
`thumbnail.text` is 2-5 punchy words, uppercase-friendly and **different from the title**. The title explains; the thumbnail intrigues. Examples are "HOW ROME TOOK EVERYTHING" or "THE $1 MISTAKE". `sub` is an optional colored tag such as a date range, "PART 1" or a number. `sceneId` picks the background, which works best as a map, characters or scene3d scene with strong shapes. It renders that scene frozen at 80% of its duration, or at `thumbnail.frame` if set.

## Voice and pace
- History or documentary: `en-US-AndrewMultilingualNeural` or `en-GB-RyanNeural` at `+0%` to `+5%`.
- Science, energetic: `en-US-GuyNeural` or `en-US-EmmaMultilingualNeural` at `+5%` to `+10%`.
- Raising the rate shortens the runtime. Re-check the length after changing it.

## Motion language (built in, so don't fight it)
- Every scene fades in over 10 frames and out over 8, with a slow camera push. Maps creep 5% and fly on `moveTo`.
- Items pop in with a soft spring on their cue. This is what makes the edit feel deliberate, so cue the important nouns.
- Don't over-cue. 3-6 cued items per scene reads well; 12 things popping in 10 seconds is noise.
