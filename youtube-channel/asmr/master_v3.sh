#!/usr/bin/env bash
# master_v3.sh short-NN : build/raw.wav -> build/audio.wav  (sound rules v3)
# No compressor, no saturation. Gain to -16 LUFS, gentle look-ahead limiter only as a safety net (ceiling -4 dBFS
# sample peak, so the decoded AAC true peak lands <= -2 dBTP). Re-measured so the limiter's loss is made up.
set -euo pipefail
cd "$(dirname "$0")/$1/build"; T=${LUFS:--16}
lufs() { ffmpeg -nostats -i "$1" -af ebur128 -f null - 2>&1 | grep -E '^ +I:' | tail -1 | awk '{print $2}'; }
G=$(python3 -c "print(round($T - ($(lufs raw.wav)), 2))")
for i in 1 2 3; do
  ffmpeg -y -v error -i raw.wav -af "volume=${G}dB,alimiter=limit=0.63:attack=2:release=80:level=disabled" -ar 48000 audio.wav
  G=$(python3 -c "print(round($G + $T - ($(lufs audio.wav)), 2))")
done
echo "mastered(v3) $1: $(lufs audio.wav) LUFS"
