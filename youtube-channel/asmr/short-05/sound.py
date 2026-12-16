"""Close-mic ASMR soundtrack for short-05 (lint roller on a dusty sage velvet cushion), REAL recorded foley.

v2 (owner feedback Dec 15: "sounds fake/synthetic, not crunchy/crisp enough, doesn't match the action",
"it's not very quiet in the background"). The synthesized v1 score is kept as sound_synth.py.

- Every contact is a real recording (or a 2-5 layer stack) from ../foley (FSD50K / Freesound, CC0 + CC-BY 3.0),
  placed with foley.place_sample so its 5 ms transient lands exactly on the event sample from events.json; every hit is
  varied (file, pitch +-100-200 cents, gain +-2 dB, tilt) and scaled by the event's size / energy.
- Material: the sticky sheet on velvet = tacky tape-peel crackle (granular stream of real tape-peel recordings, grain
  density and level follow the roller speed) + one real tack tick per picked-up lint piece (placed at its own x) + a
  soft velvet rub under it; set-downs = soft dull thud + fabric; lift-offs = real tape release; the macro sheet peel =
  real peel crackle whose density follows the peel speed, with tape-rip accents and a plastic-sheet flutter on release;
  the walnut clothes brush = soft fabric rub / brush grains following brush speed; the cushion swap = fabric slides.
- Payoff (12.45 s lift-off): long sellotape release + slow peel burst + tape rip + velvet rub + cushion thud, and a
  synthesized sub-bass weight (the only synthesis).
- QUIET: no bed, no room tone, no hiss. Textures exist only while something moves (fade-out <= 80 ms), every sample
  tail is gated, and a final activity gate built from events.json fades the mix to digital silence in every gap.
- Circular timeline: stroke 1 starts at -1.6 s (= 18.4 s); the padded head/tail are folded back for a seamless loop."""
import json, os, sys
import numpy as np
from scipy import signal
from scipy.io import wavfile
from scipy.ndimage import median_filter, minimum_filter1d

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'foley'))
import foley  # noqa: E402

SR = foley.SR
rng = np.random.default_rng(505)
ev = json.load(open(os.path.join(HERE, 'events.json')))
FPS, DUR, T0 = ev['fps'], ev['duration'], ev['T0']
NS = int(round(DUR * SR))
PAD = 2.5
P = int(PAD * SR)
N = NS + 2 * P
db = lambda x: 10 ** (x / 20)


class Mix:
    def __init__(self, n):
        self.L = np.zeros(n, np.float32); self.R = np.zeros(n, np.float32)


mix = Mix(N)
used = set()      # foley files actually placed (for credits)
log = []          # (t, kind, dur_s) of every placed sound (gate, click-scan exclusions, sync check)


def pan_x(x):     # world x on the overhead shot -> stereo position (|pan| <= .4 keeps ILD <= 6 dB)
    return float(np.clip(.27 * x - .06, -.4, .4))


# ---------- filters ----------
def lp(x, f, o=2): return signal.sosfilt(signal.butter(o, f, 'lowpass', fs=SR, output='sos'), x).astype(np.float32)
def hp(x, f, o=2): return signal.sosfilt(signal.butter(o, f, 'highpass', fs=SR, output='sos'), x).astype(np.float32)


def peq(x, f0, gain_db, q=1.0):
    A = 10 ** (gain_db / 40); w = 2 * np.pi * f0 / SR; al = np.sin(w) / (2 * q)
    b = [1 + al * A, -2 * np.cos(w), 1 - al * A]; a = [1 + al / A, -2 * np.cos(w), 1 - al / A]
    return signal.lfilter(np.array(b) / a[0], np.array(a) / a[0], x).astype(np.float32)


