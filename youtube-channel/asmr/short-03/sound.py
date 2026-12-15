"""Close-mic ASMR soundtrack for short-03 (peeling the factory film off a lacquered slab), built from events.json.

Palette (sound bible: dark, close, dry, every contact audible):
- the peel: sticky tack micro-ticks whose density follows the peel-front speed, a low film rustle, and the odd
  larger adhesive release; it travels with the peel front across the stereo field (left -> right, one slow sweep)
- trapped bubbles: tiny soft 'tik' releases; the big one swells and pops loose with a small airy pop
- the medallion edge: a double tack click as the film climbs onto and off the raised brass
- the breath: 0.3 s of near-silence while the film clings to its last corner
- PAYOFF: the last corner lets go (crisp tack snap with a 150-500 Hz body) and the sheet whips up and away
- two soft wooden-dowel taps on the lacquer (modal, 6 kHz low-pass, different pitch)
- the reset: a new film floats down (soft air) and lands with a rubbery flap, air squeezing out to the edges
- a seamless 'studio air' room-tone bed under everything (identical at the loop point)
"""
import json, os, sys
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from synth import *  # noqa

HERE = os.path.dirname(os.path.abspath(__file__))
ev = json.load(open(os.path.join(HERE, 'events.json')))
FPS, DUR = ev['fps'], ev['duration']
mix = Mix(DUR)
BED_DB = 37
BUBG = .065   # round 4: -2.8 dB, the tiks now sit under the bus limiter instead of being shaved by it
MEDG = .09            # medallion double tack (beat events sit well under the payoff)
CRACKLE, RUSTLE = 420, 1.1
BEDG = 10 ** (-2 / 20)   # round 4: the peel bed sits 2 dB lower (crackle + rustle), the limiter threshold stays put
N = mix.n
speed = np.array(ev['speed']); vmax = speed[:int(ev['t_hold'] * FPS)].max()
fpan = np.array(ev['front_pan'])
def at_frame(arr, t): return float(np.interp(t * FPS, np.arange(len(arr)), arr))
def vary(x, cents=6): return x * U(1 - cents / 100, 1 + cents / 100)

# ---------- 1. the peel: tack ticks + rustle, density follows the peel speed ----------
tt = np.arange(N) / SR
vn = np.clip(np.interp(tt * FPS, np.arange(len(speed)), speed) / vmax, 0, 1).astype(np.float32)
gate = np.ones(N, np.float32)
gate[(tt > ev['t_hold'] + .02) & (tt < ev['t_rel'])] = 0          # the breath: the film clings, nothing moves
gate[(tt >= ev['t_rel']) & (tt < ev['t_land1'])] = 0              # film is off / landing (its own sounds)
_gk = np.hanning(secs(.04)).astype(np.float32); gate = np.convolve(gate, _gk / _gk.sum(), 'same').astype(np.float32)   # 40 ms soft edges, no step clicks
vg = vn * gate
# a gentle sidechain-style duck (-4.5 dB) on the peel texture: 20 ms before each bubble / medallion event, recovering over
# 120 ms. The events win their contrast from their own shaped body, not from carved silence (the breath is the only dropout).
duck = np.ones(N, np.float32)
DK = 10 ** (-4.5 / 20)
for te in [b['t'] for b in ev['bubbles']] + list(ev['med_t']):
    a = secs(te - .02); r0 = secs(.012); r1 = secs(.12)
    seg = np.concatenate([np.linspace(1, DK, r0), np.full(secs(.03), DK), DK + (1 - DK) * (1 - np.exp(-np.linspace(0, 4, r1)))]).astype(np.float32)
    a0 = max(0, a - r0); n_ = min(len(seg), N - a0); duck[a0:a0 + n_] = np.minimum(duck[a0:a0 + n_], seg[:n_])

