"""Close-mic ASMR soundtrack for short-04 (sugar-glass panes under a knurled steel roller), REAL recorded foley.

v2 (owner feedback Dec 15: "sounds fake/synthetic, not crunchy/crisp enough, doesn't match the action",
"it's not very quiet in the background"). The synthesized score is kept as sound_synth.py.

- Every contact, hairline tick, break, snap, drop, shard landing and crumb is a real recording (or a 2-4 layer stack of
  real recordings) from ../foley (FSD50K / Freesound, CC0 + CC-BY 3.0), placed with foley.place_sample so the
  recording's 5 ms transient lands exactly on the event sample from events.json. Each hit is varied (sample index,
  pitch +-100-200 cents, gain +-2 dB, tilt) and scaled by the event's size.
- Material: candy pane breaks = crisp crunch (nut / celery / shell cracks) + dry snap + thin-ice crackle;
  hairline ticks = short slices of thin-ice crackle; shards landing = glass clicks; crumbs = dry crumble grains;
  roller meeting a pane edge = muted wood tap + short candy-crunch bite with a faint, low-passed metal tick; roller dropping into the mosaic =
  soft thud; stall = sparse real wood creaks; payoff = bottle-smash + shell crunch + chips crumple + ice crackle
  stack, a half-speed (slow-motion) glass layer, and a synthesized sub-bass weight (the only synthesis).
- Rolling over crushed candy = a stream of real crunch grains whose density follows drive.crush x drive.v, with a
  low real gritty texture under it, both gated to the motion (fade-out <= 80 ms after the crushing stops).
  Rolling on an intact pane or on walnut is silent, as is the stall: no bed, no hiss, no room tone.
- A final activity gate (built from events.json only) fades everything to digital silence in the gaps, so sample
  noise floors cannot stack up.
- The clip loops: everything is rendered on a padded timeline and the head and tail are folded back (circular)."""
import json, os, sys
import numpy as np
from scipy import signal
from scipy.io import wavfile

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'foley'))
import foley  # noqa: E402

SR = foley.SR
rng = np.random.default_rng(404)
ev = json.load(open(os.path.join(HERE, 'events.json')))
FPS, DUR, NF, PER = ev['fps'], ev['duration'], ev['frames'], ev['PER']
NS = NF * SR // FPS                      # exact samples of the loop
PAD = 2.5
P = int(PAD * SR)
N = NS + 2 * P
cam = np.array(ev['cam'])
db = lambda x: 10 ** (x / 20)


class Mix:
    def __init__(self, n):
        self.L = np.zeros(n, np.float32); self.R = np.zeros(n, np.float32)


mix = Mix(N)
used = set()                              # foley files actually placed (for credits)
log = []                                  # (t, kind) of every placed transient (for the click scan / sync check)


# ---------- screen position -> pan (same camera maths as the synth score) ----------
def pan_of(x, y, z, t):
    f = int(round(t * FPS)); k = f // NF; c = cam[f - k * NF].copy(); c[0] += k * PER; c[3] += k * PER
    pos, tgt, fov = c[0:3], c[3:6], c[6]
    fw = tgt - pos; fw /= np.linalg.norm(fw); rt = np.cross(fw, [0, 1, 0]); rt /= np.linalg.norm(rt)
    rel = np.array([x, y, z]) - pos; depth = max(.3, rel @ fw)
    hf = np.tan(np.radians(fov) / 2) * 9 / 16
    return float(np.clip((rel @ rt) / depth / hf * .7, -.85, .85))   # gentle binaural, never hard-panned


# ---------- filters ----------
def lp(x, f, o=2): return signal.sosfilt(signal.butter(o, f, 'lowpass', fs=SR, output='sos'), x).astype(np.float32)
def hp(x, f, o=2): return signal.sosfilt(signal.butter(o, f, 'highpass', fs=SR, output='sos'), x).astype(np.float32)


