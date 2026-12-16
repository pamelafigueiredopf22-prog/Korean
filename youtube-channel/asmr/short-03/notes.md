# short-03 — Peeling the factory film off a glossy slab (S03, Object Spa)

Length 15.0 s, 60 fps (900 frames), 1080x1920. Loops: the new film settles centre-first, its far-left corner curls into a
new roll and the peel eases back to the frame-1 speed, so the last frame matches frame 1 (audio edges -17.1 / -17.0 dB).

## Title options (rotate patterns, < 60 chars)
1. The slowest, cleanest film peel you'll ever hear
2. Spa day for a glossy slab: peeling the factory film
3. That first peel off brand-new lacquer (ASMR)
4. Wait for the gleam after the film lets go
5. Factory film vs. mirror finish: one long peel

## Description
Line 1: Slow, crackly film peel off a mirror-gloss slab, then one clean release. Headphones on.
Line 2: Fully computer-generated 3D animation (CG). The sound uses real recorded foley (film and tape peels, pops, taps; Freesound, CC0 / CC BY 3.0, credits below).
Line 2b (paste under the hashtags): the CC BY credits from "## Sound credits" below.
Line 3: Which material next? Comment below.

Hashtags: #asmr #oddlysatisfying #satisfying #asmrcleaning #shorts

## Pinned comment
Do you peel the film off right away, or leave it on for months? Be honest.

## Payoff
9.60 s: the roll lets go. It rips across the last 15% (the near strip, closest to the lens) in 4 frames: milky -> mirror,
a soft bloom lying ON the lacquer over the last strip, a specular streak that follows the roll, and a 0.15 s gleam that
sweeps the whole slab during the loudest audio. The roll springs off frame-right (gone by ~9.85 s, below y≈1150) and lands
off-frame at 9.95 s. Breath 9.28-9.60 s: true digital silence after a 60 ms peel fade. A slower mirror gleam follows (9.9-11.3 s).

## Beat timings (s)
- 0.0 frame 1: the roll is already turning at the far edge (peel ~.24 units/s from frame 1), on the frame's centre line (peel line at ~x 450-540, y ~680)
- 0-9.28 the film (18 deg tilted peel line, far-left -> near-right) winds onto a roll riding just behind the peel line:
  flat film -> short curved web -> roll (outer wrap + milky inner wraps + spiral end caps + the wound clay pull tab as a short
  clay core at the left end). R = sqrt(R0^2 + A*THK/pi).
- bubbles flatten as the peel line reaches them: 1.68, 2.18, 3.05, 4.28, 5.23, 7.43, 8.28, 8.75
- 3.48 / 5.77 the peel line climbs onto / off the brass medallion (double tack click)
- 6.35-6.80 big bubble swells; 6.80 it collapses in 3.5 frames right at the peel line (a thin fresnel ring spreads to 1.2r
  over 6 frames, then 8 short curved radial wrinkles between 0.5r and 0.95r)
- 9.0-9.28 fast run; 9.28-9.60 breath (roll clings, trembles); 9.60 PAYOFF; 9.95 roll lands off-frame right
- 10.0 dowel glides in; taps 10.7 and 11.5 on bare lacquer (reflected in the mirror, contact AO dot)
- 12.35 fresh film floats down from 0.33 above; 13.05-13.55 settles centre-first; 13.55-15.0 the corner curls up and the peel restarts

## Variation log
- pillar: Object Spa; object: lacquer slab (coral to magenta to violet) with brass medallion
- camera: 22 deg FOV, 24 deg elevation, -4 deg yaw (+2.5 deg drift after the payoff), 2.5% push-in then back
- palette: limestone table, travertine tray, clay pull-tab core, sage eucalyptus, terry towels
- sound signature (v2, real foley): granular real tape-peel crackle (density/level follow peel speed, travels with the peel
  front, -9 dB duck around bubbles/medallion), real bubble-wrap/blister pops + tack ticks, double tack click + muted brass on the
  medallion, real tape rip x2 + sellotape release + peel-grain sweep + film whip over a 52 Hz synth sub (payoff), real soft
  thud for the off-frame roll landing, real wood-on-wood dowel taps, true silence between beats
