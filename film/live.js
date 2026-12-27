// Story streaming. No English or Chinese lines enter the game except the model prefix.
// Every call to token() executes one full four-pass transformer step.
function createLiveDecoder(m, patch, previous, seed) {
  const tokens=m.prefix.concat(previous);
  const net=m.e.decoder(tokens,{kind:'group',patch},m.limit-previous.length);
  let pos=0;
  for(;pos<tokens.length-1;pos++) net.step(tokens[pos],pos,false);
  const seq=[];
  let input=tokens.at(-1),ended=false,prob=null,reason='',dots=0,lastInfo;
  function token() {
    if(ended)return null;
    lastInfo=net.step(input,pos++);
    if(!seq.length)prob=m.e.prob(lastInfo.logits,m.temp);
    const s=m.e.choose(lastInfo.logits,seed,seq.length+previous.length,m.temp);
    seq.push(input=s);
    if(s===8)dots++;
    if(s===2||previous.length+seq.length>=m.limit){ended=true;reason=s===2?'eos':'limit';}
    return s;
  }
  return {seq,token,patch,get dots(){return dots},get ended(){return ended},get reason(){return reason},get prob(){return prob},get info(){return lastInfo}};
}
function createSummerGame(m,sub,makeDecoder,mem={},hooks={}) {

  const N=m.names,zero=[0,0,0,0],normal=m.normal,baseSeed=m.seed;
  const keys=['water','kite','book','house','dream'];
  const meta={
    water:{name:'花园',en:'Garden',art:'water',ends:['盛夏的花','并肩看花']},
    kite:{name:'海风',en:'Seabreeze',art:'kite',ends:['晴空之上','迎风奔跑']},
    book:{name:'红书',en:'Red book',art:'book',ends:['无声的微笑','呼唤你的名字']},
    house:{name:'鸟屋',en:'Birdhouse',art:'house',ends:['两个人的屋檐','树上的新邻居']},
    dream:{name:'花与风',en:'Reverie',art:'dream',ends:['新生的花瓣','花又飞起来了']},
    free:{name:'漫游',en:'Free play',art:'notebook',ends:['随风而去','意外相逢']}
  };
  const alev=name=>name==='dream'?m.routes[name].mix.map(q=>Math.round(q*100)).concat([0,0]):normal.map(k=>name===k?100:0);
  const blev=i=>[i===0?100:0,i===1?100:0],eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  const ui={mode:'title',level:null,slotPage:0,modal:null,auto:false,hide:false,quick:false,sound:mem.sound!==false,zh:mem.zh!==false,
    speed:mem.speed??1,fx:mem.fx!==false,seen:mem.seen||{},saves:mem.saves||[],resume:mem.resume||null,history:[],now:0,
    hover:'',mouse:{x:-1,y:-1},at:0,toast:null,scene:{bg:'kite',sprite:-1,at:0},prev:null,route:null,act:0,lab:null,
    stats:{story:0,sub:0,preview:0},measured:[],soundCue:[],buttons:[],focus:-1,subPage:0,seed:baseSeed,activePatch:[],choices:[]};
  const g=ui,stamp=()=>g.now;
  const shot=(bg,sprite=-1,center=.67)=>({bg,sprite,center});
  const secret=()=>g.special||g.seen.dream0||g.seen.dream1||((g.seen.water0||g.seen.water1)&&(g.seen.kite0||g.seen.kite1));
  function write(){
    if(hooks.save)hooks.save({resume:g.resume,saves:g.saves,seen:g.seen,sound:g.sound,zh:g.zh,speed:g.speed,fx:g.fx});
  }
  function cue(key){
    if(!g.fast&&g.sound){if(hooks.cue)hooks.cue(key,g.now);g.soundCue.push([g.now,key]);}
  }
  function toast(text){g.toast={text,at:stamp()};}
  function change(sc,instant=false) {
    if(sc.bg===g.scene.bg&&sc.sprite===g.scene.sprite&&(sc.sprite<0||sc.center===g.scene.center))return;
    g.prev=instant||g.fast||!g.fx?null:g.scene;
    g.scene={...sc,at:stamp()};
    if(!g.fast&&hooks.scene)hooks.scene(g.scene,g.now);
  }
  function stage(mode) {
    g.mode=mode;g.at=stamp();g.modal=null;g.hide=false;g.hover='';g.focus=-1;if(mode!=='story')g.quick=false;
    if(hooks.mode&&!g.fast)hooks.mode(mode,g.now);
  }
  function modal(name){
    g.modal=name;g.modalAt=stamp();g.hover='';g.focus=-1;g.hide=false;g.pendingSave=null;
    if(name==='log')g.logPage=Math.max(0,Math.ceil(g.history.length/6)-1);
    if(name==='gallery')g.album=0;
    if(name==='save'||name==='load')g.slotPage=0;
    if(name==='weights')g.subPage=0;
  }
  function imageFor(key,v) {
    return {water:['water','together'],kite:['kite','run'],book:['book','promise'],house:['house','woods'],dream:['petals','dream'],free:['notebook','pier']}[key][v];
  }
  function composition(en,n,route=g.route||'free',act=g.act) {
    const z=en.toLowerCase(),laugh=/smiled|happy|cheered|proud/.test(z),alarm=/heavy|tear|sad|sighed|muddy|falling|gap|stopped/.test(z);
    // Camera and emotion are keyed off the text that just came out of the model.
    if(route==='dream'&&/flew|flying/.test(z)){g.magic=true;return shot('dream');}
    if(route==='dream'&&g.magic)return shot('dream');
    if(route==='water'&&/robin/.test(z))g.pair=true;
    if(g.pair&&route==='water')return shot('together');
    if(route==='kite'){
      if(/robin/.test(z))g.pair=true;
      if(g.pair)return shot('run');
      if(/stood up|ran |wind|high|flew|perfectly/.test(z))g.air=true;
      if(g.air)return shot('kite');
      if(act===1||/glue|patch|piece/.test(z))return shot('repair');
      return alarm?shot('garden',2,.64):shot('kite');
    }
    if(route==='book'){
      if(/"robin|\bi brought/.test(z))g.pair=true;
      if(g.pair)return shot('promise');
      if(/opened|door|house|smile|received/.test(z))return shot('notebook',laugh?0:3,.67);
      if(/stopped|muddy/.test(z))return shot('garden',2,.61);
      return shot('book');
    }
    if(route==='house'){
      if(/tree|birds |bird flew/.test(z))g.air=true;
      if(g.air)return shot('woods',laugh?1:-1,.7);
      if(/falling|tried to fix/.test(z))return shot('garden',2,.56);
      return shot('house');
    }
    if(route==='water'||route==='dream'){
      if(act===1&&/worked together|robin/.test(z))return shot('together');
      if(act===1)return shot('water');
      if(n===0&&route==='dream')return shot('garden',2,.62);
      if(n===0)return shot('garden',0,.60);
      if(alarm)return shot('garden',2,.58);
      if(/cup/.test(z))return shot('garden',0,.60);
      return shot('garden');
    }
    return shot('garden',alarm?2:laugh?1:0,.6);
  }
  function playLineFX(en) {
    if(/flew|birds stayed/.test(en))cue('wind');
    else if(/cup/.test(en))cue('cup');
    else if(/poured/.test(en))cue('pour');
    else if(/(grabbed|lift).*bucket/.test(en))cue('bucket');
    else if(/paper|tear|glue/.test(en))cue('paper');
    else if(/tapped/.test(en))cue('tap');
    else if(/Robin|together/.test(en)&&g.act)cue('chime');
  }
  function composePatch(first,b) {
    return m.combine([[first.patch,1],...m.routes[first.scene].second.map((f,i)=>[f,(b[i]||0)/100])]);
  }
  function preview(patch,prev,seed,stop=0) {
    const r=m.e.run(m.prefix.concat(prev),{kind:'group',patch},seed,m.limit-prev.length,m.temp,prev.length,stop);
    g.stats.preview+=r.seq.length;
    const sentences=m.sentences(r.seq);
    if(!prev.length)sentences[0]=m.t(m.prefix.slice(6))+' '+sentences[0];
    return {seq:r.seq,words:m.t(r.seq),sentences,ended:r.ended,patch,prob:m.e.prob(r.trace[0].logits,m.temp)};
  }
  function snapshot(){
    return {v:3,mode:g.mode,levels:g.level?.slice()||null,two:g.two?.slice()||null,seed:g.seed,route:g.route,
      count:g.history.length,act:g.act,preview:g.scene.bg,sprite:g.scene.sprite,at:hooks.date?hooks.date():'08/31',intro:g.intro||0};
  }
  function commit(){if(!g.fast&&g.mode!=='title'){g.resume=snapshot();write();}}
  function reset() {
    Object.assign(g,{history:[],route:null,level:null,two:null,act:0,first:null,decode:null,line:null,activePatch:[],pair:false,
      air:false,magic:false,choices:[],ending:null,seed:baseSeed,toast:null,intro:0,auto:false,firstScene:null,previewData:null});
  }
  function intro(i=0){
    if(!i)reset();
    stage('intro');g.intro=i;
    change(i?shot('notebook',0,.674):shot('notebook'));
    const en=m.t(i?m.prefix.slice(6):m.prefix.slice(1,6));
    const zh=sub.translate(en).text;
    g.line={en:en+(i?'…':''),zh:zh+(i?'……':''),prompt:true,done:false,started:stamp(),seconds:i?.75:1};
    commit();
  }
  function choices(act=0) {
    if(!act)reset();
    stage('choice');g.act=act;g.line=null;
    const options=[];
    if(!act){
      change(shot('notebook',0,.745));
      for(const k of keys){
        if(k==='dream'&&!secret())continue;
        const patch=m.firstMask(k),r=preview(patch,[],baseSeed,1);
        const en=r.sentences[0],cn=sub.translate(en);
        options.push({key:k,level:alev(k),en,zh:cn.text.replace(/^艾夏想/,'').replace(/。$/,''),count:patch.length,p:r.prob[r.seq[0]]});
      }
    } else {
      const a=g.first;
      change(shot(g.route==='book'?'pier':'garden',g.route==='book'?3:g.route==='kite'?2:0,.73));
      m.routes[a.scene].second.forEach((patch,i)=>{
        const r=preview(composePatch(a,blev(i)),a.seq,g.seed),ls=r.sentences;
        const focus={water:[/smiled at the flower/,/Robin watched/],kite:[/stood up|ran/,/Robin.*ran/],
          book:[/received/,/I brought the book/],house:[/smiled/,/birds flew/],dream:[/petals/,/worked together|flew/]}[a.scene][i];
        const en=ls.find(t=>focus.test(t))||ls.find(t=>t.includes('Robin'))||ls.at(-1);
        const zh=sub.translate(en);
        options.push({key:String(i),level:blev(i),en,zh:zh.valid&&zh.confidence>.62?zh.text.replace(/。$/,''):'',count:patch.length});
      });
    }
    g.choices=options;commit();
  }
  function startA(level,seed=baseSeed){
    reset();g.level=level.slice();g.activePatch=m.mix(level);g.seed=seed;
    g.decode=makeDecoder(m,g.activePatch,[],seed);
    g.expected=g.seed===baseSeed?keys.find(n=>eq(alev(n),g.level)):null;g.curated=!!g.expected;g.checked=null;g.drift=false;
    g.difference=g.activePatch.length;g.patchedAt=stamp();
    nextLine();
  }
  function startB(two) {
    g.two=two.slice();g.act=1;
    g.activePatch=composePatch(g.first,two);
    const before=new Map(g.first.patch), after=new Map(g.activePatch);
    g.difference=[...new Set([...before.keys(),...after.keys()])].filter(j=>(before.get(j)??1)!==(after.get(j)??1)).length;g.patchedAt=stamp();
    g.curated=g.seed===baseSeed&&eq(g.level,alev(g.first.scene))&&[0,1].some(i=>eq(blev(i),two));
    g.decode=makeDecoder(m,g.activePatch,g.first.seq,g.seed);
    nextLine();
  }
  function nextLine() {
    const d=g.decode;
    if(d.ended){finish();return;}
    stage('story');
    g.line={start:d.seq.length,en:(!g.act&&d.seq.length===0)?m.t(m.prefix.slice(6)):'',zh:'',started:stamp(),done:false,
      act:g.act,sdt:0,status:'en',due:stamp(),scene:g.scene};
    pulse();
  }
  function pulse() {
    const l=g.line;if(!l||l.done||g.mode!=='story')return;
    if(l.status==='en') {
      const v=g.decode.token();
      g.stats.story++;
      if(v!==2&&v!==null)l.en+=m.e.text([v]);
      l.en=l.en.trimStart();
      l.due+=([13,4,5,6,8,33].includes(v)?32:65)/g.speed;
      if(g.decode.ended||v===8||v===340){
        if(!l.en){finish();return;}
        if(!g.act&&!g.route)g.route=m.pattern(g.decode.seq);
        l.en=l.en.trim();
        l.ids=g.decode.seq.slice(l.start);
        const sc=composition(l.en,g.history.length);
        change(sc);l.scene=sc;
        l.status='zh';l.trans=sub.start(l.en);
        playLineFX(l.en);
      }
    }else if(l.status==='zh'){
      const char=l.trans.step();l.zh+=char;g.stats.sub++;
      l.due+=26/g.speed;
      if(l.trans.done){
        l.confidence=l.trans.confidence;
        if(!l.trans.valid||l.confidence<.72)l.zh='';
        delete l.trans;
        l.done=true;l.doneAt=stamp();l.status='done';l.ordinal=g.history.length;
        l.pos=g.decode.seq.length+(g.act?g.first.seq.length:0);
        g.history.push(l);commit();
      }
    }
  }
  function complete() {
    if(g.mode==='intro') {g.line.done=true;g.line.doneAt=stamp();return;}
    for(let i=0;i<320&&!g.line?.done&&g.mode==='story';i++)pulse();
  }
  function advance() {
    if(g.modal)return;
    if(g.hide){g.hide=false;return;}
    if(g.mode==='intro'){
      if(!g.line.done){complete();return;}
      if(!g.intro)intro(1);else choices();
      cue('page');return;
    }
    if(g.mode!=='story')return;
    if(!g.line.done){complete();return;}
    if(!g.act&&m.routes[g.route]&&g.decode.dots>=m.routes[g.route].stop&&!g.decode.ended&&g.decode.seq.length<m.limit-1){
      g.first={scene:g.route,seq:g.decode.seq.slice(),patch:g.activePatch,prob:g.decode.prob};
      choices(1);cue('page');
    }else nextLine();
  }
  function finish() {
    g.route=g.route||'free';
    const end=g.act?m.endIndex(g.route,g.decode.seq):0;
    g.ending=end;g.auto=false;g.line=g.history.at(-1)||null;
    g.completed=g.curated&&g.act===1&&g.decode.reason==='eos';
    if(g.expected&&(g.two===null||[0,1].some(i=>eq(blev(i),g.two)))&&hooks.verify){
      const ids=(g.first?.seq||[]).concat(g.decode.seq);
      const check=g.expected+(g.two?.[1]===100?1:0);
      g.checked=hooks.verify(check,ids,g.history);
      g.drift=!g.checked;
      if(g.drift)g.completed=false;
    }
    stage('end');if(g.completed) {
      g.seen[g.route+end]=true;
      change(shot(imageFor(g.route,end)));
    }
    cue('turn');commit();
  }
  function load(snap) {
    if(!snap||snap.v!==3)return;
    g.fast=true;
    try{
      reset();
      if(snap.mode==='intro')intro(snap.intro);
      else if(!snap.levels)choices(0);
      else{
        startA(snap.levels,snap.seed);
        for(let i=0;i<m.limit+10;i++){
          if(g.mode==='end')break;
          if(g.mode==='choice'){
            if(!snap.two)break;
            startB(snap.two);continue;
          }
          complete();
          if(g.mode==='end'||(snap.mode==='story'&&g.history.length>=Math.max(1,snap.count)))break;
          advance();
        }
      }
    }finally{g.fast=false;}
    g.patchedAt=-5000;g.prev=null;g.scene.at=stamp();g.at=stamp();g.modal=null;commit();
  }
  function goToLine(i) {
    if(i<0){choices();return;}
    const info=snapshot();info.count=i+1;info.mode='story';
    if(!g.history[i]?.act)info.two=null;
    load(info);
  }
  function rewind(){
    if(g.mode==='choice'&&g.act===0){intro(1);return;}
    if(g.mode==='intro'){if(g.intro)intro(0);else home();return;}
    if(g.mode==='story'&&g.act===1&&!g.history.some(z=>z.act&&z!==g.line)){branch();return;}
    const k=g.history.length-1-(g.mode==='story'&&g.line?.done?1:0);
    goToLine(k);
  }
  function branch() {
    if(!g.first){choices();return;}
    load({...snapshot(),mode:'choice',two:null});
  }
  function home(){
    reset();stage('title');change(shot('kite'));
    if(hooks.music)hooks.music(false);
  }
  function lab(which=0) {
    const phase=which&&g.first?1:0;
    g.lab={phase,levels:(g.level||zero).slice(),two:(g.two||[0,0]).slice(),seed:g.seed??baseSeed,page:0,tab:0};
    modal('lab');predict();
  }
  function predict(){
    const z=g.lab,a=z.phase?g.first:null;
    const ix=a?composePatch(a,z.two):m.mix(z.levels);
    const r=preview(ix,a?a.seq:[],z.seed);
    z.patch=ix;z.result=r;z.level=z.phase?z.two:z.levels;z.page=0;z.scroll=0;
    z.before=m.t(m.prefix.concat(a?a.seq:[]));
    z.full=z.before+' '+r.words;
    z.picks=Array.from(r.prob,(p,i)=>[m.e.pretty(i),p,i]).sort((a,b)=>b[1]-a[1]).slice(0,4);
    z.signature=a?a.scene:m.pattern(r.seq);
    z.chapter=!a&&m.routes[z.signature]&&r.sentences.length>m.routes[z.signature].stop;
    if(z.chapter){
      z.excerpt=m.t(m.prefix.slice(0,6))+' '+r.sentences.slice(0,m.routes[z.signature].stop).join(' ');
    } else z.excerpt=a?r.words:z.full;
    if(!a&&z.signature==='dream'&&eq(z.levels,alev('dream')))g.special=true;
  }
  // A separate scratch space for the exact counterfactual from the short film.
  // Leave the player's story, bookmarks and unlocks intact.
  function openGrid(){
    const source=m.matrix(),parent=g.modal;
    g.grid={source,mask:source.all,level:0,index:3,automatic:null,explain:false,parent,story:null};
    modal('matrix');gridEvaluate(0,source.all,false);
  }
  function gridEvaluate(level,mask,audible=true){
    const z=g.grid,S=z.source;
    if(!mask){level=0;mask=S.all;}
    level=Math.max(0,Math.min(100,Math.round(level)));
    const prev=z.result;
    z.mask=mask;z.level=level;
    z.result=S.run(level/100,mask);
    z.zh=sub.translate(z.result.words).text;
    z.changed=z.result.patch.length-S.base.length;
    g.stats.preview+=z.result.seq.length;
    z.at=stamp();z.story=null;
    if(!prev||prev.robin!==z.result.robin){
      z.prev=prev?.robin??null;z.photoAt=stamp();
      if(prev&&audible)cue(z.result.robin?'chime':'paper');
    }
  }
  function gridControl(cmd,arg,n){
    const z=g.grid,S=z.source;
    z.automatic=null;
    if(cmd==='cell'){
      if(!S.cells[n])return;
      z.index=n;
      gridEvaluate(z.level||100,z.level?(z.mask^(1<<n)):1<<n);
      return;
    }
    if(arg==='clear')gridEvaluate(0,S.all);
    if(arg==='all')gridEvaluate(100,S.all);
    if(arg==='three')gridEvaluate(100,S.trio);
    if(arg==='sweep'){
      gridEvaluate(0,S.all,false);z.automatic=stamp();z.index=3;
    }
    if(arg==='read'){
      const d=makeDecoder(m,z.result.patch,S.previous,baseSeed);
      z.story={d,rows:[],due:stamp(),line:[S.previous.at(-1)],en:m.e.pretty(S.previous.at(-1)),zh:'',done:false};
      gridPulse();cue('page');
    }
    if(arg==='next'&&z.story){
      const h=z.story;
      if(!h.done){
        for(let i=0;i<m.limit&&!h.done;i++)gridPulse();
      }else if(h.d.ended)z.story=null;
      else {h.done=false;h.line=[];h.en=h.zh='';h.due=stamp();gridPulse();cue('turn');}
    }
    if(arg==='return')z.story=null;
    if(arg==='help')z.explain=!z.explain;
  }
  function gridPulse(){
    const h=g.grid.story;
    if(!h||h.done)return;
    const id=h.queued??h.d.token();h.queued=null;
    if(id!==null&&id!==2){h.line.push(id);g.stats.story++;}
    h.en=m.t(h.line);
    h.due+=Math.round((id===13?32:118)/g.speed);
    if(id===8||h.d.ended) {
      h.done=true;
      const tr=sub.translate(h.en);
      h.zh=tr.valid&&tr.confidence>.9?tr.text:'';
      if(h.en)h.rows.push([h.en,h.zh]);
      if(h.rows.length===1&&h.en!==g.grid.result.words)throw Error('预览与逐词推理不一致');
      if(id===8&&!h.d.ended)h.queued=h.d.token();
    }
  }
  function act(id,val) {
    if(!id)return;
    if(id==='advance'){advance();return;}
    if(id==='gridLevel'&&g.modal==='matrix'){
      g.grid.automatic=null;gridEvaluate(val,g.grid.mask);return;
    }
    if(id==='slider'){
      const [i,x]=val;g.lab.level[i]=Math.max(0,Math.min(180,Math.round(x)));predict();return;
    }
    const parts=id.split('/'),cmd=parts[0],arg=parts[1],j=Number(arg);
    if(cmd!=='sound'&&cmd!=='choose'&&cmd!=='more'&&cmd!=='back'&&cmd!=='start')cue('click');
    switch(cmd) {
      case 'matrix':openGrid();break;
      case 'cell':case 'grid':gridControl(cmd,arg,j);break;
      case 'start':intro();cue('page');break;
      case 'home':home();break;
      case 'resume':load(g.resume);break;
      case 'more':advance();break;
      case 'choose':{
        const choice=g.choices.find(v=>v.key===arg);if(!choice)break;
        g.auto=false;
        if(!g.act)startA(choice.level);else startB(choice.level);
        cue('turn');break;
      }
      case 'quick': choices(0);break;
      case 'branch':branch();break;
      case 'back':rewind();break;
      case 'logline':goToLine(j);break;
      case 'auto':g.auto=!g.auto;g.quick=false;break;
      case 'skip':g.quick=!g.quick;g.auto=false;break;
      case 'hide':g.hide=!g.hide;break;
      case 'zh':g.zh=!g.zh;write();break;
      case 'speed':g.speed=j/100;write();break;
      case 'fx':g.fx=!g.fx;write();break;
      case 'sound':g.sound=!g.sound;write();if(hooks.sound)hooks.sound(g.sound);if(g.sound)cue('turn');break;
      case 'full':if(hooks.full)hooks.full();break;
      case 'panel':modal(arg);break;
      case 'lab':{
        const wantsMix=arg==='entry'&&!g.act&&!secret();
        lab(arg==='a'?0:arg==='b'?1:g.first&&g.act?1:0);
        if(wantsMix){g.lab.levels=alev('dream');predict();}
        break;
      }
      case 'preset':
        g.lab.level=g.lab.phase?(arg==='zero'?[0,0]:blev(j)):(arg==='zero'?zero.slice():alev(arg));
        if(g.lab.phase)g.lab.two=g.lab.level;else g.lab.levels=g.lab.level;
        if(arg==='dream')g.lab.seed=baseSeed;
        predict();break;
      case 'seed':if(!g.lab.phase){g.lab.seed=j>=0?j:(g.lab.seed*1664525+1013904223)>>>0;predict();}break;
      case 'copy':if(hooks.copy)hooks.copy(g.lab?g.lab.full:m.t(m.prefix.concat(...g.history.map(l=>l.ids))));break;
      case 'playmix':{
        const {levels,seed,two,phase}=g.lab;
        if(phase){branch();startB(two);}else startA(levels,seed);
        cue('turn');break;
      }
      case 'tab':g.lab.tab=j;g.lab.page=0;break;
      case 'page':
        if(g.modal==='lab')g.lab.page=Math.max(0,g.lab.page+j);
        else if(g.modal==='log')g.logPage=Math.max(0,g.logPage+j);
        else if(g.modal==='gallery')g.album=Math.max(0,g.album+j);
        else g.slotPage=Math.max(0,g.slotPage+j);
        break;
      case 'save':
        if(g.saves[j]&&g.pendingSave!==j){g.pendingSave=j;break;}
        if(g.mode==='story'&&!g.line.done)complete();
        g.saves[j]=snapshot();write();modal(null);toast('书签已夹在第 '+String(j+1).padStart(2,'0')+' 格');break;
      case 'load':if(g.saves[j]){load(g.saves[j]);toast('已从书签重新推理');}break;
      case 'view':
        if(g.seen[arg]){g.galleryKey=arg;modal('photo');}break;
      case 'replay':
        if(g.seen[arg]){
          const rt=arg.slice(0,-1);load({v:3,mode:'end',seed:baseSeed,levels:alev(rt),two:blev(+arg.slice(-1))});
        }break;
      case 'close':
        if(g.modal==='matrix'){
          if(g.grid.story)g.grid.story=null;
          else if(g.grid.explain)g.grid.explain=false;
          else {modal(g.grid.parent);g.grid=null;}
        }else if(g.modal==='photo')modal('gallery');else if(g.modal)modal(null);else if(g.hide)g.hide=false;else if(g.mode!=='title')modal('settings');break;
    }
  }
  function update(now) {
    g.now=now;
    if(g.modal==='matrix'){
      const z=g.grid;
      if(z.story){
        for(let i=0;i<10&&!z.story.done&&z.story.due<=now;i++)gridPulse();
      }else if(z.automatic!=null){
        const elapsed=Math.max(0,now-z.automatic-420);
        const n=Math.min(100,Math.round(elapsed/36));
        if(z.level!==n)gridEvaluate(n,z.source.all);
        if(n===100)z.automatic=null;
      }
    }
    if(g.modal){if(g.line&&g.line.due)g.line.due=now;return;}
    if(g.mode==='intro'&&!g.line.done&&now-g.at>=g.line.seconds*1000)complete();
    if(g.mode==='story'&&!g.line.done){
      for(let i=0;i<65&&g.mode==='story'&&!g.line.done&&g.line.due<=now;i++)pulse();
    }
    if(g.quick&&g.mode==='story'&&now-g.at>=125){complete();advance();}
    if(g.auto&&(g.mode==='story'||g.mode==='intro')&&g.line.done&&now-g.line.doneAt>Math.max(1320,g.line.en.length*41)/g.speed)advance();
  }
  return {g,act,update,advance,complete,meta,keys,shot,alev,blev,imageFor,secret,snapshot,m,sub,load,lab,predict};
}
if(typeof module!=='undefined'&&module.exports)module.exports={createSummerGame,createLiveDecoder};
