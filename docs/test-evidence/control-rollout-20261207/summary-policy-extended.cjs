const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || process.env.PLAYWRIGHT_CORE || 'playwright-core');
const base = process.env.BASE_URL || process.env.BC_BASE || 'http://127.0.0.1:18979';

// Pages list only exposes thankyou:default. Multi-order TY (survey-thankyou) is selected
// inside the editor page picker — same fallback pattern as summary-policy.cjs.
async function openEditor(ctx, type, tpl) {
  const admin = await ctx.newPage();
  await admin.goto(`${base}/app/#/pages`);
  await admin.locator('[data-theme-editor]').first().waitFor();
  const wanted = admin.locator(`[data-theme-editor="${type}:${tpl}"]`);
  const direct = (await wanted.count()) > 0;
  const fallback = admin.locator('[data-theme-editor="checkout:standard"], [data-theme-editor="upsell:new-customer-upsell"]').first();
  const [p] = await Promise.all([
    ctx.waitForEvent('page'),
    (direct ? wanted.first() : fallback).click(),
  ]);
  p.setDefaultTimeout(15000);
  await p.locator('#os-tree').waitFor();
  if (!direct) {
    // Pages ids (e.g. thankyou:default) may differ from editor template ids (standard).
    const editorTpl = (type === 'thankyou' && (tpl === 'default' || tpl === 'survey-thankyou'))
      ? 'standard'
      : tpl;
    await switchEditorPage(p, type, editorTpl);
  }
  await admin.close();
  return p;
}

async function switchEditorPage(p, type, tplId) {
  await p.locator('#t-page').click();
  const back = p.locator('.os-pg-back');
  if (await back.count()) await back.first().click();
  await p.locator(`[data-type="${type}"]`).click();
  if (tplId) {
    await p.locator(`[data-tpl-pt="${type}"][data-tpl="${tplId}"]`).first().click();
  } else {
    await p.locator(`[data-tpl-pt="${type}"]`).first().click();
  }
  await p.locator('#os-tree').waitFor();
}

async function openThankYouSurvey(p) {
  await p.locator('#t-page').click();
  const back = p.locator('.os-pg-back');
  if (await back.count()) await back.first().click();
  await p.locator('[data-type="thankyou"]').click();
  const survey = p.locator('[data-tpl-pt="thankyou"][data-tpl="survey-thankyou"]');
  if (await survey.count()) {
    await survey.first().click();
  } else {
    await p.locator('[data-tpl-pt="thankyou"]').filter({ hasText: /Late Upsell|Base order \+/i }).first().click();
  }
  await p.waitForFunction(() => /orders placed/i.test(document.querySelector('#os-frame')?.innerText || ''));
}

async function expandSummary(p) {
  const parent = p.locator('#os-tree [data-sel-sec]').filter({ has: p.locator('.os-tr-name', { hasText: /^Order summary$/i }) }).first();
  const toggle = parent.locator('[data-tog-sec]');
  await toggle.waitFor();
  if (!((await toggle.getAttribute('class')).split(' ').includes('open'))) await toggle.click();
}

async function clickTree(p, name) {
  await p.locator('#os-tree .os-tr-name').getByText(name, { exact: true }).click();
}

async function setTextField(p, key, value) {
  const field = p.locator(`#os-form [data-fkey="${key}"]`);
  await field.waitFor();
  await field.click();
  await field.fill(value);
  await field.dispatchEvent('input');
  await field.dispatchEvent('change');
  await field.press('Tab');
}

async function setZeroValue(p, value) {
  const ok = await p.evaluate((next) => {
    const host = document.querySelector('#os-form [data-fkey="zero_value"]');
    if (!host) return false;
    const sel = host.querySelector('select');
    if (sel) {
      sel.value = next;
      sel.dispatchEvent(new Event('input', { bubbles: true }));
      sel.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    }
    const want = next === 'price' ? /0\.00|price/i : /^free$/i;
    const btn = Array.from(host.querySelectorAll('button,[role=radio],.os-seg-btn,[data-value]'))
      .find(el => want.test((el.getAttribute('data-value') || el.textContent || '').trim()));
    if (!btn) return false;
    btn.click();
    return true;
  }, value);
  assert.equal(ok, true, 'zero_value control missing');
}

