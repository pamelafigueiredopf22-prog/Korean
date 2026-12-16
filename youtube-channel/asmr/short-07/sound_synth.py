"""Close-mic ASMR soundtrack for short-07 (pastel chalk ring under a satin-steel stamp), from events.json.

- Every crack tick, snap, landing, crumb, crumble, the payoff and the puff are events in events.json (real time), so sound
  and picture are sample-locked. Pan = where the source is on screen (camera from events.json): ITD + ILD + head shadow
  (synth.place); textures are decorrelated per ear (place_wide).
- Dark and dry: chalk is a soft, porous material, so snaps are short noise bursts with 2-3 low inharmonic partials
  (700-1500 Hz) and a 200-350 Hz body; crumbles are granular clicks low-passed at 5 kHz; nothing tonal above ~2 kHz.
- The press groan stops ~0.35 s before the payoff (the breath); the payoff is the loudest moment.
- The video is an exact loop, so the soundtrack is circular: rendered on a padded timeline, head and tail folded back in,
  and the room tone is generated periodically (FFT), identical across the seam."""
import json, os, re, subprocess, sys
import numpy as np
from scipy.io import wavfile
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from synth import *  # noqa

HERE = os.path.dirname(os.path.abspath(__file__))
ev = json.load(open(os.path.join(HERE, 'events.json')))
FPS, DUR, NF = ev['fps'], ev['duration'], ev['frames']
NS = NF * SR // FPS
PAD = 2.0
mix = Mix(DUR + 2 * PAD)
cam = np.array(ev['cam'])
sf = np.array(ev['sf'])
def real_of(s): return float(np.interp(s, sf, np.arange(NF) / FPS))

def pan_of(x, y, z, t):
    c = cam[int(round(t * FPS)) % NF]
    pos, tgt, fov = c[0:3], c[3:6], c[6]
    fw = tgt - pos; fw /= np.linalg.norm(fw); rt = np.cross(fw, [0, 1, 0]); rt /= np.linalg.norm(rt)
    rel = np.array([x, y, z]) - pos; depth = max(.3, rel @ fw)
    hf = np.tan(np.radians(fov) / 2) * 9 / 16
    return float(np.clip((rel @ rt) / depth / hf * .8, -1, 1))

def soft(x, crest=2.4):
    w = secs(.01); r = np.sqrt(np.convolve(x * x, np.ones(w) / w, 'same')).max() + 1e-9; lim = r * crest
    return (np.tanh(x / lim) * lim).astype(np.float32)
def put(x, t, px, py, pz, gain=1.0): place(mix, x, t + PAD, pan_of(px, py, pz, t % DUR), gain)
def put_wide(make, t, px, py, pz, gain=1.0, width=.3): place_wide(mix, make, t + PAD, pan_of(px, py, pz, t % DUR), gain, width)
def vary(lo=.93, hi=1.07): return U(lo, hi)
def db(x): return 10 ** (x / 20)
def add(dst, src, at=0.0, g=1.0):
    i = secs(at); m = min(len(src), len(dst) - i)
    if m > 0: dst[i:i + m] += src[:m] * g

# ---------- building blocks ----------
def transient(ms=1.5, lo=900, hi=8000):
    n = secs(ms / 1000 * 3) + 32; t = np.arange(n) / SR
    w = np.where(t < ms / 1000, .5 - .5 * np.cos(np.pi * 2 * t / (2 * ms / 1000)), np.exp(-(t - ms / 1000) / (ms / 3000)))
    return lp(hp(noise(n) * w, lo, 2), hi, 4)

def modal(f0, parts, decay, amp):
    n = secs(decay * 6); t = t_axis(n); out = np.zeros(n, np.float32)
    for r, g in parts:
        out += g * np.sin(2 * np.pi * f0 * r * vary(.98, 1.02) * t + U(0, 6)) * np.exp(-t / (decay / (.7 + .3 * r)))
    return (out * np.minimum(1, t / .0015) * amp).astype(np.float32)
ROD = ((1, 1), (1.62, .45), (2.37, .2))     # short porous rod: three soft, inharmonic partials

def body(f=260, dur=.08, amp=.5):
    n = secs(dur); t = t_axis(n)
    x = bp(noise(n), 120, 600, 2) * np.exp(-t / (dur / 4)) * 1.1 + np.sin(2 * np.pi * f * vary() * t) * np.exp(-t / (dur / 3.5))
    return (x * amp).astype(np.float32)

