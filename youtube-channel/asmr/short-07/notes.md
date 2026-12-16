# short-07 · Pastel chalk ring under a satin-steel stamp (Slow Press, slate P05)

20.05 s, 60 fps, 1203 frames, 1080x1920. Exact hard loop. At the end the slate tray slides one station left and takes the
rosette with it. A fresh ring of eight sticks slides in, the camera comes back down to the low shot, and the stamp settles onto the new tops.
The coral and peach sticks start to craze, so the frame after the last one is frame 1 (SSIM of the last frame to the first is 0.997).
The soundtrack is circular too: it is rendered on a padded timeline, the head and tail are folded back in, and the room tone is periodic, so the seam is inaudible.

## Title options (under 60 characters; rotate the structures)
- (a) `Pastel chalk meets a steel stamp (crunch ASMR)` (46)
- (b) `What happens when you slowly press 8 sticks of chalk?` (53)
- (c) `8 pastel chalk sticks, one steel stamp | oddly satisfying` (57)

Suggested upload: (b). The question drives comments, and the title has no "ASMR" in it, which keeps the channel at about half of titles with ASMR.

## Description
```
Eight pastel chalk sticks, one slow steel stamp, and a rosette pressed into slate. Headphones on.
Fully computer-generated 3D animation (CG), made procedurally. No real objects were harmed.
The sound uses real recorded foley (dry snaps, crunches, crumbles, taps; Freesound, CC0 / CC BY 3.0, credits below).
Which material next? Comment below.
```
Paste the CC BY lines from "## Sound credits" (below) under the description.

## Hashtags (4)
`#oddlysatisfying #asmr #crushing #satisfyingcrush`

## Pinned comment
`Which petal of the rosette came out best: coral, butter, mint or lilac?`

## Payoff
The payoff is the press into powder and the rosette reveal (beats 4 and 5).
- **11.17 s (56% of the runtime).** The stamp stops just above the slate at 10.55 s. The groan and the crumble stop, so the room tone has
  about 0.4-0.6 s to itself. Then the stamp drives the last 12 mm in 0.35x slow motion (10.64-12.71 s) and eight coloured jets of powder squeeze
  out from under the rim and hug the slate. This is the loudest moment of the mix: a dark compacting crunch with a body at 190 and 330 Hz, followed by a wide, soft "fff".
- **13.3-15.2 s.** The stamp lifts and the camera rises over an eight-colour rosette. The petals carry the stamp's concentric machining
  rings, printed in powder. About 2 s of "just right" hold follow.

## Beat sheet (real time)
| t (s) | beat | camera |
|---|---|---|
| 0.00 | frame 1: the stamp already rests on the eight tops. Hairline cracks are crawling round the coral and peach sticks along the line where they will split. A soft press groan and crazing ticks play | A: low 8°, fov 21.5, ring base at 71-72% of frame height |
| 0.90, 1.58, 2.30, 3.06, 3.67, 4.38, 5.16, 5.76 | the sticks snap one at a time, clockwise from the front-left. Each splits along its own slanted cut into 2 or 3 parts (sticks 1, 2, 4 and 6 lose two pieces, the others one). The cracked stick stays on screen until the frame where the pieces are already apart. The upper pieces slide off the cut, tip outward, land on an edge and fall flat clear of the stamp's rim, behind or beside it (none in front of the payoff shot, none cut by its edges). Crumbs and a small dust puff come off each break | A |
| 6.0-10.55 | the stamp glides down and bites each stub in turn (6.8-7.6 s). It grinds the stubs into heaps of powder, with crumbs and puffs of the matching colour | A, tilts down with the stamp; cut to C at 9.8 s |
| 10.55-11.17 | the stamp pauses: the breath | C: low macro 12.5-13.5°, fov 14.2, slate contact at 65% |
| **11.17** | **PAYOFF**: the final press in 0.35x slow motion. Eight low fans of fine powder (motes 6 px or less) and the squeeze-out lip, 3-frame micro-shake | C |
| 11.7-13.3 | the dust is down on the slate by 11.97 s; a soft, decaying sift | C |
| 13.34-14.6 | the stamp lifts and reveals the pressed rosette | C → B |
| 13.5-15.2 | the camera rises to the high angle | → B: 62°, fov 22, 7° orbit |
| 15.2-17.2 | hold on the rosette: eight petals with machining rings, the fallen pieces around them like a frame, a few late crumb ticks | B |
| 16.09-17.94 | the tray slides one station left (soft start and stop, quick middle): the rosette leaves, a fresh ring arrives, and the slab joint passes through. The camera pulls back up to 30% mid-slide, so both stations share the frame. Soft stone glide, panned right to left | B |
| 17.6-19.15 | the camera comes back down to A while the stamp lowers. Steel touches the eight tops at 19.15 s | B → A |
| 20.05 | = frame 1 | A |

