# short-08 · Brushing years of dust out of a carved walnut tile (Object Spa, slate S04)

21.6 s, 60 fps (1296 frames), 1080x1920. Loop: seamless. Main time runs from T0 = -1.3 to TEND = 20.3. For video time v >= 20.3,
the state is (v - 21.6). At 19.6-20.3 the oiled tile slides out right while an identical dusty tile slides in from the left. The camera then
cranes down from overhead, and the brush swoops in and touches down at -0.5 (video 21.1). The last 1.3 s flows into frame 1, picture
and sound (the overflow audio is folded back onto the start). The last frame (21.58) matches frame 0.

## Title options (under 60 characters; rotate the structures)
- (a) `Carved walnut meets a goat-hair brush (dust ASMR)`
- (b) `What happens when you brush 20 years of dust out?`
- (c) `8 strokes, 1 toothpick, one perfect dust plug`
- spa variant: `Walnut spa day: dust out, plug pop, oil on`

Suggested first upload: (b). It has no "ASMR" in it, which keeps the channel near half of titles with ASMR.

## Description
```
Soft bristle hush through every groove, one compacted dust plug popping out whole, a slow linen oil wipe. Headphones on.
Fully computer-generated 3D animation and synthesized sound, made procedurally.
Which material next? Comment below.
```
This is a Spa short, so the "No real objects were harmed" line is dropped. The look is stylized, not photoreal, so the synthetic-content box is optional. Tick it if in doubt.

## Hashtags (4)
`#asmr #oddlysatisfying #asmrcleaning #satisfyingclean`

## Pinned comment
`Be honest: would you have pried that plug out with a toothpick, or blown it out?`

## Payoff
The payoff is the plug pop at **12.0 s (56 % of runtime)**, in the macro cut-in.
- The orangewood pick traces the rim of the dust-packed eye (9.45-11.0) and wedges in (11.0-11.6).
- 11.6-12.0 is a near-silent breath: room tone only, about -56 dB RMS against -9 dB at the pop.
- At 12.0 the compacted plug pops out WHOLE (it is a solid disc, not a string). It arcs out, lands at 12.26 and crumbles into 3 chunks plus 46 crumbs and 9 flakes.
- The pop is the loudest moment (qc loudest_at 12.05 s).

The second payoff is the oil wipe 13.35-16.45 with the overhead reveal 17.6-19.6. Along the wipe mask, the walnut goes from dry and dusty-matte to deep and glossy.

## Beat timings (s)
- 0.0 hook: stroke 1 (225 deg, away from the camera) is already under way. The brush sits at the back-left of a dust-filled tile, with a clean wedge and a dusty rosette.
- -0.2 to 9.0 brushing: 8 radial strokes from the eye outward, at 225, 270, 315, 0, 45, 90, 135 and 180 deg. The period is 1.2 s and each contact lasts 0.8 s. Each stroke ends with a flick off the tile edge and a mote puff.
  - Between strokes the brush hops back to the centre.
  - The dust leaves the grooves along a soft-edged band behind the bristle front.
  - The coverage check in plan.py leaves 0 dusty texels unswept.
- 9.0-9.2 the brush exits. At 9.2 there is a hard cut to the low macro (camB, el 36, dist 2.7, 5 % push).
- 9.45 the pick touches the plug. 9.45-11.0 rim trace (flake ticks). 11.0-11.6 wedge (crackle and soft creak). 11.6-12.0 breath.
- **12.0 PAYOFF pop.** 12.26 the plug lands and crumbles. 12.45-13.0 the pick lifts away.
- 13.0 cut back to the wide shot. The sage linen napkin swoops in, touches down at 13.35, then:
  - pass 1 runs left to right along the back half (13.35-14.75);
  - it turns (14.75-15.15);
  - pass 2 runs right to left along the front half (15.15-16.45), picking up the crumbs;
  - it lifts at 16.45 and is out at 16.85.
- 16.8-17.6 crane up to overhead. 17.6-19.6 overhead hold on the oiled tile (3 % push).
- 19.6-20.3 tile swap: the oiled tile slides out right and an identical dusty one slides in from the left.
- 20.3-21.6 (= -1.3 to -0.3) crane down; the brush swoops in, touches down at -0.5 and begins stroke 1, which flows into frame 1.

## Critic fixes (S04), how each is met
- **Displaced relief:** the relief is real geometry, generated procedurally in plan.py.
  - Chip-carved: a square frame V-groove plus hairline, two rings with 40 chip triangles, 8 split petals plus 8 small petals, the eye with a V ring, 4 corner flowers and a 3 mm roundover.
  - The relief is a 2048 uint16 heightfield, displaced on a GPU grid.
  - Grid density: 256 x 256 in the wide shots and 420 x 420 in the macro. Both are denser toward the rosette.
  - The displacement texture is pre-blurred to the grid spacing so that no edges show a sawtooth. The crisp carving detail comes from a 2K relief normal map.
