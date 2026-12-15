#!/usr/bin/env bash
# master.sh short-NN : build/raw.wav -> build/audio.wav at about -15 LUFS, true peak <= -1 dBTP
# gentle compression, then gain + look-ahead limiter, re-measured twice so the limiter's loss is made up.
set -euo pipefail
cd "$(dirname "$0")/$1/build"; T=${LUFS:--15}
lufs() { ffmpeg -nostats -i "$1" -af ebur128 -f null - 2>&1 | grep -E '^ +I:' | tail -1 | awk '{print $2}'; }
ffmpeg -y -v error -i raw.wav -af "acompressor=threshold=-24dB:ratio=2.5:attack=2:release=80" -ar 48000 comp.wav
G=$(python3 -c "print(round($T - ($(lufs comp.wav)), 2))")
for i in 1 2 3; do
  ffmpeg -y -v error -i comp.wav -af "volume=${G}dB,alimiter=limit=0.72:attack=1:release=50:level=disabled" -ar 48000 audio.wav
  G=$(python3 -c "print(round($G + $T - ($(lufs audio.wav)), 2))")
done
echo "mastered $1: $(lufs audio.wav) LUFS"