## Sound
- **Character:** dark, dry chalk.
- **Snaps:** a 1-2 ms transient, three soft inharmonic rod partials (about 1 kHz, -6 dB, 25-45 ms, ±8% pitch, low-passed at 2.5 kHz), a 210-320 Hz body and a short grit tail, low-passed at 9 kHz.
- **Crazing:** ticks at 600 Hz-4 kHz whose rate rises toward each snap.
- **Landings:** each piece gets two dull knocks (edge, then flat): partials at half gain, low-passed at 2.5 kHz, plus body and grit. Every crumb gets a tiny tick; the payoff's crumb rain is at -7 dB and low-passed at 2 kHz.
- **Crumble:** granular crumble under the stamp (low-passed at 5 kHz) with a soft low grind.
- **Press groan:** noise only, no sine. Stick-slip friction pulses (band-passed noise at 250-500 Hz, about 13 per second, 15 ms decay) over a groan bed of band-passed noise at 180-340 Hz whose centre wanders from 200 to 240 Hz, 12 dB under the pulses. It is high-passed at 120 Hz in creak() itself. Every creak (including the lift) is placed with put_creak, so the part under 150 Hz is centred. The lift creak sits 9 dB lower.
- **Stamp and tray:** a soft "thup" as the stamp releases, a steel-on-chalk contact cluster (noise body, no 260 Hz pitch), and the tray glide, whose envelope follows the tray's speed.
- **Settled hold:** a sparse sift (45 grains/s, 3 dB down) that decays to about 0.3 by mid-hold.
- **Room tone:** periodic studio air, brown noise (with a 160 Hz high-pass, so no rumble) at -58 dBFS plus a 3 kHz layer at -70 dBFS, identical at the start and the end.
- **Panning:** everything is placed binaurally from its on-screen position.

**QC (asmr/qc.py):**

| measure | value |
|---|---|
| integrated loudness | -15.5 LUFS |
| true peak | -2.8 dBTP |
| centroid | 1485 Hz |
| L/R correlation | 0.49 |
| mono loss | -1.3 dB |
| loudest moment | 11.22 s (the payoff) |
| edge levels | -42.3 / -42.0 dB |
| LRA | 9.4 LU |
| creak tonality (peak/median, 100-600 Hz, Welch) | 4.5 dB (0-0.6 s), 5.0 dB (18-20 s); was 26 and 18 |

## Why it is satisfying
- The breaks come one at a time, clockwise, about 0.7 s apart, and each crack is visible before it opens.
- The pastel powder is a soft counterpoint to the steel.
- A symmetrical eight-colour mandala with machined rings is the "just right" completion image.

## Variation log entry
- **Tool:** satin-steel round stamp with a brass collar.
- **Material:** pastel chalk sticks.
- **Accents:** an 8-colour pastel wheel, which the critic asked for (more than the usual 2 hues).
- **Camera:** low 8-10° 3/4 shot, a 12.5-13.5° macro of the rim, and a 62° high angle.
- **Structure:** 8 quick sequential snaps, a slow grind, a breath, a slow-motion press, a reveal, then a tray-slide reset.
- **Sound:** (v2, real foley) dry real snaps + crunch + crumble, real crack-tick crazing, real crushing textures that follow the stamp's stick-slip, chalk-on-slate taps, sandpaper glide, true silence between beats.

