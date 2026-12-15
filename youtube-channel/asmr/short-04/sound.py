"""Close-mic ASMR soundtrack for short-04 (sugar-glass panes under a knurled steel roller), from events.json.

- Every contact, hairline tick, break, snap, roller drop and landing shard is an event in events.json (real time),
  so sound and picture are sample-locked. Pan = where the source is on screen (camera from events.json),
  with ITD + ILD + head shadow (synth.place); textures are decorrelated per ear (place_wide).
- Dark and compact: every source is low-passed (ticks 7 kHz, crack 9.5 kHz with a fast decay), every crack has a
  150-500 Hz body (the pane against walnut), and no pitch pattern: pitch follows pane size with a +-10% random walk.
- The video is an exact loop, so the soundtrack is circular too: everything is rendered on a padded timeline and the
  head and tail are folded back in. The room tone is generated periodically (FFT), identical across the seam."""
import json, os, subprocess, sys
import numpy as np
from scipy.io import wavfile
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from synth import *  # noqa

HERE = os.path.dirname(os.path.abspath(__file__))
ev = json.load(open(os.path.join(HERE, 'events.json')))
FPS, DUR, NF, PER = ev['fps'], ev['duration'], ev['frames'], ev['PER']
NS = NF * SR // FPS                     # exact samples of the loop
PAD = 2.0
mix = Mix(DUR + 2 * PAD)
cam = np.array(ev['cam'])

# ---------- where is a world point on screen at real time t? -> pan -1..1 ----------
def pan_of(x, y, z, t):
    f = int(round(t * FPS)); k = f // NF; c = cam[f - k * NF].copy(); c[0] += k * PER; c[3] += k * PER
    pos, tgt, fov = c[0:3], c[3:6], c[6]
    fw = tgt - pos; fw /= np.linalg.norm(fw); rt = np.cross(fw, [0, 1, 0]); rt /= np.linalg.norm(rt)
    rel = np.array([x, y, z]) - pos; depth = max(.3, rel @ fw)
    hf = np.tan(np.radians(fov) / 2) * 9 / 16
    return float(np.clip((rel @ rt) / depth / hf * .8, -1, 1))

def soft(x, crest=2.2):
    """tame a sound's first-millisecond spike (keeps its body): peak -> about crest x its short-term RMS."""
    w = secs(.01); r = np.sqrt(np.convolve(x * x, np.ones(w) / w, 'same')).max() + 1e-9; lim = r * crest
    return (np.tanh(x / lim) * lim).astype(np.float32)

def put(x, t, px, py, pz, gain=1.0):
    place(mix, x, t + PAD, pan_of(px, py, pz, t), gain)

def put_wide(make, t, px, py, pz, gain=1.0, width=.3):
    place_wide(mix, make, t + PAD, pan_of(px, py, pz, t), gain, width)

def vary(lo=.92, hi=1.08): return U(lo, hi)
def db(x): return 10 ** (x / 20)

# ---------- building blocks ----------
def transient(ms=1.5, lo=1500, hi=9500):
    n = secs(ms / 1000 * 3) + 32; t = np.arange(n) / SR
    w = np.where(t < ms / 1000, .5 - .5 * np.cos(np.pi * 2 * t / (2 * ms / 1000)), np.exp(-(t - ms / 1000) / (ms / 3000)))
    return lp(hp(noise(n) * w, lo, 2), hi, 4)

def modal(f0, parts, decay, amp):
    """inharmonic plate partials (ratios of a free plate), soft 2 ms attack, decay in seconds."""
    n = secs(decay * 6); t = t_axis(n); out = np.zeros(n, np.float32)
    for r, g in parts:
        f = f0 * r * vary(.98, 1.02)
        out += g * np.sin(2 * np.pi * f * t + U(0, 6)) * np.exp(-t / (decay / (.7 + .3 * r)))
    return (out * np.minimum(1, t / .0015) * amp).astype(np.float32)

PLATE = ((1, 1), (1.47, .55), (2.09, .4), (2.71, .22), (3.6, .12))

def body(f=260, dur=.09, amp=.5):
    """the pane thudding against walnut: low-mid noise + a damped low sine."""
    n = secs(dur); t = t_axis(n)
    x = bp(noise(n), 120, 650, 2) * np.exp(-t / (dur / 4)) * 1.2
    x += np.sin(2 * np.pi * f * vary() * t) * np.exp(-t / (dur / 3.5))
    return (x * amp).astype(np.float32)

