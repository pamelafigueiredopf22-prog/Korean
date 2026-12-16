#!/usr/bin/env python3
"""short-04 soundtrack = the version the owner approved on Dec 16 ("It is indeed the right direction").

Recipe: the v2 real-foley score (sound_v2.py) + a warm close-mic tone filter, mastered to ~-18 LUFS.
The later from-scratch v3 score (sound_v3.py, dirt-crunch grind) was rejected by the owner ("number 4 is shit again"),
so do not switch back to it without a listen.
Writes build/raw.wav (v2 score) and build/audio.wav (final, bit-identical to the approved test). Do NOT run master.sh
or master_v3.sh on this short: the mastering is done here.
"""
import os, subprocess
H = os.path.dirname(os.path.abspath(__file__)); B = os.path.join(H, 'build')
subprocess.run(['python3', os.path.join(H, 'sound_v2.py')], check=True, cwd=H)
TONE = 'highpass=f=35,lowshelf=f=220:g=6,equalizer=f=3500:t=q:w=0.8:g=-9,highshelf=f=7000:g=-6,lowpass=f=14000'
ff = lambda *a: subprocess.run(['ffmpeg', '-v', 'error', '-y', *a], check=True)
ff('-i', f'{B}/raw.wav', '-af', TONE, '-ar', '48000', f'{B}/warm.wav')
out = subprocess.run(['ffmpeg', '-nostats', '-i', f'{B}/warm.wav', '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
L = float([l for l in out.splitlines() if l.strip().startswith('I:')][-1].split()[1])
ff('-i', f'{B}/warm.wav', '-af', f'volume={-16 - L}dB,alimiter=limit=0.63:attack=1:release=60:level=disabled', '-ar', '48000', f'{B}/audio.wav')
print('wrote build/audio.wav (approved warm v2 recipe)')
