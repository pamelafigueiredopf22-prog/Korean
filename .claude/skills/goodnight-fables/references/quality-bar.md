# The quality bar, by craft

Use these lists twice: put the relevant section into each specialist's brief, then review that specialist's
hand-off against the same list. Each "caught before" item is a real failure the owner or the coordinator spotted.
Check for it explicitly.

## 1. Story / script

- **Detail over length.** Concrete, sensory, storybook images: where the cheese came from, the smell of the morning,
  the mane "as warm as the setting sun". Rich lines give the voice actor something to play.
- **Character beats:**
  - each character wants something and has a funny or touching moment of their own;
  - dialogue sounds like the character (the vain crow, the silky fox);
  - a running joke or a slip lands (the fox's "What a delicious smell… I mean, what a delightful morning!").
- **Shape:** a hook in the first 30 s, the problem, the turn, a kind resolution, the moral said gently (nobody is
  humiliated), then a cosy wind-down where everyone goes to sleep and the child is invited to close their eyes too.
- **Gentle, never scary.** Danger is worried, not frightening; villains are funny or sleepy.
- **Length:** about 5 minutes of story at a lively pace, with no padding. Do not stretch it with pauses.
- **Stage-able:** 5–7 scenes with clear sets, and actions a stager can show. Write visual verbs: "scampered", "tucked
  her head under her wing".
- **Caught before:** flat, generic lines that made even good voices sound dull; stories padded with long pauses.

## 2. Voice

- Follow `fables/VOICE-DIRECTION.md`: tempo targets (narration about 2.4–3.2 words per second), the tag tables, the pause
  rules and the pass checks (pitch range per line, peaks, clipped starts and ends, a whisper that really whispers).
- **Casting:**
  - the narrator stays the same across the series (Peter);
  - returning characters keep their voice;
  - new voices are clearly distinct from the narrator and suit the character.
- **Expressiveness:** audio tags per phrase, not one per line; emotion shifts inside a line; laughs, gasps and sighs
  where the script earns them.
- **Economy:** generate once, then re-take only the lines that fail a check. Report the credits used.
- **Caught before:** voices far too slow ("expressiveness is not just in how much pause you have"); a flat delivery
  on a big moment ("Oh no! My cheese!"); a whisper that was partly voiced.

## 3. Character rig / animation

- **One coherent form.** All face features are points on one sphere, so the 3/4 view, the turn and the front view
  stay consistent.
- **Anatomy:**
  - drawn as outline splines, not stacked ellipses;
  - correct joints: wrists on the front legs, the hock pointing back on the hind legs;
  - believable volumes, with a chest, belly and haunch, not a loaf.
- **House face:** button eyes that blink, and a one-piece mouth driven by lip-sync (0..1), with no sharp teeth.
  Expressions such as smile, surprise, worry, sleepy and smug must read at phone size.
- **Motion:**
  - walks are driven by distance (`walk = distance / STRIDE`) so feet never slide;
  - springs and follow-through on tails, ears, manes and clothes, using `drawAt(..., {since})`;
  - weight shifts, anticipation and settle;
  - breathing when idle.
- **Recognisable:** keep the established look of a returning character, and deliver an old-vs-new comparison sheet.
- **Cute first, anatomy second.** This is a toddler bedtime show. Proportions are storybook or plush-toy: a big
  round head (about 40% of sitting height), a short muzzle, simple button eyes with almost no brows, rosy cheeks, a
  small smile, a chubby body, short legs. Correct joints matter, but realism must never win over sweetness, because
  realistic proportions plus button eyes read as uncanny. A new character must look like it belongs in the same book
  as lion3 and mouse3.
- **Series eyes.** Match the existing family (fox3, mouse3): small solid dark button eyes, set wide on the head
  sphere, one small highlight. No big glossy cartoon eyes with iris rings and double highlights, no lash/lid lines that
  read as sad. (Not every creature needs buttons, e.g. lion3's golden eyes, but new eyes must look like the same book.)
  Always render a comparison strip of the new heads beside fox3/lion3/mouse3 at 2x.
- **Equal eyes.** Both button eyes are the same size and shape in every view; do not shrink the far eye for 3/4
  perspective (the owner: "two different sizes… not cute at all"). Move it toward the profile edge instead.
- **Soft, continuous forms.** One flowing silhouette (head into neck into back, haunch merged into body, ears growing
  out of the skull), soft rounded ear tips, no hard seams between body pieces.
- **Insects and other creepy-prone animals.** Short, chunky legs and rounder, chubbier proportions. Long, thin,
  spindly legs read as creepy (the owner picked the short-legged grasshopper over lankier ones for that reason). No
  mandibles, spiky legs or bulging compound eyes; simplify to two arms and two or four short legs.
- **Check props-and-perch poses in the real set.** Sitting on a stalk, riding a sledge, lying in a flower: the rig
  sheet's crude stand-ins hid bad contact (the grasshopper hovered beside his stalk with legs dangling in the air; he
  stood on a tiny sledge leaf). Render these poses in the actual scenery before showing the owner, and make limbs
  touch what they sit on. Legs grow from the hip as one soft limb, tucked close; never a thigh bolted on sideways.
- **Sleep poses for upright storybook characters.** Insects and other upright characters sleep like little people
  (on the back or snuggled on the side, head on a pillow or arm, hands under the cheek, knees bent), never tummy-down
  on all fours "like a cow" (owner's words).
- **Upright storybook bodies for insects.** For the grasshopper the owner chose a chubby upright pear body with short
  sturdy legs over lankier and more realistic builds.
- **Heads are one homogeneous form.** In side view a snout or muzzle must flow out of the head as one continuous
  silhouette with continuous shading, never a cone or ball stacked on a sphere with a seam or tone step between them
  (owner, on the mice: "two shapes stacked on each other… make it look more homogeneous"). Check side, 3/4 and front.
- **Furry animals look fluffy, with a real neck.** Cats and similar get a soft broken fur outline, tufted cheeks, a
  chest ruff and a clear neck/shoulder line; never a smooth tube body or a hanging "fat under the chin" bag (owner, on
  the first Marmalade: "it looks like it has fat under instead of a neck… it doesn't look fluffy").
- **A yawn must read as a yawn:** head tipped up and back, eyes squeezed into creases, a tall vertical oval mouth, the
  tongue curled up, ears eased back, ideally the front-leg stretch. A round "O" on a level head reads as shouting.
- **Parts never go see-through.** Ears, tails and props stay fully opaque in every phase; no crossfades or alpha on
  moving parts (owner: the puppy's ears "become kind of transparent when they move").
  Paired parts never vanish either: both ears always show, the far one peeking behind the near one with a minimum
  width, never hidden when edge-on (owner: "one of its ears disappears").
  Every rig part gets an opaque base fill under its watercolour washes, so nothing shows through where parts overlap.
  Reviewers check overlaps in full-resolution crops of motion frames, not downscaled tiles.
- **Design gate.** For a new character, get 2–3 design options as stills, approved by the owner, *before* building
  the full rig.
- **Caught before:**
  - the first fox3: a long tube body, thin legs, a long pointed snout, a small head, glassy eyes with brows and long
    mouth lines. The owner said "awful… creepy as hell". The engineering was fine; the design was wrong, and it
    should have been caught at a design gate;
  - "Picasso" faces, with features drifting apart in 3/4 view;
  - back legs bending the wrong way;
  - a cow like a loaf;
  - a cat with a chin bib far too big;
  - a lion head like a ball in sunflower petals (the owner accepted it, but watch for it).

## 4. Scenery

- **Depth:** several planes, atmospheric fade (far things paler and bluer), and parallax for travelling shots.
- **Painterly but structured:**
  - trunks with bark ink, taper, lean and width variation;
  - foliage clumps attached to real branches;
  - ground with undergrowth.
- **Light and mood:** each time of day has its own glaze. Watch for over-strong casts (mauve trunks, purple shadows).
- **Ambient life:** breeze in the grass, fireflies, motes, mist, twinkling stars, drifting leaves.
- **Built for actors:** documented spots (position and scale) that are checked against the real rigs, props drawn in
  the right layer (behind or in front of actors), and room for captions at the bottom.
- **Caught before:**
  - flat mauve "plank" trees;
  - sticker-like leaf clumps on a straight bar;
  - a rope net that looked like a rigid geodesic dome (it must drape and follow the body);
  - empty compositions.

## 5. Staging / cinematography

- **Every beat acted:** each narrated action happens on screen on its words, measured from the voice envelopes, not
  guessed.
- **No dead air:** small acting beats and ambient life keep going during holds.
- **Framing:** faces and key actions above the caption band, feet on the ground, small characters (mice, insects)
  visible and readable, and no caption over a face.
- **Editing:** shots as camera paths, motivated cuts, dissolves between scenes, and a gentle camera.
- **Technical:** 30 fps with `--blur 5`; check fast legs for flicker.
- **Ending:** whisper → "Sweet dreams / the end" → the text drifts away after about 30 s → the sleeping scene lives on
  under the music → fade to dark at about 8:30.
- **Caught before:**
  - a mouse lost in dark grass;
  - fireflies sitting on the lion like spots;
  - an over-tall cartoon leap;
  - weak net snaps that were hard to see.

## 6. Final film review (coordinator)

- Make a contact sheet every ~9 s across the whole film, and check every scene reads.
- Integrated loudness should be about −18 LUFS, with music ducking under the voices.
- Check the runtime, subtitles and thumbnail.
- Tell the owner exactly what you checked, and what's still imperfect.

- **Characters face the way they travel** (owner, North Wind design gate: "the characters look a bit backwards"). Rigs
  are drawn facing left but must mirror cleanly (`face: -1`), keeping stripes, spots, feathers and lopsided ears
  consistent. A journey normally reads left to right. Heads lead the direction of travel.
- **Legs must read as legs to a child** (same note: "legs bend wrong"). People's knees bend forward. A dog's hind
  leg shows the knee forward at the belly line, then a short shin to a small hock; never a long back-pointing hock
  that reads as a backwards knee. Front legs are straight columns, with a wrist bend only when the paw lifts.
