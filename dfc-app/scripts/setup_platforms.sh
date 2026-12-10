#!/usr/bin/env bash
# One-shot DFC platform setup: generates Android & iOS runners and applies
# 120 Hz ProMotion / Impeller, GPS permissions, minSdk 23, and native DFC icons/splash.
set -euo pipefail
cd "$(dirname "$0")/.."

FLUTTER_BIN="${FLUTTER_BIN:-$(command -v flutter || echo "$HOME/dev/flutter/bin/flutter")}"

"$FLUTTER_BIN" create . --org pk.dfc --project-name dfc_app --platforms=android,ios
"$FLUTTER_BIN" pub get

# ---------- Android ----------
MANIFEST="android/app/src/main/AndroidManifest.xml"
if ! grep -q ACCESS_FINE_LOCATION "$MANIFEST"; then
  sed -i 's#<application#<uses-permission android:name="android.permission.INTERNET"/>\n    <uses-permission android:name="android.permission.ACCESS_FINE_LOCATION"/>\n    <uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION"/>\n    <uses-permission android:name="android.permission.VIBRATE"/>\n    <queries>\n        <intent><action android:name="android.intent.action.DIAL"/><data android:scheme="tel"/></intent>\n        <intent><action android:name="android.intent.action.VIEW"/><data android:scheme="https"/></intent>\n    </queries>\n    <application#' "$MANIFEST"
  sed -i 's#<application#<application android:usesCleartextTraffic="true"#' "$MANIFEST"
fi

# Enable Impeller renderer (eliminates shader-compile jank at 90/120 Hz)
if ! grep -q EnableImpeller "$MANIFEST"; then
  sed -i 's#</application>#    <meta-data android:name="io.flutter.embedding.android.EnableImpeller" android:value="true"/>\n    </application>#' "$MANIFEST"
fi

# Android 6.0+ (minSdk 23 required for geolocator & modern display modes)
GRADLE=$(ls android/app/build.gradle* | head -1)
sed -i 's/minSdk = flutter.minSdkVersion/minSdk = 23/; s/minSdkVersion flutter.minSdkVersion/minSdkVersion 23/' "$GRADLE"

# ---------- iOS ----------
PLIST="ios/Runner/Info.plist"
if ! grep -q NSLocationWhenInUseUsageDescription "$PLIST"; then
  python3 - <<'PY'
p = "ios/Runner/Info.plist"
s = open(p, encoding="utf-8").read()
insert = """\t<key>NSLocationWhenInUseUsageDescription</key>
\t<string>DFC uses your location to connect you to the nearest branch and guide riders to your door.</string>
\t<key>LSApplicationQueriesSchemes</key>
\t<array>
\t\t<string>tel</string>
\t\t<string>https</string>
\t</array>
"""
s = s.replace("</dict>\n</plist>", insert + "</dict>\n</plist>", 1)
open(p, "w", encoding="utf-8").write(s)
PY
fi

# iPhone ProMotion 120 Hz unlock (without this key iPhone Pro caps Flutter at 60 Hz!)
if ! grep -q CADisableMinimumFrameDurationOnPhone "$PLIST"; then
  python3 - <<'PY'
p = "ios/Runner/Info.plist"
s = open(p, encoding="utf-8").read()
insert = """\t<key>CADisableMinimumFrameDurationOnPhone</key>
\t<true/>
"""
s = s.replace("</dict>\n</plist>", insert + "</dict>\n</plist>", 1)
open(p, "w", encoding="utf-8").write(s)
PY
fi

# ---------- Install Native DFC App Icons & Splash ----------
python3 scripts/install_native_branding.py

echo "Platform setup complete (Android 120Hz Impeller + iOS 120Hz ProMotion + Native DFC Icons & Splash)!"
