#!/bin/bash
# Makes a work folder with its own copy of the studio and installs what it needs.
#   bash setup.sh ~/my-film
set -e
from="$(cd "$(dirname "$0")" && pwd)"; to="${1:-$PWD/my-film}"
if [ -e "$to/film/film.mjs" ]; then echo "There is already a film in $to. Choose another folder, or move it away."; exit 1; fi
command -v node >/dev/null || { echo "Node.js 20 or newer is needed: https://nodejs.org"; exit 1; }
[ "$(node -p 'process.versions.node.split(".")[0]')" -ge 20 ] || { echo "Node.js 20 or newer is needed, this is $(node -v)"; exit 1; }
mkdir -p "$to"
for x in engine film tools bg fonts plates package.json; do cp -R "$from/$x" "$to/"; done
cd "$to"; npm install --no-audit --no-fund --loglevel=error
command -v ffmpeg >/dev/null || echo "Note: ffmpeg is missing. Pictures work, videos need it (apt install ffmpeg, brew install ffmpeg)."
python3 -c "import numpy, scipy, cv2, PIL" 2>/dev/null || echo "Note: to paint new backgrounds:  pip install numpy scipy pillow opencv-python-headless"
node tools/look.mjs check.png 5 1,4.4,7.6,11.4,14.6
echo "Ready: $to  (open check.png: five moments of the demo film)"