def peq(x, f0, gain_db, q=1.0):
    A = 10 ** (gain_db / 40); w = 2 * np.pi * f0 / SR; al = np.sin(w) / (2 * q)
    b = [1 + al * A, -2 * np.cos(w), 1 - al * A]; a = [1 + al / A, -2 * np.cos(w), 1 - al / A]
    return signal.lfilter(np.array(b) / a[0], np.array(a) / a[0], x).astype(np.float32)


# ---------- sample access ----------
PAL = {   # curated per material; chewing/eating, hand-snap and long musical clinks excluded
    'crunch': [('crunch_candy', i) for i in (1, 2, 3, 4, 5, 6, 7, 8, 9, 12, 14, 15, 16, 17, 19, 20)]
              + [('crunch_crisp', i) for i in (1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 14, 15, 19, 20)],
    'nutcrack': [('crunch_candy', i) for i in (4, 8, 14, 16, 17, 19, 20)] + [('crunch_crisp', i) for i in (3, 6, 8, 13, 15)],
    'snap': [('snap_brittle', i) for i in (1, 4, 5, 6, 7, 9, 10, 11, 15)],
    'crackle': [('crackle_glass_thin', i) for i in range(1, 9)],
    'shard': [('tinkle', i) for i in (3, 7, 8, 11, 13, 14, 15, 17, 19)],
    'shatter_s': [('shatter_small', i) for i in (2, 7, 9, 15, 16, 17, 18, 19)],
    'shatter_l': [('shatter_small', i) for i in (1, 3, 10, 14)],
    'crumb': [('crumble_powder', i) for i in (1, 2, 3)] + [('crunch_candy', i) for i in (2, 7, 12)],
    'thud': [('soft_thud', i) for i in (1, 2, 3, 4, 6)],
    'tap': [('wood_tap', i) for i in (4, 7, 16, 5, 11)],
    'metal': [('metal_knock_soft', i) for i in (11, 13, 16, 20)],
    'creak': [('creak', i) for i in (1, 2, 4, 9)],
}
_last = {}


def pick(pal):
    """a random member of a palette, never the same file twice in a row."""
    L = PAL[pal]
    while True:
        j = int(rng.integers(len(L)))
        if len(L) == 1 or j != _last.get(pal): break
    _last[pal] = j
    cat, i = L[j]
    rel = foley.files(cat)[(i - 1) % len(foley.files(cat))]
    used.add(rel)
    return foley.load(cat, i - 1).astype(np.float32)


def fade_tail(x, ms=6):
    n = min(len(x), int(ms * SR / 1000))
    if n > 1: x[-n:] *= np.cos(np.linspace(0, np.pi / 2, n)) ** 2
    return x


def get(pal, cents=150, gain_db=2, cut=None, length=None, hpf=None):
    """a varied copy of a real sample (onset kept at 5 ms). length: keep only that many seconds (cosine fade)."""
    x = foley.vary(pick(pal), rng, pitch_cents=cents, gain_db=gain_db, tilt_db=1.5)
    if length is not None:
        x = x[:int(length * SR)].copy()
    if cut: x = lp(x, cut)
    if hpf: x = hp(x, hpf)
    return fade_tail(x)


def soft(x, crest=3.2):
    """tame only the first-millisecond spike of a recording (peak -> crest x its loudest 10 ms RMS); body untouched.
    Without this the master limiter would have to pull the crunch transients down by >10 dB (dull, pumping)."""
    w = int(.01 * SR)
    if len(x) < w: return x
    r = np.sqrt(np.convolve(x * x, np.ones(w) / w, 'same')).max() + 1e-9; lim = r * crest
    return (np.tanh(x / lim) * lim).astype(np.float32)


def put(x, t, px=0.0, pz=0.0, gain=1.0, kind='x', pan=None):
    """place so the sample's 5 ms onset lands on event time t (real seconds; the padded timeline adds PAD)."""
    if kind != 'sub': x = soft(x)
    p = pan_of(px, .03, pz, t) if pan is None else pan
    foley.place_sample(mix, x, t + PAD, p, gain)
    log.append((t, kind, len(x) / SR))


