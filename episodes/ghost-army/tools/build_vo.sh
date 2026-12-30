#!/bin/bash
# usage: tools/build_vo.sh <atempo>
cd "$(dirname "$0")/.."; : > vo/list.txt
for n in 1 2 3 4 5 6 7 8 9; do ffmpeg -v error -y -i vo/p$n.mp3 -ac 1 -ar 44100 -af "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=stop_periods=-1:stop_duration=0.22:stop_threshold=-45dB,apad=pad_dur=0.12" vo/s$n.wav; echo "file 's$n.wav'" >> vo/list.txt; done
ffmpeg -v error -y -f concat -safe 0 -i vo/list.txt -c pcm_s16le vo/vo_raw.wav
ffmpeg -v error -y -i vo/vo_raw.wav -af "atempo=$1" vo/vo.wav
ffprobe -v error -show_entries format=duration -of csv=p=0 vo/vo_raw.wav
ffprobe -v error -show_entries format=duration -of csv=p=0 vo/vo.wav
