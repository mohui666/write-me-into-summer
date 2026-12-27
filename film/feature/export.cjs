const {setup}=require('../local.cjs'),film=require('./director.cjs'),assert=require('node:assert/strict'),fs=require('fs'),{once}=require('node:events'),{spawn}=require('node:child_process'),path=require('path');
const [mode,...args]=process.argv.slice(2),dir=__dirname;
(async()=>{
 const scene=await setup(),{canv}=scene,cut=film(scene);
 const points=args.length?args.map(Number):[.18,2.56,5,8.95,11.95,13.35,16.29,18.6,21.93,24.69,26.27,29.32,31.8,34.39,35.53,38.54,41.27,43.33,47.5,50.64,54.3,58.27];
 if(mode==='frames'){
   fs.mkdirSync(path.join(dir,'stills'),{recursive:true});
   for(const t of points){
     cut.draw(t);
     fs.writeFileSync(dir+'/stills/'+t.toFixed(2)+'.jpg',canv.toBuffer('image/jpeg',95));
   }
   console.log('Frames',points.length);return;
 }
 assert(['video','proof'].includes(mode));
 const log=cut.log;
 const out=mode==='video'?path.join(dir,'master.mp4'):path.join(dir,'proof.mp4');
 const fps=30,total=1800,start=Date.now();
 const proc=spawn('ffmpeg',['-nostdin','-hide_banner','-v','error','-y','-f','rawvideo','-pixel_format','rgba','-video_size','1920x1080','-framerate',String(fps),'-i','pipe:0','-an',
 '-vf',(mode==='proof'?'scale=960:540:':'scale=')+'out_color_matrix=bt709:in_range=full:out_range=tv,format=yuv420p',
 '-c:v','libx264','-threads','4','-crf',mode==='video'?'15.7':'18','-preset',mode==='video'?'fast':'ultrafast','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart',out],{stdio:['pipe','ignore','inherit']});
 for(let i=0;i<total;i++){
    cut.draw(i/fps);
    if(!proc.stdin.write(canv.data()))await once(proc.stdin,'drain');
    if(i%150===0)console.log('frame',i,'elapsed',Math.round((Date.now()-start)*.001)+'s');
 }
 proc.stdin.end();const [code]=await once(proc,'close');assert.equal(code,0);
 const {generated}=log;
 for(let [k,r] of [['saved',cut.base],['changed',cut.both],['trio',cut.three]]){
   const ids=generated.filter(z=>z[1]===k).map(z=>z[2]);
   assert.deepEqual(ids,r.seq);
 }
 fs.writeFileSync(dir+'/../check/frame-weights.json',JSON.stringify(log,null,1)+'\n');
 console.log('Rendered',total,'frames with verified tokens.');
})().catch(e=>{console.error(e);process.exit(1)});
