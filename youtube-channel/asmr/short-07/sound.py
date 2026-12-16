"""Close-mic ASMR soundtrack for short-07 (pastel chalk ring under a satin-steel stamp), from REAL recorded foley.

Sound rules v2 (owner: "sounds fake/synthetic, not crunchy/crisp enough, doesn't match the action", "not very quiet in
the background"). Every audible contact is a recorded Freesound/FSD50K sample from ../foley (CC0 / CC-BY 3.0), placed
with foley.place_sample so its 5 ms onset lands on round(t*48000) of the event in events.json. The old fully
synthesized score is kept as sound_synth.py.

Material: chalk = dry snap + gritty crumble; steel = subtle, muted; slate = a dull knock under the falling pieces.
- crazing (crack events, 1.6 s up to each snap): tiny real crack ticks cut from dry bone/nutshell/twig crack recordings,
  rate and level rising toward the snap, panned at the stick.
- 8 snaps: a dry real snap (grissini / chalk / twig / wood-panel crack) + a crunch layer + a gritty crumble one-shot
  12-25 ms later; louder when the stick splits into three; a very muted press creak in the 0.2 s of load before it.
- 36 landings: a small real wood-on-wood tap (the hard 'tok' of chalk on slate, low-passed) + a crumble grain; edge
  hits brighter and louder than the following flat settle; gain from the piece size.
- 244 crumbs: one tiny real crumble grain each, gain from the crumb size.
- the grind (6.88-10.47): real crushing textures (dirt crunch + pepper-mill grind) whose level follows the stamp's
  stick-slip speed from events.json; silent in the holds; a real crunch/crumble one-shot at every bite and slip onset,
  a faint muted steel knock when the steel first lands on a stub, and a muted creak on some slips.
- breath 10.47-11.17: true digital silence.
- PAYOFF 11.17: 2 crunch layers + a low snap + 2 crumble one-shots + a dense burst of real crunch grains + the crushing
  textures following the slow-motion drive (11.17-11.60) + a soft real powder 'fff' for the squeeze-out fans (11.26-12.0)
  + the crumb rain, over a synthesized 55 Hz sub-bass weight (the ONLY synthesis in the score).
- release 13.34: a muted creak + a small tacky crumble as the steel unsticks, faint real dust as it lifts; kept very soft
  (RG = -16 dB) so the hold reads as calm and the loudness range stays inside 5-11 LU.
- tray slide 16.09-17.94: a real sandpaper/grit texture, low-passed, level following the tray speed, panned R -> L.
- contact 19.15: a tiny cluster of real chalk ticks + a very muted steel knock.
- no room tone, no bed: silence between events is digital zero (every sample tail is gated to zero).
- loudness: hits are levelled by their first 35 ms RMS, the spikes of the cracks are rounded by a 2x-oversampled soft
  clipper (no gain hold, so body and grit keep their level), the payoff sits 5 dB (100 ms RMS) over the loudest other
  moment, and raw.wav is written 23 dB under the final level so master.sh's compressor barely acts.
Loop: rendered on an unrolled timeline; the tail past the end (the crazing that leads into the first snaps) is folded
onto the head.
"""
import json, os, sys
import numpy as np
import soundfile as sf
from scipy import signal
from scipy.ndimage import maximum_filter1d, minimum_filter1d, uniform_filter1d

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'foley'))
import foley as F  # noqa: E402

ev = json.load(open(os.path.join(HERE, 'events.json')))
SR = F.SR; FPS, DUR, NF = ev['fps'], ev['duration'], ev['frames']
N = int(round(DUR * SR)); NT = N + 4 * SR             # overflow past DUR is folded back onto the head (loop seam)
rng = np.random.default_rng(707)
U = lambda a=0.0, b=1.0: float(rng.uniform(a, b))
db = lambda x: 10 ** (x / 20)
USED = set(); LOG = []
cam = np.array(ev['cam']); sfr = np.array(ev['sf'])
def real_of(s): return float(np.interp(s, sfr, np.arange(NF) / FPS))


# ---------------------------------------------------------------- helpers
def load(cat, i):
    """i is 1-based like the file names (cat_NN.wav)."""
    rel = f'{cat}/{cat}_{i:02d}.wav'; USED.add(rel); return F._read(rel)


def load_rel(rel):
    USED.add(rel); x = F._read(rel); return x.mean(1) if x.ndim == 2 else x


def sos(kind, fc, order=2): return signal.butter(order, fc, kind, fs=SR, output='sos')
def lp(x, fc, order=2): return signal.sosfilt(sos('lowpass', fc, order), x, axis=-1).astype(np.float32)
def hp(x, fc, order=2): return signal.sosfilt(sos('highpass', fc, order), x, axis=-1).astype(np.float32)


def repitch(x, cents):
    ratio = 2 ** (-cents / 1200)
    y = F._resample_len(x, ratio); pk = int(round(F.ONSET * ratio))
    if pk > F.ONSET: y = y[pk - F.ONSET:]
    elif pk < F.ONSET: y = np.concatenate([np.zeros(F.ONSET - pk, np.float32), y])
    return y.astype(np.float32)