def shelf_hi(x, f0, gain_db):
    A = 10 ** (gain_db / 40); w = 2 * np.pi * f0 / SR; al = np.sin(w) / 2 * np.sqrt(2); c = np.cos(w); r = 2 * np.sqrt(A) * al
    b = [A * ((A + 1) + (A - 1) * c + r), -2 * A * ((A - 1) + (A + 1) * c), A * ((A + 1) + (A - 1) * c - r)]
    a = [(A + 1) - (A - 1) * c + r, 2 * ((A - 1) - (A + 1) * c), (A + 1) - (A - 1) * c - r]
    return signal.lfilter(np.array(b) / a[0], np.array(a) / a[0], x).astype(np.float32)


# ---------- sample access ----------
PAL = {   # curated per material
    'tick': [('tape_peel', i) for i in (1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 12, 16, 17, 18)],          # adhesive grabbing a fibre
    'peel_long': [('tape_peel', i) for i in (13, 15, 19, 14, 20, 10)],                             # tape letting go (lifts)
    'rip': [('tape_tear', i) for i in (1, 2, 3, 4, 5, 8, 9)],
    'fluff': [('fabric_rub', i) for i in (1, 2, 4)],
    'thud': [('soft_thud', i) for i in (1, 4, 5, 7, 13)],                                          # felt / cushion: dull
    'fabric': [('fabric_rub', i) for i in (1, 2, 3, 4)],
    'bristle': [('fabric_brush', i) for i in (1, 2)],
    'flutter': [('rustle_plastic', i) for i in (5, 8, 11, 14, 17)],                                # the plastic-backed sheet
}
_last = {}


def rel_of(cat, i):
    return foley.files(cat)[(i - 1) % len(foley.files(cat))]


def pick(pal):
    L = PAL[pal]
    while True:
        j = int(rng.integers(len(L)))
        if len(L) == 1 or j != _last.get(pal): break
    _last[pal] = j
    cat, i = L[j]
    used.add(rel_of(cat, i))
    return foley.load(cat, i - 1).astype(np.float32)


def fade_tail(x, ms=6):
    n = min(len(x), int(ms * SR / 1000))
    if n > 1: x[-n:] *= (np.cos(np.linspace(0, np.pi / 2, n)) ** 2).astype(np.float32)
    return x


def gate_tail(x, floor_db=-42):
    """cut the recording where its envelope falls floor_db under its peak for good (no noise-floor tails)."""
    w = int(.005 * SR)
    if len(x) < 3 * w: return x
    env = np.sqrt(np.convolve(x * x, np.ones(w) / w, 'same'))
    thr = env.max() * db(floor_db)
    above = np.where(env > thr)[0]
    end = min(len(x), int(above[-1]) + w) if len(above) else len(x)
    return fade_tail(x[:end].copy(), 8)


def get(pal, cents=150, gain_db=2, cut=None, length=None, hpf=None, x=None):
    """a varied copy of a real one-shot (onset kept at 5 ms). length: keep that many seconds (cosine fade)."""
    x = foley.vary(pick(pal) if x is None else x, rng, pitch_cents=cents, gain_db=gain_db, tilt_db=1.5)
    if length is not None: x = x[:int(length * SR)].copy()
    if cut: x = lp(x, cut)
    if hpf: x = hp(x, hpf)
    return gate_tail(fade_tail(x))


def soft(x, crest=4.0):
    """tame only the first-millisecond spike (peak -> crest x its loudest 10 ms RMS); the body is untouched."""
    w = int(.01 * SR)
    if len(x) < w: return x
    r = np.sqrt(np.convolve(x * x, np.ones(w) / w, 'same')).max() + 1e-9; lim = r * crest
    return (np.tanh(x / lim) * lim).astype(np.float32)


def put(x, t, pan=0.0, gain=1.0, kind='x', crest=4.0):
    """place so the sample's 5 ms onset lands on story time t (s; the padded timeline adds PAD)."""
    if kind not in ('sub', 'grain', 'tex'): x = soft(x, crest)
    foley.place_sample(mix, x, t + PAD, float(np.clip(pan, -.6, .6)), gain)
    log.append((float(t), kind, len(x) / SR))


