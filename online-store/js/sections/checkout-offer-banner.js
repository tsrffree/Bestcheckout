/* Upsell · Banner. Documented settings: title, description, collapsible row, button. */
(function () {
  if (!window.OS) return;
  const { esc } = OS;
  OS.register('checkout-offer-banner', {
    name: 'Banner', icon: 'layers',
    defaultZone: 'offer',
    schema: [
      { key: 'title', label: 'Title', control: 'richtext', textFormat: 'inline', autoHeight: true, default: 'You may also like this product' },
      { key: 'description', label: 'Description', control: 'richtext', default: '<p>A short note about this offer.</p>' },
      { key: 'collapsible', label: 'Collapsible description', control: 'toggle', default: true },
      { key: 'show_button', label: 'Display a button', control: 'toggle', default: false },
      { key: 'button_text', label: 'Button text', control: 'text', default: 'Learn more', visibleWhen: (s) => !!s.show_button },
      { key: 'text_color', label: 'Text color', control: 'color', default: '#1f1f1f' },
    ],
    render(s) {
      const desc = s.collapsible
        ? '<details open><summary>' + BSRichText.textMarkup(s, 'title', 'Banner') + '</summary><div class="ckban-desc">' + (s.description || '') + '</div></details>'
        : '<strong>' + BSRichText.textMarkup(s, 'title', 'Banner') + '</strong><div class="ckban-desc">' + (s.description || '') + '</div>';
      const btn = s.show_button ? '<button type="button">' + esc(s.button_text || 'Learn more') + '</button>' : '';
      return '<section class="cksec ckban" style="color:' + esc(s.text_color || '#1f1f1f') + '">' + desc + btn + '</section>';
    },
  });
  OS.css('ckban', `
  .ckban{border:1px solid #e5e5e5;border-radius:10px;padding:12px 14px}
  .ckban summary{cursor:pointer;font-weight:700}
  .ckban-desc{margin-top:8px;font-size:var(--ck-small-fs);line-height:1.5}
  .ckban-desc p{margin:0}
  .ckban button{margin-top:10px;height:36px;padding:0 14px;border:0;border-radius:8px;background:#121212;color:#fff;font-weight:700;cursor:pointer}
  `);
})();
