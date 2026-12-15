# The Goodnight Fables: series specifics

YouTube channel **The Goodnight Fables** (@TheGoodnightFables). These are calm Aesop fables for little ones falling
asleep. The code lives in `fable-videos/`, in the repo `pamelafigueiredopf22-prog/korean`, on work branch `claude/gracious-brown-d6cfpk`.

## House rules (every film)

- A cosy watercolour pen-and-wash storybook look; gentle and never scary.
- Button eyes and a one-piece lip-synced mouth on the animals.
- Characters framed above the captions.
- Captions burned in, plus an `.srt`.
- Peter whispers "Goodnight, little one. Sweet dreams." Then "Sweet dreams / the end" appears and drifts away, the
  night plays on under the music, and the film fades to dark.
- About 5 minutes of story plus a music tail, for about **8:30** in total (past the 8-minute mid-roll mark; good for compilations).
- **Deliverables:**
  - `output/<the-title>.mp4`, the full film at 1080p;
  - `-small.mp4`, at 720p;
  - `.srt`;
  - `-thumbnail.jpg`;
  - `output/shorts/<the-title>-short.mp4`.

## The owner's standing wishes

- Quality over speed, using the specialist team.
- Specialists one at a time, each economical, to save credits. Stop when asked.
- Lively, expressive voices, not slow ones.
- Rich, detailed scripts.
- Previews at every milestone.

## Voices (ElevenLabs `eleven_v3`)

| Role | Voice | voice_id |
|---|---|---|
| Narrator and whisper | Peter | `4dZr8J4CBeokyRkTRpoN` (config in `fables/_narrator.json`) |
| Lion | Bill | `pqHfZKP75CvOlQylNhV4` |
| Mouse | Jessica | `cgSgspJ2msm6clMCkdW9` |
| Fox | Callum | `N2lVS1w4EtoT3dr4eOWO` |
| Crow | Laura | `FGY2WhTYpPnrIDTdsKH5` |
| Molly (Milkmaid) | Molly D | see `fables/milkmaid/voices.json` |
| Mother (Milkmaid) | Mother A | see `fables/milkmaid/voices.json` |

Audio tags go in `speech`; clean captions go in `text`. `speed_scale` is applied after generation with a rubberband
time-stretch, because v3 ignores speed. The API key is proxy-injected.

## Files and tools

```
fables/<name>/script.json, voices.json   story lines and casting
fables/<name>/scene.js, story.js         sets, staging
fables/<name>/short.json                 Short segments
engine/watercolor.js, stage.js           painting engine, stage (captions, frame, fades)
engine/characters/*3.js, rig3.js         rigs (lion3, mouse3, crow3, cat3, mice3, folk3, cow, hens, milkmaid, farmwife, fox3…)
fables/_<x>/, fables/_<name>set/         test pages for rigs and sets

python3 tools/tts.py fables/<name>                         -> build/<name>/voice.wav + timeline.json
node tools/render.js <name> --stills a,b [--nocaptions]    -> build/<name>/stills/
node tools/render.js <name> --video --fps 30 --blur 5 --workers 4 [--from s --to s --out f] [--nocaptions]
python3 tools/violin.py <dur> <start> <end> build/<name>/violin.wav
python3 tools/mix.py <name> --out output/<the-title>.mp4   (makes music.wav if it's missing; delete a stale one)
python3 tools/srt.py <name>
python3 tools/short.py <name> [--compose]
PAGE=<page.html> node tools/render.js <dir> --stills ...   (test pages)
```

`build/` and `output/` are gitignored, and cloud containers can be replaced at any time, so **commit the voice track
and timeline as soon as they're made**: `fables/<name>/audio/voice.flac` + `timeline.json` (restore with
`ffmpeg -i fables/<name>/audio/voice.flac build/<name>/voice.wav` and copy the timeline). ElevenLabs takes cost credits; renders are free. A full 8½-minute render takes about 1.5 hours of wall time with 4 workers.

## Status

**Done to the new standard:** The Lion and the Mouse (8:31 version, Short, thumbnail); The Fox and the Crow (8:30, Short, thumbnail); The Tortoise and the Hare (8:30, Short, thumbnail; new rigs hare3/tortoise3); The Ant and the Grasshopper (8:30, Short, thumbnail; new rigs ant3/hopper3, sets MEADOW/ROOTS/HOME); The Town Mouse and the Country Mouse (8:30, Short, thumbnail; new rigs cousins3/puppy3/marmalade3, sets COUNTRY/BURROW/JOURNEY/TOWN/DINING/TABLE/HOLE); The North Wind and the Sun (8:30, Short, thumbnail; new rigs wind3/sun3/badger3/biscuit3, sets SKY/ROAD/HOME/COTTAGE; old draft kept as `north-wind-and-sun/legacy.js` for the fables that import it); The Dove and the Ant (8:30, Short, thumbnail; new rig dove3, the PIP look on ant3, net and sneak actions on fox3, sets stream/edge/meadow/home/nest; old draft kept as `dove-and-ant/legacy.js`); The Crow and the Pitcher (re-narrated with Peter, re-staged, 8:30, Short, thumbnail; new DRY set, heron, sparrows, reflection and cutaway); Belling the Cat (re-narrated with Peter, re-staged, 8:30, Short, thumbnail; Lily as the cat; thimble/walnut seats, rocking reel; new cat3 glint/sleepTalk and mice3 perch states).

**In progress:** Crow & Pitcher, Belling the Cat and Milkmaid are re-narrated with Peter to the new standard (rich scripts, 510 s tracks, committed in `fables/<name>/audio/`; owner approved). Each now needs re-staging to its new timeline (old `story.js` keyed to the short scripts), then render, music tail, Short and thumbnail. Crow & Pitcher and Belling the Cat done; Milkmaid re-staging in progress.

Update this section as work completes.

Render note: a full 8:30 film takes about 2.5 h with 4 workers, longer than one background job may run (30 min default, 2 h max). Run it with the 2 h timeout and, if it is stopped, keep the finished `seg*.mp4` parts (each is a clean time range), re-render only the missing range with `--from/--to --out`, and concat. Town & Country Mouse rendered 0–128 s in 18 min, so render speed varies a lot by scene; three parts (0–128, 128–320, 320–510) run back to back finished in about 1¼ h. Candlelit or busy films (Belling the Cat) are slower: render them in quarters (about 127.5 s each) so each job fits the 2 h limit. Simplest otherwise: plan it as two halves from the start (`--from 0 --to 255` and `--from 255 --to <end>`, each about 1¼ h), then concat with the ffmpeg concat demuxer.