def peel_texture():
    """film peel = a dense, fine tack crackle (merging into a rasp at speed) + a few larger releases + a low rustle."""
    out = np.zeros(N + secs(.05), np.float32); i = 0
    while i < N:
        v = vg[i]; rate = CRACKLE * v ** 1.3 + (110 if v > 0 else 0)
        i += int(rng.exponential(1 / max(rate, 1)) * SR) + 1
        if i >= N or vg[i] <= 0: continue
        v = vg[i]; big = U() < .018
        a = (U(.05, .075) if big else U(.03, .075)) * (.85 - .3 * v)   # denser crackle, smaller grains: keeps the fast peel off the limiter
        r = ring(U(520, 1300) if big else U(850, 3600), U(.0015, .003) if big else U(.00025, .0011), a)
        c = click(.0006, 700, 6500, a * .22); m = min(len(r), len(c)); r[:m] += c[:m]
        out[i:i + len(r)] += r[:len(out) - i]
    flutter = np.clip(1 + .6 * lp(noise(N), 9, 2) * 30, .3, 1.45).astype(np.float32)
    rustle = (bp(noise(N, 'pink'), 220, 1500) * RUSTLE * vg ** .55 * (1.1 - .25 * vg) + bp(noise(N), 1500, 3800) * RUSTLE * .05 * vg) * flutter
    body = lp(noise(N), 260) * vg * .3                         # the film's soft stretch, low
    fast = 1 - .38 * vg ** 3                                   # round 4: the 9.0 s fast run eases ~4 dB at full speed (was riding the limiter)
    return (lp(out[:N], 3500) + rustle + body) * duck * fast
pan_t = lambda t: float(np.clip(at_frame(fpan, t), -.95, .95))
for side in (-1, 1):
    place_moving(mix, peel_texture(), 0, lambda t, s=side: pan_t(t) + .12 * s, gain=.45 * BEDG)

# ---------- 2. trapped bubbles (rounded 'tik's: low crest factor so they read without hitting the limiter) ----------
def vnow(t): return float(np.interp(t * FPS, np.arange(len(speed)), speed)) / vmax
def soft_tik(f, size, amp):
    """a rounded release tick: a 500-900 Hz body ring with a 3-5 ms attack carries it (contrast by shape, not by ducking)."""
    n = secs(.12); x = np.zeros(n, np.float32); tt_ = t_axis(n)
    att = np.minimum(1, tt_ / U(.003, .005))
    bb = bubble(vary(f, 12), .008 * size, amp=.12); x[:len(bb)] += bb[:n] * att[:len(bb)]
    bd = ring(U(500, 900), .03 * size, .62); x[:len(bd)] += bd[:n] * att[:len(bd)]
    x += bp(noise(n), 400, 2400) * np.exp(-tt_ / (.02 * size)) * att * .14
    return lp(x, 4800) * amp
for b in ev['bubbles']:
    t, p = b['t'], b['pan']
    if b['big']:
        n = secs(.45); swell = bp(noise(n), 300, 1400) * np.linspace(0, 1, n) ** 2 * .05       # the film tightening as it swells
        place(mix, swell, t - .45, p)
        x = soft_tik(700, 2.0, 1.0)
        air = bp(noise(secs(.06)), 500, 2400) * np.exp(-t_axis(secs(.06)) / .02) * .3; x[:len(air)] += air[:len(x)]
        place(mix, x, t, p, BUBG * .7 * (1 + .4 * vnow(t)))
    else:
        place(mix, soft_tik(U(1400, 1900), U(.9, 1.15), 1.0), t, p, BUBG * U(.85, 1.0) * (1 + .4 * vnow(t)))

# ---------- 3. the film climbing onto / off the brass medallion ----------
for k, t in enumerate(ev['med_t']):
    p = at_frame(fpan, t) * .6
    for j in range(2):
        x = soft_tik(U(1100, 1500), .8, 1.0)
        place(mix, x, t + j * .028, p, MEDG * (.9 - .3 * j) * (1 + .4 * vnow(t)))

# ---------- 4. PAYOFF: the roll lets go and rips across the last strip in 4 frames ----------
TR, rp, TRU = ev['t_rel'], ev['release_pan'], ev['t_rush']
pay = Mix(DUR)                      # the payoff has its own bus (it is not peak-limited)
PG = .05   # payoff level: the loudest moment, 4-5 dB over the beat events (tuned against the mastered event RMS)
n = secs(.2); x = np.zeros(n, np.float32)
c = click(.0012, 900, 9500, .14); x[:len(c)] += c                                # the crisp tack snap: a fast onset that passes the master compressor
ta = np.minimum(1, t_axis(n) / .008)
for f, tau, a in [(U(1050, 1250), .012, .22), (U(1900, 2250), .007, .13), (U(2900, 3300), .004, .07)]:
    r = ring(f, tau, a); x[:len(r)] += r[:n]