def glass_crackle(dur, rate, amp, lo=1400, hi=5200):
    return lp(micro(dur, rate, lo, hi, (.0004, .0018), amp, lambda u: (1 - u) ** 1.6), 7500)

def pane_break(size, kind):
    f0 = 1650 * (.75 / size) * vary(.9, 1.1)
    n = secs(.45); x = np.zeros(n, np.float32)
    def add(s, at=0.0, g=1.0):
        i = secs(at); m = min(len(s), n - i); x[i:i + m] += s[:m] * g
    add(transient(1.4), 0, .55)
    ring = {'star': .9, 'web': .8, 'diag': .75, 'crumble': .35}[kind]
    add(lp(modal(f0, PLATE, U(.045, .09), .55 * ring), 9500))
    add(lp(modal(f0 * U(1.25, 1.5), PLATE[:3], U(.03, .06), .3 * ring), 9500), .004)
    add(body(U(190, 280), .1, .75))
    add(glass_crackle(.09 if kind != 'crumble' else .22, 1400 if kind != 'crumble' else 2400, .35 if kind != 'crumble' else .42), .003)
    if kind == 'crumble': add(lp(bp(noise(secs(.25)), 500, 3000) * np.exp(-t_axis(secs(.25)) / .06), 5000) * .35, .01)
    return lp(x, 9500 * vary(.9, 1.1))

def strip_snap(size):
    x = snap((1500, 2100), .09)
    b = body(U(240, 330), .06, .45); x[:len(b)] += b[:len(x)]
    return lp(x, 8500 * vary(.9, 1.1))

def big_snap(size):
    n = secs(.3); x = np.zeros(n, np.float32)
    t0 = transient(1.8, 1200, 9000); x[:len(t0)] += t0 * .6
    m = lp(modal(1250 * (.5 / size) * vary(), PLATE, .07, .55), 9000); x[:len(m)] += m[:n]
    b = body(U(170, 220), .13, .55); x[:len(b)] += b
    return lp(x, 9500)

def knock(size):
    """roller meets a pane's leading edge: soft steel-on-sugar 'tock'."""
    x = modal(1900 * vary(.9, 1.1), PLATE[:4], .025, .25)
    c = click(.0015, 900, 6000, .35); x[:len(c)] += c[:len(x)]
    b = body(U(300, 420), .05, .3); m = min(len(b), len(x)); x[:m] += b[:m]
    return lp(x, 6500)

def hair_tick():
    r = ring(U(1500, 3500), U(.0012, .003), U(.04, .1)); c = click(.0006, 1400, 5000, U(.02, .05)); m = min(len(r), len(c)); r[:m] += c[:m]
    return lp(r, 4500)

def landing(size, big):
    a = np.clip(size * 4, .05, .4) * U(.6, 1.2) * (1.15 if big else 1)
    f = np.clip(2400 * (.06 / max(size, .02)) ** .5, 900, 2600) * vary()
    x = modal(f, ((1, 1), (1.53, .5), (2.3, .25)), U(.012, .035), a)
    c = click(.0008, 1200, 7000, a * .6); x[:len(c)] += c[:len(x)]
    if size > .05:
        b = body(U(380, 600), .03, a * .7); m = min(len(b), len(x)); x[:m] += b[:m]
    return lp(x, 4000 * vary(.94, 1.06))

def landing_dark(size, big):
    a = np.clip(size * 4, .05, .4) * U(.6, 1.2) * (1.15 if big else 1)
    f = np.clip(1500 * (.06 / max(size, .02)) ** .5, 700, 1300) * vary()      # top partial (x1.53) stays under 2 kHz
    x = modal(f, ((1, 1), (1.53, .4)), U(.008, .016), a)
    c = click(.0008, 900, 4000, a * .5); x[:len(c)] += c[:len(x)]
    return lp(x, 2500)

