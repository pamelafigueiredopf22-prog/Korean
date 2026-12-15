"""Plan short-07 (slate P05): eight pastel chalk sticks stand in a ring under a satin-steel stamp.
They snap one by one clockwise, the stamp drives the stubs into powder (slow-motion payoff), lifts, and the camera
rises over a pressed eight-colour rosette. The slate tray then slides one station left, a fresh ring arrives and the
stamp settles back onto it: the last frame is the first frame (exact loop).

Everything is planned in STORY time s (physics), then remapped to REAL time t (slow motion is a timeline remap).
Writes events.json, read by short.html (picture) and sound.py (audio), so every sound sits on its frame.
World: y up, slate at y=0, ring centred at the origin, the camera looks from +z (front)."""
import json, math, os
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
rng = np.random.default_rng(11)
U = rng.uniform
FPS, G = 60, 9.0
RING, SR_, SH = .36, .06, .85          # ring radius, stick radius, stick height
RST = .44                               # stamp radius
PER = 2.0                               # tray station spacing (the slide); a whole number of slate tiles
BOT = .012                              # stamp bottom at full press (the powder layer)

def sm(u): u = min(1.0, max(0.0, u)); return u * u * (3 - 2 * u)
def smr(a, b, s): return sm((s - a) / (b - a))
def clamp(x, a=0.0, b=1.0): return max(a, min(b, x))

# ---------------- story timeline (seconds of story) ----------------
SNAP = [.90, 1.62, 2.30, 3.05, 3.72, 4.42, 5.12, 5.80]
for i in range(1, 8): SNAP[i] += U(-.05, .05)
CRACK_LEAD = 1.6
S_CONTACT = -.90                        # stamp touches the fresh ring (wraps to the end of the loop)
S_DESC0 = SNAP[-1] + .25                # after the last snap the stamp creeps down onto the stubs
S_PAY = 10.90                           # payoff: final drive into powder
S_HALT = S_PAY - .145                   # stamp pauses just above the slate: the breath (~0.35 s real)
B_HALT = .135
S_PAY1 = S_PAY + .17
S_LIFT0, S_LIFT1 = 12.15, 14.0
S_RISE0, S_RISE1 = 12.35, 14.05
S_DESCAM0 = 14.95                       # the camera starts its slow crane back down (>2.8 s, eased)
S_SLIDE0, S_SLIDE1 = 14.90, 16.75       # the tray slides as the camera starts down: both rings share the frame mid-slide
S_LOWER0 = 15.45                        # the stamp starts its slow return (peak < 2 units/s, long ease-out)
S_END = 18.85                           # story length (adjusted below so the real length is whole frames)
S_LOWER1 = S_END + S_CONTACT            # stamp contact on the fresh ring
S_WRAP = S_SLIDE0                       # from here on the 'next ring' is shown, at tau = s - S_END

# ---------------- slow motion: rate(s) ----------------
def bump(s): return smr(S_PAY - .26, S_PAY - .08, s) * (1 - smr(S_PAY + .42, S_PAY + .62, s))
def rate(s): return 1 - .65 * bump(s)
def real_of_story_table(S):
    ss = np.linspace(0, S, int(S * 2000) + 1); r = 1 / np.array([rate(x) for x in ss])
    tt = np.concatenate([[0], np.cumsum((r[1:] + r[:-1]) / 2 * np.diff(ss))]); return ss, tt
ss, tt = real_of_story_table(S_END)
T = tt[-1]; NF = int(math.ceil(T * FPS)); S_END += NF / FPS - T          # the tail runs at rate 1: pad the story
S_LOWER1 = S_END + S_CONTACT
ss, tt = real_of_story_table(S_END); T = NF / FPS
def real_of(s): return float(np.interp(s, ss, tt))
sf = np.interp(np.arange(NF) / FPS, tt, ss)                                # story time of every real frame

# ---------------- the stamp: bottom height b(s), s in [S_WRAP - S_END, S_WRAP) ----------------
LIFT_Y = 3.4                            # just out of the overhead frame
TOPMAX = None   # set after the sticks are planned
DESC = None     # (s grid, b) table of the descent: a steady hydraulic glide down to the stubs, then a slower crush
BITES = []      # (story start, move length, gap): the steel bites, then holds while the load builds (stick-slip)
_s = S_DESC0 + .55
while _s < S_HALT - .12:
    L = U(.30, .46); gap = U(.10, .25); BITES.append((_s, L - gap, gap)); _s += L