# ---------- texture grains: random windowed slices of the steady regions of real texture recordings ----------
def region(rel, a, b):
    used.add(rel)
    x = foley._read(rel)
    x = x[int(a * SR):int(b * SR)].astype(np.float32)
    return x / (np.sqrt(np.mean(x * x)) + 1e-9) * .08          # every region at the same RMS


TEX_ROLL = [region('tape_peel/tape_peel_tex_03.wav', 3.6, 5.6), region('tape_peel/tape_peel_tex_03.wav', 0.4, 1.0),
            region('tape_peel/tape_peel_tex_01.wav', 0.1, 1.6), region('tape_peel/tape_peel_tex_05.wav', 0.2, 0.9)]
TEX_PEEL = [region('tape_peel/tape_peel_tex_03.wav', 3.6, 5.6), region('tape_peel/tape_peel_tex_04.wav', 3.7, 4.2),
            region('tape_peel/tape_peel_tex_01.wav', 0.1, 1.6)]
TEX_VELVET = [region('fabric_rub/fabric_rub_tex_03.wav', 0.0, 3.4)]
TEX_BRUSH = [region('fabric_rub/fabric_rub_tex_03.wav', 0.0, 3.4), region('fabric_rub/fabric_rub_03.wav', 0.0, 0.42),
             region('fabric_rub/fabric_rub_02.wav', 0.0, 0.19), region('fabric_rub/fabric_rub_tex_02.wav', 0.0, 1.4)]


def grain(pool, dur, cents=200):
    src = pool[int(rng.integers(len(pool)))]
    n = int(dur * SR); n = min(n, len(src) - 1)
    s = int(rng.integers(0, len(src) - n))
    g = src[s:s + n].copy()
    r = 2 ** (rng.uniform(-cents, cents) / 1200)
    g = signal.resample_poly(g, int(round(r * 1000)), 1000).astype(np.float32)
    k = max(8, int(.004 * SR)); w = np.ones(len(g), np.float32)
    w[:k] = np.sin(np.linspace(0, np.pi / 2, k)) ** 2; w[-k:] = w[:k][::-1]
    return np.concatenate([np.zeros(foley.ONSET, np.float32), g * w])


DUCK = sorted([t % DUR for t, x in ev['snd']['seam']] + [ev['PEEL'][2]])     # key contacts the texture makes room for


def duck(t):
    d = min(abs(((t - k) + DUR / 2) % DUR - DUR / 2) for k in DUCK)
    return 1.0 if d > .06 else .3 + .7 * d / .06


def stream(t0, t1, act_fn, pool, rate_max, dur_rng, gain, pan_fn, cut=None, hpf=None, spread=.05, kind='grain', tail=.05):
    """inhomogeneous-Poisson grain stream: rate = rate_max * act, grain gain = gain * act^.6 (act 0..~1.3)."""
    t = t0
    while True:
        a = max(act_fn(t), 0)
        t += rng.exponential(1 / max(rate_max * max(a, .05), 1e-3))
        if t >= t1: break
        a = act_fn(t)
        if a < .02 or rng.random() > min(1, a / max(a, .05)): continue
        g = grain(pool, rng.uniform(*dur_rng))
        for tau in np.arange(.005, len(g) / SR, .005):        # motion stops inside the grain: end it <= 60 ms later
            if act_fn(t + tau) <= 0:
                g = fade_tail(g[:foley.ONSET + int((tau + tail) * SR)].copy(), 25 if tail > .02 else 6); break
        if cut: g = lp(g, cut)
        if hpf: g = hp(g, hpf)
        put(g, t, pan_fn(t) + rng.uniform(-spread, spread), gain * a ** .6 * db(rng.uniform(-3, 2)) * duck(t), kind)


