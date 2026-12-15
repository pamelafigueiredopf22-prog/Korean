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
BUBG = .28
CRACKLE, RUSTLE = 420, 1.1
N = mix.n
speed = np.array(ev['speed']); vmax = speed.max()
fpan = np.array(ev['front_pan'])
def at_frame(arr, t): return float(np.interp(t * FPS, np.arange(len(arr)), arr))
def vary(x, cents=6): return x * U(1 - cents / 100, 1 + cents / 100)

# ---------- 1. the peel: tack ticks + rustle, density follows the peel speed ----------
tt = np.arange(N) / SR
vn = np.clip(np.interp(tt * FPS, np.arange(len(speed)), speed) / vmax, 0, 1).astype(np.float32)
gate = np.ones(N, np.float32)
gate[(tt > ev['t_hold'] + .02) & (tt < ev['t_rel'])] = 0          # the breath: the film clings, nothing moves
gate[(tt >= ev['t_rel']) & (tt < ev['t_land1'])] = 0              # film is off / landing (its own sounds)
vg = vn * gate
# duck the peel texture 7 dB from 40 ms before to 80 ms after every bubble / medallion event, so each one reads
duck = np.ones(N, np.float32)
for te in [b['t'] for b in ev['bubbles']] + list(ev['med_t']):
    a, b = secs(te - .15), secs(te + .1); r = secs(.03)
    duck[max(0, a - r):a] = np.minimum(duck[max(0, a - r):a], np.linspace(1, .32, len(duck[max(0, a - r):a])))
    duck[a:b] = .32; duck[b:b + r] = np.minimum(duck[b:b + r], np.linspace(.32, 1, len(duck[b:b + r])))

def peel_texture():
    """film peel = a dense, fine tack crackle (merging into a rasp at speed) + a few larger releases + a low rustle."""
    out = np.zeros(N + secs(.05), np.float32); i = 0
    while i < N:
        v = vg[i]; rate = CRACKLE * v ** 1.3 + (110 if v > 0 else 0)
        i += int(rng.exponential(1 / max(rate, 1)) * SR) + 1
        if i >= N or vg[i] <= 0: continue
        v = vg[i]; big = U() < .018
        a = (U(.1, .16) if big else U(.03, .11)) * (.62 + .38 * v)
        r = ring(U(520, 1300) if big else U(850, 3600), U(.0015, .003) if big else U(.00025, .0011), a)
        c = click(.0006, 700, 6500, a * .35); m = min(len(r), len(c)); r[:m] += c[:m]
        out[i:i + len(r)] += r[:len(out) - i]
    flutter = np.clip(1 + .6 * lp(noise(N), 9, 2) * 30, .2, 2).astype(np.float32)
    rustle = (bp(noise(N, 'pink'), 220, 1500) * RUSTLE * vg ** .55 + bp(noise(N), 1500, 3800) * RUSTLE * .05 * vg) * flutter
    body = lp(noise(N), 260) * vg * .3                         # the film's soft stretch, low
    return (lp(out[:N], 3500) + rustle + body) * duck
pan_t = lambda t: float(np.clip(at_frame(fpan, t), -.95, .95))
for side in (-1, 1):
    place_moving(mix, peel_texture(), 0, lambda t, s=side: pan_t(t) + .12 * s, gain=.25)

# ---------- 2. trapped bubbles (rounded 'tik's: low crest factor so they read without hitting the limiter) ----------
def vnow(t): return float(np.interp(t * FPS, np.arange(len(speed)), speed)) / vmax
def soft_tik(f, size, amp):
    n = secs(.12); x = np.zeros(n, np.float32); tt_ = t_axis(n)
    bb = bubble(vary(f, 12), .008 * size, amp=.45); x[:len(bb)] += bb[:n]
    bd = ring(vary(f * .55, 8), .02 * size, .45); x[:len(bd)] += bd[:n]
    x += bp(noise(n), 400, 2400) * np.exp(-tt_ / (.022 * size)) * np.minimum(1, tt_ / .004) * .3
    return lp(x, 4800) * amp
for b in ev['bubbles']:
    t, p = b['t'], b['pan']
    if b['big']:
        n = secs(.45); swell = bp(noise(n), 300, 1400) * np.linspace(0, 1, n) ** 2 * .05       # the film tightening as it swells
        place(mix, swell, t - .45, p)
        x = soft_tik(700, 2.0, 1.0)
        air = bp(noise(secs(.06)), 500, 2400) * np.exp(-t_axis(secs(.06)) / .02) * .3; x[:len(air)] += air[:len(x)]
        place(mix, x, t, p, BUBG * .9 * (1 + 1.4 * vnow(t)))
    else:
        place(mix, soft_tik(U(1400, 1900), U(.9, 1.15), 1.0), t, p, BUBG * U(.9, 1.0) * (1 + 1.4 * vnow(t)))

# ---------- 3. the film climbing onto / off the brass medallion ----------
for k, t in enumerate(ev['med_t']):
    p = at_frame(fpan, t) * .6
    for j in range(2):
        x = soft_tik(U(1100, 1500), .8, 1.0)
        place(mix, x, t + j * .028, p, BUBG * (.9 - .3 * j) * (1 + 1.2 * vnow(t)))

# ---------- 4. PAYOFF: the last corner lets go ----------
TR, rp = ev['t_rel'], ev['release_pan']
PG = .8   # payoff level (tuned against the mastered peel average)
n = secs(.16); x = np.zeros(n, np.float32)
c = click(.0012, 700, 10000, .22); x[:len(c)] += c
for f, tau, a in [(U(1050, 1250), .011, .22), (U(1900, 2250), .007, .14), (U(2900, 3300), .004, .08)]:
    r = ring(f, tau, a); x[:len(r)] += r[:n]
