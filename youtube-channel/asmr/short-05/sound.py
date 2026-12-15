"""ASMR soundtrack for short-05 (velvet + lint roller), built from events.json (written by plan.py).

Close-mic, dark and dry: the sticky roller crackle is a stream of tiny tack ticks whose density follows the roller's
speed, plus one extra tick for every single piece of lint the sheet picks up (placed at its own x, so the crackle is
spread across the stereo image exactly like the lint on screen). The sheet's leading edge knocks softly once per turn.
Set-downs are soft cushion 'fwumps' (sub-200 Hz kept centred), lift-offs are short tacky releases, the sheet peel is one
long crackling tear, the brush is a soft comb-filtered velvet hush that moves with the brush.

The timeline is circular: the video's last second is stroke 1's first second, so everything is placed into a buffer
that is longer than the video and the overflow is folded back onto the start (seamless loop, identical room tone)."""
import json, os, sys
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from synth import *  # noqa

HERE = os.path.dirname(os.path.abspath(__file__))
ev = json.load(open(os.path.join(HERE, 'events.json')))
FPS, D, T0, TEND = ev['fps'], ev['duration'], ev['T0'], ev['TEND']
EXTRA = 4.0
mix = Mix(D + EXTRA)
tr = ev['track']; nF = len(tr['z']); tf = T0 + np.arange(nF) / FPS
U = rng.uniform

def vid(t): return t + D if t < 0 else t
def pan_x(x): return float(np.clip(.27 * x - .06, -.4, .4))        # world x on the overhead shot -> stereo position (|pan| <= .4 keeps ILD <= 6 dB)

# ---------- speed curves (main time) ----------
z = np.array(tr['z']); lift = np.array(tr['lift']); mode = np.array(tr['mode']); th = np.array(tr['th'])
down = (lift < .004) & (mode == 0)
speed_f = np.abs(np.gradient(z)) * FPS * down
peel = np.array(tr['peel']); peel_v = np.clip(np.gradient(peel) * FPS, 0, None)
bx, bz, bl, bv = (np.array(tr[k]) for k in ('bx', 'bz', 'bl', 'bv'))
bspeed = np.hypot(np.gradient(bx), np.gradient(bz)) * FPS * ((bl < .012) & (bv > 0))

def curve(arr, a, n): return np.interp(a + np.arange(n) / SR, tf, arr).astype(np.float32)

def stream(n, rate, lo, hi, tau, amp, seed_amp=(.25, 1.0), logf=False):
    """tick stream with a per-sample rate (Hz) and level: inhomogeneous Poisson ticks (ring + click)."""
    out = np.zeros(n + secs(.03), np.float32)
    lam = np.cumsum(rate) / SR; k, ev_t = 0.0, []
    while True:
        k += rng.exponential(1.0)
        if k >= lam[-1]: break
        ev_t.append(k)
    idx = np.searchsorted(lam, np.array(ev_t)) if ev_t else []
    for i in idx:
        a = float(amp[min(i, n - 1)]) * U(*seed_amp)
        if a < 1e-4: continue
        f = float(np.exp(U(np.log(lo), np.log(hi)))) if logf else U(lo, hi)     # log-uniform: no pile-up of rings at the low bound (tonal line)
        r = ring(f, U(*tau), a); c = click(.0006, lo * .8, min(hi * 1.5, 20000), a * U(.15, .4))
        m = min(len(r), len(c)); r[:m] += c[:m]; out[i:i + len(r)] += r[:len(out) - i]
    return out[:n]

def grainy(n, lo, hi, rough=60):
    """noise band with a grainy, rasping amplitude (adhesive letting go of fibres)."""
    return bp(noise(n), lo, hi) * lp(np.abs(noise(n)), rough, 2) * 3.0

