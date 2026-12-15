"""Plan short-04 (Slow Press, slate P02): a heavy knurled steel roller crushes a row of 7 frosted sugar-glass
candy panes (coral -> lilac) on dark walnut. Each pane fails differently (star, parallel strips, clean snap,
powder crumble, spiderweb, a thick one that holds then bursts in slow motion, diagonal shatter).

The world is PERIODIC: pane 8 is pane 1 again, 7 pitches further right, one story-period later. So the last frame
is the first frame translated by 7 pitches, with the camera tracking the roller: an exact hard loop.

Two clocks: story time s (all physics) and real time t (frames, sound). They differ only inside one 0.35x
slow-motion window around the payoff burst. Writes events.json, read by BOTH short.html and sound.py.
Units: 1 unit ~ 8 cm. Panes lie in the x/z plane on walnut (y=0); the roller rolls toward +x."""
import json, math, os
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
rng = np.random.default_rng(404)
U = rng.uniform
FPS, SS = 60, 240                      # real frame rate, story sample rate
NT, P, W, D = 7, 1.25, 0.95, 1.25      # tiles, pitch, tile size x, tile size z
PER = NT * P                           # spatial period
NK, MK = 56, 260                       # knurl diamonds around the roller, and turns of them per period
R = PER * NK / (2 * math.pi * MK)      # -> the roller turns a whole number of knurl cells per period (exact loop)
L = 1.47                               # roller length (z), caps included: the whole roller fits the frame
G = 25.0                               # gravity, units/s^2 (macro scale feels snappier than 9.8 m/s^2 at 1 m units)
V0 = 0.56                              # cruise speed (story)

COLS = ['#F28C7A', '#EE7E8F', '#EB86B4', '#E88DD2', '#E194E6', '#C99BE4', '#B9A6E0']  # coral -> blush -> lilac, saturation held (HSL walk)
TILES = [  # kind, break fraction (of W), thickness, crushed height
    dict(kind='star', b=.42, th=.045, hc=.019),          # crushed panes sink to ~40% of their thickness (heavy roller)
    dict(kind='strips', b=.20, th=.045, hc=.021),
    dict(kind='snap', b=.40, th=.045, hc=.021),
    dict(kind='crumble', b=.38, th=.045, hc=.016),
    dict(kind='thick', b=.36, th=.075, hc=.03),
    dict(kind='web', b=.44, th=.045, hc=.019),
    dict(kind='diag', b=.40, th=.045, hc=.019),
]
for i, T in enumerate(TILES):
    T['i'] = i; T['x0'] = i * P; T['cx'] = i * P + W / 2; T['col'] = COLS[i]
TH6 = next(T for T in TILES if T['kind'] == 'thick')
X_STALL = TH6['x0'] + TH6['b'] * W
NL, TL = 3, .025                        # the thick pane is 3 stacked sugar layers -> flat flakes, not cubes
HOLD0 = 1.95                            # story seconds the thick pane holds (fine-tuned below for an exact frame count)
X_START = TILES[0]['x0'] + (TILES[0]['b'] - .12) * W   # frame 1: the roller is already biting pane 1, cracks spreading

