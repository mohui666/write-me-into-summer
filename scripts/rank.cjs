// Re-score the scout's sets with the same decoder used at play time.
const {m}=require('../film/local.cjs'),assert=require('node:assert/strict');
const s=m.matrix(),sets=require('../tmp/candidates.json');
const kept=[];
const pattern=/^and Robin (?:stood up and )?ran (?:toward the (?:wind|grass)|across the grass)\.$/;
for(const cells of sets){
  const patch=s.base.concat(cells.map(i=>[i,0]));
  const r=m.decode(s.previous,patch);
  if(!r.ended||[0,3].some(i=>r.seq.includes(i))||r.prob[16]<.5||!pattern.test(r.sentences[0]))continue;
  kept.push({cells,pAnd:r.prob[16],continuation:r.words});
}
kept.sort((a,b)=>b.pAnd-a.pAnd);
const chosen=kept.findIndex(r=>r.cells.join()===s.cells.map(c=>c.id).join());
console.log('Kept',kept.length,'of',sets.length,'draws. Selected rank:',chosen+1);
assert(chosen>=0);
console.log(kept[chosen]);
require('node:fs').writeFileSync(require('node:path').join(__dirname,'../tmp/ranked.json'),JSON.stringify(kept));
