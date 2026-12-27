// Node 22+ and curl. Uses the same pinned revision and hash checks as the web game.
const path=require('node:path');
const fs=require('node:fs');
const {execFileSync}=require('node:child_process');
const source=require('../lab/checkpoint.js');
const root=path.join(__dirname,'..');
async function main(){
  for(const folder of ['model','tmp']) fs.mkdirSync(path.join(root,folder),{recursive:true});
  const pair=[];
  for(const spec of source.files){
    const out=path.join(root,'model',spec.name);
    if(!fs.existsSync(out)){
      if(process.argv.includes('--local'))throw Error('Missing '+out);
      console.log('Fetching',source.root+spec.name);
      const bytes=execFileSync('curl',['--disable','--proto','=https','--proto-redir','=https','-fLsS',
        '--max-time','45','--retry','2',source.root+spec.name],{maxBuffer:200000});
      await source.check(bytes,spec);
      fs.writeFileSync(out,bytes,{flag:'wx'});
    }
    pair.push(fs.readFileSync(out));
  }
  const data=await source.decode(pair);
  fs.writeFileSync(path.join(root,'tmp/lab.json'),JSON.stringify(data));
  console.log('SHA-256 OK,',data.vocabulary.length,'tokens,',data.meta.N[2],'parameters.');
}
main().catch(e=>{
  console.error(e.message);
  console.error('Place the original model.safetensors and tokenizer.json in model/ and try again.');
  process.exitCode=1;
});
