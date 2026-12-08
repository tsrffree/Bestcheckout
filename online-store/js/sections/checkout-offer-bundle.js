/* Upsell · Bundle. Documented settings only: count, columns, hide after accept, hide when empty. */
(function () {
  if (!window.OS) return;
  const { esc } = OS;
  const SAMPLE = [
    { title: 'Sample product A', price: '$24.00' },
    { title: 'Sample product B', price: '$18.00' },
    { title: 'Sample product C', price: '$32.00' },
    { title: 'Sample product D', price: '$15.00' },
  ];
  OS.register('checkout-offer-bundle', {
    name: 'Bundle', icon: 'layers',
    defaultZone: 'offer',
    schema: [
      { key: 'heading', label: 'Heading', control: 'richtext', textFormat: 'inline', autoHeight: true, default: 'Frequently bought together' },
      { key: 'product_count', label: 'Products', control: 'number', default: 3, min: 1, max: 10, info: 'Default 3. Maximum 10.' },
      { key: 'columns', label: 'Columns', control: 'number', default: 3, min: 1, max: 4, info: 'Default 3 columns. Mobile shows at most 2 per row.' },
      { key: 'allow_quantity', label: 'Allow a quantity for each product', control: 'toggle', default: false },
      { key: 'hide_after_accept', label: 'Hide after accept', control: 'toggle', default: true, info: 'When the buyer accepts, hide this bundle.' },
      { key: 'hide_when_empty', label: 'Hide when no products', control: 'toggle', default: true, info: 'Hide the module when there is nothing to recommend.' },
      { key: 'button_text', label: 'Button text', control: 'text', default: 'Add {count} items' },
    ],
    render(s) {
      const n = Math.max(1, Math.min(10, Number(s.product_count) || 3));
      const cols = Math.max(1, Math.min(4, Number(s.columns) || 3));
      const cards = SAMPLE.slice(0, n).map((p) =>
        '<article class="ckbdl-card"><div class="ckbdl-img"></div><strong>' + esc(p.title) + '</strong><span>' + esc(p.price) + '</span>' +
        (s.allow_quantity ? '<label>Qty <input type="number" min="1" value="1"></label>' : '') +
        '</article>').join('');
      const btn = String(s.button_text || 'Add {count} items').replace('{count}', String(n));
      return '<section class="cksec ckbdl"><h3>' + BSRichText.textMarkup(s, 'heading', 'Frequently bought together') + '</h3>' +
        '<div class="ckbdl-grid" style="--cols:' + cols + '">' + cards + '</div>' +
        '<button type="button" class="ckbdl-add">' + esc(btn) + '</button></section>';
    },
  });
  OS.css('ckbdl', `
  .ckbdl h3{margin:0 0 12px;font-size:var(--ck-base-fs)}
  .ckbdl-grid{display:grid;grid-template-columns:repeat(var(--cols,3),minmax(0,1fr));gap:12px}
  .ckbdl-card{border:1px solid #e5e5e5;border-radius:10px;padding:10px;display:flex;flex-direction:column;gap:6px}
  .ckbdl-img{height:88px;border-radius:8px;background:#f3f4f6}
  .ckbdl-card strong{font-size:var(--ck-small-fs)}
  .ckbdl-card span,.ckbdl-card label{font-size:12px;color:#555}
  .ckbdl-add{margin-top:12px;width:100%;height:44px;border:0;border-radius:8px;background:#121212;color:#fff;font-weight:700;cursor:pointer}
  @media(max-width:640px){.ckbdl-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
  `);
})();
