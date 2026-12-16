"""Plan short-09 (Object Spa, owner idea Dec 16): drawing shapes into a merlot velvet pillow with a little brush.

Writes events.json, the single source of truth for short.html (picture) and sound.py (sound).
World units: 1 = 10 cm. The pillow sits on the table (y = 0); its long side runs along z (toward the camera, +z).

The pillow's pile is combed smooth toward the camera (deep, dark). The brush is held like a pencil, tilted on its
toe, and draws a 2.6 cm line: the pile it passes is lifted and laid along the stroke, so every line reads as a
silvery band (brightest where it runs away from the lens). Three shapes are drawn down the centre of the pillow,
far to near: a heart, a star, a little sun (a circle, then eight flicked rays). The PAYOFF is one long wipe: the brush
is laid flat, its full length across the column, and swept from the far seam to the near seam in a single stroke. It
combs the pile back toward the camera and erases all three shapes in one pass, leaving the pillow uniform again.
The wipe is also the loop's reset: the clean pillow is exactly the state before the heart starts.

Drawing time tau starts at 0 = the heart's touchdown. Main time t = tau - HOOK, so frame 1 (t = 0) shows the heart
about 45 % drawn (left lobe done, the brush rounding into the tip). The video is D seconds long:
  video v < TEND  -> state(t = v)
  video v >= TEND -> state(t = v - D)     (the heart's touchdown and first HOOK seconds: the last frame flows into frame 1)
The drawn state is rebuilt from the strokes for every t (pure function of t).
"""
import json, math, os
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
FPS = 60
SUB = 240                                   # fine sampling rate for paths and motion
CU = dict(A=1.75, B=2.6, bow=-.035, H=1.12, seam=.32, p=2.4, q=.6, wr=.014)
LW = .21                                    # drawn line width (2.1 cm), the brush toe
BS = 1.25                                   # brush scale (13.5 cm clothes brush)
TIPX = .54 * BS                             # the toe (pivot) sits this far along the brush's long axis from the bed centre
WIPE_HW = .78                               # half-width of the band the flat brush combs smooth
PSI0 = math.atan2(.32, -.95)                # drawing pose: the toe points near-left, the body rises away from the lens to the far right (never hides the toe)
TILT_D, TILT_W = .6, 0.0                    # drawing tilt (34 deg on the toe) / flat for the wipe
HEART_C, STAR_C, SUN_C = (0.0, -1.55), (0.0, .02), (0.0, 1.5)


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
    """dense polyline -> arc-length table (cumulative length, points)."""
    P = np.asarray(P, float); d = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]
    n = max(2, int(d[-1] / step)); s = np.linspace(0, d[-1], n)
    return s, np.stack([np.interp(s, d, P[:, 0]), np.interp(s, d, P[:, 1])], 1)


# ---------- the shapes: lists of pieces (a piece = one smooth move between corners) ----------
def heart_pieces():
    k = 1.1 / 32; cx, cz = HEART_C
    def pt(tt): X = 16 * np.sin(tt) ** 3; Y = 13 * np.cos(tt) - 5 * np.cos(2 * tt) - 2 * np.cos(3 * tt) - np.cos(4 * tt); return np.stack([cx + k * X, cz - k * Y], 1)
    left = pt(np.linspace(0, -np.pi, 900))        # cusp -> round the left lobe -> tip
    right = pt(np.linspace(np.pi, 0, 900))        # tip -> up the right side -> cusp
    return [left, right], [.22]                   # a brief pause at the tip


def star_pieces(R=.58, r=.245):
    cx, cz = STAR_C; V = []
    for i in range(11):
        ph = math.radians(36 * i); rho = R if i % 2 == 0 else r
        V.append((cx + rho * math.sin(ph), cz - rho * math.cos(ph)))
    pieces = [np.linspace(V[i], V[i + 1], 120) for i in range(10)]
    return pieces, [.1 if (i + 1) % 2 == 0 else .07 for i in range(9)]   # outer points a touch longer


