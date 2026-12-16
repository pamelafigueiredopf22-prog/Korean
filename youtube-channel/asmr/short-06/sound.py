"""Close-mic ASMR soundtrack for short-06 (frosted glass ornaments under a felt-ball mallet), sound rules v3.

v3 (owner feedback Dec 16: "too loud, dirty, not a clean and satisfying sound"; approved direction: warm, soft, the
2-6 kHz band tamed, highs quiet). The v2 score is kept unchanged as sound_v2.py, the synthesized one as sound_synth.py.

- Only the cleaned library (foley.load_clean / files_clean, grade A; nothing from the old foley.load()). Every placed
  clip starts and ends in true digital zero, so every gap between sounds is digital silence, without any gate.
- Clean, few and deliberate: each contact is ONE primary sample + at most one quieter body layer. No grain swarms:
  the 155 crazing ticks, 166 shard landings and 314 glitter specks of events.json are thinned to a sparse, well
  spaced subset (37 / 24 / 9; each kept one is sample-locked to its own event time). The glitter spill is one
  contiguous slice of a clean texture recording; the felt squashing is a smooth bed of two clean brush strokes.
  The payoff alone gets a primary + three body layers (see payoff()).
- Tone at the source: every clip gets its own warm close-mic EQ before it is mixed (proximity low shelf +3..+6 dB at
  160-220 Hz, a wide -6..-15 dB bell at 3-3.6 kHz, a high shelf cut at 4-8 kHz, a gentle low-pass), and the glass is
  pitched down (the felt-damped, slow-motion shell reads warmer and fuller), so detail comes from soft, quiet highs.
- Material: felt = round dull thumps (soft_thud) + a soft fibre brush while it squashes (brush-on-canvas strokes, dark),
  felt lifting off = a soft brush on canvas, thin frosted glass = short dark ice/glass crackle slices and spoon-on-cup
  glass clicks, the collapses = a dark bottle break (pitched down) over a warm granular dirt crunch, glitter =
  puffed-rice / paprika / coffee-grinder crumble, brass = a muted metal tube on carpet.
- Payoff (mirror ornament, 0.35x slow motion): a long hammer-on-bottle break at 0.63x speed over the fullest dirt
  crunch (three single dirt-crunch steps across ~0.6 s), then the glitter spill (paprika crush, pitched down a fifth)
  and a few soft petal clicks. It is the loudest moment (+3.7 dB 100 ms RMS, +2.8 LU momentary over anything else):
  the felt presses, collapses, lifts, landings and spills sit lower around it.
- Dynamics without a compressor: no saturation, no soft clipping, no bus compressor, no limiter here. Only one clip-
  level gain envelope: tame() rounds the first-ms spikes of a single clip (a smooth gain dip, never waveshaping). The
  felt texture is a static level. master_v3.sh does the loudness (-18 LUFS) and its limiter is only a safety net
  (<= 2 dB gain reduction anywhere, only on the payoff).
- master_v3.sh's alimiter delays by 95 samples (2 ms look-ahead, measured): raw.wav is advanced by that much (circularly) so
  every onset stays sample-locked after mastering; the loop seam gets a smooth 3 ms dip around those 95 zeros.
- The clip loops: rendered on a padded timeline, head and tail folded back (circular).
- Deterministic: one seeded rng; SOLO=kind,kind renders build/solo.wav with only those kinds (sync checks)."""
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


def put(x, t, pan=0.0, gain_db=0.0, kind='x', primary=True, c=2.5):
    """place so the clip's 5 ms onset lands exactly on event time t (real seconds; the padded timeline adds PAD)."""
    if SOLO and kind not in SOLO: return
    if c: x = norm(tame(x, c))
    x = edge_fade(x)
    edges.append(float(max(abs(x[0]), abs(x[-1])) / (np.abs(x).max() + 1e-12)))
    foley.place_sample(MX, x, t + PAD, pan, db(gain_db))
    log.append((float(t), kind, len(x) / SR, primary))


# ---------- sample palettes (grade A file numbers, picked by material, spectrum and envelope) ----------
THUD = [8, 9, 13]                 # felt: round, dull thumps (95 / 84 / 83 % below 500 Hz)
GLASS_TICK = [4, 8, 10, 11]       # frosted crazing: the darker ice/glass crackles (centroid 3.5-5.7 kHz)
GLASS_CLICK = [11, 17, 19]        # spoon-on-cup glass clicks: short, round, ~3.2-4.2 kHz centroid
BREAK = [1, 16, 3]                # dark, mid-heavy bottle breaks, lowest crest after pitch-down, one per collapse
DIRT = [3.345, 5.285, 4.305]      # the most sustained warm granular crunch bursts in the dirt-step recording
CRUMB = [3, 4, 7]                 # paprika / coffee-grinder crumble grains (glitter)
_last = {}


