# short-04 · Sugar glass panes meet a steel roller (Slow Press, slate P02)

22.0 s, 60 fps, 1320 frames. Exact hard loop: the world is periodic (pane 8 is pane 1 again), so the frame after
the last one is frame 1. The audio is circular too, so the seam is seamless.

## Title options (under 60 characters; rotate the structures)
- (a) `Sugar glass panes meet a knurled roller (crunch ASMR)`
- (b) `What happens when a steel roller crosses 7 candy panes?`
- (c) `7 sugar glass panes, one heavy roller | oddly satisfying`

Suggested first upload: (c). It has no "ASMR" in it, which keeps the channel at about half of titles with ASMR.

## Description
```
Seven frosted candy panes, one slow knurled roller. Every pane breaks its own way. Headphones on.
Fully computer-generated 3D animation, made procedurally. The sound is real recorded foley (candy, nut and glass crunches from Freesound), placed frame by frame. No real objects were harmed.
Which material next? Comment below.

Sound effects (CC BY 3.0, https://creativecommons.org/licenses/by/3.0/) from Freesound.org via FSD50K, edited:
"1240_walnut_crack.WAV" by reinsamba - freesound.org/s/65420/
"Walnut4.aif" by jcbatz - freesound.org/s/114245/
"sfx-creaks-1.wav" by davilca - freesound.org/s/158199/
"Dropping glass shard 5" by jorickhoofd - freesound.org/s/179263/
"WALNUT_BREAKING_016.aiff" by fridobeck - freesound.org/s/234613/
"CracklesAfterCrunch.wav" by zimbot - freesound.org/s/244481/
"CowFleckCrunch.wav" by zimbot - freesound.org/s/244482/
"Breaking bones.wav" by apolloaiello - freesound.org/s/333910/
"1clack drop 2.wav" by sforsman - freesound.org/s/382238/
"Footstep_Dirt.wav" by FallujahQc - freesound.org/s/403164/
Other sounds CC0.
```

## Hashtags (4)
`#oddlysatisfying #asmr #crushing #satisfyingcrush`

## Pinned comment
`Pane 5 held on for two whole seconds. Which pane broke best for you: the star, the strips, the clean snap, the crumble, or the burst?`

## Payoff
Beat 5, the thick lilac-pink pane. The roller crawls onto it and stalls for about 2 s while a fine crack web
spreads to the far edges, the pane whitens and its free end lifts, and stress crumbs pop at the contact. Then comes
about 0.3 s of near-silence, and the pane (3 stacked sugar sheets) bursts into about 100 flat, glossy frosted flakes that rise
up to about 0.5 units in front of the drum, 120 crumbs and 2400 glitter sprites (random facet normals that flash in the key/rim) that spray toward the lens, shown in 0.35x slow motion from a low 3/4 angle. The
flakes land flat (at most a 4 degree tilt) on a stepped crater of the lower sheets, never on bare walnut. It lands at 13.61 s (62% of the
runtime), is the loudest moment of the mix, and is followed by about 3 s of settled glitter before the cut back.

## Beat sheet (real time)
| t (s) | beat | camera |
|---|---|---|
| 0.00 | frame 1: the roller is already on the coral pane, and a wide star crack (about 220 px) runs out ahead of the contact | A: tracking 3/4 from the side the roller travels toward, az -68°, el 24°, fov 22 (fresh panes below right, crushed road above left) |
| 0.36 | pane 1: star break, the roller drops into the mosaic | A |
| 2.0-3.6 | pane 2: parallel strips snap one by one, each crack flashing open ahead of the roller and the strip hinging up (under 6 Hz) | A |
| 5.52 / 6.26 | pane 3: clean snap in two, then a second snap | A |
| 7.95 | pane 4: powder crumble (sugar crumbs and a puff) | A |
| 8.86 | cut to the low 3/4; pane 5 is thicker (6 mm, three sugar sheets) | B: in front and to the other side, az -114°, el 22°, fov 20, follows the roller, 5% push-in, then another 6% through the burst |
| 9.3-13.3 | the roller crawls on, stalls, and holds while the crack web spreads (soft creak and stress ticks) | B |
| 13.3-13.6 | breath: about 0.3 s of near-silence | B |
| **13.61** | **PAYOFF: burst, in slow motion from 13.56 to about 14.9** | B, plus a 3-frame micro-shake |
| 14.9-16.86 | settled glitter; the roller grinds on over the debris | B |
| 16.86 | cut back to tracking | A |
| 17.46 | pane 6: spiderweb break | A |
| 19.86 | pane 7: diagonal shatter | A |
| 22.00 | the roller reaches pane 8 = pane 1, matching frame 1 | A |