body = ring(U(240, 290), .045, 1.1); x[:len(body)] += body[:n]                         # dark 150-500 Hz body keeps the payoff compact
th = thump(210, 130, .06, .6); x[:len(th)] += th[:n]
rip = micro(.13, 5000, 650, 3400, (.0003, .0012), .5, lambda u: (1 - u) ** 1.1)     # the last strip of adhesive tearing loose
x[:len(rip)] += lp(rip, 6500) * 2.6
place(mix, lp(x, 10000), TR, rp, 2.8 * PG)
whip_n = secs(.42); wt = t_axis(whip_n)
whip = (lp(noise(whip_n), 1700) * np.minimum(1, wt / .012) * np.exp(-wt / .13) * .55
        + bp(noise(whip_n), 320, 1300) * (.6 + .4 * np.sin(2 * np.pi * 17 * wt)) * np.exp(-wt / .1) * .35)
place_moving(mix, whip, TR + .004, lambda t: rp + .3 * min(1, t / .35), gain=3.2 * PG)
crk = micro(.32, 650, 900, 3400, (.0003, .0012), .2, lambda u: (1 - u) ** 2)
place_wide(mix, lambda: lp(crk, 6000), TR + .01, rp, .7 * PG, .2)
exit_n = secs(.75); et = t_axis(exit_n)
rust = bp(noise(exit_n, 'pink'), 350, 2200) * np.exp(-et / .22) * (.7 + .3 * np.sin(2 * np.pi * 9 * et)) * .12
place_moving(mix, rust, TR + .12, lambda t: min(.95, rp + .35 + t * .3), gain=PG * 1.5)

# ---------- 4b. the released roll tumbles out of frame and lands just off-frame right ----------
TRL = ev['t_roll_land']
n = secs(TRL - TR + .05); wt = t_axis(n)
air = lp(noise(n, 'pink'), 900) * np.clip(np.sin(np.pi * wt / (n / SR)), 0, 1) ** 1.5 * (.7 + .3 * np.sin(2 * np.pi * 11 * wt)) * .1
place_moving(mix, air, TR + .1, lambda t: min(.95, rp + .2 + t * .6), gain=1.0)
n = secs(.5); lt = t_axis(n)
flop = lp(noise(n), 900) * np.exp(-lt / .03) * .5 + bp(noise(n, 'pink'), 300, 1800) * np.exp(-lt / .12) * .14 * (.7 + .3 * np.sin(2 * np.pi * 13 * lt))
th = thump(170, 110, .05, .25); flop[:len(th)] += th
flop += micro(.5, 260, 700, 2600, (.0003, .001), .08, lambda u: (1 - u) ** 2)
place(mix, lp(flop, 3500), TRL, .95, .55)

# ---------- 5. two soft wooden-dowel taps on the lacquer (different pitch) ----------
for k, tp in enumerate(ev['taps']):
    f0 = (1160, 1290)[k] * U(.98, 1.02); n = secs(.12); x = np.zeros(n, np.float32)
    c = click(.0022, 300, 5500, .55); x[:len(c)] += c                                  # soft mallet: ~2 ms attack
    r = ring(f0, .017, .5, partials=((1, 1), (2.31, .32), (3.93, .12))); x[:len(r)] += r[:n]
    b = ring(f0 * .27, .03, .45); x[:len(b)] += b[:n]                                   # the slab's low body
    th = thump(260, 190, .03, .25); x[:len(th)] += th[:n]
    place(mix, lp(x, 6000), tp['t'], tp['pan'], (.36, .33)[k])
    hn = secs(.32); ht = np.linspace(0, 1, hn, dtype=np.float32)        # the dowel moving through the air just before (handling texture)
    hand = lp(noise(hn, 'pink'), 700) * np.sin(np.pi * ht) ** 2 * .05 + micro(.32, 40, 500, 1500, (.0004, .0015), .02, lambda u: np.sin(np.pi * u))
    place(mix, hand, tp['t'] - .33, tp['pan'] - .15, 1.0)

# ---------- 6. the reset: a new film floats down and lands ----------
TF, TL, TL1, lpn = ev['t_fall'], ev['t_land'], ev['t_land1'], ev['land_pan']
fn = secs(TL - TF); ft = np.linspace(0, 1, fn, dtype=np.float32)
fall = lp(noise(fn, 'pink'), 1400) * (np.clip(np.sin(np.pi * ft), 0, 1) ** 1.5) * (.6 + .4 * np.sin(2 * np.pi * 3.3 * ft * (TL - TF))) * .05
place_wide(mix, lambda: fall * U(.9, 1.1), TF, lpn, 1.0, .25)
n = secs(.16); lt = t_axis(n)
flap = lp(noise(n), 1100) * np.exp(-lt / .028) * .6
th = thump(150, 95, .06, .32); flap[:len(th)] += th
place(mix, flap, TL, lpn, .22)
sq_n = secs(TL1 - TL + .08); st = np.linspace(0, 1, sq_n, dtype=np.float32)
squeeze = lambda: bp(noise(sq_n), 450, 2000) * np.clip(np.sin(np.pi * st), 0, 1) ** .7 * .12 + micro(TL1 - TL + .08, 180, 800, 2600, (.0003, .001), .12, lambda u: 1 - u)
place_wide(mix, squeeze, TL + .005, lpn, .4, .6)

# the tab curls up off the new film: a short tacky lift
place(mix, lp(micro(ev['t_tab1'] - ev['t_tab0'], 160, 900, 3200, (.0003, .001), .16, lambda u: np.sin(np.pi * u) ** .6), 4500), ev['t_tab0'], at_frame(fpan, ev['t_tab0']), .8)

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
