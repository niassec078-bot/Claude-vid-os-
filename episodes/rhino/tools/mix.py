import subprocess, json, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = os.path.join(ROOT, "assets/audio/raw")
DUR = json.load(open(os.path.join(ROOT, "tools/timing.json")))["DUR"]
s = lambda n: f"{A}/syn_{n}.wav"; r = lambda n: f"{A}/{n}.mp3"
# (file, start_s, gain_dB, clip_start, clip_length)
SFX = [
  (s("weld"),0.0,-20,0,1.2),(r("crackle"),0.0,-10,2,1.25),(s("clank"),1.24,-13,0,.5),(s("whoosh"),1.3,-19,0,.45),(s("pop"),2.5,-16,0,.09),(r("diesel"),3.1,-17,4,1.0),
  (s("march"),4.08,-16,0,.55),(s("boing"),4.78,-13,0,.6),(s("whoosh"),5.44,-19,0,.45),(s("clank"),6.72,-16,0,.4),(s("whoosh"),7.25,-17,0,.45),(s("clank"),7.68,-15,0,.4),
  (s("squeak"),9.1,-17,0,.35),(s("snap"),9.7,-5,0,.45),(s("boing"),9.74,-13,0,.5),(s("weld"),10.24,-21,0,1.14),(r("crackle"),10.24,-11,5,1.14),(s("clank"),12.1,-10,0,.5),(s("weld"),13.15,-20,0,.5),(s("whoosh"),13.68,-17,0,.45),
  (s("march"),14.36,-15,0,.85),(s("pat"),15.22,-13,0,.1),(s("pat"),15.5,-13,0,.1),(s("whoosh"),15.88,-16,0,.45),(s("pop"),17.72,-15,0,.09),(r("boat"),17.8,-17,1,1.1),
  (s("ta"),18.94,-17,0,.8),(s("squeak"),20.95,-15,0,.35),(s("pop"),21.82,-12,0,.09),(s("pop"),21.94,-12,0,.09),(s("pop"),22.06,-12,0,.09),(r("reload"),22.5,-16,0,1.0),
  (r("diesel"),23.52,-15,2,2.3),(r("rev"),25.86,-11,1,1.8),(r("rumble"),25.86,3,3,1.7),(s("crunch"),26.72,-11,0,.3),(s("slide"),26.9,-21,0,.8),(s("bark"),27.95,-11,0,.47),(s("bark"),28.42,-14,0,.3),
  (s("squeak"),28.95,-15,0,.35),(s("boing"),29.64,-16,0,.5),(s("shutter"),30.14,-13,0,.14),(s("whoosh"),31.2,-19,0,.45),(s("squeak"),32.6,-14,0,.35),(s("pop"),33.0,-12,0,.09),(r("reload"),33.62,-14,0,.7),
  (r("boom_near"),34.93,-5,0,2.0),(r("boom_deep"),34.93,-12,0,1.2),(r("crackle"),35.5,-16,8,1.7),(s("march"),35.55,-17,0,.8),(s("squeak"),36.75,-15,0,.3),
  (s("scribble"),37.25,-15,0,.6),(s("pat"),38.52,-12,0,.1),(s("slide"),39.2,-14,0,.6),(s("bang"),39.68,-15,0,.2),(s("whoosh"),40.05,-17,0,.4),(s("crunch"),40.3,-8,0,.3),(s("ta"),41.1,-18,0,.5),
  (r("diesel"),41.6,-11,8,3.3),(s("crunch"),42.12,-7,0,.3),(s("clank"),42.15,-14,0,.4),(r("rumble"),42.9,2,6,2.1),(r("rev"),43.5,-14,4,1.6),(r("break"),45.02,-9,0,1.0),(r("boom_far"),45.0,-13,0,1.0),
  (s("whoosh"),46.9,-18,0,.45),(s("clank"),46.98,-14,0,.5),(r("reload"),47.3,-16,0,1.0),(s("snore"),49.0,-9,0,.6),(r("rumble"),49.95,3,9,1.5),
  (s("crack"),51.4,-4,0,.42),(s("crack"),51.82,-3,0,.4),(s("crack"),52.2,-2,0,.42),(r("break"),52.62,-13,0,1.5),(r("diesel"),53.1,-13,12,1.6),(s("boing"),54.05,-14,0,.5),(s("pop"),54.8,-16,0,.09),
  (r("waves"),55.78,-9,4,2.42),(s("weld"),56.8,-30,0,.3),(s("scribble"),56.9,-15,0,.7),(r("diesel"),58.2,-11,16,2.3),(r("rumble"),58.2,0,12,1.6),(s("whoosh"),59.76,-17,0,.45),(s("ta"),60.6,-11,0,1.0),
  (s("march"),61.2,-16,0,.8),(s("squeak"),62.1,-18,0,.2),(s("snore"),62.72,-13,0,.6),(r("rev"),63.45,-11,2,1.4),(s("whoosh"),63.75,-14,0,.45),(s("bang"),64.08,-7,0,.35),(s("pfft"),64.15,-13,0,.7),
]
inputs = ["-i", os.path.join(ROOT, "vo/vo.wav"), "-stream_loop", "-1", "-i", r("wind"), "-i", s("music"), "-stream_loop", "-1", "-i", r("birds")]
fl = ["[0:a]aformat=sample_rates=48000:channel_layouts=stereo[vo]",
      f"[1:a]aformat=sample_rates=48000:channel_layouts=stereo,atrim=0:{DUR},volume=-14dB[wind]",
      f"[2:a]aformat=sample_rates=48000:channel_layouts=stereo,atrim=0:{DUR},volume=-21dB[mus]",
      f"[3:a]aformat=sample_rates=48000:channel_layouts=stereo,atrim=0:{DUR},volume=6dB[brd]"]
labels = ["[vo]", "[wind]", "[mus]", "[brd]"]
for k, (f, t, g, s0, ln) in enumerate(SFX):
    inputs += ["-i", f]
    fl.append(f"[{4+k}:a]aformat=sample_rates=48000:channel_layouts=stereo,atrim={s0}:{s0+ln},asetpts=N/SR/TB,afade=t=in:d=0.004,afade=t=out:st={max(0, ln-0.12)}:d={min(0.12, ln/2)},volume={g}dB,adelay={int(t*1000)}|{int(t*1000)}[s{k}]")
    labels.append(f"[s{k}]")
fl.append("".join(labels) + f"amix=inputs={len(labels)}:normalize=0:duration=longest,atrim=0:{DUR},loudnorm=I=-14:TP=-1.5:LRA=11[out]")
subprocess.run(["ffmpeg", "-v", "error", "-y", *inputs, "-filter_complex", ";".join(fl), "-map", "[out]", "-ar", "48000", os.path.join(ROOT, "assets/audio/mix.wav")], check=True)
