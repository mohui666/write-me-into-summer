"""Rebuild the 2,100 candidate sets from the discovery atlas and the checkpoint.
The atlas only supplies the mean single-parameter TV for each of D's 1,536 cells.
The preferred continuation was selected for this story after inspecting the outputs.
"""
from pathlib import Path
import json
import sys
import numpy as np

base = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(base/'src'))
from core import forward, W, meta

read = lambda name: json.loads((base/'film/check'/name).read_text())
plan = json.loads((base/'film/routes.json').read_text())
first, tail, _ = read('selected.json')['kite']
prefix = plan['prefix'] + first + tail[:np.flatnonzero(np.array(tail) == 8)[2]+3]
assert len(prefix) == len(plan['prefix'])+76 and prefix[-2:] == [13,4]
route = plan['routes']['kite']
patch = dict(route['first']+route['second'][0])
save = W.copy()
for i, factor in patch.items():
    save[i] *= factor

lo, hi = meta['D'][1:3]
tv = np.array(read('discovery-tv.json'))
assert len(tv) == hi-lo == 1536
base_logits = forward(prefix, save)[-1]
shortlist = []
for i, effect in enumerate(tv,lo):
    if i in patch or i == 13251 or not 3e-5 < effect < .12:
        continue
    trial = save.copy()
    trial[i] *= .875
    delta = forward(prefix, trial)[-1]-base_logits
    score = (delta[16]-delta[254])*8/plan['temp']
    if .13 < score < .89:
        shortlist.append(i)
ids = np.array(shortlist)
rows, cols = np.divmod(ids-lo,48)
windows = []
for y in range(23):
    for x in range(39):
        block = ids[(y <= rows)&(rows < y+10)&(x <= cols)&(cols < x+10)]
        if len(block) >= 12:
            windows.append(block)
rng = np.random.default_rng(2392)
sets = [sorted(map(int,rng.choice(windows[rng.integers(len(windows))],12,replace=False)))
        for _ in range(2100)]
out = base/'tmp/candidates.json'
out.write_text(json.dumps(sets))
print(len(ids),'eligible cells,',len(windows),'windows,',len(sets),'draws')
print('Selected draw (1-based)',sets.index(plan['matrix']['ids'])+1)
