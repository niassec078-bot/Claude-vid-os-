import json, sys, subprocess, numpy as np
from faster_whisper import WhisperModel
# usage: python tools/tx.py <lang> vo/vo.wav
lang, path = sys.argv[1], sys.argv[2]
m = WhisperModel("small", device="cpu", compute_type="int8", cpu_threads=2)
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], capture_output=True).stdout
a = np.frombuffer(raw, dtype="float32")
segs, _ = m.transcribe(a, language=lang, word_timestamps=True)
W = [{"w": w.word.strip(), "s": round(w.start, 2), "e": round(w.end, 2)} for s in segs for w in s.words]
json.dump(W, open(path.replace(".wav", ".words.json"), "w", encoding="utf8"), ensure_ascii=False)
print(len(W), "words", f"{len(W)/(W[-1]['e']-W[0]['s'])*60:.0f} wpm")
print(" ".join(x["w"] for x in W))
