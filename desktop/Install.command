#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
arch=x64
if [[ "$(/usr/sbin/sysctl -n hw.optional.arm64 2>/dev/null || echo 0)" = 1 ]]; then arch=arm64; fi
base="$HOME/Applications"
mkdir -p "$base"
dest="$base/Deal of Tempations 12.4.1.app"
if [[ -e "$dest" ]]; then /usr/bin/open "$dest"; exit 0; fi
work=$(mktemp -d "$base/.deal-install.XXXXXX")
echo "Εγκατάσταση Deal of Tempations για $arch…"
(cd Runtime && /usr/bin/shasum -a 256 -c SHA256SUMS)
/usr/bin/ditto -x -k "Runtime/$arch.zip" "$work"
app="$work/Electron.app"
resources="$app/Contents/Resources"
mkdir -p "$resources/app"
if [[ -f "$resources/default_app.asar" ]]; then mv "$resources/default_app.asar" "$work/"; fi
/usr/bin/tar -xzf Runtime/game.tgz -C "$resources/app"
/usr/bin/tar -xzf Runtime/postgres.tgz -C "$resources/app"
/bin/cp "Runtime/ffmpeg-$arch" "$resources/app/ffmpeg"
chmod +x "$resources/app/ffmpeg" "$resources/app/postgres/bin/"*
plist="$app/Contents/Info.plist"
/usr/libexec/PlistBuddy -c 'Set :CFBundleIdentifier gr.dealoftempations.desktop' "$plist"
/usr/libexec/PlistBuddy -c 'Set :CFBundleName Deal of Tempations' "$plist"
/usr/libexec/PlistBuddy -c 'Set :CFBundleShortVersionString 12.4.1' "$plist"
/usr/bin/codesign --force --sign - "$app"
mv "$app" "$dest"
echo "Έτοιμο. Η πρώτη εκκίνηση δημιουργεί την τοπική βάση."
/usr/bin/open "$dest"
