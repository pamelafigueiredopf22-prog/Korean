"""Plan short-05 (Object Spa, slate S02): lint-rolling a dusty sage velvet cushion.

Decides the whole timeline and writes events.json, which BOTH short.html (three.js) and sound.py read.
World units: 1 = 10 cm. The cushion sits on the table (y = 0), its long side runs along z (toward the camera).

Main timeline t runs from T0 = -1.0 to TEND = 19.0. The video is 20 s long:
  video time v < 19  -> state(v)
  video time v >= 19 -> state(v - 20)     (the first stroke's first second, so the last frame flows into frame 1)
Everything before t = 0 (the roller touching down and starting stroke 1) is therefore the last second of the video.

Beats
  -1.0  roller swoops in from the left and touches down at the far end of stripe 1 (the last second of the video)
  -1.0 - 1.6   stroke 1 (x=-0.43, toward camera)          hook: half-clean stripe, roller mid-stroke
   2.15- 4.7   stroke 2 (x=-1.30, away)                    nap flips: silvery stripe next to a deep one
   5.4 - 7.9   stroke 3 (x=+1.30, toward camera)
   8.1 -10.3   macro: the full sticky sheet is peeled off in one slow tacky tear (mid payoff, release 10.0)
  10.3 -12.45  stroke 4 = the CENTRE stripe (x=+0.43, away); camera pushes in 8 %; stop 11.0-11.4 (breath) with the last
               clump 0.45 ahead in the upper-middle third; last pass over it; lift-off 12.45 (PAYOFF), glides out left
  12.45-14.0   'just right': the whole cushion clean
  13.55-17.6   walnut clothes brush: touchdown 14.0, one slow arc to 17.0 swirls a silvery band, lifts off right
  17.85-18.45  matched hard reset: the clean cushion slides out left, an identical dusty one slides in from the right
  18.3 -19.0   the roller swoops back in from the left (never through the top band)
"""
import json, math, os
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
rng = np.random.default_rng(11)
U = rng.uniform
FPS, D, T0, TEND = 60, 20.0, -1.6, 18.4
SUB = 240                                   # fine simulation rate
CU = dict(A=2.0, B=2.7, bow=-.035, H=1.0, seam=.32, p=2.4, q=.6, wr=.016)
RR, RW = .27, .98                           # roller radius, sheet width
LS = 2 * math.pi * RR * .995                # one sheet = one wrap
CUT1, CUT2 = 8.1, 10.3                      # macro shot
PEEL_TAB, PEEL_T0, PEEL_T1 = 8.3, 8.65, 10.0
GAMMA_P = math.pi - .12                     # peel line: just behind the top of the roller
SEAM1, SEAM2 = .7, 2.9                      # roller-frame angle of each sheet's leading edge
OUT_T0, OUT_T1 = 12.45, 13.9                 # roller lifts off after the last stroke and glides out left
SWOOP_T0 = 17.75                            # roller swoops back in from the left for the loop
RESET_T0, RESET_T1 = 17.2, 17.8           # matched hard reset: clean cushion slides out left, an identical dusty one slides in
SLIDE = 6.6                                 # slide distance (world units)
BR_IN, BR_T0, BR_T1, BR_OUT = 13.55, 14.0, 16.6, 17.15

# ---------- cushion surface (identical formula in short.html) ----------
def g(s): return np.power(np.clip(1 - np.power(np.abs(s), CU['p']), 0, 1), CU['q'])
def to_uv(x, z):
    u, v = x / CU['A'], z / CU['B']
    for _ in range(4):
        u = x / (CU['A'] * (1 - CU['bow'] * (1 - v * v)))
        v = z / (CU['B'] * (1 - CU['bow'] * (1 - u * u)))
    return np.clip(u, -1, 1), np.clip(v, -1, 1)