def tile_of(x):
    k = math.floor((x - 0.0) / PER); xb = x - k * PER; i = int(xb // P)
    return i, k, xb - i * P            # base index, period, local offset from the tile's left edge

# ---------------- roller speed: dx/ds = F(x), periodic except the thick pane ----------------
def F(x):
    i, k, u = tile_of(x); T = TILES[i]; xb = T['b'] * W
    v = V0
    if T['kind'] == 'strips':
        v *= 1 - .28 * math.exp(-((u - .5 * W) / .42) ** 4)
    elif T['kind'] != 'thick':
        v *= 1 - .52 * math.exp(-((u - xb + .02) / .10) ** 2) + .10 * math.exp(-((u - xb - .16) / .10) ** 2)
    # the thick pane (only in the base period, k == 0): crawl to a stall, then lurch once it fails
    if T['kind'] == 'thick' and k == 0:
        d = X_STALL - x
        if d > 0: v *= .07 + .93 * min(1, d / .5) ** .9
        else: v *= .5 + .5 * min(1, -d / .5) ** 1.5
    elif T['kind'] == 'thick':
        v *= .5
    return v

def integrate(hold):
    xs = np.arange(X_START, X_START + PER + 1e-9, .0004)
    vs = np.array([F(x) for x in xs])
    ds = np.diff(xs) / ((vs[1:] + vs[:-1]) / 2)
    s_of_x = np.concatenate([[0], np.cumsum(ds)])
    j = np.searchsorted(xs, X_STALL); s_of_x[j:] += hold          # insert the hold at the stall point
    return xs, s_of_x

# slow-motion window (story time) around the burst, and story->real time
def real_of_story_fn(s_burst):
    a0, a1, b0, b1 = s_burst - .05, s_burst - .008, s_burst + .40, s_burst + .58
    def rate(s):
        w = np.clip((s - a0) / (a1 - a0), 0, 1) * np.clip((b1 - s) / (b1 - b0), 0, 1)
        w = w * w * (3 - 2 * w)
        return 1 - .65 * w
    sg = np.arange(-2, 60, 1 / 2000)
    tg = np.concatenate([[0], np.cumsum(1 / rate(sg[:-1]) / 2000)]); tg -= np.interp(0, sg, tg)
    return sg, tg

hold = HOLD0
for it in range(3):
    xs, s_of_x = integrate(hold)
    S = float(s_of_x[-1]); s_burst = float(np.interp(X_STALL, xs, s_of_x - hold * (xs >= X_STALL)) + hold)
    sg, tg = real_of_story_fn(s_burst)
    DUR = float(np.interp(S, sg, tg)); N = round(DUR * FPS)
    hold += N / FPS - DUR
DUR = N / FPS
s_hold0 = s_burst - hold
def T_of_S(s):  # story -> real, periodic extension
    k = math.floor(s / S); return float(np.interp(s - k * S, sg, tg)) + k * DUR
def S_of_T(t):
    k = math.floor(t / DUR); return float(np.interp(t - k * DUR, tg, sg)) + k * S

# roller x on a story grid, periodic extension
sgrid = np.arange(0, S, 1 / SS)
xr = np.interp(sgrid, s_of_x, xs)
def XR(s):
    k = math.floor(s / S); return float(np.interp(s - k * S, sgrid, xr)) + k * PER
def S_reach(x):  # time the roller arrives at x (before any hold at that x)
    k = math.floor((x - X_START) / PER); xb = x - k * PER
    s = float(np.interp(xb, xs, s_of_x - np.where(xs >= X_STALL, hold, 0)))
    if xb > X_STALL + 1e-6: s += hold
    return s + k * S

# ---------------- tile events (story time) ----------------
for T in TILES:
    xb = T['x0'] + T['b'] * W
    T['sb'] = S_reach(xb) if T['kind'] != 'thick' else s_burst
    T['sc'] = S_reach(T['x0'] + max(.04, T['b'] - (.34 if T['kind'] == 'star' else .17)) * W)   # precursor cracks start (pane 1: well before frame 1)
    T['scontact'] = S_reach(T['x0'] - math.sqrt(2 * R * T['th']) + .01)  # roller meets the leading edge
    if T['kind'] == 'thick': T['sc'] = S_reach(X_STALL - .06)
    T['bx'] = T['b'] * W - W / 2                                       # break centre, tile-local x
    T['e0'] = T['sb'] if T['kind'] != 'strips' else S_reach(T['x0'] + .035)   # first moment any piece moves

# ---------------- fracture (2D Voronoi by half-plane clipping, optional anisotropic metric) ----------------
def clip(poly, m, n):
    out = []; k = len(poly)
    for a in range(k):
        p, q = poly[a], poly[(a + 1) % k]
        dp, dq = np.dot(p - m, n), np.dot(q - m, n)
        if dp <= 0: out.append(p)
        if dp * dq < 0: out.append(p + (q - p) * (dp / (dp - dq)))
    return out

def bound_poly(ch=.022):
    w, d = W / 2, D / 2
    return [np.array(v) for v in [(-w + ch, -d), (w - ch, -d), (w, -d + ch), (w, d - ch), (w - ch, d), (-w + ch, d), (-w, d - ch), (-w, -d + ch)]]

def voronoi(sites, M=np.eye(2)):
    Mi = np.linalg.inv(M); S2 = sites @ M.T; B = [M @ v for v in bound_poly()]
    cells = []
    for i, si in enumerate(S2):
        d = np.linalg.norm(S2 - si, axis=1); order = np.argsort(d)
        poly = B
        for j in order[1:]:
            rmax = max(np.linalg.norm(p - si) for p in poly)
            if d[j] / 2 > rmax: break
            poly = clip(poly, (si + S2[j]) / 2, S2[j] - si)
            if len(poly) < 3: break
        if len(poly) >= 3: cells.append([Mi @ p for p in poly])
    return cells

def halfsplit(poly, m, n):
    return clip(poly, m, n), clip(poly, m, -n)

def area_centroid(poly):
    p = np.array(poly); x, z = p[:, 0], p[:, 1]; x1, z1 = np.roll(x, -1), np.roll(z, -1)
    c = x * z1 - x1 * z; A = c.sum() / 2
    return A, np.array([((x + x1) * c).sum() / (6 * A), ((z + z1) * c).sum() / (6 * A)])

def polar_sites(cx, cz, spokes, r0, ratio, rmax, jit=.09):
    out = []; base = U(0, 2 * np.pi); r = r0; k = 0
    while r < rmax:
        n = spokes + (spokes if r > .45 else 0) * 0
        for j in range(n):
            a = base + 2 * np.pi * (j + (.5 if k % 2 else 0) * .0) / n + U(-jit, jit)
            rr = r * U(.88, 1.12); out.append([cx + rr * np.cos(a), cz + rr * np.sin(a)])
        r *= ratio; k += 1
    return np.array(out)

def fracture(T):
    kind, bx = T['kind'], T['bx']; bz = U(-.06, .06); T['bz'] = bz
    if kind == 'star':
        cells = voronoi(polar_sites(bx, bz, 9, .05, 1.62, 1.6))
    elif kind == 'web':
        cells = voronoi(np.concatenate([polar_sites(bx, bz, 12, .04, 1.42, 1.5, .07), [[bx, bz]]]))
    elif kind == 'diag':
        th = math.radians(32); Rm = np.array([[math.cos(th), math.sin(th)], [-math.sin(th), math.cos(th)]])
        pts = np.c_[U(-W / 2, W / 2, 70), U(-D / 2, D / 2, 70)]
        cells = voronoi(pts, np.diag([1, .32]) @ Rm)
    elif kind == 'crumble':
        r = .75 * U(0, 1, 170) ** 1.25; a = U(0, 2 * np.pi, 170)
        pts = np.c_[bx + r * np.cos(a) * 1.2, bz + r * np.sin(a) * 1.4]
        pts = pts[(abs(pts[:, 0]) < W / 2) & (abs(pts[:, 1]) < D / 2)]
        cells = voronoi(np.concatenate([pts, np.c_[U(-W / 2, W / 2, 30), U(-D / 2, D / 2, 30)]]))
    elif kind == 'thick':
        pts = polar_sites(bx, bz, 19, .022, 1.2, 1.3, .14)
        pts = np.concatenate([pts, np.c_[bx + U(-.5, .5, 40), bz + U(-.6, .6, 40)]])
        pts = pts[(abs(pts[:, 0]) < W / 2) & (abs(pts[:, 1]) < D / 2)]
        cells = voronoi(pts)
    elif kind == 'strips':
        n = 9; sp = W / n; pts = []
        for k in range(n):
            for zz in np.linspace(-D / 2, D / 2, 3 + (k % 2))[:-1] + U(.1, .3):
                pts.append([-W / 2 + sp * (k + .5) + U(-.012, .012), zz - D / 4 + U(-.08, .08)])
        cells = voronoi(np.array(pts), np.diag([1, .16]))
    elif kind == 'snap':
        x1, x2 = bx + SNAP_LEAD, bx + SNAP_LEAD + .34
        a, rest = halfsplit(bound_poly(), np.array([x1, 0]), np.array([1, math.tan(math.radians(5))]))
        b, c = halfsplit(rest, np.array([x2, 0]), np.array([1, -math.tan(math.radians(7))]))
        cells = [a, b, c]; T['snaps'] = [x1, x2]
    return [[np.asarray(p, float) for p in c] for c in cells]

def rot_xz(rx, rz):
    cx, sx, cz, sz = math.cos(rx), math.sin(rx), math.cos(rz), math.sin(rz)
    return np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]]) @ np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])

