# prints shot start times + midpoints (parses S(<expr>, ...) lines of assets/ep.js)
import json, re, unicodedata
W = json.load(open("vo/vo.words.json")); OFF = 0.15
def norm(s): s = unicodedata.normalize("NFD", s); s = "".join(ch for ch in s if unicodedata.category(ch) != "Mn"); s = s.replace("\u2019", "'"); return re.sub(r"[^a-z0-9']", "", s.lower())
def cue(word, n=1):
    k = 0
    for w in W:
        if norm(w["w"]) == word:
            k += 1
            if k == n: return w["s"] + OFF
    raise Exception(word)
DUR = json.load(open("tools/timing.json"))["DUR"]
ts = []
for line in open("assets/ep.js"):
    m = re.match(r'^S\((.*?), "(\w+)", "(\w+)"', line)
    if m: ts.append(eval(m.group(1).replace("c(", "cue(")))
ts.sort(); mids = [round((a + b) / 2, 2) for a, b in zip(ts, ts[1:] + [DUR])]
print(len(ts)); print(",".join(map(str, mids)))