def wrinkle(u, v):
    w = 0.0
    for su in (-1, 1):
        for sv in (-1, 1):
            du, dv = su - u, sv - v; rho = np.sqrt(du * du + dv * dv) + 1e-6
            ang = np.arctan2(dv * sv, du * su) - math.pi / 4
            w = w + np.sin(ang * 9 + su * 1.3 + sv * .7) * np.exp(-rho / .32) * np.clip(rho / .1, 0, 1)
    return CU['wr'] * w
def h_uv(u, v): return CU['seam'] + CU['H'] * g(u) * g(v) + wrinkle(u, v) * g(u) ** .3 * g(v) ** .3
def h(x, z): u, v = to_uv(x, z); return h_uv(u, v)

# ---------- roller kinematics ----------
def ease(u): u = np.clip(u, 0, 1); return u * u * (3 - 2 * u)
_TRAP = {}
def trap(u, a=.12, b=.14):
    """fraction of the distance covered at normalized time u for a smooth accelerate-cruise-decelerate move."""
    if (a, b) in _TRAP: s, c = _TRAP[(a, b)]; return np.interp(np.clip(u, 0, 1), s, c)
    s = np.linspace(0, 1, 2001); v = np.ones_like(s)
    if a > 0: v = np.where(s < a, np.sin(np.pi / 2 * s / a) ** 2, v)
    if b > 0: v = np.where(s > 1 - b, np.sin(np.pi / 2 * (1 - s) / b) ** 2, v)
    c = np.concatenate([[0], np.cumsum((v[1:] + v[:-1]) / 2)]); c /= c[-1]; _TRAP[(a, b)] = (s, c)
    return np.interp(np.clip(u, 0, 1), s, c)

STROKES = [dict(x=-.43, z0=-1.95, z1=2.0, t0=-1.6, t1=.9),             # frame 1 lands at ~2/3 of stroke 1 (long clean stripe behind, roller mid-cushion)
           dict(x=-1.30, z0=2.0, z1=-1.95, t0=2.15, t1=4.7),            # lanes and ends keep the roller's edge >= .2 inside the piped seam (A=2.0, B=2.7)
           dict(x=1.30, z0=-1.95, z1=2.0, t0=5.4, t1=7.9),
           dict(x=.43, z0=2.0, z1=-1.6, t0=9.0, t1=12.45, final=True)]   # the CENTRE stripe is last; lift-off well inside the cushion
EXT = .9                                   # the finished stripe's clean band runs on past the stroke's end to the seam   # the CENTRE stripe is last; starts (virtually) during the macro shot
S4_STOP, S4_T_STOP, S4_T_GO = -.42, 11.0, 11.4
S4_T_REST = 12.2                            # the roller comes to rest .25 s before the payoff lift (room-tone breath before the hit)

def stroke_z(i, t):
    s = STROKES[i]
    if s.get('final'):
        if t < S4_T_STOP:   # constant speed from the virtual start, smooth stop at the last patch
            u = (t - s['t0']) / (S4_T_STOP - s['t0']); return s['z0'] + (S4_STOP - s['z0']) * trap(u, 0, .22)
        if t < S4_T_GO: return S4_STOP
        if t >= S4_T_REST: return s['z1']
        u = (t - S4_T_GO) / (S4_T_REST - S4_T_GO); return S4_STOP + (s['z1'] - S4_STOP) * trap(u, .4, .25)
    return s['z0'] + (s['z1'] - s['z0']) * trap((t - s['t0']) / (s['t1'] - s['t0']))

