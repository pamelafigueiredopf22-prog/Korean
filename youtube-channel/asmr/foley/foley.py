"""Recorded foley helpers for the sound.py scripts (real Freesound/FSD50K recordings, CC0 / CC-BY 3.0).

Library layout: foley/<category>/<category>_NN.wav (one-shots) and <category>_tex_NN.wav (2-6 s textures),
48 kHz mono 24-bit, peak -3 dBFS. One-shots: the attack's transient peak sits exactly 5 ms (240 samples) after
file start ("onset at 5 ms"), so place_sample(mix, x, at_s) lands that transient exactly on at_s.
Per-file metrics are in index.json; credits in LICENSES.csv / ATTRIBUTION.txt (paste ATTRIBUTION.txt into the
video description whenever a CC-BY file is used).

API
    categories()                         -> list of category names
    files(category, kind='oneshot')      -> list of relative paths ('oneshot' | 'texture' | 'all')
    load(category, i=None, rng=None, kind='oneshot') -> float32 array, 48 kHz (mono (n,), stereo (n,2))
    vary(x, rng, pitch_cents=150, gain_db=2, tilt_db=2) -> randomly re-pitched / EQ-tilted copy (onset kept at 5 ms)
    place_sample(mix, x, at_s, pan=0.0, gain=1.0, itd_ms=0.35) -> adds x so its 5 ms onset hits at_s
    texture(category, dur_s, rng, xfade_s=0.12) -> loops/crossfades textures to dur_s

Cleaned library (../foley_clean, built by clean.py: denoised, pre-roll and tail ending in digital zeros, -6 dBFS
peak, onset still at 5 ms; graded A = clean / B = quiet underlayer only / C = do not use; see foley_clean/index.json)
    files_clean(category, grade='A', kind='oneshot') -> relative paths whose grade is `grade` or better
    load_clean(category, grade='A', i=None, rng=None, kind='oneshot') -> float32 array, 48 kHz mono, like load()
    clean_info(path)                     -> that file's index.json record (SNR, cutoff, grade, license, ...)
"""
import json
import os

import numpy as np
import soundfile as sf
from scipy import signal

SR = 48000
ONSET_S = 0.005
ONSET = int(round(ONSET_S * SR))  # 240 samples
ROOT = os.path.dirname(os.path.abspath(__file__))
_cache = {}
_index = None


def _idx():
    global _index
    if _index is None:
        _index = json.load(open(os.path.join(ROOT, 'index.json')))['files']
    return _index


def categories():
    return sorted({e['category'] for e in _idx()})


def files(category, kind='oneshot'):
    L = [e['file'] for e in _idx() if e['category'] == category and (kind == 'all' or e['kind'] == kind)]
    if not L and kind == 'oneshot':  # e.g. a category that only has textures
        L = [e['file'] for e in _idx() if e['category'] == category]
    if not L:
        raise KeyError(f'no foley files for category {category!r}; have {categories()}')
    return sorted(L)


def _read(rel):
    if rel not in _cache:
        x, sr = sf.read(os.path.join(ROOT, rel), dtype='float32', always_2d=False)
        if sr != SR:
            x = signal.resample_poly(x, SR, sr, axis=0).astype(np.float32)
        _cache[rel] = x
    return _cache[rel].copy()


def load(category, i=None, rng=None, kind='oneshot'):
    """i: index into files(category) (wraps); None -> random pick with rng (or a fresh default_rng)."""
    L = files(category, kind)
    if i is None:
        rng = rng if rng is not None else np.random.default_rng()
        i = int(rng.integers(len(L)))
    return _read(L[i % len(L)])


def _resample_len(x, ratio):
    """Time-scale by ratio (>1 = longer = lower pitch) with polyphase resampling."""
    up = int(round(ratio * 1000))
    return signal.resample_poly(x, up, 1000, axis=0).astype(np.float32)