def circle_piece(rad=.22):
    cx, cz = SUN_C; a = np.linspace(0, 2 * np.pi + .12, 900)   # from the top, clockwise on screen, closing with a small overlap
    return [np.stack([cx + rad * np.sin(a), cz - rad * np.cos(a)], 1)], []


RAY_A = [22.5 + 45 * k for k in range(8)]
def ray_piece(k, r0=.39, r1=.62):
    cx, cz = SUN_C; a = math.radians(RAY_A[k])
    return np.stack([cx + np.linspace(r0, r1, 60) * math.sin(a), cz - np.linspace(r0, r1, 60) * math.cos(a)], 1)


# ---------- timeline in drawing time tau ----------
STROKES = []     # dict(kind, shape, t0, t1, times[], pts[], taper)
MOVES = []       # brush pose keyframes between strokes are generated from these
def stroke(kind, shape, pieces, pauses, tau0, speed, acc=.18, dec=.2, taper_end=0.0, first_ramp=None):
    """time-parameterise a piecewise path: each piece is a smooth trapezoid move (sin^2 ramps), pauses at corners."""
    T, P = [], []; t = tau0
    for i, pc in enumerate(pieces):
        s, pts = resample(pc)
        L = s[-1]; dur = L / speed * (1 + .5 * (acc + dec))
        a = acc if (i or first_ramp is None) else first_ramp
        n = max(3, int(dur * SUB)); u = np.linspace(0, 1, n + 1)
        f = trap(u, a, dec) * L
        xs = np.interp(f, s, pts[:, 0]); zs = np.interp(f, s, pts[:, 1])
        tt = t + u * dur
        if T: tt, xs, zs = tt[1:], xs[1:], zs[1:]
        T += list(tt); P += list(zip(xs, zs)); t += dur
        if i < len(pieces) - 1:
            pz = pauses[i]; T.append(t + pz); P.append(P[-1]); t += pz
    st = dict(kind=kind, shape=shape, t0=tau0, t1=t, T=np.array(T), P=np.array(P), taper=taper_end)
    STROKES.append(st)
    return t


tau = 0.0
tau = stroke('draw', 'heart', *heart_pieces(), tau, speed=1.02, acc=.14, dec=.2)
HOP = .52
tau += HOP
tau = stroke('draw', 'star', *star_pieces(), tau, speed=1.55, acc=.3, dec=.32)
tau += HOP
tau = stroke('draw', 'circle', *circle_piece(), tau, speed=1.0, acc=.18, dec=.24)
tau += .36
for k in range(8):
    tau = stroke('draw', 'ray', [ray_piece(k)], [], tau, speed=1.25, acc=.3, dec=.08, taper_end=.6)
    if k < 7: tau += .16
SETUP = 1.05                                       # lift, carry to the far end, turn flat, settle
tau += SETUP
WIPE_Z0, WIPE_Z1 = -2.22, 2.3
wipe = np.stack([np.zeros(600), np.linspace(WIPE_Z0, WIPE_Z1, 600)], 1)
tau = stroke('wipe', 'wipe', [wipe], [], tau, speed=3.6, acc=.28, dec=.34)
W = STROKES[-1]
AWAY, REST, BACK = .95, 1.0, 1.05                  # the brush lifts and leaves right, the clean pillow rests, it comes back
D_TAU = tau + AWAY + REST + BACK                    # next heart touchdown
HOOK = 2.3                                          # frame 1 = tau 2.1 (heart about half drawn: left lobe done, rounding into the tip)
T0 = -HOOK
D = round(D_TAU * FPS) / FPS
TEND = T0 + D
shift = -HOOK
for s in STROKES: s['t0'] += shift; s['t1'] += shift; s['T'] = s['T'] + shift