def pose(t):
    """display pose: (mode, x, z, lift). mode 0 = overhead, 1 = macro (pose set in short.html), 2 = off screen"""
    for i, s in enumerate(STROKES[:3]):
        if s['t0'] <= t <= s['t1']: return 0, s['x'], stroke_z(i, t), 0.0
    for i in range(2):                                  # lift, shift to the next stripe, set down
        a, b = STROKES[i], STROKES[i + 1]
        if a['t1'] < t < b['t0']:
            u = (t - a['t1']) / (b['t0'] - a['t1'])
            lift = .3 * ease(u / .35) * (1 - ease((u - .62) / .38))
            m = ease((u - .18) / .64)
            return 0, a['x'] + (b['x'] - a['x']) * m, a['z1'] + (b['z0'] - a['z1']) * m, float(lift)
    if STROKES[2]['t1'] < t < CUT1:
        u = (t - STROKES[2]['t1']) / (CUT1 - STROKES[2]['t1']); return 0, STROKES[2]['x'], STROKES[2]['z1'], float(.25 * ease(u))
    if CUT1 <= t < CUT2: return 1, 0, 0, 0
    if CUT2 <= t <= STROKES[3]['t1']: return 0, STROKES[3]['x'], stroke_z(3, t), 0.0
    if OUT_T0 < t < OUT_T1:                            # lift straight up first (the payoff, inside the cushion), then glide out low to the left
        u = (t - OUT_T0) / (OUT_T1 - OUT_T0); m = float(ease((u - .3) / .7))
        lift = .34 * float(ease(u / .28)) + .12 * m
        return 0, STROKES[3]['x'] - 5.4 * m ** 1.4, STROKES[3]['z1'] + .3 * m, float(lift)
    if SWOOP_T0 <= t < TEND:                           # swoop back in low from the left, decelerating to a gentle touchdown
        u = (t - SWOOP_T0) / (TEND - SWOOP_T0); k = (1 - u) ** 2
        return 0, STROKES[0]['x'] - 5.2 * k, STROKES[0]['z0'] + .3 * k, float(.42 * k ** .7)
    if t >= TEND: return 0, STROKES[0]['x'], STROKES[0]['z0'], 0.0
    return 2, STROKES[3]['x'], -5.0, 2.2

# ---------- the peel ----------
def peel_P(t):
    if t < PEEL_TAB: return 0.0
    if t < PEEL_T0: return .05 * float(ease((t - PEEL_TAB) / (PEEL_T0 - PEEL_TAB)))
    u = min(1.0, (t - PEEL_T0) / (PEEL_T1 - PEEL_T0))
    return .05 + (LS - .05) * (u ** 1.35 * .8 + float(ease(u)) * .2)

# ---------- simulate on a fine grid ----------
tg = np.arange(int(round((TEND - T0) * SUB)) + 1) / SUB + T0
P = [pose(t) for t in tg]
mode = np.array([p[0] for p in P]); rx = np.array([p[1] for p in P]); rz = np.array([p[2] for p in P]); rl = np.array([p[3] for p in P])
# roll angle: integrates z travel while the roller is down; the macro shot shows the peel's own spin; stroke 4 has its own track
th = np.zeros_like(tg); th4 = np.zeros_like(tg)
for k in range(1, len(tg)):
    th[k] = th[k - 1] + ((rz[k] - rz[k - 1]) / RR if mode[k] == 0 and mode[k - 1] == 0 and rl[k] < 1e-6 and rl[k - 1] < 1e-6 else 0)
z4 = np.array([stroke_z(3, min(max(t, STROKES[3]['t0']), STROKES[3]['t1'])) for t in tg])
TH4_0 = 0.0
th4 = TH4_0 + (z4 - STROKES[3]['z0']) / RR
th_disp = th.copy()
mac = (tg >= CUT1) & (tg < CUT2)
th_disp[mac] = [GAMMA_P - SEAM1 - peel_P(t) / RR for t in tg[mac]]
post = (tg >= CUT2) & (tg <= OUT_T1)
th_disp[post] = th4[post]
th_disp[tg > OUT_T1] = 0.0     # off screen: back to the stroke-1 start angle before the swoop

def theta_at(t, track=th): return float(np.interp(t, tg, track))

# ---------- lint ----------
def stroke_of(x):
    for i, s in enumerate(STROKES):
        if abs(x - s['x']) <= RW / 2 + .005: return i
    return None
