#!/bin/bash
# 4K60 master. Safe to stop and re-run: finished chunks are skipped. Engine format: X @Nullholt (CC-BY-4.0).
cd "$(dirname "$0")"; PY=${PY:-python3}
HQ=1 OMP_NUM_THREADS=1 $PY render.py 2160x3840 60 1 ../out/master_video.mp4 4 1.0 && ZONES=${ZONES-8289,8529,b=1.5/8530,8591,b=3} ./finish.sh
