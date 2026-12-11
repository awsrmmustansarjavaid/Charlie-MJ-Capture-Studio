#!/usr/bin/env bash
# Builds dist/unpacked, an installable ZIP (manifest.json at its root) and a SHA-256 file.
set -euo pipefail
cd "$(dirname "$0")/.."
VERSION=$(node -p "require('./manifest.json').version")
NAME="Charlie-MJ-Capture-Studio-v${VERSION}.zip"
rm -rf dist
mkdir -p dist/unpacked
cp -R manifest.json ./*.html ./*.js ./*.css assets LICENSE dist/unpacked/
(cd dist/unpacked && zip -qr -X "../${NAME}" .)
(cd dist && sha256sum "${NAME}" > "${NAME}.sha256")
echo "Built dist/${NAME}"
