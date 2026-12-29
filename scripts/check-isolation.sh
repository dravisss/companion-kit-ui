#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
root="$PWD"
tmp="${TMPDIR:-/tmp}/companion-kit-isolation-25"
mkdir "$tmp"
trap 'rm -rf "$tmp"' EXIT
node scripts/package.mjs --isolation
base="$tmp/archives"
(cd "$base" && shasum -a 256 -c SHA256SUMS)
if [[ "${CK_FULL_HOST:-}" == 1 ]]; then
  CK_ARCHIVES="$base" bash scripts/check-host.sh
fi
cp tests/g25-*.mjs "$tmp/"
cp site/public/r/registry.json "$tmp/"
cd "$tmp"
printf '{"private":true,"type":"module"}' > package.json
npm install --ignore-scripts --no-audit --no-fund --prefer-offline --fetch-retries=1 "$base"/companion-kit-{core,react}-*.tgz react@19 react-dom@19 vite@7.3.8
printf '<!doctype html><meta charset="utf-8"><main style="position:relative;height:680px"></main><script type="module" src="./g25-app.mjs"></script>' > index.html
node_modules/.bin/vite build --logLevel error
node "$root/tests/isolation.mjs"
