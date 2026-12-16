"""Close-mic ASMR soundtrack for short-06 (frosted glass ornaments under a felt-ball mallet), variant A:
"delicate and crystalline". Sound rules v3 (+ the owner's Dec 16 note: "they're not that satisfying").

Writes build/raw.wav and a copy build/raw_A.wav (master with ../master_v3.sh short-06; keep build/audio_A.wav).
The earlier warm, dull v3 score is kept as sound_v3b.py; sound_B.py is the "rich and crunchy" alternative.

What changed against v3b: the glass is no longer pitched down a fifth and low-passed into thuds. It keeps its natural
sparkle (a moderate 3.3 kHz dip, a gentle 9 kHz shelf, low-pass ~10-11 kHz), and every crack is told in stages:
- Anticipation: the crazing ticks thin out progressively instead of on a fixed grid: sparse at the first hairline,
  closer and a little louder as the craze spreads (gap 0.17 s -> 0.045 s), each one a single crisp crackle of a real
  thin-ice / glass recording, very quiet. The felt bed under the press is the same soft fibre brush as v3b.
- The crack: (1) one crisp first-fracture tick (ice-cube-tray crack), (2) 12 ms later the thin shell giving way: a real
  light-bulb pop (a fine, fast cascade of glass crackles), (3) the felt dropping through onto the core: a round,
  warm felt thump. Then (4) the lower shell opening like petals: on the first petal event one natural, irregular
  cascade of fine crackles (a real ice-cracking recording, never a grid of grains), on the last one tiny crackle.
- The tinkle tail: shards dropping into the brass cup = clear, separate glass clicks and taps (glass-on-glass /
  spoon-on-cup recordings), at most four, getting quieter, then the brass cap's small metal clink, then silence. The
  three late shard tips (12.8 s, 14.9 s, 15.4 s) are single short glass rings that step down in level into the
  silence. Rings are chosen / cut so no two partials beat (a beating ring reads as a buzz).
- Variety: ornament 1 (sage) is the reference, 2 (blush) is small and bright (+2.5 semitones, quieter, a lighter
  thump), 3 (butter) is bigger and deeper (-2.5 semitones, the deepest thump), 4 (mirror) is the payoff.
- Payoff (mirror, 0.35x slow motion): the same stages, larger and slowed (the fracture -3, the bulb cascade -5
  semitones), plus a second, later crackle cascade and a long hammer-on-bottle break underneath for richness, the
  deepest felt thump, and as the petals open one quiet crystal-glass ring. It is the loudest and richest moment.
- Rules: only grade-A clean foley (foley.load_clean / files_clean); no saturation, compression or limiting here (only
  the per-clip tame() gain dip); every clip starts and ends in true digital zero, so gaps >= 150 ms are digital
  silence; onsets sample-locked to events.json; the 95-sample alimiter compensation of master_v3.sh is kept.
- Deterministic: one seeded rng; SOLO=kind,kind renders build/solo.wav with only those kinds."""
VARIANT = 'A'
import json, os, sys
import numpy as np
from scipy import signal
from scipy.io import wavfile
from scipy.ndimage import maximum_filter1d, minimum_filter1d

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'foley'))
import foley  # noqa: E402

SR = foley.SR
ON = foley.ONSET
rng = np.random.default_rng(6063)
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
    def __init__(self, n): self.L = np.zeros(n, np.float32); self.R = np.zeros(n, np.float32)


MX = Mix(N); L, R = MX.L, MX.R
SOLO = [k for k in os.environ.get('SOLO', '').split(',') if k]
used = set()
log = []                                  # (t, kind, dur, primary) of every placed sound
edges = [0.0]                             # worst |first| / |last| sample of a placed clip re its peak (click guard)


def real_of(s):
    """story time -> real time (the slow-motion clock), periodic."""
    k = np.floor(s / S); sb = s - k * S
    return float(np.interp(sb, np.append(sfr, S), np.arange(NF + 1) / FPS) + k * DUR)


def pan_of(x, y, z, t, w=.5):
    """screen position -> gentle binaural pan (never more than +-w: no hard-panned clicks)."""
    f = int(round(t * FPS)); k = f // NF; c = cam[f - k * NF].copy(); c[0] += k * PER; c[3] += k * PER
    pos, tgt, fov = c[0:3], c[3:6], c[6]
    fw = tgt - pos; fw /= np.linalg.norm(fw); rt = np.cross(fw, [0, 1, 0]); rt /= np.linalg.norm(rt)
    rel = np.array([x, y, z]) - pos; depth = max(.3, rel @ fw)
    hf = np.tan(np.radians(fov) / 2) * 9 / 16
    return float(np.clip((rel @ rt) / depth / hf * .6, -w, w))


