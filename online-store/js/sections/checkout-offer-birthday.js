/* Upsell · Birthday collector. Collects a birthday on the offer page. */
(function () {
  if (!window.OS) return;
  const { esc } = OS;
  OS.register('checkout-offer-birthday', {
    name: 'Birthday collector', icon: 'layers',
    defaultZone: 'offer',
    schema: [
      { key: 'heading', label: 'Heading', control: 'richtext', textFormat: 'inline', autoHeight: true, default: 'When is your birthday?' },
      { key: 'description', label: 'Description', control: 'richtext', textFormat: 'body', autoHeight: true, default: 'Tell us your birthday so we can send a gift.' },
      { key: 'button_text', label: 'Button text', control: 'text', default: 'Save birthday' },
    ],
    render(s) {
      return '<section class="cksec ckbd">' +
        '<strong>' + BSRichText.textMarkup(s, 'heading', 'When is your birthday?') + '</strong>' +
        '<div class="ckbd-desc">' + BSRichText.textMarkup(s, 'description', '') + '</div>' +
        '<label>Birthday <input type="date"></label>' +
        '<button type="button">' + esc(s.button_text || 'Save birthday') + '</button></section>';
    },
  });
  OS.css('ckbd', `
  .ckbd{border:1px solid #e5e5e5;border-radius:10px;padding:14px;display:flex;flex-direction:column;gap:8px}
  .ckbd-desc,.ckbd-desc p{margin:0;font-size:var(--ck-small-fs);color:#555}
  .ckbd label{font-size:12px;display:flex;flex-direction:column;gap:4px}
  .ckbd input{height:36px;border:1px solid #d9d9d9;border-radius:8px;padding:0 8px}
  .ckbd button{height:36px;border:0;border-radius:8px;background:#121212;color:#fff;font-weight:700;cursor:pointer}
  `);
})();