# ---------- 1. rolling over crushed candy: real crunch grains + gritty real texture, gated to the motion ----------
tf = np.arange(NS) / SR
fr = tf * FPS
vs = np.clip(np.abs(np.interp(fr, np.arange(NF), ev['drive']['v'])) / .56, 0, 1.3)
cr = np.interp(fr, np.arange(NF), ev['drive']['crush'])
act = cr * vs * (vs > .04)                # crushing activity 0..~1.1


def roller_x(t):
    f = int(t * FPS) % NF; xr = ev['story']['x']; s = ev['sf'][f]
    k = int(np.floor(s / ev['S'])); sb = s - k * ev['S']
    return float(np.interp(sb * ev['story']['rate'], np.arange(len(xr)), xr)) + k * PER


tb = ev['t_burst']
KEY = np.array(sorted(e['t'] % DUR for e in ev['audio'] if e['k'] in ('contact', 'break', 'strip', 'snap', 'burst')))
t = 0.0
while t < DUR:
    a = float(act[min(NS - 1, int(t * SR))])
    rate = a * 26 + (6 if a > .02 else 0)
    if rate <= 0:
        t += .01; continue
    t += rng.exponential(1 / rate)
    a = float(act[min(NS - 1, int(t * SR))])
    if t >= DUR or a < .02: continue
    if np.any((t > KEY - .09) & (t < KEY + .04)): continue           # duck the grain stream around each key crack
    slow = tb < t < tb + 2.6                                       # the slow, heavy grind over the burst debris
    x = get('crunch', cents=200, length=rng.uniform(.03, .07) if not slow else rng.uniform(.05, .1), cut=9000 if not slow else 6500)
    X = roller_x(t)
    put(x, t, X + rng.uniform(-.05, .05), rng.uniform(-.4, .4), .3 * db(rng.uniform(-6, 0)) * min(1, .45 + a), 'grain')

# the low, gritty bed of the crush: real dirt-footstep / paprika-crush textures, level = activity, only while crushing
env = np.convolve(np.minimum(act, 1), np.hanning(int(.06 * SR)) / (np.hanning(int(.06 * SR)).sum()), 'same')
env = np.maximum(env - .03, 0)                                     # hard zero when idle, no level step
duck = np.ones(NS, np.float32)                                     # texture dips ~10 dB under each key crack
for k_ in KEY: duck[max(0, int((k_ - .06) * SR)):int((k_ + .08) * SR)] = db(-10)
duck = np.convolve(duck, np.hanning(int(.02 * SR)) / np.hanning(int(.02 * SR)).sum(), 'same')
TEX = ['crumble_powder/crumble_powder_tex_01.wav', 'crumble_powder/crumble_powder_tex_02.wav', 'crumble_powder/crumble_powder_tex_03.wav']


def grit_texture(n, r, xf=int(.08 * SR)):
    """chain random 0.6-1.5 s segments of the dirt-step / pepper-mill / paprika-crush recordings, equal-power crossfades."""
    out = np.zeros(n + xf, np.float32); pos = 0; fin = np.sin(np.linspace(0, np.pi / 2, xf)).astype(np.float32)
    while pos < n:
        rel = TEX[int(r.integers(len(TEX)))]; used.add(rel)
        x = foley._read(rel); x = x / (np.percentile(np.abs(x), 99.5) + 1e-9) * .1   # level by near-peak (crest differs a lot)
        m = int(r.uniform(.6, 1.5) * SR); s0 = int(r.integers(xf, len(x) - m - xf)); y = x[s0:s0 + m].copy()
        if pos: y[:xf] *= fin
        y[-xf:] *= fin[::-1]
        e = min(pos + m, len(out)); out[pos:e] += y[:e - pos]; pos += m - xf
    return out[:n]


