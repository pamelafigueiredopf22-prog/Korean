"""Plan short-08 (Object Spa, slate S04): brushing years of dust out of a carved walnut tile.

Writes events.json (timeline, every contact, every mote and crumb) and maps.bin (the carved relief, the dust that sits IN
the grooves, the surface haze and baked AO). short.html and sound.py read the same files, so picture and sound stay locked.
World units: 1 = 10 cm. The tile is 1.2 x 1.2 (12 cm), 1.2 cm thick, centred at the origin on the travertine table (y = 0).
Tile-local coordinates (x right, z toward the camera) are world coordinates while the tile is at rest.

Main time t runs from T0 = -1.3 to TEND = 20.3; the video is D = 21.6 s:
  video v < TEND  -> state(v)
  video v >= TEND -> state(v - D)   (the camera cranes down and the brush comes in: it flows into frame 1)

Beats
  -1.3 -0.15  (last 1.3 s of the video) the camera cranes down from overhead; the brush swoops in and touches down at -0.5
  -0.5 - 8.7  eight radial strokes from the centre outward (a clock wipe, starting toward the lower left); each one
              ends past the edge with a flick that throws the dust off. Frame 1 = stroke 1 at 60 % (hook)
   9.2 -13.0  macro: an orangewood pick traces the deep centre eye, wedges, a breath, POP: the compacted dust plug
              jumps out whole (12.0, the PAYOFF), lands and crumbles (12.32)
  13.0 -16.8  oil cloth: two passes (back half left->right, front half right->left), the wood darkens with a wet sheen
              that soaks in; the crumbs are picked up by the cloth
  16.8 -17.6  crane up to overhead; 17.6-19.6 the oiled rosette gleams (just right)
  19.6 -20.3  matched reset: the oiled tile slides out right, an identical dusty tile slides in from the left
"""
import json, math, os
import numpy as np
from scipy import ndimage

HERE = os.path.dirname(os.path.abspath(__file__))
rng = np.random.default_rng(8)
U = rng.uniform
FPS, D, T0 = 60, 21.6, -1.3
TEND = D + T0
HALF, TOP = .6, .12                        # tile half size, top surface height
G_DUST = 3.0                               # motes: light, draggy
PAYOFF = 12.0

# ======================================================================================
# 1. the carved relief (chip carving), the dust and the AO  ->  maps.bin
# ======================================================================================
NR, ND = 2048, 1024                         # relief resolution, dust/haze/ao resolution
def grid(n):
    c = (np.arange(n) + .5) / n * 2 * HALF - HALF
    return np.meshgrid(c, c)                # X[j, i] = x(i), Z[j, i] = z(j)

def tri(u):   # chip-carving profile across a pocket: 0 at the edge, deepest at 55 %, a ridge at the centre line
    return np.where(u < .55, u / .55, 1 - .55 * (u - .55) / .45)