(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  const results = [];
  try {
    // 1) Unsaved discard restores the previous Subtotal label.
    {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      await ctx.route('https://**/*', r => r.abort());
      await ctx.addInitScript(() => { window.tailwind = {}; localStorage.setItem('bsio_lang', 'en'); });
      const p = await openEditor(ctx, 'checkout', 'standard');
      await expandSummary(p);
      await clickTree(p, 'Subtotal');
      const original = await p.locator('#os-form [data-fkey=label]').inputValue();
      const dirty = `Dirty subtotal ${Date.now()}`;
      await setTextField(p, 'label', dirty);
      await p.waitForFunction(text => document.querySelector('#os-frame')?.innerText.includes(text), dirty);
      await p.waitForFunction(() => !document.querySelector('#t-discard')?.disabled);
      await p.locator('#t-discard').click();
      await p.locator('.modal [data-ok]').click();
      await p.waitForFunction(text => document.querySelector('#os-frame')?.innerText.includes(text), original);
      await clickTree(p, 'Subtotal');
      assert.equal(await p.locator('#os-form [data-fkey=label]').inputValue(), original);
      results.push('PASS unsaved discard restores Subtotal');
      await ctx.close();
    }

    // 2) Save draft keeps the Subtotal label in the buyer preview and clears Save.
    {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      await ctx.route('https://**/*', r => r.abort());
      await ctx.addInitScript(() => { window.tailwind = {}; localStorage.setItem('bsio_lang', 'en'); });
      const p = await openEditor(ctx, 'checkout', 'standard');
      await expandSummary(p);
      await clickTree(p, 'Subtotal');
      const saved = `Saved subtotal ${Date.now()}`;
      await setTextField(p, 'label', saved);
      await p.waitForFunction(text => document.querySelector('#os-frame')?.innerText.includes(text), saved);
      await p.locator('#t-save').click();
      await p.waitForFunction(() => document.querySelector('#t-save')?.disabled);
      await p.waitForFunction(() => /Draft saved/i.test(document.body.innerText));
      assert.match(await p.locator('#os-frame').innerText(), new RegExp(saved.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
      results.push('PASS save draft keeps Subtotal in preview');
      await ctx.close();
    }

    // 3) Publish keeps the label and clears Publish.
    {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      await ctx.route('https://**/*', r => r.abort());
      await ctx.addInitScript(() => { window.tailwind = {}; localStorage.setItem('bsio_lang', 'en'); });
      const p = await openEditor(ctx, 'checkout', 'standard');
      await expandSummary(p);
      await clickTree(p, 'Subtotal');
      const pubLabel = `Published subtotal ${Date.now()}`;
      await setTextField(p, 'label', pubLabel);
      await p.waitForFunction(text => document.querySelector('#os-frame')?.innerText.includes(text), pubLabel);
      await p.waitForFunction(() => !document.querySelector('#t-pub')?.disabled);
      await p.locator('#t-pub').click();
      await p.waitForFunction(() => document.querySelector('#t-pub')?.disabled);
      await p.waitForFunction(() => /Published to storefront/i.test(document.body.innerText));
      assert.match(await p.locator('#os-frame').innerText(), new RegExp(pubLabel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
      results.push('PASS publish Checkout Subtotal');
      await ctx.close();
    }

    // 4) Multi-order Thank you: zero shipping Free ↔ $0.00
    {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      await ctx.route('https://**/*', r => r.abort());
      await ctx.addInitScript(() => { window.tailwind = {}; localStorage.setItem('bsio_lang', 'en'); });
      const p = await openEditor(ctx, 'thankyou', 'default');
      await openThankYouSurvey(p);
      assert.match(await p.locator('#os-frame').innerText(), /2 orders placed/i);
      assert.match(await p.locator('#os-frame').innerText(), /FREE/);
      await expandSummary(p);
      await clickTree(p, 'Shipping');
      await setZeroValue(p, 'price');
      await p.waitForFunction(() => /\$0(?:\.00)?/.test(document.querySelector('#os-frame')?.innerText || ''));
      await setZeroValue(p, 'free');
      await p.waitForFunction(() => /FREE/.test(document.querySelector('#os-frame')?.innerText || ''));
      results.push('PASS multi-order Thank you zero shipping Free ↔ $0.00');
      await ctx.close();
    }

    // 5) Checkout Shipping When zero with price forced to 0.
    {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      await ctx.route('https://**/*', r => r.abort());
      await ctx.addInitScript(() => { window.tailwind = {}; localStorage.setItem('bsio_lang', 'en'); });
      const p = await openEditor(ctx, 'checkout', 'standard');
      await expandSummary(p);
      await clickTree(p, 'Shipping');
      await p.evaluate(() => {
        const mock = window.OS_DATA && window.OS_DATA.CHECKOUT_MOCK;
        if (mock && Array.isArray(mock.shippingMethods)) {
          mock.shippingMethods.forEach(m => { if (m.id === 'standard') m.price = 0; });
          mock.selectedShipping = 'standard';
        }
        if (window.OS) {
          OS.ckState = Object.assign({}, OS.ckState || {}, { 'ck-shipping': { id: 'standard' } });
        }
      });
      await setTextField(p, 'label', 'Shipping');
      await setZeroValue(p, 'free');
      await p.waitForFunction(() => /FREE/.test(document.querySelector('#os-frame')?.innerText || ''));
      await setZeroValue(p, 'price');
      // Re-commit label to force canvas refresh if select change alone is insufficient.
      await setTextField(p, 'label', 'Shipping');
      await p.waitForFunction(() => /\$0(?:\.00)?/.test(document.querySelector('#os-frame')?.innerText || ''));
      results.push('PASS checkout zero-shipping Free → $0.00');
      await ctx.close();
    }
  } finally {
    await browser.close();
  }
  results.forEach(line => console.log(line));
  console.log(`extended ${results.length}/5`);
})().catch(e => { console.error(e); process.exitCode = 1; });
