# Troubleshooting

## Rendering

**"Failed to download browser" / an HTML error page while rendering.** Remotion tried to download its headless Chrome and a proxy or firewall blocked it. `render.mjs` normally avoids this by using an installed Chrome or Edge. If none was found, set the browser path yourself:
- Windows (PowerShell): `$env:BROWSER_EXECUTABLE="C:\Program Files\Google\Chrome\Application\chrome.exe"`
- macOS: `export BROWSER_EXECUTABLE="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"`
- Linux: install `chromium` and point at `/usr/bin/chromium`

**3D scenes render black or blank.** WebGL isn't available in headless mode. The config uses `gl: 'angle'`, which works on Windows and Mac. On Linux servers with no GPU, edit `chromiumOptions` in `scripts/render.mjs` to `{gl: 'swangle'}` (software, slower), or replace `scene3d` scenes with 2D ones.

**Render is slow.**
- Tune `CONCURRENCY` (the default is half the CPU cores); `CONCURRENCY=8 node scripts/render.mjs video`.
- Map scenes with very zoomed-out views and lots of countries cost the most; `scene3d` comes next.
- Preview with `--frames` instead of re-rendering everything.
- Close Chrome windows the user doesn't need.

**Disk usage.** Remotion copies `public/` into a temp folder on each bundle. That is fine here, because only small mp3 files live in `public/`. Keep big videos and images out of `public/` unless they're used.

**Fonts look like a default serif or sans.** The `@fontsource` packages weren't installed; re-run `npm install` in the project.

**`timeline.json is empty`.** Run `node scripts/voiceover.mjs` before rendering. Copying `src/` from somewhere else also resets it.

## Voiceover (Edge TTS)

**Timeouts, 403 or "TTS returned no audio".**
- The script retries 4 times per scene, so check internet access first.
- A corporate proxy that blocks the `speech.platform.bing.com` websocket stops it entirely. Tell the user what's blocked and ask whether they can run it from another network. Don't silently ship a video without narration.

**A word is mispronounced.** Respell it phonetically in the narration ("Carthage" is fine; for "Caesar" in classical Latin pronunciation you'd write "Kaiser"). Re-run the voiceover; only that scene is redone.

**Captions show odd tokens.** Captions come from the TTS word boundaries with punctuation re-attached from the script. Unusual symbols (`~`, `%`, `&`) can come out strangely, so write them as words.

## Length problems

**Actual runtime is over 12 minutes.** Cut whole scenes that repeat a point; tightening sentences everywhere helps far less. If it's still over, it's a two-part video; go back to the user with a split proposal. Use `allowOverLength` only with the user's explicit request.

**Under 4 minutes.** Add depth, not filler:
- why it happened
- what happened next
- a human story
- a number that surprises
- a common myth debunked

## Editing after a render
- Change `video.json`, re-run `voiceover.mjs` (it is fast, thanks to the cache), then `render.mjs stills --scenes <ids>` to confirm, then `render.mjs all`.
- Remotion Studio (`npx remotion studio src/index.ts`) gives a live, scrubbable preview in the browser, which helps if the user wants to watch while you iterate.
