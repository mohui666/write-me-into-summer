const fs=require('fs'),path=require('path');
const m=require('./model.js')(require('../lab/engine.js'),require('../tmp/lab.json'),require('./routes.json'));
const {createSummerGame,createLiveDecoder}=require('./live.js');
const sub=createSub();
function createSub(){return require('./sub/translate.js')(require('./sub/weights.json'))}
async function setup(mem={},hooks={},target='web') {
  const {createCanvas,loadImage}=require('@napi-rs/canvas');
  const art={};
  const dir=path.join(__dirname,target);
  for(const f of fs.readdirSync(dir).filter(n=>/\.(webp|png)$/.test(n)))art[f.split('.')[0]]=await loadImage(path.join(dir,f));
  const canv=createCanvas(1920,1080),ctx=canv.getContext('2d');
  const game=createSummerGame(m,sub,createLiveDecoder,mem,{verify:(key,seq,lines)=>require('./integrity.js')(seq,lines)===require('./check/codes.json')[key],...hooks});
  const stage=require('./paint.js')(ctx,game,art);
  return {canv,ctx,art,game,stage,g:game.g,m,sub};
}
module.exports={setup,m,sub};