for cat_seed, side in ((1, -.35), (2, .35)):
    tex = grit_texture(NS, np.random.default_rng(40 + cat_seed))
    tex = peq(lp(hp(tex, 180), 5500), 4200, -3, .9)
    tex = tex * (env * duck).astype(np.float32) * .4
    # follow the roller's screen position in 0.25 s blocks
    blk, hop = int(.25 * SR), int(.125 * SR); w = np.hanning(blk).astype(np.float32)
    for s0 in range(0, NS, hop):
        seg = tex[s0:s0 + blk]
        if not np.any(seg): continue
        tt = s0 / SR; p = float(np.clip(pan_of(roller_x(tt), .1, 0, tt) * .8 + side, -1, 1))
        y = seg * w[:len(seg)]; ang = (p + 1) * np.pi / 4
        mix.L[P + s0:P + s0 + len(y)] += y * np.cos(ang); mix.R[P + s0:P + s0 + len(y)] += y * np.sin(ang)


# ---------- 2. discrete events ----------
def contact(e):
    """roller meets a pane's leading edge: muted wood-ish tock + very faint low-passed steel tick + sugar bite."""
    t, s = e['t'], e['size'] / .045
    put(get('tap', cut=5000, hpf=180), t, e['x'], 0, .32 * min(1.4, s ** .5), 'contact')   # ~2 dB under a break
    put(get('metal', cut=3500), t, e['x'], 0, .05, 'contact')
    put(get('nutcrack', length=.045, cut=8500), t + .002, e['x'], 0, .13 * min(1.4, s ** .5), 'contact')   # sugar bite
    put(get('crackle', length=.03, cut=9000), t + .004, e['x'], 0, .06, 'contact')


def pane_break(e):
    t, size, kind = e['t'], e['size'], e['kind']; x, z = e['x'], e['z']; g = size / .75
    if kind == 'crumble':
        put(get('crunch', cut=8500), t, x, z, .55 * g, 'break')
        put(get('crunch', cut=8000), t + .012, x + .04, z, .40 * g, 'break')
        put(get('crumb', cut=7000), t + .02, x - .04, z, .35 * g, 'break')
        for k in range(6):                                          # the crumble spreading out for ~0.25 s
            put(get('crumb', cut=7000, length=.05), t + .04 + k * rng.uniform(.03, .05), x + rng.uniform(-.1, .1), z, .2 * g * (1 - k / 7), 'break')
        return
    g *= db(-2.5)
    put(get('snap', cut=10000), t, x, z, .55 * g, 'break')
    put(get('nutcrack', cut=9500), t + .007, x, z, .55 * g, 'break')
    put(get('crackle', cut=11000), t + .013, x, z, .35 * g, 'break')
    if kind == 'star':
        put(get('crackle', cut=10000), t + .03, x + .05, z, .22 * g, 'break')
    elif kind == 'web':
        for k in range(3): put(get('crackle', cut=10000, length=.05), t + .02 + .025 * k, x + rng.uniform(-.1, .1), z, .2 * g, 'break')
    elif kind == 'diag':
        put(get('shatter_s', cut=9000), t + .006, x, z, .22 * g, 'break')


def strip(e):
    put(get('snap', cut=9500), e['t'], e['x'], e['z'], .38 * db(rng.uniform(-2, 1)), 'strip')
    put(get('crunch', cut=9000, length=.06), e['t'] + .003, e['x'], e['z'], .22, 'strip')


def big_snap(e):
    g = (e['size'] / .5) ** .5
    put(get('snap', cut=10000), e['t'], e['x'], e['z'], .6 * g, 'snap')
    put(get('nutcrack', cut=9000), e['t'] + .002, e['x'], e['z'], .45 * g, 'snap')
    put(get('crackle', cut=10000, length=.07), e['t'] + .01, e['x'], e['z'], .2 * g, 'snap')