# ---------- brush pose (tip/toe position, yaw, tilt, lift) ----------
def tilt_for(s): return TILT_W if s['kind'] == 'wipe' else TILT_D
def yaw_for(s, x, z):
    if s['kind'] == 'wipe': return math.pi
    c = {'heart': HEART_C, 'star': STAR_C, 'circle': SUN_C, 'ray': SUN_C}[s['shape']]
    return PSI0 + .2 * (x - c[0]) / .6 + .1 * (z - c[1]) / .6       # the hand pivots a little as it draws
def toe_of(s, x, z):
    """stroke point -> toe position. Drawing: the toe is the stroke point. Wipe: the stroke point is the bed centre."""
    if s['kind'] == 'wipe': return x - TIPX, z                   # yaw -pi: the toe is to the left of the centre
    return x, z
def at_stroke(s, t):
    x = float(np.interp(t, s['T'], s['P'][:, 0])); z = float(np.interp(t, s['T'], s['P'][:, 1])); return x, z
def end_pose(s, which):
    t = s['t0'] if which == 0 else s['t1']; x, z = at_stroke(s, t); tx, tz = toe_of(s, x, z)
    return np.array([tx, tz, yaw_for(s, x, z), tilt_for(s)])

PARK = np.array([4.6, .9, PSI0 + .4, .2])          # off screen right
def hop(a, b, u, h, flick=0.0):
    """between two contact poses: lift, travel, set down. flick: a quick extra tilt as the brush leaves."""
    m = float(ease((u - .12) / .76))
    p = a + (b - a) * m
    lift = h * math.sin(math.pi * min(1, max(0, u))) ** .8
    p[3] += flick * math.sin(math.pi * min(1, u / .45)) * (u < .45)
    return p, lift

def pose(t):
    """(vis, toe x, toe z, yaw, tilt, lift, contact)"""
    if t >= TEND: t = TEND
    for s in STROKES:
        if s['t0'] <= t <= s['t1']:
            x, z = at_stroke(s, t); tx, tz = toe_of(s, x, z)
            return 1, tx, tz, yaw_for(s, x, z), tilt_for(s), 0.0, 1
    for a, b in zip(STROKES, STROKES[1:]):
        if a['t1'] < t < b['t0']:
            u = (t - a['t1']) / (b['t0'] - a['t1'])
            if b['kind'] == 'wipe':          # lift high, carry to the far end, turn flat, settle gently
                p, lift = hop(end_pose(a, 1), end_pose(b, 0), u, .55, .12)
            elif a['shape'] == 'ray':
                p, lift = hop(end_pose(a, 1), end_pose(b, 0), u, .16, .18)
            else:
                p, lift = hop(end_pose(a, 1), end_pose(b, 0), u, .34, .2)
            return 1, p[0], p[1], p[2], p[3], lift, 0
    first, last = STROKES[0], STROKES[-1]
    w1 = last['t1']
    if w1 < t <= w1 + AWAY:                   # rise off the near seam and leave to the right, low over the table
        u = (t - w1) / AWAY; a = end_pose(last, 1); m = float(ease((u - .15) / .85)) ** 1.3
        p = a + (PARK - a) * m; lift = .5 * float(ease(u / .35)) + .3 * m
        p[3] = a[3] + .14 * math.sin(math.pi * min(1, u / .3)) * (u < .3) + (PARK[3] - a[3]) * m
        return int(u < .999), p[0], p[1], p[2], p[3], lift, 0
    if t < TEND - BACK: return 0, PARK[0], PARK[1], PARK[2], PARK[3], .8, 0
    u = (t - (TEND - BACK)) / BACK            # come back from the right and set the toe down on the heart's cusp
    b = end_pose(first, 0); k = (1 - u) ** 2
    p = b + (PARK - b) * k; lift = .8 * k ** .7
    return 1, p[0], p[1], p[2], p[3], lift, 0


