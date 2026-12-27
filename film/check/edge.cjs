// Exercise a varied set of arbitrary parameter combinations and replays.
const {m,sub}=require('../local.cjs'),{createSummerGame,createLiveDecoder}=require('../live.js'),assert=require('node:assert/strict'),fs=require('fs');
const code=require('../integrity.js'),checks=require('./codes.json');
const verify=(key,ids,lines)=>code(ids,lines)===checks[key];
function assertReference(){
  const g=createSummerGame(m,sub,createLiveDecoder,{}, {verify});
  const n=g.g;
  for(const key of m.names)for(let i=0;i<2;i++){
    const snap={v:3,mode:'end',levels:g.alev(key),two:g.blev(i),seed:230};
    g.load(snap);assert(n.checked&&n.completed&&n.ending===i);
    const expected=n.history.map(q=>[q.en,q.zh]);
    for(const j of [0,Math.floor(expected.length/2),expected.length-1]){
      g.act('logline/'+j);
      assert.deepEqual(n.history.map(q=>[q.en,q.zh]),expected.slice(0,j+1));
      const a=g.snapshot();g.act('home');g.load(a);
      assert.deepEqual(n.history.map(q=>[q.en,q.zh]),expected.slice(0,j+1));
      g.load(snap);
    }
    const saved=g.snapshot();g.act('branch');assert(n.mode==='choice'&&n.act===1);
    g.act('choose/'+(1-i));while(n.mode==='story'){g.complete();g.advance();}
    assert(n.mode==='end'&&n.checked&&n.ending===1-i);g.load(saved);assert(n.ending===i&&n.checked);
  }
  const bad=createSummerGame(m,sub,createLiveDecoder,{}, {verify:()=>false});
  bad.load({v:3,mode:'end',levels:g.alev('kite'),two:g.blev(1),seed:230});
  assert(bad.g.drift&&!bad.g.completed&&!bad.g.seen.kite1);
  console.log('Resuming middle of sentence history, branching again, and drift warning OK');
}
function sweep(n=50){
  let r=40202;const next=()=>r=(Math.imul(r,1664525)+1013904223)>>>0;
  let checked=0,solo=0,end=0,diff=0;
  const stories=new Set();
  const g=createSummerGame(m,sub,createLiveDecoder,{}, {verify});
  for(let i=0;i<n;i++) {
    const a=Array.from({length:4},()=>next()%181),b=[next()%181,next()%181],seed=(i%2===1)?230:next();
    const snap={v:3,mode:'end',levels:a,two:b,seed};
    g.load(snap);
    assert.equal(g.g.mode,'end');const ids=g.g.history.flatMap(l=>l.ids).filter(t=>t!==2);
    const full=m.e.run(m.prefix,{kind:'group',patch:m.mix(a)},seed);
    let raw=full.seq;
    if(g.g.first) {
       const h=g.g.first.seq,output=m.e.run(m.prefix.concat(h),{kind:'group',patch:g.g.activePatch},seed,m.limit-h.length,m.temp,h.length);
       assert.deepEqual(h,full.seq.slice(0,h.length));
       raw=h.concat(output.seq);checked++;
       if(raw.join(' ')!==full.seq.join(' '))diff++;
    }else solo++;
    if(raw.at(-1)===2)end++;
    assert.deepEqual(ids,raw.filter(t=>t!==2));
    stories.add(ids.join(','));
  }
  const report={runs:n,reachedSecond:checked,onePass:solo,secondChangedText:diff,naturalEnd:end,distinct:stories.size};
  fs.writeFileSync(__dirname+'/edge.json',JSON.stringify(report,null,2));console.log(report);
}
assertReference();sweep(50);
