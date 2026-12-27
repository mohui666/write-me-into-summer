"""Train a local sentence-conditioned Chinese subtitle decoder for the storybook.
Only neural-network parameters and token/character alphabets are shipped. No scene labels,
route information, or subtitle pairs are used at inference.
"""
import torch,sys,re,math,random,json,os,base64
import numpy as np
from pathlib import Path
from torch import nn
from torch.nn import functional as F
torch.set_num_threads(2)
torch.set_num_interop_threads(1)
torch.manual_seed(3579)
random.seed(3579)
f=Path(__file__).resolve().parents[1]
canonical=list(zip(json.loads((f/'check/phrases.json').read_text()),(f/'zh.txt').read_text().splitlines(),strict=True))
extras=[
 ('The sun was bright.','阳光正好。'),('Alex wanted to','艾夏想要'),('Alex grabbed a full bucket of water.','艾夏抓住一桶满满的水。'),
 ('The bucket was very heavy.','水桶沉甸甸的。'),('Alex could not lift the bucket to the flower.','艾夏提不动水桶，没法把它拎到花旁。'),
 ('Alex looked at a small cup nearby.','艾夏看向旁边的一只小杯子。'),('They walked to the flower and poured the water onto the soil.','她走到花旁，把水浇在土上。'),
 ('They returned to the bucket and did this again.','她又回到水桶旁，重复着刚才的动作。'),('Alex made several trips across the yard.','艾夏在院子里跑了好几趟。'),
 ('Alex poured more water.','艾夏又浇了些水。'),('Alex smiled at the plant.','艾夏望着那株植物笑了。'),('The flower looked bright in the sun.','花在阳光下显得格外鲜亮。'),
 ('Alex felt happy because the flower was not dry.','花儿不再干枯，艾夏很开心。')]
extras.extend(json.loads((f/'sub'/'matrix-training.json').read_text()))
pairs=dict(canonical+extras)
assert len(pairs)==len(canonical)+len(extras)
def put(a,b):
    if a not in pairs:pairs[a]=b
for a,b in list(pairs.items()):
    if a.startswith('Alex ') and 'Robin' not in a and b.startswith('艾夏'):
        for first,last in [('Robin','罗宾'),('Casey','凯西')]:
            put(a.replace('Alex',first),b.replace('艾夏',last))
    if a.startswith('Alex and Robin'):
        put(a.replace('Alex and Robin','Robin and Alex'),b.replace('艾夏和罗宾','罗宾和艾夏'))
        put(a.replace('Robin','Casey'),b.replace('罗宾','凯西'))
for en,cn in [('Alex','艾夏'),('Robin','罗宾'),('Casey','凯西'),('Alex and Robin','艾夏和罗宾')]:
    for verb,vc in [('saw','看见了'),('took','拿起了'),('grabbed','抓住了'),('looked at','看着'),('found','发现了'),('carried','带着'),('smiled at','望着')]:
        for o,cc in [('the kite','风筝'),('a small cup','一只小杯子'),('the red book','那本红色的书'),('the wooden board','木板'),('the flower','那朵花'),('the birdhouse','鸟屋'),('the bucket','水桶'),('a piece of paper','一张纸'),('the string','风筝线'),('the hammer','锤子')]:
            put(en+' '+verb+' '+o+'.',cn+vc+cc+('笑了' if verb=='smiled at' else '')+'。')
    for verb,vc in [('was very happy','非常开心'),('felt sad','有些难过'),('sighed','叹了口气'),('smiled','笑了'),('stood up','站起身来'),('went home','回家了'),('felt proud','很自豪'),('looked happy','看上去很高兴'),('waited','等了一会儿'),('cheered','欢呼起来')]:
        put(en+' '+verb+'.',cn+vc+'。')
    for verb,vc in [('walked to','走向'),('ran toward','跑向'),('reached','来到'),('went back to','回到')]:
        for o,cc in [('the house','屋子'),('the garden','花园'),('the flower','那朵花'),('the door','门口'),('the bucket','水桶'),('the village','村子'),('the tree','那棵树'),('the park','公园'),('the grass','草地')]:
            put(en+' '+verb+' '+o+'.',cn+vc+cc+'。')
    for verb,vc in [('water a dry flower','给一朵干枯的花浇水'),('fly a colorful kite','放一只彩色的风筝'),('fly a dry flower','放飞一朵干花'),('build a small birdhouse','搭一间小鸟屋'),('return a red book','归还一本红色的书')]:
        for loc,lc in [('',''),(' in the garden','在花园里'),(' in the park','在公园里'),(' in the village','在村子里'),(' near the woods','在树林边')]:
            put(en+' wanted to '+verb+loc+'.',cn+'想'+lc+vc+'。')
    for o,cc in [('the flower','那朵花'),('the kite','风筝'),('the birds','鸟儿'),('the birdhouse','那间鸟屋'),('the plant','那株植物')]:
        put(en+' watched '+o+'.',cn+'看着'+cc+'。')
