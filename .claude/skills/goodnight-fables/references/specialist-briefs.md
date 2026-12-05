# Specialist briefs

Adapt these to each fable. Every brief carries four things:
- the "be economical" line;
- the merge-first and branch instructions;
- what to read;
- what to deliver and how to self-check.

Its report should be brief: the commit, the paths, and honest weaknesses.

Common header (put it at the top of every brief):

> You are the <role> specialist for "The Goodnight Fables", a gentle YouTube bedtime series of Aesop fables in a cosy
> watercolour pen-and-wash storybook style. Be economical with tokens (and ElevenLabs credits): read only what you
> need, and render stills, not videos, until the work is right.
> FIRST: in your worktree run `git merge --no-edit claude/gracious-brown-d6cfpk`. Commit on a new branch `<topic>`. Do not push.

## 1. Script + voice

- Read `fables/VOICE-DIRECTION.md` (all of it), `fables/_narrator.json`, `tools/tts.py`, and the newest finished
  `script.json` and `voices.json` as the model.
- Enrich the script with concrete sensory detail, character moments, gentle humour and a cosy goodnight scene. The
  story should run about 300 s at a lively, expressive pace.
- The last line is exactly Peter's whispered "Goodnight, little one. Sweet dreams." Its `pause` brings the total to
  about 510 s, using pause = 510 − 6 − the whisper's end time.
- Voices:
  - Narrator: Peter.
  - Whisper: Peter whispering.
  - Characters: reuse an existing voice for a returning character; otherwise choose voices with a timbre clearly
    different from Peter's.
- Generate with `tools/tts.py`, then check durations, tempo, peaks, clipped words and the whisper.
- Report:
  - the runtime;
  - the voices and why;
  - the credits used;
  - which lines you'd still improve.

## 2. Character rig

- Study these:
  - `engine/characters/lion3.js` and `mouse3.js`, the reference rigs;
  - `rig3.js`;
  - a similar existing rig (`cat3` or `cow` for quadrupeds, `crow3` for birds, `folk3`, `milkmaid` or `farmwife` for people);
  - the old version of the character, so the audience still recognises it;
  - the test pages in `fables/_lion/` and `fables/_crow/`.
- List every pose and expression the script needs, including the sleep pose for the goodnight scene.
- Requirements:
  - a consistent 3/4 face made from points on one sphere;
  - button eyes;
  - a one-piece mouth driven by `mouth` 0..1;
  - expression parameters;
  - `turn` through a front view;
  - anatomical outline splines with correct joints (wrists on the front legs, the hock pointing back on the hind legs);
  - a STRIDE for distance-driven walks;
  - spring follow-through on tails, ears and manes.
- Deliver:
  - a test page `fables/_<x>/`;
  - previews `<x>3-vs-old.jpg`, `<x>3-faces.jpg` and `<x>3-actions.jpg` (with the co-star rig at scale);
  - a short `<x>3-actions.mp4`;
  - the API documented in the file header.

## 3. Scenery

- Write `fables/<name>/scene.js`: every set and mood (time of day) the script needs.
  - Sets are painted once at setup with `hlayer` at 2x.
  - Use multiplane parallax for travelling shots.
  - Add ambient life: breeze, fireflies, motes, mist and stars.
  - Export spots with positions and scales for the actors.
- Draw props that the actors pass through in the right layer order (behind or in front).
- Deliver a test page `fables/_<name>set/` with stand-in silhouettes, and 6–8 previews.
- Known pitfalls:
  - flat plank trunks and sticker-like leaf clumps (use bark ink, taper and depth fade);
  - over-strong mood glazes (mauve casts);
  - empty compositions.

## 4. Staging

- Use the newest finished film's `story.js` and `index.html` as the architecture.
- Inputs:
  - the rigs;
  - `scene.js`;
  - `build/<name>/timeline.json` (exact line times and lip-sync envelopes). Do not re-voice.
- Fill the story with acting that follows the narration line by line, with no long static holds.
- After the whisper, the end text fades after about 30 s and the sleep scene keeps living until the fade.
  (`drawEnd`: `span(...)*(1-span(t, min(END-12,last.end+28), min(END-7,last.end+34)))`)
- Check stills at the key beats of each scene for:
  - scale and grounding;
  - overlap with captions;
  - a visible mouse or small character;
  - props fitting the pose.
- Deliver:
  - a 16-frame `<name>stage-sheet.jpg`;
  - one 30 fps motion test of the trickiest section (render.js `--from/--to`);
  - no full render.

## 5. Channel art / special images

- Use `fables/_channel/index.html` (`?kind=poster|banner|profile`) and `tools/channel-art.sh` as the base. They compose
  any rigs over a set.
- Banner: 2560x1440 with the title and key characters inside the centre 1546x423.
- Profile: 800x800, kept inside the circle and readable at 98 px.
