# short-09 · Drawing shapes into a velvet pillow with a little brush (Object Spa, owner idea Dec 16)

16.42 s, 60 fps (985 frames), 1080x1920. Exact hard loop. Frame 1 is the hook: a little round brush is paused in the
tip of a half-drawn heart. The last frame is that same pause, so the first and last frames match (snapshot difference
about 0). The audio seam falls in the same pause and is digital silence on both sides. Main time runs from
T0 = -1.92 to TEND = 14.50. For video time v >= 14.50 the state is (v - 16.42): the little brush comes back, touches down
on the heart's cusp and draws the left half. The drawn velvet is rebuilt from `events.json` for every frame (render(t)
stays pure). A per-frame canvas holds the nap direction x coverage plus a "freshly combed" channel for the wipe band,
blurred for soft fibrous edges. The wipe combs the pillow back to exactly the starting state.

Origin: the owner liked the clothes brush at the end of short-05 ("that sounded actually very nice ... do little shapes in
a pillow like that"). The walnut brush model, velvet nap shader, room, light and brush sound are reused from short-05.
The pillow is merlot instead of sage. Rule of the piece: **the little brush draws, the big brush erases.**

## Title options (under 60 characters; rotate the structures)
- (a) `Velvet pillow meets a little brush (soft ASMR)` (46)
- (b) `What happens when you draw on a velvet pillow?` (46)
- (c) `3 shapes, 2 brushes, one wipe | oddly satisfying` (48)
- spa variant: `Velvet spa day: draw a heart, wipe it away` (42)

Suggested first upload: (b). The question invites comments, and the title has no "ASMR" in it.

## Description
```
A heart, a star and a crescent moon drawn into merlot velvet with a little brush, then one slow sweep of a velvet brush smooths it all away. Headphones on.
Fully computer-generated 3D animation (CG), made procedurally. The sound is real recorded foley (brush and fabric recordings from Freesound, CC0 / CC BY 3.0, credits below).
What should we draw next? Comment below.

Sound effects from Freesound.org via FSD50K, edited:
"Brush Writing SFX" by runirasmussen - freesound.org/s/178445/ (CC BY 3.0, https://creativecommons.org/licenses/by/3.0/)
Other sounds CC0.
```
Spa short: the "No real objects were harmed" line is dropped. The velvet is stylized, so the synthetic-content box is optional. Tick it if in doubt.

## Hashtags (4)
`#asmr #oddlysatisfying #satisfying #velvet`

## Pinned comment
`Which shape should the little brush draw next? Best answer gets drawn in the next one.`

## Payoff
11.27-13.10 s (69-80 % of runtime; the loudest moment is at 12.7 s). The 22 cm walnut velvet brush glides in flat from the
far side (10.4-11.27), touches down on the far seam and sweeps the whole pillow far to near in one stroke. It erases the
heart, then the star, then the moon. Right behind its bed a band of changed sheen (lighter, streaky, freshly turned pile)
shows the nap being combed back toward the lens; the band settles to the uniform dark pile within about half a second.

Why the wipe instead of a "composition" ending:
1. The trend's real payoff is the wipe: shapes vanish in one motion, and it is the fullest brush sound in the short.
2. It escalates: three erasures in under 2 s, each one visible.
3. It is the reset. The loop needs no cushion swap, fade or reverse; the next heart starts on the identical clean pillow.

13.10-14.50 s is the rest (1.4 s): an untouched, deep merlot pillow while the big brush leaves and the little one returns.

## Beat timings (video s)
- 0.0 hook: the left half of a silvery heart, the little brush resting in its tip; it goes up the right side and closes at the cusp at 1.92 (flick)
- 2.42-6.68 star: a true 5-point pentagram outline, one stroke with brief pauses at all ten corners (flick at the end)
- 7.18-10.27 crescent moon (outer arc, pause at the horn, inner arc back; flick)
- 10.27-11.27 the little brush leaves right; the big brush glides in flat from the far side (silence: the breath)
- 11.27 wipe touchdown; PAYOFF sweep to 13.10; lift-off flick at the near seam
- 13.10-14.50 rest on the clean pillow; the little brush comes back; 14.50 touchdown on the heart's cusp

## Look
- Composition spans the pillow: a big heart (1.8 units wide) upper-middle, the star (radius .92) in the middle and the
  moon lower. The camera is pushed in so the pillow fills about 90 % of the frame width.
- The pile is combed toward the camera: deep, dark merlot. A drawn line lifts the pile along the stroke and reads as a
  bright silvery-pink sheen, brightest where the stroke runs away from the lens. The edges are fibrous (pile-noise threshold).
- Line width is 3.7 cm, the pressed tuft of a small round soft brush (brass ferrule, walnut handle, 220 hair strands).
  The handle leans 35 degrees away and to the right, so the line stays visible behind the tip. The tuft presses into the
  pile with a small dent and contact shadow.
- The big walnut clothes brush is only used flat for the wipe, with an oval dent and contact AO under its bed.
- The camera is a three-quarter top view (53 degrees elevation, -8 degree azimuth), with a slow 3 % push into the payoff and back.
- Render cost: about 1.05-1.4 s/frame in bench.js on this loaded machine (short-05 is about 1.0 s).

## Sound v3
`sound.py`: only foley_clean grade A, one primary per contact plus at most one quiet body, no saturation or compressor,
digital silence between strokes. Mastered with `master_v3.sh` (-18 LUFS). The sound design is unchanged from the first
version; it was only re-timed to the new events and rebalanced for loudness range (drawing beds -1 dB, wipe +1 dB).

| beat | layers |
|---|---|
| drawing strokes (heart, star, moon) | short-05's brush texture: fabric_brush_x01 / x02 / 01 chained at 7 pitch variants (-2.25..-4 st), 3 layers mid + side, warm EQ (+7 dB shelf, -12 / -6 dB bells, LP 4.2 kHz). Level follows brush speed^0.7, so each corner pause dips; pan follows brush x |
| touchdowns | fabric_brush_01 (-1.5..-3.5 st) at -16 dB; body soft_thud_16 (-22) |
| lift-off flicks | fabric_brush_02 (-4.5..-5.5 st) at shape completions |
| **PAYOFF wipe** | the same brush, fuller and lower: x01 / x02 at -4.5..-5.5 st, 3 layers, +8.5 dB over the drawing beds; body fabric_rub_tex_03 (hand rub) LP 1.5 kHz; touchdown soft_thud_15 + fabric_brush_01; lift flick fabric_brush_02 -6 st |

**Gate:** tone.py `<500Hz 64.7%  0.5-2k 32.6%  2-6k 2.6%  6-12k 0.1%  AAC truepeak -4.0 dBTP  -> PASS`.
qc.py: -18.0 LUFS, true peak -4.0 dBTP, LRA 8.4 LU, centroid 1513 Hz, L/R correlation 0.83, mono loss -0.38 dB, loudest
moment 12.7 s (the wipe). Payoff margin is +5.8 dB on 100 ms RMS after mastering (-12.6 vs -18.4 dBFS for the loudest drawing moment, 8.65 s in the moon).
**Gaps:** every gap between strokes is digital zero after the flick tail (about 0.1 s): 0.5 s after the heart and star,
1.0 s after the moon, 1.4 s after the wipe. The loop seam (middle of the heart-tip pause) is digital silence.
**Sync:** all 8 touchdowns and lift-offs place their onset exactly on the events.json time. Attack starts are within
0.1 ms and peaks +2 to +11 ms (under 1 frame) in the post-master stem; audio.wav vs stem lag is 0 samples.
**Repetition:** across 55 300 ms windows of the drawing strokes, the highest normalised cross-correlation between windows
more than 0.5 s apart is 0.51. There is no full repeat; an identical chunk would be near 1.0.

## Sound credits
Sound v3 uses only cleaned grade-A clips from `asmr/foley_clean/` (FSD50K / Freesound; licences in `foley/LICENSES.csv`,
files listed in `build/foley_used.json` -> `used`). Edited: trimmed, re-pitched, EQ, gain envelopes, level. No synthesis.
- "Brush Writing SFX" by runirasmussen, https://freesound.org/s/178445/, CC BY 3.0 (fabric_brush_01, fabric_brush_02)
- CC0: "Pincel en lienzo" by Pipe98x (fabric_brush_x01, x02), "Person Rub Hands Together 1.MP3" by FunWithSound
  (fabric_rub_tex_03), "Successive Small Thumps.wav" by Insultingspy (soft_thud_15, soft_thud_16)
