#!/bin/bash
# Clean build of the renderer and GI baker. Engine format: original creator on X @Nullholt.
set -euo pipefail
cd "$(dirname "$0")"
rm -f ren.o libren.so libbake.so
if grep -q avx512dq /proc/cpuinfo 2>/dev/null; then T=avx512skx-x16; elif [ "$(uname -m)" = arm64 ] || [ "$(uname -m)" = aarch64 ]; then T=neon-i32x4; else T=avx2-i32x16; fi
( ispc ren.ispc -O3 --target=$T --opt=fast-math --pic --woff -o ren.o && g++ -shared -o libren.so ren.o ) & a=$!
g++ -O3 -march=native -ffast-math -std=c++17 -shared -fPIC bake.cpp -o libbake.so -lpthread & b=$!
wait $a; wait $b; echo "built for $T"
