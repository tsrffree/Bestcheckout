const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({channel:'chrome'});
  try {
    for (const type of ['upsell','downsell']) {
      const p = await browser.newPage({viewport:{width:1440,height:960}});
      p.setDefaultTimeout(4500);
      await p.route('https://**/*', r => r.abort());
      await p.addInitScript(lang => localStorage.setItem('bsio_lang',lang),type === 'upsell' ? 'en' : 'zh');
      await p.goto(`${process.env.BC_BASE || "http://127.0.0.1:18979"}/app/#/online-store/edit/aura/${type}?from=bestcheckout&tpl=new-customer-${type}`);
      await p.locator('[data-add-ckcomp]').first().click();
      await p.locator('[data-add-kind="checkout-offer-image"]').hover();
      await p.locator('[data-add-go="checkout-offer-image"]').click();
      const field = k => p.locator(`#os-form [data-fkey="${k}"]`);
      const imageRow = p.locator('#os-tree [data-sel-sec].active').first();
      const firstRow = p.locator('#os-tree [data-sel-sec]').first();
      const imageId = await imageRow.getAttribute('data-sel-sec');
      await imageRow.dragTo(firstRow,{targetPosition:{x:28,y:3}});
      assert.equal(await firstRow.getAttribute('data-sel-sec'),imageId);
      assert.equal(await p.locator('#os-frame [data-csel]').first().getAttribute('data-csel'),imageId);
      const choose = async (k,v) => {
        const e = field(k);
        if (await e.locator('select').isVisible()) await e.locator('select').selectOption(v);
        else await e.locator(`[data-v="${v}"]`).click();
      };
      assert.equal(await field('desktop_width_percent').count(),0);
      assert.equal(await field('max_width').count(),0);
      assert.equal(await field('align').count(),0);
      await choose('desktop_width','fit');
      const boundImage = p.locator('#os-frame .ckimg img').last();
      assert.ok(await boundImage.getAttribute('src'));
      assert.equal(await p.locator('#os-frame .ckimg-empty').count(),0);
      await choose('image_ratio','square');
      assert.equal(await boundImage.evaluate(el=>getComputedStyle(el).aspectRatio),'1 / 1');
      await choose('desktop_width','fill');
      await choose('image_ratio','auto');
      await field('image').locator('[data-img-pick]').click();
      await p.locator('.sf-tile:enabled').first().click();
      await p.locator('.os-sf-backdrop [data-ok]').click();
      const img = p.locator('#os-frame .ckimg img').last();
      await img.waitFor();
      for (const value of ['Logo "A&B"', '', 'Blue cotton shirt']) {
        await field('alt').fill(value);
        await field('alt').press('Tab');
        assert.equal(await img.getAttribute('alt'),value);
      }
      const set = async (k,v) => { await field(k).locator('input[type=number]').fill(v); await p.keyboard.press('Tab'); };
      await choose('image_ratio','square');
      assert.equal(await field('image_height').count(),0);
      await choose('desktop_width','custom');
      await set('desktop_width_percent','40');
      const positions = [];
      for (const direction of ['left','center','right']) {
        await choose('align',direction);
        positions.push((await img.boundingBox()).x);
      }
      assert.ok(positions[0] < positions[1] && positions[1] < positions[2]);
      await choose('desktop_width','fill');
      assert.equal(await field('align').count(),0);
      await choose('desktop_width','custom');
      assert.equal(await img.evaluate(el=>getComputedStyle(el.closest('.ckimg')).textAlign),'right');
      await set('corner_radius','16');
      await set('padding_right','25');
      const bg = () => img.evaluate(el=>getComputedStyle(el.closest('.ckimg')).backgroundColor);
      assert.equal(await bg(),'rgba(0, 0, 0, 0)');
      await field('background_color').locator('.os-hex').fill('#345678');
      await p.keyboard.press('Tab');
      assert.equal(await bg(),'rgb(52, 86, 120)');
      await field('image_link').fill('/collections/example');
      await p.keyboard.press('Tab');
      assert.deepEqual(await img.evaluate(el=>[el.style.width,getComputedStyle(el).borderRadius,getComputedStyle(el.closest('section')).paddingRight,el.closest('a').getAttribute('href')]),['40%','16px','25px','/collections/example']);
      await choose('desktop_width','fit');
      assert.equal(await img.evaluate(el=>el.style.width),'auto');
      await choose('desktop_width','custom');
      assert.equal(await field('desktop_width_percent').locator('input[type=number]').inputValue(),'40');
      await p.locator('[data-dev="mobile"]').click();
      assert.equal(await img.evaluate(el=>el.style.width),'100%');
      assert.equal(await bg(),'rgb(52, 86, 120)');
      await field('background_color').locator('[data-tsp]').click();
      assert.equal(await bg(),'rgba(0, 0, 0, 0)');
      await choose('mobile_width','custom');
      await set('mobile_width_percent','75');
      assert.equal(await img.evaluate(el=>el.style.width),'75%');
      assert.equal(await field('hide_mobile').isChecked(),false);
      assert.equal(await field('hide_desktop').isChecked(),false);
      await field('hide_mobile').check();
      await img.waitFor({state:'detached'});
      await p.locator('[data-dev="desktop"]').click();
      assert.equal(await img.evaluate(el=>el.style.width),'40%');
      await field('hide_desktop').check();
      await img.waitFor({state:'detached'});
      await field('hide_mobile').uncheck();
      assert.equal(await img.count(),0);
      await p.locator('[data-dev="mobile"]').click();
      assert.equal(await img.evaluate(el=>el.style.width),'75%');
      await field('hide_desktop').uncheck();
      await p.locator('[data-dev="desktop"]').click();
      assert.equal(await img.evaluate(el=>el.style.width),'40%');
      await p.locator('#t-save').click();
      console.log(type,'pass');
      await p.close();
    }
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
