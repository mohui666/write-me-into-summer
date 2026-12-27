const assert=require('assert').strict;
const {createSummerGame,createLiveDecoder}=require('../live.js');
const c=require('../sub/translate.js')(require('../sub/weights.json'));
const m=require('../model.js')(require('../../lab/engine.js'),require('../../tmp/lab.json'),require('../routes.json'));
const target=require('./selected.json');
const t=createSummerGame(m,c,createLiveDecoder), {g,act,advance,update,complete}=t;
let ts=0,lines=0;
function to(mode) {
  let safety=0;
  while(g.mode!==mode){
    assert.ok(safety++<30,g.mode+' to '+mode);
    if(g.mode==='story'){
      if(!g.line.done){update(ts+=3000)}
      if(g.mode===mode)break;
      if(!g.line.zh)console.log('NO CN',g.line.en,g.line.status)
      assert(g.line.done&&g.line.zh);
      lines++;
    }
    advance();
  }
}
for(let route of t.keys){
  act('start');to('choice');const p=g.choices.find(x=>x.key===route);assert(p);
  console.log(route,p.zh)
  act('choose/'+route);
  assert(g.decode.seq.length<=1);assert(!g.line.done);
  to('choice');assert.deepEqual(g.first.seq,target[route][0]);
  console.log(g.choices.map(z=>z.zh));act('panel/save');act('save/0');if(g.pendingSave===0)act('save/0');
  for(const j of [0,1]){
    if(j){act('panel/load');act('load/0');assert.equal(g.mode,'choice');assert.equal(g.act,1)}
    act('choose/'+j);to('end');
    assert.deepEqual(g.decode.seq,target[route][j+1]);assert.equal(g.ending,j);
    assert.equal(g.history.map(x=>x.en).join(' '),m.t(m.prefix.slice(6).concat(...[target[route][0],target[route][j+1]])));
    assert(g.completed);
  }
  act('home')
}
console.log('Verified',Object.keys(g.seen).length,'endings and',lines,'bilingual screens. Runtime tokens', g.stats);