CAMB_AZ, CAMB_EL = float(os.environ.get('BAZ', -114)), float(os.environ.get('BEL', 18))
CDIR = np.array([-math.sin(math.radians(CAMB_AZ)), math.cos(math.radians(CAMB_AZ))])   # horizontal (x, z) direction toward camera B
FLY_TOP, FLY_MID = .58, .40            # the thick pane's top / middle layer flies off inside these radii (ahead of the contact)
STRIP_LEAD, SNAP_LEAD = .24, .22       # strip and snap cracks open this far AHEAD of the contact, where the camera sees them

frags, sparks, crumbs, puffs, audio = [], [], [], [], []
def fly(p, v, base, th):
    """flight time until the shard's centre is back at base + th/2 (flat)."""
    y0, yg = p[1], base + th / 2
    return (v[1] + math.sqrt(max(0, v[1] ** 2 + 2 * G * (y0 - yg)))) / G

def thick_left(T, x, z):
    """tile-local (x, z) -> height of what is left of the thick pane after its burst (stepped crater, never bare walnut)."""
    dx, dz = x - T['bx'], z - T['bz']; r = math.hypot(dx, dz)
    if dx > -.04 and r < FLY_MID: return TL
    if dx > -.04 and r < FLY_TOP: return 2 * TL
    return 3 * TL

def base_at(x, z, s):
    """height of whatever lies at (x, z) at story time s (base period coordinates)."""
    if abs(z) > D / 2: return 0.0
    i, k, u = tile_of(x)
    if u > W: return 0.0
    T = TILES[i]; e = T['e0'] + k * S
    if s < e: return T['th']
    if T['kind'] != 'thick' and s < S_reach(x): return T['th']   # roller has not reached x: still full thickness
    return thick_left(T, u - W / 2, z) if T['kind'] == 'thick' else T['hc']

def dart(cx, cz, spacing, tries=6000):
    pts = []
    for _ in range(tries):
        p = np.array([U(-W / 2, W / 2), U(-D / 2, D / 2)]); sp = spacing(math.hypot(p[0] - cx, p[1] - cz))
        if all(math.hypot(*(p - q)) >= sp for q in pts): pts.append(p)
    return np.array(pts)

def ring_sites(cx, cz):
    """radial web for the thick pane's top layer: cells >= ~3x the layer thickness."""
    pts = [[cx + U(-.01, .01), cz + U(-.01, .01)]]; r = .075; base = U(0, 2 * np.pi)
    while r < 1.4:
        n = max(6, round(2 * np.pi * r / .08))
        for j in range(n):
            a = base + 2 * np.pi * (j + U(-.22, .22)) / n; rr = r * U(.92, 1.08); pts.append([cx + rr * np.cos(a), cz + rr * np.sin(a)])
        r += min(.13, max(.07, r * .3)); base += U(0, 1)
    pts = np.array(pts); return pts[(abs(pts[:, 0]) < W / 2) & (abs(pts[:, 1]) < D / 2)]

def cells_of(T):
    """-> list of (polygon, layer). Only the thick pane has layers (3 stacked sugar sheets)."""
    if T['kind'] != 'thick': return [(c, 0) for c in fracture(T)]
    bx, bz = T['bx'], T['bz'] = T['bx'], U(-.05, .05)
    out = [(c, 2) for c in voronoi(ring_sites(bx, bz))]
    out += [(c, 1) for c in voronoi(dart(bx, bz, lambda r: .072 + .06 * min(1, r / .6)))]
    out += [(c, 0) for c in voronoi(dart(bx, bz, lambda r: .09 + .07 * min(1, r / .6)))]
    return [([np.asarray(p, float) for p in c], l) for c, l in out]

def add_crumb(T, t0, p0, v, sz=None):
    sz = sz or U(.008, .018); base = base_at(p0[0] + v[0] * .15, p0[2] + v[2] * .15, t0 + .15)
    tl = fly(p0, v, base, sz * .4)
    if abs(p0[2] + v[2] * tl) > L / 2 - .1: v = [v[0], v[1], (math.copysign((L / 2 - .1) * U(.6, .98), v[2]) - p0[2]) / tl]
    crumbs.append(dict(t0=round(t0, 4), p=[round(x, 4) for x in p0], v=[round(x, 3) for x in v], tl=round(tl, 4), hb=round(base, 4), s=round(sz, 4), tile=T['i'], w=round(U(-20, 20), 2), ax=[round(x, 3) for x in rng.normal(size=3)], yw=round(U(0, 6.28), 2)))
    return t0 + tl, p0[0] + v[0] * tl, p0[2] + v[2] * tl

def sub_cells(poly, sites):
    """Voronoi of sites restricted to a convex polygon."""
    out = []
    for i, si in enumerate(sites):
        c = list(poly)
        for j, sj in enumerate(sites):
            if j != i and len(c) >= 3: c = clip(c, (si + sj) / 2, sj - si)
        if len(c) >= 3 and abs(area_centroid(c)[0]) > 2e-5: out.append(c)
    return out

def subdivide(T, shards):
    """strips / snap pieces shatter into 4-8 sub-pieces under the roller: each parent is swapped (invisibly, coplanar)
    for its children just before the roller reaches it; the children move rigidly with the parent until crushed."""
    out = []
    for q in shards:
        P0 = [np.array([q['c'][0] + a, q['c'][1] + b]) for a, b in q['p']]
        xs_, zs_ = [v[0] for v in P0], [v[1] for v in P0]
        if T['kind'] == 'strips':
            n = max(4, min(8, round((max(zs_) - min(zs_)) / .1)))
            sites = np.array([[q['c'][0] + U(-.02, .02), min(zs_) + (max(zs_) - min(zs_)) * (k + .5 + U(-.2, .2)) / n] for k in range(n)])
        else:
            n = int(U(6, 9)); sites = np.c_[U(min(xs_), max(xs_), n * 3), U(min(zs_), max(zs_), n * 3)]
            sites = np.array([s for s in sites if len(clip(P0, s, np.array([0.0, 0.0]) + 0)) >= 0][:n])
        kids = sub_cells(P0, sites)
        if len(kids) < 2: out.append(q); continue
        xo = S_reach(T['cx'] + min(xs_) + q['d'][0]) - .01
        q['xo'] = round(xo, 4); out.append(q)
        for kp in kids:
            A, cc = area_centroid(kp); o = np.array([cc[0] - q['c'][0], 0, cc[1] - q['c'][1]])
            ch = dict(q); ch.pop('xo'); ch['xi'] = round(xo, 4)
            ch['c'] = [round(float(cc[0]), 4), round(float(cc[1]), 4)]; ch['p'] = [[round(float(v[0] - cc[0]), 4), round(float(v[1] - cc[1]), 4)] for v in kp]
            def rig(d, r, dy):
                w = rot_xz(*r) @ o - o; return [round(d[0] + float(w[0]), 4), round(d[1] + float(w[2]), 4)], round(dy + float(w[1]), 4)
            ch['d'], ch['dy'] = rig(q['d'], q['r'], q['dy'])
            if 'd2' in q: ch['d2'], ch['dy2'] = rig(q['d2'], q['r2'], q['dy2'])
            rest_x = T['cx'] + cc[0] + ch['d'][0]; cp = S_reach(rest_x); ch['cp'] = round(cp, 4) if cp >= q['e'] else 1e9
            R0 = max(math.hypot(*v) for v in ch['p'])
            yaw = math.radians(U(3, 8)) * (1 if U() < .5 else -1); tmax = math.asin(min(1, .007 / max(R0, .02)))
            ch['pc'] = [round((cc[0] + ch['d'][0]) * .075 + U(-.015, .015), 4), round(cc[1] * .12 + math.copysign(U(.008, .02), cc[1]), 4), round(yaw, 4),
                        round(min(tmax, math.radians(U(1.5, 4.5))) * (1 if U() < .5 else -1), 4), round(min(tmax, math.radians(U(1.5, 4.5))) * (1 if U() < .5 else -1), 4)]
            out.append(ch)
    return out

