#!/bin/bash
# Builds the app and plays it on a simulated iPhone. Needs a Mac with Xcode 27 or newer. No Apple account needed.
set -euo pipefail
cd "$(dirname "$0")"; ID=io.github.ali12rezamax.cocoman; mkdir -p shots; rm -f shots/*.png
# On GitHub's Macs, use the newest Xcode 27 or later if there is one.
if [ "$(xcodebuild -version | sed -nE '1s/Xcode ([0-9]+).*/\1/p')" -lt 27 ]; then
  x=$(ls -d /Applications/Xcode_*.app 2>/dev/null | sort -V | tail -1 || true)
  [ -n "$x" ] && export DEVELOPER_DIR="$x/Contents/Developer"
fi
xcodebuild -version; node -v
npm ci --no-audit --no-fund && npm run sync
xcodebuild -project ios/App/App.xcodeproj -scheme App -configuration Debug -sdk iphonesimulator \
  -destination 'generic/platform=iOS Simulator' -derivedDataPath build CODE_SIGNING_ALLOWED=NO -quiet build
list=$(xcrun simctl list devices available)
phone=$(grep -E '^ +iPhone' <<<"$list" | head -1 | grep -oE '[0-9A-F-]{36}')
xcrun simctl bootstatus "$phone" -b
xcrun simctl install "$phone" build/Build/Products/Debug-iphonesimulator/App.app
# A fresh simulated iPhone can be very slow, so the app gets up to 4 minutes to start and draw moving pictures.
fail(){ echo "---- what the app said"; xcrun simctl spawn "$phone" log show --last 5m --style compact --predicate 'process == "App"' 2>/dev/null | grep -iE 'error|fail|exception|⚡️|crash' | tail -25 | cut -c1-300 || true
  echo; echo "==== RESULT: $1"; exit 1; }
for try in 1 2 3 4 5; do xcrun simctl launch "$phone" "$ID" && break; echo "Could not open the app yet, try $try"; [ "$try" = 5 ] && fail "The simulated iPhone could not open the app"; sleep "${PAUSE:-15}"; done
moved=0
for n in $(seq 1 24); do
  sleep "${PAUSE:-10}"; xcrun simctl io "$phone" screenshot shots/2.png 2>/dev/null || { echo "No picture yet"; continue; }
  running=$(xcrun simctl spawn "$phone" launchctl list || true)
  grep -q cocoman <<<"$running" || fail "The app closed by itself"
  # The picture must change several times in a row. The start screen changes only once.
  if [ -f shots/1.png ] && ! cmp -s shots/1.png shots/2.png; then moved=$((moved+1)); else moved=0; fi
  echo "Picture $n, moving: $moved"; [ "$moved" -ge 3 ] && { echo; echo "==== RESULT: The app opened and is moving"; exit 0; }
  cp shots/2.png shots/1.png
done
fail "The picture is not moving"
