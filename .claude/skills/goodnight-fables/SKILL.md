---
name: goodnight-fables
description: The studio method for making high-quality animated story videos with a team of specialist agents. The coordinator splits the work into story/script, voice direction, character animation, scenery, staging, and render/mix. Each specialist works in its own worktree and branch to a written quality bar, and every hand-off passes a review gate before it is merged or shown to the owner. Use this skill whenever the user wants to make, upgrade or fix an animated story, fable, bedtime video, cartoon, character rig, scenery set or staged scene, or mentions The Goodnight Fables, Peter's narration, the specialist team, a "specialist", or wants a video "to the new standard", even if they don't name the skill.
---

# The specialist-team studio method

We make animated story films the way a small studio does. **You are the director and coordinator.** Each craft is
handed to a **specialist agent** with a precise brief and a quality bar, you **review every hand-off with your own eyes**,
send concrete notes back to the same specialist, and only then merge and show the owner. The owner does the final check.

This replaced an earlier "one agent does everything" approach. The owner's verdict: the team approach "definitely
works better, although it is much slower… worth it." The point of the method is quality in **both the story and the
animation**: a richly written, expressively voiced story, *and* characters that move like they have weight, faces
that hold together from every angle, and scenery with depth and life.

The first production using it is *The Goodnight Fables*, a YouTube bedtime series of Aesop fables. Its rules,
voices and status are in `references/series.md`.

## The team

| # | Specialist | Owns | Hands back |
|---|---|---|---|
| 1 | **Script & voice director** | The enriched script, casting, audio-tag direction, TTS generation, timing | `script.json`, `voices.json`, `voice.wav`, `timeline.json` (line times and lip-sync envelopes), a listening file |
| 2 | **Character / rigging** (one per new character) | A reusable rig: anatomy, face, expressions, mouth, gaits, follow-through | A rig module, a test page, comparison, face and action sheets, a short motion test |
| 3 | **Scenery** | Every set and mood: depth, light, ambient life, actor spots, props in the right layer | `scene.js`, a test page with stand-ins, 6–8 previews |
| 4 | **Staging / animation** | Turning narration into acting and cinematography, frame-timed to the voice | `story.js`, a 16-frame contact sheet, one motion test of the hardest section |
| 5 | **Render & mix** (you; it's free) | The final render, music and violin, small version, subtitles, review | The film, small version, `.srt` |
| — | **Extras** (as needed) | Short, thumbnail, channel art | See `references/publishing.md` |

The order matters, because each stage feeds the next:
- the **voice timeline drives the staging**: every action is keyed to a line or word time;
- **rigs and sets must exist before staging**.

A character specialist can run while the voice is being generated, but by default run **one specialist at a time**.
The owner pays for tokens and ElevenLabs credits, and asked for this. Rendering on the container is free.

## How to brief a specialist

Specialists start with zero context. The brief is their whole world, so write it the way you'd brief a skilled
colleague. Copy and adapt the templates in `references/specialist-briefs.md`. Every brief has:

1. **Role and series:** the look, the audience, and "gentle, never scary".
2. **Economy:** "be economical: read only what you need, stills before videos, generate each voice line once".
3. **Git hygiene:**
   - run with `isolation: worktree`;
   - first `git merge --no-edit <work branch>`;
   - commit on a named feature branch;
   - do not push.
4. **What to study:** the reference implementations, meaning the newest and best existing work, so the standard
   ratchets up rather than resetting. Name the files.
5. **What the story needs:** every action, expression and set, taken from the script.
6. **The quality bar** for that craft (see `references/quality-bar.md`), including the specific failures seen before.
7. **Self-check:** "look at every preview yourself and fix X, Y, Z before reporting".
8. **Deliverables and report format:** the commit, the paths, how to render, and *honest weaknesses*.

## Review gates (the heart of the method)

At each hand-off, before merging:

1. **Look at the work.** Build a contact sheet (PIL or ffmpeg `tile`) and read it. Don't trust the report: a
   specialist's confident summary is not evidence. For motion, pull frames from the test clip.
2. **Judge it against the quality bar**, and against what the owner would notice first. Typical catches: a face
   that falls apart in 3/4 view, back legs bending forward, a body like a loaf, a fur bib far too big, flat plank
   trees, a net that reads as a rigid dome, a character too small to read, a caption covering a face.
3. **Send focused notes back to the same specialist** (SendMessage keeps its context, so it's cheaper than starting a
   new one). Notes are concrete and visual: what's wrong, what it should look like, which previews to re-export.
   Narrow the re-render ("render only `?only=forest`").
4. **Merge only when it passes.** Merge the feature branch (check the expected files actually arrived; a worktree
   branch name can differ from the branch the specialist committed to), push, and copy any gitignored build
   artefacts such as `timeline.json` into the main build folder.
5. **Show the owner at milestones:** new character sheets, scenery sheets, the narration (.m4a), the staging sheet and
   motion test, then the film. Say plainly what you checked (stills or motion) and what's still imperfect. Let the owner
   redirect early, because a fix at the sheet stage is cheap and a fix after the final render is not.

When the owner gives feedback, route it to the right specialist, and generalise it into the quality bar and the
house guide (`fables/VOICE-DIRECTION.md` for voice) so the next fable benefits.

## Quality: what "good" means here

Read `references/quality-bar.md` before reviewing anything. In short:

- **Story:** concrete sensory detail, characters with wants and funny little beats, a clear turn, a gentle lesson said
  kindly, and a cosy wind-down to sleep. Rich writing is what makes the voices sound good, so enrich the script
  instead of slowing the read.
- **Voice:** expressive through tags, pitch movement and character, at a lively storytelling tempo. "Expressiveness
  is not just in how much pause you have between sentences."
- **Characters:**
  - one coherent 3D form, with all face features on one sphere;
  - anatomically right joints;
  - button eyes and a one-piece lip-synced mouth;
  - expressions that read at phone size;
  - springs and follow-through on tails, ears and manes;
  - feet that never slide, because walks are driven by distance.
- **Scenery:** depth (planes, atmospheric fade, parallax), light and mood, ambient life (breeze, fireflies, mist,
  stars), and spots and props that fit the actors.
- **Staging:**
  - every narrated beat is acted on screen, in time with the words;
  - no long static holds;
  - readable framing above the captions;
  - motivated cuts and dissolves;
  - 30 fps with motion blur.

## Running a production

1. **Script & voice.** Send the owner the narration to listen to.
2. **Characters**: first a design gate (2–3 options as stills that the owner picks from), then one specialist per new rig builds it, then review.
3. **Scenery**, then review.
4. **Staging**, then review the sheet and the motion test.
5. **Render & mix**, then watch it (contact sheet every ~9 s, loudness check) and deliver.
6. **Extras:** the Short and thumbnail (`references/publishing.md`).

Commands, file layout and series specifics are in `references/series.md`. Publishing and monetisation are in
`references/publishing.md`.

## References

- `references/quality-bar.md`: detailed standards and review checklists per craft, with the failures caught so far.
- `references/specialist-briefs.md`: brief templates for each specialist.
- `references/series.md`: The Goodnight Fables specifics: house rules, voices, tools and commands, status.
- `references/publishing.md`: the 8½-minute tail, Shorts, thumbnails, channel art, descriptions, the upload checklist.