def cyc(name, L_):
    """next member of a palette, cycling (deterministic, never the same twice in a row)."""
    j = _last.get(name, int(rng.integers(len(L_)))) + 1; _last[name] = j
    return L_[j % len(L_)]


def sparkle_tone(x):
    """for the quiet glass details (crazing, petal clicks, shard tips): a deep cut where the ear hears harshness
    (2-6 kHz), a little air left on top, so they read as soft, delicate sparkle, not as clicks."""
    return warm(x, ls=(220, 6), bell=(3600, -15), hs=(8000, -4), lpf=9000)


def glass_tone(x, lpf=5200, bell=-10):
    return warm(x, ls=(220, 6), bell=(3400, bell), hs=(6500, -8), lpf=lpf)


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
def contact(e):
    """felt ball settling onto the frosted shell: one round felt thump + a very quiet brush of the fibres."""
    t, x = e['t'], e['x']; p = pan_of(x, 1.05, 0, t)
    y = warm(clip('soft_thud', cyc('thud', THUD)), ls=(160, 5), bell=(3000, -6), hs=(6000, -6), lpf=2500)
    put(norm(y), t, p, float(os.environ.get('CT', -21.5)), 'contact', c=2.0)
    y = warm(clip('fabric_brush', 1), ls=(200, 3), bell=(3500, -9), hs=(6000, -9), lpf=3000)
    put(norm(y), t + .004, p * .8, -24, 'contact_body', primary=False)


def tick(e):
    """hairline crazing: one short, dark crackle slice, pitched down, very quiet."""
    a = e['a']; x = e['x'] + rng.uniform(-.1, .1); z = rng.uniform(-.1, .1)
    y = clip('crackle_glass_thin', cyc('tick', GLASS_TICK), length=min(rng.uniform(.03, .05), .033), fade_ms=12)   # one crackle, no trailing second impulse
    y = sparkle_tone(soft_attack(repitch(y, rng.uniform(-500, -250)), 1.0, .4))
    put(norm(y), e['t'], pan_of(x, 1.0, z, e['t']), float(os.environ.get('TK', -31)) + 6 * a + rng.uniform(-2, 0), 'tick', c=2.0)


def stack(layers, t, pan, gain_db, c):
    """one hit = its primary + one body layer, summed, then the felt-damped attack (tame) on the sum, so the hit keeps
    its full body and loses only the first-ms spike. layers: (clip, dt seconds, level dB, kind, primary)."""
    n = max(int(round(dt * SR)) + len(x) for x, dt, g, k, pr in layers); y = np.zeros(n, np.float32)
    for x, dt, g, k, pr in layers:
        i = int(round(dt * SR)); y[i:i + len(x)] += norm(x) * db(g)
    y = norm(tame(y, c, .1))
    if SOLO and not any(k in SOLO for x, dt, g, k, pr in layers): return
    y = edge_fade(y)
    edges.append(float(max(abs(y[0]), abs(y[-1])) / (np.abs(y).max() + 1e-12)))
    foley.place_sample(MX, y, t + PAD, pan, db(gain_db))
    for x, dt, g, k, pr in layers: log.append((float(t + dt), k, len(x) / SR, pr))


def collapse(e):
    """a frosted ornament caving in under felt: a dark bottle break pitched down + a warm granular crunch body."""
    t, x = e['t'], e['x']; p = pan_of(x, .8, 0, t)
    y = clip('shatter_small', BREAK[e['j'] % 3], fade_ms=40)
    y = glass_tone(soft_attack(repitch(y, -300 - 80 * e['j']), 4, .15), lpf=5200, bell=-11)
    b = warm(clip('crumble_powder', 1, start=DIRT[e['j'] % len(DIRT)], length=.32, fade_ms=60), ls=(180, 3),
             bell=(3200, -8), hs=(6000, -8), lpf=3500)
    stack([(y, 0, 0, 'brk', True), (b, .003, float(os.environ.get('BRKB', -4)), 'brk_body', False)], t, p,
          float(os.environ.get('BRK', -21)), float(os.environ.get('CB', 1.8)))


