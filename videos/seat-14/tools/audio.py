# tools/audio.py — original score (pizzicato / marimba mystery -> warm waltz-free groove) + foley, timed on the voice.
# No samples, no loops: everything is synthesised here. Output: assets/audio/mix.wav
import json, subprocess, wave, numpy as np
SR = 44100; T = json.load(open("tools/timing.json")); D = T["DUR"]; N = int(SR * (D + 1)); rs = np.random.default_rng(14)
W = [(w["w"].lower().strip(".,?!"), w["s"] + T["OFF"]) for w in json.load(open("vo/vo.words.json"))]
def cue(w, n=1): return [s for x, s in W if x == w][n - 1]
mus, fx = np.zeros(N), np.zeros(N)
def put(b, x, t, v=1.0):
    i = int(t * SR); e = min(N, i + len(x));  b[i:e] += v * x[: e - i] if e > i else 0
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def tt(d): return np.arange(int(SR * d)) / SR
def pizz(m, d=.45): t = tt(d); f = hz(m); return sum(a * np.sin(2*np.pi*f*k*t) * np.exp(-t*(7+3*k)) for k, a in [(1,1),(2,.55),(3,.3),(4,.14)]) * (1-np.exp(-t*900))
def mar(m, d=.7): t = tt(d); f = hz(m); return (np.sin(2*np.pi*f*t)*np.exp(-t*6) + .35*np.sin(2*np.pi*f*3.93*t)*np.exp(-t*18)) * (1-np.exp(-t*1500))
def pad(ms, d): t = tt(d); e = np.minimum(1, t/.5) * np.minimum(1, (d-t)/.5); return e * sum(np.sin(2*np.pi*hz(m)*t + .4*np.sin(2*np.pi*4.5*t)) + .3*np.sin(2*np.pi*hz(m)*2.003*t) for m in ms) / len(ms)
def noise(d, lo, hi):
    n = int(SR*d); F = np.fft.rfft(rs.standard_normal(n)); f = np.fft.rfftfreq(n, 1/SR); F[(f < lo) | (f > hi)] = 0; x = np.fft.irfft(F, n); return x / (abs(x).max() + 1e-9)
def shaker(): x = noise(.07, 5000, 12000); return x * np.exp(-tt(.07)*60)[: len(x)]
def kick(): t = tt(.25); return np.sin(2*np.pi*(50*t + 6*(1-np.exp(-t*30)))) * np.exp(-t*14)
A, B, C_, E_ = cue("upstairs") - .1, cue("then") - .1, cue("crutch") - .3, cue("91") - .1
beat = 60 / 116; t = 0.0; i = 0
mys = [[45,57,60,64],[45,57,60,65],[43,55,59,62],[40,56,59,64]]; warm = [[48,60,64,67],[45,57,60,64],[41,57,60,65],[43,55,59,62]]
riff = [0,None,1,None,2,1,None,3]; lead = [76,None,79,76,None,74,72,None, 74,None,76,72,None,69,67,None]
while t < D - .3:
    bar, st = i // 8, i % 8; sw = t + (.045 if i % 2 else 0)
    if t < A:  # sneaky
        ch = mys[(bar) % 4]
        if riff[st] is not None: put(mus, pizz(ch[riff[st]]), sw, .5)
        if st in (3, 6) and bar % 2: put(mus, mar([69,72,71,68][bar % 4] + (12 if st == 6 else 0)), sw, .28)
        put(mus, shaker(), sw, .10 if st % 2 else .05)
    elif t < B:  # friendship groove
        ch = warm[bar % 4]; put(mus, pizz(ch[[0,2,1,3,0,2,3,1][st]]), sw, .4); l = lead[i % 16]
        if l: put(mus, mar(l), sw, .34)
        if st in (0, 5): put(mus, kick(), t, .4)
        put(mus, shaker(), sw, .13 if st % 2 else .06)
        if st == 0: put(mus, pad(ch[1:], beat*4), t, .12)
    elif t < C_:  # suspense: heartbeat + ticks
        if st in (0, 1): put(mus, kick(), t, .5)
        if st % 4 == 2: put(mus, pizz(81, .15), t, .14)
        if st == 0: put(mus, pad([45, 52, 53], beat*4), t, .16)
    elif t < E_ + .1:  # party
        ch = warm[bar % 4]; put(mus, pizz(ch[[0,2,1,3,0,2,3,1][st]] + 12), sw, .4); l = lead[i % 16]
        if l: put(mus, mar(l + 12), sw, .3); put(mus, mar(l), sw, .3)
        if st % 2 == 0: put(mus, kick(), t, .5)
        put(mus, shaker(), sw, .16)
        if st == 0: put(mus, pad(ch[1:], beat*4), t, .16)
    t += beat / 2; i += 1
