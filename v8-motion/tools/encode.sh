#!/usr/bin/env bash
# Encode frames + synthesised audio to the delivery spec, then verify with ffprobe.
set -euo pipefail
cd "$(dirname "$0")/.."
OUT=out/V8_The_Art_of_Motion.mp4
ffmpeg -y -loglevel error -framerate 30 -start_number 0 -i out/frames/f_%04d.png -i out/audio.wav \
  -vf "scale=1080:1920:out_color_matrix=bt709:out_range=tv,format=yuv420p" -frames:v 1800 \
  -c:v libx264 -profile:v high -preset slow -crf 14 -r 30 -g 30 \
  -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv \
  -c:a aac -b:a 256k -ar 48000 -ac 2 -t 60 -movflags +faststart "$OUT"
echo "--- ffprobe"
ffprobe -v error -count_frames -show_entries stream=codec_name,codec_type,width,height,pix_fmt,r_frame_rate,avg_frame_rate,nb_read_frames,duration,sample_rate,channels,bit_rate,color_space -of default=nw=1 "$OUT"
ls -la "$OUT"