SEAM_KEEP = .25
def lint_ok(x, z):
    u, v = to_uv(x, z)
    if not (-1.75 <= x <= 1.75 and abs(z) <= 2.28): return False   # inside the outer lanes' reach (x = +-1.30 +- RW/2)
    if min((1 - abs(u)) * CU['A'], (1 - abs(v)) * CU['B']) < SEAM_KEEP: return False   # lint never sits on the shoulder next to the piping
    i = stroke_of(x)
    if i is not None:   # nothing beyond the stroke's end (that bit is only swept clean by the band's run-on)
        s = STROKES[i]
        if (z - s['z1']) * np.sign(s['z1'] - s['z0']) > -.03: return False
    return True and h_uv(u, v) > CU['seam'] + .16
fib = []   # [variant, x, z, yaw, scale, color, tp]
COLS = ['#efebe3', '#e6e1d8', '#d9d4cb', '#c9c5bf', '#ddd0bb', '#e7c9c0', '#c4cfdc', '#f4f1ea', '#bdb7ae']
CW = [.2, .17, .14, .1, .1, .06, .06, .12, .05]
def lowfreq(x, z): return .55 + .45 * math.sin(x * 1.7 + 1.1) * math.sin(z * 1.3 + .4) + .25 * math.sin(x * 3.1 - z * 2.3)
def add(var, x, z, scale, yaw=None):
    if not lint_ok(x, z): return
    fib.append([var, x, z, U(0, 2 * math.pi) if yaw is None else yaw, scale, int(rng.choice(len(COLS), p=np.array(CW) / sum(CW)))])
counts = {0: 1050, 1: 700, 2: 300, 3: 110, 4: 10}
for var, n in counts.items():
    m = 0
    while m < n:
        x, z = U(-1.9, 1.84), U(-2.3, 2.3)
        if U() > lowfreq(x, z) * .8 + .2: continue
        add(var, x, z, {0: U(.7, 1.3), 1: U(.75, 1.25), 2: U(.8, 1.2), 3: U(.7, 1.35), 4: U(.8, 1.15)}[var]); m += 1
# small fuzz clusters (lint gathers)
for _ in range(18):
    cx, cz = U(-1.8, 1.8), U(-2.2, 2.2)
    for _ in range(int(U(8, 18))): add(int(rng.choice([0, 1, 3], p=[.5, .3, .2])), cx + rng.normal(0, .05), cz + rng.normal(0, .05), U(.8, 1.2))
# THE LAST PATCH: a fluffy clump and two threads at the far end of stripe 4 (the payoff)
LP = (.43, -.9)
for _ in range(26): add(3, LP[0] + rng.normal(0, .07), LP[1] + rng.normal(0, .06), U(1.1, 1.6))
for _ in range(80): add(int(rng.choice([0, 1, 2])), LP[0] + rng.normal(0, .1), LP[1] + rng.normal(0, .08), U(.9, 1.3))
add(4, LP[0] + .05, LP[1] + .02, 1.25, .35); add(4, LP[0] - .12, LP[1] - .04, 1.05, 2.4)

_PT = {}
def pick_time(i, z):
    s = STROKES[i]
    if i not in _PT:
        ts = tg[(tg >= s['t0']) & (tg <= s['t1'])]; _PT[i] = (ts, np.array([stroke_z(i, t) for t in ts]) * np.sign(s['z1'] - s['z0']))
    ts, zs = _PT[i]
    zq = z * np.sign(s['z1'] - s['z0'])
    j = np.searchsorted(zs, zq)     # monotonic non-decreasing
    if j <= 0: return float(ts[0])
    if j >= len(ts): return None
    a, b = zs[j - 1], zs[j]; return float(ts[j - 1] + (ts[j] - ts[j - 1]) * ((zq - a) / (b - a) if b > a else 0))

