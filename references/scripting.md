# Writing a long-form script that holds attention

A 10-minute animated explainer succeeds or fails on its script. The animation only illustrates it. The structures below come from what works on narrated YouTube history and science channels. Use them as a skeleton, not a cage.

## Contents
1. Overall structure
2. Chapters
3. Sentences for the ear
4. Scenes and pacing
5. Choosing visuals for each beat
6. Accuracy
7. Two-part splits
8. Worked example (one chapter)

## 1. Overall structure

| Part | Share of runtime | What it does |
|---|---|---|
| **Cold open / hook** | first 15-30 s | One surprising fact, contrast or question that makes the viewer need the answer. Use no "hi guys, today we'll talk about". |
| **Promise** | 10-20 s | Say what the viewer will understand by the end ("By the end of this video you'll know why..."). This keeps them watching. |
| **Chapters (4-8)** | ~85% | Each chapter answers one sub-question and ends pulling into the next. |
| **Payoff** | 30-60 s | Answer the opening question explicitly. Tie back to the hook. |
| **Outro** | 10-20 s | One-line reflection; for a Part 1, tease Part 2 ("But Rome's real test was still coming..."). |

Hook patterns that work:
- **Contrast:** "In 753 BC Rome was a cluster of huts. Six centuries later it ruled the whole Mediterranean."
- **Mystery:** "Every year this lake turns blood red, and for centuries nobody knew why."
- **Stakes:** "This one decision, made in a single afternoon, decided the fate of fifty million people."
- **Misconception:** "You've probably heard that Napoleon was short. He wasn't, and the reason the myth exists is more interesting than the truth."

## 2. Chapters

- Open every chapter with a `chapter` scene. Its narration is just "Chapter two. The Punic Wars." (2-3 s) or a short title line. These become the YouTube chapters automatically.
- Inside a chapter, chain beats with **"but" / "so" / "which meant"**, not "and then". Causality is what makes history and science feel like a story.
- Leave **open loops**: raise a question and answer it a minute later ("He had one weakness, and it would cost him everything. But first...").
- End each chapter on a turn, consequence or question, never on a flat summary.
- Budget: a 10-minute video has about 6 chapters of about 90 s each, or 4-6 scenes per chapter.

## 3. Sentences for the ear (TTS-friendly)

- Keep sentences short, at 8-20 words. Vary the length; a two-word sentence after a long one lands hard. "It failed."
- Use concrete nouns and active verbs. Write "Hannibal marched 30,000 men over the Alps", not "the Alps were crossed".
- Write numbers the way a narrator says them:
  - `264 BC` is fine
  - write "about fifty thousand" or "around 50,000", not "~50k"
  - write "percent", not "%"
  - don't use "c.", "approx.", "e.g." or "i.e."
- Avoid parentheses and footnotes; the narrator can't read them.
- Name things the same way every time. Don't say "Carthage", then "the Punic city", then "the Phoenician colony".
- Use one idea per sentence wherever a visual must sync to it.
- Don't describe what the viewer can already see ("as you can see on this map"). Add meaning instead.

## 4. Scenes and pacing

- **One scene = one visual = 15-50 words = 8-20 s.** Over about 60 words, split it.
- A new visual every scene. For a slow emotional beat, a `characters` or `quote` scene can hold 20-25 s.
- Typical counts:

  | Runtime | Scenes |
  |---|---|
  | 4 min | 16-22 |
  | 8 min | 32-45 |
  | 10 min | 40-55 |
  | 12 min | 50-65 |

- Rhythm: alternate dense scenes (map with 4 cues, chart) with breathers (stat, quote, single character line).
- `pause` (seconds) on a scene adds silence after its narration. Use 1-1.5 s after a dramatic line, the default of 0.55 s elsewhere.

## 5. Choosing visuals for each beat

Ask what question the sentence answers:

| The sentence is about... | Use |
|---|---|
| where something is, movement, borders, spread | `map` (markers, arrows, highlight, regions, `moveTo` camera) |
| when, sequence of events | `timeline` |
| people, a decision, a conversation, an army, a crowd | `characters` (speech bubbles, poses, crowd) |
| how much, growth, comparison of quantities | `chart`, or `stat` for one big number |
| how something works, cause, effect, process | `diagram` |
| two sides, before and after, myth and reality | `comparison` |
| a list of reasons, lessons or factors | `list` |
| a famous line from a real source | `quote` (only real, attributable quotes) |
| scale, space, physics, structure in depth | `scene3d` |
| the opening | `title` |

