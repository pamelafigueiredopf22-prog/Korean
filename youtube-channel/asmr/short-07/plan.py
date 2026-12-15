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
PER = 3.2                               # tray station spacing (the slide)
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
S_HALT = 10.55                          # stamp pauses just above the slate: the breath
B_HALT = .135
S_PAY = 10.90                           # payoff: final drive into powder
S_PAY1 = S_PAY + .17
S_LIFT0, S_LIFT1 = 12.15, 13.45
S_RISE0, S_RISE1 = 12.35, 14.05
S_SLIDE0, S_SLIDE1 = 16.05, 17.35
S_DESCAM0 = 16.45
S_LOWER0 = 16.95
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
LIFT_Y = 5.6
TOPMAX = None   # set after the sticks are planned
DESC = None     # (s grid, b) table of the descent: a steady hydraulic glide down to the stubs, then a slower crush
def plan_descent():
    global DESC
    def run(vc):
        ds = 1 / 4000; s, b, out = S_DESC0, SH - .0035, []
        while s < S_HALT + .5:
            v = vc + (.46 - vc) * sm((b - TOPMAX) / .05)            # free glide, then the crush speed once it bites
            v *= sm((s - S_DESC0) / .35) * max(.12, min(1.0, (b - B_HALT) / .045))
            b = max(B_HALT, b - v * ds); out.append((s, b)); s += ds
        return out
    lo, hi = .02, .4
    for _ in range(40):
        vc = (lo + hi) / 2; o = run(vc); reach = next((s for s, b in o if b <= B_HALT + 1e-6), 99)
        if reach > S_HALT - .04: lo = vc
        else: hi = vc
    o = run(hi); DESC = (np.array([x[0] for x in o]), np.array([x[1] for x in o]))
    return hi
def stamp_b(s):
    if s >= S_WRAP: s -= S_END
    if s < S_CONTACT:                           # lowering onto the fresh ring (end of the loop)
        if s <= S_LOWER0 - S_END: return LIFT_Y
        u = smr(S_LOWER0 - S_END, S_CONTACT, s); return LIFT_Y + (SH - LIFT_Y) * (1 - (1 - u) ** 2.2)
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

def tray(s): return -PER * smr(S_SLIDE0, S_SLIDE1, s) ** 1.0 if s >= S_SLIDE0 else 0.0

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
        y2 = yc + (SH - yc) * U(.45, .58); planes.append(plane(y2, math.radians(U(24, 34)), th + U(-.9, .9)))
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

for st in sticks:
    ts, th = st['snap'], st['th']; out = np.array([math.cos(th), math.sin(th)])
    bounds = [p['yc'] for p in st['planes']] + [SH]
    for k, p in enumerate(st['planes']):
        ylo, yhi = bounds[k], bounds[k + 1]
        hh = (yhi - ylo) / 2; cy = (ylo + yhi) / 2
        d = np.array(p['d']); al = p['al']
        if k == 1: a_ = th + U(.42, .6) * (1 if st['i'] % 4 == 1 else -1); d = np.array([math.cos(a_), math.sin(a_)])
        d /= np.linalg.norm(d)
        vy = -U(.05, .15)
        omega = U(3.4, 4.6) * (1.2 if k == 1 else 1)          # tip outward (rad/s)
        # fall until the lowest point touches the slate
        t1, dt = 0.0, 1 / 2000
        while True:
            t1 += dt; y = cy + vy * t1 - G * t1 * t1 / 2; a = min(omega * t1, math.radians(100))
            if y <= low_point(hh, SR_, a) or t1 > 2: break
        a1 = min(omega * t1, math.radians(100))
        flat = .16 + .06 * U()                                 # then it settles flat
        # lie down clear of the stamp: inner end outside its rim (the stamp comes down later)
        slide = U(.03, .06); rad = float(np.dot(d, out))
        need = (RST + .045 + hh + U(0, .05) + (.11 if k == 1 else 0)) - RING
        hv = max(.15, (need / max(.6, rad) - slide) / t1)
        v = [hv * d[0], vy, hv * d[1]]
        pieces.append(dict(st=st['i'], k=k, t0=ts, p=[st['x'], round(cy, 4), st['z']], v=[round(x, 4) for x in v], d=[round(d[0], 4), round(d[1], 4)],
                           w=round(omega, 3), t1=round(t1, 4), a1=round(a1, 4), fl=round(flat, 3), hh=round(hh, 4), ylo=round(ylo, 4), yhi=round(yhi, 4),
                           slide=round(slide, 3), roll=round(U(-1.2, 1.2), 3)))
        lx, lz = st['x'] + v[0] * t1, st['z'] + v[2] * t1
        ev(ts + t1, 'land', lx, 0, lz, size=round(hh, 3), m='edge')
        ev(ts + t1 + flat, 'land', lx + d[0] * .03, 0, lz + d[1] * .03, size=round(hh, 3), m='flat')
    ccx, ccz = st['x'] + out[0] * SR_, st['z'] + out[1] * SR_
    ev(ts, 'snap', st['x'], st['planes'][0]['yc'], st['z'], n=len(st['planes']), i=st['i'])
    # crumbs flicked off the break
    for j in range(16):
        a = th + U(-1.2, 1.2); spd = U(.35, 1.1)
        crumbs.append(dict(t0=round(ts + U(0, .03), 4), p=[round(st['x'] + math.cos(a) * SR_ * .8, 4), round(st['planes'][0]['yc'] + U(-.02, .03), 4), round(st['z'] + math.sin(a) * SR_ * .8, 4)],
                           v=[round(math.cos(a) * spd, 3), round(U(.1, .8), 3), round(math.sin(a) * spd, 3)], s=round(U(.006, .016), 4), c=st['col'], e=round(U(.2, .35), 2)))
    bursts.append(dict(t0=round(ts, 4), p=[round(ccx, 4), round(st['planes'][0]['yc'], 4), round(ccz, 4)], d=[round(out[0], 3), round(out[1], 3)], n=90, c=st['col'], spd=.45, up=.25, spread=.7, life=2.6))