def pulse(s):
    for b0, m, gap in BITES:
        if b0 <= s < b0 + m + gap:
            ph = s - b0
            return .03 + .97 * math.sin(math.pi * min(1.0, ph / m)) ** 1.3 if ph < m else .03
    return 1.0
def plan_descent():
    global DESC
    def run(vc):
        ds = 1 / 4000; s, b, out = S_DESC0, SH - .0035, []
        while s < S_HALT + .5:
            vp = vc * pulse(s)
            v = vp + (.46 - vp) * sm((b - TOPMAX) / .05)            # free glide, then stepped bites once the steel touches
            v *= sm((s - S_DESC0) / .35) * max(.12, min(1.0, (b - B_HALT) / .045))
            b = max(B_HALT, b - v * ds); out.append((s, b)); s += ds
        return out
    lo, hi = .02, 1.2
    for _ in range(40):
        vc = (lo + hi) / 2; o = run(vc); reach = next((s for s, b in o if b <= B_HALT + 1e-6), 99)
        if reach > S_HALT - .04: lo = vc
        else: hi = vc
    o = run(hi); DESC = (np.array([x[0] for x in o]), np.array([x[1] for x in o]))
    return hi
# the stamp's slow return onto the fresh ring: speed ~ ease-in, then a long linear ease-out into contact
_u = np.linspace(0, 1, 2001); _v = np.array([sm(x / .3) * (1 - x) for x in _u]); _E = np.concatenate([[0], np.cumsum((_v[1:] + _v[:-1]) / 2)]); _E /= _E[-1]
def ret_ease(u): return float(np.interp(u, _u, _E))
def stamp_b(s):
    if s >= S_WRAP: s -= S_END
    if s < S_CONTACT:                           # lowering onto the fresh ring (end of the loop)
        if s <= S_LOWER0 - S_END: return LIFT_Y
        u = clamp((s - (S_LOWER0 - S_END)) / (S_CONTACT - (S_LOWER0 - S_END))); return LIFT_Y + (SH - LIFT_Y) * ret_ease(u)
    if s < S_DESC0: return SH - .0035 * smr(S_CONTACT, S_DESC0, s)       # a hair of load creep while the sticks hold
    if s < S_HALT: return float(np.interp(s, *DESC))
    if s < S_PAY: return B_HALT
    if s < S_LIFT0:
        u = clamp((s - S_PAY) / (S_PAY1 - S_PAY)); e = 1 - (1 - u) ** 2.6
        return B_HALT + (BOT - B_HALT) * e
    e = smr(S_LIFT0, S_LIFT1, s) ** 1.25                                     # slow unstick, then away
    return BOT + (LIFT_Y - BOT) * min(1.0, e)

def b_hist(s):  # the lowest the stamp has been in this cycle (the powder keeps its pressed shape after the lift)
    if s >= S_WRAP or s < S_DESC0: return stamp_b(s) if s < S_WRAP else BOT
    return stamp_b(min(s, S_LIFT0))

def tray(s): return -PER * sm(smr(S_SLIDE0, S_SLIDE1, s)) if s >= S_SLIDE0 else 0.0   # soft start and stop, quick middle: the half-empty mid-slide frame passes fast

# ---------------- sticks, cut planes, pieces ----------------
COLS = ['#F28C7A', '#F6B48A', '#F6D776', '#A8D5A2', '#8FD3C3', '#8EC9E8', '#B9A6E0', '#E8A6C4']   # a pastel wheel, clockwise
sticks = []
for i in range(8):
    th = math.radians(112.5 + 45 * i)                  # increasing angle = clockwise seen from above, starting front-left
    cx, cz = RING * math.cos(th), RING * math.sin(th)
    out = np.array([math.cos(th), math.sin(th)])
    def plane(yc, alpha, az):
        """y = yc - tan(alpha) * (d . (x, z)) in stick-local coordinates; d = horizontal downhill direction (unit)."""
        d = np.array([math.cos(az), math.sin(az)]); k = math.tan(alpha)
        return dict(yc=round(yc, 4), a=round(-k * d[0], 4), c=round(-k * d[1], 4), d=[round(d[0], 4), round(d[1], 4)], al=round(alpha, 4))
    yc = U(.40, .48) + .13 * abs(math.cos(th))           # side sticks break higher: shorter pieces, a compact frame
    az = th + U(-.3, .3)                              # the upper piece slides out roughly radially
    p1 = plane(yc, math.radians(U(30, 40)), az)
    planes = [p1]
    if i % 2 == 1 or i == 0:                            # 2- or 3-piece snaps (stick 0, the hook, gets three)
        y2 = yc + (SH - yc) * U(.45, .58); p2 = plane(y2, math.radians(U(24, 34)), th + U(-.9, .9))
        if i != 7: planes.append(p2)                    # stick 8 (front-right) splits in two: no room for a third piece clear of shot C's lens side
    stub_top = yc + math.tan(p1['al']) * SR_
    sticks.append(dict(i=i, th=round(th, 4), x=round(cx, 4), z=round(cz, 4), col=COLS[i], planes=planes,
                       snap=round(SNAP[i], 4), crack=round(SNAP[i] - CRACK_LEAD, 4), ca=round(math.radians(79) + U(-.45, .45), 3), stub_top=round(stub_top, 4)))

