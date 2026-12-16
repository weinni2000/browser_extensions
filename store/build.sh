#!/bin/sh
# Builds the upload zip and the store images for click-counter.
#   dist/click-counter-<version>.zip
#   store/images/screenshot-1-record.png   (1280x800)
#   store/images/screenshot-2-runs.png     (1280x800)
#   store/images/promo-small-440x280.png
set -eu

ROOT=$(cd "$(dirname "$0")/.." && pwd)
EXT="$ROOT/click-counter"
SHOTS="$ROOT/store/shots"
OUT="$ROOT/store/images"
CHROME=${CHROME:-"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"}

VERSION=$(python3 -c "import json,sys; print(json.load(open(sys.argv[1]))['version'])" "$EXT/manifest.json")

# --- zip ---------------------------------------------------------------------
mkdir -p "$ROOT/dist"
ZIP="$ROOT/dist/click-counter-$VERSION.zip"
rm -f "$ZIP"
(cd "$EXT" && zip -qr "$ZIP" . -x '.DS_Store' '*/.DS_Store' 'icons/icon.svg')
echo "zip:  $ZIP"

# --- images ------------------------------------------------------------------
# popup-stub.html = the real popup.html with the fake chrome API loaded first.
sed -e 's#<script src="popup.js"></script>#<script src="chrome-stub.js"></script><script src="../../click-counter/popup.js"></script>#' \
  "$EXT/popup.html" > "$SHOTS/popup-stub.html"

mkdir -p "$OUT"
shoot() { # html  output  width  height
  "$CHROME" --headless=new --disable-gpu --hide-scrollbars --allow-file-access-from-files \
    --force-device-scale-factor=1 --virtual-time-budget=3000 \
    --window-size="$3,$4" --screenshot="$OUT/$2" "file://$SHOTS/$1" >/dev/null 2>&1
  echo "img:  $OUT/$2"
}
shoot shot1-record.html screenshot-1-record.png 1280 800
shoot shot2-runs.html   screenshot-2-runs.png   1280 800
shoot promo-small.html  promo-small-440x280.png 440 280

rm -f "$SHOTS/popup-stub.html"