FIB = []
for var, x, z, yaw, sc, col in fib:
    i = stroke_of(x); tp = pick_time(i, z) if i is not None else None
    if tp is None: FIB.append(dict(v=var, x=x, z=z, a=yaw, s=sc, c=col, tp=99.0, ts=99.0, ph=0, sh=0, ar=0)); continue
    if i == 3: ph = -(TH4_0 + (z - STROKES[3]['z0']) / RR); sheet = 2; tshow = max(tp, CUT2)
    else: ph = -theta_at(tp); sheet = 1; tshow = tp
    seam = SEAM1 if sheet == 1 else SEAM2
    arc = RR * ((ph - seam) % (2 * math.pi))
    FIB.append(dict(v=var, x=x, z=z, a=yaw, s=sc, c=col, tp=tp, ts=tshow, ph=ph, sh=sheet, ar=arc))

# ---------- the brush: one slow stroke along an arc, away from the camera ----------
BC, BR, BHW = (2.9125, 0.0), 3.04, .34              # R keeps the band's inner edge (R - hw) off the stripe-1/4 boundary at x = 0 (no tangent sliver)
BA0, BA1 = math.atan2(2.25, .55 - BC[0]), math.atan2(-2.25, .55 - BC[0]) + 2 * math.pi
def brush_angle(t):
    if t <= BR_T0: return BA0
    if t >= BR_T1: return BA1
    return BA0 + (BA1 - BA0) * float(trap((t - BR_T0) / (BR_T1 - BR_T0), .22, .25))
def brush_pose(t):
    """(visible, x, z, yaw, lift)"""
    if t < BR_IN or t > BR_OUT + .05: return 0, 0, 0, 0, 0
    a = brush_angle(t); x, z = BC[0] + BR * math.cos(a), BC[1] + BR * math.sin(a); yaw = a     # long axis radial
    if t < BR_T0:
        k = (1 - float(ease((t - BR_IN) / (BR_T0 - BR_IN)))) ** 1.6; return 1, x + .3 * k, z + 2.4 * k, yaw, 1.3 * k
    if t > BR_T1:   # lifts and leaves to the right (never through the top band)
        k = float(ease((t - BR_T1) / (BR_OUT - BR_T1))) ** 1.3; return 1, x + 4.2 * k, z + .5 * k, yaw, 1.2 * k
    return 1, x, z, yaw, 0.0

# ---------- per-frame tracks for short.html ----------
tf = np.arange(int(round((TEND - T0) * FPS)) + 1) / FPS + T0
def fr(arr): return [round(float(v), 4) for v in np.interp(tf, tg, arr)]
prog = []
for i, s in enumerate(STROKES):
    p = []
    for t in tf:
        if t < s['t0']: p.append(0.0); continue
        z = stroke_z(i, min(t, s['t1'])); f = (z - s['z0']) / (s['z1'] - s['z0'])
        if i == 3 and t < CUT2: f = 0.0
        p.append(round(float(np.clip(f, 0, 1)), 4))
    prog.append(p)
bp = [brush_pose(t) for t in tf]
def shadow_fade(t):
    if OUT_T0 < t < OUT_T1:   # gliding out: fade the shadow while the roller is still well inside the frame
        x = pose(t)[1]; return float(1 - ease((-x - .4) / 1.1))
    if SWOOP_T0 <= t < TEND: return float(ease((t - (TEND - .3)) / .28))
    if OUT_T1 <= t < SWOOP_T0: return 0.0
    return 1.0
shf = [round(shadow_fade(t), 4) for t in tf]
mode_f = [int(mode[np.searchsorted(tg, t - 1e-9)]) if t < TEND else 0 for t in tf]

# ---------- sound events ----------
def vid(t): return t + D if t < 0 else t                 # main time -> audio time
snd = dict(picks=[], seam=[], down=[], lift=[], roll=[])
for f in FIB:
    if f['tp'] > 90 or (f['sh'] == 2 and f['tp'] < CUT2): continue
    snd['picks'].append([round(vid(f['tp']), 4), round(f['x'], 3), f['v'], round(f['s'], 2)])