# stubs crushed as the stamp comes down: crumbs, small powder puffs, a crumble texture for the sound
for st in sticks:
    c0, c1 = st['crush0'], S_HALT - .02
    out = np.array([math.cos(st['th']), math.sin(st['th'])])
    nb = int((c1 - c0) / .12)
    for j in range(nb):
        s0 = c0 + (j + U(.1, .9)) * (c1 - c0) / nb
        if s0 > S_HALT - .45: continue                 # nothing may still be falling during the breath
        b = stamp_b(s0)
        bursts.append(dict(t0=round(s0, 4), p=[round(st['x'] + out[0] * SR_, 4), round(max(.02, b - .01), 4), round(st['z'] + out[1] * SR_, 4)], d=[round(out[0], 3), round(out[1], 3)], n=14, c=st['col'], spd=.3, up=.05, spread=1.2, life=2.2))
        for q in range(2):
            a = st['th'] + U(-1.4, 1.4); spd = U(.25, .8)
            crumbs.append(dict(t0=round(s0, 4), p=[round(st['x'] + math.cos(a) * SR_, 4), round(max(.02, b - .012), 4), round(st['z'] + math.sin(a) * SR_, 4)],
                               v=[round(math.cos(a) * spd, 3), round(U(.0, .5), 3), round(math.sin(a) * spd, 3)], s=round(U(.005, .012), 4), c=st['col'], e=round(U(.15, .3), 2)))
    ev(c0, 'crumble', st['x'], st['stub_top'], st['z'], dur=round(real_of(c1) - real_of(c0), 4), i=st['i'])
    ev(c0, 'bite', st['x'], st['stub_top'], st['z'], i=st['i'])     # the moment the steel first bites into the stub

# the payoff: eight coloured jets of powder squeezed out from under the stamp, hugging the slate
for st in sticks:
    out = np.array([math.cos(st['th']), math.sin(st['th'])])
    px, pz = out * (RST + .01)
    bursts.append(dict(t0=round(S_PAY + .03, 4), p=[round(px, 4), .02, round(pz, 4)], d=[round(out[0], 3), round(out[1], 3)], n=420, c=st['col'], spd=1.05, up=.12, spread=.55, life=3.4, big=1))
    for q in range(14):
        a = st['th'] + U(-.35, .35); spd = U(.6, 1.6)
        crumbs.append(dict(t0=round(S_PAY + U(.02, .1), 4), p=[round(math.cos(a) * (RST + .01), 4), .02, round(math.sin(a) * (RST + .01), 4)],
                           v=[round(math.cos(a) * spd, 3), round(U(.15, .6), 3), round(math.sin(a) * spd, 3)], s=round(U(.005, .013), 4), c=st['col'], e=round(U(.1, .25), 2)))
ev(S_PAY, 'payoff', 0, .1, 0)
ev(S_PAY + .03, 'puff', 0, .03, 0)

