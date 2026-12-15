"""Objective QC for a short:  python3 asmr/qc.py short-NN
Audio: integrated LUFS, true peak, LRA, spectral centroid, L/R correlation, mono-sum loss, loudest-moment timing.
Video (if asmr/short-NN.mp4 exists): duration, fps, size, first/last frame similarity (loop)."""
import json, os, re, subprocess, sys
import numpy as np
from scipy.io import wavfile
A = os.path.dirname(os.path.abspath(__file__)); S = sys.argv[1]; D = os.path.join(A, S)
wav = os.path.join(D, 'build', 'audio.wav')
r = subprocess.run(['ffmpeg', '-nostats', '-i', wav, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
num = lambda k: float(re.findall(k + r':\s+(-?[\d.]+)', r)[-1])
sr, x = wavfile.read(wav); x = x.astype(np.float32) / 32768; L, R = x[:, 0], x[:, 1]
spec = np.abs(np.fft.rfft((L + R)[: sr * 30])); f = np.fft.rfftfreq(min(len(L), sr * 30), 1 / sr)
win = sr // 10; rms = np.sqrt(np.convolve((L + R) ** 2 / 4, np.ones(win) / win, 'same'))
out = dict(lufs=num('I'), true_peak=num('Peak'), lra=num('LRA'), centroid_hz=round(float((spec * f).sum() / spec.sum())),
           lr_corr=round(float(np.corrcoef(L, R)[0, 1]), 3), mono_loss_db=round(float(10 * np.log10(np.mean(((L + R) / 2) ** 2) / (np.mean(L ** 2 + R ** 2) / 2))), 2),
           loudest_at_s=round(float(np.argmax(rms)) / sr, 2), duration_s=round(len(L) / sr, 2),
           edge_level_db=[round(float(20 * np.log10(np.sqrt(np.mean(seg ** 2)) + 1e-9)), 1) for seg in (L[: sr * 3 // 10], L[-sr * 3 // 10:])])
mp4 = os.path.join(A, S + '.mp4')
if os.path.exists(mp4):
    p = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'stream=codec_name,width,height,r_frame_rate:format=duration', '-of', 'json', mp4], capture_output=True, text=True).stdout)
    out['video'] = dict(streams=p['streams'], duration=p['format']['duration'])
    s = subprocess.run(['ffmpeg', '-i', mp4, '-sseof', '-0.05', '-i', mp4, '-filter_complex', '[0:v]trim=end_frame=1,setpts=N[a];[1:v]trim=end_frame=1,setpts=N[b];[a][b]ssim', '-f', 'null', '-'], capture_output=True, text=True).stderr
    m = re.findall(r'All:([\d.]+)', s); out['loop_ssim_first_last'] = float(m[-1]) if m else None
print(json.dumps(out, indent=1))
