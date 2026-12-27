// 60-second concept film. Every displayed value is a read from this run of the real model.
const {createCanvas}=require('@napi-rs/canvas');
const assert=require('node:assert/strict');
const {createLiveDecoder}=require('../live.js');
const {firstTokens}=require('../check/subsets.json');
const W=1920,H=1080,PI=Math.PI;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const L=(a,b,x)=>a+x*(b-a),map=(t,a,b)=>clamp((t-a)/(b-a));
const smooth=x=>x*x*(3-2*x),E=(t,a,b)=>smooth(map(t,a,b));
const O=(t,a,b)=>1-(1-map(t,a,b))**3;
const sine=t=>.5-.5*Math.cos(clamp(t)*PI);
const rgb=(hex)=>[1,3,5].map(x=>parseInt(hex.slice(x,x+2),16));
const mix=(a,b,k)=>'rgb('+a.map((v,i)=>Math.round(L(v,b[i],clamp(k)))).join(',')+')';
const ahex=(col,v)=>col+Math.round(255*clamp(v)).toString(16).padStart(2,'0');
const pad=n=>('0'+n).slice(-2), pct=v=>(v*100).toFixed(1)+'%';
const white='#fffdf4',ice='#e3f6ff',pale='#bbd6e2',ink='#081f30',quiet='#82a7bd';
const amber='#ffda81',sun='#ffbf55',mint='#71edda',salmon='#ff9180',navy='#071524';
const abs=x=>Math.abs(x);
const fmt=(v,n=3)=>(v<0?'-':v===0?'':'+')+abs(v).toFixed(n);
const fontAlt='"Avenir Next Condensed","Avenir Next","Arial"';
const colors=[rgb('#102738'),rgb('#40c7c2'),rgb('#fa877b')];
const heat=(v)=>mix(colors[0],colors[v<0?2:1],.07+.93*Math.pow(clamp(abs(v)/.24),.79));
const count=n=>n.toString(2).split('1').length-1;
function film(scene) {
 const {stage:s,ctx:c,m,sub,art,game,g}=scene;
 const {letter,txt,rect,line,star,daisy,picture,icon,grad,shadow,resetShadow,titleMark}=s;
 const {serif,sans,latin,book,avenir,mono,brush}=s.fonts;
 const M=m.matrix(),e=m.e,prev=M.previous,all=M.all,tri=M.trio,base=M.run(0),both=M.run(1),three=M.run(1,tri);
 const rawLead=m.t(prev).split('. ').slice(-2,-1)[0]+'.';
 const oneByOne=M.cells.map(v=>M.run(1,1<<v.i));
 const soloT=sub.translate(base.words).text,pairT=sub.translate(both.words).text;
 const soloLast=m.sentences([4,...M.run(0,all,0).seq]).at(-1),full=M.run(1,all,0),end=m.sentences([4,...full.seq]).at(-1),endT=sub.translate(end).text;
 assert(oneByOne.every(z=>z.token===254));
 assert.equal(both.words,three.words);assert.equal(both.seq[2],5);
 assert.equal(base.token,254);assert.equal(both.token,16);assert.equal(three.token,16);
 const log={modelScalars:e.numbers.length,seed:m.seed,step:M.step,fps:30,shots:[],frames:[],generated:[]};
 // For performance exports and single-frame review use the same controlled decoder.
 const live={};
 function reveal(key,patch,n) {
   if(!live[key])live[key]=createLiveDecoder(m,patch,prev,m.seed);
   const d=live[key];
   while(!d.ended&&d.seq.length<n){
     const id=d.token();log.generated.push([Number(T.toFixed(4)),key,id,e.pretty(id)]);
   }
   return d.seq.slice(0,n);
 }
 let T=0;
 const A=(a,fn)=>{if(a<=0)return;c.save();c.globalAlpha*=clamp(a);fn();c.restore()};
 const transform=(x,y,scale,fn)=>{c.save();c.translate(x,y);c.scale(scale,scale);fn();c.restore()};
 const clip=(x,y,w,h,fn,r=0)=>{c.save();c.beginPath();if(r)c.roundRect(x,y,w,h,r);else c.rect(x,y,w,h);c.clip();fn();c.restore()};
 const dot=(x,y,r,fill,stroke='',lw=1)=>{c.beginPath();c.arc(x,y,r,0,PI*2);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.lineWidth=lw;c.strokeStyle=stroke;c.stroke()}};
 const width=(t,size,font=serif,w=400,it=false)=>{c.font=(it?'italic ':'')+w+' '+size+'px '+font;return c.measureText(t).width};
 function glow(x,y,r,col,k=1){
   const f=c.createRadialGradient(x,y,0,x,y,r);
   f.addColorStop(0,ahex(col,k));f.addColorStop(.5,ahex(col,k*.22));f.addColorStop(1,ahex(col,0));rect(x-r,y-r,2*r,2*r,f);
 }
 function curve(p,co,w=2,dash=[]){
   c.save();c.lineWidth=w;c.strokeStyle=co;c.lineCap='round';c.setLineDash(dash);
   c.beginPath();c.moveTo(p[0],p[1]);for(let j=2;j<p.length;j+=6)c.bezierCurveTo(...p.slice(j,j+6));c.stroke();c.restore();
 }
 function pointer(x,y,r,col){
   c.save();c.translate(x,y);c.rotate(Math.PI/4);rect(-r/2,-r/2,r,r,col,1);c.restore();
 }
 function marks(x,y,w,h,sz,b,stroke=2){
   for(const i of [0,1])for(const j of [0,1]){
     const a=x+i*w,v=y+j*h;
     line(a,v,a+(1-i*2)*sz,v,b,stroke);line(a,v,a,v+(1-j*2)*sz,b,stroke)
   }
 }
 function ribbon(x,y,z,rot=0,co=amber) {
   // A little red and teal kite with a loose tail. Its thread carries the eye to the selected cell.
   c.save();c.translate(x,y);c.rotate(rot);c.scale(z,z);
   const tri=(a,b,d)=>{c.fillStyle=d;c.beginPath();c.moveTo(...a);c.lineTo(...b);c.lineTo(0,0);c.fill()};
   tri([0,-19],[-17,0],salmon);tri([0,-19],[17,0],white);
   tri([0,26],[-17,0],amber);tri([0,26],[17,0],mint);
   line(0,-19,0,26,co,1.2);line(-17,0,17,0,co,1.2);
   curve([0,25,2,38,-15,35,-14,51],salmon,2.9);
   c.restore();
 }
 function summerAir(t,amount=1,dark=false){
   A(amount,()=>{
     for(let i=0;i<(dark?86:48);i++){
       const drift=(i*197.531+t*(dark?14:83+i%7*4))%(W+200);
       let x=W+100-drift,y=(i*159.62-t*(dark?5:11)+85*Math.sin(t*.83+i*9.4)+H*9)%(H+120)-60;
       if(dark){const a=(.2+.8*(.5+.5*Math.sin(t*(.88+i%5*.1)+1.6*i)));dot(x,y,.7+(i%3)*.35,ahex(i%7?mint:amber,a*.49)); continue}
       const mag=(i%6===0?17:3+i%9)*(.72+.28*Math.sin(t+i));
       c.save();c.translate(x,y);c.rotate(t*(.57+i%3*.136)+i*.31);c.scale(mag,mag*(.18+.32*(1+Math.sin(t*1.4+i))*.5));
       c.beginPath();c.moveTo(-1.5,0);c.bezierCurveTo(-.45,-.95,1,-.83,1.1,0);c.quadraticCurveTo(.1,.89,-1.5,0);
       c.fillStyle=i%3===0?'#ffefb4cc':'#ffffffea';c.fill();c.restore();
     }
   })
 }
 function night(t){
   rect(0,0,W,H,grad(0,0,W,H,'#062332',[.52,'#091627'],'#0b1c2e'));
   glow(436+Math.sin(t*.46)*35,325,930,'#006d80',.3);
   glow(1750,850+45*Math.sin(t),740,'#313981',.22);
   const v=22*Math.sin(t*.6);
   for(let j=0;j<4;j++){
     const y=746+j*12+v;
     curve([-50,y,405,1005+v,905,896-v,1432,965+v,1633,995+v,1845,910-v,1985,815+v],ahex('#89c9c8',.03+j*.012),1.4);
   }
   summerAir(t,.75,true);
 }
 function label(x,y,txtCN,txtEN,col=ice){
   const w=width(txtCN,27,sans,500);
   ribbon(x,y-2,.83,.29);txt(txtCN,x+40,y+2,27,col,sans,500);
   line(x+w+67,y-10,x+w+67,y+10,ahex(col,.46),1.4);
   letter(txtEN,x+w+94,y+3,21,ahex(col,.8),avenir,3,'left',500);
 }
 function focusText(str,x,y,size,col=white,align='left',w=700){
   txt(str,x,y,size,col,serif,w,align)
 }
 function warmFlash(t,start,duration=.5,amp=1){
   if(t<start||t>start+duration)return;
   const u=map(t,start,start+duration);
   A(amp*(1-u)**2,()=>{rect(0,0,W,H,'#fff9df');glow(960,540,1140,'#fffcef',1)});
 }
 function halo(k,x,y){
   glow(x,y,k*65,amber,.31);star(x,y,k*18,white);
 }
 function sweep(t,a,b,co=amber){
   const u=E(t,a,b);if(u<=0||u>=1)return;
   const x=L(-350,2300,u);c.save();c.translate(x,0);c.transform(1,0,-.23,1,0,0);
   rect(-220,0,320,H,grad(-220,0,100,0,ahex(co,0),[.65,ahex(co,.09)],[.86,ahex(co,.48)],[.9,white],ahex(co,0)));
   c.restore();
 }
 function paper(t,x,y,w,h,fn){
   c.save();shadow('#0517255e',34,8);rect(x,y,w,h,'#fffdf4f4',23);resetShadow();
   rect(x+10,y+10,w-20,h-20,'',15,'#2472775d',1.7);
   A(.07,()=>daisy(x+w-114,y+h*.46,104,t*.1,'#16696c','#d39559',''));
   fn();c.restore();
 }
 const heatCols=Array.from({length:32},(_,row)=>Array.from({length:48},(_,col)=>heat(M.weights[M.origin+row*48+col])));
 const preview=()=>{const ca=createCanvas(48*22,32*22),ct=ca.getContext('2d');
   for(let row=0;row<32;row++)for(let col=0;col<48;col++) {
    ct.fillStyle=heatCols[row][col];ct.fillRect(col*22+1.4,row*22+1.4,19.2,19.2);
   }
   return ca
 };
 const texture=preview(),selected=new Map(M.cells.map(v=>[48*v.row+v.col,v]));


 // Camera coordinates in the same 32 by 48 W_down matrix. The zoom never substitutes new data.
 const gx=150,gy=183,cell=73,gw=cell*10;
 const cluster=(v,X=gx,Y=gy,size=cell)=>[X+(v.col-27+.5)*size,Y+(v.row-2+.5)*size];
 function closeGrid(t,{x=gx,y=gy,size=cell,mask=all,strength=0,arm=1,showNumbers=1,coords=1,tiny=false,emphasis=-1,peak=0}={}){
   const side=size*10;
   A(coords,()=>{
     for(let j=0;j<10;j++){
       txt(String(j+27),x+size*(j+.5),y-24,21,quiet,mono,400,'center');
       txt(pad(j+2),x-31,y+size*(j+.5)+1,21,quiet,mono,400,'center');
     }
     marks(x-4,y-4,side+8,side+8,17,'#96c0c8',1.7);
   })
   for(let j=0;j<10;j++)for(let k=0;k<10;k++){
     const row=j+2,col=27+k,index=48*row+col;
     const pos=selected.get(index),is=!!pos,on=is&&((mask>>pos.i)&1);
     const focus=is&&emphasis===pos.i;
     const u=x+(k+.5)*size,v=y+(j+.5)*size;
     const original=M.weights[M.origin+index];
     const power=on?strength:0,visible=is?clamp(arm*13-pos.i):0;
     const value=original*(1-power);
     const r=size*.47,rr=size*.067;
     const bg=heatCols[row][col],hl=focus||on;
     rect(u-r,v-r,2*r,2*r,bg,rr);
     if(!tiny)rect(u-r,v-r,2*r,2*r,ahex('#041322',.54*showNumbers+.07),rr);
     if(is&&visible)A(visible,()=>{
       if(hl){
         const frac=clamp((focus?.58:.18)+power*.9);
         if(value!==0){rect(u-r,v-r,2*r,2*r,heat(value),rr);rect(u-r,v-r,2*r,2*r,ahex('#021926',.13+.34*showNumbers),rr)}
         else rect(u-r,v-r,2*r,2*r,navy,rr);
         if(peak>0||focus)glow(u,v,size*.96,amber,(focus?.38:.14)*clamp(peak+(focus?1:0)));
         const b=focus||power===1?amber:ahex(amber,.87);
         rect(u-r+1,v-r+1,2*r-2,2*r-2,focus||power===1?amber:ahex(amber,.05+.16*power),rr,b,Math.max(2.2,size*.043));
         if(!tiny&&power<1&&!focus){
           const m=2*r-11,d=clamp(abs(value)/.165);
           rect(u-r+5,v+r-10,m,4,'#0e232c7d',2);
           if(d>.005)rect(u-r+5,v+r-10,m*d,4,original<0?salmon:mint,2)
         }
         if(tiny&&power===1)dot(u,v,size*.107,navy);
       } else {
         rect(u-r+1,v-r+1,2*r-2,2*r-2,'',rr,ahex(white,.48),1.4);
       }
     });
     if(!tiny)A(showNumbers,()=>{
       let str=value===0?'0':fmt(value,3);
       if(value!==0&&abs(value)<.0005)str='≈ 0';
       const b=hl&&visible>.1?(focus||power===1?ink:white):is?'#dcf1f5':'#89abb9';
       txt(str,u,v+((hl&&value!==0)?-1:1),value===0?size*.42:size*(hl?.23:.201),b,mono,hl?600:400,'center',size*.9);
     });
   }
 }
 function matrixZoom(t){
   const a=E(t,16.68,18.38),rise=O(t,13.72,14.68),ws=20,fullX=99,fullY=223;
   let z=Math.exp(L(Math.log(ws),Math.log(cell),a));
   const tx=L(fullX+ws*27,gx,a),ty=L(fullY+ws*2,gy,a)+42*(1-rise);
   const xx=tx-27*z,yy=ty-2*z;
   const s=10*z;
   const u=E(t,15.06,16.25),a2=E(t,17.63,18.32);
   const X=L(fullX-5,gx-3,a),Y=L(fullY-5,gy-3,a)+42*(1-rise);
   const ww=L(ws*48+10,gw+6,a),hh=L(ws*32+10,gw+6,a);
   A(1-a,()=>{
     for(let j=0;j<48;j+=4)txt(String(j),fullX+ws*(j+.5),fullY-25,20,quiet,mono,400,'center');
     for(let j=0;j<32;j+=4)txt(pad(j),fullX-26,fullY+ws*(j+.5),20,quiet,mono,400,'right');
   })
   clip(X,Y,ww,hh,()=>{
     c.drawImage(texture,xx,yy,z*48,z*32);
     const b=ahex('#021627',.66*u);
     rect(xx,yy,48*z,ty-yy,b);
     rect(xx,ty,tx-xx,s,b);rect(tx+s,ty,48*z-(tx-xx)-s,s,b);
     rect(xx,ty+s,48*z,32*z-(ty-yy)-s,b);
     if(t<15.23){
       const scanY=yy+32*z*O(t,13.85,15.12);
       rect(xx,scanY,48*z,32*z+yy-scanY,'#061727bb');
       rect(xx,scanY-62,48*z,67,grad(0,scanY-62,0,scanY+5,'#7effde00','#8bffef42'));
       if(t<15.1)line(xx,scanY,xx+48*z,scanY,'#a6ffedee',2.1)
     }
     if(a<1){
       for(const v of M.cells){
         const [x,y]=cluster(v,tx,ty,z);
         A(O(t,15.4+v.i*.058,15.55+v.i*.058),()=>{
           rect(x-z*.455,y-z*.455,z*.91,z*.91,'',2,amber,2.5);
           glow(x,y,z*1.2,amber,.22)
         });
       }
     }
   });
   A(u*(1-a2),()=>{marks(tx-3,ty-3,s+6,s+6,24,amber,3.2);rect(tx-2,ty-2,s+4,s+4,'',0,ahex(amber,.77),1.5);});
   if(a2>0){
     A(a2,()=>closeGrid(t,{x:tx,y:ty,size:z,coords:a2,showNumbers:a2}))
   }
 }
 function note(t,text,k=1){
   A(k,()=>{
     const tw=width(text,39,sans,500);
     const a=960-tw/2,b=960+tw/2;
     line(a-101,999,a-31,999,'#edcb8470',1.6);line(b+33,999,b+103,999,'#edcb8470',1.6);
     pointer(a-30,999,7,amber);pointer(b+31,999,7,amber);
     txt(text,960,998,39,white,sans,500,'center',1620);
   });
 }
 function inkText(data,x,y,size,font=book,weight=400,align='left',italic=false,swash=false){
   let w=0; for(const [v] of data)w+=width(v,size,font,weight,italic);
   if(align==='center')x-=w*.5;
   for(const [v,col,highlight] of data){
     const span=width(v,size,font,weight,italic);
     if(highlight&&swash)rect(x+size*.19,y+size*.27,span-size*.18,size*.17,'#fac35e68',3);
     txt(v,x,y,size,col,font,weight,'left',Infinity,italic); x+=span;
   }
   return x;
 }
 function caret(x,y,size,c1=amber){
   rect(x,y-size*.45,4.8,size*.88,ahex(c1,.54+.46*Math.sin(2*PI*1.4*T)),2)
 }
 function sequence(seq,col=ink,hl='#b64830'){
   const word=e.words[4];
   const n=seq[0]===16?3:1;
   return [[word,col],[e.text(seq.slice(0,n)),hl,true],[e.text(seq.slice(n)),col]];
 }


 function hero(t){
   const k=E(t,.08,3.1);
   picture('kite',0,0,W,H,1.06-.043*k,[.76,.34]);
   rect(0,0,1340,H,grad(0,0,1320,0,'#061828ea',[.4,'#092337df'],[.75,'#06273786'],'#1d4c5400'));
   summerAir(t,.68);
   const v=E(t,1.18,2.48),enter=O(t,0,.67);
   label(115,88,'把我写进夏天','MACROSTORIES',white);
   transform(103,155+(1-enter)*18,1,()=>{
     const x=2;
     const size=40;
     closeGrid(t,{x:x+4,y:8,size,mask:all,strength:v,arm:O(t,-.28,.95),tiny:true,coords:0,showNumbers:0,peak:Math.sin(v*PI)});
     const pos=M.cells[3],X=x+size*9.5+4,Y=8+size*1.5;
     const draw=O(t,.28,1.1);
     A(draw,()=>{
       line(X+24,Y,482,Y,amber,1.7);line(482,Y,503,Y+21,amber,1.7);
       pointer(505,Y+23,7,amber);
       txt('D['+pos.row+', '+pos.col+']',517,Y+32,24,pale,mono);
       txt(fmt(pos.before*(1-v),4),513,Y+99,50,white,mono,500);
       for(let j=0;j<12;j++){
         const r=M.cells[j],lo=E(t,.03+.06*j,.45+.05*j);
         const l=abs(r.before)/.16*117*(1-v)*lo;
         rect(520+j*23,332-l,12,Math.max(2,l),v>=1?amber:r.before<0?salmon:mint,2)
       }
       line(517,341,795,341,'#c7dfeb77',1);
       txt('局部权重矩阵',518,379,26,'#c2e2e8',sans);
     })
   });
   const y=712+18*(1-enter);
   A(.95,()=>glow(348,y,450,'#0a2430',.49));
   const px=111;
   focusText('把',px,y,83,white);
   txt('12',px+101,y-7,154,amber,book,600);
   focusText('个权重归零',px+267,y,81,white);
   const a=O(t,.28,1.06);
   A(a,()=>{
     focusText('故事会怎么变？',px,y+133+(1-a)*28,79,ice);
     curve([117,924,233,888,410,937,638,903],ahex(amber,.9),2.2);
     star(650,901,10,amber);
   });
 }
 function together(t){
   const k=O(t,2.85,5.24),a=O(t,3.08,3.87),d=O(t,3.83,4.63);
   picture('run',0,0,W,H,1.135-.104*k,[.5,.23]);
   summerAir(t,.9);
   rect(0,426,W,654,grad(0,426,0,H,'#05274100',[.38,'#051c2d23'],[.72,'#031425b8'],'#031627f2'));
   c.save();shadow('#061a29ad',17,3);
   A(a,()=>{
     const seg=[[e.pretty(4),white],[e.text(both.seq.slice(0,3)),amber]];
     inkText(seg,960,823+(1-a)*52,96,book,400,'center',true);
   });
   A(d,()=>{
     focusText('她的故事里，多了一个人。',960,953+(1-d)*29,59,white,'center');
     star(519,954,11,amber);star(1401,954,11,amber)
   });
   c.restore();
 }
 function diary(t,what){
   const first=what===0,solo=what===1,last=what===3,b=what===2;
   let a=first?O(t,6.27,7.08):solo?O(t,10.01,10.53):b?O(t,35.55,36.28):O(t,39.6,40.38);
   if(solo)a*=1-E(t,13.36,13.97);
   const k=first?'repair':solo?'kite':'run';
   let scale=first?1.09-.074*map(t,6.25,10.1):solo?1.03+.051*map(t,10,14.2):b?1.11-.09*O(t,35,39.95):1.23+.051*E(t,39.5,43.4);
   picture(k,0,0,W,H,scale,first?[.55,.32]:solo?[.73,.3]:last?[.39,.135]:[.51,.18]);
   if(last)rect(0,0,W,H,'#ffd59212');
   rect(0,0,W,218,grad(0,0,0,218,'#03243c70','#092e4300'));
   summerAir(t,first?.32:.81);
   A(a,()=>{
     const tag=first?'回到风筝刚补好的那一刻':solo?'原存档  ·  第 09 句':last?'几句之后  ·  结尾':'12 个权重归零后  ·  第 09 句';
     const tw=width(tag,30,serif,700);
     c.save();rect(0,49,tw+136,75,grad(0,49,tw+136,49,'#082538ea','#0e4358b5'),[0,36,36,0]);daisy(59,86,23,t*.35);focusText(tag,103,86,30);c.restore();
     if(!last){
       const text='同一存档  ·  种子 '+m.seed;
       rect(1468,49,391,72,'#07263cc7',38,'#ffffffaa',1.5);
       icon('save',1514,85,31,white);
       txt(text,1550,86,25,ice,sans,500);
     }
   })
   const y=758+(1-a)*38;
   let zh=first?sub.translate(rawLead).text:solo?soloT:b?pairT:endT;
   const d=first?map(t,6.62,7.98):solo?map(t,10,11.29):b?map(t,35.54,37.23):map(t,39.78,40.92);
   let seq=[],w;
   if(solo){
     const n=t<12.59?Math.round(d*8):Math.round(8*(1-E(t,12.59,13.42)));
     seq=reveal('saved',base.patch,n);
     if(n===base.seq.length)assert.deepEqual(seq,base.seq);
   }
   if(b){
     seq=reveal('changed',both.patch,3+Math.round(d*5));if(seq.length===8)assert.deepEqual(seq,both.seq);
   }
   A(a,()=>{
     paper(t,112,y,1696,258,()=>{
       const boxGrad=grad(132,y,425,y,'#09676c','#0c8580');
       rect(135,y-42,369,75,boxGrad,10,'#ffefb8',2);daisy(162,y-6,31,t*.3);
       focusText('海风',222,y-3,34,white);
       txt('Summer Diary',313,y-1,25,'#fff0c8',book,400,'left',164,true);
       const pos=207,sy=y+89;
       if(first||last){
         const str=first?rawLead:end;
         const num=Math.ceil(str.length*d);
         const words=str.slice(0,num);
         txt(words,pos,sy,53,'#152f42',book);
         w=pos+width(words,53,book);
       }else w=inkText(sequence(seq,'#122f44',solo?'#af5239':'#006f70'),pos,sy,53,book,400,'left',false,true);
       if(d<1||(solo&&t>=12.59))caret(w+6,sy,50,'#067c7a');
       const az=(first?O(t,7.22,8.05):solo?O(t,10.59,11.41)*(1-E(t,12.57,13.15)):b?O(t,36.42,37.29):O(t,40.08,40.91));
       A(az,()=>focusText(zh,pos,sy+94,43,'#21475a'));
       line(208,y+222,1685,y+222,'#e3c794b4',1.8);pointer(207,y+222,6,'#d19061');
       icon('play',1706,y+177+4*Math.sin(5*t),28,'#087773');
     })
   })
   if(solo&&t>11.98){
     const k=E(t,12.01,12.55);
     A(k*(1-E(t,13.46,14)),()=>{
       rect(106,487,609,121,'#05293ece',14);
       icon('prev',169,549,49,white);icon('prev',185,549,49,white);
       txt('退回 Alex，锁住前文',240,550,39,white,sans,500,'left',544)
     });
   }
 }
 function archive(t){
   const u=E(t,6.08,6.74); if(u<=0||u>=1)return;
   const whitePanel=ahex('#fff7df',.17);
   c.save();c.translate(L(2030,-350,u),0);c.transform(1,0,.19,1,0,0);
   rect(-170,0,340,H,grad(-170,0,170,0,'#fffdf100',whitePanel,'#fffbe7d9','#ffefd600'));
   for(let j=0;j<6;j++)line(-41+j*28,0,-41+j*28,H,'#fffefcd0',1.6);
   c.restore();
 }
 function codeHeader(t,stage){
   A(1,()=>{
     label(105,70,stage==='answers'?'三格的答案':'模型内部','MACROSTORIES');
     const lab='前文锁定   /   种子 230   /   第 77 步';
     txt(lab,1817,73,25,pale,sans,500,'right');
     line(93,117,1827,117,'#9de4e539',1.3);
   });
 }
 function atlas(t){
   night(t);
   codeHeader(t);
   matrixZoom(t);
   const a=O(t,13.98,14.73),fade=1-E(t,16.43,17.34);
   A(a*fade,()=>{
     const x=1143+(1-a)*56;
     txt('D',x,267,98,amber,book,400,'left',Infinity,true);
     focusText('权重矩阵',x+99,268,64,white);
     txt('mlp.down_proj.weight',x+3,357,30,quiet,mono);
     line(x+2,421,x+608,421,'#a9ebef50',1);
     const stats=[['32','行'],['48','列'],['1,536','个权重']];
     let X=x+3;
     for(let j=0;j<stats.length;j++){
       const [v,cn]=stats[j];txt(v,X,534,72,white,avenir,500);
       txt(cn,X+1,617,30,pale,sans,400);
       if(j<2){
         txt(j?'=':'×',X+122,540,40,quiet,avenir,400);
         X+=198;
       }
     }
     const u=O(t,14.9,15.6);
     A(u,()=>{
       rect(x+2,735,32,32,heat(.22),4);
       txt('正值',x+51,753,28,pale,sans);
       rect(x+194,735,32,32,heat(-.22),4);
       txt('负值',x+244,753,28,pale,sans);
       rect(x+386,735,32,32,'',4,amber,2.2);
       txt('选中',x+436,753,28,amber,sans);
     })
   });
   note(t,'模型有 19,969 个参数。这里每格是一个权重。',O(t,13.81,14.34)*fade);
   const z=O(t,16.91,17.67);
   A(z,()=>{
     const x=1010+45*(1-z);
     focusText('放大选中的区域',x,273,73,white);
     txt('第 2–11 行， 第 27–36 列',x+2,364,29,quiet,sans);
     const pos=M.cells[3],u=E(t,17.49,18.32);
     line(x,448,1761,448,'#a3efeb5e',1.6);
     txt('D[3, 36]',x+2,535,39,amber,mono);
     txt(fmt(pos.before,5),x-5,665,97,white,mono,500);
     txt('归零之前',x+2,781,35,pale,sans);
     if(u>0)A(u,()=>{
       const [a,b]=cluster(pos);rect(a-37,b-37,74,74,'',5,amber,4);
       curve([a+37,b,970,b,911,533,x-27,533],amber,2.5);
       pointer(x-26,533,9,amber);
     });
   });
   note(t,'金框标出筛选过的 12 个权重。',z);
 }


 function singles(t){
   night(t);codeHeader(t);
   const elapsed=(t-19.82)*3,sel=clamp(Math.floor(elapsed),0,11),f=elapsed-sel;
   const before=t<19.82,after=elapsed>=12;
   const index=before||after?-1:sel;
   const i=M.cells[sel],mask=index===-1?0:1<<sel;
   closeGrid(t,{mask,strength:1,emphasis:index,peak:1});
   const enter=O(t,19,19.59),out=E(t,23.62,24.24);
   const x=1010+(1-enter)*35;
   focusText('每次只关一格',x,224,67,white);
   A(1-out,()=>{
     const r=oneByOne[sel];
     txt(before?'逐个清零，算完就恢复':'D['+i.row+', '+i.col+']',x+2,331,before?34:35,before?pale:amber,before?sans:mono);
     if(!before)txt(fmt(i.before,4)+'  →  0',1778,331,36,white,mono,400,'right');
   });
   A(out,()=>{
     txt('下一词连续 12 次都没变',x+2,331,36,pale,sans,500)
   });
   const n=clamp(Math.floor(elapsed+.74),0,12);
   for(let j=0;j<12;j++){
     const cx=x+105+(j%3)*261,cy=477+Math.floor(j/3)*112;
     const a=O(elapsed,j+.23,j+.79);
     const hot=j===index;
     const col=hot?amber:'#98ccc7';
     A(1-a*2,()=>{
       txt(pad(j+1),cx,cy,27,quiet,mono,400,'center');line(cx-100,cy+43,cx+100,cy+43,'#95c7cd40',1.6);
     });
     A(2*a-1,()=>{
       const h=cy+12*(1-a);
       txt(e.pretty(oneByOne[j].token),cx,h,53,hot?amber:ice,book,400,'center',180,true);
       if(hot)glow(cx,cy+18,113,amber,.18);
       pointer(cx-92,cy+3,8,col);
       line(cx-100,cy+43,cx+100,cy+43,ahex(col,.39),1.5);
     })
   }
   note(t,after?'12 次都是 stood。':'每次都从 Alex 后面接着写。',enter);
   if(!before&&!after)log.frames.push([+t.toFixed(3),'single',i.id,oneByOne[sel].token]);
 }
 function toggles(t){
   const u=E(t,26.46,30.59);
   const a=O(t,24.84,25.74);
   const r=u===0?base:u===1?both:M.run(u);
   const over=E(t,31.9,32.62);
   night(t);codeHeader(t);
   closeGrid(t,{strength:u,mask:all,peak:Math.sin(u*PI)});
   const x=1008;
   const dx=40*(1-a);
   focusText('让 12 个权重同时归零',x+dx,224,60,white);
   A(a,()=>{
     txt('归零进度',x+2,329,29,pale,sans);
     txt((u*100).toFixed(0)+'%',1790,328,32,amber,avenir,600,'right');
     const sx=x+3,sy=388,swidth=774;
     rect(sx,sy-4,swidth,8,'#2d485e',4);rect(sx,sy-4,Math.max(1,swidth*u),8,amber,4);
     const hx=sx+swidth*u;
     glow(hx,sy,47,amber,.36);
     dot(hx,sy,16,amber,'#fff6ca',2);dot(hx,sy,6,ink);
     txt('下一词概率',x+2,491,33,pale,sans,500);
     txt('Alex',1787,488,47,white,book,400,'right',200,true);
     caret(1797,489,46);
     const pjs=[[254,'pStood',mint],[16,'pAnd',amber]];
     for(const [j,[tok,key,col]] of pjs.entries()){
       const y=590+j*164,v=r[key],old=base[key];
       const f=1-E(t,32.04,32.46)*.34;
       const chosen=r.token===tok;
       const w=width(e.pretty(tok),65,book,400,true);
       txt(e.pretty(tok),sx-1,y,65,col,book,400,'left',Infinity,true);
       if(chosen){
         const cc=O(t,25.48,26.1);
         A(cc,()=>{
           txt('本次抽中',sx+w+39,y+2,23,col,sans);
           pointer(sx+w+21,y+3,7,col)
         });
       }
       txt(pct(v),1790,y+1,52,white,avenir,500,'right');
       const yy=y+64;
       rect(sx,yy-10,swidth,21,'#294258',5);
       rect(sx,yy-10,Math.max(2,swidth*v),21,col,5);
       if(abs(old-v)>.005){
         const xx=sx+swidth*old;
         line(xx,yy-17,xx,yy+17,'#ffffffc7',2);
         A(E(t,28.9,29.68),()=>txt('原来 '+pct(old),xx,yy+40,21,pale,sans,400,'center'))
       }
       glow(sx+swidth*v,yy,46,col,.33);
     }
   });
   const line1=u===1?'同一段前文，and 的概率从 7.6% 升到了 96.5%。':t<26.46?'这次，把 12 个数一起调到零。':'每调一步，就让模型再算一次。';
   note(t,line1,a);
   log.frames.push([+t.toFixed(4),'joint',+u.toFixed(9),r.token,r.pStood,r.pAnd]);
 }
 function name(t){
   const u=E(t,32.1,33.24);
   night(t);
   const y=483;
   A(.215,()=>{
     const w=20+34*u,k=w/22;
     c.save();c.translate(960,540);c.scale(k,k);c.drawImage(texture,-528,-352);c.restore();
     rect(0,0,W,H,grad(0,0,0,H,'#08182743','#071525f4','#09172981'));
   });
   const a=O(t,32.27,33.11);
   const word=map(t,33.02,33.44),n=word===0?0:word<.76?1:2;
   const q=reveal('changed',both.patch,n);
   const first=e.pretty(4),sfx=e.text(q).trimEnd();
   const fs=148,k=1+.07*E(t,33.1,35.03);
   const x=960-(width(first+e.text(both.seq.slice(0,3)),fs,book,400,true))*.5;
   A(a,()=>{
     transform(960,y,k,()=>{
       txt(first,x-960,0,fs,white,book,400,'left',Infinity,true);
       const X=x-960+width(first,fs,book,400,true);
       A(O(t,33,33.36),()=>{
         txt(sfx,X,(1-word)*19,fs,amber,book,400,'left',Infinity,true);
         glow(X+104,31,231,amber,.14)
       });
       const b=X+width(sfx,fs,book,400,true);caret(b+17,6,128);
       const focus=E(t,34,35.02);
       A(focus,()=>{glow(b+24,0,647,'#ffdfa0',.27);halo(focus*1.72,b+23,-55)});
     })
   })
   A(a,()=>label(109,85,'逐词推理','MACROSTORIES'));
   A(a,()=>txt('and   '+pct(both.pAnd),960,264,40,amber,mono,400,'center'));
   A(E(t,32.49,33.12),()=>focusText('模型写下了“和”。接下来，是谁？',960,806,50,ice,'center'));
 }
 function arrival(t){
   const a=O(t,35.0,35.67);
   const q=reveal('changed',both.patch,3);
   picture('run',0,0,W,H,1.147-.052*a,[.5,.25]);
   summerAir(t,.94);
   const b=1-E(t,35.66,36.22);
   A(b,()=>{
     rect(0,255,W,835,grad(0,255,0,H,'#0a233500','#081a2c73','#061326d9'));
     const u=E(t,35.09,35.67);
     shadow('#08182992',23,3);
     inkText([[e.pretty(4),white],[e.text(q.slice(0,1)),amber],[e.text(q.slice(1,3)),white]],960,L(483,854,u),L(158,113,u),book,400,'center',true);
     resetShadow();
   });
   warmFlash(t,35,.53,.65);
 }



 const lit=firstTokens.map((v,i)=>v===16?i:-1).filter(i=>i!==-1&&count(i)===3);
 assert.equal(lit.length,16);
 const gridAll=createCanvas(768,768),g2=gridAll.getContext('2d');
 // Each point is the measured next token for an actual bitmask (left-to-right by integer index).
 for(let i=0;i<4096;i++){
   g2.fillStyle=firstTokens[i]===16?'#f7bd57':'#48c7c3';
   g2.fillRect(i%64*12+1.45,Math.floor(i/64)*12+1.45,9,9);
 }
 function split(t){
   const u=E(t,39.4,40.26),v=O(t,39.56,40.37),z=O(t,42.13,42.9);
   const demarc=L(-200,765,u),tilt=-79,bottom=demarc-tilt;
   const k=map(t,39.4,43.93);

   // Use opposed crops, so Alex appears near the centre of the left half, and
   // both protagonists on the right. The screen boundary traces a taut kite thread.
   const rx0=Math.max(0,demarc-30);picture('run',rx0,0,W-rx0,H,1.02+.027*k,[.42,.28]);
   c.save();c.beginPath();c.moveTo(0,0);c.lineTo(demarc,0);c.lineTo(bottom,H);c.lineTo(0,H);c.closePath();c.clip();
   picture('kite',0,0,879,H,1.075-.05*k,[.991,.33]);
   c.restore();
   rect(0,0,W,H,grad(0,0,0,H,'#061f3b59',[.28,'#061b3300'],[.52,'#06284309'],[.76,'#031629cc'],'#041424f1'));
   summerAir(t,.6);
   const d=E(t,42.03,42.93);
   A(1-d*.75,()=>{
     line(demarc+3,0,bottom+3,H,'#1b344855',9);
     line(demarc,0,bottom,H,'#fff2bcee',4);
     const py=364+111*k,px=demarc-tilt*py/H;
     halo(1.45,px,py);ribbon(px,py,1.28,.133,white)
   })
   A(v,()=>{
     const txt1='原存档',txt2='12 格归零';
     for(let i=0;i<2;i++){
       let cx=i?1373:420;
       rect(cx-135,55,270,62,'#072237c9',32,i?amber:'#d6fffbcc',1.5);
       pointer(cx-91,86,10,i?amber:mint);
       txt(i?txt2:txt1,cx+17,86,30,white,serif,700,'center')
     }
   });

   const y=L(801,748,d);
   A(v,()=>{
     const xx=414,rx=1367;
     c.save();shadow('#021522cc',14,2);
     txt(soloLast,xx,y,40,white,book,400,'center',741,true);
     const e2=end.indexOf(e.pretty(5))+e.pretty(5).length;
     inkText([[end.slice(0,4),white],[end.slice(4,e2),amber],[end.slice(e2),white]],rx,y,50,book,400,'center',true);
     focusText(sub.translate(soloLast).text,xx,y+84,45,white,'center');
     focusText(endT,rx,y+84,45,white,'center');c.restore();
   });
   A(z,()=>{
     glow(960,1020,550,'#061728',.63);
     rect(0,914,W,166,grad(0,914,0,1080,'#09172800','#051425d0'));
     focusText('再少改几格，他还会出现吗？',960,994+12*(1-z),48,amber,'center');
   });
 }

 function combinations(t) {
   const a=O(t,43.9,44.49);
   night(t);codeHeader(t);
   const x=151,y=166,w=704,sz=w/64;
   const n=Math.round(4096*O(t,43.91,45.73));
   const h=Math.floor(n/64);
   marks(x-8,y-8,w+16,w+16,25,'#85b7c5',1.75);
   A(.13,()=>c.drawImage(gridAll,x,y,w,w));
   clip(x,y,w,Math.max(1,h*sz),()=>c.drawImage(gridAll,x,y,w,w));
   if(n<4096){
     clip(x,y+sz*h,(n%64)*sz+.1,sz,()=>c.drawImage(gridAll,x,y,w,w));
     line(x,y+h*sz,x+w,y+h*sz,white,1.7);
   }
   const k=E(t,46.5,47.54);
   A(k,()=>{
     rect(x,y,w,w,'#04121fb8');
     for(const i of lit){
       const u=x+sz*(i%64+.5),v=y+sz*(Math.floor(i/64)+.5);
       rect(u-5,v-5,10,10,amber,1.4);
       glow(u,v,20,amber,.46);
       if(i===tri){dot(u,v,20,'',white,2);dot(u,v,24,'',ahex(white,.5),1);}
     }
   });
   dot(x+21,y+w+48,8,mint);txt('stood',x+44,y+w+48,29,white,book,400,'left',180,true);
   dot(x+201,y+w+48,8,amber);txt('and',x+222,y+w+48,29,white,book,400,'left',180,true);
   txt('每一点代表一种开关组合',x+w,y+w+48,24,pale,sans,400,'right');
   const X=983;
   A(a,()=>{
     focusText('这 12 格一共有',X,211,56,white);
     txt(n.toLocaleString('en-US'),X-4,360,119,amber,avenir,600);
     txt('种组合',X+363,379,44,pale,serif,700);
     line(X,470,1774,470,'#8ab3c262',1.4);
     txt('关掉的格数',X,530,29,pale,sans);txt('下一个词变成 and',1774,530,29,pale,sans,400,'right')
   });
   for(let j=1;j<4;j++){
     const h=O(t,44.55+.49*j,45.08+.49*j),Y=531+j*101,U=firstTokens.filter((_,i)=>count(i)===j);
     const color=j===3?amber:white;
     A(h,()=>{
       if(j===3)rect(X-12,Y-45,821,88,'#ffc45c14',8);
       txt(j+' 格',X+4,Y+13*(1-h),39,color,sans,500);
       txt(U.filter(v=>v===16).length+' / '+U.length,1772,Y+12*(1-h),46,color,avenir,500,'right');
     })
   }
   note(t,t<46.5?'每格可以保留，也可以归零。我们把组合都试了。':'只关三格，就有 16 种组合能让他出现。',a)
 }
 function restore(t){
   night(t);codeHeader(t,'answers');
   const u=E(t,48.37,49.58);
   const a=O(t,47.83,48.45);
   // Add back nine entries, each in its real position. Models at intermediate steps
   // are genuinely re-run, just as in the browser's manual-cell experiment.
   const rest=M.cells.filter(v=>!(tri&(1<<v.i)));
   const removed=rest.slice(0,Math.round(u*9));
   const mask=removed.reduce((h,v)=>h&~(1<<v.i),all);
   const r=mask===tri?three:mask===all?both:M.run(1,mask);
   closeGrid(t,{mask,strength:1,peak:1});
   const x=1013;const list=M.cells.filter(v=>tri&(1<<v.i));
   for(let j=0;j<3;j++){
     const v=list[j],[cx,cy]=cluster(v);
     const power=O(t,49.43+j*.18,49.99+j*.18);
     A(power,()=>{dot(cx,cy,48+4*Math.sin(t*5+j),'',ahex(amber,.52),2.5);glow(cx,cy,88,amber,.2)});
   }
   A(a,()=>{
     focusText(mask===tri?'只留这三格为零':'把另外九格恢复',x,240,64,white);
     txt('归零的权重',x+2,354,30,pale,sans);
     txt(String(count(mask)).padStart(2,'0')+' / 12',1799,350,47,amber,avenir,500,'right');
     line(x,418,1799,418,'#78c3ca6b',1.6);
     for(let j=0;j<3;j++){
       const v=list[j],p=O(t,48.01+j*.17,48.83+j*.17),y=500+j*99;
       A(p,()=>{
         pointer(x+9,y,12,amber);
         txt('D['+pad(v.row)+', '+v.col+']',x+35,y+1,33,pale,mono);
         txt(fmt(v.before,4)+'   →   0',1794,y+1,37,white,mono,400,'right')
       })
     }
     line(x,787,1799,787,'#78c3ca6b',1.6);
     txt('and',x+2,867,65,amber,book,400,'left',250,true);
     txt(pct(r.pAnd),1797,867,51,white,avenir,500,'right');
   });
   log.frames.push([+t.toFixed(4),'restore',mask,r.token,r.pStood,r.pAnd]);
   note(t,mask===tri?'只改这三格，再写一次。':'让模型从同一个 Alex 继续写。',a);
 }
 function result(t){
   const a=O(t,50.98,51.56),n=Math.round(8*map(t,51.02,52.68));
   const r=reveal('trio',three.patch,n);if(n===8)assert.deepEqual(r,three.seq);
   const v=E(t,51.48,52.23),z=E(t,52.84,55.49);
   night(t);
   A(v,()=>{
     picture('run',0,0,W,H,1.085-.075*z,[.47,.25]);
     summerAir(t,.95);
     rect(0,278,W,806,grad(0,278,0,H,'#06243d00',[.45,'#081a2845'],[.8,'#061527c8'],'#051729f6'));
   });
   const hl=O(t,51.88,52.83);
   A(hl,()=>{
     rect(63,55,405,80,'#072a3ad4',42,'#fff9cfbd',1.4);ribbon(112,91,.82,.32);
     txt('只关这 3 格',148,96,33,white,serif,700);
     for(let j=0;j<3;j++)rect(348+j*28,88,16,16,amber,3);
   });
   const y=L(493,829,v),size=L(109,76,v);
   A(a,()=>{
     const w=inkText(sequence(r,white,amber),960,y,size,book,400,'center',true);
     if(n<8)caret(w+10,y,size);
   });
   A(hl,()=>{
     focusText('艾夏和罗宾，依然一起跑向草地。',960,951+(1-hl)*15,49,white,'center');
   });
 }
 function epilogue(t){
   const a=O(t,55.21,56.03),k=E(t,55.21,60);
   picture('kite',0,0,W,H,1.03-.024*k,[.76,.42]);
   rect(0,0,1331,H,grad(0,0,1264,0,'#f5fffdfa',[.45,'#f6fffcdf'],[.72,'#f5fbf6ad'],'#e4fff600'));
   summerAir(t,.73);
   A(a,()=>titleMark(124,282+28*(1-a),1.13));
   const v=O(t,55.71,56.73);
   A(v,()=>{
     const y=685+(1-v)*29;
     focusText('这款 Galgame 的选项是权重。',135,y,54,'#173849');
     line(140,y+72,822,y+72,'#0b566d65',1.5);pointer(823,y+72,7,'#ae672f');
     txt('点「权重矩阵」，看模型实时续写',138,y+145,34,'#155b65',sans,500);
     ribbon(693,y+141,.78,.32,'#368180');
   });
   warmFlash(t,55.22,.74,.89);
 }
 const prevCanvas=createCanvas(1920,1080),prevContext=prevCanvas.getContext('2d');
 function draw(t) {
   T=t;g.now=1000*t;
   c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='medium';
   const dissolve=(from,to,a,b)=>{
      const v=E(t,a,b);
      if(v<1)from(t);
      if(v>0&&v<1) {
        prevContext.drawImage(scene.canv,0,0);
        to(t);
        A(1-v,()=>c.drawImage(prevCanvas,0,0));
      }else if(v===1)to(t);
   };
   if(t<3.3){dissolve(hero,together,2.65,3.29);sweep(t,2.6,3.27);warmFlash(t,2.98,.49,.51)}
   else if(t<6.95){dissolve(together,x=>diary(x,0),6.05,6.76);archive(t)}
   else if(t<10.76)dissolve(x=>diary(x,0),x=>diary(x,1),9.76,10.42);
   else if(t<14.31){dissolve(x=>diary(x,1),atlas,13.46,14.21);sweep(t,13.44,14.28,mint)}
   else if(t<19.71)dissolve(atlas,singles,18.94,19.52);
   else if(t<25.52)dissolve(singles,toggles,24.78,25.35);
   else if(t<32.93)dissolve(toggles,name,32.03,32.84);
   else if(t<35)name(t);
   else if(t<36.45)dissolve(arrival,x=>diary(x,2),35.8,36.35);
   else if(t<40.27)dissolve(x=>diary(x,2),split,39.28,39.76);
   else if(t<44.57){dissolve(split,combinations,43.68,44.41);sweep(t,43.65,44.37,mint)}
   else if(t<48.63)dissolve(combinations,restore,47.64,48.47);
   else if(t<51.65)dissolve(restore,result,50.86,51.45);
   else if(t<55.89)dissolve(result,epilogue,55.11,55.82);
   else epilogue(t);
   A(E(t,59.49,60),()=>rect(0,0,W,H,'#041827'));
   c.restore();
 }
 return {draw,log,base,both,three};
}
module.exports=film;
