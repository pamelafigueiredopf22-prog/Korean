"""Plan short-03 (Object Spa, slate S03): peeling the factory film off a lacquered gradient slab.

Decides the whole timeline and writes events.json, which BOTH short.html (three.js) and sound.py read,
so every tick, pop, tap and landing is sample-locked to its frame.

World: metres-ish units. Table at y=0, travertine tray on it, the slab on the tray, its long side toward the camera (+z).
Round 3 recomposition: the film peels STRAIGHT from the far edge toward the camera, so the peel line always sits on the
frame's vertical centre line and the contact (flat film -> short web -> roll) faces the lens. The peeled film winds onto a
ROLL (cylindrical peel module) that rides just behind the peel front: R = sqrt(R0^2 + A * THK / pi), A = wound length.
The film's first S_TAB (the clay pull tab) is wound first and becomes the roll's clay core.

Beats (15.0 s, 60 fps):
  0.0   the roll is already turning, peel line in the upper-middle third (frame 1 = action)
  1.9-8.6 trapped bubbles flatten as the peel front reaches them; 4.x/5.x the roll climbs onto / off the brass medallion
  6.8   the big trapped bubble swells for 0.45 s and pops right at the peel front
  9.0-9.28 the peel runs fast; 9.28-9.60 the roll clings with the last 15% (the near strip) still under film (breath)
  9.60  PAYOFF: the roll lets go: it rips across the last strip in 4 frames (milky -> mirror, bloom on the lacquer,
        a fast gleam sweep across the whole slab) and springs off frame-right; it lands off-frame at ~9.95 s
  10.9 / 11.8 two soft wooden-dowel taps (different pitch)
  12.6-13.4 a fresh film floats down (from <= 0.35 above the slab); 13.4-14.0 it settles centre-first
  14.0-15.0 the far edge curls into a new roll and the peel restarts at the frame-1 speed = loop
"""
import json, math, os
import numpy as np
from scipy.interpolate import PchipInterpolator

HERE = os.path.dirname(os.path.abspath(__file__))
rng = np.random.default_rng(303)
U = rng.uniform
FPS, DUR = 60, 15.0
NF = int(round(DUR * FPS))
T = np.arange(NF) / FPS

# ---- geometry ----
W, D, H = 0.86, 2.2, 0.16            # slab width (x), depth (z), thickness
TRAY = 0.05
TOP = TRAY + H
TILT = math.radians(18.0)            # the peel line is tilted 18 deg: it starts at the far-left corner, ends at the near-right
CORNER = np.array([-W / 2, -D / 2])  # origin of the peel coordinates
DIR = np.array([math.sin(TILT), math.cos(TILT)])   # the peel runs toward the camera (and a little right)
NRM = np.array([-DIR[1], DIR[0]])    # along the roll's axis, toward its LEFT end (the end cap the camera sees)
L = W * math.sin(TILT) + D * math.cos(TILT)
MED = dict(x=0.06, z=-0.12, r=0.15, h=0.0, on=False)   # brass medallion: removed at owner's request (Dec 16), kept as data so code paths stay simple
S_TAB = .10                          # the clay pull tab: the first film to wind, it becomes the roll's clay core
R0, THK = .024, .0030                # roll core radius, effective film thickness (exaggerated so wraps read)
KR = THK / math.pi
def s_of(x, z): return float(np.dot(np.array([x, z]) - CORNER, DIR))

# ---- peel front f(t) (distance along DIR) ----
F0 = .46
T_BIG, T_FAST, T_HOLD, T_REL = 6.8, 9.0, 9.28, 9.6
T_RUSH = 4 / FPS                     # the roll rips across the last strip in 4 frames
F_HOLD = .85 * L
key = [(-.5, F0 - .125), (0, F0), (1.0, .68), (2.2, .80),   # round 4: frame 1 already peeling at ~.24/s (was .14)
       (4.4, 1.04), (6.35, 1.31), (T_BIG, 1.355), (7.2, 1.40),
       (T_FAST, .75 * L), (T_HOLD, F_HOLD), (T_REL, F_HOLD + .004)]
peel = PchipInterpolator([k[0] for k in key], [k[1] for k in key])
V0 = float(peel(0, 1))
T_FALL, T_LAND, T_LAND1 = 12.35, 13.05, 13.55      # float down, touch (centre first), fully settled
T_PEEL0 = 13.55                                  # the far edge curls up and the peel restarts, reaching F0 at DUR with speed V0
T_ROLL_LAND = 9.95                               # the released roll lands just off-frame right

def front(t):
    if t < T_REL: return float(peel(t))
    if t < T_REL + T_RUSH: u = (t - T_REL) / T_RUSH; return F_HOLD + .004 + (L + .03 - F_HOLD - .004) * (u * u * (3 - 2 * u) * .5 + u * .5)
    if t < T_FALL: return L + .03                        # film gone
    if t < T_PEEL0: return 0.0
    Tt = DUR - T_PEEL0; c = (V0 * Tt - F0) / Tt ** 3            # the curl springs up, then eases to the frame-1 speed V0
    return F0 + V0 * (t - DUR) + c * (DUR - t) ** 3
