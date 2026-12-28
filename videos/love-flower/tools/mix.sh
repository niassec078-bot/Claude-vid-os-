# tools/mix.sh — voice (+0.15 s) + piano bed at 16 % with a fade-out, loudness -14 LUFS -> assets/audio/mix.wav
# usage: bash tools/mix.sh   (reads DUR from tools/timing.json)
DUR=$(python3 -c "import json;print(json.load(open('tools/timing.json'))['DUR'])")
FADE=$(python3 -c "print(round($DUR-1.5,2))")
ffmpeg -v error -y -i vo/vo.wav -i assets/audio/piano.wav -filter_complex \
 "[0]adelay=150|150,apad=pad_dur=1[v];[1]volume=0.16,afade=t=out:st=$FADE:d=1.5[m];[v][m]amix=inputs=2:duration=first:normalize=0,atrim=0:$DUR,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=44100" \
 assets/audio/mix0.wav
# one-pass loudnorm can land below target: measure, then apply the missing gain behind a limiter
I=$(ffmpeg -i assets/audio/mix0.wav -af ebur128 -f null - 2>&1 | grep "I:" | tail -1 | awk '{print $2}')
G=$(python3 -c "print(round(-14-($I)+0.1,2))")
ffmpeg -v error -y -i assets/audio/mix0.wav -af "volume=${G}dB,aresample=176400,alimiter=limit=0.84:level=0:latency=1,aresample=44100" assets/audio/mix.wav && rm assets/audio/mix0.wav && echo "mix ok ($DUR s)"
