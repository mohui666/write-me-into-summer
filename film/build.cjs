// Public builds do not contain the upstream checkpoint. The private offline build is gitignored.
const fs=require('node:fs'),path=require('node:path'),dir=__dirname;
const read=name=>fs.readFileSync(path.join(dir,name),'utf8');
const json=name=>JSON.parse(read(name));
const sources=['lab/checkpoint.js','lab/engine.js','film/download.js','film/sub/translate.js',
               'film/model.js','film/integrity.js','film/live.js','film/paint.js','film/client.js'];
const inline=x=>JSON.stringify(x).replace(/</g,'\\u003c');
const phrases=json('check/phrases.json').concat(read('zh.txt').trim().split('\n'),json('sub/matrix-training.json').flat());
function build(mode){
  const site=mode==='site',offline=mode==='offline';
  const assets=(folder,ext)=>Object.fromEntries(fs.readdirSync(path.join(dir,folder)).sort()
    .filter(n=>n.endsWith('.'+ext)).map(n=>[n.split('.')[0],site?'film/'+folder+'/'+n:
      fs.readFileSync(path.join(dir,folder,n)).toString('base64')]));
  const data={site,data:offline?json('../tmp/lab.json'):null,images:assets('web','webp'),audio:assets('tracks','mp3')};
  if(Object.keys(data.images).length!==16||!data.audio.score)throw Error('Missing assets');
  if(!site) Object.assign(data,{score:json('routes.json'),verified:json('check/codes.json'),subtitle:json('sub/weights.json')});
  const code='const SUMMER='+inline(data)+';\n';
  const parts=site?sources.map(s=>'<script src="'+s+'"></script>').join('\n'):'';
  const script=code+(site?'':sources.map(s=>read('../'+s)).join('\n;\n'));
  let out=read('template.html').replace('<script>\n/* BUNDLE */\n</script>',()=>'<script>\n'+script+'\n</script>\n'+parts);
  if(!out.includes('const SUMMER='))throw Error('Missing bundle');
  if(offline)out=out.replace(/connect-src [^;]+;/,"connect-src 'none';")
    .replace(/<small id="hint">.*?<\/small>/,'<small id="hint">模型与画册已内置</small>');
  for(const phrase of phrases)if(out.includes(phrase))throw Error('Found a complete generated line: '+phrase);
  const target=path.join(dir,'..',site?'index.html':offline?'output/local-offline.html':'dist/Write-Me-into-Summer.html');
  fs.mkdirSync(path.dirname(target),{recursive:true});
  fs.writeFileSync(target,out);
  console.log(mode,path.basename(target),Buffer.byteLength(out),'bytes');
}
if(process.argv.includes('--offline'))build('offline');
else {build('site');build('download');}
