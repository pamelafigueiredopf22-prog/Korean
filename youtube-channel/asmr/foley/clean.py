"""Build ../foley_clean/: a denoised, trimmed, quality-graded copy of the recorded foley library.

    python3 clean.py              # all clips listed in foley/index.json (+ EXTRA new one-shots), ~1.5 min
    python3 clean.py tinkle       # only some categories (foley_clean/index.json is merged, not replaced)
    python3 clean.py --no-source  # never use the FSD50K originals (clip-only fallback for everything)

Each library clip is matched back to its original FSD50K recording (downloaded once from huggingface.co
Fhrozen/FSD50k into ~/.cache/foley_fsd50k, or $FOLEY_SRC_CACHE; located by normalized cross-correlation, similarity
>= 0.85, 288 of 289 clips match). Working from the original gives a real noise profile (seconds of between-event
noise instead of the clip's own decay) and skips the old library's 2:1 downward expander. foley/ is never modified.

Per clip (foley/<cat>/<file>.wav -> foley_clean/<cat>/<file>.wav, 48 kHz mono 24-bit, same length or shorter, onset
sample-aligned with the foley/ version):
  1. DC removal, 40 Hz 2nd-order zero-phase high-pass; 50/60 Hz mains-hum notches if >=3 of 6 harmonics stand
     >12 dB over their neighbours (none found); persistent, non-decaying narrow HF whines (e.g. a 15.7 kHz line)
     notched at Q 60.
  2. Spectral gating (noisereduce, stationary mode) of the whole source recording with its noise profile from the
     quietest 10 ms frames above -95 dBFS (below that is edited digital silence, not noise). Conservative: at most
     -16.5 dB (prop_decrease 0.85), threshold = noise mean + 1.5 sd, mask smoothed over 1500 Hz x 80 ms (wide
     smoothing = no blotchy islands / musical noise / warble). Transient protection: wherever the clip is within
     ~14-26 dB of its own peak (1 ms RMS envelope, 3 ms look-ahead/hold) the untouched signal is crossfaded back in,
     so attacks are bit-identical and only the quiet parts (where noise is exposed) are gated.
  3. De-click (one-shots only): digital ticks in quiet passages (see "clicks" below) are replaced by cubic
     interpolation over +-0.5 ms.
  4. One-shots: attack transient kept at exactly 5 ms (240 samples); pre-roll before the point where the attack is
     within 35 dB of the peak set to digital zero with a 2 ms raised-cosine fade-in. Tail cut where the 5 ms
     envelope has decayed to -60 dB re peak (or to the residual noise floor + 6 dB, whichever comes first), 15-40 ms
     raised-cosine fade, then 10 ms of true digital zeros. Textures: full length, 10 ms edge fades.
  5. Peak-normalize to -6 dBFS.

Metrics (in index.json):
  snr_before_db / snr_after_db   loudest 10 ms frame RMS vs the noise floor = RMS of the quietest 10 % (min 5) of
              the 10 ms frames within +-1.5 s of the clip in the source (frames <= -95 dBFS excluded). After = the
              same frames after gating + transient protection. If the uploader gated/edited the silence around the
              event (floor < -85 dBFS next to >10 % zeroed frames) the clip's own quietest frames are used instead
              when lower (noise_ref = "clip (source gated/edited)"); one unmatched clip uses them too ("clip").
  snr_peak_*  the same with the sample peak instead of the loudest frame (about 14 dB higher).
  snr_inclip_before_db  the old in-clip measure (floor = the clip's own quietest frames, i.e. mostly its own decay).
  clicks      digital ticks in quiet passages (<-30 dB re peak): a 1-3 sample spike >=12 dB above everything within
              0.1-1 ms of it and >10x the local 2nd-difference median. Content crackles ring and are not counted.
  clip_runs   runs of >=3 flat samples at the peak (clipping).
  cutoff_hz   brick-wall low-pass edge (>=18 dB drop within ~1 kHz) of the whole source = mp3/lossy-encoder
              signature; 22050 if none (sources are 44.1 kHz). bw_hz: highest frequency within 60 dB of the maximum.
  transient   one-shots only, 0-100: mean of (pre-roll quietness, 10-90 % rise time, how far the clip decays below its
              own peak); 100 = instant attack out of silence decaying into silence.
Grades:
  A  snr_after >= 45 dB, no clicks, no clipping, cutoff >= 15 kHz (full band); one-shots of percussive categories
     (glass, crunch, knock, pop, shatter, snap, tinkle, wood tap) also need transient >= 50.
     Clicks are only graded on one-shots: in crinkle / crackle textures the impulses are the sound.
  B  snr_after >= 32 dB, <= 2 clicks, no clipping, cutoff >= 11 kHz: quiet underlayer only.
  C  everything else: do not use.
"""
import csv
import json
import os
import sys

