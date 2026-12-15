"""Plan short-06 (Slow Press, slate P06): a felt-ball mallet slowly presses four frosted glass ornaments that sit in
shallow brushed-brass cups on honed slate. Each shell crazes under the felt (a spiderweb that follows the real
fracture lines), then collapses into curved thin shards and a glitter core slumps out: gold, silver, seafoam.
The 4th ornament is the only glossy one (mirror glass, gold + seafoam core); the mallet holds on it, creaking, and it
finally gives in a 0.35x slow-motion hold: the payoff.

The world is PERIODIC: the row of cups is endless, cup 5 is cup 1 again one spatial period (4 cups) further right and
one story period later. The last frame is the first frame translated by one period with the camera tracking the
mallet: an exact hard loop (frame 1 = the mallet already pressing a crazed ornament).

Two clocks: story time s (all motion) and real time t (frames, sound); they differ only inside the slow-motion window.
Writes events.json, read by BOTH short.html and sound.py. Units: 1 unit ~ 8 cm (ornament radius .5 ~ 4 cm)."""
import json, math, os
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
rng = np.random.default_rng(606)
U = rng.uniform
FPS = 60
SP = 1.55                         # cup pitch along x
NB = 4                            # ornaments per period
PER = NB * SP                     # spatial period
RB = .5                           # ornament radius
CY = .55                          # ornament centre height (resting in the cup)
RC = .42                          # glitter core radius
RM, HM = .62, .26                 # final glitter mound radius / height
RBALL = .27                       # felt ball radius (smaller than the ornament: a tool, not a snowman)
G = 7.0                           # gravity (units/s^2): macro scale, slightly dreamy
BOWL_R, BOWL_D, FLOOR0, RIM_R, RIM_Y = .64, .11, .05, .70, .17

BAUBLES = [  # shell colour, glitter core colours, look
    dict(name='sage', shell='#A8C3A0', core=['#E2B24A', '#F3D27A', '#C98F2E'], mirror=False, ncore=1400),
    dict(name='blush', shell='#E8B7AE', core=['#D9DEE6', '#F4F6FA', '#A9B2C0'], mirror=False, ncore=1400),
    dict(name='butter', shell='#F2D98A', core=['#7FD1BC', '#B5EBDD', '#4FA894'], mirror=False, ncore=1400),
    dict(name='mirror', shell='#EADFCB', core=['#E2B24A', '#F3D27A', '#7FD1BC', '#B5EBDD'], mirror=True, ncore=2600),
]
CAPD = np.array([-.50, .75, .45]); CAPD /= np.linalg.norm(CAPD)   # brass cap: upper-front-left, toward cameras A and B
# the felt presses the ornament's shoulder, 30 deg off the pole toward camera-right (contact seen in profile) (no vertical snowman stack)
_h = np.array([.99, 0, .15]); CA = np.cos(np.radians(30)) * np.array([0, 1., 0]) + np.sin(np.radians(30)) * _h; CA /= np.linalg.norm(CA)
def _rot_y_to(a):
    y = np.array([0, 1., 0]); v = np.cross(y, a); c = float(y @ a); K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
    return np.eye(3) + K + K @ K / (1 + c)
RCA = _rot_y_to(CA)               # local (y = contact axis) -> world

# ---------------- story schedule (story seconds) ----------------
# tc contact, tb break. Ornament 1 (k=0) was touched before the video starts: frame 1 is already mid-press.
SCHED = [dict(tc=-1.0, tb=1.45), dict(tc=3.25, tb=4.45), dict(tc=6.2, tb=7.2), dict(tc=9.25, tb=11.35)]
HOVER = .42                       # ball bottom clearance above an ornament top while travelling
SLOW = (11.15, 11.62, .35, .07)   # slow motion: story window, rate, ramp width (story)
S_TARGET = 17.75                  # story period (fine-tuned below so the real duration is a whole number of frames)

def craze(sb, j):
    """crack progress 0..1 of ornament j at base-period story time sb."""
    c = SCHED[j]
    if sb <= c['tc']: return 0.0
    if sb >= c['tb']: return 1.0
    u = (sb - c['tc']) / (c['tb'] - c['tc'])
    return u ** (1.25 if j == 3 else .85)

