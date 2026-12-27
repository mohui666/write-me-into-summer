/* Replay the exact checkpoint behind the feature. This exports evidence for review.
   The game contains no story text, probability curves or results from this file. */
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const {m,sub}=require('../local.cjs'),s=m.matrix(),e=m.e;
const grouped=require('../check/subsets.json');
assert.deepEqual(s.cells.map(v=>v.id),grouped.ids);
assert.equal(s.step,77);
assert.equal(s.base.length,144);
assert.equal(s.cells.length,12);
assert(!s.prefixText.includes('Robin'));
const one=(mask,level=1)=>{
 const r=s.run(level,mask,0);
 const lines=m.sentences([s.previous.at(-1),...r.seq]);
 return {mask,scale:1-level,extra:r.patch.slice(s.base.length).map(x=>x[0]),pAnd:r.pAnd,pStood:r.pStood,
     next:r.token,words:r.words,seq:r.seq,ended:r.ended,firstEnglish:lines[0],firstChinese:sub.translate(lines[0]).text};
};
const base=one(0),joint=one(s.all),three=one(s.trio),singles=s.cells.map(v=>one(1<<v.i));
assert.equal(joint.next,16);assert.equal(three.next,16);assert.equal(three.firstEnglish,joint.firstEnglish);
assert.equal(base.next,254);assert.equal(base.seq.includes(5),false);
assert.equal(joint.seq[2],5);assert.equal(three.seq[2],5);
assert.equal(base.words.split('. ').slice(1).join('. '),three.words.split('. ').slice(1).join('. '));
assert(singles.every(r=>r.next===254&&!r.seq.includes(5)));
for(const r of [base,joint,three])assert(r.ended);
for(const r of [base,joint,three])assert.deepEqual(r,one(r.mask));
const count=x=>x.toString(2).split('1').length-1;
const rows=Array.from({length:13},(_,n)=>({zero:n,sets:0,and:0,stood:0,alsoRobin:0}));
const triples=[];
for(let mask=0;mask<=s.all;mask++){
 const n=count(mask),row=rows[n]; row.sets++;
 const r=e.run(m.prefix.concat(s.previous),{kind:'group',patch:s.adjust(1,mask)},m.seed,n===3?3:1,m.temp,s.step-1);
 assert.equal(r.seq[0],grouped.firstTokens[mask],'mask '+mask);
 assert([16,254].includes(r.seq[0]));
 row[e.pretty(r.seq[0])]++;
 if(n===3&&r.seq[0]===16){row.alsoRobin+=+(r.seq[2]===5);triples.push(mask)}
}
assert.equal(rows[3].alsoRobin,16);assert.deepEqual(rows.slice(0,4).map(v=>v.and),[0,0,0,16]);
const curve=Array.from({length:101},(_,j)=>{
 const r=s.run(j/100);
 return {percent:j,stood:r.pStood,and:r.pAnd,token:r.token,first:r.words,zh:sub.translate(r.words).text};
});
const result={model:'raincandy-u/MacroStories @ dc1ef998',parameterCount:e.numbers.length,seed:m.seed,temperature:m.temp,
  displayNames:e.words.slice(4,7),prompt:m.prefix,prefixGenerated:s.previous,prefixText:s.prefixText,step:s.step,
  saveEdits:s.base,layer:e.addr(s.origin).full,shape:[32,48],indexOrigin:0,selected:s.cells,
  base,joint,three,singles,subsetCounts:rows.map(r=>{if(r.zero!==3)delete r.alsoRobin;return r}),triples,curve};
fs.writeFileSync(path.join(__dirname,'../check/matrix.json'),JSON.stringify(result,null,2)+'\n');
console.log(rows);console.log('First sampled change at 1% resolution',curve.find(q=>q.token===16));
console.log('Distinct first sentences',Array.from(new Set(curve.map(x=>x.first+' • '+x.zh))));
console.log('Saved original, 12 singles, 12 and 3 together, 4096 combinations and 101 point sweep');
