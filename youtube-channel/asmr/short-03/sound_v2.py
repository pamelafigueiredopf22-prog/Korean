"""Close-mic ASMR soundtrack for short-03 (peeling the factory film off a lacquered slab), from REAL recorded foley.

Round 5 (owner: "sounds fake/synthetic, not crunchy/crisp enough, doesn't match the action", "not very quiet in the
background"). Every audible contact is a recorded Freesound/FSD50K sample from ../foley (CC0 / CC-BY 3.0), placed with
foley.place_sample so its 5 ms onset lands on the event's sample (round(t*48000)) from events.json. The old synthesized
score is kept as sound_synth.py.

Beats
- the peel (0-9.28 and 13.55-15, continuous across the loop seam): granular re-synthesis of real tape-peel recordings
  (fine tack grains + coarser crackle grains + sparse real tack releases), density and level follow the peel-front
  speed from events.json; it travels with the peel front (front_pan). Fades out within 60 ms when the peel stops.
- 9 trapped bubbles: a real small pop (bubble wrap / pill blister) + a tack tick, scaled by the bubble size 's'.
  The big one (6.80) swells with faint real film crinkle and collapses with a layered pop + soft air thump.
- the medallion (3.48, 5.77): a double real tack click (28 ms apart) + a very muted brass knock.
- breath 9.28-9.60: true digital silence.
- PAYOFF 9.60: real tape rip x2 + sellotape release + a dense burst of real peel grains sweeping across the last strip
  + a plastic film whip + a crisp pop accent, over a synthesized sub-bass weight (the only synthesis in the short).
- the roll flies off frame-right (a short real film flutter) and lands off-frame at 9.95 (real soft thud + crinkle).
- dowel taps 10.70 / 11.50: real small wood-on-wood taps (+ a low wood body layer), different pitch each.
- the reset: a faint, soft real-rustle texture while it floats down (level follows the fall, gone 30 ms before the
  landing), a soft real thump + crinkle as it lands (13.05), a soft real-rustle settle texture + 5 tiny crinkles as air
  squeezes out (13.05-13.55), a real tack lift as the corner curls (13.55).
- no room tone, no bed: silence between events is digital zero (every sample tail is gated to zero).

Round 5b (audit, Dec 16): verified after mastering (gaps < -55 dBFS, sync, clicks). Fall flutter and settle rebuilt as
soft continuous real-rustle textures (the sparse crisp grains read as isolated ticks in the near-silence); rasp grains
soft-limited at 4x RMS (the odd recording spike made 2 ms click-scan hits); bubble pops / tack ticks cycle without
repeats; payoff denser (soft clip 1.15x) and the peel bed -1 dB so the payoff stays the loudest moment; raw.wav 23 dB
under the target so master.sh's compressor spares the payoff; build/stem_events.wav = primary contact layers only.
"""
import json, os, sys
import numpy as np
import soundfile as sf
from scipy import signal

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'foley'))
import foley as F  # noqa: E402

ev = json.load(open(os.path.join(HERE, 'events.json')))
SR = F.SR; FPS, DUR = ev['fps'], ev['duration']
N = int(round(DUR * SR)); NT = N + 11 * SR          # overflow past DUR is folded back onto the head (loop seam)
rng = np.random.default_rng(303)
U = lambda a=0.0, b=1.0: float(rng.uniform(a, b))
USED = set()
LOG = []                                             # (beat, t, files) for the report


def load(cat, i):
    """i is 1-based like the file names (cat_NN.wav)."""
    rel = f'{cat}/{cat}_{i:02d}.wav'
    USED.add(rel)
    return F._read(rel)


def load_rel(rel):
    USED.add(rel)
    return F._read(rel)


def sos(kind, fc, order=2):
    return signal.butter(order, fc, kind, fs=SR, output='sos')


def lp(x, fc, order=2): return signal.sosfilt(sos('lowpass', fc, order), x).astype(np.float32)
def hp(x, fc, order=2): return signal.sosfilt(sos('highpass', fc, order), x).astype(np.float32)


