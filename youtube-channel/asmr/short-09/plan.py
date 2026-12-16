"""Plan short-09 (Object Spa, owner idea Dec 16): drawing shapes into a merlot velvet pillow with a little brush.

Writes events.json, the single source of truth for short.html (picture) and sound.py (sound).
World units: 1 = 10 cm. The pillow sits on the table (y = 0); its long side runs along z (toward the camera, +z).

Two tools. A LITTLE ROUND BRUSH (a soft 3.7 cm tuft on a slim walnut handle, held at 35 deg from vertical, the handle
leaning away from the lens) draws; its splayed tuft lifts the pile along the stroke, so every line is a silvery band
on the deep, combed merlot pile. Three big shapes fill the pillow far to near: a heart, a sharp five-point star and a
crescent moon. The PAYOFF is one long wipe with the BIG WALNUT VELVET BRUSH (22 cm bed), laid flat across the whole
column and swept from the far seam to the near seam in a single stroke: it combs the pile back toward the lens and
erases all three shapes in one pass, leaving a freshly combed band that settles within ~1 s. The clean pillow is
exactly the state before the heart starts, so the wipe is also the loop's reset.

Drawing time tau starts at 0 = the heart's touchdown. Main time t = tau - HOOK; HOOK puts frame 1 inside the brief
pause at the heart's tip (left half drawn), so the loop seam is a still, silent moment. The video is D seconds long:
  video v < TEND  -> state(t = v)
  video v >= TEND -> state(t = v - D)
The drawn state is rebuilt from the strokes for every t (pure function of t).
"""
import json, math, os
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
FPS = 60
SUB = 240                                   # fine sampling rate for paths and motion
CU = dict(A=1.8, B=3.3, bow=-.03, H=1.15, seam=.32, p=2.6, q=.55, wr=.012)
LW = .37                                    # drawn line width (3.7 cm): the little brush's pressed tuft
WS = 2.0                                    # wipe brush scale (22 cm clothes / velvet brush)
WIPE_HW = 1.18                              # half-width of the band the flat brush combs smooth
PSI0 = math.atan2(-.85, .5)                 # the little brush's handle leans away from the lens, to the right
HEART_C, STAR_C, MOON_C = (0.0, -2.12), (0.0, .3), (-.05, 2.15)
HEART_W, STAR_R, MOON_R = 1.8, .92, .72


# ---------- pillow surface (identical formula in short.html) ----------
def g(s): return np.power(np.clip(1 - np.power(np.abs(s), CU['p']), 0, 1), CU['q'])
def to_uv(x, z):
    u, v = x / CU['A'], z / CU['B']
    for _ in range(4):
        u = x / (CU['A'] * (1 - CU['bow'] * (1 - v * v)))
        v = z / (CU['B'] * (1 - CU['bow'] * (1 - u * u)))
    return np.clip(u, -1, 1), np.clip(v, -1, 1)


# ---------- motion helpers ----------
def ease(u): u = np.clip(u, 0, 1); return u * u * (3 - 2 * u)
_TRAP = {}
def trap(u, a=.12, b=.14):
    """distance fraction at normalised time u for a smooth accelerate-cruise-decelerate move (sin^2 ramps)."""
    if (a, b) not in _TRAP:
        s = np.linspace(0, 1, 4001); v = np.ones_like(s)
        if a > 0: v = np.where(s < a, np.sin(np.pi / 2 * s / a) ** 2, v)
        if b > 0: v = np.where(s > 1 - b, np.sin(np.pi / 2 * (1 - s) / b) ** 2, v)
        c = np.concatenate([[0], np.cumsum((v[1:] + v[:-1]) / 2)]); c /= c[-1]; _TRAP[(a, b)] = (s, c)
    s, c = _TRAP[(a, b)]
    return np.interp(np.clip(u, 0, 1), s, c)


def resample(P, step=.004):
    P = np.asarray(P, float); d = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]
    n = max(2, int(d[-1] / step)); s = np.linspace(0, d[-1], n)
    return s, np.stack([np.interp(s, d, P[:, 0]), np.interp(s, d, P[:, 1])], 1)


