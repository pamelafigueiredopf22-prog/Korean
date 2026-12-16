"""Close-mic ASMR soundtrack for short-03 (peeling the factory film off a lacquered slab). Sound v3.

v3 (owner, Dec 16: v2 was "too loud, dirty, not a clean and satisfying sound"; a plain tone filter on a v2 mix - more
low end, less 3.5 kHz, softer top - was "indeed the right direction"). That direction is built in at the source here.
The v2 score is kept unchanged as sound_v2.py.

- Only the cleaned library (foley.load_clean / files_clean, ../foley_clean): grade A for everything audible, grade B
  only for one quiet underlayer, never grade C, never the old foley.load(). Clean tails end in true zeros.
- Few, deliberate sounds. Every contact = ONE clean primary sample + at most ONE quiet body layer. No grain swarms.
  The peel is a continuous texture chained (equal-power crossfades) from the steady, even stretch of ONE clean peel
  recording (its low band follows its crackle, so the warmth is the film's own body), plus a sparse, well-spaced tack
  tick (one clean one-shot at a time, >= 0.3 s apart). The payoff is the same film ripping fast (that recording's
  own fast-peel burst), so bed and payoff are one material.
- Warm, soft close-mic tone per sound BEFORE mixing: pitched down 2-7 semitones (a thicker, closer film), a proximity
  low shelf (+3..+6 dB at 220 Hz), a -6..-10 dB bell at 3.5 kHz, a -6..-9 dB high shelf at 7 kHz and a 6-11 kHz
  low-pass; a 1-4 ms raised-cosine attack rounds off each clip's first-millisecond spike.
- Static levels: each sound has one clip gain (its peak in dBFS, before master_v3's ~+3 dB normalization); the peel
  bed has one RMS level. No saturation, no soft clipping, no compressor, no bus limiter. raw.wav is plain gain (about
  -26 LUFS); master_v3.sh brings it to -16 LUFS (its limiter: <= 2 dB on a few payoff / fast-run peaks).
- Stereo: one-shots follow the on-screen position (|pan| <= .55, constant power + <= .35 ms ITD); the peel texture is a
  mid/side pair of two independent chains of the same recordings (side at -5 dB), so it is wide but centred.
- Sync: the 5 ms onset of every primary one-shot lands on round(t*48000) for its event time from events.json.
  master_v3.sh's alimiter delays by 95 samples (measured), so raw.wav is advanced by 95 samples (circularly, with a
  smooth 3 ms dip at the loop seam); build/stem_events.wav = primary contacts only, at their post-master position.
- Silence: digital zero between beats; the peel stops with a 60 ms fade at 9.28 (breath to 9.60).
- Deterministic (rng seed 303). The clip loops: overflow past 15 s is folded back onto the head.
"""
import json, os, sys
import numpy as np
import soundfile as sf
from scipy import signal

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'foley'))
import foley as F  # noqa: E402

ev = json.load(open(os.path.join(HERE, 'events.json')))
SR = F.SR; FPS, DUR = ev['fps'], ev['duration']
N = int(round(DUR * SR)); NT = N + 11 * SR
rng = np.random.default_rng(303)
U = lambda a=0.0, b=1.0: float(rng.uniform(a, b))
USED, LOG = set(), []
TARGET_LUFS = -16.0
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


def warm(x, shelf=5.0, bell=-8.0, hs=-6.0, cut=9000, hpf=45, bell2=0.0):
    """per-sound close-mic tone: proximity low shelf at 220 Hz, 3.5 kHz bell cut (+ optional 5.5 kHz bell), soft top.
    The clip is padded by 60 ms so filter tails are not truncated, then faded to true zero."""
    x = np.concatenate([np.asarray(x, np.float32), np.zeros(int(.06 * SR), np.float32)])
    x = hp(x, hpf, 2)
    if shelf: x = biq(x, 'low', 220, shelf)
    if bell: x = biq(x, 'peak', 3300, bell, .7)
    if bell2: x = biq(x, 'peak', 5500, bell2, 1.0)
    if hs: x = biq(x, 'high', 7000, hs)
    x = lp(x, cut, 2)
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


