"""Plan short-03 (Object Spa, slate S03): peeling the factory film off a lacquered gradient slab.

Decides the whole timeline and writes events.json, which BOTH short.html (three.js) and sound.py read,
so every tick, pop, tap and landing is sample-locked to its frame.

World: metres-ish units. Table at y=0, travertine tray on it, the slab on the tray.
The slab's long side runs toward the camera (+z). The film peels diagonally from the near-left corner
(the clay tab) toward the far-right corner, at peel front distance f(t) along the diagonal. The peeled film
winds onto a ROLL (cylindrical peel module) that rides on the bare lacquer just behind the front:
roll radius R = sqrt(R0^2 + A * THK / pi), A = peeled length wound on the roll. The clay tab (the first
S_TAB of film) sticks out of the roll's core as a flag, leaning over the roll and facing the camera.

Beats (15.0 s, 60 fps; the critic's 15-17 s cut):
  0.0   a small curl with the tab already up, the roll starting (frame 1 = action)
  1.9-8.4 trapped bubbles flatten just ahead of the roll (each at a moment it is still in view)
  ~4.8/5.9 the roll climbs onto / off the brass medallion (second beat: inlay revealed)
  6.8   the big trapped bubble swells for 0.45 s and pops (ring, rim flash, radiating wrinkles)
  7.2-9.28 peel speeds up; 9.28-9.60 the roll clings with the last 15% of the slab still under film (breath)
  9.60  PAYOFF: the roll lets go, the last strip snaps from milky to mirror, the roll springs up, flicks open
        part-way and tumbles off frame-right; it lands off-frame at ~10.1 s
  9.7-11.2 gleam sweep across the bare lacquer
  10.9 / 11.8 two soft wooden-dowel taps (different pitch), the dowel approaching from 10.2
  12.55-13.4 a fresh film floats down; 13.4-14.0 it settles centre-first (cover wipes outward, bubbles inflate)
  14.05-14.3 the tab curls up; 14.2-15.0 the peel restarts at the frame-1 speed = loop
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
W, D, H = 1.25, 2.1, 0.18           # slab width (x), depth (z), thickness
TRAY = 0.05                          # tray floor height the slab sits on
TOP = TRAY + H                       # slab top
CORNER = np.array([-W / 2, D / 2])   # (x, z) near-left: the clay tab
DIAG = np.array([W, -D]); L = float(np.linalg.norm(DIAG)); DIR = DIAG / L
NRM = np.array([-DIR[1], DIR[0]])    # in-plane normal to the peel direction
MED = dict(x=0.02, z=0.08, r=0.17, h=0.0045)   # embossed brass medallion
S_TAB = .14                          # the clay tab: film with s < S_TAB never winds, it is the flag
R0, THK = .026, .0032                # roll core radius, effective film thickness
KR = THK / math.pi
def roll_r(fv): return math.sqrt(R0 * R0 + KR * max(0.0, fv - S_TAB))

def s_of(x, z): return float(np.dot(np.array([x, z]) - CORNER, DIR))

# ---- peel front f(t) (in units along the diagonal) ----
F0 = S_TAB + .065
T_BIG, T_HOLD, T_REL = 6.8, 9.28, 9.6
key = [(-.5, F0 - .03), (0, F0), (2.2, .16 * L), (4.4, .35 * L), (6.4, .57 * L), (T_BIG, .595 * L),
       (7.2, .615 * L), (8.7, .80 * L), (T_HOLD, .85 * L), (T_REL, .852 * L)]
peel = PchipInterpolator([k[0] for k in key], [k[1] for k in key])
V0 = float(peel(0, 1))
T_FALL, T_LAND, T_LAND1 = 12.55, 13.4, 14.0      # float down, touch (centre first), fully settled
T_TAB0, T_TAB1 = 14.05, 14.3                     # the tab curls up
T_PEEL0 = 14.2                                   # the peel restarts, reaching F0 at DUR with speed V0
T_ROLL_LAND = 10.1                               # the released roll lands just off-frame right

def front(t):
    if t < T_REL: return float(peel(t))
    if t < T_FALL: return L * 1.2                        # film gone
    if t < T_PEEL0: return S_TAB
    u = (t - T_PEEL0) / (DUR - T_PEEL0); Tt = DUR - T_PEEL0   # cubic Hermite: slope 0 -> V0
    h00, h01, h11 = 2 * u ** 3 - 3 * u ** 2 + 1, -2 * u ** 3 + 3 * u ** 2, u ** 3 - u ** 2
    return S_TAB * h00 + F0 * h01 + V0 * Tt * h11
f = np.array([front(t) for t in T])
speed = np.zeros(NF)
for i, t in enumerate(T):
    if t < T_REL: speed[i] = float(peel(t, 1))
    elif t >= T_PEEL0: speed[i] = (front(t + 1e-3) - front(t - 1e-3)) / 2e-3
speed = np.maximum(speed, 0)

# ---- camera: one setup, a gentle push-in during the peel, a -2 degree yaw after the payoff, home for the loop ----
def sm(u): u = min(1, max(0, u)); return u * u * (3 - 2 * u)
FOV = 22.0
TGT0 = np.array([0.0, TOP - .12, .05])
def cam(t):
    back = 1 - sm((t - 12.6) / 2.2)
    push = .025 * sm(t / T_REL) * back
    yaw = math.radians(-2.0) * sm((t - T_REL - .1) / 2.0) * (1 - sm((t - 11.6) / 1.6))
    el = math.radians(19.5)
    dist = 7.55 * (1 - push)
    tgt = TGT0 + np.array([0, 0, -.06 * push / .025])
    pos = tgt + dist * np.array([math.sin(yaw) * math.cos(el), math.sin(el), math.cos(yaw) * math.cos(el)])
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

# medallion: the roll climbs onto it and off it again (two tack releases at its rim)
med_t = [round(float(T[np.argmax(f >= s_of(MED['x'], MED['z']) + k * MED['r'])]), 4) for k in (-1, 1)]

# ---- trapped air bubbles: they flatten just AHEAD of the roll, at the last moment they are still in view ----
def lat_of(x, z): return float(np.dot(np.array([x, z]) - CORNER, NRM))
NREL = int(T_REL * FPS)
_P = np.array([c[0] for c in cams[:NREL]]); _G = np.array([c[1] for c in cams[:NREL]])
_F = _G - _P; _F /= np.linalg.norm(_F, axis=1)[:, None]; _R = np.cross(_F, [0, 1, 0]); _R /= np.linalg.norm(_R, axis=1)[:, None]; _Up = np.cross(_R, _F)
_RR = np.array([roll_r(fv) for fv in f[:NREL]]); _TH = math.tan(math.radians(FOV / 2))
def _py(P):  # P: (n,3) world points, one per frame -> screen y px
    v = P - _P; return (1 - (v * _Up).sum(1) / ((v * _F).sum(1) * _TH)) / 2 * 1920
def t_event(x, z, margin):
    """first frame at which the roll's top silhouette (screen) rises to `margin` px below the bubble centre."""
    l = lat_of(x, z); fv = f[:NREL]
    p = CORNER[None] + DIR[None] * fv[:, None] + NRM[None] * l
    top = _py(np.stack([p[:, 0], TOP + 2 * _RR, p[:, 1]], 1)); q = _py(np.stack([np.full(NREL, x), np.full(NREL, TOP), np.full(NREL, z)], 1))
    hit = (top - q <= margin) | (s_of(x, z) - fv < .02)
    return float(T[np.argmax(hit)]) if hit.any() else T_REL