def relief_at(X, Z):
    r = np.hypot(X, Z); th = np.arctan2(Z, X)
    dep = np.zeros_like(X)
    def vg(dist, w, d): return d * np.clip(1 - dist / (w / 2), 0, 1)
    # square frame line + a second hairline
    sq = np.maximum(np.abs(X), np.abs(Z))
    dep = np.maximum(dep, vg(np.abs(sq - .525), .024, .011))
    dep = np.maximum(dep, vg(np.abs(sq - .552), .010, .004))
    # outer double ring with a band of chip-carved triangles between
    dep = np.maximum(dep, vg(np.abs(r - .455), .020, .012))
    dep = np.maximum(dep, vg(np.abs(r - .500), .016, .009))
    NT = 40; ph = (th / (2 * np.pi) * NT) % 1.0; s = (r - .465) / (.490 - .465)            # s 0..1 across the band
    inband = (s > 0) & (s < 1)
    w = np.where(ph < .5, ph * 2, (1 - ph) * 2)                                             # 0 at the gaps, 1 at a triangle centre
    tri_in = np.clip(np.minimum(w * 1.0 - s * .9, s) / .5, 0, 1)                             # triangles pointing inward
    dep = np.maximum(dep, np.where(inband, .010 * tri_in, 0))
    # 8 big split petals and 8 small petals between them
    for k in range(16):
        big = k % 2 == 0; ang = k * np.pi / 8
        a0, a1, hw0, d = (.10, .425, .082, .028) if big else (.13, .31, .045, .02)
        a = X * np.cos(ang) + Z * np.sin(ang); b = -X * np.sin(ang) + Z * np.cos(ang)
        f = np.clip((a - a0) / (a1 - a0), 0, 1)
        hw = hw0 * np.sin(np.pi * f) ** .85 * (1 + .25 * (f - .5)) + 1e-6
        u = 1 - np.abs(b) / hw
        inside = (u > 0) & (a > a0) & (a < a1)
        ends = np.minimum((a - a0), (a1 - a)) / ((a1 - a0) * .22)
        uu = np.clip(np.minimum(u, ends), 0, 1)
        prof = tri(uu) if big else uu
        dep = np.maximum(dep, np.where(inside, d * prof, 0))
    # centre: the deep eye (the plug's pocket) and a V ring around it
    dep = np.maximum(dep, vg(np.abs(r - .078), .018, .010))
    eye = np.clip((.056 - r) / .006, 0, 1); dep = np.maximum(dep, .034 * eye)
    # four corner flowers (4 chip petals each)
    for cx, cz in [(.43, .43), (-.43, .43), (.43, -.43), (-.43, -.43)]:
        dx, dz = X - cx, Z - cz
        for k in range(4):
            ang = k * np.pi / 2 + np.pi / 4
            a = dx * np.cos(ang) + dz * np.sin(ang); b = -dx * np.sin(ang) + dz * np.cos(ang)
            f = np.clip((a - .008) / .055, 0, 1); hw = .02 * np.sin(np.pi * f) + 1e-6
            u = np.clip(1 - np.abs(b) / hw, 0, 1); inside = (u > 0) & (a > .008) & (a < .063)
            dep = np.maximum(dep, np.where(inside, .012 * u, 0))
        dep = np.maximum(dep, .006 * np.clip(1 - np.hypot(dx, dz) / .007, 0, 1))
    # the tile's rounded top edge (3 mm roundover, rounded corners)
    q = np.maximum(np.abs(X), np.abs(Z)); rc = .03
    cx = np.maximum(np.abs(X) - (HALF - rc), 0); cz = np.maximum(np.abs(Z) - (HALF - rc), 0)
    e = rc - np.hypot(cx, cz)                                                                # distance from the rounded outline, inside > 0
    e = np.where((np.abs(X) > HALF - rc) & (np.abs(Z) > HALF - rc), e, HALF - q)
    R_ = .03; drop = np.where(e < R_, R_ - np.sqrt(np.clip(R_ * R_ - (R_ - np.clip(e, 0, R_)) ** 2, 0, None)), 0)
    return -dep, drop

X, Z = grid(NR)
rel, drop = relief_at(X, Z)
rel = ndimage.gaussian_filter(rel, 1.3)                    # ~0.8 mm: every carved edge slightly eased, no knife-sharp CG edges
rel = rel - drop
RMIN = -.04
rel16 = np.clip((rel - RMIN) / -RMIN * 65535, 0, 65535).astype(np.uint16)

def vnoise(n, cells, seed):
    g = np.random.default_rng(seed).uniform(-1, 1, (cells + 1, cells + 1)); g[-1] = g[0]; g[:, -1] = g[:, 0]
    return ndimage.zoom(g, n / cells, order=3)[:n, :n]
def fbm(n, seed, oct=((6, 1), (13, .5), (29, .25), (61, .12))):
    return sum(a * vnoise(n, c, seed + i) for i, (c, a) in enumerate(oct))

