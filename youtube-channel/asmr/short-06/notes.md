# short-06 · Frosted glass ornaments under a felt mallet (Slow Press, slate P06)

18.717 s, 60 fps, 1123 frames, 1080x1920. Exact hard loop: the row of brass cups is endless and periodic (cup 5 is
cup 1 again, one period later). At the end the camera glides back down into the tracking shot on cup 5 while the
felt mallet settles onto a fresh sage ornament and the spiderweb spreads, so the frame after the last one is frame 1.
The soundtrack is circular too (padded and folded; no room tone, the seam sits in the felt press), so the seam is inaudible.

## Title options (under 60 characters; rotate the structures)
- (a) `Frosted glass ornaments meet a felt mallet (crunch ASMR)` (56)
- (b) `What happens when you slowly press 4 glass ornaments?` (53)
- (c) `4 frosted ornaments, one felt mallet | oddly satisfying` (54)

Suggested upload: (b). The question drives comments, and it has no "ASMR" in it, which keeps the channel at about
half of titles with ASMR. Seasonal: publish by 21-22 Dec, at least 4 days after short-04 (the other glass-palette Slow Press).

## Description
```
Four frosted glass ornaments, one slow felt mallet, and a hidden glitter core in each. Headphones on.
Fully computer-generated 3D animation, made procedurally. The sound is real recorded foley (glass, ice, crunch and cloth recordings from Freesound), placed frame by frame. No real objects were harmed.
Which material next? Comment below.

Sound effects (CC BY 3.0, https://creativecommons.org/licenses/by/3.0/) from Freesound.org via FSD50K, edited:
"Store_Crinkling Bag3.mp3" by CGEffex - freesound.org/s/89580/
"wine bottle break 1.wav" by Tomlija - freesound.org/s/98054/
"beer_glass_to_beer_glass_dry_hits.wav" by sarana - freesound.org/s/110459/
"Walnut4.aif" by jcbatz - freesound.org/s/114245/
"sfx-creaks-1.wav" by davilca - freesound.org/s/158199/
"Dropping glass shard 5" by jorickhoofd - freesound.org/s/179263/
"two thumps.aif" by gpenn76 - freesound.org/s/235689/
"Putting coat on and off with zippers.wav" by ryanconway - freesound.org/s/260743/
Other sounds CC0.
```

## Hashtags (5)
`#satisfying #asmr #pressing #crushing #christmasornaments`

## Pinned comment
`The mirror one held on for two whole seconds. Which core was best: gold, silver, seafoam, or the mirror's gold and seafoam?`

## Payoff
Beat 4, the mirror ornament (the only glossy one). The camera cuts to a low macro, and the felt ball settles on it and holds for about 2 s.
Sparse soft real creaks (HP 150 Hz) and a growing stream of real ice-crackle ticks play while the crack web spreads across the mirror and the reflections of the studio softboxes split
along it. The ticks, creaks and felt rub then stop for about 0.3 s of digital silence (the breath). The cracks flash, and at **11.77 s (63% of the runtime)**
the shell opens like a flower in 0.35x slow motion (11.08 to 12.65 s). Curved mirror shards catch the brass cup's gold, and the
gold and seafoam glitter core slumps out. It is the loudest, richest moment of the mix (a glued stack of about 30 real layers, the brightest ice crackle of the short, a half-speed glass break for the slow motion, and a soft synthesized sub-bass weight).
About 1.6 s of the settled, glittering crater follow (one mirror shard tips over in it), then the crane back to the row.

