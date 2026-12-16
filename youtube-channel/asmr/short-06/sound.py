"""Close-mic ASMR soundtrack for short-06 (frosted glass ornaments under a felt-ball mallet), REAL recorded foley.

v2 (owner feedback Dec 15: "sounds fake/synthetic, not crunchy/crisp enough, doesn't match the action",
"it's not very quiet in the background"). The synthesized score is kept as sound_synth.py.

- Every felt contact, hairline crazing tick, collapse, shard landing (glass petals, glitter mound, brass cup, brass cap),
  glitter grain, shard tip, felt lift and the payoff is a real recording (or a 2-30 layer stack of real recordings) from
  ../foley (FSD50K / Freesound, CC0 + CC-BY 3.0), placed with foley.place_sample so the recording's 5 ms transient
  lands exactly on the event sample from events.json. Each hit is varied (file, pitch +-100-200 cents, gain +-2 dB,
  tilt) and scaled by the event's size / crack energy ('a').
- Material: felt = dull cloth thumps (soft_thud + jacket cloth), thin frosted glass = ice/glass crackle slices + short
  glass clicks, collapse = dry bottle hit + crackle + small crisp crunch + felt thud (a glued stack), glitter = tiny
  pepper / paprika / puffed-rice / crinkle grains, brass = muted metal knock under a glass click (low-passed, subtle).
- The only continuous texture is the felt compressing under load (real cloth-rub recordings, level-steadied), its level
  following the felt squash rate d(q)/dt from events.json 'mal'; it is silent (fades within ~60 ms) whenever the felt
  is not being compressed, and silent during the breath. The glitter spill is a grain stream whose density follows
  the spill (shhh, then a fading trickle).
- No bed, no room tone, no hiss: an activity gate built from the placed events fades the mix to digital silence in
  the gaps, so sample noise floors never stack.
- Payoff (mirror ornament, 0.35x slow motion): a glued 30-layer stack (bright ice crackle + bottle smash x2 + bright
  bottle break + crisp crunches + felt thud + the same glass break at half speed + a dense crackle/crunch crumble over
  0.45 s), then a thinning crumble, and a synthesized sub-bass weight (the only synthesis). The breath before it is
  silent (felt texture, ticks and creaks all stop).
- Loudness: three buses (press / hits / debris) get a local look-ahead peak limiter relative to their own 100 ms
  loudness, then a transparent circular peak-to-loudness stage, so master.sh does not pin every crunch to one ceiling.
- master.sh delays by 47 samples (alimiter look-ahead, leading zeros): raw.wav is advanced by that much and the loop
  seam gets a smooth 3 ms dip so the zeros cannot click.
- The clip loops: everything is rendered on a padded timeline and the head and tail are folded back (circular).
- Debug hooks (env): SOLO=kind,kind writes build/solo.wav with only those kinds (sync checks); STEMS=1, DBG=1,
  LIMDIAG=1 print per-kind / per-stage levels."""
import json, os, re, subprocess, sys
import numpy as np
from scipy import signal
from scipy.io import wavfile
from scipy.ndimage import minimum_filter1d, maximum_filter1d

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'foley'))
import foley  # noqa: E402

SR = foley.SR
rng = np.random.default_rng(606)
ev = json.load(open(os.path.join(HERE, 'events.json')))
FPS, DUR, NF, PER, S = ev['fps'], ev['duration'], ev['frames'], ev['PER'], ev['S']
NS = NF * SR // FPS                      # exact samples of the loop
PAD = 2.5
P = int(PAD * SR)
N = NS + 2 * P
cam = np.array(ev['cam'])
sfr = np.array(ev['sf'])
db = lambda x: 10 ** (x / 20)


class Mix:
    def __init__(self, n):
        self.L = np.zeros(n, np.float32); self.R = np.zeros(n, np.float32)


BUS = dict(tick='press', felt_tex='press', contact='press', creak='press', lift='press',
           brk='hit', burst='hit', sub='hit')            # everything else (shards, glitter, tips) -> 'debris'
buses = {b: Mix(N) for b in ('press', 'hit', 'debris')}
CREST = dict(brk=2.2, burst=2.0, land=2.6, cap=2.6)   # crest (peak / loudest 10 ms RMS) per kind: body, not spikes
STEMS = {} if os.environ.get('STEMS') else None
SOLO = [k for k in os.environ.get('SOLO', '').split(',') if k]   # debug: render only these kinds (sync check)
used = set()                              # foley files actually placed (for credits)
log = []                                  # (t, kind, dur) of every placed sound (gate / click scan / sync check)


def real_of(s):
    """story time -> real time (the slow-motion clock), periodic."""
    k = np.floor(s / S); sb = s - k * S
    return float(np.interp(sb, np.append(sfr, S), np.arange(NF + 1) / FPS) + k * DUR)