# ---------- the shapes (screen up = -z, screen right = +x) ----------
def heart_pieces():
    k = HEART_W / 32; cx, cz = HEART_C
    def pt(tt): X = 16 * np.sin(tt) ** 3; Y = 13 * np.cos(tt) - 5 * np.cos(2 * tt) - 2 * np.cos(3 * tt) - np.cos(4 * tt); return np.stack([cx + k * X, cz - k * Y], 1)
    return [pt(np.linspace(0, -np.pi, 1500)), pt(np.linspace(np.pi, 0, 1500))], [.3]   # cusp -> left lobe -> tip | tip -> right -> cusp


def star_pieces():
    R = STAR_R; r = R * .382; cx, cz = STAR_C; V = []        # a true pentagram outline: sharp points
    for i in range(11):
        ph = math.radians(36 * i); rho = R if i % 2 == 0 else r
        V.append((cx + rho * math.sin(ph), cz - rho * math.cos(ph)))
    return [np.linspace(V[i], V[i + 1], 200) for i in range(10)], [.13 if (i + 1) % 2 == 0 else .08 for i in range(9)]


def moon_pieces():
    """crescent opening to the upper right: outer arc the long way round, then the inner arc back; pauses at the horns."""
    R = MOON_R; cx, cz = MOON_C; dvec = np.array([.62, -.5]); dvec /= np.hypot(*dvec); d = .55 * R; r = .85 * R
    c1 = np.array([cx, cz]) + d * dvec
    a = (R * R - r * r + d * d) / (2 * d); h = math.sqrt(R * R - a * a)
    base = np.array([cx, cz]) + a * dvec; perp = np.array([-dvec[1], dvec[0]])
    H1, H2 = base + h * perp, base - h * perp
    ang = lambda c, p: math.atan2(p[1] - c[1], p[0] - c[0])
    o1, o2 = ang((cx, cz), H1), ang((cx, cz), H2)
    # outer arc from H1 to H2 the long way (away from c1)
    mid_dir = math.atan2(-dvec[1], -dvec[0])
    def arc(c, rad, a0, a1, through, n=1600):
        # choose the direction from a0 to a1 that passes 'through'
        for sgn in (1, -1):
            span = ((a1 - a0) * sgn) % (2 * math.pi)
            if ((through - a0) * sgn) % (2 * math.pi) < span:
                t = a0 + sgn * np.linspace(0, span, n); return np.stack([c[0] + rad * np.cos(t), c[1] + rad * np.sin(t)], 1)
    outer = arc((cx, cz), R, o1, o2, mid_dir)
    i1, i2 = ang(c1, H2), ang(c1, H1)
    inner = arc(c1, r, i1, i2, mid_dir)
    return [outer, inner], [.12]


# ---------- timeline in drawing time tau ----------
STROKES = []
def stroke(kind, shape, pieces, pauses, tau0, speed, acc=.18, dec=.2):
    T, P = [], []; t = tau0
    for i, pc in enumerate(pieces):
        s, pts = resample(pc)
        L = s[-1]; dur = L / speed * (1 + .5 * (acc + dec))
        n = max(3, int(dur * SUB)); u = np.linspace(0, 1, n + 1)
        f = trap(u, acc, dec) * L
        xs = np.interp(f, s, pts[:, 0]); zs = np.interp(f, s, pts[:, 1])
        tt = t + u * dur
        if T: tt, xs, zs = tt[1:], xs[1:], zs[1:]
        T += list(tt); P += list(zip(xs, zs)); t += dur
        if i < len(pieces) - 1:
            pz = pauses[i]; T.append(t + pz); P.append(P[-1]); t += pz
    STROKES.append(dict(kind=kind, shape=shape, t0=tau0, t1=t, T=np.array(T), P=np.array(P)))
    return t


