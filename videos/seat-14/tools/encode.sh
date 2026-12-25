# bash tools/encode.sh <framesDir> : frames + mix -> renders/seat-14.mp4
ffmpeg -v error -y -framerate 30 -i "$1/%05d.jpg" -i assets/audio/mix.wav -vf "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" -c:v libx264 -preset medium -crf 17 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 256k -movflags +faststart renders/seat-14.mp4
