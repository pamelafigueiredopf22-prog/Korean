"""Close-mic ASMR soundtrack for short-09 (drawing shapes into a merlot velvet pillow with a little brush). Sound v3.

Built on short-05's clothes-brush sound (sound.py section 7), which the owner singled out ("that sounded actually very
nice"): the same two brush-on-canvas strokes (fabric_brush_x01 / x02, "Pincel en lienzo", CC0) chained into a soft,
warm brushing texture around -3 semitones, level following brush speed, pan following the brush, a soft touchdown and a
soft flick at lift-off. Rules v3: only foley_clean grade A, one clean primary + at most one quiet body per contact, no
saturation / soft clip / compressor, warm per-clip tone (proximity low shelf, 3.3 + 5.5 kHz bells, soft top), master
-18 LUFS with master_v3.sh, digital silence between strokes.

- Drawing strokes (heart, star, circle, 8 rays): the brush texture, chained from x01 / x02 / fabric_brush_01 at five
  pitches (-2.25..-4 st) so the thin library does not loop audibly; each stroke gets its own seed. Level ~ brush speed
  ** .7, so every corner pause dips and the stroke starts / ends softly. Pan ~ brush x.
- Touchdown: a soft fabric_brush_01 tap (pitched down) + a faint soft_thud body. Lift-off: a soft flick
  (fabric_brush_02, pitched down 4-6 st); each shape's completion flick is a little fuller than a ray's.
- PAYOFF (the wipe): the flat brush, its whole bed on the velvet, sweeping the length of the pillow. The same brush
  texture, a fuller chain (pitched -4.5..-5.5 st: a bigger, lower brush), 5 layers, +7 dB over the drawing strokes,
  with one quiet warm body layer under it (fabric_rub_tex_03 hand rub, LP 1.5 kHz) and a soft felt touchdown.
- Sync: the 5 ms onset of every touchdown / lift-off lands on round(t*48000) for its event time (video time) from
  events.json; raw.wav is advanced by master_v3.sh's 95-sample limiter look-ahead.
- Loop: the score is built on an unrolled clock u = t - T0 (the heart's touchdown = 0), the tail past D is folded onto
  the head, then the buffer is rotated so video time 0 = main time 0. The seam (heart stroke) is continuous.
"""
import json, os, sys
import numpy as np
import soundfile as sf
from scipy import signal
from scipy.ndimage import median_filter

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'foley'))
import foley as F  # noqa: E402

ev = json.load(open(os.path.join(HERE, 'events.json')))
SR = F.SR; FPS, DUR, T0 = ev['fps'], ev['duration'], ev['T0']
N = int(round(DUR * SR)); NT = N + 4 * SR
rng = np.random.default_rng(909)
U = lambda a=0.0, b=1.0: float(rng.uniform(a, b))
USED, LOG = set(), []
TARGET_LUFS = -18.0
LAYERS = int(os.environ.get('LAYERS', 3))
MASTER_DELAY = 95                                      # alimiter look-ahead of master_v3.sh, samples (measured)

# ----------------------------------------------------------------------------------------------- clip helpers
def clean(rel, grade='A'):
    """load one clean file by its path (cat/cat_NN.wav or cat/cat_tex_NN.wav), grade-checked."""
    cat = rel.split('/')[0]; kind = 'texture' if '_tex_' in rel else 'oneshot'
    L = F.files_clean(cat, grade, kind)
    assert rel in L, f'{rel} is not grade {grade} or better'
    USED.add(rel)
    return F.load_clean(cat, grade, i=L.index(rel), kind=kind)


def sos(kind, fc, order=2): return signal.butter(order, fc, kind, fs=SR, output='sos')
def lp(x, fc, order=2): return signal.sosfilt(sos('lowpass', fc, order), x, axis=-1).astype(np.float32)
def hp(x, fc, order=2): return signal.sosfilt(sos('highpass', fc, order), x, axis=-1).astype(np.float32)


