// Optional integration test in a fresh browser profile. Uses no accounts or stored browser data.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path'),fs=require('node:fs');
const root=path.join(__dirname,'..'),ref=require('../film/check/matrix.json');
const game=pathToFileURL(path.join(root,'dist/Write-Me-into-Summer.html')).href;
const url=process.argv.slice(2).find(x=>!x.startsWith('--'))||game;
const manual=process.argv.includes('--import');
const phone=process.argv.includes('--phone');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,headless:true,args:['--mute-audio']});
  const page=await browser.newPage({
    viewport:phone?{width:428,height:926}:{width:1440,height:810},
    hasTouch:phone,deviceScaleFactor:phone?2:1
  });
  const errors=[],requests=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(r.url().startsWith('http'))requests.push(new URL(r.url()).hostname);});
  page.on('requestfailed',r=>console.log('Could not load',new URL(r.url()).hostname,r.failure()?.errorText));
  page.on('console',m=>{if(m.type()==='error')console.log(m.text().split('?')[0].slice(0,200))});
  try {
    if(manual)await page.route('https://huggingface.co/**',r=>r.abort());
    await page.goto(url,{waitUntil:'load',timeout:50000});
    if(manual) {
      await page.locator('#manual').waitFor({state:'visible',timeout:8000});
      const upload=async f=>page.locator('#pair').setInputFiles(f);
      const model=path.join(root,'model/model.safetensors');
      const corrupt=Buffer.from(fs.readFileSync(model));corrupt[456]^=1;
      await upload({name:'bad.safetensors',mimeType:'application/octet-stream',buffer:corrupt});
      await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('校验失败'));
      await upload(path.join(root,'model/tokenizer.json'));
      await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('继续导入'));
      await upload(model);
    }
    const ready=async()=>page.waitForFunction(()=>typeof window.summerReplay==='function'&&!document.getElementById('loading'),null,{timeout:35000});
    await ready();
    const get=()=>page.evaluate(()=>window.summerReplay());
    async function hit(id){
      const b=(await get()).buttons.find(b=>b.id===id);assert.ok(b,id);
      const s=await page.locator('#stage').boundingBox();
      const u=(b.x+b.w/2)/1920,v=(b.y+b.h/2)/1080;
      if(phone)await page.touchscreen.tap(s.x+s.width*(1-v),s.y+s.height*u);
      else await page.mouse.click(s.x+s.width*u,s.y+s.height*v);
    }
    assert.equal((await get()).mode,'title');
    await hit('matrix');
    for(const [id,k] of [['','base'],['grid/all','joint'],['grid/three','three']]){
      if(id)await hit(id);
      const a=(await get()).matrix,b=ref[k];
      assert.equal(a.english,b.firstEnglish);assert.equal(a.chinese,b.firstChinese);
      assert.ok(Math.abs(a.pAnd-b.pAnd)<1e-10);
      console.log(a.changed,a.english,a.chinese,a.pAnd);
    }
    await page.waitForFunction(()=>window.summerReplay().audioReady,null,{timeout:20000});
    if(process.env.SCREENSHOT){
      await page.waitForTimeout(850);
      await page.screenshot({path:process.env.SCREENSHOT});
    }
    await hit('grid/read');
    await page.waitForFunction(()=>window.summerReplay().matrix.story.ready);
    assert.equal((await get()).matrix.story.en,ref.three.firstEnglish);
    assert.deepEqual(errors,[]);
    console.log('Initial request hosts:',[...new Set(requests)].join(', '));
    requests.length=0;
    if(url.startsWith('file:'))await page.context().setOffline(true);
    await page.reload({waitUntil:'load',timeout:45000});
    await ready();
    assert(!requests.some(s=>s==='huggingface.co'||s.endsWith('.hf.co')));
    await hit('matrix');await hit('grid/three');
    assert.equal((await get()).matrix.token,16);
    assert.deepEqual(errors,[]);
    console.log('PASS',browser.version(),phone?'touch emulation':'desktop',manual?'file import with bad hash rejection':'first launch',url.startsWith('file:')?'offline replay':'cached model replay');
  } catch(e) {
    console.error(errors,await page.locator('#loading').allTextContents());throw e;
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
