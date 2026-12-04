#!/usr/bin/env bash
# Render The Goodnight Fables channel art (fables/_channel) into output/channel/:
#   banner.jpg (2560x1440) + banner-guide.jpg (YouTube's 1546x423 safe area boxed), profile.jpg (800x800) +
#   profile-98.png (98 px circular preview), poster.jpg (1920x1080).
#   tools/channel-art.sh [poster|banner|profile ...]   (default: all)
set -euo pipefail
cd "$(dirname "$0")/.."
OUT=output/channel; mkdir -p "$OUT" build/_channel
[ -f build/_channel/timeline.json ] || echo '{"lines":[],"duration":100}' > build/_channel/timeline.json
T=12; STILL=build/_channel/stills/t$(printf %06d $T).jpg
shot() { PAGE="index.html?$1" node tools/render.js _channel --stills $T >/dev/null; cp "$STILL" "$OUT/$2"; echo "$OUT/$2"; }
for k in "${@:-poster banner profile}"; do for kind in $k; do
  case $kind in
    poster) shot kind=poster poster.jpg ;;
    banner) shot kind=banner banner.jpg; shot 'kind=banner&guide' banner-guide.jpg ;;
    profile) shot kind=profile profile.jpg
      python3 -c "
from PIL import Image, ImageDraw
im = Image.open('$OUT/profile.jpg').convert('RGB').resize((98, 98), Image.LANCZOS)
m = Image.new('L', (98 * 4, 98 * 4), 0); ImageDraw.Draw(m).ellipse((0, 0, 98 * 4 - 1, 98 * 4 - 1), fill=255)
im.putalpha(m.resize((98, 98), Image.LANCZOS)); im.save('$OUT/profile-98.png')"
      echo "$OUT/profile-98.png" ;;
  esac
done; done
