"""Close-mic ASMR soundtrack for short-07 (pastel chalk sticks crushed by a slow satin-steel stamp), sound rules v3.

v3 (owner feedback Dec 16: "too loud, dirty, not a clean and satisfying sound"; approved direction: warm, soft, the
2-6 kHz band tamed, highs quiet). The v2 score is kept unchanged as sound_v2.py, the synthesized one as sound_synth.py.

- Only the cleaned library (foley.load_clean / files_clean, grade A; nothing from the old foley.load()). Every placed
  clip starts and ends in true digital zero, so every gap between sounds is digital silence without any gate.
- Clean, few and deliberate: each contact is ONE primary sample + at most one quieter body layer. No grain swarms:
  the crazing is 3 dark ticks per crack span, the 244 crumbs are thinned to a sparse, well spaced subset (each kept
  one sample-locked to its own event time), the grind moves and the payoff are single contiguous slices of one clean
  texture recording (a warm dirt crunch) each.
- Tone at the source: every clip gets its own close-mic EQ before it is mixed (90 Hz high-pass so no sub rumble eats
  headroom, proximity low shelf +4..+6 dB at 180-220 Hz, a wide -7..-12 dB bell at 3.2-3.5 kHz, a high shelf cut at
  7 kHz, a gentle low-pass), and the brittle snaps are pitched down 1.5-7 semitones: a thicker stick, a rounder, drier
  snap. Detail = soft, quiet highs (6-12 kHz ~0.4 % of the energy, as in the owner's reference).
- Material (no real chalk category): chalk snap = the real chalk-writing scrape (snap_brittle_17) and the driest chop /
  lettuce / branch snaps, pitched down; powdery crumble = the granular decay of a footstep on dry soil
  (crumble_powder_tex_01), one burst per snap / grind move, held by a slow gain ride (sustain()) for as long as the
  action lasts; crumbs = pitched-down coffee-grinder / paprika grains; chalk on slate = a warm wood knock with a single
  smooth decay; press creak = a soft, low door creak, LP 1.6 kHz; steel = the muted metal tube on carpet; bites = a
  pitched-down chalk crack over that tube or a round soft thump; tray glide = a hand-rub texture, LP 1.3 kHz; the
  powder "fff" = the same rub, darker.
- Payoff (11.17, 0.35x slow motion): the biggest, fullest crunch: a nutshell crush pitched down 7 semitones, then 25 ms
  later the fullest dirt-crunch burst pitched down 3 semitones and held for 0.38 s while the stamp drives (heel thump
  = the weight, its crumble = the powder compacting), a soft powder "fff" for the squeeze-out fans, a light crumb rain.
- Dynamics without a compressor: no saturation, no soft clipping, no bus compressor, no limiter here. tame() is a
  smooth gain dip on a single contact's first-ms spike, sustain() a slow gain ride on one texture slice (both gain
  envelopes, never waveshaping). master_v3.sh does the loudness (-16 LUFS); its limiter is a safety net.
- master_v3.sh's alimiter delays by 96 samples (2 ms look-ahead): raw.wav is advanced by that much (circularly) so
  every onset stays sample-locked after mastering; the loop seam gets a smooth 3 ms dip around those 96 samples.
- The clip loops: rendered on a padded timeline, head and tail folded back (circular), so the crazing leading into
  the first snaps (rendered past the end) lands on the head.
- Deterministic: one seeded rng. SOLO=kind,kind renders build/solo.wav with only those kinds, SOLO_T=t only the
  event at time t (sync checks). Level knobs E('NAME', default) can be overridden from the environment for tuning.
"""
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
rng = np.random.default_rng(7073)
ev = json.load(open(os.path.join(HERE, 'events.json')))
FPS, DUR, NF = ev['fps'], ev['duration'], ev['frames']
NS = NF * SR // FPS                      # exact samples of the loop (20.05 s)
PAD = 3.0
P = int(PAD * SR)
N = NS + 2 * P
cam = np.array(ev['cam'])
db = lambda x: 10 ** (x / 20)
E = lambda k, d: float(os.environ.get(k, d))   # level knobs (dB), overridable for tuning