## Disclosure
Clearly stylized CG. The "altered or synthetic content" box is optional, but tick it if in doubt: the chalk is fairly photoreal.

## Round 2 changes
- Shot C reframed (el 7-8 deg, fov 14.5, look-at y 0.012): stamp bottom at 45-47% height. Front sector (camera az +-44 deg, within RST+0.25) is clear of pieces; pieces never overlap (capsule check, re-solved flights) and get a 5-9 deg rebound with its own tick.
- Stepped (stick-slip) descent: 11 bites with 100-250 ms holds; each bite is one grain burst in the sound, with a quiet low grind bed underneath.
- Payoff: squeeze-out ridge grows over the first ~10 frames of the press; 8 low jets weighted toward the visible side and the lens.
- Rosette: opaque, mask-cut (1 px edge, crumbly noise), 82% stick colour, machining rings as normal grooves, AO line inside the rim.
- Reset: tray spacing 2.0 (slide 16.1-17.9 s, both rings share the frame), camera crane 16.4-19.15 s eased, stamp returns from 3.4 at <= 2 units/s with a long ease-out.
- Breath 0.39 s with room tone; soft sift layer through the hold; creak load-following, sub-150 Hz centred.

## Round 3 changes
- **Shot C:** elevation 12.5-13.5°, distance 8.8, FOV 12.5, look-at y 0.10. The slate contact is at 61% of frame height and the collar at 28-35%. The rim spans x 0.10-0.91, so all 8 stubs are in frame.
- **Precursor on the stubs:** the stubs are deformed per vertex as the stamp descends. They get a barrel bulge scaled by the press amount, a crumbled collar right under the rim that widens with each bite, and a top that collapses into a wider crumb ring. During the drive the radius grows up to 1.25x. The displacement noise depends only on angle, so stacked rings never fold into a dashed fringe.
- **Hairline cracks:** after the 3rd grind bite, five wavy vertical hairline cracks run down from the crushed top of each stub, on a stub-only material.
- **Bite crumbs:** each bite throws 2-4 crumbs out from the rim line.
- **Squeeze-out:** a raised, lit heightfield lip about 0.05 high, rising at the rim and tapering about 0.12-0.17 out across the slate. The coverage extent matches it.
- **Powder edges:** coverage is anti-aliased with fwidth(cov), and surfaces seen edge-on (|N·V| < 0.14) fade out instead of fraying. Heap height goes to zero at the heap's coverage edge, so there is no white cliff.
- **Dust under the stamp:** motes inside the steel are hidden rather than pressed against the face. This removes the white dashed line under the rim.
- **Fill light:** the front fill is now low and shadowless (one light, same count as before). The stamp-shadow darkening on the powder went from 0.8 to 0.45, so the gap under the rim is never pure black.
- **AO decals:** the canvas alpha gradient was being un-premultiplied to a hard white disc, which was the cause of the black "drilled holes". They are now an opaque grey gaussian (stops 0:1, .25:.55, .5:.2, .8:.04, 1:0) with mipmaps, 1.4x the stick diameter, opacity 0.45.
- **Fracture caps:** stick colour lerped 25% toward white, isotropic two-octave noise with 10 rings (no vein or radial aliasing), bump 0.9 matching the sides, emissive 0.04 of the stick colour.
- **Shot A:** look-at y 0.10-0.40 and FOV 21.5. Rest poses are constrained in plan.py to screen x 0.07-0.85 at both the snap view and the late shot-A view. Overlaps are resolved by searching turn angle and throw length in frame. Rest x is 0.11-0.81.
- **Cost:** the payoff jets have half the motes (3022 in total), the rosette mask is 1024², and the key shadow map is 1024 in the overhead shot.
- **Sound:**
  - creak rebuilt (see Sound).
  - The release "thup" is now 220-800 Hz with a 190 Hz high-pass.
  - The slide is high-passed at 220 Hz.
  - Payoff: the bright grit layer lasts 0.3 s with a (1-u)^3 envelope and a 3.8 kHz low-pass. The long layer is low-passed at 1.9 kHz, the puff at 1.7 kHz, and the whole payoff at 7.5 kHz.
  - The payoff is 6 dB lower in the pre-master, so master.sh's limiter no longer pumps its tail up. It is still the loudest moment.
  - The final tanh drive is 1.02.

