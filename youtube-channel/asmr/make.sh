#!/usr/bin/env bash
# Build one short end to end:  asmr/make.sh short-03 [--snap 1,5,9]
# plan.py (if present) -> sound.py -> master audio -> render frames + mux -> asmr/<name>.mp4
set -euo pipefail
cd "$(dirname "$0")"; S=$1; shift
export NODE_PATH=${NODE_PATH:-$(npm root -g)}
( cd "$S"; [ -f plan.py ] && python3 plan.py; python3 sound.py
  ffmpeg -y -v error -i build/raw.wav -af "acompressor=threshold=-22dB:ratio=2.5:attack=3:release=80,loudnorm=I=-16:TP=-1.5:LRA=9" -ar 48000 build/audio.wav )
cd ..
if [ "${1:-}" = "--snap" ]; then node asmr/render_short.js asmr/$S --snap "$2"; exit; fi
node asmr/render_short.js asmr/$S
cp asmr/$S/build/$S.mp4 asmr/$S.mp4 && echo "done: asmr/$S.mp4"