class Mix:
    def __init__(self, n): self.L = np.zeros(n, np.float32); self.R = np.zeros(n, np.float32)


MX = Mix(N); L, R = MX.L, MX.R
SOLO = [k for k in os.environ.get('SOLO', '').split(',') if k]
SOLO_T = [float(v) for v in os.environ.get('SOLO_T', '').split(',') if v]   # sync check: only the event(s) at these times
used = set()
log = []                                  # (t, kind, dur, primary) of every placed sound
lev = []                                  # (t, kind, peak dB, 50 ms RMS dB) per placed clip, pre-RAWG
edges = [0.0]                             # worst |first| / |last| sample of a placed clip re its peak (click guard)


def pan_of(x, y, z, t, w=None):
    """screen position -> gentle binaural pan (never more than +-w: no hard-panned clicks)."""
    c = cam[int(round(t * FPS)) % NF]
    pos, tgt, fov = c[0:3], c[3:6], c[6]
    fw = tgt - pos; fw /= np.linalg.norm(fw); rt = np.cross(fw, [0, 1, 0]); rt /= np.linalg.norm(rt)
    rel = np.array([x, y, z]) - pos; depth = max(.3, rel @ fw)
    hf = np.tan(np.radians(fov) / 2) * 9 / 16
    w = E('PW', .55) if w is None else w
    return float(np.clip((rel @ rt) / depth / hf * E('PM', .85), -w, w))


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


def warm(x, ls=(200, 5), bell=(3500, -9), hs=(6500, -7), lpf=None, hpf=90, tail_ms=25):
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


def clip(cat, i, length=None, fade_ms=8):
    """a grade-A clean one-shot by its file number (as in its file name), optionally cut to `length` seconds."""
    L_ = foley.files_clean(cat, 'A', 'oneshot')
    rel = next(p for p in L_ if p.endswith(f'/{cat}_{i:02d}.wav'))
    used.add(rel)
    x = foley.load_clean(cat, 'A', L_.index(rel), kind='oneshot').astype(np.float32)
    if length is not None:
        x = x[:int(length * SR)].copy()
    return fade_tail(x, fade_ms)


_tex = {}


def tex(cat, i):
    L_ = foley.files_clean(cat, 'A', 'texture')
    rel = next(p for p in L_ if p.endswith(f'_tex_{i:02d}.wav'))
    if rel not in _tex:
        _tex[rel] = foley.load_clean(cat, 'A', L_.index(rel), kind='texture').astype(np.float32)
    used.add(rel)
    return _tex[rel]


def tex_burst(cat, i, at, length, pre_ms=5.0, fade_in_ms=3.0, fade_ms=40):
    """a slice of a texture recording whose attack (the 1 ms-envelope peak within 15 ms of `at` seconds) is put at
    exactly 5 ms, so the slice can be sample-locked like a one-shot. The slice starts with a short fade-in."""
    x = tex(cat, i); a = int(at * SR)
    w = x[a:a + int(.015 * SR)]; pk = a + int(np.argmax(maximum_filter1d(np.abs(w), int(.001 * SR))))
    s0 = pk - ON; y = x[s0:s0 + int(length * SR)].copy()
    fi = int(fade_in_ms * SR / 1000); y[:fi] *= (np.sin(np.linspace(0, np.pi / 2, fi)) ** 2).astype(np.float32)
    return fade_tail(y, fade_ms)


