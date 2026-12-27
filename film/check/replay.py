"""Replay all released routes in the atlas's independent NumPy Transformer.
Reimplement the fixed-step PRNG to also check the JS choice and noise offsets.
"""
import sys,json,math
from pathlib import Path
here=Path(__file__).resolve().parent
sys.path.insert(0,str(here.parents[1]/'src'))
from core import *
m=2**32-1
def noise(step):
    a=(230+step*0x9e3779b9)&m
    g=[]
    for j in range(378):
        a=(a+0x6d2b79f5)&m
        k=((a^(a>>15))*(a|1))&m
        k^=(k+((k^(k>>7))*(k|61)))&m
        u=((k^(k>>14))+.5)/2**32
        g.append(-math.log(-math.log(u))*.5)
    return g
Z=np.array([noise(j) for j in range(192)])
def replay(prefix,path,w,offset):
    # Parallel teacher forcing is equivalent to a greedy check of every autoregressive prefix.
    y=forward(prefix+path[:-1],w)[len(prefix)-1:]
    score=y+Z[offset:offset+len(y)]
    ids=score.argmax(1)
    assert np.array_equal(ids,path),(ids,path)
    gap=-np.diff(np.sort(score,axis=1)[:,[-1,-2]],axis=1).min()
    top2=np.sort(score,axis=1)[:,[-1,-2]]
    return float(np.min(top2[:,0]-top2[:,1])),soft(y[0]/.5)
def edit(w,mask):
    a=w.copy()
    for j,f in mask:
        assert j!=13251 and addr(j)[0] in ['G','U','D','Q','K','V','O']
        a[j]*=f
    assert np.count_nonzero(a!=w)==len(mask)
    return a
arr=[]
for row in json.loads((here/'paths.json').read_text()):
    a=edit(W,row['first'])
    b=edit(a,row['second'])
    p=row['initial'];h=row['head'];t=row['tail']
    assert t[-1]==2 and 2 not in h+t[:-1] and render(p+h+t)==row['story']
    x,prob=replay(p,h,a,0)
    assert abs(prob[h[0]]-row['pFirst'])<1.e-10
    y,_=replay(p+h,t,b,len(h))
    z,_=replay(p+h,row['noMore'],a,len(h))
    assert row['noMore']!=t
    arr.append(dict(branch=row['scene'],end=row['ending'],first=len(row['first']),extra=len(row['second']),
        tokens=len(h+t),eos=True,change_vs_no_second=True,smallest_sample_margin=min(x,y),text=render(p+h+t)))
assert len(arr)==10
out=dict(check='FP64 reference replay; seed 230; full softmax temperature 0.5; 13251 untouched',
         verified_paths=len(arr),tokens=sum(a['tokens'] for a in arr),stories=arr)
(here/'verified.json').write_text(json.dumps(out,indent=2))
print('NumPy replayed',len(arr),'endings',out['tokens'],'tokens. min margin',min(a['smallest_sample_margin'] for a in arr))