tau = 0.0
tau = stroke('draw', 'heart', *heart_pieces(), tau, speed=1.85, acc=.12, dec=.16)
HOP = .5
tau += HOP
tau = stroke('draw', 'star', *star_pieces(), tau, speed=2.6, acc=.3, dec=.3)
tau += HOP
tau = stroke('draw', 'moon', *moon_pieces(), tau, speed=1.9, acc=.12, dec=.16)
SETUP = 1.0                                        # the little brush leaves right; the big brush comes in flat from the far side
tau += SETUP
WIPE_Z0, WIPE_Z1 = -2.95, 2.98
wipe = np.stack([np.zeros(600), np.linspace(WIPE_Z0, WIPE_Z1, 600)], 1)
tau = stroke('wipe', 'wipe', [wipe], [], tau, speed=4.2, acc=.26, dec=.32)
W = STROKES[-1]
AWAY = .7                                          # the big brush lifts off the near seam and leaves toward the lens / right
BACK = .85                                         # the little brush comes back in (starts while the big brush leaves)
REST = .55
D_TAU = W['t1'] + REST + BACK                      # next heart touchdown
T_TIP = STROKES[0]["T"][np.nonzero((STROKES[0]["P"][1:] == STROKES[0]["P"][:-1]).all(1))[0][0]]   # pause start
HOOK = float(T_TIP) + .15                          # frame 1 = the middle of the pause in the heart's tip
T0 = -HOOK
D = round(D_TAU * FPS) / FPS
TEND = T0 + D
for s in STROKES: s['t0'] -= HOOK; s['t1'] -= HOOK; s['T'] = s['T'] - HOOK


# ---------- the little brush (tip position, lift) and the big wipe brush (bed centre, lift) ----------
DRAWS = [s for s in STROKES if s['kind'] == 'draw']
PARK = np.array([4.8, .6])                         # off screen right
def at_stroke(s, t): return np.array([np.interp(t, s['T'], s['P'][:, 0]), np.interp(t, s['T'], s['P'][:, 1])])
def little(t):
    """(vis, x, z, lift, yaw)"""
    yaw = lambda x, z: PSI0 + .08 * x + .05 * z
    for s in DRAWS:
        if s['t0'] <= t <= s['t1']:
            p = at_stroke(s, t); return 1, p[0], p[1], 0.0, yaw(*p)
    for a, b in zip(DRAWS, DRAWS[1:]):
        if a['t1'] < t < b['t0']:
            u = (t - a['t1']) / (b['t0'] - a['t1']); m = float(ease((u - .12) / .76))
            p = a['P'][-1] + (b['P'][0] - a['P'][0] * 0 - a['P'][-1]) * m
            return 1, p[0], p[1], .45 * math.sin(math.pi * u) ** .8, yaw(*p)
    last = DRAWS[-1]
    if last['t1'] < t <= last['t1'] + .8:          # leave right, lifting
        u = (t - last['t1']) / .8; m = float(ease(u)) ** 1.3; p = last['P'][-1] + (PARK - last['P'][-1]) * m
        return int(u < .999), p[0], p[1], .5 * float(ease(u / .4)) + .4 * m, yaw(*p)
    if t >= TEND - BACK:                           # come back from the right and set down on the heart's cusp
        u = min(1, (t - (TEND - BACK)) / BACK); b = DRAWS[0]['P'][0]; k = (1 - u) ** 2
        p = b + (PARK - b) * k; return 1, p[0], p[1], .9 * k ** .7, yaw(*p)
    return 0, PARK[0], PARK[1], .9, PSI0

WIN = np.array([0.0, -5.6]); WOUT = np.array([3.2, 5.0])
def big(t):
    """(vis, x, z, lift)"""
    if W['t0'] <= t <= W['t1']:
        p = at_stroke(W, t); return 1, p[0], p[1], 0.0
    t_in = W['t0'] - .85
    if t_in <= t < W['t0']:                         # glides in low from beyond the far edge and settles flat
        u = (t - t_in) / .85; k = (1 - float(ease(u))) ** 1.5; p = W['P'][0] + (WIN - W['P'][0]) * k
        return 1, p[0], p[1], .9 * k ** .8
    if W['t1'] < t <= W['t1'] + AWAY:              # lifts off the near seam, leaves toward the lens and right
        u = (t - W['t1']) / AWAY; m = float(ease((u - .1) / .9)) ** 1.2; p = W['P'][-1] + (WOUT - W['P'][-1]) * m
        return int(u < .999), p[0], p[1], .35 * float(ease(u / .3)) + .9 * m
    return 0, 0.0, 0.0, 1.0


