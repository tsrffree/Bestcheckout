const {chromium}=require(process.env.PLAYWRIGHT_CORE || 'playwright-core');
const assert=require('node:assert/strict');
const origin=process.env.BC_BASE || 'http://127.0.0.1:18979';
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try {
    for(const page of ['upsell','downsell']){
      const p=await browser.newPage({viewport:{width:1440,height:960}});
      p.setDefaultTimeout(5000);
      await p.route('https://**/*',r=>r.abort());
      await p.addInitScript(()=>{window.tailwind={};localStorage.setItem('bsio_lang','en');});
      const url=origin+'/app/#/online-store/edit/aura/'+page+'?from=bestcheckout&return=%23%2Fpages&';
      await p.goto(url+'tpl=new-customer-'+page);
      await p.locator('#os-tree').waitFor();
      const product='checkout-offer-product',offer='checkout-multi-offer';
      await p.evaluate(({page,product,offer})=>{
        const sections=BC_OFFER_LIBRARY.sectionsFor('live-default-offer',page);
        const s=sections.find(s=>s.kind===product);
        s.id='single-product';
        const repeat={id:'independent-accept',kind:'checkout-offer-accept',zone:'offer',settings:{label:'Repeat accept'}};
        sections.push(repeat);
        const mixed=JSON.parse(JSON.stringify(sections));
        mixed.push({id:'existing-offer',kind:offer,hidden:true,settings:{maximum_products:4,legacy_test_value:'keep'}});
        localStorage.setItem('bsio_bc_templates',JSON.stringify({[page]:[
          {id:'rule-test',name:'Rule test',sections},
          {id:'mixed-test',name:'Mixed test',sections:mixed}
        ]}));
      },{page,product,offer});
      const load=async id=>{await p.goto(url+'saved='+id);await p.reload();await p.locator('#os-tree').waitFor();};
      const tree=()=>p.locator('#os-tree');
      const add=async k=>{await tree().locator('[data-add-ckcomp]').click();await p.locator(`[data-add-kind="${k}"]`).click();};
      const button=id=>p.locator('#t-'+id);
      const dialog=()=>p.locator('.modal-backdrop .modal').last();
      const ok=()=>dialog().locator('[data-ok]').click();
      const card=k=>tree().locator('.os-row.sec').filter({hasText:new RegExp('^'+(k===offer?'Offer':'Product')+'(?:update)?$','i')});
      const count=k=>card(k).count();
      const selectCard=k=>card(k).click();
      const remove=async(k)=>{await selectCard(k);await p.locator('#os-form [data-remove-sec]').click();};
      const record=id=>p.evaluate(({page,id})=>JSON.parse(localStorage.getItem('bsio_bc_templates'))[page].find(r=>r.id===id),{page,id});
      await load('rule-test');
      await add(offer); assert.match(await dialog().innerText(),/Remove Product before adding Offer/);await ok();
      await tree().locator('[data-sel-sec="single-product"]').hover();
      await tree().locator('[data-sel-sec="single-product"] [data-vis]').click();
      await add(offer);assert.match(await dialog().innerText(),/Hiding Product/);await ok();
      await remove(product);
      assert.equal(await count(product),0);
      assert.equal(await p.locator('#os-frame [data-repeat-action="accept"]').count(),0);
      await button('save').click();assert.match(await dialog().innerText(),/No visible Offer or Product/);
      await dialog().locator('[data-cancel]').click();assert.ok((await record('rule-test')).sections.some(s=>s.kind===product));
      const saved=()=>p.waitForFunction(()=>document.querySelector('#t-save')?.disabled && document.querySelector('#t-save').textContent.trim()==='Save');
      await button('save').click();await ok();await saved();
      assert.equal((await record('rule-test')).sections.some(s=>s.kind===product||s.kind===offer),false);
      await button('pub').click();assert.match(await dialog().innerText(),/Publish this page anyway/);
      await dialog().locator('[data-cancel]').click();assert.ok(await button('pub').isEnabled());
      await button('pub').click();await ok();await p.waitForFunction(()=>document.querySelector('#t-pub')?.disabled && document.querySelector('#t-pub').textContent.trim()==='Publish');
      await p.reload();assert.equal(await count(product),0);
      await add(offer);assert.equal(await count(offer),1);
      await add(product);assert.match(await dialog().innerText(),/Remove Offer before adding Product/);await ok();
      await button('save').click();await saved();
      await p.reload();assert.equal(await count(offer),1);assert.equal(await count(product),0);
      await remove(offer);await add(product);assert.equal(await count(product),1);
      await load('mixed-test');
      assert.match(await tree().innerText(),/both Offer and Product/);assert.equal(await count(offer),1);assert.equal(await count(product),1);
      await tree().locator('[data-sel-sec="existing-offer"]').hover();
      await tree().locator('[data-sel-sec="existing-offer"] [data-vis]').click();
      await button('save').click();assert.match(await dialog().innerText(),/Both Offer and Product/);await ok();
      await saved();
      assert.equal((await record('mixed-test')).sections.find(s=>s.kind===offer).settings.legacy_test_value,'keep');
      console.log(page+': bidirectional add guards, hidden components, optional empty state, save/publish cancel + confirm, reload, legacy mixed record passed.');
      await p.close();
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