def thud(drop):
    """the roller settling as the pane gives way: a short, dry 140-180 Hz knock (high-passed: no sub-bass boom)."""
    n = secs(.12); t = t_axis(n); f = U(140, 180)
    s = np.sin(2 * np.pi * (f - 25 * t / .12) * t) * np.exp(-t / .025)
    s += bp(noise(n), 150, 500) * np.exp(-t / .02) * 1.2
    return hp(s * np.clip(drop / .03, .2, 1.4) * .5, 115, 4).astype(np.float32)

def creak(dur):
    """very soft low strain under the stalled roller: stick-slip pulses (band-passed noise bursts at a slow, wandering
    glide rate) over a band-limited glide (5 sines, 1/n), all low-passed at 500 Hz: no sawtooth buzz, no aliasing."""
    n = secs(dur); t = t_axis(n); u = t / dur
    f = 58 + 14 * u + 3 * np.sin(2 * np.pi * .7 * t); ph = 2 * np.pi * np.cumsum(f) / SR
    glide = sum(np.sin(k * ph) / k for k in range(1, 6)).astype(np.float32) * .45
    pulses = np.zeros(n, np.float32); k = 0.0
    while k < dur:
        k += rng.exponential(1 / (9 + 7 * k / dur))
        i = int(k * SR)
        if i >= n - secs(.03): break
        m = secs(.025); pulses[i:i + m] += (bp(noise(m), 90, 420, 2) * np.exp(-t_axis(m) / .006) * U(.5, 1.0)).astype(np.float32)
    x = lp(glide * .5 + pulses, 500) * (.25 + .75 * u ** 1.5) * np.minimum(1, (dur - t) / .08)
    grit = micro(dur, 30, 900, 3200, (.0008, .002), .12, lambda v: .15 + .85 * v ** 2)
    return (x * .22 * db(-3) + grit * db(-3)).astype(np.float32)

def burst():
    n = secs(1.4); x = np.zeros(n, np.float32)
    def add(s, at=0.0, g=1.0):
        i = secs(at); m = min(len(s), n - i); x[i:i + m] += s[:m] * g
    add(transient(1.6, 1300, 10000), 0, 1.6)
    add(lp(modal(1180 * vary(), PLATE, .11, .7), 9500))
    add(lp(modal(1730 * vary(), PLATE, .07, .45), 9500), .003)
    add(lp(modal(2600 * vary(), PLATE[:3], .05, .3), 9000), .006)
    add(body(175, .2, 1.5)); add(body(310, .12, .7), .004)
    add(lp(micro(.5, 2200, 1200, 5600, (.0004, .002), .5, lambda u: (1 - u) ** 2.2), 8000), .002)
    add(lp(bp(noise(secs(.6)), 300, 2400) * np.exp(-t_axis(secs(.6)) / .12), 5000) * .45, .005)
    return x

# ---------- 1. roller: low rolling body (centred), knurl-on-sugar texture and crushing grit (panned) ----------
n_all = mix.n
tf = np.arange(NS) / SR
v = np.abs(np.interp(tf * FPS, np.arange(NF), ev['drive']['v'])).astype(np.float32)
on = np.interp(tf * FPS, np.arange(NF), ev['drive']['on']).astype(np.float32)
cr = np.interp(tf * FPS, np.arange(NF), ev['drive']['crush']).astype(np.float32)
vs = np.clip(v / .56, 0, 1.3)
def circ_band(n, lo, hi, color=0.0, roll=None):
    """periodic band-limited noise (exactly loopable). roll: soft 4th-order low-pass corner (Hz) instead of a hard top edge."""
    X = np.fft.rfft(rng.standard_normal(n)); f = np.fft.rfftfreq(n, 1 / SR)
    if roll:
        m = np.where(f > 0, (np.maximum(f, 1) / 1000) ** (-color), 0) / np.sqrt(1 + (f / roll) ** 8) / np.sqrt(1 + (lo / np.maximum(f, 1)) ** 8)
        y = np.fft.irfft(X * m, n); return (y / (np.std(y) + 1e-9)).astype(np.float32)
    m = ((f >= lo) & (f <= hi)).astype(float) * np.where(f > 0, (np.maximum(f, 1) / 1000) ** (-color), 0)
    edge = lambda e: np.exp(-.5 * ((f - e) / (e * .15)) ** 2)
    m = np.maximum(m, (edge(lo) + edge(hi)) * (np.maximum(f, 1) / 1000) ** (-color) * .5)
    y = np.fft.irfft(X * m, n); return (y / (np.std(y) + 1e-9)).astype(np.float32)