# ---------- motion curves (story time T0 .. T0 + duration) ----------
tr = ev['track']; nF = len(tr['z']); tf = T0 + np.arange(nF) / FPS
z = np.array(tr['z']); lift = np.array(tr['lift']); mode = np.array(tr['mode'])
down = (lift < .004) & (mode == 0)
speed = median_filter(np.abs(np.gradient(z)) * FPS * down, 5)          # the 10.3 s camera-cut spike is removed
speed = np.clip(speed, 0, 2.3)
peel = np.array(tr['peel']); peel_v = np.clip(np.gradient(peel) * FPS, 0, None)
bx, bz, bl, bv = (np.array(tr[k]) for k in ('bx', 'bz', 'bl', 'bv'))
bspeed = np.hypot(np.gradient(bx), np.gradient(bz)) * FPS * ((bl < .012) & (bv > 0))


def story(t):          # video time -> story time in [T0, T0 + DUR)
    return (t - T0) % DUR + T0


def curve(arr, t): return float(np.interp(story(t), tf, arr))


S4 = ev['S4']; CUT2 = ev['CUT2']; PAY = ev['payoff']


def roll_act(i):
    s = ev['strokes'][i]
    a0 = s['t0'] if i < 3 else CUT2

    def f(t):
        if t < a0 or t > s['t1']: return 0.0
        a = curve(speed, t) / 1.8
        if i == 3:
            if t < CUT2 + .04: a *= (t - CUT2) / .04                     # arrives with the picture cut
            a *= 1 + .1 * np.clip((t - S4['t_go']) / .2, 0, 1)            # the last pass over the clump is a bit hotter
            if t > S4['t_rest'] - .05: a = 0.0                            # at rest: silence before the payoff lift
        return a if a > .03 else 0.0
    return f


# ---------- 1. rolling: tacky crackle stream + velvet rub, density/level follow roller speed ----------
STROKE_G = [1.0, .8, .9, 1.0]       # a little level contour across the four passes
for i, s in enumerate(ev['strokes']):
    f = roll_act(i); p = pan_x(s['x'])
    a0 = s['t0'] if i < 3 else CUT2
    stream(a0, s['t1'], f, TEX_ROLL, 70, (.03, .07), .55 * STROKE_G[i], lambda t, p=p: p, cut=8500, hpf=350, spread=.12)      # adhesive crackle
    stream(a0, s['t1'], f, TEX_VELVET, 14, (.12, .22), .25 * STROKE_G[i], lambda t, p=p: p, cut=3800, hpf=300, spread=.08)    # velvet nap under the sheet

# ---------- 2. every lint piece the sheet grabs: its own real tack tick, placed at its x ----------
in_s4 = lambda t: S4['t_go'] - .01 <= t <= PAY + .05
for t, x, v, sc in ev['snd']['picks']:
    p = pan_x(x) + rng.uniform(-.05, .05)
    g = .16 * sc * db(rng.uniform(-4, 1)) * (1.15 if in_s4(t) else 1.0) * duck(t) * STROKE_G[next((i for i, s in enumerate(ev['strokes']) if s['t0'] - .1 <= story(t) <= s['t1'] + .1), 3)]
    if v in (0, 1, 2):
        put(get('tick', cents=200, length=rng.uniform(.012, .028), cut=8000, hpf=400), t, p, g, 'pick')
    elif v == 3:      # a little fluff: soft fabric crinkle + a faint tack
        put(get('fluff', cents=200, length=rng.uniform(.025, .045), cut=5000, hpf=300), t, p, g * .9, 'pick')
        put(get('tick', cents=200, length=.012, cut=7000, hpf=500), t + .002, p, g * .4, 'pick')
    else:             # a thread: a thin real tape 'tsip'
        put(get('rip', cents=150, length=rng.uniform(.05, .08), cut=7000, hpf=500), t, p, g * .8, 'pick')

# ---------- 3. the sheet's cut edge passing the contact, once per turn: soft dull knock + tacky tick ----------
for t, x in ev['snd']['seam']:
    put(get('thud', cut=1600, hpf=90, length=.12), t, pan_x(x), .32, 'seam', crest=3.0)
    put(get('tick', length=.03, cut=7000, hpf=500), t + .001, pan_x(x), .3, 'seam')

