---
name: longform-animated-video
description: Create complete long-form (4-12 minute) narrated, animated YouTube explainer videos, in the style of channels like Historically, OverSimplified, Kurzgesagt or Wendover. The skill covers research, a chaptered script, AI voiceover, animated maps, timelines, cartoon characters, charts, diagrams and optional 3D scenes, then renders a 1080p MP4 with captions, a thumbnail, and a YouTube title, description and chapters. Use this skill whenever the user wants to make, script, or render an animated or explainer YouTube video, a history, science, business or "how it works" documentary, or a narrated animated video longer than a short. This includes requests like "make a video about the fall of Rome", "animated explainer on how GPS works", or "turn this topic into a YouTube video", even if they don't say "long-form" or "animated". Not for vertical shorts or reels under 60 seconds.
---

# Long-form animated YouTube videos

This skill turns a topic into a finished, narrated, animated 16:9 video plus everything needed to upload it:

- `out/video.mp4`: 1920x1080, 30 fps, H.264 + AAC, burned-in phrase captions.
- `out/thumbnail.png`: 1280x720.
- `out/youtube.md`: title, description with chapter timestamps, sources and tags.

The pipeline runs on Node only. It uses Remotion for animation and rendering, Remotion's bundled ffmpeg, and free Microsoft Edge neural TTS, with no API keys.

The reference style is a narrator walking the viewer through a story while the picture changes every few seconds. Examples are an animated map that zooms to where the action is, a timeline that fills in, little cartoon figures acting out the moment, a chart that grows, or a cause-and-effect diagram. The visuals illustrate the narration; they never just sit there.

## Length policy (read first, it shapes everything)

Long-form here means **4-10 minutes normally, 12 minutes at most**. It comes from the user's requirement and it is enforced by the scripts.

1. **Scope before writing.** After the research, draft a chapter outline with rough minutes per chapter. Narration runs about **145 words per minute**:

   | Runtime | Narration words |
   |---|---|
   | 4 min | ~580 |
   | 8 min | ~1,160 |
   | 10 min | ~1,450 |
   | 12 min | ~1,740 |

2. **Topic fits in 12 minutes or less:** make one video. Aim for 4-10 minutes. Go to 10-12 only when the topic really needs it.
3. **Topic needs more than 12 minutes to do it justice:** do not quietly cram it, and do not quietly make it long. Stop and propose **two parts** to the user. Give each part a title, a chapter list and an estimated runtime, and split at a natural turning point. Each part must stand alone, with its own hook and payoff, and Part 1 ends teasing Part 2. Offer these options:
   - make Part 1 now
   - make both parts
   - condense into one video of 12 minutes or less
   - make one long video anyway

   Wait for their answer.
4. **Exception:** if the user has *explicitly* asked for a single video longer than 12 minutes ("one 20-minute video", "I want it long, don't split it"), make it as asked and set `"allowOverLength": true` in `video.json`. Without that explicit request the render script refuses anything over 12 minutes.
5. **Too thin for 4 minutes:** deepen the content rather than padding it. Add causes, consequences, a surprising detail, a human story or a "what if". If the user really wants something short, mention that this skill is built for long-form and confirm.
6. **Verify with real numbers.** `plan.mjs` estimates the runtime from word count. `voiceover.mjs` prints the **actual** runtime from the synthesized audio. If the actual runtime breaks the policy, trim or extend the script and re-run before rendering.

When you make a two-part series, set `"part": {"number": 1, "of": 2, "next": "<Part 2 title>"}` in each part's `video.json` and build them as separate projects (`<slug>-part-1`, `<slug>-part-2`).

## Workflow

### 0. Preflight (once per machine)
- Node 18+ is required (`node --version`). Python and ffmpeg are not needed.
- TTS needs internet access to Microsoft's Edge read-aloud service.
- Rendering needs Chrome or Edge. `render.mjs` finds an installed Chrome or Edge automatically. If none is found, Remotion downloads its own headless browser, which corporate networks sometimes block (see `references/troubleshooting.md`).

### 1. Research and outline
Get the facts right; this kind of channel lives or dies on accuracy. Use web search if available, and note 2-5 real sources for the description. Never invent quotes, statistics or dates. If a number is an estimate, say "around" or "an estimated" in the narration. Then outline 4-8 chapters with a minutes budget and apply the length policy above.