def db(v): return 10 ** (v / 20)


# ----------------------------------------------------------------------------------------------- buses
peel = np.zeros((2, NT), np.float32)       # the continuous peel (texture + body + tack ticks)
ev_bus = np.zeros((2, NT), np.float32)     # every contact (primary + body)
hits = np.zeros((2, NT), np.float32)       # primary contacts only (sync stem)
ONSETS = []                                # (t, beat) of every primary onset
SPOTS = []                                 # (clip, t, pan, peak_db, bus) placed after gain staging


def put(x, t, pan, peak_db, beat, primary=True, bus='ev'):
    """queue a processed clip; its gain sets its PEAK to peak_db in the final (post-master) domain."""
    x = np.asarray(x, np.float32)
    SPOTS.append((x / (np.abs(x).max() + 1e-12), t, float(np.clip(pan, -.55, .55)), peak_db, primary, bus))
    if primary:
        ONSETS.append((t % DUR, beat))


speed = np.array(ev['speed']); fpan = np.array(ev['front_pan'])
VMAX = float(speed[:int(ev['t_hold'] * FPS)].max())
def at_frame(arr, t): return float(np.interp((t * FPS) % len(arr), np.arange(len(arr)), arr))


# ----------------------------------------------------------------------------------------------- 1. the peel
# One continuous stream on an unrolled clock: it starts when the corner lifts (13.55), wraps through the loop seam and
# stops at the hold (15 + 9.28), with a 60 ms fade. Sources: the steady stretches of two clean peel recordings.
T0, T1 = ev['t_peel0'], DUR + ev['t_hold']; FADE_OUT = .06; PD = T1 + FADE_OUT - T0
# The steady, even stretch of tape_peel_tex_04 (a slow, continuous peel; its low band follows the crackle, so the warmth
# is the peel's own body, not handling rumble). Used at two pitches (-4 / -3 st) for variety. tape_peel_tex_03's steady
# stretch was rejected: 17-20 dB peak-to-loudness (spiky crackle) vs 12-13 dB here.
STEADY = [('tape_peel/tape_peel_tex_04.wav', 1.62, 3.55, -4.0), ('tape_peel/tape_peel_tex_04.wav', 1.62, 3.55, -3.0)]


def steady_sections():
    out = []
    for rel, a, b, st in STEADY:
        x = clean(rel)[int(a * SR):int(b * SR)]
        x = F._resample_len(x, 2 ** (-st / 12))
        out.append(x / (np.sqrt(np.mean(x ** 2)) + 1e-12))     # RMS-matched
    return out


SECT = steady_sections()


def chain(dur, seed):
    """a continuous texture of dur seconds: random 0.9-1.8 s sub-segments of the steady sections, 90 ms equal-power
    crossfades, gain +-1 dB each."""
    r = np.random.default_rng(seed); n = int(dur * SR); xf = int(.08 * SR)
    fin = np.sin(np.linspace(0, np.pi / 2, xf)).astype(np.float32); out = np.zeros(n + 3 * SR, np.float32); pos = 0
    while pos < n:
        s = SECT[int(r.choice(2, p=[.55, .45]))]
        L = int(r.uniform(.7, 1.6) * SR); L = min(L, len(s) - xf - 1); a = int(r.integers(0, len(s) - L))
        seg = s[a:a + L].copy() * db(r.uniform(-1, 1))
        seg[:xf] *= fin if pos else 1.0; seg[-xf:] *= fin[::-1]
        out[pos:pos + L] += seg; pos += L - xf
    return out[:n]


def vnorm(tau): return float(np.clip(np.interp((tau * FPS) % 900, np.arange(900), speed) / VMAX, 0, 1))