def dimple(sb, j):
    dm = .08 if j == 3 else .034
    c = SCHED[j]
    if sb >= c['tb']: return dm
    return dm * craze(sb, j) ** 1.4

def sm(u): u = min(1, max(0, u)); return u * u * (3 - 2 * u)

# ---------------- mallet: ball centre (x, y) and felt squash, as a function of story time ----------------
TOP = CY + RB
HOVY = HOVY0 = TOP + HOVER + RBALL
LIFT_HI = 1.1
LIFT_S = [99.0, .7]                # story time the mallet comes back down to hover height (set once the clock exists)
SQ = [.14, .14, .14, .15]
FT = [.14, .14, .14, .15]
def press_y(sb, j):
    sq = SQ[j] * min(1, craze(sb, j) * 1.2) if j != 3 else SQ[j] * craze(sb, j) ** .8
    return TOP - dimple(sb, j) + RBALL * (1 - sq), sq
def _bowl(rho): return FLOOR0 + BOWL_D * (rho / BOWL_R) ** 2 if rho <= BOWL_R else (RIM_Y if rho <= RIM_R else 0.0)
def _mound(rho): return FLOOR0 + HM * max(0.0, 1 - (rho / RM) ** 2) if rho < RM else 0.0
_fib = [(math.sqrt(1 - (1 - 2 * (i + .5) / 600) ** 2) * math.cos(i * 2.39996), 1 - 2 * (i + .5) / 600, math.sqrt(1 - (1 - 2 * (i + .5) / 600) ** 2) * math.sin(i * 2.39996)) for i in range(600)]
def core_axial(u):
    """support distance of the slumping glitter core along the contact axis CA, measured from the ornament centre:
    max over the core surface of (p - centre) . CA. Same slump as moundPos in short.html (RC at u = 0, then it follows the
    slump into the mound), so the felt ball (centre on the CA axis) can follow the core down but never sink into it."""
    best = -9.0
    for d in _fib:
        v = min(1, max(0, (u - .02 - .09 * (1 - d[1]) * .5) / .6)); e = sm(v) * (1 + .06 * math.sin(math.pi * v))
        phi = math.acos(max(-1, min(1, d[1]))); az = math.atan2(d[2], d[0]); rho = RM * min(1, phi / math.pi * 1.06)
        lump = .012 * (math.sin(az * 7 + phi * 5) * .5 + math.sin(az * 13 - phi * 9) * .5)
        ey = max(_mound(rho), _bowl(rho)) + .005 + lump * (1 - rho / RM)
        p = (d[0] * RC + (math.cos(az) * rho - d[0] * RC) * e, d[1] * RC + (ey - CY - d[1] * RC) * e, d[2] * RC + (math.sin(az) * rho - d[2] * RC) * e)
        best = max(best, p[0] * CA[0] + p[1] * CA[1] + p[2] * CA[2])
    return best
FT_T, HOLD_T, RISE_T = .40, .46, .99    # post-break: follow-through (story s), hold until, back at hover by
_PB = {}
def post_break(j, u):
    """axial ball height and squash after the break of ornament j, u story-seconds after it. The felt follows the
    collapsing shell down (ft over FT_T, slow enough that the ball moves < .01 per frame even at full speed), is clamped
    against the real core along CA, and is monotone: it never moves up again until the lift starts at HOLD_T."""
    if j not in _PB:
        y0, q0 = press_y(SCHED[j]['tb'] - 1e-6, j); ft = FT[j]; us = np.arange(0, RISE_T + .002, .002); ys, qs = [], []
        ymin = y0
        for uu in us:
            e = sm(min(uu, FT_T) / FT_T); q = q0 * (1 - .6 * e)
            if uu > HOLD_T: q *= 1 - sm((uu - HOLD_T) / (RISE_T - HOLD_T))
            y = max(y0 - ft * e, CY + core_axial(uu) + RBALL * (1 - q) + .005)
            ymin = min(ymin, y); ys.append(ymin); qs.append(q)
        _PB[j] = (us, np.array(ys), np.array(qs))
    us, ys, qs = _PB[j]
    return float(np.interp(u, us, ys)), float(np.interp(u, us, qs))