# ---------- per-clip tone (applied to every clip before it is mixed) ----------
def biq(x, b, a): return signal.lfilter(np.array(b) / a[0], np.array(a) / a[0], x).astype(np.float32)


def peq(x, f0, g, q=.8):
    A = 10 ** (g / 40); w = 2 * np.pi * f0 / SR; al = np.sin(w) / (2 * q)
    return biq(x, [1 + al * A, -2 * np.cos(w), 1 - al * A], [1 + al / A, -2 * np.cos(w), 1 - al / A])


def shelf(x, f0, g, hi):
    A = 10 ** (g / 40); w = 2 * np.pi * f0 / SR; c = np.cos(w); al = np.sin(w) / 2 * np.sqrt(2); r = 2 * np.sqrt(A) * al
    if hi:
        b = [A * ((A + 1) + (A - 1) * c + r), -2 * A * ((A - 1) + (A + 1) * c), A * ((A + 1) + (A - 1) * c - r)]
        a = [(A + 1) - (A - 1) * c + r, 2 * ((A - 1) - (A + 1) * c), (A + 1) - (A - 1) * c - r]
    else:
        b = [A * ((A + 1) - (A - 1) * c + r), 2 * A * ((A - 1) - (A + 1) * c), A * ((A + 1) - (A - 1) * c - r)]
        a = [(A + 1) + (A - 1) * c + r, -2 * ((A - 1) + (A + 1) * c), (A + 1) + (A - 1) * c - r]
    return biq(x, b, a)


def lp(x, f, o=2): return signal.sosfilt(signal.butter(o, f, 'lowpass', fs=SR, output='sos'), x).astype(np.float32)
def hp(x, f, o=2): return signal.sosfilt(signal.butter(o, f, 'highpass', fs=SR, output='sos'), x).astype(np.float32)


def warm(x, ls=(200, 5), bell=(3500, -8), hs=(7000, -6), lpf=None, hpf=30, tail_ms=25):
    """close-mic tone for one clip: proximity low shelf, tamed 2-6 kHz, soft top. Tail padded, then faded to zero."""
    x = np.concatenate([x, np.zeros(int(.06 * SR), np.float32)])
    if hpf: x = hp(x, hpf)
    if ls: x = shelf(x, ls[0], ls[1], False)
    if bell: x = peq(x, bell[0], bell[1], .7)
    if hs: x = shelf(x, hs[0], hs[1], True)
    if lpf: x = lp(x, lpf)
    return fade_tail(x, tail_ms)


def fade_tail(x, ms):
    n = min(len(x), int(ms * SR / 1000))
    if n > 1: x[-n:] *= (np.cos(np.linspace(0, np.pi / 2, n)) ** 2).astype(np.float32)
    return x


def soft_attack(x, ms=1.0, floor=.35):
    """round the first ms of the attack (a raised-cosine gain ramp floor -> 1 from the onset): no bright spike."""
    n = int(ms * SR / 1000); r = floor + (1 - floor) * (.5 - .5 * np.cos(np.linspace(0, np.pi, n)))
    x = x.copy(); x[ON:ON + n] *= r.astype(np.float32); return x


def repitch(x, cents):
    """resample (cents < 0 = slower, lower, longer), re-anchoring the 5 ms onset."""
    ratio = 2 ** (-cents / 1200)
    y = signal.resample_poly(x, int(round(ratio * 1000)), 1000).astype(np.float32)
    pk = int(round(ON * ratio))
    return y[pk - ON:] if pk >= ON else np.concatenate([np.zeros(ON - pk, np.float32), y])


