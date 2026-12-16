"""Close-mic ASMR soundtrack for short-04 (sugar-glass panes under a knurled steel roller). Sound v3.

v3 (owner, Dec 16: v2 was "too loud, dirty, not a clean and satisfying sound"; a plain tone filter on the v2 mix -
more low end, less 3.5 kHz, softer top - was "indeed the right direction"). That direction is built in at the source:

- Only the cleaned library (foley.load_clean, grade A; nothing from the old foley.load()). Denoised clips whose tails
  end in true zeros, so nothing hisses or stacks up between hits.
- Few, deliberate sounds. Every contact = ONE clean primary sample + at most ONE quiet body layer. No grain swarms:
  the rolling crush is a steady cadence of single warm grit-crunch grains (4-8/s; denser grains are softer, so the
  grind's loudness stays even and sits well under the payoff) plus a sparse small sugar crunch (~2/s);
  hairline ticks, shard landings and crumbs are thinned to well-spaced single clicks.
- Warm close-mic tone per sound, BEFORE mixing: candy / snap / glass samples are pitched down 2-7 semitones (payoff: 12; a bigger,
  rounder sugar slab), get a proximity low shelf (+4..+6 dB at 220 Hz), a -6..-10 dB bell at 3.5 kHz, a -6 dB high shelf
  at 7 kHz and a 9-12 kHz low-pass. Weight comes from real low recordings (felt/thump one-shots, single dirt-crunch
  steps), so most of the energy sits below 500 Hz and detail is soft and quiet on top.
- Levels are static: each key contact (and any contact landing within 40 ms of it, e.g. a break and the drum dropping
  into it) is summed and given ONE clip gain so its peak sits at a set level (PEAK); every texture grain is set to the
  same peak. A short raised-cosine fade-in (1-8 ms) rounds off each clip's first-millisecond spike. No saturation, no
  soft clipping, no compressor, no limiter here; raw.wav is plain gain to -27 LUFS and master_v3.sh does -18 LUFS.
  Balance (Dec 16, payoff pass): the grind, strips, breaks and contacts sit low, so the payoff is the loudest moment
  (+3.3 dB on 100 ms RMS, +2.5 LU on 400 ms momentary loudness over anything else) while master_v3's limiter stays a
  safety net (<= 1.9 dB gain reduction anywhere, only on the payoff body).
- Stereo: contacts follow the on-screen position (|pan| <= .45); texture grains reach the far mic 0.25-0.6 ms later
  (spaced pair, equal level), alternating sides, so the image is wide (lr_corr ~0.55) without any hard-panned click.
- Primary onsets are sample-locked to events.json (5 ms onset of every clean one-shot placed on the event sample).
- Payoff (burst 13.61 s): the richest moment, a slow-motion (half-speed) bottle-glass break as the primary over a dense
  warm dirt-crunch body (three single clean steps across ~0.6 s, see burst()), then a slow, warm debris grind.
- master_v3.sh's alimiter delays by 95 samples (2 ms look-ahead, measured): raw.wav is advanced by that much
  (circularly) so every onset stays sample-locked after mastering; the loop seam gets a smooth 3 ms dip.
- Deterministic (fixed seeds). Debug env: ONLY=kind,.. / ONLYROLE=primary render stems; PEAKS=1 / CREST=1 print levels.
- Silence between events: an activity gate from events.json fades to digital zero in every gap.
- The clip loops: rendered on a padded timeline, head and tail folded back (circular)."""
import json, os, sys
import numpy as np
from scipy import signal
from scipy.io import wavfile

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'foley'))
import foley  # noqa: E402

SR = foley.SR
ON = foley.ONSET
rng = np.random.default_rng(4043)
ev = json.load(open(os.path.join(HERE, 'events.json')))
FPS, DUR, NF, PER = ev['fps'], ev['duration'], ev['frames'], ev['PER']
NS = NF * SR // FPS
PAD = 2.5
P = int(PAD * SR)
N = NS + 2 * P
cam = np.array(ev['cam'])
db = lambda x: 10 ** (x / 20)
MIX = np.zeros((2, N), np.float32)        # (2, n): foley.place_sample writes into it
L0, R0 = MIX[0], MIX[1]                   # views
used = set()
ONLY = [k for k in os.environ.get('ONLY', '').split(',') if k]   # debug: render only these kinds (stems)
ONLYROLE = os.environ.get('ONLYROLE', '')                          # debug: only this role (e.g. primary, for sync checks)
log = []                                  # (t, kind, role, length_s) of every placed sound