def mallet_full(s, S):
    """(x, y of the ball centre, felt squash). Stop n = 4 is ornament 1 of the next period."""
    stops = [dict(x=j * SP, tc=SCHED[j]['tc'], tb=SCHED[j]['tb'], j=j, off=0.0) for j in range(NB)]
    stops.append(dict(x=NB * SP, tc=SCHED[0]['tc'] + S, tb=SCHED[0]['tb'] + S, j=0, off=S))
    down0 = lambda c: c['tc'] - (.6 if c['j'] == 3 else .32)
    if s < stops[0]['tb']:
        y, q = press_y(s, 0); return 0.0, y, q
    for n in range(NB):
        c, nx = stops[n], stops[n + 1]
        if not (c['tb'] <= s < nx['tb']): continue
        tr0, tr1 = c['tb'] + .85, down0(nx) - .05
        x = c['x'] + (nx['x'] - c['x']) * sm((s - tr0) / (tr1 - tr0))
        HOVY = HOVY0 + (LIFT_HI * (1 - sm((s - LIFT_S[0]) / LIFT_S[1])) if c['j'] == 3 else 0.0)   # clear of the crane shot, back down for the wide
        u = s - c['tb']
        if u < RISE_T:
            yb, q = post_break(c['j'], u)
            if u <= HOLD_T: return x, yb, q
            yl = post_break(c['j'], HOLD_T)[0]; e = sm((u - HOLD_T) / (RISE_T - HOLD_T))
            return x, yl + (HOVY - yl) * e, q
        if s < down0(nx): return x, HOVY, 0.0
        if s < nx['tc']:
            v = (s - down0(nx)) / (nx['tc'] - down0(nx)); e = 1 - (1 - v) ** 2.2
            return x, HOVY + (TOP + RBALL - HOVY) * e, 0.0
        y, q = press_y(s - nx['off'], nx['j']); return x, y, q
    raise RuntimeError(f'mallet undefined at s={s}')
def mallet_world(s, S):
    """ball centre in world space: the 'y' of mallet_full is the axial distance CY + D along the contact axis CA."""
    x, ya, q = mallet_full(s, S); D = ya - CY
    return x + CA[0] * D, CY + CA[1] * D, CA[2] * D, q

# ---------------- clocks ----------------
def rate(s):
    a, b, r, w = SLOW
    if s < a - w or s > b + w: return 1.0
    if s < a: return 1 - (1 - r) * sm((s - (a - w)) / w)
    if s > b: return r + (1 - r) * sm((s - b) / w)
    return r
def build_clock(S):
    ss = np.linspace(0, S, int(S * 2000) + 1)
    dt = 1 / np.array([rate(x) for x in ss])
    tt = np.concatenate([[0], np.cumsum((dt[1:] + dt[:-1]) / 2 * np.diff(ss))])
    return ss, tt
S = S_TARGET
for _ in range(4):
    ss, tt = build_clock(S); NF = int(round(tt[-1] * FPS)); S += NF / FPS - tt[-1]
ss, tt = build_clock(S); NF = int(round(tt[-1] * FPS)); DUR = NF / FPS
t_of = lambda s: float(np.interp(s, ss, tt))
s_of = lambda t: float(np.interp(t, tt, ss))
sf = [s_of(f / FPS) for f in range(NF)]

# ---------------- camera (per real frame) ----------------
def toC(p): return look(p[:3], p[3], p[4], p[5], p[6])
def lerpP(a, b, u, ue=None, ua=None):
    """interpolate camera params; elevation and azimuth can run on their own easing (crane: el leads, az follows)."""
    ue = u if ue is None else ue; ua = u if ua is None else ua
    w = [u, u, u, ua, ue, u, u]; return [a[i] + (b[i] - a[i]) * w[i] for i in range(7)]
def look(target, az, el, dist, fov):
    az, el = math.radians(az), math.radians(el)
    p = [target[0] + dist * math.cos(el) * math.sin(az), target[1] + dist * math.sin(el), target[2] + dist * math.cos(el) * math.cos(az)]
    return p + list(target) + [fov]