def chalk_grit(dur, rate, amp, shape=lambda u: (1 - u) ** 1.5, lo=600, hi=4200):
    return lp(micro(dur, rate, lo, hi, (.0005, .0022), amp, shape), 5000)

def crack_ticks(dur):
    """hairline ticks spreading round the stick: rate rises toward the snap."""
    n = secs(dur); x = np.zeros(n + secs(.01), np.float32); k = 0.0
    while k < dur:
        u = k / dur; k += rng.exponential(1 / (3 + 38 * u ** 2.2))
        if k >= dur: break
        a = U(.02, .07) * (.4 + .8 * u)
        c = lp(click(U(.0004, .0009), 600, 4000, a), 4500)
        if U() < .3: r = lp(ring(U(1100, 2000), U(.0006, .0014), a * .4), 2500); m = min(len(r), len(c)); c[:m] += r[:m]
        add(x, c, k)
    return x[:n]

def chalk_snap(size):
    n = secs(.3); x = np.zeros(n, np.float32)
    f0 = 980 * (.3 / max(size, .15)) ** .35 * vary(.9, 1.1)
    add(x, transient(U(1.2, 2.2), 800, 7500), 0, .9)
    add(x, lp(modal(f0 * vary(.92, 1.08), ROD, U(.025, .045), .25), 2500))   # dry: partials -6 dB, short, below 2.5 kHz
    add(x, body(U(210, 320), .08, .7))
    add(x, chalk_grit(.16, 1500, .38), .002)
    add(x, lp(bp(noise(secs(.2)), 400, 2500) * np.exp(-t_axis(secs(.2)) / .04), 4000) * .25, .004)
    return lp(x, 9000 * vary(.9, 1.1))

def land(size, flat):
    a = np.clip(size * 2.2, .12, .45) * U(.75, 1.15) * (.55 if flat else 1)
    f = np.clip(820 * (.2 / max(size, .06)) ** .4, 600, 1500) * vary()
    x = lp(modal(f * vary(.92, 1.08), ROD[:2], U(.01, .018), a * .5), 2500)      # a dull knock, not a ping
    add(x, lp(click(.0009, 700, 4000, a * .7), 4500))
    b = body(U(300, 450), .04, a * .8); m = min(len(b), len(x)); x[:m] += b[:m]
    g = chalk_grit(.05, 600, a * .35); m = min(len(g), len(x)); x[:m] += g[:m]
    return lp(x, 4200 * vary(.94, 1.06))

def crumb_tick(size, hi=4000):
    a = np.clip(size * 6, .02, .08) * U(.6, 1.2)
    return lp(tiny_tick(900, 2600, a, .0025), hi)

def grind_bed(dur):
    """the continuous layer under the crush: a soft, dark low grind (160-900 Hz), no hiss."""
    n = secs(dur); t = t_axis(n)
    x = lp(bp(noise(n), 160, 900, 2), 1000) * (.8 + .2 * np.sin(2 * np.pi * .7 * t + U(0, 6)))
    return (x * np.minimum(1, t / .3) * np.minimum(1, (dur - t) / .08) * .035).astype(np.float32)

def grind_bite(dur, amt, n_on):
    """one stick-slip bite of the steel into the stubs: a burst of dry grains that decays as the stamp stops (LP 3.4 kHz),
    then silence (the gap) while the load builds again."""
    a = np.clip(amt / .04, .5, 1.4) * (.75 + .25 * min(n_on, 8) / 8)
    g = micro(dur, 900 * a, 450, 3000, (.0005, .0022), .3 * a, lambda u: min(1, u * 25) * (1 - u) ** 1.8)
    n = len(g); t = t_axis(n)
    g = g + lp(bp(noise(n), 250, 1400, 2), 1600) * np.minimum(1, t / .01) * np.exp(-t / (dur * .35)) * .22 * a
    return lp(g, 3400 * vary(.94, 1.06))

def bite():
    x = chalk_grit(.12, 2200, .4, lambda u: (1 - u) ** 2, 500, 3500)
    add(x, transient(1.6, 700, 6000), 0, .5); add(x, body(U(240, 300), .06, .45))
    return lp(x, 7000)

