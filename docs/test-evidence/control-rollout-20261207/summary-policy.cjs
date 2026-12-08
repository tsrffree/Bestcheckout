const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const base = process.env.BASE_URL || 'http://127.0.0.1:18979';
const templates = { checkout: 'standard', upsell: 'new-customer-upsell', downsell: 'new-customer-downsell', thankyou: 'default' };

(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    for (const route of ['pages', 'flows']) for (const [type, tpl] of Object.entries(templates)) {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      try {
        await ctx.route('https://**/*', r => r.abort());
        await ctx.addInitScript(() => { window.tailwind = {}; if (self === top && location.protocol === 'http:') localStorage.setItem('bsio_lang', 'en'); });
        const errors = [];
        ctx.on('page', page => page.on('pageerror', e => errors.push(String(e))));
        const admin = await ctx.newPage();
        await admin.goto(`${base}/app/#/${route}`);
        if (route === 'flows') await admin.locator('[data-flow-row]').first().click();
        await admin.locator('[data-theme-editor]').first().waitFor();
        const button = admin.locator(`[data-theme-editor="${type}:${tpl}"]`);
        const direct = await button.count() > 0;
        const [p] = await Promise.all([ctx.waitForEvent('page'), (direct ? button : admin.locator('[data-theme-editor="upsell:new-customer-upsell"]')).click()]);
        p.setDefaultTimeout(6000);
        if (!direct) {
          await p.locator('#t-page').click();
          if (await p.locator('.os-pg-back').count()) await p.locator('.os-pg-back').click();
          await p.locator(`[data-type="${type}"]`).click();
          await p.locator(`[data-tpl-pt="${type}"]`).first().click();
        }
        const row = name => p.locator('#os-tree .os-tr-name').getByText(name, { exact: true });
        const summary = type === 'checkout' || type === 'thankyou';
        if (summary) {
          const parent = p.locator('#os-tree [data-sel-sec]').filter({ has: p.locator('.os-tr-name', { hasText: /^Order summary$/i }) }).first();
          const toggle = parent.locator('[data-tog-sec]');
          await toggle.waitFor();
          if (!((await toggle.getAttribute('class')).split(' ').includes('open'))) await toggle.click();
          await row('Subtotal').click();
          const val = `Item subtotal ${route} ${type}`;
          const label = p.locator('#os-form [data-fkey=label]');
          await label.fill(val);
          await label.press('Tab');
          await p.waitForFunction(text => document.querySelector('#os-frame')?.innerText.includes(text), val);
        }
        await row('Policy Links').click();
        if (summary) assert.equal(await p.locator('#os-form [data-control=page]').count(), 5);
        else {
          await p.locator('#os-form').getByText('This section has no settings.', { exact: true }).waitFor();
          assert.equal(await p.locator('#os-form [data-control]').count(), 0);
        }
        assert.deepEqual(errors, []);
        console.log(`PASS ${route}/${type}: ${direct ? 'direct' : 'via editor page selector'}, policy=${summary ? 5 : 0}, subtotal=${summary ? 'edited in preview' : 'n/a'}`);
      } catch (err) {
        console.error(`FAIL ${route}/${type}: ${err.message}`); process.exitCode = 1;
      } finally { await ctx.close(); }
    }
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
