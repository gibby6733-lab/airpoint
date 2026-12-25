#!/usr/bin/env bash
# Run in an episode folder: mix, master, then list any words hidden by sound effects (want []).
K=$(cd "$(dirname "$0")" && pwd); cd audio && python3 "$K/audio/mix.py" && bash "$K/audio/master.sh" && python3 "$K/audio/mask.py"