def payoff(e):
    """the mirror ornament: the richest crunch. A long hammer-on-bottle break at 0.62x (slow motion), over the
    fullest dirt crunch: three single clean steps of the dirt-crunch recording across ~0.6 s (dense, warm, not a spike)."""
    t, x = e['t'], e['x']; p = pan_of(x, .8, 0, t, .3)
    y = clip('shatter_small', 14, fade_ms=80)
    y = glass_tone(soft_attack(repitch(y, -800), 4, .15), lpf=5500, bell=-11)
    b = warm(clip('crumble_powder', 1, start=1.835, length=.45, fade_ms=90), ls=(170, 3), bell=(3200, -8),
             hs=(6000, -8), lpf=3500)
    layers = [(y, 0, 0, 'pay', True), (repitch(b, -200), .004, float(os.environ.get('PAYB', -3)), 'pay_body', False)]
    # two more single dirt-crunch steps 0.2 / 0.35 s in (a dense, warm crunch that keeps its weight for ~0.6 s instead of
    # one spike): (source onset s, offset s, cents, level dB)
    for s0, dt, cents, g in ((3.3462, .2, -300, -1), (0.45, .35, -400, -2)):
        b2 = warm(clip('crumble_powder', 1, start=s0, length=.45, fade_ms=90), ls=(170, 3), bell=(3200, -8), hs=(6000, -8), lpf=3500)
        layers.append((repitch(b2, cents), dt, g, 'pay_body', False))
    stack(layers, t, p, float(os.environ.get('PAY', -15.2)), float(os.environ.get('CP', 1.8)))


def spill(e):
    """the glitter core slumping out: one contiguous slice of the clean paprika crush (pitched down a fifth:
    heavier, warmer, softer grains), sustained while the core pours, then thinning out."""
    t = e['t']; d = real_of(e['s'] + e['dur']) - t; big = e['j'] == 3
    tail = float(os.environ.get('SPT', .7)) if big else .45; n = d + tail; r = 2 ** (700 / 1200)    # critic fix: shorter thinning tail (was 1.3 / .6 s: isolated pops)
    y = clip('crumble_powder', 3, start=.26 + .28 * (e['j'] % 3), length=n / r + .01, fade_ms=10)   # critic fix: paprika crush (was puffed rice tex_05: 25 pops/s over 8x)
    y = warm(repitch(y, -700), ls=(200, 4), bell=(3000, -13), hs=(5000, -9), lpf=2600)
    tt = np.arange(len(y)) / SR - ON / SR
    env = np.clip(tt / .03, 0, 1) * np.where(tt < d, 1, np.cos(np.clip((tt - d) / tail, 0, 1) * np.pi / 2) ** 1.5)
    for l_ in ev['audio']:          # critic fix: the pour steps back 6 dB under a felt lift, so the two never stack
        if l_['k'] == 'lift' and t < l_['t'] < t + n:
            u = tt - (l_['t'] - t); env = env * (1 - .5 * np.clip(np.minimum((u + .05) / .02, (.18 - u) / .04), 0, 1))
    put(norm(y * env.astype(np.float32)), t, pan_of(e['x'], .4, 0, t, .25),
        float(os.environ.get('SPB', -23)) if big else float(os.environ.get('SPS', -26)), 'spill', c=2.0)


def land(e):
    """a sparse, well-spaced subset of the shard landings (see thinning below)."""
    s, surf = e['size'], e['surf']; t, x, z = e['t'], e['x'], e['z']; p = pan_of(x, .25, z, t)
    g = float(os.environ.get('LD', -33)) + 6 * float(np.clip(s / .26, .4, 1.0)) + rng.uniform(-2, 1)
    if e['cap']:     # brass cap: a muted metal tube on carpet, the start only
        y = warm(clip('metal_knock_soft', 14, length=.16, fade_ms=50), ls=(200, 4), bell=(3200, -9), hs=(6000, -8), lpf=3000)
        put(norm(y), t, p, float(os.environ.get('CAPG', -25)), 'cap', c=1.8); return
    if surf == 'glass':      # petals settling in the cup: a soft spoon-on-glass click
        y = clip('tinkle', cyc('click', GLASS_CLICK), length=rng.uniform(.05, .08), fade_ms=30)
        y = sparkle_tone(soft_attack(repitch(y, rng.uniform(-400, -150)), 1.0, .4))
    elif surf == 'glitter':  # onto the glitter mound: a muffled crumble grain
        y = clip('crumble_powder', cyc('crumb', CRUMB), length=.06, fade_ms=25)
        y = warm(repitch(y, -300), ls=(200, 5), bell=(3000, -10), hs=(6000, -9), lpf=3500); g -= 3
    else:                    # brass cup: the dull metal tube, very short
        y = warm(clip('metal_knock_soft', 14, length=.08, fade_ms=30), ls=(200, 4), bell=(3200, -9), hs=(6000, -8), lpf=3000)
    put(norm(y), t, p, g, 'land', c=1.8)


