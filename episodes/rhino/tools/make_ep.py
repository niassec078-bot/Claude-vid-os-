import re
G=open('../ghost-army/assets/ep.js').read()
def cut(a,b): i=G.index(a); return G[i:G.index(b,i)]
head=G[:G.index('// ---------------- characters')].replace('// GHOST ARMY — inflatable tanks.','// THE RHINO — steel teeth on a tank to cut through Normandy hedgerows.').replace('idle, walk','idle, walk',1)
fx=cut('const PT = puffTex();','// spy-camera sound rings')
fx='// ---------------- effects ----------------\n'+fx
helpers=cut('const SH = []','// hero pumping')+'const tw = (n, x) => T(n, x);\nconst sqk = (a, f = 34, d = 7) => (a > 0 ? Math.exp(-a * d) * Math.sin(a * f) : 0);\n'
lights=cut('// ---------------- light presets','// ---------------- shot helpers')
body=open('tools/shots.src.js').read()
caps=cut('const capEl','function drawDiagram')
caps=re.sub(r"  txt = txt.replace.*\n","",caps)
out=head+body.replace('//@FX',fx).replace('//@LIGHTS',lights).replace('//@HELPERS',helpers).replace('//@CAPS',caps)
open('assets/ep.js','w').write(out)
