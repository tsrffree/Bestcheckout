// Run with a local prototype server. Chrome uses a fresh, temporary profile.
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');
const base = process.env.BC_BASE || 'http://127.0.0.1:18979/app/';
(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const p = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    p.setDefaultTimeout(6000);
    const url = page => base + '#/online-store/edit/aura/' + page + '?from=bestcheckout&saved=test';
    await p.goto(base);
    await p.evaluate(() => {
      localStorage.setItem('bsio_lang', 'en');
      const legacy = { id:'flat', kind:'checkout-offer-product', extension:'keep', settings:{
        maximum_products:4, multi_display:'grid', recommendation_rule:'specific',
        specific_products:['p3::p3-blk-m','p5::default','p6::default','p7::default'],
      } };
      const modern = { id:'modern', kind:'checkout-offer-product', settings:{product_chrome:'regular',maximum_products:4},
        blocks:[{id:'title',kind:'title',settings:{}}] };
      const record = sections => [{id:'test', name:'Test draft', sections}];
      localStorage.setItem('bsio_bc_templates',JSON.stringify({upsell:record([legacy]),downsell:record([legacy,modern])}));
    });
    await p.goto(url('upsell'));
    const cards = p.locator('#os-frame .ckmo-offers [data-offer-card]');
    await cards.first().waitFor();
    const count = await cards.count();
    assert.ok(count >= 2 && count <= 4, 'render multiple eligible variants');
    console.log('Upsell cards:',count);
    await p.locator('#os-tree [data-sel-sec="flat"]').click();
    const cap = p.locator('input[data-fkey="maximum_products"]');
    await cap.fill('2');
    await cap.press('Tab');
    await p.waitForFunction(() => document.querySelectorAll('#os-frame .ckmo-offers [data-offer-card]').length === 2);
    await p.locator('#t-save').click();
    await p.waitForFunction(() => JSON.parse(localStorage.bsio_bc_templates).upsell[0].sections[0].kind === 'checkout-multi-offer');
    const flat = await p.evaluate(()=>JSON.parse(localStorage.bsio_bc_templates).upsell[0].sections[0]);
    assert.equal(flat.extension,'keep'); assert.equal(+flat.settings.maximum_products,2);
    assert.equal(flat.blocks, undefined); assert.equal(flat.settings.layout,undefined);
    await p.reload();
    await cards.first().waitFor();
    assert.equal(await cards.count(),2);
    const popupEvent = p.waitForEvent('popup');
    await p.locator('#t-preview').dispatchEvent('click');
    const popup = await popupEvent;
    await popup.locator('#os-preview-shell .ckmo-card').first().waitFor();
    const snapshotKey = 'bestshopio-theme-preview-snapshots-v3';
    await popup.evaluate(key=>{
      const saved = JSON.parse(localStorage.getItem(key));
      const snapshot = saved[new URL(location.href).searchParams.get('preview_id')];
      snapshot.theme.checkout.templates.upsell.list.find(t=>t.id==='test').sections[0].kind = 'checkout-offer-product';
      localStorage.setItem(key,JSON.stringify(saved));
    },snapshotKey);
    await popup.reload();
    const previewCards = popup.locator('#os-preview-shell .ckmo-card');
    await previewCards.first().waitFor();
    assert.equal(await previewCards.count(),2);
    const accept = previewCards.first().locator('[data-offer-accept]');
    await accept.click();
    await popup.waitForFunction(()=>document.querySelector('#os-preview-shell .ckmo-card [data-offer-added]'));
    assert.equal(await previewCards.nth(1).locator('[data-offer-added]').count(),0);
    assert.equal(await popup.evaluate(key=>{
      const saved = JSON.parse(localStorage.getItem(key));
      return saved[new URL(location.href).searchParams.get('preview_id')].theme.checkout.templates.upsell.list.find(t=>t.id==='test').sections[0].kind;
    },snapshotKey),'checkout-offer-product');
    await p.goto(url('downsell'));
    await p.locator('#os-frame .ckmo-offers [data-offer-card]').first().waitFor();
    assert.ok(await cards.count() >= 2);
    assert.equal(await p.locator('#os-frame .cko-offers [data-offer-card]').count(),1);
    assert.equal(await p.locator('#os-frame .ckmo-offers .cko-card,#os-frame .cko-offers .ckmo-card').count(),0);
    const kinds = await p.evaluate(() => OS.migrateOfferSections([
      {kind:'checkout-offer-product',settings:{maximum_products:1}},
      {kind:'checkout-offer-product',settings:{specific_products:['a','b']}},
      {kind:'checkout-offer-product',settings:{maximum_products:4},blocks:[{kind:'media',settings:{}}]},
      {kind:'checkout-offer-product',settings:{maximum_products:4,product_chrome:'regular'},blocks:[]},
      {kind:'checkout-offer-product',settings:{maximum_products:4},blocks:[]},
    ]).map(n=>n.kind));
    assert.deepEqual(kinds,[...Array(4).fill('checkout-offer-product'),'checkout-multi-offer']);
    await p.setViewportSize({width:390,height:844});
    await p.goto(url('downsell') + '&buyerPreview=1&device=mobile');
    const mobileCards = p.locator('.ckpage.mob .ckmo-card');
    await mobileCards.first().waitFor();
    assert.ok(await mobileCards.count() >= 2);
    assert.equal(await mobileCards.first().evaluate(node=>getComputedStyle(node).flexDirection),'column');
    console.log('PASS: cap editing, sparse save/reload, mixed layout isolation, mobile buyer preview, read-only legacy snapshot, simulated acceptance and migration guards.');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