x = np.concatenate([x, np.zeros(secs(.6) - n, np.float32)]); n = len(x)      # .6 s buffer: the body ring decays fully (no truncation click)
ta = np.minimum(1, t_axis(n) / .008)
f0 = U(240, 290)
body = ring(f0, .11, .62, partials=((1, 1), (1.37, .55), (2.09, .3)))            # inharmonic, detuned partials: a dull wooden body, not a 'boop'
b2 = ring(f0 * 1.013, .1, .62 * .6); body[:len(b2)] += b2                                         # a slightly detuned twin (slow beating)
x[:len(body)] += body[:n] * ta[:len(body)]
bt = t_axis(n); x += bp(noise(n), 150, 500) * np.exp(-bt / .08) * ta * .9       # band-passed noise body, ~80 ms decay
body2 = ring(U(420, 480), .06, .5); x[:len(body2)] += body2[:n] * ta[:len(body2)]
rip = micro(TRU + .05, 9000, 600, 3600, (.0003, .0012), .55, lambda u: (.35 + .65 * np.minimum(1, u * 6)) * (1 - u) ** .6)   # the last strip tearing loose
x[:len(rip)] += lp(rip, 6500) * 3.2
rr = (bp(noise(secs(TRU + .1), 'pink'), 250, 2600) * np.sin(np.pi * np.linspace(0, 1, secs(TRU + .1))) ** .35 * 1.6)   # the dense rush of film onto the roll (sustained, low crest)      # the rush of film onto the roll
x[:len(rr)] += rr
fo = secs(.025); x[-fo:] *= (.5 + .5 * np.cos(np.linspace(0, np.pi, fo))).astype(np.float32)   # 25 ms raised-cosine fade-out
place(pay, lp(x, 10000), TR, rp, 2.8 * PG)
whip_n = secs(.36); wt = t_axis(whip_n)
whip = (lp(noise(whip_n), 1600) * np.minimum(1, wt / .01) * np.exp(-wt / .11) * .5
        + bp(noise(whip_n), 320, 1300) * (.6 + .4 * np.sin(2 * np.pi * 17 * wt)) * np.exp(-wt / .09) * .3)
place_moving(pay, whip, TR + TRU * .5, lambda t: rp + .5 * min(1, t / .2), gain=2.2 * PG)
crk = micro(.28, 650, 900, 3400, (.0003, .0012), .2, lambda u: (1 - u) ** 2)
place_wide(pay, lambda: lp(crk, 6000), TR + .01, rp, .6 * PG, .2)

# ---------- 4b. the released roll flies out frame-right and lands just off-frame ----------
TRL = ev['t_roll_land']
n = secs(TRL - TR); wt = t_axis(n)
air = lp(noise(n, 'pink'), 900) * np.clip(np.sin(np.pi * wt / (n / SR)), 0, 1) ** 1.5 * (.7 + .3 * np.sin(2 * np.pi * 11 * wt)) * .08
place_moving(mix, air, TR + .06, lambda t: min(.95, rp + .3 + t * 1.5), gain=1.0)
n = secs(.4); lt = t_axis(n)
flop = lp(noise(n), 800) * np.exp(-lt / .025) * .45 + bp(noise(n, 'pink'), 300, 1600) * np.exp(-lt / .1) * .12 * (.7 + .3 * np.sin(2 * np.pi * 13 * lt))
flop += micro(.4, 240, 700, 2400, (.0003, .001), .07, lambda u: (1 - u) ** 2)
place(mix, lp(flop, 3000), TRL, .95, .16)

# ---------- 5. two soft wooden-dowel taps on the lacquer (different pitch) ----------
for k, tp in enumerate(ev['taps']):
    f0 = (1160, 1290)[k] * U(.98, 1.02); n = secs(.12); x = np.zeros(n, np.float32)
    c = click(.0028, 300, 4500, .09); c = c * np.minimum(1, t_axis(len(c)) / .0012); x[:len(c)] += lp(c, 3000)   # softened onset (no click-scan spike)
    ta = np.minimum(1, t_axis(n) / .003)                                              # soft mallet: 3 ms attack
    r = ring(f0, .017, .5, partials=((1, 1), (2.31, .32), (3.93, .12))); x[:len(r)] += r[:n] * ta[:len(r)]
    b = ring(f0 * .27, .03, .45); x[:len(b)] += b[:n] * ta[:len(b)]
    th = thump(260, 190, .03, .18); x[:len(th)] += th[:n] * ta[:len(th)]
    place(mix, lp(x, 6000), tp['t'], tp['pan'], (.062, .056)[k])
    hn = secs(.32); ht = np.linspace(0, 1, hn, dtype=np.float32)
    hand = lp(noise(hn, 'pink'), 700) * np.sin(np.pi * ht) ** 2 * .05 + micro(.32, 40, 500, 1500, (.0004, .0015), .02, lambda u: np.sin(np.pi * u))
    place(mix, hand, tp['t'] - .33, tp['pan'] - .15, 1.0)

