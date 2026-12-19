"""Encode a frame sequence + audio into the delivery file (H.264 yuv420p, AAC stereo, bt709 tags, faststart).
  python3 src/encode.py renders/preview/f_%04d.png renders/audio/film_audio.wav renders/phase3_preview.mp4 [crf]
Frame f is film time f/30 s; the audio is exactly 60.000 s, so -shortest only trims encoder padding."""
import subprocess, sys
frames, audio, out = sys.argv[1:4]
crf = sys.argv[4] if len(sys.argv) > 4 else '18'
cmd = ['ffmpeg', '-y', '-loglevel', 'error', '-framerate', '30', '-i', frames, '-i', audio,
       '-c:v', 'libx264', '-preset', 'medium', '-crf', crf, '-pix_fmt', 'yuv420p',
       '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
       '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-movflags', '+faststart', '-shortest', out]
subprocess.run(cmd, check=True)
print('wrote', out)
