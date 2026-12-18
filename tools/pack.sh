#!/usr/bin/env bash
# Bikin zip serah-terima (timpa yang lama). Pakai: bash tools/pack.sh
set -e
cd "$(dirname "$0")/.."
OUT=${OUT:-/home/claude/apotheosis-proyek.zip}
rm -f "$OUT"
zip -r -q -X "$OUT" . -x 'web/node_modules/*' -x '.git/*' -x 'app/build/*' -x '.gradle/*' -x 'web/test-out/*' -x '*.DS_Store'
echo "$OUT $(du -h "$OUT" | cut -f1) $(unzip -l "$OUT" | tail -1 | awk '{print $2" file"}')"