# when does the stamp reach each stub, and when is it flat?
TOPMAX = max(st['stub_top'] for st in sticks); VC = plan_descent()
def first_below(y):
    s = S_DESC0
    while s < S_HALT and stamp_b(s) > y: s += .001
    return s
for st in sticks:
    st['crush0'] = round(first_below(st['stub_top'] - .002), 4)

pieces, crumbs, bursts, sfx = [], [], [], []
def ev(t_story, kind, x=0.0, y=0.0, z=0.0, **kw):
    sfx.append(dict(t=round(real_of(t_story), 4), s=round(t_story, 4), k=kind, x=round(x, 3), y=round(y, 3), z=round(z, 3), **kw))

def low_point(hh, r, th): return hh * abs(math.cos(th)) + r * abs(math.sin(th))

CAM_AZ = 12.0                                   # azimuth of the close shot C (deg from +z): its front sector stays clear
def az_rel(x, z): return (math.degrees(math.atan2(x, z)) - CAM_AZ + 180) % 360 - 180
def yaw(v, phi): return np.array([v[0] * math.cos(phi) + v[1] * math.sin(phi), -v[0] * math.sin(phi) + v[1] * math.cos(phi)])
def seg_pts(c, ax, hh, n=9): return [c + ax * hh * (2 * j / (n - 1) - 1) for j in range(n)]
def seg_dist(p0, p1, q0, q1):   # closest points of two 2D segments (sampled; plenty for a rest-pose check)
    best = (9, None, None)
    for a in np.linspace(0, 1, 13):
        pa = p0 + (p1 - p0) * a
        for bq in np.linspace(0, 1, 13):
            qb = q0 + (q1 - q0) * bq; dd = float(np.linalg.norm(pa - qb))
            if dd < best[0]: best = (dd, pa, qb)
    return best
def rest_ok(c, ax, hh, rmin, strict=False):
    for p in seg_pts(c, ax, hh):
        r = float(np.hypot(*p))
        if r < rmin: return False
        if (strict or r < RST + .25 + SR_) and abs(az_rel(*p)) < 44: return False   # strict: nothing at all in front of shot C
    for cv in FRAME_CAMS + C_CAMS:              # the rest pose stays inside the frame (clear of the right-hand Shorts UI), in A and in C
        for p in (seg_pts(c, ax, hh, 3)[0], seg_pts(c, ax, hh, 3)[-1]):
            for side in (-1, 1):
                q = np.array(p) + side * SR_ * np.array([ax[1], -ax[0]])
                if not (.07 < proj(cv, [q[0], SR_, q[1]])[1] < .85): return False
    return True
# ---------------- camera (per real frame): A low 8 deg, B high 62 deg; the end flows back into A ----------------
def cam_A(s):  # s may be negative (end of the loop); the camera tilts down with the stamp, keeping the contact high in frame
    b = (min(SH, max(B_HALT, stamp_b(s))) if s <= S_PAY else B_HALT) if s >= S_CONTACT else SH
    d = 8.1 - .5 * smr(S_CONTACT, S_PAY + .5, s)
    return dict(d=d, el=8.0 + 2.0 * smr(S_DESC0, S_PAY, s), az=11.0 - 3.0 * smr(S_CONTACT, S_PAY + .5, s), ty=.29 + .30 * (b - B_HALT) / (SH - B_HALT), tx=.03, tz=0.0, fov=21.5)
S_CUTC = S_HALT - .9
C_FOV, C_TX = 14.2, .03            # shot C: wide enough that every piece rests inside x .07-.85
def cam_C(s):  # low macro on the stamp rim for the breath and the payoff: the contact line in the upper-middle third
    u = smr(S_CUTC, S_LIFT0, s)
    return dict(d=8.8 - .3 * u, el=12.5 + 1.0 * u, az=CAM_AZ + 1.5 - 2.0 * u, ty=.22, tx=C_TX, tz=.0, fov=C_FOV)
