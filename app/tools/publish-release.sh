#!/bin/bash
# Publie dist/MyLatex.dmg (+ paquet de mise à jour) dans une Release GitHub. Usage: tools/publish-release.sh v0.2.0
# Nécessite `gh auth login` et un dépôt GitHub avec remote "origin".
set -euo pipefail
cd "$(dirname "$0")/../.."
TAG="${1:?usage: publish-release.sh vX.Y.Z}"
VERSION="${TAG#v}" app/tools/release.sh
export TAURI_SIGNING_PRIVATE_KEY="${TAURI_SIGNING_PRIVATE_KEY:-$(cat ~/.tauri/mylatex.key)}"
app/tools/update-package.sh "$PWD/dist/MyLatex.app" "$VERSION" "https://github.com/1p0tato1/MyLatex/releases/download/$TAG"
gh release create "$TAG" dist/MyLatex.dmg dist/MyLatex.app.tar.gz dist/latest.json --title "MyLatex $TAG" --notes-file <(sed -n "/^## ${TAG#v}/,/^## /p" CHANGELOG.md | sed '$d')
