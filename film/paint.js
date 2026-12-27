// One drawing surface is shared by the offline game, browser tests and film recorder.
function createStage(ctx,game,art,tools) {
  'use strict';
  const c=ctx,{g,m,keys,meta}=game,W=1920,H=1080,P=Math.PI;
  const turquoise='#087578',dusk='#14384a',ink='#172f46',ocean='#145767',slate='#476a7a',coral='#bd5647',brass='#97662a';
  const serif='"Songti SC","STSong","Noto Serif CJK SC","SimSun",serif',sans='"Hiragino Sans GB","PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif';
  const latin='"Georgia","Times New Roman",serif',book='"Baskerville","Georgia","Times New Roman",serif',avenir='"Avenir Next","Arial",sans-serif',mono='"Menlo","Consolas",monospace';
  const brush='"STXingkai","KaiTi","Kaiti SC","STKaiti","Songti SC","SimSun",serif';
  const clamp=x=>Math.min(1,Math.max(0,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)},out=x=>1-(1-clamp(x))**3;
  const now=()=>g.now,age=()=>g.now-g.at,num=n=>String(n).padStart(2,'0');
  function rect(x,y,w,h,b,r=0,s='',lw=1){
    c.beginPath();if(r)c.roundRect(x,y,w,h,r);else c.rect(x,y,w,h);
    if(b){c.fillStyle=b;c.fill()} if(s){c.strokeStyle=s;c.lineWidth=lw;c.stroke()}
  }
  function line(x,y,X,Y,color,width=1){
    c.beginPath();c.strokeStyle=color;c.lineWidth=width;c.moveTo(x,y);c.lineTo(X,Y);c.stroke();
  }
  function stroke(points,b,s,w=1,closed=true) {
    c.beginPath();for(let k=0;k<points.length;k+=2)k?c.lineTo(points[k],points[k+1]):c.moveTo(points[k],points[k+1]);
    if(closed)c.closePath();if(b){c.fillStyle=b;c.fill()}if(s){c.lineWidth=w;c.strokeStyle=s;c.stroke()}
  }
  function dot(x,y,r,b,s,w=1){c.beginPath();c.arc(x,y,r,0,2*P);if(b){c.fillStyle=b;c.fill()}if(s){c.lineWidth=w;c.strokeStyle=s;c.stroke()}}
  const diamond=(x,y,r,b,s,w=1)=>stroke([x,y-r,x+r,y,x,y+r,x-r,y],b,s,w);
  function star(x,y,r,col){
    c.save();c.translate(x,y);c.beginPath();
    for(let i=0;i<4;i++){c.rotate(P/2);c.moveTo(0,-r);c.quadraticCurveTo(0,0,r,0);c.lineTo(0,0);c.closePath();}
    c.fillStyle=col;c.fill();c.restore();
  }
  function daisy(x,y,r,angle=0,petal='white',center='#f4b442',edge='#c08d384d'){
    c.save();c.translate(x,y);c.rotate(angle);
    for(let i=0;i<12;i++){
      c.rotate(P/6);c.beginPath();c.ellipse(0,-r*.59,r*.151,r*(i%2?.48:.42),i%2?.065:-.04,0,2*P);
      c.fillStyle=petal;c.fill();if(edge){c.lineWidth=r*.026;c.strokeStyle=edge;c.stroke()}
    }
    dot(0,0,r*.302,center,edge,r*.04);
    dot(-r*.092,-r*.094,r*.09,'#fff6c4b5');c.restore();
  }
  function grad(x,y,u,v,...stops){
    const r=c.createLinearGradient(x,y,u,v);stops.forEach((a,i)=>Array.isArray(a)?r.addColorStop(a[0],a[1]):r.addColorStop(i/(stops.length-1),a));return r;
  }
  function shadow(color='#0c32434d',blur=14,y=5,x=0){c.shadowColor=color;c.shadowOffsetX=x;c.shadowOffsetY=y;c.shadowBlur=blur}
  function resetShadow(){c.shadowColor='transparent';c.shadowBlur=0;c.shadowOffsetX=0;c.shadowOffsetY=0}
  const font=(s,f=sans,w=400,it=false)=>(it?'italic ':'')+w+' '+s+'px '+f;
  function txt(t,x,y,size,col=ink,f=sans,w=400,align='left',max=Infinity,it=false){
    if(!t)return;
    c.textAlign=align;c.textBaseline='middle';c.font=font(size,f,w,it);c.fillStyle=col;
    if(Number.isFinite(max))c.fillText(String(t),x,y,max);else c.fillText(String(t),x,y)
  }
  function letter(t,x,y,size,col,f=avenir,space=4,align='center',w=500){
    c.font=font(size,f,w);const glyphs=Array.from(t),width=glyphs.map(q=>c.measureText(q).width);
    const all=width.reduce((x,y)=>x+y,0)+(width.length-1)*space;
    if(align==='center')x-=all/2;else if(align==='right')x-=all;
    for(let j=0;j<glyphs.length;j++){txt(glyphs[j],x,y,size,col,f,w);x+=width[j]+space}
  }
  function wrap(t,width,size,f,w=400,english=true){
    c.font=font(size,f,w);const rows=[];let row='';
    for(const word of (english?t.split(' '):Array.from(t))){
      const n=row?(row+(english?' ':'')+word):word;
      if(c.measureText(n).width>width&&row){rows.push(row);row=word}else row=n;
    }
    if(row)rows.push(row);
    return rows;
  }
  function icon(type,x,y,s,col=ink){
    c.save();c.translate(x,y);c.scale(s/24,s/24);c.lineWidth=1.7;c.strokeStyle=col;c.lineCap='round';c.lineJoin='round';
    const path=(...a)=>stroke(a,'',col,1.7,false),r=(x,y,w,h,rad=2)=>rect(x,y,w,h,'',rad,col,1.65),circ=(x,y,z)=>dot(x,y,z,'',col,1.7);
    if(type==='play')stroke([-6,-9,8,0,-6,9],col);
    if(type==='auto'){circ(0,0,9.5);stroke([-2.8,-5,5,0,-2.8,5],col);}
    if(type==='skip')for(let i of [-9,0])stroke([i,-7,i+10,0,i,7],col);
    if(type==='save'){path(-9,-9,5,-9,10,-4,10,9,-9,9,-9,-9);path(-5,-9,-5,-3,4,-3,4,-9);path(-5,8,-5,2,6,2,6,8);}
    if(type==='load'){path(-10,6,-10,-8,-3,-8,0,-5,9,-5,9,-1);path(-10,8,-7,-1,11,-1,8,8,-10,8);}
    if(type==='log'){r(-8,-10,16,20);for(let i of [-5,0,5])path(-4,i,i===5?1:4,i);}
    if(type==='eye'){
      c.beginPath();c.moveTo(-11,0);c.bezierCurveTo(-4,-10,4,-10,11,0);c.bezierCurveTo(4,10,-4,10,-11,0);c.stroke();circ(0,0,3);
    }
    if(type==='settings'){
      circ(0,0,3.2);circ(0,0,8);for(let i=0;i<8;i++){c.rotate(P/4);path(0,-8,0,-10.5)}
    }
    if(type==='back'){path(-4,-7,-10,-1,-4,5);c.beginPath();c.moveTo(-10,-1);c.quadraticCurveTo(7,-5,9,8);c.stroke();}
    if(type==='x'){path(-7,-7,7,7);path(7,-7,-7,7)}
    if(type==='arrow'||type==='prev'){if(type==='prev')c.rotate(P);path(-9,0,9,0,3,-6);path(9,0,3,6)}
    if(type==='sound'||type==='mute'){
      path(-10,-3,-6,-3,0,-8,0,8,-6,3,-10,3,-10,-3);
      if(type==='sound')for(let r of [5,9]){c.beginPath();c.arc(-.5,0,r,-.77,.77);c.stroke();}
      else{path(4,-3,10,3);path(4,3,10,-3)}
    }
    if(type==='full')for(let i=0;i<4;i++){path(-9,-3,-9,-9,-3,-9);c.rotate(P/2)}
    if(type==='lab')for(let i of [0,1,2]){
      const y=-7+i*7,x=i===0?-3:i===1?5:0;
      path(-10,y,x-2,y);circ(x,y,2.3);path(x+2,y,10,y);
    }
    if(type==='home'){path(-10,0,0,-9,10,0);path(-7,-2,-7,9,7,9,7,-2);path(-2,9,-2,3,2,3,2,9)}
    if(type==='lock'){r(-7,-1,14,11);c.beginPath();c.arc(0,-1,5,P,2*P);c.stroke();path(0,3,0,6)}
    if(type==='seed'){path(-10,-6,-7,-6,4,6,10,6,7,3);path(10,6,7,9);path(-10,6,-7,6,-4,3);path(0,-2,4,-6,10,-6,7,-9);path(10,-6,7,-3);}
    if(type==='heart'){
      c.beginPath();c.moveTo(0,9);c.bezierCurveTo(-18,-3,-7,-14,0,-6);c.bezierCurveTo(7,-14,18,-3,0,9);c.stroke();
    }
    c.restore();
  }
  function hit(id,label,x,y,w,h,disabled=false,extra={}){
    if(!disabled)g.buttons.push({id,label,x,y,w,h,...extra});
    return !disabled&&g.hover===id;
  }
  function ghost(id,label,x,y,w=152,h=52,active=false,ic='',disabled=false) {
    const hot=hit(id,label,x,y,w,h,disabled);
    const col=disabled?'#789399':hot||active?'#fff':ocean;
    rect(x,y,w,h,(hot||active)?(hot?'#09878a':turquoise):'#ffffff9c',h/2,disabled?'#adc7c974':hot||active?'#097979':'#71a6a9',1.4);
    if(ic)icon(ic,x+26,y+h/2,23,col);
    txt(label,x+w/2+(ic?12:0),y+h/2,24,col,sans,hot?600:400,'center',w-20-(ic?22:0));
  }
  function circleButton(id,label,type,x,y,light=false) {
    const hot=hit(id,label,x-34,y-34,68,68);
    c.save();shadow('#00355433',10,2);
    dot(x,y,28,hot?'#fff':light?'#f9ffffde':'#103445aa','#ffffffbf',1.6);resetShadow();
    icon(type,x,y,28,hot||light?turquoise:'#fff');c.restore();
  }
  // Camera movement is rigid. Only the independent petals and sparkles are animated.
  const view={kite:[.42,.2],notebook:[.18,.61],water:[.59,.46],garden:[.42,.52],repair:[.52,.4],together:[.48,.44],book:[.33,.27],house:[.55,.42],dream:[.44,.16],pier:[.6,.38],run:[.58,.32],promise:[.52,.4],woods:[.29,.39]};
  function picture(k,x,y,w,h,scale=1,focus) {
    const a=art[k]||art.garden;const [cx,cy]=focus||view[k]||[.5,.5];
    const z=Math.max(w/a.width,h/a.height)*scale,fw=w/z,fh=h/z;
    c.drawImage(a,(a.width-fw)*cx,(a.height-fh)*cy,fw,fh,x,y,w,h);
  }
  function actor(index,center=.66,y=56) {
    if(index<0)return;
    const a=index>1?art.moods:art.sprites,sw=a.width/2,h=1140,w=sw/a.height*h;
    const v=g.fx?2.7*Math.sin(now()/1370):0;
    c.drawImage(a,(index%2)*sw,0,sw,a.height,Math.round(W*center-w/2),y+v,w,h)
  }
  function backdrop(sc) {
    const ageScene=Math.max(0,now()-sc.at);
    const z=g.fx?1+.037*(.5-.5*Math.cos(2*P*ageScene/36000)):1;
    picture(sc.bg,0,0,W,H,z);
    if(sc.sprite>=0){
      rect(0,0,W,H,grad(0,0,0,H,'#0035470c','#06385428'));
      actor(sc.sprite,sc.center,46);
    }
  }
  function drift() {
    if(!g.fx)return;
    const sec=now()*.001,night=['dream','pier','promise'].includes(g.scene.bg);
    c.save();
    for(let j=0;j<32;j++){
      const v=(sec/(12.2+j%6*1.7)+j*.3673)%1;
      const x=W+80-(W+140)*v+35*Math.cos(sec*.7+j*1.73);
      const y=((j*147+v*420+36*Math.sin(j+sec*.86))%1300)-70;
      const r=(j%7===0?15:4+j%7)*(.76+.24*Math.sin(sec+j));
      c.save();c.translate(x,y);c.rotate(j*3.91+sec*(.5+.22*(j%4)));c.scale(.92,.5+.42*Math.sin(j+sec*1.62));
      c.beginPath();c.moveTo(-r,0);c.bezierCurveTo(-r*.5,-r*.8,r*1.1,-r*.92,r,0);
      c.quadraticCurveTo(r*.55,r*.8,-r,0);c.fillStyle=night||j%6===0?'#fff3c2d9':'#fffffff0';c.fill();c.restore();
    }
    for(let i=0;i<22;i++){
      const a=Math.sin(sec*1.9+i*1.73);if(a<.25)continue;
      star((i*673)%1900,340+(i*251)%559,(1+i%6)*a,'#fffedfda')
    }c.restore();
  }
  function scene() {
    let k=g.prev?ease((now()-g.scene.at)/440):1;
    if(k<1) {
      backdrop(g.prev);
      // Cross-fade complete composited scenes, keeping transparent sprites separate.
      c.save();c.globalAlpha=k;backdrop(g.scene);c.restore();
    }else{g.prev=null;backdrop(g.scene);}
    drift();
  }
  function titleMark(x,y,k=1) {
    c.save();c.translate(x,y);c.scale(k,k);
    c.rotate(-.063);
    shadow('#f8fffc',10,1);
    const glyph=(t,x,y,n,col,angle=-.025)=>{
      c.save();c.translate(x,y);c.rotate(angle);
      txt(t,0,0,n,col,brush,400,'center');c.restore();
    };
    glyph('把',54,29,126,dusk);glyph('我',179,19,133,dusk,.058);
    glyph('写',300,32,123,dusk,-.06);glyph('进',424,24,134,dusk,.045);
    glyph('夏',438,171,181,'#047979',-.13);glyph('天',603,153,176,'#00757d',.06);
    resetShadow();
    c.save();c.translate(190,133);c.rotate(-.035);
    txt('Write me into',0,0,52,'#b55141','"Apple Chancery","Palatino",serif',400,'center',306,true);
    txt('Summer',5,51,54,'#b55141','"Apple Chancery","Palatino",serif',400,'center',288,true);
    c.restore();
    c.strokeStyle='#d17857';c.lineWidth=2;c.beginPath();c.moveTo(-15,233);c.bezierCurveTo(132,171,400,348,686,232);c.stroke();
    daisy(569,11,43,.12,'#fffdf6','#ecad3b','#c695485e');
    star(643,29,12,'#d08841');star(532,57,8,'#bf613a');star(68,214,8,'#dfa440');
    c.restore();
  }
  function title(){
    rect(0,0,W,H,grad(0,0,1120,0,'#fbffffdc',[.25,'#fafefee0'],[.58,'#f5ffffbc'],[.78,'#edfcff62'],'#edf8ff00'));
    rect(0,0,W,H,grad(0,840,0,H,'#123b5100','#193c5045'));
    titleMark(116,200,1.13);
    const items=[['start','开始故事','START'],['matrix','权重矩阵','MATRIX'],[g.resume?'resume':'panel/load',g.resume?'继续阅读':'读取存档',g.resume?'CONTINUE':'LOAD'],
      ['panel/gallery','夏日相册','GALLERY'],['lab/a','权重手记','WEIGHTS'],['panel/settings','环境设置','CONFIG']];
    const hot=items.findIndex(v=>v[0]===g.hover);
    for(let i=0;i<items.length;i++) {
      const [id,cn,en]=items[i],y=517+i*78;
      const active=i===(hot<0?0:hot);
      const a=g.fx?out((age()+420-i*35)/630):1;
      const dx=(active?10:0)-32*(1-a),u=221+dx;
      c.save();c.globalAlpha=.55+a*.45;
      hit(id,cn,u-111,y-38,554,78);
      rect(u-126,y-36,610,72,grad(u-126,0,u+484,0,'#ffffff00',active?'#ffffffed':'#ffffff8a',active?'#fffef9dc':'#ffffff68','#ffffff00'));
      if(active){
        daisy(u-43,y,23,.18*Math.sin(now()/700),'white','#f4a447','#be986f8a');
        line(u-18,y+31,u+321,y+31,'#b4764597',1.5);diamond(u+324,y+31,4,'#b07142');
      }else diamond(u-42,y,6,'#ffffffab','#33686d',1.6);
      letter(cn,u,y,39,active?'#99503b':ink,serif,8,'left',700);
      letter(en,u+231,y+5,19,active?'#9a5337':ocean,avenir,3,'left',600);
      c.restore();
    }
    c.save();shadow('#ffffff',3,1);
    txt('MacroStories',104,1017,23,dusk,book,600);
    txt('·     19,969 参数     /     本机实时推理',249,1018,20,dusk,sans,400);
    c.restore();circleButton('sound','声音',g.sound?'sound':'mute',1756,78);circleButton('full','全屏','full',1838,78);
    if(g.resume){ghost('panel/load','读档',1570,53,122,51,false,'load')}
  }
  function top() {
    const k=g.route?meta[g.route]:null;
    const left=g.mode==='intro'?'序章':!g.route?'第一页':k.name;
    const right=g.mode==='intro'?'夏日手记':g.mode==='choice'?g.act?'续写结局':'选择开篇':g.act?'后篇':'前篇';
    c.save();
    const edge=g.mode==='choice';
    const y=69;
    rect(0,0,W,168,grad(0,0,0,168,'#09243c59','#09243c00'));
    rect(-12,y-33,426,66,grad(0,0,414,0,'#13384cd9','#17465cba','#16485a00'));
    line(0,y+34,325,y+34,'#ffe7b39f');
    daisy(59,y,17,0,'#fffdeb');letter(left,96,y,29,'#fff',serif,3,'left',700);
    const idx=left.length*32+118;
    diamond(idx,y,4,'#ffda85');txt(right,idx+25,y,23,'#fff9e6',sans);
    const id='lab',n=g.activePatch.length,hilite=hit(id,'权重手记',1396,33,291,73);
    const word=n?n+' 项权重':'权重手记';
    rect(1414,39,272,60,hilite?'#fff':'#103449bd',32,'#ffffffac',1.4);
    const col=hilite?ocean:'#fff';
    icon('lab',1453,y,26,col);txt(word,1477,y,23,col,sans,500,'left',122);
    for(let j=0;j<7;j++){
      const v=g.activePatch[j];let a=v?.[1]||1;
      const amp=3+(v?Math.min(13,Math.abs(a-1)*95):(j*9)%13);
      const d=(g.fx&&(g.line?.status==='en'||now()-g.patchedAt<990))?Math.sin(now()/117+j)*3:0;
      rect(1617+j*7,y-amp/2-d-2,4,amp+d*2+5,a>=1?(hilite?turquoise:'#9cf1db'):'#ffbc9b',2);
    }
    circleButton('sound','声音',g.sound?'sound':'mute',1743,y);
    circleButton('panel/settings','设置','settings',1825,y);
    if(!edge&&g.mode==='story'&&n&&now()-g.patchedAt<2400){
      const a=now()-g.patchedAt;
      c.globalAlpha=ease(a/140)*ease((2400-a)/490);
      rect(1405,116,286,52,'#fcfff5f7',26);
      txt((g.act?'叠加 ':'已调整 ')+g.difference+' 个权重',1548,142,23,coral,sans,600,'center');
    }
    c.restore();
  }
  function ribbon(x,y,w,h) {
    const path=(x,y,w,h,b,s)=>stroke([x,y,x+w-22,y,x+w,y+h/2,x+w-22,y+h,x,y+h,x+13,y+h/2],b,s,1.7);
    path(x,y,w,h,grad(x,y,x+w,y,'#006266','#098487','#1e6d77'),'#f8e9b8');
    line(x+23,y+6,x+w-28,y+6,'#c0ffff74');line(x+23,y+h-6,x+w-28,y+h-6,'#fff6d483');
  }
  function foot(choice=false) {
    const arr=choice?[['back','返回','back'],['panel/save','存档','save'],['panel/load','读档','load'],['panel/log','回看','log'],['lab','调权重','lab'],['home','标题','home']]:
        [['back','返回','back'],['panel/log','回看','log'],['panel/save','存档','save'],['panel/load','读档','load'],['auto','自动','auto'],['skip','快进','skip'],['zh',g.zh?'双语':'英文',''],['hide','隐藏','eye'],['home','标题','home']];
    const delta=choice?154:143;
    const right=choice?1762:1715,x=right-(arr.length-1)*delta;
    for(let i=0;i<arr.length;i++){
      const [id,t,ic]=arr[i],at=x+i*delta,y=choice?993:981;
      const hot=hit(id,t,at-63,y-29,126,58);
      let active=id==='auto'&&g.auto||id==='skip'&&g.quick;
      if(hot||active)rect(at-59,y-23,118,46,active?'#137c7a':'#d7eeea',23);
      const col=active?'#fff':choice&&!hot?'#fff':hot?turquoise:'#305668';
      if(ic)icon(ic,at-32,y,23,col);
      else {rect(at-47,y-12,30,24,'',4,col,1.4);txt(g.zh?'中':'En',at-32,y,17,col,sans,500,'center');}
      txt(t,at+12,y,23,col,sans,hot?600:500,'center');
      if(!choice&&i<arr.length-1)diamond(at+delta/2-3,y,2.6,'#60949e81');
    }
  }
  function dialogue() {
    const l=g.line;if(!l)return;
    const prompt=l.prompt,quote=!prompt&&l.en.includes('"');
    const first=prompt?g.intro:0;
    const speaker=prompt?(first?'艾夏':'序章'):quote?'艾夏':'夏日手记';
    const subname=prompt?(first?'Alex':'Prologue'):quote?'Alex':'Diary';
    const yt=741+(g.fx?(1-out((age()+40)/265))*16:0);
    c.save();
    rect(0,535,W,H-535,grad(0,535,0,H,'#031f3700','#0524411c','#001c3c60'));
    c.translate(0,yt-741);
    shadow('#0024474f',32,9);
    const cloud=grad(0,731,0,1020,'#fffcf2ed','#fffef9ed','#f1fbfaf2');
    rect(111,742,1698,287,cloud,24,'#fffefb',2);resetShadow();
    rect(120,751,1680,269,'',17,'#618f954a',1.5);
    line(156,941,1761,941,grad(156,0,1761,0,'#73a4a400','#73a4a472','#73a4a483','#73a4a400'),1.4);
    diamond(220,941,4,'#c58945ad');diamond(1702,941,4,'#c58945ad');
    c.save();c.globalAlpha=.077;daisy(1695,843,82,-.1,'#34838d','#c99544','');daisy(1587,893,38,.35,'#367978','#c99544','');c.restore();
    const length=speaker.length>2?362:310;
    c.save();shadow('#00313c45',7,4);ribbon(130,698,length,77);resetShadow();
    daisy(157,727,32,-.12,'#fffdfa','#edac39','#af956171');
    txt(speaker,207,736,34,'#fff',serif,700);
    txt(subname,207+speaker.length*35+19,741,25,'#fff1cb',book,400,'left',101,true);c.restore();
    let en=l.en,zh=g.zh?l.zh:'';
    if(prompt&&!l.done) {
      const k=clamp((age()+70)/(l.seconds*815));
      en=en.slice(0,Math.ceil(en.length*k));zh=zh.slice(0,Math.ceil(zh.length*k));
    }
    const dual=g.zh&&(prompt||l.zh||!l.done);
    let eSize=dual?41:49;
    const wide=wrap(en,1444,eSize,latin).length>1;
    if(wide&&en.length<=90)eSize=dual?35:40;
    const lines=wrap(en,1462,eSize,latin);
    const yy=dual?820:853;
    if(lines.length<=1)txt(en,214,yy,eSize,ink,latin,400,'left',1474);
    else {
      const count=Math.min(dual?2:3,lines.length);
      for(let i=0;i<count;i++)txt(lines[i+lines.length-count],214,yy+(i-(count-1)/2)*(dual?39:48),dual?33:40,ink,latin,400,'left',1474);
    }
    if(dual)txt(zh,216,895,36,'#234b59',serif,600,'left',1464);
    if(!l.done&&g.mode==='story'){
      const writing=l.status==='zh'&&g.zh?zh:en;
      if(lines.length===1){
        c.font=l.status==='zh'&&g.zh?font(36,serif,600):font(eSize,latin);
        const x=Math.min(1680,221+c.measureText(writing).width),y=l.status==='zh'&&g.zh?895:yy;
        line(x,y-15,x,y+15,'#bb7344',2.8);
      }
    }
    if(l.done){const y=894+(g.fx?Math.sin(now()/259)*4:0);
      stroke([1702,y-5,1727,y-5,1715,y+7],turquoise);
      line(1703,y+6,1715,y+16,'#a47039',2);line(1715,y+16,1726,y+6,'#a47039',2)}
    if(prompt){
      txt('固定开头',194,981,22,slate,sans);
    }else{
      const r=g.history.length+(l.done?0:1);
      const busy=!l.done;
      dot(193,981,5,busy?'#e18946':'#138b80');
      txt(busy?(l.status==='zh'?'字幕推理中':'逐词推理中'):'第 '+num(r)+' 句',209,981,22,slate,sans);
    }
    foot();c.restore();
  }
  function choices(){
    const a=g.choices,act=g.act;
    rect(0,0,W,H,grad(0,0,W,0,'#062640ae','#14344973',[.72,'#1b383100'],'#0023410b'));
    rect(0,H-218,W,218,grad(0,H-218,0,H,'#00193100','#001931ac'));
    const top=act?314:a.length>4?137:191,dy=a.length>4?127:138;
    c.save();shadow('#132a3b7d',9,2);
    letter(act?'下一页会写到谁？':'如果是这个夏天……',132,top+20,49,'#fffdf4',serif,6,'left',700);
    txt(act?'Choose a continuation':'Alex wanted to…',140,top+84,35,'#fef1ce',book,400,'left',650,true);
    resetShadow();c.restore();
    for(let i=0;i<a.length;i++){
      const item=a[i],id='choose/'+item.key,secret=item.key==='dream',height=104;
      const hot=g.hover===id,y=top+135+i*dy;
      const move=g.fx?(1-out((age()-i*47)/290)):0;
      const x=114+(hot?19:0)-move*41,w=929;
      c.save();c.globalAlpha=1-.45*move;
      hit(id,item.zh||item.en,110,y,964,height);
      shadow('#0223374a',19,6);
      const points=(x,y,w,h)=>[x+20,y,x+w-24,y,x+w,y+h/2,x+w-24,y+h,x+20,y+h,x,y+h/2];
      stroke(points(x,y,w,height),hot?grad(x,y,x+w,y,'#006972f7','#087e81fa','#116270ed'):secret?'#fff0daeF':'#fffff6ed','#fff7e2',2);
      resetShadow();stroke(points(x+7,y+6,w-14,height-12),'',hot?'#fff4baac':secret?'#bc7c4e7f':'#6c9c9e81',1.2);
      const col=hot?'#fff':secret?'#834832':ink;
      if(hot||secret)daisy(x+51,y+height/2,hot?19:16,now()/4800,'white','#f8af38','#b49474');
      else{diamond(x+49,y+height/2,10,'',turquoise,1.5);diamond(x+49,y+height/2,4,turquoise)}
      const showCN=g.zh&&item.zh;
      txt(showCN?item.zh:item.en,x+92,y+(showCN?38:52),showCN?31:30,col,showCN?serif:latin,showCN?700:400,'left',666);
      if(showCN)txt(item.en,x+93,y+75,22,hot?'#dffdfb':'#426375',latin,400,'left',670);
      line(x+779,y+27,x+779,y+77,hot?'#ffffff6f':'#81adb39a');
      txt((act?'+':'')+item.count,x+842,y+39,27,hot?'#fff0b7':brass,avenir,600,'center');
      txt('项权重',x+842,y+74,19,hot?'#fff':'#487580',sans,400,'center');
      c.restore();
    }
    const label=!act&&!game.secret()?'花与风  ·  尝试混合':'自定义权重';
    const hover=hit('lab/entry',label,106,940,388,83);
    c.save();shadow('#0d3138',5,1);
    star(144,981,11,'#ffe89e');txt(label,174,981,26,hover?'#ffdc85':'#fff',serif,700);c.restore();foot(true);
  }
  function ending(){
    const k=meta[g.route],id=keys.indexOf(g.route)*2+g.ending+1;
    const a=g.fx?out(age()/730):1;
    c.save();c.globalAlpha=a;
    rect(0,334,W,746,grad(0,334,0,H,'#061c3200','#05203972','#071f34d4','#06182be6'));
    c.translate(0,(1-a)*22);shadow('#030e28cc',13,2);
    const rt=g.completed?'END  '+num(id)+'  /  10':'FREE    PLAY';
    letter(rt,960,612,24,'#ffebba',avenir,6,'center',600);
    line(677,612,790,612,'#ffe8c568',1.7);line(1130,612,1243,612,'#ffe8c568',1.7);
    diamond(668,612,5,'#fff0ba');diamond(1252,612,5,'#fff0ba');
    letter(g.completed?k.ends[g.ending]:'自由篇 · '+k.name,960,701,73,'#fffdf4',serif,12,'center',700);
    const l=g.line;
    if(l){txt(l.en,960,799,35,'#fff',book,400,'center',1600,true);
      if(g.zh&&l.zh)txt(l.zh,960,857,27,'#e5fffc',serif,500,'center',1550)}
    resetShadow();
    const links=[g.first?['branch','回到分支']:['lab','再调一次'],['quick','更换路线'],['panel/load','读档'],['panel/log','原文回看'],['panel/gallery','夏日相册'],['home','回到标题']];
    links.forEach(([id,t],i)=>{
      const x=239+i*244,y=931,hot=hit(id,t,x,y,222,63);
      rect(x,y,222,63,hot?'#fffef6':'#1b405378',32,'#f6ffebcc',1.6);
      txt(t,x+111,y+31,26,hot?turquoise:'white',sans,500,'center');
    });
    c.restore();
    const status=g.drift?'本次输出与参考结果有差异':!g.completed?(g.decode?.reason==='limit'?'达到生成上限':'自由生成'):g.checked?'重放校验一致':'自由生成';
    c.save();shadow('#073035',9,1);
    rect(g.drift?1310:1450,34,g.drift?548:408,57,'#062d449e',29);txt(status+'   ·   '+g.activePatch.length+' 个权重',1826,64,21,'#fff',sans,400,'right');c.restore();
  }
  function finishUI() {
    if(g.toast&&now()-g.toast.at<2350){
      c.save();c.globalAlpha=ease((2350-now()+g.toast.at)/360);
      rect(666,127,588,65,'#082f47eb',34,'#ffffff7c',1.5);txt(g.toast.text,960,160,25,'#fff',sans,500,'center',554);c.restore()
    }
  }
  function render() {
    g.buttons=[];
    c.save();c.lineCap='round';c.lineJoin='round';
    if(g.modal==='matrix'){matrixPage();finishUI();c.restore();return;}
    scene();
    if(!g.hide){
      if(g.mode==='title')title();
      else if(g.mode==='end')ending();
      else if(g.mode==='choice'){choices();top()}
      else{top();dialogue();}
    }
    if(g.modal){
      g.buttons=[];panel();
    }
    finishUI();
    c.restore();
  }
  function getHit(x,y) {return g.buttons.findLast(b=>x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h)}
  function panel(){drawPanel()}
  return {render,getHit,ctx,c,txt,rect,line,daisy,star,grad,letter,shadow,resetShadow,picture,titleMark,ghost,icon,wrap,
    fonts:{serif,sans,latin,book,avenir,mono,brush},colors:{turquoise,dusk,ink,ocean,slate,coral,brass}};
  function nav(page,count,y=927,x=957) {
    if(count<=1)return;
    const items=[[-1,'prev','上一页'],[1,'arrow','下一页']];
    for(const [d,ic,t] of items) {
      const u=x+d*125,disabled=page+d<0||page+d>=count;
      const active=hit('page/'+d,t,u-39,y-32,78,64,disabled);
      dot(u,y,25,active?turquoise:'#ffffffc4',disabled?'#b8cacc':'#73a1a5');
      icon(ic,u,y,24,active?'#fff':disabled?'#b8cacc':ocean)
    }
    txt(num(page+1)+'  /  '+num(count),x,y,24,slate,avenir,500,'center');
  }
  function heading(cn,en,subtext) {
    c.save();rect(0,0,W,H,'#04223788');shadow('#081a42aa',35,12);
    rect(110,67,1700,943,grad(110,0,1810,990,'#fffef7fa','#f4faf6fc','#f7fbf7fc'),26,'#ffffff',2);resetShadow();
    rect(123,80,1674,917,'',17,'#407b7e50',1.5);
    c.globalAlpha=.065;daisy(1576,148,79,.1,'#0c959d','#dab672','');daisy(1681,192,36,-.21,'#0c959d','#dab672','');c.restore();
    daisy(193,155,26,.12,'#fff','#e9aa47','#af795aa8');
    letter(cn,244,153,46,dusk,serif,5,'left',700);
    const enX=244+cn.length*51+28;
    letter(en,enX,160,21,turquoise,avenir,4,'left',600);
    if(subtext)txt(subtext,1626,157,24,slate,sans,400,'right',720);
    circleButton('close','返回','x',1719,154,true);
    line(184,217,1736,217,'#88afb2a3',1.5);
    diamond(180,217,5,'#be8b4a');diamond(1740,217,5,'#be8b4a');
  }
  function thumb(key,x,y,w,h,visible=true,idx=-1) {
    c.save();rect(x,y,w,h,'#d7e9e7',11);c.clip();
    if(visible){
      picture(key,x,y,w,h);
      if(idx>=0){
        const a=idx>1?art.moods:art.sprites,sw=a.width/2;
        c.drawImage(a,(idx%2)*sw,0,sw,a.height,x+.46*w,y+.04*h,.49*w,1.16*h);
      }
      rect(x,y,w,h,grad(0,y+h*.45,0,y+h,'#092b4400','#0b294666'));
    }else{
      rect(x,y,w,h,grad(x,y,x+w,y+h,'#cee5e2','#d7ebeb','#e1edeb'));
      c.save();c.globalAlpha=.4;daisy(x+w*.49,y+h*.53,h*.75,0,'#f2f7f4','#98c9be','');c.restore();
      icon('lock',x+w/2,y+h/2,43,'#54868b');
    }
    c.restore();
  }
  function saves(isSave) {
    heading(isSave?'夹入书签':'读取书签',isSave?'SAVE':'LOAD',isSave?'只保存选择、种子与进度':'读档会在本机重新生成正文');
    for(let i=0;i<6;i++){
      const idx=g.slotPage*6+i,d=g.saves[idx],x=183+i%3*532,y=257+Math.floor(i/3)*320;
      const w=491,h=291,sel=g.pendingSave===idx;
      const active=hit((isSave?'save/':'load/')+idx,(isSave?'存档 ':'读档 ')+(idx+1),x,y,w,h,!d&&!isSave);
      rect(x,y,w,h,active?'#e0f4ee':'#fbfdf7',15,sel?coral:active?'#137b79':'#a8c8c9',active?2.3:1.2);
      if(d)thumb(d.preview,x+13,y+13,w-26,187,true,d.sprite);
      else{
        rect(x+13,y+13,w-26,187,'#ebf3f1',10);
        daisy(x+w/2,y+86,35,0,'#fcfff8','#d4b588','#a6bbb566');
        letter('空白书签',x+w/2,y+156,24,'#6b8b8c',serif,5);
      }
      rect(x+23,y+24,71,34,d?'#0c414de6':'#b8ced1',18);
      txt(num(idx+1),x+58,y+41,21,'#fff',avenir,600,'center');
      const title=d?(d.route?meta[d.route].name:'序章')+'   /   '+({story:'第 '+d.count+' 句',choice:'选择',intro:'开头',end:'结局'}[d.mode]):(isSave?'点击保存':'暂无存档');
      txt(sel?'再次点击确认覆盖':title,x+24,y+243,27,sel?coral:d?ink:'#729393',serif,700,'left',251);
      if(d)txt(d.at,x+w-24,y+243,20,slate,avenir,500,'right',185);
    }
    nav(g.slotPage,2);
  }
  function gallery() {
    heading('夏日相册','MEMORIES','已收集  '+Object.keys(g.seen).length+'  /  10   ·   点开后可重新推理');
    for(let i=0;i<10;i++){
      const n=keys[Math.floor(i/2)],j=i%2,key=n+j,show=!!g.seen[key],x=176+(i%5)*318,y=266+Math.floor(i/5)*291;
      const w=292,h=188;
      const active=hit('view/'+key,show?meta[n].ends[j]:'未解锁',x-4,y-5,w+8,h+72,!show);
      if(active)rect(x-5,y-5,w+10,h+10,'',14,turquoise,3);
      thumb(game.imageFor(n,j),x,y,w,h,show);
      rect(x+12,y+12,60,32,show?'#082f4ecc':'#6c999c99',16);
      txt(num(i+1),x+42,y+28,19,'#fff',avenir,600,'center');
      txt(show?meta[n].ends[j]:n==='dream'&&!game.secret()?'隐 藏':'未 解 锁',x+w/2,y+h+44,27,show?ink:'#648387',serif,700,'center',w);
    }
    line(185,855,1734,855,'#aac7c4');
    star(221,921,12,'#c48b40');
    txt(game.secret()?'花与风已解锁，开篇可以直接选择第五条路线。':'试着读完花园与海风，或在权重手记里把两页叠在一起。',252,921,25,slate,serif,600);
    ghost('lab/a','权重手记',1460,891,240,60,false,'lab');
  }
  function photo() {
    const key=g.galleryKey,n=key.slice(0,-1),i=+key.slice(-1);
    picture(game.imageFor(n,i),0,0,W,H);
    rect(0,850,W,230,grad(0,850,0,H,'#091f3500','#0a2739be'));
    letter(meta[n].ends[i],104,976,48,'white',serif,6,'left',700);
    ghost('replay/'+key,'重算这条路线',1472,940,304,70,true,'play');
    circleButton('close','退出图片','x',1830,80);
  }
  function log() {
    const list=g.history,page=g.logPage;
    heading('原文回看','BACKLOG','点选一句回到当时  ·  随机种子 '+g.seed);
    if(!list.length){
      const line=m.t(m.prefix);
      txt(line+'…',960,470,53,ink,book,400,'center',1430,true);
      txt('这是每条路线共用的开头。选好权重后，正文将逐词生成。',960,573,30,slate,serif,600,'center');
      ghost('close','返回',837,715,245,58,true,'back');return;
    }
    for(let h=0;h<6;h++){
      const i=page*6+h,l=list[i];
      if(!l)break;
      const y=245+106*h,active=hit('logline/'+i,'回到第 '+(i+1)+' 句',185,y,1554,99);
      if(active)rect(186,y,1550,100,'#dfeee9',12);
      txt(num(i+1),228,y+51,27,active?turquoise:brass,avenir,500,'center');
      txt(l.en,307,y+(l.zh&&g.zh?32:50),31,dusk,latin,400,'left',1256);
      if(l.zh&&g.zh)txt(l.zh,309,y+74,26,slate,serif,600,'left',1256);
      txt(l.act?'后篇':'前篇',1659,y+51,20,l.act?coral:turquoise,sans,400,'center');
      line(204,y+103,1713,y+103,'#87abaf57');
    }
    nav(page,Math.ceil(list.length/6),938);
    txt('MacroStories   /   '+(g.history.at(-1)?.pos||0)+' 词元',197,935,23,slate,sans);
    ghost('zh',g.zh?'双语字幕':'仅英文',1497,907,219,54);
  }
  function options(){
    heading('环境设置','CONFIG','双语视觉小说    ·    浏览器本地推理');
    const col1=222;
    function setting(t,y){letter(t,col1,y,30,ink,serif,4,'left',700)}
    setting('阅读速度',303);
    for(const [j,z] of [[0,65],[1,100],[2,165]])ghost('speed/'+z,['慢','标准','快'][j],440+136*j,275,116,56,g.speed===z/100);
    setting('声音',407);ghost('sound',g.sound?'音乐与音效开启':'音乐与音效关闭',440,379,380,56,g.sound,g.sound?'sound':'mute');
    setting('字幕',511);ghost('zh',g.zh?'英文原文 ＋ 中文字幕':'仅英文原文',440,483,380,56,g.zh);
    setting('动态效果',615);ghost('fx',g.fx?'花瓣与转场开启':'花瓣与转场关闭',440,587,380,56,g.fx);
    setting('显示',719);ghost('full','切换全屏',440,691,380,56,false,'full');
    line(899,271,899,831,'#9ebfbe');
    txt('关于这本手记',974,303,34,ink,serif,700);
    const rows=[
      '故事由 MacroStories 逐词生成。选项预览来自试算，',
      '点选后，模型应用整组权重，重新推理。',
      '英文词表有 378 项。Alex 和 Robin 是姓名标记。',
      '中文由独立小模型逐句翻译，训练含标准路线例句。',
      '固定开头、界面标题与插画由创作者设计。',
      '标准路线使用种子 230，读完后核对双语校验值。',
      '自由组合可能出现重复、错译或不通顺的句子。'
    ];
    rows.forEach((v,i)=>txt(v,976,373+i*52,25,slate,sans,400,'left',747));
    txt('原作模型   raincandy-u / MacroStories',975,778,22,turquoise,sans,500);
    txt('美术   ImageGen     ·     原创配乐与音效   Sound',975,820,22,slate,sans,400);
    line(187,862,1733,862,'#9ebfbe');
    txt('空格  继续      ←  回退      S  存档      L  读档      H  隐藏界面      Esc  返回',218,925,24,slate,sans);
    ghost('close','返回',1457,893,252,65,true,'back')
  }
  function weightsTable(z) {
    const rows=10,ps=z.patch.slice().sort((a,b)=>Math.abs((b[1]-1)*m.e.numbers[b[0]])-Math.abs((a[1]-1)*m.e.numbers[a[0]]));
    if(!ps.length){
      txt('当前使用原始权重',1247,564,37,dusk,serif,700,'center');
      txt('拖动左边的滑块，可以查看每个改动。',1247,644,25,slate,sans,400,'center');
      return;
    }
    const x=[857,1013,1221,1423,1620];
    ['编号','矩阵坐标','原始值','当前值','改动'].forEach((t,i)=>txt(t,x[i],357,23,slate,sans,600,'center'));
    line(793,393,1715,393,'#7fadb0');
    for(let h=0;h<rows;h++){
      const a=ps[z.page*rows+h];if(!a)break;
      const [j,f]=a,{key,index,value}=m.e.addr(j),y=423+h*47.2;
      if(h%2===0)rect(794,y-20,922,42,'#cee4df63',4);
      const vals=[String(j),key+'['+index.join(',')+']',value.toFixed(5),(value*f).toFixed(5),((f>1)?'+':'')+((f-1)*100).toFixed(2)+'%'];
      vals.forEach((u,i)=>txt(u,x[i],y,22,i===4?(f>=1?turquoise:coral):ink,mono,400,'center',176));
    }
    nav(z.page,Math.ceil(ps.length/rows),932,1262);
  }
  function matrixPage() {
    const z=g.grid,S=z.source,r=z.result,accent='#ffda81',aqua='#71edda',faint='#accad7',cream='#fffdf5',bg='#081828';
    const count=z.changed,step=73,px=129,py=203,gold='#f6cb72';
    function btn(id,title,x,y,w,active=false,h=61){
      const hot=hit(id,title,x,y,w,h);
      rect(x,y,w,h,hot?'#fdf2c9':active?accent:'#16374a',h/2,active?gold:hot?cream:'#6e9eac',1.5);
      txt(title,x+w/2,y+h*.5,25,hot||active?'#082636':cream,sans,hot||active?600:400,'center',w-22)
    }
    const fmt=(x,n=3)=>x===0?'0':(x>0?'+':'−')+Math.abs(x).toFixed(n);
    const pct=p=>(p*100).toFixed(1)+'%';
    const activeStory=z.story;
    if(activeStory) {
      const h=activeStory,hasOther=h.d.seq.includes(5);
      const sc=hasOther?'run':h.d.seq.length<2?'repair':'kite';
      picture(sc,0,0,W,H,1.002+.021*ease((now()-z.photoAt)/13880));
      drift();
      rect(0,0,W,210,grad(0,0,0,210,'#0828386b','#02182400'));
      rect(0,46,649,74,'#05283ed8',[0,38,38,0]);daisy(66,83,25,now()*.0002);
      txt('海风  ·  改动 '+count+' 格  ·  第 '+padNumber(h.rows.length+(h.done?0:1)+8)+' 句',117,85,31,cream,serif,700);
      btn('grid/return','回到矩阵',1581,54,248);
      rect(110,716,1700,310,'#fffdf5f3',23,'#ffffffde',2);
      rect(120,726,1680,290,'',16,'#799da56e',1.5);
      rect(136,680,362,72,turquoise,11,gold,1.5);daisy(161,714,30,now()*.00045);
      txt('夏日手记',215,716,33,cream,serif,700);txt('Diary',392,719,27,cream,book,400,'left',99,true);
      const lines=wrap(h.en,1515,45,book,400,true);
      for(let k=0;k<Math.min(2,lines.length);k++)txt(lines[k],202,794+56*k,45,ink,book,400,'left',1520);
      if(h.done&&h.zh)txt(h.zh,202,lines.length>1?917:882,36,'#254c58',serif,600,'left',1460);
      line(196,947,1717,947,'#ab8a4e60',1.6);
      const note=h.done?(h.d.ended?h.d.reason==='eos'?'故事结束':'达到长度上限':'本机推理  ·  '+h.d.seq.length+' 个新词元'):'正在逐词推理';
      txt(note,203,979,22,slate,sans);
      const status=h.done&&h.d.ended?'回到矩阵':h.done?'继续':'显示全句';
      const hot=hit('grid/next',status,1448,934,296,75);
      txt(status,1664,980,25,hot?coral:turquoise,sans,600,'right');icon('play',1694,979,21,hot?coral:turquoise);
      return;
    }
    function padNumber(v){return String(v).padStart(2,'0')}
    rect(0,0,W,H,grad(0,0,W,H,'#062936','#091929','#081d31'));
    for(let i=0;i<29;i++)dot((i*127+now()*.004)%1940,12+((i*263)%1008),1.1+(i%3)*.2,'#5bb6bd43');
    daisy(104,80,26,now()*.00023);
    txt('权重矩阵',153,81,43,cream,serif,700);
    line(370,63,370,98,'#75aaa980',2);
    txt('海风存档   ·   第 09 句',404,82,27,faint,sans);
    txt('前文锁定    /    种子 '+m.seed+'    /    第 '+S.step+' 步',1441,83,25,faint,sans,400,'right');
    btn('grid/help',z.explain?'查看故事':'怎么看',1492,51,177,z.explain,58);
    circleButton('sound','声音',g.sound?'sound':'mute',1735,80);
    circleButton('close','关闭','x',1821,80);
    line(76,133,1852,133,'#70a8b451',1.6);
    const scales=new Map(S.cells.map(v=>[48*v.row+v.col,v]));
    const chosen=String(g.hover||'').startsWith('cell/')?Number(g.hover.split('/')[1]):z.index;
    for(let i=0;i<10;i++){
      txt(String(i+27),px+(i+.5)*step,174,21,'#92b1c4',mono,400,'center');
      txt(padNumber(i+2),px-29,py+(i+.5)*step,21,'#92b1c4',mono,400,'center')
    }
    for(let j=0;j<10;j++)for(let k=0;k<10;k++){
      const nd=(j+2)*48+27+k,before=S.weights[S.origin+nd];
      const v=scales.get(nd),on=v&&((z.mask>>v.i)&1);
      const value=before*(1-(on?z.level/100:0));
      const x=px+step*k,y=py+step*j,w=step-4,h=step-4;
      const hot=v&&hit('cell/'+v.i,'切换第 '+(j+2)+' 行第 '+(27+k)+' 列',x,y,step,step);
      const muted=Math.min(1,Math.abs(value)/.25);
      const intense=v?(on?1:.63):.48;
      const ch=muted*intense;
      const clr=value<0?[23+ch*180,43+ch*49,60+ch*32]:[12+ch*23,44+ch*144,61+ch*117];
      const fill=v&&on&&z.level===100?accent:'rgb('+clr.map(Math.round).join(',')+')';
      const rim=hot?cream:v?on?accent:'#c9dae5a8':'#6ec3cb18';
      rect(x+2,y+2,w,h,fill,5,rim,hot?4.1:v&&on?2.9:v?1.85:1);
      const dark=on&&z.level===100;
      const label=v&&Math.abs(value)<.0005&&value!==0?'≈ 0':fmt(value);
      txt(label,x+step/2,y+step/2+(dark?0:-1),dark?31:v?16.7:14.4,dark?bg:v?cream:'#81a6b8',mono,v?600:400,'center',step-10);
      if(v&&!dark){
        rect(x+8,y+step-12,w-12,4,'#04172c91',2);
        rect(x+8,y+step-12,Math.max(.2,(w-12)*Math.min(1,Math.abs(value)/.165)),4,value<0?'#ff9a8c':aqua,2)
      }
    }
    const el=S.cells[chosen]||S.cells[3],actual=el.before*(1-(((z.mask>>el.i)&1)?z.level/100:0));
    txt('D['+el.row+', '+el.col+']',px+1,987,28,accent,mono);
    txt(fmt(el.before,5)+'   →   '+fmt(actual,5),px+730,987,29,cream,mono,400,'right');
    line(916,171,916,1005,'#70a8b43b',1.6);
    const X=974,V=1819,wide=V-X;
    if(z.explain){
      txt('从同一个 Alex 继续写',X,219,46,cream,serif,700);
      const notes=[
        ['前文和随机数固定','加载海风线的同一份存档，保留它已经改过的 144 个权重。每次改动后，模型都从头重算这段前文。'],
        ['左边是一张真实矩阵的局部','D 有 32 行、48 列，从 0 编号。这里放大了 10 × 10 格。带框的格子都能操作。青色为正，红色为负。'],
        ['试试看','从原样开始，点一格归零，再点恢复。也可以点“同步演示”，看 12 个权重怎样一起变化。'],
        ['概率和实际输出','这里只列出两个词的概率。模型按固定种子从整个词表中抽取下一词，概率最高的词也有可能落选。']
      ];
      for(let i=0;i<notes.length;i++){
        const y=310+i*148;
        txt(notes[i][0],X,y,27,accent,sans,600);
        const lines=wrap(notes[i][1],835,25,sans,400,false);
        for(let u=0;u<lines.length;u++)txt(lines[u],X,y+47+u*36,25,paleGrid(),sans,400,'left',836);
      }
      btn('grid/help','回到实时推理',X,916,wide,true,63);return;
    }
    function paleGrid(){return '#cbe3e9'}
    c.save();c.beginPath();c.roundRect(X,170,wide,373,20);c.clip();
    const scene=(q)=>picture(q?'run':'kite',X,170,wide,373,1.001,q?[.54,.12]:[.5,.16]);
    const f=g.fx?ease((now()-z.photoAt)/385):1;
    if(z.prev!==null&&f<1){scene(z.prev);c.save();c.globalAlpha*=f;scene(r.robin);c.restore()}else scene(r.robin);
    rect(X,370,wide,173,grad(0,370,0,543,'#04182900','#04172a66','#04172ae3'));
    txt('相对存档改动 '+count+' 格',X+31,505,26,cream,sans,500);
    txt('D  /  32 × 48',V-25,505,23,cream,mono,400,'right');
    c.restore();
    const en=r.words,changed=r.token===16?(m.e.pretty(4)+' '+m.e.pretty(16)+' '+m.e.pretty(5)):m.e.pretty(4)+' '+m.e.pretty(r.token);
    txt(en,X,590,43,cream,book,400,'left',wide);
    c.font=font(43,book);const x0=X+c.measureText(m.e.pretty(4)+' ').width,endX=X+c.measureText(changed).width;
    line(x0,614,endX,614,r.token===16?accent:aqua,3);
    txt(z.zh,X+1,657,33,cream,serif,700,'left',wide);
    const bins=[[254,r.pStood,aqua],[16,r.pAnd,accent]];
    for(let j=0;j<2;j++){
      const x=X+j*449,y=733,[tok,p,col]=bins[j];
      txt(m.e.pretty(tok),x,y,39,col,book,400,'left',135,true);
      txt(pct(p),x+393,y,30,cream,avenir,600,'right');
      if(r.token===tok)txt('本次抽中',x+121,y+1,20,col,sans,500);
      rect(x,y+32,394,10,'#284357',5);rect(x,y+32,Math.max(3,p*394),10,col,5);
    }
    const sy=870;
    txt('归零进度',X,824,27,faint,sans,500);
    txt('点左侧高亮格可单独切换',X+185,826,22,'#8fb3c0',sans);
    txt(z.level+'%',V,824,29,accent,avenir,600,'right');
    const hover=hit('gridLevel','调节归零进度',X-16,sy-24,wide+32,48,false,{min:X,max:V,index:-1});
    const dx=wide*z.level/100;
    rect(X,sy-4,wide,8,'#36536a',4);if(dx)rect(X,sy-4,dx,8,accent,4);
    dot(X+dx,sy,hover?18:15,accent,cream,2);dot(X+dx,sy,5,ink);
    const buttons=[['clear','恢复原样',z.level===0],['all','关掉 12 格',count===12&&z.level===100],
      ['three','只关 3 格',z.mask===S.trio&&z.level===100],['sweep',z.automatic==null?'同步演示':'重新演示',z.automatic!=null],['read','读下去',false]];
    for(let j=0;j<buttons.length;j++){
      const [id,name,act]=buttons[j];
      btn('grid/'+id,name,X+j*172,928,157,act,63);
    }
  }

  function labPage(){
    const z=g.lab,a=z.phase?g.first:null;
    heading('权重手记','WEIGHTS','拖动滑块即时重算   ·   已改 '+z.patch.length+' / 19,969 个权重');
    const n=a?2:4;
    line(738,256,738,952,'#92b4b783',1.6);
    if(g.first&&g.act){
      ghost('lab/a','改变开篇',189,259,236,57,!a);
      ghost('lab/b','只改后篇',442,259,236,57,!!a);
    }else txt('把不同的故事叠在一起',201,293,33,ink,serif,700);
    const left=215,right=658;
    for(let i=0;i<n;i++){
      const y=374+i*(a?157:100),value=z.level[i],percent=value/180;
      const name=a?(i?'第二种续写':'第一种续写'):meta[keys[i]].name;
      const count=a?m.routes[a.scene].second[i].length:m.routes[keys[i]].first.length;
      const preset='preset/'+(a?i:keys[i]);
      const hot=hit(preset,'单独应用'+name,left-10,y-24,263,45);
      const col=hot||value>0?turquoise:slate;
      txt(name,left,y,28,col,serif,700);
      txt(count+' 项',left+(a?163:92),y+2,21,slate,sans);
      txt(value+'%',right,y,26,percent?coral:slate,avenir,600,'right');
      const sx=left+percent*(right-left),sy=y+43;
      hit('slider/'+i,'调节'+name,left-19,sy-23,right-left+38,49,false,{min:left,max:right,index:i});
      rect(left,sy-3,right-left,6,'#c6dedc',3);
      rect(left,sy-3,Math.max(1,sx-left),6,turquoise,3);
      const normalX=left+(right-left)*100/180;
      line(normalX,sy-7,normalX,sy+7,'#c69155',2);
      dot(sx,sy,13,value?'#fff8e8':'#fff',col,2.7);dot(sx,sy,6,value?'#eba350':'#78a3a8');
    }
    if(!a){
      ghost('preset/zero','原模型',195,755,213,53);
      ghost('preset/dream','花与风',445,755,229,53,false,'heart');
    }else{
      txt('前篇已生成的 '+a.seq.length+' 个词元保持不变。',211,660,24,slate,sans);
      txt('两组续写可以同时生效。',211,709,24,slate,sans);
      ghost('preset/zero','只保留前篇权重',200,756,469,54);
    }
    if(!a){
      txt('种子  '+z.seed,203,856,22,slate,sans,500,'left',231);
      ghost('seed/-1','换一篇',425,833,142,47,false,'seed');
      ghost('seed/230','固定',578,833,99,47,z.seed===230);
    }else txt('沿用前篇随机种子   '+z.seed,202,852,23,slate,sans);
    ghost('playmix',a?'用这组权重续写':'用这组权重开始',194,899,487,65,true,'play');
    ghost('tab/0','实时原文',790,253,210,55,!z.tab);
    ghost('tab/1','权重明细',1015,253,210,55,!!z.tab);
    ghost('matrix','权重矩阵',1240,253,184,55);
    txt('温度 0.5   ·   第 '+(a?a.seq.length+1:1)+' 步',1719,282,23,slate,sans,400,'right');
    if(z.tab){weightsTable(z);return;}
    const after=!!z.phase,pr=z.result.prob;
    const display=after?z.picks:[['water',pr[30],30],['fly',pr[177],177],['return',pr[197],197],['build',pr[171],171]];
    for(let i=0;i<4;i++){
      let [name,p,id]=display[i];
      const x=797+i*233;
      txt(name,x,375,26,ink,latin,400,'left',117);
      txt((p<.0005?'<0.1':(p*100).toFixed(1))+'%',x+202,376,22,id===z.result.seq[0]?coral:slate,avenir,600,'right',98);
      rect(x,406,202,8,'#c5e4e3',4);
      rect(x,406,Math.max(1,p*202),8,id===z.result.seq[0]?'#d37958':'#1c9090',4);
    }
    txt('下一词概率   ·   本次采到  '+m.e.pretty(z.result.seq[0]),794,467,24,ocean,sans,500,'left',830);
    line(797,501,1717,501,'#84adaf');
    const shade='#fffefa';rect(788,526,937,353,shade,14,'#9ebfbe69');
    const stream=z.excerpt,sz=27,ht=39;
    const lines=wrap(stream||'〈结束〉',856,sz,latin);
    const cap=8;
    for(let i=0;i<cap;i++){
      const t=lines[z.page*cap+i];
      if(!t)break;
      txt(t,825,562+i*ht,sz,i===0&&!z.page?ocean:ink,latin,400,'left',855);
    }
    if(lines.length>cap)nav(z.page,Math.ceil(lines.length/cap),934,1241);
    else txt(z.chapter?'开篇试读  ·  接下来可再选择':'全文已显示',1253,933,22,slate,sans,400,'center');
    txt(z.chapter?'前篇 '+m.routes[z.signature].stop+' 句':z.result.seq.length+' 词元',802,934,22,slate,sans);
    txt(z.chapter?'等待续写':z.result.ended?'自然结束':'达到生成上限',1715,934,22,z.chapter||z.result.ended?turquoise:coral,sans,400,'right');
  }
  function drawPanel() {
    if(g.modal==='log')log();
    else if(g.modal==='gallery')gallery();
    else if(g.modal==='photo')photo();
    else if(g.modal==='settings')options();
    else if(g.modal==='lab')labPage();
    else saves(g.modal==='save');
  }

}
if(typeof module!=='undefined'&&module.exports)module.exports=createStage;
