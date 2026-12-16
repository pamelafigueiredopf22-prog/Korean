"""Close-mic ASMR soundtrack for short-06 (frosted glass ornaments under a felt-ball mallet), from events.json.

- Every felt contact, hairline crazing tick, collapse, shard landing (brass cup, glitter, slate, the brass cap) and
  glitter spill is an event in events.json (real time), so picture and sound are sample-locked. Pan = where the source
  is on screen (from the per-frame camera in events.json), placed with ITD + ILD + head shadow (synth.place);
  textures are decorrelated per ear (place_wide).
- Felt-damped and dark, clearly different from the sugar-glass short: modal glass partials sit at 300-1500 Hz with a
  150-400 Hz body, everything is low-passed (ticks 6 kHz, collapses 8 kHz); only the mirror finale gets the bright
  crack (LP 9.5 kHz, decay < 120 ms) paired with a 150-500 Hz body. Pitch follows size only (no musical intervals).
- Before the payoff the crazing ticks and the creak stop ~0.34 s early: the breath. The payoff is the loudest moment.
- The video is an exact loop, so the soundtrack is circular: rendered on a padded timeline, head and tail folded back
  in, and a periodic studio-air bed (identical across the seam)."""
import json, os, re, subprocess, sys
import numpy as np
from scipy.io import wavfile
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from synth import *  # noqa

HERE = os.path.dirname(os.path.abspath(__file__))
ev = json.load(open(os.path.join(HERE, 'events.json')))
FPS, DUR, NF, PER, S = ev['fps'], ev['duration'], ev['frames'], ev['PER'], ev['S']
NS = NF * SR // FPS
PAD = 2.0
mix = Mix(DUR + 2 * PAD)
cam = np.array(ev['cam'])
sf = np.array(ev['sf'])
def real_of(s):
    k = np.floor(s / S); sb = s - k * S
    return float(np.interp(sb, np.append(sf, S), np.arange(NF + 1) / FPS) + k * DUR)

def pan_of(x, y, z, t):
    f = int(round(t * FPS)); k = f // NF; c = cam[f - k * NF].copy(); c[0] += k * PER; c[3] += k * PER
    pos, tgt, fov = c[0:3], c[3:6], c[6]
    fw = tgt - pos; fw /= np.linalg.norm(fw); rt = np.cross(fw, [0, 1, 0]); rt /= np.linalg.norm(rt)
    rel = np.array([x, y, z]) - pos; depth = max(.3, rel @ fw)
    hf = np.tan(np.radians(fov) / 2) * 9 / 16
    return float(np.clip((rel @ rt) / depth / hf * .75, -1, 1))

def soft(x, crest=2.4):
    """tame a sound's first-millisecond spike (keeps its body)."""
    w = secs(.01); r = np.sqrt(np.convolve(x * x, np.ones(w) / w, 'same')).max() + 1e-9; lim = r * crest
    return (np.tanh(x / lim) * lim).astype(np.float32)
def put(x, t, px, py, pz, gain=1.0): place(mix, x, t + PAD, pan_of(px, py, pz, t), gain)
def put_wide(make, t, px, py, pz, gain=1.0, width=.3): place_wide(mix, make, t + PAD, pan_of(px, py, pz, t), gain, width)
def vary(lo=.93, hi=1.07): return U(lo, hi)
def db(x): return 10 ** (x / 20)

# ---------- building blocks ----------
def transient(ms=1.4, lo=900, hi=8000):
    n = secs(ms / 1000 * 3) + 32; t = np.arange(n) / SR
    w = np.where(t < ms / 1000, .5 - .5 * np.cos(np.pi * 2 * t / (2 * ms / 1000)), np.exp(-(t - ms / 1000) / (ms / 3000)))
    return lp(hp(noise(n) * w, lo, 2), hi, 4)
def modal(f0, parts, decay, amp):
    n = secs(decay * 6); t = t_axis(n); out = np.zeros(n, np.float32)
    for r, g in parts:
        out += g * np.sin(2 * np.pi * f0 * r * vary(.985, 1.015) * t + U(0, 6)) * np.exp(-t / (decay / (.7 + .3 * r)))
    return (out * np.minimum(1, t / .0015) * amp).astype(np.float32)
SHELL = ((1, 1), (1.58, .6), (2.31, .38), (3.12, .2), (4.05, .1))     # thin spherical shell, inharmonic
def body(f=240, dur=.09, amp=.5):
    n = secs(dur); t = t_axis(n)
    x = bp(noise(n), 120, 600, 2) * np.exp(-t / (dur / 4)) * 1.1 + np.sin(2 * np.pi * f * vary() * t) * np.exp(-t / (dur / 3.5))
    return (x * amp).astype(np.float32)