def vary(x, cmin=100, cmax=200, gdb=2.0, tilt=2.0, base=0.0):
    """per-hit variation: pitch base +-(100..200) cents (random sign), gain +-2 dB, mild spectral tilt."""
    y = repitch(x, base + float(rng.choice([-1, 1])) * U(cmin, cmax))
    lo = signal.sosfilt(sos('lowpass', 2000, 1), y); hi = y - lo; t = U(-tilt, tilt)
    y = lo * db(-t / 2) + hi * db(t / 2)
    return (y * db(U(-gdb, gdb))).astype(np.float32)


def gate_tail(x, rel_db=-45, fade_ms=10):
    """kill the recording's own noise floor: after the last 5 ms block above peak+rel_db, fade to true zero."""
    x = np.asarray(x, np.float32).copy(); w = int(.005 * SR); n = len(x) // w
    if n < 3: return x
    e = np.sqrt((x[:n * w].reshape(n, w) ** 2).mean(1)); pk = e.max()
    above = np.nonzero(e > pk * db(rel_db))[0]
    end = min(len(x), (above[-1] + 1) * w); f = min(int(fade_ms / 1000 * SR), end // 2)
    x = x[:end]; x[end - f:] *= (.5 + .5 * np.cos(np.linspace(0, np.pi, f))).astype(np.float32)
    return x


def pan_of(x, y, z, t):
    """screen x of a world point (camera from events.json) -> gentle binaural pan (-.75 .. .75)."""
    c = cam[int(round(t * FPS)) % NF]
    pos, tgt, fov = c[0:3], c[3:6], c[6]
    fw = tgt - pos; fw /= np.linalg.norm(fw); rt = np.cross(fw, [0, 1, 0]); rt /= np.linalg.norm(rt)
    rel = np.array([x, y, z]) - pos; depth = max(.3, rel @ fw)
    hf = np.tan(np.radians(fov) / 2) * 9 / 16
    return float(np.clip((rel @ rt) / depth / hf * .7, -.75, .75))


main = np.zeros((2, NT), np.float32)   # discrete events
tex = np.zeros((2, NT), np.float32)    # motion textures (grind, slide, sift)
pay = np.zeros((2, NT), np.float32)    # payoff bus
hits = np.zeros((2, NT), np.float32)   # primary contact layers only (sync stem, not mixed)
ONSETS = []                            # (t, kind) primary onsets (sync check)
TRANS = []                             # every intended transient (click-scan exclusions)
CREAK = []                             # (t0, t1) creak spans: stick-slip pulse trains by nature
MOTION = []                            # (t0, t1, what) continuous spans (gap table)


def shorten(x, hold, fade):
    """hold the sample for `hold` s after its onset, then a raised-cosine fade to true zero over `fade` s."""
    a = F.ONSET + int(hold * SR); b = int(fade * SR)
    if len(x) <= a: return x
    x = x[:a + b].copy(); m = len(x) - a
    x[a:] *= (.5 + .5 * np.cos(np.linspace(0, np.pi, b)))[:m].astype(np.float32)
    return x


def tame(x, clip_db):
    """soft transient clip: the first-ms spike of a recording is rounded off by up to clip_db (tanh knee at
    peak - clip_db), so the crunch keeps its grit but the hit carries more body per peak."""
    c = np.abs(x).max() * db(-clip_db)
    return (c * np.tanh(x / c)).astype(np.float32) if c > 0 else x


def put(bus, x, t, pan, gain, primary=False, kind='', hold=None, fade=.04, clip_db=0, ref_db=None):
    x = gate_tail(x, -42)
    if ref_db is not None:   # level by the first 35 ms RMS (how loud the hit sounds), not by the recording's spike
        x = x * (db(ref_db) / (np.sqrt(np.mean(x[:int(.04 * SR)] ** 2)) + 1e-9))
    if hold is not None: x = shorten(x, hold, fade)
    if clip_db: x = tame(x, clip_db)
    p = float(np.clip(pan, -1, 1))
    if primary:
        ONSETS.append((t, kind)); F.place_sample(hits, x, t, p, gain)
    TRANS.append(t)
    F.place_sample(bus, x, t, p, gain)


def add_grain(bus, g, t, pan, gain):
    """a grain whose first sample lands at t (grains carry their own fades)."""
    TRANS.append(t)
    F.place_sample(bus, np.concatenate([np.zeros(F.ONSET, np.float32), g]), t, float(np.clip(pan, -1, 1)), gain)


# ---------------------------------------------------------------- grain pools (cut from real recordings)
def peak_grains(rels, lens_ms, thr_db=-20, max_per=40, pre_ms=1.0):
    """short grains starting pre_ms before local envelope peaks (>= peak+thr_db) of real recordings; 0.7 ms fade-in,
    raised-cosine fade over the last 50%."""
    pool = []
    for rel in rels:
        x = load_rel(rel); w = int(.002 * SR); n = len(x) // w
        e = np.sqrt((x[:n * w].reshape(n, w) ** 2).mean(1)); pk = e.max()
        peaks = [i for i in range(2, n - 2) if e[i] >= e[i - 2:i + 3].max() and e[i] > pk * db(thr_db)]
        rng.shuffle(peaks)
        for i in peaks[:max_per]:
            L = int(U(*lens_ms) / 1000 * SR); s = max(0, i * w - int(pre_ms / 1000 * SR))
            g = x[s:s + L].copy()
            if len(g) < L * .7: continue
            a = int(.0007 * SR); b = int(len(g) * .5)
            g[:a] *= np.linspace(0, 1, a, dtype=np.float32)
            g[-b:] *= (.5 + .5 * np.cos(np.linspace(0, np.pi, b))).astype(np.float32)
            pool.append((g / (np.abs(g).max() + 1e-9)).astype(np.float32))
    return pool


DRY_CRUNCH = [3, 5, 6, 7, 8, 9, 10, 11, 13, 14, 15, 19, 20]          # bones / nutshell / walnut cracks (no eating)
CHALK_SNAP = [20, 17, 4, 9, 10, 7, 11, 15, 1, 6, 19]                  # grissini, chalk, stick, wood-panel, twig snaps
TICKS = peak_grains([f'crunch_crisp/crunch_crisp_{i:02d}.wav' for i in DRY_CRUNCH] +
                    [f'snap_brittle/snap_brittle_{i:02d}.wav' for i in (4, 9, 10, 11, 15, 17, 20)], (5, 12), -20, 12)
CRUMBS = peak_grains([f'crumble_powder/crumble_powder_{i:02d}.wav' for i in range(1, 8)] +
                     ['crumble_powder/crumble_powder_tex_03.wav', 'crumble_powder/crumble_powder_tex_01.wav'], (10, 28), -16, 30)
CRUMBS = [hp(g, 200, 2) for g in CRUMBS]                   # (audit) the crumble recordings carry ~30% < 200 Hz rumble
print(f'grain pools: ticks {len(TICKS)}, crumbs {len(CRUMBS)}')


def grain(pool, cents=180):
    g = pool[int(rng.integers(len(pool)))]; c = U(-cents, cents)
    return (F._resample_len(g, 2 ** (-c / 1200)) if abs(c) > 5 else g).astype(np.float32)


def tex_seg(rel, dur, lo=None, hi=None):
    """a dur-long random segment of a real texture recording (looped with a 60 ms crossfade if too short)."""
    x = load_rel(rel); n = int(round(dur * SR))
    if len(x) < n + SR // 4:
        xf = int(.06 * SR); fi = np.sin(np.linspace(0, np.pi / 2, xf)).astype(np.float32)
        y = x.copy()
        while len(y) < n + SR // 4:
            s = int(rng.integers(0, len(x) // 3)); z = x[s:].copy()
            y[-xf:] = y[-xf:] * fi[::-1] + z[:xf] * fi; y = np.concatenate([y, z[xf:]])
        x = y
    s = int(rng.integers(int(.05 * SR), len(x) - n - int(.05 * SR) + 1)); y = x[s:s + n].copy()
    if hi: y = lp(y, hi, 4)
    if lo: y = hp(y, lo, 2)
    y = y / (np.sqrt(np.mean(y ** 2)) + 1e-9)            # RMS-normalized
    return (4 * np.tanh(y / 4)).astype(np.float32)          # the odd recording spike soft-limited (crest <= ~12 dB)


def place_tex(bus, y, t0, env, pan_fn, gain):
    """add a mono texture y (starting at t0) shaped by env (same length) to the bus, constant-power panned by
    pan_fn(t) (per 10 ms), with a small ITD-free stereo decorrelation (the R ear 0.6 ms later)."""
    i0 = int(round(t0 * SR)); n = min(len(y), len(env)); x = y[:n] * env[:n] * gain
    tt = t0 + np.arange(n) / SR
    p = np.clip(np.array([pan_fn(v) for v in tt[::480]]), -1, 1); p = np.interp(np.arange(n), np.arange(0, n, 480), p)
    ang = (p + 1) * np.pi / 4; d = int(.0006 * SR)
    xr = np.concatenate([np.zeros(d, np.float32), x[:-d]])
    bus[0, i0:i0 + n] += (x * np.cos(ang)).astype(np.float32)
    bus[1, i0:i0 + n] += (xr * np.sin(ang)).astype(np.float32)


def env_from_frames(vals, t0, n, smooth_ms=20):
    """per-frame values (frame k at k/FPS) -> per-sample envelope for [t0, t0+n/SR), linear + moving average."""
    tt = t0 + np.arange(n) / SR
    e = np.interp(tt * FPS, np.arange(len(vals)), vals)
    k = max(1, int(smooth_ms / 1000 * SR)); e = uniform_filter1d(e, k)
    e[np.abs(e) < 1e-4] = 0
    return e.astype(np.float32)


sfx = ev['sfx']
CLIP = dict(snap=float(os.environ.get('CS', 4)), bite=4, grind=3, land=3)
GT = float(os.environ.get('GT', .045))
RG = float(os.environ.get('RG', .15))     # the release is a gentle unstick
SNAPG = float(os.environ.get('SG', .5))
SNAP_TAIL = float(os.environ.get('ST', .06))
SNAPS = sorted((e for e in sfx if e['k'] == 'snap'), key=lambda e: e['t'])
T_HALT = real_of(ev['s_halt']); T_PAY = next(e['t'] for e in sfx if e['k'] == 'payoff')
stamp = np.array(ev['stamp']); vst = np.abs(np.gradient(stamp)) * FPS     # stamp speed, units/s per frame

# ---------------------------------------------------------------- 1. crazing: real crack ticks rising toward each snap
n_tick = 0
for e in (e for e in sfx if e['k'] == 'crack'):
    t0, dur = e['t'], e['dur']; k = 0.0
    while True:
        u = k / dur; k += rng.exponential(1 / (2.5 + 26 * u ** 2.4))
        if k >= dur - .03: break
        u = k / dur; t = t0 + k
        p = pan_of(e['x'], e['y'], e['z'], t % DUR) + U(-.08, .08)
        g = hp(lp(grain(TICKS, 200), 10000), 700)
        add_grain(main, g, t, p, .035 * (.35 + .9 * u ** 1.5) * db(U(-4, 2))); n_tick += 1
    MOTION.append((t0, t0 + dur, f'crazing stick {e["i"]}'))
LOG.append(('crazing (8 sticks, 1.6 s each)', None, f'{n_tick} real crack-tick grains cut from crunch_crisp {DRY_CRUNCH} + snap_brittle 04/09/10/11/15/17/20'))

# ---------------------------------------------------------------- 2. snaps (+ the press creak building load)
snap_cyc = [int(v) for v in rng.permutation(CHALK_SNAP)]
crunch_cyc = [int(v) for v in rng.permutation([5, 10, 14, 13, 15, 3, 6, 8])]
crumb_cyc = [int(v) for v in rng.permutation([1, 2, 3, 4, 7, 1, 3, 4])]
creak_cyc = [int(v) for v in rng.permutation([2, 5, 9, 12, 15, 2, 5, 9])]
for j, e in enumerate(SNAPS):
    t = e['t']; p = pan_of(e['x'], e['y'], e['z'], t); big = e['n'] >= 2; k = (1.0 if big else .8) * SNAPG
    a, b, c, r = snap_cyc[j], crunch_cyc[j], crumb_cyc[j], creak_cyc[j]
    put(main, lp(vary(load('snap_brittle', a), base=-60), 11000), t, p, 1.0 * k, True, 'snap', clip_db=CLIP['snap'], ref_db=-22)
    put(main, lp(vary(load('crunch_crisp', b), base=-120), 10000), t + .0015, p + .03, .55 * k, clip_db=CLIP['snap'], ref_db=-22)
    put(main, hp(lp(vary(load('crumble_powder', c)), 9000), 200), t + U(.012, .025), p - .03, .38 * k, clip_db=3)
    # the gritty crumble as the broken faces grind apart: a real crush texture, 3 ms in at +6 ms, ~70 ms decay
    dct = U(.2, .28); nn = int(dct * SR); tt = np.arange(nn) / SR
    ce = np.minimum(1, tt / .003) * np.exp(-tt / U(.05, .08)) * np.minimum(1, (dct - tt) / .05)
    place_tex(main, tex_seg('crumble_powder/crumble_powder_tex_0' + str(int(rng.choice([1, 3]))) + '.wav', dct, 250, 7000),
              t + .006, ce, lambda v: p, SNAP_TAIL * k)
    if big:   # the second split a beat later: a smaller crack
        put(main, lp(vary(load('crunch_crisp', crunch_cyc[(j + 3) % 8])), 10000), t + U(.03, .045), p + .06, .30)
    # the press: a very muted creak in the last ~0.2 s of load before the stick gives
    tc = t - U(.17, .22); CREAK.append((tc, t + .01))
    put(main, hp(lp(vary(load('creak', r), base=-200), 1500, 4), 120), tc, pan_of(0, .85, 0, t) * .5, .11, hold=.15, fade=.05)
    LOG.append(('snap' + (' (3 parts)' if big else ''), t, f'snap_brittle_{a:02d} + crunch_crisp_{b:02d} + crumble_powder_{c:02d}'
                + (f' + crunch_crisp_{crunch_cyc[(j + 3) % 8]:02d}' if big else '') + f'; creak_{r:02d} (LP 1.5k) before'))

# ---------------------------------------------------------------- 3. landings (chalk on slate) and crumbs
TAPS = [4, 7, 16, 18, 20, 13, 10, 5, 11, 14]
tap_i = 0
for e in (e for e in sfx if e['k'] == 'land'):
    t = e['t']; p = pan_of(e['x'], 0, e['z'], t); s = e['size']; edge = e['m'] == 'edge'
    a = float(np.clip(s / .16, .25, 1.15)) ** .8 * (1.0 if edge else .65)
    w = TAPS[tap_i % len(TAPS)]; tap_i += 1
    base = 250 * (.1 - s) / .1                           # smaller pieces a little higher
    put(main, hp(lp(vary(load('wood_tap', w), base=base), 7000 if edge else 5000, 4), 150), t, p, .34 * a, True, 'land-' + e['m'], hold=.035, fade=.045, clip_db=CLIP['land'], ref_db=-22)
    add_grain(main, lp(grain(CRUMBS), 8000), t + U(.002, .008), p + U(-.05, .05), .11 * a)
    if edge and s > .08:
        add_grain(main, lp(grain(TICKS), 10000), t + .001, p, .10 * a)
    LOG.append(('land ' + e['m'], t, f'wood_tap_{w:02d} (HP 150, LP {"7" if edge else "5"}k) + crumble grain'))
n_crumb = 0
for e in (e for e in sfx if e['k'] == 'crumb'):
    t = e['t']; late = T_PAY <= t < T_PAY + .9; hold_c = t > T_PAY + 2
    p = pan_of(e['x'], 0, e['z'], t); a = float(np.clip(e['size'] / .011, .4, 1.1))
    g = lp(grain(CRUMBS, 200), 5000 if late else 7500)
    add_grain(pay if late else main, g, t, p, (.05 if late else .025 if hold_c else .075) * a * db(U(-3, 2))); n_crumb += 1
LOG.append(('crumbs', None, f'{n_crumb} real crumble grains (crumble_powder_01..07, tex_01/03)'))

# ---------------------------------------------------------------- 4. the grind: textures follow the stamp speed
T_G0 = min(e['t'] for e in sfx if e['k'] == 'grind'); T_G1 = T_HALT
n = int((T_G1 - T_G0 + .1) * SR)
vref = .46
ge = env_from_frames(np.clip((vst - .03) / (vref - .03), 0, 1.2) ** .8, T_G0, n, 18)   # the 0.014 u/s creep in the holds = still
ge *= np.minimum(1, np.arange(n) / (.006 * SR))              # 6 ms fade-in at first contact
depth = env_from_frames(np.clip((stamp[0] - stamp) / (stamp[0] - .14), 0, 1), T_G0, n, 50)  # deeper = denser powder
y1 = tex_seg('crumble_powder/crumble_powder_tex_01.wav', n / SR, 200, 9000)    # gritty dirt crunch
y2 = tex_seg('crumble_powder/crumble_powder_tex_02.wav', n / SR, 200, 9000)    # pepper-mill grind
y3 = tex_seg('crumble_powder/crumble_powder_tex_03.wav', n / SR, 300, 9000)    # paprika crush crackle
gy = .55 * y1 + .35 * y2 * (.6 + .4 * depth) + .30 * y3 * (1 - .5 * depth)
place_tex(tex, gy, T_G0, ge, lambda t: pan_of(0, .4, .3, t) * .4, GT)
act = np.nonzero(ge > 0)[0]
segs = np.split(act, np.nonzero(np.diff(act) > 1)[0] + 1)
for sg in segs:
    MOTION.append((T_G0 + sg[0] / SR, T_G0 + sg[-1] / SR, 'grind texture'))
LOG.append(('grind texture 6.88-10.47', None, 'crumble_powder_tex_01 + tex_02 + tex_03, level = stamp speed (events.json stamp), '
            f'{len(segs)} stick-slip moves, silent in the holds'))
gc = [int(v) for v in rng.permutation(DRY_CRUNCH)]; gi = 0
for e in (e for e in sfx if e['k'] in ('bite', 'grind')):
    t = e['t']; p = pan_of(e['x'], e['y'], e['z'], t)
    if e['k'] == 'bite':   # steel lands on a stub: a crunch + crumble, and a barely-there steel knock
        b = gc[gi % len(gc)]; gi += 1; c = int(rng.choice([1, 2, 3, 4]))
        put(main, lp(vary(load('crunch_crisp', b), base=-150), 10000), t, p, .36, True, 'bite', clip_db=CLIP['bite'], ref_db=-22)
        put(main, hp(lp(vary(load('crumble_powder', c)), 8500), 200), t + U(.006, .015), p, .32, hold=.06, fade=.04)
        if e['i'] in (1, 6, 4, 0):
            m = int(rng.choice([3, 11, 14, 20]))
            put(main, lp(vary(load('metal_knock_soft', m)), 1800, 4), t + .001, p, .045, hold=.05, fade=.06)   # muted: no ring
        LOG.append(('bite', t, f'crunch_crisp_{b:02d} + crumble_powder_{c:02d}' + (f' + metal_knock_soft_{m:02d} (LP 1.8k)' if e['i'] in (1, 6, 4, 0) else '')))
    else:                  # a stick-slip move starts: the powder gives
        a = float(np.clip(e['amt'] / .06, .45, 1.15))
        b = gc[gi % len(gc)]; gi += 1; c = int(rng.choice([1, 2, 3, 4, 7]))
        put(main, lp(vary(load('crunch_crisp', b), base=-200), 9500), t, p, .40 * a, True, 'grind', clip_db=CLIP['grind'], ref_db=-22)
        put(main, hp(lp(vary(load('crumble_powder', c)), 8000), 200), t + U(.01, .03), p + U(-.1, .1), .30 * a, hold=.06, fade=.04)
        for _ in range(int(3 + 6 * a)):     # loose crumbs spitting out from the rim during the move
            add_grain(main, lp(grain(CRUMBS), 8000), t + U(.02, e['dur'] - .03), p + U(-.25, .25), .05 * a * db(U(-4, 1)))
        s = ''
        if U() < .5:
            r = int(rng.choice([2, 5, 9, 12])); s = f'; creak_{r:02d} (LP 1.4k)'
            put(main, hp(lp(vary(load('creak', r), base=-250), 1400, 4), 120), t + .01, 0.0, .09, hold=e['dur'] - .04, fade=.04)
            CREAK.append((t, t + e['dur'] + .01))
        LOG.append(('grind slip', t, f'crunch_crisp_{b:02d} + crumble_powder_{c:02d} + crumble grains{s}'))

# ---------------------------------------------------------------- 5. PAYOFF 11.17 (the slow-motion drive into powder)
TP = T_PAY
put(pay, lp(vary(load('crunch_crisp', 5), 100, 150, base=-250), 12000), TP, 0.0, 1.0, True, 'PAYOFF')
put(pay, lp(vary(load('crunch_crisp', 7), 100, 150, base=-200), 12000), TP + .003, -.18, .85)
put(pay, lp(vary(load('crunch_crisp', 10), 100, 150, base=-150), 11000), TP + .006, .2, .7)
put(pay, lp(vary(load('snap_brittle', 19), 100, 150, base=-300), 10000), TP + .001, .05, .65)
put(pay, hp(lp(vary(load('crumble_powder', 1)), 9000), 150), TP + .018, -.3, .55)
put(pay, hp(lp(vary(load('crumble_powder', 3)), 9000), 150), TP + .031, .32, .5)
nb = 0; tb = TP + .004
while tb < TP + .42:                   # a dense crunch burst as eight stubs collapse, thinning out
    u = (tb - TP) / .42
    add_grain(pay, lp(grain(TICKS, 200), 11000), tb, U(-.6, .6), .30 * (1 - u) ** 1.6 + .03); nb += 1
    add_grain(pay, lp(grain(CRUMBS, 200), 8500), tb + .002, U(-.6, .6), .28 * (1 - u) ** 1.2 + .03)
    tb += rng.exponential(1 / (520 * (1 - u) + 40))
# the drive (11.17-11.60): the crushing textures follow the stamp speed, wider and denser than the grind
n = int(.7 * SR)
pe = env_from_frames(np.clip((vst - .03) / .57, 0, 1.1) ** .7, TP, n, 15)
pe *= np.minimum(1, np.arange(n) / (.004 * SR))
py = .6 * tex_seg('crumble_powder/crumble_powder_tex_01.wav', n / SR, 150, 8500) + \
    .45 * tex_seg('crumble_powder/crumble_powder_tex_03.wav', n / SR, 250, 8500)
place_tex(pay, py, TP, pe, lambda t: -.25, .24)
place_tex(pay, .6 * tex_seg('crumble_powder/crumble_powder_tex_01.wav', n / SR, 150, 8500) +
          .45 * tex_seg('crumble_powder/crumble_powder_tex_02.wav', n / SR, 250, 8500), TP, pe, lambda t: .25, .24)
act = np.nonzero(pe > 0)[0]; MOTION.append((TP, TP + act[-1] / SR, 'payoff drive'))
put(pay, hp(lp(vary(load('creak', 12), base=-300), 1200, 4), 100), TP + .02, 0.0, .12, hold=.3, fade=.08); CREAK.append((TP, TP + .42))
# synthesized sub-bass weight (the ONLY synthesis): 55 Hz, 4 ms rise, 140 ms decay, centred
m = int(.55 * SR); tt = np.arange(m) / SR
sub = np.sin(2 * np.pi * 55 * tt + 1.2 * np.exp(-tt / .03)) * np.minimum(1, tt / .004) * np.exp(-tt / .14)
sub[-int(.04 * SR):] *= np.linspace(1, 0, int(.04 * SR))
F.place_sample(pay, np.concatenate([np.zeros(F.ONSET, np.float32), sub.astype(np.float32)]), TP, 0.0, .32, itd_ms=0)
LOG.append(('PAYOFF', TP, f'crunch_crisp_05 + crunch_crisp_07 + crunch_crisp_10 + snap_brittle_19 + crumble_powder_01/03 + '
            f'{nb} crunch+crumble grains + crumble_powder_tex_01/02/03 drive texture (stamp speed) + creak_12 (LP 1.2k) + synth 55 Hz sub'))
# the squeeze-out fans: a soft real powder 'fff' (pepper-mill / sandpaper grit, low-passed), down by ~12.0
tpf = next(e['t'] for e in sfx if e['k'] == 'puff'); dpf = 12.0 - tpf; n = int(dpf * SR); tt = np.arange(n) / SR
fe = np.minimum(1, tt / .03) * np.exp(-tt / .22) * np.minimum(1, (dpf - tt) / .08)
for sgn, rel in ((-1, 'crumble_powder/crumble_powder_tex_02.wav'), (1, 'crumble_powder/crumble_powder_tex_04.wav')):
    place_tex(pay, tex_seg(rel, dpf, 300, 2400), tpf, fe, lambda t, s=sgn: .55 * s, .075)
MOTION.append((tpf, 12.0, 'powder fans / dust settling'))
LOG.append(('powder fans', tpf, 'crumble_powder_tex_02 (L) + crumble_powder_tex_04 (R), LP 2.4k, 30 ms attack, 220 ms decay, gone by 12.0'))

# ---------------------------------------------------------------- 6. release, lift, late crumbs
e = next(e for e in sfx if e['k'] == 'release'); t = e['t']
put(main, hp(lp(vary(load('creak', 5), base=-200), 1500, 4), 120), t, 0.0, .10 * RG, hold=.2, fade=.06); CREAK.append((t, t + .28))
put(main, lp(vary(load('crumble_powder', 6)), 4500), t, -.1, .26 * RG, True, 'release')
put(main, lp(vary(load('crumble_powder', 5)), 4500), t + .022, .12, .18 * RG)
put(main, lp(vary(load('soft_thud', 13)), 1200, 4), t + .004, 0.0, .10 * RG)
n = int(.5 * SR); tt = np.arange(n) / SR
le = np.minimum(1, tt / .03) * np.exp(-tt / .12) * np.minimum(1, (.5 - tt) / .08)
_rd = tex_seg('crumble_powder/crumble_powder_tex_03.wav', .5, 400, 3500); _rd = 2.2 * np.tanh(_rd / 2.2)   # (audit) one crackle spike read as a click
place_tex(tex, _rd, t + .01, le, lambda v: 0.0, .035 * RG)
MOTION.append((t, t + .5, 'release dust'))
LOG.append(('release', t, 'creak_05 (LP 1.5k) + crumble_powder_06 + crumble_powder_05 + soft_thud_13 (LP 1.2k) + tex_03 dust (0.5 s)'))

# ---------------------------------------------------------------- 7. tray slide (stone glide, follows the tray speed)
e = next(e for e in sfx if e['k'] == 'slide'); t0, dur = e['t'], e['dur']
tray = np.array(ev['tray']); vtr = np.abs(np.gradient(tray)) * FPS
n = int((dur + .2) * SR)
se = env_from_frames(np.clip(vtr / vtr.max(), 0, 1) ** 1.2, t0, n, 30)
se[se < .03] = 0; se = uniform_filter1d(se, int(.02 * SR))     # silent at rest, gone within ~40 ms of stopping
sy = .7 * tex_seg('crumble_powder/crumble_powder_tex_04.wav', n / SR, 200, 1800) + \
    .5 * tex_seg('crumble_powder/crumble_powder_tex_01.wav', n / SR, 150, 1800)
place_tex(tex, sy, t0, se, lambda t: float(np.clip(.55 - 1.1 * (t - t0) / dur, -.6, .6)), .028)
act = np.nonzero(se > 0)[0]; MOTION.append((t0 + act[0] / SR, t0 + act[-1] / SR, 'tray slide'))
LOG.append(('tray slide', t0, 'crumble_powder_tex_04 (sandpaper) + tex_01, LP 1.8k, level = tray speed, panned R->L'))

# ---------------------------------------------------------------- 8. contact on the fresh ring (19.15)
e = next(e for e in sfx if e['k'] == 'contact'); t = e['t']
put(main, lp(vary(load('crunch_crisp', 13), base=-100), 10000), t, 0.0, .20, True, 'contact', hold=.05, fade=.04)
for j in range(5):
    add_grain(main, lp(grain(TICKS), 10000), t + .002 + .002 * j + U(0, .003), U(-.45, .45), .07)
put(main, lp(vary(load('metal_knock_soft', 14)), 1600, 4), t + .001, 0.0, .05, hold=.05, fade=.04)
LOG.append(('contact', t, 'crunch_crisp_13 + 5 crack-tick grains + metal_knock_soft_14 (LP 1.6k)'))


# ---------------------------------------------------------------- bus: fold the loop seam, tone, balance
def fold(b):
    o = b[:, :N].copy(); k = NT - N; o[:, :k] += b[:, N:N + k]; return o


main, tex, pay, hits = fold(main), fold(tex), fold(pay), fold(hits)
if os.environ.get('DUMP'): np.savez(os.environ['DUMP'], main=main, tex=tex, pay=pay)


def tone(x):
    """close-mic tone: 35 Hz HP, -3 dB peak dip at 4 kHz (no harsh 3-6 kHz), 16 kHz roll-off. (audit: the former -3.5 dB
    shelf above 5 kHz + 12 kHz roll-off, on top of 2.6-8 kHz low-passes on every layer, left 6-12 kHz at ~1% of the energy:
    the chalk read dull, not crisp; removed, and the per-layer low-passes opened to 7-12 kHz.)"""
    bb, aa = signal.iirpeak(4000, .8, fs=SR)
    x = hp(x, 35, 2)
    x = (x - (1 - db(-3)) * signal.lfilter(bb, aa, x, axis=1)).astype(np.float32)
    return lp(x, 16000, 2)


def bus_limit(x, thr, look=.002, rel=.03):
    k = int(look * SR) * 2 + 1
    env = maximum_filter1d(np.abs(x).max(0), k)
    g = np.minimum(1, thr / (env + 1e-12)); g = minimum_filter1d(g, int(rel * SR)); g = uniform_filter1d(g, k)
    return (x * g).astype(np.float32), float((g < .89).mean())


def softclip(x, c, knee=.55):
    """2x-oversampled soft-knee clipper (linear below knee*c, tanh up to c): shaves the 1-3 ms spikes of the cracks
    with no gain hold, so the body and the grit of each hit keep their level."""
    a = knee * c
    u = signal.resample_poly(x, 2, 1, axis=1)
    m = np.abs(u); y = np.where(m < a, u, np.sign(u) * (a + (c - a) * np.tanh((m - a) / (c - a))))
    return signal.resample_poly(y, 1, 2, axis=1).astype(np.float32)


def lufs(x):
    y = signal.lfilter([1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, 0.73248077421585], x, axis=1)
    y = signal.lfilter([1, -2, 1], [1, -1.99004745483398, 0.99007225036621], y, axis=1)
    B, H = int(.4 * SR), int(.1 * SR)
    z = np.array([(y[:, i:i + B] ** 2).mean(1).sum() for i in range(0, y.shape[1] - B, H)])
    lk = -0.691 + 10 * np.log10(z + 1e-20); z = z[lk > -70]
    z = z[-0.691 + 10 * np.log10(z) > -0.691 + 10 * np.log10(z.mean()) - 10]
    return -0.691 + 10 * np.log10(z.mean())


def rms100(x):
    m = (x[0] + x[1]) / 2; w = SR // 10
    return np.sqrt(np.convolve(m ** 2, np.ones(w) / w, 'same'))


# Gain staging in the FINAL (post-master) level domain. Sparse real foley has a ~28 dB peak-to-loudness ratio, so
# -15 LUFS needs some peak control: each primary one-shot already carries a soft transient clip (put(clip_db=...)),
# and here one look-ahead limiter holds every non-payoff peak at CEIL. The payoff bus is set so its 100 ms RMS sits
# PAY_MARGIN dB over the loudest other moment (its peak capped at PAY_PEAK), then G brings the whole to -15 LUFS.
# (audit) CEIL -3.5 -> -2.5: ~1.3 dB less soft-clipping on the snaps / bites (crisper transients); payoff still +5 dB
CEIL, PAY_MARGIN, PAY_PEAK = float(os.environ.get('CEIL', -2.5)), float(os.environ.get('PAY_MARGIN', 5.0)), -1.2
rest = tone(main) + tone(tex)
pr = float(np.sqrt(np.mean(pay[:, int(TP * SR):int((TP + .1) * SR)] ** 2))); sd = 1.3 * pr
payb = tone((sd * np.tanh(pay / sd)).astype(np.float32))          # dense, soft-clipped payoff
pw = slice(int((TP - .05) * SR), int((TP + .35) * SR))
pay100 = rms100(payb)[pw].max(); paypk = np.abs(payb).max()
G = 0.0; gp = 1.0 / paypk
for it in range(8):
    rl = softclip(rest, db(CEIL - G)); rl, f1 = bus_limit(rl, db(CEIL - G), rel=.005)
    _o = rms100(rl); _o[pw] = 0
    target = _o.max() * db(PAY_MARGIN)                 # the payoff's 100 ms RMS target (with the rest under it)
    for _ in range(4):                                 # payoff level up, its spikes soft-clipped at PAY_PEAK
        pc = softclip(payb * gp, db(PAY_PEAK - G), .5)
        gp *= float(np.clip(target / (rms100(rl + pc)[pw].max() + 1e-12), .5, 2.0))
    pc = softclip(payb * gp, db(PAY_PEAK - G), .5)
    mix = rl + pc
    G = -15.0 - lufs(mix)
rl = softclip(rest, db(CEIL - G)); rl, f1 = bus_limit(rl, db(CEIL - G), rel=.005); mix = rl + pc
gr = {}
for t, k in ONSETS:
    i = int((t % DUR) * SR); seg = slice(max(i - 240, 0), i + 2400)
    gr.setdefault(k.split('-')[0], []).append(20 * np.log10(np.abs(rest[:, seg]).max() + 1e-12) + G - CEIL)
    if os.environ.get('GRSTAT') and k == 'snap': print(f'  snap {t:.3f}: {gr["snap"][-1]:.1f} dB')
print('peak reduction by the clipper on primary hits (dB, min/median/max):',
      {k: (round(max(min(v), 0), 1), round(max(float(np.median(v)), 0), 1), round(max(max(v), 0), 1)) for k, v in gr.items() if k != 'PAYOFF'})
print(f'final-domain gain G {G:+.1f} dB; {f1 * 100:.1f}% of samples limited > 1 dB; payoff peak '
      f'{20 * np.log10(np.abs(pc).max() * db(G)):.1f} dBFS (pre-clip {20 * np.log10(paypk * gp * db(G)):.1f})')
_r = rms100(mix); _o = _r.copy(); _o[pw] = 0
print(f'payoff 100 ms RMS {20 * np.log10(_r[pw].max() / _o.max()):+.1f} dB over the loudest other moment '
      f'({np.argmax(_o) / SR:.2f}s) (pre-master)')
mix = (mix * db(G)).astype(np.float32)
mix[np.abs(mix) < 1e-7] = 0                                       # true zero between events
RAW_DB = -23.0                                                    # raw.wav sits 23 dB under the target level, so
mix = mix * db(RAW_DB)                                            # master.sh's -24 dB compressor barely touches it
os.makedirs(os.path.join(HERE, 'build'), exist_ok=True)
sf.write(os.path.join(HERE, 'build', 'raw.wav'), mix.T, SR, subtype='PCM_24')
stem = tone(hits) * db(G + RAW_DB)
sf.write(os.path.join(HERE, 'build', 'stem_events.wav'), stem.T, SR, subtype='PCM_24')
json.dump(dict(onsets=sorted([(t % DUR, k) for t, k in ONSETS]), transients=sorted(t % DUR for t in TRANS),
               motion=sorted([(a, b, w) for a, b, w in MOTION]), creak=sorted(CREAK), used=sorted(USED), log=LOG),
          open(os.path.join(HERE, 'build', 'foley_used.json'), 'w'), indent=1)
print(f'files used: {len(USED)}; wrote build/raw.wav ({N / SR:.3f}s)')
