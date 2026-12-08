/* Checkout · Custom component (live type: dynamic).
   Addable section that binds a published custom component from the store library.
   Prototype mocks the library + a static preview card; it does not compile real
   dynamic source. Multiple instances allowed; draggable / hideable / deletable. */
(function () {
  if (!window.OS) return;
  const { esc } = OS;

  function library() {
    return ((window.OS_DATA || {}).CHECKOUT_DYNAMIC_LIBRARY) || [];
  }
  function findComp(id) {
    return library().find((c) => c.id === id) || null;
  }
  function pageKey(ctx) {
    const p = (ctx && ctx.checkoutPage) || 'checkout';
    return p === 'thank-you' ? 'thankyou' : p;
  }
  function optionsForPage(ctx) {
    const page = pageKey(ctx);
    const published = library().filter((c) => c.published !== false);
    const matched = published.filter((c) => !c.pages || c.pages.indexOf(page) >= 0);
    const opts = [{ value: '', label: 'Select a component' }];
    matched.forEach((c) => opts.push({ value: c.id, label: c.name }));
    return opts;
  }

  OS.register('checkout-dynamic', {
    name: 'Custom component', icon: 'layers',
    defaultZone: 'summary',
    schema: [
      { sub: 'Component source' },
      { tip: 'Recommended: connect and use this component through MCP.' },
      { key: 'componentId', label: 'Component', control: 'select', selectorPresentation: 'dropdown', default: '', required: true,
        options: (values, ctx) => optionsForPage(ctx),
        info: 'Choose a published custom component. Creating or editing component source is a separate flow.' },
      { sub: 'Preview' },
      { key: 'preview_note', label: '', control: 'text', default: '', visibleWhen: () => false },
    ],
    defaults() { return { componentId: '' }; },

    render(s, blocks, ctx) {
      const comp = findComp(s.componentId);
      if (!comp) {
        return '<div class="cksec ckdyn ckdyn-empty">' +
          '<div class="ckdyn-empty-ico">' + (OS.icon ? OS.icon('layers') : '') + '</div>' +
          '<div class="ckdyn-empty-title">Custom component</div>' +
          '<div class="ckdyn-empty-desc">Select a published component in the settings panel.</div>' +
        '</div>';
      }
      const accent = (ctx.tokens && ctx.tokens.colors && ctx.tokens.colors.accent) || 'var(--ck-accent, #1a1a1a)';
      const body = comp.previewHtml
        ? comp.previewHtml
        : ('<div class="ckdyn-card-body">' +
            '<div class="ckdyn-card-name">' + esc(comp.name) + '</div>' +
            (comp.blurb ? '<div class="ckdyn-card-blurb">' + esc(comp.blurb) + '</div>' : '') +
          '</div>');
      return '<div class="cksec ckdyn" style="--ckdyn-accent:' + accent + '">' +
        '<div class="ckdyn-badge">Custom</div>' +
        body +
      '</div>';
    },
  });

  OS.css('ckdyn', `
  .ckdyn{position:relative;border:1px dashed #c8c8c8;border-radius:10px;padding:16px 18px;background:#fafafa}
  .ckdyn-badge{position:absolute;top:10px;right:12px;font-size:10px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:#6b6b6b;background:#eee;border-radius:4px;padding:2px 6px}
  .ckdyn-empty{display:flex;flex-direction:column;align-items:center;text-align:center;gap:6px;padding:28px 16px;color:#6b6b6b}
  .ckdyn-empty-ico{opacity:.45;margin-bottom:4px}
  .ckdyn-empty-title{font-weight:700;font-size:var(--ck-base-fs);color:#1f1f1f}
  .ckdyn-empty-desc{font-size:var(--ck-small-fs);line-height:1.5;max-width:260px}
  .ckdyn-card-body{padding-right:52px}
  .ckdyn-card-name{font-weight:700;font-size:var(--ck-base-fs);margin-bottom:4px;color:#1f1f1f}
  .ckdyn-card-blurb{font-size:var(--ck-small-fs);line-height:1.55;color:#555}
  .ckdyn-trust{display:flex;gap:10px;align-items:center}
  .ckdyn-trust-stars{color:#00b67a;font-weight:700;letter-spacing:1px}
  .ckdyn-strip{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;font-size:var(--ck-small-fs);color:#333}
  .ckdyn-strip span{display:inline-flex;align-items:center;gap:5px}
  .ckdyn-strip i{display:inline-block;width:6px;height:6px;border-radius:50%;background:var(--ckdyn-accent,#1a1a1a)}
  `);
})();