tt = T0 + np.arange(int(PD * SR)) / SR
v = np.array([vnorm(t) for t in tt[::480]]); v = np.interp(np.arange(len(tt)), np.arange(0, len(tt), 480)[:len(v)], v)
env = .72 + .25 * v ** .8                                # level follows the peel speed (fast run = full level)
env = np.convolve(env, np.ones(2400) / 2400, 'same')     # 50 ms smoothing
gin = np.clip((tt - T0) / .04, 0, 1); gout = np.clip(1 - (tt - T1) / FADE_OUT, 0, 1) ** 2
env *= gin * gout
env[-1] = 0

PEQ = dict(shelf=6, bell=-19, bell2=-11, hs=-10, cut=10000, hpf=150)   # dark, soft crackle with a whisper of top
mid = warm(chain(PD, 11), **PEQ)[:len(tt)] * env
side = warm(chain(PD, 12), **PEQ)[:len(tt)] * env * db(-5)
# pan with the peel front (constant power), M/S -> L/R
pn = np.array([at_frame(fpan, t) for t in tt[::480]]); pn = np.interp(np.arange(len(tt)), np.arange(0, len(tt), 480)[:len(pn)], pn) * .7
ang = (pn + 1) * np.pi / 4
i0 = int(round(T0 * SR))
peel[0, i0:i0 + len(tt)] += (mid + side) * np.cos(ang) * np.sqrt(2) / 2
peel[1, i0:i0 + len(tt)] += (mid - side) * np.sin(ang) * np.sqrt(2) / 2
LOG.append(('peel 13.55-15 & 0-9.28 (loops)', None, 'tape_peel_tex_04 steady stretches (-4 / -3 st), two independent chains as mid/side'))

# sparse tack ticks riding on the peel: one clean one-shot at a time, >= .3 s apart, never near a bubble / medallion
EVT = [b['t'] for b in ev['bubbles']] + list(ev['med_t'])
TACK = ['tape_peel/tape_peel_18.wav', 'tape_peel/tape_peel_16.wav', 'tape_peel/tape_peel_11.wav',
        'tape_peel/tape_peel_12.wav', 'tape_peel/tape_peel_20.wav', 'tape_peel/tape_peel_06.wav']
tau = T0 + .35; n_tack = 0; cyc = []
while tau < T1 - .15:
    vv = vnorm(tau); tau += U(.75, 1.25) / (1.1 + 2.2 * vv)
    if tau >= T1 - .15 or min(abs(((tau - e + DUR / 2) % DUR) - DUR / 2) for e in EVT) < .22:
        continue
    if not cyc:
        cyc = [TACK[i] for i in rng.permutation(len(TACK))]
    x = soft_attack(warm(pitch(clean(cyc.pop()), U(-6, -4)), shelf=5, bell=-10, hs=-8, cut=7000, hpf=90, bell2=-4), 2)
    put(x, tau, at_frame(fpan, tau) * .7 + U(-.12, .12), -14 + 3 * vv + U(-1.5, 1.5), 'tack', primary=False, bus='peel')
    n_tack += 1
LOG.append(('tack ticks on the peel', None, f'{n_tack} single tape_peel one-shots (18/16/11/12/20/06, -4..-6 st)'))

# a -7 dB duck on the peel around bubbles / medallion (15 ms before, back over 160 ms): each pop sits in its own space
duck = np.ones(NT, np.float32); DK = db(-15)   # deeper since Dec 16: owner wants the bubbles heard
for te in EVT:
    for base in (te, te + DUR):
        a = int((base - .025) * SR)
        seg = np.concatenate([np.linspace(1, DK, int(.01 * SR)), np.full(int(.04 * SR), DK), np.linspace(DK, 1, int(.16 * SR))])
        duck[a:a + len(seg)] = np.minimum(duck[a:a + len(seg)], seg)