def sustain(y, hold, tail, start=.03, gmax_db=None, win=.06):
    """a slow gain ride on ONE texture slice (never waveshaping): after `start` s, its decaying crumble is held at the
    level it has at `start` for `hold` s (the ride is capped at +gmax_db and smoothed over `win`), then a cosine fade
    over `tail` s to true zero. Makes a crumble last as long as the action instead of a spike and a fast decay."""
    gmax_db = E('SUSG', 9.0) if gmax_db is None else gmax_db
    n = len(y); w = int(win * SR); h = np.hanning(w); h /= h.sum()
    env = np.sqrt(np.convolve(y * y, h, 'same')) + 1e-9
    i0 = ON + int(start * SR); ref = env[i0]
    tt = (np.arange(n) - ON) / SR
    shape = np.where(tt < start + hold, 1.0, np.cos(np.clip((tt - start - hold) / tail, 0, 1) * np.pi / 2) ** 2)
    g = np.minimum(ref * shape / env, db(gmax_db))
    g[:i0] = 1.0
    g = np.convolve(np.concatenate([np.ones(w), g, g[-1:].repeat(w)]), h, 'same')[w:-w]
    g[:i0] = 1.0; m = int(.01 * SR); g[i0:i0 + m] = 1 + (g[i0:i0 + m] - 1) * np.linspace(0, 1, m)
    return (y * g * (tt < start + hold + tail)).astype(np.float32)


def tame(x, c=3.0, win=.02):
    """a smooth gain dip (1 ms look-ahead, ~10 ms release) wherever a peak stands more than c x the clip's own loudest
    `win` RMS. A gain envelope on one clip, not waveshaping: no saturation, no clipping."""
    w = int(win * SR); r = np.sqrt(np.convolve(x * x, np.ones(w) / w, 'same')).max() + 1e-12
    pk = maximum_filter1d(np.abs(x), int(.002 * SR)); g = np.minimum(1, c * r / np.maximum(pk, 1e-12))
    g = minimum_filter1d(g, int(.012 * SR), origin=-int(.005 * SR))
    h = np.hanning(int(.004 * SR)); h /= h.sum()
    return (x * np.convolve(g, h, 'same')).astype(np.float32)


def edge_fade(x, n=48):
    """1 ms raised-cosine at the very first and last samples, so every clip starts and ends in a true zero."""
    x = x.copy(); r = (.5 - .5 * np.cos(np.linspace(0, np.pi, n))).astype(np.float32)
    x[:n] *= r; x[-n:] *= r[::-1]; return x


def norm(x):
    """unit loudest-20-ms RMS, so the gains below are levels (dB re a reference body), not peak-chasing."""
    w = int(.02 * SR); r = np.sqrt(np.convolve(x * x, np.ones(w) / w, 'same')).max() + 1e-12
    return (x / r).astype(np.float32)


def place(y, t, pan, gain_db, kinds):
    y = edge_fade(y)
    edges.append(float(max(abs(y[0]), abs(y[-1])) / (np.abs(y).max() + 1e-12)))
    foley.place_sample(MX, y, t + PAD, float(np.clip(pan, -.6, .6)), db(gain_db), itd_ms=E('ITD', .6))
    w = int(.05 * SR); r = np.sqrt(np.convolve(y * y, np.ones(w) / w, 'same')).max()
    lev.append((round(float(t), 4), kinds, round(float(20 * np.log10(np.abs(y).max() + 1e-12) + gain_db), 1),
                round(float(20 * np.log10(r + 1e-12) + gain_db), 1)))


def put(x, t, pan=0.0, gain_db=0.0, kind='x', primary=True, c=2.5):
    """place so the clip's 5 ms onset lands exactly on event time t (real seconds; the padded timeline adds PAD)."""
    if SOLO and kind not in SOLO: return
    if SOLO_T and all(abs(t - v) > 2e-4 for v in SOLO_T): return
    if c: x = norm(tame(x, c))
    place(x, t, pan, gain_db, kind)
    log.append((float(t), kind, len(x) / SR, primary))


