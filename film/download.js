// Network access is limited to the two pinned data files. Importing files also works offline.
async function loadCheckpoint() {
  const byId = id => document.getElementById(id);
  const {revision,root,files,check,decode,encode,unbase64} = MacroFiles;
  const key = 'summer-macro-v1-'+revision, status = byId('status'), panel = byId('manual');
  const input=byId('pair');
  try {
    const stored=localStorage.getItem(key);
    if(stored) return await decode(JSON.parse(stored).map(unbase64));
  } catch { /* Missing or invalid cache. Only replace it with verified bytes. */ }
  for(const spec of files) {
    const a=document.createElement('a');
    a.href=root+spec.name+'?download=true';
    a.rel='noopener noreferrer';
    a.target='_blank';
    a.textContent=spec.name;
    byId('links').append(a);
  }
  const local=[null,null];
  return new Promise(resolve=>{
    let active, finished=false;
    async function finish(pair,controller) {
      const data=await decode(pair);
      if(finished || controller!==active) return;
      finished=true;
      try { localStorage.setItem(key,JSON.stringify(pair.map(encode))); } catch {}
      panel.hidden=true;
      status.textContent='模型校验完成，正在打开画册…';
      resolve(data);
    }
    async function download() {
      active?.abort();
      const job=active=new AbortController();
      const show=setTimeout(()=>{if(!finished && active===job) panel.hidden=false;},3800);
      const timeout=setTimeout(()=>job.abort(),15000);
      panel.hidden=true;
      status.textContent='正在从 Hugging Face 读取模型与词表…';
      try {
        const pair=await Promise.all(files.map(async spec=>{
          const res=await fetch(root+spec.name,{signal:job.signal,credentials:'omit',referrerPolicy:'no-referrer'});
          if(!res.ok)throw Error('HTTP '+res.status);
          return new Uint8Array(await res.arrayBuffer());
        }));
        await finish(pair,job);
      } catch(e) {
        if(finished || active!==job)return;
        job.abort();
        status.textContent=e.message.includes('请')?e.message:'未能读取模型，可以重试或导入本地文件。';
        panel.hidden=false;
      } finally {clearTimeout(show);clearTimeout(timeout);}
    }
    byId('retry').onclick=download;
    byId('select').onclick=()=>input.click();
    input.onchange=async()=>{
      const chosen=Array.from(input.files);
      if(chosen.length===0)return;
      input.value='';
      active?.abort();
      const job=active=new AbortController();
      try {
        for(const f of chosen) {
          const i=files.findIndex(spec=>f.size===spec.size);
          if(i<0)throw Error('文件大小不符，请导入下方两个原始文件。');
          local[i]=await check(new Uint8Array(await f.arrayBuffer()),files[i]);
        }
        const missing=local.indexOf(null);
        if(missing<0)await finish(local,job);
        else status.textContent='已校验 1 个文件，请继续导入 '+files[missing].name;
      } catch(e){status.textContent=e.message;}
    };
    download();
  });
}
