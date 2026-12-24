#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
root=$PWD
tools="${RUNE_TOOLS:-/tmp/rune-tools}/usr"
jars="$tools/share/java"
export PATH="$tools/bin:$PATH"
export LD_LIBRARY_PATH="$tools/lib/x86_64-linux-gnu/android:$tools/lib/x86_64-linux-gnu${LD_LIBRARY_PATH:+:$LD_LIBRARY_PATH}"
jar="$jars/com.android.android-23.jar"
test -e "$jar" || { echo "See native/README.md to prepare RUNE_TOOLS"; exit 1; }
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
mkdir -p "$work"/{assets,res/drawable-nodpi,classes}
cp ../RuneBridge.html "$work/assets/"
cp ../icon.png "$work/res/drawable-nodpi/"
cd "$work"
ln -s /usr/lib/p7zip/7z.so "$work/lib7z.so"
export LD_LIBRARY_PATH="$work:$tools/lib:$LD_LIBRARY_PATH"
javac --release 7 -Xlint:-options -cp "$jar" -d classes "$root/android/GameActivity.java"
java -cp "$jars/com.android.dx.jar" com.android.dx.command.Main --dex --output=classes.dex classes
aapt package -M "$root/android/AndroidManifest.xml" -S res -A assets -I "$jar" -F unsigned.apk
aapt add unsigned.apk classes.dex
zipalign -f 4 unsigned.apk aligned.apk
keytool -genkeypair -keystore ephemeral.jks -alias runedebug -keyalg RSA -keysize 2048 -validity 365 -storepass android -keypass android -dname 'CN=RuneBridge Debug' -noprompt
signer() { java -cp "$jars/apksigner.jar:$jars/apksig.jar" com.android.apksigner.ApkSignerTool "$@"; }
signer sign --ks ephemeral.jks --ks-pass pass:android --out debug.apk aligned.apk
signer verify --verbose debug.apk
unzip -p debug.apk assets/RuneBridge.html | cmp - assets/RuneBridge.html
aapt dump badging debug.apk | grep -E 'package:|launchable-activity|targetSdkVersion|sdkVersion'
cp debug.apk "$root/RuneBridge-debug.apk"