- master (v2): -15.0 LUFS, TP -2.1, LRA 5.6, centroid ~3680 Hz, lr_corr ~0.60; payoff 100 ms RMS -11.7 dBFS vs -13.9 for the
  loudest other moment (the 9.2 s fast run), loudest at 9.65 s; every gap >= 150 ms is digital silence

## Changelog: round 4 (fix pass after QC visual 6 / sound 6.5)
Audio
- 9.80 s click fixed: the payoff body ring was truncated by a .2 s buffer. It now has a .6 s buffer and a 25 ms raised-cosine fade. The body
  is no longer a single "boop": 3 inharmonic partials (1, 1.37, 2.09), a 1.3%-detuned twin and 150-500 Hz noise (80 ms decay).
- Other clicks removed at the source: the hard gate into the breath (now 40 ms soft edges, and crackle grains fade with the gate), the big
  bubble's swell ending at full level, truncated soft_tik and dowel-tap buffers, and instant noise onsets on the taps, the 13.05 flap,
  the squeeze crackle and the roll landing. Click scan (2nd-derivative peak per 2 ms vs the median over the surrounding 100 ms): max 6.9x, limit 8x.
- Bus limiter: 12.6% of samples went to 0.0%. The peel bed is 2 dB lower (-1.7 dB vs the events, -1.0 dB vs the payoff after mastering).
  Its rustle noise is soft-clipped at 3 sigma, its flutter capped at 1.25 and made periodic (loop seam), and it eases at high speed and with
  a pan-law compensation (the near ear no longer gets +2.5 dB when the front is hard left). The restart fades in over .3 s. The limiter
  threshold is pinned to the round-3 bed reference (-29.9 dBFS). Bubbles, medallion, taps, the roll landing and the restart lift are
  trimmed to sit under it.
- Tack ticks over the bed (40 ms RMS vs the preceding 300 ms): bubbles +4.7 dB, medallion +6.0, big bubble +6.1.
- The payoff's rip grains and onset rings are soft-clipped and lowered, so the master limiter no longer pulls the whole payoff down.
  raw.wav is written at a fixed bed level (-36 dBFS) instead of being peak-normalized, so the payoff's crest no longer moves the events
  into master.sh's compressor.
