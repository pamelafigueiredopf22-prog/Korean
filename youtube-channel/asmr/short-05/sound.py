"""Close-mic ASMR soundtrack for short-05 (sticky lint roller on a dusty sage velvet cushion). Sound v3.

v3 (owner, Dec 16: v2 was "too loud, dirty, not a clean and satisfying sound"; a plain tone filter on a v2 mix - more
low end, less 3.5 kHz, softer top - was "indeed the right direction"). That direction is built in at the source here.
The v2 score is kept unchanged as sound_v2.py (and v1 as sound_synth.py).

- Only the cleaned library (foley.load_clean / files_clean, ../foley_clean): grade A for everything audible, never grade
  B/C, never the old foley.load(). Clean tails end in true zeros.
- Few, deliberate sounds. Every contact = ONE clean primary sample + at most ONE quiet body layer. No grain swarms:
  v2 put a tick on each of the 1899 picked-up lint pieces; v3 gives only the clearest ones (threads first, then the
  biggest lint) a single soft tack tick, >= 0.3 s apart. The rolling itself is a continuous texture chained (equal-power
  crossfades) from the steady, even stretch of ONE clean slow-peel recording (the sticky sheet letting go of the nap as
  the roller turns) over a soft velvet-nap layer chained from two clean brush-on-canvas strokes. Level follows roller speed.
- Warm, soft close-mic tone per sound BEFORE mixing: pitched down 2-7 semitones (a thicker, closer, softer material), a
  proximity low shelf (+3..+6 dB at 220 Hz), a -6..-19 dB bell at 3.3 kHz (+ a 5.5 kHz bell), a -6..-12 dB high shelf at
  7 kHz and a 2.5-10 kHz low-pass; a 1-4 ms raised-cosine attack rounds off each clip's first-millisecond spike.
- Static levels: each one-shot has one peak level (dBFS, final domain), each texture one RMS level at full motion.
  No saturation, no soft clipping, no compressor, no bus limiter. raw.wav is plain gain (10 dB under the final level);
  master_v3.sh brings it to -16 LUFS (its limiter is a safety net only).
- Stereo: one-shots at their on-screen x (|pan| <= .45, constant power + <= .35 ms ITD); textures are mid/side pairs of
  two independent chains of the same recordings (side -6 dB), panned with the roller / brush.
- Sync: the 5 ms onset of every primary one-shot lands on round(t*48000) for its event time from events.json.
  master_v3.sh's alimiter delays by 95 samples, so raw.wav is advanced by 95 samples (circularly, with a smooth 3 ms
  dip at the loop seam); build/stem_events.wav = primary contacts only, at their post-master position.
- Silence: digital zero between beats (between strokes, the 11.0-11.4 breath, the payoff tail -> brush, brush -> reset).
- Deterministic (rng seed 505). Stroke 1 runs 18.4 -> 20.9 on an unrolled clock and is folded back onto the head (loop).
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
rng = np.random.default_rng(505)
U = lambda a=0.0, b=1.0: float(rng.uniform(a, b))
USED, LOG = set(), []
TARGET_LUFS = -16.0
LAYERS = int(os.environ.get('LAYERS', 3))   # independent chains summed into a texture's mid (smoother, lower crest)
MASTER_DELAY = 95                                      # alimiter look-ahead of master_v3.sh, samples (measured)


def unroll(t):
    """event time -> unrolled time: stroke 1 (18.4 -> 0.9) continues past 20 s and is folded back onto the head."""
    return t + DUR if t < 1.5 else t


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
        ONSETS.append((round(t % DUR, 6), beat))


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


# ----------------------------------------------------------------------------------------------- motion curves
tr = ev['track']; nF = len(tr['z']); tf = T0 + np.arange(nF) / FPS
z = np.array(tr['z']); lift = np.array(tr['lift']); mode = np.array(tr['mode'])
down = (lift < .004) & (mode == 0)
speed = np.clip(median_filter(np.abs(np.gradient(z)) * FPS * down, 5), 0, 2.3)      # roller speed (units/s)
peel = np.array(tr['peel']); peel_v = np.clip(np.gradient(peel) * FPS, 0, None)
bx, bz, bl, bv = (np.array(tr[k]) for k in ('bx', 'bz', 'bl', 'bv'))
bspeed = median_filter(np.hypot(np.gradient(bx), np.gradient(bz)) * FPS * ((bl < .012) & (bv > 0)), 5)


def story(t): return (t - T0) % DUR + T0
def curve(arr, t): return float(np.interp(story(t), tf, arr))
def pan_x(x): return float(np.clip(.27 * x - .06, -.4, .4))     # world x on the overhead shot -> stereo position


S4, CUT2, PAY, B, (RS0, RS1) = ev['S4'], ev['CUT2'], ev['payoff'], ev['BRUSH'], ev['RESET']
PT, P0, P1 = ev['PEEL']
STROKES = ev['strokes']

# ----------------------------------------------------------------------------------------------- 1. rolling
# The sticky sheet turning over velvet: one continuous tacky crackle (the steady, even 1.9 s slow-peel stretch of
# tape_peel_tex_04, pitched -5 / -4 st, darkened hard: it becomes a soft, close "krrrr"; tape_peel_tex_03's unroll was
# rejected: its low band is uneven handling rumble, 10 dB p90-p10, vs 4 dB here) over a velvet-nap whisper
# (fabric_brush_x01 / x02, brush on canvas, pitched -6 st, warm: a soft "shhh"). Both follow the roller speed.
ROLL = sections([('tape_peel/tape_peel_tex_04.wav', 1.62, 3.55, -5.0), ('tape_peel/tape_peel_tex_04.wav', 1.62, 3.55, -4.0)])
NAP = sections([('fabric_brush/fabric_brush_x01.wav', .03, .47, -6.0), ('fabric_brush/fabric_brush_x02.wav', .03, .52, -6.0)])
ROLL_EQ = dict(shelf=6, bell=-18, bell2=-10, hs=-8, cut=10000, hpf=150)
NAP_EQ = dict(shelf=5, bell=-12, bell2=-6, hs=-10, cut=4500, hpf=150)
STROKE_DB = [-1.0, -2.0, -1.5, -1.0]       # a little level contour across the four passes (the last one is the hottest)


def roll_env(i):
    s = STROKES[i]; a0 = unroll(s['t0']) if i < 3 else CUT2; a1 = s['t1'] + (DUR if i == 0 else 0)

    def f(t):
        if t < a0 or t > a1: return 0.0
        a = min(curve(speed, t) / 1.8, 1.0)
        if i == 3 and S4['t_rest'] - .05 < t: a = 0.0         # at rest: silence before the payoff lift
        return a ** .7 if a > .03 else 0.0
    return f, a0, a1


for i, s in enumerate(STROKES):
    f, a0, a1 = roll_env(i); p = pan_x(s['x'])
    t_end = min(a1, S4['t_rest']) if i == 3 else a1
    texture(a0, t_end + .06, f, ROLL, ROLL_EQ, -21.5 + STROKE_DB[i], lambda t, p=p: p, 100 + 10 * i, xf=.06)
    texture(a0, t_end + .06, f, NAP, NAP_EQ, -20.5 + STROKE_DB[i], lambda t, p=p: p, 200 + 10 * i, seg=(.25, .42), xf=.05)
LOG.append(('rolling (4 strokes)', None, 'tape_peel_tex_04 steady peel (-5/-4 st) + fabric_brush_x01/x02 nap (-6 st), mid/side, level ~ roller speed'))

# ----------------------------------------------------------------------------------------------- 2. lint pick ticks
# Only the clearest pick-ups get a sound: the threads (v=4) and then the biggest lint, one at a time, 0.3-0.5 s apart,
# never within 0.12 s of a seam / set-down / lift. One clean tape-peel one-shot each, pitched -4..-6 st, warm and soft.
TICK = ['tape_peel/tape_peel_17.wav', 'tape_peel/tape_peel_18.wav', 'tape_peel/tape_peel_16.wav', 'tape_peel/tape_peel_12.wav',
        'tape_peel/tape_peel_08.wav', 'tape_peel/tape_peel_03.wav']
KEY = [t for t, x in ev['snd']['seam']] + [t for t, x, a in ev['snd']['down'] if a > 0] + [t for t, x, a in ev['snd']['lift']]
far = lambda t: min(abs(((t - k) + DUR / 2) % DUR - DUR / 2) for k in KEY) > .12
picks = sorted((unroll(t), x, v, sc) for t, x, v, sc in ev['snd']['picks'])
picks = [p for p in picks if far(p[0]) and not (S4['t_rest'] - .03 < p[0] < 13.5) and not (S4['t_stop'] - .02 < p[0] < S4['t_go'] + .02)]
chosen, last = [], -9.0
gap = U(.3, .5)
for k, p in enumerate(picks):
    if p[0] < last + gap: continue
    win = [q for q in picks if p[0] <= q[0] <= p[0] + .12]
    best = max(win, key=lambda q: (q[2] == 4, q[3]))
    chosen.append(best); last = best[0]; gap = U(.3, .5)
cyc = []
for t, x, v, sc in chosen:
    if not cyc: cyc = [TICK[i] for i in rng.permutation(len(TICK))]
    rel = cyc.pop()
    y = soft_attack(warm(pitch(clean(rel), U(-6, -4)), shelf=6, bell=-12, hs=-10, cut=6000, hpf=90, bell2=-6), 2)
    hot = .5 if S4['t_go'] - .01 <= t <= PAY else 0.0         # the last pass over the clump is a little hotter
    put(y, t, pan_x(x) + U(-.04, .04), (-9 if v == 4 else -11.5 + 3 * (sc - 1)) + hot + U(-1, 1), 'thread' if v == 4 else 'pick')
LOG.append(('lint pick ticks', None, f'{len(chosen)} of {len(ev["snd"]["picks"])} picks, single tape_peel one-shots (-4..-6 st)'))

# ----------------------------------------------------------------------------------------------- 3. the sheet's seam
# the cut edge of the sheet passes the contact once per turn: a small, round knock (soft_thud, small) + a quiet tack
SEAM_K = ['soft_thud/soft_thud_14.wav', 'soft_thud/soft_thud_10.wav']
for k, (t, x) in enumerate(ev['snd']['seam']):
    t = unroll(t)
    rel = SEAM_K[k % 2]
    y = soft_attack(warm(pitch(clean(rel), -2 + U(-.5, .5)), shelf=4, bell=-8, hs=-8, cut=3500, hpf=50), 2)
    put(y, t, pan_x(x), -10 + (1.5 if k == 6 else 0), 'seam')
    b = soft_attack(warm(pitch(clean('tape_peel/tape_peel_20.wav'), -4), shelf=5, bell=-10, hs=-10, cut=5000, hpf=80, bell2=-6), 2)
    put(b, t + .003, pan_x(x), -16, 'seam', primary=False)
LOG.append(('sheet seam x7', None, 'soft_thud_14 / soft_thud_10 (-2 st) + tape_peel_20 tack body'))

# ----------------------------------------------------------------------------------------------- 4. set-downs, lifts
DOWN = ['soft_thud/soft_thud_09.wav', 'soft_thud/soft_thud_13.wav', 'soft_thud/soft_thud_08.wav']
for k, (t, x, a) in enumerate(ev['snd']['down']):
    if a <= 0: continue                                         # 10.3: the roller arrives with the picture cut, no thud
    t = unroll(t) if t < 1.5 else t
    y = soft_attack(warm(pitch(clean(DOWN[k % 3]), -1), shelf=4, bell=-6, hs=-6, cut=3000, hpf=40), 3)
    put(y, t, pan_x(x) * .6, -6.5 + 4 * (a - .8), 'set-down')
    b = soft_attack(warm(pitch(clean('fabric_brush/fabric_brush_01.wav'), -2), shelf=3, bell=-8, hs=-8, cut=3000, hpf=60), 3)
    put(b, t + .004, pan_x(x), -13 + 4 * (a - .8), 'set-down', primary=False)
    LOG.append(('set-down', t % DUR, f'{name(DOWN[k % 3])} + fabric_brush_01 body'))

# lift-offs: the sticky sheet lets go of the nap - one short, warm tape pull from "Tape!!!" (tape_peel_tex_01's
# smaller pulls, each ending in its own soft low body), pitched -3 st
LIFT = [(1.18, 1.30, .7), (.50, .66, .95), (1.34, 1.48, .7)]     # single-hit pulls (no second 'tk' 40 ms later)
for k, (t, x, a) in enumerate(ev['snd']['lift']):
    if abs(t - PAY) < .01: continue
    a_, b_, th_ = LIFT[k % 3]
    y = soft_attack(warm(pitch(excerpt('tape_peel/tape_peel_tex_01.wav', a_, b_, thr=th_), -3), shelf=5, bell=-12, hs=-10, cut=5000, hpf=50, bell2=-6), 2)
    put(y, unroll(t), pan_x(x), -6.5, 'lift')
    LOG.append(('lift-off', t, f'tape_peel_tex_01 {a_:.2f}-{b_:.2f} s pull (-3 st)'))

# ----------------------------------------------------------------------------------------------- 5. PAYOFF 12.45
# the roller lifts off the clump and the whole loaded sheet lets go of the velvet: the big, full pull of "Tape!!!"
# (tape_peel_tex_01 0.10-0.42 s: a dense 0.3 s tacky rrrip ending in its own low body), pitched -2 st and warm, + the
# velvet nap and cushion springing back 80 ms later as its body (the dense, low 0.4 s 'whumpf' of fabric_rub_tex_03
# 2.32-2.72 s, 98 % < 500 Hz, filling the pull's own mid-gap). Rich and full, not a spike.
y = soft_attack(warm(pitch(excerpt('tape_peel/tape_peel_tex_01.wav', .09, .43, thr=.7, tail=.04), -2), shelf=6, bell=-12, hs=-10, cut=5000, hpf=40, bell2=-6), 3)
put(y, PAY, pan_x(.43), -4.5, 'PAYOFF')
b = soft_attack(warm(pitch(excerpt('fabric_rub/fabric_rub_tex_03.wav', 2.25, 2.8, thr=.3, tail=.06), -2), shelf=4, bell=-8, hs=-8, cut=2500, hpf=40), 4)
put(b, PAY + .08, pan_x(.43) * .5, -5.0, 'PAYOFF', primary=False)
LOG.append(('PAYOFF', PAY, 'tape_peel_tex_01 0.09-0.43 s full pull (-2 st, warm) + fabric_rub_tex_03 2.32-2.72 s velvet whumpf body (+80 ms)'))

# ----------------------------------------------------------------------------------------------- 6. macro sheet peel
# 8.3 the tab lifts (one tack click); 8.65-10.0 the used sheet peels off the roll: a dark, soft continuous peel
# (tape_peel_tex_04 steady stretch, -4 st) whose level follows the peel speed, with a few sparse tack ticks;
# 10.0 it tears free: tape_peel_tex_04's own fast-rip burst (-4 st) + a quiet crinkle of the sheet (rustle_plastic_15).
y = soft_attack(warm(pitch(clean('tape_peel/tape_peel_20.wav'), -3), shelf=5, bell=-9, hs=-8, cut=7000, hpf=70), 1.5)
put(y, PT, .05, -8, 'peel tab')
PEELS = sections([('tape_peel/tape_peel_tex_04.wav', 1.62, 3.55, -4.0), ('tape_peel/tape_peel_tex_04.wav', 1.62, 3.55, -3.0)])
pv_max = float(np.percentile(peel_v[peel_v > 0], 95))
peel_env = lambda t: float(np.clip(.55 + .45 * curve(peel_v, t) / pv_max, 0, 1.1)) if P0 <= t <= P1 else 0.0
texture(P0, P1 - .01, peel_env, PEELS, dict(shelf=6, bell=-19, bell2=-11, hs=-10, cut=9000, hpf=150), -27, lambda t: .05 * np.sin(2 * np.pi * .4 * (t - P0)), 300, seg=(.7, 1.4))
tk = P0 + .25; n_pt = 0
while tk < P1 - .2:
    rel = ['tape_peel/tape_peel_16.wav', 'tape_peel/tape_peel_12.wav', 'tape_peel/tape_peel_18.wav'][n_pt % 3]
    y = soft_attack(warm(pitch(clean(rel), U(-6, -4)), shelf=5, bell=-12, hs=-10, cut=6000, hpf=90, bell2=-6), 2)
    put(y, tk, U(-.12, .12), -13 + U(-1, 1), 'peel tick', primary=False)
    n_pt += 1; tk += U(.32, .48)
REL = excerpt('tape_peel/tape_peel_tex_04.wav', 3.83, 4.13, thr=.3, tail=.04)
y = soft_attack(warm(pitch(REL, -4), shelf=6, bell=-14, hs=-9, cut=8000, hpf=60, bell2=-8), 3)
put(y, P1, .05, -7, 'peel release')
b = soft_attack(warm(pitch(clean('rustle_plastic/rustle_plastic_15.wav'), -4), shelf=4, bell=-10, hs=-9, cut=3500, hpf=100), 3)
put(b, P1 + .02, .15, -15, 'peel release', primary=False)
LOG.append(('peel tab', PT, 'tape_peel_20 (-3 st)'))
LOG.append(('sheet peel 8.65-10.0', None, f'tape_peel_tex_04 steady (-4/-3 st) mid/side, level ~ peel speed, {n_pt} sparse tack ticks'))
LOG.append(('peel release', P1, 'tape_peel_tex_04 fast-rip burst 3.83-4.13 s (-4 st) + rustle_plastic_15 crinkle body'))

# ----------------------------------------------------------------------------------------------- 7. clothes brush
# a walnut clothes brush on the velvet: touchdown (soft brush + faint felt), then a soft brushing texture from the two
# brush-on-canvas strokes (-3 st, warm), level ~ brush speed, panned with the brush; a soft flick as it leaves.
bt = B['t']; bs_max = float(np.percentile(bspeed[bspeed > 0], 90))
benv = lambda t: float(np.clip(curve(bspeed, t) / bs_max, 0, 1.1)) ** .7 if bt[1] <= t <= bt[2] else 0.0
bpan = lambda t: pan_x(curve(bx, t))
BRU = sections([('fabric_brush/fabric_brush_x01.wav', .03, .47, -3.0), ('fabric_brush/fabric_brush_x02.wav', .03, .52, -3.0)])
texture(bt[1] + .01, bt[2] + .02, benv, BRU, dict(shelf=5, bell=-12, bell2=-6, hs=-10, cut=5000, hpf=150), -28.5, bpan, 400, seg=(.28, .44), xf=.06, fade_in=.06)
y = soft_attack(warm(pitch(clean('fabric_brush/fabric_brush_01.wav'), -1), shelf=4, bell=-8, hs=-8, cut=4000, hpf=50), 3)
put(y, bt[1], bpan(bt[1]), -9, 'brush on')
b = soft_attack(warm(pitch(clean('soft_thud/soft_thud_16.wav'), -1), shelf=3, bell=0, hs=-6, cut=1500, hpf=40), 3)
put(b, bt[1] + .004, bpan(bt[1]), -16, 'brush on', primary=False)
y = soft_attack(warm(pitch(clean('fabric_brush/fabric_brush_02.wav'), -5), shelf=6, bell=-14, hs=-10, cut=5000, hpf=70, bell2=-8), 2)
put(y, bt[2], bpan(bt[2]), -13, 'brush off')
LOG.append(('brush on', bt[1], 'fabric_brush_01 + soft_thud_16 body'))
LOG.append(('brushing 14.0-16.6', None, 'fabric_brush_x01/x02 (-3 st), mid/side, level ~ brush speed, pan ~ brush x'))
LOG.append(('brush off', bt[2], 'fabric_brush_02 (-5 st)'))

# ----------------------------------------------------------------------------------------------- 8. the reset
# the clean cushion slides out left while the dusty one slides in from the right: one soft fabric slide whisper each
# (the nap texture, much darker), then the new cushion settles: one soft felt-dull thud.
slide = lambda t: float(np.sin(np.pi * np.clip((t - RS0) / (RS1 - RS0), 0, 1)) ** 1.5)
SLIDE_EQ = dict(shelf=5, bell=-12, bell2=-6, hs=-12, cut=2500, hpf=60)
texture(RS0, RS1 - .02, slide, NAP, SLIDE_EQ, -31, lambda t: -.4 * (t - RS0) / (RS1 - RS0), 500, seg=(.25, .42), xf=.05, fade_in=.08)
texture(RS0, RS1 - .02, slide, NAP, SLIDE_EQ, -32, lambda t: .4 * (1 - (t - RS0) / (RS1 - RS0)), 510, seg=(.25, .42), xf=.05, fade_in=.08)
y = soft_attack(warm(pitch(clean('soft_thud/soft_thud_15.wav'), -1), shelf=4, bell=-6, hs=-6, cut=2500, hpf=40), 3)
put(y, RS1, .05, -9, 'cushion settles')
LOG.append(('reset slides', RS0, 'nap texture (fabric_brush_x01/x02 -6 st, LP 2.5 kHz) x2, L and R'))
LOG.append(('cushion settles', RS1, 'soft_thud_15'))


# ----------------------------------------------------------------------------------------------- texture ducking
# the textures make room for each primary contact (15 ms before, back over 160 ms): -6 dB under seams, set-downs,
# lifts, the peel release and the payoff, -3 dB under a lint tick. Each contact sits in its own space, and the sum of
# a crackle peak and a contact never reaches the limiter.
duck = np.ones(NT, np.float32)
for x, t, pn_, pk, prim in SPOTS:
    if not prim: continue
    dk = db(-3) if pk < -8.5 else db(-6)
    a = int((t - .025) * SR)
    seg = np.concatenate([np.linspace(1, dk, int(.01 * SR)), np.full(int(.04 * SR), dk), np.linspace(dk, 1, int(.16 * SR))]).astype(np.float32)
    a, b = max(a, 0), min(a + len(seg), NT)
    duck[a:b] = np.minimum(duck[a:b], seg[:b - a])


# ----------------------------------------------------------------------------------------------- gain staging
def fold(b):
    o = b[:, :N].copy(); k = NT - N
    o[:, :k] += b[:, N:N + k]
    return o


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
    """the whole mix in the final (post-master) domain. Each texture's RMS (its full-motion level, measured where its
    envelope is above half) is set to its stated dBFS + tex_gain_db; every one-shot's peak to its stated dBFS."""
    mix = np.zeros((2, NT), np.float32); hi = np.zeros((2, NT), np.float32)
    for st, i0, rdb in TEX:
        m = st.mean(0); e = np.abs(m); act = e > 0
        ref = np.sqrt(np.mean(st[:, act] ** 2)) if act.any() else 1.0
        # normalise on the loud half of the texture so slow passages do not change the full-motion level
        w = int(.05 * SR); r = np.sqrt(np.convolve(m ** 2, np.ones(w) / w, 'same')); top = r > .5 * r.max()
        ref = np.sqrt(np.mean(st[:, top] ** 2)) if top.any() else ref
        mix[:, i0:i0 + st.shape[1]] += st * db(rdb + tex_gain_db) / (ref + 1e-12)
    mix *= duck[None, :]
    for x, t, pn_, pk, prim in SPOTS:
        F.place_sample(mix, x, t, pn_, db(pk))
        if prim:
            F.place_sample(hi, x, t, pn_, db(pk))
    return fold(mix), fold(hi)


