# usage: bash tools/render.sh <framesDir> <out.mp4> [workers]
N=${3:-3}; for i in $(seq 0 $((N-1))); do node tools/render.cjs "$1" $i $N & done; wait
ffmpeg -v error -y -framerate 30 -i "$1/%05d.jpg" -i assets/audio/mix.wav -c:v libx264 -preset slow -crf 17 -pix_fmt yuv420p -color_primaries bt709 -color_trc bt709 -colorspace bt709 -vf "scale=out_color_matrix=bt709:out_range=tv" -c:a aac -b:a 256k -shortest -movflags +faststart "$2" && ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate:format=duration,size -of default=nw=1 "$2"
