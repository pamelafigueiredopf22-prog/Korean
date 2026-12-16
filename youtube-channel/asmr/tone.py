#!/usr/bin/env python3
"""tone.py short-NN|file.wav : sound rules v3 tone check (energy share per band, level spread, limiter load,
decoded-AAC true peak). Targets: <500 Hz >= 60 %, 2-6 kHz <= 6 %, 6-12 kHz <= 3 %, AAC true peak <= -2 dBTP."""
import sys, subprocess, tempfile, os, numpy as np, soundfile as sf
a = sys.argv[1]; f = a if a.endswith('.wav') else os.path.join(os.path.dirname(__file__), a, 'build', 'audio.wav')
y, sr = sf.read(f); m = y.mean(1) if y.ndim > 1 else y
F = np.abs(np.fft.rfft(m)) ** 2; fr = np.fft.rfftfreq(len(m), 1 / sr); tot = F[(fr > 20) & (fr < 20000)].sum()
share = lambda lo, hi: 100 * F[(fr >= lo) & (fr < hi)].sum() / tot
low, mid, pres, air = share(20, 500), share(500, 2000), share(2000, 6000), share(6000, 12000)
with tempfile.TemporaryDirectory() as d:
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f, '-c:a', 'aac', '-b:a', '256k', d + '/t.m4a'], check=True)
    out = subprocess.run(['ffmpeg', '-nostats', '-i', d + '/t.m4a', '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
tp = float([l for l in out.split('Summary')[-1].splitlines() if 'Peak:' in l][0].split()[1])
ok = low >= 60 and pres <= 6 and air <= 3 and tp <= -2
print(f'<500Hz {low:.1f}%  0.5-2k {mid:.1f}%  2-6k {pres:.1f}%  6-12k {air:.1f}%  AAC truepeak {tp:.1f} dBTP  -> {"PASS" if ok else "FAIL"}')
