#!/bin/bash
# Packs the skill into download/animation-studio.zip, the file people upload in the Claude app.
#   bash docs/pack.sh            write it again after a change under skills/
#   bash docs/pack.sh --check    say whether it is up to date
set -e
cd "$(dirname "$0")/.."; tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
mkdir "$tmp/new" "$tmp/old"
git ls-files -z skills/animation-studio | xargs -0 tar -cf - | tar -xf - -C "$tmp/new"
if [ "$1" = "--check" ]; then
  unzip -q download/animation-studio.zip -d "$tmp/old"
  diff -r "$tmp/new/skills/animation-studio" "$tmp/old/animation-studio" && echo "The zip is up to date." && exit 0
  echo "The zip is older than the skill. Run: bash docs/pack.sh"; exit 1
fi
mkdir -p download; rm -f download/animation-studio.zip
(cd "$tmp/new/skills" && zip -q -r -X "$OLDPWD/download/animation-studio.zip" animation-studio)
ls -lh download/animation-studio.zip | awk '{print $9, $5}'