bubbles = []
def ok(x, z, r):
    if abs(x) > W / 2 - .08 - r or abs(z) > D / 2 - .08 - r: return False
    if math.hypot(x - MED['x'], z - MED['z']) < MED['r'] + r + .05: return False
    if s_of(x, z) < F0 + .25: return False
    return all(math.hypot(x - b['x'], z - b['z']) > b['r'] + r + .1 for b in bubbles)
# the big one: placed so that it pops at T_BIG while it is still clearly in view
best = None
for sc in np.linspace(.5 * L, .85 * L, 60):
    for lat in np.linspace(-.25, .25, 21):
        x, z = CORNER + DIR * sc + NRM * lat
        if not ok(x, z, .085): continue
        te = t_event(x, z, 30)
        sc_ = abs(te - T_BIG) + .2 * abs(lat - .05)
        if best is None or sc_ < best[0]: best = (sc_, x, z, te)
_, x, z, te = best
bubbles.append(dict(x=round(float(x), 4), z=round(float(z), 4), r=.085, big=True, t=round(float(te), 4)))
tries = 0
while len(bubbles) < 9 and tries < 20000:
    tries += 1; r = U(.028, .052); x, z = U(-W / 2, W / 2), U(-D / 2, D / 2)
    if not ok(x, z, r): continue
    tb = t_event(x, z, 14)
    if abs(tb - bubbles[0]['t']) < .7 or any(abs(tb - o['t']) < .5 for o in bubbles[1:]) or not (1.6 < tb < 8.9): continue
    if any(abs(tb - mt) < .3 for mt in med_t): continue
    bubbles.append(dict(x=round(float(x), 4), z=round(float(z), 4), r=round(float(r), 4), big=False, t=round(float(tb), 4)))
