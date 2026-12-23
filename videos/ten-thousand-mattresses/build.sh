#!/usr/bin/env bash
set -e; cd "$(dirname "$0")"
mkdir -p proj/assets
cp node_modules/gsap/dist/gsap.min.js proj/assets/
cp node_modules/@fontsource/fredoka/files/fredoka-latin-700-normal.woff2 proj/assets/
npx esbuild proj/src/main.js --bundle --minify --format=iife --outfile=proj/assets/app.js --log-level=warning