def speck(e):
    y = clip('crumble_powder', cyc('crumb', CRUMB), length=.035, fade_ms=15)
    y = warm(repitch(y, -200), ls=(200, 3), bell=(3200, -10), hs=(6000, -9), lpf=3800)
    put(norm(y), e['t'], pan_of(e['x'], .1, e['z'], e['t']), -27 + rng.uniform(-3, 0), 'speck', c=1.8)


def lift(e):
    """the felt peeling off the broken shell: a soft brush on canvas."""
    y = warm(clip('fabric_brush', 1, fade_ms=40), ls=(200, 3), bell=(3500, -9), hs=(6000, -9), lpf=2500)
    put(norm(y), e['t'], pan_of(e['x'], 1.1, 0, e['t'], .3), float(os.environ.get('LFT', -20)), 'lift')


def tip(e):
    """a late shard rolling over in the crater: one grain as it starts, one soft glass click as it lands on its side."""
    t, x, z = e['t'], e['x'], e['z']; p = pan_of(x, .25, z, t)
    y = warm(repitch(clip('crumble_powder', cyc('crumb', CRUMB), length=.05, fade_ms=20), -300), ls=(200, 4), bell=(3000, -10), hs=(6000, -9), lpf=3500)
    put(norm(y), t, p, -26, 'tip', c=1.8)
    y = clip('tinkle', 15, length=.09, fade_ms=40)
    y = sparkle_tone(soft_attack(repitch(y, -250), 1.0, .4))
    put(norm(y), t + .17, p, -25, 'tip2', primary=False, c=1.8)


def creak(e):
    """the felt holding on the mirror: three sparse, soft strain creaks, growing, ending before the silent breath."""
    t0 = e['t']; end = real_of(e['s'] + e['dur']) - .35
    for k, u in enumerate((.15, .5, .85)):
        t = t0 + (end - t0) * u
        y = warm(clip('creak', [12, 15, 12][k], fade_ms=40), ls=(180, 3), bell=(3000, -10), hs=(5000, -10), lpf=2200, hpf=80)
        put(norm(y), t, pan_of(e['x'], .9, 0, t, .3), -31 + 4 * k, 'creak', c=2.0)


# ---------- thinning: sparse and deliberate, never a swarm ----------
def thin(evs, gap, cap=None):
    out = []; last = -9
    for e in sorted(evs, key=lambda e: e['t']):
        if e['t'] - last >= gap: out.append(e); last = e['t']
    return out if cap is None else out[:cap]


A = ev['audio']
keep = []
keep += thin([e for e in A if e['k'] == 'tick'], .14)
for j in range(4):
    lj = [e for e in A if e['k'] == 'land' and e['j'] == j]
    keep += [e for e in lj if e['cap']]
    keep += thin([e for e in lj if not e['cap'] and e['surf'] == 'glass'], .09, 4)
    keep += thin([e for e in lj if not e['cap'] and e['surf'] == 'glitter'], .12, 3)
    keep += thin([e for e in lj if not e['cap'] and e['surf'] not in ('glass', 'glitter')], .12, 3)
    keep += thin([e for e in A if e['k'] == 'speck' and e['j'] == j], .22, 3)
keep += [e for e in A if e['k'] not in ('tick', 'land', 'speck')]
for e in sorted(keep, key=lambda e: e['t']):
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
os.makedirs(os.path.join(HERE, 'build'), exist_ok=True)
wavfile.write(os.path.join(HERE, 'build', 'solo.wav' if SOLO else 'raw.wav'), SR, x.T.astype(np.float32))
if SOLO: sys.exit(0)
motion = []
on_ = np.concatenate([[0], (penv > 0).astype(np.int8), [0]]); d_ = np.diff(on_)
for a_, b_ in zip(np.where(d_ == 1)[0], np.where(d_ == -1)[0]): motion.append((a_ / SR, b_ / SR))
json.dump(dict(log=log, motion=motion, used=sorted(used), clip_edge_max=max(edges)), open(os.path.join(HERE, 'build', 'foley_log.json'), 'w'))
print(f'wrote build/raw.wav ({NS / SR:.3f}s), {len(log)} placed sounds, {len(used)} clean files')
