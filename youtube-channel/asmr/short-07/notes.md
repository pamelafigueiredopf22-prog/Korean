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
Fully computer-generated 3D animation and synthesized sound, made procedurally. No real objects were harmed.
Which material next? Comment below.
```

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
| 0.00 | frame 1: the stamp already rests on the eight tops. Hairline cracks are crawling round the coral and peach sticks along the line where they will split. A soft press groan and crazing ticks play | A: low 8°, fov 20, 6% push-in |
| 0.90, 1.58, 2.30, 3.06, 3.67, 4.38, 5.16, 5.76 | the sticks snap one at a time, clockwise from the front-left. Each splits along its own slanted cut into 2 or 3 pieces (pieces 1, 2, 4, 6 and 8). The upper pieces slide off the cut, tip outward, land on an edge and fall flat clear of the stamp's rim. Crumbs and a small dust puff come off each break | A |
| 6.0-10.55 | the stamp glides down and bites each stub in turn (6.8-7.6 s). It grinds the stubs into heaps of powder, with crumbs and puffs of the matching colour | A, tilts down with the stamp; cut to C at 9.8 s |
| 10.55-11.17 | the stamp pauses: the breath | C: low macro 13°, fov 18 |
| **11.17** | **PAYOFF**: the final press in 0.35x slow motion. Eight powder jets, 3-frame micro-shake | C |
| 11.7-13.3 | the dust settles; sifting sound | C |
| 13.34-14.6 | the stamp lifts and reveals the pressed rosette | C → B |
| 13.5-15.2 | the camera rises to the high angle | → B: 62°, fov 22, 7° orbit |
| 15.2-17.2 | hold on the rosette: eight petals with machining rings, the fallen pieces around them like a frame, a few late crumb ticks | B |
| 17.24-18.54 | the tray slides one station left: the rosette leaves, a fresh ring arrives. Soft stone glide, panned right to left | B |
| 17.6-19.15 | the camera comes back down to A while the stamp lowers. Steel touches the eight tops at 19.15 s | B → A |
| 20.05 | = frame 1 | A |

## Sound
- **Character:** dark, dry chalk.
- **Snaps:** a 1-2 ms transient, three soft inharmonic rod partials (about 1 kHz, -6 dB, 25-45 ms, ±8% pitch, low-passed at 2.5 kHz), a 210-320 Hz body and a short grit tail, low-passed at 9 kHz.
- **Crazing:** ticks at 600 Hz-4 kHz whose rate rises toward each snap.
- **Landings:** each piece gets two dull knocks (edge, then flat): partials at half gain, low-passed at 2.5 kHz, plus body and grit. Every crumb gets a tiny tick; the payoff's crumb rain is at -7 dB and low-passed at 2 kHz.
- **Crumble:** granular crumble under the stamp (low-passed at 5 kHz) with a soft low grind.
- **Press groan:** stick-slip friction pulses (band-passed noise at 250-500 Hz) over a very faint 200-240 Hz glide, high-passed at 120 Hz in creak() itself. Every creak (including the lift) is placed with put_creak, so the part under 150 Hz is centred. The lift creak sits 9 dB lower.
- **Stamp and tray:** a soft "thup" as the stamp releases, a steel-on-chalk contact cluster, and the tray glide.
- **Room tone:** periodic studio air, brown noise (with a 160 Hz high-pass, so no rumble) at -58 dBFS plus a 3 kHz layer at -70 dBFS, identical at the start and the end.
- **Panning:** everything is placed binaurally from its on-screen position.

**QC (asmr/qc.py):**

| measure | value |
|---|---|
| integrated loudness | -15.2 LUFS |
| true peak | -2.7 dBTP |
| centroid | 1450 Hz |
| L/R correlation | 0.44 |
| mono loss | -1.4 dB |
| loudest moment | 11.22 s (the payoff) |
| edge levels | -38.4 / -39.1 dB |
| LRA | 4.6 LU |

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
- **Sound:** dry chalk snaps, crazing ticks, granular crumble, powder puff, stone glide.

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