def web_hierarchy(T, edges, shards):
    """the thick pane's stress web: 7 long radial primaries first, then broken concentric arcs, then a few tertiary
    cells near the contact; ~40% of the pane never cracks. Each line: [x1, z1, x2, z2, reveal, hide, order]."""
    bx, bz, sc, sb = T['bx'], T['bz'], T['sc'], T['sb']
    key = lambda v: (round(v[0] * 2000), round(v[1] * 2000))
    adj, E = {}, []
    for (p, q2), owners in edges.values():
        a, b = key(p), key(q2); E.append((p, q2, owners)); ei = len(E) - 1
        adj.setdefault(a, []).append((b, ei, q2)); adj.setdefault(b, []).append((a, ei, p))
    pos = {}
    for p, q2, _ in E: pos[key(p)] = np.array(p); pos[key(q2)] = np.array(q2)
    rr = lambda k: float(np.hypot(pos[k][0] - bx, pos[k][1] - bz))
    order, along = {}, {}
    base = U(0, 2 * np.pi); nsp = 7
    for j in range(nsp):
        th_ = base + 2 * np.pi * (j + U(-.25, .25)) / nsp; dirv = np.array([math.cos(th_), math.sin(th_)]); rmax = U(.5, .95)
        start = min(pos, key=lambda k: rr(k) + 2 * max(0, -float((pos[k] - [bx, bz]) @ dirv)) + (0 if rr(k) < .12 else 9))
        cur, s_len, seen = start, 0.0, {start}
        while rr(cur) < rmax:
            best, bs = None, -1e9
            for nb, ei, _ in adj.get(cur, []):
                if nb in seen: continue
                stp = pos[nb] - pos[cur]; l = np.linalg.norm(stp) + 1e-9
                if rr(nb) < rr(cur) + .004: continue
                sc_ = float(stp @ dirv) / l
                if sc_ > bs: best, bs = (nb, ei, l), sc_
            if best is None or bs < .2: break
            nb, ei, l = best; s_len += l; seen.add(nb)
            if ei not in order: order[ei] = 1; along[ei] = s_len
            cur = nb
    rings = [r_ for r_ in np.arange(.1, .62, .06) if U() < .5]
    for ei, (p, q2, _) in enumerate(E):
        if ei in order: continue
        m = (np.array(p) + np.array(q2)) / 2; d = float(np.hypot(m[0] - bx, m[1] - bz))
        ev = np.array(q2) - np.array(p); rv = m - [bx, bz]
        ra = abs(float(ev @ rv)) / (np.linalg.norm(ev) * np.linalg.norm(rv) + 1e-9)
        if ra < .55 and d < .6 and any(abs(d - r_) < .03 for r_ in rings) and U() < .75: order[ei] = 2
        elif d < .3 and U() < .55 * (1 - d / .3) + .1: order[ei] = 3
    out = []
    span = sb - sc - .05
    for ei, o in order.items():
        p, q2, owners = E[ei]; m = (np.array(p) + np.array(q2)) / 2; d = float(np.hypot(m[0] - bx, m[1] - bz))
        if o == 1: rev = sc + span * .5 * min(1, along[ei] / .9) ** .9
        elif o == 2: rev = sc + span * (.42 + .4 * min(1, d / .6))
        else: rev = sc + span * (.62 + .33 * min(1, d / .3))
        hide = max(shards[w]['e'] for w in owners) + .015
        out.append([round(p[0], 4), round(p[1], 4), round(q2[0], 4), round(q2[1], 4), round(rev, 4), round(hide, 4), o])
    return out