Xd, Zd = grid(ND); rd = rel[::2, ::2] if NR == 2 * ND else ndimage.zoom(rel, ND / NR)
blur = ndimage.gaussian_filter(rd, 6)
cav = np.clip(blur - rd, 0, None)                           # cavity: >0 inside grooves
n1, n2, n3, n4 = fbm(ND, 11), fbm(ND, 21), fbm(ND, 31, ((40, 1), (90, .6), (180, .4))), fbm(ND, 41)
fill = np.minimum(-.0025 + .003 * n1, -.0006)                                   # the dust fills the pockets almost flush, with a soft uneven top
fillmask = np.clip(.85 + .5 * n2, .45, 1)                     # never a bare hole in a pocket
thick = np.clip(fill - rd, 0, None) * fillmask
thick += np.where(thick > .0005, .0012 * np.clip(n3, 0, None) ** 2, 0)                   # clumps
thick = np.maximum(thick, np.where(cav > .0015, np.clip(fill - rd, 0, None) * .45, 0))   # a thin floor of dust in every pocket
inner = np.hypot(Xd, Zd) < .057
thick[inner] = 0                                               # the eye holds the compacted plug (its own mesh)
edge = np.maximum(np.abs(Xd), np.abs(Zd)) > HALF - .034          # nothing on the roundover
thick[edge] = 0
haze = np.clip(.55 + .35 * n4 + 25 * cav, 0, 1)                 # a grey film over everything, heavier next to the grooves
haze[np.maximum(np.abs(Xd), np.abs(Zd)) > HALF - .004] *= .5
ao = np.clip(1 - 60 * np.clip(ndimage.gaussian_filter(rd, 3) - rd, 0, None) - 18 * cav, .28, 1)
TMAX = .008
maps = dict(relief=dict(n=NR, min=RMIN, off=0), dust=dict(n=ND, max=TMAX, off=NR * NR * 2),
            haze=dict(n=ND, off=NR * NR * 2 + ND * ND), ao=dict(n=ND, off=NR * NR * 2 + 2 * ND * ND))
with open(os.path.join(HERE, 'maps.bin'), 'wb') as fh:
    fh.write(rel16.tobytes())
    fh.write(np.clip(thick / TMAX * 255, 0, 255).astype(np.uint8).tobytes())
    fh.write(np.clip(haze * 255, 0, 255).astype(np.uint8).tobytes())
    fh.write(np.clip(ao * 255, 0, 255).astype(np.uint8).tobytes())

def sample(arr, x, z):
    n = arr.shape[0]; i = int(np.clip((x + HALF) / (2 * HALF) * n, 0, n - 1)); j = int(np.clip((z + HALF) / (2 * HALF) * n, 0, n - 1)); return float(arr[j, i])

# ======================================================================================
# 2. the brush: eight radial strokes from the centre outward
# ======================================================================================
def ease(u): u = np.clip(u, 0, 1); return u * u * (3 - 2 * u)
def trap(u, a=.18, b=.2):
    s = np.linspace(0, 1, 2001); v = np.ones_like(s)
    v = np.where(s < a, np.sin(np.pi / 2 * s / a) ** 2, v); v = np.where(s > 1 - b, np.sin(np.pi / 2 * (1 - s) / b) ** 2, v)
    c = np.concatenate([[0], np.cumsum((v[1:] + v[:-1]) / 2)]); c /= c[-1]
    return float(np.interp(np.clip(u, 0, 1), s, c))

BW = .42                                    # brush (bristle) width at the root; the tips fan out as the stroke rides outward
FAN = .07                                   # extra half-width per unit of distance from the centre
PERIOD, CONTACT, S0 = .92, .64, -.2
ANG = [216, 252, 288, 324, 0, 36, 72, 108, 144, 180]   # atan2(z, x) in degrees: screen-clockwise from the upper left (away from the camera)
STROKES = []
for i, a in enumerate(ANG):
    th = math.radians(a); c, s = math.cos(th), math.sin(th)
    reach = HALF / max(abs(c), abs(s))      # distance from the centre to the tile edge along this direction
    STROKES.append(dict(a=a, c=round(c, 6), s=round(s, 6), r0=-.08, r1=round(reach + .05, 4), t0=round(S0 + PERIOD * i, 4), t1=round(S0 + PERIOD * i + CONTACT, 4)))

def front(i, t):
    S = STROKES[i]
    if t < S['t0']: return None
    return S['r0'] + (S['r1'] - S['r0']) * trap((t - S['t0']) / (S['t1'] - S['t0']))

