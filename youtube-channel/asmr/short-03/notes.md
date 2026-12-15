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
Line 2: Fully computer-generated 3D animation and synthesized sound, made procedurally.
Line 3: Which material next? Comment below.

Hashtags: #asmr #oddlysatisfying #satisfying #asmrcleaning #shorts

## Pinned comment
Do you peel the film off right away, or leave it on for months? Be honest.

## Payoff
9.60 s: the roll lets go. It rips across the last 15% (the near strip, closest to the lens) in 4 frames: milky -> mirror,
a soft bloom lying ON the lacquer over the last strip, a specular streak that follows the roll, and a 0.15 s gleam that
sweeps the whole slab during the loudest audio. The roll springs off frame-right (gone by ~9.85 s, below y≈1150) and lands
off-frame at 9.95 s. Near-silent breath 9.28-9.60 s (-58 dBFS). A slower mirror gleam follows (9.9-11.3 s).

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
- sound signature: tack crackle + low rustle (density follows peel speed, gentle -4.5 dB sidechain duck), soft bubble tiks with
  a 500-900 Hz body, rip-and-rush release with a long dark body, off-frame roll landing, two soft dowel taps
- master: -15.0 LUFS, TP -2.8, LRA ~7, centroid ~1170 Hz, lr_corr ~0.77; payoff 100 ms RMS -10.9 dBFS vs loudest beat
  event -15.9 (+5.0 dB), payoff is the only sample peak at the limiter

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
