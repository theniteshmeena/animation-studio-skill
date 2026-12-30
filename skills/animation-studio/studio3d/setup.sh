#!/bin/bash
# Makes a work folder for 3D people with its own copy of the kit, one person and one movement.
#   bash setup.sh ~/my-people [figure]
set -e
from="$(cd "$(dirname "$0")" && pwd)"; to="${1:-$PWD/my-people}"; who="${2:-Business_Female_01}"
if [ -e "$to/kit/figure.py" ]; then echo "There is already a kit in $to. Choose another folder, or move it away."; exit 1; fi
command -v git >/dev/null || { echo "git is needed to fetch the people."; exit 1; }
if ! python3 -c "import bpy, numpy, cv2" 2>/dev/null; then
  echo "Blender as a Python module is missing. Install it first, it is a large download:"
  echo "    python3 -m pip install bpy numpy opencv-python-headless"
  echo "Each version of bpy works with one version of Python only, see https://pypi.org/project/bpy (this is $(python3 -V))."
  exit 1
fi
mkdir -p "$to"
for x in kit get.py demo.py test3d.py; do cp -R "$from/$x" "$to/"; done
rm -rf "$to/kit/__pycache__"
cd "$to"
python3 get.py "$who"
python3 get.py --clip f_idle_breathe_01 2>&1 | tail -1
echo "Ready: $to   Next: python3 demo.py look 0,1.2,3.3"