For anything over ~6 minutes, show the user the outline and runtime estimate before scripting, unless they asked you to just go ahead. A one-line "Here's the plan: 6 chapters, ~8 min, parchment map style. Proceeding unless you want changes" is enough.

### 2. Pick the look
Choose `style.palette` and the scene mix per topic. Read `references/style-guide.md`. In short:

| Palette | Topics | Typical visuals |
|---|---|---|
| `parchment` | history, empires, wars, biographies | 2D maps, characters, timelines |
| `midnight` | space, physics, the big picture | 2D plus `scene3d` (globe, orbit, atom) |
| `paper` | business, economics, how things work | charts, diagrams |
| `chalk` | maths and education | diagrams, lists, step-by-step |
| `neon` | technology, AI, internet culture | diagrams, 3D shapes or blocks, charts |

Use 2D scene types by default. Add `scene3d` scenes where depth genuinely helps, such as planets, a spinning globe, atoms, stacked layers or 3D bar comparisons. Keep them to roughly 10-25% of scenes.

### 3. Write the script as `video.json`
The whole video is one JSON file: chapters, then scenes, where each scene is **one narration chunk plus one visual**. Read **`references/scripting.md`** for how to write narration that holds attention over 10 minutes, and **`references/scene-catalog.md`** for every visual type and its fields.

```json
{
  "title": "...",
  "style": {"palette": "parchment", "captions": true},
  "voice": {"name": "en-US-AndrewMultilingualNeural", "rate": "+0%"},
  "thumbnail": {"text": "SHORT PUNCHY TEXT", "sub": "optional tag", "sceneId": "c1s2"},
  "youtube": {"title": "...", "description": "...", "tags": ["..."], "sources": ["..."]},
  "chapters": [
    {"id": "c1", "title": "Chapter title", "scenes": [
      {"id": "c1s1", "narration": "Chapter one. ...", "visual": {"type": "chapter", "number": 1, "title": "..."}},
      {"id": "c1s2", "narration": "Spoken text, 15-50 words.", "visual": {"type": "map", "center": [12.5, 42], "zoom": 5, "markers": [{"label": "Rome", "lon": 12.5, "lat": 41.9, "cue": "Rome"}]}}
    ]}
  ]
}
```

These rules matter most:
- **One scene = 8-20 seconds = about 15-50 words.** A new visual every scene keeps viewers watching. A 10-minute video has about 35-60 scenes.
- **Sync with `cue`.** Every animated item (marker, event, figure, bullet, node) can take `"cue": "word"`, and it appears the moment the narrator says that word. Use this a lot; it is what makes the video feel edited rather than slideshow-like.
- **Vary the visuals.** Don't use the same scene type more than twice in a row. Match the type to the question being answered:
  - *where* → `map`
  - *when* → `timeline`
  - *who* and human moments → `characters`
  - *how much* → `chart` or `stat`
  - *how* or *why* → `diagram` or `comparison`
  - *the takeaway* → `list`
  - *a real voice* → `quote`
- Narration is read by a TTS voice, so write for the ear. Spell out symbols ("about 50 percent", not "~50%"), avoid abbreviations like "c." or "approx.", and write years as you'd say them ("in 264 BC").

### 4. Create the project and check the plan
```bash
node <skill-dir>/scripts/new_project.mjs <project-dir>      # copies the template, runs npm install (~2 min)
# write <project-dir>/src/video.json
cd <project-dir>
node scripts/plan.mjs                                       # validates and estimates runtime + length verdict
```
Put projects somewhere sensible in the user's workspace, for example `./videos/<topic-slug>/`. Fix every error, and every warning you agree with. Warnings flag scenes that are too long or too short, cues that aren't in the narration, and unknown country names.

### 5. Voiceover
```bash
node scripts/voiceover.mjs          # ~1-3 s per scene; cached, so re-runs only redo changed scenes
```
This writes `public/audio/*.mp3`, `src/timeline.json` (scene timing plus word timestamps) and `out/youtube.md`. Read its output:
- the **actual runtime**, which you check against the length policy
- the chapter timestamps
- cue warnings

