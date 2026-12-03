/* Upsell / Downsell · Image. Standalone image with width, alignment, link, and padding. */
(function () {
  if (!window.OS) return;
  const { esc } = OS;

  function num(v, fb) {
    const n = Number(v);
    return (v == null || v === '' || !isFinite(n)) ? fb : n;
  }

  function padCss(s) {
    if (s.padding_more) {
      return num(s.padding_top, 10) + 'px ' + num(s.padding_right, 10) + 'px ' +
        num(s.padding_bottom, 10) + 'px ' + num(s.padding_left, 10) + 'px';
    }
    return num(s.padding, 10) + 'px';
  }

  function hrefOf(s) {
    const type = s.link_type || 'web';
    const raw = String(s.link_url || '').trim();
    if (!raw) return '';
    if (type === 'mailto') return /^mailto:/i.test(raw) ? raw : 'mailto:' + raw;
    if (type === 'tel') return /^tel:/i.test(raw) ? raw : 'tel:' + raw;
    if (type === 'sms') return /^sms:/i.test(raw) ? raw : 'sms:' + raw;
    return raw;
  }

  function urlLabel(s) {
    const type = (s && s.link_type) || 'web';
    if (type === 'mailto') return 'Email';
    if (type === 'tel' || type === 'sms') return 'Phone';
    return 'URL';
  }

  OS.register('checkout-offer-image', {
    name: 'Image', icon: 'layers', align: 'new',
    defaultZone: 'progress',
    schema: [
      { sub: 'Image' },
      { key: 'image', label: 'Image', control: 'image', default: '' },
      { key: 'image', label: 'Image URL', control: 'text', default: '' },
      { key: 'width_auto', label: 'Width auto', control: 'toggle', default: true, refreshPanel: true },
      { key: 'width', label: 'Width', control: 'range', default: 100, min: 1, max: 100, step: 1, unit: '%' },
      { key: 'max_width', label: 'Max width', control: 'number', default: '', allowEmpty: true, min: 1, step: 1, unit: 'px' },
      { key: 'align', label: 'Align', control: 'segmented', default: 'center', options: [
        { value: 'left', label: 'Left' },
        { value: 'center', label: 'Center' },
        { value: 'right', label: 'Right' },
        { value: 'justify', label: 'Justify' },
      ] },
      { key: 'alt', label: 'Alternate text', control: 'text', default: '' },
      { sub: 'Action' },
      { key: 'link_type', label: 'Image link', control: 'select', default: 'web', refreshPanel: true, options: [
        { value: 'web', label: 'Open Website' },
        { value: 'mailto', label: 'Send Email' },
        { value: 'tel', label: 'Call Phone' },
        { value: 'sms', label: 'Send SMS' },
      ] },
      { key: 'link_url', label: urlLabel, control: 'url', default: '' },
      { key: 'link_target', label: 'Target', control: 'select', default: '_blank',
        visibleWhen: (s) => (s.link_type || 'web') === 'web',
        options: [
          { value: '_blank', label: 'New Tab' },
          { value: '_self', label: 'Same Tab' },
        ] },
      { sub: 'General' },
      { key: 'background_color', label: 'Background color', control: 'color', default: 'transparent', allowTransparent: true },
      { key: 'padding_more', label: 'More options', control: 'toggle', default: false, refreshPanel: true },
      { key: 'padding', label: 'Container padding', control: 'range', default: 10, min: 0, max: 80, step: 1, unit: 'px',
        visibleWhen: (s) => !s.padding_more },
      { key: 'padding_top', label: 'Padding top', control: 'range', default: 10, min: 0, max: 80, step: 1, unit: 'px',
        visibleWhen: (s) => !!s.padding_more },
      { key: 'padding_right', label: 'Padding right', control: 'range', default: 10, min: 0, max: 80, step: 1, unit: 'px',
        visibleWhen: (s) => !!s.padding_more },
      { key: 'padding_bottom', label: 'Padding bottom', control: 'range', default: 10, min: 0, max: 80, step: 1, unit: 'px',
        visibleWhen: (s) => !!s.padding_more },
      { key: 'padding_left', label: 'Padding left', control: 'range', default: 10, min: 0, max: 80, step: 1, unit: 'px',
        visibleWhen: (s) => !!s.padding_more },
      { sub: 'Responsive design' },
      { key: 'hide_desktop', label: 'Hide on desktop', control: 'toggle', default: false },
      { key: 'hide_mobile', label: 'Hide on mobile', control: 'toggle', default: false },
    ],
    render(s, _blocks, ctx) {
      const mob = !!(ctx && ctx.mob);
      if (s.hide_desktop && !mob) return '';
      if (s.hide_mobile && mob) return '';
      const src = String(s.image || '').trim();
      const auto = s.width_auto !== false;
      const pct = auto ? 100 : Math.max(1, Math.min(100, num(s.width, 100)));
      const cap = num(s.max_width, 0);
      const size = 'width:' + pct + '%' + (cap > 0 ? ';max-width:' + cap + 'px' : '');
      const align = s.align === 'left' || s.align === 'right' || s.align === 'justify' ? s.align : 'center';
      const href = hrefOf(s);
      const img = src
        ? '<img src="' + esc(src) + '" alt="' + esc(s.alt || '') + '" style="' + (href ? 'width:100%' : size) + '">'
        : '<div class="ckimg-empty">Image</div>';
      const target = (s.link_target === '_self') ? '_self' : '_blank';
      const inner = href
        ? '<a class="ckimg-link"' + (src ? ' style="' + size + ';vertical-align:middle"' : '') + ' href="' + esc(href) + '" target="' + target + '" rel="noopener">' + img + '</a>'
        : img;
      const bg = /^#(?:[\da-f]{3}|[\da-f]{4}|[\da-f]{6}|[\da-f]{8})$/i.test(s.background_color) ? s.background_color : 'transparent';
      return '<section class="cksec ckimg" style="background-color:' + bg + ';padding:' + padCss(s) + ';text-align:' + align + '">' + inner + '</section>';
    },
  });

  OS.css('ckimg', `
  .ckimg{width:100%;box-sizing:border-box}
  .ckimg img{display:inline-block;height:auto;max-width:100%;vertical-align:middle}
  .ckimg-link{display:inline-block;max-width:100%;line-height:0}
  .ckimg-empty{min-height:120px;border:1px dashed #d0d0d0;border-radius:8px;display:grid;place-items:center;color:#888;font-size:13px}
  `);
})();