def payoff():
    n = secs(1.6); x = np.zeros(n, np.float32)
    add(x, transient(2.2, 700, 7500), 0, 1.3)
    add(x, lp(modal(760 * vary(), ROD, .05, .55), 6500))
    add(x, lp(modal(1180 * vary(), ROD[:2], .04, .35), 7000), .004)
    add(x, body(190, .18, 1.6)); add(x, body(330, .1, .8), .006)
    add(x, lp(chalk_grit(.3, 5200, .55, lambda u: (1 - u) ** 3, 450, 4600), 3800), .002)   # bright part gone in ~120 ms
    add(x, lp(chalk_grit(1.3, 700, .22, lambda u: (1 - u) ** 2.5, 500, 2200), 1900), .05)
    # the powder compacting: a soft, dark squeeze under the steel
    m = secs(.5); add(x, lp(noise(m), 700) * np.exp(-t_axis(m) / .12) * .5, .01)
    return lp(x, 7500)

def puff(dur=1.1):
    """soft 'fff' of the dust squeezed out: low-passed breath, quick attack, long soft tail."""
    n = secs(dur); t = t_axis(n)
    e = np.minimum(1, t / .025) * np.exp(-t / .32)
    return (lp(bp(noise(n), 250, 2200, 2), 1700) * e * .6).astype(np.float32)

def creak(dur, amp=1.0, load=None):
    """soft press groan, noise only (no sine glide, so no hum): stick-slip friction pulses (band-passed noise,
    250-500 Hz, ~13/s, 15 ms decay) over a groan bed of band-passed noise 180-340 Hz whose centre wanders slowly
    200 -> 240 Hz (two overlapping bands crossfaded), ~12 dB under the pulses. High-passed at 120 Hz (no sub-bass);
    load(t) (0..1) shapes it so it follows the action."""
    n = secs(dur); t = t_axis(n); u = t / dur
    pulses = np.zeros(n, np.float32); k = 0.0
    while k < dur:
        k += rng.exponential(1 / 13); i = int(k * SR)
        if i >= n - secs(.06): break
        m = secs(.06); fc = U(250, 500)
        pulses[i:i + m] += (bp(noise(m), fc * .75, fc * 1.3, 2) * np.exp(-t_axis(m) / .015) * U(.4, 1.0)).astype(np.float32)
    # wandering centre: low band 180-270, high band 230-340; the mix drifts low -> high with a slow random wobble
    lo_b, hi_b = bp(noise(n), 180, 270, 2), bp(noise(n), 230, 340, 2)
    w = np.clip(.25 + .5 * u + .2 * np.sin(2 * np.pi * .37 * t + U(0, 6)) * np.sin(2 * np.pi * .13 * t + U(0, 6)), 0, 1)
    bed = np.sqrt(1 - w) * lo_b + np.sqrt(w) * hi_b
    bed = bed * (.75 + .25 * np.sin(2 * np.pi * .6 * t + U(0, 6)))
    pr = np.sqrt(np.mean(pulses ** 2)) + 1e-9; br = np.sqrt(np.mean(bed ** 2)) + 1e-9
    x = lp(pulses + bed * (pr / br) * db(-12), 900) * np.minimum(1, t / .3) * np.minimum(1, (dur - t) / .12)
    if load is not None: x = x * load(t)
    return (hp(x, 120) * .4 * amp).astype(np.float32)
def put_creak(make, t, gain, width=.25):
    """creak placed with its sub-150 Hz part in the centre (mono) and only the part above 150 Hz wide."""
    x = make(); place(mix, hp(lp(x, 150), 40, 2), t + PAD, 0.0, gain * .8)
    place_wide(mix, lambda: hp(make(), 150), t + PAD, 0.0, gain, width)

def release():
    """the steel face unsticking from the pressed powder: a soft 'thup' (no sub: 200 Hz up) and a few dry ticks."""
    n = secs(.4); t = t_axis(n); x = bp(noise(n), 220, 800, 2) * np.exp(-t / .045) * .5
    add(x, body(260, .06, .3))
    for _ in range(6): add(x, crumb_tick(.008), U(.01, .25))
    return hp(x, 190)

def contact():
    """steel settling onto eight chalk tops: a soft cluster of tocks within a few ms."""
    n = secs(.15); x = np.zeros(n, np.float32)
    for k in range(8):
        m = modal(U(900, 1400), ROD[:2], .012, .12); add(m, click(.0008, 800, 4000, .08)); add(x, lp(m, 4500), U(0, .009))
    m = secs(.08); add(x, bp(noise(m), 200, 520, 2) * np.exp(-t_axis(m) / .016) * .4)   # noise-only body: no 260 Hz pitch
    return lp(x, 5500)