def drop(e):
    g = np.clip(e['size'] / .026, .6, 1.6)
    put(get('thud', cut=2500, hpf=70), e['t'], e['x'], 0, .45 * g, 'drop', pan=0.0)


def tick(e):
    stall = ev['t_cutB'] < e['t'] < tb                    # stress ticks under the stalled roller: quieter, tension
    put(get('crackle', cents=200, length=rng.uniform(.012, .03), cut=8500), e['t'], e['x'], e['z'],
        .07 * db(rng.uniform(-6, 0)) * (db(-4) if stall else 1), 'tick')


def land(e, settle):
    s = e['size']; g = float(np.clip(s / .06, .15, 1.0))
    if settle:     # the burst settling: dark, short glass clicks (no tinkly rain)
        put(get('shard', cents=200, length=rng.uniform(.025, .05), cut=4500), e['t'], e['x'], e['z'], .2 * g, 'land')
    else:
        put(get('shard', cents=200, length=rng.uniform(.04, .09), cut=7000), e['t'], e['x'], e['z'], .26 * g, 'land')
    if s > .06:
        put(get('crunch', length=.04, cut=7000), e['t'] + .001, e['x'], e['z'], .12 * g, 'land')


def crumb(e):
    put(get('crumb', cents=200, length=rng.uniform(.015, .035), cut=7500), e['t'], e['x'], e['z'], .07 * db(rng.uniform(-4, 0)), 'crumb')


def creak(e):
    """the stalled roller: a few real wood creaks, sparse, low-passed, growing toward the burst; ends before the breath."""
    t0, d = e['t'], e['dur']; t = t0 + .25; k = 0
    end = tb - .4
    while t < end:
        u = (t - t0) / (end - t0)
        put(get('creak', cents=120, cut=1600, hpf=90), t, e['x'], 0, (.03 + .07 * u ** 1.5), 'creak')
        t += rng.uniform(.45, .8) * (1 - .4 * u); k += 1


def burst(e):
    """the payoff: the loudest, richest moment. Real layers + one synthesized sub-bass weight."""
    t, x, z = e['t'], e['x'], e['z']
    B = db(-6)                                       # fractures staggered over ~50 ms: rich, but no stacked peak
    put(get('snap', cents=100, cut=10000), t, x, z, .7 * B, 'burst')
    put(get('shatter_l', cents=100, cut=11000), t + .004, x, z, .9 * B, 'burst')
    put(get('nutcrack', cents=100, cut=9500), t + .011, x - .04, z, .8 * B, 'burst')
    put(get('crunch', cents=100, cut=9500), t + .019, x + .03, z, .7 * B, 'burst')
    put(get('shatter_l', cents=100, cut=10000), t + .027, x + .06, z, .6 * B, 'burst')
    put(get('crackle', cents=100, cut=11000), t + .036, x - .08, z, .5 * B, 'burst')
    put(get('crackle', cents=100, cut=11000), t + .052, x + .08, z, .4 * B, 'burst')
    put(get('thud', cut=1800, hpf=45), t, x, z, .8 * B, 'burst', pan=0.0)
    # slow motion (0.35x on screen): the same kind of glass shatter played at half speed underneath (one octave down)
    sl = foley.load('shatter_small', 7)          # shatter_small_08 'Glass breaking' (0.95 s)
    used.add(foley.files('shatter_small')[7])
    sl = signal.resample_poly(sl, 2, 1).astype(np.float32)        # 2x longer: onset moves from 5 ms to 10 ms
    sl = fade_tail(lp(sl[foley.ONSET:], 7000), 120)                # re-anchor to 5 ms
    put(sl, t, x, z, .35 * B, 'burst')
    # synthesized sub-bass weight (allowed): 48 -> 38 Hz, 3 ms attack, 140 ms decay
    n = int(.6 * SR); tt = np.arange(n) / SR
    sub = np.sin(2 * np.pi * np.cumsum(48 - 10 * np.minimum(tt / .2, 1)) / SR) * np.exp(-tt / .14) * np.minimum(1, tt / .003)
    sub = np.concatenate([np.zeros(foley.ONSET), sub]).astype(np.float32)
    put(fade_tail(sub, 60), t, x, z, .5 * B, 'sub', pan=0.0)


