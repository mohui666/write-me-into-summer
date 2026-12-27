// Shared by the browser and the local build. No model-specific Python code is fetched.
const MacroFiles = (() => {
  'use strict';
  const revision = 'dc1ef998bf5331f7f70a77c815ed3e4f643a0ba7';
  const root = 'https://huggingface.co/raincandy-u/MacroStories/resolve/' + revision + '/';
  const files = [
    {name:'model.safetensors', size:81364, sha:'b1bd72cc56466a5f3319df121d62fa9da908e40617eb91333bdee49dfc77271f'},
    {name:'tokenizer.json', size:10223, sha:'9158650751315a6f88c82bda25a0f95692d44e5d289b3bfacba8463e12f321fe'}
  ];
  function encode(bytes) {
    let s = '';
    for (let i=0; i<bytes.length; i+=8192) s+=String.fromCharCode(...bytes.subarray(i,i+8192));
    return btoa(s);
  }
  const unbase64 = s => Uint8Array.from(atob(s),c=>c.charCodeAt(0));
  async function check(bytes,spec) {
    if (!globalThis.crypto?.subtle) throw Error('请使用 HTTPS、localhost 或本地单文件版');
    if(bytes.length!==spec.size) throw Error(spec.name+' 大小不符，请下载对应版本');
    const hash = new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
    const hex = Array.from(hash,b=>b.toString(16).padStart(2,'0')).join('');
    if(hex!==spec.sha) throw Error(spec.name+' 校验失败，请重新下载');
    return bytes;
  }
  async function decode(pair) {
    const [bytes,tokenizer]=await Promise.all(files.map((s,i)=>check(pair[i],s)));
    const headerSize = Number(new DataView(bytes.buffer,bytes.byteOffset,bytes.length).getBigUint64(0,true));
    const offset = 8+headerSize;
    const read = a => JSON.parse(new TextDecoder().decode(a));
    const header = read(bytes.subarray(8,offset));
    const entries = Object.entries(header).filter(([,t])=>t.shape)
      .sort((a,b)=>a[1].data_offsets[0]-b[1].data_offsets[0]);
    const keys=['bias','exit','E','A1','A2','D','G','U','F1','F2','K','O','Q','V','N'];
    const meta={};
    entries.forEach(([name,d],i)=>{
      const [start,end] = d.data_offsets;
      meta[keys[i]] = [name,start/4,end/4,d.shape];
    });
    const vocabulary=[];
    for (const [token,id] of Object.entries(read(tokenizer).model.vocab))
      vocabulary[id]=token.replaceAll('Ġ',' ');
    const weights=encode(bytes.subarray(offset));
    if (vocabulary.length!==378 || (bytes.length-offset)!==19969*4 || entries.length!==keys.length)
      throw Error('模型结构与此版本不一致');
    return {meta,vocabulary,weights};
  }
  return {revision,root,files,encode,unbase64,decode,check};
})();
if(typeof module!=='undefined' && module.exports)module.exports=MacroFiles;
