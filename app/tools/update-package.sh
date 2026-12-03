#!/bin/bash
# Paquet de mise à jour intégrée: MyLatex.app.tar.gz signé + latest.json, à côté de l'app.
# Usage: tools/update-package.sh /chemin/dist/MyLatex.app 0.6.0 https://github.com/1p0tato1/MyLatex/releases/download/v0.6.0
# Clé privée: TAURI_SIGNING_PRIVATE_KEY (contenu de la clé); sans elle le script échoue.
set -euo pipefail
cd "$(dirname "$0")/.."
APP="$1"; VERSION="${2#v}"; URL="$3"; DIST="$(dirname "$APP")"; TAR="$DIST/MyLatex.app.tar.gz"
: "${TAURI_SIGNING_PRIVATE_KEY:?clé de signature absente}"
export TAURI_SIGNING_PRIVATE_KEY_PASSWORD="${TAURI_SIGNING_PRIVATE_KEY_PASSWORD:-}"
COPYFILE_DISABLE=1 tar -czf "$TAR" -C "$DIST" "$(basename "$APP")"
npx tauri signer sign "$TAR" >/dev/null
python3 - "$TAR.sig" "$VERSION" "$URL/MyLatex.app.tar.gz" "$DIST/latest.json" <<'PY'
import json, sys, datetime
sig, version, url, out = sys.argv[1:]
now = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
json.dump({"version": version, "pub_date": now, "platforms": {"darwin-aarch64": {"signature": open(sig).read().strip(), "url": url}}}, open(out, "w"), indent=2)
PY
echo "✔ $TAR + latest.json ($VERSION)"
