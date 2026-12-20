# tools/vo_fish.py — replaces vo.sh + tx.py when Whisper is unavailable: joins vo/pN.mp3, shortens every pause
# longer than MAXGAP using the Fish word timestamps, applies tempo T, writes vo/vo.wav + vo/vo.words.json (exact timings).
# usage: python tools/vo_fish.py 1.30
import json, subprocess, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fish_words import PARTS
T = float(sys.argv[1]) if len(sys.argv) > 1 else 1.0
MAXGAP, PAD, PGAP = 0.24, 0.08, 0.25   # max pause kept, padding kept around words, gap between paragraphs
pieces, words, cur = [], [], 0.0      # pieces = (file, start, end) in source time
for pi, P in enumerate(PARTS):
    f = f"vo/p{pi + 1}.mp3"
    s0 = max(0, P[0][1] - 0.04)
    if pi > 0: pieces.append(("silence", 0, PGAP)); cur += PGAP
    segstart = s0
    for i, (w, s, e) in enumerate(P):
        words.append({"w": w, "s": round(cur + (s - segstart), 3), "e": round(cur + (e - segstart), 3)})
        nxt = P[i + 1][1] if i + 1 < len(P) else None
        if nxt is not None and nxt - e > MAXGAP:
            cut0, cut1 = e + PAD, nxt - (MAXGAP - PAD)
            pieces.append((f, segstart, cut0)); cur += cut0 - segstart; segstart = cut1
    end = P[-1][2] + 0.15
    pieces.append((f, segstart, end)); cur += end - segstart
inputs, filt = [], []
for k, (f, a, b) in enumerate(pieces):
    if f == "silence": filt.append(f"anullsrc=r=44100:cl=mono,atrim=0:{b - a:.3f}[s{k}]")
    else:
        idx = len(inputs); inputs += ["-i", f]
        filt.append(f"[{idx}:a]aformat=sample_rates=44100:channel_layouts=mono,atrim={a:.3f}:{b:.3f},asetpts=PTS-STARTPTS[s{k}]")
# reuse decoded inputs: ffmpeg needs one -i per use, so dedupe by giving each piece its own input
inputs, filt = [], []
for k, (f, a, b) in enumerate(pieces):
    if f == "silence": filt.append(f"anullsrc=r=44100:cl=mono,atrim=0:{b - a:.3f}[s{k}]")
    else:
        inputs += ["-i", f]; idx = len(inputs) // 2 - 1
        filt.append(f"[{idx}:a]aformat=sample_rates=44100:channel_layouts=mono,atrim={a:.3f}:{b:.3f},asetpts=PTS-STARTPTS[s{k}]")
filt.append("".join(f"[s{k}]" for k in range(len(pieces))) + f"concat=n={len(pieces)}:v=0:a=1,atempo={T},aresample=44100[out]")
subprocess.run(["ffmpeg", "-v", "error", "-y", *inputs, "-filter_complex", ";".join(filt), "-map", "[out]", "vo/vo.wav"], check=True)
for w in words: w["s"] = round(w["s"] / T, 3); w["e"] = round(w["e"] / T, 3)
json.dump(words, open("vo/vo.words.json", "w"), ensure_ascii=False)
dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", "vo/vo.wav"], capture_output=True, text=True).stdout)
print(f"{len(words)} words, {len(words) / (words[-1]['e'] - words[0]['s']) * 60:.0f} wpm, vo.wav {dur:.2f}s (last word ends {words[-1]['e']:.2f})")