for T in TILES:
    cl = cells_of(T); bx, bz = T['bx'], T['bz']; th = T['th']; thick = T['kind'] == 'thick'
    shards = []
    for poly, layer in cl:
        A, c = area_centroid(poly)
        if A < 1e-5: continue
        rel = [[round(float(p[0] - c[0]), 4), round(float(p[1] - c[1]), 4)] for p in poly]
        dist = float(np.hypot(c[0] - bx, (c[1] - bz) * .9))
        sh = dict(c=[round(float(c[0]), 4), round(float(c[1]), 4)], p=rel, a=A, m=0, dist=dist, L=layer)
        if thick: sh.update(lb=round(layer * TL, 4), tt=NL * TL)
        minx = min(p[0] for p in poly)
        if T['kind'] == 'strips':
            sh['e'] = S_reach(T['x0'] + W / 2 + minx - STRIP_LEAD) if minx > -W / 2 + .02 else S_reach(T['x0'] + .035)
            sh['edge'] = minx <= -W / 2 + .02
        elif T['kind'] == 'snap':
            sh['e'] = T['sb']
        else:
            sh['e'] = T['sb'] + (U(.003, .012) if thick and layer == 1 else 0)
        shards.append(sh)
    if T['kind'] == 'strips': T['e0'] = min(q['e'] for q in shards)
    if T['kind'] == 'snap': T['s_snap2'] = S_reach(T['x0'] + W / 2 + T['snaps'][1] - SNAP_LEAD)
    # motion modes: 0 = stays (cracked, nudged, later crushed), 1 = small pop, 2 = burst flake
    small = sorted(shards, key=lambda q: q['a'])
    if T['kind'] in ('star', 'web', 'diag'): pops = [q for q in small if q['dist'] < .5 and q['c'][0] - bx > -.03][:7]
    elif T['kind'] == 'crumble': pops = [q for q in small if q['dist'] < .6 and q['c'][0] - bx > -.03][:26]
    elif thick: pops = [q for q in shards if q['c'][0] - bx > -.04 and ((q['L'] == 2 and q['dist'] < FLY_TOP) or (q['L'] == 1 and q['dist'] < FLY_MID))]
    else: pops = []
    for q in pops: q['m'] = 2 if thick else 1
    for q in shards:
        cx_w, e = T['cx'] + q['c'][0], q['e']; qth = TL if thick else th
        R0 = max(np.hypot(*p) for p in q['p'])
        if q['m'] == 0:
            out = np.array([q['c'][0] - bx, q['c'][1] - bz]); n = np.linalg.norm(out) + 1e-6
            push = (.012 if T['kind'] != 'snap' else .0) / (n + .25) * U(.6, 1.2) * (.35 if thick and q['L'] < 2 else 1)
            rx, rz = U(-1, 1) * .05, U(-1, 1) * .05
            d = [out[0] / n * push, out[1] / n * push]
            if T['kind'] == 'strips':
                rx, rz = U(-.012, .012), (0 if q['edge'] else U(.06, .09)); d = [0, 0]      # the freed strip hinges 3.5-5 deg (its camera-side edge lifts, the crack stays in view)
            if T['kind'] == 'snap':
                x1, x2 = T['snaps']; rx = 0; d = [0, 0]
                if q['c'][0] < x1: rz = .03                        # hinge: the half under the roller lifts its broken edge 2-3 deg
                elif q['c'][0] < x2: rz, d = .035, [.018, 0]       # and the freed half slides 1.5 mm away and tilts
                else:
                    rz, d = 0, [.018, 0]
                    q.update(e2=round(T['s_snap2'], 4), d2=[.036, 0], r2=[0, .035])
            if thick: rx, rz = rx * .3, rz * .3
            def lift(rx, rz):
                Rm = rot_xz(rx, rz); return float(-qth / 2 - min((Rm @ np.array([p[0], -qth / 2, p[1]]))[1] for p in q['p']))
            q.update(d=[round(float(d[0]), 4), round(float(d[1]), 4)], r=[round(rx, 4), round(rz, 4)], dy=round(lift(rx, rz), 4))
            if 'r2' in q: q['dy2'] = round(lift(*q['r2']), 4)
            rest_x, rest_z, s_land = cx_w + q['d'][0] + q.get('d2', [0])[0] * 0, q['c'][1] + q['d'][1], e
        else:
            dx, dz = q['c'][0] - bx, q['c'][1] - bz; n = math.hypot(dx, dz) + 1e-6
            if q['m'] == 1:
                sp = U(.35, .8); vy = U(1.2, 2.1); hx, hz = dx / n, dz / n
            else:
                f = q['dist'] / FLY_TOP
                sp = U(1.1, 2.6) * (1 - .3 * f) * 1.2; vy = U(4.0, 7.2) * (1.05 - .3 * f)      # a tall burst: the top sheet rises 0.3-0.9 units
                if q['L'] == 1: sp, vy = sp * .85, vy * .7
                hx, hz = dx / n * .7 + CDIR[0] * 1.2, dz / n * .7 + CDIR[1] * 1.2          # biased toward camera B
            hn = math.hypot(hx, hz); hx, hz = hx / hn, hz / hn
            v = [hx * sp, vy, hz * sp]
            p0 = [cx_w, (q['lb'] if thick else 0) + qth / 2, q['c'][1]]
            tl = fly(p0, v, 0, qth)
            zmax = L / 2 - .12
            if abs(p0[2] + v[2] * tl * 1.25) > zmax:                     # keep every landing inside the roller's track (no flakes beside the caps)
                v[2] = (math.copysign(zmax * U(.75, .98), p0[2] + v[2] * tl) - p0[2]) / (tl * 1.25)
            lx, lz = p0[0] + v[0] * tl, p0[2] + v[2] * tl
            base = base_at(lx, lz, e + tl); tl = fly(p0, v, base, qth)
            lx, lz = p0[0] + v[0] * tl, p0[2] + v[2] * tl
            flips = int(round(U(1, 2.4))) if q['m'] == 2 else 0
            q.update(v=[round(x, 3) for x in v], tl=round(tl, 4), hb=round(base, 4), k=flips, ax=round(U(0, 2 * np.pi), 3), yw=round(U(-6, 6), 2), bo=round(U(.12, .25), 3),
                     wob=round(U(.25, .44) * (1 if q['m'] == 1 else .5), 3), tilt=[round(U(-.06, .06), 3), round(U(-.06, .06), 3)])
            vy1 = v[1] - G * tl; hop = 2 * q['bo'] * abs(vy1) / G
            slide = .55 * hop + .03
            rest_x, rest_z = lx + v[0] * slide, lz + v[2] * slide; s_land = e + tl
            if base_at(rest_x, rest_z, s_land + .2) > base + .003:      # would slide up onto a higher surface (an intact pane): it stops where it lands
                q['ns'] = 1; rest_x, rest_z = lx, lz
            q['land'] = [round(rest_x, 4), round(rest_z, 4)]
            audio.append(dict(k='land', s=e + tl, x=lx, z=lz, size=R0, big=q['m'] == 2))
            if hop > .004: audio.append(dict(k='land', s=e + tl + hop, x=lx + v[0] * hop * .5, z=lz + v[2] * hop * .5, size=R0 * .5, big=False))
        # roller crush: when does the roller pass the resting piece
        if abs(rest_z) < L / 2 - .05:
            cp = S_reach(rest_x)
            q['cp'] = round(cp, 4) if cp >= s_land else 1e9
        else: q['cp'] = 1e9
        if q['cp'] < 1e8:   # post-crush state: the pressed pieces spread away from the pane centre, turn and tilt a little
            ox_, oz_ = rest_x - T['cx'], rest_z
            yaw = math.radians(U(3, 8)) * (1 if U() < .5 else -1) * (.35 if thick else 1)
            tmax = math.asin(min(1, .007 / max(R0, .02)))
            tx, tz = (0, 0) if thick else (min(tmax, math.radians(U(1.5, 4.5))) * (1 if U() < .5 else -1), min(tmax, math.radians(U(1.5, 4.5))) * (1 if U() < .5 else -1))
            q['pc'] = [round(ox_ * .075 + U(-.012, .012), 4), round(oz_ * .12 + math.copysign(U(.008, .02), oz_), 4), round(yaw, 4), round(tx, 4), round(tz, 4)]
        q['th'] = qth * (.97 if thick else 1); q['hc'] = T['hc'] if q['m'] == 0 else (.5 * TL if thick else max(.4 * th, T['hc'] * .8))
        for kk in ('a', 'dist', 'edge'): q.pop(kk, None)
        q['e'] = round(q['e'], 4)
    T['shards'] = shards
    # crack lines: interior edges (top layer only), revealed from the contact point outward before the break
    edges = {}
    bp_ = bound_poly()
    def on_border(m):
        for a in range(len(bp_)):
            p0, p1 = bp_[a], bp_[(a + 1) % len(bp_)]; d = p1 - p0
            u = np.clip(np.dot(m - p0, d) / np.dot(d, d), 0, 1)
            if np.linalg.norm(p0 + d * u - m) < 1.5e-3: return True
        return False
    top = max(q['L'] for q in shards)
    for si, q in enumerate(shards):
        if q['L'] != top: continue
        pts = [np.array([q['c'][0] + p[0], q['c'][1] + p[1]]) for p in q['p']]
        for a in range(len(pts)):
            p, q2 = pts[a], pts[(a + 1) % len(pts)]
            if np.linalg.norm(q2 - p) < 2e-3: continue
            m = (p + q2) / 2
            if on_border(m): continue
            key = (round(m[0] * 400), round(m[1] * 400))
            if key in edges: edges[key][1].append(si)
            else: edges[key] = [(tuple(p), tuple(q2)), [si]]
    lines = []
    for (p, q2), owners in edges.values():
        mx, mz = (p[0] + q2[0]) / 2, (p[1] + q2[1]) / 2
        hide = max(shards[o]['e'] for o in owners) + .015
        if T['kind'] == 'strips':
            rev = min(shards[o]['e'] for o in owners) - .018 + .08 * abs(mz) * (abs(q2[0] - p[0]) < abs(q2[1] - p[1]))
            hide = rev + .4
        elif T['kind'] == 'snap':
            rev = (T['sb'] if mx < T['snaps'][1] - .05 else T['s_snap2']) - .018 + .03 * abs(mz - bz)
            hide = rev + .45
        else:
            d = math.hypot(mx - bx, mz - bz); rmax = (.55 if T['kind'] == 'star' else .38) if not thick else .47
            if d < rmax: rev = T['sc'] + (T['sb'] - T['sc'] - .05) * (d / rmax) ** (.8 if not thick else 1.15)
            else: rev = T['sb'] - .016
        lines.append([round(p[0], 4), round(p[1], 4), round(q2[0], 4), round(q2[1], 4), round(rev, 4), round(hide, 4), 1])
    if thick: lines = web_hierarchy(T, edges, shards)
    T['lines'] = lines
    if T['kind'] in ('star', 'web', 'diag', 'crumble'):   # the little impact crater gets a frosted crushed-sugar bed (no dark hole)
        pr = [math.hypot(q['c'][0] - bx, q['c'][1] - bz) + max(math.hypot(*pp) for pp in q['p']) for q in shards if q['m'] == 1]
        T['hole'] = [round(bx, 4), round(bz, 4), round(max(pr) * 1.05 if pr else .1, 4)]
    if T['kind'] in ('strips', 'snap'): T['shards'] = subdivide(T, shards)
    # glitter specks + powder: on every break
    nsp = {'thick': 2400, 'crumble': 90}.get(T['kind'], 26)     # the burst: a dense glitter layer (point sprites with random facet normals)
    for _ in range(nsp):
        a = U(0, 2 * np.pi); r = abs(rng.normal(0, .18 if not thick else .22))
        p0 = [T['cx'] + bx + r * math.cos(a), T['th'] + .005, bz + r * math.sin(a) * 1.2]
        sp = U(.2, 1.0) if not thick else U(.6, 2.9)
        vy = U(.6, 2.2) if not thick else U(1.6, 5.6)
        hd = np.array([math.cos(a), math.sin(a)])
        if thick: hd = hd * .7 + CDIR; hd /= np.linalg.norm(hd)
        v = [hd[0] * sp, vy, hd[1] * sp]
        base = base_at(p0[0] + v[0] * .25, p0[2] + v[2] * .25, T['sb'] + .25)
        tl = fly(p0, v, base, 0)
        if thick and abs(p0[2] + v[2] * tl) > L / 2 - .1: v[2] = (math.copysign((L / 2 - .1) * U(.6, .98), v[2]) - p0[2]) / tl
        sparks.append(dict(t0=round(T['sb'] + U(0, .03), 4), p=[round(x, 4) for x in p0], v=[round(x, 3) for x in v], tl=round(tl, 4), hb=round(base, 4), n=[round(x, 3) for x in rng.normal(0, .35 if not thick else .7, 2)], s=round(U(.6, 1.4) * (.8 if thick else 1), 2)))
    if T['kind'] in ('crumble', 'snap', 'thick', 'web'):
        nc = {'crumble': 110, 'snap': 12, 'thick': 120, 'web': 16}[T['kind']]
        for j in range(nc):
            if T['kind'] == 'snap':
                second = j % 2 == 1; xc = T['snaps'][1] if second else T['snaps'][0]; t0 = T['s_snap2'] if second else T['sb']
                zc = U(-D / 2, D / 2); p0 = [T['cx'] + xc, th * .8, zc]; v = [U(-.3, .5), U(.8, 2.0), U(-.3, .3)]
            else:
                a = U(0, 2 * np.pi); r = abs(rng.normal(0, .12)); t0 = T['sb']
                p0 = [T['cx'] + bx + r * math.cos(a), th * .8, bz + r * math.sin(a)]
                sp = U(.2, .9) * (2 if thick else 1); vy = U(.8, 2.6) * (1.6 if thick else 1)
                if T['kind'] == 'crumble' and j % 2: sp, vy = U(0, .12), U(.5, 1.2)       # half the crumbs fall back into the crater
                hd = np.array([math.cos(a), math.sin(a)])
                if thick: hd = hd * .7 + CDIR; hd /= np.linalg.norm(hd)
                v = [hd[0] * sp, vy, hd[1] * sp]
            s_l, lx, lz = add_crumb(T, t0 + U(0, .02), p0, v)
            if U() < .45: audio.append(dict(k='crumb', s=s_l, x=lx, z=lz, size=crumbs[-1]['s']))
    if T['kind'] in ('star', 'web', 'diag'):   # sugar grit falls back into the little impact crater (no bare walnut hole)
        for j in range(12):
            a_ = U(0, 2 * np.pi); r = U(0, .07)
            s_l, lx, lz = add_crumb(T, T['sb'] + U(0, .03), [T['cx'] + bx + r * math.cos(a_), th * .8, bz + r * math.sin(a_)], [math.cos(a_) * U(0, .15), U(.4, 1.0), math.sin(a_) * U(0, .15)], U(.012, .022))
            if U() < .3: audio.append(dict(k='crumb', s=s_l, x=lx, z=lz, size=crumbs[-1]['s']))
    if T['kind'] == 'strips':          # a few sugar crumbs jump at both ends of every strip crack
        for q in shards:
            if q['e'] < T['e0'] + 1e-6 or q['c'][1] < D / 2 - .45: continue
            xb_ = T['cx'] + q['c'][0] + min(p[0] for p in q['p'])
            for zs in (1, -1):
                s_l, lx, lz = add_crumb(T, q['e'] + U(0, .01), [xb_, th * .8, zs * U(D / 2 - .06, D / 2 - .01)], [U(-.2, .3), U(.7, 1.4), zs * U(.05, .3)], U(.006, .012))
                if U() < .5: audio.append(dict(k='crumb', s=s_l, x=lx, z=lz, size=crumbs[-1]['s']))
    if thick:                          # stress crumbs popping at the contact line during the hold
        for fr_ in (.3, .55, .8):
            t0 = s_burst - hold + hold * fr_ + U(-.08, .08)
            s_l, lx, lz = add_crumb(T, t0, [T['cx'] + bx + .07, th + .004, bz + U(-.35, .35)], [U(.1, .35), U(.5, .9), U(-.1, .1)], U(.007, .011))
            audio.append(dict(k='crumb', s=s_l, x=lx, z=lz, size=.02))
            audio.append(dict(k='tick', s=t0, x=T['cx'] + bx + .07, z=0, size=.2))
    if T['kind'] in ('crumble', 'thick'):
        for j in range(16 if T['kind'] == 'crumble' else 10):
            a = U(0, 2 * np.pi); r = U(0, .25)
            puffs.append(dict(t0=round(T['sb'] + U(0, .08), 4), p=[round(T['cx'] + bx + r * math.cos(a), 4), round(U(.03, .08), 4), round(bz + r * math.sin(a), 4)], v=[round(math.cos(a) * U(.1, .35), 3), round(U(.05, .25), 3), round(math.sin(a) * U(.1, .35), 3)], s=round(U(.08, .2), 3)))

