import subprocess, json, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = os.path.join(ROOT, "assets/audio/raw")
DUR = json.load(open(os.path.join(ROOT, "tools/timing.json")))["DUR"]
s = lambda n: f"{A}/syn_{n}.wav"; r = lambda n: f"{A}/{n}.mp3"
# (file, start_s, gain_dB, clip_start, clip_length)
SFX = [
  (s("pump"),0.1,-13,0,.2),(s("pump"),0.45,-13,0,.2),(s("inflate"),0.4,-15,0,.55),(s("boing"),0.86,-13,0,.8),
  (s("pump"),1.5,-13,0,.2),(s("pump"),1.78,-13,0,.2),(s("whoosh"),1.95,-16,0,.45),(s("march"),2.0,-16,0,.6),(s("boing"),2.64,-16,0,.7),
  (s("squeak"),4.28,-9,0,.4),(s("squeak"),4.88,-7,0,.4),(s("whoosh"),5.3,-19,0,.45),(s("squeak"),6.95,-15,0,.4),(s("pat"),7.3,-16,0,.1),
  (s("pump"),7.9,-14,0,.2),(s("pump"),8.42,-14,0,.2),(s("pump"),8.94,-14,0,.2),(s("pat"),10.92,-9,0,.1),(s("squeak"),11.36,-8,0,.4),
  (s("march"),11.85,-9,0,1.2),(r("rumble"),11.8,6,3,2.3),(s("whoosh"),13.05,-17,0,.45),(s("clank"),16.05,-15,0,.5),(s("clank"),16.4,-17,0,.5),(r("reload"),16.1,-16,0,1.1),
  (r("boat"),17.24,-6,0,1.2),(r("boom_far"),17.4,-15,0,1.2),(r("boom_deep"),17.85,-15,0,.8),(r("boom_near"),18.48,-7,0,1.6),
  *[(s("pop"),19.75+i*.13,-15,0,.09) for i in range(11)],(s("inflate"),19.6,-19,0,.75),(s("boing"),21.42,-14,0,.7),(s("whoosh"),22.75,-18,0,.45),(s("pop"),25.9,-13,0,.09),
  (r("plane"),27.0,-9,6,2.3),(r("plane_pass"),28.9,-4,5.5,2.1),(s("slide"),28.35,-20,0,.9),(s("whoosh"),30.0,-9,0,.45),(s("clank"),30.12,-16,0,.4),
  (s("whoosh"),30.88,-18,0,.45),(s("bang"),32.4,-15,0,.35),(s("whoosh"),33.78,-14,0,.45),(s("pop"),33.95,-14,0,.09),(s("pop"),34.85,-12,0,.09),(s("pop"),35.5,-12,0,.09),(s("bang"),36.2,-13,0,.3),
  (r("plane"),36.8,-15,8,.9),(s("march"),39.0,-15,0,1.1),(s("squeak"),39.3,-19,0,.4),(s("shutter"),40.44,-11,0,.14),
  (r("diesel"),41.3,-9,4,2.3),(r("plane"),43.68,-15,7,1.8),(s("shutter"),45.52,-6,0,.14),(s("shutter"),46.0,-6,0,.14),(s("shutter"),46.42,-6,0,.14),(s("scribble"),46.95,-13,0,.7),
  (s("slide"),47.9,-17,0,.9),(s("boing"),48.5,-11,0,.6),(s("clank"),49.35,-12,0,.5),(s("clank"),49.68,-10,0,.5),(s("squeak"),50.55,-13,0,.4),
  (r("diesel"),51.1,-11,6,2.8),(r("boom_far"),51.2,-19,0,2.5),(s("clank"),52.4,-15,0,.5),(s("squeak"),54.45,-17,0,.4),(r("diesel"),54.96,-10,9,.85),
  (s("whoosh"),55.8,-17,0,.45),(s("pop"),57.2,-15,0,.09),(s("whoosh"),58.0,-16,0,.45),(s("ta"),58.78,-13,0,1.1),(s("squeak"),60.5,-9,0,.4),(s("pat"),61.75,-13,0,.1),(s("pat"),62.0,-13,0,.1),
  (s("bang"),62.4,-6,0,.35),(s("pfft"),62.42,-6,0,1.08),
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