for k, m in enumerate([60, 64, 67, 72, 76]): put(mus, mar(m, 1.2), cue("late", 2) + .12 + k * .05, .5)
# foley
def hiss(d=.45): x = noise(d, 2500, 9000); q = np.linspace(0, 1, len(x)); return x * np.sin(np.pi * q ** .5) ** 1.5
def clunk(f=110): t = tt(.18); return np.sin(2*np.pi*f*t)*np.exp(-t*28) + .3*noise(.18, 300, 2500)*np.exp(-t*50)
def engine(d): t = tt(d); return (np.sign(np.sin(2*np.pi*46*t))*.2 + np.sin(2*np.pi*46*t) + .5*np.sin(2*np.pi*92*t)) * np.minimum(1, t/.3) * np.minimum(1, (d-t)/.3)
def paper(): x = noise(.22, 1500, 8000); return x * np.exp(-tt(.22)*14) * (0.6 + .4*np.sign(np.sin(2*np.pi*37*tt(.22))))
def pop(f=700): t = tt(.09); return np.sin(2*np.pi*(f*t + 2500*t*t)) * np.exp(-t*40)
def ding(m=88): t = tt(1.1); return (np.sin(2*np.pi*hz(m)*t) + .4*np.sin(2*np.pi*hz(m)*2.76*t)) * np.exp(-t*5)
d1, d2, d3 = cue("doors", 1), cue("closed"), cue("doors", 3)
for d in (d1, d3): put(fx, hiss(), d - .05, .5); put(fx, clunk(), d + .35, .5)
put(fx, hiss(.35), d2 - .05, .45); put(fx, clunk(95), d2 + .3, .6)
put(fx, engine(1.5), cue("every") - .1, .22); put(fx, engine(1.1), cue("drove") - .1, .28)
put(fx, clunk(150), cue("not") - .05, .5)
for w, n in [("day", 2), ("day", 3), ("day", 4)]: put(fx, clunk(190), cue(w, n) - .08, .35)
for q in (cue("pressed"), cue("sign", 2) - .1, cue("i'm"), cue("what's"), cue("wrote") + .2, cue("never"), cue("by"), cue("by") + .2, cue("jokes"), cue("drawings"), cue("one", 3)): put(fx, paper(), q, .4)
put(fx, noise(.5, 400, 2600) * np.hanning(int(SR*.5)), cue("curtain"), .22)
t0 = cue("ghost") - .35; tg = tt(.9); put(fx, np.sin(2*np.pi*(520*tg + 30*np.sin(2*np.pi*5*tg)/5)) * np.hanning(len(tg)), t0, .22)
for w, n in [("one", 5), ("two", 2), ("three", 2), ("seven", 1), ("eight", 1), ("nine", 1)]: put(fx, pop(500), cue(w, n) - .03, .3)
put(fx, clunk(140), cue("landed") - .02, 1.0); put(fx, clunk(70), cue("landed") - .02, .8)
c0 = cue("whole", 2) - .1
for k in range(150): a = c0 + rs.random() * 2.6; cl = noise(.05, 700, 5000) * np.exp(-tt(.05)*90); put(fx, cl, a, .22 * (1 - (a - c0) / 3.2))
for k in range(5): put(fx, clunk(170), cue("leo", 3) + k * .3, .3)
put(fx, ding(), cue("late", 2) + .25, .3)
v = subprocess.run(["ffmpeg","-v","error","-i","vo/vo.wav","-ac","1","-ar",str(SR),"-f","f32le","-"], capture_output=True).stdout; vo = np.zeros(N); a = np.frombuffer(v, "<f4"); o = int(T["OFF"]*SR); vo[o:o+len(a)] = a[: N-o]
mus /= np.sqrt((mus**2).mean()) ; k = np.sqrt((vo**2).mean()); mus *= k * .17; fx *= k * 1.1
L = int(SR*.013); st = np.stack([vo + mus + fx, vo + np.roll(mus, L) + np.roll(fx, L//3)], 1)[: int(D*SR)]; st *= .7 / abs(st).max()
with wave.open("/tmp/seat14_raw.wav", "wb") as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((st*32767).astype("<i2").tobytes())
subprocess.run(["ffmpeg","-v","error","-y","-i","/tmp/seat14_raw.wav","-af","loudnorm=I=-14:TP=-1.5:LRA=11,aresample=44100","assets/audio/mix.wav"], check=True); print("mix ok", D)