def vary(x, rng, pitch_cents=150, gain_db=2, tilt_db=2):
    """Random pitch shift (+-pitch_cents, by resampling: duration changes accordingly), gain (+-gain_db) and a
    mild random spectral tilt (+-tilt_db at 10 kHz vs 300 Hz, 1st-order shelf). The 5 ms onset is re-anchored."""
    cents = rng.uniform(-pitch_cents, pitch_cents)
    ratio = 2 ** (-cents / 1200)
    y = _resample_len(x, ratio)
    # re-anchor the transient at exactly ONSET samples
    pk = int(round(ONSET * ratio))  # where the 5 ms transient moved to (exact, no peak picking)
    if pk > ONSET:
        y = y[pk - ONSET:]
    elif pk < ONSET:
        pad = np.zeros((ONSET - pk,) + y.shape[1:], np.float32)
        y = np.concatenate([pad, y])
    # tilt: blend of low-shelf / high-shelf via a 1st-order split at 2 kHz
    t = rng.uniform(-tilt_db, tilt_db)
    sos = signal.butter(1, 2000, 'lowpass', fs=SR, output='sos')
    lo = signal.sosfilt(sos, y, axis=0)
    hi = y - lo
    y = lo * 10 ** (-t / 40) + hi * 10 ** (t / 40)
    y *= 10 ** (rng.uniform(-gain_db, gain_db) / 20)
    return y.astype(np.float32)


def _channels(mix):
    """Return (L, R) writable float arrays for a synth.Mix, a (n,2) array or a (2,n) array."""
    if hasattr(mix, 'L') and hasattr(mix, 'R'):
        return mix.L, mix.R
    a = np.asarray(mix)
    if a.ndim == 2 and a.shape[1] == 2:
        return a[:, 0], a[:, 1]
    if a.ndim == 2 and a.shape[0] == 2:
        return a[0], a[1]
    raise TypeError('mix must be synth.Mix or a stereo array of shape (n,2) or (2,n)')


def _shift(x, d):
    """Fractional delay d samples (>=0) by linear interpolation, keeps length."""
    if d <= 0:
        return x
    n = int(np.floor(d)); f = d - n
    y = np.zeros_like(x)
    if n < len(x):
        y[n:] = x[:len(x) - n]
    if f:
        y2 = np.zeros_like(x)
        if n + 1 < len(x):
            y2[n + 1:] = x[:len(x) - n - 1]
        y = (1 - f) * y + f * y2
    return y


def place_sample(mix, x, at_s, pan=0.0, gain=1.0, itd_ms=0.35):
    """Add x into mix so its 5 ms onset lands exactly on sample round(at_s*48000).
    Constant-power pan (-1 left .. +1 right); the far ear also gets up to itd_ms of interaural delay (scaled by |pan|)
    and a slight high-cut (head shadow) for a binaural feel. Stereo x (n,2) keeps its own image (pan ignored for ITD).
    Samples before the mix start or past its end are dropped. Returns the start sample used."""
    L, R = _channels(mix)
    n = len(L)
    start = int(round(at_s * SR)) - ONSET
    x = np.asarray(x, np.float32) * gain
    p = float(np.clip(pan, -1, 1))
    ang = (p + 1) * np.pi / 4
    if x.ndim == 2:
        xl, xr = x[:, 0] * np.cos(ang) * np.sqrt(2), x[:, 1] * np.sin(ang) * np.sqrt(2)
    else:
        xl, xr = x * np.cos(ang), x * np.sin(ang)
        d = abs(p) * itd_ms * 1e-3 * SR
        if d > 0:
            pad = int(np.ceil(d)) + 1
            far = np.concatenate([xr if p < 0 else xl, np.zeros(pad, np.float32)])
            far = _shift(far, d)
            sos = signal.butter(1, 9000 - 5000 * abs(p), 'lowpass', fs=SR, output='sos')
            far = signal.sosfilt(sos, far).astype(np.float32)
            near = np.concatenate([xl if p < 0 else xr, np.zeros(pad, np.float32)])
            xl, xr = (near, far) if p < 0 else (far, near)
    for ch, y in ((L, xl), (R, xr)):
        a, b = max(start, 0), min(start + len(y), n)
        if b > a:
            ch[a:b] += y[a - start:b - start]
    return start