for i, s in enumerate(STROKES):
    a = s['t0'] if i < 3 else CUT2
    snd['roll'].append(dict(t0=round(a, 4), t1=s['t1'], x=s['x']))
    # the sheet's leading edge passes the contact line once per turn: a soft 'tk'
    track = th4 if i == 3 else th; seam = SEAM2 if i == 3 else SEAM1
    m = (tg >= a) & (tg <= s['t1']); ang = (seam + track[m]) / (2 * math.pi)   # contact at world angle 0 when seam + theta = 2 pi k
    c = np.nonzero(np.diff(np.floor(ang)) != 0)[0]
    snd['seam'] += [[round(vid(float(tg[m][j])), 4), s['x']] for j in c]
snd['down'] = [[round(vid(STROKES[0]['t0']), 4), STROKES[0]['x'], .5], [STROKES[1]['t0'], STROKES[1]['x'], .8], [STROKES[2]['t0'], STROKES[2]['x'], .8], [CUT2, STROKES[3]['x'], .0]]
snd['lift'] = [[STROKES[0]['t1'], STROKES[0]['x'], .8], [STROKES[1]['t1'], STROKES[1]['x'], .8], [STROKES[2]['t1'], STROKES[2]['x'], .8], [12.45, STROKES[3]['x'], 1.6]]

ev = dict(title='Velvet lint roller', fps=FPS, duration=D, T0=T0, TEND=TEND, CU=CU, RR=RR, RW=RW, LS=LS,
          CUT1=CUT1, CUT2=CUT2, PEEL=[PEEL_TAB, PEEL_T0, PEEL_T1], GAMMA_P=GAMMA_P, SEAM=[SEAM1, SEAM2],
          OUT=[OUT_T0, OUT_T1], RESET=[RESET_T0, RESET_T1], SLIDE=SLIDE, SWOOP_T0=SWOOP_T0, BRUSH=dict(C=BC, R=BR, hw=BHW, a0=BA0, a1=BA1, t=[BR_IN, BR_T0, BR_T1, BR_OUT]),
          strokes=STROKES, EXT=EXT, S4=dict(stop=S4_STOP, t_stop=S4_T_STOP, t_go=S4_T_GO, t_rest=S4_T_REST), payoff=12.45, last_patch=LP,
          track=dict(mode=mode_f, x=fr(rx), z=fr(rz), lift=fr(rl), th=fr(th_disp), prog=prog, shf=shf,
                     peel=[round(peel_P(t), 4) for t in tf],
                     bv=[b[0] for b in bp], bx=[round(b[1], 4) for b in bp], bz=[round(b[2], 4) for b in bp], byaw=[round(b[3], 4) for b in bp], bl=[round(b[4], 4) for b in bp],
                     ba=[round(brush_angle(t), 4) for t in tf]),
          cols=COLS,
          fib=[[f['v'], round(f['x'], 4), round(f['z'], 4), round(f['a'], 3), round(f['s'], 3), f['c'], round(f['ts'], 4), round(f['ph'], 4), f['sh'], round(f['ar'], 4), round(f['tp'], 4)] for f in FIB],
          snd=snd)
json.dump(ev, open(os.path.join(HERE, 'events.json'), 'w'), separators=(',', ':'))
n1 = sum(1 for f in FIB if f['sh'] == 1); n2 = sum(1 for f in FIB if f['sh'] == 2)
print(f"duration {D}s, {len(FIB)} lint pieces (sheet1 {n1}, sheet2 {n2}, never {len(FIB) - n1 - n2}), {len(snd['picks'])} pick ticks, {len(snd['seam'])} seam ticks")
for i, s in enumerate(STROKES): print(f"  stroke {i + 1}: x {s['x']:+.2f}  t {s['t0']:5.2f}-{s['t1']:5.2f}  z(0)={stroke_z(i, max(0, s['t0'])):+.2f}")