def stack(layers, t, pan, gain_db, c=2.5):
    """one contact = its primary + one body layer, summed, then tame() on the sum. layers: (clip, dt s, level dB,
    kind, primary). The primary's 5 ms onset lands on t."""
    n = max(int(round(dt * SR)) + len(x) for x, dt, g, k, pr in layers); y = np.zeros(n, np.float32)
    for x, dt, g, k, pr in layers:
        if SOLO and k not in SOLO: continue
        i = int(round(dt * SR)); y[i:i + len(x)] += norm(x) * db(g)
    for x, dt, g, k, pr in layers: log.append((float(t + dt), k, len(x) / SR, pr))
    if SOLO_T and all(abs(t - v) > 2e-4 for v in SOLO_T): return
    if not np.any(y): return
    for _ in range(int(E('TIT', 3))): y = tame(y, c, .05)
    place(norm(y), t, pan, gain_db, layers[0][3])


_last = {}


def cyc(name, L_):
    """next member of a palette, cycling (deterministic, never the same twice in a row)."""
    j = _last.get(name, int(rng.integers(len(L_)))) + 1; _last[name] = j
    return L_[j % len(L_)]


# ---------- palettes (grade A file numbers, picked by material, spectrum and envelope; see notes.md) ----------
SNAP = [17, 19, 3, 15, 12, 17, 19, 3]   # chalk-writing scrape, chop snap, lettuce snap, small branch, snap: dry, mid
THUD = [9, 13, 7, 12]                   # round soft thumps (84-98 % below 500 Hz): the stick's body
TICK = [(11, .03), (9, .025), (16, .03), (17, .025)]   # crazing: dark, mid-heavy bone / chalk crack heads (crunch_crisp / snap_brittle)
KNOCK = [15, 20, 3, 1, 18]               # chalk on slate: warm wood knocks with a single, smooth decay (no re-hits)
GRAIN = [7, 3, 2]                       # coffee-grinder / paprika grains, pitched down (crumbs)
# dirt-crunch bursts in crumble_powder_tex_01 (attack times, s): heel thump + a dry granular crumble decay
DIRT = [0.41, 0.935, 1.425, 2.39, 2.895, 3.835, 4.81, 5.29, 5.785, 4.305]
DIRT_PAY = 1.835                        # the longest, fullest one (three crunch attacks within 120 ms, 300 ms)


def snap_tone(x, lpf=None):
    return warm(x, ls=(220, 6), bell=(3400, E('SNBELL', -9)), hs=(7000, -5), lpf=lpf or E('SNLP', 11000))


def dirt_tone(x, lpf=None):
    return warm(x, ls=(200, 4), bell=(3200, E('DBELL', -7)), hs=(7000, E('DHS', -4)), lpf=lpf or E('DLP', 10000), hpf=85)


sfx = sorted(ev['sfx'], key=lambda e: e['t'])


# ---------- 1. crazing: three dark ticks per crack span, rising toward the snap ----------
def crazing(e):
    t0, d = e['t'], e['dur']
    for k, u in enumerate((.45, .72, .9)):
        t = t0 + d * u + rng.uniform(-.04, .04)
        src, ln = TICK[(e['i'] + k) % len(TICK)]
        cat = 'snap_brittle' if src == 17 else 'crunch_crisp'
        y = clip(cat, src, length=ln, fade_ms=15)
        y = warm(soft_attack(repitch(y, rng.uniform(-500, -300)), 1.0, .4), ls=(220, 6), bell=(3500, -12),
                 hs=(7000, -4), lpf=10000)
        put(norm(y), t, pan_of(e['x'], e['y'], e['z'], t % DUR), E('TK', -35) + 5 * u + rng.uniform(-1.5, 0), 'tick', False, 2.0)


