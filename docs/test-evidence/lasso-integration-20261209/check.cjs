const {chromium}=require(process.env.PLAYWRIGHT_CORE||'playwright-core');
const assert=require('node:assert/strict'),fs=require('node:fs'),cp=require('node:child_process'),util=require('node:util');
const base=process.env.BC_BASE||'http://127.0.0.1:18983/Bestcheckout/app/',out=process.env.BC_RESULTS||'/tmp/bc-lasso-results-20261209',mode=process.argv[2];
fs.mkdirSync(out,{recursive:true});
const curl=util.promisify(cp.execFile),cache=new Map();
const templates=['small','tall','vsl-one','tsl-one','tsl-two','bold-warning','classic'];
const tokens='{title}|{amount}|{compare_price}|{total_amount}|{discount}|{savings}';
const route=(kind,suffix)=>base+'#/online-store/edit/aura/'+kind+'?from=bestcheckout&'+suffix;
(async()=>{
const b=await chromium.launch({channel:'chrome'});const c=await b.newContext({viewport:{width:1440,height:960}});
await c.route('https://**/*',async r=>{
 const u=r.request().url();
 if(!cache.has(u))cache.set(u,curl('curl',['-fsSL','--max-time','15',u],{encoding:'buffer',maxBuffer:15000000}).then(x=>x.stdout).catch(()=>null));
 const buf=await cache.get(u);
 const type=r.request().resourceType(),ct=({stylesheet:'text/css',script:'application/javascript',font:'font/woff2',media:'video/mp4',image:u.includes('.svg')?'image/svg+xml':'image/jpeg'})[type];
 if(buf) await r.fulfill({body:buf,contentType:ct});else await r.abort();
});
const p=await c.newPage(),errors=[],missing=[],rows=[];p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)missing.push(r.url())});p.setDefaultTimeout(7000);
try{
await p.goto(base+'#/pages',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.BC_OFFER_LIBRARY);await p.evaluate(()=>localStorage.bsio_lang='en');
if(mode==='smoke'){
for(const t of templates)for(const k of ['upsell','downsell'])for(const w of [1440,390]){
 const start=errors.length,ms=missing.length;
 await p.setViewportSize({width:w,height:960});await p.goto(route(k,'tpl=lasso-'+t+'&buyerPreview=1&device='+(w===390?'mobile':'desktop')));await p.reload({waitUntil:'domcontentloaded'});
 await p.locator('#os-frame .ckoffer-page').waitFor();await p.locator('#os-frame [data-offer-card]').first().waitFor({state:'attached'});
 const result=await p.locator('#os-frame').evaluate(async f=>{
 const imgs=[...f.querySelectorAll('img')].filter(i=>i.getAttribute('src'));for(const i of imgs)i.loading='eager';
 await Promise.all(imgs.map(i=>Promise.race([i.decode().catch(()=>{}),new Promise(ok=>setTimeout(ok,5000))])));
 const frame=f.querySelector('.ckoffer-page'),card=f.querySelector('[data-offer-card]'),rect=n=>{const r=n.getBoundingClientRect();return [Math.round(r.x),Math.round(r.width),Math.round(r.height)]};
 const actions=[...f.querySelectorAll('[data-offer-accept],[data-repeat-action="accept"]')].filter(n=>n.getBoundingClientRect().width>0);
 return {frame:rect(frame),card:rect(card),visibleAccept:actions.map(rect),overflow:frame.scrollWidth-frame.clientWidth,images:imgs.length,broken:[...new Set(imgs.filter(i=>!i.naturalWidth).map(i=>i.src))],outside:[...new Set(imgs.filter(i=>new URL(i.src).origin===location.origin&&!new URL(i.src).pathname.startsWith('/Bestcheckout/')).map(i=>i.src))]};
 });
 rows.push({t,k,w,...result,errors:errors.slice(start),http:missing.slice(ms)});console.log(JSON.stringify(rows.at(-1)));fs.writeFileSync(out+'/matrix.json',JSON.stringify(rows,null,2));
}
}else for(const k of ['upsell','downsell']){
 await p.goto(base+'#/pages');await p.waitForFunction(()=>window.BC_OFFER_LIBRARY);
 await p.evaluate(({k,tokens,mode})=>{
 const secs=BC_OFFER_LIBRARY.sectionsFor('lasso-small',k),prod=secs.find(s=>s.kind==='checkout-offer-product'),box=secs.find(s=>s.kind==='checkout-static-content');box.id='test-static';
 if(mode==='tokens'){
 box.settings.heading=tokens;Object.assign(prod.settings,{offer_pitch:tokens,offer_limit:tokens});
 const blk=n=>prod.blocks.find(b=>b.kind===n);
 Object.assign(blk('price').settings,{discount_type:'percentage',discount_value:20});blk('price').hidden=false;
 Object.assign(blk('price_breakdown').settings,{shipping_mode:'specific',shipping_amount:4.5,show_extra:true,show_breakdown:true});
 const media=BC_OFFER_LIBRARY.sectionsFor('lasso-classic',k).find(s=>s.kind==='media-with-text');media.settings.section_heading=tokens;secs.push(media);
 Object.assign(blk('title').settings,{description:tokens});Object.assign(blk('accept').settings,{show_quantity:true,accept_text:'Old {amount} / New {total_amount}',show_add:true,show_subscription_option:false});
 blk('accept').hidden=false;
 }
 localStorage.bsio_bc_templates=JSON.stringify({[k]:[{id:'fixture',name:'Fixture',sourceTpl:'lasso-small',sections:secs}]});
 },{k,tokens,mode});
 const u=route(k,'saved=fixture');await p.goto(u);await p.reload({waitUntil:'domcontentloaded'});await p.locator('#os-frame [data-offer-card]').first().waitFor();
 if(mode==='styles'){
 const row=p.locator('[data-sel-sec="test-static"]'),box=p.locator('#os-frame .cksc-box').first();
 const sample=()=>box.evaluate(n=>{const s=getComputedStyle(n);return [n.parentNode.className,s.backgroundColor,s.borderRadius,s.padding]});
 const before=await sample();
 for(const v of ['notice','chip','plainText']){
 await row.evaluate(n=>n.click());const field=p.locator('#os-form [data-fkey="content_style"]');
 if(await field.locator('select').isVisible())await field.locator('select').selectOption(v);else await field.locator(`[data-v="${v}"]`).evaluate(n=>n.click());
 const expected=await sample();await p.locator('#t-save').evaluate(n=>n.click());
 await p.waitForFunction(({k,v})=>JSON.parse(localStorage.bsio_bc_templates)[k][0].sections.find(s=>s.id==='test-static').settings.content_style===v,{k,v});
 await p.reload();await box.waitFor();assert.deepEqual(await sample(),expected);if(v==='plainText')assert.deepEqual(expected,before);
 rows.push({k,v,expected});console.log(rows.at(-1));
 }
 assert.equal(new Set(rows.filter(r=>r.k===k).map(r=>r.expected.join('|'))).size,3);
 }else{
 const money=n=>'$'+n.toFixed(2)+' USD';const card=p.locator('[data-offer-card]').first();
 const check=async(discount,shipping)=>{
 const vals=await p.locator('.cksc-head [data-offer-copy-token]').evaluateAll(ns=>Object.fromEntries(ns.map(n=>[n.dataset.offerCopyToken,n.textContent])));const ds=await card.evaluate(n=>({...n.dataset}));const unit=+ds.finalUnit,ref=+ds.basePrice,sub=+ds.subtotal;
 assert.ok(vals.title);assert.equal(vals.amount,money(unit));assert.equal(vals.compare_price,money(ref));assert.equal(vals.total_amount,money(sub+shipping));assert.equal(vals.discount,discount);assert.equal(vals.savings,money(ref-unit));
 const btn=await card.locator('[data-offer-accept]').innerText();assert.equal(btn,'Old '+vals.total_amount+' / New '+vals.total_amount);
 const groups=await p.locator('#os-frame [data-price-token]').evaluateAll(ns=>ns.map(n=>[n.dataset.priceToken,n.textContent]));assert.ok(groups.length>=5);for(const [key,text] of groups)assert.equal(text,vals[key]);
 const mw=await p.locator('.mwt-shead [data-offer-copy-token]').evaluateAll(ns=>Object.fromEntries(ns.map(n=>[n.dataset.offerCopyToken,n.textContent])));assert.deepEqual(mw,vals);
 const quote=await p.locator('[data-offer-breakdown]').first().innerText();assert.ok(quote.includes(vals.total_amount));assert.ok(quote.includes(money(shipping)));
 rows.push({k,vals,btn,sub,quote});console.log(rows.at(-1));return sub;
 };
 const sub0=await check('20%',4.5);
 await p.goto(u+'&buyerPreview=1');await p.reload();const plus=p.locator('[data-offer-qty-inc]').first();await plus.click();const sub1=await check('20%',4.5);assert.ok(sub1>sub0);
 await p.goto(u);await p.evaluate(k=>{const a=JSON.parse(localStorage.bsio_bc_templates),blocks=a[k][0].sections.find(s=>s.kind==='checkout-offer-product').blocks;Object.assign(blocks.find(b=>b.kind==='price').settings,{discount_type:'fixed_unit',discount_value:3});blocks.find(b=>b.kind==='price_breakdown').settings.shipping_amount=7;localStorage.bsio_bc_templates=JSON.stringify(a)},k);await p.reload();await card.waitFor();await check('$3.00 USD',7);
 }
}
fs.writeFileSync(out+'/'+mode+'.json',JSON.stringify({rows,errors,missing},null,2));assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
if(mode==='smoke'){assert.equal(rows.length,28);for(const r of rows){assert.equal(r.frame[1],r.w);assert.equal(r.overflow,0);assert.ok(r.visibleAccept.length);assert.deepEqual(r.broken,[]);assert.deepEqual(r.outside,[])}}
console.log('DONE',mode);
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