TG = float(os.environ.get('TEX_DB', 0.0))
fin, stem = render(TG)
G2 = TARGET_LUFS - lufs(fin); fin *= db(G2); stem *= db(G2)   # = what master_v3.sh will do (before its limiter)
print(f'master_v3 gain over the stated levels: {G2:+.2f} dB')
pk = 20 * np.log10(np.abs(fin).max())
print(f'final domain: {lufs(fin):.2f} LUFS, sample peak {pk:.1f} dBFS (limiter ceiling -4), '
      f'{(np.abs(fin) > db(-4)).sum()} samples over the ceiling')
w = SR // 10; m = (fin[0] + fin[1]) / 2; r = np.sqrt(np.convolve(m ** 2, np.ones(w) / w, 'same'))
pw = slice(int((PAY - .05) * SR), int((PAY + .4) * SR)); o = r.copy(); o[pw] = 0
print(f'payoff 100 ms RMS {20 * np.log10(r[pw].max()):.1f} dBFS vs loudest other {20 * np.log10(o.max()):.1f} dBFS at {np.argmax(o) / SR:.2f} s')

if os.environ.get('DIAG'):
    for st, i0, rdb in TEX:
        m_ = st.mean(0); w_ = int(.05 * SR); r_ = np.sqrt(np.convolve(m_ ** 2, np.ones(w_) / w_, 'same')); top = r_ > .5 * r_.max()
        g_ = db(rdb + TG + G2) / (np.sqrt(np.mean(st[:, top] ** 2)) + 1e-12)
        print(f'  TEX at {i0 / SR:6.2f}s rms {rdb:5.1f}: final peak {20 * np.log10(np.abs(st).max() * g_):6.1f}  100ms-rms max {20 * np.log10(r_.max() * g_):6.1f}')
    for x, t, pn_, pk_, prim in SPOTS:
        w_ = 4800; r_ = np.sqrt(np.convolve(x ** 2, np.ones(w_) / w_, 'same')).max()
        print(f'  SPOT {t % DUR:6.2f}s {"P" if prim else "b"} final peak {pk_ + G2:6.1f}  100ms-rms {pk_ + G2 + 20 * np.log10(r_):6.1f}')
