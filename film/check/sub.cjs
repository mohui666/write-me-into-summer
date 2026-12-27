const t=require('../sub/translate.js')(require('../sub/weights.json')),pairs=require('./phrases.json'),fs=require('fs'),assert=require('assert').strict;
const cn=fs.readFileSync(__dirname+'/../zh.txt','utf8').trim().split('\n');
let min=1;
console.time('subtitles')
for(let i=0;i<pairs.length;i++){
 const z=t.translate(pairs[i]);
 if(z.text!==cn[i])console.log(i,pairs[i],cn[i],z);
 assert.equal(z.text,cn[i]);min=Math.min(z.confidence,min)
}
console.timeEnd('subtitles');console.log('Chinese replay',pairs.length,'min confidence',min)
for(const str of ['The sun was bright.','Alex wanted to','Robin and Alex watched the flower.','Robin took the hammer.','Casey and Robin worked together.']) console.log(str,t.translate(str))
