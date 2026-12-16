# short-09 · Drawing shapes into a velvet pillow with a little brush (Object Spa, owner idea Dec 16)

20.12 s, 60 fps (1207 frames), 1080x1920. Exact hard loop. Frame 1 shows the walnut brush paused in the tip of a half-drawn
heart. The last frames are that same pause, so the first and last frames match (mean pixel difference 0.0003 on snapshots).
The audio seam falls in the same pause, so it is digital silence on both sides. Main time runs from T0 = -2.12 to
TEND = 18.0. For video time v >= 18.0 the state is (v - 20.12): the brush comes back, touches down on the heart's cusp and
draws the left half. The drawn velvet is rebuilt from `events.json` for every frame. A per-frame canvas holds the nap
direction x coverage, blurred for soft edges. The wipe combs the pillow back to exactly the starting state.

Origin: the owner liked the clothes brush at the end of short-05 ("that sounded actually very nice ... do little shapes in
a pillow like that"). The brush model, velvet nap shader, room, light and brush sound are all reused from short-05. The
pillow is merlot instead of sage.

## Title options (under 60 characters; rotate the structures)
- (a) `Velvet pillow meets a little brush (soft ASMR)` (46)
- (b) `What happens when you draw on a velvet pillow?` (46)
- (c) `3 shapes, 1 little brush, one wipe | oddly satisfying` (53)
- spa variant: `Velvet spa day: draw a heart, wipe it away` (42)

Suggested first upload: (b). The question invites comments, and the title has no "ASMR" in it.

## Description
```
A heart, a star and a little sun brushed into merlot velvet, then one slow wipe smooths it all away. Headphones on.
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
`Which shape should the brush draw next? Best answer gets drawn in the next one.`

## Payoff
13.35-15.00 s (66-75 % of runtime; the loudest moment is at 13.9 s, 69 %). The brush is laid flat with its full 14 cm bed across
the column. It sweeps the pillow far to near in one stroke and erases the heart, then the star, then the sun. It combs the
pile back toward the lens, so the pillow is uniform again. A faint fresh gloss trails the brush and fades within 1.6 s.

Why the wipe instead of a "composition" ending:
1. The trend's real payoff is the wipe: shapes vanish in one motion, and it is the fullest brush sound in the short.
2. It escalates: three erasures in 1.6 s, each one visible.
3. It is the reset. The loop needs no cushion swap, fade or reverse; the next heart starts on the identical clean pillow.

15.0-17.0 s is the settled "just right" state: an untouched, deep merlot pillow. The brush leaves to the right and comes back.

## Beat timings (video s)
- 0.0 hook: the left half of a silvery heart, the brush resting in its tip; it goes up the right side and closes at the cusp at 2.13 (flick)
- 2.65-6.85 star, one stroke with brief pauses at all ten corners (flick at the top point)
- 7.37-9.07 sun circle (flick); 9.43-12.30 eight rays, each a short flicked stroke 0.38 s apart (2.6 Hz)
- 12.30-13.35 the brush lifts, carries to the far seam and turns flat (silence: the breath)
- 13.35 wipe touchdown; PAYOFF sweep to 15.00; lift-off flick at the near seam
- 15.0-18.0 the brush leaves right, the pillow rests clean, and the brush returns; 18.0 touchdown on the heart's cusp

## Look
- The pile is combed toward the camera: deep merlot, with a faint cloudiness from a low-frequency wander field.
- A drawn line lifts the pile along the stroke and reads silvery-pink. It is brightest where the stroke runs away from the
  lens, so the lines keep a living, directional sheen. The edges are fibrous (pile-noise threshold), with faint bristle streaks.
- Line width is 2.1 cm, from the brush's narrow oval toe. The brush is held on its toe at 34 degrees, body rising away
  from the lens, so it never hides the point it draws. It is laid flat (0 degrees) for the wipe.
- The camera is a three-quarter top view (53 degrees elevation, 9 degree azimuth), with a slow 3 % push into the payoff and back.
- Render cost: about 1.0 s/frame in bench.js (same as short-05 on this machine under load).

## Sound v3
`sound.py`: only foley_clean grade A, one primary per contact plus at most one quiet body, no saturation or compressor,
digital silence between strokes. Mastered with `master_v3.sh` (-18 LUFS).

| beat | layers |
|---|---|
| drawing strokes (heart, star, circle, 8 rays) | short-05's brush texture: fabric_brush_x01 / x02 / 01 chained at 7 pitch variants (-2.25..-4 st), 3 layers mid + side, warm EQ (+7 dB shelf, -12 / -6 dB bells at 3.3 / 5.5 kHz, LP 4.2 kHz). Level follows brush speed^0.7, so each corner pause dips; pan follows brush x |
| touchdowns | fabric_brush_01 (-1.5..-3.5 st), -16 dB (rays -19); body soft_thud_16 (-22) |
| lift-off flicks | fabric_brush_02 (-4.5..-5.5 st) at shape completions, quieter and higher (-3.5..-4.5 st) on rays |
| **PAYOFF wipe** | the same brush, fuller and lower: x01 / x02 at -4.5..-5.5 st, 3 layers, +6.5 dB over the drawing; body fabric_rub_tex_03 (hand rub) LP 1.5 kHz; touchdown soft_thud_15 + fabric_brush_01; lift flick fabric_brush_02 -6 st |

**Gate:** tone.py `<500Hz 63.0%  0.5-2k 34.0%  2-6k 2.9%  6-12k 0.1%  AAC truepeak -4.0 dBTP  -> PASS`.
qc.py: -18.0 LUFS, true peak -4.0 dBTP, LRA 8.5 LU, centroid 1573 Hz, L/R correlation 0.84, mono loss -0.36 dB, loudest
moment 13.92 s (the wipe). Payoff margin is +4.4 dB on 100 ms RMS after mastering (-13.0 vs -17.4 dBFS for the loudest drawing moment).
The limiter takes up to about 3 dB off the wipe's peak (about 1.3 dB of its 100 ms RMS).
**Gaps:** every gap between strokes is digital zero after the flick tail (about 0.1 s): 0.52 s after the heart and star, 0.36 s after the circle,
0.16 s between rays, 1.05 s before the wipe and 3.0 s after it. The loop seam is digital silence.
**Sync:** all 24 touchdowns and lift-offs place their onset exactly on the events.json time. Attack starts are within
0.1 ms and peaks +2 to +11 ms (under 1 frame) in the post-master stem; audio.wav vs stem lag is 0 samples.
**Repetition:** across 137 overlapping 250 ms windows of the drawing strokes, the highest normalised cross-correlation
between windows more than 0.3 s apart is 0.54 (one of three layers coinciding). There is no full repeat; an identical chunk would be near 1.0.

## Sound credits
Sound v3 uses only cleaned grade-A clips from `asmr/foley_clean/` (FSD50K / Freesound; licences in `foley/LICENSES.csv`,
files listed in `build/foley_used.json` -> `used`). Edited: trimmed, re-pitched, EQ, gain envelopes, level. No synthesis.
- "Brush Writing SFX" by runirasmussen, https://freesound.org/s/178445/, CC BY 3.0 (fabric_brush_01, fabric_brush_02)
- CC0: "Pincel en lienzo" by Pipe98x (fabric_brush_x01, x02), "Person Rub Hands Together 1.MP3" by FunWithSound
  (fabric_rub_tex_03), "Successive Small Thumps.wav" by Insultingspy (soft_thud_15, soft_thud_16)