def add(dst, src, at=0.0, g=1.0):
    i = secs(at); m = min(len(src), len(dst) - i)
    if m > 0: dst[i:i + m] += src[:m] * g

def felt_contact():
    """the felt ball settling onto the glass: a muffled 'puff-thock', no ring."""
    n = secs(.16); t = t_axis(n); x = np.zeros(n, np.float32)
    add(x, lp(noise(n), 700) * np.exp(-t / .03) * .9)
    add(x, body(U(170, 220), .08, .6))
    add(x, lp(modal(U(900, 1100), SHELL[:3], .012, .12), 3500), .002)       # the glass answering, through felt
    return lp(x, 3000)
def felt_press(dur, shape):
    """slow felt compression under load: soft low 'fff' following the press."""
    n = secs(dur); u = np.linspace(0, 1, n, dtype=np.float32)
    return (lp(bp(noise(n, 'pink'), 160, 900, 2), 1100) * np.array([shape(v) for v in u[::64]]).repeat(64)[:n] * .5).astype(np.float32)
def craze_tick(a):
    """hairline crazing: mostly a band-passed noise click (600 Hz-4 kHz, Q ~2.5); only ~1 tick in 4 carries a very short
    glassy ring (<= 2.2 kHz, decay <= 1 ms), so the stream reads as glass crazing, not electronic blips."""
    fc = np.exp(U(np.log(600), np.log(4000))); n = secs(.012); t = t_axis(n)
    x = bp(noise(n), fc / 1.25, fc * 1.25, 2) * np.exp(-t / U(.0008, .0022)) * U(.08, .16) * a
    if U() < .25:
        r = ring(U(1300, 2200), U(.0005, .001), U(.03, .06) * a); m = min(len(r), n); x[:m] += r[:m]
    return lp(x.astype(np.float32), 5500 * vary(.9, 1.1))
def collapse(size=1.0):
    """frosted ornament caving in under felt: soft transient, low shell partials, body, a short soft crunch."""
    n = secs(.5); x = np.zeros(n, np.float32)
    add(x, transient(1.3, 800, 7000), 0, .45)
    add(x, lp(modal(850 * vary(.92, 1.08) / size, SHELL[:3], U(.045, .07), .42), 8000))   # partials stay under ~2.2 kHz
    add(x, lp(modal(620 * vary(.92, 1.08) / size, SHELL[:3], U(.05, .08), .32), 6000), .003)
    add(x, body(U(190, 260), .11, .8))
    add(x, lp(micro(.16, 1800, 900, 4200, (.0004, .0018), .34, lambda u: (1 - u) ** 1.8), 6500), .004)
    add(x, lp(micro(.12, 600, 600, 2600, (.0008, .003), .25, lambda u: (1 - u) ** 1.2), 4500), .05)   # the second wave as the side shards go
    return lp(x, 8000)
def payoff():
    """the mirror ornament: the brightest crack of the short, paired with a dark 150-500 Hz body; the crumble is
    stretched (it plays in 0.35x slow motion)."""
    n = secs(1.6); x = np.zeros(n, np.float32)
    add(x, transient(1.6, 1000, 9500), 0, .8)
    for f, d, a in [(1480, .09, .55), (2350, .07, .4), (3700, .05, .26), (5400, .035, .14)]:
        add(x, lp(modal(f * vary(), SHELL[:3], d, a), 9500), U(0, .004))
    add(x, lp(modal(760 * vary(), SHELL, .11, .45), 6000), .002)
    add(x, body(180, .22, 2.4)); add(x, body(330, .12, 1.15), .004); add(x, body(450, .08, .45), .01)   # +2 dB body
    add(x, lp(micro(.9, 1400, 900, 4800, (.0005, .0024), .48, lambda u: (1 - u) ** 2.4), 7000), .006)
    add(x, lp(micro(.35, 2600, 700, 3800, (.0006, .003), .53, lambda u: (1 - u) ** 1.3), 6000), .02)   # dense shell crumble under the felt
    add(x, lp(bp(noise(secs(.3)), 150, 900, 2) * np.exp(-t_axis(secs(.3)) / .08), 1500) * .9, .003)
    add(x, lp(bp(noise(secs(.7)), 250, 2200) * np.exp(-t_axis(secs(.7)) / .14), 4500) * .4, .008)
    return x