def smooth(x, s=.02):
    k = int(s * SR); w = np.hanning(2 * k + 1); w /= w.sum()
    from scipy.signal import fftconvolve      # same circular moving average, FFT-based (fast)
    return fftconvolve(np.concatenate([x[-k:], x, x[:k]]), w, 'same')[k:-k].astype(np.float32)
renv = smooth(np.where(vs < .08, 0, .3 + .7 * np.clip(vs, 0, 1)) * np.clip(vs / .08, 0, 1), .05)
# warm rolling body of the steel drum on walnut: 90-240 Hz with soft edges (no sub-bass), two decorrelated copies (L / R).
# It also carries the steady loudness, so the master needs less gain and the transients keep their contrast.
rum = circ_band(NS, 110, 0, .3, roll=260) * renv * .03
rum2 = circ_band(NS, 110, 0, .3, roll=260) * renv * .03
tq = np.clip(1 - ((tf > 2.0) & (tf < 8.0)) * 1.0, 0, 1)   # roller texture ~2.5 dB lower through the strip/snap passage
tenv = smooth(vs * (.35 + .65 * on) * (1 - .25 * smooth(1 - tq, .3)))
tex = circ_band(NS, 280, 0, 1.2, roll=2000) * tenv * .006      # soft roll-off above ~1.8 kHz: no hard shelf, no 'filtered static'
tex2 = circ_band(NS, 280, 0, 1.2, roll=2000) * tenv * .006
grit_env = smooth(cr * vs, .03)
# crushing grit: granular clicks whose density follows the crush rate (built per second, periodic envelope)
grit = np.zeros(NS, np.float32); k = 0.0
while k < DUR:
    e = float(grit_env[min(NS - 1, int(k * SR))]); k += rng.exponential(1 / max(1, 220 * e))
    if k >= DUR or e < .02: continue
    g = ring(U(550, 2800), U(.0006, .0022), U(.08, .4) * e); c = click(.0005, 800, 5000, U(.02, .08) * e)
    m = min(len(g), len(c)); g[:m] += c[:m]; i = int(k * SR); j = min(NS, i + len(g)); grit[i:j] += g[:j - i]
grit = lp(grit, 6000) * db(-7)
# place in 0.25 s overlapping chunks so the pan follows the roller's screen position
ch, hop = secs(.25), secs(.125); win = np.hanning(ch).astype(np.float32)
TG, T2, RM = np.concatenate([tex + grit, tex + grit]), np.concatenate([tex2, tex2]), np.concatenate([rum, rum]); RM2 = np.concatenate([rum2, rum2])
for a in range(0, NS, hop):
    t = a / SR; f = int(t * FPS) % NF; xr = ev['story']['x']; s = ev['sf'][f]
    k_ = int(np.floor(s / ev['S'])); sb = s - k_ * ev['S']; X = float(np.interp(sb * ev['story']['rate'], np.arange(len(xr)), xr)) + k_ * PER
    p = pan_of(X, .1, 0, t)
    place(mix, TG[a:a + ch] * win, t + PAD, np.clip(p * .8 - .3, -1, 1), 1.0)
    place(mix, T2[a:a + ch] * win, t + PAD, np.clip(p * .8 + .3, -1, 1), 1.0)
    place(mix, RM[a:a + ch] * win, t + PAD, -.45, 1.0)
    place(mix, RM2[a:a + ch] * win, t + PAD, .45, 1.0)

# ---------- 2. discrete events ----------
lands = sorted([e for e in ev['audio'] if e['k'] == 'land'], key=lambda e: -e['size'])
for e in lands[150:]: e['k'] = 'grit'
tb = ev['t_burst']; lastl = -1.0                        # the burst's settling: at most one landing per 15 ms (dark, compact, not tinkly)
for e in sorted([e for e in ev['audio'] if e['k'] in ('land', 'grit') and tb <= e['t'] < tb + 1.6], key=lambda e: e['t']):
    if e['t'] - lastl < .015: e['k'] = 'skip'
    else: lastl = e['t']