CUT_B0 = 9.2
BR_OUT0, BR_OUT1 = STROKES[-1]['t1'], STROKES[-1]['t1'] + .5     # brush leaves after the last stroke
SWOOP0 = T0                                                       # brush comes in over the last 0.8 s of the video
def brush_pose(t):
    """(vis, x, z, lift, yaw (stroke angle), press 0..1, speed along the stroke)"""
    if CUT_B0 <= t:                                               # off camera from the macro cut on: hidden (no phantom shadow)
        return 0, 0, 0, 3, 0, 0, 0
    for i, S in enumerate(STROKES):
        if S['t0'] <= t <= S['t1']:
            a = front(i, t); u = (t - S['t0']) / (S['t1'] - S['t0'])
            press = float(ease(u / .12)) * (1 - .55 * float(ease((u - .86) / .14)))            # eases off over the edge: the flick
            lift = .0 if u < .9 else .05 * float(ease((u - .9) / .1))
            sp = (front(i, min(t + .004, S['t1'])) - front(i, max(t - .004, S['t0']))) / .008
            return 1, S['c'] * a, S['s'] * a, lift, S['a'], press, sp
        nxt = STROKES[i + 1] if i + 1 < len(STROKES) else None
        if nxt and S['t1'] < t < nxt['t0']:                       # hop back to the centre, turning to the next angle
            u = (t - S['t1']) / (nxt['t0'] - S['t1']); m = float(ease((u - .05) / .85))
            ax, az = S['c'] * S['r1'], S['s'] * S['r1']; bx, bz = nxt['c'] * nxt['r0'], nxt['s'] * nxt['r0']
            lift = .05 + .3 * math.sin(math.pi * min(1, u / .95)) ** .8 - .05 * float(ease((u - .8) / .2))
            da = ((nxt['a'] - S['a'] + 180) % 360) - 180
            return 1, ax + (bx - ax) * m, az + (bz - az) * m, max(0.0, lift), S['a'] + da * m, 0.0, 0.0
    S = STROKES[-1]
    if BR_OUT0 < t < BR_OUT0 + 1.0:                              # after the last stroke: lift and leave toward the upper right (clear of the dish)
        u = (t - BR_OUT0) / .9; m = float(ease(u)) ** 1.4
        return 1, S['c'] * S['r1'] + 1.2 * m, S['s'] * S['r1'] - 2.6 * m, .05 + 1.8 * m, S['a'] + 30 * m, 0.0, 0.0
    S = STROKES[0]
    if SWOOP0 <= t < S['t0']:                                   # swoop in from the upper left, decelerating, touchdown at the centre
        u = (t - SWOOP0) / (S['t0'] - SWOOP0); k = (1 - float(ease(u))) ** 1.6
        return 1, S['c'] * S['r0'] - 1.4 * k, S['s'] * S['r0'] - 2.2 * k, 1.5 * k, S['a'] - 40 * k, 0.0, 0.0
    return 0, 0, 0, 3, 0, 0, 0

# coverage check: every dusty texel inside the frame must be swept
cov = np.zeros_like(thick, bool)
for S in STROKES:
    a = Xd * S['c'] + Zd * S['s']; b = -Xd * S['s'] + Zd * S['c']
    cov |= (np.abs(b) < BW / 2 - .02 + FAN * np.clip(a, 0, None)) & (a > S['r0'] - .04) & (a < S['r1'] + .1)
dusty = (thick > .0003) | (haze > .2)
dusty &= np.maximum(np.abs(Xd), np.abs(Zd)) < HALF - .004
miss = (dusty & ~cov).sum()
print(f"coverage: {miss} dusty texels never swept ({100 * miss / dusty.sum():.3f} %)")

# ======================================================================================
# 3. dust motes: kicked up at the bristle front, the flick at the edge throws a puff off the tile
# ======================================================================================
def ground(x, z): return TOP if (abs(x) < HALF and abs(z) < HALF) else 0.0
def mote_path(p, v, k, g, tmax=4.0):
    """analytic drag flight (same formula in short.html); returns landing time, landing point."""
    for tau in np.arange(1 / 240, tmax, 1 / 240):
        e = (1 - math.exp(-k * tau)) / k
        x = p[0] + v[0] * e; z = p[2] + v[2] * e; y = p[1] + (v[1] + g / k) * e - g / k * tau
        if y <= ground(x, z) + .002: return tau, [x, ground(x, z) + .002, z]
    return tmax, None
