#!/bin/bash
# Joins the shots without encoding them again, then makes one smaller copy to send around.
# bash tools/join.sh [folder with s00.mp4 ...] [film.mp4]        The film has no sound on purpose.
set -e
dir=${1:-seg}; out=${2:-film.mp4}
[ -z "$(ls "$dir"/*.claim 2>/dev/null)" ] || { echo "A render is still running, or one was stopped: finish it, or delete $dir/*.claim"; exit 1; }
for f in "$dir"/s[0-9][0-9].mp4; do echo "file '$(realpath "$f")'"; done > "$dir/list.txt"
ffmpeg -y -v error -f concat -safe 0 -i "$dir/list.txt" -c copy -movflags +faststart "$out"
ffmpeg -y -v error -i "$out" -c:v libx264 -preset medium -crf 24 -maxrate 2600k -bufsize 5200k -pix_fmt yuv420p -movflags +faststart "${out%.mp4}_small.mp4"
ffprobe -v error -show_entries stream=width,height,nb_frames -show_entries format=duration -of default=nw=1 "$out"; ls -lh "$out" "${out%.mp4}_small.mp4" | awk '{print $5, $9}'