## Why it is satisfying
Repetition with variation (each pane fails differently), the suspense outlier that refuses to break, then a big
slow-motion burst, a coral-to-lilac gradient road of crushed candy glass, and close, dark, crisp sound.

## Variation log entry
tool: knurled steel roller with brass caps · material: frosted sugar-glass candy panes · accents: coral and lilac
(blush between) · camera: 3/4 tracking (el 24) plus a low 3/4 from the opposite side (el 22), slow-motion burst toward the lens · structure: 7 sequential
breaks with a stall-and-burst outlier at 62% · sound (v2, real foley): candy/nut crunch + brittle snap + thin-glass crackle
per break, crackle-slice stress ticks, glass-shard clicks, crunch-grain stream gated to the rolling crush, sparse low creaks
in the stall, layered shatter + half-speed glass + synth sub only under the burst; digital silence between actions.

## Disclosure
The panes are stylised (impossible frosted candy glass), so the "altered or synthetic" box is optional. Tick it
anyway if in doubt, since the walnut and steel are fairly photoreal.

### Independent audit pass (Dec 16)
- Loop seam: master.sh's alimiter delays by 47 samples and starts audio.wav with 47 zeros (a 1 ms hole at the loop point). raw.wav is now advanced by 47 samples with a 3 ms dip either side of the seam, so the seam is continuous and events stay sample-locked.

## Sound credits
Sound v2 (Dec 16) uses real recorded foley from `asmr/foley/` (FSD50K / Freesound; 40 CC0 sources + the 10 CC BY 3.0
sources below, see `foley/LICENSES.csv`; the exact files are listed in `build/foley_log.json` -> `used`). Edited:
trimmed, resampled/re-pitched, EQ, level. The only synthesis is the sub-bass weight under the burst.
- "1240_walnut_crack.WAV" by reinsamba, https://freesound.org/s/65420/, CC BY 3.0 (crunch_candy_19)
- "Walnut4.aif" by jcbatz, https://freesound.org/s/114245/, CC BY 3.0 (crunch_candy_04)
- "sfx-creaks-1.wav" by davilca, https://freesound.org/s/158199/, CC BY 3.0 (creak_01, creak_02)
- "Dropping glass shard 5" by jorickhoofd, https://freesound.org/s/179263/, CC BY 3.0 (tinkle_08)
- "WALNUT_BREAKING_016.aiff" by fridobeck, https://freesound.org/s/234613/, CC BY 3.0 (crunch_candy_17)
- "CracklesAfterCrunch.wav" by zimbot, https://freesound.org/s/244481/, CC BY 3.0 (crunch_candy_02, _07, _12)
- "CowFleckCrunch.wav" by zimbot, https://freesound.org/s/244482/, CC BY 3.0 (crunch_candy_05)
- "Breaking bones.wav" by apolloaiello, https://freesound.org/s/333910/, CC BY 3.0 (crunch_crisp_07, _09, _11)
- "1clack drop 2.wav" by sforsman, https://freesound.org/s/382238/, CC BY 3.0 (soft_thud_02, _03, _06)
- "Footstep_Dirt.wav" by FallujahQc, https://freesound.org/s/403164/, CC BY 3.0 (crumble_powder_tex_01)