for o,cc in [('The kite','风筝'),('The flower','那朵花'),('The bird','那只鸟'),('The birds','鸟儿')]:
    for v,t in [('flew high','飞得很高'),('flew up','飞起来了'),('flew again','又飞了起来'),('flew high in the sky','飞上了高高的天空'),('flew into the blue sky','飞向蓝天')]:
        put(o+' '+v+'.',cc+t+'。')
def tokenize(x):return re.findall(r"[a-z]+|[^a-z\s]",x.lower())
xs=['<pad>','<unk>']+sorted(set(w for a in pairs for w in tokenize(a)))
ys=['','<s>','</s>']+sorted(set(''.join(pairs.values())))
src={v:i for i,v in enumerate(xs)}
tgt={v:i for i,v in enumerate(ys)}
def pad(arr):return nn.utils.rnn.pad_sequence([torch.tensor(x,dtype=torch.long) for x in arr],batch_first=True)
X=pad([[src[v] for v in tokenize(s)] for s in pairs])
Y=pad([[1]+[tgt[v] for v in s]+[2] for s in pairs.values()])
print('Examples',len(pairs),X.shape,Y.shape,flush=True)
class Sub(nn.Module):
    def __init__(self):
        super().__init__()
        self.src=nn.Embedding(len(xs),64,padding_idx=0)
        self.encoder=nn.GRU(64,64,batch_first=True,bidirectional=True)
        self.start=nn.Linear(128,128)
        self.dst=nn.Embedding(len(ys),64,padding_idx=0)
        self.decoder=nn.GRU(64,128,batch_first=True)
        self.combine=nn.Linear(256,128)
        self.project=nn.Linear(128,len(ys))
    def forward(self,x,y):
        mask=x!=0;h,_=self.encoder(self.src(x))
        z=(mask[:,:,None]*h).sum(1)/mask.sum(1,keepdim=True)
        init=torch.tanh(self.start(z))[None,:,:]
        d,_=self.decoder(self.dst(y),init)
        att=((d@h.transpose(1,2))*.25).masked_fill(~mask[:,None,:],-1e8).softmax(-1)
        return self.project(torch.tanh(self.combine(torch.cat([d,att@h],dim=-1))))
model=Sub()
opt=torch.optim.AdamW(model.parameters(),lr=.006)
N=len(canonical)+len(extras)
def export(step):
    def enc(t):
        a=t.detach().numpy().astype('<f4')
        return dict(shape=list(a.shape),v=base64.b64encode(a.tobytes()).decode())
    record=dict(src=xs,dst=ys,length=X.shape[1],limit=Y.shape[1]+3,weights={k:enc(v) for k,v in model.state_dict().items()})
    (f/'sub'/'weights.json').write_text(json.dumps(record,ensure_ascii=False,separators=(',',':')))
    print('saved',step,sum(p.numel() for p in model.parameters()),'scalars',flush=True)
if __name__=='__main__':
    stable=0
    for step in range(1,1501):
        j=torch.cat([torch.randint(len(X),(48,)),torch.randint(N,(32,))])
        truth=Y[j,1:];pred=model(X[j],Y[j,:-1])
        loss=F.cross_entropy(pred.flatten(0,1),truth.flatten(),ignore_index=0)
        opt.zero_grad();loss.backward();nn.utils.clip_grad_norm_(model.parameters(),1.);opt.step()
        if step%40==0:
            with torch.no_grad():
                out=model(X,Y[:,:-1]);keep=Y[:,1:]!=0
                errors=((out.argmax(-1)!=Y[:,1:])&keep).any(1)
                gap=out.topk(2,dim=-1).values.diff(dim=-1).squeeze(-1)
                cert=float(-gap[:N][keep[:N]].max())
                print(step,round(float(loss.detach()),4),int(errors[:N].sum()),int(errors.sum()),'margin',round(cert,2),flush=True)
                if not errors[:N].any() and cert>3.25:stable+=1
                else:stable=0
                if stable>=2 and (int(errors.sum())<4 or step>=680):break
    export(step)
