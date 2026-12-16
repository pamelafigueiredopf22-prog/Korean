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
Paste the CC BY lines from "## Sound v3: clean, warm, few (Dec 16)
Owner verdict on v2: "too loud, dirty, not a clean and satisfying sound". Approved direction (short-04 tone test, "It is
indeed the right direction"): warm low end, tamed 2-6 kHz, quiet highs. v3 does that at the source, per clip, instead of
a filter over the mix. `sound_v2.py` keeps the v2 score unchanged. `sound.py` now uses only `foley_clean/` grade A
(`foley.load_clean`), one primary + at most one body layer per contact, no grain swarms, no saturation / soft clip /
bus compressor, and is mastered with `master_v3.sh` (-16 LUFS, limiter as safety net). Every clip has its own EQ:
90 Hz HP, +4..+6 dB shelf at 180-220 Hz, -7..-12 dB bell at 3.2-3.5 kHz, high shelf cut at 7 kHz, gentle LP.

| beat | layers (grade A, foley_clean) |
|---|---|
| crazing (8 crack spans) | 3 ticks per span (24): crack heads of crunch_crisp 11 / 09 / 16 and snap_brittle 17, 25-30 ms, pitched down 3-5 semitones, -35 to -30 dB, rising toward the snap |
| 8 snaps | primary: snap_brittle 17 (chalk writing), 19 (chop), 03 (lettuce), 15 (branch), 12, pitched down 1.5 st (2.5 st for the 3-part splits). Body: one dirt-crunch burst from crumble_powder_tex_01 (the powdery crumble), pitched down 2-3 st, held ~0.2 s by a gain ride, then faded |
| press creak (4 big snaps) | creak 15 / 12, LP 1.6 kHz, 0.2 s before the snap, -36 dB |
| 30 of 36 landings | one warm wood knock each (wood_tap 15 / 20 / 03 / 01 / 18, single smooth decays), pitched by piece size, LP 5 kHz edge / 3.5 kHz flat; flat hits -3 dB, hits under a snap -4 dB |
| 20 of 244 crumbs | one 40 ms grain each (crumble_powder 07 / 03 / 02, pitched down 2.5-4.5 st), at least 160 ms apart before the payoff |
| 8 bites | primary: snap_brittle 19 / 03 / 17 / 12 pitched down 5 st. Body: metal_knock_soft 14 (metal tube on carpet) for the 4 first steel touches, soft_thud 07 / 12 / 13 for the others. A bite within 120 ms of another hit is 3 dB softer |
| 10 grind moves | primary: one dirt-crunch burst (crumble_powder_tex_01), pitched down 2 st, held for the move and following the stamp speed, gone ~0.2 s after the move. Body: a quiet snap_brittle 17 / 03 crack pitched down 6 st (-9 dB). Holds are silent |
| breath 10.80-11.17 | digital silence |
| **payoff 11.17** | primary: crunch_crisp 13 (nutshell crush) pitched down 7 st. Body 25 ms later: the fullest dirt-crunch burst of tex_01 pitched down 3 st, held 0.38 s while the stamp drives, then a 0.2 s fade |
| powder fans 11.26-12.0 | fabric_rub_tex_03 (hand rub), two slices L/R, LP 1.8 kHz, 40 ms in, 0.25 s decay |
| release 13.34 | creak 15 (LP 1.6 kHz) + a small tex_01 crumble (-6 dB) |
| tray slide 16.09-17.94 | fabric_rub_tex_03, LP 1.3 kHz, level = tray speed, panned R to L |
| contact 19.15 | snap_brittle 17 (80 ms, pitched down 3 st) + metal_knock_soft 14 (-4 dB) |

**Gate:** tone.py `<500Hz 81.1%  0.5-2k 16.5%  2-6k 1.9%  6-12k 0.4%  AAC truepeak -3.5 dBTP  -> PASS`.
qc.py: -16.2 LUFS, true peak -3.6 dBTP, LRA 10.3 LU, centroid 2112 Hz, L/R correlation 0.80, mono loss -0.45 dB,
loudest moment 11.24 s (payoff; 400 ms momentary -10.4 LUFS vs -12.4 for the loudest other moment).
Limiter gain reduction (master_v3.sh): payoff 4.7 dB peak, snaps median 2.2 / max 3.3, bites median 1.7 / max 3.1,
landings median 0.9, release and contact 0.
**Gaps:** all 10 gaps of 150 ms or more are digital zero after mastering (incl. 10.80-11.17, 12.02-13.33, 13.78-15.03,
17.75-19.14). **Sync:** all 59 primary onsets (8 snaps, 30 landings, 8 bites, 10 grind moves, payoff, release,
contact) are within +-1 frame of events.json in solo renders through the master limiter (attack peak within
-1.7..+6.5 ms, the release creak +13 ms). **Clicks:** 2 ms second-derivative scan outside intended onsets: max 7.5x the
local median (limit 8x), 0 blocks over; every clip starts and ends at true zero.

## Sound credits
Sound v3 (Dec 16) uses only cleaned grade-A clips from `asmr/foley_clean/` (FSD50K / Freesound; licences in
`foley/LICENSES.csv`, files listed in `build/foley_log.json` -> `used`): 16 CC0 files and the CC BY 3.0 sources below.
Edited: trimmed, re-pitched, EQ, gain envelopes, level. No synthesis.
- "Footstep_Dirt.wav" by FallujahQc, https://freesound.org/s/403164/, CC BY 3.0 (crumble_powder_tex_01)
- "Breaking bones.wav" by apolloaiello, https://freesound.org/s/333910/, CC BY 3.0 (crunch_crisp_09, crunch_crisp_11)
- "lunch_of_monster03(bones).mp3" by Taira Komori, https://freesound.org/s/216919/, CC BY 3.0 (crunch_crisp_16)
- "LETTUCE_SNAP_CRUNCH_LONG_002.wav" by JoelAudio, https://freesound.org/s/135462/, CC BY 3.0 (snap_brittle_03)
- "219 - Acoustic Memory - Snaps_02.wav" by AcousticMemory, https://freesound.org/s/371663/, CC BY 3.0 (snap_brittle_12)
- "two thumps.aif" by gpenn76, https://freesound.org/s/235689/, CC BY 3.0 (soft_thud_07, soft_thud_13)
- "Drawer-Wooden-Empty-Close-03.wav" by D W, https://freesound.org/s/152304/, CC BY 3.0 (wood_tap_20)
