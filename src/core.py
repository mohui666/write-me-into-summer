"""Independent CPU reference, FP64. IDs are file-order offsets in F32 elements."""
from pathlib import Path
import json,hashlib,struct
import numpy as np
base=Path(__file__).resolve().parents[1]
root=base/'results'
raw=(base/'model/model.safetensors').read_bytes()
assert hashlib.sha256(raw).hexdigest()=='b1bd72cc56466a5f3319df121d62fa9da908e40617eb91333bdee49dfc77271f'
offset=struct.unpack('<Q',raw[:8])[0]+8
header=json.loads(raw[8:offset])
W=np.frombuffer(raw[offset:],'<f4').astype('d')
assert len(W)==19969
keys=['bias','exit','E','A1','A2','D','G','U','F1','F2','K','O','Q','V','N']
meta={}
for key,(name,d) in zip(keys,sorted([(k,v) for k,v in header.items() if 'shape' in v],key=lambda v:v[1]['data_offsets'][0])):
    lo,hi=[x//4 for x in d['data_offsets']]
    meta[key]=(name,lo,hi,d['shape'])
def view(w=W):
    return {k:w[l:r].reshape(s) for k,(_,l,r,s) in meta.items()}
def addr(i):
    for k,(name,l,r,s) in meta.items():
        if l<=i<r:return k,tuple(int(t) for t in np.unravel_index(i-l,s))
    raise IndexError(i)
T=view()
vocab=json.loads((base/'model/tokenizer.json').read_text())['model']['vocab']
voc=[None]*378
for text,i in vocab.items():voc[i]=text.replace('Ġ',' ')
def render(ids):
    s=''.join(voc[i] for i in ids).replace(voc[1],'').replace(voc[2],'')
    for j,c in enumerate(['Alex','Robin','Casey']):s=s.replace(voc[4+j],c)
    return s
def soft(x):
    a=np.exp(x-x.max(-1,keepdims=True));return a/a.sum(-1,keepdims=True)
def norm(x,w):return x*w/np.sqrt((x*x).mean(-1,keepdims=True)+1e-6)
def rot(x,p):
    theta=np.asarray(p)[:,None]*10000.**(-np.arange(8)/8)
    c,s=np.cos(theta),np.sin(theta)
    u,v=x[...,:8],x[...,8:]
    return np.concatenate((u*c-v*s,u*s+v*c),-1)
def forward(ids,w=W,override=None,cache=None,states=None,mixgate=False,patch=None,preD=None,anchor_delta=None,kvpatch=None):
    """override keyed by loop 0..3, 'in' or 'out'. cache contains per-loop K,V pairs."""
    a=view(w); override=override or {}
    x=override.get('in',a)['E'][np.asarray(ids)]
    n=len(x);prev=0 if not cache else cache[0][0].shape[0]
    pos=np.arange(prev,prev+n)
    mask=pos[:,None]<np.arange(prev+n)[None]
    residual=None; hs=[]; gates=[]
    for r in range(4):
        b=override.get(r,a)
        z=norm(x,b['A1'])
        q=rot((z@b['Q'].T).reshape(n,2,16).transpose(1,0,2),pos)
        k=rot(z@b['K'].T,pos);v=z@b['V'].T
        if r==0:residual=v if anchor_delta is None else v+anchor_delta
        else:v=.5*(v+residual)
        if kvpatch is not None:kvpatch(r,k,v)
        if cache is not None:
            if prev:k,v=[np.concatenate(pair,0) for pair in zip(cache[r],(k,v))]
            cache[r]=(k,v)
        score=q@k.T*.25;score[:,mask]=-np.inf
        att=soft(score)
        joined=(att@v).transpose(1,0,2).reshape(n,32)
        y=x+norm(joined@b['O'].T,b['A2'])
        zz=norm(y,b['F1']);g=zz@b['G'].T;up=zz@b['U'].T
        ff=g/(1.+np.exp(-g))*up
        if patch is not None:patch(r,ff)
        branch=ff@b['D'].T
        if preD is not None:preD(r,ff,branch)
        new=norm(y+norm(branch,b['F2']),b['N'])
        if states is not None:states.append(dict(x=x,z=z,q=q,k=k,v=v,att=att,joined=joined,y=y,zz=zz,g=g,up=up,ff=ff,h=new))
        x=new;hs.append(x);gates.append(x@b['exit'][0]+b['bias'][0])
    if mixgate:
        rem=1.;out=0.
        for r in range(4):
            share=rem/(1.+np.exp(-gates[r])) if r<3 else rem
            out=out+share[:,None]*hs[r];rem=rem-share
        x=out
    return x@override.get('out',a)['E'].T
def draw(seed,temp=.5,p=.9,limit=256,w=W):
    rng=np.random.default_rng(seed); ids=[1];cache={}
    for _ in range(limit):
        logits=forward(ids[-1:],w,cache=cache)[-1]
        rank=np.argsort(-logits); pr=soft(logits[rank]/temp)
        pr[pr.cumsum()-pr>=p]=0
        ids.append(int(rng.choice(rank,p=pr/pr.sum())))
        if ids[-1]==2:break
    return ids
def save(name,data): (root/name).write_text(json.dumps(data,ensure_ascii=False,allow_nan=False,indent=2))
if __name__=='__main__':
    print(meta)
    for seed in range(3):
        ids=draw(seed);print(len(ids),render(ids))
        c={};y=np.concatenate([forward([i],cache=c) for i in ids]);print('cached delta',np.max(abs(y-forward(ids))))
