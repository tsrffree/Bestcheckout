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
      ], syncWhen: (val, s) => {
        const n = String(val) === '2' ? 2 : 3;
        const cur = parseInt((s && s.current_step), 10);
        if (cur > n) return { current_step: String(n) };
        return {};
      } },
      { key: 'current_step', label: 'Current step', control: 'segmented', default: '2', options: (s) => {
        const n = String((s && s.step_count) || 3) === '2' ? 2 : 3;
        const opts = [
          { value: '1', label: '1' },
          { value: '2', label: '2' },
        ];
        if (n >= 3) opts.push({ value: '3', label: '3' });
        return opts;
      }, info: 'Which step is active in preview. Options follow Steps.' },
      { sub: 'Style' },
      { key: 'style', label: 'Progress style', control: 'segmented', default: 'circles', refreshPanel: true, options: [
        { value: 'circles', label: 'Circles' },
        { value: 'chevron', label: 'Chevron' },
        { value: 'bar', label: 'Bar' },
      ], info: 'Bar = flat strip (Bold / TSL Two).' },
      { key: 'markers', label: 'Circle markers', control: 'segmented', default: 'icons', refreshPanel: true, options: [
        { value: 'icons', label: 'Icons' },
        { value: 'numbers', label: 'Numbers' },
      ], visibleWhen: (s) => styleKey(s) === 'circles' || styleKey(s) === 'chevron',
        info: 'On Chevron, Numbers shows a check on completed steps and digits on the rest. Icons leave Chevron text-only.' },
      { key: 'active_color', label: 'Active / fill color', control: 'color', default: '#121927', allowTransparent: true },
      { key: 'inactive_color', label: 'Inactive color', control: 'color', default: '#B7BBBF', allowTransparent: true },
      { key: 'completed_color', label: 'Completed step color', control: 'color', default: '', allowTransparent: true, align: 'new',
        info: 'Empty keeps the current completed-step fill.' },
      { key: 'completed_text_color', label: 'Completed step text', control: 'color', default: '', allowTransparent: true, align: 'new',
        info: 'Empty keeps the current completed-step text color.' },
      { key: 'text_color', label: 'Text color', control: 'color', default: '#121927', allowTransparent: true },
      { key: 'background_color', label: 'Progress area background', control: 'color', default: '#FFFFFF', allowTransparent: true },
      { key: 'max_width', label: 'Max width', control: 'range', default: 0, min: 0, max: 980, step: 1, unit: 'px', align: 'new',
        info: '0 = no max width (current layout).' },
      { key: 'bar_height', label: 'Bar height', control: 'range', default: 0, min: 0, max: 80, step: 1, unit: 'px', align: 'new',
        info: '0 = style default height.' },
      { key: 'track_inset', label: 'Track inset', control: 'segmented', default: 'default', align: 'new', options: [
        { value: 'default', label: 'Default' },
        { value: 'flush', label: 'Flush' },
      ], info: 'Flush removes padding around the progress track.' },
      { sub: 'Advanced' },
      { key: 'custom_css', label: 'Custom CSS', control: 'custom_css', default: '' },
    ],
    render(s) {
      const active = s.active_color || '#121927';
      const inactive = s.inactive_color || '#B7BBBF';
      const text = s.text_color || active;
      // Empty → omit inline bg (do not coerce to transparent). Explicit transparent kept.
      const bgRaw = String(s.background_color == null ? '' : s.background_color).trim();
      const bg = bgRaw;
      // Empty / transparent optional colors must NOT set CSS vars — bgOrTransparent('') === 'transparent'
      // would wipe .ckop-chev.done defaults and hide completed steps (Classic looked like 1 step).
      const doneRaw = String(s.completed_color || '').trim();
      const doneFgRaw = String(s.completed_text_color || '').trim();
      const doneBg = (doneRaw && doneRaw !== 'transparent') ? doneRaw : '';
      const doneFg = (doneFgRaw && doneFgRaw !== 'transparent') ? doneFgRaw : '';
      const style = styleKey(s);
      const meta = stepMeta(s);
      const css = s.custom_css || '';
      const maxW = Math.max(0, +s.max_width || 0);
      const barH = Math.max(0, +s.bar_height || 0);
      const flush = s.track_inset === 'flush';
      let baseStyle = '--ckop-active:' + active + ';' +
        '--ckop-inactive:' + inactive + ';' +
        '--ckop-text:' + text + ';' +
        (bg ? 'background:' + bg + ';' : '') +
        (doneBg ? '--ckop-done-bg:' + doneBg + ';' : '') +
        (doneFg ? '--ckop-done-text:' + doneFg + ';' : '');
      if (maxW > 0) baseStyle += 'max-width:' + maxW + 'px;width:100%;margin-left:auto;margin-right:auto;box-sizing:border-box;';
      if (barH > 0) baseStyle += '--ckop-bar-h:' + barH + 'px;';
      const layoutClass = (flush ? ' ckop-flush' : '') + (barH > 0 ? ' ckop-sized' : '') + (maxW > 0 ? ' ckop-capped' : '');

      if (style === 'chevron') {
        // numbers = check on done + digit circles on current/upcoming; icons = text-only (default look).
        const showMarks = s.markers === 'numbers';
        const step = (cls, label, i) => {
          const mark = !showMarks ? ''
            : (cls === 'done'
              ? '<span class="ckop-chev-mark" aria-hidden="true">' + CHECK_ONLY + '</span>'
              : '<span class="ckop-chev-mark" aria-hidden="true">' + (i + 1) + '</span>');
          return '<div class="ckop-chev ' + cls + (showMarks ? ' has-mark' : '') + '">' +
            mark + '<span class="ckop-chev-label">' + esc(label) + '</span></div>';
        };
        let html = '<div class="cksec ckop ckop-chevron' + (showMarks ? ' with-marks' : '') + layoutClass + '" style="' + baseStyle + '">';
        for (let i = 0; i < meta.count; i++) html += step(stepClass(i, meta.current), meta.labels[i], i);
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
        return '<div class="cksec ckop ckop-bar' + layoutClass + '" style="' + baseStyle + '">' +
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
      let html = '<div class="cksec ckop' + layoutClass + '" style="' + baseStyle + '">';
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
  .ckop{display:flex;align-items:flex-start;width:100%;max-width:var(--ck-offer-max,980px);margin:0 auto;padding:32px 40px;box-sizing:border-box;gap:24px}
  .ckop-stage{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;flex:0 0 130px;width:130px;color:var(--ckop-inactive,#B7BBBF);box-sizing:border-box}
  .ckop-dot{width:36px;height:36px;display:flex;align-items:center;justify-content:center;border-radius:999px;background:var(--ckop-inactive,#B7BBBF);color:#fff;box-sizing:border-box}
  .ckop-num{font-size:14px;font-weight:700;line-height:1}
  .ckop-stage.done,.ckop-stage.current{color:var(--ckop-text,var(--ckop-active))}
  .ckop-stage.done .ckop-dot,.ckop-stage.current .ckop-dot{background:var(--ckop-active);color:#fff}
  .ckop-line{height:2px;flex:1 0 0;min-width:0;margin:17px 0 0;background:var(--ckop-inactive,#B7BBBF);border-radius:0}
  .ckop-line.done{background:var(--ckop-active)}
  .ckop-label{max-width:130px;font-size:12px;font-weight:400;line-height:1.25;text-align:center;color:currentColor}

  .ckop-chevron{display:flex;align-items:stretch;gap:0;padding:20px 28px;max-width:var(--ck-offer-max,980px);margin:0 auto;box-sizing:border-box}
  .ckop-chevron.ckop-flush,.ckop.ckop-flush,.ckop-bar.ckop-flush{padding-left:0;padding-right:0;padding-top:0;padding-bottom:0}
  .ckop-chevron.ckop-sized{height:var(--ckop-bar-h);padding-top:0;padding-bottom:0}
  .ckop-chevron.ckop-sized .ckop-chev{min-height:var(--ckop-bar-h);height:var(--ckop-bar-h);padding-top:0;padding-bottom:0;box-sizing:border-box}
  /* Equal 12px tips and notches, overlapping by 8px, leave a parallel 4px seam. */
  .ckop-chev{position:relative;flex:1 1 0;min-width:0;box-sizing:border-box;display:flex;align-items:center;justify-content:center;min-height:40px;height:40px;padding:0 16px;background:var(--ckop-inactive,#E8EAED);color:#6B7280;clip-path:polygon(0 0, calc(100% - 12px) 0, 100% 50%, calc(100% - 12px) 100%, 0 100%, 12px 50%);margin-left:-8px}
  .ckop-chev:first-child{margin-left:0;clip-path:polygon(0 0, calc(100% - 12px) 0, 100% 50%, calc(100% - 12px) 100%, 0 100%)}
  .ckop-chev:last-child{clip-path:polygon(0 0, 100% 0, 100% 100%, 0 100%, 12px 50%)}
  /* done = muted; only current uses active fill. Optional --ckop-done-* override completed look. */
  .ckop-chev.done{background:var(--ckop-done-bg,#D1D5DB);color:var(--ckop-done-text,#374151)}
  .ckop-chev.current{background:var(--ckop-active);color:#fff}
  /* Labels must fully show (no ellipsis). Prefer wrap over clipping when the chevron is narrow. */
  .ckop-chev-label{font-size:13px;font-weight:600;line-height:1.25;text-align:center;z-index:1;color:inherit;white-space:normal;overflow:visible;text-overflow:clip;max-width:100%;flex:1 1 auto;word-break:break-word}
  .ckop-chev.has-mark{gap:6px}
  .ckop-chev-mark{flex:none;width:22px;height:22px;border-radius:999px;display:inline-flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;line-height:1;background:rgba(255,255,255,.92);color:#374151;box-sizing:border-box;z-index:1}
  /* Done mark stays high-contrast (dark check on white). completed_text_color applies to the step label, not the glyph. */
  .ckop-chev.done .ckop-chev-mark{background:#fff;color:#4B5563}
  .ckop-chev.done .ckop-chev-mark svg{stroke:#4B5563}
  .ckop-chev.current .ckop-chev-mark{background:#fff;color:var(--ckop-active,#14B8A6)}
  /* Upcoming step number: gray disc, white digit */
  .ckop-chev:not(.done):not(.current) .ckop-chev-mark{background:#9CA3AF;color:#fff}
  .ckop-chev-mark svg{display:block;width:12px;height:12px}

  /* bar must override .ckop row flex or track collapses beside labels */
  .ckop.ckop-bar{display:flex;flex-direction:column;align-items:stretch;justify-content:center;gap:12px;width:100%;max-width:none;margin:0;padding:18px 28px 16px;box-sizing:border-box}
  .ckop-bar-labs{display:flex;align-items:flex-end;justify-content:space-between;gap:8px;width:100%}
  .ckop-bar-lab{flex:1;font-size:12px;font-weight:500;line-height:1.25;text-align:center;color:rgba(255,255,255,.55)}
  .ckop-bar-lab.done,.ckop-bar-lab.current{color:var(--ckop-text,#fff);font-weight:700}
  .ckop-bar-track{display:block;width:100%;height:10px;border-radius:999px;background:rgba(255,255,255,.22);overflow:hidden;flex:none}
  .ckop-bar-fill{display:block;height:100%;min-height:10px;border-radius:999px;background:var(--ckop-active,#22C55E)}

  .ckpage.mob .ckop,.ckpage.mob .ckop-chevron{max-width:100%;width:100%;padding:12px 16px;box-sizing:border-box;overflow:visible}
  .ckpage.mob .ckop-chevron.ckop-flush,.ckpage.mob .ckop.ckop-flush,.ckpage.mob .ckop-bar.ckop-flush{padding:0}
  .ckpage.mob .ckop.ckop-bar{max-width:100%;width:100%;padding:12px 16px;box-sizing:border-box}
  .ckpage.mob .ckop{gap:8px}
  .ckpage.mob .ckop-chevron{gap:0}
  .ckpage.mob .ckop-stage{flex:1 1 0;width:auto;min-width:0}
  .ckpage.mob .ckop-line{flex:0 1 24px}
  .ckpage.mob .ckop-label{max-width:none;font-size:11px;white-space:normal;overflow:visible;text-overflow:clip;word-break:break-word}
  .ckpage.mob .ckop-chev{min-height:var(--ckop-bar-h,40px);height:var(--ckop-bar-h,40px);min-width:0;padding:0 16px;align-items:center}
  .ckpage.mob .ckop-chev.has-mark{gap:4px;flex-wrap:nowrap}
  .ckpage.mob .ckop-chev-mark{width:18px;height:18px}
  /* Phone: wrap labels inside the chevron — never ellipsis / clip mid-word. */
  .ckpage.mob .ckop-chev-label{font-size:10px;line-height:1.25;white-space:normal;overflow:visible;text-overflow:clip;max-width:100%;word-break:break-word;hyphens:auto;text-align:center}
  .ckpage.mob .ckop-bar-lab{font-size:10px;white-space:normal;overflow:visible;text-overflow:clip;word-break:break-word}
  /* Space between flush progress and the following Static / Offer block on phone */
  /* Extra air under progress on phone; keep modest so Tall seed padding_top≈48 still lands ~63 center. */
  .ckpage.mob .ckop-chevron{margin-bottom:8px}
  `);
})();