# ---------- per-frame tracks ----------
tf = np.arange(int(round(D * FPS)) + 1) / FPS + T0
PP = [pose(t) for t in tf]
tr = {k: [round(float(p[i]), 4) for p in PP] for i, k in enumerate(['vis', 'x', 'z', 'yaw', 'tilt', 'lift', 'on'])}
tr['vis'] = [int(v) for v in tr['vis']]; tr['on'] = [int(v) for v in tr['on']]
# brush speed (contact point, units/s) on the fine grid, for the sound
tg = np.arange(int(round(D * SUB)) + 1) / SUB + T0
spd = np.zeros_like(tg); cx = np.zeros_like(tg); kind = np.zeros_like(tg)
for s in STROKES:
    m = (tg >= s['t0']) & (tg <= s['t1'])
    xs = np.interp(tg[m], s['T'], s['P'][:, 0]); zs = np.interp(tg[m], s['T'], s['P'][:, 1])
    v = np.hypot(np.gradient(xs), np.gradient(zs)) * SUB if m.sum() > 2 else 0
    spd[m] = v; cx[m] = xs; kind[m] = 2 if s['kind'] == 'wipe' else 1
fr = lambda a: [round(float(v), 4) for v in np.interp(tf, tg, a)]
tr['spd'] = fr(spd)

# ---------- strokes for the shader (decimated to ~0.012-unit steps, with their times) ----------
def pack(s):
    T, P = s['T'], s['P']; keep = [0]; acc = 0.0
    for i in range(1, len(T)):
        acc += math.hypot(*(P[i] - P[i - 1]))
        if acc >= (.03 if s['kind'] == 'wipe' else .012) or i == len(T) - 1 or (P[i] == P[i - 1]).all() and (P[i - 1] != P[keep[-1]]).any():
            keep.append(i); acc = 0.0
    return [[round(float(P[i, 0]), 4), round(float(P[i, 1]), 4), round(float(T[i]), 4)] for i in keep]
EVS = [dict(kind=s['kind'], shape=s['shape'], t0=round(s['t0'], 4), t1=round(s['t1'], 4), taper=s['taper'],
            w=(2 * WIPE_HW if s['kind'] == 'wipe' else LW), pts=pack(s)) for s in STROKES]

# ---------- sound events ----------
def corner_times(s):
    T, P = s['T'], s['P']; out = []
    for i in range(1, len(T) - 1):
        if (P[i] == P[i - 1]).all() and not (P[i] == P[i + 1]).all(): out.append(round(float(T[i]), 4))
    return out
snd = dict(
    down=[[round(s['t0'], 4), round(float(s['P'][0, 0]), 3), s['shape']] for s in STROKES],
    lift=[[round(s['t1'], 4), round(float(s['P'][-1, 0]), 3), s['shape']] for s in STROKES],
    corners=[[t, s['shape']] for s in STROKES for t in corner_times(s)],
    strokes=[[round(s['t0'], 4), round(s['t1'], 4), s['shape']] for s in STROKES],
)
PAY = dict(t0=round(W['t0'], 4), t1=round(W['t1'], 4))

ev = dict(title='Velvet drawing', fps=FPS, duration=D, T0=T0, TEND=round(TEND, 4), HOOK=HOOK, CU=CU, LW=LW, BS=BS, TIPX=TIPX,
          WIPE_HW=WIPE_HW, payoff=PAY, strokes=EVS, track=tr, snd=snd,
          shapes=dict(heart=HEART_C, star=STAR_C, sun=SUN_C))
json.dump(ev, open(os.path.join(HERE, 'events.json'), 'w'), separators=(',', ':'))
print(f'duration {D:.3f} s ({round(D * FPS)} frames), T0 {T0}, TEND {TEND:.3f}')
for s in STROKES:
    print(f"  {s['shape']:7s} {s['t0']:6.2f}-{s['t1']:6.2f}  ({s['t1'] - s['t0']:.2f} s)  peak speed {np.max(np.hypot(*np.gradient(s['P'], axis=0).T) / np.gradient(s['T'])):.2f} u/s")
print(f"payoff wipe {W['t0']:.2f}-{W['t1']:.2f}  = video {(W['t0'] - T0) / D * 0:.0f}{W['t0'] / D * 100:.0f}-{W['t1'] / D * 100:.0f} % of runtime")
