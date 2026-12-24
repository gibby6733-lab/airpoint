g=0; for i in 1 2 3; do
ffmpeg -v error -y -i mix.wav -af "highpass=f=28,acompressor=threshold=-18dB:ratio=2:attack=8:release=140,volume=${g}dB,aresample=192000,alimiter=limit=0.82:attack=3:release=60:level=false,aresample=48000" -c:a pcm_s24le master.wav
I=$(ffmpeg -hide_banner -i master.wav -af ebur128=peak=true -f null - 2>&1 | awk '/Summary/{f=1} f&&/I:/{print $2}')
echo "g=$g I=$I"; g=$(python3 -c "print($g+(-14.1-($I)))"); done
ffmpeg -hide_banner -i master.wav -af ebur128=peak=true -f null - 2>&1 | sed -n '/Summary/,$p'