def camA(s):
    """A: side tracking 3/4, el 12, 75 mm-ish. Follows the mallet; a slow push-in while it presses."""
    x = mallet_full(s, S)[0]
    sb = s if s < S - 2.5 else s - S          # the next period's ornament 1 = ornament 1
    push = 0.0
    for j in range(NB):
        c = SCHED[j]
        if c['tc'] - .3 < sb < c['tb'] + .9: push = max(push, (sm((sb - c['tc'] + .3) / (c['tb'] - c['tc'] + .3)) if sb < c['tb'] else 1 - sm((sb - c['tb']) / .9)))
    if s >= S - 2.5:
        c = SCHED[0]; sb = s - S
        push = sm((sb - c['tc'] + .3) / (c['tb'] - c['tc'] + .3))
    dist = 9.4 * (1 - .06 * push)
    return [x + .15, .72 + .02 * push, 0, -24, 12, dist, 22]
def camB(t):
    """B: macro of the mirror ornament, low (el 7), slow push-in, tiny orbit."""
    t0, t1 = T_CUT_B, t_of(11.35)
    u = sm((t - t0) / (t1 - t0 + 1.2))
    x = 3 * SP
    a = [x + .2 - .05 * u, .9 - .04 * u, 0, -14 + 5 * u, 8 + 1.5 * u, 8.7 * (1 - .07 * u), 19]
    # after the payoff the camera rises and settles over the glittering crater (crater centred, no empty backdrop)
    v = sm((t - (t_of(11.35) + .45)) / 1.15)
    b = [x + .05, .12, 0, -9, 27, 7.6, 19]
    return lerpP(a, b, v)
WIDE = dict(tx=1.0 * SP - .4, tz=.2, dist=15.6, el=27, az=-78, fov=28)   # all four craters, receding up the frame (upper-middle)
def camC(t, tC0, tC1, tH, tA):
    """C: crane back and swing round to look down the row of craters, drift, then fly along the row and settle into
    A's pose on the next fresh ornament."""
    b = camB(tC0)
    w = WIDE; dr = sm((t - tC1) / (tH - tC1 + .6))           # a slow 4% push-in while holding the wide
    wide = [w['tx'] + .25 * dr, .3, w['tz'], w['az'] + 3 * dr, w['el'], w['dist'] * (1 - .04 * dr), w['fov']]
    if t < tC1:   # crane: rise first, then swing round and pull back (the floor never fills the frame at a grazing angle)
        r = (t - tC0) / (tC1 - tC0); u = sm(r)
        return lerpP(b, wide, u, ue=sm(r / .55), ua=sm((r - .15) / .85))
    if t < tH: return wide
    a = camA(s_of(t)); r = (t - tH) / (tA - tH); u = sm(r)   # fly along the row: swing first, come down last
    p = lerpP(wide, a, u, ue=sm((r - .35) / .65), ua=sm(r)); ut = sm(r / .65)   # the look-at reaches the mallet early
    for i in range(3): p[i] = wide[i] + (a[i] - wide[i]) * ut
    return p
def lerp_(a, b, u): return a + (b - a) * u
T_CUT_B = t_of(SCHED[3]['tc'] - .68)            # cut to the macro once the mallet has arrived above the mirror ornament
T_C0 = t_of(SCHED[3]['tb']) + 1.6               # the payoff settles ~1.6 s, then the crane back starts
T_C1 = T_C0 + 1.4
T_H = T_C1 + .85                                # hold (drifting) on the wide while two late shards tip over
T_A = DUR - 1.05                                # fully back in A (tracking) for the last second
LIFT_S[0] = s_of(T_C1 - .45)                    # the mallet sinks back into view as the wide arrives
cams, shake = [], []
t_pay = t_of(SCHED[3]['tb'])
for f in range(NF):
    t = f / FPS; s = sf[f]
    if t < T_CUT_B: c = toC(camA(s))
    elif t < T_C0: c = toC(camB(t))
    else: c = toC(camC(t, T_C0, T_C1, T_H, T_A))
    # a 3-frame micro-shake at the payoff (allowed: one, on the heaviest hit)
    k = f - int(round(t_pay * FPS))
    if 0 <= k < 3: d = [.006, -.004, .002][k]; c[0] += d; c[1] -= d * .6
    cams.append([round(v, 5) for v in c])