# ---------- 1. rolling: tacky crackle + adhesive rasp + velvet hush + close pressure ----------
for i, s in enumerate(ev['strokes']):
    a = s['t0'] if i < 3 else ev['CUT2']; b = s['t1'] + .15
    n = secs(b - a); sp = np.clip(curve(speed_f, a, n) / 1.9, 0, 1.3)
    rot = 1 + .18 * np.cos(curve(th, a, n) + ev['SEAM'][1 if i == 3 else 0])     # a gentle pulse once per turn
    fin = (i == 3)
    boost = np.ones(n, np.float32)
    boost *= .5
    if fin: boost = boost * (1 + .2 * np.clip((a + np.arange(n) / SR - ev['S4']['t_go']) / .2, 0, 1))   # the last pass is a little hotter (the lift is the peak)
    if fin: boost = boost * (1 - np.clip((a + np.arange(n) / SR - (ev['S4']['t_rest'] - .05)) / .05, 0, 1)).astype(np.float32)   # roller at rest: gate everything to room tone before the payoff lift
    p = pan_x(s['x'])
    def crackle():
        return stream(n, 30 + 430 * sp, 900, 3400, (.0003, .0011), .2 * sp ** .8 * boost, logf=True) + grainy(n, 380, 2300) * .055 * sp * rot * boost
    place_wide(mix, crackle, vid(a), p, 1.0, .16)
    place_wide(mix, lambda: lp(noise(n, 'pink'), 1100) * .06 * sp * boost, vid(a), p, 1.0, .22)
    place(mix, bp(noise(n), 70, 220, 2) * .07 * sp * boost * (rot - .6) / .58, vid(a), 0.0)   # close-mic pressure: faint, centred, pulsing with the roll

# ---------- 2. every piece of lint the sheet grabs: its own tiny tack tick, placed where it is ----------
for t, x, v, sc in ev['snd']['picks']:
    p = pan_x(x) + U(-.05, .05); g = .6 * U(.8, 1.2) * (1.45 if ev['S4']['t_go'] - .01 <= t <= ev['payoff'] + .05 else 1.0)
    if v in (0, 1, 2):
        s = ring(U(1100, 3200), U(.0004, .0011), .085 * sc * g); c = click(.0005, 900, 5000, .04 * g); m = min(len(s), len(c)); s[:m] += c[:m]
    elif v == 3: s = micro(.022, 1400, 600, 2600, (.0003, .001), .12 * g * sc, lambda u: 1 - u)       # a little fluff: soft crunchy rustle
    else: s = micro(.07, 900, 700, 2800, (.0003, .0009), .09 * g, lambda u: np.sin(np.pi * u))     # a thread: a thin 'tsip'
    place(mix, lp(s, 6000), t, p)

# ---------- 3. the sheet's leading edge passing the contact: soft knock, once per turn ----------
for t, x in ev['snd']['seam']:
    k = np.zeros(secs(.05), np.float32); c = click(.002, 300, 2200, .2 * U(.8, 1.1)); k[:len(c)] += c
    r = ring(U(520, 900) * U(.92, 1.08), .006, .12); k[:len(r)] += r   # wide, per-knock varied ring: no steady tonal line
    place(mix, lp(k, 5000), t, pan_x(x))

# ---------- 4. set-downs (soft cushion fwump) and lift-offs (tacky release) ----------
def fwump(a=1.0):
    n = secs(.4); t = t_axis(n)
    x = lp(noise(n), 650) * np.exp(-t / .055) * np.minimum(1, t / .006) * .5 * a
    th_ = thump(150, 75, .11, .45 * a); x[:len(th_)] += th_
    x += bp(noise(n), 500, 2200) * np.exp(-t / .025) * .09 * a
    return hp(x, 55, 2)                                      # no near-sub energy
def release(a=1.0, dur=.12):
    n = secs(dur + .05); u = np.arange(n) / max(1, secs(dur))
    rate = np.clip(2600 * np.exp(-u * 3.2), 40, None); amp = .3 * a * np.clip(1 - u, 0, 1) ** .7
    x = stream(n, rate, 800, 4200, (.0003, .001), amp)
    c = click(.0015, 500, 3500, .3 * a); x[:len(c)] += c
    x += grainy(n, 400, 2200) * .12 * a * np.clip(1 - u, 0, 1)
    return lp(x, 8000)
for t, x, a in ev['snd']['down']:
    if a > 0: place(mix, fwump(a * .4 * .708 * .794), t, 0.0);     # -5 dB (only the payoff fwump stays full): the payoff must top every other event by 3-4 dB
    if a > 0: place(mix, bp(noise(secs(.08)), 900, 3000) * np.exp(-t_axis(secs(.08)) / .012) * .08 * .794 * a, t, pan_x(x))