# ---------- 6. the reset: a new film floats down and settles (the softest contact in the short) ----------
TF, TL, TL1, lpn = ev['t_fall'], ev['t_land'], ev['t_land1'], ev['land_pan']
fn = secs(TL - TF); ft = np.linspace(0, 1, fn, dtype=np.float32)
fall = lp(noise(fn, 'pink'), 1200) * (np.clip(np.sin(np.pi * ft), 0, 1) ** 1.5) * (.6 + .4 * np.sin(2 * np.pi * 3.3 * ft * (TL - TF))) * .04
place_wide(mix, lambda: fall * U(.9, 1.1), TF, lpn, 1.0, .25)
n = secs(.16); lt = t_axis(n)
flap = lp(lp(noise(n), 800) * np.exp(-lt / .03) * .6, 800)
place(mix, flap, TL, lpn, .1)
sq_n = secs(TL1 - TL + .08); st = np.linspace(0, 1, sq_n, dtype=np.float32)
squeeze = lambda: bp(noise(sq_n), 450, 1800) * np.clip(np.sin(np.pi * st), 0, 1) ** .7 * .1 + micro(TL1 - TL + .08, 150, 800, 2400, (.0003, .001), .1, lambda u: 1 - u)
place_wide(mix, squeeze, TL + .005, lpn, .25, .6)
# the far edge curls up into a new roll as the peel restarts: a short tacky lift
place(mix, lp(micro(.35, 160, 900, 3200, (.0003, .001), .14, lambda u: np.sin(np.pi * u) ** .6), 4500), ev['t_peel0'], at_frame(fpan, ev['t_peel0'] + .2), .22)

# ---------- bus peak control: transients on the texture/event bus are held ~12.5 dB over its own loudness ----------
# The master chain compresses the (loud, sustained) payoff ~8 dB more than short transients, so without this a tap or a
# crackle spike would tie the payoff at the limiter. This only shaves rare spikes (look-ahead gain, linked L/R, 40 ms release).
from scipy.ndimage import maximum_filter1d, minimum_filter1d, uniform_filter1d
def bus_limit(L, R, thr, look=.0025, rel=.04):
    env = maximum_filter1d(np.maximum(np.abs(L), np.abs(R)), secs(look) * 2 + 1)
    g = np.minimum(1, thr / (env + 1e-12)); g = minimum_filter1d(g, secs(rel)); g = uniform_filter1d(g, secs(look) * 2 + 1)
    return L * g, R * g, float((g < .89).mean())   # share of time with more than 1 dB of gain reduction
def gated_level(L, R):   # BS.1770-style gated mean-square level (dBFS, unweighted) of a bus
    m = (L + R) / 2; b = secs(.4); h = b // 4
    ms = np.array([np.mean(m[i:i + b] ** 2) for i in range(0, len(m) - b, h)]); ms = ms[ms > 10 ** (-70 / 10)]
    ms = ms[ms > ms.mean() * 10 ** (-10 / 10)]; return 10 * np.log10(ms.mean())
Lb = gated_level(mix.L, mix.R)
mix.L, mix.R, frac = bus_limit(mix.L, mix.R, 10 ** ((Lb + 12.5) / 20) / BEDG)   # threshold referenced to the pre-cut bed   # transients <= ~12.5 dB over the bed loudness
print(f'bus limiter active on {frac * 100:.2f}% of samples')
mix.L += pay.L; mix.R += pay.R

# ---------- tiny dry room, close-mic warmth, then the seamless room-tone bed ----------
mix.reverb(mix=.05, tau=.025, length=.25)
warmth(mix, .3)
seg = slice(secs(3), secs(9.2)); ref = float(np.sqrt(np.mean(((mix.L[seg] + mix.R[seg]) / 2) ** 2)))
BED = ref * 10 ** (-BED_DB / 20)     # relative to the peel's average level; lands near -58 dBFS RMS after mastering
bl, br = loop_bed(DUR, BED)
mix.L += bl; mix.R += br
os.makedirs(os.path.join(HERE, 'build'), exist_ok=True)
mix.write(os.path.join(HERE, 'build', 'raw.wav'))
print('wrote build/raw.wav')
