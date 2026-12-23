# tools/vo.sh — joins the Fish parts, trims pauses, tempo to hit a target length -> vo/vo.wav
# usage: bash tools/vo.sh <target seconds>   (video length = target + 0.75 s)
T=${1:-79.25}
ls vo/p*.mp3 | sort -V > /tmp/parts.txt
ARGS=""; N=0; IN=""; for f in $(cat /tmp/parts.txt); do ARGS="$ARGS -i $f"; IN="$IN[$N]"; N=$((N+1)); done
ffmpeg -v error -y $ARGS -filter_complex "${IN}concat=n=$N:v=0:a=1,silenceremove=stop_periods=-1:stop_duration=0.13:stop_threshold=-36dB,aresample=44100" /tmp/tight.wav
D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 /tmp/tight.wav)
K=$(python3 -c "print(round($D/$T,4))"); echo "tight $D s, tempo $K"
if ffmpeg -v quiet -filters | grep -q rubberband; then AF="rubberband=tempo=$K:formant=preserved"; else AF="atempo=$K"; fi
ffmpeg -v error -y -i /tmp/tight.wav -af "$AF,aresample=44100" vo/vo.wav
ffprobe -v error -show_entries format=duration -of csv=p=0 vo/vo.wav