# ---------- screen position -> pan (same camera maths as the synth score) ----------
def pan_of(x, y, z, t):
    f = int(round(t * FPS)); k = f // NF; c = cam[f - k * NF].copy(); c[0] += k * PER; c[3] += k * PER
    pos, tgt, fov = c[0:3], c[3:6], c[6]
    fw = tgt - pos; fw /= np.linalg.norm(fw); rt = np.cross(fw, [0, 1, 0]); rt /= np.linalg.norm(rt)
    rel = np.array([x, y, z]) - pos; depth = max(.3, rel @ fw)
    hf = np.tan(np.radians(fov) / 2) * 9 / 16
    return float(np.clip((rel @ rt) / depth / hf * .7, -.8, .8))   # gentle binaural, never hard-panned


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
PAL = {   # curated per material (1-based file numbers); chewing/eating, finger snaps and long musical clinks excluded
    'felt': [('soft_thud', i) for i in (1, 4, 13, 14)],                 # cloth / body thumps, 450-1100 Hz centroid
    'cloth': [('fabric_rub', i) for i in (2, 3, 6)],                       # jacket cloth, dull
    'crackle': [('crackle_glass_thin', i) for i in range(1, 9)],           # ice/thin-glass cracking (tier A)
    'crackle_hi': [('crackle_glass_thin', i) for i in (2, 6, 7, 1)],       # the brightest: payoff only
    'click': [('tinkle', i) for i in (3, 7, 11, 13, 14, 15, 17, 19)],      # short glass clicks (no long ringing clinks)
    'shard': [('tinkle', i) for i in (8, 11, 19, 3, 13)],                  # small glass shard drops
    'smash': [('shatter_small', i) for i in (2, 9, 15, 16, 17, 18, 19)],   # dry, darker bottle hits (2-4 kHz centroid)
    'smash_hi': [('shatter_small', i) for i in (4, 5, 6, 11, 13)],         # bright bottle breaks: payoff only
    'smash_l': [('shatter_small', i) for i in (1, 3, 10, 14)],             # long bottle-smash finales: payoff only
    'crunch': [('crunch_crisp', i) for i in (3, 6, 8, 13, 15)] + [('crunch_candy', i) for i in (4, 8, 14, 16)],
    'grain': [('crumble_powder', i) for i in (1, 2, 3, 4)],                # pepper mill / paprika crush
    'fleck': [('crumble_powder', i) for i in (5, 6, 7)] + [('rustle_plastic', i) for i in (12, 14, 15, 20)],
    'metal': [('metal_knock_soft', i) for i in (11, 13, 16, 20)],          # metal clank / tap, low centroid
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


def get(pal, cents=150, gain_db=2, cut=None, length=None, hpf=None, fade_ms=6):
    """a varied copy of a real sample (onset kept at 5 ms). length: keep only that many seconds (cosine fade)."""
    x = foley.vary(pick(pal), rng, pitch_cents=cents, gain_db=gain_db, tilt_db=1.5)
    if length is not None:
        x = x[:int(length * SR)].copy()
    if cut: x = lp(x, cut)
    if hpf: x = hp(x, hpf)
    return fade_tail(x, fade_ms)


def soft(x, crest=3.2):
    """tame only the first-millisecond spike of a recording (peak -> crest x its loudest 10 ms RMS); body untouched."""
    w = int(.01 * SR)
    if len(x) < w: return x
    r = np.sqrt(np.convolve(x * x, np.ones(w) / w, 'same')).max() + 1e-9; lim = r * crest
    return (np.tanh(x / lim) * lim).astype(np.float32)


def put(x, t, px=0.0, pz=0.0, gain=1.0, kind='x', pan=None, py=.6, crest=None):
    """place so the sample's 5 ms onset lands on event time t (real seconds; the padded timeline adds PAD)."""
    if SOLO and kind not in SOLO: return
    if kind != 'sub': x = soft(x, crest or CREST.get(kind, 3.2))
    p = pan_of(px, py, pz, t) if pan is None else pan
    foley.place_sample(buses[BUS.get(kind, 'debris')], x, t + PAD, p, gain)
    if STEMS:
        st = STEMS.setdefault(kind, np.zeros(N, np.float32)); i = int(round((t + PAD) * SR)) - foley.ONSET
        st[i:i + len(x)] += x[:max(0, N - i)] * gain
    log.append((float(t), kind, len(x) / SR))


def slowed(cat, i, speed, cut):
    """a real recording played at `speed` (0.5 = half speed, one octave down) for the slow-motion payoff."""
    x = foley.load(cat, i - 1); used.add(foley.files(cat)[i - 1])
    up = int(round(1 / speed * 100)); y = signal.resample_poly(x, up, 100).astype(np.float32)
    on = int(round(foley.ONSET / speed)); y = y[on - foley.ONSET:]          # re-anchor the transient at 5 ms
    return fade_tail(lp(y, cut), 120)


# ---------- 1. felt compressing under load: real cloth texture, level = felt squash rate, only while it squashes ----------
q = np.array(ev['mal'])[:, 3]
dq = (np.roll(q, -1) - np.roll(q, 1)) / 2 * FPS                 # circular derivative, per second
press = np.clip((dq - .012) / .07, 0, 1.0)                       # 0 when the felt is not being compressed
tf = np.arange(NS) / SR
penv = np.interp(tf * FPS, np.arange(NF + 1), np.append(press, press[0])).astype(np.float32)
w = int(.03 * SR); k_ = np.hanning(w); k_ /= k_.sum()
penv = np.convolve(np.concatenate([penv[-w:], penv, penv[:w]]), k_, 'same')[w:-w]
penv = np.maximum(np.roll(penv, int(.02 * SR)) - .02, 0).astype(np.float32)
for e in ev['audio']:      # the breath before the payoff: the felt keeps sinking in slow motion, but silently
    if e['k'] == 'creak':
        b0, b1 = real_of(e['s'] + e['dur']), ev['t_pay']; i0, i1 = int(b0 * SR), int(b1 * SR); fo = int(.06 * SR)
        penv[i0:i0 + fo] *= np.linspace(1, 0, fo); penv[i0 + fo:i1 + int(.2 * SR)] = 0   # 20 ms behind the motion (never before the
# felt touches), hard zero when idle (fade-out ~50-70 ms after the squash stops)
TEX = ['fabric_rub/fabric_rub_tex_03.wav', 'fabric_rub/fabric_rub_tex_02.wav']   # hands rubbing (CC0), coat cloth (CC BY)


def cloth_texture(n, r, xf=int(.08 * SR)):
    out = np.zeros(n + xf, np.float32); pos = 0; fin = np.sin(np.linspace(0, np.pi / 2, xf)).astype(np.float32)
    while pos < n:
        rel = TEX[int(r.integers(len(TEX)))]; used.add(rel)
        x = foley._read(rel)
        m = int(r.uniform(.5, 1.2) * SR); s0 = int(r.integers(xf, len(x) - m - xf)); y = x[s0:s0 + m].copy()
        y = y / (np.sqrt(np.mean(y * y)) + 1e-9) * .03            # every segment at the same RMS: a steady fibre rub
        if pos: y[:xf] *= fin
        y[-xf:] *= fin[::-1]
        e = min(pos + m, len(out)); out[pos:e] += y[:e - pos]; pos += m - xf
    return out[:n]


mal_x = np.array(ev['mal'])[:, 0]
for seed, side in (() if SOLO else ((1, -.12), (2, .12))):
    tex = cloth_texture(NS, np.random.default_rng(60 + seed))
    tex = lp(hp(tex, 140), 2400)
    ev_ = np.sqrt(np.convolve(tex * tex, np.ones(int(.06 * SR)) / int(.06 * SR), 'same'))
    ev_ = np.maximum(ev_, .5 * np.median(ev_)) + 1e-6
    tex = tex / ev_ * .03                                              # level-steady (AGC): the felt envelope sets the level
    tex = (np.tanh(tex / .066) * .066).astype(np.float32)              # the recordings' own bumps -> no clicks
    tex = lp(tex, 2000, 4)                                             # and smooth what the soft clip leaves
    tex = tex * penv * float(os.environ.get('FT', .15))
    blk, hop = int(.25 * SR), int(.125 * SR); wb = np.hanning(blk).astype(np.float32)
    for s0 in range(0, NS, hop):
        seg = tex[s0:s0 + blk]
        if not np.any(seg): continue
        tt = s0 / SR; f = min(NF - 1, int(tt * FPS))
        p = float(np.clip(pan_of(mal_x[f], 1.0, 0, tt) + side, -1, 1))
        y = seg * wb[:len(seg)]; ang = (p + 1) * np.pi / 4
        mb = buses['press']; mb.L[P + s0:P + s0 + len(y)] += y * np.cos(ang); mb.R[P + s0:P + s0 + len(y)] += y * np.sin(ang)
        if STEMS is not None: STEMS.setdefault('felt_tex', np.zeros(N, np.float32))[P + s0:P + s0 + len(y)] += y * .7


# ---------- 2. discrete events ----------
def contact(e):
    """the felt ball settling onto the frosted shell: a dull cloth thump, the felt fibres, a faint glass answer."""
    t, x = e['t'], e['x']
    put(get('felt', cut=2200, hpf=90), t, x, 0, float(os.environ.get('CT', .035)), 'contact', py=1.05)
    put(get('cloth', cut=3000, hpf=150, length=.12), t + .003, x, 0, .025, 'contact', py=1.05)
    put(get('click', cents=200, cut=3500, length=.03), t + .004, x, 0, .02, 'contact', py=1.0)


# (audit) hairline ticks / glass-land crackle opened from LP 4.5-6 kHz to 8-10 kHz, collapse layers from 7-8.5 kHz to
# 9-11 kHz, payoff crackle_hi / smash_hi to 14 kHz, high shelf -3 -> -1.5 dB: 4-12 kHz was ~4% of the energy (thin
# glass read dull); no 3-6 kHz 1/3-octave bump after the change, payoff margin 1.3 -> 1.7 dB (100 ms RMS).
def tick(e):
    """hairline crazing: a short slice of real thin ice/glass crackle; ~1 in 4 also gets a tiny glass click."""
    a = e['a']; mirror = e['j'] == 3
    x = e['x'] + rng.uniform(-.12, .12); z = rng.uniform(-.12, .12)
    put(get('crackle', cents=200, length=rng.uniform(.012, .03), cut=9000 if not mirror else 10000), e['t'], x, z,
        float(os.environ.get('TK', .12)) * a * db(rng.uniform(-5, 0)), 'tick', py=1.0)
    if rng.uniform() < .25:
        put(get('click', cents=200, length=rng.uniform(.012, .02), cut=8000), e['t'] + .001, x, z,
            .03 * a * db(rng.uniform(-4, 0)), 'tick', py=1.0)


class Stack:
    """layers of one hit summed into one buffer, so the stack's summed peak can be glued (soft-limited against its own
    10 ms RMS) before it is placed: the hit keeps its body and crunch instead of being one spike for the limiter."""
    def __init__(self): self.L = []

    def add(self, x, dt, g): self.L.append((x, dt, g))

    def put(self, t, px, gain, kind, crest, pan=None, py=.8, c100=None):
        n = max(int(dt * SR) + len(x) for x, dt, g in self.L); y = np.zeros(n, np.float32)
        for x, dt, g in self.L: i = int(round(dt * SR)); y[i:i + len(x)] += x * g
        w = int(.1 * SR); y /= np.sqrt(np.convolve(y * y, np.ones(w) / w, 'same')).max() + 1e-9   # gain = loudest-100-ms RMS
        if c100:   # look-ahead peak limiter local to this hit: peaks <= c100 x its loudest 100 ms RMS (dense, not spiky)
            for _ in range(2):   # (more passes spiral down: noise-like crunch cannot go below ~10 dB crest)
                w = int(.1 * SR); r = np.sqrt(np.convolve(y * y, np.ones(w) / w, 'same')).max() + 1e-9
                pk = maximum_filter1d(np.abs(y), int(.003 * SR)); gg = np.minimum(1, c100 * r / np.maximum(pk, 1e-9))
                gg = minimum_filter1d(gg, int(.004 * SR)); h = np.hanning(int(.004 * SR)); h /= h.sum()
                y = (y * np.convolve(gg, h, 'same')).astype(np.float32)
            if os.environ.get('DBG'): print(f'    stack {kind}: peak {20 * np.log10(np.abs(y).max()):.1f}, max 100 ms RMS {20 * np.log10(r):.1f}, len {len(y) / SR:.2f}s')
        put(y, t, px, 0, gain, kind, pan=pan, py=py, crest=crest)


def collapse(e):
    """a frosted ornament caving in under felt: dry bottle hit + thin crackle + small crisp crunch + felt thud, then the
    side-shard crackle wave. Felt-damped: low-passed 7-8.5 kHz (only the payoff is bright)."""
    t, x = e['t'], e['x']; G = db(rng.uniform(-1, 1) + float(os.environ.get('BRK', -37)))   # stack RMS (100 ms)
    st = Stack()
    st.add(get('smash', cut=9000), 0, .50)
    st.add(get('crackle', cut=11000), .004, .34)
    st.add(get('crunch', cut=9000, length=.12), .009, .32)
    st.add(get('felt', cut=1600, hpf=60), 0, .40)
    st.put(t, x, G, 'brk', float(os.environ.get('CB', 2.0)), c100=float(os.environ.get('CB100', 4.0)))
    for k in range(3):                         # the second wave as the side shards let go
        put(get('crackle', cents=200, cut=9500, length=rng.uniform(.03, .06)), t + .045 + .03 * k + rng.uniform(0, .01),
            x + rng.uniform(-.25, .25), 0, .16 * G * (1 - k / 4), 'brk', py=.8)


def payoff(e):
    """the mirror ornament: the loudest, brightest, richest moment. Real layers + one synthesized sub-bass weight."""
    t, x = e['t'], e['x']; B = db(float(os.environ.get('PAYDB', -17)))   # stack RMS (100 ms)
    st = Stack()
    st.add(get('crackle_hi', cents=100, cut=14000), 0, .55)
    st.add(get('smash_l', cents=100, cut=10500), .003, .75)
    st.add(get('smash_hi', cents=100, cut=14000), .009, .45)
    st.add(get('crunch', cents=100, cut=9000), .015, .45)
    st.add(get('smash_l', cents=100, cut=9000), .021, .45)
    st.add(get('crackle', cents=100, cut=10000), .024, .30)
    st.add(get('crunch', cents=100, cut=8000), .031, .35)
    st.add(get('crackle', cents=100, cut=10000), .038, .25)
    st.add(get('felt', cut=1500, hpf=45), 0, .60)
    # the 0.35x slow motion: a real glass break at half speed and a dense real crunch/crackle crumble over ~0.45 s
    # (the shell opening like a flower), all inside the glued stack so the payoff is sustained, not one spike
    st.add(slowed('shatter_small', 8, .5, 7000), .006, .55)          # 'Glass breaking' at half speed
    st.add(slowed('shatter_small', 12, .6, 6500), .05, .35)          # a bottle-smash finale at 0.6x
    dt = .03
    while dt < .45:
        u = dt / .45
        pal = 'crackle' if rng.uniform() < .55 else 'crunch'
        st.add(get(pal, cents=200, length=rng.uniform(.04, .09), cut=9000 - 3000 * u), dt, .32 * (1 - .6 * u))
        dt += rng.uniform(.012, .028)
    st.put(t, x, B, 'burst', float(os.environ.get('CP', 1.8)), c100=float(os.environ.get('CP100', 2.5)))
    PB = db(4)
    tt = t + .45                               # the rest of the crumble, thinning out and spreading
    while tt < t + 1.0:
        u = (tt - t - .45) / .55
        put(get('crackle', cents=200, length=rng.uniform(.03, .07), cut=6500 - 2000 * u), tt,
            x + rng.uniform(-.35, .35), rng.uniform(-.3, .3), .16 * PB * (1 - u) ** 1.5, 'burst', py=.8)
        tt += rng.uniform(.03, .07) * (1 + 1.5 * u)
    # synthesized sub-bass weight (allowed): 52 -> 40 Hz, 3 ms attack, 160 ms decay
    n = int(.65 * SR); ts = np.arange(n) / SR
    sub = np.sin(2 * np.pi * np.cumsum(52 - 12 * np.minimum(ts / .22, 1)) / SR) * np.exp(-ts / .16) * np.minimum(1, ts / .003)
    sub = np.concatenate([np.zeros(foley.ONSET), sub]).astype(np.float32)
    put(fade_tail(sub, 60), t, x, 0, .03, 'sub', pan=0.0)


def land(e):
    s, surf = e['size'], e['surf']; g = float(np.clip(s / .26, .5, 1.0)) * db(rng.uniform(-3, 1) + float(os.environ.get('LND', -3)))
    t, x, z = e['t'], e['x'], e['z']
    if surf == 'glass':      # lower shell petals settling in the cup: short, dark frosted crackle
        put(get('crackle', cents=200, length=rng.uniform(.025, .05), cut=8000), t, x, z, .12 * g, 'land', py=.25)
    elif surf == 'glitter':  # onto the glitter mound: muffled glass click + a few grains
        put(get('click', cents=200, length=rng.uniform(.025, .045), cut=3500), t, x, z, .11 * g, 'land', py=.3)
        put(get('grain', cents=200, length=.03, cut=6000), t + .002, x, z, .05 * g, 'land', py=.3)
    else:                    # brass cup: glass click with a faint muted metal answer
        put(get('shard', cents=200, length=rng.uniform(.04, .08), cut=6000), t, x, z, .15 * g, 'land', py=.2)
        put(get('metal', cents=150, length=.06, cut=3000, hpf=200), t + .001, x, z, .035 * g, 'land', py=.2)
    if e['cap']:             # the brass cap landing: small dull metal tap, low-passed
        put(get('metal', cents=150, length=.12, cut=3200, hpf=150), t, x, z, .13, 'cap', py=.2)


def spill(e):
    """the glitter core slumping out: a dense real-grain 'shhh' over the spill, then a sparse fading trickle."""
    t = e['t']; d = real_of(e['s'] + e['dur']) - t; dd = 2.2 if e['j'] == 3 else 1.3; x = e['x']
    tt = t; end = t + d + dd; G = 1.25 if e['j'] == 3 else 1.0
    while tt < end:
        if tt < t + d:
            u = (tt - t) / d; rate = 70 * min(1, u / .15 + .5); a = .055
        else:
            u = (tt - t - d) / dd; rate = 30 * (1 - u) ** 1.5 + .5; a = .04 * (1 - u) ** 1.2
        pal = 'grain' if rng.uniform() < .6 else 'fleck'
        put(get(pal, cents=200, length=rng.uniform(.012, .035), cut=6500, hpf=300), tt, x + rng.uniform(-.25, .25),
            rng.uniform(-.25, .25), a * G * db(rng.uniform(-6, 0)), 'grain', py=.4)
        tt += rng.exponential(1 / rate)


def speck(e):
    put(get('fleck', cents=200, length=rng.uniform(.008, .018), cut=6000, hpf=400), e['t'], e['x'], e['z'],
        .03 * db(rng.uniform(-6, 0)), 'speck', py=.1)


def lift(e):
    """the felt peeling off the broken shell: a tiny soft cloth brush."""
    put(get('cloth', cut=2500, hpf=200, length=.1), e['t'], e['x'], 0, .06, 'lift', py=1.1)


TIPG = float(os.environ.get('TIPG', 1.0))


def tip(e):
    """a late shard rolling over in the crater: a few glitter grains, then a small glass click as it lands on its side."""
    t, x, z = e['t'], e['x'], e['z']
    for k in range(7):        # the slide (0.17 s): grains pushed along by the tipping shard
        put(get('grain', cents=200, length=.03, cut=5500, hpf=300), t + k * .024 + rng.uniform(0, .008), x, z,
            TIPG * .07 * (1 - k / 9), 'tipgrain', py=.25)
    put(get('shard', cents=200, length=.06, cut=4800), t + .17, x, z, TIPG * .2, 'tip', py=.25)
    tt = t + .2               # the glitter it displaced settles back (sparse, fading)
    for k in range(7):
        tt += rng.uniform(.04, .09) * (1 + k * .3)
        put(get('fleck', cents=200, length=rng.uniform(.01, .02), cut=6000, hpf=400), tt, x + rng.uniform(-.06, .06),
            z + rng.uniform(-.06, .06), TIPG * .05 * (1 - k / 8), 'tipgrain', py=.2)


def creak(e):
    """the felt holding on the mirror: sparse, soft real creaks (strain), HP 150 Hz, growing, ending before the breath."""
    t0 = e['t']; end = real_of(e['s'] + e['dur']) - .32; t = t0 + .2      # last creak rings out before the breath
    while t < end:
        u = (t - t0) / (end - t0)
        put(get('creak', cents=150, cut=1500, hpf=150), t, e['x'], 0, (.025 + .055 * u ** 1.4), 'creak', py=.9)
        t += rng.uniform(.38, .7) * (1 - .35 * u)


# tick-rate cap (~7 per 100 ms) so the crazing stays a crackle, not a buzz; thin the petal clusters (>= 12 ms apart)
cnt = {}
for e in sorted(ev['audio'], key=lambda e: e['t']):
    if e['k'] == 'tick':
        w_ = int(np.floor(e['t'] * 10)); cnt[w_] = cnt.get(w_, 0) + 1
        if cnt[w_] > 7: e['k'] = 'skip'
lastl = {}
for e in sorted([e for e in ev['audio'] if e['k'] == 'land'], key=lambda e: e['t']):
    key = (e['j'], e['surf'])
    if e['t'] - lastl.get(key, -1) < .012 and not e['cap']: e['k'] = 'skip'
    else: lastl[key] = e['t']

for e in ev['audio']:
    k = e['k']
    if k == 'contact': contact(e)
    elif k == 'tick': tick(e)
    elif k == 'break': payoff(e) if e['mirror'] else collapse(e)
    elif k == 'land': land(e)
    elif k == 'spill': spill(e)
    elif k == 'speck': speck(e)
    elif k == 'lift': lift(e)
    elif k == 'tip': tip(e)
    elif k == 'creak': creak(e)


# ---------- 3. fold the padded timeline into an exact loop ----------
def dbg(tag, L, R):
    if not os.environ.get('DBG'): return
    m = (L + R) / 2
    def r(a, b):
        v = m[int(a * SR):int(b * SR)]; return 20 * np.log10(np.sqrt(np.convolve(v * v, np.ones(4800) / 4800, 'valid')).max() + 1e-12)
    print(f'  [{tag}] brk0 {r(1.35, 1.95):.1f} brk1 {r(4.35, 4.95):.1f} brk2 {r(7.1, 7.7):.1f} press3 {r(9.9, 10.5):.1f} pay {r(11.67, 12.27):.1f}')


def fold(x):
    y = x[P:P + NS].copy(); tail = x[P + NS:]; head = x[:P]
    y[:len(tail)] += tail[:NS]; y[NS - len(head):] += head
    return y


def bus_limit(L, R, c, win=.1, span=.3):
    """circular look-ahead peak limiter relative to the bus's own local loudness: peaks <= c x the loudest 100 ms RMS
    within +-span/2. It only shaves the first-ms spikes of the recordings (crisp attack kept, no pumping), so the
    final loudness stage does not have to pin every hit to one ceiling."""
    k = int(.5 * SR); ext = lambda v: np.concatenate([v[-k:], v, v[:k]])
    l, r = ext(L), ext(R); m2 = (l * l + r * r) / 2; w = int(win * SR)
    rms = np.sqrt(np.convolve(m2, np.ones(w) / w, 'same')); rl = maximum_filter1d(rms, int(span * SR))
    pk = maximum_filter1d(np.maximum(np.abs(l), np.abs(r)), int(.003 * SR))
    g = np.minimum(1, c * rl / np.maximum(pk, 1e-9)); g = minimum_filter1d(g, int(.004 * SR))
    h = np.hanning(int(.004 * SR)); h /= h.sum(); g = np.convolve(g, h, 'same')
    return (l * g)[k:-k].astype(np.float32), (r * g)[k:-k].astype(np.float32)


BUSC = dict(press=float(os.environ.get('CPRESS', 3.5)), hit=float(os.environ.get('CHIT', 3.0)), debris=float(os.environ.get('CDEB', 4.0)))
L = np.zeros(NS, np.float32); R = np.zeros(NS, np.float32)
for b_, mb in buses.items():
    l_, r_ = bus_limit(fold(mb.L), fold(mb.R), BUSC[b_]); L += l_; R += r_
dbg('fold', L, R)
if STEMS:
    ref = np.max(np.abs(L + R)) / 2
    def r100(v, a, b):
        v = v[int(a * SR):int(b * SR)]; return 20 * np.log10(np.sqrt(np.convolve(v * v, np.ones(4800) / 4800, 'valid')).max() / ref + 1e-9)
    for nm, a, b in [('c1', 3.24, 3.6), ('c2', 6.19, 6.55), ('press0', .2, 1.3), ('brk0', 1.4, 2.0), ('press2', 6.2, 7.1), ('brk2', 7.15, 7.8), ('press3', 9.3, 11.3), ('pay', 11.7, 12.4), ('tail', 14.8, 15.8)]:
        print(nm.ljust(7), ' '.join(f'{k}:{r100(fold(v), a, b):.0f}' for k, v in sorted(STEMS.items())))
    sys.exit(0)

# tiny dry 'close desk' early reflections (3-8 ms, ~ -18 dB, no tail), circular
for ch in (L, R):
    ref = np.zeros_like(ch)
    for d, g in ((.0033, .08), (.0051, .06), (.0074, .04)):
        i = int((d + rng.uniform(0, .0006)) * SR); ref += np.roll(ch, i) * g
    ch += lp(ref, 5000)


# ---------- 4. activity gate (circular): silence between events / motions ----------
HOLD = dict(tick=.05, land=.11, cap=.16, speck=.04, grain=.06, tipgrain=.06, tip=.09, contact=.22, lift=.12,
            brk=.5, burst=1.2, creak=.3, sub=.6)
gate = np.zeros(NS, np.float32)


def open_(a, b):
    i, j = int(np.floor(a * SR)), int(np.ceil(b * SR))
    gate[np.arange(i, j) % NS] = 1


for t, k, d in log:
    h = HOLD.get(k, .2)
    open_(t - .008, t + min(h, d + .01))
gate[penv > 0] = 1
sm = int(.025 * SR); kern = np.hanning(2 * sm + 1); kern /= kern.sum()          # ~25 ms fades, circular
g2 = signal.fftconvolve(np.concatenate([gate[-sm:], gate, gate[:sm]]), kern, 'same')[sm:-sm]
g2 = np.clip(g2, 0, 1).astype(np.float32)
L *= g2; R *= g2
dbg('gate', L, R)


# ---------- 5. close-mic tone: gentle warmth, tame 3-6 kHz harshness, soft top ----------
def tone(x):
    x = hp(x, 32)
    x = peq(x, 4200, -2.5, .8)
    x = peq(x, 3000, -1.0, 1.4)
    x = peq(x, 200, 1.5, .7)
    x = shelf_hi(x, float(os.environ.get('SHF', 7000)), float(os.environ.get('SHG', -1.5)))
    return x


def circ(x, fn, k=SR // 2):
    """apply a (causal IIR) filter as if the loop were endless: the head sees the tail's filter state."""
    z = fn(np.concatenate([x[-k:], x, x[:k]])); return z[k:len(x) + k]


L, R = circ(L, tone), circ(R, tone)
L *= g2; R *= g2                         # re-apply: filter ringing must not leak into the silent gaps
dbg('tone', L, R)
x = np.stack([L, R])
x = x / (np.max(np.abs(x)) + 1e-9) * db(-1)

# ---------- 6. peak-to-loudness control: transparent look-ahead limiter on the first-ms spikes (circular) ----------
os.makedirs(os.path.join(HERE, 'build'), exist_ok=True)


def lufs_of(x):
    tmp = os.path.join(HERE, 'build', '_plr.wav'); wavfile.write(tmp, SR, (x.T * 32767).astype(np.int16))
    r = subprocess.run(['ffmpeg', '-nostats', '-i', tmp, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
    os.remove(tmp); return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', r)[-1])


def tpeak(x):
    u = np.abs(signal.resample_poly(x, 4, 1, axis=1)).max(0)
    return u[:x.shape[1] * 4].reshape(-1, 4).max(1)


la, rel = int(.0015 * SR), int(.006 * SR)
PLR = float(os.environ.get('PLR', 14.0))
for it in range(4):
    I = lufs_of(x); ceil = db(I + PLR)
    g = np.minimum(1, ceil / np.maximum(tpeak(x), 1e-9))
    kk = la + rel; ge = np.concatenate([g[-kk:], g, g[:kk]])
    gm = minimum_filter1d(ge, size=la + rel + 1, origin=(rel - la) // 2)
    wl = np.hanning(2 * la + 1); wl /= wl.sum()
    gs = np.convolve(gm, wl, 'same')[kk:-kk]
    print(f'  limiter pass {it}: {I:.1f} LUFS, TP ceiling {I + PLR:.1f}, max reduction {-20 * np.log10(gs.min()):.1f} dB, '
          f'{np.mean(gs < db(-1)) * 100:.2f}% of samples > 1 dB')
    if it == 0 and os.environ.get('LIMDIAG'):
        red = -20 * np.log10(gs)
        for nm, a_, b_ in [('press0', .2, 1.3), ('brk0', 1.4, 2.0), ('press2', 6.2, 7.1), ('brk1', 4.4, 5), ('brk2', 7.15, 7.8), ('press3', 9.3, 11.3), ('pay', 11.7, 12.4), ('tail', 14.8, 15.8)]:
            seg = red[int(a_ * SR):int(b_ * SR)]; print(f'    {nm:7s} max {seg.max():5.1f} dB, mean {seg.mean():4.1f} dB')
    x = x * gs
dbg('limit', x[0], x[1])
x = x * db(float(os.environ.get('RAW', -34)) - lufs_of(x))             # raw level ~-28 LUFS: master.sh's compressor only grazes the loudest hits
print(f'  raw: {lufs_of(x):.1f} LUFS, true peak {20 * np.log10(tpeak(x).max()):.1f} dBTP')
# master.sh's ffmpeg chain delays the audio by 47 samples (alimiter look-ahead) and starts the file with 47 zeros.
# Advance raw.wav by that much so every event stays sample-locked after mastering, and dip the loop seam smoothly
# (3 ms fade out / the 47 zeros / 3 ms fade in) so the zeros cannot click at the loop point.
MD = 47; f3 = int(.003 * SR); dip = np.ones(NS, np.float32)
dip[NS - f3:] = np.cos(np.linspace(0, np.pi / 2, f3)) ** 2; dip[:MD] = 0; dip[MD:MD + f3] = np.sin(np.linspace(0, np.pi / 2, f3)) ** 2
x = np.roll(x * dip, -MD, axis=1)
wavfile.write(os.path.join(HERE, 'build', 'solo.wav' if SOLO else 'raw.wav'), SR, (x.T * 32767).astype(np.int16))
if SOLO: sys.exit(0)
motion = []                               # felt-press windows (for the gap analysis)
on = np.concatenate([[0], (penv > 0).astype(np.int8), [0]]); d_ = np.diff(on)
for a_, b_ in zip(np.where(d_ == 1)[0], np.where(d_ == -1)[0]): motion.append((a_ / SR, b_ / SR))
json.dump(dict(log=log, motion=motion, gate_open_s=float(g2.mean() * DUR), used=sorted(used)),
          open(os.path.join(HERE, 'build', 'foley_log.json'), 'w'))
print(f'wrote build/raw.wav ({NS / SR:.3f}s), {len(log)} placed sounds, {len(used)} foley files, gate open {g2.mean() * 100:.0f}%')