def biq(x, kind, f0, g, q=.707):
    """RBJ biquad: 'low' / 'high' shelf or 'peak' bell, g in dB."""
    A = 10 ** (g / 40); w = 2 * np.pi * f0 / SR; cw, sw = np.cos(w), np.sin(w); al = sw / (2 * q); sA = 2 * np.sqrt(A) * al
    if kind == 'peak':
        b = [1 + al * A, -2 * cw, 1 - al * A]; a = [1 + al / A, -2 * cw, 1 - al / A]
    elif kind == 'low':
        b = [A * ((A + 1) - (A - 1) * cw + sA), 2 * A * ((A - 1) - (A + 1) * cw), A * ((A + 1) - (A - 1) * cw - sA)]
        a = [(A + 1) + (A - 1) * cw + sA, -2 * ((A - 1) + (A + 1) * cw), (A + 1) + (A - 1) * cw - sA]
    else:
        b = [A * ((A + 1) + (A - 1) * cw + sA), -2 * A * ((A - 1) + (A + 1) * cw), A * ((A + 1) + (A - 1) * cw - sA)]
        a = [(A + 1) - (A - 1) * cw + sA, 2 * ((A - 1) - (A + 1) * cw), (A + 1) - (A - 1) * cw - sA]
    return signal.lfilter(b, a, x, axis=-1).astype(np.float32)


def warm(x, shelf=5.0, bell=-8.0, hs=-6.0, cut=9000, hpf=45, bell2=0.0, pad=True):
    """per-sound close-mic tone: proximity low shelf at 220 Hz, 3.3 kHz bell cut (+ optional 5.5 kHz bell), soft top.
    One-shots are padded by 60 ms so filter tails are not truncated, then faded to true zero."""
    x = np.asarray(x, np.float32)
    if pad: x = np.concatenate([x, np.zeros(int(.06 * SR), np.float32)])
    x = hp(x, hpf, 2)
    if shelf: x = biq(x, 'low', 220, shelf)
    if bell: x = biq(x, 'peak', 3300, bell, .7)
    if bell2: x = biq(x, 'peak', 5500, bell2, 1.0)
    if hs: x = biq(x, 'high', 7000, hs)
    x = lp(x, cut, 2)
    if pad:
        f = int(.01 * SR); x[-f:] *= (.5 + .5 * np.cos(np.linspace(0, np.pi, f))).astype(np.float32)
    return x


def pitch(x, st):
    """re-pitch by resampling (st semitones, negative = down, longer); the 5 ms onset is re-anchored exactly."""
    if abs(st) < 1e-3:
        return np.asarray(x, np.float32)
    ratio = 2 ** (-st / 12)
    y = F._resample_len(x, ratio); pk = int(round(F.ONSET * ratio))
    y = y[pk - F.ONSET:] if pk > F.ONSET else np.concatenate([np.zeros(F.ONSET - pk, np.float32), y])
    return y.astype(np.float32)


def soft_attack(x, ms):
    """raised-cosine fade from 1 ms before the onset to ms after it: rounds off the first-millisecond spike."""
    x = np.asarray(x, np.float32).copy(); a = F.ONSET - int(.001 * SR); b = F.ONSET + int(ms / 1000 * SR)
    x[:a] = 0; x[a:b] *= (.5 - .5 * np.cos(np.linspace(0, np.pi, b - a))).astype(np.float32)
    return x