def cam_B(s):  # overhead on the rosette, with a slow ~5% push-in through the hold
    u = smr(S_RISE1 - .4, S_DESCAM0 + .6, s)
    return dict(d=8.7 - .45 * u, el=62.0, az=4.0 - 6.0 * u, ty=0.0, tx=-.07, tz=.05, fov=22.0)
SLIDE_PULL = .3
def mixc(a, b, u): return {k: a[k] + (b[k] - a[k]) * u for k in a}
def cam(s):
    if s < S_CUTC: return cam_A(s)
    if s < S_RISE0: return cam_C(s)
    if s < S_RISE1:
        u = smr(S_RISE0, S_RISE1, s); c = mixc(cam_C(s), cam_B(s), u)
        c['el'] = cam_C(s)['el'] + (62.0 - cam_C(s)['el']) * smr(S_RISE0 + .1, S_RISE1, s) ** 1.2
        return c
    if s < S_DESCAM0: c = cam_B(s)
    else:
        u = smr(S_DESCAM0, S_LOWER1, s)       # one long eased crane back to A while the tray slides and the stamp returns
        c = mixc(cam_B(s), cam_A(s - S_END), u) if u < 1 else cam_A(s - S_END)
    if S_SLIDE0 < s < S_SLIDE1:             # a soft pull-back through the slide: both stations share the frame mid-slide
        c = dict(c); c['d'] *= 1 + SLIDE_PULL * math.sin(math.pi * smr(S_SLIDE0, S_SLIDE1, s)) ** 2
    return c
def cam_vec(s):
    c = cam(s); el, az = math.radians(c['el']), math.radians(c['az'])
    tx, ty, tz = c['tx'], c['ty'], c['tz']
    return [tx + c['d'] * math.cos(el) * math.sin(az), ty + c['d'] * math.sin(el), tz + c['d'] * math.cos(el) * math.cos(az), tx, ty, tz, c['fov']]

# framing check for shot C: screen height (0 = top) of the stamp's front bottom edge and of the shaft
def proj(c, P):
    pos = np.array(c[:3]); tg = np.array(c[3:6]); fw = tg - pos; fw /= np.linalg.norm(fw); rt = np.cross(fw, [0, 1, 0]); rt /= np.linalg.norm(rt); up = np.cross(rt, fw)
    r = np.array(P) - pos; z = r @ fw; th = math.tan(math.radians(c[6]) / 2)
    return .5 - (r @ up) / z / th / 2, .5 + (r @ rt) / z / th / 2 * 16 / 9
