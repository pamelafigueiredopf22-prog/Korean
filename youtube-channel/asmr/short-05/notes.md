# short-05 · Lint-rolling a dusty sage velvet cushion (Object Spa, slate S02)

20.0 s, 60 fps (1200 frames), 1080x1920. Loop: matched hard reset. At 17.2-17.8 the clean cushion slides out left while an
identical dusty cushion slides in from the right. The roller then swoops in from the left and touches down at 18.4, and the
last 1.6 s (stroke 1's first 1.6 s) flows straight into frame 1, picture and sound. No reverse, no "dust drifts back".

## Title options (under 60 characters; rotate the structures)
- (a) `Dusty velvet meets a brass lint roller (tacky ASMR)`
- (b) `What happens when you lint-roll a dusty velvet cushion?`
- (c) `4 stripes, 1 lint roller, a spotless velvet cushion`
- spa variant: `Velvet spa day: one lint roller, every last fibre`

Suggested first upload: (b) (no "ASMR" in it, keeps the channel near half of titles with ASMR).

## Description
```
Tacky lint-roller crackle, velvet sheen flipping stripe by stripe, one slow sheet peel. Headphones on.
Fully computer-generated 3D animation, made procedurally. The sound is real recorded foley (sticky tape, fabric and brush recordings from Freesound), placed frame by frame.
Which material next? Comment below.

Sound effects (CC BY 3.0, https://creativecommons.org/licenses/by/3.0/) from Freesound.org via FSD50K, edited:
"ae.Packaging Tape.aif" by Bunyi - freesound.org/s/45657/
"Despegando cinta transparente (Taking off transparent tape).wav" by cdangels - freesound.org/s/403192/
"Tape!!!" by danehager - freesound.org/s/235708/
"Sticky Tape Unroll and Cut 2.wav" by digifishmusic - freesound.org/s/30653/
"two thumps.aif" by gpenn76 - freesound.org/s/235689/
"strip off duct tape" by lebcraftlp - freesound.org/s/253711/
"Adhesive_Tape.wav" by MaxDemianAGL - freesound.org/s/130042/
"Brush Writing SFX" by runirasmussen - freesound.org/s/178445/
"Putting coat on and off with zippers.wav" by ryanconway - freesound.org/s/260743/
"props duct tape using short pulls mono 8040.wav" by Soundholder - freesound.org/s/425641/
"Tape_Pull_Rip_1.aif" by SunnySideSound - freesound.org/s/66814/
"Tape_Pull_Rip_2.aif" by SunnySideSound - freesound.org/s/66815/
"duct tape.aif" by Tomlija - freesound.org/s/75368/
Other sounds CC0.
```
(Spa short: the "No real objects were harmed" line is dropped, per critic amendment 10. Stylized, not photoreal:
the synthetic-content box is optional; tick it if in doubt.)

## Hashtags (4)
`#asmr #oddlysatisfying #asmrcleaning #satisfyingclean`

## Pinned comment
`Be honest: do you peel the lint roller sheet slowly for the sound, or rip it off in one go?`

## Payoff
12.45 s (62 % of runtime): lift-off after the last pass of the CENTRE stripe (x = +0.43), which ends at z = -1.6, well inside
the far seam, so the roller lifts over velvet. The camera pushes in 5 % about the cushion centre, and all four corner tassels
stay in frame. The roller stops 11.0-11.4 s for a near-silent breath, rolls over the last fluffy clump,
comes to rest at 12.2 (about 250 ms of room tone) and lifts off
(release + 240-300 Hz "thock" + fwump). This is the loudest moment.
12.45-14.0 s is the settled "just right" state: four smooth stripes alternate silvery (with the nap) and deep (against).
The mid payoff is the macro sheet peel, 8.3-10.0 s.

## Beat timings (s)
- 0.0 hook: the roller is about 2/3 down stripe 1 (x = -0.43, toward the camera), with a ~470 px clean deep stripe behind it on an evenly hazy, linty cushion
- 0.9 lift; 2.15 set-down for stroke 2 (x = -1.30, away), the silvery stripe
- 4.7 lift; 5.4 set-down for stroke 3 (x = +1.30, toward the camera), which ends at 7.9
- 8.1-10.3 macro on a soft sweep backdrop: the tab lifts at 8.3, the tacky tear runs 8.65-10.0, and the sheet is released at 10.0
- 10.3 back to overhead; stroke 4 (the centre stripe) is under way. Breath 11.0-11.4; at rest 12.2-12.45. PAYOFF lift-off at 12.45. The roller glides out low to the left by 13.9 (its shadow fades out as it leaves)
- 13.55-17.15 walnut clothes brush: touchdown at 14.0, then one slow arc 14.0-16.6 leaves a narrow silvery curved band, and the brush lifts off to the right
- 17.2-17.8 matched hard reset (cushion swap). 17.75-18.4 the roller swoops in low from the left (shadow faded in over the last 0.3 s)
- 18.4-20.0 is stroke 1's first 1.6 s (state at t - 20), which flows into frame 1

## Sound
v3 (Dec 16, owner: v2 "too loud, dirty, not a clean and satisfying sound"; the warm tone-filter test on short-04 was
"the right direction"): re-scored at the source (`sound.py`; v2 kept as `sound_v2.py`). Only clean grade-A foley
(`foley_clean`), one clean sample per contact + at most one quiet body, no grain swarms, each sound pitched down and
warmed (low shelf, 3.3 / 5.5 kHz cuts, soft top) before mixing, no saturation / compressor, mastered with master_v3.sh
(-16 LUFS). Rolling = a soft, dark tacky peel texture (tape_peel_tex_04 steady stretch) over a velvet-nap whisper
(brush-on-canvas), both following roller speed; 18 single tack ticks on the clearest pick-ups (threads first) instead of
1899; seams = small round knock; set-downs = soft cushion thud; lifts = one warm tape pull. Macro peel = the same tacky
texture + sparse ticks, release = its fast-rip burst. PAYOFF 12.45 = the full "Tape!!!" pull + a low velvet "whumpf"
80 ms later (loudest moment). Brush = soft brushing texture following the brush; reset = two faint slides + one settle.
Every gap is digital silence. The v2 description below is kept for history.

v2 (Dec 16, owner feedback "sounds fake/synthetic", "not very quiet in the background"): re-scored with REAL recorded
foley (`sound.py`, from `asmr/foley/` via `foley.py`). The synthesized v1 score is kept as `sound_synth.py`.
- Rolling (4 strokes): a granular stream of real tape-peel crackle (steady regions of tape_peel_tex_01/03/05) whose
  grain density (up to 70/s) and level follow the roller speed from `track.z`, plus a soft real velvet/hand-rub layer
  (fabric_rub_tex_03, HP 300 Hz). One real tack tick per picked-up lint piece (1899 `snd.picks`, short slices of
  tape_peel one-shots; fluff = fabric-rub crinkle, threads = thin tape rip), placed at the lint's own x.
- Sheet seam, once per turn: dull soft thud + tacky tick. Set-downs: soft felt-dull thud + fabric + tack tick.
  Lift-offs: a real tape release (tape_peel long one-shots) + tick.
- Macro peel 8.3-10.0: tab separation ticks, then real peel crackle grains (tape_peel_tex_01/03/04) whose density
  (up to 110/s) follows `track.peel` speed, thin tape-rip accents, and the release (tape rip + tick + plastic flutter).
- Breath 11.0-11.4 and rest 12.2-12.45: digital silence. PAYOFF 12.45: long sellotape release + slow peel burst +
  tape rip + second release + velvet rub + cushion thud, with a synthesized 56->42 Hz sub-bass weight (the only synthesis).
  The roller's exit glide is airborne and silent.
- Brush 14.0-16.6: soft fabric rub/brush grains following the brush speed and x, bristle flicks ~3/s, touchdown thud, lift-off rub.
- Reset 17.2-17.8: two quiet fabric slides moving L and R, settle thud and a few lint ticks. Swoop: silent, until the set-down at 18.4.
- No bed, no room tone: every sample tail is gated, grains end <= 60 ms after the motion stops, and an activity gate from
  events.json makes every gap digitally silent. Pan from on-screen x, |pan| <= .4; side trimmed to 85 % for mono safety.

## Variation log fields
tool: lint roller + clothes brush · material: velvet (fabric) · accents: sage velvet, walnut, brass on bone/travertine ·
camera: overhead 70 deg, key 47 deg camera-left (5 % push-in on the payoff) + low macro · beats: 4 stripes, sheet peel, brush swirl, cushion-swap reset · sound: tacky crackle / peel / brush.

## Changelog
### Round 3: final fix pass (after QC visual 6 / sound 7.5)
Visual
- Cushion form: removed the stacked AO that made the cushion read as a tray. The height AO now acts only in the last cm into the seam (0.85 floor),
  the wrap AO is 12 % over 3 cm (was 26 % + 10 % over 9 cm), the rr4 falloff is 8 % (was 20 %), and the diagonal key gradient is .8-1.0. The dome carries its own volume.
- Key light: KEYDIR (-7, 3.5, 2.6) -> (-5.5, 7, 3.5), about 47 deg, camera-left. The shadow camera is refit to the visible table plus casters
  (L -6.6 / R 7.4 / T 6.0 / B -4.5, near 3.5, far 15.5) with a PCF radius of 4. Intensity 3.4 -> 2.75, because the higher key hits the table about 1.7x more directly.
  Dark-stripe floor: mix(.5, 1.75, gK) -> mix(.68, 1.6, gK).
- Baked AO blobs fixed. BLOB drew black on a transparent canvas, but alphaMap reads the green channel, so every contact blob had been
  invisible. It now draws white on opaque black. With a key-offset soft blob, the cushion's table shadow is a soft band of about 80-100 px to the
  right plus a thin contact edge all round. No 'elephant' outline.
- Lanes (plan.py): outer x = +-1.30, inner +-0.43, far ends z = -1.95, near ends +2.0. No lint within 0.25 of the seam and none outside
  the outer lanes' reach (|x| <= 1.75), so no piece is left behind. The stripe's back end reaches toward the seam and fades in over
  the first cm of travel. Last patch at x = +0.43.
- Macro velvet: the pile is sampled at 2.6x frequency, a fine isotropic pile octave (about 2 px cells) dominates the anisotropic streaks, and the sheen
  uses the perturbed normal with graze exponent 1.5 plus a 0.25 fresnel sheen in the light tint. Macro lint: 72 % (was 66 %) of the picked-up
  sheet lint is hidden, and the hidden instances are sorted last and cut with InstancedMesh.count (they used to be drawn at scale 0).
- Brush band: the arc radius is 3.04 (was 3.26). The dark sliver came from the band's inner edge running tangent to the stripe-1/4 boundary at x = 0
  (two half-blends overlapping), not from a nap flip. The edge is softer (.09 feather) with three gentle wobbles, and the pressure eases off over the last 15 % of the arc.
- Roller grounding: a table AO blob follows the roller (opacity .5 x (1 - lift / .5)). The velvet contact AO now broadens with lift instead of
  switching off at 0.12, so the swoop stays grounded while the real shadow is faded. When airborne, the roll axis levels out instead of following the corner slope.
- Set dressing: eucalyptus leaves cupped about 20 deg with a curled tip and three twist variants; the softer PCF and higher key give short, soft leaf shadows.
  Towel end: a deeper spiral normal and a slightly different cream for each wrap.
Sound
- Breath: stroke 4 comes to rest at 12.2 (decelerating over about 12.0-12.2) and the rolling layers are gated to zero over 12.15-12.2, giving 260 ms
  below -40 dB (50 ms RMS) before the payoff lift at 12.45.
- Headroom: brush touchdown -4 dB; set-down fwumps and ticks a further -2 dB; last-pass boost +45 % -> +20 %; last-pass pick boost 1.8 -> 1.45.
  Every other event is now at least 3.7 dB under the payoff (50 ms RMS: payoff -11.3, brush touchdown -15.3, set-down 2.15 -15.4, loudest other -15.0 at 11.79).
- Tonal line: crackle ring frequencies are log-uniform over 900-3400 Hz (were uniform 700-3400), and the seam knock rings at 520-900 Hz with +-8 % per knock (was 620-760).
  The 640-700 Hz band now sits at -0.2 to +0.8 dB against the local median (was +2.1, with a +4.4 dB peak at 662 Hz).
Bench (encode ms; A/B means of two interleaved runs, original vs round 3, at load average 7.5-10.7 from a parallel render):
0.3 s 2063 -> 2108, 9.3 s macro 2614 -> 2421 (-7 %), 12.45 s 1858 -> 1885. qc.py: -15.0 LUFS, TP -2.6, LRA 9.2, centroid 1930 Hz,
L/R corr 0.43, mono loss -1.46 dB, loudest at 12.51 s, edges -17.2 / -19.0 dB.

### Independent audit pass (Dec 16)
- Loop seam: master.sh's alimiter delays by 47 samples and starts audio.wav with 47 zeros (a 1 ms hole at the loop point). raw.wav is now advanced by 47 samples with a 3 ms dip either side of the seam, so the seam is continuous and events stay sample-locked.

## Sound credits
Sound v3 (Dec 16) uses only the cleaned library `asmr/foley_clean/` (denoised, grade A; FSD50K / Freesound), from 10 CC0
sources + the 8 CC BY 3.0 sources below (see `foley/LICENSES.csv` and `foley_clean/index.json`; the exact files are listed
in `build/foley_used.json` -> `used`). Edited: trimmed / excerpted, chained with crossfades, re-pitched by resampling, EQ,
level. No synthesis.
- "ae.Packaging Tape.aif" by Bunyi, https://freesound.org/s/45657/, CC BY 3.0 (tape_peel_08)
- "Store_Crinkling Bag3.mp3" by CGEffex, https://freesound.org/s/89580/, CC BY 3.0 (rustle_plastic_15)
- "Tape!!!" by danehager, https://freesound.org/s/235708/, CC BY 3.0 (tape_peel_20, tape_peel_tex_01)
- "two thumps.aif" by gpenn76, https://freesound.org/s/235689/, CC BY 3.0 (soft_thud_13)
- "Adhesive_Tape.wav" by MaxDemianAGL, https://freesound.org/s/130042/, CC BY 3.0 (tape_peel_17)
- "Small Thuds" by Nightflame, https://freesound.org/s/397601/, CC BY 3.0 (soft_thud_10)
- "Brush Writing SFX" by runirasmussen, https://freesound.org/s/178445/, CC BY 3.0 (fabric_brush_01, fabric_brush_02)
- "duct tape.aif" by Tomlija, https://freesound.org/s/75368/, CC BY 3.0 (tape_peel_03)
