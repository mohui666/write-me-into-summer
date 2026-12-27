// The only inputs to inference are the frozen checkpoint, prefix, scales and decoding parameters.
function createSummerModel(createEngine, dataset, score) {
  'use strict';
  const e = createEngine(dataset), {prefix,seed,temp,limit,routes}=score;
  const names=Object.keys(routes), normal=names.filter(k=>routes[k].first);
  const t=seq=>e.text(seq).trim();
  const sentences=seq=>t(seq).split(/(?<=\.)\s+/u);
  function combine(pairs) {
    const m=new Map();
    for (const [patch,level] of pairs) if(level!==0) {
      for(const [j,f] of patch)m.set(j,(m.get(j)||0)+(f-1)*level);
    }
    return Array.from(m,([j,v])=>[j,v+1]).filter(([j,v])=>v!==1 && e.numbers[j]!==0);
  }
  const mix=levels=>combine(normal.map((n,i)=>[routes[n].first,(levels[i]||0)/100]));
  function firstMask(name){
    const r=routes[name];
    return r.first||mix(r.mix.map(x=>Math.round(x*100)));
  }
  function decode(prev,patch,n=0) {
    const q=e.run(prefix.concat(prev),{kind:'group',patch},seed,limit-prev.length,temp,prev.length,n);
    const words=t(q.seq);
    return {seq:q.seq,sentences:sentences(q.seq),words,ended:q.ended,patch,prob:e.prob(q.trace[0].logits,temp)};
  }
  function pattern(seq){
    if(seq[0]===177 && seq.includes(27) && seq.indexOf(27)<seq.indexOf(8))return 'dream';
    if(seq[0]===177 && seq.includes(31))return 'kite';
    if(seq[0]===30 && seq.includes(27))return 'water';
    if(seq[0]===197 && seq.includes(47))return 'book';
    if(seq[0]===171 && seq.includes(50))return 'house';
    return 'free';
  }
  function first(name) {
    const r=decode([],firstMask(name),routes[name].stop);
    r.scene=pattern(r.seq);
    r.sentences[0]=t(prefix.slice(6))+' '+r.sentences[0];
    return r;
  }
  function endIndex(scene,seq) {
    if(scene==='dream')return Number(seq.includes(89));             // flew
    if(scene==='book')return Number(seq.includes(143));             // direct speech
    if(scene==='house')return Number(seq.includes(241));            // birds
    return Number(seq.includes(5));                                // Robin
  }
  function second(a,j) {
    const extra=routes[a.scene].second[j];
    const r=decode(a.seq,a.patch.concat(extra));
    r.extra=extra;r.ending=endIndex(a.scene,r.seq);
    return r;
  }
  function free(levels,act=null,levels2=null) {
    let patch=act?null:mix(levels),prev=[];
    if (act) {
      prev=act.seq;
      patch=combine([[act.patch,1],...routes[act.scene].second.map((f,i)=>[f,levels2[i]/100])]);
    }
    const r=decode(prev,patch);
    r.scene=pattern(prev.length?prev:r.seq);
    r.full=t(prefix.concat(prev,r.seq));r.before=t(prefix.concat(prev));
    r.robin=prev.includes(5)||r.seq.includes(5);
    return r;
  }
  // The matrix close-up recreates a save by running the existing kite route.
  // Only the already generated prefix is retained. Every edit gets a fresh KV cache.
  function matrix() {
    const start=first('kite'),tail=second(start,0);
    let k=0,dots=0;
    while(k<tail.seq.length&&dots<3)if(tail.seq[k++]===8)dots++;
    if(tail.seq[k]!==13||tail.seq[k+1]!==4)throw Error('海风存档的正文发生变化');
    const previous=start.seq.concat(tail.seq.slice(0,k+2)),base=tail.patch;
    const {ids,trio}=score.matrix,all=(1<<ids.length)-1;
    const scales=new Map(base),weights=e.numbers.slice();
    for(const [j,s] of base)weights[j]*=s;
    const cells=ids.map((id,i)=>{
      const {key,index:[row,col]}=e.addr(id);
      if(key!=='D'||scales.has(id)||!weights[id])throw Error('矩阵位置冲突');
      return {id,i,row,col,before:weights[id]};
    });
    function adjust(strength,mask=all) {
      if(!(strength>=0&&strength<=1&&Number.isInteger(mask)&&mask>=0&&mask<=all))throw Error('矩阵编辑越界');
      return strength===0?base.slice():base.concat(cells.filter(v=>(1<<v.i)&mask).map(v=>[v.id,1-strength]));
    }
    function run(strength,mask=all,stop=1) {
      const patch=adjust(strength,mask),r=decode(previous,patch,stop);
      const words=t([previous.at(-1),...r.seq]);
      return {patch,seq:r.seq,words,prob:r.prob,ended:r.ended,mask,strength,token:r.seq[0],
        pAnd:r.prob[16],pStood:r.prob[254],robin:r.seq.includes(5)};
    }
    return {origin:dataset.meta.D[1],previous,base,weights,cells,all,trio,run,adjust,
      prefixText:t(prefix.concat(previous)),step:previous.length+1};
  }
  return {e,prefix,seed,temp,limit,names,normal,routes,firstMask,first,second,free,decode,pattern,mix,combine,t,sentences,endIndex,matrix};
}
if(typeof module!=='undefined'&&module.exports)module.exports=createSummerModel;