## Round 4 changes (final fix pass)
- **Creak drone removed (sound.py creak()).** The 200-240 Hz sine glide is gone. The groan is now noise only: band-passed noise at 180-340 Hz with a centre that wanders 200 to 240 Hz, 12 dB under denser stick-slip pulses. The contact's 260 Hz sine body is now a noise body too.
  - Verified with a Welch spectrum of build/audio.wav. Tonal peak/median in 100-600 Hz is 4.5 dB in 0-0.6 s and 5.0 dB in 18-20 s (was 26 and 18). The 170-250 Hz band is 8 dB under the total at the loop start.
  - The only peak left above 10 dB is 334 Hz at 2-3 s. It is the snap and landing body transients, not a sustained tone.
- **Payoff powder (short.html makePowder/updatePowder).**
  - Coverage is dithered with two octaves of grain noise (about 3.8 mm and 1.4 mm), so the edges break into grains.
  - The last 12 mm of coverage is the stick colour at 85% (never brighter), and the dust apron is the stick colour at 80%. The white sliver fringe is gone.
  - The heap and lip heights carry crumbly noise and are joined with a smooth max, so there is no fold seam.
- **Stub tops.** The top crumb ring and collar are clamped to 1.1x radius, and the stub cap is the stick colour at 90% with no white. The cupcake-liner rims are gone.
- **Motes.**
  - Point size is clamped to 6 px or less. The payoff dust lerps onto the slate within 0.8 s of 11.17 s.
  - From 11.6 s the vertex shader hides any mote or puff below 78% of frame height (it fades over 11.45-11.6 s).
  - Airborne powder is a lighter pastel and settled powder takes the darker stick tint, so the fans read without bokeh discs.
  - Payoff jets: speed 2.6, lift 0.04, 1.6x the motes. Puffs are smaller, lower and fainter.
- **Slate.**
  - It is a 2-unit tile (equal to the station spacing, so the slide stays loop-safe) with cloudy tone, phone-visible mineral speckle (±4-6%) and wrapped quartz veining.
  - A roughness map in the 0.55-0.75 range, with glossier veins, and a low back sheen card in the environment give a soft specular gradient.
  - Bevelled slab joints (a 9 mm dark gap with 3.5 mm chamfers) travel with the station, so the tray is visible during the slide.
- **Composition.**
  - Shot A look-at is raised 0.19, which puts the ring base at 71-72% of frame height.
  - Shot C is now fov 14.2 (was 12.5), look-at y 0.22, tx 0.03. The contact is at 65% and the rim spans x 0.13-0.83.
  - plan.py now checks rest poses against three shot C cameras (x 0.07-0.85). Pieces in shot C span x 0.08-0.82, so none is cut and none sits in the right 14%. The collision re-solve also keeps the whole front sector clear.
  - To make room, stick 8 now splits into two parts instead of three (12 pieces). Throws reach up to 4.0 units/s (was 3.3).
  - The glassy blue piece came from the payoff puffs drawn over it and a 25% white fracture cap. The puffs are smaller and lower, and the caps are now 10% white.
- **Snap pop.** The cracked intact stick stays until one frame after the snap. Pieces and stub appear on that frame with the same comparison, already apart. Checked at 0.8833, 0.9 and 0.9167.
- **Settled hold.** sift_long is 3 dB down (the -7 dB asked for made the hold 16 dB under the beats), with 45 grains/s instead of 110 and a decay to about 0.3 by mid-hold. The hold median is -33.6 dBFS against -20.1 for the snaps. LRA went from 4.6 to 9.4.
- **Reset.**
  - The tray eases with sm(sm(u)), so the mid-slide passes quickly. The slide sound follows that speed.
  - The camera's return starts 0.3 s earlier, with a pull-back of up to 30% mid-slide. At 17.1 s the rosette and the new ring share the frame, with the slab joint between them.
