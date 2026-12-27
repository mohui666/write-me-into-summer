"""Independent verification of each changed state visible in the final cut.
Uses the separate NumPy implementation and its own seeded Gumbel stream.
"""
from pathlib import Path
import sys,json
here=Path(__file__).resolve().parent
check=here.parent/'check'
sys.path.insert(0,str(check))
from replay import W,edit,forward,noise,soft,replay,np,render
d=json.loads((check/'matrix.json').read_text())
f=json.loads((check/'frame-weights.json').read_text())
base=edit(W,d['saveEdits'])
ix=np.array([c['id'] for c in d['selected']])
assert np.array_equal(W[ix],base[ix])
assert np.all(base[ix]!=0)
start=d['prompt']+d['prefixGenerated']
step=d['step']-1
assert step==len(d['prefixGenerated']) and render(start)==d['prefixText']
g=noise(step)
def calc(mask,level):
    w=base.copy()
    w[ix[(mask&(1<<np.arange(12)))!=0]]*=1-level
    lo=forward(start,w)[-1];prob=soft(lo/.5)
    return w,int((lo+g).argmax()),prob[254],prob[16]
err=0;states=set();segments={}
for row in f['frames']:
    time,how,v,tok=row[:4]
    if how=='single':key=(1<<int(np.where(ix==v)[0][0]),1)
    elif how=='joint':key=(4095,v)
    elif how=='restore':key=(v,1)
    states.add(key)
    w,i,a,b=calc(*key)
    assert tok==i
    if len(row)>4:err=max(err,abs(a-row[4]),abs(b-row[5]))
    segments[how]=segments.get(how,0)+1
assert err<3e-8
for group in [d['base'],d['three'],d['joint']]+d['singles']:
    w,i,a,b=calc(group['mask'],1)
    assert i==group['next']
    assert max(abs(a-group['pStood']),abs(b-group['pAnd']))<1e-10
    replay(start,group['seq'],w,step)
    assert render([start[-1]]+group['seq'])==group['words']
for key,name in [('base','saved'),('joint','changed'),('three','trio')]:
    ids=[w[2] for w in f['generated'] if w[1]==name]
    assert render([start[-1]]+ids)==d[key]['firstEnglish']
    assert ids==d[key]['seq'][:len(ids)]
out={'frames_checked':segments,'unique_states':len(states),'max_probability_error':float(err),
     'replayed_full_continuations':15,'all_three_on_screen_sentences_exact':True}
print(out)
(check/'matrix-reference.json').write_text(json.dumps(out,indent=2)+'\n')