def slide(dur):
    """the slate tray gliding one station: dark stone-on-stone glide, speed-shaped."""
    n = secs(dur); u = t_axis(n) / dur
    uc = np.clip(u, 0, 1); v = uc * uc * (3 - 2 * uc)
    sp = (36 * v * (1 - v) * uc * (1 - uc) / 2.25) ** 1.1          # the tray's speed (plan.py: sm(sm(u))), so the glide follows the picture
    x = (lp(bp(noise(n, 'pink'), 220, 1300, 2), 1600) * .5 + chalk_grit(dur, 60, .05, lambda v: np.sin(np.pi * v)) ) * sp
    return x.astype(np.float32)

# ---------- 1. continuous: press groan under load and during the descent, stopping before the breath ----------
S = ev['S']
t_c0, t_last = real_of(ev['s_contact'] + S) - DUR, real_of(ev['sticks'][-1]['snap'])
t_d0, t_halt = real_of(ev['s_desc0']), real_of(ev['s_halt'])
snaps_t = np.array(sorted(real_of(st['snap']) for st in ev['sticks']))
def load_open(tt):   # rises into each snap, drops right after it
    tt = tt + t_c0; y = np.full(len(tt), .25, np.float32)
    for ts in snaps_t:
        pre = np.clip((tt - (ts - .6)) / .6, 0, 1) ** 2 * (tt < ts); post = np.exp(-np.clip(tt - ts, 0, None) / .07) * (tt >= ts)
        y = np.maximum(y, .25 + .75 * np.maximum(pre, post))
    return y
put_creak(lambda: creak(t_last - t_c0 + .2, .7, load_open), t_c0, .28)
put_creak(lambda: creak(t_halt - t_d0 - .05, 1.0), t_d0, .24)

# ---------- 2. discrete events ----------
pay_t = real_of(ev['s_pay'])
for e in ev['sfx']:
    t, k = e['t'], e['k']; px, py, pz = e['x'], e['y'], e['z']
    if t_halt < t < pay_t and k not in ('payoff',): continue           # the breath: near-silence (room tone keeps running)
    if k == 'crack': put(crack_ticks(e['dur']), t, px, py, pz, .9 * db(U(-1.5, 1.5)))
    elif k == 'snap': put(soft(chalk_snap(.3)), t, px, py, pz, .55 * db(U(-1.5, 1)))
    elif k == 'land': put(soft(land(e['size'], e['m'] == 'flat'), 2.6), t, px, 0, pz, .7)
    elif k == 'crumb':
        late = pay_t <= t < pay_t + .9                     # the payoff's crumb rain stays under the bright decay (< 3 kHz)
        put(crumb_tick(e['size'], 2000 if late else 4000), t, px, 0, pz, .3 if late else .7)
    elif k == 'grindbed': put_wide(lambda: grind_bed(e['dur']), t, 0, .2, 0, 1.0, .3)
    elif k == 'grind': put(grind_bite(e['dur'], e['amt'], e['n']), t, px, py, pz, .6 * db(U(-2, 1.5)))
    elif k == 'bite': put(soft(bite()), t, px, py, pz, .35)
    elif k == 'payoff':
        put(soft(payoff(), 1.6), t, 0, .05, 0, .8 * db(-6))     # leaves the master limiter headroom: the tail decays instead of being pumped up
    elif k == 'puff': put_wide(lambda: puff(), t, 0, .03, 0, .5, .75)
    elif k == 'release': put(release(), t, 0, .02, 0, .4)
    elif k == 'contact': put(soft(contact()), t, 0, .85, 0, .55)
    elif k == 'slide':
        x = slide(e['dur']); t0 = t
        place_moving(mix, x, t0 + PAD, lambda u: float(np.clip(.6 - 1.2 * u / e['dur'], -.7, .7)), .75)

# ---------- 2b. the settled state: powder sifting down, the stamp's slow lift, a few late crumbs ----------
def sift(dur):
    n = secs(dur); u = t_axis(n) / dur
    g = chalk_grit(dur, 140, .05, lambda v: (1 - v) ** 1.6 * min(1, v * 12), 700, 3200)
    hush = lp(bp(noise(n), 300, 2500, 2), 2000) * np.exp(-u * 3.5) * np.minimum(1, u * 20) * .03
    return (g + hush).astype(np.float32)