Variety rules:
- No more than 2 of the same type in a row.
- At least 4 different types per chapter.
- In a history video, maps should be about 25-35% of scenes; the viewer always wants to know *where*.
- Use `cue` on every list item, marker, event, node and figure so things appear as they're mentioned. A cue is any word or short phrase from that scene's narration (first occurrence). A number cue (seconds) or `"+1.5"` (after the previous item) also works.

## 6. Accuracy

- Research first. Prefer encyclopedias, academic and museum sources, and reputable books. Put 2-5 in `youtube.sources`.
- When historians disagree or numbers are estimates, say so in the narration ("ancient sources claim...", "an estimated..."). It's honest and sounds authoritative.
- Never fabricate a quote. A `quote` scene needs a real, attributable line, and paraphrases should be narrated as paraphrase, not shown as a quote.
- Map coordinates: use real lon/lat (Rome 12.5, 41.9). `regions` polygons for historical territories are approximations. Keep them simple (5-12 points) and label them.

## 7. Two-part splits

When the topic needs more than 12 minutes, propose a split. Present it like this:

```
This topic needs about 20 minutes to do properly, which is over the 12-minute cap, so I suggest two parts:

Part 1: "Rise of Rome: From Village to Republic" (~10 min)
  1. The founding myth vs the archaeology
  2. Kings and the birth of the Republic
  3. Conquering Italy
  4. The Punic Wars
  -> ends on: Rome rules the Mediterranean, but its Republic is cracking

Part 2: "Fall of the Republic: From Gracchi to Caesar" (~10 min)
  1. Rich get richer: the land crisis
  2. Marius, Sulla and private armies
  3. Caesar crosses the Rubicon
  4. Augustus and the end of the Republic

Want me to make Part 1 now, both parts, a condensed single video under 12 minutes, or one long video anyway?
```

Split at a genuine turning point. Each part gets its own hook, promise and payoff. Part 2 opens with a 20-30 s "previously" recap.

## 8. Worked example (one chapter, ~85 s)

```json
{"id": "c2", "title": "The Punic Wars", "scenes": [
  {"id": "c2s1", "narration": "Chapter two. The Punic Wars.", "visual": {"type": "chapter", "number": 2, "title": "The Punic Wars", "subtitle": "264 – 146 BC"}},
  {"id": "c2s2", "narration": "Across the sea sat Carthage, a trading empire richer than Rome, with the best navy in the Mediterranean.", "visual": {"type": "map", "center": [10, 38], "zoom": 4.5, "markers": [{"label": "Rome", "lon": 12.5, "lat": 41.9, "cue": "Rome"}, {"label": "Carthage", "lon": 10.3, "lat": 36.85, "color": "accent2", "cue": "Carthage"}], "labels": [{"text": "Mediterranean Sea", "lon": 15, "lat": 36, "cue": "Mediterranean"}]}},
  {"id": "c2s3", "narration": "Rome had never built a warship. So it copied one. Legend says Roman carpenters took apart a wrecked Carthaginian ship and built a hundred more in sixty days.", "visual": {"type": "characters", "backdrop": "sea", "figures": [{"name": "Roman shipwright", "accessory": "cap", "prop": "book", "pose": "think", "cue": "carpenters"}, {"name": "Consul", "accessory": "laurel", "pose": "point", "cue": "hundred", "speech": "Sixty days. Go."}]}},
  {"id": "c2s4", "narration": "A hundred ships in sixty days.", "visual": {"type": "stat", "value": 100, "label": "warships", "context": "built in about sixty days", "cue": "hundred"}, "pause": 1.0},
  {"id": "c2s5", "narration": "The wars came in three rounds: the first over Sicily in 264 BC, the second when Hannibal invaded Italy in 218, and the last, when Rome wiped Carthage off the map in 146.", "visual": {"type": "timeline", "events": [{"year": "264 BC", "label": "War over Sicily", "cue": "Sicily"}, {"year": "218 BC", "label": "Hannibal invades", "icon": "🐘", "cue": "Hannibal"}, {"year": "146 BC", "label": "Carthage destroyed", "icon": "🔥", "cue": "wiped"}]}},
  {"id": "c2s6", "narration": "But before that ending, Rome came closer to total defeat than at any time in its history.", "visual": {"type": "characters", "backdrop": "battlefield", "crowd": {"count": 16, "accessory": "helmet", "prop": "spear"}, "figures": [{"name": "Senator", "accessory": "laurel", "pose": "shrug", "mood": "sad", "cue": "defeat"}]}, "pause": 1.2}
]}
```
