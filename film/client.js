(async function play() {
  'use strict';
  const canvas=document.getElementById('stage'),ctx=canvas.getContext('2d',{alpha:false});
  const sr=document.getElementById('sr'),loading=document.getElementById('loading');
  const status=document.getElementById('status'),hint=document.getElementById('hint');
  if (!SUMMER.data) SUMMER.data=await loadCheckpoint();
  if (SUMMER.site) {
    status.textContent='正在载入本地字幕模型…';
    hint.textContent='画册和字幕约 8 MB。首次打开需要一些时间。';
    const json=async path=>{
      const r=await fetch('film/'+path);
      if(!r.ok)throw Error(path+' '+r.status);
      return r.json();
    };
    [SUMMER.score,SUMMER.subtitle,SUMMER.verified]=await Promise.all(
      ['routes.json','sub/weights.json','check/codes.json'].map(json));
  }
  const {data,score,subtitle,images,audio,verified}=SUMMER;
  const art={};
  const keys=Object.keys(images);
  let loaded=0;
  const announce=()=>{if(SUMMER.site&&!loading.dataset.failed)status.textContent='正在打开夏日画册　'+loaded+' / '+keys.length;};
  announce();
  await Promise.all(keys.map(async k=>{
    const img=new Image();
    img.src=SUMMER.site?images[k]:'data:image/webp;base64,'+images[k];
    await img.decode();
    art[k]=img;
    loaded++;
    announce();
  }));
  const key='macro-summer-live-v3';
  let memory,volatile=false,last='';try{memory=JSON.parse(localStorage.getItem(key)||'{}')||{}}catch{memory={};volatile=true;}
  const safe=Array.isArray(memory.saves)&&typeof memory.seen==='object';
  if(!safe)memory={};
  const m=createSummerModel(createStoryEngine,data,score),sub=createSubtitleModel(subtitle);
  let ac,gain,music,opening=false,inside=true;
  const buffers={},pending=[];
  function cue(k) {
    if(!ac||!g.sound)return;
    if(!buffers[k]){if(opening)pending.push([k,performance.now()]);return;}
    const node=ac.createBufferSource();node.buffer=buffers[k];node.connect(gain);node.start();
  }
  function toggle(on) {
    if(!ac)return;
    gain.gain.setTargetAtTime(on&&inside?.82:0,ac.currentTime,.055);
  }
  function audioOpen() {
    if(!g.sound||!audio)return;
    if(ac){if(ac.state==='suspended')ac.resume().catch(()=>{});return;}
    try{
      const Audio=window.AudioContext||window.webkitAudioContext;ac=new Audio();gain=ac.createGain();gain.connect(ac.destination);
      gain.gain.value=.82;opening=true;
      Promise.all(Object.keys(audio).map(async k=>{
        const bytes=SUMMER.site?await (await fetch(audio[k])).arrayBuffer():
          Uint8Array.from(atob(audio[k]),v=>v.charCodeAt(0)).buffer;
        buffers[k]=await ac.decodeAudioData(bytes);
        if(k==='score'){
          music=ac.createBufferSource();music.buffer=buffers[k];music.loop=true;
          music.connect(gain);music.start();
        }
      })).then(()=>{
        opening=false;pending.splice(0).forEach(([k,t])=>{if(performance.now()-t<540)cue(k)});
      }).catch(()=>{opening=false;g.toast={text:'声音未能载入，仍可继续阅读',at:g.now}});
    }catch{ac=null;}
  }
  async function fullscreen(){
    try{
      if(document.fullscreenElement)await document.exitFullscreen();
      else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();
      else if(document.documentElement.webkitRequestFullscreen)document.documentElement.webkitRequestFullscreen();
      else throw Error();
    }catch{g.toast={text:'当前浏览器未开放全屏',at:g.now};}
  }
  const game=createSummerGame(m,sub,createLiveDecoder,memory,{
    save:mem=>{if(!volatile)try{localStorage.setItem(key,JSON.stringify(mem))}catch{volatile=true}},
    date:()=>{const d=new Date(),two=i=>String(i).padStart(2,'0');return two(d.getMonth()+1)+'/'+two(d.getDate())+'   '+two(d.getHours())+':'+two(d.getMinutes());},
    sound:on=>{if(on)audioOpen();toggle(on)},cue,full:fullscreen,
    verify:(k,ids,lines)=>replayCode(ids,lines)===verified[k]
  });
  const {g}=game,stage=createStage(ctx,game,art);
  // Read-only inspector for offline verification, returning only runtime state.
  Object.defineProperty(window,'summerReplay',{value:()=>({
    mode:g.mode,panel:g.modal,step:g.act,seed:g.seed,route:g.route,ending:g.ending,verified:g.checked,drift:g.drift,
    editable:g.activePatch.length,progress:g.history.length,ready:!!g.line?.done,english:g.line?.en||'',chinese:g.line?.zh||'',
    history:g.history.map(l=>[l.en,l.zh]),ids:(g.first?.seq||[]).concat(g.first&&g.mode==='choice'?[]:g.decode?.seq||[]),
    layers:4,count:{...g.stats},buttons:g.buttons.map(({id,x,y,w,h})=>({id,x,y,w,h})),
    choices:g.choices.map(z=>[z.key,z.en,z.zh]),free:g.modal==='lab'?{preview:g.lab.full,mix:g.lab.level.slice(),count:g.lab.patch.length,seed:g.lab.seed}:null,
    matrix:g.modal==='matrix'?{level:g.grid.level,changed:g.grid.changed,mask:g.grid.mask,step:g.grid.source.step,seed:m.seed,
     token:g.grid.result.token,pAnd:g.grid.result.pAnd,pStood:g.grid.result.pStood,seq:g.grid.result.seq.slice(),english:g.grid.result.words,chinese:g.grid.zh,
     cells:g.grid.source.cells.map(q=>[q.row,q.col,q.before,q.before*(1-((g.grid.mask>>q.i)&1)*g.grid.level/100)]),
     story:g.grid.story?{en:g.grid.story.en,zh:g.grid.story.zh,ready:g.grid.story.done,ended:g.grid.story.d.ended,rows:g.grid.story.rows.map(a=>a.slice())}:null}:null,
    collection:Object.keys(g.seen),audio:ac?.state||'idle',audioReady:!!music,sound:g.sound,storage:!volatile,complete:g.completed
  }),writable:false});
  let click=null,slider=null,lastDraw=-100,sim=0,prev=performance.now(),keyboard=false;
  function point(e) {
    const r=canvas.getBoundingClientRect();
    const u=(e.clientX-r.left)/r.width,v=(e.clientY-r.top)/r.height;
    return matchMedia('(orientation:portrait)').matches?{x:v*1920,y:(1-u)*1080}:{x:u*1920,y:v*1080};
  }
  function redraw(){
    stage.render();
    if(!keyboard){
      const h=stage.getHit(g.mouse.x,g.mouse.y);
      g.hover=h?.id||'';
      canvas.style.cursor=h?.index!=null?'ew-resize':g.hover||(!g.modal&&['story','intro'].includes(g.mode))?'pointer':'default';
    }
    const s=(g.modal==='matrix'?(g.grid.story?g.grid.story.en+' '+g.grid.story.zh:g.grid.result.words+' '+g.grid.zh):g.line?.done?(g.line.en+' '+g.line.zh):'')+' '+(g.buttons.find(b=>b.id===g.hover)?.label||'');
    if(s!==last){sr.textContent=s;last=s}
  }
  function fire(id,v) {
    if(!id)return;
    audioOpen();
    game.act(id,v);
    if(volatile&&id.startsWith('save/'))g.toast={text:'浏览器未开放本地存储，本次窗口可读档',at:g.now};
    redraw();
  }
  function moveSlider(x,b) {
    if(b.id==='gridLevel'){
      const n=Math.min(100,Math.max(0,Math.round((x-b.min)/(b.max-b.min)*100)));
      if(g.grid&&(n!==g.grid.level||g.grid.automatic!==null))fire('gridLevel',n);return;
    }
    const n=Math.min(180,Math.max(0,Math.round((x-b.min)/(b.max-b.min)*180)));
    if(n!==g.lab?.level[b.index])fire('slider',[b.index,n]);
  }
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;
    e.preventDefault();canvas.focus({preventScroll:true});keyboard=false;
    audioOpen();const pos=g.mouse=point(e),b=stage.getHit(pos.x,pos.y);
    click={...pos,what:b?.id||'',t:performance.now()};
    try{canvas.setPointerCapture(e.pointerId)}catch{}
    if(b?.index!=null){slider=b;moveSlider(pos.x,b);}
    else redraw();
  });
  canvas.addEventListener('pointermove',e=>{
    keyboard=false;g.mouse=point(e);if(slider)moveSlider(g.mouse.x,slider);
    const h=stage.getHit(g.mouse.x,g.mouse.y);
    if(g.hover!==(h?.id||'')){g.hover=h?.id||'';redraw();}
  });
  canvas.addEventListener('pointerup',e=>{
    if(e.button!==0||!click)return;
    const p=click;click=null;
    if(slider){moveSlider(point(e).x,slider);slider=null;return;}
    const pos=g.mouse=point(e),b=stage.getHit(pos.x,pos.y);
    if(p.what&&p.what===b?.id)fire(p.what);
    else if(!p.what&&g.modal==='matrix'&&g.grid.story&&Math.abs(p.x-pos.x)<80&&Math.abs(p.y-pos.y)<80)fire('grid/next');
    else if(!p.what&&!g.modal&&!b&&Math.abs(p.x-pos.x)<80&&Math.abs(p.y-pos.y)<80)fire('advance');
    else if(!p.what&&g.modal&&(pos.x<100||pos.x>1820||pos.y<57||pos.y>1024))fire('close');
    if(e.pointerType==='touch'){g.mouse={x:-1,y:-1};g.hover='';}
  });
  canvas.addEventListener('pointercancel',()=>{slider=null;click=null});
  canvas.addEventListener('pointerleave',()=>{g.mouse={x:-1,y:-1};if(!keyboard)g.hover=''});
  canvas.addEventListener('contextmenu',e=>{e.preventDefault();fire(g.modal?'close':'hide')});
  let lastWheel=0;
  canvas.addEventListener('wheel',e=>{
    e.preventDefault();if(performance.now()-lastWheel<330||Math.abs(e.deltaY)<4)return;
    lastWheel=performance.now();const cmd=e.deltaY>0?'page/1':'page/-1';
    if(g.modal){if(g.buttons.some(b=>b.id===cmd))fire(cmd);}
    else if(e.deltaY<0&&g.history.length)fire('panel/log');
    else if(e.deltaY>0)fire('advance');
  },{passive:false});
  addEventListener('keydown',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey)return;
    const k=e.key.toLowerCase();if(e.repeat&&!k.includes('arrow'))return;
    if(![' ','enter','arrowleft','arrowright','arrowup','arrowdown','escape','tab','h','s','l','a','f','m','w','1','2','3','4','5','6'].includes(k))return;
    e.preventDefault();keyboard=true;audioOpen();
    const select=g.buttons.find(b=>b.id===g.hover),on=g.buttons.filter(b=>b.id);
    if(k==='escape'){fire('close');return;}
    if(k==='m'||k==='f'){fire(k==='m'?'sound':'full');return;}
    if(g.modal==='matrix'&&g.grid.story&&(k===' '||k==='arrowright'||(k==='enter'&&!select))){fire('grid/next');return;}
    if(k==='tab'||k==='arrowup'||k==='arrowdown'){
      const a=k!=='tab'&&g.mode==='choice'&&!g.modal?on.filter(z=>z.id.startsWith('choose/')):on;
      if(!a.length)return;
      const d=k==='arrowup'||e.shiftKey?-1:1;
      const ix=a.findIndex(v=>v.id===g.hover);
      const b=a[ix<0?(d===1?0:a.length-1):(ix+d+a.length)%a.length];
      g.hover=b.id;g.focus=a.indexOf(b);redraw();return;
    }
    if(select?.index!=null&&(k==='arrowleft'||k==='arrowright')){
      if(select.id==='gridLevel'){fire('gridLevel',g.grid.level+(k==='arrowleft'?-1:1)*(e.shiftKey?10:1));return;}
      fire('slider',[select.index,g.lab.level[select.index]+(k==='arrowleft'?-1:1)*(e.shiftKey?10:1)]);return;
    }
    if(k==='enter'||k===' '){
      if(g.hide){fire('hide');return;}
      if((k==='enter'||g.modal==='matrix')&&select&&select.index==null){fire(select.id);return;}
      if(g.modal)return;
      if(g.mode==='title')fire('start');
      else if(g.mode==='choice'){if(select&&select.id.startsWith('choose/'))fire(select.id)}
      else if(g.mode==='end')fire('branch');else fire('advance');return;
    }
    if(g.modal){
      const arg=k==='arrowright'?'page/1':k==='arrowleft'?'page/-1':'';
      if(arg&&g.buttons.some(b=>b.id===arg))fire(arg);return;
    }
    if(/^[1-5]$/.test(k)&&g.mode==='choice'&&g.choices[+k-1]){fire('choose/'+g.choices[+k-1].key);return;}
    if(k==='l')fire('panel/load');
    if(k==='w')fire('lab');
    if(g.mode==='title')return;
    const cmd={h:'hide',s:'panel/save',a:'auto',arrowleft:'back',arrowright:'advance'}[k];if(cmd)fire(cmd);
  });
  function frame(t) {
    if(inside){
      sim+=Math.min(100,Math.max(0,t-prev));game.update(sim);
      if(t-lastDraw>=(g.fx?1000/60-1:1000/35-1)){redraw();lastDraw=t}
    }
    prev=t;requestAnimationFrame(frame);
  }
  document.addEventListener('visibilitychange',()=>{
    inside=!document.hidden;toggle(g.sound);
    if(!inside)ac?.suspend().catch(()=>{});else if(g.sound)ac?.resume().catch(()=>{});
  });
  loading.remove();game.update(0);redraw();requestAnimationFrame(frame);
})().catch(error=>{
  const e=document.getElementById('loading');
  if(e){
    e.dataset.failed='1';
    const section=e.querySelector('section');
    document.getElementById('status').textContent='画册或字幕载入失败，请重试。';
    document.getElementById('hint').textContent='重新载入不会清除已有的本地存档。';
    const retry=document.createElement('button');
    retry.textContent='重新载入';
    retry.onclick=()=>location.reload();
    section.append(retry);
    if(SUMMER.site){
      const file=document.createElement('a');
      file.href='https://github.com/mohui666/write-me-into-summer/releases/latest/download/Write-Me-into-Summer.html';
      file.textContent='下载单文件版';
      section.append(file);
    }
  }
  console.error(error);
});
