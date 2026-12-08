/* Upsell / Downsell · Price breakdown.
   One totals area for the current offer selection. Child fields stay hidden until the master toggle is on. */
(function () {
  if (!window.OS) return;
  const { esc } = OS;

  function breakdownOn(v) {
    return !v || v.show_breakdown !== false;
  }

  OS.register('checkout-offer-price-breakdown', {
    name: 'Price breakdown', icon: 'layers', align: 'new', singleton: true,
    defaultZone: 'offer',
    schema: [
      { key: 'show_breakdown', control: 'toggle', label: 'Show shipping and tax breakdown', default: true, refreshPanel: true,
        info: 'Width does not change the block order.' },
      { info: 'Tax is left out of this preview. A zero tax line is also hidden from shoppers.',
        visibleWhen: breakdownOn },
      { key: 'show_extra', control: 'toggle', label: 'Show extra details in breakdown (subtotal, discount, etc.)', default: true, refreshPanel: true,
        visibleWhen: breakdownOn },
      { key: 'show_free_shipping', control: 'toggle', label: 'Show free shipping in breakdown', default: true, refreshPanel: true,
        visibleWhen: breakdownOn,
        info: 'Shows a Free shipping line when the offer ships free. A charged shipping rate still appears with the totals.' },
      { key: 'alignment', control: 'select', label: 'Alignment', default: 'stack_right',
        options: [{ value: 'stack_right', label: 'Stack to right side' }],
        visibleWhen: breakdownOn },
    ],
    render(s, blocks, ctx) {
      if (!breakdownOn(s)) return '';
      const quote = (OS.offerPriceLines && ctx && ctx.offerProduct)
        ? OS.offerPriceLines(ctx.offerProduct, ctx) : null;
      if (!quote || !quote.lines.length) return '';
      const money = quote.format;
      const rows = [];
      const extra = s.show_extra !== false;
      if (extra) {
        if (quote.lines.length === 1) {
          rows.push(row('Subtotal', money(quote.merchandise)));
          if (quote.discount > 0) rows.push(row('Discount', '-' + money(quote.discount)));
        } else {
          quote.lines.forEach((line) => rows.push(row(line.title, money(line.subtotal))));
          if (quote.discount > 0) rows.push(row('Discount', '-' + money(quote.discount)));
        }
      }
      if (quote.showShipping) {
        const free = quote.shippingFree;
        if (!free || s.show_free_shipping !== false) {
          rows.push(row(quote.shippingLabel, free ? 'Free' : money(quote.shipping)));
        }
      }
      rows.push(row('Total', money(quote.total), 'ckpb-total'));
      return '<section class="cksec ckpb"><div class="ckpb-box">' + rows.join('') + '</div></section>';
    },
  });

  function row(label, value, extra) {
    return '<div class="ckpb-row' + (extra ? ' ' + extra : '') + '"><span>' + esc(label) + '</span><span>' + esc(value) + '</span></div>';
  }

  OS.css('ckpb', `
  .ckpb{width:100%;display:flex;justify-content:flex-end;box-sizing:border-box;margin:0 0 12px}
  .ckpb-box{width:min(260px,100%);display:flex;flex-direction:column;gap:6px}
  .ckpb-row{display:flex;justify-content:space-between;align-items:baseline;gap:16px;font-size:13px;line-height:1.4;color:var(--ck-text,#1F1F1F)}
  .ckpb-total{font-weight:600;margin-top:2px;padding-top:6px;border-top:1px solid var(--ck-divider,#E5E5E5)}
  `);
})();
