const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');
const expected = require('./product-text-expected.json');
const base = process.env.BC_BASE || 'http://127.0.0.1:18986';
const out = path.join(__dirname, 'product-text-evidence');
const templates = ['tall', 'small', 'vsl-one', 'tsl-one', 'tsl-two', 'bold-warning', 'classic'];

(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    fs.mkdirSync(out, { recursive: true });
    const p = await browser.newPage({ viewport: { width: 1440, height: 960 } });
    p.setDefaultTimeout(8000);
    await p.route('https://**/*', r => r.abort());
    await p.addInitScript(() => { window.tailwind = {}; localStorage.setItem('bsio_lang', 'en'); });
    const frame = p.locator('#os-frame');
    const panel = p.locator('.os-right');
    async function open(type, name, extra = '') {
      const id = `${type === 'upsell' ? 'up' : 'dn'}-${name}-product`;
      await p.goto(`${base}/app/#/online-store/edit/aura/${type}?from=bestcheckout&tpl=lasso-${name}${extra}`);
      await p.reload({ waitUntil: 'domcontentloaded' });
      await p.locator(`#os-tree [data-sel-sec="${id}"]`).waitFor();
      await frame.locator('.ckpage').waitFor();
      await frame.locator('[data-offer-card]').waitFor({ state: 'attached' });
      return id;
    }
    for (const name of templates) for (const type of ['upsell', 'downsell']) {
      await open(type, name);
      const actual = await frame.evaluate(f => [...f.querySelectorAll('.cko-trust,.cko-benefit-rows,.cko-text-block')].map(el => {
        const r = el.getBoundingClientRect(), style = getComputedStyle(el);
        return { html: el.outerHTML, parent: el.parentElement.parentElement.className,
          x: r.x - f.getBoundingClientRect().x, w: r.width, h: r.height, font: style.fontSize, color: style.color };
      }));
      const ref = expected[name];
      assert.equal(actual.length, ref.length, `${name}/${type} text block count`);
      actual.forEach((block, i) => {
        for (const key of ['html', 'parent', 'font', 'color']) assert.equal(block[key], ref[i][key], `${name}/${type}/${i} ${key}`);
        for (const key of ['x', 'w', 'h']) assert.ok(Math.abs(block[key] - ref[i][key]) <= 1, `${name}/${type}/${i} ${key}: ${block[key]} vs ${ref[i][key]}`);
      });
      console.log(`PASS ${name}/${type}: ${actual.length} expected text blocks`);
    }
    for (const type of ['upsell', 'downsell']) {
      const id = await open(type, 'vsl-one');
      const rows = p.locator(`#os-tree [data-sel-blk^="${id}:"] .os-tr-name`).getByText('Text', { exact: true });
      assert.equal(await rows.count(), 2);
      await rows.first().click();
      await panel.locator('[data-rt-editor]').waitFor();
      await panel.getByText('Text style', { exact: true }).waitFor();
      await frame.getByText(/We confirm your product is authentic/).last().scrollIntoViewIfNeeded();
      if (type === 'upsell') await p.screenshot({ path: path.join(out, 'vsl-one-text.png') });
      await p.locator(`#os-tree [data-add-blk="${id}"]`).click();
      const menu = p.locator('.os-addpop');
      assert.equal(await menu.locator('[data-bk=text]').count(), 0);
      const entry = menu.locator('[data-bk=trust]');
      assert.equal(await menu.getByText('Text', { exact: true }).count(), 1);
      assert.equal((await entry.innerText()).trim(), 'Text');
      if (type === 'upsell') await menu.screenshot({ path: path.join(out, 'single-entry.png') });
      await entry.click();
      assert.equal(await rows.count(), 3);
      await panel.locator('[data-rt-editor]').fill('QA text block');
      await frame.getByText('QA text block', { exact: true }).waitFor();
      await panel.locator('[data-v=uppercase]').click();
      const preview = frame.locator('.cko-text-uppercase');
      await preview.getByText('QA text block', { exact: true }).waitFor();
      await panel.locator('[data-rt-source]').click();
      await p.locator('[data-rt-pick-source="resource.text"]').click();
      await panel.locator('[data-rt-bound]').waitFor();
      await preview.getByText(/to the order you just completed/).waitFor();
      assert.equal(await frame.getByText('QA text block', { exact: true }).count(), 0);
      await panel.locator('[data-rt-source]').click();
      await p.locator('[data-rt-remove-source]').click();
      await panel.locator('[data-rt-bound]').waitFor({ state: 'detached' });
      await preview.getByText('QA text block', { exact: true }).waitFor();
      console.log(`PASS ${type}: single entry, add, edit, style, bind, unbind`);
    }
    await open('upsell', 'small');
    await p.evaluate(() => {
      const sections = BC_OFFER_LIBRARY.sectionsFor('lasso-small', 'upsell');
      sections.find(s => s.kind === 'checkout-offer-product').blocks.push({
        id: 'legacy-text-qa', kind: 'text', settings: { text: 'Legacy editable', text_style: 'body' }
      });
      localStorage.setItem('bsio_bc_templates', JSON.stringify({ upsell: [{ id: 'legacy-text-qa', name: 'Legacy QA', sections }] }));
    });
    await open('upsell', 'small', '&saved=legacy-text-qa');
    const legacy = frame.locator('[data-block-id="legacy-text-qa"]');
    await legacy.getByText('Legacy editable', { exact: true }).waitFor();
    await p.locator('#os-tree [data-sel-blk$=":legacy-text-qa"]').click();
    await panel.locator('[data-rt-editor]').fill('Legacy edited');
    await legacy.getByText('Legacy edited', { exact: true }).waitFor();
    await p.locator('[data-dev=mobile]').click();
    await p.locator('#os-frame.mobile [data-block-id="legacy-text-qa"]').getByText('Legacy edited', { exact: true }).waitFor();
    console.log('PASS legacy kind=text: load, edit, desktop and mobile preview');
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