# ---------- camera -> gentle pan (never hard: |pan| <= .45) ----------
def pan_of(x, z, t):
    f = int(round(t * FPS)); k = f // NF; c = cam[f - k * NF].copy(); c[0] += k * PER; c[3] += k * PER
    pos, tgt, fov = c[0:3], c[3:6], c[6]
    fw = tgt - pos; fw /= np.linalg.norm(fw); rt = np.cross(fw, [0, 1, 0]); rt /= np.linalg.norm(rt)
    rel = np.array([x, .03, z]) - pos; depth = max(.3, rel @ fw)
    hf = np.tan(np.radians(fov) / 2) * 9 / 16
    return float(np.clip((rel @ rt) / depth / hf * .45, -.45, .45))


# ---------- filters (all linear, no dynamics) ----------
def _sos(kind, f, o=2): return signal.butter(o, f, kind, fs=SR, output='sos')
def lp(x, f, o=2): return signal.sosfilt(_sos('lowpass', f, o), x).astype(np.float32)
def hp(x, f, o=2): return signal.sosfilt(_sos('highpass', f, o), x).astype(np.float32)


def biq(x, kind, f0, g, q=.707):
    A = 10 ** (g / 40); w = 2 * np.pi * f0 / SR; c = np.cos(w); al = np.sin(w) / (2 * q)
    if kind == 'peak':
        b = [1 + al * A, -2 * c, 1 - al * A]; a = [1 + al / A, -2 * c, 1 - al / A]
    else:
        r = 2 * np.sqrt(A) * al
        if kind == 'low':
            b = [A * ((A + 1) - (A - 1) * c + r), 2 * A * ((A - 1) - (A + 1) * c), A * ((A + 1) - (A - 1) * c - r)]
            a = [(A + 1) + (A - 1) * c + r, -2 * ((A - 1) + (A + 1) * c), (A + 1) + (A - 1) * c - r]
        else:
            b = [A * ((A + 1) + (A - 1) * c + r), -2 * A * ((A - 1) + (A + 1) * c), A * ((A + 1) + (A - 1) * c - r)]
            a = [(A + 1) - (A - 1) * c + r, 2 * ((A - 1) - (A + 1) * c), (A + 1) - (A - 1) * c - r]
    return signal.lfilter(np.array(b) / a[0], np.array(a) / a[0], x).astype(np.float32)


SHELFK = float(os.environ.get('SHELFK', '1'))


def warm(x, shelf=5.0, bell=-8.0, hs=-6.0, cut=11000, hpf=90):
    """per-sound close-mic tone: proximity low shelf, 3.5 kHz bell cut, soft top."""
    x = hp(x, hpf, 4)
    if shelf: x = biq(x, 'low', 220, shelf * SHELFK)
    if bell: x = biq(x, 'peak', 3500, bell, .8)
    if hs: x = biq(x, 'high', 7000, hs)
    if cut: x = lp(x, cut)
    return x


# ---------- clean sample access ----------
def clip(cat, n, kind='oneshot'):
    """foley_clean/<cat>/<cat>_NN.wav, grade A only (asserted)."""
    rel = f'{cat}/{cat}_{n:02d}.wav' if kind == 'oneshot' else f'{cat}/{cat}_tex_{n:02d}.wav'
    assert foley.clean_info(rel)['grade'] == 'A', rel
    L = foley.files_clean(cat, 'A', kind)
    used.add(rel)
    return foley.load_clean(cat, 'A', i=L.index(rel), kind=kind).astype(np.float32)


def pitch(x, st):
    """re-pitch by resampling (st semitones, <0 = lower + longer); the 5 ms onset stays at ON samples."""
    if not st: return x
    ratio = 2 ** (-st / 12)
    y = signal.resample_poly(x, int(round(ratio * 1000)), 1000).astype(np.float32)
    pk = int(round(ON * ratio))
    return y[pk - ON:] if pk >= ON else np.concatenate([np.zeros(ON - pk, np.float32), y])