# crumbs: analytic flight with one bounce (the same formula as in short.html)
for c in crumbs:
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

# ---------------- camera (per real frame): A low 8 deg, B high 62 deg; the end flows back into A ----------------
def cam_A(s):  # s may be negative (end of the loop); the camera tilts down with the stamp, keeping the contact high in frame
    b = (min(SH, max(B_HALT, stamp_b(s))) if s <= S_PAY else B_HALT) if s >= S_CONTACT else SH
    d = 8.95 - .55 * smr(S_CONTACT, S_PAY + .5, s)
    return dict(d=d, el=8.0 + 2.0 * smr(S_DESC0, S_PAY, s), az=11.0 - 3.0 * smr(S_CONTACT, S_PAY + .5, s), ty=.16 + .36 * (b - B_HALT) / (SH - B_HALT), tx=.03, tz=0.0, fov=20.0)
def cam_B(s):
    u = smr(S_RISE1, S_SLIDE0 + .4, s)
    return dict(d=10.6 - .35 * u, el=62.0, az=4.0 - 7.0 * u, ty=0.0, tx=.06, tz=.05, fov=22.0)
def mixc(a, b, u): return {k: a[k] + (b[k] - a[k]) * u for k in a}
def cam(s):
    if s < S_RISE0: return cam_A(s)
    if s < S_RISE1:
        u = smr(S_RISE0, S_RISE1, s); c = mixc(cam_A(s), cam_B(s), u)
        c['el'] = cam_A(s)['el'] + (62.0 - cam_A(s)['el']) * smr(S_RISE0 + .1, S_RISE1, s) ** 1.2
        return c
    if s < S_DESCAM0: return cam_B(s)
    u = smr(S_DESCAM0, S_LOWER1, s)
    return mixc(cam_B(s), cam_A(s - S_END), u) if u < 1 else cam_A(s - S_END)
def cam_vec(s):
    c = cam(s); el, az = math.radians(c['el']), math.radians(c['az'])
    tx, ty, tz = c['tx'], c['ty'], c['tz']
    return [tx + c['d'] * math.cos(el) * math.sin(az), ty + c['d'] * math.sin(el), tz + c['d'] * math.cos(el) * math.cos(az), tx, ty, tz, c['fov']]

# micro-shake on the payoff (3 frames)
cams = []
for f in range(NF):
    s = float(sf[f]); c = cam_vec(s)
    tp = f / FPS - real_of(S_PAY + .05)
    if 0 <= tp < 3 / FPS: c[1] += .006 * (1 - tp * FPS / 3) * (1 if f % 2 else -1)
    cams.append([round(x, 5) for x in c])

evj = dict(title='Chalk ring vs steel stamp', fps=FPS, duration=round(T, 5), frames=NF, S=round(S_END, 5), G=G,
           RING=RING, SR=SR_, SH=SH, RST=RST, PER=PER, BOT=BOT, LIFT_Y=LIFT_Y,
           s_pay=S_PAY, s_pay1=S_PAY1, s_halt=S_HALT, s_wrap=S_WRAP, s_lift0=S_LIFT0, s_desc0=S_DESC0, s_slide0=S_SLIDE0, s_slide1=S_SLIDE1, s_contact=S_CONTACT,
           sf=[round(float(x), 5) for x in sf], cam=cams,
           stamp=[round(stamp_b(float(s)), 5) for s in sf], bhist=[round(b_hist(float(s)), 5) for s in sf], tray=[round(tray(float(s)), 5) for s in sf],
           sticks=sticks, pieces=pieces, crumbs=crumbs, bursts=bursts, sfx=sorted(sfx, key=lambda e: e['t']))
json.dump(evj, open(os.path.join(HERE, 'events.json'), 'w'))
print(f"story {S_END:.3f}s -> real {T:.3f}s ({NF} frames); payoff real {real_of(S_PAY):.2f}s ({real_of(S_PAY) / T * 100:.0f}%), lift {real_of(S_LIFT0):.2f}, overhead {real_of(S_RISE1):.2f}, slide {real_of(S_SLIDE0):.2f}-{real_of(S_SLIDE1):.2f}, contact {real_of(S_LOWER1):.2f}")
print('crush speed', round(VC, 3)); print('snaps real', [round(real_of(s), 2) for s in SNAP], 'crush0', [round(real_of(st['crush0']), 2) for st in sticks])
print(f"{len(pieces)} pieces, {len(crumbs)} crumbs, {sum(b['n'] for b in bursts)} motes, {len(sfx)} sound events")