def land(size, surf, kind, fmax=1e9):
    a = np.clip(size * 1.1, .12, .32) * U(.6, 1.15)
    if surf == 'brass':     # glass on brushed brass: short glassy tick with a faint metal answer (tonal content < 3 kHz)
        x = modal(min(fmax, U(1100, 1700) * (.22 / size) ** .4), ((1, 1), (1.53, .45), (1.9, .18)), U(.008, .016), a)
        add(x, click(.0008, 1100, 5000, a * .5)); add(x, lp(modal(U(1900, 2500), ((1, 1),), .012, a * .16), 4000), .001)
        return lp(x, 4500 * vary())
    if surf == 'glitter':   # onto the glitter mound: muffled, with a tiny granular hiss
        x = lp(modal(U(900, 1500), ((1, 1), (1.6, .4)), U(.006, .012), a * .8), 3200)
        add(x, lp(grains(.07, 900, lambda u: (1 - u) ** 2, .05), 5000) * .7)
        return x
    if surf == 'glass':     # the lower shards settling in place
        x = lp(modal(U(800, 1300), ((1, 1), (1.6, .4)), U(.006, .012), a * .55), 3000)
        add(x, click(.0007, 700, 3500, a * .2)); return x
    x = modal(U(1000, 1700), ((1, 1), (1.53, .4)), U(.008, .014), a)     # slate: darker, drier
    add(x, click(.0008, 900, 4200, a * .5)); add(x, body(U(380, 520), .025, a * .5))
    return lp(x, 4500)
def cap_tick():
    """the brass cap: a small dull metal tick, kept below 3 kHz (only the finale is bright)."""
    x = modal(U(1400, 1800), ((1, 1), (1.9, .35), (2.7, .12)), .025, .2)
    add(x, click(.001, 1200, 5000, .13)); add(x, body(U(420, 520), .03, .12))
    return lp(x, 5000)
def speck(a):
    return lp(tiny_tick(1800, 4200, U(.008, .02) * a, .0018), 6000)
def spill(dur):
    return lp(grains(dur, 1400, lambda u: min(1, u / .12) * (1 - u) ** 1.4, .09), 6500)
def lift():
    n = secs(.22); t = t_axis(n)
    return (lp(bp(noise(n, 'pink'), 150, 1400, 2), 1600) * np.sin(np.pi * np.clip(t / .22, 0, 1)) ** 2 * .18).astype(np.float32)
def creak(dur):
    """very soft strain while the mallet holds on the mirror ornament: irregular stick-slip pulses (each its own pitch
    and spacing, 150-260 Hz band-limited grit plus 300-900 Hz noise), no continuous harmonic glide; high-passed at
    140 Hz so nothing reaches the sub/low-bass. Fades out ~0.1 s before the breath."""
    n = secs(dur); t = t_axis(n); u = t / dur; x = np.zeros(n, np.float32); k = 0.0
    while k < dur:
        k += rng.exponential(1 / (6 + 9 * k / dur)) * U(.6, 1.4); i = int(k * SR)
        if i >= n - secs(.05): break
        m = secs(U(.012, .035)); tt = t_axis(m); g = U(.4, 1.0)
        f = U(150, 260); p = np.sin(2 * np.pi * f * tt * (1 + U(-.15, .15) * tt / tt[-1])) * np.exp(-tt / (m / SR / 3)) * .25
        q = bp(noise(m), U(300, 450), U(650, 900), 2) * np.exp(-tt / U(.004, .01))
        x[i:i + m] += ((p + q) * g).astype(np.float32)
    x = hp(lp(x, 1400), 140, 4) * (.25 + .75 * u ** 1.4) * np.minimum(1, (dur - t) / .1)
    return x.astype(np.float32)
def tip_sound(surf):
    """a late shard rolling over in the crater: a short glitter slide and a small glass tick as it lands on its side."""
    n = secs(.3); x = np.zeros(n, np.float32)
    add(x, lp(grains(.16, 700, lambda u: np.sin(np.pi * u) ** 1.5, .05), 3800))
    add(x, lp(lp(land(.2, surf, 'mid', fmax=1500), 3200), 3200), .17)   # 1.9 x f0 stays < 3 kHz, 24 dB/oct above 3.2 kHz: only the payoff is bright
    return x