def repitch(x, cents):
    """resample by cents (onset re-anchored to 5 ms, exactly as foley.vary)."""
    ratio = 2 ** (-cents / 1200)
    y = F._resample_len(x, ratio)
    pk = int(round(F.ONSET * ratio))
    if pk > F.ONSET:
        y = y[pk - F.ONSET:]
    elif pk < F.ONSET:
        y = np.concatenate([np.zeros(F.ONSET - pk, np.float32), y])
    return y.astype(np.float32)


def vary(x, cmin=100, cmax=200, gdb=2.0, tilt=2.0):
    """per-hit variation: pitch +-100..200 cents (random sign), gain +-2 dB, a mild spectral tilt."""
    y = repitch(x, float(rng.choice([-1, 1])) * U(cmin, cmax))
    lo = signal.sosfilt(sos('lowpass', 2000, 1), y); hi = y - lo; t = U(-tilt, tilt)
    y = lo * 10 ** (-t / 40) + hi * 10 ** (t / 40)
    return (y * 10 ** (U(-gdb, gdb) / 20)).astype(np.float32)


def gate_tail(x, rel_db=-46, fade_ms=12):
    """kill the recording's own noise floor: after the last 5 ms block above peak+rel_db, fade to true zero."""
    x = np.asarray(x, np.float32).copy()
    w = int(.005 * SR); n = len(x) // w
    if n < 3:
        return x
    e = np.sqrt((x[:n * w].reshape(n, w) ** 2).mean(1)); pk = e.max()
    above = np.nonzero(e > pk * 10 ** (rel_db / 20))[0]
    end = min(len(x), (above[-1] + 1) * w)
    f = min(int(fade_ms / 1000 * SR), end // 2)
    x = x[:end]; x[end - f:] *= (.5 + .5 * np.cos(np.linspace(0, np.pi, f))).astype(np.float32)
    return x


def fade_io(x, fi=.002, fo=.004):
    x = np.asarray(x, np.float32).copy(); a = max(1, int(fi * SR)); b = max(1, int(fo * SR))
    x[:a] *= np.linspace(0, 1, a, dtype=np.float32) ** 2
    x[-b:] *= (.5 + .5 * np.cos(np.linspace(0, np.pi, b))).astype(np.float32)
    return x


main = np.zeros((2, NT), np.float32)      # events
peel = np.zeros((2, NT), np.float32)      # the peel texture bus (ducked around events)
pay = np.zeros((2, NT), np.float32)       # payoff bus
hits = np.zeros((2, NT), np.float32)      # primary contact layers only (sync-check stem, not mixed)
ONSETS = []                               # intended transient onsets (for sync + click-scan exclusions)
TRANS = []                                # other intended transients (tack releases inside the peel) for the click scan


def put(bus, x, t, pan, gain, onset=True):
    if onset:
        ONSETS.append(t)
        F.place_sample(hits, gate_tail(x), t, float(np.clip(pan, -1, 1)), gain)   # primary contact layers only
    F.place_sample(bus, gate_tail(x), t, float(np.clip(pan, -1, 1)), gain)


speed = np.array(ev['speed']); fpan = np.array(ev['front_pan'])
VMAX = float(speed[:int(ev['t_hold'] * FPS)].max())
def at_frame(arr, t): return float(np.interp((t * FPS) % len(arr), np.arange(len(arr)), arr))

# ---------------------------------------------------------------- grain pools (cut from real recordings)
def grain_pool(rels, lens_ms, thr_db=-24, max_per=80):
    """cut short grains around the transients of real texture recordings: each starts 3 ms before a local
    envelope peak (>= peak+thr_db), 1.5 ms fade-in, raised-cosine fade over its last 45%."""
    pool = []
    for rel in rels:
        x = load_rel(rel); x = x.mean(1) if x.ndim == 2 else x
        w = int(.002 * SR); n = len(x) // w
        e = np.sqrt((x[:n * w].reshape(n, w) ** 2).mean(1)); pk = e.max()
        peaks = [i for i in range(2, n - 2) if e[i] >= e[i - 2:i + 3].max() and e[i] > pk * 10 ** (thr_db / 20)]
        rng.shuffle(peaks)
        for i in peaks[:max_per]:
            L = int(U(*lens_ms) / 1000 * SR); s = max(0, i * w - int(.003 * SR))
            g = x[s:s + L].copy()
            if len(g) < L // 2:
                continue
            a = int(.0015 * SR); b = int(len(g) * .45)
            g[:a] *= np.linspace(0, 1, a, dtype=np.float32)
            g[-b:] *= (.5 + .5 * np.cos(np.linspace(0, np.pi, b))).astype(np.float32)
            pool.append((g / (np.abs(g).max() + 1e-9)).astype(np.float32))
    return pool


PEEL_TEX = [f'tape_peel/tape_peel_tex_{i:02d}.wav' for i in (1, 2, 3, 4, 5)]
FINE = grain_pool(PEEL_TEX, (12, 35))          # tacky micro-crackle
COARSE = grain_pool(PEEL_TEX, (35, 80), thr_db=-18)   # larger crackle / unsticking
RUSTLE = grain_pool(['rustle_plastic/rustle_plastic_tex_01.wav', 'rustle_plastic/rustle_plastic_tex_05.wav'], (25, 70), thr_db=-20)

CLIP = .25 * 4.0
def body_pool(rels, lens_ms, thr_db=-30, per=60):
    """grains cut at RANDOM points inside the active (>= peak+thr_db, 10 ms RMS) parts of real recordings, normalized
    by RMS, Tukey window (25% tapers): overlapped, they rebuild a continuous texture with the recording's own grain."""
    pool = []
    for rel in rels:
        x = load_rel(rel); x = x.mean(1) if x.ndim == 2 else x
        w = int(.01 * SR); n = len(x) // w
        e = np.sqrt((x[:n * w].reshape(n, w) ** 2).mean(1)); pk = e.max()
        act = np.nonzero(e > pk * 10 ** (thr_db / 20))[0]
        for _ in range(per):
            L = int(U(*lens_ms) / 1000 * SR); s0 = int(act[int(rng.integers(len(act)))] * w + U(0, w))
            g = x[s0:s0 + L].copy()
            if len(g) < L:
                continue
            g *= signal.windows.tukey(len(g), .5).astype(np.float32)
            g = g / (np.sqrt(np.mean(g ** 2)) + 1e-9) * .25
            pool.append((CLIP * np.tanh(g / CLIP)).astype(np.float32))   # tame the odd recording spike (crest <= ~12 dB)
    return pool


BODY = body_pool(PEEL_TEX, (30, 70))
print(f'grain pools: body {len(BODY)}, fine {len(FINE)}, coarse {len(COARSE)}, rustle {len(RUSTLE)}')


def grain(pool, cents=150):
    g = pool[int(rng.integers(len(pool)))]
    c = U(-cents, cents)
    y = F._resample_len(g, 2 ** (-c / 1200)) if abs(c) > 5 else g
    return y.astype(np.float32)


def add_grain(bus, g, t, pan, gain):
    """place a grain so its first sample is at t (grains carry their own fades; no onset anchor)."""
    F.place_sample(bus, np.concatenate([np.zeros(F.ONSET, np.float32), g]), t, float(np.clip(pan, -1, 1)), gain)


# ---------------------------------------------------------------- 1. the peel (one continuous stream across the seam)
T0, T1 = ev['t_peel0'], DUR + ev['t_hold']        # unrolled time: restart at 13.55 -> wraps -> stops at 9.28 (+15)
FADE_OUT = .06
def vnorm(tau):
    return float(np.clip(np.interp((tau * FPS) % 900, np.arange(900), speed) / VMAX, 0, 1))
def peel_gate(tau):
    if tau > T1:
        return max(0.0, 1 - (tau - T1) / FADE_OUT) ** 2
    return min(1.0, (tau - T0) / .05)
END = T1 + FADE_OUT


def clip_end(g, tau):
    """nothing rings past the stop (+60 ms): cut the grain and give it a 3 ms fade."""
    if tau + len(g) / SR > END:
        g = fade_io(g[:max(int(.005 * SR), int((END - tau) * SR))], 0, .003)
    return g


# (a) the rasp: overlapping 30-70 ms grains cut at random points inside the active parts of the real peel recordings
#     (adhesive rasp + its own fine crackle), ~1.6x overlap when slow, ~3.5x on the fast run; level ~ speed
peelA = np.zeros_like(peel)
tau = T0; n_body = 0
while tau < END:
    v = vnorm(tau); rate = 32 + 45 * v
    tau += U(.6, 1.4) / rate                             # jittered, not Poisson: no random clumps in the rasp
    if tau >= END:
        break
    v = vnorm(tau); gt = peel_gate(tau); pan = at_frame(fpan, tau) + U(-.18, .18)
    lvl = (.30 + .62 * v ** .9) * gt / np.sqrt(rate / 32)
    add_grain(peelA, clip_end(grain(BODY, 150), tau), tau, pan, .30 * lvl * 10 ** (U(-2, 2) / 20)); n_body += 1
peel += peelA
# (b) the tack: peak-anchored micro-crackle grains on top (density follows speed), coarser unsticking grains, and
#     sparse real tack releases (one-shots)
tau = T0; n_fine = n_coarse = n_tack = 0
while tau < END:
    v = vnorm(tau); rate = 18 + 110 * v ** 1.2
    tau += rng.exponential(1 / rate)
    if tau >= END:
        break
    v = vnorm(tau); gt = peel_gate(tau); pan = at_frame(fpan, tau) + U(-.14, .14)
    lvl = (.45 + .55 * v) * gt
    add_grain(peel, clip_end(grain(FINE), tau), tau, pan, .09 * lvl * 10 ** (U(-6, 2) / 20)); n_fine += 1
    if U() < (4 + 18 * v ** 1.2) / rate and tau < T1:
        add_grain(peel, clip_end(grain(COARSE, 120), tau), tau, pan, .11 * lvl * 10 ** (U(-4, 2) / 20)); n_coarse += 1
        TRANS.append(tau % DUR)
    if U() < (.8 + 2.0 * v) / rate and gt > .9 and tau < T1 - .12:
        put(peel, vary(load('tape_peel', int(rng.choice([1, 4, 5, 6, 9, 16, 17, 18, 20])))), tau, pan, .08 * (.7 + .3 * v), onset=False); n_tack += 1
        TRANS.append(tau % DUR)
print(f'peel: {n_body} rasp grains, {n_fine} fine, {n_coarse} coarse grains, {n_tack} tack releases')
LOG.append(('peel 0-9.28 & 13.55-15 (loops)', None, f'granular tape_peel_tex_01..05 ({n_body} rasp + {n_fine} tack + {n_coarse} crackle grains) + {n_tack} tape_peel one-shots'))

# ---------------------------------------------------------------- 2. bubbles
SOFT_POPS = [1, 2, 4, 5, 9, 10]
POP_CYC = [int(v) for v in rng.permutation(SOFT_POPS)] + [int(v) for v in rng.permutation(SOFT_POPS)]
TICK_CYC = [int(v) for v in rng.permutation([1, 6, 16, 17, 18])] + [int(v) for v in rng.permutation([1, 6, 16, 17, 18])]
for b in ev['bubbles']:
    t, s, p = b['t'], b['s'], b['pan']; k = s ** .6
    if b['big']:
        # the swell (6.35-6.80): the film tightening over the bubble, faint real crinkle grains getting denser
        ts = t - .45
        while ts < t - .01:
            u = (ts - (t - .45)) / .45
            add_grain(main, grain(RUSTLE, 100), ts, p + U(-.1, .1), .05 * u ** 1.5)
            ts += rng.exponential(1 / (8 + 50 * u))
        put(main, lp(vary(load('pop_small', 6)), 7500), t, p, .55)
        put(main, lp(vary(load('pop_small', 10)), 6000), t + .004, p - .05, .45, onset=False)
        put(main, lp(vary(load('soft_thud', 1)), 2500), t, p, .22, onset=False)
        put(main, vary(load('tape_peel', 17)), t + .012, p + .05, .18, onset=False)
        # the fresnel ring / wrinkles relaxing: 3 tiny late crinkles
        for j in range(3):
            tc = t + .07 + .05 * j + U(0, .02); TRANS.append(tc)
        add_grain(main, grain(RUSTLE, 150), tc, p + U(-.25, .25), .05 * (1 - .25 * j))
        LOG.append(('big bubble', t, 'pop_small_06 + pop_small_10 + soft_thud_01 + tape_peel_17, rustle_plastic grains (swell)'))
    else:
        i = POP_CYC.pop(0)                             # cycle through the pops / tack ticks: no pair repeats
        put(main, lp(vary(load('pop_small', i)), 6500), t, p, .60 * k)
        j = TICK_CYC.pop(0)
        put(main, vary(load('tape_peel', j)), t + .003, p, .20 * k, onset=False)
        LOG.append(('bubble', t, f'pop_small_{i:02d} + tape_peel_{j:02d}'))

# ---------------------------------------------------------------- 3. medallion: double tack click + muted brass
for t, (a, b, m) in zip(ev['med_t'], [(2, 11, 13), (7, 12, 16)]):
    p = at_frame(fpan, t) * .6 + .05
    put(main, lp(vary(load('tape_peel', a)), 9000), t, p, .30)
    put(main, lp(vary(load('tape_peel', b)), 9000), t + .028, p + .04, .22, onset=False)
    put(main, lp(vary(load('metal_knock_soft', m)), 2800), t + .002, p, .07, onset=False)
    LOG.append(('medallion', t, f'tape_peel_{a:02d} + tape_peel_{b:02d} (+28 ms) + metal_knock_soft_{m:02d} (LP 2.8k, -23 dB)'))

# ---------------------------------------------------------------- 4. PAYOFF 9.60
TR, rp, TRU = ev['t_rel'], ev['release_pan'], ev['t_rush']
put(pay, lp(vary(load('tape_tear', 2), 100, 150), 11000), TR, rp, 1.0)
put(pay, lp(vary(load('tape_tear', 6), 100, 150), 11000), TR + .006, rp + .12, .7, onset=False)
put(pay, vary(load('tape_peel', 13), 100, 150), TR + .002, rp - .05, .75, onset=False)
put(pay, lp(vary(load('pop_small', 7), 100, 150), 9000), TR, rp, .35, onset=False)
# the last strip rips across in 4 frames: a dense burst of real peel grains sweeping left -> right
nb = 0; tb = TR
while tb < TR + TRU + .04:
    u = (tb - TR) / (TRU + .04)
    add_grain(pay, grain(COARSE, 150), tb, rp - .25 + .6 * u, .55 * (1 - .5 * u)); nb += 1
    add_grain(pay, grain(FINE, 150), tb + .002, rp - .2 + .6 * u, .35 * (1 - .5 * u))
    tb += rng.exponential(1 / 420)
# ...and the film keeps tearing off the roll's tail as it springs away (dense real rasp, decaying over ~120 ms)
while tb < TR + .22:
    u = (tb - TR - TRU - .04) / (.22 - TRU - .04)
    add_grain(pay, grain(BODY, 150), tb, rp + .35 + .3 * u, .9 * (1 - u) ** 1.5); nb += 1
    if U() < .5:
        add_grain(pay, grain(COARSE, 150), tb, rp + .3 + .3 * u, .35 * (1 - u) ** 2)
    tb += U(.004, .009)
# the film whips onto / off the roll
put(pay, lp(vary(load('rustle_plastic', 5)), 9000), TR + .03, rp + .25, .45, onset=False)
put(pay, lp(vary(load('rustle_plastic', 17)), 8000), TR + .07, rp + .4, .3, onset=False)
# synthesized sub-bass weight under the payoff (the ONLY synthesis in the score): 52 Hz, 4 ms rise, 110 ms decay, centred
n = int(.5 * SR); tt = np.arange(n) / SR
sub = np.sin(2 * np.pi * 52 * tt + 1.5 * np.exp(-tt / .03)) * np.minimum(1, tt / .004) * np.exp(-tt / .11)
sub[-int(.03 * SR):] *= np.linspace(1, 0, int(.03 * SR))
SUBG = .30
F.place_sample(pay, np.concatenate([np.zeros(F.ONSET, np.float32), sub.astype(np.float32)]), TR, 0.0, SUBG, itd_ms=0)
LOG.append(('PAYOFF', TR, f'tape_tear_02 + tape_tear_06 + tape_peel_13 + pop_small_07 + {nb} coarse/fine peel grains (L->R sweep) + rustle_plastic_05/17 whip + synth 52 Hz sub'))

# the released roll flies frame-right (real film flutter), lands off-frame at 9.95
TRL = ev['t_roll_land']
tf = TR + .08
while tf < TRL - .03:
    u = (tf - TR - .08) / (TRL - TR - .11)
    add_grain(main, grain(RUSTLE, 100), tf, rp + .3 + .6 * u, .07 * (1 - .6 * u))
    tf += rng.exponential(1 / 45)
put(main, lp(vary(load('soft_thud', 4)), 3000), TRL, .92, .30)
put(main, lp(vary(load('rustle_plastic', 11)), 5000), TRL + .008, .95, .12, onset=False)
LOG.append(('roll lands off-frame', TRL, 'soft_thud_04 + rustle_plastic_11 (flight: rustle_plastic_tex grains)'))

# ---------------------------------------------------------------- 5. dowel taps on bare lacquer
for k, tp in enumerate(ev['taps']):
    a, b = [(4, 18), (16, 17)][k]
    put(main, lp(vary(load('wood_tap', a)), 8000), tp['t'], tp['pan'], .62 - .06 * k)
    put(main, lp(vary(load('wood_tap', b)), 3000), tp['t'] + .001, tp['pan'], .22, onset=False)
    LOG.append(('dowel tap', tp['t'], f'wood_tap_{a:02d} + wood_tap_{b:02d} (low body)'))

# ---------------------------------------------------------------- 6. the reset
TF, TL, TL1, lpn = ev['t_fall'], ev['t_land'], ev['t_land1'], ev['land_pan']
# faint real film flutter while it floats down: a soft continuous texture rebuilt from real plastic-rustle recordings
# (overlapping RMS-normalized grains, LP 3.2 kHz), its level following the sheet's fall (sin envelope, peak at mid-fall),
# fading in over 120 ms and gone 30 ms before the landing (no isolated crisp ticks in the near-silence)
RBODY = body_pool(['rustle_plastic/rustle_plastic_tex_01.wav', 'rustle_plastic/rustle_plastic_tex_02.wav'], (40, 90), per=40)
flut = np.zeros_like(main); tf = TF + .1
while tf < TL - .03:
    u = (tf - TF) / (TL - TF)
    gtf = min(1.0, (tf - TF - .1) / .12) * min(1.0, (TL - .03 - tf) / .06)
    add_grain(flut, grain(RBODY, 150), tf, lpn + .3 * np.sin(2 * np.pi * 1.4 * (tf - TF)), .032 * (np.sin(np.pi * u) ** 1.2 + .15) * gtf)
    tf += U(.6, 1.4) / 40
main += lp(flut, 3200, 4)
put(main, lp(vary(load('soft_thud', 1)), 2200), TL, lpn, .26)
put(main, lp(vary(load('rustle_plastic', 8)), 4500), TL + .004, lpn, .10, onset=False)
# air squeezing out to the edges, centre-first (13.05-13.55): a soft real-rustle texture spreading outward and easing
# off as the sheet settles (gone by 13.55, where the corner lifts), with 5 tiny real crinkles riding on it
sq = np.zeros_like(main); ts = TL + .05
while ts < TL1 - .02:
    u = (ts - TL - .05) / (TL1 - .02 - TL - .05)
    gq = min(1.0, (ts - TL - .05) / .04) * min(1.0, (TL1 - .02 - ts) / .06)
    add_grain(sq, grain(RBODY, 150), ts, lpn + (1 if rng.random() < .5 else -1) * (.15 + .5 * u), .026 * (1 - .6 * u) * gq)
    ts += U(.6, 1.4) / 45
main += lp(sq, 4000, 4)
for j in range(5):
    ts = TL + .08 + j * (TL1 - TL - .16) / 5 + U(0, .03)
    add_grain(main, lp(grain(RUSTLE, 150), 4500), ts, lpn + (1 if j % 2 else -1) * (.2 + .1 * j), .016 * (1 - .1 * j))
    TRANS.append(ts)
put(main, vary(load('tape_peel', 16)), ev['t_peel0'] + .02, at_frame(fpan, ev['t_peel0'] + .2), .22)
LOG.append(('film lands', TL, 'soft_thud_01 + rustle_plastic_08, then a rustle_plastic_tex settle texture + 5 rustle crinkles'))
LOG.append(('corner curls / peel restarts', ev['t_peel0'] + .02, 'tape_peel_16 + peel texture'))


# ---------------------------------------------------------------- bus: fold the loop seam, duck, balance, EQ
def fold(b):
    o = b[:, :N].copy(); k = NT - N
    o[:, :k] += b[:, N:N + k]
    return o


main, peel, pay, hits = fold(main), fold(peel), fold(pay), fold(hits)
from scipy.ndimage import maximum_filter1d, minimum_filter1d, uniform_filter1d


def bus_limit(x, thr, look=.002, rel=.03):
    """look-ahead peak limiter for a bus (linked L/R): only the rare crackle spikes of the texture are shaved."""
    k = int(look * SR) * 2 + 1
    env = maximum_filter1d(np.abs(x).max(0), k)
    g = np.minimum(1, thr / (env + 1e-12)); g = minimum_filter1d(g, int(rel * SR)); g = uniform_filter1d(g, k)
    return (x * g).astype(np.float32), float((g < .89).mean())


# (audit fix) the RMS-normalized granular rebuild lifted the recordings' quiet, handling-rumble stretches: the peel bus
# measured 28% of its energy < 200 Hz and 25% at 200-500 Hz (centroid 1.3 kHz vs 2-7 kHz for the source peels).
# A circular 400 Hz high-pass (4th order) removes that mud; the top opens to 10 kHz for the tacky crackle detail.
_k = SR // 2
peel = hp(lp(np.concatenate([peel[:, -_k:], peel, peel[:, :_k]], axis=1), 10000), 400, 4)[:, _k:-_k]
_mv = np.zeros(N, bool); _mv[:int(ev['t_hold'] * SR)] = True; _mv[int(ev['t_peel0'] * SR):] = True
PEEL_RMS = float(np.sqrt(np.mean(peel[:, _mv] ** 2)))
peel, _f = bus_limit(peel, PEEL_RMS * 10 ** (18 / 20))     # only the wildest spikes
print(f'peel bus limiter: {_f * 100:.2f}% of samples > 1 dB')
ONSETS = sorted(t % DUR for t in ONSETS)
# a -9 dB duck on the peel texture around bubbles / medallion (15 ms before, back over 150 ms): contrast
duck = np.ones(N, np.float32); DK = 10 ** (-9 / 20)
for te in [b['t'] for b in ev['bubbles']] + list(ev['med_t']):
    a = int((te - .015) * SR); r1 = int(.15 * SR); r0 = int(.01 * SR)
    seg = np.concatenate([np.linspace(1, DK, r0), np.full(int(.04 * SR), DK), np.linspace(DK, 1, r1)]).astype(np.float32)
    duck[a - r0:a - r0 + len(seg)] = np.minimum(duck[a - r0:a - r0 + len(seg)], seg)
PEELG = 10 ** (-9 / 20)


def rms100(x):
    m = (x[0] + x[1]) / 2; w = SR // 10
    return np.sqrt(np.convolve(m ** 2, np.ones(w) / w, 'same'))


def tone(x):
    """close-mic tone: 35 Hz HP, -2.5 dB at 4 kHz (no harsh 3-6 kHz), gentle 11 kHz roll-off."""
    bb, aa = signal.iirpeak(4000, .9, fs=SR)
    x = hp(x, 35, 2)
    x = (x - (1 - 10 ** (-2.5 / 20)) * signal.lfilter(bb, aa, x, axis=1)).astype(np.float32)
    return lp(x, 11000, 2)


def lufs(x):
    """BS.1770-4 integrated loudness (48 kHz K-weighting, 400 ms blocks, -70 / -10 gates)."""
    y = signal.lfilter([1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, 0.73248077421585], x, axis=1)
    y = signal.lfilter([1, -2, 1], [1, -1.99004745483398, 0.99007225036621], y, axis=1)
    B, H = int(.4 * SR), int(.1 * SR)
    z = np.array([(y[:, i:i + B] ** 2).mean(1).sum() for i in range(0, y.shape[1] - B, H)])
    lk = -0.691 + 10 * np.log10(z + 1e-20); z = z[lk > -70]
    z = z[-0.691 + 10 * np.log10(z) > -0.691 + 10 * np.log10(z.mean()) - 10]
    return -0.691 + 10 * np.log10(z.mean())


# Mastering-aware crest control. master.sh normalizes to -15 LUFS and its limiter sits at -2.9 dBFS; if every crackle and
# pop reaches that limiter the contrast flattens. So, in the FINAL level domain (raw x G = what master.sh will output),
# everything except the payoff is peak-held at NONPAY_CEIL; only the payoff may touch the master limiter.
NONPAY_CEIL, PAY_PEAK = -5.0, -2.5
peelb = tone(peel * duck * PEELG); mainb = tone(main)
pr = float(np.sqrt(np.mean(pay[:, int(TR * SR):int((TR + .1) * SR)] ** 2))); sd = 1.15 * pr
payb = tone((sd * np.tanh(pay / sd)).astype(np.float32))     # dense, sustained, soft-clipped (~8 dB crest)
pw = slice(int((TR - .05) * SR), int((TR + .3) * SR))
G = 0.0
for it in range(4):
    thr = 10 ** ((NONPAY_CEIL - G) / 20)
    pl, f1 = bus_limit(peelb, thr * 10 ** (-.5 / 20))        # the texture's spikes stay just under the event ceiling
    ml, f2 = bus_limit(mainb, thr)
    rest = pl + ml
    # the payoff's own peak lands at PAY_PEAK (post-master): it is as loud as it can be without the master limiter
    # flattening it; its density (soft clip, sustained rip) is what lifts its 100 ms RMS over the beats
    gain_pay = 10 ** ((PAY_PEAK - G) / 20) / (np.abs(payb).max() + 1e-12)
    mix = rest + payb * gain_pay
    G = -15.0 - lufs(mix)
print(f'final-domain gain G {G:+.1f} dB; non-payoff peaks held at {NONPAY_CEIL} dBFS (post-master): '
      f'peel {f1 * 100:.1f}% / events {f2 * 100:.2f}% of samples > 1 dB')
_r = rms100(mix); _o = _r.copy(); _o[pw] = 0
print(f'payoff 100 ms RMS {20 * np.log10(_r[pw].max() / _o.max()):+.1f} dB over the loudest other moment (pre-master)')
mix = (mix * 10 ** (G / 20)).astype(np.float32)               # mix is now at the level master.sh should output
mix[np.abs(mix) < 1e-7] = 0                                   # true zero between events (filter-tail dust < -140 dBFS)
RAW_DB = float(os.environ.get('RAW_DB', -23))                 # raw.wav sits 23 dB under it: master.sh's -24 dB compressor
_norm = 10 ** (-RAW_DB / 20)                                  # barely touches the beats, its gain stage restores the level
mix = mix / _norm
# (audit fix) master.sh's alimiter delays the audio by 47 samples and starts audio.wav with 47 zeros, a 1 ms hole in the
# peel texture at the loop point. Advance raw.wav by 47 samples (sync stays sample-locked after mastering) and dip the
# seam smoothly (3 ms fade out / the 47 zeros / 3 ms fade in) so the hole cannot click.
MD = 47; _f3 = int(.003 * SR); _dip = np.ones(N, np.float32)
_dip[N - _f3:] = np.cos(np.linspace(0, np.pi / 2, _f3)) ** 2; _dip[:MD] = 0; _dip[MD:MD + _f3] = np.sin(np.linspace(0, np.pi / 2, _f3)) ** 2
mix = np.roll(mix * _dip, -MD, axis=1)
os.makedirs(os.path.join(HERE, 'build'), exist_ok=True)
sf.write(os.path.join(HERE, 'build', 'raw.wav'), mix.T, SR, subtype='PCM_24')
# primary-contacts-only stem at the same scaling (for the objective sync check; not used by the master)
stem = tone(hits) * 10 ** (G / 20) / _norm      # (not advanced: it shows where the hits land after mastering)
sf.write(os.path.join(HERE, 'build', 'stem_events.wav'), stem.T, SR, subtype='PCM_24')
json.dump(dict(onsets=ONSETS, transients=sorted(TRANS), used=sorted(USED), log=LOG), open(os.path.join(HERE, 'build', 'foley_used.json'), 'w'), indent=1)
print(f'files used: {len(USED)}; wrote build/raw.wav')
