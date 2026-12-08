/* Upsell · Product recommendations. Documented settings: button text, Shopify recommendations, intent. */
(function () {
  if (!window.OS) return;
  const { esc } = OS;
  OS.register('checkout-offer-recommendations', {
    name: 'Product recommendations', icon: 'layers',
    defaultZone: 'offer',
    schema: [
      { key: 'heading', label: 'Heading', control: 'richtext', textFormat: 'inline', autoHeight: true, default: 'You may also like these products' },
      { key: 'source', label: 'Product source', control: 'select', default: 'shopify', options: [
        { value: 'shopify', label: 'Shopify recommendations' },
      ] },
      { key: 'intent', label: 'Recommendation intent', control: 'select', default: 'related', options: [
        { value: 'related', label: 'Related recommendations' },
        { value: 'complementary', label: 'Complementary recommendations' },
      ] },
      { key: 'button_text', label: 'Button text', control: 'text', default: 'Add to cart' },
      { key: 'product_count', label: 'Products', control: 'number', default: 3, min: 1, max: 10 },
    ],
    render(s) {
      const n = Math.max(1, Math.min(10, Number(s.product_count) || 3));
      const cards = Array.from({ length: n }, (_, i) =>
        '<article class="ckrec-card"><div class="ckrec-img"></div><strong>Sample product ' + (i + 1) + '</strong><span>$24.00</span>' +
        '<button type="button">' + esc(s.button_text || 'Add to cart') + '</button></article>').join('');
      return '<section class="cksec ckrec"><h3>' + BSRichText.textMarkup(s, 'heading', 'You may also like these products') + '</h3>' +
        '<div class="ckrec-grid">' + cards + '</div></section>';
    },
  });
  OS.css('ckrec', `
  .ckrec h3{margin:0 0 12px;font-size:var(--ck-base-fs)}
  .ckrec-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
  .ckrec-card{border:1px solid #e5e5e5;border-radius:10px;padding:10px;display:flex;flex-direction:column;gap:6px}
  .ckrec-img{height:88px;border-radius:8px;background:#f3f4f6}
  .ckrec-card button{margin-top:4px;height:36px;border:0;border-radius:8px;background:#121212;color:#fff;font-weight:700;cursor:pointer}
  @media(max-width:640px){.ckrec-grid{grid-template-columns:1fr}}
  `);
})();