import numpy as np
import soundfile as sf
from scipy import signal
from scipy.interpolate import CubicSpline
from scipy.ndimage import median_filter, uniform_filter1d

import noisereduce as nr

SR = 48000
ONSET = 240
TARGET_PEAK_DB = -6.0
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(os.path.dirname(HERE), 'foley_clean')

DB = lambda v: 20 * np.log10(np.maximum(v, 1e-12))  # noqa: E731


# ----------------------------------------------------------------------------------------------- metrics
def env_rms(x, win_s):
    w = max(int(win_s * SR), 1)
    return np.sqrt(np.maximum(uniform_filter1d(x.astype(np.float64) ** 2, w, mode='constant'), 0))


def sounding_range(x, thr=1e-6):
    nz = np.flatnonzero(np.abs(x) > thr)
    return (int(nz[0]), int(nz[-1]) + 1) if len(nz) else (0, len(x))


def noise_floor(x, return_frames=False, silence=1e-6):
    """RMS (linear) of the quietest 10 % of 10 ms frames (hop 5 ms) inside the sounding part, excluding the first 5 ms
    and the last 20 ms (fades) and digital silence."""
    a, b = sounding_range(x)
    n, h = 480, 240
    lo, hi = a + 240, b - 960
    starts = np.arange(lo, hi - n + 1, h) if hi - lo >= n else np.arange(a, max(b - n, a) + 1, h)
    if len(starts) == 0:
        starts = np.array([a])
    r = np.array([np.sqrt(np.mean(x[s:s + n].astype(np.float64) ** 2)) for s in starts])
    keep = r > silence
    if keep.sum() >= 1:
        r, starts = r[keep], starts[keep]
    k = max(1, int(np.ceil(0.10 * len(r))))
    o = np.argsort(r)[:k]
    fl = float(np.sqrt(np.mean(r[o] ** 2)))
    return (fl, starts[o], n) if return_frames else fl


def snr_db(x, frames=None):
    """frames=(starts, n): measure the floor at these frame positions (like-for-like before/after)."""
    if frames is None:
        return float(DB(np.abs(x).max()) - DB(noise_floor(x)))
    st, n = frames
    fl = np.sqrt(np.mean(np.concatenate([x[s:s + n] for s in st]) ** 2))
    return float(DB(np.abs(x).max()) - DB(fl))


def snr_frame_db(x, frames):
    """Stricter variant: loudest 10 ms frame RMS (not sample peak) vs the floor frames."""
    st, n = frames
    fl = np.sqrt(np.mean(np.concatenate([x[s:s + n] for s in st]) ** 2))
    return float(DB(env_rms(x, 0.01).max()) - DB(fl))


def detect_clicks(x):
    """Isolated impulsive ticks in passages at least 30 dB below the clip peak. Returns sample indices."""
    pk = np.abs(x).max()
    if pk <= 0 or len(x) < 64:
        return []
    d2 = np.zeros_like(x, dtype=np.float64)
    d2[1:-1] = np.abs(x[2:] - 2 * x[1:-1] + x[:-2])
    scale = median_filter(d2, size=241, mode='nearest') + 1e-7 * pk
    env = env_rms(x, 0.005)
    cand = (d2 > 10 * scale) & (d2 > pk * 10 ** (-55 / 20)) & (env < pk * 10 ** (-30 / 20))
    idx = np.flatnonzero(cand)
    out = []
    for i in idx:
        if out and i - out[-1] < 48:
            continue
        # a digital tick is a 1-3 sample spike: its peak towers >=12 dB over everything 0.1-1 ms around it.
        # (content crackles of glass / candy / crinkle ring for several cycles and fail this test)
        a, b = max(i - 48, 0), min(i + 49, len(x))
        core = np.abs(x[max(i - 2, 0):i + 3]).max()
        ring = np.r_[np.abs(x[a:max(i - 4, a)]), np.abs(x[min(i + 5, b):b])]
        if len(ring) and core >= 4 * ring.max():
            out.append(int(i))
    return out


def clip_runs(x):
    pk = np.abs(x).max()
    if pk <= 0:
        return 0
    hot = np.abs(x) >= 0.995 * pk
    flat = np.r_[False, np.abs(np.diff(x)) < 1e-4 * pk] & hot
    runs, c = 0, 0
    for f in flat:
        c = c + 1 if f else 0
        if c == 2:  # 3 samples
            runs += 1
    return runs