def clip(cat, i, length=None, start=None, fade_ms=8):
    """a grade-A clean clip by its file number (as in its file name). start/length: a slice (seconds) with the
    slice's own onset put at 5 ms and a cosine fade-in/out (for texture recordings)."""
    L_ = foley.files_clean(cat, 'A', 'all')
    rel = next(p for p in L_ if p.endswith(f'_{i:02d}.wav') and ('_tex_' in p) == (start is not None))
    used.add(rel)
    x = foley.load_clean(cat, 'A', L_.index(rel), kind='all').astype(np.float32)
    if start is not None:
        s0 = int(start * SR); n = int(length * SR); y = x[s0:s0 + n].copy(); fi = int(.004 * SR)
        y[:fi] *= np.sin(np.linspace(0, np.pi / 2, fi)) ** 2
        x = np.concatenate([np.zeros(ON - fi // 2, np.float32), y])
    elif length is not None:
        x = x[:int(length * SR)].copy()
    return fade_tail(x, fade_ms)


def tame(x, c=3.5, win=.02):
    """felt-damped attack: a smooth gain dip (1 ms look-ahead, 10 ms release) wherever a peak stands more than c x the
    clip's own loudest `win` RMS. A gain envelope on one clip, not waveshaping: no saturation, no clipping."""
    w = int(win * SR); r = np.sqrt(np.convolve(x * x, np.ones(w) / w, 'same')).max() + 1e-12
    pk = maximum_filter1d(np.abs(x), int(.002 * SR)); g = np.minimum(1, c * r / np.maximum(pk, 1e-12))
    g = minimum_filter1d(g, int(.012 * SR), origin=-int(.005 * SR))          # 1 ms ahead, ~10 ms hold behind
    h = np.hanning(int(.004 * SR)); h /= h.sum()
    return (x * np.convolve(g, h, 'same')).astype(np.float32)


def edge_fade(x, n=48):
    """1 ms raised-cosine at the very first and last samples (the pre-roll before the 5 ms onset and the faded tail),
    so every clip starts and ends in a true zero even after resampling (whose filter can leave a tiny pre-ring)."""
    x = x.copy(); r = (.5 - .5 * np.cos(np.linspace(0, np.pi, n))).astype(np.float32)
    x[:n] *= r; x[-n:] *= r[::-1]; return x


def norm(x):
    """unit loudest-20-ms RMS, so the gains below are levels (dB re a reference body), not peak-chasing."""
    w = int(.02 * SR); r = np.sqrt(np.convolve(x * x, np.ones(w) / w, 'same')).max() + 1e-12
    return (x / r).astype(np.float32)


PK = float(os.environ.get('PK', -19))


def put(x, t, pan=0.0, gain_db=0.0, kind='x', primary=True, c=2.5, pk=None):
    """place so the clip's 5 ms onset lands exactly on event time t (real seconds; the padded timeline adds PAD).
    pk: a ceiling for this clip's sample peak (dB on the same scale as gain_db, default PK): a short, sharp clip gets
    a lower static gain, so no small detail (a tick, a tinkle) ever peaks like a big hit. A level choice, not dynamics."""
    if SOLO and kind not in SOLO: return
    if c: x = norm(tame(x, c))
    gain_db = min(gain_db, (PK if pk is None else pk) - 20 * np.log10(np.abs(x).max() + 1e-12))
    x = edge_fade(x)
    edges.append(float(max(abs(x[0]), abs(x[-1])) / (np.abs(x).max() + 1e-12)))
    foley.place_sample(MX, x, t + PAD, pan, db(gain_db))
    log.append((float(t), kind, len(x) / SR, primary))



# ---------- tone (applied to every clip before it is mixed) ----------
def glass_tone(x, lpf=11000, bell=-6, hs=-3, ls=4):
    """glass keeps its sparkle: a proximity shelf, a moderate dip where the ear hears harshness (3.3 kHz), a gentle
    shelf at 9 kHz and a low-pass ~10-11 kHz (no fizz, no air hiss)."""
    return warm(x, ls=(220, ls), bell=(3300, bell), hs=(9000, hs), lpf=lpf)


def soft_tone(x, lpf=3500, ls=4):
    return warm(x, ls=(200, ls), bell=(3000, -10), hs=(6000, -8), lpf=lpf)


EV = lambda k, d: float(os.environ.get(k, d))
# per ornament: pitch (cents), level (dB), felt thump file. 0 sage = reference, 1 blush = small and bright,
# 2 butter = bigger and deeper, 3 mirror = the payoff (slow motion: lower)
ORN = {0: dict(c=0, g=0, thud=13), 1: dict(c=250, g=-2.5, thud=9), 2: dict(c=-250, g=0, thud=8), 3: dict(c=-300, g=0, thud=8)}
TICK_SRC = [2, 3, 4, 6, 7, 11]                 # crackle_glass_thin: single short ice / glass cracks
TINK_SRC = [13, 14, 3, 12]                     # tinkle: clear glass taps / glass clicks (no beating rings)
CRUMB = [3, 4, 7]                              # crumble_powder grains (glitter)
_last = {}


def cyc(name, L_):
    """next member of a palette, cycling (deterministic, never the same twice in a row)."""
    j = _last.get(name, int(rng.integers(len(L_)))) + 1; _last[name] = j
    return L_[j % len(L_)]


# ---------- 1. felt squashing under load: a soft, dark fibre-brush bed per press (not hands) ----------
q = np.array(ev['mal'])[:, 3]
dq = (np.roll(q, -1) - np.roll(q, 1)) / 2 * FPS
press = np.clip((dq - .012) / .07, 0, 1.0)
tf = np.arange(NS) / SR
penv = np.interp(tf * FPS, np.arange(NF + 1), np.append(press, press[0])).astype(np.float32)
w = int(.06 * SR); k_ = np.hanning(w); k_ /= k_.sum()
penv = np.convolve(np.concatenate([penv[-w:], penv, penv[:w]]), k_, 'same')[w:-w]
penv = np.maximum(np.roll(penv, int(.02 * SR)) - .02, 0).astype(np.float32)
creak_e = next(e for e in ev['audio'] if e['k'] == 'creak')
b0 = real_of(creak_e['s'] + creak_e['dur']); i0 = int(b0 * SR); fo = int(.12 * SR)
penv[i0:i0 + fo] *= np.linspace(1, 0, fo); penv[i0 + fo:int((ev['t_pay'] + .2) * SR)] = 0   # the silent breath
penv = np.sqrt(np.clip(penv, 0, 1))                     # level follows the squash rate, softly
if not SOLO or 'felt_tex' in SOLO:
    # soft felt fibres, not hands: alternating slices of two clean brush-on-canvas strokes (steady, no rhythm), pitched
    # down 5-7 semitones and kept dark (low-passed ~1.3 kHz), joined with 120 ms equal-power crossfades. Static level.
    BR = []
    for nb in (1, 2):
        rel = f'fabric_brush/fabric_brush_x{nb:02d}.wav'; used.add(rel)
        BR.append(foley.load_clean('fabric_brush', 'A', foley.files_clean('fabric_brush', 'A', 'all').index(rel), kind='all').astype(np.float32))
    xf = int(.12 * SR); fin = np.sin(np.linspace(0, np.pi / 2, xf)).astype(np.float32); fout = fin[::-1].copy()

    def felt_bed(m, seed):
        r = np.random.default_rng(seed); out = np.zeros(m + xf, np.float32); i, k = 0, int(r.integers(2))
        while i < m:
            src = BR[k % 2]; k += 1
            y = repitch(src[int(r.uniform(.13, .17) * SR):int(r.uniform(.40, .44) * SR)], r.uniform(-700, -500))[ON:]   # the even middle of a stroke
            y = y.copy(); y[:xf] *= fin; y[-xf:] *= fout
            n = min(len(y), len(out) - i); out[i:i + n] += y[:n]; i += len(y) - xf
        return out[:m]

    on_ = np.concatenate([[0], (penv > 0).astype(np.int8), [0]]); d_ = np.diff(on_)
    wins = list(zip(np.where(d_ == 1)[0], np.where(d_ == -1)[0]))
    if len(wins) > 1 and wins[0][0] == 0 and wins[-1][1] == NS:          # the press that wraps over the loop seam
        wins = [(wins[-1][0], wins[0][1] + NS)] + wins[1:-1]
    mal_x = np.array(ev['mal'])[:, 0]
    for n_, (a_, b_) in enumerate(wins):
        m = b_ - a_
        y = felt_bed(m + int(.2 * SR), 610 + n_)
        y = lp(warm(y, ls=(180, 5), bell=(2800, -10), hs=(3500, -10), lpf=None, hpf=70, tail_ms=0), float(os.environ.get('FTLP', 1300)), 4)
        y = y[int(.1 * SR):int(.1 * SR) + m]                               # (the filters settle in the 100 ms pre-roll)
        y = norm(y)
        tt_ = np.arange(m) / SR; fo_ = min(.12, m / SR / 4)                # every press: one steady soft fibre brush,
        pe = (np.sin(np.pi / 2 * np.clip(tt_ / fo_, 0, 1)) ** 2 * np.sin(np.pi / 2 * np.clip((m / SR - tt_) / fo_, 0, 1)) ** 2).astype(np.float32)
        y = y * pe                                                         # on only while pressing, raised-cosine edges
        f = min(NF - 1, int(a_ / SR * FPS) % NF)
        p = pan_of(mal_x[f], 1.0, 0, a_ / SR, .3)
        for ch, gch, dd in ((L, np.cos((p + 1) * np.pi / 4), 0), (R, np.sin((p + 1) * np.pi / 4), int(.0004 * SR))):
            yy = np.roll(y, dd) * gch * db(float(os.environ.get('FT', -27))) * np.sqrt(2)             # tiny ITD for width
            idx = (P + a_ + np.arange(m))
            ch[idx % N] += yy
        log.append((a_ / SR, 'felt_tex', m / SR, False))



# ---------- 2. discrete events ----------
def stack(layers, t, pan, gain_db, c):
    """one multi-stage hit: layers summed at their offsets, then the felt-damped attack (tame) on the sum, so the hit
    keeps its full body and loses only the first-ms spike. layers: (clip, dt seconds, level dB, kind, primary)."""
    n = max(int(round(dt * SR)) + len(x) for x, dt, g, k, pr in layers); y = np.zeros(n, np.float32)
    for x, dt, g, k, pr in layers:
        i = int(round(dt * SR)); y[i:i + len(x)] += norm(x) * db(g)
    y = norm(tame(y, c, .1))
    if SOLO and not any(k in SOLO for x, dt, g, k, pr in layers): return
    y = edge_fade(y)
    edges.append(float(max(abs(y[0]), abs(y[-1])) / (np.abs(y).max() + 1e-12)))
    foley.place_sample(MX, y, t + PAD, pan, db(gain_db))
    for x, dt, g, k, pr in layers: log.append((float(t + dt), k, len(x) / SR, pr))


def contact(e):
    """felt ball settling onto the frosted shell: one round felt thump + a very quiet brush of the fibres."""
    t, x = e['t'], e['x']; p = pan_of(x, 1.05, 0, t)
    y = warm(clip('soft_thud', cyc('thud', [8, 9, 13])), ls=(160, 5), bell=(3000, -6), hs=(6000, -6), lpf=2500)
    put(norm(y), t, p, EV('CT', -26), 'contact', c=2.0)
    y = warm(clip('fabric_brush', 1), ls=(200, 3), bell=(3500, -9), hs=(6000, -9), lpf=3000)
    put(norm(y), t + .004, p * .8, -24, 'contact_body', primary=False)


def tick(e):
    """hairline crazing: one crisp, tiny crackle of a real thin-ice / glass crack, very quiet, louder as it spreads."""
    o = ORN[e['j']]; x = e['x'] + rng.uniform(-.1, .1); z = rng.uniform(-.1, .1)
    y = clip('crackle_glass_thin', cyc('tick', TICK_SRC), length=rng.uniform(.025, .035), fade_ms=10)
    y = glass_tone(soft_attack(repitch(y, o['c'] + rng.uniform(-150, 150)), .5, .5), lpf=10000, bell=-7)
    g = EV('TK', -35) + 10 * e['th'] + o['g'] * .5 + rng.uniform(-2, 0)
    put(norm(y), e['t'], pan_of(x, 1.0, z, e['t']), g, 'tick', c=2.5)


def collapse(e):
    """the crack, in three stages: a crisp first fracture, the thin shell giving way (a fine, fast cascade: a real
    light-bulb pop), the felt dropping through onto the core (a round felt thump)."""
    j = e['j']; o = ORN[j]; t, x = e['t'], e['x']; p = pan_of(x, .8, 0, t)
    f = glass_tone(repitch(clip('crackle_glass_thin', 4, fade_ms=20), o['c']), lpf=11000, bell=-5)
    s = glass_tone(repitch(clip('pop_small', 12, fade_ms=40), o['c'] - 100), lpf=10000, bell=-6)
    th = warm(clip('soft_thud', o['thud']), ls=(160, 6), bell=(3000, -8), hs=(5000, -8), lpf=1800)
    stack([(f, 0, EV('BRF', -3), 'brk', True), (s, .012, EV('BRS', -1.5), 'brk_shell', False), (th, .02, EV('BRT', -2), 'brk_body', False)],
          t, p, EV('BRK', -23.5) + o['g'], EV('CB', 1.8))


def payoff(e):
    """the mirror ornament in slow motion: the same stages, larger and slowed, plus a second crackle cascade and a long
    hammer-on-bottle break underneath (richness), and the deepest felt thump."""
    t, x = e['t'], e['x']; p = pan_of(x, .8, 0, t, .3)
    f = glass_tone(repitch(clip('crackle_glass_thin', 4, fade_ms=20), -300), lpf=11000, bell=-5)
    s = glass_tone(repitch(clip('pop_small', 12, fade_ms=60), -500), lpf=10000, bell=-6)
    c2 = glass_tone(repitch(clip('crackle_glass_thin', 8, fade_ms=40), -400), lpf=10000, bell=-6)
    br = glass_tone(repitch(clip('shatter_small', 14, fade_ms=80), -500), lpf=7500, bell=-9)
    th = warm(clip('soft_thud', 8), ls=(150, 6), bell=(3000, -8), hs=(5000, -8), lpf=1600)
    th2 = warm(clip('soft_thud', 12), ls=(150, 4), bell=(3000, -8), hs=(5000, -8), lpf=1600)
    stack([(f, 0, EV('PYF', -4), 'pay', True), (s, .015, EV('PYS', 0), 'pay_shell', False), (th, .02, EV('PYT', 1), 'pay_body', False),
           (br, .035, EV('PYB', -2), 'pay_body', False), (c2, .12, EV('PYC', -2), 'pay_shell', False),
           (th2, .14, -6, 'pay_body', False)], t, p, EV('PAY', -18.5), EV('CP', 1.2))


def petal(e):
    """the lower shell opening like petals: on the first petal event one natural, irregular cascade of fine crackles
    (a real ice-cracking recording, never a grid of grains), on the last one a single tiny crackle as it settles."""
    j = e['j']; o = ORN[j]; k = e['_k']; p = pan_of(e['x'], .4, e['z'], e['t'])
    if k == 0:
        y = clip('crackle_glass_thin', [8, 10, 8, 8][j], fade_ms=40)
        y = glass_tone(repitch(y, o['c'] + [0, 100, -100, -200][j]), lpf=10500, bell=-6)
        put(norm(y), e['t'], p, EV('PT', -27) + o['g'], 'petal', c=3.0)
    else:
        y = clip('crackle_glass_thin', [2, 3, 2, 3][j], length=.035, fade_ms=12)
        y = glass_tone(soft_attack(repitch(y, o['c']), .5, .5), lpf=10000, bell=-7)
        put(norm(y), e['t'], p, EV('PT', -27) + o['g'] - 6, 'petal', c=2.5)
    if j == 3 and k == 0:          # the mirror shell opening: one quiet crystal-glass ring, the sparkle of the payoff
        y = glass_tone(repitch(clip('tinkle', 4, length=.3, fade_ms=150), -200), lpf=9000, bell=-6, hs=-5)
        put(norm(y), e['t'] + .01, p * .5, EV('RING', -31), 'ring', primary=False, c=3.0)


def tink(e):
    """a shard dropping into the brass cup: one clear, separate glass tap, each quieter than the last (the tail)."""
    j = e['j']; o = ORN[j]; k = e['_k']; p = pan_of(e['x'], .25, e['z'], e['t'])
    y = clip('tinkle', cyc('tink', TINK_SRC), length=rng.uniform(.1, .15), fade_ms=60)   # short: two rings never overlap into beats
    y = glass_tone(soft_attack(repitch(y, o['c'] + rng.uniform(-200, 200)), .5, .5), lpf=10000, bell=-7)
    g = EV('LD', -27) + o['g'] - 3 * k + 3 * float(np.clip(e['size'] / .26, .5, 1)) - 3 + rng.uniform(-1, 1)
    put(norm(y), e['t'], p, g, 'tink', c=3.0)


def cap(e):
    """the brass cap dropping into the brass cup: a small, muted metal clink."""
    y = glass_tone(clip('metal_knock_soft', 19, length=.12, fade_ms=50), lpf=8000, bell=-9, hs=-6)
    put(norm(y), e['t'], pan_of(e['x'], .25, e['z'], e['t']), EV('CAPG', -30) + ORN[e['j']]['g'], 'cap', c=2.5)


def glit(e):
    """a shard settling on the glitter mound: a muffled, soft grain."""
    y = soft_tone(repitch(clip('crumble_powder', cyc('crumb', CRUMB), length=.06, fade_ms=25), -100), lpf=5000)
    put(norm(y), e['t'], pan_of(e['x'], .25, e['z'], e['t']), EV('GL', -31) - 2 * e['_k'], 'glit', c=2.0)


def spill(e):
    """the glitter core slumping out: one contiguous slice of the clean paprika crush (only 2 semitones down: fine,
    soft grains, not mush), sustained while the core pours, then thinning out."""
    t = e['t']; d = real_of(e['s'] + e['dur']) - t; big = e['j'] == 3
    tail = .6 if big else .4; n = d + tail; r = 2 ** (200 / 1200)
    y = clip('crumble_powder', 3, start=.26 + .28 * (e['j'] % 3), length=n / r + .01, fade_ms=10)
    y = warm(repitch(y, -200), ls=(200, 4), bell=(3000, -10), hs=(6000, -6), lpf=6000)
    tt = np.arange(len(y)) / SR - ON / SR
    env = np.clip(tt / .03, 0, 1) * np.where(tt < d, 1, np.cos(np.clip((tt - d) / tail, 0, 1) * np.pi / 2) ** 1.5)
    for l_ in ev['audio']:          # the pour steps back under a felt lift, so the two never stack
        if l_['k'] == 'lift' and t < l_['t'] < t + n:
            u = tt - (l_['t'] - t); env = env * (1 - .5 * np.clip(np.minimum((u + .05) / .02, (.18 - u) / .04), 0, 1))
    put(norm(y * env.astype(np.float32)), t, pan_of(e['x'], .4, 0, t, .25), EV('SPB', -27) if big else EV('SPS', -30), 'spill', c=2.0)


def speck(e):
    y = soft_tone(clip('crumble_powder', cyc('crumb', CRUMB), length=.035, fade_ms=15), lpf=5000)
    put(norm(y), e['t'], pan_of(e['x'], .1, e['z'], e['t']), -31 + rng.uniform(-3, 0), 'speck', c=1.8)


def lift(e):
    """the felt peeling off the broken shell: a soft brush on canvas."""
    y = warm(clip('fabric_brush', 1, fade_ms=40), ls=(200, 3), bell=(3500, -9), hs=(6000, -9), lpf=2500)
    put(norm(y), e['t'], pan_of(e['x'], 1.1, 0, e['t'], .3), EV('LFT', -21), 'lift')


TIP_N = [0]


def tip(e):
    """a late shard rolling over in the crater: one soft grain as it starts, one clean glass ring as it lands on its
    side; the three tips step down in level, so the tail decays into silence."""
    t, x, z = e['t'], e['x'], e['z']; p = pan_of(x, .25, z, t); k = TIP_N[0]; TIP_N[0] += 1
    y = soft_tone(repitch(clip('crumble_powder', cyc('crumb', CRUMB), length=.05, fade_ms=20), -200))
    put(norm(y), t, p, EV('TIPG', -24) - 2 * k, 'tip', c=1.8)
    src, cents, ln = [(14, -150, .29), (4, 200, .3), (3, 300, .28)][k % 3]   # single clean glass rings, each one higher (rings without beating partials)
    y = clip('tinkle', src, length=ln, fade_ms=150)
    y = glass_tone(soft_attack(repitch(y, cents), .8, .4), lpf=10000, bell=-7)
    put(norm(y), t + .17, p, EV('TIP', -17) - 2.5 * k, 'tip2', primary=False, c=2.5, pk=EV('TIPK', -16) - 1.5 * k)


def creak(e):
    """the felt holding on the mirror: three sparse, soft strain creaks, growing, ending before the silent breath."""
    t0 = e['t']; end = real_of(e['s'] + e['dur']) - .35
    for k, u in enumerate((.15, .5, .85)):
        t = t0 + (end - t0) * u
        y = warm(clip('creak', [12, 15, 12][k], fade_ms=40), ls=(180, 3), bell=(3000, -10), hs=(5000, -10), lpf=2200, hpf=80)
        put(norm(y), t, pan_of(e['x'], .9, 0, t, .3), -32 + 4 * k, 'creak', c=2.0)


# ---------- thinning: sparse and deliberate, never a swarm ----------
def thin(evs, gap, cap=None):
    out = []; last = -9
    for e in sorted(evs, key=lambda e: e['t']):
        if e['t'] - last >= gap: out.append(e); last = e['t']
    return out if cap is None else out[:cap]


def thin_prog(evs, g0=.17, g1=.045):
    """anticipation: the kept crazing ticks get closer as the craze spreads (gap g0 -> g1 with crack progress th),
    irregular because they stay on the real crack events (never a grid, never a grain stream)."""
    out = []; last = None
    for e in sorted(evs, key=lambda e: (e['th'], e['t'])):
        if last is None or (e['t'] - last) % DUR >= g0 + (g1 - g0) * e['th'] ** 1.3: out.append(e); last = e['t']
    return out


A_ = ev['audio']
plan = []
for j in range(4):
    plan += [('tick', e) for e in thin_prog([e for e in A_ if e['k'] == 'tick' and e['j'] == j])]
    lj = [e for e in A_ if e['k'] == 'land' and e['j'] == j]
    plan += [('cap', e) for e in lj if e['cap']]
    pet = sorted([e for e in lj if not e['cap'] and e['surf'] == 'glass'], key=lambda e: e['t'])
    plan += [('petal', dict(e, _k=k)) for k, e in enumerate([pet[0], pet[-1]])]
    for role, sel, gap, cap_ in (('glit', lambda e: e['surf'] == 'glitter', .1, 2),
                                 ('tink', lambda e: e['surf'] not in ('glass', 'glitter'), .07, 5 if j == 3 else 4)):
        for k, e in enumerate(thin([e for e in lj if not e['cap'] and sel(e)], gap, cap_)):
            plan.append((role, dict(e, _k=k)))
    plan += [('speck', e) for e in thin([e for e in A_ if e['k'] == 'speck' and e['j'] == j], .25, 2)]
plan += [(e['k'], e) for e in A_ if e['k'] not in ('tick', 'land', 'speck')]
FN = dict(contact=contact, tick=tick, petal=petal, tink=tink, cap=cap, glit=glit, spill=spill, speck=speck, lift=lift,
          tip=tip, creak=creak)
for role, e in sorted(plan, key=lambda r: r[1]['t']):
    if role == 'break': payoff(e) if e['mirror'] else collapse(e)
    else: FN[role](e)

# ---------- 3. fold the padded timeline into an exact loop, level, write ----------
def fold(x):
    y = x[P:P + NS].copy(); tail = x[P + NS:]; head = x[:P]
    y[:len(tail)] += tail[:NS]; y[NS - len(head):] += head
    return y


x = np.stack([fold(L), fold(R)])
x = x * db(float(os.environ.get('RAWG', -18)))           # plain fixed gain only; master_v3.sh sets the loudness
MD = 95; f3 = int(.003 * SR); dip = np.ones(NS, np.float32)    # alimiter look-ahead in master_v3.sh = 95 samples (measured)
dip[NS - f3:] = np.cos(np.linspace(0, np.pi / 2, f3)) ** 2; dip[:MD] = 0; dip[MD:MD + f3] = np.sin(np.linspace(0, np.pi / 2, f3)) ** 2
x = np.roll(x * dip, -MD, axis=1)
B_ = os.path.join(HERE, 'build'); os.makedirs(B_, exist_ok=True)
if SOLO:
    wavfile.write(os.path.join(B_, 'solo.wav'), SR, x.T.astype(np.float32)); sys.exit(0)
for nm in ('raw.wav', f'raw_{VARIANT}.wav'):
    wavfile.write(os.path.join(B_, nm), SR, x.T.astype(np.float32))
motion = []
on_ = np.concatenate([[0], (penv > 0).astype(np.int8), [0]]); d_ = np.diff(on_)
for a_, b_ in zip(np.where(d_ == 1)[0], np.where(d_ == -1)[0]): motion.append((a_ / SR, b_ / SR))
for nm in ('foley_log.json', f'foley_log_{VARIANT}.json'):
    json.dump(dict(variant=VARIANT, log=log, motion=motion, used=sorted(used), clip_edge_max=max(edges)), open(os.path.join(B_, nm), 'w'))
print(f'variant {VARIANT}: wrote build/raw.wav + raw_{VARIANT}.wav ({NS / SR:.3f}s), {len(log)} placed sounds, {len(used)} clean files')
