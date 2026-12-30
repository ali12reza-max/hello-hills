#!/bin/bash
# Builds the app and plays it on a simulated iPhone. Needs a Mac with Xcode 27 or newer. No Apple account needed.
set -euo pipefail
cd "$(dirname "$0")"; ID=io.github.ali12rezamax.runflyjump; mkdir -p shots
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
xcrun simctl launch "$phone" "$ID"
sleep 25; xcrun simctl io "$phone" screenshot shots/1.png
sleep 3; xcrun simctl io "$phone" screenshot shots/2.png
running=$(xcrun simctl spawn "$phone" launchctl list)
grep -q runflyjump <<<"$running" || { echo "The app closed by itself"; exit 1; }
if cmp -s shots/1.png shots/2.png; then echo "The picture is not moving"; exit 1; fi
echo "The app opened and is moving"