ticks = [e for e in ev['audio'] if e['k'] == 'tick']; last = {}
for e in ticks:                      # cap the hairline-tick rate at ~120/s (density still follows the crack growth)
    w = int(e['t'] * 10); last[w] = last.get(w, 0) + 1
    if last[w] > 12: e['k'] = 'skip'
for e in ev['audio']:
    t, k = e['t'], e['k']; px, pz = e.get('x', 0), e.get('z', 0)
    if k == 'contact': put(soft(knock(e['size'])), t, px, .03, pz, .55 * db(-2) * db(U(-2, 2)))
    elif k == 'tick': put(hair_tick(), t, px, .03, pz, .55 * db(U(-3, 2)))
    elif k == 'break': put(soft(pane_break(e['size'], e['kind'])), t, px, .03, pz, .27 * db(-4) * db(U(-1.5, 1.5)))
    elif k == 'strip': put(soft(strip_snap(e['size'])), t, px, .03, pz, .3 * db(-1.5) * db(U(-2.5, 1.5)))
    elif k == 'snap': put(soft(big_snap(e['size'])), t, px, .03, pz, .3 * db(-2.5) * db(U(-1, 1)))
    elif k == 'drop': place(mix, soft(thud(e['size']), 2.0), t + PAD, 0.0, .1)
    elif k == 'land' and tb <= t < tb + 1.6:      # burst settling: pitch <= 2 kHz, < 20 ms decay, half are noise-only ticks, -2 dB
        x = landing_dark(e['size'], e['big']) if U() < .5 else lp(tiny_tick(700, 2200, U(.02, .05), .003), 3000)
        put(soft(x, 2.6), t, px, .02, pz, .5 * db(-2))
    elif k == 'land': put(soft(landing(e['size'], e['big']), 2.6), t, px, .02, pz, .5)
    elif k == 'grit': put(lp(tiny_tick(900, 3000, U(.012, .03), .0025), 4000), t, px, .01, pz, .5 * db(-3))
    elif k == 'crumb': put(lp(tiny_tick(1500, 3800, U(.01, .03), .002), 5000), t, px, .01, pz, .6)
    elif k == 'creak': put_wide(lambda: creak(e['dur']), t, px, .05, 0, .2, .3)
    elif k == 'burst':
        put(soft(burst(), 1.2), t, px, .05, pz, 1.6)
        place(mix, thud(.05), t + PAD + .004, 0.0, .35)

# ---------- 3. tiny dry room + close-mic warmth, then fold the padded timeline into an exact loop ----------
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
os.makedirs(os.path.join(HERE, 'build'), exist_ok=True)
tmp = os.path.join(HERE, 'build', 'pre.wav')
def norm(L, R):
    x = np.stack([L, R]); x = np.stack([circ(c, lambda z: lp(hp(z, 25, 2), 15000, 2)) for c in x])
    return x / (np.max(np.abs(x)) + 1e-9) * .9
x = norm(L, Rr); wavfile.write(tmp, SR, (x.T * 32767).astype(np.int16))
r = subprocess.run(['ffmpeg', '-nostats', '-i', tmp, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
import re
lufs = float(re.findall(r'I:\s+(-?[\d.]+) LUFS', r)[-1]); gain_to_master = db(-15 - lufs)   # what master.sh will roughly add
def brown_circ(n, cut):
    X = np.fft.rfft(rng.standard_normal(n)); f = np.fft.rfftfreq(n, 1 / SR)
    m = np.where(f > 20, 1 / np.maximum(f, 20), 0) / (1 + (f / cut) ** 4)
    y = np.fft.irfft(X * m, n); return (y / np.std(y)).astype(np.float32)
air = lambda: circ_band(NS, 2500, 3600) * db(-70)
bedL = brown_circ(NS, 900) * db(-58) + air(); bedR = brown_circ(NS, 900) * db(-58) + air()
peak = np.max(np.abs(np.stack([L, Rr]))) / .9
L = L + bedL * peak / gain_to_master; Rr = Rr + bedR * peak / gain_to_master
x = norm(L, Rr)
x = np.tanh(x * 1.1) / np.tanh(1.1)
wavfile.write(os.path.join(HERE, 'build', 'raw.wav'), SR, (x.T * 32767).astype(np.int16))
os.remove(tmp)
print(f'wrote build/raw.wav ({NS / SR:.3f}s, pre-master {lufs:.1f} LUFS)')