# ---------- 4. set-downs (felt-dull cushion thud + velvet + tack) and lift-offs (tape release) ----------
for t, x, a in ev['snd']['down']:
    if a <= 0: continue
    put(get('thud', cut=1800, hpf=60), t, 0.0, .55 * a, 'down', crest=3.0)
    put(get('fabric', length=.14, cut=4500, hpf=250), t + .003, pan_x(x), .22 * a, 'down')
    put(get('tick', length=.025, cut=7500, hpf=500), t + .006, pan_x(x), .2 * a, 'down')

for t, x, a in ev['snd']['lift']:
    if abs(t - PAY) < .01: continue
    p = pan_x(x)
    put(get('peel_long', length=.16, cut=8000, hpf=300), t, p, .42 * a, 'lift')
    put(get('tick', length=.03, cut=7500, hpf=500), t + .004, p + .05, .25 * a, 'lift')


def payoff():
    """the loudest, richest moment: the whole sticky sheet lets go of the velvet as the roller lifts off."""
    t, p = PAY, pan_x(.43)
    lay = []
    x = get('peel_long', cents=100, cut=9000, hpf=200); lay.append((x, 0.0, p, .80))                # long sellotape release
    burst = foley._read('tape_peel/tape_peel_tex_04.wav'); used.add('tape_peel/tape_peel_tex_04.wav')
    seg = burst[int(3.66 * SR):int(4.12 * SR)].copy()
    on = int(np.argmax(np.abs(seg) > np.abs(seg).max() * .3))
    seg = np.concatenate([np.zeros(foley.ONSET, np.float32), seg[max(0, on - 24):]])
    lay.append((get(None, cents=100, cut=8000, hpf=150, x=seg), .006, p - .08, .75))              # slow peel burst
    lay.append((get('rip', cents=100, cut=8500, hpf=250), .012, p + .1, .5))                       # tape rip
    lay.append((get('fabric', cents=100, cut=4000, hpf=200), .02, p, .35))                         # velvet nap springs up
    lay.append((get('thud', cents=100, cut=1500, hpf=45), .03, 0.0, .7))                           # the cushion springs back
    lay.append((get('peel_long', cents=150, cut=8500, hpf=250), .045, p + .12, .55))                # the far half of the sheet lets go
    for x, d, pp, g in lay: put(x, t + d, pp, g, 'payoff', crest=3.2)
    # the synthesized sub-bass weight (allowed only here): 56 -> 42 Hz, 3 ms attack, 150 ms decay, centred
    n = int(.6 * SR); tt = np.arange(n) / SR
    sub = np.sin(2 * np.pi * np.cumsum(56 - 14 * np.minimum(tt / .2, 1)) / SR) * np.exp(-tt / .15) * np.minimum(1, tt / .003)
    sub = fade_tail(np.concatenate([np.zeros(foley.ONSET), sub]).astype(np.float32), 60)
    put(sub, t + .01, 0.0, .32, 'sub')


payoff()

# ---------- 5. the macro sheet peel: tab, tacky tear (density follows peel speed), release ----------
pt, p0, p1 = ev['PEEL']
for k in range(5):     # the tab's first tacky separations
    tk = pt + .03 + k * .06 + rng.uniform(0, .02)
    put(get('tick', length=rng.uniform(.02, .04), cut=7500, hpf=400), tk, rng.uniform(-.1, .1), .3 * (.6 + .1 * k), 'peel_tick')
pv_max = peel_v.max()
peel_act = lambda t: (curve(peel_v, t) / pv_max * min(1, max(.15, (p1 - .025 - t) / .1)) * (t < p1 - .025) if pt <= t <= p1 else 0.0)   # the tear gives way to the release
stream(pt + .1, p1, peel_act, TEX_PEEL, 110, (.03, .08), .5, lambda t: .05 * np.sin(2 * np.pi * .4 * (t - pt)), cut=8500, hpf=300, spread=.2, tail=.012)
tk = p0                # rip accents riding on the tear, rate ~ 6/s at full speed
while tk < p1 - .12:
    a = peel_act(tk)
    if a > .1: put(get('rip', cents=200, length=rng.uniform(.04, .07), cut=7500, hpf=400), tk, rng.uniform(-.15, .15), .3 * a, 'peel_tick')
    tk += rng.uniform(.13, .22)
