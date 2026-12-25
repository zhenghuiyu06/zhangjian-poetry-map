// 首页和各页共用部分：地图选站、盖章、短片、旧链接、手机底部导航
const {chromium}=require(process.env.PLAYWRIGHT || 'playwright');
const assert=require('node:assert/strict');
const {mkdirSync}=require('node:fs');
const base=process.env.QA_URL || 'http://127.0.0.1:8879';
const out=process.env.QA_OUT || '/tmp/jianghai-qa';
mkdirSync(out,{recursive:true});
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--enable-unsafe-swiftshader']});
  try {
    for(const [width,height] of [[1440,900],[390,844]]){
      const mobile=width<700, ctx=await browser.newContext({viewport:{width,height},isMobile:mobile,hasTouch:mobile});
      const page=await ctx.newPage(), errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      page.on('response',r=>{if(r.url().startsWith(base)&&r.status()>=400)errors.push(r.status()+' '+r.url());});
      await page.goto(base+'/?qa=release');
      await page.waitForURL('**/v3/?qa=release');
      const intro=page.locator('#introVeil');
      await intro.waitFor();
      assert.equal((await intro.locator('.intro-title>span').allTextContents()).join(''),'张謇诗路');
      await intro.click();
      await intro.waitFor({state:'hidden'});
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width,'没有横向滚动');
      assert.equal(await page.locator('.gate-nav a').count(),4);
      // 七境
      assert.equal(await page.locator('.rg').count(),7);
      assert.equal(await page.locator('.spot').count(),56);
      for(const [id,name] of [['rugao','如皋'],['qidong','启东'],['nantong','崇川']]){
        await page.locator(`.rg[data-station="${id}"]`).dispatchEvent('click');
        assert.equal(await page.locator('#stationName').textContent(),name);
      }
      assert.match(await page.locator('#storyPlaces a').first().getAttribute('href'),/^exhibit\.html#p=catalog-\d+$/);
      await page.screenshot({path:`${out}/${width}-home.png`});
      // 盖章、收回，页眉或底部导航跟着变
      await page.locator('.passport-stamp').first().click();
      await page.waitForFunction(()=>document.querySelector('#visitCount').textContent==='1');
      await page.waitForFunction(()=>[...document.querySelectorAll('[data-stamps]')].every(n=>n.textContent==='1'));
      await page.locator('.passport-stamp').first().click();
      await page.waitForFunction(()=>document.querySelector('#visitCount').textContent==='0');
      // 短片
      assert.equal(await page.locator('.work').count(),6);
      await page.locator('.work-play').nth(4).click();
      assert.match(await page.locator('.film-box video').getAttribute('src'),/pensong\.mp4$/);
      await page.locator('.film-box button').click();
      if(mobile) assert.equal(await page.locator('.zs-tabs a').count(),5);
      // 旧链接
      for(const [from,to] of [['/v3/index.html#p=catalog-23','/v3/exhibit.html#p=catalog-23'],['/v3/index.html#read-poem-3','/v3/shilu.html#read-poem-3'],['/v3/shilu.html#route','/v3/index.html#route'],['/research.html#poem-3','/v3/research.html#poem-3']]){
        await page.goto('about:blank');
        await page.goto(base+from);
        await page.waitForURL(base+to);
      }
      for(const id of ['seven-gates','two-views','explore','route','desk','journey','passport','method','project','film']){
        await page.goto(base+'/v3/index.html');
        assert.equal(await page.locator('#'+id).count(),1,id+' 锚点还在');
      }
      assert.deepEqual(errors,[]);
      await ctx.close();
      console.log(width+' 通过');
    }
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exit(1);});