FRAME_CAMS = None
C_CAMS = [cam_vec(S_CUTC + .02), cam_vec(S_HALT), cam_vec(S_LIFT0)]
FRONT_MIN = 62.0                                 # fall directions keep at least this angle to the camera axis
for st in sticks:
    ts, th = st['snap'], st['th']; FRAME_CAMS = [cam_vec(ts + .6), cam_vec(S_CUTC - .05)]; out = np.array([math.cos(th), math.sin(th)])
    bounds = [p['yc'] for p in st['planes']] + [SH]
    for k, p in enumerate(st['planes']):
        ylo, yhi = bounds[k], bounds[k + 1]
        hh = (yhi - ylo) / 2; cy = (ylo + yhi) / 2
        d = np.array(p['d']); al = p['al']
        if k == 1: a_ = th + U(.42, .6) * (1 if st['i'] % 4 == 1 else -1); d = np.array([math.cos(a_), math.sin(a_)])
        d /= np.linalg.norm(d)
        vy = -U(.05, .15)
        omega = U(3.4, 4.6) * (1.2 if k == 1 else 1)          # tip outward (rad/s)
        t1, dt = 0.0, 1 / 2000
        while True:
            t1 += dt; y = cy + vy * t1 - G * t1 * t1 / 2; a = min(omega * t1, math.radians(100))
            if y <= low_point(hh, SR_, a) or t1 > 2: break
        a1 = min(omega * t1, math.radians(100))
        flat = .16 + .06 * U()
        slide = U(.03, .06); roll = U(-1.2, 1.2); rmin = RST + SR_ + .01 + U(0, .04) + (.05 if k == 1 else 0)
        # bias the fall away from the camera: sideways or back, never toward the lens
        ang = math.degrees(math.atan2(d[0], d[1])) - CAM_AZ
        ang = (ang + 180) % 360 - 180
        sg = math.copysign(1, ang if abs(ang) > 1 else (st['x'] if abs(st['x']) > 1e-3 else -1))
        if abs(ang) < FRONT_MIN: ang = sg * FRONT_MIN
        for tries in range(46):
            r_ = math.radians(ang + CAM_AZ); d = np.array([math.sin(r_), math.cos(r_)])
            ax = yaw(d, roll * .3); base = np.array([st['x'], st['z']])
            Ltot = next((L for L in np.arange(.06, 1.0, .004) if rest_ok(base + d * L, ax, hh, rmin)), None)
            if Ltot is not None: break
            ang += sg * 8
            if tries == 22: sg = -sg; ang += sg * 8 * 23     # no room on this side: try the other way round
        hv = max(.1, (Ltot - slide) / t1)
        v = [hv * d[0], vy, hv * d[1]]
        pieces.append(dict(st=st['i'], k=k, t0=ts, p=[st['x'], round(cy, 4), st['z']], v=[round(x, 4) for x in v], d=[round(d[0], 4), round(d[1], 4)],
                           w=round(omega, 3), t1=round(t1, 4), a1=round(a1, 4), fl=round(flat, 3), hh=round(hh, 4), ylo=round(ylo, 4), yhi=round(yhi, 4),
                           slide=round(slide, 3), roll=round(roll, 3), bo=round(math.radians(U(5, 9)), 4), push=[0.0, 0.0], rmin=rmin))
    ccx, ccz = st['x'] + out[0] * SR_, st['z'] + out[1] * SR_
    ev(ts, 'snap', st['x'], st['planes'][0]['yc'], st['z'], n=len(st['planes']), i=st['i'])
    # crumbs flicked off the break
    for j in range(16):
        a = th + U(-1.2, 1.2); spd = U(.35, 1.1)
        ra = az_rel(math.cos(a), math.sin(a))
        if abs(ra) < 45: a = math.radians(90 - CAM_AZ - math.copysign(45, ra if abs(ra) > 1 else -1))
        crumbs.append(dict(t0=round(ts + U(0, .03), 4), p=[round(st['x'] + math.cos(a) * SR_ * .8, 4), round(st['planes'][0]['yc'] + U(-.02, .03), 4), round(st['z'] + math.sin(a) * SR_ * .8, 4)],
                           v=[round(math.cos(a) * spd, 3), round(U(.1, .8), 3), round(math.sin(a) * spd, 3)], s=round(U(.006, .016), 4), c=st['col'], e=round(U(.2, .35), 2)))
    bursts.append(dict(t0=round(ts, 4), p=[round(ccx, 4), round(st['planes'][0]['yc'], 4), round(ccz, 4)], d=[round(out[0], 3), round(out[1], 3)], n=90, c=st['col'], spd=.45, up=.25, spread=.7, life=2.6))

# rest poses: capsule-vs-capsule separation (pieces against earlier pieces and the stubs), then the landing ticks
BOUNCE = .16
def rest_of(pc):
    d = np.array(pc['d']); L = pc['v'][0] * pc['t1'] / d[0] if abs(d[0]) > .3 else pc['v'][2] * pc['t1'] / d[1]
    c = np.array([pc['p'][0], pc['p'][2]]) + d * (L + pc['slide']) + np.array(pc['push'])
    return c, yaw(d, pc['roll'] * .3)
order = sorted(pieces, key=lambda pc: pc['t0'] + pc['t1'] + pc['fl'])
def collides(pc, n_):
    c, ax = rest_of(pc); p0, p1 = c - ax * pc['hh'], c + ax * pc['hh']
    for q in order[:n_]:
        cq, aq = rest_of(q)
        if seg_dist(p0, p1, cq - aq * q['hh'], cq + aq * q['hh'])[0] < 2 * SR_ + .008: return True
    for st in sticks:
        sp = np.array([st['x'], st['z']])
        if seg_dist(p0, p1, sp, sp)[0] < 2 * SR_ + .006: return True
    return False
def set_dir(pc, d, L):    # re-solve the flight for a new fall direction / throw length
    pc['d'] = [round(float(d[0]), 4), round(float(d[1]), 4)]; hv = L / pc['t1']; pc['v'][0] = round(hv * d[0], 4); pc['v'][2] = round(hv * d[1], 4)
def in_front(pc):
    c, ax = rest_of(pc); return any(abs(az_rel(*p)) < 44 for p in seg_pts(c, ax, pc['hh']))