put(get('rip', cents=120, cut=8500, hpf=300), p1, .05, .9, 'release')
put(get('tick', cents=120, length=.04, cut=8500, hpf=400), p1 + .002, -.05, .5, 'release')                    # the sheet tears free
put(get('flutter', cents=120, cut=6000, hpf=300), p1 + .025, .12, .3, 'release')        # the plastic-backed sheet flutters

# ---------- 6. the walnut clothes brush: soft fabric brushing, level/density follow brush speed, moves with the brush ----------
B = ev['BRUSH']; bt = B['t']
bs_max = np.percentile(bspeed[bspeed > 0], 95)
brush_act = lambda t: curve(bspeed, t) / bs_max if bt[1] - .02 <= t <= bt[2] + .1 else 0.0
bpan = lambda t: pan_x(curve(bx, t))
stream(bt[1], bt[2] + .1, brush_act, TEX_BRUSH, 22, (.12, .26), .2, bpan, cut=4500, hpf=220, spread=.1, kind='tex')
tk = bt[1] + .25       # individual bristle flicks, ~3/s (well under 6 Hz)
while tk < bt[2] - .1:
    a = brush_act(tk)
    if a > .2: put(get('bristle', cents=200, cut=5000, hpf=300), tk, bpan(tk), .08 * a, 'bristle')
    tk += rng.uniform(.25, .42)
put(get('thud', cut=1500, hpf=90, length=.15), bt[1], bpan(bt[1]), .22, 'brush_on', crest=3.0)          # touchdown
put(get('bristle', cut=5000, hpf=250), bt[1] + .004, bpan(bt[1]), .2, 'brush_on')
put(get('fabric', length=.15, cut=4500, hpf=250), bt[2], bpan(bt[2]), .18, 'brush_off')                 # bristles leave the pile

# ---------- 7. the reset: clean cushion slides out left, dusty one slides in from the right ----------
r0, r1 = ev['RESET']
slide_act = lambda t: float(np.sin(np.pi * np.clip((t - r0) / (r1 - r0), 0, 1)) ** 1.5) * .55
stream(r0, r1, slide_act, TEX_BRUSH, 18, (.12, .22), .25, lambda t: -.6 * (t - r0) / (r1 - r0), cut=3500, hpf=200, spread=.05, kind='tex')
stream(r0, r1, slide_act, TEX_BRUSH, 18, (.12, .22), .25, lambda t: .6 * (1 - (t - r0) / (r1 - r0)), cut=3500, hpf=200, spread=.05, kind='tex')
put(get('thud', cut=1300, hpf=80, length=.15), r1 - .01, .05, .25, 'settle', crest=3.0)
for k in range(3):
    put(get('tick', length=.015, cut=6500, hpf=600), r1 + rng.uniform(0, .08), rng.uniform(-.2, .3), .08, 'settle')


# ---------- 8. fold the padded timeline into an exact loop ----------
def fold(x):
    y = x[P:P + NS].copy(); tail = x[P + NS:]; head = x[:P]
    y[:len(tail)] += tail[:NS]; y[NS - len(head):] += head
    return y


L, R = fold(mix.L), fold(mix.R)

# ---------- 9. activity gate from events.json (circular): digital silence between events / motions ----------
gate = np.zeros(NS, np.float32)


def open_(a, b):
    i, j = int(np.floor(a * SR)), int(np.ceil(b * SR))
    gate[np.arange(i, j) % NS] = 1


for t, k, d in log:
    hold = {'sub': .55, 'payoff': .6}.get(k, min(d, .3))
    open_(t - .006, t + hold)
