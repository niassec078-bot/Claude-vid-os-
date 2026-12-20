# prints the start / middle of every shot (parsed from assets/ep.js S(...) calls) -> used for the snapshot batches
import json, re, unicodedata
W = json.load(open("vo/vo.words.json")); OFF = 0.15
def norm(s): s = unicodedata.normalize("NFD", s); s = re.sub(r"[\u0300-\u036f]", "", s).replace("\u2019", "'"); return re.sub(r"[^a-z0-9']", "", s.lower())
def cue(w, n=1):
    k = 0
    for x in W:
        if norm(x["w"]) == w:
            k += 1
            if k == n: return x["s"] + OFF
    raise SystemExit("cue " + w)
src = open("assets/ep.js").read()
T = []
for m in re.finditer(r'^S\((\d|c\("([^"]+)"(?:, (\d+))?\) - ([\d.]+)), "(\w+)"', src, re.M):
    T.append(0.0 if m.group(1) == "0" else cue(m.group(2), int(m.group(3) or 1)) - float(m.group(4)))
T.sort(); DUR = json.load(open("tools/timing.json"))["DUR"]
mids = [round((a + b) / 2, 2) for a, b in zip(T, T[1:] + [DUR])]
lens = [round(b - a, 2) for a, b in zip(T, T[1:] + [DUR])]
print(len(T), "shots; min len", min(lens)); print(json.dumps(mids))
