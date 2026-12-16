// Run: PW_TEST_SCREENSHOT_NO_FONTS_READY=1 node docs/test-evidence/m2-product-1214.cjs baseline  (or after)
const {chromium} = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');
const fs = require('node:fs');
const dir = '/tmp/bc-m2-results/' + (process.argv[2] || 'run');
fs.mkdirSync(dir,{recursive:true});
const results = [];
const url = 'http://127.0.0.1:18875/app/#/online-store/edit/aura/upsell?from=bestcheckout&editObject=template&tpl=live-default-offer';
const long = 'Confirm my exclusive offer ' + 'LimitedEdition'.repeat(8) + ' · {total_amount}';
function inspect(root) {
  const frame = root.closest('#os-frame');
  const box = el => {
    const s = getComputedStyle(el), r = el.getBoundingClientRect();
    return [el.className, r.x, r.width, el.scrollWidth, s.display, s.gridTemplateColumns, s.flex, s.minWidth, s.overflow];
  };
  const overflow = [];
  for (const el of [root,...root.querySelectorAll('*')]) {
    if (!el.clientWidth || el.scrollWidth <= el.clientWidth+1 || el.closest('svg')) continue;
    const chain = [];
    for(let a=el;a && a!==frame;a=a.parentElement) chain.unshift(box(a));
    overflow.push(chain);
  }
  return {frame:frame.clientWidth,chrome:root.className,panel:root.querySelector('.cko-panel')?.getBoundingClientRect().width,
    card:box(root.querySelector('.cko-card')), direction:getComputedStyle(root.querySelector('.cko-card')).flexDirection, text:root.innerText, overflow,
    blocks:[...root.querySelectorAll('[data-block-id]')].map(x=>x.dataset.blockId),
    subscribed:root.querySelector('[data-offer-purchase=subscribe]')?.getAttribute('aria-pressed')};
}
async function run(browser,layout,mode) {
  const p=await browser.newPage({viewport:{width:2080,height:4500}});
  p.setDefaultTimeout(3500);
  const $=s=>p.locator(s);
  const product=$('[data-sel-sec="up-live-product"] .os-tr-name');
  const block=k=>$(`[data-sel-blk$=":up-live-blk-${k}"]`);
  const root=$('#os-frame .cko-offers').first();
  try {
    // Unrelated dashboard charts can hold DOMContentLoaded open when the CDN stalls.
    await p.route('https://cdn.jsdelivr.net/npm/echarts*/**',r=>r.abort());
    await p.goto(url,{waitUntil:'commit',timeout:15000});
    await product.click({timeout:60000});
    const field=$('[data-fkey=product_chrome]');
    if(await field.locator('select').isVisible()) await field.locator('select').selectOption(layout);
    else await field.locator(`[data-v=${layout}]`).click();
    if(mode===390) await $('[title="移动预览"]').click();
    if(mode===280) {
      const input=$('[data-fkey=panel_max_width] input[type=number]');
      await input.fill('280'); await input.press('Tab');
    }
    async function record(test,reason) {
      await root.waitFor();
      await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true)))));
      const row={layout,mode,test,...await root.evaluate(inspect)};
      if(layout==='regular'?row.panel!=null:!row.chrome.includes(`chrome-${layout}`)) reason='Unexpected layout';
      if(test==='minimal' && row.blocks.some(id=>/-(media|rating|variant|price_breakdown)$/.test(id))) reason='Hidden block still present';
      if(row.frame!==(mode===390?390:1440) || (mode===280 && row.panel!==280)) reason='Unexpected width';
      if(layout==='card1' && mode===280 && (row.card[4]!=='flex' || row.direction!=='column')) reason='Expected stacked narrow panel';
      if(test==='subscribe' && row.subscribed!=='true') reason='Subscription not selected';
      if(test==='long' && !row.text.includes('LimitedEdition')) reason='Long CTA not rendered';
      if(reason) row.unverified=reason;
      row.fonts=await p.evaluate(()=>document.fonts.status);
      await root.screenshot({path:`${dir}/${layout}-${mode}-${test}.png`,timeout:15000});
      results.push(row);
      fs.writeFileSync(`${dir}/results.json`,JSON.stringify(results,null,2));
      console.log(layout,mode,test,row.frame,row.panel,reason||'',row.overflow.map(c=>c.at(-1)[0]).join(','));
    }
    await record('normal');
    // Keep the actual two-axis fixture as evidence, not a pass for long labels.
    await record('variants','Default Color/Size options are short; no long variant labels verified');
    const toggle=async()=>{for(const k of ['media','rating','variant','price_breakdown']){
      await block(k).hover(); await block(k).locator('[data-vis]').click();
    }};
    await toggle(); await record('minimal'); await toggle();
    await block('accept').locator('.os-tr-name').click();
    const input=$('input[data-fkey=accept_text]');
    const original=await input.inputValue();
    await input.fill(long); await input.press('Tab'); await record('long');
    await input.fill(original); await input.press('Tab');
    await $('.os-inspector-toggle.active').click();
    const choice=v=>root.locator(`[data-offer-purchase=${v}]`);
    if(await choice('subscribe').isVisible()) await choice('subscribe').click();
    await record('subscribe');
    if(await choice('one_time').isVisible()) await choice('one_time').click();
    const add=$('[data-add-blk="up-live-product"]');
    await add.click();
    const kinds=await $('#os-blklist [data-bk]').evaluateAll(els=>els.map(e=>e.dataset.bk));
    const count=await $('.os-row.blk').count();
    for(const [i,k] of kinds.entries()){
      if(i) await add.click();
      await $(`#os-blklist [data-bk="${k}"]`).click();
    }
    await record('full',await $('.os-row.blk').count()===count+kinds.length?null:'Not all blocks added');
  } catch(e) {
    console.error(layout,mode,e.message,await p.evaluate(()=>[...document.querySelectorAll('[data-fkey]')].map(x=>x.tagName+':'+x.dataset.fkey)));
    process.exitCode=1;
  } finally {await p.close();}
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try {
    for(const layout of ['card1','regular','card2']){
      for(const mode of layout==='regular'?[1440,390]:[280,1440,390]) await run(browser,layout,mode);
    }
    if(results.length!==48 || results.some(row=>row.overflow.length || (row.unverified && row.test!=='variants'))) process.exitCode=1;
  } finally {await browser.close();}
})();
