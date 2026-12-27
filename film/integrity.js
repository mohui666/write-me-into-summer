// Lightweight replay fingerprint, used only to warn about accidental output drift.
// No output is repaired or substituted from a reference file.
function replayCode(ids,lines) {
  let a=2166136261,b=0;
  const s=ids.join(',')+'|'+lines.map(v=>v.en+'|'+v.zh).join('\n');
  for(let i=0;i<s.length;i++){
    const k=s.charCodeAt(i);
    a=Math.imul(a^k,16777619)>>>0;
    b=(b*65599+k)>>>0;
  }
  return a.toString(16).padStart(8,'0')+b.toString(16).padStart(8,'0');
}
if(typeof module!=='undefined'&&module.exports)module.exports=replayCode;