def trim(x, sec, fade=.02):
    n = min(len(x), int(sec * SR)); y = x[:n].copy(); f = min(int(fade * SR), n // 2)
    y[n - f:] *= np.cos(np.linspace(0, np.pi / 2, f)) ** 2
    return y


def tail0(x, ms=8):
    n = min(len(x), int(ms * SR / 1000)); x = x.copy()
    w = np.cos(np.linspace(0, np.pi / 2, n)) ** 2
    x[-n:] *= w[:, None] if x.ndim == 2 else w
    return x


def soft_attack(x, ms):
    """a linear gain envelope (no clipping): raised-cosine fade-in from 0.4 ms before the onset to `ms` after it, so the
    first-millisecond spike of a recording is rounded off (close-mic softness) while its body and grit stay untouched."""
    if not ms: return x
    a, b = ON - int(.0004 * SR), ON + int(ms * SR / 1000); x = x.copy(); x[:a] = 0
    w = np.sin(np.linspace(0, np.pi / 2, b - a)) ** 2
    x[a:b] *= w[:, None] if x.ndim == 2 else w
    return x


_bus = None            # open event: its layers are summed, then the event gets one static clip gain (peak target)


def put(x, t, xw=0.0, z=0.0, gain=1.0, kind='x', role='primary', pan=None, atk=None):
    """place a sound so its 5 ms onset lands exactly on event time t (seconds, loop time; PAD added here)."""
    x = tail0(soft_attack(x, ATK.get(kind, 2.5) if atk is None else atk))
    p = pan_of(xw, z, t) if pan is None else pan
    log.append((float(t), kind, role, len(x) / SR))
    if _bus is not None:
        _bus.append((x, t, p, gain, kind, role)); return
    if (ONLY and kind not in ONLY) or (ONLYROLE and role != ONLYROLE): return
    foley.place_sample(MIX, x, t + PAD, p, gain, itd_ms=ITD.get(kind, .3))


def begin():
    global _bus
    _bus = []


def commit(peak_db):
    """sum the open event's layers and scale the whole event (one static gain, no envelope) so that its sample peak is
    peak_db: every contact sits at a deliberate level, and no single spike forces the master limiter to work."""
    global _bus
    items, _bus = _bus, None
    k0 = int(np.floor((min(it[1] for it in items) + PAD - .05) * SR))
    n = int((max(it[1] + len(it[0]) / SR for it in items) + PAD + .1) * SR) - k0
    full = np.zeros((2, n), np.float32); part = np.zeros((2, n), np.float32)
    for x, t, p, g, kind, role in items:
        at = (round((t + PAD) * SR) - k0) / SR
        foley.place_sample(full, x, at, p, g, itd_ms=.25)
        if (not ONLY or kind in ONLY) and (not ONLYROLE or role == ONLYROLE): foley.place_sample(part, x, at, p, g, itd_ms=.25)
    sc = db(peak_db) / (np.abs(full).max() + 1e-12)
    if os.environ.get('CREST'):
        mm = (full[0] + full[1]) / 2; w = int(.4 * SR); c = np.concatenate([[0], np.cumsum(mm.astype(np.float64) ** 2)]); r4 = np.sqrt(max((c[w:] - c[:-w]).max() if len(c) > w else c[-1], 1e-20) / w)
        print(f"    crest400 {items[0][4]:8s} t={items[0][1]:7.3f} {20 * np.log10(np.abs(full).max() / r4):5.1f} dB  layers={len(items)}")
    e = min(k0 + n, N); MIX[:, k0:e] += part[:, :e - k0] * sc


# ---------- the warm grit grains: single dirt-crunch steps cut from crumble_powder_tex_01 (86-91 % below 500 Hz) ----------
SKIP = 0


def _grit_grains():
    x = clip('crumble_powder', 1, 'texture'); w = 48
    e = 20 * np.log10(np.sqrt(np.convolve(x * x, np.ones(w) / w, 'same')) + 1e-9); m = e.max()
    out, lastq, armed = [], -10 ** 9, True
    for i in range(len(x)):
        if e[i] < m - 50: lastq, armed = i, True
        elif e[i] > m - 30 and armed and i - lastq < 480:
            pk = i + int(np.argmax(np.abs(x[i:i + 960]))); armed = False
            g = x[pk - ON + SKIP:pk - ON + SKIP + int(.32 * SR)].copy()
            if SKIP: g[:ON] = 0; g[ON:ON + 240] *= np.linspace(0, 1, 240)     # start on the crunch, after the foot thump
            out.append(trim(g / (np.abs(g).max() + 1e-9) * .5, .32, .08))
    return out


GRIT = _grit_grains()
SKIP = int(float(os.environ.get('GRITSKIP', '25')) * SR / 1000)
GRITC = _grit_grains()   # crunch-only grains (texture)


# ---------- 1. motion: rolling over crushed candy ----------
fr = np.arange(NS) / SR * FPS
vs = np.clip(np.abs(np.interp(fr, np.arange(NF), ev['drive']['v'])) / .56, 0, 1.2)
cr = np.interp(fr, np.arange(NF), ev['drive']['crush'])
act = np.minimum(cr * vs * (vs > .04), 1.0)
tb = ev['t_burst']


def roller_x(t):
    f = int(t * FPS) % NF; xr = ev['story']['x']; s = ev['sf'][f]
    k = int(np.floor(s / ev['S'])); sb = s - k * ev['S']
    return float(np.interp(sb * ev['story']['rate'], np.arange(len(xr)), xr)) + k * PER


ITD = dict(grain=.5, sugar=.5, tick=.5, land=.5, crumb=.5, creak=.4)   # interaural delay (ms) at full pan
ATK = dict(drop=5, burst=4, creak=8, tick=1.2, land=1.5, crumb=1.5, grain=3, sugar=2)
KEYK = ('contact', 'break', 'strip', 'snap', 'burst', 'drop')
KEY = np.array(sorted(e['t'] % DUR for e in ev['audio'] if e['k'] in KEYK))

sm = np.hanning(int(.12 * SR)); sm /= sm.sum()
env = np.maximum(np.convolve(act, sm, 'same') - .02, 0) / .98          # hard zero when idle
# the rolling crunch itself: a steady cadence of single warm grit steps (one dirt-crunch step each, <= 4/s, at most two
# ringing at once), alternating either side of the drum, plus a sparse small sugar crunch (<= 2/s) for the candy detail
GR_CRUNCH = [('crunch_candy', 17), ('crunch_candy', 18), ('crunch_candy', 13), ('crunch_crisp', 13), ('crunch_candy', 15)]
GRITG = db(float(os.environ.get('GRITG', '-23.5'))); CANDG = db(float(os.environ.get('CANDG', '-24')))   # grain peaks, dBFS


# per-grain level ~ act^-0.75: where the drum rolls faster the grains come denser but each is softer, so the grind's loudness
# stays nearly even (no loud stretches competing with the payoff); a static gain per grain, not a dynamics process
GDENS = dict(grain=.75)


def stream(step, make, gain, kind, seed):
    r = np.random.default_rng(seed); t, j = 0.0, 0
    while t < DUR:
        a = float(act[min(NS - 1, int(t * SR))])
        if a < .05:
            t += .02; continue
        t += r.uniform(*step) / max(a, .45)
        if t >= DUR: break
        a = float(act[min(NS - 1, int(t * SR))])
        if a < .05 or np.any((t > KEY - .12) & (t < KEY + .08)): continue      # grains clear the key contacts
        slow = tb < t < tb + 2.6
        x = make(r, slow, j); j += 1
        x = x / (np.abs(x).max() + 1e-12)                          # every grain at the same peak: no stray spikes
        X = roller_x(t); p = float(np.clip(pan_of(X, 0, t) + (-1) ** j * r.uniform(.05, .15), -.5, .5))
        # spaced-pair image: the same grain reaches the far mic 0.25-0.6 ms later (equal level, so no per-channel peak
        # build-up); the side alternates, so the crunch sits around the drum, never hard-panned
        d = r.uniform(.25, .6) * 1e-3 * SR; far = foley._shift(np.concatenate([x, np.zeros(int(d) + 2, np.float32)]), d)
        near = np.concatenate([x, np.zeros(int(d) + 2, np.float32)])
        st = np.stack([near, far], 1) if j % 2 else np.stack([far, near], 1)
        put(st * np.float32(np.sqrt(.5)), t, X, 0, gain * db(r.uniform(-1, 0)) * (.8 + .2 * a) * max(a, .45) ** -GDENS.get(kind, 0), kind, 'texture', pan=p)


def diffuse(x, ms, seed):
    """convolve with a short (ms), dense, decaying, low-passed noise burst: the grain's micro-impacts are spread over a few
    ms like the many sugar grains they are (linear, energy kept; no dynamics). Onset stays at 5 ms."""
    rr = np.random.default_rng(seed); n = int(ms * SR / 1000)
    h = lp((rr.standard_normal(n) * np.exp(-np.arange(n) / (n / 3))).astype(np.float32), 6000)
    h[0] += .5 * np.abs(h).max(); h /= np.sqrt((h ** 2).sum())
    return np.convolve(x, h).astype(np.float32)


SMEAR = float(os.environ.get('SMEAR', '12'))
GSH = float(os.environ.get('GSH', '0')); GHP = float(os.environ.get('GHP', '150'))


def grit_grain(r, slow, j):
    x = GRITC[int(r.integers(len(GRITC)))]
    if SMEAR: x = diffuse(x, SMEAR, int(r.integers(1 << 30)))
    return warm(pitch(x, r.uniform(-3.5, -1.5) - (2 if slow else 0)), shelf=GSH, bell=-6, hs=-6, cut=2500, hpf=GHP)


def candy_grain(r, slow, j):
    c, n = GR_CRUNCH[int(r.integers(len(GR_CRUNCH)))]
    return warm(trim(pitch(clip(c, n), r.uniform(-7, -5) - (2 if slow else 0)), .1), shelf=6, bell=-10, hs=-8, cut=8000, hpf=80)


stream(tuple(float(v) for v in os.environ.get('GSTEP', '.1,.15').split(',')), grit_grain, GRITG, 'grain', 401)
stream((.35, .6), candy_grain, CANDG, 'sugar', 402)


# ---------- 2. discrete events: one clean primary + at most one quiet body ----------
CONTACT = [('crunch_candy', 17), ('crunch_candy', 18), ('crunch_candy', 13), ('crunch_crisp', 13), ('crunch_candy', 15)]
KNOCK = [('wood_tap', 15), ('wood_tap', 9), ('wood_tap', 20)]
_ci = [0]


def contact(e):
    """steel drum climbs a pane edge: a short sugar bite (primary) + a round, low wood-ish knock (body)."""
    t = e['t']; s = min(1.4, (e['size'] / .045) ** .5); i = _ci[0]; _ci[0] += 1
    c, n = CONTACT[i % len(CONTACT)]
    put(warm(trim(pitch(clip(c, n), -5), .12), shelf=6, bell=-9), t, e['x'], 0, .55 * s, 'contact')
    c, n = KNOCK[i % len(KNOCK)]
    put(warm(pitch(clip(c, n), -3), shelf=3, bell=-6, cut=3000, hpf=50), t + .008, e['x'], 0, .35 * s, 'contact', 'body')


BODY = float(os.environ.get('BODY', '.9'))
BREAK = {'star': (('crunch_crisp', 13), -3), 'web': (('crunch_candy', 13), -3), 'diag': (('shatter_small', 10), -2),
         'crumble': (('crunch_candy', 18), -2)}


def pane_break(e):
    """a pane gives way: one rich candy/glass crunch (primary) + one warm grit step (body). The roller's drop follows."""
    t, kind, g = e['t'], e['kind'], e['size'] / .75
    (c, n), st = BREAK[kind]
    x = warm(pitch(clip(c, n), st), shelf=6, bell=-9, cut=10000)
    put(x, t, e['x'], e['z'], 1.0 * g, 'break')
    put(warm(pitch(GRIT[{'star': 7, 'web': 4, 'diag': 2, 'crumble': 5}[kind]], -3), shelf=2, bell=-6, cut=6000, hpf=110),
        t + .012, e['x'], e['z'], BODY * g, 'break', 'body')


STRIP = [(('snap_brittle', 3), -3), (('crunch_candy', 9), -4), (('snap_brittle', 19), -2), (('crunch_candy', 15), -4),
         (('snap_brittle', 2), -3), (('snap_brittle', 18), -2), (('crunch_candy', 9), -5), (('snap_brittle', 12), -3)]
_si = [0]


def strip(e):
    """pane 2: parallel sugar strips snap one by one (each a different clean snap, low, short) + a tiny grit body."""
    i = _si[0]; _si[0] += 1; (c, n), st = STRIP[i % len(STRIP)]
    put(warm(trim(pitch(clip(c, n), st), .18), shelf=6, bell=-9, cut=10000), e['t'], e['x'], e['z'], .55 * db(-1.5 * (i % 2)), 'strip')
    put(warm(pitch(GRIT[(3 + i) % len(GRIT)], -3), shelf=2, bell=-6, cut=6000, hpf=110), e['t'] + .01, e['x'], e['z'], .5 * BODY, 'strip', 'body')


def big_snap(e):
    """pane 3: a clean snap in two (dry, woody-sugary) + a low grit body."""
    g = (e['size'] / .5) ** .5; first = e['size'] > .4
    c, n, st = ('snap_brittle', 19, -2) if first else ('crunch_candy', 15, -3)
    put(warm(pitch(clip(c, n), st), shelf=6, bell=-9, cut=10000), e['t'], e['x'], e['z'], .9 * g, 'snap')
    put(warm(pitch(GRIT[1 if first else 6], -3), shelf=2, bell=-6, cut=6000, hpf=110), e['t'] + .012, e['x'], e['z'], .8 * BODY * g, 'snap', 'body')


THUD = [('soft_thud', 8), ('soft_thud', 9), ('soft_thud', 13), ('soft_thud', 12), ('soft_thud', 8), ('soft_thud', 9)]
_di = [0]


def drop(e):
    """the heavy drum settles into the broken mosaic: a round, dull felt thud (centre, low-passed)."""
    i = _di[0]; _di[0] += 1; c, n = THUD[i % len(THUD)]
    g = float(np.clip(e['size'] / .026, .7, 1.5))
    y = warm(pitch(clip(c, n), -1), shelf=3, bell=0, hs=0, cut=1400, hpf=95)
    if abs(e['t'] - tb) < .05:      # under the payoff: a quiet landing, polarity set so its low end adds to the dirt body
        y = -y * .25                 # instead of stacking on the glass break's first peak (no level change elsewhere)
    put(y, e['t'], e['x'], 0, .4 * g, 'drop', pan=0.0)


def spread(e, w):
    return float(np.clip(pan_of(e['x'], e['z'], e['t']) + rng.uniform(-w, w), -.6, .6))


TICK = [('crackle_glass_thin', 4), ('crackle_glass_thin', 8), ('crackle_glass_thin', 11), ('crackle_glass_thin', 10), ('crackle_glass_thin', 2)]


def tick(e):
    """a hairline crack running: one tiny, soft, low-pitched ice crackle slice (thin-glass material)."""
    stall = ev['t_cutB'] < e['t'] < tb
    c, n = TICK[int(rng.integers(len(TICK)))]
    x = warm(trim(pitch(clip(c, n), rng.uniform(-6, -3)), rng.uniform(.02, .04), .012), shelf=4, bell=-10, hs=-8, cut=7000, hpf=120)
    put(x, e['t'], e['x'], e['z'], .10 * db(rng.uniform(-5, 0)) * (STALLT if stall else 1), 'tick', pan=spread(e, .3))


LAND = [('tinkle', 7), ('tinkle', 15), ('tinkle', 17), ('tinkle', 19), ('tinkle', 11), ('tinkle', 13)]


def land(e, settle):
    """a sugar-glass flake lands: a short, dark, glassy click (tinkle slice, pitched down, low-passed)."""
    g = float(np.clip(e['size'] / .06, .25, 1.0)); c, n = LAND[int(rng.integers(len(LAND)))]
    x = warm(trim(pitch(clip(c, n), rng.uniform(-7, -4)), rng.uniform(.04, .07), .02), shelf=5, bell=-10, hs=-8, cut=5500, hpf=120)
    put(x, e['t'], e['x'], e['z'], (.13 if settle else .16) * g * db(rng.uniform(-3, 0)), 'land', pan=spread(e, .35))


CRUMB = [('crumble_powder', 7), ('crumble_powder', 3), ('crumble_powder', 4)]


def crumb(e):
    c, n = CRUMB[int(rng.integers(len(CRUMB)))]
    x = warm(trim(pitch(clip(c, n), rng.uniform(-5, -2)), rng.uniform(.03, .05), .015), shelf=5, bell=-10, hs=-8, cut=6000, hpf=120)
    put(x, e['t'], e['x'], e['z'], .09 * db(rng.uniform(-4, 0)), 'crumb', pan=spread(e, .35))


CREAKG = db(float(os.environ.get('CREAKG', '-3'))); STALLT = db(float(os.environ.get('STALLT', '-5')))
CREAK = [('creak', 15), ('creak', 13), ('creak', 12), ('creak', 5), ('creak', 13), ('creak', 15), ('creak', 12)]


def creak(e):
    """the stalled drum: sparse, low, soft wood creaks that grow toward the burst; they stop before the breath."""
    t0 = e['t']; t = t0 + .3; k = 0; end = tb - .45
    while t < end:
        u = (t - t0) / (end - t0); c, n = CREAK[k % len(CREAK)]
        put(warm(pitch(clip(c, n), -3), shelf=3, bell=-6, cut=1500, hpf=70), t, e['x'], 0, CREAKG * (.10 + .22 * u ** 1.5), 'creak')
        t += rng.uniform(.7, 1.0) * (1 - .35 * u); k += 1


def burst(e):
    """the payoff: a slow-motion (half-speed, one octave down) bottle-glass break = the big, glassy, sugary crunch, over a
    dense warm crunch body: three single steps of the clean dirt-crunch recording (crumble_powder_tex_01), each pitched
    down 2-4 semitones, given 30 ms of grain diffusion (the micro-impacts spread like crushed sugar) and the proximity EQ.
    The first lands with the break, the other two 0.28-0.31 s later as the drum sinks through the slab, so the crunch
    keeps its weight for ~0.6 s. Few clean layers, no swarm; full and warm, not a spike."""
    t, x, z = e['t'], e['x'], e['z']
    prim = warm(pitch(clip('shatter_small', 12), -12), shelf=5, bell=-10, hs=-8, cut=8000, hpf=70)
    put(prim, t, x, z, .70, 'burst')
    src = clip('crumble_powder', 1, 'texture')
    # (source onset s, offset after the break s, semitones, level dB, diffusion seed): chosen so the layers' peaks interleave
    for s, dt, st, g, sd in ((3.3462, .004, -2, 0, 93), (0.45, .309, -4, -1, 99), (5.2883, .281, -2, -3, 117)):
        s0 = int(s * SR); y = src[s0 - ON:s0 - ON + int(.5 * SR)].copy(); y[:ON] = 0
        y = diffuse(trim(y, .5, .3), 30, sd)
        y = warm(pitch(y, st), shelf=3, bell=-8, hs=-8, cut=5000, hpf=70)
        w5 = int(.05 * SR); y = y / (np.sqrt(np.convolve(y * y, np.ones(w5) / w5, 'same')).max() + 1e-12) * .1   # unit 50 ms RMS
        put(y, t + dt, x, z, db(g), 'burst', 'body', pan=0.0, atk=6)


# thin the crack ticks to single, well-spaced clicks (>= 45 ms apart), lands to >= 55 ms (settle) / 35 ms, crumbs >= 60 ms
def thin(kind, gap):
    last = -9.0
    for e in sorted([e for e in ev['audio'] if e['k'] == kind], key=lambda e: e['t']):
        if e['t'] - last < gap(e) or np.any(np.abs(KEY - e['t'] % DUR) < .03): e['k'] = 'skip_' + kind
        else: last = e['t']


thin('tick', lambda e: .045)
thin('land', lambda e: .055 if tb <= e['t'] < tb + 1.6 else .035)
thin('crumb', lambda e: .06)

# each key contact's sample peak (dBFS before the final -27 LUFS trim); size scales it gently. The payoff's peak is no
# higher than a contact's: its loudness comes from its dense body (it is the loudest moment by 100 ms RMS and momentary)
PEAK = dict(contact=-23, strip=-26, snap=-22, break_=-23, drop=-23, burst=-21.8)
PEAK.update({k: float(v) for k, v in (kv.split('=') for kv in os.environ.get('PEAKSET', '').split(',') if kv)})
FN = dict(contact=contact, strip=strip, snap=big_snap, drop=drop, burst=burst, brk=pane_break)
# key contacts that land within 40 ms of each other (a break and the drum dropping into it, a strip and the contact)
# share one bus, so their summed peak - what the listener and the master limiter see - is the one that is set
keys = sorted([e for e in ev['audio'] if e['k'] in FN or e['k'] == 'break'], key=lambda e: e['t'])
groups = []
for e in keys:
    if groups and e['t'] - groups[-1][-1]['t'] < .04: groups[-1].append(e)
    else: groups.append([e])
for grp in groups:
    begin(); tgt = -99.0
    for e in grp:
        k = 'brk' if e['k'] == 'break' else e['k']; FN[k](e)
        adj = {'snap': 4 * np.log10(e['size'] / .5), 'contact': 3 * np.log10(e['size'] / .045)}.get(e['k'], 0)
        tgt = max(tgt, PEAK['break_' if e['k'] == 'break' else e['k']] + adj)
    commit(tgt)
for e in ev['audio']:
    k = e['k']
    if k in FN or k == 'break': continue
    elif k == 'tick': tick(e)
    elif k == 'land': land(e, tb <= e['t'] < tb + 1.6)
    elif k == 'crumb': crumb(e)
    elif k == 'creak': creak(e)


# ---------- 3. fold the padded timeline into an exact loop ----------
def fold(x):
    y = x[P:P + NS].copy(); tail = x[P + NS:]; head = x[:P]
    y[:len(tail)] += tail[:NS]; y[NS - len(head):] += head
    return y


L, R = fold(L0), fold(R0)

# a whisper of 'close desk' early reflections (3-7 ms, low-passed, no tail): body, not room
for ch in (L, R):
    ref = np.zeros_like(ch)
    for d, g in ((.0031, .07), (.0047, .05), (.0068, .035)):
        i = int((d + rng.uniform(0, .0006)) * SR); ref[i:] += ch[:-i] * g
    ch += lp(ref, 3000)


# ---------- 4. activity gate from events.json (circular): digital silence between events / motions ----------
HOLD = dict(tick=.08, land=.15, crumb=.08, contact=.35, strip=.35, snap=.45, break_=.6, drop=.45, burst=1.6, grain=.35, sugar=.2, creak=.45)
gate = np.zeros(NS, np.float32)


def open_(a, b):
    i, j = int(np.floor(a * SR)), int(np.ceil(b * SR)); gate[np.arange(i, j) % NS] = 1


for t, k, role, ln in log:
    open_(t - .01, t + min(ln, HOLD.get(k if k != 'break' else 'break_', .3)))
gate[np.where(env > 0)[0]] = 1
g_sm = int(.03 * SR); kern = np.hanning(2 * g_sm + 1); kern /= kern.sum()
g2 = signal.fftconvolve(np.concatenate([gate[-g_sm:], gate, gate[:g_sm]]), kern, 'same')[g_sm:-g_sm]
g2 = np.clip(g2, 0, 1).astype(np.float32)
L *= g2; R *= g2


# ---------- 5. write: plain gain to about -27 LUFS (master_v3 adds the rest); no dynamics ----------
import re, subprocess
os.makedirs(os.path.join(HERE, 'build'), exist_ok=True)


def lufs_of(x):
    tmp = os.path.join(HERE, 'build', '_lufs.wav'); wavfile.write(tmp, SR, x.T.astype(np.float32))
    r = subprocess.run(['ffmpeg', '-nostats', '-i', tmp, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
    os.remove(tmp); return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', r)[-1])


x = np.stack([L, R]).astype(np.float64)
x = x * (db(-27 - lufs_of(x)) if not (ONLY or ONLYROLE) else db(float(os.environ.get('STEMGAIN', '0'))))
pk = np.abs(x).max()
print(f'  gain {20*np.log10(np.abs(x).max()/np.abs(np.stack([L, R])).max()):.2f} dB, raw: {lufs_of(x):.1f} LUFS, sample peak {20 * np.log10(pk):.1f} dBFS (PLR {20 * np.log10(pk) + 27:.1f} dB)')
# master_v3.sh's alimiter (attack 2 ms) delays the audio by 95 samples and starts audio.wav with 95 zeros: advance raw.wav
# by 95 samples (events stay sample-locked after mastering) and dip the loop seam smoothly so the hole cannot click.
MD = 95; f3 = int(.003 * SR); dip = np.ones(x.shape[1])
dip[-f3:] = np.cos(np.linspace(0, np.pi / 2, f3)) ** 2; dip[:MD] = 0; dip[MD:MD + f3] = np.sin(np.linspace(0, np.pi / 2, f3)) ** 2
x = np.roll(x * dip, -MD, axis=1)
if os.environ.get('PEAKS'):
    I = lufs_of(x); a = np.abs(x).max(0); w = int(.1 * SR); rms = np.sqrt(np.convolve((x[0] + x[1]) ** 2 / 4, np.ones(w) / w, 'same'))
    for e in sorted([e for e in ev['audio'] if e['k'] in KEYK], key=lambda e: e['t'] % DUR):
        i = int((e['t'] % DUR) * SR) - MD; seg = a[max(0, i - 200):i + int(.15 * SR)]
        print(f"    {e['k']:8s} {e['t'] % DUR:7.3f}  peak-LUFS {20 * np.log10(seg.max()) - I:5.1f} dB  rms100 {20 * np.log10(rms[max(0, i - 200):i + int(.15 * SR)].max()):6.1f}")
    o = np.argsort(a)[::-1]; done = []
    for j in o:
        if all(abs(j - d) > SR // 20 for d in done): done.append(j)
        if len(done) >= 8: break
    print('    top peaks (s, dB over LUFS):', [(round((d + MD) / SR, 3), round(20 * np.log10(a[d]) - I, 1)) for d in done])
wavfile.write(os.path.join(HERE, 'build', 'raw.wav'), SR, np.round(x.T * 32767).clip(-32768, 32767).astype(np.int16))
json.dump(dict(version='v3', log=log, gate_open_s=float(g2.mean() * DUR), used=sorted(used), md_samples=MD),
          open(os.path.join(HERE, 'build', 'foley_log.json'), 'w'))
cnt = {}
for t_, k_, r_, _ in log: cnt[k_] = cnt.get(k_, 0) + 1
print(f'wrote build/raw.wav ({NS / SR:.3f}s), {len(log)} placed sounds {cnt}, {len(used)} clean files, gate open {g2.mean() * 100:.0f}%')
