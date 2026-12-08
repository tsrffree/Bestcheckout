const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');
const base = process.env.BC_BASE || 'http://127.0.0.1:18975/app/';
(async () => {
  const browser = await chromium.launch({channel:'chrome'});
  try {
    for (const kind of ['upsell','downsell']) {
      const p = await browser.newPage();
      p.setDefaultTimeout(6000);
      await p.route('https://**/*', r => r.abort());
      await p.goto(base);
      const legacy={id:'old',kind:'liquid',hidden:false,extra:{version:1},settings:{code:'  <img src="/audit-missing" onerror="window.auditLiquidRan=true">OLD_BLOCK_MARKER\n'}};
      await p.evaluate(({kind,legacy}) => {
        localStorage.setItem('bsio_lang','en');
        localStorage.setItem('bsio_bc_templates',JSON.stringify({[kind]:[{id:'legacy',name:'Legacy',sections:[
          {id:'product',kind:'checkout-offer-product',settings:{},blocks:[
            legacy,
            {id:'row',kind:'collapsible',settings:{content:'<p>Keep <strong>rich text</strong></p>',content_format:'html',custom_liquid:'OLD_FIELD_MARKER',open:true}}
          ]}
        ]}]}));
      },{kind,legacy});
      const openRow = async () => {
        const prod = p.locator('[data-sel-sec="product"]');
        await prod.click();
        const row = p.locator('[data-sel-blk="product:row"]');
        if (!await row.count()) await prod.locator('[class*=caret]').first().click();
        await row.click();
        assert.equal(await p.locator('[data-sel-blk="product:old"]').count(),0);
        assert(!/liquid/i.test(await p.locator('#os-form').innerText()));
        const preview = p.locator('#os-frame');
        assert(!/OLD_(BLOCK|FIELD)_MARKER/.test(await preview.innerHTML()));
        assert(await preview.locator('strong').filter({hasText:'rich text'}).count());
      };
      await p.goto(base+'#/online-store/edit/aura/'+kind+'?from=bestcheckout&saved=legacy');
      await openRow();
      const toggle = p.locator('#os-form input[data-fkey="accordion_mode"]');
      await toggle.check({force:true});
      await p.locator('#t-save').click();
      await p.waitForFunction(k => {
        const blocks=JSON.parse(localStorage.getItem('bsio_bc_templates'))[k][0].sections[0].blocks;
        return blocks.find(b=>b.id==='row')?.settings.accordion_mode===true;
      },kind);
      const blocks=await p.evaluate(k=>JSON.parse(localStorage.getItem('bsio_bc_templates'))[k][0].sections[0].blocks,kind);
      assert.deepEqual(blocks.map(b=>b.id),['old','row']);
      assert.deepEqual(blocks[0],legacy);
      assert.equal(blocks[1].settings.content,'<p>Keep <strong>rich text</strong></p>');
      assert.equal(blocks[1].settings.custom_liquid,'OLD_FIELD_MARKER');
      await p.reload();
      await openRow();
      assert(await toggle.isChecked());
      await p.locator('[data-add-blk="product"]').click();
      await p.locator('.os-addpop').waitFor();
      assert(!/liquid/i.test(await p.locator('.os-addpop').innerText()));
      await p.goto(base+'#/online-store/edit/aura/'+kind+'?from=bestcheckout&saved=legacy&buyerPreview=1');
      await p.reload();
      await p.locator('.cko-collapse').waitFor();
      assert(!(await p.locator('.cko-collapse').evaluate(e=>e.closest('main,body').innerHTML.includes('OLD_BLOCK_MARKER'))));
      assert(!await p.evaluate(()=>window.auditLiquidRan));
      console.log(kind+': legacy draft save/reopen, picker and buyer preview PASS');
      await p.goto(base+'#/pages');
      await p.locator('[data-page-create]').click();
      await p.locator('#pl-create-type').selectOption(kind,{force:true});
      await p.locator('#pl-create-source').selectOption('lasso-tsl-one',{force:true});
      const popup=p.context().waitForEvent('page');
      await p.locator('#bm-ok').click();
      const e=await popup;
      await e.locator('[data-sel-sec]').first().waitFor();
      const id=await e.evaluate(k=>JSON.parse(localStorage.bsio_bc_templates)[k].at(-1).id,kind);
      const inner=e.locator('[data-sel-blk]').filter({hasText:/^Accept$/});
      assert(await inner.evaluate(el=>el.classList.contains('hid')));
      assert.equal(await e.locator('[data-offer-accept]').count(),0);
      const url=base+'#/online-store/edit/aura/'+kind+'?from=bestcheckout&saved='+id;
      await e.goto(url+'&buyerPreview=1');
      await e.reload();
      const external=e.locator('[data-repeat-action="accept"]');
      await external.waitFor();
      assert(await external.isEnabled());
      assert.equal(await e.locator('[data-offer-accept]').count(),0);
      assert.doesNotMatch(await e.locator('[data-offer-card]').first().innerText(),/Quantity|Purchase option|Subscribe/i);
      const productId=await e.locator('[data-offer-card]').first().getAttribute('data-offer-id');
      await external.click();
      await e.waitForFunction(pid=>OS.ckState['post-purchase-accepted-lines']?.some(l=>l.productId===pid),productId);
      // Historical instance with an explicit visible Accept must keep its own value.
      await e.evaluate(({kind,id})=>{
        const store=JSON.parse(localStorage.bsio_bc_templates);
        const prod=store[kind].find(r=>r.id===id).sections.find(s=>s.kind==='checkout-offer-product');
        const accept=prod.blocks.find(b=>b.kind==='accept');
        accept.hidden=false; accept.settings.show_add=true;
        localStorage.bsio_bc_templates=JSON.stringify(store);
      },{kind,id});
      await e.goto(url);
      await e.reload();
      await inner.waitFor();
      assert(!await inner.evaluate(el=>el.classList.contains('hid')));
      assert(await e.locator('[data-offer-accept]').first().isVisible());
      await e.close();
      console.log(kind+': new TSL hidden inner Accept, buyer external acceptance and saved visible instance PASS');
      await p.close();
    }
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