# ----------------------------------------------------------------------------------------------- 2. bubbles
# trapped air under the film flattens as the peel line reaches it: a soft, round pop (small blister pops pitched down
# 5-7 st, warm) + one quiet low body (a small soft thud). Level and pitch follow the bubble size s.
POPS = ['pop_small/pop_small_10.wav', 'pop_small/pop_small_05.wav', 'pop_small/pop_small_02.wav',
        'pop_small/pop_small_09.wav', 'pop_small/pop_small_04.wav', 'pop_small/pop_small_01.wav',
        'pop_small/pop_small_08.wav', 'pop_small/pop_small_11.wav', 'pop_small/pop_small_06.wav',
        'pop_small/pop_small_07.wav']   # 12 small bubbles since Dec 16 (owner wanted more): 10 distinct pops + pitch by size
BODS = ['soft_thud/soft_thud_10.wav', 'soft_thud/soft_thud_14.wav', 'soft_thud/soft_thud_09.wav', 'soft_thud/soft_thud_13.wav']
small = [b for b in ev['bubbles'] if not b['big']]
for k, b in enumerate(small):
    t, s, pn_ = b['t'], b['s'], b['pan']
    rel = POPS[k % len(POPS)]; brel = BODS[k % len(BODS)]
    x = soft_attack(warm(pitch(clean(rel), -5 - 1.2 * (s - .77)), shelf=6, bell=-10, hs=-9, cut=7000, hpf=120, bell2=-5), 1.5)
    put(x, t, pn_, -1.5 + 3 * (s - .77), 'bubble')
    y = soft_attack(warm(pitch(clean(brel), -3), shelf=3, bell=-6, hs=-6, cut=1500, hpf=50), 3)
    put(y, t + .004, pn_, -9 + 3 * (s - .77), 'bubble', primary=False)
    LOG.append(('bubble', t, f'{rel.split("/")[1][:-4]} (pitched) + {brel.split("/")[1][:-4]} body'))
bb = [b for b in ev['bubbles'] if b['big']][0]
x = soft_attack(warm(pitch(clean('pop_small/pop_small_12.wav'), -7), shelf=6, bell=-10, hs=-9, cut=6500, hpf=90, bell2=-5), 2)
put(x, bb['t'], bb['pan'], -9.5, 'big bubble')
y = soft_attack(warm(pitch(clean('soft_thud/soft_thud_07.wav'), -2), shelf=4, bell=-6, hs=-6, cut=1200, hpf=40), 3)
put(y, bb['t'] + .003, bb['pan'], -12, 'big bubble', primary=False)
LOG.append(('big bubble', bb['t'], 'pop_small_12 (-7 st) + soft_thud_07 body'))

# ----------------------------------------------------------------------------------------------- 3. medallion
# the peel line climbs onto / off the raised brass disc: a firm tack click + a very muted, low brass knock under it
for t, (a, m) in zip(ev['med_t'], [('tape_peel/tape_peel_18.wav', 'metal_knock_soft/metal_knock_soft_17.wav'),
                                     ('tape_peel/tape_peel_16.wav', 'metal_knock_soft/metal_knock_soft_14.wav')]):
    p_ = at_frame(fpan, t) * .6 + .05
    x = soft_attack(warm(pitch(clean(a), -3), shelf=6, bell=-9, hs=-8, cut=8000, hpf=90, bell2=-4), 1.5)
    put(x, t, p_, -7.5, 'medallion')
    y = soft_attack(trim(warm(pitch(clean(m), -2), shelf=3, bell=-8, hs=-9, cut=2200, hpf=60), .25), 2)
    put(y, t + .002, p_, -15, 'medallion', primary=False)
    LOG.append(('medallion', t, f'{a.split("/")[1][:-4]} (-3 st) + {m.split("/")[1][:-4]} body (LP 2.2 kHz)'))