bubbles.sort(key=lambda b: b['t'])
for b in bubbles: b['s'] = round(s_of(b['x'], b['z']), 4); b['pan'] = pan([b['x'], TOP, b['z']], b['t'])

# ---- the wooden dowel: two soft taps ----
TAPS = [dict(t=10.9, x=-.24, z=.5), dict(t=11.8, x=.22, z=-.3)]
AX = np.array([-.62, .74, .26]); AX /= np.linalg.norm(AX)   # dowel axis, from the tip up toward upper-left
T_APP0, T_APP1 = 10.15, 10.74                               # the dowel glides in
T_OUT0, T_OUT1 = TAPS[1]['t'] + .2, TAPS[1]['t'] + 1.0     # and leaves
def dowel_tip(t):
    """tip position (x, y, z) and how far it is pulled back along its axis (out of frame)."""
    a, b = TAPS
    def hover(p, hgt): return np.array([p['x'], TOP + hgt, p['z']])
    def strike(t, tc, p):  # down with gravity-like acceleration, 1 frame of contact, quick rebound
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

def front_mid(fv):
    """midpoint of the peel-front segment clipped to the slab top."""
    ls = np.linspace(-L, L, 801); pts = CORNER + DIR * fv + np.outer(ls, NRM)
    m = (np.abs(pts[:, 0]) <= W / 2) & (np.abs(pts[:, 1]) <= D / 2)
    if not m.any(): return np.array([W / 2, -D / 2])
    return pts[m].mean(0)
def fm3(fv): m = front_mid(min(fv, L)); return [m[0], TOP, m[1]]
front_pan = [pan(fm3(fv), t) for fv, t in zip(f, T)]
for tp in TAPS: tp['pan'] = pan([tp['x'], TOP, tp['z']], tp['t'])

ev = dict(title='Film peel ASMR', fps=FPS, duration=DUR, W=W, D=D, H=H, TRAY=TRAY, TOP=TOP, L=round(L, 5),
          corner=CORNER.tolist(), dir=[round(x, 6) for x in DIR], nrm=[round(x, 6) for x in NRM], med=MED, F0=round(F0, 5),
          s_tab=S_TAB, r0=R0, thk=THK,
          t_big=T_BIG, t_hold=T_HOLD, t_rel=T_REL, t_fall=T_FALL, t_land=T_LAND, t_land1=T_LAND1, t_tab0=T_TAB0, t_tab1=T_TAB1,
          t_peel0=T_PEEL0, t_roll_land=T_ROLL_LAND, fov=FOV,
          front=[round(x, 5) for x in f], speed=[round(x, 4) for x in speed], front_pan=front_pan,
          bubbles=bubbles, med_t=med_t, taps=TAPS, dowel_axis=AX.round(5).tolist(), t_app=[T_APP0, T_APP1],
          dowel=[[*np.round(p, 5).tolist(), round(k, 4)] for p, k in dowel],
          cam=[[*np.round(p, 5).tolist(), *np.round(g, 5).tolist()] for p, g in cams],
          release_pan=pan([W / 2 - .1, TOP + .1, -D / 2 + .2], T_REL), land_pan=pan([0, TOP, 0], T_LAND))
json.dump(ev, open(os.path.join(HERE, 'events.json'), 'w'))
print(f"duration {DUR}s, L {L:.3f}, V0 {V0:.3f}, {len(bubbles)} bubbles at " + ', '.join(f"{b['t']:.2f}{'*' if b['big'] else ''}" for b in bubbles))
print(f"medallion {med_t}, taps {[tp['t'] for tp in TAPS]}, release {T_REL}, peel speed max {speed.max():.3f}, roll R end {roll_r(f[int(T_REL*FPS)-1]):.3f}")
print('slab corners px @0', [tuple(round(v) for v in px([sx * W / 2, TOP, sz * D / 2], 0)) for sx, sz in ((-1, 1), (1, 1), (-1, -1), (1, -1))])
print('front mid px @0,3,6,9', [tuple(round(v) for v in px(fm3(f[int(t * 60)]), t)) for t in (0, 3, 6, 9)])
print('bubbles px', [(b['t'], tuple(round(v) for v in px([b['x'], TOP, b['z']], b['t']))) for b in bubbles])
