#!/bin/bash
# free cinematic post: bloom + film grain + colour grade.  post.sh in.mp4 out.mp4
ffmpeg -y -loglevel error -i "$1" -filter_complex "[0:v]split[a][b];[b]scale=480:270,gblur=sigma=4,scale=1920:1080:flags=bicubic[bl];[a][bl]blend=all_mode=screen:all_opacity=0.12,colorbalance=bs=0.02:rh=0.03:bh=-0.02,eq=contrast=1.05:saturation=1.04,noise=alls=5:allf=t,format=yuv420p[v]" -map "[v]" -map 0:a? -c:v libx264 -crf 24 -preset medium -maxrate 4500k -bufsize 9M -c:a copy "$2"