# ----------------------------------------------------------------------------------------------- 4. PAYOFF 9.60
# the roll lets go and the last strip rips off in 4 frames: the SAME film as the peel bed, ripping fast - the loud,
# full, fast-peel burst of tape_peel_tex_04 (3.859-4.20 s, its strongest 0.34 s), pitched -4 st like the bed, so the
# payoff is the peel itself letting go (dense, 0.44 s, a warm thick rrrip rather than one bright spike) + a deep, soft
# thud as its body (the slab's weight under the film).
TR, rp = ev['t_rel'], ev['release_pan']
RIP = 'tape_peel/tape_peel_tex_04.wav'
r0 = int(round(3.859 * SR))                                # the rip's main transient
x = clean(RIP)[r0 - F.ONSET:int(4.20 * SR)].copy()
x[:F.ONSET] *= (.5 - .5 * np.cos(np.linspace(0, np.pi, F.ONSET))).astype(np.float32)   # 5 ms fade-in up to the onset
x = trim(x, len(x) / SR, .04)
x = soft_attack(warm(pitch(x, -4), shelf=6, bell=-14, hs=-9, cut=10000, hpf=70, bell2=-8), 3)
put(x, TR, rp, -5.0, 'PAYOFF')
y = soft_attack(warm(pitch(clean('soft_thud/soft_thud_12.wav'), 0), shelf=3, bell=0, hs=-6, cut=900, hpf=32), 4)
put(y, TR + .006, rp * .5, -6.0, 'PAYOFF', primary=False)
LOG.append(('PAYOFF', TR, 'tape_peel_tex_04 fast-rip burst 3.859-4.20 s (-4 st, warm) + soft_thud_12 body'))

# the released roll lands off-frame right at 9.95: a soft, round thud + a quiet film crinkle under it
TRL = ev['t_roll_land']
x = soft_attack(warm(pitch(clean('soft_thud/soft_thud_08.wav'), -1), shelf=3, bell=-6, hs=-6, cut=3000, hpf=45), 3)
put(x, TRL, .55, -9, 'roll lands')
y = soft_attack(warm(pitch(clean('rustle_plastic/rustle_plastic_15.wav'), -4), shelf=4, bell=-10, hs=-9, cut=3500, hpf=100), 4)
put(y, TRL + .006, .5, -19, 'roll lands', primary=False)
LOG.append(('roll lands off-frame', TRL, 'soft_thud_08 + rustle_plastic_15 body (-4 st)'))

# ----------------------------------------------------------------------------------------------- 5. dowel taps
# a wooden dowel on bare lacquer: a round, hollow "tok" (wood tap pitched down 2 st, warm) + a low wood body
for k, tp in enumerate(ev['taps']):
    a, b = [('wood_tap/wood_tap_19.wav', 'wood_tap/wood_tap_15.wav'), ('wood_tap/wood_tap_03.wav', 'wood_tap/wood_tap_15.wav')][k]
    x = soft_attack(warm(pitch(clean(a), -2 + .7 * k), shelf=5, bell=-8, hs=-8, cut=8000, hpf=60), 1.2)
    put(x, tp['t'], tp['pan'], -7 - .5 * k, 'dowel tap')
    y = soft_attack(warm(pitch(clean(b), -1 + .7 * k), shelf=3, bell=-6, hs=-6, cut=1500, hpf=45), 2)
    put(y, tp['t'] + .002, tp['pan'], -12, 'dowel tap', primary=False)
    LOG.append(('dowel tap', tp['t'], f'{a.split("/")[1][:-4]} + {b.split("/")[1][:-4]} body'))