# ---------- 2. snaps: one chalk snap (pitched down) + one soft round body thump ----------
def snap(e):
    t = e['t']; p = pan_of(e['x'], e['y'], e['z'], t); big = e['n'] >= 2; j = e['i']
    s = SNAP[j]
    y = snap_tone(soft_attack(repitch(clip('snap_brittle', s, fade_ms=20), E('SNP', -150) - 100 * big), 1.2, .45))
    b = repitch(tex_burst('crumble_powder', 1, DIRT[j], .30, fade_ms=40), -200 - 100 * big)
    b = dirt_tone(sustain(b, E('SNH', .16) + .06 * big, .14))
    stack([(y, 0, 0, 'snap', True), (b, .003, E('SNB', -3), 'snap_crumble', False)], t, p,
          E('SN', -18.5) + (1.0 if big else 0), E('CSN', 1.5))


# the press: a soft, low creak in the last ~0.2 s of load before the four big (3-part) snaps
def press_creak(e):
    t = e['t'] - .2
    y = warm(clip('creak', [15, 12, 13, 15][e['i'] % 4], fade_ms=40), ls=(180, 3), bell=(3000, -10), hs=(5000, -10),
             lpf=1600, hpf=90)
    put(norm(y), t, pan_of(e['x'], .85, e['z'], t, .25), E('CR', -36), 'creak', False, 2.0)


# ---------- 3. landings: chalk on slate (a warm low knock), edge hits a little brighter ----------
def near_snap(t):
    """a landing in the 40 ms after a snap is masked by it (and sums with its attack): 4 dB softer."""
    return any(0 <= t - e['t'] < .04 for e in sfx if e['k'] == 'snap')


def land(e):
    t = e['t']; s = e['size']; edge = e['m'] == 'edge'
    a = float(np.clip(s / .16, .3, 1.15))
    y = clip('wood_tap', cyc('knock', KNOCK), length=.12, fade_ms=40)
    y = warm(soft_attack(repitch(y, 300 * (.1 - s) / .1 - 200), 1.0, .5), ls=(200, 5), bell=(3200, -10),
             hs=(6000, -8), lpf=5000 if edge else 3500)
    put(norm(y), t, pan_of(e['x'], 0, e['z'], t), E('LD', -27) + 20 * np.log10(a) - (0 if edge else 3) - 4 * near_snap(t) + rng.uniform(-1, .5),
        'land-' + e['m'], True, 2.0)


# ---------- 4. crumbs: a sparse subset, one soft pitched-down grain each ----------
def crumb(e, late=False):
    t = e['t']; a = float(np.clip(e['size'] / .011, .5, 1.1))
    y = clip('crumble_powder', cyc('grain', GRAIN), length=.04, fade_ms=20)
    y = warm(soft_attack(repitch(y, rng.uniform(-450, -250)), 1.0, .5), ls=(220, 6), bell=(3200, -10),
             hs=(7000, -5), lpf=7000 if late else 9000)
    put(norm(y), t, pan_of(e['x'], 0, e['z'], t), E('CB', -34) + 6 * np.log10(a) + rng.uniform(-2, 0) - (2 if late else 0),
        'crumb', False, 2.0)


# ---------- 5. the grind: bites (steel lands on a stub) and stick-slip moves ----------
stamp = np.array(ev['stamp']); vst = np.abs(np.gradient(stamp)) * FPS


def speed_env(t0, n, vref=.46, tail=.12):
    """the stamp's speed over [t0, t0+n) -> 0..1 gain (per sample, smoothed 20 ms), with a soft decay `tail` after."""
    tt = t0 + np.arange(n) / SR
    v = np.interp(tt * FPS, np.arange(NF), np.clip((vst - .03) / (vref - .03), 0, 1.1))
    k = np.hanning(int(.02 * SR)); k /= k.sum(); v = np.convolve(v, k, 'same')
    return np.sqrt(np.clip(v, 0, 1.1)).astype(np.float32)


def crowded(t, win=.12):
    """another bite or grind onset in the 120 ms before t: this hit is a little softer (it sums with that one)."""
    return any(0 < t - e['t'] < win for e in sfx if e['k'] in ('bite', 'grind'))


