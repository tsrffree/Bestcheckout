/* Checkout · Static content (Content PRD §14) — notice / plain / chip·胶囊.
   Path A: same section for WARNING / long copy / capsules.
   Config-only: padding TRBL + raised radius max + font size/weight (no seed custom_css). */
(function () {
  if (!window.OS) return;
  const { esc } = OS;

  const ICONS = {
    check: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="m8.5 12 2.5 2.5 4.5-5"/></svg>',
    info: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg>',
    truck: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="1" y="3" width="15" height="13"/><path d="M16 8h4l3 3v5h-7z"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>',
    shield: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2 4 5v6c0 5 3.5 8.5 8 11 4.5-2.5 8-6 8-11V5z"/></svg>',
    gift: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="8" width="18" height="4"/><path d="M12 8v13M5 12v9h14v-9"/><path d="M12 8S10.5 3 8 3 5 6 7 8M12 8s1.5-5 4-5 3 3 1 5"/></svg>',
    warning: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
  };

  const WEIGHTS = [
    { value: '', label: 'Default' },
    { value: '400', label: '400 · Regular' },
    { value: '500', label: '500 · Medium' },
    { value: '600', label: '600 · Semibold' },
    { value: '700', label: '700 · Bold' },
    { value: '800', label: '800 · Extra bold' },
    { value: '900', label: '900 · Black' },
  ];

  function numOr(v, fb) {
    const n = Number(v);
    return (v == null || v === '' || !isFinite(n)) ? fb : n;
  }

  OS.register('checkout-static-content', {
    name: 'Static content', icon: 'layers',
    switchBoxStyle(s, next) {
      const key = v => v === 'plain' || v === 'plainText' ? 'plainText' : v === 'chip' ? 'chip' : 'notice';
      const from = key(s.content_style), to = key(next);
      if (from === to) return;
      const chip = to === 'chip';
      const defaults = {background_color:chip ? '#F3F4F6' : '#F0F9EB', border_color:chip ? '#E5E7EB' : '#CDEBC8',
        border_radius:chip ? 40 : 8, padding_top:-1,padding_bottom:-1,padding_left:-1,padding_right:-1};
      const saved = s.box_style_overrides ||= {};
      saved[from] = Object.fromEntries(Object.keys(defaults).filter(k => s[k] != null).map(k => [k,s[k]]));
      Object.assign(s,defaults,saved[to]);
    },
    schema: [
      { key: 'content_style', label: 'Content style', control: 'select', default: 'notice',
        coerce: (v) => (v === 'plain' || v === 'card' ? (v === 'card' ? 'notice' : 'plainText') : v),
        options: [
        { value: 'notice', label: 'Notice bar' },
        { value: 'plainText', label: 'Plain text' },
        { value: 'chip', label: 'Chip / capsule' },
      ] },
      { key: 'icon', label: 'Icon', control: 'select', default: 'check', options: [
        { value: 'none', label: 'No icon' }, { value: 'check', label: 'Check' }, { value: 'info', label: 'Info' }, { value: 'warning', label: 'Warning' }, { value: 'truck', label: 'Truck' }, { value: 'shield', label: 'Shield' }, { value: 'gift', label: 'Gift' }, { value: 'custom', label: 'Custom icon' } ] },
      { key: 'icon_image', label: 'Custom icon', control: 'image', default: '', visibleWhen: (s) => s.icon === 'custom' },
      { key: 'heading', label: 'Heading', control: 'richtext', textFormat: 'inline', autoHeight: true, default: '', placeholder: 'Optional heading' },
      { key: 'content', label: 'Content', control: 'richtext', default: '' },
      { key: 'link_text', label: 'Link text', control: 'text', default: '' },
      { key: 'link_url', label: 'Link URL', control: 'url', default: '' },
      { key: 'open_new_tab', label: 'Open in new tab', control: 'toggle', default: true, visibleWhen: (s) => !!s.link_url },
      { key: 'text_alignment', label: 'Text alignment', control: 'select', default: 'left', options: [
        { value: 'left', label: 'Left' }, { value: 'center', label: 'Center' } ] },
      { sub: 'Type' },
      { key: 'heading_font_size', label: 'Heading font size', control: 'range', default: 18, min: 0, max: 40, step: 1, unit: 'px', align: 'new',
        info: 'Defaults to Theme › Typography › Heading font size. Templates may set an explicit size.' },
      { key: 'heading_font_weight', label: 'Heading font weight', control: 'select', default: '', align: 'new', options: WEIGHTS },
      { key: 'font_size', label: 'Font size', control: 'range', default: 0, min: 0, max: 40, step: 1, unit: 'px',
        info: '0 = style default. Applies to content (and heading when content is empty and heading size is unset).' },
      { key: 'font_weight', label: 'Font weight', control: 'select', default: '', options: WEIGHTS },
      { key: 'heading_gap', label: 'Gap below heading', control: 'range', default: -1, min: -1, max: 48, step: 1, unit: 'px', align: 'new',
        info: '−1 = style default. 0 = no gap.' },
      { key: 'section_max_width', label: 'Section max width', control: 'range', default: 0, min: 0, max: 980, step: 1, unit: 'px', align: 'new',
        info: '0 = no max width.' },
      { sub: 'Spacing' },
      { key: 'padding_top', label: 'Padding top', control: 'range', default: -1, min: -1, max: 48, step: 1, unit: 'px',
        info: '−1 = style default.' },
      { key: 'padding_right', label: 'Padding right', control: 'range', default: -1, min: -1, max: 48, step: 1, unit: 'px' },
      { key: 'padding_bottom', label: 'Padding bottom', control: 'range', default: -1, min: -1, max: 48, step: 1, unit: 'px' },
      { key: 'padding_left', label: 'Padding left', control: 'range', default: -1, min: -1, max: 48, step: 1, unit: 'px' },
      { sub: 'Colors' },
      { key: 'background_color', label: 'Background', control: 'color', default: '#F0F9EB', allowTransparent: true },
      { key: 'text_color', label: 'Text color', control: 'color', default: '#1F1F1F', allowTransparent: true },
      { key: 'border_color', label: 'Border color', control: 'color', default: '#CDEBC8', allowTransparent: true },
      { key: 'border_radius', label: 'Border radius', control: 'range', default: 8, min: 0, max: 40, unit: 'px',
        info: 'Max 40px — enough for a full pill on capsule height.' },
      { sub: 'Advanced' },
      { key: 'custom_css', label: 'Custom CSS', control: 'custom_css', default: '',
        info: 'Prefer padding / type / chip style above. Escape hatch only.' },
    ],
    defaults() { return { content: 'Thanks for your order! We\u2019re getting it ready to ship and will email you tracking details as soon as it\u2019s on the way. Need help? Our support team replies within 24 hours.' }; },

    render(s) {
      // Back-compat: card → notice; plainText → plain.
      let style = s.content_style || 'notice';
      if (style === 'card') style = 'notice';
      if (style === 'plainText') style = 'plain';
      if (style === 'chip') { /* capsule */ }
      else if (style !== 'plain') style = 'notice';

      if (!s.heading && !s.content) return '<div class="cksec" style="display:none"></div>';

      let ico = '';
      if (s.icon === 'custom') {
        const img = s.icon_image || s.customIcon;
        if (img) ico = '<span class="cksc-ico cksc-ico-img"><img src="' + esc(img) + '" alt=""></span>';
      } else if (s.icon && s.icon !== 'none') {
        ico = '<span class="cksc-ico">' + (ICONS[s.icon] || ICONS.check) + '</span>';
      }
      const link = (s.link_text && s.link_url)
        ? '<a class="cksc-link" href="' + esc(s.link_url) + '"' + (s.open_new_tab ? ' target="_blank" rel="noopener"' : '') + '>' + esc(s.link_text) + ' ›</a>'
        : '';

      const fs = numOr(s.font_size, 0);
      const fw = String(s.font_weight || '').trim();
      const headFs = numOr(s.heading_font_size, 0);
      const headFw = String(s.heading_font_weight || '').trim();
      const headGapRaw = s.heading_gap;
      const headGap = (headGapRaw == null || headGapRaw === '' || Number(headGapRaw) < 0) ? null : Math.max(0, Number(headGapRaw));
      const typeOnHead = fs > 0 && !s.content && headFs <= 0;
      const headStyle = [];
      const textStyle = ['opacity:1'];
      if (headFs > 0) headStyle.push('font-size:' + headFs + 'px');
      else if (typeOnHead) headStyle.push('font-size:' + fs + 'px');
      if (headFw) headStyle.push('font-weight:' + headFw);
      else if (fw && s.heading) headStyle.push('font-weight:' + fw);
      // Typed heading (explicit size) keeps display ink so body can use a muted text_color.
      if (headFs > 0 && s.heading && s.content) headStyle.push('color:#1F1F1F');
      if (headGap != null) headStyle.push('margin-bottom:' + headGap + 'px');
      if (!typeOnHead && fs > 0) textStyle.push('font-size:' + fs + 'px');
      if (fw) textStyle.push('font-weight:' + fw);
      const headAttr = headStyle.length ? ' style="' + headStyle.join(';') + '"' : '';
      const textAttr = textStyle.length ? ' style="' + textStyle.join(';') + '"' : '';

      const body = '<div class="cksc-body">' +
        (s.heading ? '<div class="cksc-head"' + headAttr + '>' + BSRichText.textMarkup(s, 'heading') + '</div>' : '') +
        (s.content ? '<div class="cksc-text"' + textAttr + '>' + s.content + '</div>' : '') + link + '</div>';

      const boxed = style !== 'plain';
      const defPad = style === 'chip' ? { t: 6, r: 14, b: 6, l: 14 }
        : style === 'plain' ? { t: 0, r: 0, b: 0, l: 0 }
        : { t: 14, r: 16, b: 14, l: 16 };
      const pt = numOr(s.padding_top, defPad.t);
      const pr = numOr(s.padding_right, defPad.r);
      const pb = numOr(s.padding_bottom, defPad.b);
      const pl = numOr(s.padding_left, defPad.l);
      // −1 sentinel from schema “style default”
      const padT = (s.padding_top == null || Number(s.padding_top) < 0) ? defPad.t : pt;
      const padR = (s.padding_right == null || Number(s.padding_right) < 0) ? defPad.r : pr;
      const padB = (s.padding_bottom == null || Number(s.padding_bottom) < 0) ? defPad.b : pb;
      const padL = (s.padding_left == null || Number(s.padding_left) < 0) ? defPad.l : pl;
      const radius = OS.clamp(s.border_radius == null ? (style === 'chip' ? 40 : 8) : s.border_radius, 0, 40, style === 'chip' ? 40 : 8);

      // Empty color must use style default — bgOrTransparent('') === 'transparent' is truthy and
      // would skip `|| fallback`. Explicit "transparent" still allowed.
      const pickBoxColor = (raw, fallback) => {
        const v = String(raw == null ? '' : raw).trim();
        if (!v) return fallback;
        if (v === 'transparent') return 'transparent';
        return v;
      };
      const boxStyle = boxed
        ? 'background:' + pickBoxColor(s.background_color, style === 'chip' ? '#F3F4F6' : '#F0F9EB') +
          ';border:1px solid ' + pickBoxColor(s.border_color, style === 'chip' ? '#E5E7EB' : '#CDEBC8') +
          ';border-radius:' + radius + 'px' +
          ';padding:' + padT + 'px ' + padR + 'px ' + padB + 'px ' + padL + 'px;'
        : ((padT || padR || padB || padL) ? ('padding:' + padT + 'px ' + padR + 'px ' + padB + 'px ' + padL + 'px;') : '');

      const align = (s.text_alignment || s.alignment) === 'center' ? 'center' : 'left';
      const boxExtra = (align === 'center' || style === 'chip' ? 'justify-content:center;' : '') +
        (style === 'chip' ? 'display:inline-flex;max-width:100%;' : '');

      const secMax = Math.max(0, +s.section_max_width || 0);
      const rootExtra = (secMax > 0 ? ';max-width:' + secMax + 'px;width:100%;margin-left:auto;margin-right:auto;box-sizing:border-box' : '');
      return '<div class="cksec cksc cksc-' + style + '" style="color:' + (s.text_color || '#1F1F1F') + ';text-align:' + align +
        (style === 'chip' ? ';display:flex;justify-content:' + (align === 'center' ? 'center' : 'flex-start') : '') +
        rootExtra + '">' +
        '<div class="cksc-box" style="' + boxStyle + boxExtra + '">' + ico + body + '</div>' +
        (s.custom_css ? '<style>' + s.custom_css + '</style>' : '') +
      '</div>';
    },
  });

  OS.css('cksc', `
  .cksc-box{display:flex;gap:12px;align-items:flex-start;box-sizing:border-box}
  .cksc-chip .cksc-box{align-items:center;gap:8px}
  .cksc-ico{flex:none;display:inline-flex;margin-top:1px}
  .cksc-chip .cksc-ico{margin-top:0}
  .cksc-ico-img img{width:22px;height:22px;object-fit:cover;border-radius:6px;display:block}
  .cksc-body{min-width:0;flex:1}
  .cksc-chip .cksc-body{flex:0 1 auto;overflow-wrap:anywhere}
  .cksc-head{font-weight:700;font-size:var(--ck-base-fs);line-height:1.4;margin-bottom:3px}
  .cksc-plain .cksc-head{font-size:24px;font-weight:400;line-height:1;margin:0 0 8px}
  .cksc-text{font-size:var(--ck-small-fs);line-height:1.6;opacity:.92}
  .cksc-plain .cksc-text{font-size:12px;line-height:1.25;opacity:1}
  .cksc-chip .cksc-text{font-size:12px;line-height:1.25;opacity:1}
  .cksc-text p{margin:0 0 6px}.cksc-text p:last-child{margin-bottom:0}
  .cksc-plain .cksc-text p,.cksc-chip .cksc-text p{margin:0}
  /* Semantic accents for richtext seeds (no inline style=; merchants can also Highlight in RTE) */
  .cksc-text mark{background:transparent;color:#DB2777;font-weight:700;padding:0}
  .cksc-text mark.cksc-mark-pink{color:#DB2777}
  .cksc-text mark.cksc-mark-yellow{color:#CA8A04}
  .cksc-text mark.cksc-mark-red{color:#DC2626}
  .cksc-text mark.cksc-mark-blue{color:#2563EB}
  .cksc-link{display:inline-block;margin-top:8px;font-size:var(--ck-small-fs);font-weight:600;color:var(--ck-accent);text-decoration:none}
  .cksc-card .cksc-text{font-size:var(--ck-base-fs)}
  `);
})();
