// Full replay of the 4,096 switch states. No result labels enter the decoder.
const {m}=require('../film/local.cjs');
const assert=require('node:assert/strict');
const s=m.matrix(),firstTokens=[],phrases={};
const summary=Array.from({length:13},(_,cells)=>({cells,sets:0,first:{}}));
for(let mask=0;mask<=s.all;mask++){
  const r=s.run(1,mask,0);
  assert(r.ended,'no EOS for '+mask);
  const first=m.sentences([s.previous.at(-1),...r.seq])[0];
  phrases[first]=(phrases[first]||0)+1;
  const row=summary[mask.toString(2).split('1').length-1];
  row.sets++;
  row.first[r.token]=(row.first[r.token]||0)+1;
  firstTokens.push(r.token);
}
const computed={ids:s.cells.map(c=>c.id),summary,firstTokens};
assert.deepEqual(computed,require('../film/check/subsets.json'));
assert.deepEqual(phrases,require('../film/check/subset-phrases.json'));
console.table(phrases);
console.log('All',firstTokens.length,'natural endings and first tokens match.');