# ---------------- roller height: rides on intact panes, sinks into crushed ones, climbs each leading edge ----------------
def support(xq, s):
    h = np.zeros_like(xq)
    for k in (-1, 0, 1):
        for T in TILES:
            a = T['x0'] + k * PER; m = (xq >= a) & (xq <= a + W)
            if not m.any(): continue
            h[m] = np.where(s < T['e0'] + k * S, T['th'], T['hc'])
    return h
off = np.linspace(-R * .7, R * .7, 281)
yr = np.empty_like(xr)
for j, (s, x) in enumerate(zip(sgrid, xr)):
    xq = x + off; yr[j] = np.max(support(xq, s) + np.sqrt(R * R - off * off))
# soften the sudden drops a touch (glass gives way fast, but not in zero time)
k = np.exp(-.5 * (np.arange(-12, 13) / 3.0) ** 2); k /= k.sum()
yr = np.convolve(np.concatenate([yr[-12:], yr, yr[:12]]), k, 'same')[12:-12]
# the thick pane: the roller settles a hair into it while it holds
hs0 = s_hold0
yr -= .004 * np.clip((sgrid - hs0) / hold, 0, 1) * (sgrid < s_burst)
def YR(s):
    k = math.floor(s / S); return float(np.interp(s - k * S, sgrid, yr))
