#!/usr/bin/env bash
# Run Daily Keruv on an iPhone from a Mac, with a free Apple ID (no paid developer account).
#
#   scripts/iphone.sh            # install the real app (Release) on a USB-connected iPhone
#   scripts/iphone.sh dev        # debug build that live-reloads from this Mac while you develop
#   scripts/iphone.sh go         # no build: open in the Expo Go app (same Wi-Fi), add --tunnel if needed
#
# Extra arguments are passed to Expo, e.g. scripts/iphone.sh release --device "Partner's iPhone".
# Free-account installs expire after 7 days: run this again (data on the phone is kept).
# Full guide: docs/IPHONE.md
set -eo pipefail  # no -u: macOS bash 3.2 treats empty "$@" arrays as unbound
cd "$(git rev-parse --show-toplevel)"

mode="${1:-release}"; [ $# -gt 0 ] && shift
# Let Expo ask which iPhone to use, unless the caller named one with --device.
device_args=(--device); for a in "$@"; do [ "$a" = "--device" ] && device_args=(); done

say() { printf '\n\033[1;34m▸ %s\033[0m\n' "$*"; }
die() { printf '\n\033[1;31m✗ %s\033[0m\n' "$*" >&2; exit 1; }

[ "$(uname)" = "Darwin" ] || [ "$mode" = "go" ] || die "Building for iPhone needs a Mac with Xcode. (Expo Go works anywhere: scripts/iphone.sh go)"

say "Checking tools"
node -e 'process.exit(+process.versions.node.split(".")[0] < 20)' || die "Node 20 or newer is needed (https://nodejs.org or: brew install node)."
if [ "$mode" != "go" ]; then
  xcodebuild -version >/dev/null 2>&1 || die "Xcode is not set up. Install it from the App Store, open it once, then run: sudo xcode-select -s /Applications/Xcode.app"
  command -v pod >/dev/null 2>&1 || die "CocoaPods is missing. Install it with: brew install cocoapods"
  echo "  $(xcodebuild -version | head -1), CocoaPods $(pod --version)"
fi

if [ ! -d node_modules ] || [ package-lock.json -nt node_modules/.package-lock.json ]; then
  say "Installing JavaScript packages"
  npm ci
fi

if [ -f .env ]; then
  echo "  .env found: partner sync (Supabase) will be built in."
else
  echo "  No .env: the app runs solo, without partner sync. See .env.example and docs/IPHONE.md."
fi

case "$mode" in
  release)
    say "Building the app and installing it on your iPhone (first build takes ~10 min)"
    echo "  Plug the iPhone in with a cable, unlock it, and tap 'Trust' if asked."
    echo "  When asked for a signing team, pick your 'Personal Team' (your Apple ID)."
    npx expo run:ios "${device_args[@]}" --configuration Release "$@"
    say "Installed. If it won't open: Settings → General → VPN & Device Management → trust your Apple ID."
    echo "  It expires in 7 days; then run 'npm run iphone' again (your data is kept)."
    ;;
  dev)
    say "Building a debug app that loads code live from this Mac"
    npx expo run:ios "${device_args[@]}" "$@"
    ;;
  go)
    say "Starting Expo for the Expo Go app. Scan the QR code with the iPhone camera."
    npx expo start "$@"
    ;;
  *) die "Unknown mode '$mode'. Use: release | dev | go" ;;
esac
