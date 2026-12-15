"""ASMR soundtrack for short-08 (carved walnut tile, goat-hair brush, orangewood pick, oil cloth), built from events.json.

Close, dark and dry. The brush is a soft bristle hush (no static comb, so no tonal bands) whose level follows the brush
speed and pressure and whose grit follows how much dust is under the bristles; it travels with the brush (binaural).
Each stroke ends with a flick and a tiny dust-puff breath; every heavier grit crumb ticks where it lands. The pick taps,
traces the rim with a thin soft scrape (low-passed), wedges with a faint creak, then a near-silent breath, then the POP of
the compacted plug and its dry crumble (the loudest moment). The oil cloth is a smooth, dark wipe. The reset is a short
wood-on-stone slide each way. The timeline is circular: overflow past the end is folded back onto the start."""
import json, os, sys
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from synth import *  # noqa

HERE = os.path.dirname(os.path.abspath(__file__))
ev = json.load(open(os.path.join(HERE, 'events.json')))
FPS, D, T0, TEND, TOP = ev['fps'], ev['duration'], ev['T0'], ev['TEND'], ev['TOP']
EXTRA = 3.0
mix = Mix(D + EXTRA)
tr = ev['track']; nF = len(tr['bx']); tf = T0 + np.arange(nF) / FPS
K, P, O = ev['pick'], ev['plug'], ev['oil']
U = rng.uniform

def vid(t): return t + D if t < 0 else t
def macro(t): return K['cut'][0] <= t < K['cut'][1]
def pan_x(x, t=0.0):
    """world x -> stereo position. The macro shot is ~2.8x closer, so the same x sits further out."""
    k = 2.6 if macro(t) else .62
    return float(np.clip(k * x, -.55, .55))
def curve(arr, a, n): return np.interp(a + np.arange(n) / SR, tf, np.asarray(arr, np.float32)).astype(np.float32)

def stream(n, rate, lo, hi, tau, amp):
    """inhomogeneous Poisson tick stream: per-sample rate (Hz) and level; log-uniform pitch (no tonal pile-up)."""
    out = np.zeros(n + secs(.03), np.float32)
    lam = np.cumsum(rate) / SR; k, ts = 0.0, []
    while True:
        k += rng.exponential(1.0)
        if k >= lam[-1]: break
        ts.append(k)
    for i in (np.searchsorted(lam, np.array(ts)) if ts else []):
        a = float(amp[min(i, n - 1)]) * U(.25, 1.0)
        if a < 1e-4: continue
        r = ring(float(np.exp(U(np.log(lo), np.log(hi)))), U(*tau), a); c = click(.0006, lo * .8, min(hi * 1.5, 20000), a * U(.15, .4))
        m = min(len(r), len(c)); r[:m] += c[:m]; out[i:i + len(r)] += r[:len(out) - i]
    return out[:n]

def wander_comb(x, lo_ms, hi_ms, rate=3.0):
    m = len(x); k = max(4, int(m / SR * rate) + 3)
    knots = rng.uniform(lo_ms, hi_ms, k); d = np.interp(np.linspace(0, k - 1, m), np.arange(k), knots)
    d = lp(np.concatenate([d[:1].repeat(secs(.2)), d]), rate * 1.5, 2)[secs(.2):]
    idx = np.arange(m) - np.clip(d, lo_ms, hi_ms) * SR / 1000
    return np.interp(idx, np.arange(m), x, left=0).astype(np.float32)

def fade(x, a=.004, b=.02):
    n = len(x); e = np.ones(n, np.float32); na, nb = min(n, secs(a)), min(n, secs(b))
    if na: e[:na] = np.linspace(0, 1, na)
    if nb: e[n - nb:] *= np.linspace(1, 0, nb)
    return x * e