def spectrum(x):
    pk = np.abs(x).max()
    env = env_rms(x, 0.01)
    act = x[env > pk * 10 ** (-40 / 20)] if pk > 0 else x
    if len(act) < 2048:
        act = x
    nper = min(4096, 1 << int(np.log2(max(len(act), 256))))
    f, p = signal.welch(act, SR, nperseg=nper)
    L = DB(np.sqrt(p))
    L = uniform_filter1d(L, max(1, int(200 / (f[1] - f[0]))))
    return f, L


def cutoff_hz(x):
    f, L = spectrum(x)
    df = f[1] - f[0]
    best, bf = 0.0, 22050.0
    for fc in np.arange(6000, 20600, 100):
        lo = L[(f >= fc - 700) & (f < fc - 100)]
        hi = L[(f > fc + 100) & (f <= fc + 700)]
        if len(lo) and len(hi):
            drop = lo.mean() - hi.mean()
            if drop > best:
                best, bf = drop, fc
    ok = (L > L.max() - 60) & (f <= 22050)
    bw = float(f[np.flatnonzero(ok)[-1]]) if np.any(ok) else 0.0
    _ = df
    return (float(bf) if best >= 18 else 22050.0), round(bw), round(float(best), 1)


def transient_score(x):
    pk = np.abs(x).max()
    if pk <= 0:
        return 0.0
    ip = int(np.argmax(np.abs(x[:ONSET + 480]) >= 0.5 * pk)) if np.any(np.abs(x[:ONSET + 480]) >= 0.5 * pk) else ONSET
    pre = x[max(ip - 200, 0):max(ip - 40, 1)]
    pre_db = DB(np.sqrt(np.mean(pre ** 2)) if len(pre) else 0) - DB(pk)
    e = env_rms(x, 0.0005)
    epk = e[max(ip - 240, 0):ip + 240].max()
    seg = e[max(ip - 480, 0):ip + 240]
    try:
        i90 = np.flatnonzero(seg >= 0.9 * epk)[0]
        i10 = np.flatnonzero(seg[:i90 + 1] < 0.1 * epk)
        rise_ms = (i90 - (i10[-1] if len(i10) else 0)) / SR * 1000
    except IndexError:
        rise_ms = 10.0
    e5 = env_rms(x, 0.005)
    a, b = sounding_range(x)
    post = e5[ip:max(b - 480, ip + 1)]
    reach = DB(post.min()) - DB(e5[ip:ip + 480].max()) if len(post) else 0
    s1 = np.clip((-pre_db - 15) / 25, 0, 1)
    s2 = np.clip((10 - rise_ms) / 9, 0, 1)
    s3 = np.clip((-reach - 25) / 25, 0, 1)
    return round(float(100 * (s1 + s2 + s3) / 3), 1)


def measure(x, kind):
    c, bw, drop = cutoff_hz(x)
    m = dict(snr_db=round(snr_db(x), 1), clicks=len(detect_clicks(x)), clip_runs=clip_runs(x),
             cutoff_hz=c, bw_hz=bw, edge_drop_db=drop)
    if kind == 'oneshot':
        m['transient'] = transient_score(x)
    return m


# ----------------------------------------------------------------------------------------------- processing
def hum_notch(x):
    """Notch 50 or 60 Hz mains hum (10 harmonics, Q 35, zero-phase) if >=3 of its first 6 harmonics stand >12 dB
    above their +-5..15 Hz neighbours in a 2.9 Hz-resolution Welch spectrum. Clips < 0.5 s are skipped (too short
    to resolve hum, and hum is inaudible under a 100 ms grain)."""
    if len(x) < int(0.5 * SR):
        return x, None
    fr, P = signal.welch(x, SR, nperseg=16384, noverlap=12288)
    F = np.sqrt(P)
    best = None
    for base in (50, 60):
        hits = 0
        for k in range(1, 7):
            f0 = base * k
            on = F[(fr > f0 - 1.5) & (fr < f0 + 1.5)].max()
            nb = np.median(F[((fr > f0 - 15) & (fr < f0 - 5)) | ((fr > f0 + 5) & (fr < f0 + 15))])
            hits += DB(on) - DB(nb) > 12
        if hits >= 3:
            best = base
    if best is None:
        return x, None
    y = x
    for k in range(1, 11):
        b, a = signal.iirnotch(best * k, 35, SR)
        y = signal.filtfilt(b, a, y)
    return y, best


