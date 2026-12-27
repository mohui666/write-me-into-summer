const fs=require('fs'),{m,sub}=require('../local.cjs'),code=require('../integrity.js'),pairs=require('./phrases.json');
const map=Object.fromEntries(pairs.map((s,i)=>[s,fs.readFileSync(__dirname+'/../zh.txt','utf8').trim().split('\n')[i]])),out={};
for(const r of require('./paths.json')) {
 const a=m.first(r.scene),b=m.second(a,r.ending);
 const lines=a.sentences.concat(b.sentences).map(t=>({en:t,zh:map[t]}));
 if(lines.some(z=>!z.zh))throw Error('missing training line');
 out[r.scene+r.ending]=code(r.head.concat(r.tail),lines);
}
fs.writeFileSync(__dirname+'/codes.json',JSON.stringify(out));console.log('Verified distinct checksums',new Set(Object.values(out)).size)
