#!/usr/bin/env bash
# mux.sh VIDEO_IN AUDIO_WAV OUT.mp4 [extra input args before -i video...]
# The AAC encoder can overshoot sharp transients by up to ~3 dB (measured: short-06 decoded at +1.5 dBTP
# from a -1.5 dBTP master). Try encoder settings in order and keep the first whose DECODED true peak
# is <= -1.0 dBTP; if none pass, add a gentle pre-limiter and try again; else keep the lowest.
set -uo pipefail
V=$1; A=$2; OUT=$3; shift 3
TMP=$(mktemp -d); best=99; bestf=
tp(){ ffmpeg -nostats -i "$1" -af ebur128=peak=true -f null - 2>&1 | sed -n '/Summary/,$p' | awk '/Peak:/{print $2}'; }
i=0
for pre in "" "alimiter=limit=0.63:attack=1:release=50:level=false"; do
  for o in "-b:a 256k" "-b:a 320k" "-b:a 192k" "-aac_coder fast -b:a 256k" "-aac_coder fast -b:a 320k"; do
    i=$((i+1)); f=$TMP/$i.m4a
    ffmpeg -v error -y -i "$A" ${pre:+-af "$pre"} -c:a aac $o -ar 48000 "$f" || continue
    p=$(tp "$f"); echo "mux try $i [${pre:-no prelimit}] $o -> ${p} dBTP" >&2
    if awk "BEGIN{exit !($p < $best)}"; then best=$p; bestf=$f; fi
    if awk "BEGIN{exit !($p <= -1.0)}"; then break 2; fi
  done
done
ffmpeg -v error -y "$@" -i "$V" -i "$bestf" -map 0:v -map 1:a -c:v copy -c:a copy -shortest -movflags +faststart "$OUT"
echo "mux: audio true peak $best dBTP" >&2; rm -rf "$TMP"