motes, grit = [], []
dt = 1 / 60
for i, S in enumerate(STROKES):
    c, s = S['c'], S['s']
    for t in np.arange(S['t0'], S['t1'], dt):
        a0, a1 = front(i, t), front(i, min(t + dt, S['t1'])); da = max(0.0, a1 - a0)
        # dust freshly swept this frame: sample the footprint
        dsum = 0.0; pts = []
        for b in np.linspace(-BW / 2 + .03, BW / 2 - .03, 9):
            x, z = c * (a1 + .02) - s * b, s * (a1 + .02) + c * b
            if abs(x) < HALF - .01 and abs(z) < HALF - .01:
                w = sample(thick, x, z) / TMAX * 3 + sample(haze, x, z) * .5; dsum += w; pts.append((x, z, b, w))
        n = rng.poisson(dsum * da * 26)
        sp = da / dt
        for _ in range(n):
            if not pts: break
            x, z, b, w = pts[int(U(0, len(pts)))]
            b2 = b + U(-.03, .03); x, z = c * (a1 + U(.02, .05)) - s * b2, s * (a1 + U(.02, .05)) + c * b2
            vf = sp * U(.5, 1.6); vu = U(.15, .7); vs = U(-.25, .25)
            v = [c * vf - s * vs, vu, s * vf + c * vs]
            big = U() < .12
            k = U(4, 8)
            p = [x, TOP + U(.004, .02), z]
            tl, land = mote_path(p, v, k, G_DUST)
            motes.append([round(t + U(0, dt), 4), *[round(q, 4) for q in p], *[round(q, 4) for q in v], round(k, 3), round(tl, 4),
                          round(U(.9, 1.8) if not big else U(3, 5.5), 2), round(U(.35, .8) if not big else U(.15, .3), 3), round(U(0, 1), 3)])
        # grit: a few heavier crumbs skitter out ahead of the bristles (each one ticks when it lands)
        if U() < dsum * da * .9:
            x, z = c * (a1 + .04), s * (a1 + .04)
            v = [c * sp * U(1.2, 2.0) + U(-.2, .2), U(.4, 1.1), s * sp * U(1.2, 2.0) + U(-.2, .2)]
            p = [x - s * U(-.2, .2), TOP + .005, z + c * U(-.2, .2)]
            tl, land = mote_path(p, v, 2.0, 30.0)
            if land: grit.append([round(t, 4), *[round(q, 4) for q in p], *[round(q, 4) for q in v], 2.0, round(tl, 4), round(U(.006, .011), 4)])
    # the flick at the end: a soft puff thrown off the edge
    te = S['t1'] - .06
    # the puff is born along the last few cm of the stroke (where the tips release), rises 2-4 cm and drifts back down
    for _ in range(220):
        hw = BW / 2 + FAN * S['r1']; b = U(-hw, hw); a = S['r1'] - U(.04, .22)
        x, z = c * a - s * b, s * a + c * b
        vf = U(.1, .7); vu = U(.8, 1.8); v = [c * vf - s * U(-.35, .35), vu, s * vf + c * U(-.35, .35)]
        p = [x, TOP + U(.005, .03), z]; k = U(2.5, 4.5); tl, land = mote_path(p, v, k, G_DUST)
        big = U() < .18
        motes.append([round(te - .03 + U(0, .12), 4), *[round(q, 4) for q in p], *[round(q, 4) for q in v], round(k, 3), round(tl, 4),
                      round(U(1, 2.2) if not big else U(3.5, 6.5), 2), round(U(.6, 1.0) if not big else U(.35, .55), 3), round(U(0, 1), 3)])
print(f"{len(motes)} motes, {len(grit)} grit")

# ======================================================================================
# 4. the pick and the plug (macro shot)
# ======================================================================================
CUT_B1 = 13.0
PK = dict(t_touch=9.45, t_trace1=11.0, t_wedge1=11.6, t_pop=PAYOFF, t_away0=12.45, t_away1=13.0)
PLUG = dict(r=.054, h=.033, g=10.0, y0=TOP - .0345 + .0165, y1=TOP + .0165)   # centre height in the eye / lying on the tile
PHI0, PHI1 = math.radians(-30), math.radians(-30 + 250)          # the tip traces 250 deg around the rim, ending at the wedge point
pop_v = [.33, 1.45, .44]; pop_w = 1.0                           # lands flipped (half a turn about an axis in the table plane)
gq = PLUG['g'] / 2; t_fly = (pop_v[1] + math.sqrt(pop_v[1] ** 2 - 4 * gq * (PLUG['y1'] - PLUG['y0']))) / (2 * gq)
T_LAND = round(PAYOFF + t_fly, 4)
LAND = [round(pop_v[0] * t_fly, 4), round(pop_v[2] * t_fly, 4)]
# crumble: three chunks shuffle apart, crumbs scatter
chunks = []
for k in range(3):
    ang = math.radians(90 + 120 * k + U(-15, 15))
    chunks.append(dict(a0=round(math.radians(120 * k), 4), dx=round(math.cos(ang) * U(.018, .03), 4), dz=round(math.sin(ang) * U(.018, .03), 4),
                       yaw=round(U(-.4, .4), 3), tilt=round(U(.08, .25), 3), tl=round(T_LAND + U(.0, .03), 4)))
