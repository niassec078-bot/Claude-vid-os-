# tools/align.py — replaces whisper's spelling with the script's own words (timings kept) -> vo/vo.words.json
import json,re,difflib
S=open('script.txt').read().split('\n',1)[1].replace('"','').split()
W=json.load(open('vo/vo.words.json'))
n=lambda s:re.sub(r"[^a-z0-9']","",s.lower())
a=[n(x['w']) for x in W]; b=[n(x) for x in S]; out=[None]*len(S)
for tag,i1,i2,j1,j2 in difflib.SequenceMatcher(None,a,b,autojunk=False).get_opcodes():
    if tag=='equal':
        for k in range(i2-i1): out[j1+k]=(W[i1+k]['s'],W[i1+k]['e'])
    elif tag=='replace':
        s,e=W[i1]['s'],W[i2-1]['e']; m=j2-j1
        for k in range(m): out[j1+k]=(s+(e-s)*k/m,s+(e-s)*(k+1)/m)
        print('replace',a[i1:i2],'->',b[j1:j2])
    else: print(tag,a[i1:i2],b[j1:j2])
assert all(out), [S[i] for i,o in enumerate(out) if not o]
json.dump([{'w':w,'s':round(o[0],2),'e':round(o[1],2)} for w,o in zip(S,out)],open('vo/vo.words.json','w'))
print(len(S),'words aligned')
