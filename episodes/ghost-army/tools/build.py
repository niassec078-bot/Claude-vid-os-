import json, subprocess, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W = json.load(open(os.path.join(ROOT, "vo/vo.words.json"), encoding="utf8"))
dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0",
                            os.path.join(ROOT, "vo/vo.wav")], capture_output=True, text=True).stdout)
DUR = round(dur + 0.35, 2)
tpl = open(os.path.join(ROOT, "src/index.tpl"), encoding="utf8").read()
open(os.path.join(ROOT, "index.html"), "w", encoding="utf8").write(tpl.replace("__WORDS__", json.dumps(W)).replace("__DUR__", str(DUR)))
json.dump({"OFF": 0, "DUR": DUR}, open(os.path.join(ROOT, "tools/timing.json"), "w"))
print("DUR", DUR, "words", len(W))
