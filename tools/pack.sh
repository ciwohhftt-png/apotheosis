#!/usr/bin/env bash
# Bikin zip sumber serah-terima (timpa yang lama). Pakai: bash tools/pack.sh
# Isi mengikuti docs/zip-manifest-20261226.md: TANPA keystore/kredensial,
# node_modules, .git, APK/zip, dan bukti visual bulk docs/render-*.
# Jangan jalankan sebelum final + perintah Leo.
set -e
cd "$(dirname "$0")/.."
OUT=${OUT:-/home/claude/apotheosis-proyek.zip}
rm -f "$OUT"
zip -r -q -X "$OUT" . \
  -x 'web/node_modules/*' -x '.git/*' -x 'app/build/*' -x '.gradle/*' \
  -x 'web/test-out/*' -x '*.DS_Store' \
  -x '*.keystore' -x '*.jks' -x 'keystore.properties' -x '*.pem' -x '*.key' \
  -x '.env*' -x 'private/*' -x '*.apk' -x '*.zip' \
  -x 'docs/render-*/*' -x 'docs/*-shots/*' -x 'docs/bukti-tim/*' \
  -x 'docs/pravex-audit/*' -x 'docs/referensi/*'
echo "$OUT $(du -h "$OUT" | cut -f1) $(unzip -l "$OUT" | tail -1 | awk '{print $2" file"}')"