def texture(category, dur_s, rng=None, xfade_s=0.12):
    """A continuous texture of exactly dur_s seconds, built by chaining random segments of the category's
    texture files (falling back to one-shots if it has none) with equal-power crossfades."""
    rng = rng if rng is not None else np.random.default_rng()
    try:
        L = files(category, 'texture')
    except KeyError:
        L = []
    L = [f for f in L if '_tex_' in f] or files(category, 'oneshot')
    N = int(round(dur_s * SR)); xf = int(xfade_s * SR)
    out = np.zeros(N + xf, np.float32); pos = 0
    fin = np.sin(np.linspace(0, np.pi / 2, xf)).astype(np.float32); fout = fin[::-1]
    while pos < N:
        x = _read(L[int(rng.integers(len(L)))])
        if x.ndim == 2:
            x = x.mean(1)
        if len(x) > 3 * xf + SR // 2:  # random sub-segment, skip the file's own fades
            s = int(rng.integers(xf, len(x) - SR // 2 - xf))
            x = x[s:s + int(rng.uniform(0.8, 2.5) * SR)]
        x = x.copy()
        x *= 10 ** (rng.uniform(-1.5, 1.5) / 20)
        m = min(xf, len(x) // 2)
        x[:m] *= fin[-m:] if pos else 1.0
        x[-m:] *= fout[:m]
        end = min(pos + len(x), len(out))
        out[pos:end] += x[:end - pos]
        pos += max(len(x) - m, 1)
    out = out[:N]
    f = min(int(0.01 * SR), N // 2)
    out[:f] *= np.linspace(0, 1, f); out[N - f:] *= np.linspace(1, 0, f)
    pk = np.abs(out).max()
    return (out / pk * 10 ** (-3 / 20)).astype(np.float32) if pk > 0 else out


# ----------------------------------------------------------------------------------------------- cleaned library
CLEAN_ROOT = os.path.join(os.path.dirname(ROOT), 'foley_clean')
_GRADES = {'A': ('A',), 'B': ('A', 'B'), 'C': ('A', 'B', 'C')}
_cindex = None


def _cidx():
    global _cindex
    if _cindex is None:
        _cindex = json.load(open(os.path.join(CLEAN_ROOT, 'index.json')))['files']
    return _cindex


def clean_info(path):
    for e in _cidx():
        if e['path'] == path:
            return dict(e)
    raise KeyError(path)


def files_clean(category, grade='A', kind='oneshot'):
    """Paths (relative to foley_clean/) of `category` graded `grade` or better ('A' -> A only, 'B' -> A+B,
    'C' -> all). kind: 'oneshot' | 'texture' | 'all' (a category with no one-shots falls back to its textures)."""
    ok = _GRADES[grade.upper()]
    pool = [e for e in _cidx() if e['category'] == category and e['grade'] in ok]
    L = [e['path'] for e in pool if kind == 'all' or e['kind'] == kind]
    if not L and kind == 'oneshot':
        L = [e['path'] for e in pool]
    if not L:
        have = {}
        for e in _cidx():
            if e['category'] == category:
                have[e['grade']] = have.get(e['grade'], 0) + 1
        raise KeyError(f'no grade-{grade} clean foley for {category!r} (kind={kind}); grades there: {have or "none"}')
    return sorted(L)


def load_clean(category, grade='A', i=None, rng=None, kind='oneshot'):
    """Like load(), from the cleaned library: i indexes files_clean(category, grade, kind) (wraps); None -> random
    pick with rng. Mono float32, 48 kHz, peak -6 dBFS, one-shot transient at 5 ms, so vary()/place_sample() work
    unchanged. Grade B files are for quiet underlayers only."""
    L = files_clean(category, grade, kind)
    if i is None:
        rng = rng if rng is not None else np.random.default_rng()
        i = int(rng.integers(len(L)))
    rel = L[i % len(L)]
    key = 'clean:' + rel
    if key not in _cache:
        x, sr = sf.read(os.path.join(CLEAN_ROOT, rel), dtype='float32', always_2d=False)
        if sr != SR:
            x = signal.resample_poly(x, SR, sr, axis=0).astype(np.float32)
        _cache[key] = x
    return _cache[key].copy()