def whine_notch(x):
    """Notch persistent narrow HF tones (CRT/line whine ~15.7 kHz, charger whine): a bin in 10-21 kHz that is >=15 dB
    above its +-250..600 Hz neighbours in >=60 % of the frames of the clip's second half and does not decay there
    (<3 dB change), so the decaying partials of glass / metal are left alone. Clips < 0.25 s are skipped."""
    if len(x) < int(0.25 * SR):
        return x, []
    f, t, S = signal.stft(x[len(x) // 2:], SR, nperseg=2048, noverlap=1536, boundary=None)
    if S.shape[1] < 6:
        return x, []
    L = DB(np.abs(S))
    df = f[1] - f[0]
    tones = []
    for i in np.flatnonzero((f >= 10000) & (f <= 21000)):
        nb = np.r_[i - int(600 / df):i - int(250 / df), i + int(250 / df):i + int(600 / df)]
        nb = nb[(nb >= 0) & (nb < len(f))]
        on = (L[i] - np.median(L[nb], axis=0)) >= 15
        k = max(1, L.shape[1] // 3)
        steady = abs(np.mean(L[i, :k]) - np.mean(L[i, -k:])) < 3  # a whine does not decay; a glass partial does
        if on.mean() >= 0.6 and steady and (not tones or f[i] - tones[-1] > 300):
            tones.append(float(f[i]))
    y = x
    for f0 in tones:
        b, a = signal.iirnotch(f0, 60, SR)
        y = signal.filtfilt(b, a, y)
    return y, [round(v) for v in tones]


def gate(x, q):
    """Stationary spectral gate of x with noise sample q (noisereduce). Max -16.5 dB, wide mask smoothing."""
    if len(q) < 4096:
        q = np.tile(q, int(np.ceil(4096 / max(len(q), 1))))
    nfft = 1024 if len(x) >= 4096 else 512
    pad = nfft
    xp = np.concatenate([np.zeros(pad), x, np.zeros(pad)])
    y = nr.reduce_noise(y=xp, sr=SR, stationary=True, y_noise=q, prop_decrease=0.85, n_std_thresh_stationary=1.5,
                        n_fft=nfft, freq_mask_smooth_hz=1500, time_mask_smooth_ms=80)
    return np.asarray(y, np.float64)[pad:pad + len(x)]


def protect_weight(x, pk):
    """Blend weight toward the untouched signal: 1 where the 1 ms envelope (3 ms look-ahead/hold) is within 14 dB of
    the clip peak, 0 below -26 dB, linear in dB between, 2 ms smoothed. Attacks stay bit-identical."""
    e = _lookahead_max(env_rms(x, 0.001), int(0.003 * SR))
    w = np.clip((DB(e) - DB(pk) + 26) / 12, 0, 1)
    return uniform_filter1d(w, int(0.002 * SR))


def denoise(x):
    """In-clip variant (no source available): noise sample = the clip's own quietest 10 ms frames."""
    fl, starts, n = noise_floor(x, return_frames=True)
    pk = np.abs(x).max()
    if pk <= 0:
        return x
    g = gate(x, np.concatenate([x[s:s + n] for s in starts]))
    w = protect_weight(x, pk)
    return w * x + (1 - w) * g


def _lookahead_max(e, look):
    from scipy.ndimage import maximum_filter1d
    return maximum_filter1d(e, size=2 * look + 1, mode='nearest')  # covers [i-look, i+look]


def declick(x, clicks):
    y = x.copy()
    h = 24
    for c in clicks:
        a, b = c - h, c + h
        if a - 48 < 0 or b + 48 > len(y):
            continue
        ti = np.r_[np.arange(a - 48, a), np.arange(b, b + 48)]
        cs = CubicSpline(ti, y[ti])
        y[a:b] = cs(np.arange(a, b))
    return y


def anchor_onset(x):
    """The source library already has the attack transient at 240 samples; keep that unless the clip starts with
    real leading silence (nothing within 30 dB of the peak in the first 5.5 ms), in which case move the first
    transient there. Then silence the pre-roll before the attack begins (first point within 35 dB of the peak)
    with a 2 ms raised-cosine fade-in, so every grain starts from true digital zero."""
    pk = np.abs(x).max()
    e = env_rms(x, 0.001)
    if e[:ONSET + 24].max() < pk * 10 ** (-30 / 20):
        first = int(np.argmax(np.abs(x) >= 0.25 * pk))
        w = x[first:first + int(0.002 * SR)]
        ip = first + int(np.argmax(np.abs(w)))
        y = x[ip - ONSET:].copy() if ip > ONSET else np.concatenate([np.zeros(ONSET - ip), x])
    else:
        y = x.copy()
    e = env_rms(y, 0.001)
    hot = np.flatnonzero(e[:ONSET + 1] > pk * 10 ** (-35 / 20))
    i0 = int(hot[0]) if len(hot) else ONSET
    f = 96
    a = max(i0 - f, 0)
    y[:a] = 0.0
    if i0 > a:
        y[a:i0] *= np.sin(np.linspace(0, np.pi / 2, i0 - a)) ** 2
    return y


def tail_fade(x, floor=None):
    pk = np.abs(x).max()
    e = env_rms(x, 0.005)
    fl = noise_floor(x) if floor is None else floor
    thr = max(pk * 10 ** (-60 / 20), fl * 10 ** (6 / 20))
    start = ONSET + int(0.02 * SR)
    above = np.flatnonzero(e[start:] > thr)
    end = start + (int(above[-1]) + 1 if len(above) else 0)
    end = min(max(end, start), len(x))
    fade = int(np.clip(0.25 * (end - ONSET), 0.015 * SR, 0.04 * SR))
    fade = min(fade, end - ONSET)
    y = x[:end].copy()
    y[end - fade:] *= np.cos(np.linspace(0, np.pi / 2, fade)) ** 2
    return np.concatenate([y, np.zeros(int(0.01 * SR))])


def prefilter(x):
    """DC, 40 Hz HP (2nd order, zero-phase), mains hum and HF whine notches."""
    x = np.asarray(x, np.float64)
    x = x - x.mean()
    x = signal.sosfiltfilt(signal.butter(2, 40, 'highpass', fs=SR, output='sos'), x)
    x, hum = hum_notch(x)
    x, tones = whine_notch(x)
    return x, dict(hum_hz=hum, whine_hz=tones)


def finish(y, kind, floor=None):
    """De-click (one-shots), onset anchoring, tail to digital silence, -6 dBFS peak."""
    info = {}
    clicks = detect_clicks(y) if kind == 'oneshot' else []  # crinkle/crackle textures are made of impulses
    y = declick(y, clicks)
    info['declicked'] = len(clicks)
    if kind == 'oneshot':
        y = anchor_onset(y)
        y = tail_fade(y, floor)
    else:
        f = int(0.01 * SR)
        y[:f] *= np.linspace(0, 1, f)
        y[-f:] *= np.linspace(1, 0, f)
    pk = np.abs(y).max()
    if pk > 0:
        y = y / pk * 10 ** (TARGET_PEAK_DB / 20)
    return y.astype(np.float32), info


def clean(x, kind):
    """Clip-only pipeline (fallback when the FSD50K source cannot be matched)."""
    x, info = prefilter(x)
    y = denoise(x)
    info['untrimmed'] = y.copy()  # aligned with the input: used for the like-for-like SNR
    y, i2 = finish(y, kind)
    info.update(i2)
    return y, info


# ----------------------------------------------------------------------------------------------- source-based path
DIGITAL_SILENCE = 10 ** (-95 / 20)
SRC_CACHE = os.environ.get('FOLEY_SRC_CACHE', os.path.expanduser('~/.cache/foley_fsd50k'))
HF = 'https://huggingface.co/datasets/Fhrozen/FSD50k/resolve/main'


def fetch_source(fsd_id):
    """Original FSD50K clip (44.1 kHz) from Hugging Face, cached. Returns path or None."""
    import urllib.request
    os.makedirs(SRC_CACHE, exist_ok=True)
    dst = os.path.join(SRC_CACHE, f'{fsd_id}.wav')
    if os.path.exists(dst):
        return dst
    for split in ('dev', 'eval'):
        try:
            urllib.request.urlretrieve(f'{HF}/clips/{split}/{fsd_id}.wav', dst + '.part')
            os.replace(dst + '.part', dst)
            return dst
        except Exception:  # noqa: BLE001
            pass
    return None


class Source:
    """A whole source recording at 48 kHz: prefiltered, gated with a noise profile from its quietest frames
    (real between-event noise, seconds of it), plus its noise-floor frames for SNR."""

    def __init__(self, path):
        s, sr = sf.read(path, dtype='float64', always_2d=False)
        if s.ndim == 2:
            s = s.mean(1)
        if sr != SR:
            g = np.gcd(sr, SR)
            s = signal.resample_poly(s, SR // g, sr // g)
        self.x, self.info = prefilter(s)
        fl, st, n = noise_floor(self.x, return_frames=True, silence=DIGITAL_SILENCE)
        self.n = n
        q = np.concatenate([self.x[a:a + n] for a in np.sort(st)[:int(3 * SR / n)]])
        self.g = gate(self.x, q)
        self.cut = cutoff_hz(self.x)
        h = 240
        st = np.arange(0, len(self.x) - n + 1, h)
        self.fstarts = st
        self.frms = np.array([np.sqrt(np.mean(self.x[a:a + n] ** 2)) for a in st])

    def local_floor(self, k, n_len, span_s=1.5):
        """Floor frames for a clip at [k, k+n_len): the quietest 10 % of the 10 ms frames within +-1.5 s that are
        acoustic noise, i.e. above -95 dBFS (below that is edited digital silence / 16-bit dither, which says nothing
        about the noise under the event). None if fewer than 5 such frames exist."""
        a, b = k - int(span_s * SR), k + n_len + int(span_s * SR)
        sel = (self.fstarts >= a) & (self.fstarts + self.n <= b) & (self.frms > DIGITAL_SILENCE)
        st, r = self.fstarts[sel], self.frms[sel]
        if len(r) < 5:
            return None
        o = np.argsort(r)[:max(5, int(np.ceil(0.10 * len(r))))]
        fl = float(np.sqrt(np.mean(r[o] ** 2)))
        allw = (self.fstarts >= a) & (self.fstarts + self.n <= b)
        edited = DB(fl) < -85 and np.mean(self.frms[allw] <= DIGITAL_SILENCE) > 0.10
        return st[o], fl, bool(edited)

    def locate(self, y):
        """Offset of library clip y inside the source (normalized x-corr of its first 100 ms, then verified over the
        clip's full length). Returns (offset, similarity)."""
        hp = signal.sosfiltfilt(signal.butter(2, 40, 'highpass', fs=SR, output='sos'), y)
        t = hp[:min(len(hp), 4800)]
        if len(t) > len(self.x):
            return 0, 0.0
        c = signal.fftconvolve(self.x, t[::-1], 'valid')
        cs = np.concatenate([[0], np.cumsum(self.x ** 2)])
        we = np.maximum(cs[len(t):] - cs[:-len(t)], 0)
        en = np.sqrt(np.maximum(we, 1e-6 * we.max())) * np.linalg.norm(t) + 1e-12  # ignore near-silent windows
        k = int(np.argmax(c / en))
        seg = self.x[k:k + len(hp)]
        if len(seg) < len(hp):
            return k, 0.0
        sim = float(np.dot(seg, hp) / (np.linalg.norm(seg) * np.linalg.norm(hp) + 1e-12))
        return k, sim

    def floor_after(self, pk, st):
        """Residual noise in floor frames st after gating + transient protection relative to peak pk."""
        n = self.n
        xs = np.concatenate([self.x[a:a + n] for a in st])
        gs = np.concatenate([self.g[a:a + n] for a in st])
        w = np.clip((DB(env_rms(xs, 0.001)) - DB(pk) + 26) / 12, 0, 1)
        r = w * xs + (1 - w) * gs
        return float(np.sqrt(np.mean(r ** 2)))


def clean_from_source(src, k, n_len, kind):
    lf = src.local_floor(k, n_len)
    if lf is None:
        return None
    st, floor_before, edited = lf
    x = src.x[k:k + n_len].copy()
    g = src.g[k:k + n_len]
    pk = np.abs(x).max()
    w = protect_weight(x, pk)
    y = w * x + (1 - w) * g
    fl_a = src.floor_after(pk, st)
    out, info = finish(y, kind, floor=fl_a)
    m = dict(snr_before=float(DB(pk) - DB(floor_before)), snr_after=float(DB(pk) - DB(fl_a)),
             snr_frame_before=float(DB(env_rms(x, 0.01).max()) - DB(floor_before)),
             snr_frame_after=float(DB(env_rms(x, 0.01).max()) - DB(fl_a)), noise_ref='source')
    if edited:
        # the uploader edited / gated the silence around this event (near-digital-silence floor next to zeroed
        # frames), so the between-event noise says nothing about the noise under it: fall back to the clip's own
        # quietest frames (conservative: they include the sound's own decay) whenever that is lower.
        _, fst, fn = noise_floor(x, return_frames=True)
        alt = dict(snr_before=snr_db(x, (fst, fn)), snr_after=snr_db(y, (fst, fn)),
                   snr_frame_before=snr_frame_db(x, (fst, fn)), snr_frame_after=snr_frame_db(y, (fst, fn)))
        if alt['snr_frame_after'] < m['snr_frame_after']:
            m.update(alt)
            m['noise_ref'] = 'clip (source gated/edited)'
    return out, info, m


PERCUSSIVE = {'crackle_glass_thin', 'crunch_candy', 'crunch_crisp', 'metal_knock_soft', 'pop_small', 'shatter_small',
              'snap_brittle', 'tinkle', 'wood_tap'}


def grade(after, kind, cat):
    full = after['cutoff_hz'] >= 15000
    ok_tr = kind != 'oneshot' or cat not in PERCUSSIVE or after.get('transient', 0) >= 50
    if after['snr_db'] >= 45 and after['clicks'] == 0 and after['clip_runs'] == 0 and full and ok_tr:
        return 'A'
    if after['snr_db'] >= 32 and after['clicks'] <= 2 and after['clip_runs'] == 0 and after['cutoff_hz'] >= 11000:
        return 'B'
    return 'C'


def grade_reason(after, kind, cat):
    r = []
    if after['snr_db'] < 45:
        r.append(f"snr {after['snr_db']}<45")
    if after['clicks']:
        r.append(f"{after['clicks']} clicks")
    if after['clip_runs']:
        r.append('clipped')
    if after['cutoff_hz'] < 15000:
        r.append(f"lowpass {after['cutoff_hz']:.0f} Hz")
    if kind == 'oneshot' and cat in PERCUSSIVE and after.get('transient', 0) < 50:
        r.append(f"soft/smeared transient {after.get('transient')}")
    return '; '.join(r)


# ----------------------------------------------------------------------------------------------- driver
# New one-shots cut straight from FSD50K sources into the clean library only (foley/ and its index.json, which the
# existing scores pick from by index, are left untouched). Each is credited in LICENSES.csv with a
# "../foley_clean/<path>" entry. Only CC0 / CC-BY clips (checked per clip in FSD50K's clip metadata).
EXTRA = [
    dict(path='fabric_brush/fabric_brush_x01.wav', category='fabric_brush', kind='oneshot', fsd_id='409608',
         start_s=0.06, end_s=0.56),  # "Pincel en lienzo" (paint brush stroke on canvas) by Pipe98x, CC0
    dict(path='fabric_brush/fabric_brush_x02.wav', category='fabric_brush', kind='oneshot', fsd_id='409608',
         start_s=0.70, end_s=1.26),
]


def licenses():
    lic = {}
    with open(os.path.join(HERE, 'LICENSES.csv')) as f:
        for row in csv.DictReader(f):
            for p in row['files_derived'].split():
                p = p.replace('../foley_clean/', '')
                lic[p] = dict(license=row['license'], source=row['freesound_url'], title=row['title'],
                              author=row['uploader'], fsd_id=row['fsd_id'])
    return lic


def main(cats=None, no_src=False):
    sources = {}
    src_index = json.load(open(os.path.join(HERE, 'index.json')))['files']
    lic = licenses()
    out_idx = os.path.join(OUT, 'index.json')
    old = {}
    if cats and os.path.exists(out_idx):
        old = {e['path']: e for e in json.load(open(out_idx))['files']}
    entries = []
    for e in src_index:
        if cats and e['category'] not in cats:
            continue
        rel = e['file']
        x, sr = sf.read(os.path.join(HERE, rel), dtype='float64', always_2d=False)
        assert sr == SR
        if x.ndim == 2:
            x = x.mean(1)
        kind = e['kind']
        before = measure(x, kind)
        _, fst0, fn0 = noise_floor(x, return_frames=True)
        inclip = round(snr_frame_db(x, (fst0, fn0)), 1)  # old in-clip metric: "floor" = the clip's own quietest part
        L = lic.get(rel, {})
        sid = L.get('fsd_id') or e.get('source_fsd_id')
        src, k, sim = None, 0, 0.0
        if sid and not no_src:
            if sid not in sources:
                pth = fetch_source(sid)
                sources[sid] = Source(pth) if pth else None
            src = sources[sid]
            if src is not None:
                k, sim = src.locate(x)
        res = clean_from_source(src, k, len(x), kind) if src is not None and sim >= 0.85 else None
        if res is not None:
            y, info, m = res
            info.update(src.info)
            noise_ref = m['noise_ref']
            cut = src.cut
        else:
            _, fst, fn = noise_floor(x, return_frames=True)
            y, info = clean(x, kind)
            yu = info.pop('untrimmed')
            m = dict(snr_before=snr_db(x, (fst, fn)), snr_after=snr_db(yu, (fst, fn)),
                     snr_frame_before=snr_frame_db(x, (fst, fn)), snr_frame_after=snr_frame_db(yu, (fst, fn)))
            noise_ref = 'clip'
            cut = None
        after = measure(y, kind)
        if cut is not None:  # bandwidth judged on the whole source recording (more data, same signal chain)
            after['cutoff_hz'], after['bw_hz'], after['edge_drop_db'] = cut
        after['snr_db'] = round(m['snr_frame_after'], 1)
        fr_b, fr_a = round(m['snr_frame_before'], 1), round(m['snr_frame_after'], 1)
        pk_b, pk_a = round(m['snr_before'], 1), round(m['snr_after'], 1)
        if kind != 'oneshot':  # impulses are the content of a crinkle/crackle texture, not artifacts
            after['clicks'] = 0
        g = grade(after, kind, e['category'])
        dst = os.path.join(OUT, rel)
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        sf.write(dst, y, SR, subtype='PCM_24')
        L = lic.get(rel, {})
        ent = dict(path=rel, category=e['category'], kind=kind, grade=g, why_not_A=grade_reason(after, kind, e['category']),
                   duration_s=round(len(y) / SR, 3), snr_before_db=fr_b, snr_after_db=fr_a,
                   snr_peak_before_db=pk_b, snr_peak_after_db=pk_a, snr_inclip_before_db=inclip, noise_ref=noise_ref, source_match=round(sim, 3),
                   source_offset_s=round(k / SR, 4) if noise_ref != 'clip' else None,
                   cutoff_hz=after['cutoff_hz'], bw_hz=after['bw_hz'], clicks_before=before['clicks'],
                   clicks_after=after['clicks'], clip_runs=after['clip_runs'],
                   transient_before=before.get('transient'), transient_after=after.get('transient'),
                   hum_hz=info['hum_hz'], whine_hz=info['whine_hz'], declicked=info['declicked'],
                   license=L.get('license', e.get('license')), source=L.get('source'), title=L.get('title'),
                   author=L.get('author'), fsd_id=sid)
        entries.append(ent)
        print(f"{rel:48s} {g} {noise_ref:6s} snr {fr_b:5.1f} -> {fr_a:5.1f}  clk {before['clicks']}->{after['clicks']}"
              f"  cut {after['cutoff_hz']:.0f}  tr {after.get('transient', '-')}", flush=True)
    for ex in EXTRA:
        if cats and ex['category'] not in cats:
            continue
        sid, kind, rel = ex['fsd_id'], ex['kind'], ex['path']
        if sid not in sources:
            pth = fetch_source(sid)
            sources[sid] = Source(pth) if pth else None
        src = sources[sid]
        a, b = int(ex['start_s'] * SR), int(ex['end_s'] * SR)
        seg = src.x[a:b]
        on = a + int(np.argmax(env_rms(seg, 0.001) > np.abs(seg).max() * 10 ** (-30 / 20)))
        k = max(on - ONSET, 0)
        x = src.x[k:b]
        before = measure(x, kind)
        y, info, m = clean_from_source(src, k, b - k, kind)
        info.update(src.info)
        after = measure(y, kind)
        after['cutoff_hz'], after['bw_hz'], after['edge_drop_db'] = src.cut
        after['snr_db'] = round(m['snr_frame_after'], 1)
        g = grade(after, kind, ex['category'])
        dst = os.path.join(OUT, rel)
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        sf.write(dst, y, SR, subtype='PCM_24')
        L = lic.get(rel, {})
        entries.append(dict(
            path=rel, category=ex['category'], kind=kind, grade=g, why_not_A=grade_reason(after, kind, ex['category']),
            duration_s=round(len(y) / SR, 3), snr_before_db=round(m['snr_frame_before'], 1),
            snr_after_db=after['snr_db'], snr_peak_before_db=round(m['snr_before'], 1),
            snr_peak_after_db=round(m['snr_after'], 1), snr_inclip_before_db=None, noise_ref=m['noise_ref'],
            source_match=1.0, source_offset_s=round(k / SR, 4), cutoff_hz=after['cutoff_hz'], bw_hz=after['bw_hz'],
            clicks_before=before['clicks'], clicks_after=after['clicks'], clip_runs=after['clip_runs'],
            transient_before=before.get('transient'), transient_after=after.get('transient'),
            hum_hz=info['hum_hz'], whine_hz=info['whine_hz'], declicked=info['declicked'],
            license=L.get('license'), source=L.get('source'), title=L.get('title'), author=L.get('author'),
            fsd_id=sid, new_source=True))
        print(f"{rel:48s} {g} NEW    snr {m['snr_frame_before']:5.1f} -> {after['snr_db']:5.1f}", flush=True)
    if old:
        for e in entries:
            old[e['path']] = e
        entries = list(old.values())
    entries.sort(key=lambda e: e['path'])
    notes = dict(
        sr=SR, format='WAV PCM 24-bit mono, peak -6 dBFS; one-shots: attack transient at exactly 5 ms (240 samples), '
                      'tail ends in >=10 ms of digital zeros',
        processing=__doc__.split('Per clip')[1].split('Metrics (in index.json):')[0].strip(),
        metrics=__doc__.split('Metrics (in index.json):')[1].split('Grades:')[0].strip(),
        grades=__doc__.split('Grades:')[1].strip())
    json.dump(dict(notes=notes, files=entries), open(out_idx, 'w'), indent=1)


if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    main(set(args) or None, no_src='--no-source' in sys.argv)
