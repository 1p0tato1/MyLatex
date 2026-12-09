#!/bin/bash
# Construit dist/MyLatex.app et dist/MyLatex.dmg (installateur). Usage:
#   tools/release.sh dev                  # version de test "MyLatex Dev" (icône rouge, données séparées), relancée aussitôt
#   tools/release.sh                      # signature "ad hoc" (s'ouvre par clic droit → Ouvrir la 1re fois)
#   DEVELOPER_ID="Developer ID Application: Votre Nom (TEAMID)" tools/release.sh        # signature développeur
#   DEVELOPER_ID="..." NOTARY_PROFILE="mylatex-notary" tools/release.sh                   # + notarisation Apple (aucun avertissement)
# Pré-requis notarisation: compte Apple Developer (99 $/an), certificat "Developer ID Application" dans le trousseau, puis une fois:
#   xcrun notarytool store-credentials mylatex-notary --apple-id VOTRE@ID --team-id TEAMID --password MOT_DE_PASSE_SPECIFIQUE_APP
set -euo pipefail
cd "$(dirname "$0")/.."
ROOT="$(cd .. && pwd)"; DIST="$ROOT/dist"; APP="$DIST/MyLatex.app"; VERSION="${VERSION:-0.6.3}"; VERSION="${VERSION#v}"
ID="${DEVELOPER_ID:--}"
NAME="MyLatex"; BUNDLE="app.mylatex.desktop"; DEV=""
if [ "${1:-}" = dev ]; then
  DEV=1; NAME="MyLatex Dev"; BUNDLE="app.mylatex.desktop.dev"; APP="$DIST/$NAME.app"; ID="-"
  export MYLATEX_DEV=1
fi

# la version compilée doit être celle annoncée: le module de mise à jour la compare à latest.json
export TAURI_CONFIG="{\"productName\":\"$NAME\",\"identifier\":\"$BUNDLE\",\"version\":\"$VERSION\"}"
echo "▶ compilation (release)"; (cd src-tauri && MYLATEX_VERSION="$VERSION" cargo build --release)
if [ -n "$DEV" ]; then rm -rf "$APP"; else rm -rf "$DIST"; fi; mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources"
cp src-tauri/target/release/mylatex "$APP/Contents/MacOS/mylatex"
cp "$ROOT/bin/tectonic" "$APP/Contents/Resources/tectonic"
cp -R "$ROOT/bin/seed-cache" "$APP/Contents/Resources/seed-cache"
cp src-tauri/icons/icon.icns "$APP/Contents/Resources/icon.icns"
python3 - "$APP/Contents/Info.plist" "$VERSION" "$NAME" "$BUNDLE" <<'PY'
import plistlib, sys
name, bundle = sys.argv[3:5]
info = {
  "CFBundleName": name, "CFBundleDisplayName": name, "CFBundleExecutable": "mylatex", "CFBundleIconFile": "icon.icns",
  "CFBundleIdentifier": bundle, "CFBundlePackageType": "APPL", "CFBundleInfoDictionaryVersion": "6.0",
  "CFBundleShortVersionString": sys.argv[2], "CFBundleVersion": sys.argv[2], "CFBundleDevelopmentRegion": "en",
  "CFBundleLocalizations": ["en", "fr", "es", "de"], "LSMinimumSystemVersion": "10.15", "NSHighResolutionCapable": True,
  "LSApplicationCategoryType": "public.app-category.productivity",
  "CFBundleDocumentTypes": [{"CFBundleTypeName": "LaTeX document", "CFBundleTypeExtensions": ["tex"], "CFBundleTypeIconFile": "icon.icns", "CFBundleTypeRole": "Editor", "LSHandlerRank": "Alternate"}],
}
if bundle.endswith(".dev"): del info["CFBundleDocumentTypes"]  # les .tex restent à la version installée
plistlib.dump(info, open(sys.argv[1], "wb"))
PY

# icône rouge pour la version de test (canaux rouge/bleu échangés)
[ -n "$DEV" ] && python3 -c 'import sys; from PIL import Image; r,g,b,a = Image.open("src-tauri/icons/icon.png").convert("RGBA").split(); Image.merge("RGBA",(b,g,r,a)).save(sys.argv[1])' "$APP/Contents/Resources/icon.icns"

echo "▶ signature: $ID"
OPTS=(--force --timestamp); [ "$ID" != "-" ] && OPTS+=(--options runtime)
codesign "${OPTS[@]}" -s "$ID" "$APP/Contents/Resources/tectonic"
codesign "${OPTS[@]}" -s "$ID" "$APP"
codesign --verify --deep --strict "$APP" && echo "  signature valide"

if [ -n "$DEV" ]; then
  # ferme uniquement la version de test (repérée par son chemin), poliment, puis relance
  for pid in $(pgrep -f "$NAME.app/Contents/MacOS/" || true); do
    osascript -l JavaScript -e "ObjC.import('AppKit'); \$.NSRunningApplication.runningApplicationWithProcessIdentifier($pid).terminate" >/dev/null
    while kill -0 "$pid" 2>/dev/null; do sleep 0.5; done
  done
  open "$APP"; echo "✔ $APP"; exit 0
fi

echo "▶ image disque"
STAGE="$(mktemp -d)"; cp -R "$APP" "$STAGE/"; ln -s /Applications "$STAGE/Applications"
hdiutil create -volname "MyLatex" -srcfolder "$STAGE" -ov -format UDZO "$DIST/MyLatex.dmg" >/dev/null
rm -rf "$STAGE"
[ "$ID" != "-" ] && codesign --force --timestamp -s "$ID" "$DIST/MyLatex.dmg"

if [ "$ID" != "-" ] && [ -n "${NOTARY_PROFILE:-}" ]; then
  echo "▶ notarisation (quelques minutes)"
  xcrun notarytool submit "$DIST/MyLatex.dmg" --keychain-profile "$NOTARY_PROFILE" --wait
  xcrun stapler staple "$DIST/MyLatex.dmg"
else
  echo "ℹ non notarisé: au premier lancement, clic droit sur MyLatex → Ouvrir (ou Réglages Système → Confidentialité et sécurité → Ouvrir quand même)."
fi
echo "✔ $DIST/MyLatex.dmg ($(du -h "$DIST/MyLatex.dmg" | cut -f1))"
