#!/bin/sh
# Full QC for an episode render:  FPS=30 sh tools/qc_all.sh art/anim/<video>.mp4
# 1) camera/framing check  2) scene audit (rig integrity, hair attachment, feet, joints, face)  3) frame-by-frame video analysis
set -e; cd "$(dirname "$0")/.."; V="$1"; export FPS="${FPS:-30}"
( cd art3d && SHOTS_OUT=/tmp/qc_shots.json LOG_OUT=/tmp/qc_log.json node check_ep4.js | tail -2 && AUDIT_OUT=/tmp/qc_audit.json node audit_ep4.js | tail -5 )
python3 tools/qc_video.py "$V" /tmp/qc_shots.json --fps "$FPS" --out /tmp/qc_video.json | head -12
