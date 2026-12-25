#!/usr/bin/env bash
# Run in an episode folder: link the kit, make index.html, bundle.
set -e; K=$(cd "$(dirname "$0")" && pwd); mkdir -p proj/assets proj/src audio/sfx seg
for f in "$K"/src/*.js; do ln -sf "$f" proj/src/; done
python3 - "$K" <<'P'
import json,re,sys
h=open(sys.argv[1]+'/index.html').read();c=json.load(open('cfg.json'));d=float(re.search(r'DUR=([\d.]+)',open('proj/src/words.js').read())[1])
open('proj/index.html','w').write(h.replace('TITLE',c['title']).replace('data-duration="0"',f'data-duration="{int(d*30)/30:.2f}"'))
P
cp "$K"/../node_modules/gsap/dist/gsap.min.js "$K"/../node_modules/@fontsource/fredoka/files/fredoka-latin-700-normal.woff2 proj/assets/
NODE_PATH="$K/../node_modules" npx --prefix "$K/.." esbuild proj/src/main.js --bundle --preserve-symlinks --minify --format=iife --outfile=proj/assets/app.js --log-level=warning