def thock(a=1.0):
    """short tacky body of the payoff lift: a damped 220-320 Hz ring plus a little low-mid noise, 60 ms."""
    n = secs(.2); t = t_axis(n)
    x = ring(U(240, 300), .06, .55 * a, partials=((1, 1), (1.53, .35), (2.31, .12)))[:n]
    x = np.pad(x, (0, n - len(x)))
    x += bp(noise(n), 150, 400) * np.exp(-t / .045) * .5 * a
    return lp(x, 3000)
for t, x, a in ev['snd']['lift']:
    payoff = abs(t - ev['payoff']) < .01
    pp = float(np.clip(pan_x(x), -.35, .35)) if payoff else pan_x(x)
    place_wide(mix, lambda: release(a * (2.5 if payoff else .65), .35 if payoff else .12), t, pp, 1.0, .2)
    if payoff:
        place(mix, thock(1.0), t + .004, pp * .5)                # the tacky 'thock' of the sheet letting go of the velvet
        place(mix, fwump(.9), t + .03, 0.0)                      # the cushion springs back
        place(mix, click(.002, 1800, 6000, .3), t + .002, pp)

# ---------- 5. the sheet peel: tab, one long tacky tear, the release ----------
pt, p0, p1 = ev['PEEL']
n = secs(p1 - pt + .1); sp = np.clip(curve(peel_v, pt, n) / 1.4, 0, 1.4); tt = pt + np.arange(n) / SR
tab = np.clip((tt - pt) / (p0 - pt), 0, 1) * (tt < p0)
def tear():
    return (stream(n, 25 + 1500 * sp + 80 * tab, 650, 3600, (.0003, .0012), .19 * (.35 + sp) + .1 * tab)
            + grainy(n, 450, 2600, 90) * .11 * sp + lp(noise(n, 'pink'), 600) * .12 * sp)
place_wide(mix, tear, pt, 0.0, .5, .3)
for k in range(5): place(mix, ring(U(900, 1600), .0012, .12), pt + .05 + k * .06 + U(0, .02), U(-.1, .1))   # first tacky separations
n = secs(.45); t = t_axis(n)
flut = bp(noise(n), 300, 1900) * (.6 + .4 * np.sin(2 * np.pi * 23 * t)) * np.exp(-t / .12) * .1
snapx = click(.0015, 900, 5000, .4); flut[:len(snapx)] += snapx
place_wide(mix, lambda: flut, p1, 0.0, 1.0, .2)
place(mix, lp(noise(secs(.35)), 900) * np.exp(-t_axis(secs(.35)) / .1) * .12, p1 + .05, .1)     # the sheet whisked away

# ---------- 6. the brush: bristle-granular velvet hush that travels with the brush (no static comb: no tonal bands) ----------
B = ev['BRUSH']; a, b = B['t'][1] - .05, B['t'][2] + .1
n = secs(b - a); sp = np.clip(curve(bspeed, a, n) / 1.6, 0, 1.2)
def wander_comb(x, lo_ms, hi_ms, rate=3.0):
    """feed-forward comb whose delay wanders slowly and randomly between lo and hi ms (smoothed noise, ~rate Hz)."""
    m = len(x); k = max(4, int(m / SR * rate) + 3)
    knots = rng.uniform(lo_ms, hi_ms, k); d = np.interp(np.linspace(0, k - 1, m), np.arange(k), knots)
    d = lp(np.concatenate([d[:1].repeat(secs(.2)), d]), rate * 1.5, 2)[secs(.2):]
    idx = np.arange(m) - np.clip(d, lo_ms, hi_ms) * SR / 1000
    return np.interp(idx, np.arange(m), x, left=0).astype(np.float32)
def brush_tex():
    body = hp(bp(noise(n, 'pink'), 220, 1900), 200, 2) * .5 + bp(noise(n), 250, 500, 2) * .06     # airy velvet hush: nothing under 200 Hz
    tex = body + sum(.17 * wander_comb(body, lo, hi) for lo, hi in ((.6, 1.4), (1.1, 2.0), (1.7, 2.8)))
    ticks = stream(n, (120 + 180 * sp) * sp + 1, 800, 1800, (.0003, .0009), .09 * sp)     # bristle tips flicking out of the pile
    return lp((tex * sp + ticks) * .48, 4500)