crumbs = []
for k in range(46):
    ang = U(0, 2 * math.pi); sp = U(.15, .7)
    p = [LAND[0] + math.cos(ang) * .03, TOP + .02, LAND[1] + math.sin(ang) * .03]
    v = [math.cos(ang) * sp, U(.3, 1.2), math.sin(ang) * sp]
    s = U(.004, .011)
    t1 = (v[1] + math.sqrt(v[1] ** 2 + 2 * 30 * (p[1] - TOP - s / 2))) / 30
    crumbs.append([round(T_LAND + U(0, .04), 4), *[round(q, 4) for q in p], *[round(q, 4) for q in v], round(s, 4), round(t1, 4), round(U(.15, .35), 3)])
flakes = []                                                       # loosened bits that drop into the gap while the pick traces
for k in range(9):
    tt = PK['t_touch'] + .1 + (PK['t_trace1'] - PK['t_touch'] - .2) * k / 8 + U(-.05, .05)
    phi = PHI0 + (PHI1 - PHI0) * (tt - PK['t_touch']) / (PK['t_trace1'] - PK['t_touch'])
    flakes.append([round(tt, 4), round(phi, 4), round(U(.003, .006), 4)])

# ======================================================================================
# 5. the oil cloth: two passes with a U-turn
# ======================================================================================
CL = dict(w=.44, d=.64, h=.05)                 # cloth pad: along x, along z, thickness
OIL = dict(t_in=13.0, t_down=13.35, p1=[13.35, 14.75], turn=[14.75, 15.15], p2=[15.15, 16.45], t_up=16.45, t_out=16.85,
           z1=-.29, z2=.29, x0=-.4, x1=.42)
CAM = dict(up=[16.8, 17.6], hold=[17.6, 19.6], swap=[19.6, 20.3], down=[T0, -.15])

# ======================================================================================
# 6. per-frame brush track + sound events
# ======================================================================================
tf = T0 + np.arange(int(round((TEND - T0) * FPS)) + 1) / FPS
bp = [brush_pose(t) for t in tf]
track = dict(bv=[b[0] for b in bp], bx=[round(b[1], 4) for b in bp], bz=[round(b[2], 4) for b in bp], bl=[round(b[3], 4) for b in bp],
             byaw=[round(b[4], 3) for b in bp], bpress=[round(b[5], 4) for b in bp], bsp=[round(b[6], 4) for b in bp])
dustload = []                                  # how much dust is under the bristles (drives the grit in the brush sound)
for t in tf:
    v = 0.0
    for i, S in enumerate(STROKES):
        if S['t0'] <= t <= S['t1']:
            a = front(i, t)
            for b in np.linspace(-BW / 2 + .03, BW / 2 - .03, 7):
                x, z = S['c'] * (a + .03) - S['s'] * b, S['s'] * (a + .03) + S['c'] * b
                if abs(x) < HALF - .01 and abs(z) < HALF - .01: v += sample(thick, x, z) / TMAX + sample(haze, x, z) * .25
    dustload.append(round(v / 7, 4))
track['dust'] = dustload

def vid(t): return t + D if t < 0 else t
ev = dict(title='Carved walnut dust brush', fps=FPS, duration=D, T0=T0, TEND=TEND, HALF=HALF, TOP=TOP, G_DUST=G_DUST, payoff=PAYOFF,
          maps=maps, BW=BW, FAN=FAN, strokes=STROKES, track=track, motes=motes, grit=grit,
          pick=dict(**PK, phi0=PHI0, phi1=PHI1, cut=[CUT_B0, CUT_B1]), plug=dict(**PLUG, v=pop_v, w=pop_w, t_fly=round(t_fly, 4), t_land=T_LAND, land=LAND, chunks=chunks),
          crumbs=crumbs, flakes=flakes, cloth=CL, oil=OIL, cam=CAM)
json.dump(ev, open(os.path.join(HERE, 'events.json'), 'w'), separators=(',', ':'))
print(f"duration {D}s (main {T0}..{TEND}), payoff {PAYOFF} ({100 * PAYOFF / D:.0f} %), plug lands {T_LAND} at {LAND}")
for S in STROKES: print(f"  stroke {S['a']:3d} deg  t {S['t0']:5.2f}-{S['t1']:5.2f}  r1 {S['r1']}")