## Beat sheet (real time)
| t (s) | beat | camera |
|---|---|---|
| 0.00 | frame 1: a warm-grey felt ball is already pressing the shoulder of the sage ornament (30° off the pole, contact seen in profile; the brass cap and wire loop face the camera at the upper left), the felt is flattened, and a wandering spiderweb (with fine crazing near the contact) is still spreading. Hairline ticks are audible | A: 3/4 side tracking, el 12°, fov 22 (about 75 mm), slow push-in while pressing |
| **1.45** | ornament 1 caves in: crack flash, the lower shell opens like petals in the cup, the upper shards drop inside and a **gold** glitter core slumps into a mound | A |
| 2.4-3.25 | the mallet lifts and tracks right; felt contact on the blush ornament | A |
| **4.45** | ornament 2 caves in: **silver** core | A |
| 6.20 / **7.20** | butter ornament: contact / caves in: **seafoam** core | A |
| 8.57 | cut to the low macro of the mirror ornament once the mallet has arrived above it (ornament 3's shards have all landed on camera) | B: el 8°, fov 19, 7% push-in, 5° orbit |
| 9.25-11.43 | the felt ball settles and holds; a soft creak plays while the crack web spreads over the mirror | B |
| 11.43-11.77 | breath: about 0.34 s of near-silence; the cracks flash | B (slow motion from 11.08) |
| **11.77** | **PAYOFF**: the mirror shell opens in 0.35x slow motion with the brightest crack, and the gold and seafoam core spills out | B, 3-frame micro-shake |
| 12.2-13.4 | the camera rises (el 27°) over the settled glittering crater, crater centred ('just right' hold); a mirror shard tips over with a tick (12.82) and the mallet lifts clear | B |
| 13.37-14.77 | crane back (rise first, then swing and pull back) to look down the row: all four craters recede up the frame as a column, the fresh ornaments of the next lap wait beyond (x ≤ 0.8). The floor falls off to charcoal away from the row | C: az -78, el 27, fov 28 |
| 14.77-15.62 | slow 4% drift on the wide; the mallet sinks back into view; shards tip in craters 1 (14.87) and 2 (15.39) with glitter slides and ticks | C |
| 15.62-17.67 | the camera flies along the row (swing first, come down last, look-at reaches the mallet early, so the ball never touches the frame edge) and settles into the tracking pose on cup 5 | C → A |
| 17.72 | felt contact on the fresh sage ornament (= ornament 1). The crazing starts | A |
| 18.717 | = frame 1 (exact loop) | A |

## Sound
**v2 (Dec 16): real recorded foley** (`sound.py`; the old fully synthesized score is kept as `sound_synth.py`). Owner feedback on v1: "sounds fake/synthetic, not crunchy/crisp
enough, doesn't match the action" and "not very quiet in the background". Every contact is a real recording from `asmr/foley/` (FSD50K / Freesound), its 5 ms
transient sample-locked to the event in `events.json`, varied per hit (file, pitch +-100-200 cents, gain +-2 dB, tilt), panned from the on-screen x (ITD + head shadow).
- **Felt contact:** dull cloth thump (soft_thud) + a little jacket-cloth fibre + a faint glass click, low-passed 2-3.5 kHz. **Felt lift:** a tiny cloth brush.
- **Felt under load:** real cloth-rub recordings, level-steadied, level = the felt squash rate from `mal` (q); silent when the felt is not compressing and during the breath.
- **Hairline crazing:** a Poisson stream (rate from plan.py's crack growth, capped at 7 per 100 ms) of 12-30 ms slices of real ice / thin-glass cracking, scaled by
  the crack energy `a`; about 1 in 4 also gets a tiny real glass click. **Mirror hold:** plus sparse real creaks (HP 150 Hz, LP 1.5 kHz), ending before the breath.
- **Collapse (x3):** a glued stack of a dry bottle hit + ice crackle + a small crisp crunch + the felt thud (LP 9-11 kHz), then three side-shard crackles.
- **Shards:** lower petals settling = dark short crackle; onto the glitter = muffled glass click + grains; onto the brass cup = glass click over a muted, low-passed
  metal knock; the brass cap = a small dull metal tap. Glitter specks = 8-18 ms real grains.
- **Glitter spill:** a real-grain stream (pepper mill, paprika, puffed rice, crinkle) whose density follows the spill: a dense "shhh", then a fading trickle.
- **Payoff:** see above; 100 ms RMS loudest at 11.82 s and about 4 dB louder (momentary) than any collapse. **Tail tips:** a short grain slide, a glass click, and the displaced glitter settling.
- **Quiet background:** no bed, no room tone, no hiss. An activity gate from the placed events fades to digital silence between events: every gap >= 150 ms
  measures below -55 dBFS (50 ms RMS, mastered; in fact digital silence). The 2 s crane/fly-along stretch is silent apart from the two shard tips.

## Why it is satisfying
It has a timely seasonal object, hidden coloured interiors and a one-by-one rhythm (beats about every 3 s). The suspense outlier is
the mirror ornament, which refuses to break, and its slow-motion bloom pays it off. The crazing spreads visibly along the exact lines where the shell
later splits, the shards fold open like petals, and the sound is close and delicate.

## Variation log entry
tool: felt-ball mallet on a brushed brass shaft · material: frosted glass ornament shells with glitter cores ·
accents: sage / blush / butter shells, gold / silver / seafoam cores, one mirror ornament · camera: 3/4 side tracking (el 12),
low macro (el 8) tilting down to the crater, a dolly back and up (el 20) gliding back into tracking · structure: 3 quick presses, then
a hold-and-bloom outlier at 63% · sound: real foley (ice-crackle crazing streams, felt cloth thumps, bottle/crunch collapse stacks, glass clicks on brass, glitter grains).

## Disclosure
Tick YouTube's "altered or synthetic content" box: frosted and mirrored glass ornaments are photoreal enough to pass as
real footage (critic's rule for ornaments).

## Changelog
**Sound v2 (Dec 16): re-scored with real recorded foley** (owner feedback). `sound_synth.py` = the old synth score; `sound.py` = foley score (see Sound).
qc: -15.1 LUFS, TP -1.6 dBTP, LRA 9.7, loudest at 11.82 s (payoff 11.77). All gaps >= 150 ms are digital silence; no clicks found by the 2 ms
second-derivative scan; contacts / collapses / payoff / cap landings / tips / lifts land within 5 ms of their events.

**Round 4 (final fix pass after QC r3: visual 5.5 / sound 7.5)**
- **Mallet jump at the breaks (blocker).** plan.py's post-break clamp now uses the core's real support distance along the tilted
  contact axis (`core_axial`, the same slump as `moundPos`), not `core_top / CA[1]`. The felt follows through 0.14 over 0.40 story-s
  and is monotone until the lift. Max |Δmal| in every break window is 0.0087 per frame (it was 0.06, and 0.107 at the payoff), with no upward step.
- **Soccer-ball net at the swap (blocker).**
  - The precursor cracks are now the real shard edges plus a small warp (0.03).
  - After the break the warp relaxes onto the exact edge over `uOpen` (0.12 story-s), so the same lines run through the swap.
  - The edge rim is at most 1 px, fades in with `uOpen` and is weighted by grazing angle.
  - The web stops above the cup (front 2.25), and far-side lines and halo are faint and patchy.
  - Per-piece tone fades in with `uOpen`.
- **Heaps (major).**
  - The lower shell stays in the cup and opens outward like petals (hinged at the lowest point, 0.3 story-s).
  - The side shards fly out more gently.
  - Rest poses are clamped inside the bowl, with at most 2 slumped rim pieces and the pile capped at +0.05.
  - Frosted shards get per-piece tone, fine frost grain and a soft thickness edge.
  - Mirror shards stay metalness 1 / roughness 0.05 and cross-fade into a dark studio env with crisp boxes (`uEnvMix` over 0.45 story-s, flatter silvering), so they read as mirror instead of grey card.
- **Felt reflection on the mirror (major).** It is now ray-traced against the same squashed ellipsoid as the mesh, with a feathered wool edge, felt
  texture and key/rim shading, so it meets the real contact. It fades off the shards with `uOpen`.
- **Neighbour cup blow-out.** In the close shots, bowls away from the contact get roughness ≥ 0.58 and about 60% less specular (faded out for the wide).
- **Sound.**
  - Tail tip ticks: brass f0 is capped at 1.5 kHz and the tick is low-passed at 3.2 kHz (24 dB/oct), so only the payoff is bright.
  - Felt press and tail glitter are +2 dB: LRA went from 12.0 to 9.4.
- **Perf (wide).**
  - Far craters draw 30% fewer pieces (the buried ones) and a 4x coarser mound, and far glitter thins smoothly with distance.
  - Cups fully off-screen in the wide are skipped.
  - The wide went from 360k to 291k triangles and from 23.4k to 13.6k points. The far double-sided pass is kept so flipped shards still show.
- **Unchanged.** Duration, cuts, camera, contact, break and creak times are the same, and the loop still matches. The crazing-tick Poisson stream
  reshuffled (seeded rng order).

### Independent audit pass (Dec 16)
- 4-12 kHz was ~4% of the energy (thin glass read dull). Hairline ticks and glass-land crackle are opened from LP 4.5-6 kHz to 8-10 kHz, the collapse layers from 7-8.5 kHz to 9-11 kHz, the payoff crackle_hi / smash_hi to 14 kHz, and the high shelf is -1.5 dB (was -3). No 3-6 kHz 1/3-octave bump; payoff margin 1.3 -> 1.7 dB (100 ms RMS). qc: -15.0 LUFS, TP -1.5, LRA 9.9, loudest 11.82 s.

### Payoff pass (Dec 16, sound v3)
- Felt under load now reads as soft felt, not hands: the hand-rub texture is replaced by a smooth, dark bed of two clean
  brush-on-canvas strokes (CC0, Pipe98x "Pincel en lienzo"), pitched down 5-7 semitones, low-passed at 1.3 kHz, joined
  with 120 ms crossfades, at a static level about 5 dB lower than before (no gain ride).
- The mirror payoff gets two more single dirt-crunch steps (0.2 / 0.35 s in) under the slow bottle break, so it is a
  dense, warm crunch with weight for ~0.6 s rather than one spike. Collapses, felt lifts, the brass cap, shard landings
  and the glitter spills sit 2-3 dB lower; the payoff spill tail is 0.1 s shorter and crazing ticks are capped at 33 ms
  (one crackle each), so no stray grain clicks in the quiet tails.
- Measured on audio.wav (-18 LUFS, TP -4.0, LRA 10.7): payoff +3.7 dB over anything else on 100 ms RMS and +2.8 LU on
  400 ms momentary loudness; master limiter gain reduction <= 1.7 dB anywhere (only on the payoff).
- master_v3.sh's alimiter delay is 95 samples (measured with an impulse); the score's compensation is now 95 (was 96).

**Sound v4 A / B (Dec 16): two alternative scores for the owner to choose by ear** (owner: "they're not that
satisfying ... make them satisfying to listen to, so people get invested in the sounds"). The v3 score is kept as
`sound_v3b.py`; `sound.py` = variant A. Both: grade-A clean foley only, no saturation / compression, gaps >= 150 ms are
digital silence, onsets sample-locked to events.json, 95-sample limiter compensation, tone.py strict limits met
(2-6 kHz <= 6 %, 6-12 kHz <= 3 %; the relaxed 9 % / 4 % allowance was not needed).
- Shared changes: the glass is no longer pitched down a fifth and low-passed into thuds (moderate 3.3 kHz dip, 9 kHz
  shelf, low-pass 9-11 kHz); crazing ticks thin progressively (sparse -> closer and louder as the craze spreads); every
  crack is staged (first fracture tick -> shell giving way -> felt thump -> petals opening -> separate glass taps in the
  brass cup -> cap clink -> silence); per-ornament variety (blush small and bright, butter bigger and deeper, mirror =
  payoff); a per-clip peak ceiling so no tick or tinkle peaks like a big hit; tail rings chosen / cut so no two
  partials beat (a beating ring reads as a buzz). Envelope periodicity at 30-500 Hz checked on every layer (<= 15.7 dB
  line-over-median; random crackle ~13, a buzz ~29).
- A "delicate and crystalline": light-bulb pop cascade, single ice-crack ticks, clear glass taps, a short crystal ring
  as the mirror opens. audio_A.wav: -18.0 LUFS, TP -3.7, LRA 13.5; tone <500 Hz 76.0 %, 2-6 kHz 4.1 %, 6-12 kHz 1.1 %;
  payoff +3.3 dB over anything else (100 ms RMS), limiter <= 1.6 dB, only on the payoff.
- B "rich and crunchy": thin ice / meringue: a dense hammer-on-bottle crunch + a biscuit bite + the bulb pop + a deep
  felt thump per ornament, crunchy petals, warmer spoon-on-cup taps, fuller glitter pour; payoff = two long crunches
  back to back. audio_B.wav: -18.0 LUFS, TP -3.8, LRA 13.8; tone <500 Hz 74.7 %, 2-6 kHz 5.7 %, 6-12 kHz 0.8 %;
  payoff +3.6 dB, limiter <= 1.7 dB on the payoff.

## Sound credits
Sound v4 (Dec 16): `sound_A.py` (= `sound.py`) and `sound_B.py` use only the cleaned, graded library `asmr/foley_clean/`
(grade A; exact files in `build/foley_log_A.json` / `build/foley_log_B.json` -> `used`). All other clips are CC0.
Edited: trimmed, re-pitched (resampled), EQ, level, fades. No synthesis.
- Both A and B:
  - "Light Bulb Pop.mp3" by CGEffex, https://freesound.org/s/92642/, CC BY 3.0 (pop_small_12)
  - "crystal_glass.wav" by reinsamba, https://freesound.org/s/35631/, CC BY 3.0 (tinkle_04)
  - "metal clink" by daenerys, https://freesound.org/s/260721/, CC BY 3.0 (metal_knock_soft_19)
  - "Brush Writing SFX" by runirasmussen, https://freesound.org/s/178445/, CC BY 3.0 (fabric_brush_01)
  - "two thumps.aif" by gpenn76, https://freesound.org/s/235689/, CC BY 3.0 (soft_thud_13)
- B only:
  - "Person Eating Chips" by RuonVNiekerk, https://freesound.org/s/327916/, CC BY 3.0 (crunch_crisp_17)

Sound v3 (Dec 16, now `sound_v3b.py`; the v2 score is kept as `sound_v2.py`) uses only the cleaned, graded library
`asmr/foley_clean/` (grade A only; FSD50K / Freesound recordings, denoised, see `foley_clean/index.json` and
`foley/LICENSES.csv`; the exact files are listed in `build/foley_log.json` -> `used`). All other clips used are CC0.
Edited: trimmed, re-pitched (resampled), EQ, level, fades. No synthesis.
- "Footstep_Dirt.wav" by FallujahQc, https://freesound.org/s/403164/, CC BY 3.0 (crumble_powder_tex_01)
- "Brush Writing SFX" by runirasmussen, https://freesound.org/s/178445/, CC BY 3.0 (fabric_brush_01)
- "beer_glass_to_beer_glass_dry_hits.wav" by sarana, https://freesound.org/s/110459/, CC BY 3.0 (shatter_small_16)
- "two thumps.aif" by gpenn76, https://freesound.org/s/235689/, CC BY 3.0 (soft_thud_13)