log_t = np.array([t for t, _, _ in log])
sm = int(.008 * SR); kern = np.hanning(2 * sm + 1); kern /= kern.sum()
g2 = signal.fftconvolve(np.concatenate([gate[-sm:], gate, gate[:sm]]), kern, 'same')[sm:-sm]
g2 = np.clip(g2, 0, 1).astype(np.float32)
L *= g2; R *= g2


# ---------- 10. close-mic tone: tame 3-6 kHz edge, soft top, a little body; circular filtering ----------
def tone(x):
    x = hp(x, 35)
    x = peq(x, 4200, -3.0, .9)
    x = peq(x, 3000, -1.0, 1.4)
    x = peq(x, 220, 1.5, .8)
    x = shelf_hi(x, 7000, -3.0)
    return x


def circ(x, fn, k=SR // 2):
    z = fn(np.concatenate([x[-k:], x, x[:k]])); return z[k:len(x) + k]


L, R = circ(L, tone), circ(R, tone)
M_, S_ = (L + R) / 2, (L - R) / 2
x = np.stack([M_ + .85 * S_, M_ - .85 * S_]).astype(np.float32)      # mono-safe width
x = x / (np.max(np.abs(x)) + 1e-9) * db(-1)

# ---------- 11. transparent look-ahead peak control (circular) so master.sh's limiter barely works ----------
import re, subprocess
os.makedirs(os.path.join(HERE, 'build'), exist_ok=True)


def lufs_of(x):
    tmp = os.path.join(HERE, 'build', '_plr.wav'); wavfile.write(tmp, SR, (x.T * 32767).astype(np.int16))
    r = subprocess.run(['ffmpeg', '-nostats', '-i', tmp, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
    os.remove(tmp); return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', r)[-1])


def tpeak(x):
    u = np.abs(signal.resample_poly(x, 4, 1, axis=1)).max(0)
    return u[:x.shape[1] * 4].reshape(-1, 4).max(1)


la, rel = int(.0015 * SR), int(.006 * SR)
PLR = float(os.environ.get('PLR', 13.5))
for it in range(3):
    I = lufs_of(x); ceil = db(I + PLR)
    g = np.minimum(1, ceil / np.maximum(tpeak(x), 1e-9))
    k = la + rel; ge = np.concatenate([g[-k:], g, g[:k]])
    gm = minimum_filter1d(ge, size=la + rel + 1, origin=(rel - la) // 2)
    w = np.hanning(2 * la + 1); w /= w.sum()
    gs = np.convolve(gm, w, 'same')[k:-k]
    print(f'  peak pass {it}: {I:.1f} LUFS, max reduction {-20 * np.log10(gs.min()):.1f} dB, {np.mean(gs < db(-1)) * 100:.2f}% of samples > 1 dB')
    x = x * gs
x = x * db(-28 - lufs_of(x))
x *= g2                                                        # keep the gaps exactly silent
# (audit fix) master.sh's alimiter delays the audio by 47 samples and starts audio.wav with 47 zeros: a 1 ms hole at
# the loop point. Advance raw.wav by 47 samples (events stay sample-locked after mastering) and dip the seam smoothly
# (3 ms fade out / the 47 zeros / 3 ms fade in) so the hole cannot click.
MD = 47; _f3 = int(.003 * SR); _dip = np.ones(x.shape[1], np.float32)
_dip[-_f3:] = np.cos(np.linspace(0, np.pi / 2, _f3)) ** 2; _dip[:MD] = 0; _dip[MD:MD + _f3] = np.sin(np.linspace(0, np.pi / 2, _f3)) ** 2
x = np.roll(x * _dip, -MD, axis=1)
wavfile.write(os.path.join(HERE, 'build', 'raw.wav'), SR, (x.T * 32767).astype(np.int16))
json.dump(dict(log=log, gate_open_s=float(g2.mean() * DUR), used=sorted(used)),
          open(os.path.join(HERE, 'build', 'foley_log.json'), 'w'))
print(f'wrote build/raw.wav ({NS / SR:.3f}s), {len(log)} placed sounds, {len(used)} foley files, gate open {g2.mean() * 100:.0f}%')
