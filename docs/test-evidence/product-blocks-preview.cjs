const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');
const base = process.env.BC_BASE || 'http://127.0.0.1:18979';
const kinds = [
  ['badges', '.cko-badges'],
  ['description', '.cko-desc-block'],
  ['icon_text', '.cko-icon-text'],
  ['sku', '.cko-sku'],
  ['trust', '.cko-text-block'],
  ['collapsible', 'details.cko-collapse'],
];
const EDIT_URL = `${base}/app/#/online-store/edit/aura/upsell?from=bestcheckout&return=%23%2Fpages&tpl=new-customer-upsell`;

async function productSectionId(p) {
  const row = p.locator('#os-tree .os-row.sec').filter({ has: p.locator('.os-tr-name', { hasText: /^Product/ }) }).first();
  await row.waitFor({ timeout: 30000 });
  const id = await row.getAttribute('data-sel-sec');
  assert.ok(id, 'Product section row missing');
  await row.click();
  return id;
}

async function addBlockKind(p, secId, kind) {
  const addRow = p.locator(`#os-tree [data-add-blk="${secId}"]`).first();
  await addRow.scrollIntoViewIfNeeded();
  await addRow.click();
  const picker = p.locator('.os-addpop');
  await picker.waitFor({ timeout: 10000 });
  const entry = picker.locator(`.os-addrow[data-bk="${kind}"]`);
  if (kind === 'trust') {
    assert.equal(await picker.locator('[data-bk=text]').count(), 0, 'Retired text entry is present');
    assert.equal((await entry.innerText()).trim(), 'Text');
  }
  assert.equal(await entry.count(), 1, `Expected one ${kind} entry`);
  const before = await p.locator(`#os-tree [data-sel-blk^="${secId}:"]`).count();
  await entry.click();
  await picker.waitFor({ state: 'hidden', timeout: 15000 });
  await p.locator('#os-frame [data-offer-card]').waitFor({ timeout: 15000 });
  assert.equal(await p.locator(`#os-tree [data-sel-blk^="${secId}:"]`).count(), before + 1);
  if (kind === 'trust') {
    await p.locator('.os-right [data-rt-editor]').fill('Product preview QA');
    await p.locator('#os-frame .cko-text-block').getByText('Product preview QA', { exact: true }).waitFor();
  }
}

(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const p = await browser.newPage({ viewport: { width: 1440, height: 960 } });
    await p.route('https://**/*', (r) => r.abort());
    await p.addInitScript(() => { window.tailwind = {}; localStorage.setItem('bsio_lang', 'en'); });
    await p.goto(EDIT_URL);
    await p.locator('#os-frame [data-offer-card]').waitFor({ timeout: 60000 });
    await p.waitForFunction(() => window.OS_OFFER_PRODUCT_BLOCKS && window.BC_OFFER_LIBRARY, {}, { timeout: 60000 });
    const secId = await productSectionId(p);
    for (const [kind] of kinds) {
      await addBlockKind(p, secId, kind);
    }
    const canvas = p.locator('#os-frame');
    const blockMap = await p.evaluate(() => {
      const prod = document.querySelector('#os-tree .os-row.sec .os-tr-name');
      return Array.from(document.querySelectorAll('#os-frame [data-block-id]')).map((el) => ({
        id: el.getAttribute('data-block-id'),
        cls: el.querySelector('.cko-badges, .cko-desc-block, .cko-icon-text, .cko-sku, .cko-text-block, details.cko-collapse')?.className || '',
        text: (el.innerText || '').slice(0, 100),
      }));
    });
    const results = {};
    for (const [kind, sel] of kinds) {
      const nodes = canvas.locator(sel);
      const n = await nodes.count();
      const text = n ? (await nodes.first().innerText()).trim() : '';
      results[kind] = { count: n, pass: n >= 1 && text.length > 0, text: text.slice(0, 80) };
      assert.ok(results[kind].pass, kind + ' fail count=' + n + ' text=' + JSON.stringify(text.slice(0, 40)));
    }
    console.log(JSON.stringify({ results, blockMapSample: blockMap.slice(-12) }, null, 2));
  } finally {
    await browser.close();
  }
})().catch((e) => { console.error(e); process.exitCode = 1; });