f = np.array([front(t) for t in T])
speed = np.zeros(NF)
for i, t in enumerate(T):
    if t < T_REL + T_RUSH or t >= T_PEEL0: speed[i] = (front(t + 1e-3) - front(t - 1e-3)) / 2e-3
speed = np.maximum(speed, 0)

# ---- camera: one setup, 24 deg above the slab, a small yaw so the roll's left end cap reads; gentle push-in ----
def sm(u): u = min(1, max(0, u)); return u * u * (3 - 2 * u)
FOV = 22.0
EL, YAW0, DIST = math.radians(24.0), math.radians(-4.0), 6.25
TGT0 = np.array([0.08, TOP - .1, .0])
def cam(t):
    back = 1 - sm((t - 12.4) / 2.2)
    push = .025 * sm(t / T_REL) * back
    yaw = YAW0 + math.radians(2.5) * sm((t - T_REL - .1) / 2.0) * (1 - sm((t - 11.8) / 1.6))
    dist = DIST * (1 - push)
    tgt = TGT0 + np.array([0, 0, .05 * push / .025])
    pos = tgt + dist * np.array([math.sin(yaw) * math.cos(EL), math.sin(EL), math.cos(yaw) * math.cos(EL)])
    return pos, tgt
cams = [cam(t) for t in T]
def screen(p, t):
    """world point -> normalized screen (x in -1..1 left..right, y in -1..1 bottom..top)."""
    pos, tgt = cams[min(NF - 1, int(round(t * FPS)))]
    fwd = tgt - pos; fwd /= np.linalg.norm(fwd); right = np.cross(fwd, [0, 1, 0]); right /= np.linalg.norm(right); up = np.cross(right, fwd)
    v = np.asarray(p) - pos; z = v @ fwd; th = math.tan(math.radians(FOV / 2))
    return float(v @ right / (z * th * 9 / 16)), float(v @ up / (z * th))
def px(p, t): x, y = screen(p, t); return (x + 1) / 2 * 1080, (1 - y) / 2 * 1920
def pan(p, t): return round(max(-1, min(1, screen(p, t)[0] * .85)), 3)

def front_mid(fv):
    """midpoint of the peel-front segment clipped to the slab top."""
    ls = np.linspace(-L, L, 801); pts = CORNER + DIR * fv + np.outer(ls, NRM)
    m = (np.abs(pts[:, 0]) <= W / 2) & (np.abs(pts[:, 1]) <= D / 2)
    if not m.any(): return np.array([W / 2, D / 2])
    return pts[m].mean(0)
# medallion: the peel front climbs onto it and off it again (two tack releases at its rim)
med_t = [round(float(T[np.argmax(f >= s_of(MED['x'], MED['z']) + k * MED['r'])]), 4) for k in (-1, 1)] if MED['on'] else []

# ---- trapped air bubbles: they flatten as the peel front reaches them (the camera sees the front, nothing occludes) ----
def t_reach(s):
    m = (f[:int(T_REL * FPS)] >= s)
    return float(T[np.argmax(m)]) if m.any() else T_REL
NBUB = 13   # owner asked for a few more bubbles (was 9)
bubbles = []
def ok(x, z, r):
    if abs(x) > W / 2 - .07 - r or abs(z) > D / 2 - .08 - r: return False
    if MED['on'] and math.hypot(x - MED['x'], z - MED['z']) < MED['r'] + r + .05: return False
    if s_of(x, z) < F0 + .22: return False
    return all(math.hypot(x - b['x'], z - b['z']) > b['r'] + r + .08 for b in bubbles)
# the big one pops when the peel front is 0.06 short of its centre, at T_BIG
sb = float(peel(T_BIG)) + .06; lb = float(np.dot(front_mid(sb) - CORNER, NRM)) + .1; xb, zb = CORNER + DIR * sb + NRM * lb
bubbles.append(dict(x=round(float(xb), 4), z=round(float(zb), 4), r=.08, big=True, t=round(float(t_reach(sb - .06)), 4)))
tries = 0
while len(bubbles) < NBUB and tries < 80000:
    tries += 1; r = U(.026, .046); x, z = U(-W / 2, W / 2), U(-D / 2, D / 2)
    if not ok(x, z, r): continue
    tb = t_reach(s_of(x, z) - .45 * r)
    if abs(tb - bubbles[0]['t']) < .6 or any(abs(tb - o['t']) < .32 for o in bubbles[1:]) or not (1.6 < tb < 8.95): continue
    if any(abs(tb - mt) < .3 for mt in med_t): continue
    bubbles.append(dict(x=round(float(x), 4), z=round(float(z), 4), r=round(float(r), 4), big=False, t=round(float(tb), 4)))
bubbles.sort(key=lambda b: b['t'])
for b in bubbles: b['s'] = round(s_of(b['x'], b['z']), 4); b['pan'] = pan([b['x'], TOP, b['z']], b['t'])

