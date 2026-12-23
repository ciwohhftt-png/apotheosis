#!/usr/bin/env bash
# Bikin APK debug TANPA Gradle / Android SDK (untuk sandbox Claude; CI GitHub tetap jalan seperti biasa).
# Pakai: bash tools/build-apk.sh   -> APK di $OUT (bawaan /home/claude/apotheosis-v<versi>.apk)
# Butuh: apt (root) dan akses GitHub (sekali, untuk android.jar).
# Alur: build web -> aapt2 -> javac (Java 8) -> dx -> zipalign -> apksigner.
# PENTING: kode Java TIDAK boleh pakai lambda (->) atau method reference (::): dx tidak bisa mengubahnya.
set -euo pipefail
cd "$(dirname "$0")/.."
CACHE=${CACHE:-/tmp/apo-tools}
mkdir -p "$CACHE"
DX=$(command -v dalvik-exchange || command -v dx || true)

need=""
for c in javac aapt2 zipalign apksigner zip curl; do command -v $c >/dev/null || need=1; done
if [ -n "$need" ] || [ -z "$DX" ]; then
  echo "== pasang alat (sekali saja)"
  pk="aapt zipalign apksigner dalvik-exchange zip curl"
  command -v javac >/dev/null || pk="$pk openjdk-17-jdk-headless"
  { apt-get update -qq && apt-get install -y -qq $pk; } >"$CACHE/apt.log" 2>&1 || { tail -5 "$CACHE/apt.log"; exit 1; }
  DX=$(command -v dalvik-exchange || command -v dx)
fi
JAR=$CACHE/android-34.jar
[ -s "$JAR" ] || { curl -fsSL -o "$JAR.part" https://raw.githubusercontent.com/Sable/android-platforms/master/android-34/android.jar && mv "$JAR.part" "$JAR"; }

val() { sed -nE "s/^[[:space:]]*$1[[:space:]]+['\"]?([^'\"[:space:]]+)['\"]?.*/\1/p" app/build.gradle | head -1; }
CODE=$(val versionCode); NAME=$(val versionName); MIN=$(val minSdk); TARGET=$(val targetSdk)
[ -n "$CODE" ] && [ -n "$NAME" ] && [ -n "$MIN" ] && [ -n "$TARGET" ] || { echo "versi tidak terbaca dari app/build.gradle"; exit 1; }
OUT=${OUT:-/home/claude/apotheosis-v$NAME.apk}
W=$(mktemp -d); trap 'rm -rf "$W"' EXIT
mkdir -p "$W/cls" "$W/gen" "$W/dex" "$W/test"
quiet() { "$@" >"$W/log" 2>&1 || { grep -v "Picked up" "$W/log" | tail -20; exit 1; }; }

echo "== build web"
cd web
[ -d node_modules ] || quiet npm ci --no-audit --no-fund
quiet npx tsc --noEmit
quiet npm run build
cd ..

echo "== resource + aset"
quiet aapt2 compile --dir app/src/main/res -o "$W/res.zip"
sed 's#<manifest #<manifest package="id.apotheosis.app" #' app/src/main/AndroidManifest.xml >"$W/AndroidManifest.xml"
quiet aapt2 link -I "$JAR" --manifest "$W/AndroidManifest.xml" -A app/src/main/assets \
  --min-sdk-version "$MIN" --target-sdk-version "$TARGET" --version-code "$CODE" --version-name "$NAME" \
  --debug-mode --java "$W/gen" -o "$W/base.apk" "$W/res.zip"

echo "== java"
quiet javac -encoding utf-8 --release 8 -cp "$JAR" -d "$W/cls" app/src/main/java/id/apotheosis/app/*.java $(find "$W/gen" -name '*.java')
quiet "$DX" --dex --min-sdk-version="$MIN" --output="$W/dex/classes.dex" "$W/cls"
if grep -aq LambdaMetafactory "$W/dex/classes.dex"; then echo "GAGAL: ada lambda/method reference di kode Java"; exit 1; fi

echo "== tes Gateway"
quiet javac -encoding utf-8 -cp "$W/cls" -d "$W/test" tools/gateway-test/GatewayTest.java
quiet keytool -genkeypair -keystore "$W/t.p12" -storetype PKCS12 -storepass changeit -keypass changeit -alias t -keyalg RSA -keysize 2048 -validity 2 -dname "CN=127.0.0.1" -ext "san=ip:127.0.0.1"
quiet java -Dtest.ks="$W/t.p12" -cp "$W/test:$W/cls" id.apotheosis.app.GatewayTest
grep -v "Picked up" "$W/log" | tail -1

echo "== kemas + tanda tangan"
( cd "$W/dex" && zip -q "$W/base.apk" classes.dex )
zipalign -f -p 4 "$W/base.apk" "$W/aligned.apk"
quiet apksigner sign --ks app/debug.keystore --ks-key-alias androiddebugkey --ks-pass pass:android --key-pass pass:android \
  --v4-signing-enabled false --out "$OUT" "$W/aligned.apk"
quiet apksigner verify "$OUT"
want=$(find app/src/main/assets -type f | wc -l); got=$(unzip -Z1 "$OUT" | grep -c '^assets/.*[^/]$')
[ "$want" = "$got" ] || { echo "GAGAL: aset di APK $got, di proyek $want"; exit 1; }
echo "OK $OUT  versi $NAME ($CODE)  $(du -h "$OUT" | cut -f1)  aset $got"