- **Dust in the grooves:** dust = cavity x noise, with clumps. It is a raised height layer (up to 8 mm) with a lighter, grey-beige albedo, roughness 0.96 and its own grainy normal. There is a separate thin haze on the flats.
  The clean mask is computed analytically from the stroke uniforms in both the vertex shader (the height drops) and the fragment shader.
- **Plug:** a compacted cylinder with a cracked top and a crack decal. It pops out whole, lands, splits into 3 sector chunks and crumbles into crumbs and flakes, and the cloth sweeps them up. It is not a string.
- **Motes:** 2687 GPU points, 285-410 per stroke puff. They are alpha-blended (not additive), with gravity and air drag, and they land.
- **Oil wipe:** roughness goes from about 0.5-0.85 (dry walnut) to 0.20 and then 0.07 at the wet leading edge, relaxing with age. The albedo darkens (pow 1.12, x 0.78/0.66/0.56) along the analytic wipe mask of each pass, with a noisy edge.
- **Bristle pan:**
  - The hush is `place_moving`, panned with the brush x (ITD/ILD), with a second decorrelated layer.
  - Each stroke is a single centre-to-edge half sweep.
  - The side changes slowly over the sequence: L, C, R, R, R, C, L, L. A full L-R swing therefore takes about 4 s, and there is never more than one sweep per 2 s.
  - The hops back to the centre are only faint swishes.

## Sound
- **Brush:** pink-noise hush (240-2300 Hz) with wandering combs, plus a grit stream and rasp that follow the dust load under the bristles. Per stroke there is a touchdown whisper, a flick and a dust-puff breath. Grit landing ticks are placed at their x.
- **Pick:** a wood-tap touch, a trace scrape with flake ticks, and a wedge crackle with a soft creak. Then a room-tone breath.
- **Payoff:**
  - a compact plug pop (330-880 Hz body) with an air puff;
  - a wide crumble;
  - chunk ticks and grinds;
  - crumb ticks;
  - a pick-away swish.
- **Cloth:** a linen wipe (160-1300 Hz plus a weave texture) per segment, with touchdown, lift and crumb-pickup ticks.
- **Swap:** two wood slides and a knock.
- **Finish:** a short room reverb. The overflow is folded onto the start, and an identical loop_bed sits at -38 dB under the content, so the bed is the same at start and end. Then warmth(.25) and side x 0.8.

## QC / bench
- `python3 asmr/qc.py short-08`: lufs -15.2, true_peak -2.6, lra 14.9, centroid 1707 Hz, lr_corr 0.797, mono_loss -0.47 dB, loudest_at 12.05 s,
  edge_level_db [-17.5, -22.5].
  - The edges differ because frame 0 is mid-stroke while the end is the quieter crane-down and swoop.
  - The audio loops continuously in time, so there is no seam.
- Bench, encode ms (load average 2.6-5 with a parallel render running) at 0.3 / 6 / 11 (macro) / 12.3 (macro) / 14.6 / 18.5 / 21 s:
  1962 / 1669 / 2321 / 2117 / 1392 / 1263 / 1638.
- Optimizations that got there:
  - LOD grids, 256 wide and 420 macro (the earlier 640 grid cost about 6.7 s per frame);
  - no tile clearcoat;
  - once all strokes are done, a `uSwept` flag skips the stroke loop and the dust layers;
  - dust noise and normal fetches only where dust remains;
  - a 1K travertine without canvas blur.

## Snaps checked
0, 0.3 (hook), 2.4, 4.6, 6.0, 8.6, 9.1, 9.5, 11.0, 11.8 (breath), 12.05 (pop), 12.27 (land), 12.5, 12.6 (crumble), 14.2, 14.6, 15.8 (oil),
16.6, 17.2, 18.5 (overhead reveal), 20.0 (swap), 21.0, 21.58 (last frame, matches 0).

## Variation log fields
tool: goat-hair dusting brush + orangewood pick + sage linen napkin · material: carved walnut (wood) · accents: sage dish with amber oil,
basalt stones, beech and brass on bone travertine · camera: 3/4 wide el 40 with slow drift, a low macro cut-in, crane to overhead ·
beats: 8 radial strokes, plug pop, two-pass oil wipe, tile-swap reset · sound: bristle hush / pick crackle / pop and crumble / linen wipe.

## Known weaknesses
- During the strokes toward the camera (about 2.2-6.6 s), the brush head and handle cover part of the rosette.
- The walnut grain is planar-projected, so on the steep groove walls in the macro shot it reads as streaky, combed lines.
- The dust is fairly light (plaster-like) in the wide shot. That reads well, but it is less "grimy" than real dust.
- The eucalyptus sprigs and the rolled towel are outside the wide frame. Only the sage dish and the stones show.
- In the wide shot the tile spans almost the full frame width. Its left edge touches the frame and its right edge enters the right 14 % zone. No key action happens there.
- The audio edge levels differ by 5 dB (see QC). The bed itself is identical.
- Frame cost is 1.3-2.3 s, highest in the macro (420 grid).