# ---------- 1. the brush: bristle hush + dust grit, moving with the brush ----------
press = np.array(tr['bpress'], np.float32); spd = np.abs(np.array(tr['bsp'], np.float32)); dust = np.array(tr['dust'], np.float32)
bx = np.array(tr['bx'], np.float32)
for i, S in enumerate(ev['strokes']):
    a, b = S['t0'] - .02, S['t1'] + .08
    n = secs(b - a)
    sp = np.clip(curve(spd, a, n) / 1.2, 0, 1.3) * curve(press, a, n)
    dl = np.clip(curve(dust, a, n) / .9, 0, 1.2)
    g = U(.9, 1.1)
    def hush():
        body = hp(bp(noise(n, 'pink'), 240, 2300), 200, 2) * .55
        tex = body + sum(.16 * wander_comb(body, lo, hi) for lo, hi in ((.5, 1.3), (1.0, 2.1), (1.8, 3.0)))
        grit = stream(n, 40 + 900 * dl * sp, 700, 3200, (.00025, .0009), .11 * (.3 + dl) * sp)
        rasp = bp(noise(n), 500, 2600) * lp(np.abs(noise(n)), 45, 2) * 3.0 * .05 * dl * sp
        return lp((tex * sp * (.55 + .45 * dl) + grit + rasp) * .5 * g, 5800)
    bpan = lambda s, a=a: pan_x(float(np.interp(a + s, tf, bx)), a + s)
    place_moving(mix, fade(hush(), .006, .05), vid(a), bpan, 1.0)
    place_moving(mix, fade(hush(), .006, .05), vid(a), lambda s, a=a: bpan(s) + .22, .55)
    # touchdown: the bristles settling on the wood, a whisper of a tap
    td = bp(noise(secs(.09)), 300, 2400) * np.exp(-t_axis(secs(.09)) / .02) * .1
    place(mix, fade(td, .002, .02), vid(S['t0']), pan_x(S['c'] * S['r0']))
    # the flick over the edge: a quick bristle release + a tiny dust-puff breath
    te = S['t1'] - .06; xe = S['c'] * S['r1']
    m = secs(.14); fl = stream(m, np.full(m, 900, np.float32) * np.exp(-np.arange(m) / m * 4), 900, 3400, (.0002, .0007), np.full(m, .07, np.float32) * np.exp(-np.arange(m) / m * 3))
    place(mix, lp(fl, 6000), vid(te), pan_x(xe))
    m = secs(.32); u = np.arange(m) / m
    puff = lp(bp(noise(m, 'pink'), 250, 1600), 1800) * (np.sin(np.pi * np.clip(u / .35, 0, 1)) ** 2 * (u < .35) + (u >= .35) * np.exp(-(u - .35) * 7)) * .075 * U(.85, 1.15)
    place_wide(mix, lambda: puff, vid(te + .02), pan_x(xe * 1.2), 1.0, .2)

# brush hops: a faint air swish while it swings back to the centre; the swoop in at the end
for i in range(len(ev['strokes']) - 1):
    a, b = ev['strokes'][i]['t1'] + .02, ev['strokes'][i + 1]['t0']
    n = secs(b - a); u = np.arange(n) / n
    place(mix, lp(noise(n, 'pink'), 700) * np.sin(np.pi * u) ** 2 * .022, vid(a), 0.0)
n = secs(ev['strokes'][0]['t0'] - T0); u = np.arange(n) / n
place_moving(mix, lp(noise(n, 'pink'), 800) * np.sin(np.pi * u) ** 3 * .03, vid(T0), lambda s: -.6 + .5 * s / (n / SR), 1.0)

# ---------- 2. grit crumbs landing (wood: dull; travertine: a touch brighter) ----------
G = 30.0
for g in ev['grit']:
    t0, px, py, pz, vx, vy, vz, k, tl, s = g
    e = (1 - np.exp(-k * tl)) / k; x, z = px + vx * e, pz + vz * e
    on_tile = abs(x) < ev['HALF'] and abs(z) < ev['HALF']
    lo, hi = (1300, 2600) if on_tile else (1900, 3800)
    place(mix, lp(tiny_tick(lo, hi, .05 * s / .009 * U(.7, 1.2), .0025), 7000), vid(t0 + tl), pan_x(x, t0 + tl))

# ---------- 3. the pick ----------
def wood_tap(a=1.0, f=(1100, 1700)):
    n = secs(.06); x = np.zeros(n, np.float32)
    for fr, tau, g in [(U(*f), .008, .5), (U(f[0] * 1.9, f[1] * 1.8), .004, .22), (U(480, 650), .012, .35)]:
        r = ring(fr, tau, g * a); x[:len(r)] += r[:n]
    c = click(.0012, 600, 5000, .35 * a); x[:len(c)] += c[:n]
    return lp(x, 6500)
place(mix, wood_tap(.16), K['t_touch'], pan_x(np.cos(K['phi0']) * .058, K['t_touch']))
# the trace: a thin, soft scrape round the rim (tip speed follows the trace easing), with compacted grit
a, b = K['t_touch'], K['t_trace1']; n = secs(b - a); u = np.arange(n) / n
sp = np.sin(np.pi * u) ** .7 * (.8 + .2 * lp(np.abs(noise(n)), 12, 2) * 8)
scr = (bp(noise(n), 500, 1600) * .3 + bp(noise(n, 'pink'), 300, 900) * .35) * lp(np.abs(noise(n)), 70, 2) * 3.2
scr = lp(scr * sp * .11 * .3 + stream(n, 30 + 160 * sp, 800, 2200, (.0002, .0008), .06 * sp), 2400)   # thin and soft: the grit is the texture
phi = np.linspace(K['phi0'], K['phi1'], 64)
place_moving(mix, fade(scr, .02, .08), a, lambda s: float(np.clip(2.6 * .058 * np.cos(np.interp(s / (b - a), np.linspace(0, 1, 64), phi)), -.3, .3)), 1.0)
for t0, ph, s in ev['flakes']:
    place(mix, tiny_tick(1500, 2800, .025 * U(.7, 1.2), .002), t0 + .22, pan_x(np.cos(ph) * .06, t0))