# ----------------------------------------------------------------------------------------------- 6. the reset
TF, TL, TL1, lpn = ev['t_fall'], ev['t_land'], ev['t_land1'], ev['land_pan']
# fresh film floats down: a faint, soft rustle (one clean crinkle texture, pitched down), its level
# following the fall (LP 2 kHz), faded in over 150 ms and gone 25 ms before the landing
FLUT = 'rustle_plastic/rustle_plastic_tex_04.wav'   # critic fix: plastic bag (tex_02 crinkle had 8 spikes/s over 8x)
fl = F._resample_len(clean(FLUT), 2 ** (3 / 12)); fa = np.nonzero(np.abs(fl) > 1e-4)[0]
n_f = int((TL - .025 - TF - .1) * SR); s0 = int(fa[0] + .1 * SR)
fseg = warm(fl[s0:s0 + n_f], shelf=5, bell=-10, hs=-10, cut=2000, hpf=80)[:n_f]
u = np.linspace(0, 1, n_f); fseg *= (np.sin(np.pi * np.clip(u * 1.1, 0, 1)) ** 1.5 * .8 + .2) * np.clip(u / (.15 / ((TL - TF) - .125)), 0, 1)
fseg *= np.clip((1 - u) / (.05 / ((TL - TF) - .125)), 0, 1)
fseg = fseg / (np.sqrt(np.mean(fseg ** 2)) + 1e-12)
FLUT_RMS_DB = -31.0
fidx = int(round((TF + .1) * SR))
# landing: a soft, broad film-on-lacquer thud + a quiet crinkle as the sheet lies flat
x = soft_attack(warm(pitch(clean('soft_thud/soft_thud_13.wav'), -1), shelf=4, bell=-6, hs=-6, cut=3000, hpf=45), 3)
put(x, TL, lpn, -9, 'film lands')
y = soft_attack(warm(pitch(clean('rustle_plastic/rustle_plastic_12.wav'), -5), shelf=4, bell=-9, hs=-8, cut=4500, hpf=100), 2)
put(y, TL + .006, lpn, -19, 'film lands', primary=False)
# air squeezing out to the edges (13.05-13.50): the same soft crinkle texture, much quieter, easing off as the sheet
# settles (a continuous whisper, no isolated ticks in the near-silence)
n_s = int((TL1 - .05 - TL - .03) * SR); s1 = int(fa[0] + 1.6 * SR)
sseg = warm(fl[s1:s1 + n_s], shelf=5, bell=-10, hs=-10, cut=1500, hpf=100)[:n_s]
us = np.linspace(0, 1, n_s); sseg *= np.clip(us / .12, 0, 1) * (1 - us) ** 1.5
sseg = sseg / (np.sqrt(np.mean(sseg ** 2)) + 1e-12)
SETTLE_RMS_DB = -38.0
# the corner curls up and the peel restarts: one clean tack lift
x = soft_attack(warm(pitch(clean('tape_peel/tape_peel_20.wav'), -3), shelf=5, bell=-9, hs=-8, cut=7000, hpf=70), 1.5)
put(x, T0, at_frame(fpan, T0 + .2) * .7, -9, 'corner lifts')   # critic fix: on t_peel0 (was +20 ms, 1.2 frames late)
LOG.append(('film floats down', TF, 'rustle_plastic_tex_04 (-3 st, LP 2 kHz), faint'))
LOG.append(('film lands', TL, 'soft_thud_13 + rustle_plastic_12 body; a faint rustle_plastic_tex_04 settle whisper to 13.50'))
LOG.append(('corner lifts / peel restarts', T0, 'tape_peel_20 (-3 st) + the peel texture'))


# ----------------------------------------------------------------------------------------------- gain staging
def fold(b):
    o = b[:, :N].copy(); k = NT - N
    o[:, :k] += b[:, N:N + k]
    return o


def lufs(x):
    """BS.1770-4 integrated loudness (48 kHz K-weighting, 400 ms blocks, -70 / -10 gates)."""
    y = signal.lfilter([1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, 0.73248077421585], x, axis=1)
    y = signal.lfilter([1, -2, 1], [1, -1.99004745483398, 0.99007225036621], y, axis=1)
    B, H = int(.4 * SR), int(.1 * SR)
    z = np.array([(y[:, i:i + B] ** 2).mean(1).sum() for i in range(0, y.shape[1] - B, H)])
    lk = -0.691 + 10 * np.log10(z + 1e-20); z = z[lk > -70]
    z = z[-0.691 + 10 * np.log10(z) > -0.691 + 10 * np.log10(z.mean()) - 10]
    return -0.691 + 10 * np.log10(z.mean())