for n_, pc in enumerate(order):     # a later piece that would land on an earlier one (or in front of shot C) is thrown further or turned (in frame)
    if not collides(pc, n_) and not in_front(pc): continue
    st = sticks[pc['st']]; FRAME_CAMS = [cam_vec(pc['t0'] + .6), cam_vec(S_CUTC - .05)]
    d0 = np.array(pc['d']); L0 = pc['v'][0] * pc['t1'] / d0[0] if abs(d0[0]) > .3 else pc['v'][2] * pc['t1'] / d0[1]
    done = False
    for dang in [0] + [sg * k * 6 for k in range(1, 30) for sg in (1, -1)]:
        r_ = math.radians(dang); d = np.array([d0[0] * math.cos(r_) - d0[1] * math.sin(r_), d0[0] * math.sin(r_) + d0[1] * math.cos(r_)])
        for L in np.arange(.06, max(L0 + .9, 1.45), .008):
            set_dir(pc, d, L); c, ax = rest_of(pc)
            if rest_ok(c, ax, pc['hh'], pc['rmin'], True) and not collides(pc, n_): done = True; break
        if done: break
    if not done: set_dir(pc, d0, L0); print('could not separate piece', pc['st'], pc['k'])
for pc in pieces:
    c, ax = rest_of(pc); st = sticks[pc['st']]; d = np.array(pc['d'])
    lx, lz = pc['p'][0] + pc['v'][0] * pc['t1'], pc['p'][2] + pc['v'][2] * pc['t1']
    t_l = pc['t0'] + pc['t1']
    ev(t_l, 'land', lx, 0, lz, size=round(pc['hh'], 3), m='edge')
    ev(t_l + pc['fl'], 'land', c[0], 0, c[1], size=round(pc['hh'], 3), m='flat')
    ev(t_l + pc['fl'] + BOUNCE, 'land', c[0], 0, c[1], size=round(pc['hh'] * .45, 3), m='flat')     # the small rebound settles
    del pc['rmin']

# stubs crushed as the stamp comes down in stepped bites: each bite crushes every stub the steel is on,
# throws a little puff and two crumbs, and is one pulse of the crumble sound (gaps where the load builds)
for st in sticks: ev(st['crush0'], 'bite', st['x'], st['stub_top'], st['z'], i=st['i'])     # the steel first bites into the stub
t_bed0 = min(st['crush0'] for st in sticks)
ev(t_bed0, 'grindbed', 0, .2, 0, dur=round(real_of(S_HALT - .02) - real_of(t_bed0), 4))
for j, (b0, m, gap) in enumerate(BITES):
    bt, bb = stamp_b(b0), stamp_b(b0 + m)
    on = [st for st in sticks if st['crush0'] <= b0 + m * .5]
    if not on or bt - bb < 1e-3: continue
    lead = on[j % len(on)]
    ev(b0, 'grind', lead['x'], bt, lead['z'], dur=round(real_of(b0 + m) - real_of(b0), 4), amt=round(bt - bb, 4), n=len(on))
    for st in on:
        if U() > .6: continue
        s0 = b0 + U(.02, m * .6)
        if s0 > S_HALT - .4: continue                 # nothing may still be falling during the breath
        b = stamp_b(s0); out = np.array([math.cos(st['th']), math.sin(st['th'])])
        bursts.append(dict(t0=round(s0, 4), p=[round(st['x'] + out[0] * SR_, 4), round(max(.02, b - .01), 4), round(st['z'] + out[1] * SR_, 4)], d=[round(out[0], 3), round(out[1], 3)], n=16, c=st['col'], spd=.3, up=.05, spread=1.2, life=2.2))
    # every bite spits 2-4 crumbs out from under the rim line (seen at the stamp edge, so the crush reads at the steel)
    for q in range(int(U(2, 4.99))):
        st = on[int(U(0, len(on)))]; s0 = b0 + U(.01, m * .5)
        if s0 > S_HALT - .4: continue
        b = stamp_b(s0); a = st['th'] + U(-.3, .3); spd = U(.25, .6)
        crumbs.append(dict(t0=round(s0, 4), p=[round(math.cos(a) * (RST + .006), 4), round(max(.02, b - .006), 4), round(math.sin(a) * (RST + .006), 4)],
                           v=[round(math.cos(a) * spd, 3), round(U(.05, .35), 3), round(math.sin(a) * spd, 3)], s=round(U(.006, .013), 4), c=st['col'], e=round(U(.15, .3), 2)))