- **Bench** (load average about 10, another render running), encode ms at 0.3 / 8.6 / 11.25 / 15.4 s:

  | short | 0.3 | 8.6 | 11.25 | 15.4 |
  |---|---|---|---|---|
  | short-07 | 4511 | 5148 | 5436 | 4276 |
  | short-02 | 5235 | 5696 | 5733 | 5567 |

  short-07 is at or below the reference on the same load.
- **Loop:** snap SSIM between frame 0 and 20.033 s is 0.994.

## Sound v2: real recorded foley (Dec 16)
Owner feedback on the synth score: "sounds fake/synthetic, not crunchy/crisp enough, doesn't match the action" and "not very
quiet in the background". `sound.py` is rebuilt on real recordings from `asmr/foley/` (the old score is kept as
`sound_synth.py`). The **Sound** section above describes the old synth score. Every primary contact is placed with
`foley.place_sample`, so its 5 ms onset lands on the event's sample in events.json. Each hit is varied (±100-200 cents,
±2 dB, tilt) and levelled by the RMS of its first 35 ms. There is no room tone, bed, hum or hiss: every sample tail is gated to digital zero.

| beat | layers |
|---|---|
| crazing (crack events, 1.6 s into each snap; wraps over the loop seam) | ~100 real crack-tick grains (5-12 ms) cut from dry bone, nutshell and walnut cracks and twig/grissini/chalk snaps. The rate rises from 2.5 to 28 per second and the level rises toward the snap, panned at the stick |
| 8 snaps | a dry real snap (snap_brittle: grissini 20, chalk 17, stick 04, wood-panel 07/10/11, twig 01/06/09/15, chop 19) + a crunch_crisp layer + a crumble_powder one-shot 12-25 ms later + a 0.2-0.28 s real crush-texture crumble tail. A 3-part split adds a second smaller crunch 30-45 ms later. A very muted press creak (LP 1.5 kHz) sits in the 0.2 s of load before each snap |
| 36 landings | a small real wood-on-wood tap (the hard "tok" of chalk on slate; HP 150 Hz, LP 7 kHz for edge hits, 5 kHz for flat), shortened to ~80 ms + a crumble grain (+ a crack tick on big edge hits). The gain comes from the piece size and flat hits are 4 dB under edge hits |
| 244 crumbs | one real crumble grain each, gain from the crumb size. The 5 late crumbs in the hold are -9 dB |
| grind 6.88-10.47 | crumble_powder_tex_01 (dirt crunch) + tex_02 (pepper-mill grind) + tex_03 (paprika crush). The level follows the stamp speed from events.json (the 0.014 u/s creep in the holds counts as still), so there are 10 stick-slip moves with silence in the holds. Every bite and slip onset gets a real crunch + crumble. When the steel first lands on 4 of the stubs there is a barely-there steel knock (LP 1.8 kHz, no ring). Half the slips get a muted creak |
| breath 10.47-11.17 | digital silence |
| **payoff 11.17** | crunch_crisp 05 + 07 + 10 (pitched down) + snap_brittle 19 + crumble 01/03 + ~140 crunch + ~140 crumble grains collapsing over 0.42 s + crushing textures L/R following the slow-motion drive (11.17-11.60) + a muted creak + a **synth 55 Hz sub (the only synthesis)**. Then the squeeze-out fans: a soft real powder "fff" (pepper mill L, sandpaper R, LP 2.4 kHz), gone by 12.0. Then the crumb rain |
| release 13.34 | muted creak + 2 small crumble one-shots + a soft thud (LP 1.2 kHz) + 0.5 s of faint real dust. Very soft (-16 dB) |
| tray slide 16.09-17.94 | sandpaper + dirt texture, LP 1.8 kHz. The level follows the tray speed and the pan moves R to L |
| contact 19.15 | a nutshell crunch + 5 crack ticks within 12 ms + a very muted steel knock |