for T in TILES:
    for q in T['shards']:
        if q['cp'] < 1e8: q['cy'] = round(YR(q['cp']) - R, 4)

# ---------------- cameras (real-time frames) ----------------
tf = np.arange(N) / FPS
sf = np.array([S_of_T(t) for t in tf])
xf = np.array([XR(s) for s in sf])
# smoothed (periodic, non-causal) tracking target so the camera glides through the speed changes
trend = PER / DUR * tf
det = xf - trend; det -= det.mean()
from scipy.ndimage import gaussian_filter1d
xc = gaussian_filter1d(det, 30, mode='wrap') + trend + (xf - trend).mean()
t_burst = T_of_S(s_burst)
t_cutB = T_of_S(TH6['scontact']) - .35
t_cutA = t_burst + 3.25
cams = []
def cam_from(target, az, el, dist):
    az, el = math.radians(az), math.radians(el)
    return [target[0] - math.sin(az) * math.cos(el) * dist, target[1] + math.sin(el) * dist, target[2] + math.cos(az) * math.cos(el) * dist]
for f, t in enumerate(tf):
    if t_cutB <= t < t_cutA:
        # B: low 3/4 macro from in front of the roller and to the side, looking at the free half of the thick pane;
        # the burst sprays toward this lens. Slow 6% push-in to the burst, then a gentle drift.
        u = min(1, (t - t_cutB) / (t_burst - t_cutB)); u = u * u * (3 - 2 * u)
        BX, BY, BD = float(os.environ.get('BTX', .6)), float(os.environ.get('BTY', -.12)), float(os.environ.get('BDI', 11.6))
        tgt = [X_STALL + BX + float(xc[f]) - X_STALL, BY, float(os.environ.get('BTZ', -.28))]   # follows the roller (smoothed)
        w = min(1, max(0, (t - t_burst + .1) / 1.0)); w = w * w * (3 - 2 * w)          # a second 6% push-in through the burst
        pos = cam_from(tgt, CAMB_AZ, CAMB_EL, BD * (1 - .05 * u) * (1 - .06 * w)); fov = float(os.environ.get('BFOV', 20.0))
        if t > t_burst:  # slow drift after the burst, plus a 3-frame micro-shake on the impact
            v = min(1, max(0, (t - t_burst - 1.0)) / 2.2); v = v * v * (3 - 2 * v)
            pos = cam_from(tgt, CAMB_AZ - 4 * v, CAMB_EL + 1.5 * v, BD * .95 * .94 * (1 + .04 * v))
            sh = .010 * math.exp(-(t - t_burst) * 40) * (t - t_burst < 3.5 / FPS)
            pos = [pos[0] + sh * math.sin(f * 2.1), pos[1] + sh * math.cos(f * 1.7), pos[2]]
    else:
        # A: tracking, in front of the roller and a little to the side, high enough that the pane road runs
        # bottom (fresh panes) -> middle (contact) -> top (crushed road)
        tgt = [float(xc[f]) + float(os.environ.get('TX', .3)), float(os.environ.get('TY', -.05)), float(os.environ.get('TZ', .0))]
        pos = cam_from(tgt, float(os.environ.get('AZ', -68)), float(os.environ.get('EL', 24)), float(os.environ.get('DI', 10.8))); fov = float(os.environ.get('AFOV', 22))
    cams.append([round(x, 4) for x in pos + tgt] + [fov])

