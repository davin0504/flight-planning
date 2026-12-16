#!/bin/bash
# Builds "Flight Planning.app" for macOS into ../dist. Needs only Apple's Command Line Tools.
set -euo pipefail
cd "$(dirname "$0")"
OUT="$(cd .. && pwd)/dist"
WORK=$(mktemp -d)   # build outside Desktop/iCloud folders, whose file attributes block signing
APP="$WORK/Flight Planning.app"
mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources/web"

# 1. The page, with its libraries loaded from inside the app instead of the internet
sed -e 's#https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js#three.min.js#' \
    -e 's#https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js#xlsx.full.min.js#' \
    -e 's#https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js#jspdf.umd.min.js#' \
    -e 's#https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.8.2/jspdf.plugin.autotable.min.js#jspdf.plugin.autotable.min.js#' \
    ../index.html > "$APP/Contents/Resources/web/index.html"
if grep -q 'cdnjs.cloudflare.com' "$APP/Contents/Resources/web/index.html"; then echo "A library link was not replaced" >&2; exit 1; fi
cp vendor/*.js "$APP/Contents/Resources/web/"

# 2. The program
swiftc -swift-version 5 -O -target arm64-apple-macos12.0 main.swift -o "$APP/Contents/MacOS/FlightPlanning-arm64"
swiftc -swift-version 5 -O -target x86_64-apple-macos12.0 main.swift -o "$APP/Contents/MacOS/FlightPlanning-x86_64"
lipo -create "$APP/Contents/MacOS/FlightPlanning-arm64" "$APP/Contents/MacOS/FlightPlanning-x86_64" -output "$APP/Contents/MacOS/FlightPlanning"
rm "$APP/Contents/MacOS/FlightPlanning-arm64" "$APP/Contents/MacOS/FlightPlanning-x86_64"

# 3. Icon
TMP=$(mktemp -d); swift icon.swift "$TMP/icon.png"
mkdir "$TMP/AppIcon.iconset"
for sz in 16 32 128 256 512; do
  sips -z $sz $sz "$TMP/icon.png" --out "$TMP/AppIcon.iconset/icon_${sz}x${sz}.png" >/dev/null
  sips -z $((sz*2)) $((sz*2)) "$TMP/icon.png" --out "$TMP/AppIcon.iconset/icon_${sz}x${sz}@2x.png" >/dev/null
done
iconutil -c icns "$TMP/AppIcon.iconset" -o "$APP/Contents/Resources/AppIcon.icns"
rm -rf "$TMP"

# 4. App description
cp Info.plist "$APP/Contents/Info.plist"

# 5. Local (ad-hoc) signature so macOS will run it on this Mac
xattr -cr "$APP"
codesign --force --deep --sign - "$APP"
codesign --verify --strict "$APP"
mkdir -p "$OUT"; rm -rf "$OUT/Flight Planning.app"
ditto --norsrc --noextattr "$APP" "$OUT/Flight Planning.app"
rm -rf "$WORK"
echo "Built: $OUT/Flight Planning.app"
