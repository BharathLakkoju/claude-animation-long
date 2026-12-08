# Scene catalog

Every scene is `{"id", "narration", "visual": {"type": ..., ...}}`, with these optional extras:

- `"camera"`: `push` (default slow push-in), `pull`, `pan-left`, `pan-right` or `still`. It is ignored by `map` and `scene3d`, which have their own camera.
- `"pause"`: seconds of silence after the narration (default 0.55; 0.9 for title and chapter).
- `"duration"`: seconds, only for scenes with no narration.
- `"minDuration"`: seconds, to hold a scene longer than its narration.
- `"captions": false`: hides captions for this scene. They are already hidden on `title`, `chapter` and `quote`.

## Contents
- [Cues and colors](#cues-and-colors)
- [title](#title) · [chapter](#chapter) · [map](#map) · [timeline](#timeline) · [characters](#characters) · [chart](#chart) · [stat](#stat) · [diagram](#diagram) · [comparison](#comparison) · [list](#list) · [quote](#quote) · [image](#image) · [scene3d](#scene3d) · [ranging](#ranging)
- [Layout limits](#layout-limits)

## Cues and colors

**Cue** (`"cue"`, on almost any animated item) sets when the item appears:

| Cue value | When the item appears |
|---|---|
| `"Carthage"` or `"the Senate"` | when the narrator first says that word or phrase in *this scene*. Matching ignores case and punctuation, and plurals match. |
| `3.2` | 3.2 seconds after the scene starts |
| `"+1.5"` | 1.5 s after the previous item |
| *(none)* | items are spread evenly through the first ~70% of the scene |

`voiceover.mjs` warns about any cue word that wasn't heard. Those items fall back to even spacing.

Cue gotchas:
- **Items appear in cue order, not list order.** If node 3's cue word is spoken before node 1's, node 3 shows first, so order the list the way the narration mentions things.
- **Cue a `stat` early in its sentence.** The number counts up over about 1 s from its cue; a cue on the last word means the 70% QA still (and the viewer) catches it mid-count.
- **Numbers written as digits work as cues** ("264", "1978"). Edge TTS reports no timing for them, so `voiceover.mjs` interpolates it from the neighbouring words; timing on digits is approximate (±0.3 s).

**Colors**: any `"color"` takes a palette role (`"accent"`, `"accent2"`, `"accent3"`, `"ink"`, `"muted"`), `"series1"`..`"series7"`, or a hex value. Leaving it out gives automatic distinct colors.

**Icons**: emoji work everywhere an `icon` field exists (⚔️ 🏛️ 🐘 📈 💡 🔥 🌍 ⚙️ 🧪 💰 👑 🚀).

---

## title
Opening card, with rotating dashed rings behind the text.
```json
{"type": "title", "kicker": "Animated History", "title": "How Rome Conquered the Mediterranean", "subtitle": "From huts on seven hills to an empire"}
```
Titles over 28 characters get a smaller font. Keep them to two lines.

## chapter
Section divider with a wipe and big type. It also creates a YouTube chapter.
```json
{"type": "chapter", "number": 2, "title": "The Punic Wars", "subtitle": "264 – 146 BC", "label": "Chapter"}
```
Set `label` to "Part" or "Step" to change the word before the number.

## map
Real geography: modern country borders from Natural Earth, Mercator projection.
```json
{"type": "map", "title": "Hannibal's March, 218 BC",
 "center": [6, 41], "zoom": 3.6,
 "moveTo": {"center": [12.5, 41.9], "zoom": 8, "cue": "Rome"},
 "highlight": [{"countries": ["Italy"], "color": "accent", "label": "Roman Italy", "cue": "Italy"}],
 "regions": [{"points": [[10.2,43.8],[12.6,43.4],[12.4,42.1],[11.2,42.3]], "label": "Etruscans", "color": "accent2", "cue": "Etruscans"}],
 "markers": [{"label": "Cannae", "lon": 16.13, "lat": 41.3, "icon": "⚔️", "cue": "Cannae"}],
 "arrows": [{"from": [-0.98, 37.6], "to": [7.0, 45.2], "label": "Over the Alps", "bend": 0.25, "cue": "Alps"}],
 "labels": [{"text": "Mediterranean Sea", "lon": 15, "lat": 36, "size": 34}]}
```

**Zoom guide** (the view is 1920 px wide):

| Zoom | Shows |
|---|---|
| 1 | whole world |
| 2 | a continent |
| 3.5 | Europe and the Mediterranean |
| 5 | a region such as Italy and its neighbours, or the Balkans |
| 8-10 | a single country like Italy or the UK |
| 15-25 | a city area |

The camera always creeps in 5% over the scene.

**Map fields:**

| Field | Notes |
|---|---|
| `moveTo` | the camera flies to a new center and zoom over 2.2 s, starting at its cue (default 35% into the scene). This gives the best "zoom to where it happens" effect; use it on most map scenes. |
| `highlight.countries` | modern names as Natural Earth spells them: "United States of America", "United Kingdom", "Dem. Rep. Congo", "Czechia", "Bosnia and Herz.". Common aliases work (USA, UK, Britain, England, Russia, Turkey, DRC, UAE). `plan.mjs` warns on unknown names. |
| `regions` | hand-drawn polygons for historical territories. Use 5-12 [lon, lat] points, clockwise or counter-clockwise. They grow in, dashed. Put the label at `lon`/`lat` if the centroid is awkward. |
| `arrows` | curved routes that draw themselves. `bend` 0 is straight, 0.25 is the default curve, and a negative value bends the other way. A route through several waypoints is several arrows with increasing cues. |
| `markers` | a pulsing dot with a label, plus an optional emoji `icon` above it |
| `labels` | italic place names with no dot, for seas, regions and mountain ranges |

**Map tips:**
- Borders are modern. For ancient or medieval topics, rely on `regions`, `markers` and `labels`, and use a `highlight` only when a modern country is a fair stand-in. Mention "modern borders shown" if it matters.
- Keep labels about 150 px apart on screen, so markers in the same city need a zoom of 8 or more.

## timeline
A horizontal line; events alternate above and below it and pop in on their cues. With more than 5 events the view pans to follow the latest one.
```json
{"type": "timeline", "title": "Rome vs Carthage", "events": [
  {"year": "264 BC", "label": "First Punic War", "sub": "over Sicily", "icon": "⛵", "cue": "264"},
  {"year": "218 BC", "label": "Hannibal crosses the Alps", "icon": "🐘", "cue": "218"}]}
```
Keep each `label` under about 30 characters. Use 3-7 events per scene.

## characters
Flat cartoon figures acting out a moment: idle bobbing, blinking, walking in from the side.
```json
{"type": "characters", "backdrop": "battlefield", "caption": "Cannae, 216 BC",
 "crowd": {"count": 18, "accessory": "helmet", "prop": "spear", "cue": "army"},
 "figures": [
   {"name": "Hannibal", "color": "accent2", "accessory": "beard", "prop": "sword", "pose": "point", "facing": "right", "x": 30, "cue": "Hannibal",
    "speech": "Encircle them.", "speechCue": "trap", "talk": true},
   {"name": "Varro", "color": "accent", "accessory": "helmet", "pose": "shrug", "mood": "sad", "cue": "Varro", "exitCue": "fled"}]}
```

**Backdrops:**
- `plain`
- `city` (temples and columns)
- `palace` (arches and banners)
- `field` (hills and trees)
- `battlefield` (hills, tents, waving flags)
- `desert` (pyramids and dunes)
- `sea` (waves and a sailing ship)
- `village`
- `office`
- `lab`
- `space`

**Figure fields:**

| Field | Values |
|---|---|
| `accessory` | `none`, `crown`, `laurel`, `helmet`, `hat` (top hat), `cap`, `hood`, `turban`, `hair`, `longhair`, `beard`, `glasses` |
| `prop` (held in the front hand) | `none`, `sword`, `spear`, `shield`, `scroll`, `book`, `flag`, `torch`, `staff`, `coin`, `laptop`, `phone` |
| `pose` | `stand`, `wave` (animated), `point`, `cheer`, `think`, `shrug`, `fight` (animated), `bow`, `sit` |
| `mood` | `sad` (frown) |
| `talk` | `true` gives an animated mouth |
| `color` | tunic or shirt color |
| `skin` | hex; a varied default is chosen by index |
| `x` | 0-100 % of the width; auto-spaced if omitted |
| `scale` | default 1; use 0.8 for children or 1.2 for a towering figure |

**Rules:**
- Use 1-4 figures. Use `crowd` for armies, citizens or workers (up to 40, drawn small behind the figures).
- Speech bubbles hold 2-8 words. They are drawn above the head, so keep the figures apart if two of them speak.
- Figures are generic people. Don't depict real living people in a demeaning way.

## chart
```json
{"type": "chart", "kind": "bar", "title": "Men available for service (est.)",
 "labels": ["350 BC","300 BC","225 BC"], "values": [100000,450000,770000],
 "prefix": "", "unit": "", "highlight": 2, "source": "Polybius 2.24", "cue": "grew"}
```
- `kind` is `bar` (bars grow one after another) or `line` (the line draws, then the points label).
- `highlight` is the index of the bar to color in the accent while the others go muted. Leave it out for multicolor bars.
- Use 2-10 values, with real data only. Put the `source` in.

## stat
One big number counting up, then pulsing.
```json
{"type": "stat", "value": 50000, "prefix": "~", "suffix": "", "decimals": 0, "label": "Romans killed at Cannae", "context": "In one afternoon, 216 BC", "cue": "fifty"}
```

## diagram
Boxes and arrows for process, cause and effect, or a cycle.
```json
{"type": "diagram", "title": "The Roman Alliance Machine", "layout": "row",
 "nodes": [{"id": "a", "label": "Defeat a neighbour", "icon": "⚔️", "cue": "beaten"},
           {"id": "b", "label": "Make them allies", "icon": "🤝", "cue": "allies"},
           {"id": "c", "label": "Allies send soldiers", "icon": "🛡️", "cue": "soldiers"}],
 "edges": [{"from": "a", "to": "b"}, {"from": "b", "to": "c"}, {"from": "c", "to": "a", "label": "repeat"}]}
```
- `layout` is one of:
  - `row`: up to 5 nodes, the default for 5 or fewer
  - `column`: up to 5 nodes, with wider boxes
  - `cycle`: 3-8 nodes on an ellipse, the default for more than 5
  - `manual`: each node takes `x`/`y` in % of the frame, which is good for hierarchies or a hub and spoke
- Edges draw after both of their nodes have appeared. Keep `label` to 2-3 words.

## comparison
Two cards with points that reveal one by one.
```json
{"type": "comparison", "title": "Manpower", "vs": "VS",
 "left":  {"title": "Rome", "icon": "🏛️", "points": ["Citizen soldiers", "Loyal allies"], "cue": "Rome"},
 "right": {"title": "Carthage", "icon": "⛵", "color": "accent2", "points": ["Paid mercenaries", {"text": "Few citizens", "cue": "few"}], "cue": "Carthage"}}
```
Use 2-4 points per side, each under about 30 characters.

## list
Icon badges with text, sliding in one by one.
```json
{"type": "list", "title": "Why Rome Won", "layout": "column",
 "items": [{"icon": "🤝", "text": "Turn enemies into allies", "sub": "optional detail", "cue": "allies"}]}
```
Use 3-6 items. More than 5 switches automatically to a two-column grid.

## quote
Words light up as the narrator reads them. If the narration doesn't read the quote, they reveal at a steady pace.
```json
{"type": "quote", "quote": "The whole world fell under Roman rule in less than fifty three years.", "author": "Polybius", "role": "The Histories"}
```
Use real, attributable quotes only, ideally under 30 words. Narrate the quote verbatim for the synced effect.

## image
A user-supplied picture in a framed card with a slow Ken Burns zoom.
```json
{"type": "image", "src": "images/colosseum.jpg", "caption": "The Colosseum", "credit": "Photo: user's own"}
```
The file goes in `public/images/`. Only use images the user owns or that are clearly licensed.

## scene3d
Real-time three.js. Every preset has a slow camera dolly.
```json
{"type": "scene3d", "preset": "globe", "title": "Mare Nostrum", "startLon": 15, "startLat": 38, "spin": 3,
 "markers": [{"label": "Rome", "lat": 41.9, "lon": 12.5}, {"label": "Carthage", "lat": 36.85, "lon": 10.3, "color": "accent2"}]}
```

| Preset | Fields | Good for |
|---|---|---|
| `globe` | `markers[]{label, lat, lon, color, cue}`, `startLon`, `startLat`, `spin` (deg/s) | global spread, "around the world", where on Earth |
| `orbit` | `star{color,size}`, `bodies[]{label, color, size, distance, speed, cue}` | solar systems, satellites, anything orbiting |
| `atom` | `protons`, `electrons`, `label` | chemistry, physics, "what is matter" |
| `bars` | `labels[]`, `values[]`, `unit`, `cue` | dramatic 3D size comparisons |
| `blocks` | `layers[]{label, color, cue}` (bottom to top) | stacks: tech layers, geology strata, social classes, pyramids of needs |
| `shapes` | `count` | an abstract backdrop for ideas or intros on tech topics |

Labels show as a legend on the right. The globe draws real land masses as dots and starts facing `startLon`/`startLat`, which default to the first marker.

## ranging
Range circles growing out from emitters and meeting at a point. Use it for trilateration (GPS), radar, sonar, cell towers, earthquake epicentres, or "signals spreading out" in general. Coordinates are pixels in the 1920x1080 frame.
```json
{"type": "ranging", "title": "Where the circles meet", "earth": true,
 "target": {"x": 960, "y": 700, "label": "You", "cue": "you"},
 "sats": [{"x": 500, "y": 260, "label": "Sat 1", "cue": "first"},
          {"x": 1420, "y": 240, "label": "Sat 2", "cue": "second"},
          {"x": 960, "y": 160, "label": "Sat 3", "cue": "third", "error": 60, "dashed": true}]}
```
- Each emitter pops in at its cue, then its circle grows over about 1.2 s.
- `r` overrides the radius; by default the circle passes through the target.
- `error` adds pixels to the radius, which shows a miss such as a clock error.
- `earth: false` hides the curved horizon.

## Layout limits
- The bottom ~130 px is the caption band. Scene components keep content above it, so don't push content down with custom positions.
- The top-right corner shows the current chapter name after the first ~3.5 s of each chapter.
- Text sizes are tuned for 1080p viewed on a phone. If a label is too long, shorten the text rather than shrinking the font.