If you edit narration later, re-run it; only the changed scenes are re-synthesized. To change voices, run `node scripts/voiceover.mjs --voices` to list English voices. Good narrators are `en-US-AndrewMultilingualNeural` (warm, default), `en-US-GuyNeural`, `en-GB-RyanNeural` (British documentary), `en-US-AriaNeural` and `en-US-EmmaMultilingualNeural`. A rate of `"+5%"` to `"+10%"` gives a punchier pace.

### 6. Look before you render (QA)
```bash
node scripts/render.mjs stills      # one still per scene at 70% of its duration, plus contact sheets
```
Open `out/contact_1.jpg`, `contact_2.jpg` and so on; each holds 12 labelled scenes. Look for:
- text overlapping text, or labels under the caption bar at the bottom ~130 px
- an empty-looking frame, where an item's cue hasn't fired by 70% (check the cue word)
- map views pointed at the wrong place or zoom
- characters overlapping
- unreadable contrast

Fix `video.json` and re-render only the affected scenes with `--scenes c2s3,c4s1`. That writes `out/contact_scenes_N.jpg` and leaves the full `contact_N.jpg` set untouched, so look at the `contact_scenes_` sheets to confirm the fixes. For a closer look at one scene, use `--at 0.3` to capture an earlier moment. A full stills pass takes about 2-4 minutes for 40 scenes. If a render hangs or fails with no clear error, re-run it with `VERBOSE=1` to see the browser's console.

To check motion and sync, render a short piece, for example the first 30 seconds: `node scripts/render.mjs video --frames 0-899` writes `out/preview_0-899.mp4`.

### 7. Render
```bash
node scripts/render.mjs all         # thumbnail + full video
```
Rendering is the slow step. On a 4-core laptop it runs about 3.5-4x slower than playback: a 2-minute video takes ~7 minutes and a 10-minute video ~35-40 minutes. Machines with more cores are faster. Run it in the background (e.g. `node scripts/render.mjs all > out/render.log 2>&1` as a background command) and give the user the progress lines (percentage plus ETA) rather than going silent. Set `CONCURRENCY=n` to tune parallelism (default: half the CPU threads). Before committing to the full render, make sure stills QA is done; re-rendering a 10-minute video for one typo is expensive.

### 8. Deliver
Tell the user where `video.mp4`, `thumbnail.png` and `youtube.md` are. Give the final runtime, the chapter list, the voice used, and anything they should double-check, such as estimates or contested facts. Mention that the narration is AI-generated; YouTube asks creators to disclose realistic synthetic media, and the description already notes the AI voice. If it is a two-part series, remind them which part comes next.

## Project layout (generated)
```
<project>/
  src/video.json        <- you write this (the whole video)
  src/timeline.json     <- generated by voiceover.mjs (do not hand-edit)
  src/scenes/*.tsx      <- scene components (extend if a topic needs a new visual)
  public/audio/         <- narration mp3 + word timings (cache)
  public/music/         <- optional background track (see below)
  out/                  <- stills, contact sheets, video.mp4, thumbnail.png, youtube.md
```

**Background music (optional).** No music ships with the template. If the user supplies a royalty-free track, put it in `public/music/` and set `"music": {"file": "music/track.mp3", "volume": 0.08}`; it loops and fades. Don't download music of unknown licence.

**User-supplied images.** Put them in `public/images/` and use an `image` scene. Only use images the user owns or that are clearly licensed for reuse.

**Extending visuals.** If a topic needs something the catalog can't express, such as a specific machine or a custom infographic, add a new component in `src/scenes/` and register it in `SCENES` in `src/Video.tsx`. Follow the existing patterns: read `useScene()`, use `useCueTimes` or `appearAt` for timing, and make every frame a pure function of the frame number (no `Math.random`, no state). Add the type to `SCENE_TYPES` in `scripts/shared.mjs` so `plan.mjs` accepts it.

## Originality
Make original videos: original script, original visuals from these components. Don't recreate a specific channel's videos, characters or branding, even if the user names one as the inspiration. "In the style of Historically" means the *genre* (narrated, map-heavy, chaptered, illustrated history), not copying their art or episodes.