t_set = pay_t + .45
t_sl = real_of(ev['s_slide0'])
def sift_long(dur):
    """the settled hold: sparse, quiet sifting that decays to ~0.25 by mid-hold, so the rosette hold is calm."""
    n = secs(dur); u = t_axis(n) / dur
    dec = lambda v: .22 + .78 * np.exp(-v * 3.2)         # ~0.3 of the start level by mid-hold
    g = chalk_grit(dur, 45, .05, dec, 600, 2800)
    hush = lp(bp(noise(n), 250, 2000, 2), 1600) * dec(u) * .03
    return ((g + hush) * db(-3) * np.minimum(1, u * dur / .3) * np.minimum(1, (1 - u) * dur / .6)).astype(np.float32)
put_wide(lambda: sift(1.6), t_set, 0, .02, 0, .8, .6)
put_wide(lambda: sift_long(t_sl + .5 - (t_set + .4)), t_set + .4, 0, .02, 0, 1.0, .6)
t_l0, t_l1 = real_of(ev['s_lift0']), real_of(ev['s_lift0'] + 1.3)
put_creak(lambda: creak(t_l1 - t_l0, .55), t_l0 + .05, .5 * db(-9))     # lift: a faint unsticking groan, centred
# the stamp's slow return onto the fresh ring: a soft groan that eases off into the contact
t_r0 = real_of(ev['s_lower0']) if 's_lower0' in ev else None
if t_r0 is not None:
    t_ct = next(e['t'] for e in ev['sfx'] if e['k'] == 'contact')
    put_creak(lambda: creak(t_ct - t_r0, .5, lambda tt: np.clip(1 - tt / (t_ct - t_r0), 0, 1) ** .7 * .8 + .2), t_r0, .35)

# ---------- 3. tiny dry room + close-mic warmth, fold into an exact loop ----------
mix.reverb(mix=.05, tau=.022, length=.2)
warmth(mix, .3)
P = secs(PAD)
def fold(x):
    y = x[P:P + NS].copy(); tail = x[P + NS:]; head = x[:P]
    y[:len(tail)] += tail[:NS]; y[NS - len(head):] += head
    return y
L, Rr = fold(mix.L), fold(mix.R)

# ---------- 4. studio-air room tone, periodic, set relative to the final loudness ----------
def circ(x, fn, k=SR // 2):
    z = fn(np.concatenate([x[-k:], x, x[:k]])); return z[k:-k]
def circ_band(n, lo, hi):
    X = np.fft.rfft(rng.standard_normal(n)); f = np.fft.rfftfreq(n, 1 / SR)
    y = np.fft.irfft(X * ((f >= lo) & (f <= hi)), n); return (y / (np.std(y) + 1e-9)).astype(np.float32)
def brown_circ(n, cut):
    X = np.fft.rfft(rng.standard_normal(n)); f = np.fft.rfftfreq(n, 1 / SR)
    m = np.where(f > 20, 1 / np.maximum(f, 20), 0) / (1 + (f / cut) ** 4) * (f / 160) ** 2 / (1 + (f / 160) ** 2)   # no rumble under 160 Hz
    y = np.fft.irfft(X * m, n); return (y / np.std(y)).astype(np.float32)
os.makedirs(os.path.join(HERE, 'build'), exist_ok=True)
tmp = os.path.join(HERE, 'build', 'pre.wav')
def norm(L, R):
    x = np.stack([L, R]); x = np.stack([circ(c, lambda z: lp(hp(z, 25, 2), 15000, 2)) for c in x])
    return x / (np.max(np.abs(x)) + 1e-9) * .9
x = norm(L, Rr); wavfile.write(tmp, SR, (x.T * 32767).astype(np.int16))
r = subprocess.run(['ffmpeg', '-nostats', '-i', tmp, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
lufs = float(re.findall(r'I:\s+(-?[\d.]+) LUFS', r)[-1]); gain_to_master = db(-15 - lufs)
air = lambda: circ_band(NS, 2500, 3600) * db(-70)
bedL = brown_circ(NS, 900) * db(-58) + air(); bedR = brown_circ(NS, 900) * db(-58) + air()
peak = np.max(np.abs(np.stack([L, Rr]))) / .9
L = L + bedL * peak / gain_to_master; Rr = Rr + bedR * peak / gain_to_master
x = norm(L, Rr)
x = np.tanh(x * 1.02) / np.tanh(1.02)                     # barely there: master.sh does the limiting
wavfile.write(os.path.join(HERE, 'build', 'raw.wav'), SR, (x.T * 32767).astype(np.int16))
os.remove(tmp)
print(f'wrote build/raw.wav ({NS / SR:.3f}s, pre-master {lufs:.1f} LUFS)')
