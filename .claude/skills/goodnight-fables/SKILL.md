---
name: goodnight-fables
description: Make, upgrade and publish episodes of "The Goodnight Fables", a gentle YouTube bedtime series of Aesop fables in a cosy watercolour pen-and-wash storybook style. It covers enriching the script, voicing with ElevenLabs (Peter narrating), building rigged characters and painted scenery, staging and rendering the film, the 8½-minute music tail, the vertical Short, the thumbnail, channel art and the upload checklist. Use this skill whenever the user talks about the fable videos, the bedtime stories, the channel, a new fable or an upgrade of an old one, Peter's narration, a character such as the lion, mouse, fox, crow, cat, cow or milkmaid, a Short or reel, a thumbnail, or rendering or mixing a fable, even if they don't say "skill" or name the series.
---

# The Goodnight Fables

A YouTube channel (@TheGoodnightFables) of calm Aesop fables for little ones falling asleep. Every frame, voice
mix and lullaby is generated from code in the repo `fable-videos/` (GitHub `pamelafigueiredopf22-prog/korean`,
work branch `claude/gracious-brown-d6cfpk`). You coordinate a team of specialists and check their work; the owner
does the final review.

## The owner's standing wishes (why things are the way they are)

- **Quality over speed.** The specialist-team approach is slower but clearly better, and the owner said it is worth it.
- **Credits matter.** Run specialists **one at a time** with "be economical" in every brief (stills before
  videos, generate each voice line once, re-take only clear failures). Rendering on the container is free; ElevenLabs
  and agent tokens are not. If the owner says stop, stop.
- **Expressive, not slow.** "Expressiveness is not just in how much pause you have between sentences." Lively
  storytelling tempo, emotion carried by audio tags and a well-written script.