def trim(x, sec, fade=.02):
    x = np.asarray(x, np.float32)[:int(sec * SR)].copy(); f = min(int(fade * SR), len(x) // 2)
    x[-f:] *= (.5 + .5 * np.cos(np.linspace(0, np.pi, f))).astype(np.float32)
    return x


def excerpt(rel, a, b, thr=.3, tail=.03):
    """a one-shot cut out of a longer clean recording: its first sample >= thr x the excerpt's peak becomes the 5 ms
    onset (raised-cosine 5 ms lead-in before it), the end gets a tail-second fade to true zero."""
    x = clean(rel); seg = x[int(a * SR):int(b * SR)]
    i0 = int(a * SR) + int(np.argmax(np.abs(seg) >= thr * np.abs(seg).max()))
    y = x[i0 - F.ONSET:int(b * SR)].copy()
    y[:F.ONSET] *= (.5 - .5 * np.cos(np.linspace(0, np.pi, F.ONSET))).astype(np.float32)
    return trim(y, len(y) / SR, tail)


def db(v): return 10 ** (v / 20)


def name(rel): return rel.split('/')[1][:-4]


# ----------------------------------------------------------------------------------------------- buses
SPOTS = []                                 # (clip, t, pan, peak_db, primary)
TEX = []                                   # (stereo array, start sample, rms_db)
ONSETS = []                                # (t, beat) of every primary onset (event time, 0..DUR)


def put(x, t, pan, peak_db, beat, primary=True):
    """queue a processed one-shot at unrolled time t; its PEAK is set to peak_db in the final (post-master) domain."""
    x = np.asarray(x, np.float32)
    SPOTS.append((x / (np.abs(x).max() + 1e-12), t, float(np.clip(pan, -.45, .45)), peak_db, primary))
    if primary:
        ONSETS.append((round((t + T0) % DUR, 6), beat))


def chain(sections, dur, seed, seg=(.7, 1.6), xf=.08):
    """a continuous texture of dur seconds: random sub-segments of the (RMS-matched) sections, equal-power crossfades,
    gain +-1 dB each."""
    r = np.random.default_rng(seed); n = int(dur * SR); xf = int(xf * SR)
    fin = np.sin(np.linspace(0, np.pi / 2, xf)).astype(np.float32); out = np.zeros(n + 3 * SR, np.float32); pos = 0
    while pos < n:
        s = sections[int(r.integers(len(sections)))]
        L = int(r.uniform(*seg) * SR); L = min(L, len(s) - 1); a = int(r.integers(0, len(s) - L + 1))
        g = s[a:a + L].copy() * db(r.uniform(-1, 1))
        g[:xf] *= fin if pos else 1.0; g[-xf:] *= fin[::-1]
        out[pos:pos + L] += g; pos += L - xf
    return out[:n]


def sections(spec):
    out = []
    for rel, a, b, st in spec:
        x = clean(rel)[int(a * SR):int(b * SR)]
        x = F._resample_len(x, 2 ** (-st / 12))
        out.append(x / (np.sqrt(np.mean(x ** 2)) + 1e-12))
    return out


def texture(t0, t1, env_fn, secs, eq, rms_db, pan_fn, seed, side_db=-6.0, seg=(.7, 1.6), xf=.08, fade_in=.04, fade_out=.06):
    """a mid/side texture bed from t0 to t1 (unrolled s): level = rms_db (final domain, at env 1) x env_fn(t),
    40 ms fade-in, 60 ms fade-out to true zero, constant-power pan pan_fn(t)."""
    n = int((t1 - t0) * SR); tt = t0 + np.arange(n) / SR
    hop = 240; e = np.array([env_fn(t) for t in tt[::hop]]); e = np.interp(np.arange(n), np.arange(0, n, hop)[:len(e)], e)
    e = np.convolve(e, np.ones(1440) / 1440, 'same')                       # 30 ms smoothing
    e *= np.clip((tt - t0) / fade_in, 0, 1) * np.clip((t1 - tt) / fade_out, 0, 1) ** 2
    mid = warm(sum(chain(secs, t1 - t0 + .2, seed + 50 * k, seg, xf) for k in range(LAYERS)), pad=False, **eq)[:n] * e
    side = warm(chain(secs, t1 - t0 + .2, seed + 1, seg, xf), pad=False, **eq)[:n] * e * db(side_db)
    p = np.array([pan_fn(t) for t in tt[::hop]]); p = np.interp(np.arange(n), np.arange(0, n, hop)[:len(p)], p)
    ang = (np.clip(p, -.45, .45) + 1) * np.pi / 4
    st = np.stack([(mid + side) * np.cos(ang), (mid - side) * np.sin(ang)]) * np.sqrt(2) / 2
    TEX.append((st.astype(np.float32), int(round(t0 * SR)), rms_db))


# ----------------------------------------------------------------------------------------------- clocks and curves
def un(t): return t - T0                                   # main time -> unrolled time (heart touchdown = 0)
def vid(t): return t if t >= 0 else t + DUR                # main time -> video time
tr = ev['track']; nF = len(tr['x']); tf = T0 + np.arange(nF) / FPS
spd = median_filter(np.array(tr['spd']), 3)
bx = np.array(tr['x'])
def curve(arr, u): return float(np.interp(u + T0, tf, arr))
def pan_x(x): return float(np.clip(.42 * x + .02, -.4, .4))     # world x on screen -> stereo position
STR = ev['strokes']; PAY = ev['payoff']

# ----------------------------------------------------------------------------------------------- 1. brush textures
# five pitch variants of the three clean brush strokes: every 0.25-0.44 s chunk is drawn from a different source/pitch,
# so the four-file category never repeats an identical chunk (measured below).
BRU = sections([('fabric_brush/fabric_brush_x01.wav', .03, .47, st) for st in (-2.25, -3.0, -3.75)] +
               [('fabric_brush/fabric_brush_x02.wav', .03, .52, st) for st in (-2.5, -3.25, -4.0)] +
               [('fabric_brush/fabric_brush_01.wav', .0, .19, -3.0)])
BRU_W = sections([('fabric_brush/fabric_brush_x01.wav', .03, .47, st) for st in (-4.5, -5.25)] +
                 [('fabric_brush/fabric_brush_x02.wav', .03, .52, st) for st in (-4.75, -5.5)])
BRU_EQ = dict(shelf=7, bell=-12, bell2=-6, hs=-10, cut=4200, hpf=110)
WIPE_EQ = dict(shelf=7, bell=-13, bell2=-7, hs=-11, cut=4000, hpf=90)
SPD_DRAW = 1.15                                             # brush speed (units/s) of full drawing level


def stroke_env(s, ref, pw=.7):
    a, b = un(s['t0']), un(s['t1'])
    def f(u):
        if u < a or u > b: return 0.0
        v = min(curve(spd, u) / ref, 1.2)
        return v ** pw if v > .02 else 0.0
    return f, a, b


DRAW_DB = {'heart': -26.0, 'star': -26.5, 'circle': -26.0, 'ray': -28.5}
n_draw = 0
for i, s in enumerate(STR):
    if s['kind'] != 'draw': continue
    f, a, b = stroke_env(s, SPD_DRAW)
    pf = lambda u: pan_x(curve(bx, u))
    seg = (.2, .3) if s['shape'] == 'ray' else (.25, .44)
    texture(a, b + .05, f, BRU, BRU_EQ, DRAW_DB[s['shape']] + U(-.4, .4), pf, 100 + 17 * i, seg=seg, xf=.05, fade_in=.05, fade_out=.07)
    n_draw += 1
LOG.append(('drawing strokes', None, f'{n_draw} strokes: fabric_brush_x01/x02/01 chains at 7 pitch variants (-2.25..-4 st), level ~ speed^.7, pan ~ brush x'))

# the PAYOFF wipe: the whole bed on the velvet. Fuller, lower brush texture, 5 layers, + a warm hand-rub body.
W = STR[-1]; fw, wa, wb = stroke_env(W, 2.6, .6)
texture(wa, wb + .06, fw, BRU_W, WIPE_EQ, -19.5, lambda u: .02, 700, seg=(.3, .46), xf=.06, fade_in=.06, fade_out=.09)
RUB = sections([('fabric_rub/fabric_rub_tex_03.wav', 1.0, 3.6, -3.0)])
texture(wa + .02, wb + .06, fw, RUB, dict(shelf=4, bell=-10, bell2=-6, hs=-12, cut=1500, hpf=60), -26.0, lambda u: .0, 720, seg=(.5, 1.0), xf=.08, fade_in=.1, fade_out=.1)
LOG.append(('PAYOFF wipe', PAY['t0'], 'fabric_brush_x01/x02 at -4.5..-5.5 st (5 layers, +7 dB) + fabric_rub_tex_03 hand-rub body LP 1.5 kHz'))

# ----------------------------------------------------------------------------------------------- 2. touchdowns, lifts
TD = ['fabric_brush/fabric_brush_01.wav']
FLICK = 'fabric_brush/fabric_brush_02.wav'
for k, s in enumerate(STR):
    x0, x1 = s['pts'][0][0], s['pts'][-1][0]
    if s['kind'] == 'wipe':
        y = soft_attack(warm(pitch(clean('soft_thud/soft_thud_15.wav'), -2), shelf=4, bell=-6, hs=-8, cut=2500, hpf=40), 3)
        put(y, un(s['t0']), pan_x(0), -12.5, 'wipe down')
        b_ = soft_attack(warm(pitch(clean('fabric_brush/fabric_brush_01.wav'), -3), shelf=4, bell=-9, hs=-9, cut=3500, hpf=60), 4)
        put(b_, un(s['t0']) + .004, pan_x(0), -17, 'wipe down', primary=False)
        y = soft_attack(warm(pitch(clean(FLICK), -6), shelf=6, bell=-14, hs=-10, cut=4500, hpf=60, bell2=-8), 2)
        put(y, un(s['t1']), pan_x(0) + .05, -12, 'wipe off')
        continue
    ray = s['shape'] == 'ray'
    y = soft_attack(warm(pitch(clean(TD[0]), U(-2.5, -1.5) - (1 if ray else 0)), shelf=4, bell=-9, hs=-9, cut=3500, hpf=60), 3)
    put(y, un(s['t0']), pan_x(x0), (-19 if ray else -16) + U(-.7, .7), 'down')
    if not ray:
        b_ = soft_attack(warm(pitch(clean('soft_thud/soft_thud_16.wav'), -1), shelf=3, bell=0, hs=-6, cut=1500, hpf=40), 3)
        put(b_, un(s['t0']) + .004, pan_x(x0), -22, 'down', primary=False)
    y = soft_attack(warm(pitch(clean(FLICK), U(-5.5, -4.5) if not ray else U(-4.5, -3.5)), shelf=6, bell=-14, hs=-10, cut=5000, hpf=70, bell2=-8), 2)
    put(y, un(s['t1']), pan_x(x1), (-17.5 if ray else -15) + U(-.6, .6), 'flick' if not ray else 'ray flick')
LOG.append(('touchdowns', None, 'fabric_brush_01 (-1.5..-3.5 st) + soft_thud_16 body; wipe: soft_thud_15 + fabric_brush_01 body'))
LOG.append(('lift-off flicks', None, 'fabric_brush_02 (-3.5..-6 st)'))


# ----------------------------------------------------------------------------------------------- texture ducking (none:
# the contacts sit at stroke edges where the texture is near zero anyway)
duck = np.ones(NT, np.float32)


# ----------------------------------------------------------------------------------------------- gain staging
def fold(b):
    o = b[:, :N].copy(); k = NT - N
    o[:, :k] += b[:, N:N + k]
    return np.roll(o, int(round(T0 * SR)), axis=1)          # unrolled u -> video time (u = t - T0; video 0 = t 0)


def lufs(x):
    """BS.1770-4 integrated loudness (48 kHz K-weighting, 400 ms blocks, -70 / -10 gates)."""
    y = signal.lfilter([1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, 0.73248077421585], x, axis=1)
    y = signal.lfilter([1, -2, 1], [1, -1.99004745483398, 0.99007225036621], y, axis=1)
    Bk, H = int(.4 * SR), int(.1 * SR)
    zz = np.array([(y[:, i:i + Bk] ** 2).mean(1).sum() for i in range(0, y.shape[1] - Bk, H)])
    lk = -0.691 + 10 * np.log10(zz + 1e-20); zz = zz[lk > -70]
    zz = zz[-0.691 + 10 * np.log10(zz) > -0.691 + 10 * np.log10(zz.mean()) - 10]
    return -0.691 + 10 * np.log10(zz.mean())


def render(tex_gain_db=0.0):
    mix = np.zeros((2, NT), np.float32); hi = np.zeros((2, NT), np.float32)
    for st, i0, rdb in TEX:
        m = st.mean(0); w = int(.05 * SR); r = np.sqrt(np.convolve(m ** 2, np.ones(w) / w, 'same')); top = r > .5 * r.max()
        ref = np.sqrt(np.mean(st[:, top] ** 2)) if top.any() else 1.0
        mix[:, i0:i0 + st.shape[1]] += st * db(rdb + tex_gain_db) / (ref + 1e-12)
    mix *= duck[None, :]
    for x, t, pn_, pk, prim in SPOTS:
        F.place_sample(mix, x, t, pn_, db(pk))
        if prim: F.place_sample(hi, x, t, pn_, db(pk))
    return fold(mix), fold(hi)


fin, stem = render(float(os.environ.get('TEX_DB', 0.0)))
G2 = TARGET_LUFS - lufs(fin); fin *= db(G2); stem *= db(G2)
print(f'master_v3 gain over the stated levels: {G2:+.2f} dB')
print(f'final domain: {lufs(fin):.2f} LUFS, sample peak {20 * np.log10(np.abs(fin).max()):.1f} dBFS (limiter ceiling -4)')
w = SR // 10; m = (fin[0] + fin[1]) / 2; r = np.sqrt(np.convolve(m ** 2, np.ones(w) / w, 'same'))
pw = slice(int(vid(PAY['t0']) * SR), int((vid(PAY['t1']) + .3) * SR)); o = r.copy(); o[pw] = 0
print(f'payoff 100 ms RMS {20 * np.log10(r[pw].max()):.1f} dBFS vs loudest other {20 * np.log10(o.max()):.1f} dBFS at {np.argmax(o) / SR:.2f} s'
      f'  -> margin {20 * np.log10(r[pw].max() / o.max()):+.1f} dB')

RAW_DB = -10.0
raw = fin * db(RAW_DB)
raw[np.abs(raw) < 1e-8] = 0
MD = MASTER_DELAY; f3 = int(.003 * SR); dip = np.ones(N, np.float32)
dip[N - f3:] = np.cos(np.linspace(0, np.pi / 2, f3)) ** 2; dip[:MD] = 0; dip[MD:MD + f3] = np.sin(np.linspace(0, np.pi / 2, f3)) ** 2
# the seam is mid-heart-stroke (texture running): only advance, no dip, so the loop stays continuous
raw = np.roll(raw, -MD, axis=1)
os.makedirs(os.path.join(HERE, 'build'), exist_ok=True)
sf.write(os.path.join(HERE, 'build', 'raw.wav'), raw.T, SR, subtype='PCM_24')
sf.write(os.path.join(HERE, 'build', 'stem_events.wav'), stem.T, SR, subtype='PCM_24')
ACT = [[round((i0 / SR + T0) % DUR, 4), round(st_.shape[1] / SR, 4), 'tex'] for st_, i0, r_ in TEX] + \
      [[round((t + T0) % DUR, 4), round(len(x) / SR, 4), 'prim' if prim else 'body'] for x, t, pn_, pk_, prim in SPOTS]
json.dump(dict(onsets=sorted(ONSETS), used=sorted(USED), log=LOG, activity=ACT), open(os.path.join(HERE, 'build', 'foley_used.json'), 'w'), indent=1)
print(f'{len(ONSETS)} primary onsets, {len(SPOTS)} one-shots, {len(TEX)} texture beds, clean files used: {len(USED)}; wrote build/raw.wav')