# ---- the wooden dowel: two soft taps ----
TAPS = [dict(t=10.7, x=-.17, z=.42), dict(t=11.5, x=.2, z=.22)]
AX = np.array([-.62, .74, .26]); AX /= np.linalg.norm(AX)   # dowel axis, from the tip up toward upper-left
T_APP0, T_APP1 = 10.0, 10.54
T_OUT0, T_OUT1 = TAPS[1]['t'] + .2, TAPS[1]['t'] + .85
def dowel_tip(t):
    """tip position (x, y, z) and how far it is pulled back along its axis (out of frame)."""
    a, b = TAPS
    def hover(p, hgt): return np.array([p['x'], TOP + hgt, p['z']])
    def strike(t, tc, p):
        if t < tc: u = (tc - t) / .16; return hover(p, .075 * min(1, u) ** 2)
        u = (t - tc - 1 / FPS) / .13
        return hover(p, 0 if u <= 0 else .045 * math.sin(min(1, u) * math.pi / 2))
    if t < T_APP0: return hover(a, .075), 2.5
    if t < T_APP1: return hover(a, .075), 2.5 * (1 - sm((t - T_APP0) / (T_APP1 - T_APP0))) ** 1.6
    if t < a['t'] + .14: return strike(t, a['t'], a), 0
    if t < b['t'] - .16:
        u = sm((t - a['t'] - .14) / (b['t'] - .16 - a['t'] - .14)); p0, p1 = hover(a, .045), hover(b, .075)
        q = p0 + (p1 - p0) * u; q[1] += .05 * math.sin(math.pi * u); return q, 0
    if t < b['t'] + .14: return strike(t, b['t'], b), 0
    if t < T_OUT1 + .4: return hover(b, .045) + np.array([0, .1, 0]) * sm((t - b['t'] - .14) / .3), 2.6 * sm((t - T_OUT0) / (T_OUT1 - T_OUT0)) ** 1.4
    return hover(b, .145), 2.6
dowel = [dowel_tip(t) for t in T]

def fm3(fv): m = front_mid(min(fv, L)); return [m[0], TOP, m[1]]
front_pan = [pan(fm3(fv), t) for fv, t in zip(f, T)]
for tp in TAPS: tp['pan'] = pan([tp['x'], TOP, tp['z']], tp['t'])

ev = dict(title='Film peel ASMR', fps=FPS, duration=DUR, W=W, D=D, H=H, TRAY=TRAY, TOP=TOP, L=round(L, 5),
          corner=CORNER.tolist(), dir=[round(x, 6) for x in DIR], nrm=[round(x, 6) for x in NRM], med=MED, F0=round(F0, 5),
          s_tab=S_TAB, r0=R0, thk=THK,
          t_big=T_BIG, t_fast=T_FAST, t_hold=T_HOLD, t_rel=T_REL, t_rush=T_RUSH, t_fall=T_FALL, t_land=T_LAND, t_land1=T_LAND1,
          t_peel0=T_PEEL0, t_roll_land=T_ROLL_LAND, fov=FOV,
          front=[round(x, 5) for x in f], speed=[round(x, 4) for x in speed], front_pan=front_pan,
          bubbles=bubbles, med_t=med_t, taps=TAPS, dowel_axis=AX.round(5).tolist(), t_app=[T_APP0, T_APP1],
          dowel=[[*np.round(p, 5).tolist(), round(k, 4)] for p, k in dowel],
          cam=[[*np.round(p, 5).tolist(), *np.round(g, 5).tolist()] for p, g in cams],
          release_pan=pan([0.1, TOP + .05, D / 2 - .1], T_REL), land_pan=pan([0, TOP, 0], T_LAND))
json.dump(ev, open(os.path.join(HERE, 'events.json'), 'w'))
print(f"duration {DUR}s, L {L:.3f}, V0 {V0:.3f}, {len(bubbles)} bubbles at " + ', '.join(f"{b['t']:.2f}{'*' if b['big'] else ''}" for b in bubbles))
print(f"medallion {med_t}, taps {[tp['t'] for tp in TAPS]}, release {T_REL}, peel speed max {speed[:int(T_REL*FPS)].max():.3f}")
print('front mid xz @0', front_mid(F0)); print('slab top corners px @0 (FL, FR, NL, NR)', [tuple(round(v) for v in px([sx * W / 2, TOP, sz * D / 2], 0)) for sx, sz in ((-1, -1), (1, -1), (-1, 1), (1, 1))])
print('slab bottom near corners px @0', [tuple(round(v) for v in px([sx * W / 2, TRAY, D / 2], 0)) for sx in (-1, 1)])
print('front mid px @0,3,6,9,9.3', [tuple(round(v) for v in px(fm3(f[int(t * 60)]), t)) for t in (0, 3, 6, 9, 9.3)])
print('bubbles px', [(b['t'], tuple(round(v) for v in px([b['x'], TOP, b['z']], b['t']))) for b in bubbles])