def render(pg):
    """the whole mix in the final (post-master) domain: every clip's peak is set to its stated dBFS; the peel's level
    (pg, its RMS in dBFS) is solved so the whole mix reads -16 LUFS, i.e. master_v3.sh applies ~0 dB to these levels."""
    pe = peel.copy(); ev_ = np.zeros_like(peel); hi = np.zeros_like(peel)
    pe *= db(pg) / (np.sqrt(np.mean(pe[:, pe.any(0)] ** 2)) + 1e-12)
    for x, t, pn_, pk, prim, bus in SPOTS:
        F.place_sample(pe if bus == 'peel' else ev_, x, t, pn_, db(pk))
        if prim:
            F.place_sample(hi, x, t, pn_, db(pk))
    fl_ = np.zeros_like(peel); F.place_sample(fl_, np.concatenate([np.zeros(F.ONSET, np.float32), fseg]), TF + .1, lpn, db(FLUT_RMS_DB))
    F.place_sample(fl_, np.concatenate([np.zeros(F.ONSET, np.float32), sseg]), TL + .03, lpn - .1, db(SETTLE_RMS_DB))
    pe = fold(pe * duck[None, :])
    return pe + fold(ev_) + fold(fl_), fold(hi)


PG = float(os.environ.get('PEEL_DB', -21.0))               # the peel's RMS: soft, under the contacts
fin, stem = render(PG)
G2 = TARGET_LUFS - lufs(fin); fin *= db(G2); stem *= db(G2)   # = what master_v3.sh will do (before its limiter)
print(f'master_v3 gain over the stated levels: {G2:+.2f} dB')
pk = 20 * np.log10(np.abs(fin).max())
print(f'final domain: {lufs(fin):.2f} LUFS, peel RMS {PG:.1f} dBFS, sample peak {pk:.1f} dBFS (limiter ceiling -4), '
      f'{(np.abs(fin) > db(-4)).sum()} samples over the ceiling')
w = SR // 10; m = (fin[0] + fin[1]) / 2; r = np.sqrt(np.convolve(m ** 2, np.ones(w) / w, 'same'))
pw = slice(int((ev['t_rel'] - .05) * SR), int((ev['t_rel'] + .35) * SR)); o = r.copy(); o[pw] = 0
print(f'payoff 100 ms RMS {20 * np.log10(r[pw].max()):.1f} dBFS vs loudest other {20 * np.log10(o.max()):.1f} dBFS at {np.argmax(o) / SR:.2f} s')

RAW_DB = -10.0                                            # raw.wav sits 10 dB under the final level (plain gain)
raw = fin * db(RAW_DB)
raw[np.abs(raw) < 1e-8] = 0                               # true zero between events
MD = MASTER_DELAY; f3 = int(.003 * SR); dip = np.ones(N, np.float32)
dip[N - f3:] = np.cos(np.linspace(0, np.pi / 2, f3)) ** 2; dip[:MD] = 0; dip[MD:MD + f3] = np.sin(np.linspace(0, np.pi / 2, f3)) ** 2
raw = np.roll(raw * dip, -MD, axis=1)                     # advanced: after master_v3.sh's 95-sample delay it is sample-locked
os.makedirs(os.path.join(HERE, 'build'), exist_ok=True)
sf.write(os.path.join(HERE, 'build', 'raw.wav'), raw.T, SR, subtype='PCM_24')
sf.write(os.path.join(HERE, 'build', 'stem_events.wav'), stem.T, SR, subtype='PCM_24')
np.savez(os.path.join(HERE, 'build', 'primaries.npz'), **{f'p{i:02d}': x for i, (x, t, pn_, pk_, prim, bus) in
         enumerate(SP for SP in SPOTS if SP[4])}, t=np.array([SP[1] % DUR for SP in SPOTS if SP[4]]))
json.dump(dict(onsets=sorted(ONSETS), used=sorted(USED), log=LOG), open(os.path.join(HERE, 'build', 'foley_used.json'), 'w'), indent=1)
print(f'clean files used: {len(USED)}; wrote build/raw.wav')
