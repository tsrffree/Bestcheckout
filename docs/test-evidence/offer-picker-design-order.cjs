const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');
const hiddenOnDefault = new Set(['Order confirmation', 'Progress', 'Product', 'Policy Links']);
const expected = [
  'Custom component', 'Static content', 'Offer',
  'Countdown', 'Image', 'Offer video', 'Separator', 'Media with text', 'Accept offer button',
  'Decline offer link', 'Trust badges', 'Trustpilot Review', 'Review card', 'Facebook-style Comments',
  'Testimonials', 'Payment Icons',
];
const base = process.env.BC_BASE || 'http://127.0.0.1:18979';
(async () => {
  const browser = await chromium.launch({channel:'chrome'});
  try {
    for (const width of [1440,390]) for (const type of ['upsell','downsell']) {
      const p = await browser.newPage({viewport:{width,height:960}});
      await p.route('https://**/*', r => r.abort());
      await p.addInitScript(() => { window.tailwind={}; localStorage.setItem('bsio_lang','en'); });
      await p.goto(`${base}/app/#/online-store/edit/aura/${type}?from=bestcheckout&return=%23%2Fpages&tpl=new-customer-${type}`);
      const open = p.locator('#os-tree [data-add-ckcomp]');
      await open.waitFor();
      if (width === 1440) await open.click();
      else await open.evaluate(el => el.click());
      const rows = p.locator('#os-ckaddlist [data-add-kind]');
      const read = () => rows.evaluateAll(rs => rs.map(r => r.dataset.name));
      const all = await read();
      assert.deepEqual(all, expected);
      for (const name of hiddenOnDefault) assert.equal(all.includes(name), false, name);
      assert.equal(await p.locator('#os-ckaddlist .os-onpage').count(), 0);
      await p.close();
    }
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});