RAW_DB = -10.0                                            # raw.wav sits 10 dB under the final level (plain gain)
raw = fin * db(RAW_DB)
raw[np.abs(raw) < 1e-8] = 0                               # true zero between events
MD = MASTER_DELAY; f3 = int(.003 * SR); dip = np.ones(N, np.float32)
dip[N - f3:] = np.cos(np.linspace(0, np.pi / 2, f3)) ** 2; dip[:MD] = 0; dip[MD:MD + f3] = np.sin(np.linspace(0, np.pi / 2, f3)) ** 2
raw = np.roll(raw * dip, -MD, axis=1)                     # advanced: after master_v3.sh's 95-sample delay it is sample-locked
os.makedirs(os.path.join(HERE, 'build'), exist_ok=True)
sf.write(os.path.join(HERE, 'build', 'raw.wav'), raw.T, SR, subtype='PCM_24')
sf.write(os.path.join(HERE, 'build', 'stem_events.wav'), stem.T, SR, subtype='PCM_24')
ACT = [[round(i0 / SR, 4), round((i0 + st_.shape[1]) / SR, 4), 'tex'] for st_, i0, r_ in TEX] + \
      [[round(t - .005, 4), round(t - .005 + len(x) / SR, 4), 'prim' if prim else 'body'] for x, t, pn_, pk_, prim in SPOTS]
json.dump(dict(onsets=sorted(ONSETS), used=sorted(USED), log=LOG, activity=ACT), open(os.path.join(HERE, 'build', 'foley_used.json'), 'w'), indent=1)
print(f'{len(ONSETS)} primary onsets, {len(SPOTS)} one-shots, {len(TEX)} texture beds, clean files used: {len(USED)}; wrote build/raw.wav')