def bite(e):
    """steel settles on a stub: a pitched-down chalk crunch + a round soft thump (or, for the four first touches,
    the muted steel tube on carpet)."""
    t = e['t']; p = pan_of(e['x'], e['y'], e['z'], t)
    s = [19, 3, 17, 12][e['i'] % 4]
    y = snap_tone(soft_attack(repitch(clip('snap_brittle', s, fade_ms=20), -500), 1.2, .45), lpf=6000)
    if e['i'] in (1, 6, 4, 0):
        b = warm(clip('metal_knock_soft', 14, length=.14, fade_ms=50), ls=(200, 3), bell=(3200, -10), hs=(5000, -10), lpf=2200)
        bk = 'bite_steel'
    else:
        b = warm(repitch(clip('soft_thud', THUD[e['i'] % 4], fade_ms=30), -200), ls=(200, 3), bell=(3000, -6), hs=(5000, -8), lpf=2500)
        bk = 'bite_body'
    stack([(y, 0, 0, 'bite', True), (b, .001, E('BTB', -5), bk, False)], t, p, E('BT', -26) - 3 * crowded(t), E('CBT', 1.5))


def grind(e, j):
    """a stick-slip move: ONE contiguous dirt-crunch slice (its attack on the event, its crumble decay riding the
    stamp's speed), pitched down 2 semitones, + one quiet dry chalk crack on top."""
    t = e['t']; p = pan_of(e['x'], e['y'], e['z'], t, .35); amt = float(np.clip(e['amt'] / .06, .35, 1.1))
    d = e['dur'] + .22
    y = repitch(tex_burst('crumble_powder', 1, DIRT[j % len(DIRT)], d / 2 ** (200 / 1200) + .02, fade_ms=60), -200)
    n = len(y); env = np.ones(n, np.float32)
    sp = speed_env(t - ON / SR, n); env[int(.04 * SR):] = np.maximum(sp[int(.04 * SR):], 0) * .8 + .2
    env *= np.clip((d - np.arange(n) / SR) / .12, 0, 1)            # gone ~0.22 s after the move stops
    y = dirt_tone(sustain(y, e['dur'], .14) * env)
    c = snap_tone(soft_attack(repitch(clip('snap_brittle', [17, 3][j % 2], fade_ms=20), -600), 1.2, .45), lpf=5500)
    stack([(y, 0, 0, 'grind', True), (c, .0, E('GRC', -9), 'grind_chalk', False)], t, p,
          E('GR', -19) + 5 * np.log10(amt), E('CGR', 1.6))


# ---------- 6. payoff, the powder fans ----------
def payoff(e):
    """the slow-motion press into powder: a nutshell crush pitched down 7 semitones (the deep, rich crunch) over the
    fullest dirt-crunch burst pitched down 3 semitones (the heel thump = weight, its long crumble = the powder),
    the crumble following the stamp's drive."""
    t = e['t']
    y = repitch(clip('crunch_crisp', 13, fade_ms=40), -700)
    y = warm(soft_attack(y, 2.0, .35), ls=(220, 6), bell=(3300, -12), hs=(6000, -9), lpf=6000)
    d = .62
    b = repitch(tex_burst('crumble_powder', 1, DIRT_PAY, d / 2 ** (300 / 1200), fade_ms=60), -300)
    b = sustain(b, E('PYH', .38), .2, start=.05)
    n = len(b); sp = speed_env(t - ON / SR, n, vref=.47); env = np.ones(n, np.float32)
    env[int(.06 * SR):] = sp[int(.06 * SR):] * .6 + .4
    b = dirt_tone(b * env, lpf=7000)
    stack([(y, 0, 0, 'PAYOFF', True), (b, E('PYD', .025), E('PYB', 2), 'pay_body', False)], t, 0.0, E('PY', -15), E('CPY', 1.5))