# the wedge: faint compaction crackle and a very soft low creak as the pick levers (stops dead at the breath)
a, b = K['t_trace1'], K['t_wedge1']; n = secs(b - a); u = np.arange(n) / n
cr = stream(n, 15 + 220 * u ** 2.2, 600, 2200, (.0003, .0012), (.012 + .03 * u ** 1.5).astype(np.float32))   # crackle builds toward the breath
# fibre creak: band-passed noise chopped by a random 25-40 Hz gate (wood fibres slipping), no pitch
gate = np.zeros(n, np.float32); k = 0
while k < n:
    w = secs(1 / U(25, 40)); on = int(w * U(.3, .6)); gate[k:k + on] = U(.3, 1.0); k += w
gate = lp(gate, 160, 2)
creak = bp(noise(n), 200, 700) * gate * .006 * np.sin(np.pi * u) ** .5 * (.4 + .6 * u)
place(mix, fade(cr + creak, .02, .03), a, pan_x(np.cos(K['phi1']) * .055, a))
# (breath: K['t_wedge1'] .. t_pop is left to room tone)

# ---------- 4. PAYOFF: the plug pops out whole, lands and crumbles ----------
def plug_pop():
    n = secs(.35); t = t_axis(n); x = np.zeros(n, np.float32)
    c = click(.0016, 1500, 10000, 1.0); x[:len(c)] += c
    for fr, tau, g in [(U(2400, 2800), .006, .45), (U(3900, 4500), .004, .25)]:
        r = ring(fr, tau, g); x[:len(r)] += r[:n]
    body = np.zeros(n, np.float32)
    for fr, tau, g in [(U(330, 380), .018, .45), (U(520, 580), .016, .25), (U(810, 880), .015, .15)]:   # short rings: no 'boink'
        r = ring(fr, tau, g); body[:len(r)] += r[:n]
    thock = bp(noise(n), 250, 1200) * np.exp(-t / .02) * 1.1                                         # the compacted-dust thock is the body
    x += body * .7 + thock + bp(noise(n), 200, 900) * np.exp(-t / .03) * .3
    tail = micro(.12, 900, 900, 3500, (.0003, .001), .2, lambda u: (1 - u) ** 2); x[secs(.004):secs(.004) + len(tail)] += tail
    return fade(lp(x, 10000), .0005, .05)
place(mix, plug_pop(), P['t_land'] - P['t_fly'], pan_x(0, K['t_pop']), 1.45)
place(mix, lp(noise(secs(.25), 'pink'), 1200) * np.exp(-t_axis(secs(.25)) / .06) * .12, K['t_pop'] + .01, 0.0)     # a tiny puff of air out of the eye
# landing: a dry crumble (dark), three chunk knocks shuffling apart, every crumb's tick
lx = P['land'][0]; tl = P['t_land']
def crumble():
    x = micro(.28, 2600, 700, 4200, (.0003, .0014), .42, lambda u: (1 - u) ** 1.7)
    n = len(x); t = t_axis(n)
    x += bp(noise(n), 180, 900) * np.exp(-t / .04) * .55
    th = thump(220, 140, .05, .35); x[:len(th)] += th
    return fade(lp(x, 9000), .0005, .04)
place_wide(mix, crumble, tl, pan_x(lx, tl), 1.25, .12)
for C in P['chunks']:
    place(mix, lp(tiny_tick(600, 1200, .12, .006), 4000), C['tl'] + .005, pan_x(lx + C['dx'], tl))
    n = secs(.18); u = np.arange(n) / n
    place(mix, lp(stream(n, 120 * (1 - u) + 5, 700, 2500, (.0002, .0008), (.05 * (1 - u)).astype(np.float32)), 5000), C['tl'] + .01, pan_x(lx + C['dx'] * 2, tl))
for c in ev['crumbs']:
    t0, px, py, pz, vx, vy, vz, s, t1 = c[:9]
    place(mix, tiny_tick(1400, 3000, .05 * s / .008 * U(.6, 1.1), .002), t0 + t1, pan_x(px + vx * t1, tl))
# the pick lifts away
a = K['t_away0']; n = secs(K['t_away1'] - a); u = np.arange(n) / n
place(mix, lp(noise(n, 'pink'), 900) * np.sin(np.pi * u) ** 2 * .02, a, .25)

