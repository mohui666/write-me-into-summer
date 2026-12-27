// A cover take of the feature's title scene, keeping type inside the central 4:3 guide.
const {setup}=require('../local.cjs'),fs=require('node:fs'),path=require('node:path');
const {createCanvas}=require('@napi-rs/canvas');
(async()=>{
 const {ctx:c,canv,m,stage:s}=await setup();
 const {txt,rect,line,grad,shadow,resetShadow,letter,picture,star}=s;
 const {serif,sans,book,avenir,mono}=s.fonts;
 const M=m.matrix(),a=M.run(0),b=M.run(1,M.trio);
 const white='#fffdf4', gold='#ffdc82',mint='#71edda',salmon='#ff9180';
 const curves=(pts,color,size)=>{
   c.beginPath();c.moveTo(pts[0],pts[1]);c.bezierCurveTo(...pts.slice(2));
   c.strokeStyle=color;c.lineWidth=size;c.stroke();
 };
 const label=(x,y)=>{
   c.save();c.translate(x,y);c.rotate(.3);
   function triangle(y,x,color){c.fillStyle=color;c.beginPath();c.moveTo(0,y);c.lineTo(x,0);c.lineTo(0,0);c.fill()}
   triangle(-24,-22,salmon);triangle(-24,22,white);
   triangle(33,-22,gold);triangle(33,22,mint);
   curves([0,32,3,47,-18,43,-17,62],salmon,3);c.restore();
   txt('把我写进夏天',x+55,y+3,39,white,sans,600);
   line(x+320,y-12,x+320,y+14,'#92bac6',2);
   letter('AI GALGAME',x+351,y+5,31,'#e0f3f5',avenir,3,'left',700);
 };
 c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
 picture('kite',0,0,1920,1080,1.13,[1,.09]);
 rect(0,0,1480,1080,grad(0,0,1450,0,'#061828d8',[.28,'#092337eb'],[.53,'#062033dc'],[.77,'#08213583'],'#1d4c5400'));
 const start=310;
 label(start+42,87);
 const shade=(a,b,f)=>'rgb('+a.map((n,i)=>Math.round(n+(b[i]-n)*f)).join(',')+')';
 const S=37,x=start+10,y=171,lookup=new Set(M.cells.filter(r=>M.trio>>r.i&1).map(q=>q.id));
 for(let i=0;i<10;i++)for(let j=0;j<10;j++){
   const id=M.origin+(2+i)*48+27+j,v=M.weights[id];
   const color=shade([12,37,56],v<0?[255,129,105]:[54,222,202],.10+.85*Math.pow(Math.min(1,Math.abs(v)/.245),.8));
   rect(x+j*S,y+i*S,S-2.5,S-2.5,color,4);
 }
 for(const id of lookup){
   const xx=x+((id-M.origin)%48-27+.47)*S, yy=y+(Math.floor((id-M.origin)/48)-2+.47)*S;
   shadow('#1d181ae4',9,3);rect(xx-23,yy-23,46,46,gold,6,'#fff1ba',2);resetShadow();
   txt('0',xx,yy+1,31,'#122b39',mono,800,'center');
 }
 const x0=750;
 txt('P(and)',x0,221,51,'#f0fafc',book,600,'left',260,true);
 txt((100*a.pAnd).toFixed(1)+'%',x0,301,59,'#e3f2fa',avenir,600);
 rect(x0,347,260,11,'#d7edff40',5);rect(x0,347,260*a.pAnd,11,'#e3f2fa',5);
 txt((100*b.pAnd).toFixed(1)+'%',x0,427,74,gold,avenir,700);
 rect(x0,485,260,12,'#d7edff40',6);rect(x0,485,260*b.pAnd,12,gold,6);
 shadow('#031728cc',15,6);
 txt('改',start,687,130,white,serif,800);
 txt('3',start+151,670,218,gold,book,700);
 txt('个权重',start+288,687,130,white,serif,800);
 txt('多了一个人',start,863,135,white,serif,800);
 resetShadow();
 curves([start+8,979,start+139,935,start+381,993,start+600,950],gold,4);star(start+618,946,18,gold);
 const out=path.join(__dirname,'../../output/poster');
 fs.mkdirSync(out,{recursive:true});
 fs.writeFileSync(out+'/summer.jpg',canv.toBuffer('image/jpeg',96));
 const prev=createCanvas(324,243);prev.getContext('2d').drawImage(canv,240,0,1440,1080,0,0,324,243);
 fs.writeFileSync(out+'/mobile.png',prev.toBuffer('image/png'));
})();