def puff(e):
    """the squeeze-out fans: a soft, dark powder 'fff' (a hand-rub texture, LP 1.8 kHz), two decorrelated slices
    L/R, 40 ms in, ~0.25 s decay, gone by 12.0 s."""
    if SOLO and 'puff' not in SOLO: return
    t = e['t']; d = 12.0 - t; src = tex('fabric_rub', 3); n = int(d * SR); tt = np.arange(n) / SR
    env = (np.minimum(1, tt / .04) * np.exp(-tt / .25) * np.clip((d - tt) / .1, 0, 1)).astype(np.float32)
    for k, pn in enumerate((-.35, .35)):
        s0 = int((.4 + 1.3 * k) * SR); y = src[s0:s0 + n].copy() * env
        y = warm(y, ls=(180, 3), bell=(3000, -12), hs=(4000, -12), lpf=1800, hpf=120)
        y = np.concatenate([np.zeros(ON, np.float32), norm(y)])
        place(y, t, pn, E('PF', -23), 'puff')
    log.append((t, 'puff', d + .015, False))


# ---------- 7. release, tray slide, contact ----------
def release(e):
    """the steel unsticks from the pressed powder: a soft low creak + a small tacky crumble."""
    t = e['t']
    y = warm(clip('creak', 15, fade_ms=50), ls=(180, 4), bell=(3000, -10), hs=(5000, -10), lpf=1600, hpf=90)
    b = dirt_tone(repitch(tex_burst('crumble_powder', 1, DIRT[5], .26, fade_ms=80), -300), lpf=3500)
    stack([(y, 0, 0, 'release', True), (b, .01, E('RLB', -6), 'release_crumble', False)], t, 0.0, E('RL', -19), 2.0)


tray = np.array(ev['tray']); vtr = np.abs(np.gradient(tray)) * FPS


def slide(e):
    """stone glide: one contiguous slice of the hand-rub texture, LP 1.3 kHz, level = tray speed, panned R -> L."""
    if SOLO and 'slide' not in SOLO: return
    t0, d = e['t'], e['dur']; n = int((d + .25) * SR); tt = t0 + np.arange(n) / SR
    v = np.interp(tt * FPS, np.arange(NF), vtr / vtr.max()); v = np.clip(v, 0, 1) ** 1.2
    k = np.hanning(int(.04 * SR)); k /= k.sum(); v = np.convolve(v, k, 'same'); v[v < .03] = 0
    v = np.convolve(v, k, 'same').astype(np.float32)
    src = tex('fabric_rub', 3); y = src[int(.3 * SR):int(.3 * SR) + n].copy()
    y = warm(y, ls=(180, 3), bell=(3000, -12), hs=(4000, -12), lpf=1300, hpf=100)[:n]
    y = norm(y) * v
    act = np.nonzero(v > 0)[0]; a, b = act[0], act[-1] + 1
    for c0 in range(a, b, int(.05 * SR)):                                   # pan moves R -> L in 50 ms steps
        c1 = min(b, c0 + int(.05 * SR)); u = (tt[c0] - t0) / d; pn = float(np.clip(.4 - .8 * u, -.4, .4))
        ang = (pn + 1) * np.pi / 4; i0 = P + int(round(tt[c0] * SR))
        L[i0:i0 + c1 - c0] += y[c0:c1] * np.cos(ang) * db(E('SL', -2))
        R[i0:i0 + c1 - c0] += y[c0:c1] * np.sin(ang) * db(E('SL', -2))
    log.append((t0 + a / SR, 'slide', (b - a) / SR, False))


