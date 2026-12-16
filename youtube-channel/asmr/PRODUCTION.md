# ASMR Shorts: production contract

Every short lives in `asmr/short-NN/` and follows the same contract, so any short can be built,
checked and rendered the same way. `short-02` (heavy ball, 3D) is the reference implementation.

## Files in a short
| File | Job |
|---|---|
| `plan.py` | Decides the timeline: when every contact, break, pop, cut and piece landing happens. Writes `events.json`. |
| `events.json` | The single source of truth. Must contain `fps` (60) and `duration` (seconds). |
| `short.html` | three.js scene. Reads `events.json`. Exposes `window.ready` (a Promise) and `window.render(t)`, a **pure function of t** that draws the final frame (3D + any text) into `<canvas id="c" width="1080" height="1920">`. |
| `sound.py` | Builds `build/raw.wav` from `events.json` with `../synth.py` (use `place`, `place_wide`, `micro`, `grains`, `snap`, `pop`, `crunch`, `glass_crack`, `tinkle`, `tiny_tick`, `wet_clicks`, `warmth`). |
| `notes.md` | Title, description, hashtags, pinned comment, what is satisfying about it. |

## Commands
```bash
asmr/make.sh short-NN --snap 0.5,4,9.2   # build plan + audio, then still frames into short-NN/build/snaps/
asmr/make.sh short-NN                    # full render -> asmr/short-NN.mp4  (CPU heavy: ~3 s per frame)
```
Only one full render may run at a time on this machine (4 cores, software GL).

## Technical rules
- 1080x1920, 60 fps, 15-30 s. Import three via the importmap used in short-02.
- `render(t)` must not depend on the previous frame (frames render out of order in 4 workers).
  Seed every random number. Any physics is precomputed in `plan.py` or analytic in `t`.
- Render budget: a frame must render in about 2.5 s or less in the headless SwiftShader browser.
  Avoid more than two transmission materials on screen; keep shadow maps at 2048 or below.
- Every visual event that makes a sound must come from `events.json`, so audio and picture stay sample-locked.
- No copyrighted audio, fonts, logos, characters, or a recreation of another creator's signature video.

## Sound rules (ASMR, not action movie)
- Close, dry, detailed: tiny room (`reverb(mix<=.06, tau<=.03)`), no big booms, no sub-bass thumps.
- Every contact gets a sound; every falling piece gets a small landing tick.
- Binaural: place sounds where they are on screen (`place(mix, x, at, pan)`), textures with `place_wide`.
- Leave breathing room: short quiet moments before the big satisfying hit.
- Master: `make.sh` applies gentle compression and master.sh brings it to about -15 LUFS, true peak about -1 dB.

## Quality gate (all must pass before a render)
1. Snaps at the hook (t≈0.3), every key beat, and the last frame look premium: clean materials, no z-fighting,
   no clipping geometry, no flat grey, nothing important cut off by the frame or covered by text.
2. The first second shows the satisfying action already in motion (no slow intro).
3. Audio: no clipping, integrated loudness -15 ±1 LUFS, true peak ≤ -0.5, every event audible, L/R correlation 0.2-0.9.
4. Ending loops cleanly into the start, or holds on a calm "finished" shot.

## Tools
- `node asmr/bench.js asmr/short-NN 2,8,14` (with `NODE_PATH=$(npm root -g)`): milliseconds per frame. The "encode" number is the real GPU cost; keep it under ~2500 ms.
- `python3 asmr/qc.py short-NN`: loudness, true peak, centroid, L/R correlation, mono loss, loudest moment, edge levels, and (after a render) loop SSIM.
- Read `CHANNEL.md` (style and sound bible), `SLATE.md` (ideas with critic fixes) and `RESEARCH.md` before building.

## Sound rules v2 (owner feedback, Dec 15)
Owner verdict on the synthesized audio: "sounds fake/synthetic, not crunchy/crisp enough, doesn't match the action" and "it's not very quiet in the background".
- Every primary contact sound is REAL recorded foley from `asmr/foley/` (licensed CC0 / CC-BY, see foley/LICENSES.csv), loaded with `foley.py`, onset sample-locked to the event frame from events.json, varied per hit (sample, pitch, gain).
- Material match is mandatory: candy = crisp crunch, thin glass = crackle + tinkle, chalk = dry snap + crumble, film/tape = tacky peel, fabric = soft brush, felt = dull thud.
- Quiet background: no hiss, noise bed, hum or drone. Room tone is optional, ≤ -66 dBFS. In every gap ≥ 150 ms the 50 ms RMS must be below -55 dBFS after mastering. Textures play only while something moves.
- Synthesis is allowed only for sub-bass weight under the payoff.
- Credit CC-BY clips in notes.md under "## Sound credits".

## Sound rules v3 (owner feedback Dec 16: "too loud, dirty, not clean and satisfying")
Owner's reference: a screen recording of top trigger-ASMR channels (close-mic tapping, scratching, squishy
textures on Tascam / binaural mics). Measured against our v2 shorts:

| | energy < 500 Hz | 500 Hz-2 kHz | 2-6 kHz | 6-12 kHz | level spread p90-p10 |
|---|---|---|---|---|---|
| reference (3 segments) | 81-95 % | 3.5-11.5 % | 0.4-5 % | 0.3-2 % | 8-16 dB |
| our v2 shorts | 18-42 % | 32-47 % | 17-25 % | 2.5-10 % | 4.5-30 dB |

We put ~5-50x more energy in 2-6 kHz (the band the ear hears as loud and harsh) and far too little warm low end.
Rules v3, on top of v2:
- Warm, soft, close-mic tone: most energy below 500 Hz (target >= 60 %), 2-6 kHz <= 6 %, 6-12 kHz <= 3 %.
  Detail comes from soft, clean high-frequency texture at low level, not from bright attacks.
- Only clean recordings (foley_clean grade A); one clean sample per contact plus at most one quiet body layer.
  No grain swarms of noisy clips.
- No saturation or soft clipping anywhere. No bus compressor. Master to -18 LUFS integrated (owner-approved test level; at -16 the limiter took up to 6.7 dB off payoffs), true peak <= -2 dBTP
  measured after AAC encoding, LRA 8-14.
- Proximity: a gentle low-shelf boost (+3 to +6 dB below 200 Hz) on contact sounds, so it feels like the mic is touching the object.
