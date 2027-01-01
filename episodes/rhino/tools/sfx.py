# Synthesised cartoon foley + comic tune (deterministic), written to assets/audio/raw/syn_*.wav
import numpy as np, os, wave
from scipy.signal import butter, sosfilt
SR=48000; OUT=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),"assets/audio/raw"); R=np.random.default_rng(7)
def save(n,x,pk=0.8):
    x=x/np.max(np.abs(x))*pk; w=wave.open(f"{OUT}/syn_{n}.wav","wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x*32767).astype("<i2").tobytes()); w.close()
T=lambda d: np.arange(int(d*SR))/SR
def bp(x,a,b,o=2): return sosfilt(butter(o,[a,b],"band",fs=SR,output="sos"),x)
def ph(f): return 2*np.pi*np.cumsum(f)/SR
nz=lambda d: R.standard_normal(int(d*SR))
def swell(t,a,d): return np.minimum(t/a,1)*np.exp(-np.maximum(t-a,0)/d)
t=T(.2); save("pump", bp(nz(.2),500,2600)*np.sin(np.pi*t/.2)**1.5+0.25*np.sin(ph(130+300*t))*np.exp(-t*25))
def squeak(d,f0,f1): 
    t=T(d); f=f0+(f1-f0)*np.sin(np.pi*t/d)+60*np.sin(2*np.pi*38*t); p=ph(f); return (np.sin(p)+.5*np.sin(2*p)+.35*np.sin(3*p)+.05*nz(d)[:len(t)])*np.sin(np.pi*t/d)**.6
save("squeak", np.concatenate([squeak(.13,850,1500),np.zeros(1200),squeak(.2,1150,700)]))
save("pat", squeak(.1,900,1400))
t=T(.75); save("inflate", bp(nz(.75),700,5000)*(t/.75)**.6*.6+np.sin(ph(180+520*(t/.75)**2))*.5*(t/.75))
t=T(.9); save("boing", (np.sin(ph(170+90*np.exp(-t*3)*np.sin(2*np.pi*13*t)))+.4*np.sin(ph(340+200*np.exp(-t*3)*np.sin(2*np.pi*13*t))))*np.exp(-t*4))
t=T(.09); save("pop", np.sin(ph(350+1100*t/.09))*np.exp(-t*30))
t=T(.45); save("whoosh", bp(nz(.45),300,2400)*np.sin(np.pi*t/.45)**2)
t=T(.14); k=np.zeros_like(t); k[:300]=1; k[int(.07*SR):int(.07*SR)+400]=.8; save("shutter", bp(nz(.14)*np.convolve(k,np.exp(-np.arange(900)/200))[:len(t)],1500,9000))
t=T(1.5); f=520-260*t/1.5+90*np.sin(2*np.pi*23*t)+50*np.sin(2*np.pi*7*t); save("pfft", (np.sign(np.sin(ph(f)))*.35+bp(nz(1.5),900,8000)*.9)*(np.minimum(t/.01,1))*(1-t/1.5)**.5)
t=T(.35); save("bang", (nz(.35)*np.exp(-t*30)+np.sin(ph(90-60*t))*np.exp(-t*12)))
t=T(1.0); save("slide", np.sin(ph(1300-1000*t))*np.sin(np.pi*np.minimum(t*8,1)/2)*(1-t)**.6)
x=np.zeros(int(2.4*SR))
for i in range(10):
    a=int(i*.24*SR); d=T(.16); b=bp(nz(.16),120,1500)*np.exp(-d*30); x[a:a+len(b)]+=b*(1 if i%2 else .8)
save("march",x)
x=np.zeros(int(.7*SR))
for i in range(5): a=int(i*.13*SR); d=T(.1); x[a:a+len(d)]+=bp(nz(.1),2500,8000)*np.sin(np.pi*d/.1)
save("scribble",x)
t=T(.5); save("clank", sum(np.sin(2*np.pi*f*t)*np.exp(-t*q) for f,q in[(420,9),(1130,12),(1870,16),(2710,22)]))
t=T(1.1); save("ta", sum(np.sin(ph(np.full_like(t,f)))*.5+np.sin(ph(np.full_like(t,2*f)))*.25 for f in (293.7,370,440,587.3))*swell(t,.03,.35))
# plucky comic tune: bass "oom" + staccato clarinet-ish lead, 126 bpm, 64 s
B=60/126/2; N=int(65*SR); m=np.zeros(N); hz=lambda n:440*2**((n-69)/12)
def pluck(n,d,v,kind):
    t=T(d); f=hz(n); 
    if kind=="b": y=(np.sin(2*np.pi*f*t)+.5*np.sin(4*np.pi*f*t)+.2*np.sin(6*np.pi*f*t))*np.exp(-t*9)
    elif kind=="c": y=(np.sin(2*np.pi*f*t)+.3*np.sin(4*np.pi*f*t))*np.exp(-t*22)
    else: y=(np.sin(2*np.pi*f*t)+.45*np.sin(6*np.pi*f*t)+.2*np.sin(10*np.pi*f*t))*np.minimum(t/.008,1)*np.exp(-t*7)
    return y*v
mel=[62,65,69,0,68,69,65,0, 62,0,65,62,61,0,57,0, 62,65,69,0,74,72,69,0, 70,69,67,65,64,0,61,0, 65,69,72,0,71,72,69,0, 67,70,74,0,72,70,67,0, 69,0,68,69,70,69,65,0, 64,62,61,64,62,0,0,0]
ch=[38,38,45,45,38,38,43,45, 41,41,43,43,38,38,45,38]
i=0
while i*B<64:
    a=int(i*B*SR); bar=(i//4)%16; r=ch[bar]
    def put(y): 
        e=min(N,a+len(y)); m[a:e]+=y[:e-a]
    if i%4==0: put(pluck(r,.35,.8,"b"))
    if i%4==2: put(pluck(r+7-(12 if r>44 else 0),.3,.6,"b"))
    if i%2==1:
        for q in (16,19): put(pluck(r+q,.12,.22,"c"))
    n=mel[i%64]
    if n: put(pluck(n,.26,.5,"l"))
    i+=1
save("music",m,.7)

# --- Rhino episode foley ---
t=T(1.6); save("weld", (np.sign(np.sin(2*np.pi*100*t))*.3+bp(nz(1.6),1800,9000)*.8)*(.55+.45*(np.sin(2*np.pi*23*t)*np.sin(2*np.pi*37*t+1)>-.2))*np.minimum(t/.02,1))
def bark(d=.16,f0=420): t=T(d); f=f0*(1.5-.9*t/d); return (np.sign(np.sin(ph(f)))*.5+np.sin(ph(f*2))*.4+bp(nz(d),600,3000)[:len(t)]*.35)*np.sin(np.pi*t/d)**.5
save("bark", np.concatenate([bark(),np.zeros(int(.13*SR)),bark(.18,390)]))
t=T(.45); save("snap", bp(nz(.45),900,7000)*np.exp(-t*60)+sum(np.sin(2*np.pi*f*t)*np.exp(-t*q)*.35 for f,q in[(760,18),(1540,22),(2380,30)]))
t=T(.5); k=np.zeros_like(t)
for a,v in((0,1),(.03,.7),(.075,.9),(.13,.45),(.2,.3)): k[int(a*SR):int(a*SR)+60]=v
save("crack", bp(np.convolve(k*nz(.5),np.exp(-np.arange(1400)/260))[:len(t)],250,6000)+np.sin(ph(110-90*t))*np.exp(-t*14)*.5)
t=T(1.1); save("snore", bp(nz(1.1),90,900)*(.5+.5*np.sign(np.sin(2*np.pi*31*t)))*np.sin(np.pi*t/1.1)**1.5)
t=T(.3); save("crunch", bp(nz(.3),200,3500)*np.exp(-t*14)*(.4+.6*(R.random(len(t)//400+1).repeat(400)[:len(t)])))