# ---------- events ----------
cups = {}
for e in ev['audio']:
    t, k = e['t'], e['k']; px, pz = e.get('x', 0.0), e.get('z', 0.0)
    if k == 'contact':
        put(soft(felt_contact()), t, px, 1.05, 0, .55 * db(U(-1.5, 1.5)))
        # the felt compressing under load until the break
        j = e['j']; tb = real_of(e['s'] + (ev['shells'][j]['tb'] - ev['shells'][j]['tc']))
        d = max(.2, tb - t - (.33 if j == 3 else .03))
        put_wide(lambda: felt_press(d, lambda v: min(1, v / .15) * (.4 + .6 * v) * min(1, (1 - v) / .05)), t, px, 1.0, 0, .2, .25)   # +2 dB (LRA)
    elif k == 'tick':
        put(craze_tick(e['a']), t, px + U(-.12, .12), 1.0, U(-.12, .12), 1.4 * db(U(-3, 2)))
    elif k == 'creak':
        d = real_of(e['s'] + e['dur']) - t
        put(creak(d), t, px, .8, 0, .25)
    elif k == 'break':
        if e['mirror']:
            put(soft(payoff(), 1.2), t, px, .8, 0, .9)
        else:
            put(soft(collapse(), 1.8), t, px, .8, 0, .13 * db(U(-1, 1)))
    elif k == 'spill':
        put_wide(lambda: spill(e['dur']), t, px, .5, 0, .4 if e['j'] != 3 else .6, .25)
        # then the glitter keeps settling: a sparse, fading trickle of grains in the cup
        dd = 2.2 if e['j'] == 3 else 1.3
        put_wide(lambda: lp(micro(dd, 70 if e['j'] == 3 else 45, 1500, 4500, (.0006, .0018), .05, lambda u: (1 - u) ** 2), 5500), t + .3, px, .3, 0, .8, .35)
    elif k == 'lift':
        put(lift(), t, px, 1.1, 0, .5)
    elif k == 'land':
        if e['cap']: put(soft(cap_tick()), t, px, .2, pz, .5)
        put(soft(land(e['size'], e['surf'], e['kind']), 2.6), t, px, .15, pz, .55 * db(-2 if e['surf'] == 'glass' else 0))
    elif k == 'tip':
        put(soft(tip_sound('glitter' if np.hypot(px - round(px / ev['SP']) * ev['SP'], pz) < .45 else 'brass')), t, px, .25, pz, .8)
    elif k == 'speck':
        put(speck(1.0), t, px, .1, pz, .45)

# the tail (crane, wide, fly-along): a very soft, continuous glitter-settle trickle in the craters, under everything
t_tail0, t_tail1 = ev['t_c0'] - .3, DUR - .9
put_wide(lambda: lp(micro(t_tail1 - t_tail0, 26, 1300, 3800, (.0005, .0015), .05,
                          lambda u: min(1, u / .12) * min(1, (1 - u) / .2) * (.8 + .2 * np.sin(u * 9))), 4800), t_tail0, 2.0, .2, 0, .63, .6)   # +2 dB (LRA)

# ---------- tiny dry room + close-mic warmth, then fold the padded timeline into an exact loop ----------
mix.reverb(mix=.05, tau=.022, length=.2)
warmth(mix, .3)
P = secs(PAD)
def fold(x):
    y = x[P:P + NS].copy(); tail = x[P + NS:]; head = x[:P]
    y[:len(tail)] += tail[:NS]; y[NS - len(head):] += head
    return y
L, Rr = fold(mix.L), fold(mix.R)

# ---------- studio-air room tone, periodic, set relative to the final loudness ----------
def circ(x, fn, k=SR // 2):
    z = fn(np.concatenate([x[-k:], x, x[:k]])); return z[k:-k]
def circ_band(n, lo, hi):
    X = np.fft.rfft(rng.standard_normal(n)); f = np.fft.rfftfreq(n, 1 / SR)
    y = np.fft.irfft(X * ((f >= lo) & (f <= hi)), n); return (y / (np.std(y) + 1e-9)).astype(np.float32)
def brown_circ(n, cut):
    X = np.fft.rfft(rng.standard_normal(n)); f = np.fft.rfftfreq(n, 1 / SR)
    m = np.where(f > 20, 1 / np.maximum(f, 20), 0) / (1 + (f / cut) ** 4)
    y = np.fft.irfft(X * m, n); return (y / np.std(y)).astype(np.float32)
os.makedirs(os.path.join(HERE, 'build'), exist_ok=True)
tmp = os.path.join(HERE, 'build', 'pre.wav')
def norm(L, R):
    x = np.stack([L, R]); x = np.stack([circ(c, lambda z: lp(hp(z, 25, 2), 15000, 2)) for c in x])
    return x / (np.max(np.abs(x)) + 1e-9) * .9
x = norm(L, Rr); wavfile.write(tmp, SR, (x.T * 32767).astype(np.int16))
r = subprocess.run(['ffmpeg', '-nostats', '-i', tmp, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
lufs = float(re.findall(r'I:\s+(-?[\d.]+) LUFS', r)[-1]); gain_to_master = db(-15 - lufs)
bedL = brown_circ(NS, 900) * db(-58) + circ_band(NS, 2500, 3600) * db(-70)
bedR = brown_circ(NS, 900) * db(-58) + circ_band(NS, 2500, 3600) * db(-70)
peak = np.max(np.abs(np.stack([L, Rr]))) / .9
L = L + bedL * peak / gain_to_master; Rr = Rr + bedR * peak / gain_to_master
x = norm(L, Rr)
x = np.tanh(x * 1.1) / np.tanh(1.1)
wavfile.write(os.path.join(HERE, 'build', 'raw.wav'), SR, (x.T * 32767).astype(np.int16))
os.remove(tmp)
print(f'wrote build/raw.wav ({NS / SR:.3f}s, pre-master {lufs:.1f} LUFS)')
