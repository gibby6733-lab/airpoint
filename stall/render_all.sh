#!/bin/bash
# renders the eight stages at full size, logs the time of each
cd "$(dirname "$0")"
BLENDER=${BLENDER:-blender}
: > timings.log
for st in 0 1 2 3 4 5 6 7; do
  t0=$(date +%s)
  $BLENDER -b -P stall.py -- --stage $st --out stage-$st.png 2>&1 | grep -e "\[stall\]" -e Error -e Traceback | tee -a render-$st.log
  t1=$(date +%s)
  echo "stage $st wall $((t1-t0)) s" | tee -a timings.log
done
echo ALLSTAGES_DONE | tee -a timings.log
