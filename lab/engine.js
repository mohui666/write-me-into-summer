// Independent single-token decoder for raincandy-u/MacroStories @ dc1ef998.
// Scalar IDs index the Float32 checkpoint in byte order. All arithmetic is Float64.
// The controlled models never modify the checkpoint or each other's KV cache.
function createStoryEngine(dataset) {
  'use strict';
  const words=dataset.vocabulary.slice(),raw=atob(dataset.weights);
  const bin=Uint8Array.from(raw,c=>c.charCodeAt(0)), dv=new DataView(bin.buffer);
  const numbers=Float64Array.from({length:19969},(_,i)=>dv.getFloat32(i*4,true));
  const L=378,B=32,H=16,F=48, E=33,A1=12129,A2=12161,D=12193,G=13729,U=15265,F1=16801,F2=16833,K=16865,O=17377,Q=18401,V=19425,N=19937;
  if(words.length!==L||raw.length!==19969*4)throw Error('模型文件长度不正确');
  const f64=n=>new Float64Array(n);
  const names=['Alex','Robin','Casey'];
  words.splice(4,3,...names);
  const pretty=v=>v===0?'填充符':v===1?'开头':v===2?'结束符':v===3?'未知词':v===13?'空格':words[v].trim()||'空格';
  const text=ids=>Array.from(ids,i=>i===1||i===2?'':words[i]).join('');
  const addr=i=>{
    if(!Number.isInteger(i)||i<0||i>=numbers.length)throw RangeError('参数编号范围为 0–19968');
    for(const [key,[full,lo,hi,shape]] of Object.entries(dataset.meta))if(i>=lo&&i<hi) {
      const x=i-lo;
      return {key,full,index:shape.length===1?[x]:[Math.floor(x/shape[1]),x%shape[1]],value:numbers[i]};
    }
  };
  function mat(w,start,x,out) {
    const n=x.length;
    let p=start;
    for(let j=0;j<out.length;j++) {
      let s=0;
      for(let i=0;i<n;i++)s+=w[p++]*x[i];
      out[j]=s;
    }
  }
  function norm(w,start,x,out,resid) {
    let s=0;
    for(let i=0;i<B;i++)s+=x[i]*x[i];
    const gain=1/Math.sqrt(s/B+1e-6);
    for(let i=0;i<B;i++)out[i]=(resid?resid[i]:0)+x[i]*gain*w[start+i];
  }
  function rotate(x,off,cs,sn) {
    for(let i=0;i<8;i++) {
      const a=x[off+i],b=x[off+i+8];
      x[off+i]=a*cs[i]-b*sn[i]; x[off+i+8]=b*cs[i]+a*sn[i];
    }
  }
  function prob(logits,temp=1) {
    let best=-Infinity,total=0;
    for(let i=0;i<L;i++)if(logits[i]>best)best=logits[i];
    const y=f64(L);
    for(let i=0;i<L;i++)total+=(y[i]=Math.exp((logits[i]-best)/temp));
    for(let i=0;i<L;i++)y[i]/=total;
    if(!Number.isFinite(total))throw Error('出现非有限分数');
    return y;
  }
  // One random variate per (seed, generation step, token). No draws are consumed by the prefix.
  function noise(seed,t) {
    let a=(seed+Math.imul(t,0x9e3779b9))>>>0;
    const y=f64(L);
    for(let j=0;j<L;j++) {
      a=(a+0x6d2b79f5)>>>0;
      let k=Math.imul(a^(a>>>15),a|1);
      k^=k+Math.imul(k^(k>>>7),k|61);
      const u=(((k^(k>>>14))>>>0)+.5)/4294967296;
      y[j]=-Math.log(-Math.log(u));
    }
    return y;
  }
  function choose(logits,seed,step,temp) {
    let best=-Infinity,v=-1;
    const gn=noise(seed,step);
    for(let j=0;j<L;j++){
      const s=logits[j]+gn[j]*temp;
      if(s>best){best=s;v=j;}
    }
    return v;
  }
  // Intervention type: weight, unit, graft, control. factor=1 means native, 0 means off or full donor.
  function decoder(prefix,opt={},limit=192) {
    const {kind='control',id=0,factor=1,mask=15,scope='every',mix=false,via='both',second=-1}=opt;
    if(!Number.isFinite(factor)||factor<0||factor>2)throw RangeError('干预系数越界');
    if(kind==='unit'&&(!Number.isInteger(id)||id<0||id>=F||second>=F))throw RangeError('前馈单元范围为 0–47');
    const w=kind==='weight'||kind==='group'?numbers.slice():numbers;
    // A group edit is applied once to the same checkpoint, before recomputing the prefix.
    if(kind==='group') {
      const seen=new Set();
      for (const [j,scale] of opt.patch) {
        if(!Number.isInteger(j)||j<12129||j>=numbers.length||!Number.isFinite(scale)||seen.has(j)) throw RangeError('无效或重复的内部权重');
        seen.add(j); w[j]*=scale;
      }
    }
    if(kind==='weight'){
      const item=addr(id);
      w[id]=id===0?(1-factor)*.25:item.value*factor;
      if(second>=0&&second!==id){addr(second);w[second]*=factor;}
    }
    const cap=prefix.length+limit+1;
    const keys=f64(4*cap*H),values=f64(4*cap*H);
    const h=f64(B),z=f64(B),q=f64(B),v0=f64(H),joined=f64(B),proj=f64(B),y=f64(B),f=f64(B),g=f64(F),up=f64(F),d=f64(B),out=f64(B),sc=f64(cap);
    const sn=f64(8),cs=f64(8),mixed=f64(B),phase=f64(8);
    for(let i=0;i<8;i++)phase[i]=10000**(-i/8);
    const graft=kind==='graft'&&factor!==1;
    let donor=null;
    if(graft){
      if(!opt.donor||opt.donor.length!==prefix.length||prefix.length<3)throw Error('两条输入必须等长');
      donor=decoder(opt.donor,{},limit);
      for(let i=0;i<prefix.length;i++)donor.step(opt.donor[i],i,i===prefix.length-1);
    }
    let last=null;
    function step(idIn,pos,record=true) {
      const apply=scope==='every'||(scope==='dot'?idIn===8:idIn!==8);
      const wm=apply?w:numbers;
      const wr=via==='out'?numbers:wm,wo=via==='in'?numbers:wm;
      for(let i=0;i<B;i++)h[i]=wr[E+idIn*B+i];
      for(let i=0;i<8;i++) {cs[i]=Math.cos(phase[i]*pos);sn[i]=Math.sin(phase[i]*pos);}
      const ff=record?f64(F*4):null;
      let remaining=1;
      if(mix)mixed.fill(0);
      for(let r=0;r<4;r++) {
        const active=apply&&((mask>>r)&1),b=active?wm:numbers;
        const ofs=r*cap*H,off=ofs+pos*H;
        const k=keys.subarray(off,off+H),v=values.subarray(off,off+H);
        norm(b,A1,h,z);mat(b,Q,z,q);mat(b,K,z,k);mat(b,V,z,v);
        if(r===0)v0.set(v);
        else for(let j=0;j<H;j++)v[j]=(v0[j]+v[j])*.5;
        rotate(q,0,cs,sn);rotate(q,H,cs,sn);rotate(k,0,cs,sn);
        if(graft&&active&&pos===prefix.length-2){
          for(let j=0;j<H;j++) {
            if(via==='both'||via==='k')k[j]=factor*k[j]+(1-factor)*donor.keys[off+j];
            if(via==='both'||via==='v')v[j]=factor*v[j]+(1-factor)*donor.values[off+j];
          }
        }
        for(let head=0;head<B;head+=H) {
          let mx=-Infinity,den=0;
          for(let t=0;t<=pos;t++){
            const c=ofs+t*H;
            let s=0;
            for(let j=0;j<H;j++)s+=q[head+j]*keys[c+j];
            sc[t]=s*.25;
            if(sc[t]>mx)mx=sc[t];
          }
          for(let t=0;t<=pos;t++)den+=(sc[t]=Math.exp(sc[t]-mx));
          for(let j=0;j<H;j++)joined[head+j]=0;
          for(let t=0;t<=pos;t++){
            const c=ofs+t*H,a=sc[t]/den;
            for(let j=0;j<H;j++)joined[head+j]+=a*values[c+j];
          }
        }
        mat(b,O,joined,proj);norm(b,A2,proj,y,h);norm(b,F1,y,f);
        mat(b,G,f,g);mat(b,U,f,up);
        for(let j=0;j<F;j++)up[j]=g[j]/(1+Math.exp(-g[j]))*up[j];
        if(active&&kind==='unit'){
          up[id]*=factor;
          if(second>=0&&second!==id)up[second]*=factor;
        }
        if(graft&&active&&via==='ff'&&pos===prefix.length-1){
          up[id]=factor*up[id]+(1-factor)*donor.peek().ff[r*F+id];
        }
        if(record)ff.set(up,r*F);
        mat(b,D,up,d);norm(b,F2,d,out,y);norm(b,N,out,h);
        if(mix) {
          let a=b[0];for(let j=0;j<B;j++)a+=h[j]*b[1+j];
          const share=r===3?remaining:remaining/(1+Math.exp(-a));
          for(let j=0;j<B;j++)mixed[j]+=h[j]*share;
          remaining-=share;
        }
      }
      if(record) {
        const logits=f64(L);
        mat(wo,E,mix?mixed:h,logits);
        last={logits,ff};
        return last;
      }
    }
    return {step,keys,values,peek:()=>last};
  }
  function run(prefix,opt={},seed=1,limit=192,temp=.5,offset=0,stopAfter=0) {
    if(!prefix.length||prefix.length+limit>2048||!prefix.every(v=>Number.isInteger(v)&&v>=0&&v<L))throw Error('输入词元超出模型范围');
    const dec=decoder(prefix,opt,limit),seq=[],trace=[];
    for(let t=0;t<prefix.length-1;t++)dec.step(prefix[t],t,false);
    let next=prefix[prefix.length-1],dotCount=0;
    for(let t=0;t<limit;t++) {
      const info=dec.step(next,prefix.length-1+t);
      next=choose(info.logits,seed,t+offset,temp);
      trace.push(info);seq.push(next);
      if(next===2||(next===8&&++dotCount===stopAfter))break;
    }
    return {seq,trace,ended:next===2};
  }
  function dist(p,q) {let sum=0;for(let j=0;j<L;j++)sum+=Math.abs(p[j]-q[j]);return sum*.5;}
  function compare(prefix,opt,seed=1,limit=192,temp=.5,control=null){
    const a=control||run(prefix,{mix:!!opt.mix},seed,limit,temp),b=run(prefix,opt,seed,limit,temp);
    const n=Math.min(a.seq.length,b.seq.length),tv=[];
    let split=-1,peak=0;
    for(let t=0;t<n;t++){
      tv.push(dist(prob(a.trace[t].logits),prob(b.trace[t].logits)));
      if(tv[t]>tv[peak])peak=t;
      if(a.seq[t]!==b.seq[t]){split=t;break;}
    }
    return {a,b,split,peak,tv};
  }
  return {numbers,words,pretty,text,addr,prob,dist,noise,choose,decoder,run,compare};
}
if(typeof module!=='undefined'&&module.exports)module.exports=createStoryEngine;
