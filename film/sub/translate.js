// Small bidirectional GRU encoder, autoregressive character decoder and Luong attention.
// No precompiled stories, translations or choice IDs are read here.
function createSubtitleModel(data) {
  'use strict';
  const {src,dst,length,limit}=data,W={};
  for(const [k,d] of Object.entries(data.weights)){
    const r=Uint8Array.from(atob(d.v),c=>c.charCodeAt(0));
    W[k]=new Float32Array(r.buffer);
  }
  const lex=new Map(src.map((v,i)=>[v,i]));
  const zeros=n=>new Float64Array(n);
  const sigmoid=t=>1/(1+Math.exp(-t));
  const row=(key,i)=>W[key+'.weight'].subarray(i*64,i*64+64);
  function mat(m,b,x) {
    let y=zeros(b.length),k=0;
    for(let i=0;i<y.length;i++){
      let v=b[i];
      for(let j=0;j<x.length;j++)v+=m[k++]*x[j];
      y[i]=v;
    }
    return y;
  }
  const dense=(k,x)=>mat(W[k+'.weight'],W[k+'.bias'],x);
  function gru(k,x,h,rev=false) {
    const tag=rev?'_reverse':'';
    const n=h.length,a=mat(W[k+'.weight_ih_l0'+tag],W[k+'.bias_ih_l0'+tag],x);
    const b=mat(W[k+'.weight_hh_l0'+tag],W[k+'.bias_hh_l0'+tag],h);
    for(let i=0;i<n;i++){
      const r=sigmoid(a[i]+b[i]),z=sigmoid(a[n+i]+b[n+i]);
      h[i]=Math.tanh(a[2*n+i]+r*b[2*n+i])*(1-z)+z*h[i];
    }
  }
  function start(english) {
    const tokens=english.toLowerCase().match(/[a-z]+|[^a-z\s]/g)||[];
    const ids=tokens.map(w=>lex.get(w)||1),n=ids.length;
    const valid=!!n&&n<=length&&!ids.includes(1);
    const enc=Array.from({length:n},()=>zeros(128)),avg=zeros(128);
    if(valid) {
      for(let dir=0;dir<2;dir++){
        const h=zeros(64)
        for(let i=0;i<length;i++){
          const p=dir?length-1-i:i;
          gru('encoder',row('src',ids[p]||0),h,dir===1);
          if(p<n)enc[p].set(h,64*dir);
        }
      }
      for(const v of enc)for(let i=0;i<128;i++)avg[i]+=v[i]/n;
    }
    const hidden=dense('start',avg).map(Math.tanh),u=zeros(256);
    let next=1,done=!valid,result='',confidence=1,steps=0;
    function step() {
      if(done)return '';
      gru('decoder',row('dst',next),hidden);
      const scores=zeros(n);let sum=0;
      for(let j=0;j<n;j++){
        let s=0;for(let i=0;i<128;i++)s+=enc[j][i]*hidden[i];
        sum+=(scores[j]=Math.exp(s*.25));
      }
      u.set(hidden);u.fill(0,128);
      for(let j=0;j<n;j++){
        const w=scores[j]/sum;
        for(let i=0;i<128;i++)u[128+i]+=enc[j][i]*w;
      }
      const logits=dense('project',dense('combine',u).map(Math.tanh));
      next=0;
      for(let i=1;i<logits.length;i++)if(logits[i]>logits[next]) next=i;
      let z=0;for(let i=0;i<logits.length;i++)z+=Math.exp(logits[i]-logits[next]);
      confidence=Math.min(confidence,1/z);
      if(next<3||++steps>limit){done=true;return '';}
      result+=dst[next];return dst[next];
    }
    return {get done(){return done},get text(){return result},get confidence(){return confidence},valid,step};
  }
  function translate(en) {
    const d=start(en);
    while(!d.done)d.step();
    return {text:d.text,confidence:d.confidence,valid:d.valid};
  }
  return {start,translate};
}
if(typeof module!=='undefined'&&module.exports)module.exports=createSubtitleModel;
