// Isolated UI checks. Start BestCheckout on 18875 and the SaaS review branch on 18876.
const {chromium}=require(process.env.PLAYWRIGHT_CORE || 'playwright-core');
const assert=require('node:assert/strict');
const entry='http://127.0.0.1:18875/app/#/online-store/edit/aura/';
const hit=l=>l.first().evaluate(e=>e.click());
async function check(p,expected) {
  await p.locator('#os-frame').waitFor();
  await hit(p.locator('[data-sel-sec]').filter({hasText:/Product|商品/}));
  assert.equal(await p.locator('#os-form [data-fkey=product_chrome]').count(),Number(expected));
  assert.equal((await p.locator('#os-form .os-sub').allTextContents()).some(s=>/^(Layout|布局)$/.test(s)),expected);
  assert.equal(await p.locator('[data-fkey=card_background]').count(),1);
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try {
  const ctx=await browser.newContext({viewport:{width:1440,height:1200}});
  ctx.setDefaultTimeout(15000);
  // Functional check only: external CSS, fonts and sample assets are not under test.
  await ctx.route('https://**/*',r=>r.abort());
  const list=await ctx.newPage();
  for(const key of ['templates','templates/defaults']){
    const template=key==='templates';
    await list.goto('http://127.0.0.1:18876/index.html#/'+key,{waitUntil:'domcontentloaded'});
    const item=list.locator('tr').filter({hasText:template?'Default Offer':'加售页'}).first();
    const [tab]=await Promise.all([list.waitForEvent('popup'), item.locator('[data-a=edit]').click()]);
    const frame=tab.frameLocator('iframe');
    await check(frame,template);
    if(template) {
      await frame.locator('[data-sel-sec=up-live-product]').waitFor();
      await frame.locator('[data-fkey=product_chrome] select').selectOption('card1',{force:true});
      await frame.locator('.cko-card1-head').waitFor();
    }
    console.log('PASS',key);await tab.close();
  }
  for(const type of ['upsell','downsell'])for(const [i,tpl] of ['small','tsl-two','tall'].entries()){
    const p=await ctx.newPage();
    await p.addInitScript(()=>localStorage.setItem('bsio_lang','en'));
    for(const [mode,q] of Object.entries({page:'from=bestcheckout',flow:'from=bestcheckout&return=%23%2Fflows',template:'editObject=template'})){
      const dev=mode==='page'?'desktop':'mobile';
      await p.goto(`${entry}${type}?${q}&tpl=lasso-${tpl}&device=${dev}`,{waitUntil:'domcontentloaded'});
      await p.reload({waitUntil:'domcontentloaded'});
      await check(p,mode==='template');
      assert.equal(await p.locator('[data-fkey=panel_max_width]').count(),Number(i>0));
      await hit(p.locator('[data-sel-blk]').filter({hasText:/^Decline$/}));
      assert.equal(await p.locator('[data-fkey=in_panel]').count(),Number(i===2));
      if(type==='downsell'&&mode!=='flow')await p.locator('.os-right').screenshot({path:`/tmp/bc-after-${tpl}-${dev}.png`});
    }
    console.log('PASS',type,tpl);await p.close();
  }
  // Persistence test on a throwaway named draft, never against a merchant session.
  const p=await ctx.newPage();
  await p.goto(entry+'upsell?editObject=template&tpl=live-default-offer',{waitUntil:'domcontentloaded'});
  await p.locator('#os-frame').waitFor();
  await p.evaluate(()=>localStorage.setItem('bsio_bc_templates',JSON.stringify({upsell:[{id:'m5-test',name:'M5',sourceTpl:'live-default-offer'}]})));
  await p.goto(entry+'upsell?editObject=template&saved=m5-test');
  await p.reload({waitUntil:'domcontentloaded'});await check(p,true);
  await p.locator('[data-fkey=product_chrome] select').selectOption('card1',{force:true});
  await p.locator('#t-save').click();
  await p.waitForFunction(()=>localStorage.bsio_bc_templates.includes('card1'));
  await p.reload({waitUntil:'domcontentloaded'});await check(p,true);
  await p.locator('.cko-card1-head').waitFor();
  await p.goto(entry+'upsell?from=bestcheckout&saved=m5-test');
  await p.reload({waitUntil:'domcontentloaded'});await check(p,false);
  await p.locator('.cko-card1-head').waitFor();
  console.log('PASS saved structure retained');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