- **Rich scripts.** "If you want the lines to come out nice, you really gotta work on the script. Add some detail."
- **Length:** about 5 minutes of story (no padding), then a calm music-only tail so each film is about **8:30**
  (past YouTube's 8-minute mid-roll mark). Longer films also feed later compilations.
- **Show progress:** send stills or contact sheets at each milestone (new character, scenery, staging) and the
  narration as an .m4a before staging, so the owner can redirect early.

## House rules (every film)

- Watercolour pen-and-wash storybook look, soft and warm, gentle and **never scary**. Villains are funny or sleepy.
- Animals have **button eyes** and a **one-piece talking mouth** lip-synced from the voice envelope.
- Characters are framed **above the caption band**, and their feet are grounded.
- Captions are burned in, and an `.srt` file is delivered.
- 30 fps with motion blur (`--fps 30 --blur 5`), distance-driven walks (no sliding feet), and spring follow-through.
- Ending: a cosy sleep scene, the moral said softly, "time for you to close your eyes too", then Peter whispers
  **"Goodnight, little one. Sweet dreams."** Then "Sweet dreams / the end" appears and drifts away after about 30 s,
  the night scene plays on under the music, and the film fades to dark.
- Deliverables per fable:
  - `output/<the-title>.mp4` (1080p);
  - `-small.mp4` (720p);
  - `.srt`;
  - `-thumbnail.jpg`;
  - `shorts/<the-title>-short.mp4`.

## Voices

- **Narrator and whisper:** Peter (ElevenLabs `eleven_v3`, voice_id `4dZr8J4CBeokyRkTRpoN`). The config is in `fables/_narrator.json`.
- Character voices so far:

  | Character | Voice | voice_id | Fable |
  |---|---|---|---|
  | Lion | Bill | `pqHfZKP75CvOlQylNhV4` | |
  | Mouse | Jessica | `cgSgspJ2msm6clMCkdW9` | |
  | Fox | Callum | `N2lVS1w4EtoT3dr4eOWO` | |
  | Crow | Laura | `FGY2WhTYpPnrIDTdsKH5` | |
  | Molly | Molly D | | Milkmaid |
  | Mother | Mother A | | Milkmaid |

  Reuse a voice when the same character returns.
- The house voice guide is `fables/VOICE-DIRECTION.md`: tempo targets, audio-tag tables, pause rules, pass checks,
  lessons learnt and the long-tail rule. Every voice specialist must read and follow it.
- The audio tags in the `speech` field are in [square brackets]; `text` is the clean caption.
- `speed_scale` is applied after generation with a rubberband time-stretch, because v3 ignores speed.

## Pipeline (one fable)

Run these in order, one specialist at a time. The brief templates are in `references/specialist-briefs.md`; read it before
spawning anyone.

1. **Script + voice specialist.** Enrich `script.json` (5–7 scenes, the last `*_goodnight`; story about 300 s), choose
   voices, then run `python3 tools/tts.py fables/<name>` to produce `build/<name>/voice.wav` and `timeline.json`. Set the
   whisper line's `pause` so the total is about 510 s. Send the owner the story part as `.m4a`.
2. **Character specialist(s).** Build new rigs in `engine/characters/<x>3.js` on `rig3.js`; `lion3.js` and `mouse3.js` are
   the reference. Produce a test page `fables/_<x>/`, plus `-vs-old`, `-faces` and `-actions` previews. Reuse rigs that
   already exist: `crow3`, `cat3`, `mice3`, `cow`, `hens`, `milkmaid`, `farmwife`, `folk3`, `lion3`, `mouse3`.
3. **Scenery specialist.** Write `fables/<name>/scene.js` with every set and mood the script needs, using
   `hlayer`/multiplane parallax, ambient life and documented spots. Produce a test page `fables/_<name>set/` and
   previews.
4. **Staging specialist.** Rewrite `fables/<name>/story.js` in the architecture of the newest film (shots, cuts,
   dissolves, `drawAt` with `since`), timed to the exact line times in `timeline.json`. Deliver a 16-frame contact
   sheet and a short 30 fps motion test.
5. **Final render and mix** (you do this; it's free):
   ```
   node tools/render.js <name> --video --fps 30 --blur 5 --workers 4     # about 1 min of wall time per 5–6 s of film
   python3 tools/violin.py <dur> <goodnight_start> <goodnight_start+85> build/<name>/violin.wav
   python3 tools/mix.py <name> --out output/<the-title>.mp4               # music + violin, ducked, -18 LUFS
   ffmpeg -i output/<the-title>.mp4 -vf scale=1280:720 -c:v libx264 -crf 26 -c:a aac -b:a 128k output/<the-title>-small.mp4
   python3 tools/srt.py <name>
   ```
   `mix.py` only makes `music.wav` if it's missing, so delete a stale one whenever the duration changes.
6. **Review** the film: make a 6x6 contact sheet every ~9 s with ffmpeg (`fps=1/9,scale=384:216,tile=6x6`) and check
   loudness (`ebur128`, about −18 LUFS). Then send the small version, the srt and the thumbnail; send the full-quality
   file when asked (about 400–600 MB).
7. **Short and thumbnail:** see `references/publishing.md`.

## Your role as coordinator

- Brief specialists like peers. Each works in its own worktree (`isolation: worktree`), first merges
  `claude/gracious-brown-d6cfpk`, then commits on a named feature branch without pushing. You merge that branch (check that
  the expected files actually arrived) and push the work branch.
- **Look at every preview yourself before merging**, and route fixes back to the same specialist with concrete notes.
  Problems the owner has caught before:
  - "Picasso" faces: features not on one sphere;
  - back legs bending the wrong way;
  - loaf-shaped bodies;
  - oversized fur bibs;
  - flat, stage-set scenery;
  - a net that looked like a rigid dome.
- Be honest in reports: say what you checked (stills or motion) and list the remaining weaknesses.
- `build/` and `output/` are gitignored. Copy any `timeline.json` a specialist made into the main `build/<name>/`.
- Commit messages end with the session's attribution lines.

## Series status

**Upgraded (new standard):** The Lion and the Mouse (8:31, published, with a Short).

**Order of the remaining upgrades:**
1. Fox & Crow (in progress)
2. Tortoise & Hare
3. Ant & Grasshopper
4. Town & Country Mouse
5. North Wind & Sun
6. Dove & Ant

After those, re-narrate Crow & Pitcher, Belling the Cat and Milkmaid with Peter and give them the 8½-minute tail.
Update this list as fables are finished.

## References

- `references/specialist-briefs.md`: ready-to-adapt briefs for the voice, character, scenery, staging and channel-art specialists.
- `references/publishing.md`: the 8½-minute tail, Shorts, thumbnails, channel art, descriptions, the upload checklist and monetisation facts.