# ---------------- mallet track per frame ----------------
mal = []
for f in range(NF):
    x, y, z, q = mallet_world(sf[f], S); mal.append([round(x, 5), round(y, 5), round(z, 5), round(q, 5)])

# ---------------- shells: Voronoi seeds on the sphere, shard flights ----------------
def unit(v): v = np.asarray(v, float); return v / np.linalg.norm(v)
def bowl(rho):
    if rho <= BOWL_R: return FLOOR0 + BOWL_D * (rho / BOWL_R) ** 2
    if rho <= RIM_R: return RIM_Y
    return 0.0
def mound(rho): return FLOOR0 + HM * max(0.0, 1 - (rho / RM) ** 2) if rho < RM else 0.0
def floor_at(x, z, after=True):
    rho = math.hypot(x, z); return max(bowl(rho), mound(rho) if after else 0.0)

def seeds_for(j):
    """irregular Voronoi seeds (dart throwing with a spacing that grows away from the contact): small pieces under the
    felt, cells 2-3x larger toward the equator and below, no regular 'soccer-ball' tiling. Built around the contact
    axis (local y) and rotated into the world."""
    r = np.random.default_rng(100 + j); pts = [unit([r.uniform(-.05, .05), 1, r.uniform(-.05, .05)])]
    tries = 0
    while len(pts) < 47 and tries < 40000:      # saturates at ~40-43 seeds (uSeeds holds 48)
        tries += 1; v = unit(r.normal(size=3)); th = math.acos(max(-1, min(1, v[1])))
        rmin = (.17 + .58 * (th / math.pi) ** .6) * r.uniform(.85, 1.15)
        if all(float(v @ p) < math.cos(rmin) for p in pts): pts.append(v)
    return [RCA @ p for p in pts]

