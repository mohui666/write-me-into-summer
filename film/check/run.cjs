const fs=require('fs'),assert=require('node:assert/strict')
const model=require('../model.js')(require('../../lab/engine.js'),require('../../tmp/lab.json'),require('../routes.json'))
const target=require('./selected.json'), base=model.free([0,0,0,0]), all=[],txt=new Set();
console.log('Unedited',base.full)
for(const n of model.names){
 const a=model.first(n),pa=a.prob[a.seq[0]]
 assert.equal(a.scene,n);assert.deepEqual(a.seq,target[n][0]);assert.ok(!a.ended)
 const noMore=model.decode(a.seq,a.patch);
 const pieces=[a.sentences]
 let duo=[];
 for(const i of [0,1]){
  const b=model.second(a,i);duo.push(b);
  assert.deepEqual(b.seq,target[n][1+i]);assert.equal(b.ending,i);
  assert.ok(b.ended);assert.notDeepEqual(b.seq,noMore.seq);
  assert.equal(b.patch.length,new Set(b.patch.map(c=>c[0])).size)
  assert.ok(b.patch.every(([j,f])=>j!==13251&&f!==1&&model.e.numbers[j]!==0))
  pieces.push(b.sentences);
  const same=model.free(null,a,[100*(1-i),100*i]);
  assert.equal(same.full,model.t(model.prefix.concat(a.seq,b.seq)));
  const prev=model.t(model.prefix.concat(a.seq));
  all.push({scene:n,ending:i,first:a.patch,second:b.extra,initial:model.prefix,head:a.seq,tail:b.seq,story:same.full,pFirst:pa,noMore:noMore.seq})
 }
 console.log(n,'start',a.patch.length,'p',pa.toFixed(5),'extras',duo.map(b=>b.extra.length),'diverge at',duo[0].seq.findIndex((x,j)=>duo[1].seq[j]!==x),'full lengths',duo.map(b=>b.seq.length+a.seq.length))
 pieces.flat().forEach(t=>txt.add(t));
}
assert.equal(model.free([0,0,0,0]).full,base.full)
console.log('vocabulary of lines',txt.size)
fs.writeFileSync(__dirname+'/paths.json',JSON.stringify(all))
fs.writeFileSync(__dirname+'/phrases.json',JSON.stringify([...txt],null,1))