def contact(e):
    """the steel touches the eight fresh tops: a soft dry chalk tick + the muted steel tube on carpet."""
    t = e['t']
    y = snap_tone(soft_attack(repitch(clip('snap_brittle', 17, length=.08, fade_ms=40), -300), 1.5, .4), lpf=5000)
    b = warm(clip('metal_knock_soft', 14, length=.16, fade_ms=60), ls=(200, 3), bell=(3200, -10), hs=(5000, -10), lpf=2000)
    stack([(y, 0, 0, 'contact', True), (b, .001, E('CTB', -4), 'contact_steel', False)], t, 0.0, E('CT', -19), 2.0)


# ---------- thinning: sparse and deliberate, never a swarm ----------
def thin(evs, gap, avoid=(), clear=.04):
    out = []; last = -9
    for e in sorted(evs, key=lambda e: e['t']):
        if e['t'] - last >= gap and all(abs(e['t'] - a) >= clear for a in avoid):
            out.append(e); last = e['t']
    return out


T_PAY = next(e['t'] for e in sfx if e['k'] == 'payoff')
prim_t = [e['t'] for e in sfx if e['k'] in ('snap', 'land', 'bite', 'grind', 'payoff')]
lands = thin([e for e in sfx if e['k'] == 'land'], .06)
crumbs = [e for e in sfx if e['k'] == 'crumb']
early = thin([e for e in crumbs if e['t'] < T_PAY], .16, prim_t, .05)
late = thin([e for e in crumbs if T_PAY + .1 <= e['t'] < T_PAY + 1.0], .09)
hold = [e for e in crumbs if e['t'] >= T_PAY + 1.0]
grinds = [e for e in sfx if e['k'] == 'grind']

for e in sfx:
    k = e['k']
    if k == 'crack': crazing(e)
    elif k == 'snap':
        snap(e)
        if e['n'] >= 2: press_creak(e)
    elif k == 'bite': bite(e)
    elif k == 'grind': grind(e, grinds.index(e))
    elif k == 'payoff': payoff(e)
    elif k == 'puff': puff(e)
    elif k == 'release': release(e)
    elif k == 'slide': slide(e)
    elif k == 'contact': contact(e)
for e in lands: land(e)
for e in early: crumb(e)
for e in late: crumb(e, True)
for e in hold: crumb(e)


# ---------- fold the padded timeline into an exact loop, fixed gain, write ----------
def fold(x):
    y = x[P:P + NS].copy(); tail = x[P + NS:]; head = x[:P]
    y[:len(tail)] += tail[:NS]; y[NS - len(head):] += head
    return y


x = np.stack([fold(L), fold(R)])
x = x * db(E('RAWG', -12))               # plain fixed gain only; master_v3.sh sets the loudness
MD = 96; f3 = int(.003 * SR); dip = np.ones(NS, np.float32)    # alimiter look-ahead in master_v3.sh = 96 samples
dip[NS - f3:] = np.cos(np.linspace(0, np.pi / 2, f3)) ** 2; dip[:MD] = 0; dip[MD:MD + f3] = np.sin(np.linspace(0, np.pi / 2, f3)) ** 2
x = np.roll(x * dip, -MD, axis=1)
os.makedirs(os.path.join(HERE, 'build'), exist_ok=True)
wavfile.write(os.path.join(HERE, 'build', 'solo.wav' if SOLO else 'raw.wav'), SR, x.T.astype(np.float32))
if SOLO: sys.exit(0)
json.dump(dict(log=sorted(log), levels=lev, used=sorted(used), clip_edge_max=max(edges),
               thinned=dict(lands=f'{len(lands)}/{sum(e["k"] == "land" for e in sfx)}',
                            crumbs=f'{len(early) + len(late) + len(hold)}/{len(crumbs)}')),
          open(os.path.join(HERE, 'build', 'foley_log.json'), 'w'), indent=0)
print(f'wrote build/raw.wav ({NS / SR:.3f}s), {len(log)} placed sounds, {len(used)} clean files, '
      f'lands {len(lands)}, crumbs {len(early)}+{len(late)}+{len(hold)}, peak {20 * np.log10(np.abs(x).max()):.1f} dBFS')