shells = []
audio = []
# late tips: crater 4 during the settle (camera B, looking from +z), craters 1 and 2 during the wide (camera from -x,+z)
TIPS = {3: (t_pay + 1.05, (-.16, .99)), 0: (T_C1 + .1, (-.94, .34)), 1: (T_C1 + .62, (-.94, .34))}
for j, B in enumerate(BAUBLES):
    c = SCHED[j]; tb = c['tb']; seeds = seeds_for(j); shards = []; lands = []
    capseed = int(np.argmax([np.dot(sd, CAPD) for sd in seeds]))
    for i, d in enumerate(seeds):
        d = np.array(d); p0 = np.array([0, CY, 0]) + d * RB
        hor = unit([d[0], 0, d[2]]) if math.hypot(d[0], d[2]) > 1e-3 else np.array([1., 0, 0])
        dl = float(d @ CA)                           # height above the equator of the contact axis
        size = .16 if dl > .62 else .26
        if dl > .5 and d[1] > .3:
            kind = 'top'; v = hor * U(.08, .35) + np.array([0, -U(1.3, 2.0), 0]); t0 = U(0, .03); spin = U(4, 9)
        elif d[1] > -.22:
            # side shards fold out and drop into the cup (gentle outward speed: they land inside the bowl, not on the slate)
            kind = 'mid'; v = hor * U(.05, .24) * (1.2 if j == 3 else 1) * (1.6 if U() < .08 else 1) + np.array([0, U(.08, .35), 0]); t0 = U(.02, .09) + max(0, .5 - d[1]) * .06; spin = U(3, 7)
        else:
            # the lower shell stays in the cup and opens outward like petals, hinged at their lowest edge
            kind = 'stay'; v = np.zeros(3); t0 = U(.03, .08); spin = 0.0
        if i == capseed and kind == 'top': kind = 'mid'
        ax = unit(np.cross([0, 1, 0], hor)) if kind != 'top' else unit(r_ := rng.normal(size=3))
        if kind == 'mid': ax = unit(np.cross(hor, [0, 1, 0])) * -1 + rng.normal(size=3) * .25; ax = unit(ax)
        # flight until it meets the floor (bowl, rim, slate, or the final glitter mound)
        if kind == 'stay':
            t1 = .06; land = p0.copy(); surf = 'glass'
        else:
            dt = 1 / 960; tau = 0.0; p = p0.copy()
            while True:
                tau += dt; p = p0 + v * tau + np.array([0, -G * tau * tau / 2, 0])
                fl = floor_at(p[0], p[2])
                if p[1] - .03 <= fl or tau > 3: break
            t1 = tau; land = p
            rho = math.hypot(p[0], p[2])
            surf = 'glitter' if rho < RM * .8 and kind == 'top' else ('brass' if rho <= RIM_R else 'slate')
        yaw = U(0, 2 * math.pi); flip = bool(U() < .35); lands.append((land, kind))
        shards.append(dict(d=[round(x, 5) for x in d], k=kind, v=[round(x, 4) for x in v], ax=[round(x, 4) for x in ax], w=round(spin * (1 if U() < .5 else -1) if kind == 'top' else spin, 3),
                           t0=round(t0, 4), t1=round(t1, 4), yaw=round(yaw, 4), flip=flip, cap=(i == capseed), size=size))
        tl = tb + t0 + t1
        if tl < S + SCHED[0]['tb']:
            audio.append(dict(k='land', j=j, s=tl, x=round(float(land[0]), 3), z=round(float(land[2]), 3), size=size, surf=surf, kind=kind, cap=(i == capseed)))
    # a late shard tipping over in the crater (the tail's small events): pick a landed piece on the camera side
    if j in TIPS:
        t_tip, cdir = TIPS[j]; s_tip = s_of(t_tip)
        best, bi = -9, -1
        for i, (lp_, kd) in enumerate(lands):
            rho = math.hypot(lp_[0], lp_[2])
            if kd == 'stay' or shards[i]['cap'] or not (.22 < rho < .58): continue
            sc = (lp_[0] * cdir[0] + lp_[2] * cdir[1]) / rho
            if sc > best: best, bi = sc, i
        lp_ = lands[bi][0]; rho = math.hypot(lp_[0], lp_[2]); od = [lp_[0] / rho, lp_[2] / rho]
        q = shards[bi]; q['tip'] = dict(dt=round(s_tip - tb - q['t0'], 4), dir=[round(od[0], 4), round(od[1], 4)], ang=.62)
        audio.append(dict(k='tip', j=j, s=s_tip, x=round(float(lp_[0] + od[0] * .07), 3), z=round(float(lp_[2] + od[1] * .07), 3)))
    # glitter flyers: leave the core surface just after the break and land on the mound, the bowl, or the slate
    flyers = []; nfly = 520 if j == 3 else 260
    for i in range(nfly):
        g = unit(rng.normal(size=3)); g[1] = abs(g[1]) * .8 + .1; g = unit(g)
        p0 = np.array([0, CY, 0]) + g * RC
        hor = unit([g[0], 0, g[2]]); sp = U(.12, .6) * (1.3 if j == 3 else 1) * (1.8 if U() < .1 else 1)
        v = hor * sp + np.array([0, U(.2, .9), 0]) + rng.normal(size=3) * .08
        t0 = U(.02, .3); dt = 1 / 960; tau = 0.0
        while True:
            tau += dt; p = p0 + v * tau + np.array([0, -G * tau * tau / 2, 0])
            if p[1] - .004 <= floor_at(p[0], p[2]) or tau > 3: break
        col = B['core'][int(U(0, len(B['core'])))]
        flyers.append(dict(p=[round(x, 4) for x in p0], v=[round(x, 4) for x in v], t0=round(t0, 4), t1=round(tau, 4), c=col, s=round(U(.6, 1.4), 3)))
        if U() < .25: audio.append(dict(k='speck', j=j, s=tb + t0 + tau, x=round(float(p[0]), 3), z=round(float(p[2]), 3)))
    shells.append(dict(seeds=[[round(x, 5) for x in sd] for sd in seeds], shards=shards, flyers=flyers, tb=tb, tc=c['tc'], **B))
    # felt contact, crazing ticks (density follows the crack growth), break, glitter spill
    audio.append(dict(k='contact', j=j, s=c['tc']))
    sb = c['tc'] + .04; stop = tb - (.11 if j == 3 else .03)
    while sb < stop:      # hairline crazing ticks: a Poisson stream whose rate follows the crack growth
        dc = (craze(sb + .01, j) - craze(sb - .01, j)) / .02
        rate_ = 4 + 26 * dc * (1.5 if j == 3 else 1) + (14 * craze(sb, j) ** 2 if j == 3 else 0)
        sb += rng.exponential(1 / rate_)
        if sb < stop: audio.append(dict(k='tick', j=j, s=sb, a=round(float(.35 + .65 * craze(sb, j)), 3), th=round(float(craze(sb, j)), 3)))
    if j == 3: audio.append(dict(k='creak', j=j, s=c['tc'] + .15, dur=round(tb - .11 - c['tc'] - .15, 3)))
    audio.append(dict(k='break', j=j, s=tb, mirror=B['mirror']))
    audio.append(dict(k='spill', j=j, s=tb + .04, dur=.24))
    audio.append(dict(k='lift', j=j, s=tb + .42))
