#!/usr/bin/env bash
# Build an installable extension ZIP with manifest.json at its root.
# Source documentation and development tooling remain in the GitHub repository.
set -euo pipefail
cd "$(dirname "$0")/.."
VERSION=$(node -p "JSON.parse(require('node:fs').readFileSync('manifest.json','utf8')).version")
NAME="Charlie-MJ-Capture-Studio-v${VERSION}.zip"
rm -rf dist
mkdir -p dist/unpacked
cp manifest.json ./*.html ./*.js ./*.css LICENSE dist/unpacked/
cp -R assets src dist/unpacked/
(cd dist/unpacked && zip -qr -X "../${NAME}" .)
if command -v sha256sum >/dev/null 2>&1; then
  (cd dist && sha256sum "${NAME}" > "${NAME}.sha256")
else
  (cd dist && shasum -a 256 "${NAME}" > "${NAME}.sha256")
fi
echo "Built dist/${NAME}"