# ---------------- continuous sound drivers per real frame ----------------
vf = np.gradient(np.unwrap(xf), tf)                       # roller speed (real)
vf = np.where(np.abs(vf) > 5, 0, vf)
def over_broken(x, s):
    i, k, u = tile_of(x)
    if u > W: return 0.0
    T = TILES[i]; return 1.0 if s >= T['e0'] + k * S else 0.0
crush = np.array([over_broken(x, s) * (1 - TILES[tile_of(x)[0]]['hc'] / TILES[tile_of(x)[0]]['th'] + .25) for x, s in zip(xf, sf)])
on_tile = np.array([1.0 if tile_of(x)[2] <= W else 0.0 for x in xf])

# ---------------- discrete sound events (real time) ----------------
for T in TILES:
    audio.append(dict(k='contact', s=T['scontact'], x=T['x0'], z=0, size=T['th']))
    kind = T['kind']
    if kind == 'strips':
        seen = {}
        for q in T['shards']:
            xb_ = min(p[0] for p in q['p']) + q['c'][0]; col = round((xb_ + W / 2) / (W / 9))
            if xb_ > -W / 2 + .02 and (col not in seen or q['e'] < seen[col][0]): seen[col] = (q['e'], xb_)
        for e_, xb_ in seen.values(): audio.append(dict(k='strip', s=e_, x=T['cx'] + xb_, z=0, size=W / 9))
    elif kind == 'snap':
        audio.append(dict(k='snap', s=T['sb'], x=T['cx'] + T['snaps'][0], z=0, size=.5))
        audio.append(dict(k='snap', s=T['s_snap2'], x=T['cx'] + T['snaps'][1], z=0, size=.35))
    elif kind == 'thick':
        audio.append(dict(k='burst', s=T['sb'], x=T['cx'] + T['bx'], z=T['bz'], size=1.0))
        audio.append(dict(k='creak', s=T['scontact'] + .2, x=X_STALL, z=0, dur=T['sb'] - .32 - T['scontact'] - .2))
    else:
        audio.append(dict(k='break', s=T['sb'], x=T['cx'] + T['bx'], z=T['bz'], size=.75 if kind != 'crumble' else .6, kind=kind))
    # precursor hairline ticks, one per revealed segment (thinned)
    for ln in T['lines']:
        if ln[4] < T['sb'] - .02 and U() < (.55 if kind != 'thick' else .8):
            audio.append(dict(k='tick', s=ln[4], x=T['cx'] + (ln[0] + ln[2]) / 2, z=(ln[1] + ln[3]) / 2, size=.2))
    # roller drop as the pane gives way
    drop = T['th'] - T['hc']
    if kind not in ('strips',): audio.append(dict(k='drop', s=T['sb'] + .01, x=T['cx'] + T['bx'], z=0, size=drop))
for ev in audio:
    ev['t'] = round(T_of_S(ev['s']), 5)
    for kk in ('s', 'x', 'z', 'size'):
        if kk in ev and isinstance(ev[kk], float): ev[kk] = round(ev[kk], 4)

out = dict(title='Sugar glass panes meet a steel roller', TL=TL, FLY_TOP=FLY_TOP, FLY_MID=FLY_MID, fps=FPS, duration=DUR, frames=N, S=round(S, 6), PER=PER, P=P, W=W, D=D, R=R, L=L, G=G, NK=NK,
           s_burst=round(s_burst, 5), t_burst=round(t_burst, 4), s_hold0=round(s_hold0, 5), x_stall=X_STALL, t_cutB=round(t_cutB, 4), t_cutA=round(t_cutA, 4),
           story=dict(rate=SS, x=[round(float(x), 5) for x in xr], y=[round(float(y), 5) for y in yr]),
           sf=[round(float(s), 5) for s in sf], cam=cams,
           drive=dict(v=[round(float(v), 4) for v in vf], crush=[round(float(c), 3) for c in crush], on=[float(o) for o in on_tile]),
           tiles=[dict(i=T['i'], kind=T['kind'], x0=T['x0'], cx=T['cx'], th=T['th'], hc=T['hc'], col=T['col'], sb=round(T['sb'], 4), sc=round(T['sc'], 4), e0=round(T['e0'], 4),
                       bx=round(T['bx'], 4), bz=round(T['bz'], 4), shards=T['shards'], lines=T['lines']) for T in TILES],
           sparks=sparks, crumbs=crumbs, puffs=puffs, audio=sorted(audio, key=lambda e: e['t']))
json.dump(out, open(os.path.join(HERE, 'events.json'), 'w'), separators=(',', ':'))
print(f"duration {DUR:.3f}s ({N} frames), story {S:.3f}s, R {R:.4f}, hold {hold:.3f}s, burst t={t_burst:.2f}s ({t_burst / DUR * 100:.0f}%), cuts {t_cutB:.2f} / {t_cutA:.2f}")
for T in TILES:
    print(f"  {T['i'] + 1} {T['kind']:8s} contact t={T_of_S(T['scontact']):6.2f} cracks t={T_of_S(T['sc']):6.2f} break t={T_of_S(T['sb']):6.2f}  shards {len(T['shards']):3d} lines {len(T['lines'])}")
print(f"  sparks {len(sparks)} crumbs {len(crumbs)} puffs {len(puffs)} audio events {len(audio)}")