# the next period's ornament 1 is touched before the loop point: its contact + ticks are the head of the loop
for e in [e for e in audio if e['j'] == 0 and e['k'] in ('contact', 'tick') and e['s'] < 0]:
    pass
ev_audio = []
for e in audio:
    for k in (-1, 0, 1):                       # periodic: events of the neighbouring periods that fall inside [0, S)
        s = e['s'] + k * S
        if 0 <= s < S:
            ee = dict(e); ee['s'] = s; ee['x'] = e.get('x', 0.0) + (e['j'] * SP + k * PER); ee['t'] = round(t_of(s), 5); ev_audio.append(ee)
ev_audio.sort(key=lambda e: e['t'])

ev = dict(title='Frosted glass ornaments under a felt mallet', fps=FPS, duration=DUR, frames=NF, S=round(S, 6), PER=PER, SP=SP, NB=NB,
          RB=RB, CY=CY, RC=RC, RM=RM, HM=HM, RBALL=RBALL, G=G, bowl=[BOWL_R, BOWL_D, FLOOR0, RIM_R, RIM_Y], capd=[round(x, 5) for x in CAPD], ca=[round(x, 6) for x in CA],
          slow=list(SLOW), t_pay=round(t_pay, 4), s_pay=SCHED[3]['tb'], cut_b=round(T_CUT_B, 4), t_c0=round(T_C0, 4),
          sf=[round(float(s), 5) for s in sf], cam=cams, mal=mal, shells=shells, audio=ev_audio)
json.dump(ev, open(os.path.join(HERE, 'events.json'), 'w'))
print(f'duration {DUR:.3f}s ({NF} frames), story period {S:.3f}, payoff at {t_pay:.2f}s ({t_pay / DUR * 100:.0f}%), cut B {T_CUT_B:.2f}, C {T_C0:.2f}-{T_C1:.2f}')
def onscreen(c, P, r):
    pos, tgt = np.array(c[:3]), np.array(c[3:6]); fw = tgt - pos; fw /= np.linalg.norm(fw); rt = np.cross(fw, [0, 1, 0]); rt /= np.linalg.norm(rt); up = np.cross(rt, fw)
    rel = np.array(P) - pos; d = rel @ fw; th = math.tan(math.radians(c[6]) / 2)
    x, y, rr = (rel @ rt) / d / (th * 9 / 16) * .5 + .5, .5 - (rel @ up) / d / th * .5, r / d / th * .5
    return x, y, rr * 16 / 9, rr
cut_frames = []
for f in range(NF):
    x, y, rx, ry = onscreen(cams[f], mal[f][:3], RBALL * 1.05)
    inside = rx < x < 1 - rx and ry < y < 1 - ry; out = x < -rx or x > 1 + rx or y < -ry or y > 1 + ry
    if not inside and not out: cut_frames.append(f)
if cut_frames:
    runs = []; a = cut_frames[0]; b = a
    for f in cut_frames[1:]:
        if f == b + 1: b = f
        else: runs.append((a, b)); a = b = f
    runs.append((a, b)); print('  ball crosses the frame edge:', ', '.join(f'{a / FPS:.2f}-{b / FPS:.2f}' for a, b in runs))
for j in range(NB): print(f'  ornament {j + 1}: contact {t_of(SCHED[j]["tc"]) if SCHED[j]["tc"] >= 0 else SCHED[j]["tc"]:.2f}  break {t_of(SCHED[j]["tb"]):.2f}')
print(f'  {len(ev_audio)} audio events, {sum(len(s["flyers"]) for s in shells)} glitter flyers')