Visual
- Big-bubble creases: the 5 crossing lines (pentagram) are replaced by 8 short curved radial wrinkles, each 0.5r..0.95r, none through the centre.
- Hero roll: an opaque milky film mass (inner alpha .7-.8, #efece8, depth-writing), fine wound-layer lines and lengthwise banding that
  turn with the winding angle, a subtle fresnel. Opaque spiral end caps (alpha .86, darker grooves). Only the outer wrap stays translucent.
- Medallion: brushed brass #b08d57, metalness 1, effective roughness ~.3 (circular ring roughness/bump map), anisotropy .6, no clearcoat.
- Film: roughness .42, alpha .40, mirror through the film ~15% (was 40%), so the peeled strip snaps crisper.
- Frame 1 moves: peel front .24 units/s at t=0 (was .14) via plan.py keys, eased back to the old pace by 2.2 s; the loop restart targets the same speed.
- 9.80: the released roll flies on a steeper path and hides at 0.17 s (was 0.26 s); its AO decal no longer stays behind.
- 13.3 halo: the settle profile is C1-smooth (no slope kink), with .018 lift and the settle front at ~15% cover contrast.
- 12.7: the falling sheet starts lower (.19), sags at the centre and ripples, and its edge curl is cut to .02, so it no longer covers the props.
- Slab sides: the gradient runs down the faces, 15% desaturated, less darkened, with a low env strip for a clearcoat reflection.
- Towels: velvety terry on all faces (sheen roughness .8, stronger terry normal, plush lumpy silhouette, thick-layer spiral caps
  with bump). The flap's flat strip on the table (the glassy sliver) is gone.
- Perf (in order): no shadow casting from the towels or eucalyptus; towel meshes merged (8 draws to 3), eucalyptus leaves merged
  (1 draw per sprig); film grid 220 x 120 (was 300 x 230). Mirror MSAA 4x to 2x: 0x showed serration under the roll, 2x shows none.
  The film is drawn single-pass and skipped in the mirror pass unless it is falling. The shadow map is redrawn only while the dowel
  is on screen. Interleaved min-of-3 bench under load ~9: short-03 4.17 s vs short-02 4.10 s per frame (1.02x).
- Remaining: the payoff stands +3.8 dB over the loudest beat (round 3 +5.1; traded for +2 dB tack-tick contrast).

## Changelog: round 5 (Sound rules v2: real foley, quiet background)
- sound.py rebuilt on real recorded foley (old synth score kept as sound_synth.py); see its docstring for layers per beat.
- Audit pass: fall flutter and settle are soft continuous real-rustle textures (no isolated ticks), rasp grains soft-limited,
  bubble samples cycle without repeats, payoff denser and peel -1 dB, raw.wav at -23 dB so master.sh's compressor spares the payoff.
- Verified after mastering: all 16 key events onset within +-4 ms of events.json; gaps (9.34-9.60, 10.20-10.70, 11.0-11.5,
  11.8-12.45) are digital silence (< -71 dBFS 50 ms RMS); click scan max 6.99x (limit 8x), loop seam 6.99x, -0.2 dB step.

### Independent audit pass (Dec 16)
- The RMS-normalized granular peel lifted the recordings' quiet handling-rumble stretches: the peel bus had 28% of its energy < 200 Hz and 25% at 200-500 Hz (centroid 1.3 kHz against 2-7 kHz for the source peels). A circular 400 Hz high-pass on the peel bus removes the mud and the bus low-pass opens from 8 to 10 kHz: peel-section centroid 2.5 kHz, < 200 Hz 1%, 4-12 kHz 19%. Payoff margin +4.1 -> +6.9 dB.
- Loop seam: master.sh's alimiter delays by 47 samples and starts audio.wav with 47 zeros (a 1 ms hole in the peel at the loop point). raw.wav is now advanced by 47 samples with a 3 ms dip either side of the seam.

## Sound credits
Sound v2 (Dec 16) uses real recorded foley from `asmr/foley/` (FSD50K / Freesound; 19 CC0 sources + the 11 CC BY 3.0
sources below, see `foley/LICENSES.csv`; the exact files are listed in `build/foley_used.json` -> `used`). Edited:
trimmed, resampled/re-pitched, granulated, EQ, level. The only synthesis is the sub-bass weight under the payoff.
- "Sellotape Dispensed.MP3" by Percy Duke, https://freesound.org/s/23633/, CC BY 3.0 (tape_peel_13)
- "candy wrapper crinkle big A.wav" by volivieri, https://freesound.org/s/37172/, CC BY 3.0 (rustle_plastic_tex_05)
- "ae.Packaging Tape.aif" by Bunyi, https://freesound.org/s/45657/, CC BY 3.0 (tape_peel_06)
- "Tearing tape 01 090420.wav" by LG, https://freesound.org/s/71435/, CC BY 3.0 (tape_tear_06)
- "duct tape.aif" by Tomlija, https://freesound.org/s/75368/, CC BY 3.0 (tape_peel_01)
- "Store_Crinkling Bag2.mp3" by CGEffex, https://freesound.org/s/89579/, CC BY 3.0 (rustle_plastic_tex_02)
- "Adhesive_Tape.wav" by MaxDemianAGL, https://freesound.org/s/130042/, CC BY 3.0 (tape_peel_17)
- "Tape!!!" by danehager, https://freesound.org/s/235708/, CC BY 3.0 (tape_peel_20, tape_peel_tex_01)
- "strip off duct tape" by lebcraftlp, https://freesound.org/s/253711/, CC BY 3.0 (tape_peel_tex_05)
- "MEDICINE_ Popping Pills out of Package Cracking Plastic Package(SFX).wav" by GuntherDorksen, https://freesound.org/s/328063/, CC BY 3.0 (pop_small_06, pop_small_07)
- "props duct tape using short pulls mono 8040.wav" by Soundholder, https://freesound.org/s/425641/, CC BY 3.0 (tape_peel_05, tape_peel_tex_03)