# tick-rate cap (~8 per 100 ms) so the crack growth stays a crackle, not a buzz
cnt = {}
for e in sorted(ev['audio'], key=lambda e: e['t']):
    if e['k'] == 'tick':
        w = int(np.floor(e['t'] * 10)); cnt[w] = cnt.get(w, 0) + 1
        if cnt[w] > 8: e['k'] = 'skip'
lastl = -1.0
for e in sorted([e for e in ev['audio'] if e['k'] == 'land' and tb <= e['t'] < tb + 1.6], key=lambda e: e['t']):
    if e['t'] - lastl < .02: e['k'] = 'skip'
    else: lastl = e['t']

for e in ev['audio']:
    k = e['k']
    if k == 'contact': contact(e)
    elif k == 'break': pane_break(e)
    elif k == 'strip': strip(e)
    elif k == 'snap': big_snap(e)
    elif k == 'drop': drop(e)
    elif k == 'tick': tick(e)
    elif k == 'land': land(e, tb <= e['t'] < tb + 1.6)
    elif k == 'crumb': crumb(e)
    elif k == 'creak': creak(e)
    elif k == 'burst': burst(e)


# ---------- 3. fold the padded timeline into an exact loop ----------
def fold(x):
    y = x[P:P + NS].copy(); tail = x[P + NS:]; head = x[:P]
    y[:len(tail)] += tail[:NS]; y[NS - len(head):] += head
    return y


L, R = fold(mix.L), fold(mix.R)

# tiny dry 'close desk' early reflections (3-8 ms, ~ -16 dB, no tail)
for ch in (L, R):
    ref = np.zeros_like(ch)
    for d, g in ((.0031, .10), (.0047, .07), (.0072, .05)):
        i = int((d + rng.uniform(0, .0006)) * SR); ref[i:] += ch[:-i] * g
    ch += lp(ref, 6000)


# ---------- 4. activity gate from events.json (circular): silence between events / motions ----------
HOLD = dict(tick=.06, land=.12, crumb=.06, contact=.25, strip=.25, snap=.35, break_=.55, drop=.3, burst=2.0, grain=.12)
gate = np.zeros(NS, np.float32)


def open_(a, b):
    i, j = int(np.floor(a * SR)), int(np.ceil(b * SR))
    idx = np.arange(i, j) % NS; gate[idx] = 1


for t, k, _ in log:
    if k == 'creak': open_(t - .01, t + .35)
    elif k == 'sub': open_(t - .01, t + .6)
    else: open_(t - .01, t + HOLD.get(k if k != 'break' else 'break_', .2))
act_on = np.where(env > 0)[0]
if len(act_on): gate[act_on] = 1
sm = int(.03 * SR); kern = np.hanning(2 * sm + 1); kern /= kern.sum()          # ~30 ms fades, circular
g2 = signal.fftconvolve(np.concatenate([gate[-sm:], gate, gate[:sm]]), kern, 'same')[sm:-sm]
g2 = np.clip(g2, 0, 1).astype(np.float32)
L *= g2; R *= g2


# ---------- 5. close-mic tone: gentle warmth, tame 3-6 kHz harshness, soft top; write ----------
def tone(x):
    x = hp(x, 35)
    x = peq(x, 4300, -2.5, .8)
    x = peq(x, 3200, -1.5, 1.4)      # the one remaining presence bump (1/3-oct analysis): keep the crunch, lose the edge
    x = peq(x, 180, 1.5, .7)
    x = shelf_hi(x, 8000, -2.5)
    return x


