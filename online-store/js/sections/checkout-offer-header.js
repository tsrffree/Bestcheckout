/* Checkout Theme · Post-purchase offer header.
   Live Order confirmation settings kept intact; M1 only adds show_confirmation_block. */
(function () {
  if (!window.OS) return;
  const { esc } = OS;
  // Live uses a filled green check chip (not accent-colored stroke).
  const CHECK = '<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.75" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>';

  OS.register('checkout-offer-header', {
    name: 'Order confirmation', icon: 'check',
    schema: [
      // Live groups + fields (Content / Style / Advanced). Do not drop these.
      { sub: 'Content' },
      { key: 'logo_image', label: 'Logo image', control: 'image', default: '', info: 'Leave empty to use the Logo text fallback or store branding.' },
      { key: 'logo_text', label: 'Logo text fallback', control: 'text', default: '', placeholder: 'Store name', info: 'Shown when no Logo image is configured.' },
      { key: 'logo_alignment', label: 'Logo alignment', control: 'select', default: 'left', options: [
        { value: 'left', label: 'Left' }, { value: 'center', label: 'Center' }, { value: 'right', label: 'Right' } ] },
      // M1 additive: hide confirmation copy on offer pages; live fields stay editable below.
      { key: 'show_confirmation_block', label: 'Show confirmation message', control: 'toggle', default: true, refreshPanel: true,
        info: 'Turn off to keep only the logo on offer pages. Confirmation fields below stay available.' },
      { key: 'show_divider', label: 'Show bottom divider', control: 'toggle', default: true, refreshPanel: true,
        info: 'Hairline under the header. Turn off when the next section should sit flush.' },
      { key: 'confirmation_label', label: 'Confirmation prefix', control: 'text', default: 'Confirmation #',
        info: 'The Preview confirmation number is supplied by the system mock.' },
      { key: 'paid_message', label: 'Paid message', control: 'text', default: 'You\u2019ve paid for your order.' },
      { key: 'show_order_link', label: 'Show order confirmation link', control: 'toggle', default: true },
      { key: 'order_link_text', label: 'Order confirmation link text', control: 'text', default: 'View order confirmation',
        visibleWhen: (s) => s.show_order_link !== false },
      { sub: 'Style' },
      { key: 'logo_height', label: 'Logo height', control: 'range', default: 0, min: 0, max: 64, step: 1, unit: 'px', align: 'new',
        info: '0 = style default (current max height).' },
      { key: 'background_color', label: 'Background', control: 'color', default: '#FFFFFF', allowTransparent: true },
      { key: 'text_color', label: 'Text color', control: 'color', default: '#31353C', allowTransparent: true },
      { key: 'accent_color', label: 'Accent color', control: 'color', default: '#2563EB', allowTransparent: true },
      { sub: 'Advanced' },
      { key: 'custom_css', label: 'Custom CSS', control: 'custom_css', default: '' },
    ],
    render(s, blocks, ctx) {
      const offer = ctx.offer || {};
      const store = s.logo_text || offer.storeName || 'Store';
      const align = s.logo_alignment || 'left';
      const logoH = Math.max(0, +s.logo_height || 0);
      const logoSizeStyle = logoH > 0 ? (' style="height:' + logoH + 'px;width:auto;max-height:' + logoH + 'px"') : '';
      const logoSrc = s.logo_image === '/online-store/assets/mock/store-leaf.svg' ? s.logo_image.slice(1) : s.logo_image;
      const logo = logoSrc
        ? '<img class="ckoh-logoimg" src="' + esc(logoSrc) + '" alt="' + esc(store) + '" data-align="' + esc(align) + '"' + logoSizeStyle + '>'
        : '<span class="ckoh-logotxt">' + esc(store) + '</span>';
      const showConfirm = s.show_confirmation_block !== false;
      const prefix = (s.confirmation_label || 'Confirmation #').trim();
      const number = offer.confirmationNumber || '';
      const confirmation = number
        ? (prefix.endsWith('#') ? prefix + number : prefix + ' #' + number)
        : prefix;
      const link = !showConfirm || s.show_order_link === false ? '' :
        '<div class="ckoh-row">' +
          '<span class="ckoh-spacer" aria-hidden="true"></span>' +
          '<a class="ckoh-link" href="#" data-offer-order-link>' + esc(s.order_link_text || 'View order confirmation') + ' <span aria-hidden="true">\u203a</span></a>' +
        '</div>';
      const confirmBlock = showConfirm
        ? '<div class="ckoh-content">' +
            '<div class="ckoh-row"><span class="ckoh-check" aria-hidden="true">' + CHECK + '</span><p class="ckoh-number">' + esc(confirmation) + '</p></div>' +
            '<div class="ckoh-row"><span class="ckoh-spacer" aria-hidden="true"></span><p class="ckoh-paid">' + esc(s.paid_message || 'You\u2019ve paid for your order.') + '</p></div>' +
            link +
          '</div>'
        : '';
      const bgRaw = String(s.background_color == null ? '' : s.background_color).trim();
      // Empty → default white (bgOrTransparent('') === 'transparent' would skip || '#FFFFFF').
      const bg = !bgRaw ? '#FFFFFF' : (bgRaw === 'transparent' ? 'transparent' : bgRaw);
      const style = 'background:' + bg +
        ';color:' + (s.text_color || '#31353C') +
        ';--ckoh-accent:' + (s.accent_color || '#2563EB');
      const css = s.custom_css || '';
      const showDivider = s.show_divider !== false;
      return '<header class="cksec ckoh' + (showConfirm ? '' : ' logo-only') + (showDivider ? '' : ' no-divider') + '" data-logo-alignment="' + esc(align) + '" style="' + style + '">' +
        '<div class="ckoh-in">' +
          '<div class="ckoh-brand">' + logo + '</div>' +
          confirmBlock +
        '</div>' +
        (css ? '<style>' + css + '</style>' : '') +
      '</header>';
    },
    hydrate(el) {
      const link = el.querySelector('[data-offer-order-link]');
      if (link) link.addEventListener('click', (e) => {
        e.preventDefault();
        OS.goCheckoutPage('thankyou');
      });
    },
  });

  OS.css('ck-offer-header', `
  .ckoh{width:100%;box-sizing:border-box;border-bottom:1px solid #e0e1e3}
  .ckoh.no-divider{border-bottom:0}
  .ckoh-in{width:100%;max-width:var(--ck-offer-max,980px);margin:0 auto;padding:16px 28px;box-sizing:border-box;display:flex;flex-direction:column;gap:16px}
  .ckoh.logo-only .ckoh-in{gap:0;padding-bottom:12px}
  .ckoh-brand{display:flex;align-items:center;min-height:24px;min-width:0}
  .ckoh[data-logo-alignment="center"] .ckoh-brand{justify-content:center}
  .ckoh[data-logo-alignment="right"] .ckoh-brand{justify-content:flex-end}
  .ckoh-logoimg{display:block;max-width:min(180px,100%);max-height:32px;height:auto;object-fit:contain;object-position:left center}
  .ckoh[data-logo-alignment="center"] .ckoh-logoimg{object-position:center}
  .ckoh[data-logo-alignment="right"] .ckoh-logoimg{object-position:right center}
  .ckoh-logotxt{font-size:20px;font-weight:700;line-height:1.2;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .ckoh-content{display:flex;flex-direction:column;gap:4px}
  .ckoh-row{display:flex;align-items:center;gap:6px;min-height:21px}
  .ckoh-check,.ckoh-spacer{display:inline-flex;flex:0 0 16px;align-items:center;justify-content:center;width:16px;height:16px;align-self:center}
  .ckoh-check{background:#047857;border-radius:999px;color:#fff}
  .ckoh-check svg{display:block}
  .ckoh-number,.ckoh-paid,.ckoh-link{margin:0;font-size:14px;line-height:21px;font-weight:400}
  .ckoh-paid{font-size:16px;font-weight:600}
  .ckoh-link{color:var(--ckoh-accent,#2563EB);text-decoration:underline}
  .ckpage.mob .ckoh-in{max-width:100%;padding:16px var(--ck-mob-pad,16px)}
  .ckpage.mob .ckoh-logoimg{max-width:min(140px,100%);max-height:28px}
  `);
})();