bpan = lambda s: pan_x(float(np.interp(a + s, tf, bx)))
place_moving(mix, brush_tex(), a, bpan, 1.0)
place_moving(mix, brush_tex(), a, lambda s: bpan(s) + .25, .6)
tup = thump(190, 110, .05, .22 * .631); tup[:secs(.002)] += click(.002, 600, 3000, .15 * .631)[:secs(.002)]   # -4 dB: well under the payoff
place(mix, tup, B['t'][1], pan_x(.55))
place_wide(mix, lambda: release(.5, .1), B['t'][2], pan_x(float(np.interp(B['t'][2], tf, bx))), 1.0, .2)   # bristles lift off the pile

# ---------- 7. the reset: the clean cushion slides out left, the identical dusty one slides in, the roller swoops back ----------
r0, r1 = ev['RESET']; n = secs(r1 - r0); u = np.arange(n) / n
mot = np.sin(np.pi * u) ** 1.5                                   # slide speed (smoothstep velocity)
def slide():
    return (bp(noise(n, 'pink'), 120, 900) * .9 + bp(noise(n), 900, 2400) * .2) * mot * .05
place_moving(mix, slide(), r0, lambda s: -.75 * s / (r1 - r0), 1.0)                 # outgoing, moving left
place_moving(mix, slide(), r0, lambda s: .8 * (1 - s / (r1 - r0)), 1.0)              # incoming, from the right
settle = thump(120, 80, .05, .12); settle[:secs(.003)] += bp(noise(secs(.003)), 400, 2500) * .05
place(mix, settle, r1 - .01, .05)                                 # the incoming cushion comes to rest
for k in range(5):                                                # a few lint pieces on it tick as it stops
    place(mix, tiny_tick(1400, 2600, .02 * U(.6, 1.0), .002), r1 + U(-.02, .1), U(-.3, .4))
n = secs(TEND - ev['SWOOP_T0']); u = np.arange(n) / n
place_moving(mix, lp(noise(n), 700) * np.sin(np.pi * u) ** 3 * .06, ev['SWOOP_T0'], lambda s: -.9 + (.9 + pan_x(-.48)) * s / (TEND - ev['SWOOP_T0']), 1.0)
# roller leaving after the payoff: the full sheet rustles softly as it glides out left (carries the sound to ~13.8 s)
o0, o1 = ev['OUT']; n = secs(o1 - o0 + .1); u = np.arange(n) / n
rus = (bp(noise(n, 'pink'), 300, 1800) * (.6 + .4 * lp(np.abs(noise(n)), 30, 2) * 3) * .08 + lp(noise(n), 600) * .04) * np.sin(np.pi * u) ** 1.2
place_moving(mix, rus, o0 + .15, lambda s: pan_x(.48) - .8 * s / (o1 - o0), 1.0)

# ---------- tiny dry room, fold the overflow onto the start, studio-air bed, warmth ----------
mix.reverb(mix=.05, tau=.022, length=.25)
N = secs(D)
for ch in ('L', 'R'):
    x = getattr(mix, ch); y = x[:N].copy(); y[:len(x) - N] += x[N:]; setattr(mix, ch, y)
mix.n = N
# bed: about 44 dB under the content's loudness, so it lands near -58 dBFS after mastering to -15 LUFS
act = np.sqrt(np.mean(((mix.L + mix.R) / 2) ** 2)) + 1e-9
bl_, br_ = loop_bed(D, level=float(act) * 10 ** (-36 / 20))
mix.L += bl_[:N]; mix.R += br_[:N]
warmth(mix, .3)
M_, S_ = (mix.L + mix.R) / 2, (mix.L - mix.R) / 2; mix.L, mix.R = (M_ + .72 * S_).astype(np.float32), (M_ - .72 * S_).astype(np.float32)   # keep it mono-safe
os.makedirs(os.path.join(HERE, 'build'), exist_ok=True)
mix.write(os.path.join(HERE, 'build', 'raw.wav'))
print('wrote build/raw.wav')