def shelf_hi(x, f0, gain_db):
    A = 10 ** (gain_db / 40); w = 2 * np.pi * f0 / SR; al = np.sin(w) / 2 * np.sqrt(2); c = np.cos(w); r = 2 * np.sqrt(A) * al
    b = [A * ((A + 1) + (A - 1) * c + r), -2 * A * ((A - 1) + (A + 1) * c), A * ((A + 1) + (A - 1) * c - r)]
    a = [(A + 1) - (A - 1) * c + r, 2 * ((A - 1) - (A + 1) * c), (A + 1) - (A - 1) * c - r]
    return signal.lfilter(np.array(b) / a[0], np.array(a) / a[0], x).astype(np.float32)


def circ(x, fn, k=SR // 2):
    """apply a (causal IIR) filter as if the loop were endless: the head sees the tail's filter state."""
    z = fn(np.concatenate([x[-k:], x, x[:k]])); return z[k:len(x) + k]


L, R = circ(L, tone), circ(R, tone)
x = np.stack([L, R])
x = x / (np.max(np.abs(x)) + 1e-9) * db(-1)


# ---------- 6. peak-to-loudness control: a transparent look-ahead peak limiter (circular), so master.sh's limiter
#            does not have to squash the crunch transients. Target PLR ~13 dB (master: -15 LUFS, TP -1). ----------
import re, subprocess
from scipy.ndimage import minimum_filter1d
os.makedirs(os.path.join(HERE, 'build'), exist_ok=True)


def lufs_of(x):
    tmp = os.path.join(HERE, 'build', '_plr.wav'); wavfile.write(tmp, SR, (x.T * 32767).astype(np.int16))
    r = subprocess.run(['ffmpeg', '-nostats', '-i', tmp, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
    os.remove(tmp); return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', r)[-1])


la, rel = int(.0015 * SR), int(.006 * SR)      # 1.5 ms look-ahead, 6 ms hold: only the first-ms spikes are touched
PLR = 13.0                                     # true-peak minus integrated loudness after this stage


def tpeak(x):
    """per-sample true-peak envelope (4x oversampled), so the limiter also catches inter-sample overs."""
    u = np.abs(signal.resample_poly(x, 4, 1, axis=1)).max(0)
    return u[:x.shape[1] * 4].reshape(-1, 4).max(1)


for it in range(4):
    I = lufs_of(x); ceil = db(I + PLR)
    g = np.minimum(1, ceil / np.maximum(tpeak(x), 1e-9))
    k = la + rel; ge = np.concatenate([g[-k:], g, g[:k]])
    gm = minimum_filter1d(ge, size=la + rel + 1, origin=(rel - la) // 2)     # window [n-rel, n+la]
    w = np.hanning(2 * la + 1); w /= w.sum()
    gs = np.convolve(gm, w, 'same')[k:-k]
    print(f'  limiter pass {it}: {I:.1f} LUFS, TP ceiling {I + PLR:.1f}, max reduction {-20 * np.log10(gs.min()):.1f} dB, '
          f'{np.mean(gs < db(-1)) * 100:.2f}% of samples > 1 dB')
    if it == 0 and os.environ.get('LIMDIAG'):
        red = -20 * np.log10(gs)
        for e in sorted(ev['audio'], key=lambda e: e['t']):
            if e['k'] in ('contact', 'break', 'strip', 'snap', 'burst'):
                i = int((e['t'] % DUR) * SR); print(f"    {e['k']:8s} {e['t']:7.3f} reduction {red[i:i + int(.12 * SR)].max():5.1f} dB")
    x = x * gs
# raw level: about -28 LUFS, so master.sh's compressor (threshold -24 dBFS) only grazes the loudest hits
x = x * db(-28 - lufs_of(x))
print(f'  raw: {lufs_of(x):.1f} LUFS, true peak {20 * np.log10(tpeak(x).max()):.1f} dBTP')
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
