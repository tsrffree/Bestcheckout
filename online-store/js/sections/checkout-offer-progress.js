/* Checkout Theme · Post-purchase progress indicator.
   Styles: circles (dot+line), chevron, bar (flat strip).
   M1: step count, colors, visibility (section.hidden), progress-area background. */
(function () {
  if (!window.OS) return;
  const { esc } = OS;
  const CART = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/></svg>';
  const GIFT = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5C11 3 12 8 12 8s1-5 4.5-5a2.5 2.5 0 0 1 0 5"/></svg>';
  const CHECK = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></svg>';
  const CHECK_ONLY = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5L20 7"/></svg>';

  function styleKey(s) {
    if (s.style === 'chevron') return 'chevron';
    if (s.style === 'bar' || s.style === 'flat') return 'bar';
    return 'circles';
  }

  function stepMeta(s) {
    const count = Math.max(2, Math.min(3, parseInt(s.step_count, 10) || 3));
    let current = parseInt(s.current_step, 10);
    if (!(current >= 1 && current <= count)) current = Math.min(2, count);
    const labels = [
      s.order_label || 'Order confirmed',
      s.offer_label || 'Special offer',
      s.complete_label || 'Complete',
    ].slice(0, count);
    return { count: count, current: current, labels: labels };
  }

  function stepClass(i, current) {
    if (i + 1 < current) return 'done';
    if (i + 1 === current) return 'current';
    return '';
  }

  OS.register('checkout-offer-progress', {
    name: 'Progress', icon: 'layers',
    schema: [
      { sub: 'Content' },
      { key: 'order_label', label: 'Step 1 label', control: 'text', default: 'Order confirmed' },
      { key: 'offer_label', label: 'Step 2 label', control: 'text', default: 'Special offer' },
      { key: 'complete_label', label: 'Step 3 label', control: 'text', default: 'Complete',
        visibleWhen: (s) => String(s.step_count || 3) !== '2' },
      { key: 'step_count', label: 'Steps', control: 'segmented', default: '3', refreshPanel: true, options: [
        { value: '2', label: '2' },
        { value: '3', label: '3' },
      ] },
      { key: 'current_step', label: 'Current step', control: 'segmented', default: '2', options: [
        { value: '1', label: '1' },
        { value: '2', label: '2' },
        { value: '3', label: '3' },
      ], info: 'Which step is active in preview.' },
      { sub: 'Style' },
      { key: 'style', label: 'Progress style', control: 'segmented', default: 'circles', refreshPanel: true, options: [
        { value: 'circles', label: 'Circles' },
        { value: 'chevron', label: 'Chevron' },
        { value: 'bar', label: 'Bar' },
      ], info: 'Bar = flat strip (Bold / TSL Two).' },
      { key: 'markers', label: 'Circle markers', control: 'segmented', default: 'icons', refreshPanel: true, options: [
        { value: 'icons', label: 'Icons' },
        { value: 'numbers', label: 'Numbers' },
      ], visibleWhen: (s) => styleKey(s) === 'circles' },
      { key: 'active_color', label: 'Active / fill color', control: 'color', default: '#121927', allowTransparent: true },
      { key: 'inactive_color', label: 'Inactive color', control: 'color', default: '#B7BBBF', allowTransparent: true },
      { key: 'text_color', label: 'Text color', control: 'color', default: '#121927', allowTransparent: true },
      { key: 'background_color', label: 'Progress area background', control: 'color', default: '#FFFFFF', allowTransparent: true },
      { sub: 'Advanced' },
      { key: 'custom_css', label: 'Custom CSS', control: 'custom_css', default: '' },
    ],
    render(s) {
      const active = s.active_color || '#121927';
      const inactive = s.inactive_color || '#B7BBBF';
      const text = s.text_color || active;
      const bg = OS.bgOrTransparent(s.background_color);
      const style = styleKey(s);
      const meta = stepMeta(s);
      const css = s.custom_css || '';
      const baseStyle = '--ckop-active:' + active + ';' +
        '--ckop-inactive:' + inactive + ';' +
        '--ckop-text:' + text + ';' +
        (bg ? 'background:' + bg + ';' : '');

      if (style === 'chevron') {
        const step = (cls, label) =>
          '<div class="ckop-chev ' + cls + '"><span class="ckop-chev-label">' + esc(label) + '</span></div>';
        let html = '<div class="cksec ckop ckop-chevron" style="' + baseStyle + '">';
        for (let i = 0; i < meta.count; i++) html += step(stepClass(i, meta.current), meta.labels[i]);
        html += (css ? '<style>' + css + '</style>' : '') + '</div>';
        return html;
      }

      if (style === 'bar') {
        const fillPct = meta.count <= 1 ? 100 :
          Math.round(((meta.current - 1) / (meta.count - 1)) * 1000) / 10;
        let labs = '';
        for (let i = 0; i < meta.count; i++) {
          labs += '<span class="ckop-bar-lab ' + stepClass(i, meta.current) + '">' + esc(meta.labels[i]) + '</span>';
        }
        return '<div class="cksec ckop ckop-bar" style="' + baseStyle + '">' +
          '<div class="ckop-bar-labs">' + labs + '</div>' +
          '<div class="ckop-bar-track" aria-hidden="true"><div class="ckop-bar-fill" style="width:' + fillPct + '%"></div></div>' +
          (css ? '<style>' + css + '</style>' : '') +
        '</div>';
      }

      const useNumbers = s.markers === 'numbers';
      const iconFor = (i, cls) => {
        if (useNumbers) {
          if (cls === 'done') return CHECK_ONLY;
          return '<span class="ckop-num">' + (i + 1) + '</span>';
        }
        return i === 0 ? CART : (i === 1 ? GIFT : CHECK);
      };
      let html = '<div class="cksec ckop" style="' + baseStyle + '">';
      for (let i = 0; i < meta.count; i++) {
        const cls = stepClass(i, meta.current);
        if (i > 0) html += '<span class="ckop-line ' + (i < meta.current ? 'done' : '') + '" aria-hidden="true"></span>';
        html += '<div class="ckop-stage ' + cls + '">' +
          '<span class="ckop-dot" aria-hidden="true">' + iconFor(i, cls) + '</span>' +
          '<span class="ckop-label">' + esc(meta.labels[i]) + '</span>' +
        '</div>';
      }
      html += (css ? '<style>' + css + '</style>' : '') + '</div>';
      return html;
    },
  });

  OS.css('ck-offer-progress', `
  .ckop{display:flex;align-items:flex-start;width:100%;max-width:980px;margin:0 auto;padding:32px 40px;box-sizing:border-box;gap:24px}
  .ckop-stage{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;flex:0 0 130px;width:130px;color:var(--ckop-inactive,#B7BBBF);box-sizing:border-box}
  .ckop-dot{width:36px;height:36px;display:flex;align-items:center;justify-content:center;border-radius:999px;background:var(--ckop-inactive,#B7BBBF);color:#fff;box-sizing:border-box}
  .ckop-num{font-size:14px;font-weight:700;line-height:1}
  .ckop-stage.done,.ckop-stage.current{color:var(--ckop-text,var(--ckop-active))}
  .ckop-stage.done .ckop-dot,.ckop-stage.current .ckop-dot{background:var(--ckop-active);color:#fff}
  .ckop-line{height:2px;flex:1 0 0;min-width:0;margin:17px 0 0;background:var(--ckop-inactive,#B7BBBF);border-radius:0}
  .ckop-line.done{background:var(--ckop-active)}
  .ckop-label{max-width:130px;font-size:12px;font-weight:400;line-height:1.25;text-align:center;color:currentColor}

  .ckop-chevron{display:flex;align-items:stretch;gap:0;padding:20px 28px;max-width:980px;margin:0 auto;box-sizing:border-box}
  .ckop-chev{position:relative;flex:1;display:flex;align-items:center;justify-content:center;min-height:44px;padding:10px 28px 10px 36px;background:var(--ckop-inactive,#E8EAED);color:#6B7280;clip-path:polygon(0 0, calc(100% - 14px) 0, 100% 50%, calc(100% - 14px) 100%, 0 100%, 14px 50%);margin-left:-8px}
  .ckop-chev:first-child{margin-left:0;padding-left:20px;clip-path:polygon(0 0, calc(100% - 14px) 0, 100% 50%, calc(100% - 14px) 100%, 0 100%)}
  .ckop-chev:last-child{clip-path:polygon(0 0, 100% 0, 100% 100%, 0 100%, 14px 50%)}
  /* done = muted; only current uses active fill (Tall/Classic 原图) */
  .ckop-chev.done{background:#D1D5DB;color:#374151}
  .ckop-chev.current{background:var(--ckop-active);color:#fff}
  .ckop-chev-label{font-size:13px;font-weight:600;line-height:1.2;text-align:center;z-index:1;color:inherit}

  /* bar must override .ckop row flex or track collapses beside labels */
  .ckop.ckop-bar{display:flex;flex-direction:column;align-items:stretch;justify-content:center;gap:12px;width:100%;max-width:none;margin:0;padding:18px 28px 16px;box-sizing:border-box}
  .ckop-bar-labs{display:flex;align-items:flex-end;justify-content:space-between;gap:8px;width:100%}
  .ckop-bar-lab{flex:1;font-size:12px;font-weight:500;line-height:1.25;text-align:center;color:rgba(255,255,255,.55)}
  .ckop-bar-lab.done,.ckop-bar-lab.current{color:var(--ckop-text,#fff);font-weight:700}
  .ckop-bar-track{display:block;width:100%;height:10px;border-radius:999px;background:rgba(255,255,255,.22);overflow:hidden;flex:none}
  .ckop-bar-fill{display:block;height:100%;min-height:10px;border-radius:999px;background:var(--ckop-active,#22C55E)}

  .ckpage.mob .ckop,.ckpage.mob .ckop-chevron{max-width:100%;width:100%;padding:12px 16px;box-sizing:border-box}
  .ckpage.mob .ckop.ckop-bar{max-width:100%;width:100%;padding:12px 16px;box-sizing:border-box}
  .ckpage.mob .ckop{gap:8px}
  .ckpage.mob .ckop-stage{flex:1 1 0;width:auto;min-width:0}
  .ckpage.mob .ckop-label{max-width:none;font-size:11px}
  .ckpage.mob .ckop-chev{min-height:40px;padding:8px 18px 8px 22px}
  .ckpage.mob .ckop-chev:first-child{padding-left:12px}
  .ckpage.mob .ckop-chev-label{font-size:10px;line-height:1.15}
  .ckpage.mob .ckop-bar-lab{font-size:10px}
  `);
})();