# ---------- per-frame tracks ----------
tf = np.arange(int(round(D * FPS)) + 1) / FPS + T0
LT = [little(t) for t in tf]; BT = [big(t) for t in tf]
r4 = lambda v: round(float(v), 4)
tr = dict(vis=[int(a[0]) for a in LT], x=[r4(a[1]) for a in LT], z=[r4(a[2]) for a in LT], lift=[r4(a[3]) for a in LT], yaw=[r4(a[4]) for a in LT],
          wvis=[int(a[0]) for a in BT], wx=[r4(a[1]) for a in BT], wz=[r4(a[2]) for a in BT], wlift=[r4(a[3]) for a in BT])
tg = np.arange(int(round(D * SUB)) + 1) / SUB + T0
spd = np.zeros_like(tg); px = np.zeros_like(tg)
for s in STROKES:
    m = (tg >= s['t0']) & (tg <= s['t1'])
    xs = np.interp(tg[m], s['T'], s['P'][:, 0]); zs = np.interp(tg[m], s['T'], s['P'][:, 1])
    spd[m] = np.hypot(np.gradient(xs), np.gradient(zs)) * SUB
tr['spd'] = [r4(v) for v in np.interp(tf, tg, spd)]
tr['sx'] = [r4(x if v else 0) for x, v in zip(tr['x'], tr['vis'])]     # x of the sounding brush (little; the wipe is centred)


def pack(s):
    T, P = s['T'], s['P']; keep = [0]; acc = 0.0
    for i in range(1, len(T)):
        acc += math.hypot(*(P[i] - P[i - 1]))
        if acc >= (.04 if s['kind'] == 'wipe' else .015) or i == len(T) - 1 or ((P[i] == P[i - 1]).all() and (P[i - 1] != P[keep[-1]]).any()):
            keep.append(i); acc = 0.0
    return [[r4(P[i, 0]), r4(P[i, 1]), r4(T[i])] for i in keep]
EVS = [dict(kind=s['kind'], shape=s['shape'], t0=r4(s['t0']), t1=r4(s['t1']), w=(2 * WIPE_HW if s['kind'] == 'wipe' else LW), pts=pack(s)) for s in STROKES]

def corner_times(s):
    T, P = s['T'], s['P']
    return [r4(T[i]) for i in range(1, len(T) - 1) if (P[i] == P[i - 1]).all() and not (P[i] == P[i + 1]).all()]
snd = dict(down=[[r4(s['t0']), r4(s['P'][0, 0]), s['shape']] for s in STROKES],
           lift=[[r4(s['t1']), r4(s['P'][-1, 0]), s['shape']] for s in STROKES],
           corners=[[t, s['shape']] for s in STROKES for t in corner_times(s)])
PAY = dict(t0=r4(W['t0']), t1=r4(W['t1']))
ev = dict(title='Velvet drawing', fps=FPS, duration=D, T0=r4(T0), TEND=r4(TEND), HOOK=r4(HOOK), CU=CU, LW=LW, WS=WS,
          WIPE_HW=WIPE_HW, payoff=PAY, strokes=EVS, track=tr, snd=snd)
json.dump(ev, open(os.path.join(HERE, 'events.json'), 'w'), separators=(',', ':'))
print(f'duration {D:.3f} s ({round(D * FPS)} frames), T0 {T0:.3f}, TEND {TEND:.3f}')
for s in STROKES:
    v = np.hypot(*np.gradient(s['P'], axis=0).T) / np.maximum(np.gradient(s['T']), 1e-9)
    print(f"  {s['shape']:6s} {s['t0']:6.2f}-{s['t1']:6.2f}  ({s['t1'] - s['t0']:.2f} s)  peak speed {v.max():.2f} u/s  x {s['P'][:, 0].min():+.2f}..{s['P'][:, 0].max():+.2f}  z {s['P'][:, 1].min():+.2f}..{s['P'][:, 1].max():+.2f}")
print(f"payoff wipe {W['t0']:.2f}-{W['t1']:.2f} s = {W['t0'] / D * 100:.0f}-{W['t1'] / D * 100:.0f} % of runtime; clean rest {REST + BACK:.2f} s before the next touchdown")
