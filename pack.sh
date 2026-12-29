#!/usr/bin/env bash
# Prepares the game files for the app and makes the signed update that players download.
# Usage: KEY_PASSWORD=... ./pack.sh [font.ttf]
set -euo pipefail
cd "$(dirname "$0")"
ver=$(sed -n "s/.*GAME_VERSION = '\([0-9.]*\)'.*/\1/p" game/version.js)
notes=$(sed -n "s/.*GAME_NOTES = '\(.*\)';.*/\1/p" game/version.js | sed 's/\\/\\\\/g')
shell=$(sed -n 's/.*name="shell">\([0-9]*\)<.*/\1/p' android/app/src/main/res/values/values.xml)
rm -rf build && mkdir -p build/assets/game build/out
cp game/* build/assets/game/
printf '%s\n' "$ver" > build/assets/game/VERSION
if [ -n "${1:-}" ]; then # carry the pixel font inside the app so it also works offline
  cp "$1" build/assets/game/jersey10.ttf
  sed -i -e '/fonts.gstatic.com/d' -e "s#<link href=\"https://fonts.googleapis.com[^>]*>#<style>@font-face{font-family:'Jersey 10';src:url(jersey10.ttf)}</style>#" build/assets/game/index.html
fi
(cd build/assets/game && zip -q -X -r ../../out/game.zip .)
( umask 077; openssl pkcs12 -in android/signing.p12 -passin env:KEY_PASSWORD -nodes -nocerts 2>/dev/null | openssl pkey -out build/key.pem )
openssl dgst -sha256 -sign build/key.pem -out build/out/game.zip.sig build/out/game.zip
rm -f build/key.pem
mb=$(awk -v b="$(wc -c < build/out/game.zip)" 'BEGIN{printf "%.1f", b/1048576 < 0.1 ? 0.1 : b/1048576}')
printf 'version=%s\nshell=%s\nmb=%s\nnotes=%s\n' "$ver" "$shell" "$mb" "$notes" > build/out/update.properties
echo "$ver"