# ---------- 5. the oil cloth: a smooth, dark wipe ----------
def wipe(n, sp):
    body = bp(noise(n, 'pink'), 160, 1300) * .7 + bp(noise(n), 1300, 2600) * .08
    weave = stream(n, 25 + 120 * sp, 600, 1800, (.0003, .0009), (.025 * sp).astype(np.float32))
    return lp((body * (.75 + .25 * lp(np.abs(noise(n)), 8, 2) * 6) * sp * .22 + weave), 3200)
segs = [(O['p1'][0], O['p1'][1], O['x0'], O['x1']), (O['turn'][0], O['turn'][1], O['x1'], O['x1']), (O['p2'][0], O['p2'][1], O['x1'], O['x0'])]
for k, (a, b, xa, xb) in enumerate(segs):
    n = secs(b - a); u = np.arange(n) / n
    sp = (np.clip(u / .08, 0, 1) * np.clip((1 - u) / .08, 0, 1)).astype(np.float32) * (.55 if k == 1 else 1.0)
    pan = lambda s, a=a, b=b, xa=xa, xb=xb: pan_x(xa + (xb - xa) * s / (b - a))
    place_moving(mix, fade(wipe(n, sp), .02, .03), a, pan, 1.0)
    place_moving(mix, fade(wipe(n, sp), .02, .03), a, lambda s, pan=pan: pan(s) + .2, .5)
td = lp(noise(secs(.2)), 700) * np.exp(-t_axis(secs(.2)) / .035) * .14; th = thump(170, 95, .06, .1); td[:len(th)] += th
place(mix, td, O['t_down'], pan_x(O['x0']))
place_wide(mix, lambda: lp(noise(secs(.2)), 1500) * np.exp(-t_axis(secs(.2)) / .05) * .05, O['t_up'], pan_x(O['x0']), 1.0, .2)
# the cloth is set down off frame (left) after it leaves, then a faint linen settle under the overhead hold
n = secs(.3); u = np.arange(n) / n
setdown = lp(bp(noise(n, 'pink'), 150, 1100), 1400) * np.exp(-t_axis(n) / .05) * .05
th = thump(140, 90, .05, .025); setdown[:len(th)] += th[:n]
place(mix, setdown, O['t_out'] + .2, -.62)
n = secs(.9); u = np.arange(n) / n
place_wide(mix, lambda: lp(bp(noise(n, 'pink'), 200, 1400), 1600) * np.sin(np.pi * u) ** 2 * (1 - u) * .018, O['t_out'] + .32, -.55, 1.0, .25)
# crumbs swept up into the cloth: a few soft ticks as the leading edge reaches them
for c in ev['crumbs'][::3]:
    t0, px, py, pz, vx, vy, vz, s, t1 = c[:9]
    x = px + vx * t1; lead_t = O['p2'][0] + (O['x1'] - .22 - x) / (O['x1'] - O['x0']) * (O['p2'][1] - O['p2'][0])
    place(mix, tiny_tick(900, 1800, .015 * U(.6, 1.0), .002), lead_t, pan_x(x))

# ---------- 6. the reset: wood on travertine, one tile out to the right, the other in from the left ----------
s0, s1 = ev['cam']['swap']; n = secs(s1 - s0); u = np.arange(n) / n
mot = np.sin(np.pi * u) ** 1.5
def slide(): return lp((bp(noise(n, 'pink'), 140, 900) * .9 + bp(noise(n), 900, 2200) * .15) * mot * .055, 2500)
place_moving(mix, slide(), s0, lambda s: .1 + .6 * s / (s1 - s0), 1.0)
place_moving(mix, slide(), s0, lambda s: -.7 * (1 - s / (s1 - s0)), 1.0)
knock = np.zeros(secs(.08), np.float32); r = ring(U(330, 380), .012, .09); knock[:len(r)] += r[:len(knock)]; knock[:secs(.004)] += bp(noise(secs(.004)), 400, 2400) * .04
place(mix, knock, s1 - .02, -.05)

# ---------- room, fold, bed, warmth ----------
mix.reverb(mix=.05, tau=.022, length=.25)
N = secs(D)
for ch in ('L', 'R'):
    x = getattr(mix, ch); y = x[:N].copy(); y[:len(x) - N] += x[N:]; setattr(mix, ch, y)
mix.n = N
act = np.sqrt(np.mean(((mix.L + mix.R) / 2) ** 2)) + 1e-9
bl_, br_ = loop_bed(D, level=float(act) * 10 ** (-38 / 20))
mix.L += bl_[:N]; mix.R += br_[:N]
warmth(mix, .25)
M_, S_ = (mix.L + mix.R) / 2, (mix.L - mix.R) / 2; mix.L, mix.R = (M_ + .8 * S_).astype(np.float32), (M_ - .8 * S_).astype(np.float32)
os.makedirs(os.path.join(HERE, 'build'), exist_ok=True)
mix.write(os.path.join(HERE, 'build', 'raw.wav'))
print('wrote build/raw.wav')