# the payoff: eight coloured jets squeezed out from under the rim, low and hugging the slate; the jets the
# close camera can see (sideways and toward the lens) carry most of the powder
camd = np.array([math.sin(math.radians(CAM_AZ)), math.cos(math.radians(CAM_AZ))])
for st in sticks:
    out = np.array([math.cos(st['th']), math.sin(st['th'])]); vis = .5 + .5 * float(out @ camd)
    px, pz = out * (RST + .014)
    bursts.append(dict(t0=round(S_PAY + .006, 4), p=[round(px, 4), .045, round(pz, 4)], d=[round(out[0], 3), round(out[1], 3)], n=int(100 + 340 * vis), c=st['col'], spd=2.6, up=.04, spread=.6, life=2.6, big=1))
    for q in range(int(6 + 10 * vis)):
        a = st['th'] + U(-.35, .35); spd = U(.6, 1.5)
        crumbs.append(dict(t0=round(S_PAY + U(.01, .08), 4), p=[round(math.cos(a) * (RST + .01), 4), .02, round(math.sin(a) * (RST + .01), 4)],
                           v=[round(math.cos(a) * spd, 3), round(U(.1, .35), 3), round(math.sin(a) * spd, 3)], s=round(U(.005, .012), 4), c=st['col'], e=round(U(.1, .25), 2)))
# the hold: powder trickles off the lifting steel face, and a few late crumbs tip off the squeezed ridge
def col_at(x, z):
    k = int(round((math.atan2(z, x) - sticks[0]['th']) / (math.pi / 4))) % 8; return sticks[k]['col']
for j in range(5):
    s0 = S_LIFT0 + .06 + .07 * j; b = stamp_b(s0)
    for q in range(3):
        a = U(0, 2 * math.pi); r = U(.15, .4)
        bursts.append(dict(t0=round(s0 + U(0, .1), 4), p=[round(r * math.cos(a), 4), round(b - .004, 4), round(r * math.sin(a), 4)], d=[round(math.cos(a), 3), round(math.sin(a), 3)], n=26, c=col_at(r * math.cos(a), r * math.sin(a)), spd=.03, up=0, spread=3, life=3.2, fall=1))
for j in range(5):
    s0 = S_RISE1 - .3 + j * U(.25, .4); st = sticks[int(U(0, 8))]; a = st['th'] + U(-.25, .25); spd = U(.12, .25)
    crumbs.append(dict(t0=round(s0, 4), p=[round(math.cos(a) * (RST + .03), 4), .035, round(math.sin(a) * (RST + .03), 4)],
                       v=[round(math.cos(a) * spd, 3), round(U(.05, .15), 3), round(math.sin(a) * spd, 3)], s=round(U(.006, .01), 4), c=st['col'], e=round(U(.1, .2), 2)))
ev(S_PAY, 'payoff', 0, .1, 0)
ev(S_PAY + .03, 'puff', 0, .03, 0)

# crumbs: analytic flight with one bounce (the same formula as in short.html)
for c in crumbs:
    c['s'] = round(c['s'] * (1 - .3 * clamp((c['s'] - .006) / .01)), 4)
    y0, vy, r = c['p'][1], c['v'][1], c['s'] * .5
    c['t1'] = round((vy + math.sqrt(vy * vy + 2 * G * max(0, y0 - r))) / G, 4)
    c['ax'] = [round(x, 3) for x in rng.normal(size=3)]; c['w'] = round(U(-14, 14), 2)
    tl = c['t0'] + c['t1']
    if not (S_PAY - .4 < tl < S_PAY): ev(tl, 'crumb', c['p'][0] + c['v'][0] * c['t1'], 0, c['p'][2] + c['v'][2] * c['t1'], size=c['s'])

# other sound events
ev(S_LOWER1 - S_END + S_END, 'contact', 0, SH, 0)                  # steel meets the fresh tops (near the end of the loop)
for st in sticks:
    ev(st['crack'] + (S_END if st['crack'] < 0 else 0), 'crack', st['x'], (st['planes'][0]['yc']), st['z'], dur=round(CRACK_LEAD, 3), i=st['i'])
ev(S_LIFT0, 'release', 0, .02, 0)
ev(S_SLIDE0, 'slide', 0, 0, 0, dur=round(real_of(S_SLIDE1) - real_of(S_SLIDE0), 4))

# micro-shake on the payoff (3 frames)
cams = []
for f in range(NF):
    s = float(sf[f]); c = cam_vec(s)
    tp = f / FPS - real_of(S_PAY + .05)
    if 0 <= tp < 3 / FPS: c[1] += .006 * (1 - tp * FPS / 3) * (1 if f % 2 else -1)
    cams.append([round(x, 5) for x in c])

