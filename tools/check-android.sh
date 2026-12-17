#!/usr/bin/env bash
# Cek sisi Android tanpa Gradle/SDK: javac vs android.jar (API 34), aapt2 link (manifest + res), tes JVM Gateway.
# Butuh: JDK 17+ (javac), aapt2 (apt install aapt), curl. android.jar diunduh sekali ke /tmp.
set -euo pipefail
cd "$(dirname "$0")/.."
JAR=${ANDROID_JAR:-/tmp/android-34.jar}
[ -s "$JAR" ] || curl -sSL -o "$JAR" https://raw.githubusercontent.com/Sable/android-platforms/master/android-34/android.jar
W=$(mktemp -d)
SRC=app/src/main/java/id/apotheosis/app
# android.* dicek terhadap android.jar (API 34); lambda didesugar D8 di Gradle, jadi java.* memakai JDK
javac --release 17 -Xlint:all,-deprecation -cp "$JAR" -d "$W/cls" $SRC/*.java
aapt2 compile --dir app/src/main/res -o "$W/res.zip"
sed 's#<manifest #<manifest package="id.apotheosis.app" #' app/src/main/AndroidManifest.xml > "$W/AndroidManifest.xml"
aapt2 link -I "$JAR" --manifest "$W/AndroidManifest.xml" --min-sdk-version 26 --target-sdk-version 34 -o "$W/out.apk" "$W/res.zip"
javac -d "$W/test" $SRC/Gateway.java tools/gateway-test/GatewayTest.java
java -cp "$W/test" id.apotheosis.app.GatewayTest
echo "CEK ANDROID OK"