Loudness: a 2x-oversampled soft clipper takes off the 1-3 ms spikes of the cracks. Median peak reduction is 7.4 dB on the snaps and 8 dB on the bites, with no gain hold, so their body and grit keep their level. The payoff is set 5 dB (100 ms RMS) over the loudest other moment. raw.wav sits 23 dB under the final level, so master.sh's compressor barely acts.

**QC (qc.py, after master.sh):** -15.0 LUFS, true peak -2.6 dBTP, LRA 7.3 LU, centroid 2995 Hz, L/R correlation 0.52,
mono loss -1.19 dB, loudest moment 11.22 s (the payoff: 100 ms RMS -8.5 dBFS vs -11.8 for the loudest other moment, the 7.71 s
bites). The third-octave spectrum peaks at 1.6 kHz and falls smoothly above 2.5 kHz, with no 3-6 kHz spike.
**Gaps:** every gap of 150 ms or more between events and motions falls to digital silence after mastering (14 gaps, including the breath
10.47-11.17 and the hold 12.0-13.34 / 13.84-16.09).
**Sync:** in the mastered mix, the envelope onset of 23 key events is within ±4 ms of events.json (8 snaps, the payoff, 8 grind onsets,
3 bites, 2 edge landings, the contact). In the primary-only stem, 88% of all 65 primary onsets are within ±16.7 ms. The misses are the detector
locking onto a neighbouring event 13-25 ms away (bite after a grind, flat landing after its edge hit), not displaced samples.
**Clicks:** 2 ms second-derivative scan outside intended transients: max 3.9x the local median (limit 8x).
**Loop:** the crazing that leads into the first snaps is rendered past the end and folded onto the head. Both ends are at digital zero at the seam.

### Independent audit pass (Dec 16)
- The tone stage had a -3.5 dB shelf above 5 kHz and a 12 kHz roll-off on top of 2.6-8 kHz low-passes on every layer: 6-12 kHz was ~1% of the energy and the centroid ~3.0 kHz, so the chalk read dull. The shelf is gone (roll-off now 16 kHz, the 4 kHz -3 dB dip stays) and the per-layer low-passes are opened to 7-12 kHz. The crumble one-shots, grains and textures are high-passed at 150-200 Hz (the recordings carry ~30% < 200 Hz rumble). Result: centroid 4.1 kHz, 6-12 kHz 6%, < 200 Hz 47% -> 23%, no 3-6 kHz 1/3-octave bump.
- Non-payoff ceiling -3.5 -> -2.5 dBFS: ~1.3 dB less soft-clipping on snaps and bites. The release dust texture is soft-limited harder (one crackle spike read as a click).
- qc: -15.1 LUFS, TP -2.1, LRA 7.4, loudest 11.22 s (payoff +5 dB, 100 ms RMS).

## Sound credits
Sound v2 (Dec 16) uses real recorded foley from `asmr/foley/` (FSD50K / Freesound): 31 CC0 sources and the 7 CC BY 3.0
sources below (see `foley/LICENSES.csv`; the exact files are listed in `build/foley_used.json` -> `used`). Edited:
trimmed, re-pitched, granulated, EQ, soft-clipped, level. The only synthesis is the sub-bass weight under the payoff.
- "snap snapping breadsticks grissini crunch munch crack eating.wav" by bulbastre, https://freesound.org/s/126988/, CC BY 3.0 (snap_brittle_20)
- "Drawer-Wooden-Empty-Close-03.wav" by D W, https://freesound.org/s/152304/, CC BY 3.0 (wood_tap_20)
- "sfx-creaks-1.wav" by davilca, https://freesound.org/s/158199/, CC BY 3.0 (creak_02)
- "two thumps.aif" by gpenn76, https://freesound.org/s/235689/, CC BY 3.0 (soft_thud_13)
- "Breaking bones.wav" by apolloaiello, https://freesound.org/s/333910/, CC BY 3.0 (crunch_crisp_07, crunch_crisp_09, crunch_crisp_11)
- "Squeaky Appliance Door" by Nightflame, https://freesound.org/s/397603/, CC BY 3.0 (creak_05)
- "Footstep_Dirt.wav" by FallujahQc, https://freesound.org/s/403164/, CC BY 3.0 (crumble_powder_tex_01)