evj = dict(title='Chalk ring vs steel stamp', fps=FPS, duration=round(T, 5), frames=NF, S=round(S_END, 5), G=G,
           RING=RING, SR=SR_, SH=SH, RST=RST, PER=PER, BOT=BOT, B_HALT=B_HALT, LIFT_Y=LIFT_Y,
           s_pay=S_PAY, s_pay1=S_PAY1, s_halt=S_HALT, s_wrap=S_WRAP, s_lift0=S_LIFT0, s_desc0=S_DESC0, s_slide0=S_SLIDE0, s_slide1=S_SLIDE1, s_contact=S_CONTACT, s_lower0=S_LOWER0, s_lower1=S_LOWER1,
           sf=[round(float(x), 5) for x in sf], cam=cams,
           stamp=[round(stamp_b(float(s)), 5) for s in sf], bhist=[round(b_hist(float(s)), 5) for s in sf], tray=[round(tray(float(s)), 5) for s in sf],
           sticks=sticks, pieces=pieces, crumbs=crumbs, bursts=bursts, sfx=sorted(sfx, key=lambda e: e['t']))
json.dump(evj, open(os.path.join(HERE, 'events.json'), 'w'))
print(f"story {S_END:.3f}s -> real {T:.3f}s ({NF} frames); payoff real {real_of(S_PAY):.2f}s ({real_of(S_PAY) / T * 100:.0f}%), lift {real_of(S_LIFT0):.2f}, overhead {real_of(S_RISE1):.2f}, slide {real_of(S_SLIDE0):.2f}-{real_of(S_SLIDE1):.2f}, contact {real_of(S_LOWER1):.2f}")
print('crush speed', round(VC, 3)); print('snaps real', [round(real_of(s), 2) for s in SNAP], 'crush0', [round(real_of(st['crush0']), 2) for st in sticks])
for tq in (10.0, 10.9, 11.2, 12.5):
    f = int(tq * FPS); c = cams[f]; bb = evj["stamp"][f]
    print(f"t={tq}: stamp bottom-front at y={proj(c, [0, bb, RST])[0]:.2f}, slate contact y={proj(c, [0, 0, RST + .05])[0]:.2f}, top of collar y={proj(c, [0, bb + .37, 0])[0]:.2f}, rim x {proj(c, [-RST, bb, 0])[1]:.2f}..{proj(c, [RST, bb, 0])[1]:.2f}")
bs = np.array(evj['stamp']); print('max stamp speed (units/s) after the lift:', round(float(np.max(np.abs(np.diff(bs[int(real_of(S_LIFT1) * FPS):]))) * FPS), 2))
el = np.array([math.degrees(math.asin((c[1] - c[4]) / math.dist(c[:3], c[3:6]))) for c in cams]); print('max crane speed deg/s (after the payoff):', round(float(np.max(np.abs(np.diff(el[int(real_of(S_PAY) * FPS):])))) * FPS, 1))
print('breath (real s):', round(real_of(S_PAY) - real_of(S_HALT), 3), ' bites:', len(BITES))
print(f"{len(pieces)} pieces, {len(crumbs)} crumbs, {sum(b['n'] for b in bursts)} motes, {len(sfx)} sound events")
for tq in (0.3, 5.8, 8.6, 10.2):
    f = int(tq * FPS); c = cams[f]
    fb = proj(c, [0, 0, RING + SR_]); bb_ = proj(c, [0, 0, -RING - SR_]); tp = proj(c, [0, SH, RING])
    print(f"A t={tq}: ring front base y={fb[0]:.2f}, back base y={bb_[0]:.2f}, front top y={tp[0]:.2f}")
_xs = []
for pc in pieces:
    c0, ax = rest_of(pc); f = int(min(real_of(S_CUTC) - .05, real_of(pc['t0'] + pc['t1'] + .5)) * FPS)
    for q in (c0 - ax * pc['hh'], c0 + ax * pc['hh']): _xs.append(proj(cams[f], [q[0], SR_, q[1]])[1])
print('piece rest x range in shot A:', round(min(_xs), 3), round(max(_xs), 3))
_xc = []
for pc in pieces:
    c0, ax = rest_of(pc)
    for cv in C_CAMS:
        for q in (c0 - ax * pc['hh'], c0 + ax * pc['hh']):
            for sd in (-1, 1): _xc.append(proj(cv, [q[0] + sd * SR_ * ax[1], SR_, q[1] - sd * SR_ * ax[0]])[1])
print('piece rest x range in shot C:', round(min(_xc), 3), round(max(_xc), 3))
