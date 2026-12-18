/* BestShopio Admin · Online store / Theme editor — engine + admin-skinned chrome.
   Ported from reference/canvases-share 2 (theme-editor.canvas.tsx model): a 3-snapshot
   deep-equal state machine (theme / savedTheme / publishedTheme), a section/block structure
   tree, a schema-driven right panel, a live storefront preview, and Save/Discard/Publish.
   The EDITOR CHROME (top bar, left tree, right panel) follows the BestShopio admin design
   system (_shared/admin-theme.css tokens); the CENTER preview is faithful to the Cursor
   storefront renderers, which live one-per-file in js/sections/<kind>.js and register via OS.register.
   Chrome (sidebar + header) of the surrounding SPA is injected by ../assets/shell.js; this file
   renders the module body into `root`, and opens the builder as a full-screen overlay. */
(function () {
  const D = window.OS_DATA;
  const SECTIONS = (window.OS_SECTIONS = window.OS_SECTIONS || {});
  let root; // set by the SPA shell router via VIEWS['online-store'].render(el, rest)

  // module base dir (…/online-store/js/) for loading section files
  const MOD_BASE = (function () {
    const s = document.currentScript && document.currentScript.src;
    return s ? s.replace(/app\.js.*$/, '') : 'online-store/js/';
  })();
  const OS_V = String(Date.now()); // per-load cache-bust for section files (always fresh on reload)
  const BC_HOST = !!(window.ROUTE_MODULE && window.ROUTE_MODULE.flows === 'bestcheckout');
  function bcExitQuery() {
    if (!BC_HOST) return '';
    const q = new URLSearchParams((location.hash.split('?')[1] || ''));
    const keep = [];
    if (q.get('editObject') === 'template') keep.push('editObject=template');
    if (q.get('from') === 'bestcheckout' || (ED && ED.exitTo)) keep.push('from=bestcheckout');
    const ret = q.get('return') || ((ED && ED.exitTo && ED.exitTo !== '#/pages') ? ED.exitTo : '');
    if (ret) keep.push('return=' + encodeURIComponent(ret));
    return keep.length ? ('?' + keep.join('&')) : '';
  }
  function checkoutEditorHash(handle, page) {
    if (BC_HOST) {
      const pg = (page && page !== 'checkout') ? page : 'checkout';
      return '#/online-store/edit/' + encodeURIComponent(handle) + '/' + pg + bcExitQuery();
    }
    return '#/checkout/' + encodeURIComponent(handle) + (page && page !== 'checkout' ? '/' + page : '');
  }

  // ------------------------------------------------------------------ helpers
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const clone = (x) => JSON.parse(JSON.stringify(x));
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const h = (html) => { const t = document.createElement('template'); t.innerHTML = String(html).trim(); return t.content.firstElementChild; };
  const clamp = (v, lo, hi, fb) => { v = Number(v); if (!isFinite(v)) return fb == null ? lo : fb; return Math.min(hi, Math.max(lo, v)); };
  const money = (n) => '$' + Number(n || 0).toFixed(2);
  const uid = (p) => (p || 'id') + '-' + Math.random().toString(36).slice(2, 7) + Date.now().toString(36).slice(-3);
  const bgOrTransparent = (v) => (!v || v === 'transparent') ? 'transparent' : v;
  const col = (v, fb) => (v == null || v === '' || v === 'theme') ? fb : v;

  // ------------------------------------------------------------------ icons
  const svg = (p, w) => '<svg viewBox="0 0 24 24" width="' + (w || 16) + '" height="' + (w || 16) + '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + p + '</svg>';
  const I = {
    back: svg('<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>'),
    chev: svg('<path d="m6 9 6 6 6-6"/>', 14),
    chevR: svg('<path d="m9 18 6-6-6-6"/>', 14),
    layers: svg('<path d="m12 2 9 5-9 5-9-5 9-5z"/><path d="m3 12 9 5 9-5"/><path d="m3 17 9 5 9-5"/>'),
    gear: svg('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>'),
    eye: svg('<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/>', 14),
    eyeOff: svg('<path d="M9.9 4.24A9 9 0 0 1 12 4c6 0 10 7 10 7a13 13 0 0 1-1.67 2.18M6.6 6.6A13 13 0 0 0 2 11s4 7 10 7a9 9 0 0 0 4.5-1.2"/><path d="m2 2 20 20"/>', 14),
    clock: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', 15),
    trash: svg('<path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m2 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/>', 14),
    grip: svg('<circle cx="9" cy="5" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="9" cy="19" r="1"/><circle cx="15" cy="5" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="15" cy="19" r="1"/>', 16),
    plus: svg('<path d="M12 5v14M5 12h14"/>', 14),
    plusCircle: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M8 12h8M12 8v8"/></svg>',
    x: svg('<path d="M18 6 6 18M6 6l12 12"/>', 14),
    search: svg('<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>'),
    info: svg('<circle cx="12" cy="12" r="9"/><path d="M12 16v-4M12 8h.01"/>', 14),
    cart: svg('<circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.7 13.4a2 2 0 0 0 2 1.6h9.7a2 2 0 0 0 2-1.6L23 6H6"/>'),
    user: svg('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'),
    menu: svg('<path d="M3 12h18M3 6h18M3 18h18"/>'),
    star: svg('<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z" fill="currentColor" stroke="none"/>', 14),
    play: svg('<path d="M8 5v14l11-7z" fill="currentColor" stroke="none"/>'),
    desktop: svg('<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>', 15),
    mobile: svg('<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>', 15),
    external: svg('<path d="M14 3h7v7"/><path d="m10 14 11-11"/><path d="M21 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5"/>', 15),
    copy: svg('<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>', 15),
    link: svg('<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>', 15),
    more: svg('<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>', 16),
    lock: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="16" r="1"/><rect x="3" y="10" width="18" height="12" rx="2"/><path d="M7 10V7a5 5 0 0 1 10 0v3"/></svg>',
    image: svg('<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-5L5 21"/>', 14),
  };
  const ICON = (n) => I[n] || I.layers;

  // ------------------------------------------------------------------ token / style helpers
  const FONT_SERIF = ['Playfair Display', 'DM Serif Display', 'Georgia'];
  const fontStack = (name) => "'" + name + "', " + (FONT_SERIF.indexOf(name) >= 0 ? 'Georgia, serif' : 'system-ui, -apple-system, sans-serif');
  const fontScale = (t) => ((t && t.typography && t.typography.base_font_size) || 16) / 16;
  const SCALE = { small: 0.85, medium: 1.0, large: 1.2 };
  const headMult = (t) => SCALE[(t && t.typography && t.typography.heading_scale) || 'medium'] || 1;
  const fs = (t, px) => Math.max(8, Math.round(px * fontScale(t)));
  const headingSize = (t, basePx) => Math.max(10, Math.round(basePx * headMult(t) * fontScale(t)));
  const headingFamily = (t) => fontStack((t && t.typography && t.typography.heading_font) || 'Playfair Display');
  const bodyFamily = (t) => fontStack((t && t.typography && t.typography.body_font) || 'Inter');
  const hexAlpha = (hex, a) => { hex = String(hex || '').replace('#', ''); if (hex.length === 3) hex = hex.split('').map((c) => c + c).join(''); const n = parseInt(hex, 16); if (isNaN(n)) return 'rgba(0,0,0,' + a + ')'; return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; };
  function btnStyle(t, opts) {
    opts = opts || {}; const b = (t && t.buttons) || {}; const sec = opts.variant === 'secondary';
    const bw = sec ? (b.button_border_width || 0) : (b.button_border_width || 0);
    let s = 'display:inline-flex;align-items:center;justify-content:center;cursor:pointer;border-style:solid;white-space:nowrap;';
    s += 'background:' + bgOrTransparent(sec ? b.secondary_button_background : b.primary_button_background) + ';';
    s += 'color:' + ((sec ? b.secondary_button_text : b.primary_button_text) || '#fff') + ';';
    s += 'border-width:' + bw + 'px;border-color:' + (bw > 0 ? (b.button_border_color || 'transparent') : 'transparent') + ';';
    s += 'border-radius:' + (b.button_border_radius || 0) + 'px;height:' + (b.button_height || 44) + 'px;padding:0 ' + (b.button_horizontal_padding || 24) + 'px;';
    s += 'text-transform:' + (b.button_text_transform || 'none') + ';font-weight:600;font-size:' + fs(t, 13) + 'px;letter-spacing:.02em;';
    return s;
  }
  function inputStyle(t, opts) {
    opts = opts || {}; const f = (t && t.forms) || {};
    const border = opts.focus ? (f.focus_border_color || '#103635') : (f.input_border_color || '#E5E5E5');
    let s = 'background:' + (f.input_background || '#fff') + ';color:' + (f.input_text || '#1a1a1a') + ';';
    s += 'border:1.5px solid ' + border + ';border-radius:' + (f.input_border_radius || 0) + 'px;';
    s += 'height:' + (f.input_height || 44) + 'px;padding:0 ' + (f.input_horizontal_padding || 16) + 'px;font-size:' + fs(t, 14) + 'px;outline:none;';
    if (opts.focus) s += 'box-shadow:0 0 0 3px ' + hexAlpha(f.focus_border_color || '#103635', .22) + ';';
    return s;
  }
  const layoutRadius = (t, which) => { const l = (t && t.layout) || {}; return (which === 'image' ? l.image_border_radius : l.card_border_radius) || 0; };
  const pick = (a, b) => (a == null ? b : a);
  // shared storefront product card — reads Theme settings › Product cards (with optional per-section overrides)
  function productCard(p, t, opts) {
    opts = opts || {}; const pc = (t && t.product_cards) || {}, c = (t && t.colors) || {};
    const ratio = { portrait: '3/4', square: '1/1', landscape: '4/3' }[opts.ratio || pc.product_image_ratio] || '3/4';
    const fit = pc.product_image_fit || 'cover';
    const align = opts.align || pc.product_card_text_alignment || 'center';
    const titlePx = { small: 13, medium: 14, large: 16 }[pc.product_title_size] || 14;
    const rad = layoutRadius(t, 'card');
    const sale = p.compareAt && p.compareAt > p.price, pct = sale ? Math.round((1 - p.price / p.compareAt) * 100) : 0;
    const saleColor = c.sale_price_color || '#d92d20';
    const badge = (sale && pick(opts.showSaleBadge, pc.show_sale_badge_by_default))
      ? '<span class="oc-badge" style="' + (pc.sale_badge_style === 'outline' ? 'background:transparent;border:1px solid ' + saleColor + ';color:' + saleColor : 'background:' + saleColor + ';color:#fff') + '">-' + pct + '%</span>' : '';
    const quick = pick(opts.showQuickAdd, pc.show_quick_add_by_default) ? '<span class="oc-quick" style="' + btnStyle(t) + ';height:36px;font-size:' + fs(t, 12) + 'px">Quick add</span>' : '';
    const swatches = (pick(opts.showSwatches, pc.show_color_swatches_by_default) && p.swatches) ? '<div class="oc-sw">' + p.swatches.slice(0, 5).map((s) => '<span style="background:' + s + '"></span>').join('') + '</div>' : '';
    const vendor = (pick(opts.showVendor, pc.show_vendor_by_default) && p.vendor) ? '<div class="oc-vendor" style="color:' + (c.secondary_color || '#777') + '">' + esc(p.vendor) + '</div>' : '';
    const rating = (pick(opts.showRating, pc.show_rating_by_default) && p.rating) ? '<div class="oc-rate"><span style="color:#f5b301">' + I.star + '</span>' + p.rating + (p.reviews ? ' <i>(' + p.reviews + ')</i>' : '') + '</div>' : '';
    const price = '<div class="oc-price"><span' + (sale ? ' style="color:' + saleColor + '"' : '') + '>' + money(p.price) + '</span>' + (sale ? '<s>' + money(p.compareAt) + '</s>' : '') + '</div>';
    return '<div class="oc-card" style="text-align:' + align + ';font-family:' + bodyFamily(t) + '">' +
      '<div class="oc-img" style="aspect-ratio:' + ratio + ';border-radius:' + rad + 'px;background-image:url(' + esc(p.image) + ');background-size:' + fit + '">' + badge + quick + '</div>' +
      swatches + vendor + '<div class="oc-title" style="font-size:' + fs(t, titlePx) + 'px;color:' + (c.text_color || '#1a1a1a') + '">' + esc(p.title) + '</div>' + rating + price + '</div>';
  }
  function ckFloat(control, label, cls) {
    return '<label class="ck-float' + (cls ? ' ' + cls : '') + '">' +
      '<span class="ck-float-label">' + esc(label || '') + '</span>' + control + '</label>';
  }
  function wireFloatFields(root) {
    (root || document).querySelectorAll('.ck-float,.ck-fl').forEach((field) => {
      const control = field.querySelector('input,select,textarea');
      if (!control || control.dataset.ckFloatWired) return;
      control.dataset.ckFloatWired = '1';
      const sync = () => field.classList.toggle('has-value', String(control.value || '').length > 0);
      control.addEventListener('input', sync);
      control.addEventListener('change', sync);
      sync();
    });
  }

  // ------------------------------------------------------------------ public API for section files
  const OS = (window.OS = {
    esc, clone, clamp, money, uid, bgOrTransparent, col, h,
    icon: ICON, sample: D.SAMPLE, data: D,
    fs, headingSize, headingFamily, bodyFamily, fontStack, btnStyle, inputStyle, layoutRadius, hexAlpha, pick, productCard,
    ckFloat, wireFloatFields,
    register: function (kind, def) { def.kind = kind; SECTIONS[kind] = def; },
    // Checkout runtime store — buyer-side add-on selections (insurance/VIP tick,
    // upsell checked products + qty), keyed by section id. Held in memory so the
    // shared Order Summary can recompute live. Not a theme edit (never marks dirty).
    ckState: {},
    ckSet: function (id, patch) { OS.ckState[id] = Object.assign({}, OS.ckState[id], patch); },
    ckRecalc: function () { /* assigned by the editor to re-render the canvas */ },
    ckApplyCoupon,
    goCheckoutPage: function (page) { goCheckoutPage(page); },
    css: function (id, text) { if (document.getElementById('oscss-' + id)) return; const st = document.createElement('style'); st.id = 'oscss-' + id; st.textContent = text; document.head.appendChild(st); },
    secSpace: (t, mob) => ((t && t.layout) ? (mob ? t.layout.section_spacing_mobile : t.layout.section_spacing_desktop) : (mob ? 40 : 64)),
    pagePad: (t, mob) => ((t && t.layout) ? (mob ? t.layout.page_horizontal_padding_mobile : t.layout.page_horizontal_padding_desktop) : (mob ? 16 : 40)),
    gridGap: (t, mob) => ((t && t.layout) ? (mob ? t.layout.grid_gap_mobile : t.layout.grid_gap_desktop) : (mob ? 16 : 24)),
    pageWidth: (t) => ((t && t.layout && t.layout.page_width) || 1200),
    // Shopify page-width gutter: max(minPad, (100% - pageWidth) / 2).
    pageGutter: (t, mob, opts) => {
      opts = opts || {};
      const minPad = opts.fullWidth ? (mob ? 16 : 24) : OS.pagePad(t, mob);
      if (opts.fullWidth) return minPad + 'px';
      return 'max(' + minPad + 'px,calc((100% - ' + OS.pageWidth(t) + 'px) / 2))';
    },
    themeColor: (key, fb) => {
      const t = ED && ED.theme ? (isCheckout() ? ED.theme.checkout.settings : ED.theme.settings) : null;
      const c = (t && t.colors) || t || {};
      return (c && c[key]) || fb || '';
    },
    themeHeadingSize: (fb) => {
      const t = ED && ED.theme ? (isCheckout() ? ED.theme.checkout.settings : ED.theme.settings) : null;
      const ty = (t && t.typography) || {};
      const n = Number(ty.heading_font_size);
      if (Number.isFinite(n) && n > 0) return Math.round(n);
      return fb != null ? fb : 18;
    },
    // BestCheckout page-library presets still ship older checkout-* sections that
    // read these checkout-surface tokens. Keep them on the shared OS so those
    // cards do not crash after the Theme engine overlay.
    ckPad: (t, mob) => {
      const v = (t && t.checkout && t.checkout.padding_horizontal != null) ? t.checkout.padding_horizontal : OS.pagePad(t, mob);
      return mob ? Math.min(v, 20) : v;
    },
    ckGap: (t) => ((t && t.checkout && t.checkout.section_spacing != null) ? t.checkout.section_spacing : 18),
    ckWidth: (t) => (((t && t.checkout && t.checkout.content_width) === 'comfortable') ? 1200 : 980),
  });

  // ------------------------------------------------------------------ section loader
  let _sectionsP = null;
  function ensureSections() {
    if (_sectionsP) return _sectionsP;
    const kinds = ['announcement-bar', 'header', 'footer', 'collection-banner', 'collection-list', 'collection-page', 'list-collections',
      'checkout-header', 'checkout-offer-header', 'checkout-offer-progress', 'checkout-offer-video', 'checkout-offer-image', 'checkout-offer-divider', 'checkout-offer-product', 'checkout-multi-offer', 'checkout-offer-actions',
      'checkout-express', 'checkout-contact', 'checkout-shipping-info', 'checkout-shipping-method',
      'checkout-payment', 'checkout-cta', 'checkout-order-summary', 'checkout-order-summary-bar', 'checkout-policy-links',
      'checkout-product-upsell', 'checkout-shipping-insurance', 'checkout-add-tip', 'checkout-vip-club',
      'checkout-countdown', 'checkout-payment-icons', 'checkout-trust-badges', 'checkout-trustpilot',
      'checkout-review-card', 'checkout-testimonials', 'checkout-fb-comments', 'checkout-static-content', 'media-with-text', 'checkout-dynamic', 'checkout-footer',
      'thankyou-order-status', 'thankyou-order-details', 'thankyou-continue-shopping', 'thankyou-contact-us',
      'checkout-urgency', 'checkout-trust', 'checkout-summary', 'checkout-postpurchase', 'checkout-tracking',
      'checkout-rating', 'checkout-confirm', 'checkout-bundle', 'checkout-endorsement', 'checkout-addon', 'checkout-guarantee'];
    D.CATALOG.forEach((g) => g.entries.forEach((e) => { if (e.kind && kinds.indexOf(e.kind) < 0) kinds.push(e.kind); }));
    // Product blocks must load before checkout-offer-product registers kinds.
    _sectionsP = loadScript(MOD_BASE + 'sections/checkout-offer-product-blocks.js?v=' + OS_V)
      .catch(() => { /* blocks file missing — Product falls back to flat schema */ })
      .then(() => Promise.all(kinds.map((k) => loadScript(MOD_BASE + 'sections/' + k + '.js?v=' + OS_V).catch(() => { /* not yet ported — skip */ }))));
    return _sectionsP;
  }
  function loadScript(src) {
    return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('load ' + src)); document.body.appendChild(s); });
  }

  // ------------------------------------------------------------------ toast
  function toast(msg, kind) {
    const t = document.createElement('div');
    t.className = 'os-toast' + (kind === 'err' ? ' err' : '');
    t.innerHTML = '<i></i>' + esc(msg);
    document.body.appendChild(t); setTimeout(() => t.remove(), 2400);
  }

  // ==========================================================================
  //  STATE  (3 snapshots + UI state, mirrors theme-editor.canvas)
  // ==========================================================================
  let ED = null;
  const PREVIEW_STORAGE_KEY = 'bestshopio-theme-preview-snapshots-v3';
  const MERCHANT_PREVIEW_TTL_MS = 30 * 24 * 60 * 60 * 1000;
  const PREVIEW_TOMBSTONE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
  let ACTIVE_PREVIEW = null;
  let ACTIVE_PREVIEW_EXPIRY_TIMER = null;
  let ACTIVE_PREVIEW_BAR_HIDDEN = false;

  function previewStore() {
    try {
      const parsed = JSON.parse(localStorage.getItem(PREVIEW_STORAGE_KEY) || '{}');
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
    } catch (e) { return {}; }
  }
  function writePreviewStore(store) {
    try { localStorage.setItem(PREVIEW_STORAGE_KEY, JSON.stringify(store)); return true; }
    catch (e) { toast('Preview could not be created. Browser storage is unavailable.', 'err'); return false; }
  }
  function prunePreviewStore(store) {
    const now = Date.now();
    Object.keys(store).forEach((id) => {
      const item = store[id];
      if (!item || item.version !== 3 || !item.merchantExpiresAt) { delete store[id]; return; }
      if (item.merchantExpiresAt > now) return;
      if (!item.tombstoneUntil || item.tombstoneUntil <= now) { delete store[id]; return; }
      // Keep a compact terminal record so repeated visits remain "expired", not "not found".
      if (item.theme) {
        store[id] = {
          version: 3, id: item.id, editorHash: item.editorHash,
          merchantExpiresAt: item.merchantExpiresAt, tombstoneUntil: item.tombstoneUntil,
          expired: true,
        };
      }
    });
    return store;
  }
  function newPreviewId() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') {
      return window.crypto.randomUUID().replace(/-/g, '').slice(0, 20);
    }
    return uid('preview').replace(/[^a-z0-9]/gi, '') + Math.random().toString(36).slice(2, 10);
  }
  function previewUrl(id) {
    // Production-like store domain + query params. Prototype keeps the current path/hash SPA.
    const url = new URL(location.href.split('#')[0], location.origin);
    ['preview_id', 'preview_token', 'store', 'new'].forEach((key) => url.searchParams.delete(key));
    url.searchParams.set('preview_id', id || '');
    url.hash = '#/online-store';
    return url.toString();
  }
  function editorHashForState() {
    if (isCheckout()) return checkoutEditorHash(ED.meta.handle, ED.checkoutPage);
    return '#/online-store/edit/' + encodeURIComponent(ED.meta.handle);
  }
  function previewSourceForSavedState() {
    return hasDraft() ? 'saved' : 'published';
  }
  function createPreviewSnapshot() {
    const now = Date.now();
    const snapshot = {
      version: 3,
      id: newPreviewId(),
      themeHandle: ED.meta.handle,
      themeName: ED.savedTheme.name || ED.meta.title || 'Theme',
      source: previewSourceForSavedState(),
      surface: ED.surface,
      currentPage: ED.currentPage,
      checkoutPage: ED.checkoutPage,
      tplSel: clone(ED.tplSel || {}),
      ckTplSel: clone(ED.ckTplSel || {}),
      previewSel: clone(ED.previewSel || {}),
      resourceContext: isResourcePage() ? { pageType: ED.currentPage, resource: clone(previewResource()) } : null,
      device: ED.device,
      // Merchant preview deliberately excludes unsaved editor changes.
      theme: clone(ED.savedTheme),
      editorHash: editorHashForState(),
      createdAt: now,
      merchantExpiresAt: now + MERCHANT_PREVIEW_TTL_MS,
      tombstoneUntil: now + MERCHANT_PREVIEW_TTL_MS + PREVIEW_TOMBSTONE_TTL_MS,
    };
    const store = prunePreviewStore(previewStore());
    store[snapshot.id] = snapshot;
    return writePreviewStore(store) ? snapshot : null;
  }
  function resolvePreviewSnapshot(id) {
    const now = Date.now();
    const store = prunePreviewStore(previewStore());
    const snapshot = store[id];
    if (!snapshot) return { error: 'missing' };
    if (snapshot.expired || snapshot.merchantExpiresAt <= now) {
      return { error: 'expired', editorHash: snapshot.editorHash };
    }
    if (snapshot.version !== 3 || !snapshot.theme || !snapshot.theme.templates ||
        !snapshot.theme.checkout || !snapshot.theme.checkout.templates) return { error: 'missing' };
    return { snapshot };
  }

  function buildSettingsDefaults() { return groupDefaults(D.SETTINGS_GROUPS); }
  function buildCkSettingsDefaults() { return groupDefaults(D.CHECKOUT_SETTINGS_GROUPS || []); }
  function groupDefaults(groups) {
    const out = {};
    groups.forEach((g) => { out[g.key] = {}; g.fields.forEach((f) => { if (f.key) out[g.key][f.key] = f.default; }); });
    return out;
  }
  function defForKind(kind) { return SECTIONS[kind]; }
  function resolveSchema(schema, ctx) {
    if (typeof schema === 'function') {
      try { schema = schema(ctx); } catch (e) { schema = []; }
    }
    return Array.isArray(schema) ? schema : [];
  }
  function schemaDefaults(schema) { const o = {}; resolveSchema(schema).forEach((f) => { if (f.key && !f.previewOnly) o[f.key] = f.default; }); return o; }
  function sectionDefaults(def) { return Object.assign({}, def ? schemaDefaults(def.schema) : {}, (def && def.defaults) ? def.defaults() : {}); }
  function blockDefaults(bd) { return Object.assign({}, bd ? schemaDefaults(bd.fields) : {}, (bd && bd.defaults) ? bd.defaults() : {}); }
  function normalizeSectionSettings(def, settings) {
    resolveSchema(def && def.schema).forEach((field) => {
      if (field.control === 'ordered_variants' && Array.isArray(settings[field.key])) {
        settings[field.key] = settings[field.key].map((ref) => {
          const info = variantRefInfo(ref); return info && info.ref;
        }).filter(Boolean);
      }
      if (field.control === 'product_mappings' && Array.isArray(settings[field.key])) {
        settings[field.key] = settings[field.key].map((mapping) => {
          const normalized = Object.assign({}, mapping, {
            purchasedVariantIds: mappingPurchasedVariantRefs(mapping),
            recommendedProductIds: (mapping.recommendedProductIds || []).map((ref) => {
              const info = variantRefInfo(ref); return info && info.ref;
            }).filter(Boolean),
          });
          delete normalized.purchasedProductId;
          return normalized;
        });
      }
    });
    return settings;
  }
  function matGlobal(kind, seed) {
    const def = defForKind(kind); seed = seed || {};
    const inst = { kind, hidden: !!seed.hidden, settings: Object.assign(sectionDefaults(def), seed.settings || {}) };
    if (def && def.blocks) {
      const seedBlocks = Array.isArray(seed.blocks) && seed.blocks.length ? seed.blocks : null;
      inst.blocks = seedBlocks ? seedBlocks.map((b) => matBlock(def, b)) : (def.defaultBlocks ? def.defaultBlocks() : []);
    }
    return inst;
  }
  function matBlock(def, seed) {
    const bd = blockDef(def, seed.kind);
    const seedSettings = seed.settings || {};
    const settings = Object.assign(blockDefaults(bd), seedSettings);
    if (def === defForKind('checkout-order-summary') && seed.settings?.label == null && seed.settings?.row_label != null) settings.label = seed.settings.row_label;
    if (def === defForKind('checkout-offer-product') && ['accept', 'decline'].includes(seed.kind)) {
      const key = seed.kind + '_width';
      if (seed.settings?.[key] == null) delete settings[key];
    }
    if (def === defForKind('checkout-offer-product') && seed.kind === 'price_breakdown') stripOfferFees(settings);
    // Title / media heading: unset or 0 → Theme heading size; explicit template seeds win.
    if (def === defForKind('checkout-offer-product') && seed.kind === 'title' && !(Number(seedSettings.title_size) > 0)) {
      settings.title_size = OS.themeHeadingSize(18);
    }
    if (def === defForKind('media-with-text') && (seed.kind === 'image' || !seed.kind)) {
      const hs = settings.heading_size;
      if (!Object.prototype.hasOwnProperty.call(seedSettings, 'heading_size') || hs == null || hs === '' || Number(hs) === 0) {
        settings.heading_size = OS.themeHeadingSize(18);
      }
    }
    return { id: seed.id || uid('blk'), kind: seed.kind, hidden: !!seed.hidden, settings };
  }
  function blockKinds(def, ctx) {
    const kinds = def?.blocks?.kinds;
    return typeof kinds === 'function' ? kinds(ctx) : kinds;
  }
  function blockDef(def, blockKind, ctx) {
    if (!def || !def.blocks) return null;
    if (def.blocks.kinds) return blockKinds(def, ctx)?.[blockKind] || null;
    return def.blocks; // single homogeneous block type
  }
  function matSection(seed, preserveEmptyProduct) {
    const def = defForKind(seed.kind);
    let blocks = [];
    if (def && def.blocks) {
      const seedBlocks = Array.isArray(seed.blocks) && (seed.blocks.length || (preserveEmptyProduct === true && seed.kind === 'checkout-offer-product')) ? seed.blocks : null;
      // Retired Product Liquid is opaque historical data, not an editable block.
      blocks = seedBlocks ? seedBlocks.map((b) => seed.kind === 'checkout-offer-product' && b.kind === 'liquid' ? clone(b) : matBlock(def, b)) : (def.defaultBlocks ? def.defaultBlocks() : []);
      if (!seedBlocks && seed.kind === 'checkout-offer-product') {
        const title = blocks.find(b => b.kind === 'title');
        if (title) title.settings = matBlock(def, title).settings;
        const price = blocks.find(b => b.kind === 'price');
        if (price) price.settings = Object.assign(blockDefaults(blockDef(def,'price')),price.settings);
      }
    }
    const seedSettings = seed.kind === 'checkout-offer-image' && def?.migrateImageSettings
      ? def.migrateImageSettings(seed.settings) : seed.settings;
    const settings = normalizeSectionSettings(def, Object.assign(sectionDefaults(def), seedSettings || {}));
    if (seed.kind === 'checkout-offer-video') {
      const legacyPx = { small: 14, medium: 18, large: 24, 'extra-large': 32 };
      const hs = settings.heading_size;
      if (legacyPx[hs] != null) settings.heading_size = legacyPx[hs];
      else if (hs == null || hs === '' || Number(hs) === 0) settings.heading_size = OS.themeHeadingSize(18);
    }
    if (seed.kind === 'checkout-static-content') {
      const seedHs = (seed.settings || {}).heading_font_size;
      // Explicit template sizes (e.g. offer-library 30/38/28) stay; unset/0 → Theme heading.
      if (seedHs == null || seedHs === '' || Number(seedHs) === 0) {
        // A heading-only legacy section may have sized the heading via Font size.
        settings.heading_font_size = settings.heading && !settings.content && Number(settings.font_size) > 0
          ? settings.font_size : OS.themeHeadingSize(18);
      }
    }
    if (['checkout-offer-accept', 'checkout-offer-decline'].includes(seed.kind) && seed.settings) {
      const action = seed.kind === 'checkout-offer-accept' ? 'accept' : 'decline';
      [action + '_width', 'require_second_click_' + action, 'show_payment_note', 'atc_shape', 'atc_icon'].forEach(key => {
        if (seed.settings[key] == null) delete settings[key];
      });
    }
    if (seed.kind === 'checkout-offer-product') {
      const original = Array.isArray(seed.blocks) ? seed.blocks : [];
      const explicit = readOfferFees(seed.settings,original.find(b=>b?.kind==='price_breakdown')?.settings);
      // Only a genuinely new Product gets the fallback block's fee defaults.
      const fees = !Array.isArray(seed.blocks) && !Object.keys(explicit).length
        ? readOfferFees(null,blocks.find(b=>b.kind==='price_breakdown')?.settings) : explicit;
      storeOfferFees(settings,fees);
      blocks.filter(b=>b.kind==='price_breakdown').forEach(b=>stripOfferFees(b.settings));
    }
    const inst = { id: seed.id || uid('sec'), kind: seed.kind, hidden: !!seed.hidden, settings, blocks };
    if (seed.zone) inst.zone = seed.zone;
    return inst;
  }
  // Quote data belongs to Product. The optional display block projects these
  // fields into its existing panel without owning or serializing a second copy.
  const feeKeys = ['shipping_mode','shipping_amount','shipping_line_name'];
  function stripOfferFees(settings) {
    feeKeys.forEach(k=>delete settings[k]);
  }
  function readOfferFees(settings,...sources) {
    if (settings?.offer_shipping) return {...settings.offer_shipping};
    const fees = {};
    for (const src of [settings,...sources]) for (const k of feeKeys) if (src?.[k] != null) fees[k]=src[k];
    return fees;
  }
  function storeOfferFees(settings,fees) {
    stripOfferFees(settings);
    if (Object.keys(fees).length) settings.offer_shipping=fees;
  }
  const priceDiscountKeys = ['discount_type', 'discount_value', 'discount_name', 'apply_discount'];
  function movePriceDiscount(from, to) {
    for (const key of priceDiscountKeys) {
      if (!Object.hasOwn(from,key)) continue;
      if (!Object.hasOwn(to,key)) to[key] = from[key];
      delete from[key];
    }
  }
  // The old flat Offer and Product shared a kind. Candidate lists alone
  // are not evidence: a single Product can also rank multiple candidates.
  function restoreLegacyMultiOffers(sections) {
    if (!Array.isArray(sections)) return;
    for (const node of sections) {
      if (node?.kind !== 'checkout-offer-product') continue;
      const s = node.settings || {};
      const cap = Number(s.maximum_products);
      if (!Number.isInteger(cap) || cap < 2 || cap > 10 ||
          (node.blocks != null && (!Array.isArray(node.blocks) || node.blocks.length)) ||
          Object.hasOwn(s,'product_chrome') || Object.hasOwn(s,'offer_shipping')) continue;
      node.kind = 'checkout-multi-offer';
    }
  }
  function offerMigrationConflict(sections) {
    if (!Array.isArray(sections)) return false;
    const pages = sections.filter(s => s && s.kind === 'checkout-offer-price-breakdown');
    if (pages.length > 1) return true;
    return sections.filter(s => s && s.kind === 'checkout-offer-product').some((p, i) => {
      const priceOwner = (p.blocks || []).find(b => b?.kind === 'price')?.settings;
      if (priceDiscountKeys.some(k => priceOwner && Object.hasOwn(priceOwner,k) && Object.hasOwn(p.settings || {},k) &&
        priceOwner[k] !== p.settings[k] && !(k === 'discount_value' && priceOwner[k] !== '' && p.settings[k] !== '' &&
        Number(priceOwner[k]) === Number(p.settings[k])))) return true;
      const blocks = (p.blocks || []).filter(b => b && ['shipping', 'price_breakdown'].includes(b.kind));
      if (blocks.filter(b => b.kind === 'price_breakdown').length > 1) return true;
      const shipping = blocks.filter(b => b.kind === 'shipping');
      const price = blocks.find(b => b.kind === 'price_breakdown');
      const pageSettings = i === 0 && pages[0] && pages[0].settings;
      return ['shipping_mode', 'shipping_amount', 'shipping_line_name'].some(k => {
        const differs = sources => new Set(sources.filter(s => s && s[k] != null).map(s =>
          k === 'shipping_amount' && String(s[k]).trim() && Number.isFinite(Number(s[k])) ? Number(s[k]) : s[k])).size > 1;
        const oldShipping = shipping.map(b => b.settings);
        const current = price && price.settings;
        // Product flat keys were also materialized as schema defaults in old
        // snapshots. A block's explicit value takes precedence over this mirror.
        return differs(oldShipping) || differs([current,pageSettings]);
      });
    });
  }
  function migrateOfferSections(sections) {
    if (!Array.isArray(sections) || !sections.length) return sections;
    restoreLegacyMultiOffers(sections);
    if (offerMigrationConflict(sections)) return sections;
    const products = sections.filter((s) => s && s.kind === 'checkout-offer-product');
    products.forEach((product, index) => {
      const blocks = Array.isArray(product.blocks) ? product.blocks : [];
      const price = blocks.find(b => b?.kind === 'price');
      if (price) {
        const values = price.settings ||= {};
        if (priceDiscountKeys.some(k => Object.hasOwn(product.settings || {},k)) && !Object.hasOwn(values,'show_saving')) {
          values.show_saving = values.show_savings ?? product.settings.show_savings ?? false;
        }
        movePriceDiscount(product.settings || {},values);
      }
      const shipping = blocks.find((b) => b && b.kind === 'shipping');
      let breakdown = blocks.find((b) => b && b.kind === 'price_breakdown');
      const oldIndex = index === 0 ? sections.findIndex((s) => s && s.kind === 'checkout-offer-price-breakdown') : -1;
      const old = sections[oldIndex];
      const fees = readOfferFees(product.settings,...blocks.filter(b=>b?.kind==='shipping').map(b=>b.settings),old?.settings,breakdown?.settings);
      const migrated = {};
      ['show_breakdown', 'show_extra', 'show_free_shipping', 'alignment', 'position'].forEach((k) => {
        if (old && old.settings && old.settings[k] !== undefined) migrated[k] = old.settings[k];
      });
      product.blocks = blocks.filter((b) => b?.kind !== 'shipping');
      if (breakdown) {
        breakdown.settings = Object.assign({}, migrated, breakdown.settings);
        stripOfferFees(breakdown.settings);
        if (old && old.hidden) breakdown.hidden = true;
      } else if (old || (shipping && Object.keys(fees).length)) {
        breakdown = matBlock(defForKind('checkout-offer-product'), { id: old && old.id, kind: 'price_breakdown', hidden: !!(old && old.hidden), settings: Object.assign({ show_breakdown: !!old }, migrated) });
        const accept = product.blocks.findIndex((b) => b && b.kind === 'accept');
        product.blocks.splice(migrated.position === 'bottom' || accept < 0 ? product.blocks.length : accept, 0, breakdown);
      }
      if (product.settings || Object.keys(fees).length) storeOfferFees(product.settings ||= {}, fees);
      if (old) sections.splice(oldIndex, 1);
    });
    return sections;
  }
  OS.migrateOfferSections = migrateOfferSections;
  function materializeOfferSections(seeds) {
    const copy = clone(seeds);
    restoreLegacyMultiOffers(copy);
    copy.forEach(seed => {
      if (seed.kind === 'checkout-offer-product' && !Array.isArray(seed.blocks)) {
        const explicit = readOfferFees(seed.settings);
        if (Object.keys(explicit).length) storeOfferFees(seed.settings,explicit);
        seed.blocks = defForKind(seed.kind).defaultBlocks();
      }
    });
    return migrateOfferSections(copy).map(seed => matSection(seed, true));
  }
  function materialize() {
    const T = D.DEFAULT_THEME;
    const theme = {
      name: T.name,
      announcement: matGlobal('announcement-bar', T.announcement),
      header: matGlobal('header', T.header),
      footer: matGlobal('footer', T.footer),
      settings: buildSettingsDefaults(),
      templates: {},
    };
    // Multi-template: each page type materialises a `list` of named templates; each
    // template's section seeds run through matSection (auto-assigning ids when absent).
    Object.keys(T.templates).forEach((pg) => {
      theme.templates[pg] = { list: T.templates[pg].list.map((t) => ({
        id: t.id, name: t.name, assigned: t.assigned, basedOn: t.basedOn, isDefault: t.isDefault || t.id === 'default',
        assignedResourceIds: (t.assignedResourceIds || []).slice(),
        sections: (t.sections || []).map(matSection),
      })) };
    });
    // Checkout theme is its own environment: ONE shared settings object + four multi-template
    // page types (Checkout / Upsell / Downsell / Thank you), each a `list` mirroring the
    // online-store types.
    const ckBase = {
      checkout: (D.CHECKOUT_TEMPLATE && D.CHECKOUT_TEMPLATE.sections) || [],
      thankyou: (D.THANKYOU_TEMPLATE && D.THANKYOU_TEMPLATE.sections) || [],
      upsell: (D.UPSELL_TEMPLATE && D.UPSELL_TEMPLATE.sections) || [],
      downsell: (D.DOWNSELL_TEMPLATE && D.DOWNSELL_TEMPLATE.sections) || [],
    };
    const ckTemplates = {};
    Object.keys(D.CHECKOUT_TEMPLATE_SETS || {}).forEach((pt) => {
      ckTemplates[pt] = { list: (D.CHECKOUT_TEMPLATE_SETS[pt] || []).map((s) => ({
        id: s.id, name: s.name, isDefault: !!s.isDefault, basedOn: s.basedOn,
        previewOrderScenario: s.previewOrderScenario,
        library: !!s.library,
        fidelity: s.fidelity || '',
        sections: materializeOfferSections((s.library && ['upsell','downsell'].includes(pt) && window.BC_OFFER_LIBRARY?.sectionsFor(s.id,pt)) || (s.sections && s.sections.length ? s.sections : (ckBase[pt] || []))),
      })) };
    });
    // Post-purchase pages are always editable in Theme Editor (live has no on/off switch here).
    theme.checkout = { postPurchaseEnabled: true, settings: buildCkSettingsDefaults(), templates: ckTemplates };
    return theme;
  }

  function startEditor(handle) {
    const themeMeta = D.THEMES.find((t) => t.handle === handle) || D.THEMES[0];
    const base = materialize();
    ED = {
      meta: themeMeta,
      theme: base,
      savedTheme: clone(base),
      publishedTheme: clone(base),
      surface: 'online-store',         // 'online-store' | 'checkout'
      checkoutPage: 'checkout',
      currentPage: 'home',
      tplSel: {},                      // { [pageType]: templateId } — active online-store template per type
      ckTplSel: {},                    // { checkout|upsell|downsell|thankyou: templateId } — active checkout template per type
      previewSel: {},                  // { product|collection: resourceId } — preview only; never persisted
      device: 'desktop',
      fullPreview: false,              // editor chrome collapsed; canvas still reflects unsaved working state
      previewOnly: false,              // buyer-only snapshot route; disables editor selection affordances
      previewControls: true,           // Shopify-style inspector affordances over the live preview
      leftMode: 'sections',            // 'sections' | 'settings'
      selection: { kind: 'header' },   // announcement|header|footer | {kind:'section',sectionId} | {kind:'block',sectionId,blockId}
      expand: { header: true, template: true, footer: true },
      sectionExpand: {},
      busy: null,                      // 'saving' | 'publishing' | 'discarding' | null
      settingsExpand: settingsExpandInit(),
      exitTo: null,
    };
    // Seed order + shipping discount codes so the Checkout Order Summary demonstrates
    // Shopify-style grouped discount details out of the box (buyer runtime state only).
    OS.ckState = {};
    const seeds = ((D.CHECKOUT_MOCK || {}).coupons || {});
    OS.ckState['ck-coupons'] = ['WELCOME5', 'FREESHIP'].map((code) => {
      const seed = seeds[code] || {};
      const product = +seed.product || 0, order = +seed.order || 0, shipping = +seed.shipping || 0;
      return { code, product, order, shipping, amount: product + order + shipping };
    }).filter((item) => item.amount > 0);
  }
  function settingsExpandInit() { const o = {}; D.SETTINGS_GROUPS.forEach((g) => { o[g.key] = !!g.open; }); (D.CHECKOUT_SETTINGS_GROUPS || []).forEach((g) => { o['ck:' + g.key] = !!g.open; }); return o; }

  // derived
  const isCheckout = () => ED.surface === 'checkout';
  // Commerce (transaction-enhancement) components are the addable / draggable / deletable
  // exception inside the otherwise-locked Checkout skeleton (Commerce PRD §3, §14.1).
  const CK_COMMERCE = (D.CHECKOUT_COMMERCE || []).map((e) => e.kind);
  const isCheckoutCommerce = (kind) => CK_COMMERCE.indexOf(kind) >= 0;
  // Content & trust components (Content PRD §2) — the third addable group. Like commerce
  // components they can be added / hidden / deleted / dragged, but they never affect order
  // totals and most carry their own Section + Block lists.
  const CK_CONTENT = (D.CHECKOUT_CONTENT || []).map((e) => e.kind);
  const isCheckoutContent = (kind) => CK_CONTENT.indexOf(kind) >= 0 ||
    (isOfferPage() && (kind === 'checkout-offer-accept' || kind === 'checkout-offer-decline'));
  const isCheckoutAddTip = (kind) => kind === 'checkout-add-tip';
  const isCheckoutAddable = (kind) => isCheckoutCommerce(kind) || isCheckoutContent(kind) || isCheckoutAddTip(kind);
  const isSingletonKind = (kind) => { const d = SECTIONS[kind]; return !!(d && d.singleton); };
  // Active insertion-zone/catalog set. Offer pages reuse Checkout content/trust components
  // but intentionally exclude the three cart-mutating commerce boosters.
  const isOfferPage = () => isUpsell() || isDownsell();
  // Page-structure skeleton (live Checkout + Thank you): section hide/delete/re-add,
  // not zone-draggable. Order Summary is all-or-nothing — section present ⇒ blocks locked.
  const CK_STRUCTURE_KINDS = [
    'checkout-header', 'checkout-order-summary-bar', 'checkout-express', 'checkout-contact',
    'checkout-shipping-info', 'checkout-shipping-method', 'checkout-payment', 'checkout-cta',
    'checkout-order-summary', 'checkout-policy-links',
  ];
  const TY_STRUCTURE_KINDS = [
    'checkout-header', 'thankyou-order-status', 'thankyou-order-details',
    'thankyou-contact-us', 'thankyou-continue-shopping', 'checkout-order-summary',
    'checkout-policy-links',
  ];
  const structureKinds = () => isThankyou() ? TY_STRUCTURE_KINDS : CK_STRUCTURE_KINDS;
  const isCheckoutStructure = (kind) => !isOfferPage() && structureKinds().indexOf(kind) >= 0;
  const isOrderSummaryLockedBlocks = (kind) => kind === 'checkout-order-summary';
  // Live: structure / offer-core / addable sections can be removed; Order Summary blocks cannot.
  const canRemoveSection = (s) => {
    if (!s) return false;
    if (!isCheckout()) return true;
    return isCheckoutAddable(s.kind) || isCheckoutStructure(s.kind) || isOfferCore(s.kind);
  };
  // Upsell/Downsell page-structure sections: unlocked (hide/delete/re-add). Canvas still
  // places them by kind, so they are not zone-draggable like content components.
  const PRODUCT_CARD = 'checkout-offer-product', MULTI_OFFER = 'checkout-multi-offer';
  const isProductComponent = kind => kind === PRODUCT_CARD || kind === MULTI_OFFER;
  const OFFER_CORE_KINDS = ['checkout-offer-header', 'checkout-offer-progress', PRODUCT_CARD, MULTI_OFFER, 'checkout-policy-links'];
  const isOfferCore = (kind) => isOfferPage() && OFFER_CORE_KINDS.indexOf(kind) >= 0;
  const ckZones = () => isThankyou() ? (D.THANKYOU_ZONES || [])
    : isOfferPage() ? (D.OFFER_ZONES || [])
    : (D.CHECKOUT_ZONES || []);
  const ckCatalog = () => isThankyou() ? (D.THANKYOU_CATALOG || [])
    : isOfferPage() ? (D.OFFER_CATALOG || [])
    : (D.CHECKOUT_CATALOG || []);
  const ADD_SECTION_GROUPS = [
    { label: 'Custom components', kinds: ['checkout-dynamic'] },
    { label: 'Global chrome', kinds: ['checkout-header', 'checkout-policy-links'] },
    { label: 'Promotion & urgency', kinds: ['announcement-bar', 'checkout-countdown'] },
    { label: 'Content & structure', kinds: [
      'checkout-offer-header', 'checkout-offer-progress', 'checkout-static-content',
      'checkout-offer-product', 'checkout-multi-offer',
      'checkout-offer-image', 'checkout-offer-video', 'checkout-offer-divider', 'media-with-text',
      'checkout-offer-accept', 'checkout-offer-decline',
    ] },
    { label: 'Trust & security', kinds: ['checkout-trust-badges', 'checkout-payment-icons'] },
    { label: 'Reviews & social proof', kinds: [
      'checkout-trustpilot', 'checkout-review-card', 'checkout-fb-comments', 'checkout-testimonials',
    ] },
  ];
  function addSectionGroups(catalog) {
    const byKind = new Map();
    (catalog || []).forEach((group) => (group.entries || []).forEach((entry) => {
      if (entry.kind && !byKind.has(entry.kind)) byKind.set(entry.kind, entry);
    }));
    const claimed = new Set(ADD_SECTION_GROUPS.flatMap((group) => group.kinds));
    const groups = ADD_SECTION_GROUPS.map((group) => ({
      label: group.label,
      entries: group.kinds.map((kind) => byKind.get(kind)).filter(Boolean),
    })).filter((group) => group.entries.length);
    (catalog || []).forEach((group) => {
      const rest = (group.entries || []).filter((entry) => entry.kind && !claimed.has(entry.kind));
      if (!rest.length) return;
      const same = groups.find((item) => item.label === group.label);
      if (same) same.entries.push(...rest);
      else groups.push({ label: group.label, entries: rest });
    });
    const content = groups.find((group) => group.label === 'Content & structure');
    if (content) {
      const last = ['checkout-offer-accept', 'checkout-offer-decline'];
      content.entries = content.entries.filter((entry) => !last.includes(entry.kind))
        .concat(last.map((kind) => content.entries.find((entry) => entry.kind === kind)).filter(Boolean));
    }
    return groups;
  }
  function offerCatalogFlat() {
    const byKind = new Map();
    (D.OFFER_CATALOG || []).forEach((g) => (g.entries || []).forEach((e) => { if (e.kind) byKind.set(e.kind, e); }));
    const out = [];
    (D.OFFER_SECTION_ORDER || []).forEach((kind) => {
      if (byKind.has(kind)) { out.push(byKind.get(kind)); byKind.delete(kind); }
    });
    byKind.forEach((e) => out.push(e));
    return out;
  }
  const ckZone = (id) => ckZones().find((z) => z.id === id) || null;
  // Which zones a component kind may live in (PRD §9.2 matrix). Placement is enforced
  // on drag: a component row can only be dropped into a zone that allows its kind.
  const allowedZonesForKind = (kind) => ckZones().filter((z) => (z.allow || []).indexOf(kind) >= 0).map((z) => z.id);
  // Anchor (required) section → zone it opens, used to resolve the drop target's zone.
  // Either Order Summary surface (the mobile top bar or the bottom summary) maps to the
  // single 'summary' zone, so dropping onto whichever the merchant sees works.
  const ckAnchorZone = (kind) => {
    if (kind === 'checkout-order-summary' || kind === 'checkout-order-summary-bar') return 'summary';
    const z = ckZones().find((zz) => zz.after === kind); return z ? z.id : null;
  };
  function defaultZoneForKind(kind) {
    const allowed = allowedZonesForKind(kind);
    if (!allowed.length) return null;
    let catDefault = null;
    ckCatalog().forEach((g) => (g.entries || []).forEach((e) => { if (e.kind === kind && e.defaultZone) catDefault = e.defaultZone; }));
    const def = SECTIONS[kind];
    if (catDefault && allowed.indexOf(catDefault) >= 0) return catDefault;
    if (def && def.defaultZone && allowed.indexOf(def.defaultZone) >= 0) return def.defaultZone;
    return allowed[0];
  }
  function resolveSectionZone(sec) {
    if (!sec || !isCheckoutAddable(sec.kind)) return null;
    const allowed = allowedZonesForKind(sec.kind);
    if (sec.zone && allowed.indexOf(sec.zone) >= 0) return sec.zone;
    const z = defaultZoneForKind(sec.kind);
    if (z) sec.zone = z;
    return z;
  }
  // Resolve which zone a tree row represents as a drop target for a commerce component.
  // A row can be a section anchor (Contact / Shipping method / Payment / Order Summary),
  // another commerce component, OR an Order-Summary block (Cart Lines … Total / Policy
  // Links) — dropping onto any summary block lands the component in the 'summary' zone,
  // so "below Total" behaves the same as "below Order Summary".
  function ckDropZoneForRow(row) {
    if (row.hasAttribute('data-sel-sec')) {
      const o = pageSections().find((x) => x.id === row.getAttribute('data-sel-sec'));
      if (!o) return null;
      if (isCheckoutAddable(o.kind)) {
        const zoneId = resolveSectionZone(o);
        return zoneId ? { zoneId: zoneId, refCommerceId: o.id, refSectionId: o.id } : null;
      }
      const zoneId = ckAnchorZone(o.kind);
      return zoneId ? { zoneId: zoneId, refCommerceId: null, refSectionId: o.id } : null;
    }
    if (row.hasAttribute('data-sel-blk')) {
      const secId = row.getAttribute('data-sel-blk').split(':')[0];
      const s = pageSections().find((x) => x.id === secId);
      if (s && s.kind === 'checkout-order-summary') return { zoneId: 'summary', refCommerceId: null, refSectionId: secId };
      // Dropping onto a block of an addable content component lands it in that component's zone.
      if (s && isCheckoutAddable(s.kind)) {
        const zoneId = resolveSectionZone(s);
        return zoneId ? { zoneId: zoneId, refCommerceId: s.id, refSectionId: s.id } : null;
      }
    }
    return null;
  }
  // Computed once per checkout render so every Order Summary surface shares the same
  // live add-on contributions (insurance/VIP rows + upsell line items).
  let CK_ADDONS = { rows: [], lines: [] };
  function computeCheckoutAddons(secs) {
    const store = OS.ckState || {};
    const rows = [], lines = [];
    (secs || []).forEach((s) => {
      if (s.hidden || !isCheckoutCommerce(s.kind)) return;
      const st = store[s.id] || {}; const cfg = s.settings || {};
      if (s.kind === 'checkout-shipping-insurance' || s.kind === 'checkout-vip-club') {
        const on = ('selected' in st) ? st.selected : !!cfg.default_selected;
        if (!on) return;
        // Item 1: the Order-Summary line is built from component-level config
        // (price / image / title) — no longer from a bound service product.
        const isVip = s.kind === 'checkout-vip-club';
        const def = SECTIONS[s.kind] || {};
        const title = cfg.title || def.name || (isVip ? 'VIP Club' : 'Shipping insurance');
        const price = (cfg.price == null ? (isVip ? 29.99 : 3.95) : +cfg.price) || 0;
        const img = ((D.SAMPLE || {}).IMG) || {};
        const image = cfg.image || (isVip ? img.svcVip : img.svcShip) || '';
        const key = isVip ? 'vip' : 'insurance';
        lines.push({ id: key + ':' + s.id, title: title, variant: '', qty: 1, price: price, compareAt: 0, image: image, addon: true, excludeFromTipBase: true });
      } else if (s.kind === 'checkout-product-upsell') {
        const explicit = st.items || {};
        const vmap = st.variants || {};
        // Effective selection = default-checked products, overridden by the buyer's explicit
        // choices (an explicit 0 means unticked). Keeps the Order Summary in sync with the card UI.
        const defSel = Array.isArray(cfg.default_selected) ? cfg.default_selected : (cfg.default_selected ? [cfg.default_selected] : []);
        const eff = {};
        defSel.forEach((pid) => { eff[pid] = 1; });
        Object.keys(explicit).forEach((pid) => { eff[pid] = explicit[pid]; });
        Object.keys(eff).forEach((pid) => {
          const qty = eff[pid]; if (!qty || qty < 1) return;
          const p = (D.SAMPLE.products || []).find((x) => x.id === pid); if (!p) return;
          // The buyer-selected variant (or the first, for multi-variant products) flows into
          // the order line; single-/no-variant products use the product price.
          const variants = Array.isArray(p.variants) ? p.variants : [];
          const v = variants.length ? (variants.find((x) => x.id === vmap[pid]) || variants[0]) : null;
          lines.push({ id: p.id, title: p.title, variant: v ? v.title : (p.vendor || ''), qty: qty, price: v ? v.price : p.price, compareAt: v ? (v.compareAt || 0) : (p.compareAt || 0), image: p.image, addon: true });
        });
      }
    });
    return { rows: rows, lines: lines };
  }
  // Single source of truth for "are we in the Theme/Checkout settings view" — the left tree,
  // right panel and rail toggle must all agree (otherwise the tree shows while settings is open).
  const inSettings = () => ED.leftMode === 'settings' || ED.selection.kind === 'theme-settings';
  const sGroups = () => isCheckout() ? (D.CHECKOUT_SETTINGS_GROUPS || []) : D.SETTINGS_GROUPS;
  const sExpKey = (k) => (isCheckout() ? 'ck:' : '') + k;
  // ---- multi-template accessors -------------------------------------------------
  // Which template is active is editor-session state (ED.tplSel / ED.ckTplSel), NOT theme
  // content, so navigating between templates never marks the theme dirty. Falls back to
  // the default template (isDefault, else first) when the stored selection is missing.
  const CK_TYPES = ['checkout', 'upsell', 'downsell', 'thankyou'];
  const defaultOf = (group) => (group.list.find((t) => t.isDefault) || group.list[0]);
  const tplGroup = () => ED.theme.templates[ED.currentPage];
  const curTplId = () => { const g = tplGroup(); const id = ED.tplSel[ED.currentPage]; return (id && g.list.some((t) => t.id === id)) ? id : (defaultOf(g) || {}).id; };
  const curTpl = () => { const g = tplGroup(); return g.list.find((t) => t.id === curTplId()) || g.list[0]; };
  // Checkout theme: each of the four page types has its own template list.
  const ckGroupOf = (pt) => ED.theme.checkout.templates[pt];
  const ckGroup = () => ckGroupOf(ED.checkoutPage);
  const ckTplIdOf = (pt) => { const g = ckGroupOf(pt); const id = ED.ckTplSel[pt]; return (id && g.list.some((t) => t.id === id)) ? id : (defaultOf(g) || {}).id; };
  const curCkTplId = () => ckTplIdOf(ED.checkoutPage);
  const curCkTpl = () => { const g = ckGroup(); return g.list.find((t) => t.id === curCkTplId()) || g.list[0]; };
  const settingsObj = () => isCheckout() ? ED.theme.checkout.settings : ED.theme.settings;
  const isDirty = () => !eq(ED.theme, ED.savedTheme);
  const hasDraft = () => !eq(ED.savedTheme, ED.publishedTheme);
  const status = () => isDirty() ? 'unsaved' : hasDraft() ? 'draft' : 'saved';
  // Checkout theme page types (Thank you PRD §23.1; multi-template PRD §5.2).
  const isThankyou = () => isCheckout() && ED.checkoutPage === 'thankyou';
  const isUpsell = () => isCheckout() && ED.checkoutPage === 'upsell';
  const isDownsell = () => isCheckout() && ED.checkoutPage === 'downsell';
  // Live Theme Editor has no Upsell/Downsell on/off switch — pages are always reachable.
  const postPurchaseEnabled = () => true;
  const ckPageLabel = (pt) => (D.CHECKOUT_PAGES.find((p) => p.value === pt) || {}).label || pt;
  const pageSections = () => isCheckout() ? curCkTpl().sections : curTpl().sections;
  const pageLabel = () => isCheckout() ? ckPageLabel(ED.checkoutPage) : ((D.PAGE_OPTIONS.find((p) => p.value === ED.currentPage) || {}).label || ED.currentPage);
  const tokens = () => isCheckout() ? ED.theme.checkout.settings : ED.theme.settings;
  const isCkType = (pt) => CK_TYPES.indexOf(pt) >= 0;
  const isResourcePage = () => !isCheckout() && (ED.currentPage === 'product' || ED.currentPage === 'collection');
  const resourceList = (pt) => pt === 'product' ? (D.SAMPLE.products || []) : (pt === 'collection' ? (D.SAMPLE.collections || []) : []);
  const assignedResourceIds = (pt, tpl) => ((tpl || curTpl()).assignedResourceIds || []);
  function previewResource(pt) {
    pt = pt || ED.currentPage;
    const frozenContext = ACTIVE_PREVIEW && ACTIVE_PREVIEW.resourceContext;
    if (ED.previewOnly && frozenContext && frozenContext.pageType === pt && frozenContext.resource) {
      return frozenContext.resource;
    }
    const list = resourceList(pt); const selected = ED.previewSel[pt];
    return list.find((r) => r.id === selected) ||
      list.find((r) => assignedResourceIds(pt).indexOf(r.id) >= 0) ||
      list[0] || null;
  }
  // Assignment counts are shown only for Online Store resource templates. Checkout Theme
  // deliberately does not expose Funnel-node associations or node preview context.
  const tplCount = (pt, t) => isCkType(pt) ? null : t.assigned;
  function usageText(pt, count) {
    if (isCkType(pt)) return '';
    if (count === '—' || count == null || count === '') return '';
    let base;
    const po = D.PAGE_OPTIONS.find((p) => p.value === pt) || {}; base = (po.noun || 'items').replace(/s$/, '');
    const verb = 'Assigned to';
    const plural = (Number(count) === 1) ? base : base + 's';
    return verb + ' ' + count + ' ' + plural;
  }
  // §8.2 unsaved-changes gate for switching templates (Save / Discard / Cancel).
  function confirmSwitchTemplate(proceed) {
    if (!ED || !isDirty()) { proceed(); return; }
    const back = h('<div class="modal-backdrop" style="z-index:240"></div>');
    const m = h('<div class="modal"></div>');
    m.innerHTML = '<div class="modal-head">Unsaved changes</div>' +
      '<div class="modal-body"><div class="subtle" style="font-size:13.5px;line-height:1.6">You have unsaved changes. Save or discard your changes before switching templates.</div></div>' +
      '<div class="modal-foot"><button class="btn btn-default" data-cancel>Cancel</button><button class="btn btn-default" data-discard>Discard</button><button class="btn btn-primary" data-save>Save</button></div>';
    back.appendChild(m); document.body.appendChild(back);
    const close = () => back.remove();
    m.querySelector('[data-cancel]').onclick = close;
    back.onclick = (e) => { if (e.target === back) close(); };
    m.querySelector('[data-discard]').onclick = () => { close(); ED.theme = clone(ED.savedTheme); proceed(); };
    m.querySelector('[data-save]').onclick = () => {
      const issues = validate(true);
      if (issues.length) { close(); openIssues(issues, 'saving'); return; }
      close();
      saveDraft(proceed, true);
    };
  }

  // ==========================================================================
  //  THEME LIST  (#/online-store)
  // ==========================================================================
  function renderList() {
    closeBuilder(); ensureStyles();
    root.innerHTML =
      '<div class="os-list">' +
        '<div class="tabs" style="margin-bottom:14px"><div class="tab active" style="font-size:18px;font-weight:600;padding:6px 2px 14px">My theme</div></div>' +
        '<div class="os-theme-cards">' + D.THEMES.map(themeCard).join('') + '</div>' +
      '</div>';
    root.querySelectorAll('[data-edit]').forEach((b) => b.onclick = () => goEdit(b.getAttribute('data-edit')));
    root.querySelectorAll('[data-edit-ck]').forEach((b) => b.onclick = () => goCheckout(b.getAttribute('data-edit-ck')));
  }
  function themeCard(t) {
    return '<section class="os-theme-card">' +
      '<div class="os-theme-prev">' +
        '<div class="os-prev-pc"><img src="' + esc(t.pc_image) + '" alt="Desktop preview" loading="lazy"></div>' +
        '<div class="os-prev-h5"><img src="' + esc(t.h5_image) + '" alt="Mobile preview" loading="lazy"></div>' +
      '</div>' +
      '<div class="os-theme-meta"><div><div class="os-theme-name">' + esc(t.title) + '</div>' +
      '<div class="os-theme-saved">Last saved: ' + esc(t.updated_time) + '</div></div>' +
      '<div class="os-theme-actions">' +
        '<button class="btn btn-default" data-edit-ck="' + esc(t.handle) + '">Edit checkout</button>' +
        '<button class="btn btn-primary" data-edit="' + esc(t.handle) + '">Customize</button>' +
      '</div></div></section>';
  }
  function goEdit(handle) { location.hash = '#/online-store/edit/' + encodeURIComponent(handle); }
  function goCheckout(handle) { location.hash = checkoutEditorHash(handle, 'checkout'); }

  const draftConflict = 'This draft has conflicting legacy pricing data. The original draft is unchanged.';
  const draftUnavailable = 'This saved template could not be loaded. Reopen it from the template library.';
  const draftChanged = 'This draft changed since it was opened. Reopen it before saving.';
  const draftWriteFailed = 'The draft could not be saved. Your edits remain in the editor.';
  function namedRecord(page, id) {
    const store = JSON.parse(localStorage.getItem('bsio_bc_templates') || '{}');
    const matches = (store[page] || []).filter(t => t.id === id);
    if (matches.length !== 1) throw Error(draftUnavailable);
    return {store, record: matches[0]};
  }
  // Apply only editor changes to the migrated source. Unrelated sparse fields,
  // record metadata, block extensions and sibling templates survive a Save.
  function updatedNodes(raw, opened, edited) {
    return edited.map(node => {
      const index = opened.findIndex(x => x.id === node.id);
      if (index < 0 || !raw[index]) return clone(node);
      const base = opened[index], out = clone(raw[index]);
      if (eq(node, base)) return out;
      for (const k of Object.keys(node)) {
        if (eq(base[k], node[k])) continue;
        if (k === 'blocks') out.blocks = updatedNodes(out.blocks || [], base.blocks || [], node.blocks);
        else if (k === 'settings') {
          out.settings = out.settings || {};
          if (node.kind === 'checkout-offer-product' || node.kind === 'price') {
            for (const key of priceDiscountKeys) if (Object.hasOwn(base.settings,key) && !Object.hasOwn(node.settings,key)) delete out.settings[key];
          }
          for (const key of Object.keys(node.settings)) {
            if (!eq(base.settings[key], node.settings[key])) out.settings[key] = clone(node.settings[key]);
          }
        } else out[k] = clone(node[k]);
      }
      return out;
    });
  }
  function loadNamedDraft(page, id, cur, list) {
    const binding = ED.namedDraft = {page, id};
    try {
      const {record} = namedRecord(page, id);
      const lib = window.BC_OFFER_LIBRARY;
      const seeds = record.sections || (record.sourceTpl && (
        (lib && lib.sectionsFor(record.sourceTpl, page)) || (list.find(t => t.id === record.sourceTpl) || {}).sections));
      if (!Array.isArray(seeds)) throw Error(draftUnavailable);
      const raw = clone(seeds);
      restoreLegacyMultiOffers(raw);
      if (offerMigrationConflict(raw)) throw Error(draftConflict);
      migrateOfferSections(raw);
      const opened = raw.map(seed => {
        if (seed.kind !== 'checkout-offer-product') return matSection(seed,true);
        const copy = clone(seed);
        if (!copy.settings?.product_chrome && (copy.settings?.card_layout || copy.settings?.offer_type_scale)) {
          copy.settings.product_chrome = OS.productPriceChrome(copy.settings);
        }
        const media = copy.blocks?.find(b => b.kind === 'media');
        if (media) {
          const fields = blockDef(defForKind(seed.kind),'media').fields;
          const legacy = Object.fromEntries(fields.filter(f => f.key && Object.hasOwn(copy.settings || {},f.key)).map(f => [f.key,copy.settings[f.key]]));
          const defaults = {...templateMediaDefaults(record.sourceTpl,page,copy.settings)};
          // Existing drafts own their image slots, including absent or cleared slots.
          // New template mock galleries must not backfill a saved manual gallery.
          ['custom_image','custom_image_2','custom_image_3','custom_image_4','custom_image_5']
            .forEach(key => { delete defaults[key]; });
          media.settings = {...defaults,...legacy,...media.settings};
        }
        return matSection(copy,true);
      });
      // Distinct working copy: do not replace the system/source template's sections.
      const tpl = {...cur, id, basedOn:record.sourceTpl, name:record.name || id, isDefault:false, sections:clone(opened)};
      list.push(tpl);
      ED.savedTheme.checkout.templates[page].list.push(clone(tpl));
      ED.ckTplSel[page] = id;
      Object.assign(binding,{original:JSON.stringify(record), raw, opened, migration:!eq(raw,seeds)});
    } catch (err) { binding.error = err.message === draftConflict ? draftConflict : draftUnavailable; }
  }
  function persistNamedDraft() {
    const d = ED.namedDraft;
    if (!d) return true;
    try {
      const sections = ED.theme.checkout.templates[d.page].list.find(t => t.id === d.id).sections;
      if (!d.migration && eq(sections,d.opened)) return true;
      const {store,record} = namedRecord(d.page,d.id);
      if (d.error) throw Error(d.error);
      if (JSON.stringify(record) !== d.original) throw Error(draftChanged);
      const raw = updatedNodes(d.raw, d.opened, sections);
      record.sections = raw;
      localStorage.setItem('bsio_bc_templates', JSON.stringify(store));
      if (JSON.stringify(namedRecord(d.page,d.id).record) !== JSON.stringify(record)) throw Error(draftChanged);
      Object.assign(d,{original:JSON.stringify(record), raw, opened:clone(sections), migration:false});
      return true;
    } catch (err) {
      const msg = [draftChanged,draftConflict,draftUnavailable].includes(err.message) ? err.message : draftWriteFailed;
      toast(msg,'err'); return false;
    }
  }
  // ==========================================================================
  //  BUILDER  (#/online-store/edit/:handle)
  // ==========================================================================
  function applyBcHostTemplate(tpl, saved, opts) {
    opts = opts || {};
    if (!ED || !isCheckout()) return;
    const page = ED.checkoutPage;
    const list = ((ED.theme.checkout.templates[page] || {}).list) || [];
    if (tpl) {
      const match = list.find((t) => t.id === tpl);
      const lib = window.BC_OFFER_LIBRARY;
      const libSeeds = lib && lib.sectionsFor ? lib.sectionsFor(tpl, page) : null;
      if (match) {
        ED.ckTplSel[page] = tpl;
        // buyerPreview must re-materialize library seeds so template edits show without a stale list copy.
        if (opts.forceLibSeed && libSeeds && libSeeds.length) {
          match.sections = materializeOfferSections(libSeeds);
        }
      } else {
        const cur = list.find((t) => t.id === ckTplIdOf(page)) || list[0];
        if (libSeeds && libSeeds.length && cur) {
          cur.sections = materializeOfferSections(libSeeds);
        } else if (D.CHECKOUT_TEMPLATES && D.CHECKOUT_TEMPLATES[tpl] && tpl !== 'standard' && cur) {
          cur.sections = materializeOfferSections(D.CHECKOUT_TEMPLATES[tpl].seeds);
        }
      }
    }
    const cur = list.find((t) => t.id === ckTplIdOf(page)) || list[0];
    if (!cur) return;
    if (saved) {
      if (isOfferPage()) { loadNamedDraft(page, saved, cur, list); return; }
      let store; try { store = JSON.parse(localStorage.getItem('bsio_bc_templates') || '{}'); } catch (e) { store = {}; }
      const ptKey = page === 'thankyou' ? 'thankyou' : page;
      const tp = ((store[ptKey] || []).filter((x) => x.id === saved)[0]);
      if (tp && tp.sections) {
        cur.sections = materializeOfferSections(tp.sections);
      } else if (tp && tp.sourceTpl) {
        const lib = window.BC_OFFER_LIBRARY;
        const seeds = lib && lib.sectionsFor ? lib.sectionsFor(tp.sourceTpl, ptKey) : null;
        if (seeds && seeds.length) cur.sections = materializeOfferSections(seeds);
        else {
          const match = list.find((t) => t.id === tp.sourceTpl);
          if (match && match.sections) cur.sections = migrateOfferSections(clone(match.sections));
        }
      }
    }
  }
  function renderBuilder(handle, surface, page, host) {
    host = host || {};
    if (!ED || ED.meta.handle !== handle || (surface && (ED.namedDraft || (host.saved && ['upsell','downsell'].includes(page))))) startEditor(handle);
    else if (ED.previewOnly) {
      // A preview URL can be opened directly in the current tab. Returning to an editor route
      // must restore editing affordances instead of reusing the buyer-only canvas state.
      ED.previewOnly = false;
      ED.fullPreview = false;
      ED.leftMode = 'sections';
      ED.selection = defaultSelection();
    }
    // Entered via a route that pins a surface (e.g. #/checkout) — align the editor to it.
    if (surface && ED.surface !== surface) {
      ED.surface = surface;
      if (surface === 'checkout') ED.checkoutPage = (CK_TYPES.indexOf(page) >= 0) ? page : 'checkout';
      ED.leftMode = 'sections';
      ED.selection = defaultSelection();
    } else if (surface === 'checkout' && page && ED.checkoutPage !== page) {
      // Same surface, but the route pins a specific checkout page (#/checkout/thankyou).
      ED.checkoutPage = page; ED.leftMode = 'sections'; ED.selection = defaultSelection();
    }
    if (host.exitTo) ED.exitTo = host.exitTo;
    applyBcHostTemplate(host.tpl, host.saved, { forceLibSeed: !!host.buyerPreview });
    if (host.device === 'mobile' || host.device === 'desktop') ED.device = host.device;
    if (host.buyerPreview) {
      ED.fullPreview = true;
      ED.previewOnly = false;
      ED.buyerEmbed = true;
      ED.selection = { kind: 'none' };
    } else {
      ED.buyerEmbed = false;
    }
    closeBuilder(); ensureStyles();
    document.documentElement.classList.toggle('bc-buyer-embed', !!ED.buyerEmbed);
    // Editor chrome follows admin 中/EN (bsio_lang). Buyer preview canvas stays i18n-skip.
    const b = h('<div class="os-builder' + (ED.fullPreview ? ' os-full-preview' : '') + (!ED.previewControls ? ' os-controls-off' : '') + (ED.buyerEmbed ? ' os-buyer-embed' : '') + '" id="os-builder"></div>');
    if (ED.namedDraft && ED.namedDraft.error) {
      const alert = h('<div role="alert" style="padding:24px"></div>');
      alert.textContent = ED.namedDraft.error;
      b.appendChild(alert);
      const back = h('<button class="btn btn-default">Back</button>');
      back.onclick = () => { location.hash = ED.exitTo || '#/pages'; };
      alert.appendChild(document.createElement('br')); alert.appendChild(back);
      document.body.appendChild(b); applyEditorI18n(); return;
    }
    if (!ED.buyerEmbed) b.appendChild(topBar());
    const body = h('<div class="os-body"></div>');
    if (!ED.buyerEmbed) body.appendChild(leftPanel());
    body.appendChild(centerPanel());
    if (!ED.buyerEmbed) body.appendChild(rightPanel());
    b.appendChild(body);
    document.body.appendChild(b);
    if (ED.buyerEmbed) {
      wireCanvas();
    } else {
      wireTop(); wireLeft(); wireCanvas();
      if (ED.leftMode === 'settings' || ED.selection.kind === 'theme-settings') wireSettings(); else wireRight();
      applyHighlight();
      applyEditorI18n();
    }
    if (ED._canvasScroll != null) {
      const sc = document.getElementById('os-cscroll'); if (sc) sc.scrollTop = ED._canvasScroll;
      ED._canvasScroll = null;
    } else if (!ED.buyerEmbed) scrollToSelected();
  }
  function closeBuilder() {
    const ex = document.getElementById('os-builder'); if (ex) ex.remove();
    document.documentElement.classList.remove('bc-buyer-embed');
    closePops();
  }
  // Checkout pages / Purchase flows decoration chrome follows admin 中·EN; canvas stays skipped.
  function applyEditorI18n() {
    if (!window.I18N || !window.I18N.apply) return;
    const b = document.getElementById('os-builder'); if (b) window.I18N.apply(b);
  }
  // Same bsio_lang toggle as shell hdr-right — editor is fullscreen (z-index 140) so shell toggle is covered.
  function editorLang() {
    try { return localStorage.getItem('bsio_lang') || (window.I18N && window.I18N.lang) || 'zh'; } catch (e) { return 'zh'; }
  }
  function editorLangToggleHtml() {
    const lang = editorLang();
    return '<div class="i18n-toggle i18n-skip os-lang-toggle" role="group" aria-label="Language">' +
      '<button type="button" data-os-lang="zh" class="' + (lang === 'zh' ? 'on' : '') + '">中</button>' +
      '<button type="button" data-os-lang="en" class="' + (lang === 'en' ? 'on' : '') + '">EN</button>' +
    '</div>';
  }
  function wireEditorLangToggle(root) {
    const wrap = (root || document).querySelector('.os-lang-toggle'); if (!wrap) return;
    wrap.querySelectorAll('[data-os-lang]').forEach((btn) => {
      btn.onclick = () => {
        const next = btn.getAttribute('data-os-lang');
        if (!next || next === editorLang()) return;
        if (window.I18N && typeof window.I18N.set === 'function') window.I18N.set(next);
        else { try { localStorage.setItem('bsio_lang', next); } catch (e) {} location.reload(); }
      };
    });
  }

  // -------------------------------------------------------------- TOP BAR
  function topBar() {
    const st = status();
    const statusMeta = {
      unsaved: { cls: 'unsaved', label: 'Unsaved changes' },
      draft: { cls: 'pending-publish', label: 'Draft pending publish' },
      saved: { cls: 'saved', label: 'Saved' },
    }[st];
    const dirty = isDirty(), draft = hasDraft(), busy = ED.busy;
    const issues = busy ? [] : validate();
    const chrome = h('<div class="os-chrome"></div>');
    const top = h('<div class="os-top"></div>');
    const backIcon = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>';
    const modeSections = '<img alt="" aria-hidden="true" width="24" height="24" src="data:image/svg+xml,%3csvg%20width=\'24\'%20height=\'24\'%20viewBox=\'0%200%2024%2024\'%20fill=\'none\'%20xmlns=\'http://www.w3.org/2000/svg\'%3e%3cpath%20d=\'M3.75%2018V17.1431C3.75%2016.7289%204.08579%2016.3931%204.5%2016.3931C4.91421%2016.3931%205.25%2016.7289%205.25%2017.1431V18H5.89307C6.30718%2018.0001%206.64307%2018.3359%206.64307%2018.75C6.64307%2019.1641%206.30718%2019.4999%205.89307%2019.5H5.25C4.42157%2019.5%203.75%2018.8284%203.75%2018ZM10.3931%2018C10.8072%2018.0001%2011.1431%2018.3359%2011.1431%2018.75C11.1431%2019.1641%2010.8072%2019.4999%2010.3931%2019.5H9.10693C8.69282%2019.4999%208.35693%2019.1641%208.35693%2018.75C8.35693%2018.3359%208.69282%2018.0001%209.10693%2018H10.3931ZM14.8931%2018C15.3072%2018.0001%2015.6431%2018.3359%2015.6431%2018.75C15.6431%2019.1641%2015.3072%2019.4999%2014.8931%2019.5H13.6069C13.1928%2019.4999%2012.8569%2019.1641%2012.8569%2018.75C12.8569%2018.3359%2013.1928%2018.0001%2013.6069%2018H14.8931ZM18.75%2018V17.1431C18.75%2016.7289%2019.0858%2016.3931%2019.5%2016.3931C19.9142%2016.3931%2020.25%2016.7289%2020.25%2017.1431V18C20.25%2018.8284%2019.5784%2019.5%2018.75%2019.5H18.1069C17.6928%2019.4999%2017.3569%2019.1641%2017.3569%2018.75C17.3569%2018.3359%2017.6928%2018.0001%2018.1069%2018H18.75ZM3.75%2012.8569V11.1431C3.75%2010.7289%204.08579%2010.3931%204.5%2010.3931C4.91421%2010.3931%205.25%2010.7289%205.25%2011.1431V12.8569C5.25%2013.2711%204.91421%2013.6069%204.5%2013.6069C4.08579%2013.6069%203.75%2013.2711%203.75%2012.8569ZM18.75%2012.8569V11.1431C18.75%2010.7289%2019.0858%2010.3931%2019.5%2010.3931C19.9142%2010.3931%2020.25%2010.7289%2020.25%2011.1431V12.8569C20.25%2013.2711%2019.9142%2013.6069%2019.5%2013.6069C19.0858%2013.6069%2018.75%2013.2711%2018.75%2012.8569ZM3.75%206.85693V6C3.75%205.17157%204.42157%204.5%205.25%204.5H5.89307C6.30718%204.50011%206.64307%204.83586%206.64307%205.25C6.64307%205.66414%206.30718%205.99989%205.89307%206H5.25V6.85693C5.25%207.27115%204.91421%207.60693%204.5%207.60693C4.08579%207.60693%203.75%207.27115%203.75%206.85693ZM18.75%206.85693V6H18.1069C17.6928%205.99989%2017.3569%205.66414%2017.3569%205.25C17.3569%204.83586%2017.6928%204.50011%2018.1069%204.5H18.75C19.5784%204.5%2020.25%205.17157%2020.25%206V6.85693C20.25%207.27115%2019.9142%207.60693%2019.5%207.60693C19.0858%207.60693%2018.75%207.27115%2018.75%206.85693ZM10.3931%204.5C10.8072%204.50011%2011.1431%204.83586%2011.1431%205.25C11.1431%205.66414%2010.8072%205.99989%2010.3931%206H9.10693C8.69282%205.99989%208.35693%205.66414%208.35693%205.25C8.35693%204.83586%208.69282%204.50011%209.10693%204.5H10.3931ZM14.8931%204.5C15.3072%204.50011%2015.6431%204.83586%2015.6431%205.25C15.6431%205.66414%2015.3072%205.99989%2014.8931%206H13.6069C13.1928%205.99989%2012.8569%205.66414%2012.8569%205.25C12.8569%204.83586%2013.1928%204.50011%2013.6069%204.5H14.8931Z\'%20fill=\'%23121927\'/%3e%3cpath%20d=\'M5.25%2013.5H18.75V10.5H5.25V13.5ZM20.25%2013.875C20.25%2014.4963%2019.7463%2015%2019.125%2015H4.875C4.25368%2015%203.75%2014.4963%203.75%2013.875V10.125C3.75%209.50368%204.25368%209%204.875%209H19.125C19.7463%209%2020.25%209.50368%2020.25%2010.125V13.875Z\'%20fill=\'%23121927\'/%3e%3c/svg%3e">';
    const modeSettings = '<img alt="" aria-hidden="true" width="24" height="24" src="data:image/svg+xml,%3csvg%20width=\'24\'%20height=\'24\'%20viewBox=\'0%200%2024%2024\'%20fill=\'none\'%20xmlns=\'http://www.w3.org/2000/svg\'%3e%3cpath%20d=\'M16.125%207.33897C16.125%207.05836%2016.1619%206.78572%2016.2305%206.52598C15.6606%206.04629%2015.0161%205.66242%2014.3188%205.39585C13.7732%206.08084%2012.9432%206.52891%2012%206.52891C11.0566%206.52891%2010.2261%206.08104%209.68042%205.39585C8.98323%205.66248%208.33859%206.04627%207.7688%206.52598C7.83744%206.78577%207.87499%207.0583%207.875%207.33897C7.875%208.82654%206.8419%2010.1038%205.43457%2010.3756C5.31406%2010.9027%205.25001%2011.4534%205.25%2012.0206C5.25%2012.3057%205.26772%2012.5864%205.29907%2012.8622C6.77517%2013.0757%207.875%2014.3873%207.875%2015.9222C7.87498%2016.4242%207.75562%2016.899%207.54761%2017.3204C8.11326%2017.8397%208.76112%2018.2607%209.46729%2018.5597C9.99479%2017.7043%2010.9227%2017.1227%2012%2017.1227C13.0772%2017.1227%2014.0044%2017.7045%2014.532%2018.5597C15.2382%2018.2607%2015.8859%2017.8397%2016.4517%2017.3204C16.2437%2016.899%2016.125%2016.4241%2016.125%2015.9222C16.125%2014.3875%2017.2245%2013.076%2018.7002%2012.8622C18.7316%2012.5864%2018.75%2012.3057%2018.75%2012.0206C18.75%2011.4533%2018.6852%2010.9027%2018.5647%2010.3756C17.1577%2010.1035%2016.125%208.82629%2016.125%207.33897ZM17.625%207.33897C17.625%208.24579%2018.3243%208.92979%2019.125%208.92979H19.1455L19.2686%208.93784C19.5513%208.98041%2019.7895%209.18238%2019.8743%209.46299C20.1184%2010.2717%2020.25%2011.131%2020.25%2012.0206C20.25%2012.6078%2020.1929%2013.1822%2020.0837%2013.7374C20.009%2014.1175%2019.6569%2014.3781%2019.2715%2014.3387C19.2233%2014.3338%2019.1745%2014.3314%2019.125%2014.3314C18.3243%2014.3314%2017.625%2015.0154%2017.625%2015.9222C17.625%2016.3216%2017.7627%2016.6822%2017.9868%2016.9586C18.2216%2017.2482%2018.2085%2017.6663%2017.9553%2017.94C16.9839%2018.9902%2015.7532%2019.7866%2014.3657%2020.2164C14.1754%2020.2753%2013.9691%2020.256%2013.793%2020.1629C13.617%2020.0699%2013.4853%2019.9108%2013.4268%2019.7206C13.2257%2019.0662%2012.6484%2018.6227%2012%2018.6227C11.3516%2018.6227%2010.7743%2019.0662%2010.5732%2019.7206C10.5147%2019.9108%2010.383%2020.0699%2010.207%2020.1629C10.0309%2020.256%209.82456%2020.2753%209.63428%2020.2164C8.24678%2019.7866%207.01611%2018.9902%206.04468%2017.94C5.79151%2017.6663%205.77835%2017.2482%206.01318%2016.9586C6.23733%2016.6822%206.37497%2016.3216%206.375%2015.9222C6.375%2015.0154%205.67573%2014.3314%204.875%2014.3314C4.82555%2014.3314%204.77669%2014.3338%204.72852%2014.3387C4.34311%2014.3781%203.99103%2014.1175%203.91626%2013.7374C3.80711%2013.1822%203.75%2012.6078%203.75%2012.0206C3.75001%2011.131%203.88156%2010.2717%204.12573%209.46299L4.17114%209.348C4.29748%209.09166%204.56154%208.92546%204.85449%208.92979C4.86125%208.92989%204.86813%208.92979%204.875%208.92979C5.67573%208.92979%206.375%208.24579%206.375%207.33897C6.37498%207.0806%206.31764%206.83915%206.2168%206.62632C6.07911%206.33577%206.14177%205.99004%206.3728%205.76646C7.32472%204.84561%208.48985%204.15291%209.78662%203.7794C10.136%203.67876%2010.5076%203.84335%2010.6677%204.16978C10.924%204.69246%2011.4336%205.02891%2012%205.02891C12.5664%205.02891%2013.076%204.69246%2013.3323%204.16978L13.3645%204.11045C13.5385%203.82373%2013.8858%203.68505%2014.2134%203.7794C15.5102%204.15291%2016.6753%204.84561%2017.6272%205.76646C17.8582%205.99004%2017.9209%206.33577%2017.7832%206.62632C17.6824%206.83915%2017.625%207.0806%2017.625%207.33897Z\'%20fill=\'%23121927\'/%3e%3cpath%20d=\'M13.875%2012.0001C13.875%2010.9646%2013.0355%2010.1251%2012%2010.1251C10.9645%2010.1251%2010.125%2010.9646%2010.125%2012.0001C10.125%2013.0356%2010.9645%2013.8751%2012%2013.8751C13.0355%2013.8751%2013.875%2013.0356%2013.875%2012.0001ZM15.375%2012.0001C15.375%2013.8641%2013.864%2015.3751%2012%2015.3751C10.136%2015.3751%208.625%2013.8641%208.625%2012.0001C8.625%2010.1361%2010.136%208.6251%2012%208.6251C13.864%208.6251%2015.375%2010.1361%2015.375%2012.0001Z\'%20fill=\'%23121927\'/%3e%3c/svg%3e">';
    const monitorIco = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/></svg>';
    const phoneIco = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/></svg>';
    // Shopify inspector: corner brackets + pointer cursor.
    const inspectorIco = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h4M4 4v4M20 4h-4M20 4v4M4 20h4M4 20v-4M14 14l2.2 6.2 1.4-2.6 2.6-1.4L14 14z"/><path d="M14 14l4.2 4.2"/></svg>';
    const inspectorTitle = (ED.previewControls ? 'Deactivate inspector' : 'Activate inspector') + ' (⌘⇧I)';
    const showBack = !isCheckout();
    top.innerHTML =
      '<div class="os-top-l">' +
        (showBack ? '<button class="os-top-back" id="t-back" title="Back">' + backIcon + '</button>' : '') +
        '<div class="os-mode-tabs" aria-label="Editor mode">' +
          '<button class="' + (!ED.fullPreview && !inSettings() ? 'active' : '') + '" data-rail="sections" title="Sections">' + modeSections + '</button>' +
          '<button class="' + (!ED.fullPreview && inSettings() ? 'active' : '') + '" data-rail="settings" title="Theme settings">' + modeSettings + '</button>' +
        '</div>' +
        '<div class="os-top-brand">' +
          '<strong class="os-tname">' + esc(chromeThemeName()) + '</strong>' +
          '<span class="os-tstatus ' + statusMeta.cls + '">' + statusMeta.label + '</span>' +
        '</div>' +
      '</div>' +
      '<div class="os-top-c">' +
        '<button class="os-pagesel" id="t-page" aria-label="Select page to edit">' +
          '<span class="os-psb-ico">' + pageIco(isCheckout() ? '__checkout__' : ED.currentPage) + '</span>' +
          '<span class="os-psb-label">' + esc(pageSelectorLabel()) + '</span>' +
          '<span class="os-psb-chev">' + I.chev + '</span>' +
        '</button>' +
      '</div>' +
      '<div class="os-top-r">' +
        editorLangToggleHtml() +
        '<div class="os-dev" aria-label="Preview device">' +
          '<button class="' + (ED.device === 'desktop' ? 'active' : '') + '" data-dev="desktop" title="Desktop preview">' + monitorIco + '</button>' +
          '<button class="' + (ED.device === 'mobile' ? 'active' : '') + '" data-dev="mobile" title="Mobile preview">' + phoneIco + '</button>' +
        '</div>' +
        '<button class="os-top-icon os-inspector-toggle' + (ED.previewControls ? ' active' : '') + '" id="t-inspector" aria-pressed="' + (ED.previewControls ? 'true' : 'false') + '" aria-label="' + esc(inspectorTitle) + '" title="' + esc(inspectorTitle) + '">' + inspectorIco + '</button>' +
        ((ED.exitTo && /^#\/(?:pages|flows(?:\/|$)|bestcheckout)/.test(ED.exitTo)) ? '<button class="os-top-btn os-top-hidden" id="t-saveas" title="Save the current layout as a new template in the library">Save as template</button>' : '') +
        '<button class="os-top-icon os-preview-open os-top-hidden" id="t-preview"' + (busy ? ' disabled' : '') + ' title="Preview">' + I.eye + '</button>' +
        '<button class="os-top-btn" id="t-discard"' + (dirty && !busy ? '' : ' disabled') + '>Discard</button>' +
        '<button class="os-top-btn" id="t-save"' + ((dirty || (ED.namedDraft && ED.namedDraft.migration)) && !busy ? '' : ' disabled') + '>' + (busy === 'saving' ? 'Saving…' : 'Save') + '</button>' +
        '<button class="os-top-btn primary' + (issues.length ? ' warn' : '') + '" id="t-pub"' + (((dirty || draft) && !busy) ? '' : ' disabled') + ' title="' + (issues.length ? issues.length + ' validation issue(s)' : 'Publish to storefront') + '">' +
          (busy === 'publishing' ? 'Publishing…' : (issues.length ? 'Publish · ' + issues.length : 'Publish')) + '</button>' +
      '</div>';
    chrome.innerHTML = '<div class="os-appbar"><strong>THEME EDITOR</strong><span>·</span><span>' + esc(chromeThemeName()) + '</span></div>';
    chrome.appendChild(top);
    return chrome;
  }
  // Trigger label: page/template on the online-store surface, page name on checkout.
  function chromeThemeName() {
    const name = String((ED.theme && ED.theme.name) || 'Default').trim();
    return /^aura/i.test(name) ? 'Default' : name;
  }
  function pageSelectorLabel() {
    if (isCheckout()) return ckPageLabel(ED.checkoutPage);
    return pageMenuLabel();
  }
  function pageMenuLabel() {
    if (isCheckout()) {
      const t = curCkTpl();
      return ckPageLabel(ED.checkoutPage) + ' · ' + ((t && t.name) || 'Default');
    }
    const po = D.PAGE_OPTIONS.find((p) => p.value === ED.currentPage) || {};
    if (po.multi) { const t = curTpl(); return po.label + ' · ' + ((t && t.name) || 'Default'); }
    return po.label || ED.currentPage;
  }
  // Page-type glyphs for the selector — Checkout/Upsell/Downsell/Thank you match live
  // (filled cart / framed rising chart / same chart flipped / check-in-circle).
  function pageIco(v) {
    const s = (p) => '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + p + '</svg>';
    const fill = (vb, body, flip) => '<svg width="16" height="16" viewBox="' + vb + '" fill="currentColor"' +
      (flip ? ' style="transform:scaleY(-1)"' : '') + '>' + body + '</svg>';
    if (v === 'home') return s('<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/>');
    if (v === 'product') return s('<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0l-7-7A2 2 0 0 1 3 12.2V5a2 2 0 0 1 2-2h7.2a2 2 0 0 1 1.4.6l7 7a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.2"/>');
    if (v === 'collection') return s('<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>');
    if (v === 'collections') return s('<path d="M8 6h13"/><path d="M8 12h13"/><path d="M8 18h13"/><path d="M3 6h.01M3 12h.01M3 18h.01"/>');
    // Live cart (checkout) / framed rising offer chart (upsell; downsell = flip) / check circle.
    if (v === 'checkout' || v === '__checkout__') return fill('0 0 13.8123 12.25',
      '<path d="M1.59375 0C1.82318 0 2.02297.156323 2.07861.378906L2.45264 1.875H13.3125C13.4665 1.875 13.6118 1.94602 13.7065 2.06738C13.8013 2.18871 13.8347 2.34677 13.7974 2.49609L12.2349 8.74609C12.1792 8.96868 11.9794 9.125 11.75 9.125H3.625C3.39557 9.125 3.19578 8.96868 3.14014 8.74609L1.20361 1H.5C.223858 1 0 .776142 0 .5S.223858 0 .5 0h1.09375ZM4.01514 8.125H11.3599L12.6724 2.875H2.70264L4.01514 8.125Z"/>' +
      '<path d="M4.0625 10.8125c0-.2416-.19588-.4375-.4375-.4375s-.4375.1959-.4375.4375.19588.4375.4375.4375.4375-.1959.4375-.4375ZM5.0625 10.8125C5.0625 11.6064 4.41891 12.25 3.625 12.25S2.1875 11.6064 2.1875 10.8125 2.83109 9.375 3.625 9.375s1.4375.6436 1.4375 1.4375Z"/>' +
      '<path d="M12.1875 10.8125c0-.2416-.1959-.4375-.4375-.4375s-.4375.1959-.4375.4375.1959.4375.4375.4375.4375-.1959.4375-.4375ZM13.1875 10.8125C13.1875 11.6064 12.5439 12.25 11.75 12.25S10.3125 11.6064 10.3125 10.8125 10.9561 9.375 11.75 9.375s1.4375.6436 1.4375 1.4375Z"/>' +
      '<path d="M8.9375 5c.27614 0 .5.22386.5.5s-.22386.5-.5.5h-2.5c-.27614 0-.5-.22386-.5-.5s.22386-.5.5-.5h2.5Z"/>');
    if (v === 'upsell' || v === 'downsell') return fill('0 0 13.0667 12.25',
      '<path d="M12 1.4375C12 1.19587 11.7911 1 11.5333 1H1.53333C1.2756 1 1.06667 1.19588 1.06667 1.4375V10.8125C1.06667 11.0541 1.2756 11.25 1.53333 11.25H11.5333C11.7911 11.25 12 11.0541 12 10.8125V1.4375ZM13.0667 10.8125C13.0667 11.6064 12.3802 12.25 11.5333 12.25H1.53333C.686504 12.25 0 11.6064 0 10.8125V1.4375C0 .643592.686498 0 1.53333 0H11.5333C12.3802 0 13.0667.643597 13.0667 1.4375V10.8125Z"/>' +
      '<path d="M9.4888 3.89697c.20789-.19558.5455-.19585.7542-.00097.2086.19489.2094.51141.0015.70703L6.73932 7.90137c-.09987.09398-.23557.14677-.37708.14697-.14145.00016-.27694-.05235-.37708-.146L4.89922 6.88672 3.39036 8.30176c-.20828.19526-.54588.19526-.75416 0-.20824-.19527-.20827-.51178 0-.70703L4.52161 5.82715l.04063-.03467c.2093-.15999.51824-.14848.71354.03418L6.36016 6.84082 9.4888 3.89697Z"/>' +
      '<path d="M9.33333 6.75V4.75H7.2c-.29455 0-.53333-.22386-.53333-.5s.23878-.5.53333-.5h2.66667c.29453 0 .53333.22386.53333.5v2.5c0 .27614-.2388.5-.53333.5-.29456 0-.53334-.22386-.53334-.5Z"/>',
      v === 'downsell');
    if (v === 'thankyou') return fill('0 0 13 13',
      '<path d="M12 6.5C12 4.98097 11.3856 3.60726 10.3892 2.61084C9.39275 1.61444 8.01904 1 6.5 1C4.98096 1 3.60726 1.61444 2.61084 2.61084C1.61444 3.60726 1 4.98096 1 6.5C1 8.01904 1.61444 9.39275 2.61084 10.3892C3.60726 11.3856 4.98097 12 6.5 12V13l-.16797-.002C4.71533 12.957 3.2452 12.3257 2.12939 11.3115l-.22558-.2153C.764344 9.95672.0457894 8.39616.00195312 6.66797L0 6.5C0 4.81726.639316 3.28373 1.68848 2.12939l.21533-.22558C3.08009.727543 4.70509 0 6.5 0l.16797.00195312C8.39616.0457894 9.95672.764344 11.0962 1.90381C12.2725 3.08009 13 4.70509 13 6.5l-.002.16797c-.0438 1.72819-.7623 3.28875-1.9018 4.42823l-.2256.2153C9.71628 12.3607 8.18274 13 6.5 13v-1c1.51904 0 2.89275-.6144 3.8892-1.6108C11.3856 9.39275 12 8.01904 12 6.5Z"/>' +
      '<path d="M9.39648 4.14648c.19527-.19526.51177-.19526.70702 0 .1953.19527.1953.51177 0 .70704L6.10352 8.85352c-.19527.19526-.51177.19526-.70704 0L3.39648 6.85352c-.19526-.19527-.19526-.51177 0-.70704.19527-.19526.51177-.19526.70704 0L5.75 7.79297l3.64648-3.64649Z"/>');
    if (v === '__online__') return s('<path d="M3 9l1.5-5h15L21 9"/><path d="M4 9v11h16V9"/><path d="M9 20v-6h6v6"/>');
    return I.layers;
  }
  function wireTop() {
    const b = document.getElementById('os-builder');
    wireEditorLangToggle(b);
    const backBtn = b.querySelector('#t-back');
    if (backBtn) backBtn.onclick = () => attemptLeave(() => { location.hash = (ED && ED.exitTo) || '#/online-store'; });
    b.querySelectorAll('[data-rail]').forEach((x) => x.onclick = () => {
      const mode = x.getAttribute('data-rail');
      const alreadyOpen = mode === 'settings' ? inSettings() : !inSettings();
      rememberCanvasScroll();
      if (alreadyOpen && !ED.fullPreview) { ED.fullPreview = true; rerender(); return; }
      ED.fullPreview = false;
      ED.leftMode = mode;
      if (ED.leftMode === 'settings') ED.selection = { kind: 'theme-settings' };
      else if (ED.selection.kind === 'theme-settings') ED.selection = defaultSelection();
      rerender();
    });
    const psel = b.querySelector('#t-page'); if (psel) psel.onclick = () => openPageSelector(psel);
    b.querySelectorAll('[data-dev]').forEach((x) => x.onclick = () => { const d = x.getAttribute('data-dev'); if (d !== ED.device) { ED.device = d; refreshTop(); refreshCanvas(); } });
    const inspector = b.querySelector('#t-inspector');
    if (inspector) inspector.onclick = () => togglePreviewControls();
    const preview = b.querySelector('#t-preview'); if (preview && !preview.disabled) preview.onclick = requestSavedPreview;
    const exitFull = b.querySelector('[data-exit-full-preview]'); if (exitFull) exitFull.onclick = () => exitFullPreview();
    const dis = b.querySelector('#t-discard'); if (dis && !dis.disabled) dis.onclick = onDiscard;
    const sv = b.querySelector('#t-save'); if (sv && !sv.disabled) sv.onclick = onSave;
    const pb = b.querySelector('#t-pub'); if (pb && !pb.disabled) pb.onclick = onPublish;
    const sa = b.querySelector('#t-saveas'); if (sa) sa.onclick = saveAsBcTemplate;
  }
  // Shopify-style inspector: hide preview hover rings, selection outlines, and name tags.
  function togglePreviewControls(force) {
    if (!ED || ED.previewOnly) return;
    const next = (force == null) ? !ED.previewControls : !!force;
    if (next === ED.previewControls) return;
    ED.previewControls = next;
    const b = document.getElementById('os-builder');
    if (b) b.classList.toggle('os-controls-off', !ED.previewControls);
    refreshTop();
    applyHighlight();
    const frame = document.getElementById('os-frame');
    if (frame && ED.previewControls && !ED.fullPreview) decorateBlockLabels(frame);
  }
  function saveAsBcTemplate(confirmed) {
    if (confirmed !== true && confirmProductState('save', () => saveAsBcTemplate(true), true)) return;
    const page = isCheckout() ? ED.checkoutPage : ED.currentPage;
    const ptKey = page === 'thankyou' || page === 'thank-you' ? 'thankyou' : page;
    const name = (window.prompt('Save as new template — name:', pageMenuLabel() + ' v2') || '').trim();
    if (!name) return;
    let store; try { store = JSON.parse(localStorage.getItem('bsio_bc_templates') || '{}'); } catch (e) { store = {}; }
    store[ptKey] = store[ptKey] || [];
    const sections = isCheckout()
      ? clone((((ED.theme.checkout.templates[page] || {}).list || []).find((t) => t.id === ckTplIdOf(page)) || {}).sections || [])
      : clone((pageSections() || []));
    store[ptKey].push({ id: 'saved-' + ptKey + '-' + (store[ptKey].length + 1), name: name, accent: '#1f8f4e', layout: page === 'checkout' ? '2col' : 'solo', sections: sections });
    try { localStorage.setItem('bsio_bc_templates', JSON.stringify(store)); } catch (e) {}
    toast('Saved as template: ' + name);
  }
  function rememberCanvasScroll() {
    const sc = document.getElementById('os-cscroll'); ED._canvasScroll = sc ? sc.scrollTop : 0;
  }
  function exitFullPreview() {
    if (!ED || !ED.fullPreview) return;
    rememberCanvasScroll(); ED.fullPreview = false; rerender();
  }

  // -------------------------------------------------------------- LEFT (tree / settings groups)
  function leftPanel() {
    const left = h('<div class="os-left"></div>');
    const ck = isCheckout();
    if (inSettings()) {
      left.innerHTML = '<div class="os-left-head">' + (ck ? 'Checkout settings' : 'Theme settings') + '</div><div class="os-left-scroll" id="os-tree">' + settingsTreeHint() + '</div>';
    } else if (ck) {
      left.innerHTML = '<div class="os-left-scroll os-ck-tree" id="os-tree">' + checkoutTreeHtml() + '</div>';
    } else {
      left.innerHTML = '<div class="os-left-head">Sections</div><div class="os-left-scroll" id="os-tree">' + treeHtml() + '</div>';
    }
    return left;
  }
  function settingsTreeHint() {
    const note = isCheckout()
      ? 'Global Checkout / Upsell / Downsell / Thank you styles. Component overrides win, then these settings, then system defaults.'
      : 'Global tokens — every Section & Block inherits from here unless overridden. Edit on the right; the preview updates live.';
    return '<div class="os-tree-note">' + esc(note) + '</div>' +
      sGroups().map((g) => '<div class="os-tree-row" data-sgrp="' + g.key + '"><span class="os-tr-ico">' + I.gear + '</span><span class="os-tr-name">' + esc(g.name) + '</span></div>').join('');
  }
  // Checkout tree — required components are locked; commerce components (PRD §14.1)
  // can be added / hidden / deleted / reordered.
  function ckTreeGroup(kind) {
    if (kind === 'checkout-header' || kind === 'announcement-bar') return 'header';
    if (kind === 'checkout-footer' || kind === 'checkout-policy-links') return 'footer';
    return 'checkout';
  }
  function checkoutTreeHtml() {
    const secs = pageSections();
    const offer = isOfferPage();
    const headerSecs = offer ? [] : secs.filter((s) => ckTreeGroup(s.kind) === 'header');
    const footerSecs = secs.filter((s) => ckTreeGroup(s.kind) === 'footer');
    const midSecs = secs.filter((s) => {
      const g = ckTreeGroup(s.kind);
      return g === 'checkout' || (offer && g === 'header');
    });
    const groupHead = (key, label) => '<button type="button" class="os-grp-head" data-grp="' + key + '">' + esc(label) + '</button>';
    let html = '';
    if (offer && secs.some(s => s.kind === MULTI_OFFER) && secs.some(s => s.kind === PRODUCT_CARD)) {
      html += '<div class="os-info" role="status">This page contains both Offer and Product. Remove one type to resolve the conflict.</div>';
    }
    if (headerSecs.length) {
      html += groupHead('header', 'Header group');
      if (ED.expand.header !== false) headerSecs.forEach((s) => { html += checkoutRow(s); });
    }
    html += groupHead('template', ckPageLabel(ED.checkoutPage));
    if (ED.expand.template !== false) {
      midSecs.forEach((s) => { html += checkoutRow(s); });
      html += '<div class="os-tree-add" data-add-ckcomp>' + I.plusCircle + ' Add section (' + ckAddableCount() + ')</div>';
    }
    if (footerSecs.length) {
      html += groupHead('footer', 'Footer group');
      if (ED.expand.footer !== false) footerSecs.forEach((s) => { html += checkoutRow(s); });
    }
    return html;
  }
  function treeCaret(hasBlocks, open, id) {
    if (!hasBlocks) return '<span class="os-row-caret ghost" aria-hidden="true"></span>';
    return '<span class="os-row-caret' + (open ? ' open' : '') + '" data-tog-sec="' + id + '">' + I.chevR + '</span>';
  }
  function treeLead(caretHtml, iconHtml, canDrag) {
    const ico = canDrag
      ? '<span class="os-tr-drag-slot"><span class="os-tr-grip" title="Drag to reorder section">' + I.grip + '</span><span class="os-tr-ico">' + iconHtml + '</span></span>'
      : '<span class="os-tr-ico">' + iconHtml + '</span>';
    return '<span class="os-row-lead">' + caretHtml + ico + '</span>';
  }
  function treeBlkLead(iconHtml, canDrag) {
    const left = canDrag
      ? '<span class="os-tr-grip" title="Drag to reorder block">' + I.grip + '</span>'
      : treeCaret(false, false, '');
    return '<span class="os-row-lead">' + left + '<span class="os-tr-ico">' + iconHtml + '</span></span>';
  }
  function checkoutRow(s) {
    const sel = ED.selection; const def = SECTIONS[s.kind];
    const active = sel.kind === 'section' && sel.sectionId === s.id;
    const hasBlocks = def && def.blocks && !(isOfferPage() && def.offerFlat);
    const open = ED.sectionExpand[s.id] !== false;
    const offerCore = isOfferCore(s.kind);
    const structure = isCheckoutStructure(s.kind);
    const addable = isCheckoutAddable(s.kind) || offerCore || structure;
    if (addable) {
      // Addable component (commerce or content). Draggable + hide / delete, and — for
      // content components that carry blocks — expandable with its block list + Add block.
      // Footer is pinned to the page bottom (PRD §5.3): selectable/hideable but not draggable.
      // Offer / Checkout structure sections are unlocked (hide/delete/re-add) but not zone-draggable.
      // Order Summary: section hide/delete; child blocks stay locked (all-or-nothing).
      const fixed = !!(def && def.fixedBottom);
      const pinnedTop = !!(def && def.pinnedTop);
      const pinned = fixed || pinnedTop || !!(def && def.pinned) || offerCore || structure;
      const lockTitle = fixed ? 'Pinned to page bottom' : (pinnedTop ? 'Top area only \u2014 can\u2019t be moved' : 'Bottom area only \u2014 can\u2019t be moved');
      const showPinLock = pinned && !offerCore && !structure;
      let h2 = '<div class="os-row sec' + (active ? ' active' : '') + (s.hidden ? ' hid' : '') + '"' + (pinned ? '' : ' draggable="true"') + ' data-sel-sec="' + s.id + '">' +
        treeLead(treeCaret(hasBlocks, open, s.id), ICON(def ? def.icon : 'layers'), !pinned) +
        '<span class="os-tr-name">' + esc(sectionLabel(s)) + alignBadge(s.kind) + '</span>' +
        rowActions(s.hidden, true) + (showPinLock ? '<span class="os-tr-lock" title="' + lockTitle + '">' + I.lock + '</span>' : '') + '</div>';
      if (hasBlocks && open) {
        const lockedBlocks = isOrderSummaryLockedBlocks(s.kind);
        // Some sections (e.g. Footer) render blocks grouped by kind into fixed regions rather than
        // in raw array order. Sort the tree display by that region order so it matches the preview.
        let blist = s.blocks || [];
        if (s.kind === 'checkout-offer-product') blist = blist.filter(b => b.kind !== 'liquid');
        if (def.blockTreeOrder) {
          const rank = (k) => { const i = def.blockTreeOrder.indexOf(k); return i < 0 ? 999 : i; };
          blist = blist.slice().sort((a, b) => rank(a.kind) - rank(b.kind));
        }
        blist.forEach((bl) => {
          const bActive = sel.kind === 'block' && sel.sectionId === s.id && sel.blockId === bl.id;
          if (lockedBlocks) {
            h2 += '<div class="os-row blk locked' + (bActive ? ' active' : '') + '" data-sel-blk="' + s.id + ':' + bl.id + '">' +
              treeBlkLead(ICON('layers')) + '<span class="os-tr-name">' + esc(blockLabel(s, bl)) + '</span>' +
              '<span class="os-tr-lock" title="Required with Order Summary">' + I.lock + '</span></div>';
          } else {
            h2 += '<div class="os-row blk' + (bActive ? ' active' : '') + (bl.hidden ? ' hid' : '') + '" draggable="true" data-sel-blk="' + s.id + ':' + bl.id + '">' +
              treeBlkLead(ICON('layers'), true) + '<span class="os-tr-name">' + esc(blockLabel(s, bl)) + '</span>' +
              rowActions(bl.hidden, true) + '</div>';
          }
        });
        if (!lockedBlocks) {
          const bd = blockAddInfo(s);
          if (bd) h2 += '<div class="os-tree-add sub" data-add-blk="' + s.id + '">' + I.plus + ' ' + esc(bd) + '</div>';
        }
      }
      return h2;
    }
    // Any leftover non-structure / non-addable row stays locked.
    let html = '<div class="os-row sec locked' + (active ? ' active' : '') + (s.hidden ? ' hid' : '') + '" data-sel-sec="' + s.id + '">' +
      treeLead(treeCaret(hasBlocks, open, s.id), ICON(def ? def.icon : 'layers')) +
      '<span class="os-tr-name">' + esc(sectionLabel(s)) + alignBadge(s.kind) + '</span>' +
      '<span class="os-tr-lock" title="Required component">' + I.lock + '</span></div>';
    if (hasBlocks && open) {
      (s.blocks || []).forEach((bl) => {
        const bActive = sel.kind === 'block' && sel.blockId === bl.id;
        html += '<div class="os-row blk locked' + (bActive ? ' active' : '') + '" data-sel-blk="' + s.id + ':' + bl.id + '">' +
          treeBlkLead(ICON('layers')) + '<span class="os-tr-name">' + esc(blockLabel(s, bl)) + '</span>' +
          '<span class="os-tr-lock">' + I.lock + '</span></div>';
      });
    }
    return html;
  }
  function treeHtml() {
    const sel = ED.selection;
    const groupHead = (key, label) => '<div class="os-grp-head" data-grp="' + key + '"><span class="os-caret' + (ED.expand[key] ? ' open' : '') + '">' + I.chevR + '</span>' + esc(label) + '</div>';
    let html = resourcePreviewHtml();
    // Header group
    html += groupHead('header', 'Header Group');
    if (ED.expand.header) {
      html += globalRow('announcement', 'Announcement bar', ED.theme.announcement, sel.kind === 'announcement');
      html += globalRow('header', 'Header', ED.theme.header, sel.kind === 'header');
    }
    // Template group
    html += groupHead('template', pageLabel().replace(/ page$/i, '') + ' Template');
    if (ED.expand.template) {
      pageSections().forEach((s) => { html += sectionRow(s); });
      html += '<div class="os-tree-add" data-add-sec>' + I.plusCircle + ' Add section (' + countAvailable() + ')</div>';
    }
    // Footer group
    html += groupHead('footer', 'Footer Group');
    if (ED.expand.footer) html += globalRow('footer', 'Footer', ED.theme.footer, sel.kind === 'footer');
    return html;
  }
  // Shopify-style Preview resource selector for Product / Collection templates. Selecting a
  // resource changes only the editor preview context; it never reassigns the template.
  function resourcePreviewHtml() {
    if (!isResourcePage()) return '';
    const pt = ED.currentPage; const tpl = curTpl(); const res = previewResource(pt);
    const usage = usageText(pt, tpl && tpl.assigned);
    const thumb = res && res.image
      ? '<span class="os-rp-thumb" style="background-image:url(' + esc(res.image) + ')"></span>'
      : '<span class="os-rp-thumb empty">' + I.image + '</span>';
    const status = pt === 'product' && res && res.status === 'draft'
      ? '<span class="os-resource-status">Draft</span>' : '';
    return '<div class="os-rp-context">' +
      '<div class="os-rp-template">' + esc((tpl && tpl.name) || pageLabel()) + '</div>' +
      (usage ? '<div class="os-rp-assigned">' + esc(usage) + '</div>' : '') +
      '<button class="os-rp-trigger" type="button" data-resource-preview>' +
        '<span class="os-rp-copy"><span class="os-rp-label">Preview</span><span class="os-rp-name">' + thumb +
          '<span class="os-rp-title">' + esc((res && res.title) || ('Select ' + pt)) + '</span>' + status + '</span></span>' +
        '<span class="os-rp-chev">' + I.chev + '</span>' +
      '</button>' +
    '</div>';
  }
  function countAvailable() { let n = 0; D.CATALOG.forEach((g) => g.entries.forEach((e) => { if (e.kind && SECTIONS[e.kind]) n++; })); return n; }
  function globalRow(scope, label, inst, active) {
    const def = SECTIONS[inst.kind];
    const hasBlocks = def && def.blocks;
    const open = ED.sectionExpand[scope] !== false;
    let html = '<div class="os-row global' + (active ? ' active' : '') + (inst.hidden ? ' hid' : '') + '" data-sel-global="' + scope + '">' +
      treeLead(treeCaret(hasBlocks, open, scope), ICON(def ? def.icon : 'layers')) +
      '<span class="os-tr-name">' + esc(label) + '</span>' +
      rowActions(inst.hidden, false) + '<span class="os-tr-lock" title="Global section">' + I.lock + '</span></div>';
    if (hasBlocks && open) {
      (inst.blocks || []).forEach((bl) => {
        const bActive = ED.selection.kind === 'block' && ED.selection.sectionId === scope && ED.selection.blockId === bl.id;
        html += '<div class="os-row blk' + (bActive ? ' active' : '') + (bl.hidden ? ' hid' : '') + '" draggable="true" data-sel-blk="' + scope + ':' + bl.id + '">' +
          treeBlkLead(ICON('layers'), true) + '<span class="os-tr-name">' + esc(blockLabel(inst, bl)) + '</span>' +
          rowActions(bl.hidden, true) + '</div>';
      });
      const bd = blockAddInfo(inst);
      if (bd) html += '<div class="os-tree-add sub" data-add-blk="' + scope + '">' + I.plus + ' ' + esc(bd) + '</div>';
    }
    return html;
  }
  function sectionRow(s) {
    const sel = ED.selection;
    const def = SECTIONS[s.kind];
    const active = sel.kind === 'section' && sel.sectionId === s.id;
    const hasBlocks = def && def.blocks;
    const open = ED.sectionExpand[s.id] !== false;
    const name = sectionLabel(s);
    let html = '<div class="os-row sec' + (active ? ' active' : '') + (s.hidden ? ' hid' : '') + '" draggable="true" data-sel-sec="' + s.id + '">' +
      treeLead(treeCaret(hasBlocks, open, s.id), ICON(def ? def.icon : 'layers'), true) +
      '<span class="os-tr-name">' + esc(name) + '</span>' +
      rowActions(s.hidden, true) + '</div>';
    if (hasBlocks && open) {
      (s.blocks || []).forEach((bl) => {
        const bActive = sel.kind === 'block' && sel.blockId === bl.id;
        html += '<div class="os-row blk' + (bActive ? ' active' : '') + (bl.hidden ? ' hid' : '') + '" draggable="true" data-sel-blk="' + s.id + ':' + bl.id + '">' +
          treeBlkLead(ICON('layers'), true) + '<span class="os-tr-name">' + esc(blockLabel(s, bl)) + '</span>' +
          rowActions(bl.hidden, true) + '</div>';
      });
      const bd = blockAddInfo(s);
      if (bd) html += '<div class="os-tree-add sub" data-add-blk="' + s.id + '">' + I.plus + ' ' + esc(bd) + '</div>';
    }
    return html;
  }
  function rowActions(hidden, canDelete) {
    return '<span class="os-tr-acts">' +
      (canDelete ? '<span class="os-tr-act danger" data-del title="Remove">' + I.trash + '</span>' : '') +
      '<span class="os-tr-act" data-vis title="' + (hidden ? 'Show' : 'Hide') + '">' + (hidden ? I.eyeOff : I.eye) + '</span></span>';
  }
  function blockAddInfo(s) {
    const def = SECTIONS[s.kind]; if (!def || !def.blocks) return null;
    if (isOfferPage() && def.offerFlat) return null;
    if (def.blocks.kinds) return 'Add block';
    const max = def.blocks.max || 99; if ((s.blocks || []).length >= max) return null;
    return 'Add ' + ((def.blocks.name || 'block').toLowerCase());
  }
  function alignTag(kind) {
    let tag = (SECTIONS[kind] && SECTIONS[kind].align) || '';
    [D.CHECKOUT_CATALOG, D.OFFER_CATALOG, D.THANKYOU_CATALOG].forEach((cat) => {
      (cat || []).forEach((g) => (g.entries || []).forEach((e) => { if (e.kind === kind && e.align) tag = e.align; }));
    });
    return tag;
  }
  function alignBadge(kind) {
    const tag = isOfferPage() ? reviewInfo(kind)[2] : alignTag(kind);
    return tag ? '<span class="os-align-tag os-align-' + tag + ' i18n-skip">' + tag + '</span>' : '';
  }
  function fieldAlignBadge(f) {
    let tag = f && (f.align === 'update' || f.align === 'new') ? f.align : '';
    if (isOfferPage()) {
      const section = pageSections().find(s => s.id === ED.selection.sectionId);
      const block = section?.blocks?.find(b => b.id === ED.selection.blockId);
      // Explicit field evidence only. A component-level delta never implies
      // that every field, option, or existing transaction is new.
      const fields = {
        'checkout-offer-product': {recommendation_rule:'update',recommended_product_type:'new',product_chrome:'new'},
        'checkout-offer-header': {logo_height:'new'},
        'checkout-offer-progress': {style:'update',markers:'new',step_count:'update',max_width:'new',bar_height:'new',track_inset:'new',completed_color:'new',completed_text_color:'new'},
        'checkout-countdown': {duration_days:'new',duration_hours:'new',duration_seconds:'new',label_days:'new',label_hours:'new',label_minutes:'new',label_seconds:'new',preview_expired:'new'},
        price: {discount_type:'update',discount_value:'update'},
        price_breakdown: {alignment:'update',show_breakdown:'update',shipping_mode:'update',shipping_line_name:'update'},
      };
      tag = fields[block?.kind || section?.kind]?.[f.key] || '';
    }
    return tag ? '<span class="os-align-tag os-align-' + tag + ' i18n-skip">' + tag + '</span>' : '';
  }
  function reviewInfo(kind, block) {
    const product = 'doxcnEkrotopCrlhDZ8ymW7KGQU';
    if (kind === 'checkout-offer-product') {
      if (block === 'price' || block === 'price_breakdown') return ['06',product,'update'];
      if (block === 'accept' || block === 'decline') return ['07',product,'update'];
      return [block ? '12' : '05',product,block ? '' : 'update'];
    }
    return ({
      'checkout-multi-offer':['04','doxcn91YnvEXXQvT6lF2mC9bOCe',''],
      'checkout-offer-accept':['07','doxcnoXsRuaCHgD9nYhOQAvqszc','new'],
      'checkout-offer-decline':['07','doxcnjfOwcYQRDumz76PNtK0Xmc','new'],
      'checkout-offer-header':['08','doxcnQEUxnsji84YMvsTp820rwc','update'],
      'checkout-offer-progress':['08','doxcniPKsjhicT0NQSuiv1sFXXc','update'],
      'checkout-countdown':['09','doxcnFC8of17eGf0ZtUMtkft3Ce','update'],
      'checkout-offer-image':['10','doxcn8TiNOg5OyoJbLJ90Dr7f5b','new'],
      'checkout-offer-video':['10','doxcn5O2msGx5NTdfAGov9drBnd','new'],
      'media-with-text':['10','doxcnqCegbZ3Nx2BSXQlEMds6tc','new'],
      'checkout-static-content':['11','doxcncbMmvLIdV0BGIJE0l0MNKc',''],
      'checkout-offer-divider':['11','doxcnBdH8ggo4pJXXkvPeiJMH5e','new'],
      'checkout-policy-links':['11','doxcnVxHSIw7j3mYfaZux9VRUj8',''],
      'checkout-dynamic':['11','doxcnqoKqDa0Zpswgj0eB4dCdhh',''],
      'checkout-trustpilot':['11','doxcnqwxlM9TKG5QaSXZ3tfhhDe',''],
      'checkout-review-card':['11','doxcnFIZqBOMoGVXO0WJGYxOZ2f',''],
      'checkout-testimonials':['11','doxcnAX032HuyMqEh7rbK5RCKog',''],
      'checkout-fb-comments':['11','doxcnpme21878uW6KoMYSLAdJCc',''],
      'checkout-trust-badges':['11','doxcnpvTtzC9sG6JKvAdtahvUMc',''],
      'checkout-payment-icons':['11','doxcnbRrIFYUjeVlCzgomUSjcze',''],
    })[kind] || ['03','doxcnGzIwXDJGQImK6p2NDElQ8d',''];
  }
  function sectionLabel(s) {
    const def = SECTIONS[s.kind];
    if (s.kind === 'checkout-static-content' || s.kind === 'checkout-offer-product') return def ? def.name : s.kind;
    // Top recap bar label. On Checkout the full itemized Order summary also shows on
    // mobile, so the bar keeps the "(Mobile)" qualifier to stay distinguishable. On
    // Thank you the bar is the ONLY mobile summary, so "(Mobile)" is redundant → plain
    // "Order summary". Independent of the buyer-facing heading text.
    if (s.kind === 'checkout-order-summary-bar') return isThankyou() ? 'Order summary' : 'Order summary (Mobile)';
    const head = s.settings && (s.settings.heading || s.settings.logoText || s.settings.title);
    if (head && window.BSRichText.titleText(head).trim()) return window.BSRichText.titleText(head).trim();
    return def ? def.name : s.kind;
  }
  function blockLabel(s, bl) {
    const def = SECTIONS[s.kind]; const bd = blockDef(def, bl.kind);
    const base = bd ? bd.name : (bl.kind || 'Block');
    if (s.kind === 'checkout-offer-product') return base;
    const head = bl.settings && (bl.settings.heading || bl.settings.question || bl.settings.title || bl.settings.author || bl.settings.label);
    if (typeof head === 'string' && head.trim().toLowerCase() === String(base).toLowerCase()) return base;
    if (head && window.BSRichText.titleText(head).trim()) return base + ' · ' + window.BSRichText.titleText(head).trim().slice(0, 22);
    return base;
  }

  function wireLeft() {
    const b = document.getElementById('os-builder'); const tree = b.querySelector('#os-tree');
    if (inSettings()) {
      tree.querySelectorAll('[data-sgrp]').forEach((r) => r.onclick = () => { const k = r.getAttribute('data-sgrp'); ED.settingsExpand[sExpKey(k)] = true; ED.selection = { kind: 'theme-settings' }; refreshRight(); setTimeout(() => { const el = document.querySelector('#os-set-' + k); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 30); });
      return;
    }
    if (isCheckout()) {
      tree.querySelectorAll('[data-tog-sec]').forEach((c) => c.onclick = (e) => { e.stopPropagation(); const id = c.getAttribute('data-tog-sec'); ED.sectionExpand[id] = ED.sectionExpand[id] === false ? true : false; refreshTree(); });
      // Required rows: plain select. Commerce rows carry hide / delete actions (bindRow).
      tree.querySelectorAll('[data-sel-sec]').forEach((r) => {
        if (r.querySelector('[data-vis],[data-del]')) bindRow(r, () => select({ kind: 'section', sectionId: r.getAttribute('data-sel-sec') }));
        else r.onclick = (e) => { if (e.target.closest('[data-tog-sec]')) return; select({ kind: 'section', sectionId: r.getAttribute('data-sel-sec') }); };
      });
      // Locked Order-Summary blocks: plain select. Content-component blocks carry hide /
      // delete actions, so they go through bindRow.
      tree.querySelectorAll('[data-sel-blk]').forEach((r) => {
        const sel = () => { const p = r.getAttribute('data-sel-blk').split(':'); select({ kind: 'block', sectionId: p[0], blockId: p[1] }); };
        if (r.querySelector('[data-vis],[data-del]')) bindRow(r, sel); else r.onclick = sel;
      });
      tree.querySelectorAll('[data-add-blk]').forEach((r) => r.onclick = (e) => { e.stopPropagation(); addBlock(r.getAttribute('data-add-blk'), e.currentTarget); });
      const addC = tree.querySelector('[data-add-ckcomp]'); if (addC) addC.onclick = (e) => openAddCheckoutComponent(e.currentTarget);
      wireDrag(tree);
      return;
    }
    const rp = tree.querySelector('[data-resource-preview]');
    if (rp) rp.onclick = (e) => { e.stopPropagation(); openResourcePicker(rp); };
    tree.querySelectorAll('[data-grp]').forEach((g) => g.onclick = () => { const k = g.getAttribute('data-grp'); ED.expand[k] = !ED.expand[k]; refreshTree(); });
    tree.querySelectorAll('[data-tog-sec]').forEach((c) => c.onclick = (e) => { e.stopPropagation(); const id = c.getAttribute('data-tog-sec'); ED.sectionExpand[id] = ED.sectionExpand[id] === false ? true : false; refreshTree(); });
    tree.querySelectorAll('[data-sel-global]').forEach((r) => bindRow(r, () => select({ kind: r.getAttribute('data-sel-global') })));
    tree.querySelectorAll('[data-sel-sec]').forEach((r) => bindRow(r, () => select({ kind: 'section', sectionId: r.getAttribute('data-sel-sec') })));
    tree.querySelectorAll('[data-sel-blk]').forEach((r) => bindRow(r, () => { const p = r.getAttribute('data-sel-blk').split(':'); select({ kind: 'block', sectionId: p[0], blockId: p[1] }); }));
    const addS = tree.querySelector('[data-add-sec]'); if (addS) addS.onclick = (e) => openAddSection(e.currentTarget);
    tree.querySelectorAll('[data-add-blk]').forEach((r) => r.onclick = (e) => { e.stopPropagation(); addBlock(r.getAttribute('data-add-blk'), e.currentTarget); });
    wireDrag(tree);
  }
  function bindRow(r, onSel) {
    r.onclick = (e) => { if (e.target.closest('[data-vis]') || e.target.closest('[data-del]') || e.target.closest('[data-tog-sec]')) return; onSel(); };
    const vis = r.querySelector('[data-vis]'); if (vis) vis.onclick = (e) => { e.stopPropagation(); toggleHidden(r); };
    const del = r.querySelector('[data-del]'); if (del) del.onclick = (e) => { e.stopPropagation(); confirmDelete(r); };
  }

  // -------------------------------------------------------------- CENTER (preview canvas)
  function centerPanel() {
    const c = h('<div class="os-center"></div>');
    if (ED.buyerEmbed) {
      c.innerHTML = '<div class="os-canvas-scroll" id="os-cscroll"><div class="os-frame i18n-skip ' + ED.device + '" id="os-frame">' + canvasHtml() + '</div></div>';
      return c;
    }
    const hint = ED.fullPreview ? '' : usageScopeHint();
    c.innerHTML = '<div class="os-canvas-bar"><span data-preview-bar-text>' + esc(previewBarText()) + '</span>' +
      (ED.fullPreview ? '<button type="button" data-exit-full-preview>Exit full-width preview <kbd>Esc</kbd></button>' : '') + '</div>' +
      (hint ? '<div class="os-scope-hint">' + I.info + '<span>' + esc(hint) + '</span></div>' : '') +
      '<div class="os-canvas-scroll" id="os-cscroll"><div class="os-frame i18n-skip ' + ED.device + '" id="os-frame">' + canvasHtml() + '</div></div>';
    return c;
  }
  function previewBarText() {
    const resource = isResourcePage() ? previewResource() : null;
    const prefix = ED.fullPreview
      ? ((isDirty() || hasDraft()) ? 'Draft preview' : 'Published preview')
      : (isCheckout() ? 'Preview' : 'Live preview');
    return prefix + ' · ' + pageLabel() +
      (resource ? ' · ' + resource.title : '') +
      ' · ' + (ED.device === 'desktop' ? 'Desktop' : 'Mobile');
  }
  // Editor-top usage-scope reminder for Online Store resource templates.
  function usageScopeHint() {
    let pt, t, count;
    if (isCheckout()) return '';
    pt = ED.currentPage; t = curTpl(); count = t && t.assigned;
    if (!t || typeof count !== 'number' || count <= 0) return '';
    const noun = (D.PAGE_OPTIONS.find((p) => p.value === pt) || {}).noun || 'items';
    return 'This template is assigned to ' + count + ' ' + noun + '. Changes will apply to all assigned ' + noun + '.';
  }
  function canvasHtml() {
    if (isCheckout()) {
      if (isThankyou()) return thankyouCanvasHtml();
      if (isOfferPage()) return offerCanvasHtml();
      return checkoutCanvasHtml();
    }
    let html = '';
    const secs = pageSections().filter((s) => !s.hidden);
    const first = secs[0];
    const transHdr = !!(first && first.kind === 'collection-banner' && first.settings && first.settings.allow_transparent_header) && !ED.theme.header.hidden;
    html += wrapGlobal('announcement', ED.theme.announcement);
    if (transHdr) {
      html += '<div class="os-transhdr">' + wrapGlobal('header', ED.theme.header, true) + wrapSection(first, true) + '</div>';
      secs.slice(1).forEach((s) => { html += wrapSection(s, false); });
    } else {
      html += wrapGlobal('header', ED.theme.header);
      secs.forEach((s, i) => { html += wrapSection(s, i === 0); });
    }
    html += wrapGlobal('footer', ED.theme.footer);
    if (!secs.length) html += '<div class="os-empty-canvas">This template has no visible sections.<br>Add one from the left, or switch page type.</div>';
    return html;
  }
  function thankyouPreviewScenario() {
    const tpl = curCkTpl();
    if (tpl && tpl.previewOrderScenario) return tpl.previewOrderScenario;
    if (curCkTplId() === 'survey-thankyou') return 'dual';
    if (curCkTplId() === 'base-order') return 'base';
    return 'standard';
  }
  function isOfferLine(line) {
    const source = line && (line.lineSource || (line.downsell ? 'DOWNSELL' : (line.upsell ? 'UPSELL' : '')));
    return source === 'UPSELL' || source === 'DOWNSELL';
  }
  function offerLinesLast(lines) {
    const list = Array.isArray(lines) ? lines : [];
    return list.filter((line) => !isOfferLine(line)).concat(list.filter(isOfferLine));
  }
  function recalculatePreviewOrder(order) {
    order.subtotal = (order.lines || []).reduce((total, line) =>
      total + (+line.price || 0) * (+line.qty || 1), 0);
    const discount = (order.discounts || []).reduce((total, item) =>
      total + (+item.amount || 0) + (+item.product || 0) + (+item.order || 0) + (+item.shipping || 0), 0);
    order.total = order.subtotal - discount + (+order.shipping || 0) + (+order.tax || 0);
    order.paid = order.total;
    return order;
  }
  function dualOrderPreviewSnapshot(snapshot) {
    snapshot.orders = (snapshot.orders || []).map((order) => {
      order.lines = offerLinesLast(order.lines);
      return order;
    });
    snapshot.lines = snapshot.orders.reduce((all, order) => all.concat(order.lines || []), []);
    return snapshot;
  }
  function singleOrderPreviewSnapshot(snapshot, scenario) {
    const orders = Array.isArray(snapshot.orders) ? snapshot.orders : [];
    const order = orders.find((item) => item.orderRole === 'BASE') || orders[0];
    const asCheckoutLine = (line) => Object.assign({}, line, {
      compareAt: isOfferLine(line) ? null : line.compareAt,
      lineSource: 'CHECKOUT',
      upsell: false,
      downsell: false,
    });
    if (!order) {
      if (scenario === 'standard') snapshot.lines = (snapshot.lines || []).map(asCheckoutLine);
      return snapshot;
    }
    order.lines = scenario === 'standard'
      ? (order.lines || []).filter((line) => line.fixtureType !== 'subscription' && line.fixtureType !== 'bundle').map(asCheckoutLine)
      : offerLinesLast(order.lines);
    recalculatePreviewOrder(order);
    snapshot.orders = [order];
    snapshot.orderNumber = order.orderNumber || snapshot.orderNumber;
    snapshot.lines = clone(order.lines || []);
    snapshot.subtotal = +order.subtotal || 0;
    snapshot.shipping = +order.shipping || 0;
    snapshot.tax = +order.tax || 0;
    snapshot.total = +order.total || 0;
    snapshot.totalPaid = order.paid != null ? +order.paid : snapshot.total;
    return snapshot;
  }
  function thankyouSnapshot() {
    const snap = clone(D.THANKYOU_SNAPSHOT || {});
    if (window.BCTips && (BCTips.demo || OS.ckState.tipReceipt)) {
      const receipt = BCTips.latest(OS.ckState.tipReceipt);
      if (receipt) return Object.assign(snap, BCTips.snapshot(receipt));
    }
    const accepted = Array.isArray(OS.ckState['post-purchase-accepted-lines'])
      ? clone(OS.ckState['post-purchase-accepted-lines']) : [];
    const offerFlow = (OS.ckState || {})['post-purchase-offer-flow'] || {};
    const scenario = thankyouPreviewScenario();
    if (!accepted.length && !offerFlow.visited) {
      return scenario === 'dual' ? dualOrderPreviewSnapshot(snap) : singleOrderPreviewSnapshot(snap, scenario);
    }
    const orders = Array.isArray(snap.orders) ? snap.orders : [];
    if (orders.length) {
      orders.forEach((order) => {
        order.lines = (order.lines || []).filter((line) =>
          !line.upsell && !line.downsell && line.lineSource !== 'UPSELL' && line.lineSource !== 'DOWNSELL');
      });
      accepted.forEach((line) => {
        line.lineSource = line.downsell ? 'DOWNSELL' : 'UPSELL';
        const role = line.orderRole || (offerFlow.mergeWindowClosed ? 'LATE_UPSELL' : 'BASE');
        const target = orders.find((order) => order.orderRole === role) ||
          orders.find((order) => order.orderRole === 'BASE') || orders[0];
        if (target) {
          target.lines.push(line);
          target.shipping=(+target.shipping || 0) + (+line.offerShipping || 0);
        }
      });
      snap.orders = orders.filter((order) => (order.lines || []).length > 0).map((order) => {
        order.subtotal = order.lines.reduce((total, line) =>
          total + (+line.price || 0) * (+line.qty || 1), 0);
        const orderDiscount = (order.discounts || []).reduce((total, item) =>
          total + (+item.amount || 0) + (+item.product || 0) + (+item.order || 0) + (+item.shipping || 0), 0);
        order.total = order.subtotal - orderDiscount + (+order.shipping || 0) + (+order.tax || 0);
        order.paid = order.total;
        return order;
      });
      snap.lines = snap.orders.reduce((all, order) => all.concat(order.lines || []), []);
      snap.subtotal = snap.orders.reduce((total, order) => total + (+order.subtotal || 0), 0);
      snap.shipping = snap.orders.reduce((total, order) => total + (+order.shipping || 0), 0);
      snap.tax = snap.orders.reduce((total, order) => total + (+order.tax || 0), 0);
      snap.total = snap.orders.reduce((total, order) => total + (+order.total || 0), 0);
      snap.totalPaid = snap.orders.reduce((total, order) => total + (+order.paid || 0), 0);
    } else {
      snap.lines = (snap.lines || []).filter((line) => !line.upsell && !line.downsell).concat(accepted);
      snap.shipping=accepted.reduce((sum,line)=>sum+(+line.offerShipping || 0),+snap.shipping || 0);
      snap.subtotal = snap.lines.reduce((total, line) => total + (+line.price || 0) * (+line.qty || 1), 0);
      snap.discount = (snap.discounts || []).reduce((total, item) =>
        total + (+item.product || 0) + (+item.order || 0) + (+item.shipping || 0), 0);
      snap.total = snap.subtotal - snap.discount + (+snap.shipping || 0) + (+snap.tax || 0);
    }
    if (accepted[0] && accepted[0].currency) snap.currency = accepted[0].currency;
    return scenario === 'dual' ? dualOrderPreviewSnapshot(snap) : singleOrderPreviewSnapshot(snap, scenario);
  }
  function ctxFor(scope, id, selBool, selBlk, isFirst, transHdr) { return { mob: ED.device === 'mobile', tokens: tokens(), scope, sectionId: id, selected: selBool, selectedBlockId: selBlk, sample: D.SAMPLE, resource: isResourcePage() ? previewResource() : null, isFirst: !!isFirst, transparentHeader: !!transHdr, page: ED.currentPage, surface: ED.surface, checkoutPage: ED.checkoutPage, checkoutTemplateId: isCheckout() ? curCkTplId() : '', precedingUpsellTemplateId: isCheckout() ? ckTplIdOf('upsell') : '', checkout: D.CHECKOUT_MOCK, offer: isOfferPage() ? ((D.OFFER_MOCKS || {})[ED.checkoutPage] || null) : null, snapshot: isThankyou() ? thankyouSnapshot() : null, ckAddons: CK_ADDONS }; }
  function productCtx(ctx, inst) {
    if (inst.kind === 'checkout-offer-product') ctx.shippingPolicyId = pageSections().find(s => s.kind === 'checkout-policy-links')?.settings?.shipping_policy_page;
    return ctx;
  }

  // -------------------------------------------------------------- CHECKOUT canvas
  // Fixed two-column layout on PC (form + summary); single column on mobile with a
  // collapsed Order Summary on top (PRD §7). Each component is still a selectable
  // `.os-sec`, so the shared wireCanvas()/hydrate() pipeline works unchanged.
  function parseCustomTip(text) {
    const value = text.trim();
    return /^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(value) ? BCTips.cents(value) : NaN;
  }
  function paymentBusy(state) {
    return !!(state.tipPending || state.pendingCoupons);
  }
  function syncPaymentBusy() {
    const cta = document.querySelector('#os-frame [data-ck-cta]');
    if (!cta) return;
    const busy = paymentBusy(OS.ckState);
    cta.disabled = busy;
    cta.classList.toggle('loading', busy);
    cta.setAttribute('aria-busy', String(busy));
  }
  // Both mobile summaries can apply codes concurrently. Keep the lock on the
  // checkout state so replacing the canvas cannot release it prematurely.
  function ckApplyCoupon(code, onError) {
    const state = OS.ckState;
    state.pendingCoupons = (state.pendingCoupons || 0) + 1;
    syncPaymentBusy();
    setTimeout(() => {
      state.pendingCoupons--;
      if (state !== OS.ckState || !ED || !isCheckout() || ED.checkoutPage !== 'checkout') return;
      const key = code.toUpperCase();
      const entry = D.CHECKOUT_MOCK.coupons?.[key];
      const list = state['ck-coupons'] || [];
      if (entry == null || list.some(c => c.code === key)) {
        syncPaymentBusy();
        onError(entry == null ? 'Enter a valid discount code' : 'This code is already applied');
        return;
      }
      const norm = typeof entry === 'number' ? { product: entry } : entry;
      const product = +norm.product || 0, order = +norm.order || 0, shipping = +norm.shipping || 0;
      state['ck-coupons'] = list.concat({ code: key, product, order, shipping, amount: product + order + shipping });
      // The click has finished bubbling. Replace totals and the locked CTA together.
      refreshCanvas();
    }, 600);
  }
  function tipSection(secs) {
    return (secs || []).find((s) => s.kind === 'checkout-add-tip' && !s.hidden) || null;
  }
  function tipScope() {
    return (ED && ED.checkoutPage ? ED.checkoutPage : '') + ':' + (ED ? curCkTplId() : '');
  }
  function syncTipScope() {
    const scope = tipScope();
    if (OS.ckState.tipScope === scope) return;
    OS.ckState.tipScope = scope;
    OS.ckState.tipChoice = {};
    OS.ckState.tipPending = null;
    OS.ckState.tipSectionId = null;
    OS.ckState.tipCollapsed = null;
  }
  function tipStoreName() {
    if (window.BCTips && typeof BCTips.store === 'function') {
      const store = BCTips.store();
      if (store && store.name) return store.name;
    }
    return (window.SITE && SITE.store) || (D.CHECKOUT_MOCK && D.CHECKOUT_MOCK.storeName) || 'Store';
  }
  function tipPlainCopy(value, fallback) {
    let text = '';
    if (window.BSRichText && typeof BSRichText.titleText === 'function') text = BSRichText.titleText(value);
    else text = String(value || '');
    text = String(text || '').replace(/\u00a0/g, ' ').trim();
    return text || fallback || '';
  }
  function tipLabelHtml(settings) {
    const text = tipPlainCopy(settings && settings.checkbox_label, 'Show your support for the team at {shop_name}');
    return esc(text.replace(/\{shop_name\}/g, tipStoreName()));
  }
  function tipAccentColor() {
    const accent = ED && ED.theme && ED.theme.checkout && ED.theme.checkout.settings && ED.theme.checkout.settings.accent;
    return (accent && accent.accent_color) || '#121212';
  }
  OS.ckAccentColor = tipAccentColor;
  const tipPresetLegal = {};
  function tipPresetFormatOk(value) {
    return /^\d+(\.\d{1,2})?$/.test(value) && Number(value) > 0;
  }
  function tipPreviewPresets(section, settings) {
    const id = section && section.id ? section.id : 'tip';
    const slot = tipPresetLegal[id] || (tipPresetLegal[id] = {});
    const defaults = { preset_1: '10', preset_2: '15', preset_3: '20' };
    return ['preset_1', 'preset_2', 'preset_3'].map((key) => {
      const text = String(settings && settings[key] != null ? settings[key] : '').trim();
      if (!text) return '';
      if (tipPresetFormatOk(text) && Number(text) <= 100) {
        slot[key] = text;
        return text;
      }
      if (tipPresetFormatOk(text) && Number(text) > 100) {
        slot[key] = '100';
        return '100';
      }
      if (!slot[key]) {
        const fallback = String(defaults[key]);
        slot[key] = fallback;
      }
      return slot[key];
    }).filter(Boolean);
  }
  function tipCustomLimitCents(settings) {
    const raw = String(settings && settings.custom_limit_amount != null ? settings.custom_limit_amount : '1000').trim();
    if (!/^\d+(\.\d{1,2})?$/.test(raw) || !(Number(raw) > 0)) return null;
    const usd = Number(raw);
    const currency = (D.CHECKOUT_MOCK && D.CHECKOUT_MOCK.currency) || 'USD';
    if (currency === 'USD') return Math.round(usd * 100);
    const list = window.DATA_SETTINGS && DATA_SETTINGS.currency && DATA_SETTINGS.currency.list;
    const row = Array.isArray(list) ? list.find((item) => item.currency_code === currency) : null;
    const rate = row && Number(row.exchange_rate);
    if (!rate) return null;
    const decimals = row.exchange_rate_decimal == null ? 2 : Number(row.exchange_rate_decimal);
    const factor = Math.pow(10, decimals);
    return Math.round(usd * rate * factor) * Math.round(100 / factor);
  }
  function tipLimitCents(base, settings) {
    if (!settings || settings.limit_custom === false) return Infinity;
    const custom = tipCustomLimitCents(settings);
    return custom == null ? Infinity : custom;
  }
  function calculateTipCheckout(secs, addons) {
    const api = window.BCTips;
    const section = tipSection(secs);
    const settings = section ? (section.settings || {}) : {};
    const mock = D.CHECKOUT_MOCK;
    const state = OS.ckState;
    syncTipScope();
    if (section && state.tipSectionId && state.tipSectionId !== section.id) {
      state.tipChoice = {};
      state.tipPending = null;
    }
    state.tipSectionId = section ? section.id : null;
    const lines = mock.cart.concat(addons.lines);
    const discounts = state['ck-coupons'] || [];
    const sum = field => discounts.reduce((n, d) => n + api.cents(d[field] || 0), 0);
    const subtotal = lines.reduce((n, l) => n + api.cents(l.price) * l.qty, 0);
    // Percent base is merchandise after product and order discounts.
    // Shipping, tax, shipping insurance, and VIP stay in the payable total.
    const merchandise = lines.reduce((n, l) => n + (l.excludeFromTipBase ? 0 : api.cents(l.price) * l.qty), 0);
    const base = Math.max(0, merchandise - sum('product') - sum('order'));
    const ship = mock.shippingMethods.find(s => s.id === (state['ck-shipping']?.id || mock.selectedShipping)) || mock.shippingMethods[0];
    const shipping = api.cents(ship.price);
    const discount = merchandise - base + sum('shipping');
    const tax = secs.find(s => s.kind === 'checkout-order-summary')?.blocks?.some(b => b.kind === 'tax') ? api.cents(mock.tax) : 0;
    const rows = addons.rows.slice();
    const active = !!section;
    const limit = tipLimitCents(base, settings);
    const capped = (cents) => Number.isFinite(limit) ? Math.min(limit, cents) : cents;
    const amount = p => capped(Math.round(base * Math.round(Number(p) * 1000) / 100000));
    const presets = tipPreviewPresets(section, settings);
    const collapsed = settings.collapsed !== false;
    // Merchant toggling hide/show must reset the preview choice. A buyer opening
    // the card does not change this setting, so that open state stays.
    if (active && state.tipCollapsed != null && state.tipCollapsed !== collapsed) {
      state.tipChoice = collapsed ? {} : { open: true };
      state.tipPending = null;
    }
    if (active) state.tipCollapsed = collapsed;
    const reset = !active || (state.tipChoice?.percent && !presets.includes(state.tipChoice.percent));
    let choice = reset ? (collapsed ? {} : { open: true }) : state.tipChoice || {};
    if (!collapsed && !choice.open && !choice.percent && !choice.other && !choice.custom) choice = { open: true };
    // Editing hides the inline error, but an invalidated tip still needs a
    // successful Add or explicit cancellation. Clearing it is not a first blank.
    if (Number.isFinite(limit) && choice.custom > limit) choice = { ...choice, custom: undefined, error: true, needsApply: true };
    // Pending changes keep the last payable total visible, never payable, until
    // both summary surfaces can commit the same new amount.
    const pending = reset ? null : state.tipPending;
    const tip = pending ? pending.previous : choice.percent ? amount(choice.percent) : choice.custom || 0;
    const total = subtotal - discount + shipping + tax + tip + rows.reduce((n,r) => n + api.cents(r.amount), 0);
    const checkout = { lines, discounts, subtotal, shipping, method: ship.name, discount, tax, rows, tip, total };
    return { section, settings, active, presets, amount, choice, pending, limit, collapsed, checkout };
  }
  function prepareTipCheckout(secs) {
    if (!window.BCTips || !isCheckout() || ED.checkoutPage !== 'checkout') {
      OS.ckTip = null;
      return;
    }
    const view = calculateTipCheckout(secs, CK_ADDONS);
    const tipMoney = n => '$' + n.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
    CK_ADDONS.tipMoney = view.active ? tipMoney : null;
    OS.ckState.tipChoice = view.choice;
    OS.ckState.tipPending = view.pending;
    OS.ckState.tipLimit = view.limit;
    OS.ckState.tipCheckout = view.checkout;
    OS.ckTip = view;
    if (!view.active) {
      OS.ckState.tipChoice = {};
      OS.ckState.tipPending = null;
      OS.ckState.tipCollapsed = null;
      return;
    }
    if (view.checkout.tip || view.pending) CK_ADDONS.rows.push({ label: 'Tip', amount: view.checkout.tip / 100, tipPending: !!view.pending });
  }
  function tippingMarkup(settings) {
    const view = OS.ckTip;
    if (!view || !view.active) return '';
    const cfg = settings || view.settings || {};
    const { presets, amount, choice, pending, limit, collapsed, checkout } = view;
    const tip = checkout.tip;
    const tipMoney = CK_ADDONS.tipMoney || (n => '$' + Number(n).toFixed(2));
    const busy = !!pending?.submit;
    const draft = choice.text || '';
    const disabled = busy || !draft.trim() || parseCustomTip(draft) === choice.custom;
    const action = choice.custom ? 'Update' : 'Add';
    const selected = cfg.selected_color || 'var(--ck-accent)';
    const open = collapsed ? !!choice.open : true;
    const noneSelected = !collapsed && !choice.percent && !choice.other && !choice.custom;
    const option = (id, label, on) => `<button type="button" data-tip-option="${esc(id)}" aria-pressed="${!!on}">${label}</button>`;
    const buttons = presets.map(p => option(p, `${esc(p)}%<small>${tipMoney(amount(p)/100)}</small>`, choice.percent === p)).join('') +
      option('other', 'Other', choice.other) + (collapsed ? '' : option('none', 'None', noneSelected));
    const heading = String(cfg.heading == null || !String(cfg.heading).trim() ? 'Add tip' : cfg.heading).trim() || 'Add tip';
    const thanks = tipPlainCopy(cfg.thank_you_message, 'Thank you, we appreciate it.');
    const over = Number.isFinite(limit)
      ? 'Enter a tip of ' + tipMoney(limit / 100) + ' or less.'
      : 'Enter a tip greater than 0, with up to 2 decimal places.';
    const head = collapsed
      ? `<label class="tip-toggle"><span class="tip-check${open ? ' on' : ''}" data-tip-expand role="checkbox" aria-checked="${open ? 'true' : 'false'}" tabindex="0"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg></span><span>${tipLabelHtml(cfg)}</span></label>`
      : `<div class="tip-copy">${tipLabelHtml(cfg)}</div>`;
    return `<section class="cksec ck-tipping" style="--tip-sel:${esc(selected)}">
      <h2 class="ck-h">${esc(heading)}</h2>
      <div class="tip-box${open ? ' open' : ''}">
        ${head}
        ${!open ? '' : `<div class="tip-body"><div class="tip-buttons">${buttons}</div>
          ${choice.other ? `<div class="tip-custom">
            <label class="tip-field"><span class="tip-label">Custom tip</span><span class="tip-currency">$</span>
              <input inputmode="decimal" aria-label="Custom tip" aria-describedby="ck-tip-error" aria-invalid="${!!choice.error}" placeholder=" " value="${esc(draft)}" ${busy ? 'readonly' : ''}></label>
            <button type="button" data-tip-apply aria-busy="${busy}" aria-label="${busy ? action === 'Add' ? 'Adding…' : 'Updating…' : action}" ${disabled ? 'disabled' : ''}>${action}</button></div>
          <div role="alert" id="ck-tip-error" ${choice.error ? '' : 'hidden'}>${esc(over)}</div>` : ''}
          ${tip && (choice.percent || choice.custom) ? '<div class="tip-thanks">' + esc(thanks) + '</div>' : ''}</div>`}
      </div></section>`;
  }
  OS.ckTipMarkup = function (settings) { return tippingMarkup(settings); };

  function wireTipping(frame) {
    const box = frame.querySelector('.ck-tipping');
    const cta = frame.querySelector('[data-ck-cta]');
    const state = OS.ckState;
    if (cta) syncPaymentBusy();
    if (box) {
      const refreshTip = () => {
        const summaries = () => document.querySelectorAll('#os-frame [data-ck-summary]');
        const collapsed = Array.from(summaries(), node => node.classList.contains('collapsed'));
        refreshCanvas();
        summaries().forEach((node,i) => {
          if (i < collapsed.length) node.classList.toggle('collapsed', collapsed[i]);
        });
      };
      const choose = (next, submit = false) => {
        const previous = state.tipCheckout.tip;
        state.tipChoice = next;
        if (!submit && !next.percent && !previous) {
          state.tipPending = null;
          refreshTip();
          return;
        }
        const request = state.tipPending = { previous, submit };
        refreshTip();
        setTimeout(() => {
          // An insurance or coupon change replaces the DOM, not this request.
          // A new selection, however, must supersede the old request.
          if (OS.ckState !== state || state.tipPending !== request) return;
          state.tipPending = null;
          if (submit) {
            const value = next.text.trim();
            const custom = parseCustomTip(value);
            const overLimit = Number.isFinite(state.tipLimit) && custom > state.tipLimit;
            if (!Number.isFinite(custom) || custom < 1 || overLimit) {
              state.tipChoice = { open:true, other:true, text:value, error:true, needsApply:true };
            } else {
              state.tipChoice = { open:true, other:true, text:value, custom };
            }
          }
          if (!ED || !isCheckout() || ED.checkoutPage !== 'checkout') return;
          const focused = document.activeElement?.matches('.tip-custom input');
          const caret = focused && document.activeElement.selectionStart;
          refreshTip();
          const field = document.querySelector('#os-frame .tip-custom input');
          if (field && (focused || state.tipChoice.error)) {
            field.focus({preventScroll:true});
            if (focused) field.setSelectionRange(caret,caret);
          }
        }, 600);
      };
      const expand = box.querySelector('[data-tip-expand]');
      const toggleTip = () => {
        const open = expand.getAttribute('aria-checked') !== 'true';
        choose(open ? { open: true } : {});
      };
      if (expand) {
        const row = expand.closest('label') || expand;
        row.onclick = (event) => { event.preventDefault(); toggleTip(); };
        expand.onkeydown = (event) => {
          if (event.key === ' ' || event.key === 'Enter') { event.preventDefault(); toggleTip(); }
        };
      }
      box.querySelectorAll('[data-tip-option]').forEach(button => button.onclick = () => {
        const value = button.dataset.tipOption;
        if (value === 'other') {
          if (!state.tipChoice.other) choose({ open: true, other: true });
        } else choose(value === 'none' ? { open: true } : { open: true, percent: value });
      });
      const input = box.querySelector('.tip-custom input');
      if (input) {
        const button = box.querySelector('[data-tip-apply]');
        input.oninput = () => {
          state.tipChoice.text = input.value;
          state.tipChoice.error = false;
          input.removeAttribute('aria-invalid');
          box.querySelector('[role=alert]').hidden = true;
          button.disabled = !input.value.trim() || parseCustomTip(input.value) === state.tipChoice.custom;
        };
        const apply = () => {
          if (!button.disabled) choose({ ...state.tipChoice, text:input.value, error:false }, true);
        };
        button.onclick = apply;
        input.onkeydown = event => { if (event.key === 'Enter') { event.preventDefault(); apply(); } };
      }
    }
    if (!cta || !window.BCTips || !box) return;
    cta.addEventListener('click', event => {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (!cta.isConnected || OS.ckState !== state || paymentBusy(state)) return;
      // Other cart changes can be waiting for the next animation frame. Never
      // submit an amount the buyer has not seen, or replay a click after refresh.
      const secs = pageSections();
      const { active, limit, checkout, choice } = calculateTipCheckout(secs, computeCheckoutAddons(secs));
      if (active !== !!box || limit !== state.tipLimit || !eq(checkout, state.tipCheckout)) {
        refreshCanvas();
        return;
      }
      const input = box?.querySelector('.tip-custom input');
      const entered = input?.value.trim() ? parseCustomTip(input.value) : undefined;
      if (choice.error || choice.needsApply || entered !== choice.custom) {
        input?.focus();
        return toast('Apply a valid tip or remove it before continuing.');
      }
      const order = BCTips.checkout(checkout);
      OS.ckState.tipReceipt = order.number;
      toast('Simulated payment only. No charge was made.');
      goCheckoutPage('thankyou');
      if (BCTips.demo && !ED.previewOnly) history.replaceState(null, '', BCTips.link(location.hash.slice(2), order.number));
      const scroll = document.getElementById('os-cscroll');
      if (scroll) scroll.scrollTop = 0;
    });
  }

  function checkoutCanvasHtml() {
    const tk = ED.theme.checkout.settings; const mob = ED.device === 'mobile';
    const secs = pageSections();
    // Live add-on contributions, shared by every Order Summary surface this render.
    CK_ADDONS = computeCheckoutAddons(secs);
    prepareTipCheckout(secs);
    const byKind = (k) => secs.find((s) => s.kind === k);
    const wrap = (s, first) => (s && !s.hidden) ? wrapSection(s, !!first) : '';
    const header = wrap(byKind('checkout-header'), true);
    const sumSec = byKind('checkout-order-summary');
    const summary = wrap(sumSec);
    // Mobile-only top bar: a separate, self-contained component (checkout-order-summary-bar)
    // pinned full-bleed under the header. Editing it does not touch the bottom Order Summary.
    const topBar = mob ? wrap(byKind('checkout-order-summary-bar')) : '';
    // Commerce components render only in their allowed zone (PRD §4.2). Zone 'summary'
    // sits under the Order Summary; all other zones live in the main/left column at
    // their stored position (insertion keeps array order correct).
    const SKIP = { 'checkout-header': 1, 'checkout-order-summary': 1, 'checkout-order-summary-bar': 1 };
    // Signed in: the Delivery card already integrates the shipping-method chooser (its
    // "Shipping" accordion, checkout-shipping-info), so the standalone Shipping Method
    // section is redundant and omitted. Signed out keeps it — the plain address form has
    // no integrated picker. Selection stays shared via OS.ckState['ck-shipping'].
    const acctSignedIn = !!(((OS.ckState || {})['ck-account']) || {}).signedIn;
    if (acctSignedIn) SKIP['checkout-shipping-method'] = 1;
    const inZone = (s, z) => isCheckoutAddable(s.kind) && resolveSectionZone(s) === z;
    const isSummaryZone = (s) => inZone(s, 'summary');
    // Content-PRD zones outside the two-column body: 'announce' (full-bleed top, above the
    // header) and 'bottom' (full-bleed band at the very end — Testimonials then Footer).
    const announceZone = secs.filter((s) => inZone(s, 'announce'));
    let bottomZone = secs.filter((s) => inZone(s, 'bottom'));
    // Footer is always pinned to the very bottom regardless of array order (PRD §5.3).
    bottomZone = bottomZone.slice().sort((a, b) => (a.kind === 'checkout-footer' ? 1 : 0) - (b.kind === 'checkout-footer' ? 1 : 0));
    const mainSecs = secs.filter((s) => !SKIP[s.kind] && !isSummaryZone(s) && !inZone(s, 'announce') && !inZone(s, 'bottom'));
    const summaryZone = secs.filter((s) => isSummaryZone(s));
    const summaryZoneInner = summaryZone.map((s) => wrap(s)).join('');
    const summaryZoneHtml = summaryZoneInner ? '<div class="cksz">' + summaryZoneInner + '</div>' : '';
    const announceHtml = announceZone.map((s) => wrap(s)).join('');
    const bottomInner = bottomZone.map((s) => wrap(s)).join('');
    const bottomHtml = bottomInner ? '<div class="ckbottom">' + bottomInner + '</div>' : '';
    const leftCol = mainSecs.map((s) => wrap(s)).join('');
    const vars = checkoutVars(tk);
    // Component-level summary background overrides the Order Summary theme setting, so the
    // full-bleed right band (driven by --ck-sum-bg) follows it too (last inline decl wins).
    const sumBg = sumSec && sumSec.settings && sumSec.settings.background_color;
    const L = tk.layout || {};
    const pageStyle = vars + (sumBg ? ';--ck-sum-bg:' + sumBg : '') + ';--ck-mob-pad:' + (L.mobile_page_padding || 18) + 'px';
    // Mobile: full-bleed order-summary bar under header → form → bottom Order Summary →
    // its 'summary' zone components → Pay now → policies.
    const ctaIdx = mainSecs.findIndex((s) => s.kind === 'checkout-cta');
    const mobBefore = (ctaIdx < 0 ? mainSecs : mainSecs.slice(0, ctaIdx)).map((s) => wrap(s)).join('');
    const mobAfter = (ctaIdx < 0 ? [] : mainSecs.slice(ctaIdx)).map((s) => wrap(s)).join('');
    const inner = mob
      ? ('<div class="ckwrap mob" style="padding:' + (L.section_spacing || 24) + 'px ' + (L.mobile_page_padding || 18) + 'px">' +
          mobBefore + summary + summaryZoneHtml + mobAfter + '</div>')
      : '<div class="ckwrap" style="max-width:' + (L.page_max_width_pc || 980) + 'px;gap:' + (L.column_gap || 40) + 'px">' +
          '<div class="ckcol main" style="flex:0 0 calc(' + (L.main_column_width || 58) + '% - ' + ((L.column_gap || 40) / 2) + 'px)">' + leftCol + '</div>' +
          '<div class="ckcol side" style="flex:0 0 calc(' + (L.summary_column_width || 42) + '% - ' + ((L.column_gap || 40) / 2) + 'px)">' + summary + summaryZoneHtml + '</div>' +
        '</div>';
    return '<div class="ckpage ' + (mob ? 'mob' : '') + '" style="' + pageStyle + '">' + announceHtml + header + topBar + inner + bottomHtml + '</div>';
  }

  // -------------------------------------------------------------- THANK YOU canvas
  // Mirrors the checkout two-column PC / single-column mobile layout with the
  // Thank-you skeleton (Thank you PRD §20/§21). Left column: Order status → Order
  // details → (Contact us | Continue shopping) row, plus main-zone enhancement
  // components. Right column: Order summary (read-only Final Order Snapshot) + its
  // summary-zone components. Full-bleed announce band on top; Policy links + Footer
  // in the full-bleed bottom band. Reuses wrapSection / checkoutVars / hydrate.
  function thankyouCanvasHtml() {
    const tk = ED.theme.checkout.settings; const mob = ED.device === 'mobile';
    const secs = pageSections();
    CK_ADDONS = { rows: [], lines: [] }; // no commerce components on Thank you
    const byKind = (k) => secs.find((s) => s.kind === k);
    const wrap = (s, first) => (s && !s.hidden) ? wrapSection(s, !!first) : '';
    const inZone = (s, z) => isCheckoutAddable(s.kind) && resolveSectionZone(s) === z;
    const zoneHtml = (z) => secs.filter((s) => inZone(s, z)).map((s) => wrap(s)).join('');

    const header = wrap(byKind('checkout-header'), true);
    const sumSec = byKind('checkout-order-summary');
    const summary = wrap(sumSec);
    // Thank-you uses a SINGLE Order Summary component for both viewports (no separate
    // mobile bar). On mobile it renders full-bleed at the very top (under the header),
    // collapsed — reusing the component's own mobile recap form. On desktop it stays in
    // the right column. (Checkout keeps its separate top bar; this only touches Thank you.)
    const mobTopSummary = mob ? ('<div class="ty-topsum">' + summary + '</div>') : '';
    const summaryZoneInner = zoneHtml('summary');
    const summaryZoneHtml = summaryZoneInner ? '<div class="cksz">' + summaryZoneInner + '</div>' : '';

    const L = tk.layout || {};
    // Main column building blocks. The 'header' zone (Below header) sits at the very top of
    // the main column — below the page header, above Order status (PRD §9.2). Order status
    // stays pinned right after it; nothing renders above the header zone in this column.
    const headerZoneHtml = zoneHtml('header');
    const statusB = wrap(byKind('thankyou-order-status')) + zoneHtml('status');
    const detailsB = wrap(byKind('thankyou-order-details')) + zoneHtml('details');
    const continueSec = byKind('thankyou-continue-shopping');
    const contactSec = byKind('thankyou-contact-us');
    // PC: Contact us (left) + Continue shopping (right) share one row (matches Shopify).
    const actionsPC = '<div class="ty-actions">' + wrap(contactSec) + wrap(continueSec) + '</div>';
    const continueZone = zoneHtml('continue');

    const announceHtml = zoneHtml('announce');
    // Bottom band: Policy links → Testimonials (policytop zone, i.e. below Policy links) →
    // Footer (pinned last, and only present when the merchant added it from the catalog).
    // Testimonials sit below Policy links and above the Footer, matching Checkout (PRD §9.2).
    // The Policy links are wrapped in a centered column that matches the page content width, so
    // their divider + links align with the content above and get comfortable breathing room
    // beneath them (Shopify-style). The Testimonials band and the Footer stay full-bleed.
    const polSec = byKind('checkout-policy-links');
    const policyHtml = (polSec && !polSec.hidden)
      ? '<div class="ty-policywrap" style="max-width:' + (L.page_max_width_pc || 980) + 'px">' + wrap(polSec) + '</div>' : '';
    const bottomInner = policyHtml + zoneHtml('policytop') + wrap(byKind('checkout-footer'));
    const bottomHtml = bottomInner ? '<div class="ckbottom">' + bottomInner + '</div>' : '';

    const vars = checkoutVars(tk);
    const sumBg = sumSec && sumSec.settings && sumSec.settings.background_color;
    const pageStyle = vars + (sumBg ? ';--ck-sum-bg:' + sumBg : '') + ';--ck-mob-pad:' + (L.mobile_page_padding || 18) + 'px';

    const mainCol = headerZoneHtml + statusB + detailsB + actionsPC + continueZone;
    // Mobile mirrors Shopify's Thank-you page: the sole Order Summary sits full-bleed at
    // the top (mobTopSummary, rendered above `inner`). The body carries only its zone
    // add-ons ("Below Order summary" components stay in the content flow, not up top).
    const inner = mob
      ? ('<div class="ckwrap mob" style="padding:' + (L.section_spacing || 24) + 'px ' + (L.mobile_page_padding || 18) + 'px">' +
          headerZoneHtml + statusB + detailsB + wrap(continueSec) + wrap(contactSec) + continueZone + summaryZoneHtml + '</div>')
      : '<div class="ckwrap" style="max-width:' + (L.page_max_width_pc || 980) + 'px;gap:' + (L.column_gap || 40) + 'px">' +
          '<div class="ckcol main" style="flex:0 0 calc(' + (L.main_column_width || 58) + '% - ' + ((L.column_gap || 40) / 2) + 'px)">' + mainCol + '</div>' +
          '<div class="ckcol side" style="flex:0 0 calc(' + (L.summary_column_width || 42) + '% - ' + ((L.column_gap || 40) / 2) + 'px)">' + summary + summaryZoneHtml + '</div>' +
        '</div>';
    return '<div class="ckpage ty ' + (mob ? 'mob' : '') + '" style="' + pageStyle + '">' + announceHtml + header + mobTopSummary + inner + bottomHtml + '</div>';
  }
  // -------------------------------------------------------------- UPSELL / DOWNSELL canvas
  // One shared post-purchase offer renderer. Theme owns declarative recommendation settings
  // and editor Mock preview; live eligibility, quote, payment and routing remain service-owned.
  function offerContentMaxPx() {
    const lib = window.BC_OFFER_LIBRARY;
    const tplId = offerLibrarySource();
    const fromLib = lib && typeof lib.contentWidthFor === 'function' ? lib.contentWidthFor(tplId) : null;
    if (fromLib) return fromLib;
    const L = ((ED.theme.checkout.settings || {}).layout) || {};
    return L.page_max_width_pc || 980;
  }
  function offerCanvasHtml() {
    const tk = ED.theme.checkout.settings; const mob = ED.device === 'mobile';
    const secs = pageSections();
    CK_ADDONS = { rows: [], lines: [] };
    const L = tk.layout || {};
    const offerMax = offerContentMaxPx();
    const vars = checkoutVars(tk) + ';--ck-mob-pad:' + (L.mobile_page_padding || 18) + 'px;--ck-offer-max:' + offerMax + 'px';

    let quoteHtml = '';
    const source=secs.find(s=>s.kind===PRODUCT_CARD && !s.hidden);
    let offerModel=null;
    const sourceHtml=source ? wrapSection(source,false,part=>{quoteHtml=part;},model=>{offerModel=model;}) : '';
    const bound=s=>{
      if(s.kind==='checkout-offer-image') return {...s,settings:{...s.settings,image:s.settings.image || offerModel?.image || ''}};
      if(s.kind==='media-with-text') return {...s,settings:{...s.settings,_offerAvailable:!!offerModel},blocks:s.blocks.map(b=>({...b,settings:{...b.settings,image:b.settings.image||offerModel?.image||''}}))};
      return s;
    };
    // Lasso contentWidth is the content column itself — keep page pad outside that budget on desktop.
    const padX = mob ? (L.mobile_page_padding || 16) : secs.some(s=>s.settings?.tsl_one_role==='product') ? 24 : 0;
    const padY = mob ? 16 : (L.section_spacing || 24);
    const mainMax = mob ? '100%' : (offerMax + 'px');
    const main = inner => '<div class="ckoffer-wrap" style="max-width:' + mainMax + ';width:100%;box-sizing:border-box;padding:' +
      padY + 'px ' + padX + 'px;--offer-content-inset:' + padX + 'px;margin:0 auto">' +
      '<div class="ckoffer-main" style="gap:' + (mob ? 16 : (L.section_spacing || 24)) + 'px">' + inner + '</div></div>';

    // Match checkoutTreeHtml: zones describe presentation, not sorting.
    const groups = [];
    const ordered = secs.filter(s => ckTreeGroup(s.kind) !== 'footer')
      .concat(secs.filter(s => ckTreeGroup(s.kind) === 'footer'));
    for (const s of ordered) {
      if (s.hidden) continue;
      if (!offerModel && ['checkout-offer-accept','checkout-offer-decline'].includes(s.kind) || s.kind==='checkout-offer-image'&&!s.settings.image&&!offerModel?.image) continue;
      const header = s.kind === 'checkout-offer-header', policy = s.kind === 'checkout-policy-links';
      const z = isCheckoutAddable(s.kind) ? resolveSectionZone(s) : '';
      const slot = header || z === 'announce' ? 'plain' : policy || z === 'policytop' || z === 'bottom' ? 'bottom' : 'main';
      let html = s===source ? sourceHtml : wrapSection(bound(s), header, s.kind === PRODUCT_CARD ? part => { quoteHtml = part; } : undefined);
      if(['checkout-static-content','media-with-text'].includes(s.kind) && html.includes('{')){
        const t=document.createElement('template');t.innerHTML=html;
        t.content.querySelectorAll('.cksc-head,.cksc-text,.mwt-shead h2,.mwt-ssub,.mwt-bhead,.mwt-bh,.mwt-rich').forEach(root=>{
          const walk=document.createTreeWalker(root,NodeFilter.SHOW_TEXT), nodes=[];
          while(walk.nextNode())nodes.push(walk.currentNode);
          nodes.forEach(node=>{
            const parts=node.data.split(/(\{(?:title|amount|compare_price|total_amount|discount|savings)\})/g);
            if(parts.length<2)return;
            node.replaceWith(...parts.map((part,i)=>{
              if(i%2===0)return part;
              const span=document.createElement('span'),key=part.slice(1,-1);
              span.dataset.offerCopyToken=key;span.textContent=offerModel?.[key]||'';return span;
            }));
          });
        });html=t.innerHTML;
      }
      if (policy) html = '<div class="ckoffer-policy" style="max-width:' + mainMax + ';width:100%;box-sizing:border-box;margin:0 auto">' + html + '</div>';
      if (!groups.length || groups[groups.length - 1].slot !== slot) groups.push({slot,html:''});
      groups[groups.length - 1].html += html;
    }
    const body = groups.map(g => g.slot === 'main' ? main(g.html) : g.slot === 'bottom' ? '<div class="ckbottom">' + g.html + '</div>' : g.html).join('')
      .replace(/<span data-secondary-quote(?:="")?><\/span>/g, () => '<span data-secondary-quote>' + quoteHtml + '</span>');
    return '<div class="ckpage ckoffer-page ' + ED.checkoutPage + ' ' + (mob ? 'mob' : '') + '" style="' + vars + ';width:100%;max-width:100%;box-sizing:border-box">' +
      body + '</div>';
  }
  const CK_FONT = (v) => (!v || v === 'Default') ? "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" : ("'" + v + "', system-ui, sans-serif");
  function checkoutVars(tk) {
    const m = tk.main || {}, hd = tk.header || {}, os = tk.order_summary || {}, ac = tk.accent || {}, inp = tk.input || {}, ty = tk.typography || {};
    const set = [];
    set.push('--ck-page-bg:' + (m.page_background || '#fff'));
    set.push('--ck-text:' + (m.text_color || '#1F1F1F'));
    set.push('--ck-muted:' + (m.muted_text_color || '#777'));
    set.push('--ck-divider:' + (m.divider_color || '#E5E5E5'));
    set.push('--ck-h-bg:' + (hd.header_background || '#fff'));
    set.push('--ck-h-text:' + (hd.header_text_color || '#1F1F1F'));
    set.push('--ck-h-accent:' + (hd.header_accent_color || '#121212'));
    set.push('--ck-sum-bg:' + (os.summary_background || '#F5F5F5'));
    set.push('--ck-sum-text:' + (os.summary_text || '#1F1F1F'));
    set.push('--ck-sum-muted:' + (os.summary_muted_text || '#777'));
    set.push('--ck-accent:' + (ac.accent_color || '#121212'));
    set.push('--ck-btn-bg:' + (ac.button_background || '#121212'));
    set.push('--ck-btn-text:' + (ac.button_text_color || '#fff'));
    set.push('--ck-btn-hover:' + (ac.button_hover_background || '#000'));
    set.push('--ck-btn-radius:' + (ac.button_border_radius == null ? 6 : ac.button_border_radius) + 'px');
    set.push('--ck-btn-h:' + (ac.button_height || 52) + 'px');
    set.push('--ck-btn-tt:' + (ac.button_text_transform || 'none'));
    set.push('--ck-input-bg:' + (inp.transparent_input ? 'transparent' : (inp.input_background || '#fff')));
    set.push('--ck-input-text:' + (inp.input_text_color || '#1F1F1F'));
    set.push('--ck-ph:' + (inp.placeholder_color || '#B5B5B5'));
    set.push('--ck-input-border:' + (inp.input_border_color || '#D9D9D9'));
    set.push('--ck-input-focus:' + (inp.input_focus_border_color || ac.accent_color || '#121212'));
    set.push('--ck-error:' + (inp.input_error_color || '#D72C2C'));
    set.push('--ck-input-radius:' + (inp.input_border_radius == null ? 6 : inp.input_border_radius) + 'px');
    set.push('--ck-input-h:' + (inp.input_height || 48) + 'px');
    set.push('--ck-base-fs:' + (ty.base_font_size || 14) + 'px');
    set.push('--ck-heading-fs:' + (ty.heading_font_size || 18) + 'px');
    set.push('--ck-small-fs:' + (ty.small_font_size || 12) + 'px');
    set.push('--ck-fw-h:' + (ty.font_weight_heading || '600'));
    set.push('--ck-fw-b:' + (ty.font_weight_body || '400'));
    set.push('--ck-heading-font:' + CK_FONT(ty.heading_font));
    set.push('--ck-body-font:' + CK_FONT(ty.body_font));
    set.push('--ck-section-gap:' + ((tk.layout || {}).section_spacing || 24) + 'px');
    return set.join(';');
  }
  function resolvePreviewBlockLabel(el) {
    const blockId = el && el.getAttribute('data-block-id'); if (!blockId) return '';
    const sec = el.closest('[data-csel],[data-csel-global]'); if (!sec) return 'Block';
    let inst;
    if (sec.hasAttribute('data-csel')) inst = pageSections().find((x) => x.id === sec.getAttribute('data-csel'));
    else inst = ED.theme[sec.getAttribute('data-csel-global')];
    if (!inst) return 'Block';
    const bl = (inst.blocks || []).find((b) => b.id === blockId);
    return bl ? blockLabel(inst, bl) : 'Block';
  }
  function decorateBlockLabels(frame) {
    if (!frame || ED.fullPreview || ED.previewOnly) return;
    frame.querySelectorAll('[data-block-id]').forEach((el) => {
      const label = resolvePreviewBlockLabel(el);
      if (label) el.setAttribute('data-blabel', label);
      else el.removeAttribute('data-blabel');
    });
  }
  function wrapGlobal(scope, inst, transHdr) {
    if (inst.hidden) return '';
    const def = SECTIONS[inst.kind]; const sel = ED.selection.kind === scope;
    const inner = def ? safeRender(def, inst, scope, inst.id, false, transHdr) : unknown(inst.kind);
    return '<div class="os-sec' + (sel ? ' active' : '') + (transHdr ? ' os-sec-overlay' : '') + '" data-csel-global="' + scope + '"><span class="os-sec-tag">' + esc(scope === 'announcement' ? 'Announcement' : scope[0].toUpperCase() + scope.slice(1)) + '</span>' + inner + '</div>';
  }
  function wrapSection(s, isFirst, onPrimaryQuote, onPrimaryProduct) {
    const def = SECTIONS[s.kind]; const sel = ED.selection.kind === 'section' && ED.selection.sectionId === s.id;
    const inner = def ? safeRender(def, s, 'section', s.id, isFirst, false, onPrimaryQuote, onPrimaryProduct) : unknown(s.kind);
    return '<div class="os-sec' + (sel ? ' active' : '') + '"' + (s.settings?.tsl_one_role?' data-tsl-one="'+esc(s.settings.tsl_one_role)+'"':'') + ' data-csel="' + s.id + '" data-preview-id="section:' + s.id + '"><span class="os-sec-tag">' + esc(sectionLabel(s)) + '</span>' + inner + '</div>';
  }
  function safeRender(def, inst, scope, id, isFirst, transHdr, onPrimaryQuote, onPrimaryProduct) {
    try {
      const selBlk = (ED.selection.kind === 'block' && ED.selection.sectionId === id) ? ED.selection.blockId : null;
      const selBool = (scope === 'section' ? (ED.selection.kind === 'section' && ED.selection.sectionId === id) : ED.selection.kind === scope);
      // Product projects its blocks into settings while rendering. Those derived
      // values are not merchant edits and must never leak into a named draft.
      const settings = ED.namedDraft && inst.kind === 'checkout-offer-product' ? clone(inst.settings) : inst.settings;
      const ctx = productCtx(ctxFor(scope, id, selBool, selBlk, isFirst, transHdr),inst);
      if (onPrimaryQuote) ctx.onPrimaryQuote = onPrimaryQuote;
      if (onPrimaryProduct) ctx.onPrimaryProduct=onPrimaryProduct;
      return def.render(settings, inst.blocks || [], ctx);
    } catch (e) { return '<div class="os-render-err">⚠ ' + esc(def.kind) + ' failed to render: ' + esc(e.message) + '</div>'; }
  }
  function unknown(kind) { return '<div class="os-render-err">Section “' + esc(kind) + '” isn’t available yet.</div>'; }

  function previewBoundaryNotice(message) {
    toast(message || 'This action is unavailable in preview. No live data was changed.');
  }
  function wirePreviewBoundaries(frame) {
    frame.addEventListener('submit', (event) => {
      event.preventDefault(); event.stopImmediatePropagation();
      previewBoundaryNotice('Form submissions are disabled in preview. No customer data was saved.');
    }, true);
    frame.addEventListener('click', (event) => {
      const target = event.target;
      const cta = target.closest('[data-ck-cta]');
      if (cta && !frame.querySelector('.ck-tipping') && !window.BCTips?.demo) {
        event.preventDefault(); event.stopImmediatePropagation();
        if (cta.classList.contains('loading')) return;
        cta.classList.add('loading');
        cta.textContent = cta.getAttribute('data-loading') || 'Processing...';
        previewBoundaryNotice('Simulated checkout only — no order, payment, or inventory change was created.');
        setTimeout(() => goCheckoutPage('upsell'), 900);
        return;
      }
      if (target.closest('[data-ck-signin],[data-ck-signout]') ||
          (target.closest('a') && /\/(account|login|register)(?:\/|$|\?)/i.test(target.closest('a').getAttribute('href') || ''))) {
        event.preventDefault(); event.stopImmediatePropagation();
        previewBoundaryNotice('Customer account actions are disabled in preview.');
        return;
      }
      if (target.closest('.nl-btn,.ft-fbtn')) {
        event.preventDefault(); event.stopImmediatePropagation();
        previewBoundaryNotice('Subscriptions are disabled in preview. No customer data was saved.');
        return;
      }
      if (target.closest('.tycu-link,[data-review-submit],.review-submit')) {
        event.preventDefault(); event.stopImmediatePropagation();
        previewBoundaryNotice('Customer messages and reviews cannot be submitted in preview.');
        return;
      }
      if (target.closest('.tycs-btn')) {
        event.preventDefault(); event.stopImmediatePropagation();
        ED.surface = 'online-store'; ED.currentPage = 'home'; ED.selection = { kind: 'none' };
        renderStandalonePreview();
        return;
      }
      if (target.closest('[data-offer-accept],[data-repeat-action="accept"]')) {
        previewBoundaryNotice('Simulated add only — the live order and payment method are unchanged.');
        return;
      }
      const link = target.closest('a');
      if (link) {
        const href = String(link.getAttribute('href') || '').trim();
        try {
          const url = href ? new URL(href, location.href) : null;
          if (url && /^https?:$/.test(url.protocol) && url.host !== location.host) {
            event.preventDefault(); event.stopImmediatePropagation();
            previewBoundaryNotice('External apps and service links are disabled in preview.');
          }
        } catch (e) {}
      }
    }, true);
  }
  function wireCanvas() {
    const frame = document.getElementById('os-frame'); if (!frame) return;
    wireFloatFields(frame);
    wireTipping(frame);
    if (ED.previewOnly) wirePreviewBoundaries(frame);
    if (ED.previewOnly || ED.fullPreview) {
      frame.addEventListener('click', (event) => {
        const link = event.target.closest('a'); if (!link) return;
        const href = String(link.getAttribute('href') || '').trim();
        if (!href || href === '#' || href.indexOf('#/') === 0) event.preventDefault();
      });
    }
    if (!ED.fullPreview && !ED.previewOnly) {
      frame.addEventListener('click', (e) => {
        if (!ED.previewControls || (e.target.closest('[data-ck-cta]') && (frame.querySelector('.ck-tipping') || window.BCTips?.demo))) return;
        if (e.target.closest('[data-product-image-zoom]:has(.cko-media-slide.on.is-loaded)')) return;
        const el = e.target.closest('[data-csel],[data-csel-global]');
        if (!el) return;
        e.preventDefault();
        e.stopPropagation();
        const scope = el.dataset.cselGlobal;
        const id = scope || el.dataset.csel;
        const blk = e.target.closest('[data-block-id]');
        const inst = scope ? ED.theme[scope] : pageSections().find(s => s.id === id);
        const hasBlock = blk && el.contains(blk) && inst?.blocks?.some(b => b.id === blk.dataset.blockId);
        select(hasBlock ? { kind:'block', sectionId:id, blockId:blk.dataset.blockId }
          : scope ? { kind:scope } : { kind:'section', sectionId:id }, true);
      }, true);
    }
    // hydrate each section for storefront interactivity (carousels, accordions, drag sliders…)
    frame.querySelectorAll('.os-sec').forEach((secEl) => {
      const id = secEl.getAttribute('data-csel'); const gscope = secEl.getAttribute('data-csel-global');
      const inst = id ? pageSections().find((x) => x.id === id) : ED.theme[gscope];
      if (!inst) return; const def = SECTIONS[inst.kind];
      if (def && def.hydrate) { try { def.hydrate(secEl, inst.settings, inst.blocks || [], productCtx(ctxFor(id ? 'section' : gscope, id || gscope, false, null),inst)); } catch (e) { /* noop */ } }
    });
    if (ED.previewControls) decorateBlockLabels(frame);
  }

  // -------------------------------------------------------------- RIGHT (config panel)
  function rightPanel() {
    const r = h('<div class="os-right"></div>');
    r.innerHTML = rightInner();
    return r;
  }
  function rightInner() {
    if (ED.leftMode === 'settings' || ED.selection.kind === 'theme-settings') return themeSettingsPanel();
    const sel = ED.selection;
    if (sel.kind === 'announcement' || sel.kind === 'header' || sel.kind === 'footer') {
      const inst = ED.theme[sel.kind]; const def = SECTIONS[inst.kind];
      const label = sel.kind === 'announcement' ? 'Announcement bar' : sel.kind[0].toUpperCase() + sel.kind.slice(1);
      return panelHead(label) +
        '<div class="' + formScrollClass(def && def.schema) + '" id="os-form">' + (def ? schemaForm(def.schema, inst.settings, '', schemaCtx()) : noSettings()) + '</div>';
    }
    if (sel.kind === 'section') {
      const s = pageSections().find((x) => x.id === sel.sectionId);
      if (!s) {
        // Stale selection after template reload / empty id — recover instead of dead panel.
        if (!sel.sectionId) return emptyRight('Select a section or block to edit.');
        const fallback = pageSections()[0];
        if (fallback) {
          ED.selection = { kind: 'section', sectionId: fallback.id };
          return rightInner();
        }
        return emptyRight('Select a section or block to edit.');
      }
      const def = SECTIONS[s.kind];
      const rm = canRemoveSection(s)
        ? '<button class="os-remove" data-remove-sec="' + s.id + '">' + I.trash + ' Remove section</button>' : '';
      return panelHead(def ? def.name : s.kind) +
        '<div class="' + formScrollClass(def && def.schema) + '" id="os-form">' + (def ? schemaForm(def.schema, panelSettings(s), '', schemaCtx(s.id)) : noSettings()) + rm + '</div>';
    }
    if (sel.kind === 'block') {
      const s = pageSections().find((x) => x.id === sel.sectionId) || globalBySel(sel.sectionId);
      const def0 = s && SECTIONS[s.kind];
      // Offer flat widgets (e.g. Countdown) hide the block tree — open the section panel instead.
      if (s && isOfferPage() && def0 && def0.offerFlat) {
        ED.selection = { kind: 'section', sectionId: s.id };
        const rm = canRemoveSection(s)
          ? '<button class="os-remove" data-remove-sec="' + s.id + '">' + I.trash + ' Remove section</button>' : '';
        return panelHead(def0.name || s.kind) +
          '<div class="' + formScrollClass(def0.schema) + '" id="os-form">' + schemaForm(def0.schema, panelSettings(s), '', schemaCtx(s.id)) + rm + '</div>';
      }
      const bl = s && (s.blocks || []).find((x) => x.id === sel.blockId);
      if (!s || !bl) return emptyRight('Block not found.');
      const def = SECTIONS[s.kind]; const bd = blockDef(def, bl.kind, schemaCtx(s.id));
      // Order Summary blocks stay all-or-nothing; other checkout blocks can be removed like live.
      const rmBlk = (!isCheckout() || (isCheckoutAddable(s.kind) && !isOrderSummaryLockedBlocks(s.kind)))
        ? '<button class="os-remove" data-remove-blk="' + sel.sectionId + ':' + bl.id + '">' + I.trash + ' Remove block</button>' : '';
      let panel = s.kind === 'checkout-offer-product' && bl.kind === 'price_breakdown'
        ? {...blockDefaults(bd),...bl.settings,...s.settings.offer_shipping} : bl.settings;
      if (panel !== bl.settings && panel.shipping_mode === 'specific' && s.settings.offer_shipping?.shipping_amount == null) panel.shipping_amount=0;
      if (s.kind === 'checkout-offer-product' && bl.kind === 'trust' && !panel.text_format && typeof panel.text === 'string') {
        panel = {...panel, text: esc(panel.text || panel.trust_line || '').replace(/\r?\n/g, '<br>'), text_format: 'html'};
      }
      if (s.kind === 'checkout-offer-product' && bl.kind === 'accept') {
        const a = bd.appearance(bl.settings,s.settings);
        panel = {...bl.settings,atc_shape:a.shape,atc_custom_radius:a.radius ?? bl.settings.atc_custom_radius,
          atc_layout:a.layout,atc_icon:a.icon,atc_background:a.bg.startsWith('var(') ? '' : a.bg,
          atc_text_color:a.color.startsWith('var(') ? '' : a.color,atc_border:a.border};
      }
      return panelHead(bd ? bd.name : 'Block') +
        '<div class="' + formScrollClass(bd && bd.fields) + '" id="os-form">' + (bd && bd.fields && bd.fields.length ? schemaForm(bd.fields, panel, '', schemaCtx(s.id)) : noSettings()) +
        (s.kind === 'checkout-offer-product' && bl.kind === 'price_breakdown' ? breakdownPositionControl(s, bl) : '') + rmBlk + '</div>';
    }
    return emptyRight('Select a section or block to edit.');
  }
  function globalBySel(scope) { return (scope === 'footer' || scope === 'header' || scope === 'announcement') ? ED.theme[scope] : null; }
  function panelSettings(section) {
    return section ? section.settings : {};
  }
  // Page context passed to schema visibleWhen / preview summaries.
  function schemaCtx(sectionId) {
    const section = sectionId ? (pageSections().find((x) => x.id === sectionId) || null) : null;
    return {
      // Prototype presentation context only. Production must use the authenticated editor object.
      editingTemplate: new URLSearchParams(location.hash.split('?')[1] || '').get('editObject') === 'template',
      surface: ED.surface, checkoutPage: ED.checkoutPage, isThankyou: isThankyou(), isOffer: isOfferPage(),
      checkoutTemplateId: isCheckout() ? curCkTplId() : '',
      precedingUpsellTemplateId: isCheckout() ? ckTplIdOf('upsell') : '',
      offer: isOfferPage() ? ((D.OFFER_MOCKS || {})[ED.checkoutPage] || null) : null,
      sample: D.SAMPLE,
      sectionId,
      sectionKind: section?.kind,
      sectionSettings: section ? (section.settings || null) : null,
    };
  }
  function panelHead(title) {
    let link = '';
    if (isOfferPage()) {
      const s = pageSections().find(s => s.id === ED.selection.sectionId);
      const b = s?.blocks?.find(b => b.id === ED.selection.blockId);
      const meta = inSettings() ? ['14','doxcncHjiahCDKUgQjLQ0d3XMMg'] : reviewInfo(s?.kind,b?.kind);
      link = window.BC_OFFER_LIBRARY.prdLink(meta[0],meta[1]);
      if (s?.kind === 'checkout-offer-product' && !b) link += window.BC_OFFER_LIBRARY.prdLink('04','doxcn91YnvEXXQvT6lF2mC9bOCe');
    }
    return '<div class="os-right-head"><div class="os-rh-title">' + esc(title) + link + '</div></div>';
  }
  function emptyRight(msg) { return panelHead('Settings') + '<div class="os-empty-right">' + esc(msg) + '</div>'; }
  function noSettings() { return '<div class="os-info">This section has no settings.</div>'; }
  function formScrollClass(schema) {
    const hasSub = resolveSchema(schema).some((f) => f && f.sub);
    return 'os-right-scroll' + (hasSub ? '' : ' os-flat-fields');
  }

  // ==========================================================================
  //  SCHEMA FORM (15 control types) — drives section/block/settings panels
  // ==========================================================================
  function schemaForm(schema, values, prefix, ctx) {
    // Consecutive fields with the same `layout:'grid2'` + `grid` id render as a 2×2 (or N-cell)
    // pair grid — used by Countdown Duration / Timer labels (live + competitor interaction).
    const list = resolveSchema(schema, ctx);
    if (!list.length) return noSettings();
    const out = [];
    let i = 0;
    while (i < list.length) {
      const f = list[i];
      if (f && f.layout === 'grid2' && f.grid) {
        const gid = f.grid;
        const cells = [];
        while (i < list.length && list[i] && list[i].layout === 'grid2' && list[i].grid === gid) {
          cells.push(list[i]);
          i++;
        }
        out.push('<div class="os-quad" data-grid="' + esc(gid) + '">' +
          cells.map((c) => fieldHtml(c, values, ctx)).join('') + '</div>');
        continue;
      }
      out.push(fieldHtml(f, values, ctx));
      i++;
    }
    return out.join('');
  }
  // `ctx` (optional) carries page context to visibleWhen so a shared component can hide a
  // field per surface/page — e.g. the Header's Cart config is hidden on the Thank you page.
  function visible(f, values, ctx) { return !f.visibleWhen || !!f.visibleWhen(values, ctx); }
  function fieldLabelText(f, values) {
    if (f.control === 'number' && f.key === 'discount_value' && fixedDiscount(values)) return 'Discount amount';
    if (typeof f.label === 'function') return f.label(values || {});
    if (f.countMax != null) {
      const n = Array.isArray((values || {})[f.key]) ? values[f.key].length : 0;
      return (f.label || '') + ' (' + n + '/' + f.countMax + ')';
    }
    return f.label || '';
  }
  function fieldHtml(f, values, ctx) {
    if (f.sub) return visible(f, values, ctx) ? '<div class="os-sub">' + esc(f.sub) + fieldAlignBadge(f) + '</div>' : '';
    if (f.tip && !f.key) return visible(f, values, ctx) ? '<div class="os-info">' + esc(f.tip) + '</div>' : '';
    if (f.info && !f.key) return visible(f, values, ctx) ? '<div class="os-info">' + esc(f.info) + '</div>' : '';
    if (!visible(f, values, ctx)) return '';
    if (!f.key && typeof f.render === 'function') return f.render(values, ctx);
    let val = values[f.key];
    if (typeof f.coerce === 'function') {
      try { val = f.coerce(val, values, ctx); } catch (_) {}
    }
    const hint = f.info ? '<div class="os-fhint">' + esc(f.info) + '</div>' : '';
    let fieldError = '';
    if (typeof f.error === 'function') {
      try { fieldError = f.error(values, ctx) || ''; } catch (_) { fieldError = ''; }
    }
    const errorHtml = fieldError ? '<div class="os-ferr" data-ferr="' + esc(f.key) + '">' + esc(fieldError) + '</div>' : '';
    const label = fieldLabelText(f, values);
    let inlineNote = '';
    if (typeof f.inlineNote === 'function') {
      try { inlineNote = f.inlineNote(values, ctx) || ''; } catch (_) { inlineNote = ''; }
    }
    const inlineHtml = inlineNote ? '<span class="os-finline">' + esc(inlineNote) + '</span>' : '';
    if (f.control === 'toggle') {
      return '<div class="os-fld"><label class="os-fld-row"><span class="os-flabel">' + esc(label) + inlineHtml + req(f) + fieldAlignBadge(f) + '</span>' + control(f, val, values, ctx) + '</label>' + hint + errorHtml + '</div>';
    }
    if (f.control === 'richtext' || f.control === 'textarea') {
      return '<div class="os-fld os-fld-stack"><label class="os-flabel">' + esc(label) + req(f) + fieldAlignBadge(f) + '</label>' + control(f, val, values, ctx) + hint + errorHtml + '</div>';
    }
    return '<div class="os-fld"><label class="os-flabel">' + esc(label) + req(f) + fieldAlignBadge(f) + '</label>' + control(f, val, values, ctx) + hint + errorHtml + '</div>';
  }
  function req(f) { return f.required ? '<span class="os-req">*</span>' : ''; }
  function fmtRange(f, v) { v = (v == null ? f.default : v); return v + (f.unit || ''); }
  function rangePct(min, max, val) {
    const lo = Number(min), hi = Number(max), n = Number(val);
    const span = Math.max(hi - lo, 1);
    return Math.min(100, Math.max(0, ((n - lo) / span) * 100));
  }
  function richtextVariables(f) {
    if(f?.control==='richtext' && ED && isOfferPage() && ['checkout-static-content','media-with-text'].includes(pageSections().find(s=>s.id===ED.selection.sectionId)?.kind)) return [{value:'{title}',label:'Product title'},{value:'{amount}',label:'Offer price'},{value:'{compare_price}',label:'Reference price'},{value:'{total_amount}',label:'Total amount'},{value:'{discount}',label:'Discount'},{value:'{savings}',label:'Savings'}];
    if (!f || f.inlineTitle || !f.variables) return [];
    if (typeof f.variables === 'function') {
      try { return f.variables() || []; } catch (e) { return []; }
    }
    if (Array.isArray(f.variables)) return f.variables.slice();
    return [];
  }
  function isContentLikeField(f) {
    const key = String((f && f.key) || '').toLowerCase();
    const label = String((f && f.label) || '').toLowerCase();
    return key.indexOf('content') >= 0 || key.indexOf('description') >= 0
      || label.indexOf('content') >= 0 || label.indexOf('description') >= 0;
  }
  function fieldUsesContentFit(f) {
    if (!f) return false;
    if (f.autoHeight === false) return false;
    return !!f.autoHeight || isContentLikeField(f);
  }
  function richTextControl(f, val, dk, ctx, values) {
    const variables = richtextVariables(f);
    const autoHeight = fieldUsesContentFit(f);
    const source = ctx?.sectionKind === 'checkout-offer-product' &&
      ['resource.text', 'resource.description'].includes(f.dynamicSource?.path) ? f.dynamicSource : null;
    // Existing manual descriptions take precedence over the new-block default.
    const connected = values[f.key + '_dynamic_source'] ?? (source?.defaultConnected && !val);
    const sourcePath = source && connected ? source.path : '';
    const placeholder = f.placeholder ?? (f.inlineTitle || f.inlineHtml || f.textFormat === 'inline' ? 'Add heading' : 'Add description...');
    if (window.BSRichText && typeof window.BSRichText.render === 'function') {
      window.BSRichText.ensureStyles();
      return window.BSRichText.render({
        label: window.I18N?.t?.(f.label) || f.label,
        html: f.textFormat ? window.BSRichText.textMarkup(values, f.key) :
          f.inlineHtml ? window.BSRichText.cleanTitle(val) : f.inlineTitle ? window.BSRichText.titleHtml(val, {
          bold: true,
          italic: !!(ctx && ctx.sectionSettings && ctx.sectionSettings.offer_type_scale === 'stacked_promo'),
        }) : val || '',
        inlineTitle: !!(f.inlineTitle || f.inlineHtml || f.textFormat === 'inline'),
        omitIcon: isCheckout(),
        placeholder: window.I18N?.t?.(placeholder) ?? placeholder,
        connected: !!sourcePath,
        showSource: !!source,
        sourcePath,
        sourceLabel: source && (window.I18N?.t?.(source.label) || source.label),
        autoHeight: autoHeight,
        variables: variables,
        attrs: dk,
      }) + (f.maxlength ? '<div class="os-fhint">Max ' + f.maxlength + ' characters.</div>' : '');
    }
    return '<div class="bs-richtext' + (autoHeight ? ' is-autoheight' : '') + '" ' + dk + '>' +
      '<div class="bs-rt-editor" contenteditable="true" data-rt-editor data-placeholder="' +
      esc(f.placeholder ?? 'Add description...') + '">' + (val || '') + '</div></div>' +
      (f.maxlength ? '<div class="os-fhint">Max ' + f.maxlength + ' characters.</div>' : '');
  }
  function wireRichTextField(el, onChange, field) {
    if (window.BSRichText && typeof window.BSRichText.wire === 'function') {
      window.BSRichText.ensureStyles();
      window.BSRichText.wire(el, onChange, {
        toast: toast,
        autoHeight: fieldUsesContentFit(field) || el.getAttribute('data-rt-autoheight') === '1',
        variables: richtextVariables(field),
        sourceOptions: el.querySelector('[data-rt-source]') && field.dynamicSource?.path
          ? [{ value: field.dynamicSource.path, label: window.I18N?.t?.(field.dynamicSource.label) || field.dynamicSource.label }]
          : [],
      });
      return;
    }
    const key = el.getAttribute('data-fkey');
    const editor = el.querySelector('[data-rt-editor]');
    if (!editor) return;
    editor.addEventListener('input', () => onChange(key, editor.innerHTML, false));
  }
  // Observe the actual translated button row, including its padding and font.
  // Keeping it laid out inside a clipped slot also catches late font/label changes.
  if (!customElements.get('os-enum-field')) customElements.define('os-enum-field', class extends HTMLElement {
    connectedCallback() {
      const row = this.querySelector('.os-seg2');
      if (!row) return;
      this.updateMode = () => {
        const segments = row.getBoundingClientRect().width <= this.getBoundingClientRect().width;
        const mode = segments ? 'segmented' : 'dropdown';
        if (this.dataset.mode === mode) return;
        const active = document.activeElement, focused = this.contains(active);
        if (!segments && focused) this.focusValue = active.dataset.v;
        this.dataset.mode = mode;
        this.querySelector('.os-enum-slot').inert = !segments;
        if (focused) this.focusOption(this.focusValue);
      };
      this.observer = new ResizeObserver(this.updateMode);
      this.observer.observe(this);
      this.observer.observe(row);
      this.updateMode();
    }
    focusOption(value) {
      const button = this.dataset.mode === 'segmented' && (
        Array.from(this.querySelectorAll('button')).find(b => b.dataset.v === value) ||
        this.querySelector('button.on') || this.querySelector('button'));
      (button || this.querySelector('select')).focus({preventScroll:true});
    }
    disconnectedCallback() { this.observer?.disconnect(); }
  });
  function enumControl(f, value, opts, dk, label) {
    const t = text => window.I18N?.t(text) ?? text;
    const val = String(value ?? f.default ?? '');
    const valid = opts.some(o => String(o.value) === val);
    const grouped = opts.some(o => Object.hasOwn(o, 'group'));
    const adaptive = f.selectorPresentation !== 'dropdown' && !grouped && opts.length >= 2 && opts.length <= 5;
    let options = '', previous;
    opts.forEach(o => {
      if (o.group !== previous) {
        if (previous != null) options += '</optgroup>';
        if (o.group != null) options += '<optgroup label="' + esc(t(o.group)) + '">';
        previous = o.group;
      }
      options += '<option value="' + esc(o.value) + '"' + (String(o.value) === val ? ' selected' : '') + '>' + esc(o.label) + '</option>';
    });
    if (previous != null) options += '</optgroup>';
    const missing = !valid && value != null;
    if (!valid) options = '<option disabled selected value="' + esc(val) + '">' + (missing ? esc(val) : '') + '</option>' + options;
    const name = ' aria-label="' + esc(t(label)) + '"';
    const row = adaptive ? '<div class="os-enum-slot" inert><div class="os-seg2" role="radiogroup"' + name + '>' +
      opts.map(o => {
        const on = String(o.value) === val;
        return '<button type="button" role="radio" aria-checked="' + on + '" class="' + (on ? 'on' : '') + '" data-v="' + esc(o.value) + '">' + esc(o.label) + '</button>';
      }).join('') + '</div></div>' : '';
    return '<os-enum-field ' + dk + ' data-mode="dropdown">' + row +
      (f.searchPlaceholder ? '<input type="search" class="os-input" data-enum-search aria-label="' + esc(t(f.searchPlaceholder)) + '" placeholder="' + esc(t(f.searchPlaceholder)) + '">' : '') +
      '<select class="os-select"' + name + '>' + options + '</select>' +
      (missing ? '<div class="os-fhint" role="status"><span>Saved option unavailable. Choose another option.</span> <bdi class="i18n-skip">' + esc(val) + '</bdi></div>' : '') + '</os-enum-field>';
  }
  function wireEnum(el, commit) {
    const save = raw => {
      const focus = el.contains(document.activeElement);
      const group = el.closest('.os-set-grp')?.id;
      // Appearance never changes the existing field's storage contract.
      commit(el.dataset.control === 'segmented' ? coerce(raw) : raw);
      if (focus) {
        const scope = group ? document.getElementById(group) : document.getElementById('os-form');
        const next = scope?.querySelector('os-enum-field[data-fkey="' + window.CSS.escape(el.dataset.fkey) + '"]');
        next?.updateMode?.();
        next?.focusOption(raw);
      }
    };
    el.querySelector('select').onchange = e => save(e.target.value);
    const filter = el.querySelector('[data-enum-search]');
    if (filter) filter.oninput = () => {
      const query = filter.value.trim().toLocaleLowerCase();
      Array.from(el.querySelector('select').options).forEach(option => {
        option.hidden = !!query && !option.textContent.toLocaleLowerCase().includes(query);
      });
    };
    el.querySelectorAll('button').forEach(b => b.onclick = () => save(b.dataset.v));
  }
  function control(f, val, values, ctx) {
    const dk = 'data-fkey="' + esc(f.key) + '" data-control="' + f.control + '"';
    const opts = typeof f.options === 'function' ? (f.options(values, ctx) || []) : (f.options || []);
    switch (f.control) {
      case 'text': case 'url': {
        const input = '<input class="os-input" ' + dk + (f.maxlength ? ' maxlength="' + f.maxlength + '"' : '') + ' type="text" value="' + esc(val) + '" placeholder="' + esc((typeof f.hidePlaceholder === 'function' ? f.hidePlaceholder(values, ctx) : f.hidePlaceholder) ? '' : (f.placeholder || 'Please enter')) + '">';
        return f.unit ? '<div class="os-num-unit os-text-unit">' + input + '<span class="os-num-unit-s">' + esc(f.unit) + '</span></div>' : input;
      }
      case 'textarea': case 'custom_css':
        return '<textarea class="os-input os-ta' + (f.control === 'custom_css' ? ' mono' : '') + '" ' + dk + (f.maxlength ? ' maxlength="' + f.maxlength + '"' : '') + ' rows="' + (f.control === 'custom_css' ? 4 : 3) + '" placeholder="' + esc(f.placeholder || '') + '">' + esc(val) + '</textarea>' + (f.maxlength ? '<div class="os-fhint">Max ' + f.maxlength + ' characters.</div>' : '');
      case 'richtext':
        return richTextControl(f, val, dk, ctx, values);
      case 'select': case 'segmented':
        return enumControl(f, val, opts, dk, fieldLabelText(f, values));
      case 'toggle':
        return '<input type="checkbox" class="os-tg" ' + dk + ((val ?? f.default) && val !== 'false' ? ' checked' : '') + '>';
      case 'range': {
        const cur = (val == null ? f.default : val);
        const pct = rangePct(f.min, f.max, cur);
        const unset = f.preserveUnset && val == null;
        return '<div class="os-range-row" ' + dk + '>' +
          '<input type="range" class="os-range" aria-label="' + esc(fieldLabelText(f, values)) + '" min="' + f.min + '" max="' + f.max + '" step="' + (f.step || 1) + '" value="' + esc(cur) + '" style="--os-range-percent:' + pct + '%">' +
          '<label class="os-range-num"><input type="number" class="os-range-num-in" aria-label="' + esc(fieldLabelText(f, values)) + '" min="' + (f.min != null ? f.min : '') + '" max="' + (f.max != null ? f.max : '') + '" step="' + (f.step || 1) + '" value="' + (unset ? '' : esc(cur)) + '"' + (f.preserveUnset ? ' placeholder="Auto"' : '') + '>' +
          (f.unit ? '<span>' + esc(f.unit) + '</span>' : '') + '</label></div>';
      }
      case 'number': {
        const unit = typeof f.unit === 'function' ? (f.unit(values, ctx) || '') : (f.unit || '');
        const discount = f.key === 'discount_value';
        const insurance = f.key === 'price' && ctx?.sectionId && pageSections().some(s => s.id === ctx.sectionId && s.kind === 'checkout-shipping-insurance');
        const step = discount ? 1 : f.step || 1;
        const precision = f.precision ?? (discount ? 2 : (String(step).split('.')[1] || '').length);
        const max = discount ? (fixedDiscount(values) ? null : 100) : insurance ? 9999 : f.max;
        const n = Number(val);
        const display = val == null || val === '' ? '' : Number.isFinite(n) && Number(n.toFixed(precision)) === n ? n.toFixed(precision) : val;
        const inp = '<input type="number" class="os-input" aria-label="' + esc(fieldLabelText(f,values)) + '" ' + dk + ' data-precision="' + precision + '" value="' + esc(display) + '"' + (f.min != null ? ' min="' + f.min + '"' : '') + (max != null ? ' max="' + max + '"' : '') + ' step="' + step + '">';
        return '<div class="os-num-unit">' + inp + (unit ? '<span class="os-num-unit-s">' + esc(unit) + '</span>' : '') + '<span class="os-num-arrows"><button type="button" data-step="1" aria-label="Increase">+</button><button type="button" data-step="-1" aria-label="Decrease">-</button></span></div>';
      }
      case 'numberInherit': {
        const auto = val == null;
        return '<div class="os-ninh" ' + dk + '>' +
          '<input type="number" class="os-input" data-ninh-num' + (auto ? ' disabled placeholder="Theme default"' : ' value="' + esc(val) + '"') +
          (f.min != null ? ' min="' + f.min + '"' : '') + (f.max != null ? ' max="' + f.max + '"' : '') + (f.step ? ' step="' + f.step + '"' : '') + '>' +
          '<button type="button" class="os-tbtn' + (auto ? ' on' : '') + '" data-ninh-auto title="Inherit theme value">Auto</button></div>';
      }
      case 'color':
        return colorControl(f, val, dk, values);
      case 'date': {
        const raw = String(val || '');
        const iso = reviewDateISO(raw);
        return '<input class="os-input" type="date" ' + dk + ' value="' + iso + '">' +
          (raw && !iso ? '<div class="os-fhint">' + esc(raw) + '</div>' : '');
      }
      case 'image':
        return mediaPickerFieldHtml(val || '', dk, 'image');
      case 'video':
        return mediaPickerFieldHtml(val || '', dk, 'video');
      case 'collections':
        return collectionsControl(f, val, dk);
      case 'ordered_products':
        return orderedProductsControl(f, val, dk);
      case 'ordered_variants':
        return orderedVariantsControl(f, val, dk);
      case 'product_mappings':
        return productMappingsControl(f, val, dk);
      case 'product': case 'collection': case 'menu': case 'blog': case 'page':
        return pickerControl(f, val, dk);
      default:
        return '<input class="os-input" ' + dk + ' value="' + esc(val) + '">';
    }
  }
  // Color field rules (aligned BestShopio):
  // 1) Blank / inherit reveals blankValue or schema default in swatch + hex (stored value stays blank).
  // 2) Always show the right-side T (transparent) button.
  function isBlankColor(v) { return v == null || v === '' || v === 'transparent'; }
  function expandHex(v) {
    const s = String(v || '').trim();
    if (/^#[0-9a-fA-F]{3}$/.test(s)) return '#' + s[1] + s[1] + s[2] + s[2] + s[3] + s[3];
    if (/^#[0-9a-fA-F]{6}$/.test(s)) return s.toLowerCase();
    return '';
  }
  function colorBlankFallback(f, values) {
    let fb = '';
    if (f && typeof f.blankValue === 'function') {
      try { fb = f.blankValue(values) || ''; } catch (_) { fb = ''; }
    }
    if (!fb && f && f.default != null && f.default !== '') fb = String(f.default);
    return fb;
  }
  function colorDisplay(f, val, values) {
    const isT = typeof val === 'string' && val.toLowerCase() === 'transparent';
    if (isT) return { display: val, blank: true, isT: true };
    if (val != null && val !== '') return { display: String(val), blank: false, isT: false };
    const fb = colorBlankFallback(f, values);
    if (fb === 'transparent') return { display: 'transparent', blank: true, isT: true };
    if (fb) return { display: fb, blank: false, isT: false, inherited: true };
    return { display: '', blank: true, isT: false };
  }
  function colorControl(f, val, dk, values) {
    const d = colorDisplay(f, val, values);
    const hex = expandHex(d.display) || '#000000';
    const field = '<div class="os-color">' +
      '<label class="os-sw' + (d.blank ? ' tsp' : '') + '" style="' + (!d.blank && window.CSS.supports('color',d.display) ? 'background-color:' + esc(d.display) : '') + '"><input type="color" aria-label="' + esc(fieldLabelText(f,values)) + '" value="' + esc(hex) + '"></label>' +
      '<input class="os-hex" aria-label="' + esc(fieldLabelText(f,values)) + '" value="' + esc(d.display) + '" spellcheck="false" autocomplete="off" placeholder="' + esc(f.placeholder || '') + '"></div>';
    return '<div class="os-color-wrap" ' + dk + '>' + field +
      '<button type="button" class="os-tbtn' + (d.isT ? ' on' : '') + '" data-tsp title="Transparent">T</button></div>';
  }
  function wireColorControl(el, onChange, k, field, values) {
    field = field || {};
    const cp = el.querySelector('input[type=color]');
    const hx = el.querySelector('.os-hex');
    const sw = el.querySelector('.os-sw');
    const tb = el.querySelector('[data-tsp]');
    if (!cp || !hx || !sw) return;
    const vals = () => values || currentSettings() || {};
    const paint = (v) => {
      const d = colorDisplay(field, v, vals());
      sw.classList.toggle('tsp', d.blank);
      sw.style.backgroundColor = !d.blank && window.CSS.supports('color',d.display) ? d.display : '';
      if (tb) tb.classList.toggle('on', d.isT);
      const full = expandHex(d.display);
      cp.value = full || '#000000';
    };
    const commit = (raw, live) => {
      const v = String(raw ?? '');
      paint(v);
      onChange(k, v, !live && !!field.refreshPanel);
    };
    cp.oninput = () => { hx.value = cp.value; paint(cp.value); onChange(k, cp.value, false); };
    cp.onchange = () => { if (field.refreshPanel) onChange(k, cp.value, true); };
    hx.oninput = () => commit(hx.value, true);
    hx.onchange = () => { const raw = hx.value; commit(raw, false); hx.value = colorDisplay(field,raw,vals()).display; };
    if (tb) tb.onclick = () => {
      hx.value = 'transparent'; commit('transparent', false);
    };
  }
  function pickerControl(f, val, dk) {
    const label = pickerLabel(f.control, val, f.pickFrom);
    return '<button class="os-picker" ' + dk + ' data-pick="' + f.control + '"' + (f.single ? ' data-single="1"' : '') + (f.pickFrom ? ' data-pickfrom="' + esc(f.pickFrom) + '"' : '') + '>' +
      '<span>' + esc(label) + '</span>' + I.chev + '</button>';
  }
  function reviewDateISO(raw) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
    const m = /^([A-Za-z]{3}) (\d{1,2}), (\d{4})$/.exec(raw);
    if (!m) return '';
    const month = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ').indexOf(m[1].toLowerCase()) + 1;
    if (!month) return '';
    const iso = m[3] + '-' + String(month).padStart(2,'0') + '-' + m[2].padStart(2,'0');
    const date = new Date(iso + 'T00:00:00Z');
    return Number.isFinite(+date) && date.toISOString().slice(0,10) === iso ? iso : '';
  }
  function mediaFileName(url, fallback) {
    if (/^data:/i.test(url)) {
      const match = /^data:[^,]*?;name=([^;,]+)/i.exec(url);
      try { return match ? decodeURIComponent(match[1]) : fallback; } catch (_) { return fallback; }
    }
    const raw = String(url || '').split('?')[0].split('#')[0];
    const name = raw.split('/').pop();
    try { return decodeURIComponent(name || '') || fallback; } catch (_) { return name || fallback; }
  }
  function mediaImageIcon() {
    return '<span class="os-imgdrop-ico" aria-hidden="true"><svg viewBox="20 58 24 20" width="24" height="20"><path d="M42.5 60.125C42.5 60.0829 42.4564 60 42.3418 60H22.6582C22.5436 60 22.5 60.0829 22.5 60.125V75.875C22.5 75.9171 22.5436 76 22.6582 76H42.3418C42.4564 76 42.5 75.9171 42.5 75.875V60.125ZM44.5 75.875C44.5 77.0756 43.5062 78 42.3418 78H22.6582C21.4938 78 20.5 77.0756 20.5 75.875V60.125C20.5 58.9244 21.4938 58 22.6582 58H42.3418C43.5062 58 44.5 58.9244 44.5 60.125V75.875Z" fill="currentColor"/><path d="M27.75 63.5C27.75 63.0858 27.4142 62.75 27 62.75C26.5858 62.75 26.25 63.0858 26.25 63.5C26.25 63.9142 26.5858 64.25 27 64.25C27.4142 64.25 27.75 63.9142 27.75 63.5ZM29.25 63.5C29.25 64.7426 28.2426 65.75 27 65.75C25.7574 65.75 24.75 64.7426 24.75 63.5C24.75 62.2574 25.7574 61.25 27 61.25C28.2426 61.25 29.25 62.2574 29.25 63.5Z" fill="currentColor"/><path d="M42.5 74.1113L33.8828 69.2734L30.9434 72.7031C30.5926 73.1124 29.9805 73.1705 29.5596 72.834L27.2305 70.9697L22.5 74.0664V75.8418C22.5 75.929 22.571 76 22.6582 76H42.3418C42.429 76 42.5 75.929 42.5 75.8418V74.1113ZM44.5 75.8418C44.5 77.0336 43.5336 78 42.3418 78H22.6582C21.4664 78 20.5 77.0336 20.5 75.8418V73.5264C20.5 73.189 20.6699 72.8742 20.9521 72.6895L26.7422 68.9004L26.8818 68.8232C27.2194 68.6725 27.6186 68.7197 27.9141 68.9561L30.0537 70.667L32.8984 67.3496C33.2087 66.9876 33.7317 66.8945 34.1475 67.1279L43.9893 72.6543C44.3045 72.8313 44.5 73.1648 44.5 73.5264V75.8418Z" fill="currentColor"/></svg></span>';
  }
  function mediaPickerFieldHtml(val, dk, kind) {
    const isVideo = kind === 'video';
    const emptyLabel = isVideo ? 'Select video' : 'Select image';
    const emptyHint = isVideo ? 'mp4 / webm — drag &amp; drop supported' : 'jpg / png / webp - drag &amp; drop supported';
    const selectedLabel = isVideo ? 'Selected video' : 'Selected image';
    const kindAttr = isVideo ? ' data-media-kind="video"' : '';
    if (val) {
      const thumb = isVideo
        ? '<span class="os-imgset-prev os-imgset-prev-video" aria-hidden="true">' + I.play + '</span>'
        : '<span class="os-imgset-prev"><img src="' + esc(val) + '" alt="" style="width:100%;height:100%;object-fit:cover"></span>';
      return '<div class="os-imgf" ' + dk + ' data-img-url="' + esc(val) + '"' + kindAttr + '>' +
        '<div class="os-imgset"><button type="button" class="os-imgset-pick" data-img-pick>' + thumb +
          '<span class="os-imgset-meta"><strong>' + esc(mediaFileName(val, selectedLabel)) + '</strong><span>Replace</span></span></button>' +
          '<button type="button" class="os-imglink danger" data-img-remove>Remove</button></div></div>';
    }
    return '<div class="os-imgf" ' + dk + ' data-img-url=""' + kindAttr + '>' +
      '<button type="button" class="os-imgdrop" data-img-pick>' + mediaImageIcon() + '<span><strong>' + emptyLabel + '</strong><em>' + emptyHint + '</em></span></button></div>';
  }
  const MEDIA_LIB_UPLOADED = [];
  function rememberMedia(url, name) {
    if (!url) return;
    const fileName = String(name || mediaFileName(url, 'upload')).replace(/\.[^.]+$/, '');
    const ext = ((String(name || url).split('.').pop() || 'WEBP') + '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4) || 'IMG';
    MEDIA_LIB_UPLOADED.unshift({ id: 'u' + Date.now() + Math.round(Math.random() * 1e6), name: fileName, ext: ext, kind: 'image', url: url });
  }
  function mediaLibraryFiles(currentUrl, preferType) {
    const NAMES = ['product-main', 'front-view', 'back-view', 'detail-shot', 'size-chart', 'fabric-closeup', 'model-pose', 'flat-lay', 'packaging', 'lifestyle', 'swatch-card', 'hangtag'];
    const EXT = ['WEBP', 'JPG', 'PNG', 'WEBP'];
    const urls = [];
    const seen = new Set();
    const add = (url) => { if (url && !seen.has(url)) { seen.add(url); urls.push(url); } };
    (D.SAMPLE.products || []).forEach((p) => add(p.image));
    (D.SAMPLE.collections || []).forEach((c) => add(c.image));
    (D.SAMPLE.blogs || []).forEach((b) => add(b.image));
    MEDIA_LIB_UPLOADED.forEach((f) => add(f.url));
    if (currentUrl && !seen.has(currentUrl) && !/\/flower\.(mp4|webm)(?:$|[?#])/.test(currentUrl)) add(currentUrl);
    const out = urls.map((url, i) => {
      const uploaded = MEDIA_LIB_UPLOADED.find((f) => f.url === url);
      if (uploaded) return Object.assign({}, uploaded);
      if (url === currentUrl) return { id: 'current', name: mediaFileName(url, preferType), ext: '', kind: preferType, url };
      return { id: 'f' + i, name: NAMES[i % NAMES.length] + (i >= NAMES.length ? '-' + (Math.floor(i / NAMES.length) + 1) : ''), ext: EXT[i % EXT.length], kind: 'image', url: url };
    });
    out.splice(3, 0, { id: 'v1', name: 'product-demo', ext: 'MP4', kind: 'video', url: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4' });
    out.splice(8, 0, { id: 'v2', name: 'unboxing-clip', ext: 'WEBM', kind: 'video', url: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.webm' });
    out.splice(13, 0, { id: 'z1', name: 'brand-assets', ext: 'ZIP', kind: 'raw' });
    const brandImages = [
      ['aura-banner', '../reviews/image-width/aura-banner.png'],
      ['aura-logo', '../online-store/assets/mock/aura-logo.png'],
    ].map(([name, path]) => ({
      id: name, name, ext: 'PNG', kind: 'image', url: new URL(path, document.baseURI).href,
    }));
    return brandImages.concat(out.filter(f => !brandImages.some(asset => asset.url === f.url)));
  }
  function readLocalMedia(fileList, onDone, preferType) {
    preferType = preferType === 'video' ? 'video' : 'image';
    const files = Array.from(fileList || []).filter((f) => preferType === 'video'
      ? /^video\//.test(f.type || '')
      : /^image\/(?:jpeg|png|webp)$/i.test(f.type || ''));
    if (!files.length) { onDone([]); return; }
    let pending = files.length; const added = [];
    files.forEach((f) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (reader.result) {
          const ext = (f.name.split('.').pop() || (preferType === 'video' ? 'MP4' : 'IMG')).toUpperCase();
          const item = { id: 'u' + Date.now() + Math.round(Math.random() * 1e6), name: f.name.replace(/\.[^.]+$/, ''), ext: ext, kind: preferType, url: String(reader.result).replace(';base64,', ';name=' + encodeURIComponent(f.name) + ';base64,') };
          MEDIA_LIB_UPLOADED.unshift(item);
          added.push(item);
        }
        if (--pending === 0) onDone(added);
      };
      reader.readAsDataURL(f);
    });
  }
  function pickLocalMedia(onPick, preferType) {
    preferType = preferType === 'video' ? 'video' : 'image';
    const inp = document.createElement('input');
    inp.type = 'file'; inp.accept = preferType === 'video' ? 'video/*' : 'image/jpeg,image/png,image/webp'; inp.multiple = true; inp.style.display = 'none';
    document.body.appendChild(inp);
    inp.oncancel = () => inp.remove();
    inp.onchange = () => readLocalMedia(inp.files, (added) => { inp.remove(); if (added.length) onPick(added); }, preferType);
    inp.click();
  }
  function openSelectFileModal(currentUrl, onPick, opts) {
    opts = opts || {};
    const preferType = opts.preferType === 'video' ? 'video' : 'image';
    closePops();
    const FILES = mediaLibraryFiles(currentUrl, preferType);
    const PAGE = 18;
    const current = FILES.find((f) => f.url === currentUrl && (f.kind === preferType || f.kind === 'image' || f.kind === 'video'));
    const st = { q: '', type: preferType, sort: 'new', page: 1, sel: current ? current.id : '' };
    const CHK = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>';
    const backdrop = h('<div class="modal-backdrop os-sf-backdrop"></div>');
    const m = h('<div class="modal" style="width:860px;max-width:94vw"></div>');
    m.innerHTML =
      '<div class="modal-head flex items-center justify-between"><span>Select file</span><span class="drawer-x" data-x>' + I.x + '</span></div>' +
      '<div class="modal-body">' +
        '<div class="sf-toolbar">' +
          '<div class="sf-search"><span class="ic">' + I.search + '</span><input id="sf-q" placeholder="Search by file name" autocomplete="off" /></div>' +
          '<select class="filter-select" id="sf-type" style="width:130px">' +
            '<option value="all">All</option>' +
            '<option value="image"' + (preferType === 'image' ? ' selected' : '') + '>Images</option>' +
            '<option value="video"' + (preferType === 'video' ? ' selected' : '') + '>Videos</option>' +
            '<option value="raw">Other</option>' +
          '</select>' +
          '<select class="filter-select" id="sf-sort" style="width:210px">' +
            '<option value="new">Date added (newest first)</option><option value="old">Date added (oldest first)</option><option value="name">File name (A–Z)</option>' +
          '</select>' +
        '</div>' +
        '<div class="sf-drop"><div>Drag and drop images, videos</div><button type="button" class="btn btn-default" id="sf-upload">Upload new</button></div>' +
        '<div class="sf-grid" id="sf-grid"></div>' +
        '<div class="sf-pager" id="sf-pager"></div>' +
      '</div>' +
      '<div class="modal-foot"><button type="button" class="btn btn-default" data-cancel>Cancel</button><button type="button" class="btn btn-primary" data-ok>Done</button></div>';
    backdrop.appendChild(m); document.body.appendChild(backdrop);
    const close = () => { if (backdrop.parentNode) backdrop.remove(); };
    const grid = m.querySelector('#sf-grid');
    const pager = m.querySelector('#sf-pager');
    const view = () => {
      let list = FILES.slice();
      const q = st.q.trim().toLowerCase();
      if (q) list = list.filter((f) => (f.name + '.' + f.ext).toLowerCase().indexOf(q) >= 0);
      if (st.type !== 'all') list = list.filter((f) => f.kind === st.type);
      if (st.sort === 'old') list = list.slice().reverse();
      else if (st.sort === 'name') list = list.slice().sort((a, b) => a.name.localeCompare(b.name));
      return list;
    };
    const tile = (f) => {
      const inner = f.kind === 'raw'
        ? '<span class="sf-raw">' + esc(f.ext) + '</span>'
        : (f.kind === 'video'
          ? '<div class="sf-video-ph" style="display:flex;align-items:center;justify-content:center;height:100%;background:#111;color:#fff">' + I.play + '</div>'
          : '<img src="' + esc(f.url) + '" alt="" />');
      return '<button type="button" class="sf-tile' + (st.sel === f.id ? ' sel' : '') + '" data-id="' + esc(f.id) + '"' + (f.kind !== preferType ? ' disabled' : '') + ' aria-pressed="' + (st.sel === f.id) + '">' +
        '<div class="sf-thumb">' + inner + '<span class="sf-check">' + CHK + '</span></div>' +
        '<div class="sf-name" title="' + esc(f.name + '.' + f.ext.toLowerCase()) + '">' + esc(f.name) + '</div>' +
        '<div class="sf-type">' + esc(f.ext) + '</div></button>';
    };
    const pagerHtml = (page, pages) => {
      if (pages <= 1) return '';
      const it = (lbl, p, d, a) => '<span class="pg-item' + (a ? ' active' : '') + (d ? ' disabled' : '') + '"' + (d ? '' : ' data-p="' + p + '"') + '>' + lbl + '</span>';
      let s = it('‹', page - 1, page <= 1);
      for (let p = 1; p <= pages; p++) s += it(String(p), p, false, p === page);
      return '<div class="pg">' + s + it('›', page + 1, page >= pages) + '</div>';
    };
    const render = () => {
      const list = view();
      const pages = Math.max(1, Math.ceil(list.length / PAGE));
      if (st.page > pages) st.page = pages;
      const items = list.slice((st.page - 1) * PAGE, st.page * PAGE);
      grid.innerHTML = items.length ? items.map(tile).join('') : '<div class="muted" style="grid-column:1/-1;text-align:center;padding:48px 0">No files found.</div>';
      pager.innerHTML = pagerHtml(st.page, pages);
      m.querySelector('[data-ok]').disabled = !FILES.some(f => f.id === st.sel && f.kind === preferType);
      grid.querySelectorAll('.sf-tile').forEach((t) => t.onclick = () => {
        const id = t.getAttribute('data-id');
        const file = FILES.find((f) => f.id === id);
        if (!file || file.kind !== preferType) return;
        st.sel = (st.sel === id ? '' : id);
        render();
      });
      pager.querySelectorAll('[data-p]').forEach((b) => b.onclick = () => { st.page = Number(b.getAttribute('data-p')); render(); });
    };
    const ingest = (added) => {
      added.forEach((f) => { FILES.unshift(f); st.sel = f.id; });
      st.type = preferType; st.page = 1; render();
    };
    render();
    m.querySelector('#sf-q').oninput = (e) => { st.q = e.target.value; st.page = 1; render(); };
    m.querySelector('#sf-type').onchange = (e) => { st.type = e.target.value; st.page = 1; render(); };
    m.querySelector('#sf-sort').onchange = (e) => { st.sort = e.target.value; st.page = 1; render(); };
    m.querySelector('#sf-upload').onclick = () => pickLocalMedia(ingest, preferType);
    const drop = m.querySelector('.sf-drop');
    drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('drag'); });
    drop.addEventListener('dragleave', () => drop.classList.remove('drag'));
    drop.addEventListener('drop', (e) => { e.preventDefault(); drop.classList.remove('drag'); readLocalMedia(e.dataTransfer.files, ingest, preferType); });
    const cancel = () => close();
    m.onkeydown = e => { if (e.key === 'Escape') { e.stopPropagation(); cancel(); } };
    m.querySelector('[data-x]').onclick = cancel;
    m.querySelector('[data-cancel]').onclick = cancel;
    backdrop.onclick = (e) => { if (e.target === backdrop) cancel(); };
    m.querySelector('[data-ok]').onclick = () => {
      const picked = FILES.find((f) => f.id === st.sel && f.kind === preferType);
      close();
      if (picked) onPick(picked.url);
    };
  }
  function wireImageField(el, onChange) {
    const k = el.getAttribute('data-fkey');
    const preferType = el.getAttribute('data-media-kind') === 'video' ? 'video' : 'image';
    el.querySelectorAll('[data-img-pick]').forEach((b) => b.onclick = () => {
      openSelectFileModal(el.getAttribute('data-img-url') || '', (url) => onChange(k, url, true), { preferType: preferType });
    });
    const rm = el.querySelector('[data-img-remove]'); if (rm) rm.onclick = () => onChange(k, '', true);
    const drop = el.querySelector('.os-imgdrop');
    if (drop) {
      drop.ondragover = (e) => { e.preventDefault(); drop.classList.add('drag'); };
      drop.ondragleave = () => drop.classList.remove('drag');
      drop.ondrop = (e) => {
        e.preventDefault(); drop.classList.remove('drag');
        readLocalMedia(e.dataTransfer.files, (added) => { if (added[0]) onChange(k, added[0].url, true); }, preferType);
      };
    }
  }
  const I_grip = '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></svg>';
  const I_coll = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>';
  function collectionsControl(f, val, dk) {
    const S = D.SAMPLE;
    const ids = Array.isArray(val) ? val : [];
    const items = ids.map((id) => S.collections.find((c) => c.id === id)).filter(Boolean);
    if (!items.length) {
      return '<div class="os-colsel" ' + dk + '><button class="os-colsel-btn" data-cols-pick>Select</button></div>';
    }
    const rows = items.map((c) => '<div class="os-colsel-row" draggable="true" data-cid="' + esc(c.id) + '">' +
      '<span class="os-colsel-ico">' + I_coll + '</span>' +
      '<span class="os-colsel-name">' + esc(c.title) + '</span>' +
      '<span class="os-colsel-grip" title="Drag to reorder">' + I_grip + '</span></div>').join('');
    return '<div class="os-colsel" ' + dk + '>' +
      '<div class="os-colsel-list" data-cols-list>' + rows + '</div>' +
      '<button class="os-colsel-change" data-cols-pick>Change</button></div>';
  }
  function productRowHtml(id, removable) {
    const p = (D.SAMPLE.products || []).find((x) => x.id === id);
    if (!p) return '';
    const unavailable = p.status === 'draft' || p.available === false;
    return '<div class="os-op-row" draggable="true" data-op-id="' + esc(p.id) + '">' +
      '<span class="os-op-thumb" style="background-image:url(' + esc(p.image || '') + ')"></span>' +
      '<span class="os-op-copy"><strong>' + esc(p.title) + '</strong>' +
        (unavailable ? '<small>Currently unavailable</small>' : '<small>' + money(p.price || 0) + '</small>') + '</span>' +
      (removable ? '<button type="button" class="os-op-remove" data-op-remove="' + esc(p.id) + '" aria-label="Remove ' + esc(p.title) + '">×</button>' : '') +
      '<span class="os-op-grip" title="Drag to reorder">' + I_grip + '</span></div>';
  }
  const VARIANT_REF_SEP = '::';
  function variantRefInfo(value) {
    const raw = value && typeof value === 'object'
      ? String(value.productId || '') + VARIANT_REF_SEP + String(value.variantId || 'default')
      : String(value || '');
    const parts = raw.split(VARIANT_REF_SEP);
    const product = (D.SAMPLE.products || []).find((item) => item.id === parts[0]);
    if (!product) return null;
    const variants = Array.isArray(product.variants) ? product.variants : [];
    const explicit = parts[1] && parts[1] !== 'default';
    const variant = explicit ? variants.find((item) => item.id === parts[1])
      : variants.find((item) => item.available !== false) || variants[0] || null;
    if (explicit && !variant) return null;
    return {
      ref: product.id + VARIANT_REF_SEP + (variant ? variant.id : 'default'),
      product,
      variant,
      variantTitle: variant ? variant.title : 'Default variant',
      price: variant ? variant.price : product.price,
    };
  }
  function variantRowHtml(value, removable) {
    const info = variantRefInfo(value);
    if (!info) return '';
    const product = info.product;
    const unavailable = product.status === 'draft' || product.available === false || (info.variant && info.variant.available === false);
    return '<div class="os-op-row" draggable="true" data-op-id="' + esc(info.ref) + '">' +
      '<span class="os-op-thumb" style="background-image:url(' + esc(product.image || '') + ')"></span>' +
      '<span class="os-op-copy"><strong>' + esc(product.title) + '</strong>' +
        '<small>' + esc(info.variantTitle) + (unavailable ? ' · Currently unavailable' : ' · ' + money(info.price || 0)) + '</small></span>' +
      (removable ? '<button type="button" class="os-op-remove" data-op-remove="' + esc(info.ref) + '" aria-label="Remove ' + esc(product.title + ' · ' + info.variantTitle) + '">×</button>' : '') +
      '<span class="os-op-grip" title="Drag to reorder">' + I_grip + '</span></div>';
  }
  function mappingPurchasedVariantRefs(mapping) {
    let values = mapping && Array.isArray(mapping.purchasedVariantIds) ? mapping.purchasedVariantIds : [];
    if (!values.length && mapping && mapping.purchasedProductId) {
      const product = (D.SAMPLE.products || []).find((item) => item.id === mapping.purchasedProductId);
      const variants = product && Array.isArray(product.variants) ? product.variants : [];
      values = product ? (variants.length
        ? variants.map((variant) => product.id + VARIANT_REF_SEP + variant.id)
        : [product.id + VARIANT_REF_SEP + 'default']) : [];
    }
    return values.map((ref) => {
      const info = variantRefInfo(ref); return info && info.ref;
    }).filter(Boolean);
  }
  function orderedProductsControl(f, val, dk) {
    const ids = Array.isArray(val) ? val : [];
    const rows = ids.map((id) => productRowHtml(id, true)).join('');
    return '<div class="os-oplist" ' + dk + ' data-max="' + (f.max || 10) + '">' +
      (rows ? '<div class="os-op-rows" data-op-rows>' + rows + '</div>' : '<div class="os-op-empty">No products selected</div>') +
      '<button type="button" class="os-op-select" data-op-pick>' + (rows ? 'Change products' : 'Select products') + '</button></div>';
  }
  function orderedVariantsControl(f, val, dk) {
    const refs = Array.isArray(val) ? val : [];
    const rows = refs.map((ref) => variantRowHtml(ref, true)).join('');
    // Live Offer picker: always "Change variants" with a leading +, max counted by variants.
    return '<div class="os-oplist" ' + dk + ' data-max="' + (f.max || 10) + '" data-max-by="variants">' +
      (rows ? '<div class="os-op-rows" data-op-rows>' + rows + '</div>' : '') +
      '<button type="button" class="os-op-select os-op-select-plus" data-op-pick>' + I.plus + '<span>Change variants</span></button></div>';
  }
  function productMappingsControl(f, val, dk) {
    const mappings = Array.isArray(val) ? val : [];
    const cards = mappings.map((m, index) => {
      m = m || {};
      const purchasedRefs = mappingPurchasedVariantRefs(m);
      const purchased = purchasedRefs.map((ref) => variantRowHtml(ref, true)).join('');
      const recommended = (m && Array.isArray(m.recommendedProductIds) ? m.recommendedProductIds : []).map((ref) => variantRowHtml(ref, true)).join('');
      const duplicate = purchasedRefs.some((ref) => mappings.some((other, otherIndex) =>
        otherIndex < index && mappingPurchasedVariantRefs(other).indexOf(ref) >= 0));
      const invalid = !purchasedRefs.length
        ? 'Select at least one purchased product variant.'
        : duplicate ? 'A purchased product variant is already used in another mapping.'
        : !(m.recommendedProductIds || []).length ? 'Select at least one recommended product variant.' : '';
      return '<div class="os-map-card" draggable="true" data-map-id="' + esc(m.id || String(index)) + '" data-map-index="' + index + '">' +
        '<div class="os-map-head"><span class="os-map-grip">' + I_grip + '</span><strong>Mapping ' + (index + 1) + '</strong>' +
          '<button type="button" data-map-remove="' + index + '">Remove</button></div>' +
        '<label class="os-map-label">Purchased product variants</label>' +
        (purchased ? '<div class="os-op-rows" data-map-purchased-list="' + index + '">' + purchased + '</div>' : '<div class="os-map-empty">No purchased product variants</div>') +
        '<button type="button" class="os-map-action" data-map-purchased="' + index + '">' + (purchased ? 'Change variants' : 'Select variants') + '</button>' +
        '<label class="os-map-label">Recommended product variants</label>' +
        (recommended ? '<div class="os-op-rows" data-map-rec-list="' + index + '">' + recommended + '</div>' : '<div class="os-map-empty">No recommended product variants</div>') +
        '<button type="button" class="os-map-action" data-map-recommended="' + index + '">' + (recommended ? 'Change variants' : 'Select variants') + '</button>' +
        (invalid ? '<div class="os-map-error">' + esc(invalid) + '</div>' : '') +
      '</div>';
    }).join('');
    return '<div class="os-mappings" ' + dk + ' data-max="' + (f.max || 50) + '">' +
      (cards || '<div class="os-op-empty">No mappings configured</div>') +
      '<button type="button" class="os-op-select" data-map-add>Add mapping</button></div>';
  }
  function pickerLabel(kind, val, pickFrom) {
    const S = D.SAMPLE;
    if (kind === 'product') {
      const pool = pickFrom === 'services' ? (S.services || []) : S.products;
      if (Array.isArray(val)) return val.length ? val.length + ' products selected' : 'Select products';
      const p = pool.find((x) => x.id === val); return p ? p.title : 'Select a product';
    }
    if (kind === 'collection') { const c = S.collections.find((x) => x.id === val); return c ? c.title : 'Select a collection'; }
    if (kind === 'collections') { const arr = Array.isArray(val) ? val : []; return arr.length ? arr.length + ' collection' + (arr.length > 1 ? 's' : '') + ' selected' : 'All active collections'; }
    if (kind === 'menu') { const m = S.menus.find((x) => x.id === val); return m ? m.name : 'Select a menu'; }
    if (kind === 'blog') { const b = S.blogs.find((x) => x.id === val); return b ? b.title : 'Select a blog'; }
    if (kind === 'page') { const p = S.pages.find((x) => x.id === val); return p ? p.title : 'Select a page'; }
    return 'Select…';
  }

  function productAccept(s) { return s.blocks.find(b => b.kind === 'accept' && !b.hidden && b.settings?.show_add !== false); }
  function breakdownPositionControl(s, bl) {
    const accept = productAccept(s), blocks = s.blocks;
    const state = !accept ? '' : blocks.indexOf(bl) < blocks.indexOf(accept) ? 'above_buttons' : 'bottom';
    const t = text => esc(window.I18N?.t?.(text) || text);
    return '<div class="os-fld"><span class="os-flabel">' + t('Position in offer') + '</span><div class="os-seg2" role="group" aria-label="' + t('Position in offer') + '" data-fkey="position">' +
      [['above_buttons','Above Accept button'],['bottom','Below Accept button']].map(([key,label]) =>
        '<button type="button" data-position="' + key + '" aria-pressed="' + (state===key) + '" class="' + (state===key?'on':'') + '"' +
        (accept?'':' disabled') + '>' + t(label) + '</button>').join('') + '</div>' +
      (!accept?'<div class="os-fhint">'+t('No visible Accept button in this Product.')+'</div>':'')+'</div>';
  }
  function wireRight() {
    const form = document.querySelector('#os-form'); if (!form) return;
    form.querySelectorAll('[data-position]').forEach(btn => btn.onclick = () => {
      const s = pageSections().find(s => s.id === ED.selection.sectionId);
      if (s?.kind !== 'checkout-offer-product') return;
      const bl = s.blocks.find(b=>b.id===ED.selection.blockId), accept=productAccept(s);
      if (bl?.kind!=='price_breakdown'||!accept) return;
      reorderBlock(s.id,bl.id,accept.id,btn.dataset.position==='bottom');
    });
    const target = currentSettings(); if (!target) { wireRemove(form); return; }
    const onChange = (k, v, rerenderPanel, cascade = rerenderPanel) => {
      // Only an explicit mode change retires a saved, dual-action image block.
      if (k === 'show_offer_buttons' && isOfferPage() && ED.selection.kind === 'block' &&
          pageSections().some(s => s.kind === 'media-with-text' && s.blocks?.some(b => b.settings === target))) {
        target.offer_buttons_exclusive = true;
      }
      if (k === 'content_style' && ED.selection.kind === 'section' &&
          pageSections().some(s => s.kind === 'checkout-static-content' && s.settings === target)) {
        SECTIONS['checkout-static-content'].switchBoxStyle(target,v);
        rerenderPanel = true;
      }
      if (k === 'product_chrome' && target[k] !== v && isOfferPage() && !ED.namedDraft) {
        const media = pageSections().find(s => s.settings === target)?.blocks?.find(b => b.kind === 'media');
        if (media && !editedMediaSizes.has(media.settings)) {
          const source = offerLibrarySource();
          const previous = templateMediaDefaults(source,ED.checkoutPage,target);
          const next = templateMediaDefaults(source,ED.checkoutPage,{...target,product_chrome:v});
          if (previous && next && media.settings.image_size === previous.image_size) media.settings.image_size = next.image_size;
        }
      }
      if (k === 'image_size') editedMediaSizes.add(target);
      if (k.startsWith('atc_') && ED.selection.kind === 'block' && pageSections().some(s =>
        s.kind === 'checkout-offer-product' && s.blocks?.some(b => b.kind === 'accept' && b.settings === target))) {
        (target.accept_appearance_edits ||= {})[k] = true;
        if (k === 'atc_custom_radius') {
          target.atc_shape = 'custom';
          target.accept_appearance_edits.atc_shape = true;
        }
      }
      const product = feeKeys.includes(k) && ED.selection.kind==='block' && pageSections().find(s =>
        s.kind==='checkout-offer-product' && s.blocks.some(b=>b.kind==='price_breakdown' && b.settings===target));
      if (product) {
        const fees=product.settings.offer_shipping ||= {};
        if (k==='shipping_mode' && v==='specific' && fees.shipping_amount==null && fees.shipping_mode!=='specific') {
          fees.shipping_amount=blockDefaults(blockDef(SECTIONS[product.kind],'price_breakdown')).shipping_amount;
        }
        fees[k]=v;
      } else target[k] = v;
      if (k === 'discount_type' && v === 'percentage' && Number(target.discount_value) > 100) target.discount_value = 100;
      if (k === 'discount_value' && Number(v) > 0) {
        if (target.apply_discount === false) target.apply_discount = true;
        if (target.discount_type === 'none') target.discount_type = 'percentage';
      }
      if (cascade) {
        // Only the Product Rating text fields opt in. A direct edit may stay empty.
        (currentSchema() || []).forEach(f => {
          if (f.reinjectWhenVisible && visible(f, target) && (target[f.key] == null || target[f.key] === '')) target[f.key] = f.default;
        });
      }
      markDirty(); refreshAffectedCanvas(); if (rerenderPanel) refreshRight();
    };
    form.querySelectorAll('[data-control]').forEach((el) => {
      const k = el.getAttribute('data-fkey'); const ctl = el.getAttribute('data-control');
      const field = (currentSchema() || []).find((x) => x.key === k) || {};
      if (ctl === 'number') {
        wireNumber(el, field, onChange);
      } else if (ctl === 'text' || ctl === 'url') {
        const input = el.matches('input') ? el : el.querySelector('input');
        input.oninput = () => {
          let next = input.value;
          if (field.clampMax != null && /^\d+(\.\d{1,2})?$/.test(String(next).trim()) && Number(next) > field.clampMax) {
            next = String(field.clampMax);
            input.value = next;
          }
          onChange(k, next, false);
          const row = input.closest('.os-fld');
          const ferr = row && row.querySelector('[data-ferr="' + k + '"]');
          let message = '';
          if (typeof field.error === 'function') {
            try { message = field.error(currentSettings() || {}, null) || ''; } catch (_) { message = ''; }
          }
          if (message) {
            input.setAttribute('aria-invalid', 'true');
            if (ferr) ferr.textContent = message;
            else if (row) {
              const node = document.createElement('div');
              node.className = 'os-ferr';
              node.dataset.ferr = k;
              node.textContent = message;
              row.appendChild(node);
            }
          } else {
            input.removeAttribute('aria-invalid');
            if (ferr) ferr.remove();
          }
        };
        if (field.refreshPanel) input.onchange = () => refreshRight();
      } else if (ctl === 'date') {
        el.onchange = () => onChange(k, el.value, true);
      } else if (ctl === 'richtext') {
        wireRichTextField(el, (key, value, refresh) => {
          if (key === k && field.textFormat) {
            if (field.textFormat === 'body') {
              target[k + '_format'] = 'html';
              value = window.BSRichText.bodyMarkup(value);
            }
            if (!el.querySelector('[data-rt-editor]').innerText.trim()) value = '';
          } else if (key === k && field.inlineHtml) value = value.html;
          onChange(key, value, refresh);
        }, field);
      } else if (ctl === 'textarea' || ctl === 'custom_css') {
        el.oninput = () => onChange(k, el.value, false);
      } else if (ctl === 'select' || ctl === 'segmented') {
        wireEnum(el, val => {
          onChange(k, val, false, true);
          if (typeof field.syncWhen === 'function') {
            const patch = field.syncWhen(val, target) || {};
            Object.keys(patch).forEach(sk => { if (sk !== k) target[sk] = patch[sk]; });
            refreshAffectedCanvas();
          }
          refreshRight();
        });
      } else if (ctl === 'range') {
        wireRange(el, field, onChange);
      } else if (ctl === 'toggle') {
        el.onchange = () => {
          const nv = el.checked;
          onChange(k, nv, true);
          // Classic once seeded Trustpilot with blocks:[]; toggle ON then had nothing to show.
          if (k === 'show_review_cards' && nv) ensureTrustpilotReviewBlocks();
        };
      } else if (ctl === 'color') {
        wireColorControl(el, onChange, k, field, target);
      } else if (ctl === 'numberInherit') {
        const numEl = el.querySelector('[data-ninh-num]'); const autoBtn = el.querySelector('[data-ninh-auto]'); const f = fieldByEl(el) || {};
        numEl.oninput = () => onChange(k, clamp(numEl.value, f.min == null ? -1e9 : f.min, f.max == null ? 1e9 : f.max, f.min || 0), false);
        autoBtn.onclick = () => { const on = !autoBtn.classList.contains('on'); autoBtn.classList.toggle('on', on); if (on) { numEl.value = ''; numEl.disabled = true; onChange(k, null, false); } else { numEl.disabled = false; const dv = (f.min != null ? f.min : 0); numEl.value = dv; onChange(k, dv, false); numEl.focus(); } };
      } else if (ctl === 'image' || ctl === 'video') {
        wireImageField(el, onChange);
      } else if (ctl === 'collections') {
        const pick = el.querySelector('[data-cols-pick]'); if (pick) pick.onclick = () => openPickerPop(pick, ctl, target[k], (v) => onChange(k, v, true));
        const list = el.querySelector('[data-cols-list]'); if (list) wireColsReorder(list, () => (Array.isArray(target[k]) ? target[k] : []), (arr) => onChange(k, arr, true));
      } else if (ctl === 'ordered_products') {
        wireOrderedProducts(el, () => (Array.isArray(target[k]) ? target[k] : []), (arr) => onChange(k, arr, true));
      } else if (ctl === 'ordered_variants') {
        wireOrderedVariants(el, () => (Array.isArray(target[k]) ? target[k] : []), (arr) => onChange(k, arr, true));
      } else if (ctl === 'product_mappings') {
        wireProductMappings(el, () => (Array.isArray(target[k]) ? target[k] : []), (arr) => onChange(k, arr, true));
      } else if (ctl === 'product' || ctl === 'collection' || ctl === 'menu' || ctl === 'blog' || ctl === 'page') {
        el.onclick = () => openPickerPop(el, ctl, target[k], (v) => onChange(k, v, true), el.getAttribute('data-single') === '1', el.getAttribute('data-pickfrom'));
      }
    });
    wireRemove(form);
  }
  function wireColsReorder(list, getArr, setArr) {
    let dragId = null;
    list.querySelectorAll('[data-cid]').forEach((row) => {
      row.addEventListener('dragstart', (e) => { dragId = row.getAttribute('data-cid'); row.classList.add('os-colsel-dragging'); if (e.dataTransfer) { e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', dragId); } catch (_) {} } });
      row.addEventListener('dragend', () => { dragId = null; row.classList.remove('os-colsel-dragging'); list.querySelectorAll('.os-colsel-over').forEach((x) => x.classList.remove('os-colsel-over')); });
      row.addEventListener('dragover', (e) => { e.preventDefault(); if (e.dataTransfer) e.dataTransfer.dropEffect = 'move'; row.classList.add('os-colsel-over'); });
      row.addEventListener('dragleave', () => row.classList.remove('os-colsel-over'));
      row.addEventListener('drop', (e) => {
        e.preventDefault(); row.classList.remove('os-colsel-over');
        const targetId = row.getAttribute('data-cid'); if (!dragId || dragId === targetId) return;
        const arr = getArr().slice(); const from = arr.indexOf(dragId); if (from < 0) return;
        arr.splice(from, 1);
        let insert = arr.indexOf(targetId); if (insert < 0) insert = arr.length;
        const rect = row.getBoundingClientRect(); if (e.clientY > rect.top + rect.height / 2) insert += 1;
        arr.splice(insert, 0, dragId); setArr(arr);
      });
    });
  }
  function wireIdRows(list, rowSelector, attr, getArr, setArr) {
    if (!list) return;
    let dragId = null;
    list.querySelectorAll(rowSelector).forEach((row) => {
      row.addEventListener('dragstart', (e) => {
        if (e.target.closest('button')) { e.preventDefault(); return; }
        e.stopPropagation();
        dragId = row.getAttribute(attr); row.classList.add('dragging');
        if (e.dataTransfer) { e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', dragId); } catch (_) {} }
      });
      row.addEventListener('dragend', () => { dragId = null; row.classList.remove('dragging'); });
      row.addEventListener('dragover', (e) => { e.preventDefault(); });
      row.addEventListener('drop', (e) => {
        e.preventDefault();
        const targetId = row.getAttribute(attr); if (!dragId || dragId === targetId) return;
        const arr = getArr().slice(); const from = arr.indexOf(dragId); const to = arr.indexOf(targetId);
        if (from < 0 || to < 0) return;
        arr.splice(from, 1); arr.splice(to, 0, dragId); setArr(arr);
      });
    });
  }
  function wireOrderedProducts(root, getArr, setArr) {
    const max = Math.max(1, +(root.getAttribute('data-max') || 10));
    const pick = root.querySelector('[data-op-pick]');
    if (pick) pick.onclick = () => openPickerPop(pick, 'product', getArr(), (v) => setArr(v), false, null, max);
    root.querySelectorAll('[data-op-remove]').forEach((button) => {
      button.onclick = (e) => { e.stopPropagation(); setArr(getArr().filter((id) => id !== button.getAttribute('data-op-remove'))); };
    });
    wireIdRows(root.querySelector('[data-op-rows]'), '[data-op-id]', 'data-op-id', getArr, setArr);
  }
  function wireOrderedVariants(root, getArr, setArr) {
    const max = Math.max(1, +(root.getAttribute('data-max') || 10));
    const pick = root.querySelector('[data-op-pick]');
    if (pick) pick.onclick = () => openVariantPickerPop(pick, getArr(), (refs) => setArr(refs), max);
    root.querySelectorAll('[data-op-remove]').forEach((button) => {
      button.onclick = (e) => { e.stopPropagation(); setArr(getArr().filter((ref) => variantRefInfo(ref) && variantRefInfo(ref).ref !== button.getAttribute('data-op-remove'))); };
    });
    wireIdRows(root.querySelector('[data-op-rows]'), '[data-op-id]', 'data-op-id',
      () => getArr().map((ref) => (variantRefInfo(ref) || {}).ref).filter(Boolean), setArr);
  }
  function wireProductMappings(root, getArr, setArr) {
    const max = Math.max(1, +(root.getAttribute('data-max') || 50));
    const update = (index, patch) => {
      const arr = clone(getArr()); arr[index] = Object.assign({}, arr[index], patch); setArr(arr);
    };
    const add = root.querySelector('[data-map-add]');
    if (add) add.onclick = () => {
      const arr = clone(getArr());
      if (arr.length >= max) { toast('You can create up to ' + max + ' product mappings.', 'err'); return; }
      arr.push({ id: uid('map'), purchasedVariantIds: [], recommendedProductIds: [] }); setArr(arr);
    };
    root.querySelectorAll('[data-map-remove]').forEach((button) => {
      button.onclick = () => { const arr = clone(getArr()); arr.splice(+button.getAttribute('data-map-remove'), 1); setArr(arr); };
    });
    root.querySelectorAll('[data-map-purchased]').forEach((button) => {
      button.onclick = () => {
        const index = +button.getAttribute('data-map-purchased'); const arr = getArr();
        openVariantPickerPop(button, mappingPurchasedVariantRefs(arr[index]), (refs) => {
          const used = new Set();
          arr.forEach((mapping, mappingIndex) => {
            if (mappingIndex !== index) mappingPurchasedVariantRefs(mapping).forEach((ref) => used.add(ref));
          });
          if (refs.some((ref) => used.has(ref))) {
            toast('A purchased product variant is already used in another mapping.', 'err'); return;
          }
          update(index, { purchasedVariantIds: refs });
        }, 10);
      };
    });
    root.querySelectorAll('[data-map-purchased-list]').forEach((list) => {
      const index = +list.getAttribute('data-map-purchased-list');
      list.querySelectorAll('[data-op-remove]').forEach((button) => {
        button.onclick = () => update(index, { purchasedVariantIds: mappingPurchasedVariantRefs(getArr()[index]).filter((ref) =>
          ref !== button.getAttribute('data-op-remove')) });
      });
      wireIdRows(list, '[data-op-id]', 'data-op-id',
        () => mappingPurchasedVariantRefs(getArr()[index]),
        (ids) => update(index, { purchasedVariantIds: ids }));
    });
    root.querySelectorAll('[data-map-recommended]').forEach((button) => {
      button.onclick = () => {
        const index = +button.getAttribute('data-map-recommended'); const arr = getArr();
        openVariantPickerPop(button, (arr[index] || {}).recommendedProductIds || [], (refs) => update(index, { recommendedProductIds: refs }), 10);
      };
    });
    root.querySelectorAll('[data-map-rec-list]').forEach((list) => {
      const index = +list.getAttribute('data-map-rec-list');
      list.querySelectorAll('[data-op-remove]').forEach((button) => {
        button.onclick = () => update(index, { recommendedProductIds: ((getArr()[index] || {}).recommendedProductIds || []).filter((ref) => {
          const info = variantRefInfo(ref); return info && info.ref !== button.getAttribute('data-op-remove');
        }) });
      });
      wireIdRows(list, '[data-op-id]', 'data-op-id',
        () => ((getArr()[index] || {}).recommendedProductIds || []).map((ref) => (variantRefInfo(ref) || {}).ref).filter(Boolean),
        (ids) => update(index, { recommendedProductIds: ids }));
    });
    let dragMap = null;
    root.querySelectorAll('[data-map-id]').forEach((card) => {
      card.addEventListener('dragstart', (e) => {
        dragMap = card.getAttribute('data-map-id'); if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move';
      });
      card.addEventListener('dragend', () => { dragMap = null; });
      card.addEventListener('dragover', (e) => e.preventDefault());
      card.addEventListener('drop', (e) => {
        e.preventDefault(); const targetId = card.getAttribute('data-map-id'); if (!dragMap || dragMap === targetId) return;
        const arr = clone(getArr()); const from = arr.findIndex((m) => m.id === dragMap); const to = arr.findIndex((m) => m.id === targetId);
        if (from < 0 || to < 0) return; const moved = arr.splice(from, 1)[0]; arr.splice(to, 0, moved); setArr(arr);
      });
    });
  }
  function wireRemove(form) {
    const rs = form.querySelector('[data-remove-sec]'); if (rs) rs.onclick = () => removeSection(rs.getAttribute('data-remove-sec'));
    const rb = form.querySelector('[data-remove-blk]'); if (rb) rb.onclick = () => { const p = rb.getAttribute('data-remove-blk').split(':'); removeBlock(p[0], p[1]); };
    const hv = document.querySelector('[data-head-vis]'); if (hv) hv.onclick = () => { const p = hv.getAttribute('data-head-vis').split(':'); toggleHiddenBySel(p[0], p[1]); };
  }
  function clampNum(el) { const f = fieldByEl(el); let v = num(el.value); if (f) { if (f.min != null) v = Math.max(f.min, v); if (f.max != null) v = Math.min(f.max, v); } return v; }
  function rangeUnit(el) { const f = fieldByEl(el); return f ? f.unit : ''; }
  function fieldByEl(el) { const k = el.getAttribute('data-fkey'); const sc = currentSchema(); return (sc || []).find((x) => x.key === k); }
  function ensureTrustpilotReviewBlocks() {
    const sel = ED.selection;
    if (!sel || sel.kind !== 'section') return;
    const sec = pageSections().find((x) => x.id === sel.sectionId);
    if (!sec || sec.kind !== 'checkout-trustpilot') return;
    const hasContent = (sec.blocks || []).some((b) => b && !b.hidden && b.settings && String(b.settings.review_content || '').trim());
    if (hasContent) return;
    const def = SECTIONS['checkout-trustpilot'];
    if (!def || typeof def.defaultBlocks !== 'function') return;
    sec.blocks = def.defaultBlocks().map((b) => matBlock(def, b));
    markDirty();
    refreshAffectedCanvas();
    refreshRight();
  }
  function fixedDiscount(values) { return ['fixed','fixed_unit','fixed_order'].includes(values?.discount_type); }
  function wireNumber(el, f, onChange) {
    const key = el.dataset.fkey, precision = Number(el.dataset.precision);
    const min = el.min === '' ? -Infinity : +el.min, max = el.max === '' ? Infinity : +el.max;
    let dirty = false;
    const buttons = el.parentNode.querySelectorAll('[data-step]');
    const sync = () => buttons.forEach(b => { b.disabled = +b.dataset.step > 0 ? +el.value >= max : +el.value <= min; });
    function commit(delta = 0) {
      if (!dirty && !delta) return;
      dirty = false;
      let value = '';
      if (delta || el.value !== '' || !f.allowEmpty) {
        const n = Math.min(max, Math.max(min,(Number(el.value) || 0) + delta * +el.step));
        const [base, exponent = 0] = String(n).split('e');
        const shifted = Number(base + 'e' + (+exponent + precision));
        value = Number.isFinite(shifted) && Math.abs(shifted) < Number.MAX_SAFE_INTEGER ? Math.round(shifted) / 10 ** precision : n;
        el.value = value.toFixed(precision);
      }
      sync(); onChange(key,value,!!f.refreshPanel);
    }
    el.oninput = () => { dirty = true; sync(); };
    el.onblur = () => commit();
    el.onkeydown = e => {
      if (['Enter','ArrowUp','ArrowDown'].includes(e.key)) {
        e.preventDefault(); commit(e.key === 'ArrowUp' ? 1 : e.key === 'ArrowDown' ? -1 : 0);
      }
    };
    buttons.forEach(b => {
      b.onmousedown = e => e.preventDefault();
      b.onclick = () => commit(+b.dataset.step);
    });
    sync();
  }
  function wireRange(el, f, onChange) {
    const slider = el.querySelector('input[type="range"]');
    const numIn = el.querySelector('.os-range-num-in');
    if (!slider) return;
    const min = Number(slider.min);
    const max = Number(slider.max);
    const k = el.getAttribute('data-fkey');
    let dirty = false;
    const apply = (raw, commit = false) => {
      dirty = false;
      const auto = f.preserveUnset && raw === '';
      slider.value = auto ? f.default : clamp(raw || 0, min, max, min);
      const n = auto ? null : slider.valueAsNumber;
      if (numIn) numIn.value = auto ? '' : n;
      slider.style.setProperty('--os-range-percent', rangePct(min, max, slider.valueAsNumber) + '%');
      onChange(k, n, commit && !!f.refreshOnCommit);
    };
    slider.oninput = () => apply(slider.value);
    // Rebuild dependent fields after dragging ends, never during the gesture.
    if (f.refreshOnCommit) slider.onchange = () => refreshRight();
    if (numIn) {
      numIn.oninput = () => { dirty = true; };
      numIn.onkeydown = ev => { if (ev.key === 'Enter') { ev.preventDefault(); if (dirty) apply(numIn.value, true); } };
      numIn.onblur = () => { if (dirty) apply(numIn.value, true); };
    }
  }
  function num(v) { v = Number(v); return isFinite(v) ? v : 0; }
  function coerce(v) { if (v === 'true') return true; if (v === 'false') return false; if (v !== '' && !isNaN(v)) return Number(v); return v; }

  function currentSettings() {
    const sel = ED.selection;
    if (sel.kind === 'announcement' || sel.kind === 'header' || sel.kind === 'footer') return ED.theme[sel.kind].settings;
    if (sel.kind === 'section') { const s = pageSections().find((x) => x.id === sel.sectionId); return s ? s.settings : null; }
    if (sel.kind === 'block') { const s = pageSections().find((x) => x.id === sel.sectionId) || globalBySel(sel.sectionId); const bl = s && (s.blocks || []).find((x) => x.id === sel.blockId); return bl ? bl.settings : null; }
    return null;
  }
  function currentSchema() {
    const sel = ED.selection;
    if (sel.kind === 'announcement' || sel.kind === 'header' || sel.kind === 'footer') { const def = SECTIONS[ED.theme[sel.kind].kind]; return resolveSchema(def && def.schema, schemaCtx(sel.kind)); }
    if (sel.kind === 'section') { const s = pageSections().find((x) => x.id === sel.sectionId); return resolveSchema(s && SECTIONS[s.kind] && SECTIONS[s.kind].schema, schemaCtx(sel.sectionId)); }
    if (sel.kind === 'block') { const s = pageSections().find((x) => x.id === sel.sectionId) || globalBySel(sel.sectionId); const bl = s && (s.blocks || []).find((x) => x.id === sel.blockId); const ctx = schemaCtx(sel.sectionId); const bd = bl && blockDef(SECTIONS[s.kind], bl.kind, ctx); return resolveSchema(bd && bd.fields, ctx); }
    return [];
  }

  // ==========================================================================
  //  THEME SETTINGS PANEL (right side, 8 collapsible groups)
  // ==========================================================================
  function themeSettingsPanel() {
    const ck = isCheckout(); const groupsDef = sGroups(); const obj = settingsObj();
    const head = '<div class="os-right-head"><span class="os-rh-ico">' + I.gear + '</span>' +
      '<div style="min-width:0"><div class="os-rh-title">' + (ck ? 'Checkout settings' : 'Theme settings') + '</div><div class="os-rh-sub">' + (ck ? 'Checkout / Thank you global styles' : 'Global tokens — inherited everywhere') + '</div></div>' +
      (isOfferPage() ? window.BC_OFFER_LIBRARY.prdLink('14','doxcncHjiahCDKUgQjLQ0d3XMMg') : '') +
      '<button class="os-expall" id="os-expall">Expand all</button></div>';
    const groups = groupsDef.map((g) => {
      const open = ED.settingsExpand[sExpKey(g.key)];
      const n = g.fields.filter((f) => f.key).length;
      const body = open ? '<div class="os-set-body">' + g.fields.map((f) => fieldHtml(f, obj[g.key])).join('') + '</div>' : '';
      return '<div class="os-set-grp' + (open ? ' open' : '') + '" id="os-set-' + g.key + '">' +
        '<div class="os-set-head" data-setgrp="' + g.key + '"><span class="os-caret' + (open ? ' open' : '') + '">' + I.chevR + '</span>' +
        '<div class="os-set-h-txt"><div class="os-set-name">' + esc(g.name) + '</div><div class="os-set-desc">' + esc(g.desc) + '</div></div>' +
        '<span class="os-set-n">' + n + ' fields</span></div>' + body + '</div>';
    }).join('');
    return head + '<div class="os-right-scroll" id="os-form">' + groups + '</div>';
  }
  function wireSettings() {
    const form = document.querySelector('#os-form'); if (!form) return;
    const groupsDef = sGroups(); const obj = settingsObj();
    const exp = document.querySelector('#os-expall'); if (exp) exp.onclick = () => { const anyClosed = groupsDef.some((g) => !ED.settingsExpand[sExpKey(g.key)]); groupsDef.forEach((g) => ED.settingsExpand[sExpKey(g.key)] = anyClosed); refreshRight(); };
    form.querySelectorAll('[data-setgrp]').forEach((hd) => hd.onclick = () => { const k = hd.getAttribute('data-setgrp'); ED.settingsExpand[sExpKey(k)] = !ED.settingsExpand[sExpKey(k)]; refreshRight(); });
    groupsDef.forEach((g) => {
      if (!ED.settingsExpand[sExpKey(g.key)]) return;
      const grpEl = form.querySelector('#os-set-' + g.key); if (!grpEl) return;
      bindFields(grpEl, obj[g.key], g.fields, () => { markDirty(); refreshCanvas(); });
    });
  }
  // generic field binder used by theme settings groups (reuses control wiring without the section-panel scope)
  function bindFields(scopeEl, target, schema, after) {
    const change = (k, v, rerenderPanel) => { target[k] = v; after(); if (rerenderPanel) refreshRight(); };
    scopeEl.querySelectorAll('[data-control]').forEach((el) => {
      const k = el.getAttribute('data-fkey'); const ctl = el.getAttribute('data-control'); const f = schema.find((x) => x.key === k) || {};
      if (ctl === 'text' || ctl === 'url') el.oninput = () => change(k, el.value, false);
      else if (ctl === 'richtext') wireRichTextField(el, change, f);
      else if (ctl === 'textarea' || ctl === 'custom_css') el.oninput = () => change(k, el.value, false);
      else if (ctl === 'number') wireNumber(el, f, change);
      else if (ctl === 'select' || ctl === 'segmented') wireEnum(el, val => change(k, val, true));
      else if (ctl === 'range') wireRange(el, f, change);
      else if (ctl === 'toggle') el.onchange = () => change(k, el.checked, true);
      else if (ctl === 'color') {
        wireColorControl(el, change, k, f, target);
      } else if (ctl === 'image' || ctl === 'video') {
        wireImageField(el, change);
      } else if (ctl === 'product' || ctl === 'collection' || ctl === 'menu' || ctl === 'blog' || ctl === 'page') {
        el.onclick = () => openPickerPop(el, ctl, target[k], (v) => change(k, v, true), el.getAttribute('data-single') === '1', el.getAttribute('data-pickfrom'));
      } else if (ctl === 'collections') {
        const pick = el.querySelector('[data-cols-pick]'); if (pick) pick.onclick = () => openPickerPop(pick, ctl, target[k], (v) => change(k, v, true));
        const list = el.querySelector('[data-cols-list]'); if (list) wireColsReorder(list, () => (Array.isArray(target[k]) ? target[k] : []), (arr) => change(k, arr, true));
      }
    });
  }

  // ==========================================================================
  //  ACTIONS
  // ==========================================================================
  function select(sel, fromCanvas = false) {
    ED.selection = sel;
    if (sel.kind !== 'theme-settings') ED.leftMode = 'sections';
    const oldTop = document.getElementById('os-tree')?.scrollTop || 0;
    if (fromCanvas) {
      const scope = sel.sectionId || sel.kind;
      const section = pageSections().find(s => s.id === scope);
      const group = section && isCheckout() ? ckTreeGroup(section.kind) : null;
      const parent = group === 'footer' || scope === 'footer' ? 'footer'
        : (group === 'header' && !isOfferPage()) || scope === 'header' || scope === 'announcement' ? 'header' : 'template';
      ED.expand[parent] = true;
      if (sel.kind === 'block') ED.sectionExpand[scope] = true;
    }
    refreshTree(); refreshRight(); applyHighlight();
    const tree = document.getElementById('os-tree');
    if (tree) {
      tree.scrollTop = oldTop;
      const row = tree.querySelector('.os-row.active');
      if (row) {
        const r = row.getBoundingClientRect(), t = tree.getBoundingClientRect();
        if (r.top < t.top) tree.scrollTop += r.top - t.top;
        else if (r.bottom > t.bottom) tree.scrollTop += r.bottom - t.bottom;
      }
    }
    if (!fromCanvas) scrollToSelected();
  }
  function markDirty() { refreshTop(); }

  function toggleHidden(rowEl) {
    if (rowEl.hasAttribute('data-sel-global')) { const k = rowEl.getAttribute('data-sel-global'); ED.theme[k].hidden = !ED.theme[k].hidden; }
    else if (rowEl.hasAttribute('data-sel-sec')) { const s = pageSections().find((x) => x.id === rowEl.getAttribute('data-sel-sec')); if (s) s.hidden = !s.hidden; }
    else if (rowEl.hasAttribute('data-sel-blk')) { const p = rowEl.getAttribute('data-sel-blk').split(':'); const s = pageSections().find((x) => x.id === p[0]) || globalBySel(p[0]); const bl = s && s.blocks.find((x) => x.id === p[1]); if (bl) bl.hidden = !bl.hidden; }
    markDirty(); refreshTree(); refreshCanvas();
    if (document.querySelector('#os-form [data-position]')) refreshRight();
  }
  function toggleHiddenBySel(scope, id) {
    if (scope === 'global') ED.theme[id].hidden = !ED.theme[id].hidden;
    else if (scope === 'section') { const s = pageSections().find((x) => x.id === id); if (s) s.hidden = !s.hidden; }
    else if (scope === 'block') { /* id is blockId; section is current selection */ const s = pageSections().find((x) => x.id === ED.selection.sectionId) || globalBySel(ED.selection.sectionId); const bl = s && s.blocks.find((x) => x.id === id); if (bl) bl.hidden = !bl.hidden; }
    markDirty(); refreshTree(); refreshRight(); refreshCanvas();
  }
  function confirmDelete(rowEl) {
    let what = 'section', go;
    if (rowEl.hasAttribute('data-sel-sec')) { const id = rowEl.getAttribute('data-sel-sec'); go = () => removeSection(id); }
    else if (rowEl.hasAttribute('data-sel-blk')) {
      what = 'block';
      const p = rowEl.getAttribute('data-sel-blk').split(':');
      const sec = pageSections().find((x) => x.id === p[0]);
      // Order Summary is all-or-nothing — refuse per-block delete even if UI is bypassed.
      if (sec && isOrderSummaryLockedBlocks(sec.kind)) return;
      go = () => removeBlock(p[0], p[1]);
    }
    else return;
    openConfirm({ title: 'Delete ' + what + '?', body: 'This ' + what + ' and its settings will be removed from the page. This can be undone with Discard before you save.', okText: 'Delete', danger: true, onOk: go });
  }
  function removeSection(id) {
    const arr = pageSections(); const i = arr.findIndex((x) => x.id === id); if (i < 0) return;
    arr.splice(i, 1);
    if (ED.selection.kind === 'section' && ED.selection.sectionId === id) {
      const next = arr[0];
      // Never leave sectionId '' — right panel would show "Section not found."
      ED.selection = next ? { kind: 'section', sectionId: next.id }
        : (isOfferPage() ? { kind: 'none' } : { kind: 'header' });
    }
    markDirty(); refreshTree(); refreshRight(); refreshCanvas(); toast('Section removed');
  }
  function removeBlock(secId, blkId) {
    const s = pageSections().find((x) => x.id === secId) || globalBySel(secId); if (!s) return;
    const i = s.blocks.findIndex((x) => x.id === blkId); if (i < 0) return;
    if (s.kind === 'checkout-offer-product' && s.blocks[i].kind === 'price') {
      // Keep the quotation alive when the merchant removes its display block.
      movePriceDiscount({...s.blocks[i].settings},s.settings);
    }
    s.blocks.splice(i, 1);
    ED.selection = (s === globalBySel(secId)) ? { kind: secId } : { kind: 'section', sectionId: secId };
    markDirty(); refreshTree(); refreshRight(); refreshCanvas(); toast('Block removed');
  }
  const editedMediaSizes = new WeakSet();
  function offerLibrarySource() {
    const list = ckGroup().list;
    let id = curCkTplId();
    const seen = new Set();
    while (id && !seen.has(id)) {
      if (window.BC_OFFER_LIBRARY?.find(id)) return id;
      seen.add(id);
      id = list.find(t => t.id === id)?.basedOn;
    }
    return null;
  }
  function templateMediaDefaults(id,page,settings) {
    const product = window.BC_OFFER_LIBRARY?.sectionsFor(id,page)?.find(s => s.kind === 'checkout-offer-product');
    const seed = product?.blocks?.find(b => b.kind === 'media')?.settings;
    if (!seed) return null;
    if (!OS.productMediaSide(product.settings) && OS.productMediaSide(settings)) return {...seed,image_size:100};
    return seed;
  }
  function addBlock(secId, anchor) {
    const s = pageSections().find((x) => x.id === secId) || globalBySel(secId); if (!s) return;
    const def = SECTIONS[s.kind]; if (!def || !def.blocks) return;
    if (def.blocks.kinds) { openBlockKindMenu(anchor, s, def); return; }
    const max = def.blocks.max || 99; if (s.blocks.length >= max) { toast('Max ' + max + ' blocks', 'err'); return; }
    const nb = { id: uid('blk'), kind: def.blocks.kind || 'item', hidden: false, settings: blockDefaults(def.blocks) };
    if(isOfferPage() && s.kind==='media-with-text')nb.settings.image='';
    s.blocks.push(nb); ED.selection = { kind: 'block', sectionId: secId, blockId: nb.id }; ED.sectionExpand[secId] = true;
    markDirty(); refreshTree(); refreshRight(); refreshCanvas();
  }
  function openBlockKindMenu(anchor, s, def) {
    closePops();
    const layer = h('<div class="pop-layer" style="z-index:250"></div>');
    const pop = h('<div class="os-addpop"></div>');
    pop.innerHTML =
      '<div class="os-addpop-search"><input class="os-input" id="os-blksearch" placeholder="Search blocks"></div>' +
      '<div class="os-addpop-body"><div class="os-addpop-list" id="os-blklist"></div>' +
      '<div class="os-addpop-prev" id="os-blkprev"></div></div>' +
      '<div class="os-addpop-foot"><span id="os-blkcount"></span><span>Esc to close</span></div>';
    layer.appendChild(pop); document.body.appendChild(layer);
    pop.style.zIndex = '251';
    const kinds = blockKinds(def, schemaCtx(s.id));
    const usedUnique = new Set((s.blocks || []).filter((b) => {
      const bd = kinds[b.kind];
      return bd && bd.unique;
    }).map((b) => b.kind));
    const entries = Object.keys(kinds).filter((bk) => {
      const bd = kinds[bk];
      return !bd.retired && !(bd && bd.unique && usedUnique.has(bk));
    }).map((bk) => {
      const bd = kinds[bk];
      return { kind: bk, name: bd.name || bk, preview: bd.preview || '' };
    });
    const addKind = (bk) => {
      const bd = kinds[bk];
      if (!bd || bd.retired) return;
      const max = def.blocks.max || 99;
      if (s.blocks.length >= max) { toast('Max ' + max + ' blocks', 'err'); closePops(); return; }
      const nb = { id: uid('blk'), kind: bk, hidden: false, settings: blockDefaults(bd) };
      if (s.kind === 'checkout-offer-product' && bk === 'trust') nb.settings.text_placement = 'inline';
      if (s.kind === 'checkout-offer-product' && bk === 'title') nb.settings.title_size = OS.themeHeadingSize(18);
      if (s.kind==='checkout-offer-product' && bk==='price_breakdown') stripOfferFees(nb.settings);
      if (s.kind === 'checkout-offer-product' && bk === 'media') {
        Object.assign(nb.settings,templateMediaDefaults(offerLibrarySource(),ED.checkoutPage,s.settings));
      }
      if (s.kind === 'checkout-offer-product' && bk === 'price') {
        const restored = {};
        movePriceDiscount(s.settings,restored);
        Object.assign(nb.settings,restored);
      }
      s.blocks.push(nb);
      ED.selection = { kind: 'block', sectionId: s.id, blockId: nb.id };
      closePops(); markDirty(); refreshTree(); refreshRight(); refreshCanvas();
    };
    const showPrev = (row) => {
      pop.querySelectorAll('.os-addrow').forEach((x) => x.classList.remove('hover'));
      row.classList.add('hover');
      const name = row.getAttribute('data-name');
      const kind = row.getAttribute('data-bk');
      const entry = entries.find((e) => e.kind === kind);
      const art = (entry && entry.preview) ? entry.preview : '<div class="os-add-ico">' + ICON('layers') + '</div>';
      pop.querySelector('#os-blkprev').innerHTML =
        '<div class="os-addprev-art">' + art + '</div>' +
        '<div class="os-addprev-name">' + esc(name) + (isOfferPage() ? window.BC_OFFER_LIBRARY.prdLink('03','doxcnGzIwXDJGQImK6p2NDElQ8d') : '') + '</div>' +
        '<button class="btn btn-primary" data-add-go="' + esc(kind) + '">Add ' + esc(name) + '</button>';
      const go = pop.querySelector('[data-add-go]');
      if (go) go.onclick = () => addKind(go.getAttribute('data-add-go'));
    };
    const renderAdd = (q) => {
      q = (q || '').toLowerCase();
      const shown = entries.filter((e) => !q || e.name.toLowerCase().indexOf(q) >= 0);
      const list = pop.querySelector('#os-blklist');
      list.innerHTML = shown.length ? shown.map((e) =>
        '<div class="os-addrow" data-bk="' + esc(e.kind) + '" data-name="' + esc(e.name) + '">' +
          '<div class="os-add-ico">' + ICON('layers') + '</div>' +
          '<div style="min-width:0"><div class="os-add-name">' + esc(e.name) + '</div></div></div>'
      ).join('') : '<div class="os-info" style="padding:12px">No blocks match.</div>';
      pop.querySelector('#os-blkcount').textContent = shown.length + ' of ' + entries.length + ' blocks';
      list.querySelectorAll('.os-addrow').forEach((row) => {
        row.onmouseenter = () => showPrev(row);
        row.onclick = () => addKind(row.getAttribute('data-bk'));
      });
      const first = list.querySelector('.os-addrow');
      if (first) showPrev(first);
      else pop.querySelector('#os-blkprev').innerHTML = '';
      positionPop(pop, anchor);
    };
    renderAdd('');
    const si = pop.querySelector('#os-blksearch');
    si.oninput = () => renderAdd(si.value);
    setTimeout(() => si.focus(), 20);
    closeOnOutside(pop, anchor);
  }
  function addSectionKind(kind) {
    const def = SECTIONS[kind]; if (!def) { toast('“' + kind + '” isn’t available yet', 'err'); return; }
    const inst = matSection({ kind: kind });
    pageSections().push(inst); ED.selection = { kind: 'section', sectionId: inst.id }; ED.expand.template = true;
    markDirty(); refreshTree(); refreshRight(); refreshCanvas();
    const sc = document.getElementById('os-cscroll'); if (sc) sc.scrollTop = sc.scrollHeight;
    toast('Added ' + def.name);
  }

  // Add a Checkout component. Full modal (same UX as the Online Store "Add section" modal):
  // search + MECE category list + live preview + Add button. Components are grouped by
  // function/use-case via D.CHECKOUT_CATALOG. One-shot kinds already on the page are omitted
  // from the list (not shown as greyed “Added”). Reappear after the merchant deletes them.
  function ckComponentStatus(kind) {
    if (!SECTIONS[kind]) return 'soon';
    if (isSingletonKind(kind) && pageSections().some((s) => s.kind === kind)) return 'added';
    // Offer / Checkout page-structure sections: one of each; re-add after delete via Add section.
    if ((isOfferCore(kind) || isCheckoutStructure(kind)) && pageSections().some((s) => s.kind === kind)) return 'added';
    return 'ok';
  }
  // Sections that can still be added on this page. One-shot kinds already present do not count.
  function ckAddableCount() {
    let n = 0;
    const each = (e) => { if (e.kind && ckComponentStatus(e.kind) === 'ok') n++; };
    if (isOfferPage()) offerCatalogFlat().forEach(each);
    else ckCatalog().forEach((g) => (g.entries || []).forEach(each));
    return n;
  }
  function structureInsertIndex(arr, kind, order) {
    const my = order.indexOf(kind);
    for (let i = 0; i < arr.length; i++) {
      const r = order.indexOf(arr[i].kind);
      if (r > my) return i;
    }
    const fi = arr.findIndex((x) => x.kind === 'checkout-footer');
    return fi < 0 ? arr.length : fi;
  }
  function offerCoreInsertIndex(arr, kind) {
    return structureInsertIndex(arr, kind, OFFER_CORE_KINDS);
  }
  function checkoutStructureInsertIndex(arr, kind) {
    return structureInsertIndex(arr, kind, structureKinds());
  }
  function openAddCheckoutComponent(anchor) {
    closePops();
    // z-index 250 lifts the layer above the editor chrome (.os-builder is z-index 140); the
    // modal is centered over the canvas, so without this it renders behind the preview column.
    const layer = h('<div class="pop-layer" style="z-index:250"></div>'); const pop = h('<div class="os-addpop"></div>');
    pop.innerHTML =
      '<div class="os-addpop-search"><input class="os-input" id="os-ckaddsearch" placeholder="Search sections"></div>' +
      '<div class="os-addpop-body"><div class="os-addpop-list" id="os-ckaddlist"></div>' +
      '<div class="os-addpop-prev" id="os-ckaddprev"></div></div>' +
      '<div class="os-addpop-foot"><span id="os-ckaddcount"></span><span>Esc to close</span></div>';
    layer.appendChild(pop); document.body.appendChild(layer);
    pop.style.zIndex = '251'; // above the editor chrome (.os-builder z-index 140)
    const cat = ckCatalog();
    const tAdd = (str) => window.I18N?.t?.(str) || str;
    const showPrev = (rw) => {
      pop.querySelectorAll('.os-addrow').forEach((x) => x.classList.remove('hover')); rw.classList.add('hover');
      const kind = rw.getAttribute('data-add-kind'); const st = rw.getAttribute('data-status'); const name = rw.getAttribute('data-name');
      let cta;
      if (st === 'soon') cta = '<div class="os-soon-note">' + esc(tAdd('Coming in a later release.')) + '</div>';
      else if (st === 'added') cta = '<div class="os-soon-note">' + esc(tAdd('Already on this page. Remove it from the page tree to add again.')) + '</div>';
      else cta = '<button class="btn btn-primary" data-add-go="' + esc(kind) + '">' + esc(tAdd('Add')) + ' ' + esc(name) + '</button>';
      // Custom component: tip under preview desc / status (live "Added to … page" area).
      const mcpTip = kind === 'checkout-dynamic'
        ? '<div class="os-addprev-hint">' + esc(tAdd('Recommended: connect and use this component through MCP.')) + '</div>'
        : '';
      pop.querySelector('#os-ckaddprev').innerHTML = '<div class="os-addprev-art">' + ICON(SECTIONS[kind] ? SECTIONS[kind].icon : 'image') + '</div>' +
        '<div class="os-addprev-name">' + esc(name) + '</div>' +
        '<div class="os-addprev-desc">' + esc(rw.getAttribute('data-desc')) + '</div>' + cta + mcpTip;
      const go = pop.querySelector('[data-add-go]'); if (go) go.onclick = () => { addCheckoutComponent(go.getAttribute('data-add-go')); closePops(); };
    };
    const renderAddRow = (e) => {
      const st = ckComponentStatus(e.kind); const dis = st !== 'ok';
      let badge = '';
      if (st === 'soon') badge = ' <span class="os-soon">' + esc(tAdd('Soon')) + '</span>';
      else if (st === 'added') badge = ' <span class="os-onpage">' + esc(tAdd('On page')) + '</span>';
      return { st, dis, html:
        '<div class="os-addrow' + (dis ? ' soon' : '') + '" data-add-kind="' + esc(e.kind) + '" data-name="' + esc(e.name) + '" data-desc="' + esc(e.desc) + '" data-status="' + st + '">' +
        '<div class="os-add-ico">' + ICON(SECTIONS[e.kind] ? SECTIONS[e.kind].icon : 'layers') + '</div>' +
        '<div style="min-width:0"><div class="os-add-name">' + esc(e.name) + alignBadge(e.kind) + badge + '</div>' +
        '<div class="os-add-desc">' + esc(e.desc) + '</div></div></div>' };
    };
    const renderAdd = (q) => {
      q = (q || '').toLowerCase();
      let html = '';
      let listed = 0, availListed = 0;
      addSectionGroups(cat).forEach((g) => {
        const ents = g.entries.filter((e) => {
          if (q && (e.name + ' ' + e.desc).toLowerCase().indexOf(q) < 0) return false;
          return ckComponentStatus(e.kind) !== 'added';
        });
        if (!ents.length) return;
        html += '<div class="os-addgrp">' + esc(tAdd(g.label)) + '</div>';
        ents.forEach((e) => {
          const row = renderAddRow(e);
          listed++; if (row.st === 'ok') availListed++;
          html += row.html;
        });
      });
      const list = pop.querySelector('#os-ckaddlist'); list.innerHTML = html || '<div class="os-info" style="padding:12px">' + esc(tAdd('No sections match.')) + '</div>';
      pop.querySelector('#os-ckaddcount').textContent = availListed + ' ' + tAdd('available to add') + ' · ' + listed + ' ' + tAdd('sections');
      list.querySelectorAll('.os-addrow').forEach((rw) => {
        rw.onmouseenter = () => showPrev(rw);
        rw.onclick = () => { if (rw.classList.contains('soon')) return; addCheckoutComponent(rw.getAttribute('data-add-kind')); closePops(); };
      });
      const first = list.querySelector('.os-addrow'); if (first) showPrev(first);
      positionPop(pop, anchor);
    };
    renderAdd('');
    const si = pop.querySelector('#os-ckaddsearch'); si.oninput = () => renderAdd(si.value); setTimeout(() => si.focus(), 20);
    closeOnOutside(pop, anchor);
  }
  function addCheckoutComponent(kind, zoneId) {
    const def = SECTIONS[kind]; if (!def) { toast('“' + kind + '” isn’t available yet', 'err'); return; }
    if (isOfferPage() && isProductComponent(kind) && pageSections().some(s => isProductComponent(s.kind) && s.kind !== kind)) {
      openConfirm({ title:'Remove the current component first',
        body:kind === MULTI_OFFER ? 'Remove Product before adding Offer. Hiding Product does not remove it.' : 'Remove Offer before adding Product. Hiding Offer does not remove it.',
        acknowledge:true, okText:'Got it' });
      return;
    }
    if (isSingletonKind(kind) && pageSections().some((s) => s.kind === kind)) { toast('Only one ' + def.name + ' allowed', 'err'); return; }
    // Offer / Checkout / Thank-you page-structure sections are placed by kind (not zone).
    // Order Summary re-add seeds its full locked block set (Thank you omits coupon).
    if (isOfferCore(kind) || isCheckoutStructure(kind)) {
      if (pageSections().some((s) => s.kind === kind)) { toast('Only one ' + def.name + ' allowed', 'err'); return; }
      const seed = { kind: kind };
      if (kind === 'checkout-order-summary' && isThankyou()) {
        seed.blocks = ['cart-lines', 'subtotal', 'discount', 'shipping', 'total'].map((bk) => ({ kind: bk }));
      }
      const inst = matSection(seed);
      const arr = pageSections();
      const at = isOfferCore(kind) ? offerCoreInsertIndex(arr, kind) : checkoutStructureInsertIndex(arr, kind);
      arr.splice(at, 0, inst);
      ED.selection = { kind: 'section', sectionId: inst.id };
      markDirty(); refreshTree(); refreshRight(); refreshCanvas();
      toast('Added ' + def.name);
      return;
    }
    // Default zone (page-aware): an explicit request wins, else the CURRENT page's catalog
    // entry `defaultZone` (Thank-you defines its own per PRD §9.5), else the section's shared
    // `def.defaultZone` (Checkout's source of truth), else the first zone that allows it. The
    // merchant can always drag it elsewhere. Keeping the page-catalog default first means
    // Thank-you can override without disturbing Checkout, which has no catalog defaultZone.
    const allowed = allowedZonesForKind(kind);
    let catDefault = null;
    ckCatalog().forEach((g) => (g.entries || []).forEach((e) => { if (e.kind === kind && e.defaultZone) catDefault = e.defaultZone; }));
    const zid = (zoneId && allowed.indexOf(zoneId) >= 0) ? zoneId
      : (catDefault && allowed.indexOf(catDefault) >= 0) ? catDefault
      : (def.defaultZone && allowed.indexOf(def.defaultZone) >= 0) ? def.defaultZone
      : allowed[0];
    const zone = ckZone(zid); if (!zone) { toast('That component can’t be placed', 'err'); return; }
    const seed = { kind, zone: zid };
    // Static content is shared across transaction pages, but its initial copy must match
    // the active buyer journey. Offer pages should never inherit Thank-you shipping copy.
    if (isOfferPage() && kind === 'checkout-static-content') {
      seed.settings = ED.checkoutPage === 'downsell'
        ? { heading: 'One last offer', content: 'Your order is confirmed. Add this final special offer before continuing to your order confirmation.' }
        : { heading: 'Your order is confirmed', content: 'Add this exclusive offer without re-entering your payment or delivery details.' };
    }
    if (isOfferPage() && kind === 'media-with-text') {
      seed.settings = {
        show_block_numbers: false,
        spacing: 'small',
        content_gap: 40,
        section_heading: '',
        section_subheading: '',
        full_width: false,
        background: 'transparent',
        custom_css: '',
      };
    }
    const inst = matSection(seed);
    if (isOfferPage() && kind === 'media-with-text' && inst.blocks && inst.blocks[0]) {
      inst.blocks = [{
        id: inst.blocks[0].id,
        kind: 'image',
        hidden: false,
        settings: {
          image: '',
          video: '',
          image_ratio: 'medium',
          image_width: 40,
          image_position: 'left',
          content_position: 'top-left',
          subheading: '',
          heading: '',
          heading_size: OS.themeHeadingSize(18),
          content: '<p>Add {title} to your order for {amount}.</p>',
          button_text: '',
          button_url: '',
          button_style: 'text',
          button_size: 'medium',
          background: 'transparent',
          text: '',
          button_background: '',
          button_text_color: '',
          media_border_radius: 0,
          open_new_tab: false,
        },
      }];
    }
    const arr = pageSections();
    arr.splice(ckInsertIndex(arr, zone, kind), 0, inst);
    ED.selection = { kind: 'section', sectionId: inst.id };
    markDirty(); refreshTree(); refreshRight(); refreshCanvas();
    toast('Added ' + def.name + ' — drag it to place');
  }
  // Resolve where a component lands when added/moved into a zone, keeping same-zone
  // siblings stacked in order. 'announce' goes to the very top, Footer to the very end.
  function ckInsertIndex(arr, zone, kind) {
    if (zone.id === 'announce') return 0;
    if (kind === 'checkout-footer') return arr.length;
    // Thank-you bottom band: 'policytop' items sit just above Policy links, other
    // bottom-band items just below it (footer already handled above).
    if (zone.col === 'bottom') {
      const pol = arr.findIndex((x) => x.kind === 'checkout-policy-links');
      if (zone.id === 'policytop') return pol < 0 ? arr.length : pol; // before Policy links, after existing siblings
      let at = pol < 0 ? arr.length - 1 : pol;
      let insAt = at + 1;
      while (insAt < arr.length && isCheckoutAddable(arr[insAt].kind) && arr[insAt].zone === zone.id && arr[insAt].kind !== 'checkout-footer') insAt++;
      return insAt;
    }
    let at = arr.findIndex((x) => x.kind === zone.after);
    if (at < 0) { const cta = arr.findIndex((x) => x.kind === 'checkout-cta'); at = cta < 0 ? arr.length - 1 : cta - 1; }
    let insAt = at + 1;
    while (insAt < arr.length && isCheckoutAddable(arr[insAt].kind) && arr[insAt].zone === zone.id && arr[insAt].kind !== 'checkout-footer') insAt++;
    return insAt;
  }
  // Move an addable component into a (possibly different) allowed zone via drag.
  function moveCommerceToZone(dragId, zoneId, targetCommerceId, after, refSectionId) {
    const arr = pageSections();
    const di = arr.findIndex((x) => x.id === dragId); if (di < 0) return;
    const zone = ckZone(zoneId); if (!zone) return;
    const sec = arr.splice(di, 1)[0];
    sec.zone = zoneId;
    let insAt;
    if (targetCommerceId && targetCommerceId !== dragId) {
      const ti = arr.findIndex((x) => x.id === targetCommerceId);
      insAt = ti < 0 ? ckInsertIndex(arr, zone, sec.kind) : (after ? ti + 1 : ti);
    } else if (refSectionId) {
      const ti = arr.findIndex((x) => x.id === refSectionId);
      if (ti < 0) insAt = ckInsertIndex(arr, zone, sec.kind);
      else {
        const anchor = arr[ti];
        insAt = after ? ti + 1 : ti;
        if (isOfferPage() && anchor && isOfferCore(anchor.kind)) {
          if (anchor.kind === 'checkout-offer-product') sec.zone = after ? 'offer' : 'progress';
          else if (anchor.kind === 'checkout-offer-progress' && after) sec.zone = 'progress';
        }
      }
    } else {
      insAt = ckInsertIndex(arr, zone, sec.kind);
    }
    arr.splice(insAt, 0, sec);
    resolveSectionZone(sec);
    markDirty(); refreshTree(); refreshCanvas();
  }

  // -------------------------------------------------------------- drag reorder
  let dragInfo = null;
  function wireDrag(tree) {
    tree.querySelectorAll('[data-sel-sec],[data-sel-blk]').forEach((row) => {
      row.addEventListener('dragstart', (e) => {
        if (row.hasAttribute('data-sel-sec')) {
          if (row.getAttribute('draggable') !== 'true') { e.preventDefault(); return; }
          dragInfo = { type: 'sec', id: row.getAttribute('data-sel-sec') };
        } else {
          if (row.getAttribute('draggable') !== 'true') { e.preventDefault(); return; }
          const p = row.getAttribute('data-sel-blk').split(':');
          dragInfo = { type: 'blk', secId: p[0], id: p[1] };
        }
        e.dataTransfer.effectAllowed = 'move';
        try { e.dataTransfer.setData('text/plain', dragInfo.id || ''); } catch (_) {}
        row.classList.add('dragging');
      });
      row.addEventListener('dragend', () => { row.classList.remove('dragging'); clearDrop(); dragInfo = null; });
      row.addEventListener('dragover', (e) => {
        if (!dragInfo) return;
        const isSec = row.hasAttribute('data-sel-sec');
        if (dragInfo.type === 'blk') {
          if (!row.hasAttribute('data-sel-blk') || row.getAttribute('data-sel-blk').split(':')[0] !== dragInfo.secId) return;
        } else if (isCheckout()) {
          // Checkout: a commerce row may drop onto a zone anchor (Contact / Shipping method /
          // Payment / Order Summary), another commerce row, or an Order-Summary block (e.g.
          // Total) — but only where its kind is allowed. The drop then re-homes it.
          const d = pageSections().find((x) => x.id === dragInfo.id);
          if (!d || !isCheckoutAddable(d.kind)) return;
          const dz = ckDropZoneForRow(row);
          if (!dz || allowedZonesForKind(d.kind).indexOf(dz.zoneId) < 0) return;
        } else if (!isSec) return;
        e.preventDefault(); const r = row.getBoundingClientRect(); const after = e.clientY > r.top + r.height / 2;
        clearDrop(); row.classList.add(after ? 'drop-after' : 'drop-before');
      });
      row.addEventListener('drop', (e) => {
        if (!dragInfo) return; e.preventDefault();
        const after = row.classList.contains('drop-after');
        if (dragInfo.type === 'sec' && isCheckout()) {
          const d = pageSections().find((x) => x.id === dragInfo.id);
          if (d && isCheckoutAddable(d.kind)) {
            if (isOfferPage() && row.hasAttribute('data-sel-sec')) {
              const target = pageSections().find((x) => x.id === row.getAttribute('data-sel-sec'));
              if (target && isCheckoutAddable(target.kind)) {
                resolveSectionZone(d);
                resolveSectionZone(target);
                reorderSection(dragInfo.id, target.id, after);
                clearDrop();
                return;
              }
            }
            const dz = ckDropZoneForRow(row);
            if (dz && allowedZonesForKind(d.kind).indexOf(dz.zoneId) >= 0) {
              moveCommerceToZone(dragInfo.id, dz.zoneId, dz.refCommerceId, after, dz.refSectionId);
            }
          }
          clearDrop(); return;
        }
        if (dragInfo.type === 'sec' && row.hasAttribute('data-sel-sec')) reorderSection(dragInfo.id, row.getAttribute('data-sel-sec'), after);
        else if (dragInfo.type === 'blk' && row.hasAttribute('data-sel-blk')) { const tp = row.getAttribute('data-sel-blk').split(':'); if (tp[0] === dragInfo.secId) reorderBlock(dragInfo.secId, dragInfo.id, tp[1], after); }
        clearDrop();
      });
    });
  }
  function clearDrop() { document.querySelectorAll('.drop-before,.drop-after').forEach((x) => x.classList.remove('drop-before', 'drop-after')); }
  function reorderArr(arr, fromId, toId, after) {
    const from = arr.findIndex((x) => x.id === fromId); const to = arr.findIndex((x) => x.id === toId); if (from < 0 || to < 0 || fromId === toId) return;
    const [m] = arr.splice(from, 1); let ins = arr.findIndex((x) => x.id === toId); ins = ins + (after ? 1 : 0); arr.splice(ins, 0, m);
  }
  function reorderSection(fromId, toId, after) { reorderArr(pageSections(), fromId, toId, after); markDirty(); refreshTree(); refreshCanvas(); }
  function reorderBlock(secId, fromId, toId, after) { const s = pageSections().find((x) => x.id === secId) || globalBySel(secId); if (!s) return; reorderArr(s.blocks, fromId, toId, after); markDirty(); refreshTree(); refreshCanvas(); if(s.kind==='checkout-offer-product' && ED.selection.sectionId===s.id) refreshRight(); }

  // -------------------------------------------------------------- add-section popover
  function openAddSection(anchor) {
    closePops();
    const layer = h('<div class="pop-layer"></div>'); const pop = h('<div class="os-addpop"></div>');
    pop.innerHTML =
      '<div class="os-addpop-search"><input class="os-input" id="os-addsearch" placeholder="Search sections"></div>' +
      '<div class="os-addpop-body"><div class="os-addpop-list" id="os-addlist"></div>' +
      '<div class="os-addpop-prev" id="os-addprev"></div></div>' +
      '<div class="os-addpop-foot"><span id="os-addcount"></span><span>Esc to close</span></div>';
    layer.appendChild(pop); document.body.appendChild(layer);
    const renderAdd = (q) => {
      q = (q || '').toLowerCase();
      let total = 0, avail = 0, html = '';
      D.CATALOG.forEach((g) => {
        const ents = g.entries.filter((e) => !q || (e.name + ' ' + e.desc).toLowerCase().indexOf(q) >= 0);
        if (!ents.length) return;
        html += '<div class="os-addgrp">' + esc(g.label) + '</div>';
        ents.forEach((e) => {
          total++; const ok = !!SECTIONS[e.kind]; if (ok) avail++;
          html += '<div class="os-addrow' + (ok ? '' : ' soon') + '" data-add-kind="' + esc(e.kind) + '" data-name="' + esc(e.name) + '" data-desc="' + esc(e.desc) + '">' +
            '<div class="os-add-ico">' + ICON(ok ? SECTIONS[e.kind].icon : 'layers') + '</div>' +
            '<div style="min-width:0"><div class="os-add-name">' + esc(e.name) + (ok ? '' : ' <span class="os-soon">Soon</span>') + '</div>' +
            '<div class="os-add-desc">' + esc(e.desc) + '</div></div></div>';
        });
      });
      const list = pop.querySelector('#os-addlist'); list.innerHTML = html || '<div class="os-info" style="padding:12px">No sections match.</div>';
      pop.querySelector('#os-addcount').textContent = countAvailable() + ' of ' + catalogTotal() + ' section types available';
      list.querySelectorAll('.os-addrow').forEach((rw) => {
        rw.onmouseenter = () => showAddPreview(rw);
        rw.onclick = () => { if (rw.classList.contains('soon')) return; addSectionKind(rw.getAttribute('data-add-kind')); closePops(); };
      });
      const first = list.querySelector('.os-addrow'); if (first) showAddPreview(first);
      positionPop(pop, anchor);
    };
    const showAddPreview = (rw) => {
      pop.querySelectorAll('.os-addrow').forEach((x) => x.classList.remove('hover')); rw.classList.add('hover');
      const ok = !rw.classList.contains('soon'); const kind = rw.getAttribute('data-add-kind');
      pop.querySelector('#os-addprev').innerHTML = '<div class="os-addprev-art">' + ICON(ok && SECTIONS[kind] ? SECTIONS[kind].icon : 'image') + '</div>' +
        '<div class="os-addprev-name">' + esc(rw.getAttribute('data-name')) + '</div>' +
        '<div class="os-addprev-desc">' + esc(rw.getAttribute('data-desc')) + '</div>' +
        (ok ? '<button class="btn btn-primary" data-add-go="' + esc(kind) + '">Add ' + esc(rw.getAttribute('data-name')) + '</button>' : '<div class="os-soon-note">Coming in a later release.</div>');
      const go = pop.querySelector('[data-add-go]'); if (go) go.onclick = () => { addSectionKind(go.getAttribute('data-add-go')); closePops(); };
    };
    renderAdd('');
    const si = pop.querySelector('#os-addsearch'); si.oninput = () => renderAdd(si.value); setTimeout(() => si.focus(), 20);
    closeOnOutside(pop, anchor);
  }
  function catalogTotal() { let n = 0; D.CATALOG.forEach((g) => n += g.entries.length); return n; }

  // -------------------------------------------------------------- inline resource picker (popover under the control)
  function openPickerPop(anchor, kind, current, onPick, single, pickFrom, maxItems) {
    closePops();
    const S = D.SAMPLE; const multi = (kind === 'product' || kind === 'collections') && !single;
    const items = kind === 'product' ? (pickFrom === 'services' ? (S.services || []) : S.products) : (kind === 'collection' || kind === 'collections') ? S.collections : kind === 'menu' ? S.menus : kind === 'blog' ? S.blogs : S.pages;
    const nameOf = (it) => it.title || it.name;
    const sel = new Set(multi ? (Array.isArray(current) ? current : []) : (current ? [current] : []));
    const layer = h('<div class="pop-layer" style="z-index:250"></div>');
    const pop = h('<div class="os-pkpop"></div>');
    pop.innerHTML =
      '<div class="os-pkpop-search"><span class="os-pkpop-ico">' + I.search + '</span><input type="text" id="pkp-q" placeholder="Search" autocomplete="off"></div>' +
      '<div class="os-pkpop-list" id="pkp-list"></div>' +
      (multi ? '<div class="os-pkpop-foot"><button type="button" class="btn btn-primary" data-ok>Done</button></div>' : '');
    layer.appendChild(pop); document.body.appendChild(layer);
    const list = pop.querySelector('#pkp-list');
    let query = '';
    const draw = () => {
      const q = query.trim().toLowerCase();
      const shown = q ? items.filter((it) => String(nameOf(it) || '').toLowerCase().indexOf(q) >= 0) : items;
      list.innerHTML = shown.length ? shown.map((it) => '<label class="os-pk-row' + (sel.has(it.id) ? ' on' : '') + '"><input type="' + (multi ? 'checkbox' : 'radio') + '" name="pkp" ' + (sel.has(it.id) ? 'checked' : '') + ' data-id="' + esc(it.id) + '">' +
        (it.image ? '<span class="os-pk-thumb" style="background-image:url(' + esc(it.image) + ')"></span>' : '<span class="os-pk-thumb gen">' + ICON('layers') + '</span>') +
        '<span class="os-pk-name">' + esc(nameOf(it)) + (it.price ? ' · ' + money(it.price) : it.count != null ? ' · ' + it.count + ' items' : '') + '</span></label>').join('') : '<div class="os-pk-empty">No matches for “' + esc(query) + '”</div>';
      list.querySelectorAll('input').forEach((inp) => inp.onchange = () => {
        const id = inp.getAttribute('data-id');
        if (multi) {
          if (inp.checked && maxItems && sel.size >= maxItems) {
            inp.checked = false; toast('You can select up to ' + maxItems + ' products.', 'err'); return;
          }
          inp.checked ? sel.add(id) : sel.delete(id); const r = inp.closest('.os-pk-row'); if (r) r.classList.toggle('on', inp.checked);
        }
        else { closePops(); onPick(id); }
      });
    };
    draw();
    const qEl = pop.querySelector('#pkp-q'); qEl.oninput = () => { query = qEl.value; draw(); };
    if (multi) pop.querySelector('[data-ok]').onclick = () => { closePops(); onPick(Array.from(sel)); };
    const r = anchor.getBoundingClientRect();
    const w = Math.max(Math.round(r.width), 240);
    pop.style.width = w + 'px';
    pop.style.left = Math.max(8, Math.min(Math.round(r.left), window.innerWidth - w - 12)) + 'px';
    const ph = pop.offsetHeight || 320;
    if (r.bottom + 6 + ph > window.innerHeight && r.top - 6 - ph > 8) pop.style.top = Math.round(r.top - 6 - ph) + 'px';
    else pop.style.top = Math.round(r.bottom + 6) + 'px';
    setTimeout(() => qEl.focus(), 0);
    closeOnOutside(pop, anchor);
  }
  function openVariantPickerPop(anchor, current, onPick, maxItems) {
    closePops();
    const products = (D.SAMPLE.products || []).map((product) => ({
      product,
      variants: (Array.isArray(product.variants) && product.variants.length
        ? product.variants : [{ id: 'default', title: 'Default variant', price: product.price, available: product.available }])
        .map((variant) => ({
          ref: product.id + VARIANT_REF_SEP + variant.id,
          productId: product.id,
          title: variant.title,
          price: variant.price,
          unavailable: product.status === 'draft' || product.available === false || variant.available === false,
        })),
    }));
    const sel = new Set((Array.isArray(current) ? current : []).map((ref) => {
      const info = variantRefInfo(ref); return info && info.ref;
    }).filter(Boolean));
    const expanded = new Set(Array.from(sel).map((ref) => {
      const info = variantRefInfo(ref); return info && info.product.id;
    }).filter(Boolean));
    const layer = h('<div class="pop-layer" style="z-index:250"></div>');
    const pop = h('<div class="os-pkpop os-vpkpop"></div>');
    pop.innerHTML =
      '<div class="os-pkpop-search"><span class="os-pkpop-ico">' + I.search + '</span><input type="text" id="vpk-q" placeholder="Search products or variants" autocomplete="off"></div>' +
      '<div class="os-pkpop-list" id="vpk-list"></div>' +
      '<div class="os-pkpop-foot"><button type="button" class="btn btn-primary" data-ok>Done</button></div>';
    layer.appendChild(pop); document.body.appendChild(layer);
    const list = pop.querySelector('#vpk-list');
    let query = '';
    const selectedProductIds = () => new Set(Array.from(sel).map((ref) => {
      const info = variantRefInfo(ref); return info && info.product.id;
    }).filter(Boolean));
    const draw = () => {
      const q = query.trim().toLowerCase();
      const shown = q ? products.filter(({ product, variants }) =>
        (product.title + ' ' + variants.map((variant) => variant.title).join(' ')).toLowerCase().indexOf(q) >= 0) : products;
      list.innerHTML = shown.length ? shown.map(({ product, variants }) => {
        const availableRefs = variants.filter((variant) => !variant.unavailable).map((variant) => variant.ref);
        const selectedCount = variants.filter((variant) => sel.has(variant.ref)).length;
        const selectedAvailableCount = availableRefs.filter((ref) => sel.has(ref)).length;
        const selected = selectedCount > 0;
        const open = selected && expanded.has(product.id);
        const disabled = !availableRefs.length;
        const status = product.status === 'draft' ? '<span class="os-vpk-status">Draft</span>' : '';
        const variantRows = open ? '<div class="os-vpk-variants">' + variants.map((variant) =>
          '<label class="os-vpk-variant' + (sel.has(variant.ref) ? ' on' : '') + (variant.unavailable ? ' disabled' : '') + '">' +
            '<input type="checkbox" data-variant-ref="' + esc(variant.ref) + '" data-product-id="' + esc(product.id) + '"' +
              (sel.has(variant.ref) ? ' checked' : '') + (variant.unavailable ? ' disabled' : '') + '>' +
            '<span class="os-vpk-vthumb" style="background-image:url(' + esc(product.image || '') + ')"></span>' +
            '<span class="os-vpk-vname">' + esc(variant.title) + '</span><span class="os-vpk-vprice">' + money(variant.price || 0) + '</span>' +
          '</label>').join('') + '</div>' : '';
        return '<div class="os-vpk-product' + (selected ? ' on' : '') + (disabled ? ' disabled' : '') + '">' +
          '<div class="os-vpk-product-row"><label class="os-vpk-product-main">' +
            '<input type="checkbox" data-product-toggle="' + esc(product.id) + '"' + (availableRefs.length && selectedAvailableCount === availableRefs.length ? ' checked' : '') + (disabled ? ' disabled' : '') + '>' +
            '<span class="os-pk-thumb" style="background-image:url(' + esc(product.image || '') + ')"></span>' +
            '<span class="os-vpk-product-copy"><strong>' + esc(product.title) + '</strong><small>' + variants.length + ' variant' + (variants.length === 1 ? '' : 's') + '</small></span>' +
          '</label>' + status + '<strong class="os-vpk-product-price">' + money(product.price || 0) + '</strong>' +
          (selected ? '<button type="button" class="os-vpk-expand' + (open ? ' open' : '') + '" data-product-expand="' + esc(product.id) + '" aria-label="' + (open ? 'Collapse' : 'Expand') + ' variants">' + I.chevR + '</button>' : '') +
          '</div>' + variantRows + '</div>';
      }).join('') : '<div class="os-pk-empty">No matches for “' + esc(query) + '”</div>';
      list.querySelectorAll('[data-product-toggle]').forEach((input) => {
        const productId = input.getAttribute('data-product-toggle');
        const group = products.find((item) => item.product.id === productId);
        const refs = group ? group.variants.filter((variant) => !variant.unavailable).map((variant) => variant.ref) : [];
        const count = refs.filter((ref) => sel.has(ref)).length;
        input.indeterminate = count > 0 && count < refs.length;
        input.onchange = () => {
          if (input.checked) {
            const toAdd = refs.filter((ref) => !sel.has(ref));
            if (maxItems && sel.size + toAdd.length > maxItems) {
              if (sel.size >= maxItems) {
                input.checked = false;
                toast('You can select up to ' + maxItems + ' product variants.', 'err');
                return;
              }
              toAdd.slice(0, maxItems - sel.size).forEach((ref) => sel.add(ref));
            } else {
              refs.forEach((ref) => sel.add(ref));
            }
            expanded.add(productId);
          } else {
            refs.forEach((ref) => sel.delete(ref)); expanded.delete(productId);
          }
          draw();
        };
      });
      list.querySelectorAll('[data-variant-ref]').forEach((input) => {
        input.onchange = () => {
          const ref = input.getAttribute('data-variant-ref');
          const productId = input.getAttribute('data-product-id');
          if (input.checked && maxItems && !sel.has(ref) && sel.size >= maxItems) {
            input.checked = false;
            toast('You can select up to ' + maxItems + ' product variants.', 'err');
            return;
          }
          input.checked ? sel.add(ref) : sel.delete(ref);
          if (selectedProductIds().has(productId)) expanded.add(productId); else expanded.delete(productId);
          draw();
        };
      });
      list.querySelectorAll('[data-product-expand]').forEach((button) => {
        button.onclick = () => {
          const productId = button.getAttribute('data-product-expand');
          expanded.has(productId) ? expanded.delete(productId) : expanded.add(productId);
          draw();
        };
      });
    };
    draw();
    const qEl = pop.querySelector('#vpk-q');
    qEl.oninput = () => { query = qEl.value; draw(); };
    pop.querySelector('[data-ok]').onclick = () => {
      closePops();
      const picked = Array.from(sel);
      onPick(maxItems ? picked.slice(0, maxItems) : picked);
    };
    const rect = anchor.getBoundingClientRect();
    const width = Math.min(Math.max(Math.round(rect.width), 520), window.innerWidth - 24);
    pop.style.width = width + 'px';
    pop.style.left = Math.max(8, Math.min(Math.round(rect.left), window.innerWidth - width - 12)) + 'px';
    const height = pop.offsetHeight || 380;
    pop.style.top = (rect.bottom + 6 + height > window.innerHeight && rect.top - 6 - height > 8)
      ? Math.round(rect.top - 6 - height) + 'px' : Math.round(rect.bottom + 6) + 'px';
    setTimeout(() => qEl.focus(), 0);
    closeOnOutside(pop, anchor);
  }

  // -------------------------------------------------------------- template resource preview
  // Product / Collection templates can preview any resource, and merchants can narrow the
  // picker to resources currently assigned to the active template (Shopify parity).
  function openResourcePicker(anchor) {
    if (!isResourcePage()) return;
    closePops();
    const pt = ED.currentPage; const noun = pt === 'product' ? 'product' : 'collection';
    const items = resourceList(pt); const assigned = new Set(assignedResourceIds(pt));
    const selected = previewResource(pt);
    const layer = h('<div class="pop-layer" style="z-index:250"></div>');
    const pop = h('<div class="os-pkpop os-rspop"></div>');
    pop.innerHTML =
      '<div class="os-rs-tabs"><button type="button" data-rs-tab="all">All</button><button type="button" data-rs-tab="assigned">Assigned</button></div>' +
      '<div class="os-pkpop-search os-rs-search"><span class="os-pkpop-ico">' + I.search + '</span><input type="text" id="rs-q" placeholder="Search" autocomplete="off"></div>' +
      '<div class="os-rs-list" id="rs-list"></div>' +
      '<button type="button" class="os-rs-create" data-rs-create>' + I.plus + '<span>Create ' + noun + '</span></button>';
    layer.appendChild(pop); document.body.appendChild(layer);

    let tab = 'all', query = '', limit = 5;
    const list = pop.querySelector('#rs-list');
    const draw = () => {
      pop.querySelectorAll('[data-rs-tab]').forEach((b) => b.classList.toggle('on', b.getAttribute('data-rs-tab') === tab));
      const q = query.trim().toLowerCase();
      const pool = tab === 'assigned' ? items.filter((r) => assigned.has(r.id)) : items;
      const matched = q ? pool.filter((r) => String(r.title || '').toLowerCase().indexOf(q) >= 0) : pool;
      const shown = matched.slice(0, limit);
      let html = shown.map((r) => {
        const on = selected && selected.id === r.id;
        const thumb = r.image
          ? '<span class="os-rs-thumb" style="background-image:url(' + esc(r.image) + ')"></span>'
          : '<span class="os-rs-thumb empty">' + I.image + '</span>';
        const status = pt === 'product' && r.status === 'draft'
          ? '<span class="os-resource-status">Draft</span>' : '';
        return '<button type="button" class="os-rs-row' + (on ? ' on' : '') + '" data-rs-id="' + esc(r.id) + '">' +
          thumb + '<span class="os-rs-copy"><span class="os-rs-name">' + esc(r.title) + '</span>' + status + '</span>' +
        '</button>';
      }).join('');
      if (!html) {
        html = '<div class="os-rs-empty">' + (query ? 'No results found' : ('No ' + noun + 's are assigned to this template')) + '</div>';
      } else if (matched.length > shown.length) {
        html += '<button type="button" class="os-rs-more" data-rs-more>' + I.chev + '<span>View more</span></button>';
      }
      list.innerHTML = html;
    };
    draw();

    const qEl = pop.querySelector('#rs-q');
    qEl.oninput = () => { query = qEl.value; limit = 5; draw(); };
    pop.addEventListener('click', (e) => {
      const tb = e.target.closest('[data-rs-tab]');
      if (tb) { tab = tb.getAttribute('data-rs-tab'); limit = 5; draw(); return; }
      const more = e.target.closest('[data-rs-more]');
      if (more) { limit += 10; draw(); return; }
      const row = e.target.closest('[data-rs-id]');
      if (row) {
        ED.previewSel[pt] = row.getAttribute('data-rs-id');
        closePops(); refreshTree(); refreshCanvas(); return;
      }
      if (e.target.closest('[data-rs-create]')) {
        // Reuse the existing admin create pages. Open from the direct click handler so the
        // browser treats it as a user-initiated new tab (avoids popup blocking).
        const route = pt === 'product' ? '#/products/0' : '#/collections/0';
        window.open(location.href.split('#')[0] + route, '_blank', 'noopener');
        closePops();
      }
    });

    const r = anchor.getBoundingClientRect(); const w = 304;
    const left = r.right + 8 + w <= window.innerWidth - 8 ? r.right + 8 : Math.max(8, r.left - w - 8);
    pop.style.width = w + 'px';
    pop.style.left = Math.round(left) + 'px';
    pop.style.top = Math.max(64, Math.min(Math.round(r.top), window.innerHeight - 540)) + 'px';
    setTimeout(() => qEl.focus(), 0);
    closeOnOutside(pop, anchor);
  }

  // -------------------------------------------------------------- page / template selector
  // Shopify-style popover: page types at root (multi types drill into a template submenu with
  // Create template). Online-store surface still offers a jump into Checkout theme; the
  // reverse "Online store theme" entry is omitted — BestCheckout's four page types stay
  // inside the checkout editor.
  function openPageSelector(anchor, forceRoot, forceLevel) {
    closePops();
    const layer = h('<div class="pop-layer"></div>');
    const pop = h('<div class="os-pkpop os-pgpop"></div>');
    layer.appendChild(pop); document.body.appendChild(layer);
    // env: which environment's menus the popover shows — always the current editor surface
    // ('os' online store / 'ck' checkout theme). Jump links actually enter the other editor
    // and reopen this popover on its first-level menu (forceRoot). level: 'root' | <page type>.
    const env = isCheckout() ? 'ck' : 'os';
    let level = forceLevel || (forceRoot ? 'root' : (isCheckout() ? ED.checkoutPage : ((D.PAGE_OPTIONS.find((p) => p.value === ED.currentPage && p.multi)) ? ED.currentPage : 'root')));
    let query = '';

    const rootTypes = () => (env === 'ck') ? (D.CHECKOUT_PAGES || []) : D.PAGE_OPTIONS;
    const groupOf = (pt) => (env === 'ck') ? ckGroupOf(pt) : ED.theme.templates[pt];
    const upsellMenu = pt => env === 'ck' && pt === 'upsell';
    const menuTemplates = pt => (groupOf(pt)?.list || []).filter(t => !upsellMenu(pt) ||
      (t.id !== 'one-click-upsell' && t.id !== 'subscription-upsell' && t.name !== 'Default Offer draft'));
    const rootLabel = (pt) => { const p = rootTypes().find((x) => x.value === pt); return p ? p.label : pt; };
    const isMultiType = (pt) => { const p = rootTypes().find((x) => x.value === pt); return !!(p && p.multi); };
    const curActiveId = (pt) => {
      const g = groupOf(pt); if (!g) return null;
      const onType = (env === 'ck') ? (isCheckout() && ED.checkoutPage === pt) : (!isCheckout() && ED.currentPage === pt);
      if (onType) return (env === 'ck') ? curCkTplId() : curTplId();
      return ((env === 'ck') ? ED.ckTplSel[pt] : ED.tplSel[pt]) || (defaultOf(g) || {}).id;
    };

    // A page-type row (drills into its template list when multi). Live has no Upsell/Downsell on/off switch.
    function rowType(p) {
      const on = (env === 'ck') ? (isCheckout() && p.value === ED.checkoutPage) : (!isCheckout() && p.value === ED.currentPage);
      return '<div class="os-pg-row' + (on ? ' on' : '') + '" data-type="' + esc(p.value) + '">' +
        '<span class="os-pg-ico">' + pageIco(p.value) + '</span>' +
        '<span class="os-pg-name">' + esc(p.label) + '</span>' +
        (p.multi ? '<span class="os-pg-arrow">' + I.chevR + '</span>' : '') + '</div>';
    }
    // A template row. `nested` indents it under a page-type header in search results.
    function rowTpl(pt, t, nested) {
      const onType = (env === 'ck') ? (isCheckout() && ED.checkoutPage === pt) : (!isCheckout() && ED.currentPage === pt);
      const on = onType && t.id === curActiveId(pt);
      const cntTxt = usageText(pt, tplCount(pt, t));
      return '<div class="os-pg-row tpl' + (nested ? ' nested' : '') + (on ? ' on' : '') + '" data-tpl-pt="' + esc(pt) + '" data-tpl="' + esc(t.id) + '">' +
        '<span class="os-pg-ico">' + pageIco(env === 'ck' ? pt : '') + '</span>' +
        '<span class="os-pg-tplinfo"><span class="os-pg-name">' + esc(t.name) + '</span>' + (cntTxt ? '<span class="os-pg-sub">' + esc(cntTxt) + '</span>' : '') + '</span></div>';
    }
    function jumpRow(target, ico, label) {
      return '<div class="os-pg-row" data-jump="' + target + '"><span class="os-pg-ico">' + ico + '</span><span class="os-pg-name">' + esc(label) + '</span><span class="os-pg-arrow">' + I.chevR + '</span></div>';
    }
    // Search across the current environment: page types + their template names (PRD §5.3).
    function searchHtml(q) {
      let groups = '';
      rootTypes().forEach((p) => {
        const pt = p.value;
        const typeMatch = p.label.toLowerCase().indexOf(q) >= 0;
        const tplMatches = p.multi ? menuTemplates(pt).filter((t) => t.name.toLowerCase().indexOf(q) >= 0) : [];
        if (!typeMatch && tplMatches.length === 0) return;
        groups += rowType(p);
        tplMatches.forEach((t) => { groups += rowTpl(pt, t, true); });
      });
      if (!groups) return '<div class="os-pg-empty"><div class="os-pg-empty-t">No results found</div><div class="os-pg-empty-s">Try searching for a different keyword</div></div>';
      return '<div class="os-pkpop-list">' + groups + '</div>';
    }
    function headerHtml() {
      if (level === 'root') {
        const ph = (env === 'ck') ? 'Search checkout theme' : 'Search online store';
        return '<div class="os-pkpop-search"><span class="os-pkpop-ico">' + I.search + '</span><input type="text" id="pg-q" placeholder="' + ph + '" autocomplete="off"></div>';
      }
      return '<div class="os-pg-back" data-back="1">' + I.back + ' ' + esc(rootLabel(level)) + '</div>';
    }
    function bodyHtml() {
      const q = query.trim().toLowerCase();
      if (level === 'root') {
        if (q) return searchHtml(q);
        let html = '<div class="os-pkpop-list">';
        rootTypes().forEach((p) => { html += rowType(p); });
        // Checkout surface: four page types only (no jump back to Online store theme).
        if (env !== 'ck') {
          html += '<div class="os-pg-sep"></div>';
          html += jumpRow('ck', pageIco('checkout'), 'Checkout theme');
        }
        html += '</div>';
        return html;
      }
      // Template list for `level`. Shopify-style: no per-row edit menu — just switch/create.
      let html = '<div class="os-pkpop-list">';
      menuTemplates(level).forEach((t) => { html += rowTpl(level, t, false); });
      if (!upsellMenu(level)) html += '<div class="os-pg-create" data-create="' + esc(level) + '">' + I.plus + ' Create template</div>';
      html += '</div>';
      return html;
    }
    function position() {
      const r = anchor.getBoundingClientRect();
      const w = Math.max(Math.round(r.width), 268);
      const pad = 12;
      const gap = 6;
      const spaceBelow = Math.max(0, window.innerHeight - r.bottom - pad);
      const spaceAbove = Math.max(0, r.top - pad);
      // Prefer below; flip above when the lower gap cannot fit ~6 rows.
      const openUp = spaceBelow < 260 && spaceAbove > spaceBelow;
      const maxH = Math.max(220, Math.min(560, openUp ? spaceAbove : spaceBelow));
      pop.style.width = w + 'px';
      pop.style.maxHeight = maxH + 'px';
      pop.style.left = Math.max(8, Math.min(Math.round(r.left), window.innerWidth - w - pad)) + 'px';
      if (openUp) {
        pop.style.top = 'auto';
        pop.style.bottom = Math.round(window.innerHeight - r.top + gap) + 'px';
      } else {
        pop.style.bottom = 'auto';
        pop.style.top = Math.round(r.bottom + gap) + 'px';
      }
    }
    function drawBody() { const b = pop.querySelector('#os-pg-body'); if (b) b.innerHTML = bodyHtml(); position(); }
    function draw() {
      pop.innerHTML = headerHtml() + '<div id="os-pg-body">' + bodyHtml() + '</div>';
      position();
      const qi = pop.querySelector('#pg-q');
      if (qi) { qi.value = query; setTimeout(() => { qi.focus(); const v = qi.value; try { qi.setSelectionRange(v.length, v.length); } catch (e) {} }, 0); }
    }
    // Single delegated handler keeps clicks reliable across redraws (fixes the back link
    // occasionally not responding when handlers were re-bound per element).
    pop.addEventListener('input', (e) => { if (e.target && e.target.id === 'pg-q') { query = e.target.value; drawBody(); } });
    pop.addEventListener('click', (e) => {
      if (e.target.closest('[data-back]')) { level = 'root'; query = ''; draw(); return; }
      const jump = e.target.closest('[data-jump]');
      // Jump = enter the OTHER editor environment, then reopen this popover on its
      // first-level menu (§5.1/§5.2) — no drilling into a specific template list.
      if (jump) { closePops(); enterEnv(jump.getAttribute('data-jump')); return; }
      const tplRow = e.target.closest('[data-tpl]');
      if (tplRow) { const pt = tplRow.getAttribute('data-tpl-pt'); const id = tplRow.getAttribute('data-tpl'); closePops(); if (env === 'ck') switchCheckoutTemplate(pt, id); else switchPage(pt, id); return; }
      const typeRow = e.target.closest('[data-type]');
      if (typeRow) { const pt = typeRow.getAttribute('data-type'); if (isMultiType(pt)) { level = pt; query = ''; draw(); } else { closePops(); switchPage(pt, null); } return; }
      const create = e.target.closest('[data-create]');
      if (create) { closePops(); openCreateTemplate(create.getAttribute('data-create')); return; }
    });
    draw();
    closeOnOutside(pop, anchor);
  }
  // Switch page type and/or active template. Selecting a different template of the same
  // page type still re-renders (pt equals currentPage but the template changed).
  function switchPage(pt, tplId) {
    if (!isCkType(pt) && !(D.PAGE_OPTIONS || []).some((p) => p.value === pt)) return;
    const changed = isCheckout() || (pt !== ED.currentPage) || (tplId && tplId !== curTplId());
    if (!changed) { ED.currentPage = pt; if (tplId) ED.tplSel[pt] = tplId; return; }
    confirmSwitchTemplate(() => {
      ED.surface = 'online-store';
      ED.currentPage = pt;
      if (tplId) ED.tplSel[pt] = tplId;
      if (ED.selection.kind === 'section' || ED.selection.kind === 'block') ED.selection = { kind: 'header' };
      ED.leftMode = 'sections'; syncSurfaceHash(); rerender();
    });
  }
  // The template group for a page type. Checkout page types (checkout/upsell/downsell/
  // thankyou) resolve to the checkout theme's per-type lists; everything else is online store.
  function tplGroupOf(pt) { return isCkType(pt) ? ED.theme.checkout.templates[pt] : ED.theme.templates[pt]; }
  // Deep-clone a section instance with fresh ids (section + blocks) so a cloned template's
  // sections are independent instances (selecting/editing one never affects the source).
  function cloneSectionInstance(s) {
    const c = clone(s); c.id = uid('sec');
    if (c.blocks) c.blocks = c.blocks.map((b) => { const bc = clone(b); bc.id = uid('blk'); return bc; });
    return c;
  }
  // Clone a whole template — deep-copies the section structure with fresh ids. Checkout
  // theme settings are shared at theme level (PRD §9.4 "Theme settings 引用"), so a cloned
  // template only carries its own component structure.
  function cloneTemplate(pt, src, id, name) {
    const base = { id: id, name: name, basedOn: src.id, isDefault: false, sections: (src.sections || []).map(cloneSectionInstance) };
    if (isCkType(pt) && src.previewOrderScenario) base.previewOrderScenario = src.previewOrderScenario;
    if (!isCkType(pt)) { base.assigned = 0; base.assignedResourceIds = []; }
    return base;
  }
  // After adding/selecting a template, focus the editor on it (checkout jumps surface).
  function focusTemplate(pt, id) {
    if (isCkType(pt)) {
      ED.surface = 'checkout'; ED.checkoutPage = pt; ED.ckTplSel[pt] = id;
      ED.selection = defaultSelection(); ED.leftMode = 'sections'; syncSurfaceHash();
    } else {
      ED.currentPage = pt; ED.tplSel[pt] = id; ED.selection = { kind: 'header' }; ED.leftMode = 'sections';
    }
  }
  // Name uniqueness within a page type: trimmed + case-insensitive (PRD §10), optionally
  // ignoring one template id (for rename). Returns true when the name is free to use.
  function tplNameFree(g, name, ignoreId) {
    const norm = String(name).trim().toLowerCase();
    return !g.list.some((t) => t.id !== ignoreId && String(t.name).trim().toLowerCase() === norm);
  }
  // Slugify a template name into a unique id within its page-type list.
  function uniqueTplId(list, name) {
    const base = (String(name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')) || 'template';
    let id = base, n = 2;
    while (list.some((t) => t.id === id)) { id = base + '-' + (n++); }
    return id;
  }
  // Shopify-style "Create a template": Name (≤25) + Based-on clone source. On create we
  // deep-clone the source's sections, append the new template, select it and re-render.
  // The assignment ("Assigned to N …") happens in the admin, so a new template starts at 0.
  function openCreateTemplate(pt) {
    const g = tplGroupOf(pt); if (!g) return;
    const back = h('<div class="modal-backdrop" style="z-index:240"></div>');
    const m = h('<div class="modal"></div>');
    const opts = g.list.map((t) => '<option value="' + esc(t.id) + '">' + esc(t.name) + '</option>').join('');
    m.innerHTML =
      '<div class="modal-head">Create a template</div>' +
      '<div class="modal-body">' +
        '<div class="os-ct-note">Create a template to customize how your content is displayed. After it\u2019s published, assign it in the admin.</div>' +
        '<label class="os-ct-field"><span class="os-ct-lbl">Name</span>' +
          '<span class="os-ct-inwrap"><input type="text" id="ct-name" maxlength="25" autocomplete="off" placeholder=""><span class="os-ct-count" id="ct-count">0/25</span></span>' +
        '</label>' +
        '<div class="os-ct-err" id="ct-err" hidden></div>' +
        '<label class="os-ct-field"><span class="os-ct-lbl">Based on</span>' +
          '<span class="os-ct-selwrap"><select id="ct-base">' + opts + '</select><span class="os-ct-chev">▾</span></span>' +
        '</label>' +
      '</div>' +
      '<div class="modal-foot"><button class="btn btn-default" data-cancel>Cancel</button><button class="btn btn-primary" data-ok disabled>Create template</button></div>';
    back.appendChild(m); document.body.appendChild(back);
    const close = () => back.remove();
    const nameEl = m.querySelector('#ct-name'); const countEl = m.querySelector('#ct-count'); const okBtn = m.querySelector('[data-ok]'); const errEl = m.querySelector('#ct-err');
    // Live validation (PRD §9.4/§10/§17.1): required, ≤25 chars, unique per type (trim + case-insensitive).
    const validity = () => {
      const raw = nameEl.value; const name = raw.trim();
      if (!name) return { ok: false, msg: '' };
      if (raw.length > 25) return { ok: false, msg: 'Template name can\u2019t exceed 25 characters.' };
      if (!tplNameFree(g, name)) return { ok: false, msg: 'A template with this name already exists.' };
      return { ok: true, msg: '' };
    };
    const sync = () => {
      countEl.textContent = nameEl.value.length + '/25';
      const v = validity(); okBtn.disabled = !v.ok;
      if (v.msg) { errEl.hidden = false; errEl.textContent = v.msg; } else { errEl.hidden = true; errEl.textContent = ''; }
    };
    nameEl.oninput = sync; setTimeout(() => nameEl.focus(), 20);
    m.querySelector('[data-cancel]').onclick = close; back.onclick = (e) => { if (e.target === back) close(); };
    const create = () => {
      const v = validity(); if (!v.ok) { sync(); return; }
      const name = nameEl.value.trim();
      const baseId = m.querySelector('#ct-base').value;
      const base = g.list.find((t) => t.id === baseId) || g.list[0];
      const id = uniqueTplId(g.list, name);
      g.list.push(cloneTemplate(pt, base, id, name));
      focusTemplate(pt, id);
      close(); rerender(); toast('Template “' + name + '” created');
    };
    okBtn.onclick = create;
    nameEl.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !okBtn.disabled) { e.preventDefault(); create(); } });
  }
  // Note: per-template Rename / Duplicate / Delete were intentionally removed from the page
  // selector to match Shopify (template management lives elsewhere, not in this popover).
  // Select a checkout template for a given checkout page type. Prompts for unsaved changes
  // before switching (PRD §8.2), then jumps to that page type + template.
  function switchCheckoutTemplate(pt, id) {
    const same = isCheckout() && ED.checkoutPage === pt && curCkTplId() === id;
    if (same) return;
    confirmSwitchTemplate(() => {
      ED.surface = 'checkout'; ED.checkoutPage = pt; ED.ckTplSel[pt] = id;
      ED.selection = defaultSelection(); ED.leftMode = 'sections'; syncSurfaceHash(); rerender();
    });
  }
  // Enter the other editor environment from the page selector's jump link (§5.1/§5.2).
  // Switching to Checkout theme actually loads the Checkout editor (default: Checkout page,
  // last-used template), then reopens the popover on the environment's FIRST-LEVEL menu —
  // it does NOT drill into a specific template list. Same for the reverse "Online store theme".
  function enterEnv(target) {
    const toCk = target === 'ck';
    if (toCk === isCheckout()) { reopenSelectorAtRoot(); return; }
    confirmSwitchTemplate(() => {
      if (toCk) {
        ED.surface = 'checkout';
        if (!isCkType(ED.checkoutPage)) ED.checkoutPage = 'checkout';
      } else {
        ED.surface = 'online-store';
      }
      ED.selection = defaultSelection(); ED.leftMode = 'sections'; syncSurfaceHash(); rerender();
      reopenSelectorAtRoot();
    });
  }
  // Reopen the page selector on its first-level menu after an environment switch, once the
  // rebuilt toolbar (and its #t-page anchor) exists.
  function reopenSelectorAtRoot() {
    setTimeout(() => { const btn = document.getElementById('t-page'); if (btn) openPageSelector(btn, true); }, 0);
  }
  function reopenSelectorAtLevel(level) {
    setTimeout(() => { const btn = document.getElementById('t-page'); if (btn) openPageSelector(btn, false, level); }, 0);
  }
  function defaultSelection() {
    if (isCheckout()) { const s = pageSections()[0]; return s ? { kind: 'section', sectionId: s.id } : { kind: 'theme-settings' }; }
    return { kind: 'header' };
  }
  // Buyer-flow simulation inside the editor preview. Keeps the current in-memory theme
  // intact while moving between Upsell / Downsell / Thank you; no Funnel or payment rule
  // is executed and no template assignment is changed.
  function goCheckoutPage(page) {
    if (!ED || !isCheckout() || !isCkType(page)) return;
    if ((page === 'upsell' || page === 'downsell') && !postPurchaseEnabled()) page = 'thankyou';
    if (isOfferPage() && page === 'thankyou') OS.ckSet('post-purchase-offer-flow', { visited: true });
    ED.checkoutPage = page;
    if (ED.previewOnly) {
      ED.selection = { kind: 'none' };
      renderStandalonePreview();
      return;
    }
    ED.selection = defaultSelection();
    ED.leftMode = 'sections';
    syncSurfaceHash();
    rerender();
  }
  // Keep the URL canonical for the current surface without re-dispatching the router
  // (replaceState doesn't fire hashchange), so the Checkout editor stays bookmarkable.
  function syncSurfaceHash() {
    const handle = ED.meta.handle;
    let want = isCheckout()
      ? checkoutEditorHash(handle, ED.checkoutPage)
      : '#/online-store/edit/' + encodeURIComponent(handle);
    const d = ED.namedDraft;
    if (isCheckout() && d && d.page === ED.checkoutPage && d.id === curCkTplId()) {
      want += (want.includes('?') ? '&' : '?') + 'saved=' + encodeURIComponent(d.id);
    }
    if (location.hash !== want) { try { history.replaceState(null, '', want); } catch (e) {} }
  }

  // ==========================================================================
  //  SAVE / DISCARD / PUBLISH  (+ validation)
  // ==========================================================================
  function onSave() {
    saveDraft();
  }
  function confirmProductState(action, proceed, currentOnly) {
    if (!isCheckout()) return false;
    const publishing = action === 'publish';
    const notices = [];
    for (const pg of ['upsell', 'downsell']) {
      const prev = (publishing ? ED.publishedTheme : ED.savedTheme)?.checkout?.templates?.[pg]?.list || [];
      for (const tpl of ED.theme.checkout.templates[pg]?.list || []) {
        const active = isOfferPage() && pg === ED.checkoutPage && tpl.id === ckTplIdOf(pg);
        if (!active && (currentOnly || eq(tpl, prev.find(t => t.id === tpl.id)))) continue;
        const cards = (tpl.sections || []).filter(s => isProductComponent(s.kind));
        const mixed = new Set(cards.map(s => s.kind)).size > 1;
        if (!mixed && cards.some(s => !s.hidden)) continue;
        const t = str => window.I18N?.t?.(str) || str;
        notices.push(`${ckPageLabel(pg)} / ${tpl.name}: ${t(mixed ? 'Both Offer and Product are present.' : 'No visible Offer or Product. Buyers will not see a product to add.')}`);
      }
    }
    if (!notices.length) return false;
    openConfirm({ title:publishing ? 'Publish this page anyway?' : 'Save this page anyway?', body:notices.join('\n'),
      okText:publishing ? 'Publish anyway' : 'Save anyway', onOk:proceed });
    return true;
  }
  function saveDraft(onDone, validationDone, confirmed) {
    if (!isDirty() && !(ED.namedDraft && ED.namedDraft.migration)) { if (onDone) onDone(); return true; }
    if (!validationDone) {
      const issues = validate(true);
      if (issues.length) { openIssues(issues, 'saving'); return false; }
    }
    if (!confirmed && confirmProductState('save', () => saveDraft(onDone, validationDone, true))) return false;
    const editor = ED;
    ED.busy = 'saving'; refreshTop();
    setTimeout(() => {
      if (ED !== editor) return;
      if (!persistNamedDraft()) { ED.busy = null; refreshTop(); return; }
      ED.savedTheme = clone(ED.theme);
      ED.meta.updated_time = nowStr();
      ED.busy = null;
      refreshTop();
      refreshPreviewBarLabel();
      toast('Draft saved');
      if (onDone) onDone();
    }, 360);
    return true;
  }
  function requestSavedPreview() {
    // Open the latest saved draft/published state; unsaved editor changes stay in the editor.
    if (!ED || ED.busy || ED.previewOnly) return;
    openSavedPreview();
  }
  function openSavedPreview() {
    const snapshot = createPreviewSnapshot();
    if (!snapshot) return;
    const url = previewUrl(snapshot.id);
    const win = window.open(url, '_blank');
    if (!win) toast('Preview was blocked. Allow pop-ups and try again.', 'err');
  }
  function onDiscard() {
    openConfirm({ title: 'Discard changes?', body: 'Are you sure you want to revert to the last saved state? Your unsaved changes will be lost.', okText: 'Discard', danger: true,
      onOk: () => { ED.theme = clone(ED.savedTheme); if (!findSel()) ED.selection = { kind: 'header' }; rerender(); toast('Reverted to last saved state'); } });
  }
  function onPublish(confirmed) {
    if (!isDirty() && !hasDraft()) return;
    const issues = validate();
    if (issues.length) { openIssues(issues); return; }
    if (confirmed !== true && confirmProductState('publish', () => onPublish(true))) return;
    ED.busy = 'publishing'; refreshTop();
    setTimeout(() => {
      if (isDirty()) ED.savedTheme = clone(ED.theme);
      ED.publishedTheme = clone(ED.savedTheme);
      ED.busy = null;
      refreshTop();
      refreshPreviewBarLabel();
      toast('Published to storefront');
    }, 480);
  }
  function validate(customOnly) {
    const out = [];
    if (!customOnly && (!ED.theme.name || !ED.theme.name.trim())) out.push({ where: 'Theme', msg: 'Theme name is required' });
    const checkInst = (inst, label) => {
      if (inst.hidden) return; const def = SECTIONS[inst.kind]; if (!def) return;
      if (!customOnly) {
        resolveSchema(def.schema).forEach((f) => { if (f.key && f.required && isMissing(inst.settings[f.key])) out.push({ where: label, msg: f.label + ' is required' }); });
      }
      if (typeof def.validate === 'function') {
        (def.validate(inst.settings, inst.blocks) || []).forEach((msg) => out.push({ where: label, msg: msg }));
      }
      if (!customOnly) {
        (inst.blocks || []).forEach((bl, i) => { if (bl.hidden) return; const bd = blockDef(def, bl.kind); (bd && bd.fields || []).forEach((f) => { if (f.key && f.required && isMissing(bl.settings[f.key])) out.push({ where: label + ' · ' + (bd.name || 'Block') + ' #' + (i + 1), msg: f.label + ' is required' }); }); });
      }
    };
    checkInst(ED.theme.announcement, 'Announcement bar'); checkInst(ED.theme.header, 'Header'); checkInst(ED.theme.footer, 'Footer');
    Object.keys(ED.theme.templates).forEach((pg) => {
      const pl = (D.PAGE_OPTIONS.find((p) => p.value === pg) || {}).label || pg;
      ED.theme.templates[pg].list.forEach((tpl) => {
        const tl = pl + (tpl.id !== 'default' ? ' · ' + tpl.name : '');
        (tpl.sections || []).forEach((s, i) => { if (s.hidden) return; const def = SECTIONS[s.kind]; checkInst(s, tl + ' · ' + (def ? def.name : s.kind) + ' #' + (i + 1)); });
      });
    });
    Object.keys((ED.theme.checkout || {}).templates || {}).forEach((pg) => {
      const pl = ckPageLabel(pg);
      ED.theme.checkout.templates[pg].list.forEach((tpl) => {
        const tl = 'Checkout theme · ' + pl + ' · ' + tpl.name;
        (tpl.sections || []).forEach((s, i) => { if (s.hidden) return; const def = SECTIONS[s.kind]; checkInst(s, tl + ' · ' + (def ? def.name : s.kind) + ' #' + (i + 1)); });
      });
    });
    return out;
  }
  function isMissing(v) { return v == null || (typeof v === 'string' && !v.trim()) || (Array.isArray(v) && !v.length); }
  function openIssues(issues, action) {
    const back = h('<div class="modal-backdrop" style="z-index:240"></div>');
    const m = h('<div class="modal" style="width:480px"></div>');
    m.innerHTML = '<div class="modal-head">Fix ' + issues.length + ' issue' + (issues.length > 1 ? 's' : '') + ' before ' + (action || 'publishing') + '</div>' +
      '<div class="modal-body"><div class="os-issues">' + issues.slice(0, 12).map((x) => '<div class="os-issue"><span class="os-issue-w">' + esc(x.where) + '</span><span>' + esc(x.msg) + '</span></div>').join('') + (issues.length > 12 ? '<div class="os-info">…and ' + (issues.length - 12) + ' more</div>' : '') + '</div></div>' +
      '<div class="modal-foot"><button class="btn btn-primary" data-ok>Got it</button></div>';
    back.appendChild(m); document.body.appendChild(back);
    const close = () => back.remove(); m.querySelector('[data-ok]').onclick = close; back.onclick = (e) => { if (e.target === back) close(); };
  }

  // -------------------------------------------------------------- leave interception
  function attemptLeave(proceed) {
    if (!ED || !isDirty()) { proceed(); return; }
    const back = h('<div class="modal-backdrop" style="z-index:240"></div>');
    const m = h('<div class="modal"></div>');
    m.innerHTML = '<div class="modal-head">Leave with unsaved changes?</div>' +
      '<div class="modal-body"><div class="subtle" style="font-size:13.5px;line-height:1.6">You have unsaved changes. Save them before you leave, or discard and exit.</div></div>' +
      '<div class="modal-foot"><button class="btn btn-default" data-cancel>Cancel</button><button class="btn btn-default" data-discard>Discard &amp; leave</button><button class="btn btn-primary" data-save>Save &amp; leave</button></div>';
    back.appendChild(m); document.body.appendChild(back);
    const close = () => back.remove();
    m.querySelector('[data-cancel]').onclick = close; back.onclick = (e) => { if (e.target === back) close(); };
    m.querySelector('[data-discard]').onclick = () => { close(); proceed(); };
    m.querySelector('[data-save]').onclick = () => {
      const issues = validate(true);
      if (issues.length) { close(); openIssues(issues, 'saving'); return; }
      close();
      saveDraft(proceed, true);
    };
  }

  // -------------------------------------------------------------- confirm modal
  function openConfirm(o) {
    const back = h('<div class="modal-backdrop" style="z-index:240"></div>'); const m = h('<div class="modal"></div>');
    m.innerHTML = '<div class="modal-head">' + esc(o.title) + '</div>' +
      '<div class="modal-body"><div class="subtle" style="font-size:13.5px;line-height:1.6">' + esc(o.body) + '</div></div>' +
      '<div class="modal-foot">' + (o.acknowledge ? '' : '<button class="btn btn-default" data-cancel>Cancel</button>') + '<button class="btn ' + (o.danger ? 'btn-danger' : 'btn-primary') + '" data-ok>' + esc(o.okText || 'OK') + '</button></div>';
    back.appendChild(m); document.body.appendChild(back);
    const close = () => back.remove();
    m.querySelector('[data-cancel]')?.addEventListener('click', close); back.onclick = (e) => { if (e.target === back) close(); };
    m.querySelector('[data-ok]').onclick = () => { close(); o.onOk && o.onOk(); };
  }

  // ==========================================================================
  //  MERCHANT BUYER PREVIEW  (?preview_id=... · merchant session only)
  // ==========================================================================
  function removeStandalonePreview() {
    const shell = document.getElementById('os-preview-shell');
    if (shell && shell._previewCleanup) shell._previewCleanup();
    if (shell) shell.remove();
    document.body.classList.remove('os-preview-active', 'os-preview-merchant', 'os-preview-bar-hidden');
  }
  function closeStandalonePreview() {
    removeStandalonePreview();
    if (ACTIVE_PREVIEW_EXPIRY_TIMER) clearTimeout(ACTIVE_PREVIEW_EXPIRY_TIMER);
    ACTIVE_PREVIEW_EXPIRY_TIMER = null;
    ACTIVE_PREVIEW = null;
    ACTIVE_PREVIEW_BAR_HIDDEN = false;
  }
  function renderPreviewRoute(id) {
    closeBuilder(); closeStandalonePreview(); ensureStyles();
    const result = resolvePreviewSnapshot(id);
    if (!result.snapshot) { renderPreviewFailure(result.error, result.editorHash); return; }
    const snapshot = result.snapshot;
    startEditor(snapshot.themeHandle);
    const publishedBaseline = clone(ED.publishedTheme);
    const previewContext = snapshot;
    // This is the parsed snapshot copy. Never rewrite archived preview storage.
    ['upsell', 'downsell'].forEach(page => {
      const group = snapshot.theme.checkout.templates[page];
      (group && group.list || []).forEach(template => migrateOfferSections(template.sections));
    });
    ED.theme = clone(snapshot.theme);
    ED.savedTheme = clone(snapshot.theme);
    ED.publishedTheme = snapshot.source === 'published' ? clone(snapshot.theme) : publishedBaseline;
    ED.surface = snapshot.surface === 'checkout' ? 'checkout' : 'online-store';
    ED.currentPage = previewContext.currentPage || 'home';
    if (!(D.PAGE_OPTIONS || []).some((p) => p.value === ED.currentPage)) ED.currentPage = 'home';
    ED.checkoutPage = isCkType(previewContext.checkoutPage) ? previewContext.checkoutPage : 'checkout';
    if (!ED.theme.templates[ED.currentPage]) ED.currentPage = Object.keys(ED.theme.templates)[0] || 'home';
    if (!ED.theme.checkout.templates[ED.checkoutPage]) ED.checkoutPage = Object.keys(ED.theme.checkout.templates)[0] || 'checkout';
    ED.tplSel = clone(previewContext.tplSel || {});
    ED.ckTplSel = clone(previewContext.ckTplSel || {});
    ED.previewSel = clone(previewContext.previewSel || {});
    ED.device = previewContext.device === 'mobile' ? 'mobile' : 'desktop';
    ED.selection = { kind: 'none' };
    ED.previewOnly = true;
    ED.fullPreview = false;
    ACTIVE_PREVIEW = snapshot;
    if (root) root.innerHTML = '';
    renderStandalonePreview();
  }
  function renderPreviewFailure(reason, editorHash) {
    closeBuilder(); removeStandalonePreview(); ensureStyles();
    if (ACTIVE_PREVIEW_EXPIRY_TIMER) clearTimeout(ACTIVE_PREVIEW_EXPIRY_TIMER);
    ACTIVE_PREVIEW_EXPIRY_TIMER = null;
    ACTIVE_PREVIEW = null;
    const expired = reason === 'expired';
    const copy = expired
      ? ['This preview has expired', 'Return to the editor and open Preview again to continue reviewing.', 'Your theme edits are still in the editor.']
      : ({
        missing: ['This preview is unavailable', 'The link may be incomplete, cleared, or no longer valid.', 'Only signed-in merchants can open theme previews.'],
      }[reason] || ['This preview is unavailable', 'This preview could not be opened.', 'Return to the editor and try again.']);
    if (root) root.innerHTML = '';
    const shell = h('<div class="os-preview-shell os-preview-failure i18n-skip" id="os-preview-shell"></div>');
    shell.innerHTML =
      '<div class="os-preview-empty' + (expired ? ' is-expired' : '') + '">' +
        '<div class="os-preview-empty-icon" aria-hidden="true">' + (expired ? I.clock : I.eyeOff) + '</div>' +
        '<h1>' + esc(copy[0]) + '</h1>' +
        '<p>' + esc(copy[1]) + '</p>' +
        (copy[2] ? '<p class="os-preview-empty-note">' + esc(copy[2]) + '</p>' : '') +
        '<button type="button" class="btn btn-primary" data-preview-home>' + (editorHash ? 'Back to editor' : 'Back to themes') + '</button>' +
      '</div>';
    document.body.appendChild(shell);
    shell.querySelector('[data-preview-home]').onclick = () => {
      clearPreviewQueryParams();
      location.hash = editorHash || '#/online-store';
    };
  }
  function previewSourceLabel() {
    if (!ACTIVE_PREVIEW) return 'Preview';
    if (ACTIVE_PREVIEW.source === 'published') return 'Published preview';
    return 'Draft preview';
  }
  function previewExpiry() {
    return ACTIVE_PREVIEW ? ACTIVE_PREVIEW.merchantExpiresAt : 0;
  }
  function previewExpiryText(ts) {
    const left = Math.max(0, Number(ts || 0) - Date.now());
    const mins = Math.max(1, Math.ceil(left / 60000));
    if (mins >= 1440) return 'Expires in ' + Math.ceil(mins / 1440) + ' days';
    if (mins >= 60) return 'Expires in ' + Math.ceil(mins / 60) + ' hours';
    return 'Expires in ' + mins + ' min';
  }
  function previewTemplateName() {
    const tpl = isCheckout() ? curCkTpl() : curTpl();
    const resource = isResourcePage() ? previewResource() : null;
    return ((tpl && tpl.name) || 'Default') + (resource ? ' · ' + resource.title : '');
  }
  function previewLimitsPanelHtml() {
    const checkout = isCheckout();
    const page = checkout ? ED.checkoutPage : ED.currentPage;
    const allowed = checkout
      ? (page === 'checkout'
        ? ['Fill contact, shipping, billing, and card mock fields', 'Apply mock discounts and choose mock delivery or payment options', 'Continue through the simulated post-purchase flow']
        : page === 'thankyou'
          ? ['Inspect the fixed, de-identified order snapshot', 'Return to the Online Store preview']
          : ['Choose variants and quantities', 'Add offers to the local preview order or skip to the next page'])
      : ['Browse internal pages and responsive layouts', 'Use galleries, filters, selectors, search, and other local UI', 'Add, update, or remove items in the preview-only cart'];
    const blocked = checkout
      ? ['Payment authorization or capture', 'Order creation, inventory reservation, fulfillment, or discount redemption', 'Customer/account updates, notifications, analytics, or third-party automation']
      : ['Customer sign-in, registration, or account changes', 'Newsletter, contact, review, or other form submissions', 'Real checkout, external app authorization, or third-party service writes'];
    const rows = (items) => items.map((item) => '<li><span aria-hidden="true">•</span>' + esc(item) + '</li>').join('');
    return '<section class="os-preview-limits-panel" data-preview-limits-panel hidden aria-label="Preview interaction limits">' +
      '<div class="os-preview-limits-head"><div>' + I.lock + '<div><strong>Preview interaction limits</strong><span>Merchant-only sandbox</span></div></div>' +
      '<button type="button" data-preview-limits-close aria-label="Close preview limits">' + I.x + '</button></div>' +
      '<div class="os-preview-limits-group allowed"><strong>Available to test</strong><ul>' + rows(allowed) + '</ul></div>' +
      '<div class="os-preview-limits-group blocked"><strong>Never executed</strong><ul>' + rows(blocked) + '</ul></div>' +
      '<p>No live business data is changed. This merchant preview expires 30 days after creation.</p>' +
    '</section>';
  }
  function standalonePreviewBarHtml() {
    const source = ACTIVE_PREVIEW.source;
    const published = source === 'published';
    const status = published ? 'Published' : 'Draft';
    const statusClass = published ? 'published' : 'draft';
    const statusTitle = previewSourceLabel() + ' · ' + previewExpiryText(previewExpiry());
    return '<footer class="os-preview-bar" aria-label="Theme preview controls">' +
      '<div class="os-preview-bar-left">' +
        '<span class="os-preview-brand" aria-label="BestShopio">B</span>' +
        '<span class="os-preview-bar-theme" title="' + esc(ACTIVE_PREVIEW.themeName) + '">' + esc(ACTIVE_PREVIEW.themeName) + '</span>' +
        '<span class="os-preview-bar-status ' + statusClass + '" title="' + esc(statusTitle) + '">' + esc(status) + '</span>' +
      '</div>' +
      '<div class="os-preview-bar-actions">' +
        '<button type="button" class="os-preview-limits-trigger" data-preview-limits aria-label="Show preview interaction limits" title="Preview limits" aria-expanded="false">' + I.lock + '<span>Preview limits</span></button>' +
        previewLimitsPanelHtml() +
        '<div class="os-preview-more-wrap">' +
          '<button type="button" class="os-preview-bar-icon" data-preview-more aria-label="More preview actions" title="More" aria-expanded="false">' + I.more + '</button>' +
          '<div class="os-preview-menu" data-preview-menu role="menu" hidden>' +
            '<button type="button" data-preview-hide-bar role="menuitem">' + I.eyeOff + '<span>Hide bar</span></button>' +
            '<button type="button" data-preview-exit role="menuitem">' + I.x + '<span>Exit preview</span></button>' +
          '</div>' +
        '</div>' +
        '<button type="button" class="os-preview-edit" data-preview-editor>Edit theme</button>' +
      '</div>' +
    '</footer>' +
    '<button type="button" class="os-preview-bar-reveal" data-preview-show-bar title="Show preview bar" aria-label="Show preview bar">' +
      '<span class="os-preview-brand">B</span>' + I.eye +
    '</button>';
  }
  function renderStandalonePreview() {
    if (!ED || !ACTIVE_PREVIEW) return;
    removeStandalonePreview(); ensureStyles();
    ED.device = window.innerWidth <= 640 ? 'mobile' : 'desktop';
    let canvasMarkup = '', renderFailed = false;
    try { canvasMarkup = canvasHtml(); }
    catch (e) { renderFailed = true; }
    const shell = h('<div class="os-preview-shell merchant i18n-skip' + (ACTIVE_PREVIEW_BAR_HIDDEN ? ' bar-hidden' : '') + '" id="os-preview-shell"></div>');
    shell.innerHTML =
      '<main class="os-preview-stage">' + (renderFailed
        ? '<div class="os-preview-render-fail">' + I.eyeOff + '<h2>Preview couldn’t be rendered</h2><p>The saved snapshot is intact. Retry the preview or return to the editor.</p><button type="button" class="btn btn-primary" data-preview-retry>Retry</button></div>'
        : '<div class="os-preview-frame os-frame ' + ED.device + '" id="os-frame">' + canvasMarkup + '</div>') + '</main>' +
      standalonePreviewBarHtml();
    document.body.appendChild(shell);
    document.body.classList.add('os-preview-active');
    document.body.classList.add('os-preview-merchant');
    if (ACTIVE_PREVIEW_BAR_HIDDEN) document.body.classList.add('os-preview-bar-hidden');
    wireStandalonePreview(shell);
    if (!renderFailed) wireCanvas();
    schedulePreviewExpiry();
  }
  function schedulePreviewExpiry() {
    if (ACTIVE_PREVIEW_EXPIRY_TIMER) clearTimeout(ACTIVE_PREVIEW_EXPIRY_TIMER);
    if (!ACTIVE_PREVIEW) return;
    const delay = Math.max(0, previewExpiry() - Date.now()) + 50;
    ACTIVE_PREVIEW_EXPIRY_TIMER = setTimeout(() => {
      const result = resolvePreviewSnapshot(ACTIVE_PREVIEW.id);
      if (!result.snapshot) renderPreviewFailure(result.error, ACTIVE_PREVIEW.editorHash);
      else schedulePreviewExpiry();
    }, Math.min(delay, 2147483647));
  }
  function wireStandalonePreview(shell) {
    let resizeTimer = null;
    const onResize = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        const device = window.innerWidth <= 640 ? 'mobile' : 'desktop';
        if (ED && ED.previewOnly && device !== ED.device) renderStandalonePreview();
      }, 120);
    };
    window.addEventListener('resize', onResize);
    shell._previewCleanup = () => { clearTimeout(resizeTimer); window.removeEventListener('resize', onResize); };
    const retry = shell.querySelector('[data-preview-retry]');
    if (retry) retry.onclick = renderStandalonePreview;
    const editor = shell.querySelector('[data-preview-editor]');
    if (editor) editor.onclick = returnToEditorFromPreview;
    const limits = shell.querySelector('[data-preview-limits]');
    const limitsPanel = shell.querySelector('[data-preview-limits-panel]');
    const limitsClose = shell.querySelector('[data-preview-limits-close]');
    const setLimitsOpen = (open) => {
      if (!limits || !limitsPanel) return;
      limitsPanel.hidden = !open;
      limits.setAttribute('aria-expanded', open ? 'true' : 'false');
    };
    if (limits) limits.onclick = (event) => { event.stopPropagation(); setLimitsOpen(limitsPanel.hidden); };
    if (limitsClose) limitsClose.onclick = () => { setLimitsOpen(false); limits.focus(); };
    const more = shell.querySelector('[data-preview-more]');
    const menu = shell.querySelector('[data-preview-menu]');
    if (more && menu) {
      more.onclick = (event) => {
        event.stopPropagation();
        menu.hidden = !menu.hidden;
        more.setAttribute('aria-expanded', menu.hidden ? 'false' : 'true');
      };
      shell.addEventListener('click', (event) => {
        if (!menu.hidden && !event.target.closest('[data-preview-menu]')) {
          menu.hidden = true; more.setAttribute('aria-expanded', 'false');
        }
        if (limitsPanel && !limitsPanel.hidden && !event.target.closest('[data-preview-limits-panel],[data-preview-limits]')) setLimitsOpen(false);
      });
      shell.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') {
          if (!menu.hidden) { menu.hidden = true; more.setAttribute('aria-expanded', 'false'); more.focus(); }
          else if (limitsPanel && !limitsPanel.hidden) { setLimitsOpen(false); limits.focus(); }
        }
      });
    }
    const hide = shell.querySelector('[data-preview-hide-bar]');
    if (hide) hide.onclick = () => setStandalonePreviewBarHidden(shell, true);
    const show = shell.querySelector('[data-preview-show-bar]');
    if (show) show.onclick = () => setStandalonePreviewBarHidden(shell, false);
    const exit = shell.querySelector('[data-preview-exit]');
    if (exit) exit.onclick = exitStandalonePreview;
  }
  function setStandalonePreviewBarHidden(shell, hidden) {
    ACTIVE_PREVIEW_BAR_HIDDEN = !!hidden;
    shell.classList.toggle('bar-hidden', ACTIVE_PREVIEW_BAR_HIDDEN);
    document.body.classList.toggle('os-preview-bar-hidden', ACTIVE_PREVIEW_BAR_HIDDEN);
    if (!hidden) {
      const more = shell.querySelector('[data-preview-more]');
      if (more) more.focus();
    }
  }
  function clearPreviewQueryParams() {
    try {
      const url = new URL(location.href);
      let changed = false;
      ['preview_id', 'preview_token'].forEach((key) => {
        if (url.searchParams.has(key)) { url.searchParams.delete(key); changed = true; }
      });
      if (changed) history.replaceState(null, '', url.pathname + url.search + url.hash);
    } catch (e) {}
  }
  function exitStandalonePreview() {
    clearPreviewQueryParams();
    window.close();
    setTimeout(() => { if (!window.closed) location.hash = '#/online-store'; }, 120);
  }
  function returnToEditorFromPreview() {
    const fallback = ACTIVE_PREVIEW && ACTIVE_PREVIEW.editorHash ? ACTIVE_PREVIEW.editorHash : '#/online-store';
    clearPreviewQueryParams();
    window.close();
    setTimeout(() => { if (!window.closed) location.hash = fallback; }, 120);
  }
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && ED && ED.fullPreview && document.getElementById('os-builder') &&
        !document.querySelector('.modal-backdrop,.pop-layer')) {
      exitFullPreview();
    }
    // Shopify inspector shortcut: ⌘⇧I / Ctrl+Shift+I (skip when typing in fields).
    if ((event.key === 'I' || event.key === 'i') && event.shiftKey && (event.metaKey || event.ctrlKey)) {
      const t = event.target;
      const tag = t && t.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable)) return;
      if (!ED || ED.previewOnly || !document.getElementById('os-builder')) return;
      event.preventDefault();
      togglePreviewControls();
    }
  });
  window.addEventListener('storage', (event) => {
    if (!ACTIVE_PREVIEW || event.key !== PREVIEW_STORAGE_KEY) return;
    const result = resolvePreviewSnapshot(ACTIVE_PREVIEW.id);
    if (!result.snapshot) renderPreviewFailure(result.error, ACTIVE_PREVIEW.editorHash);
  });

  // ==========================================================================
  //  REFRESHERS
  // ==========================================================================
  function rerender() { renderBuilder(ED.meta.handle); }
  function refreshTop() { const b = document.getElementById('os-builder'); if (!b) return; const old = b.querySelector('.os-chrome') || b.querySelector('.os-top'); const nw = topBar(); old.replaceWith(nw); wireTop(); applyEditorI18n(); }
  function refreshPreviewBarLabel() {
    const bar = document.querySelector('[data-preview-bar-text]');
    if (bar && ED && !ED.previewOnly) bar.textContent = previewBarText();
  }
  function refreshTree() {
    const b = document.getElementById('os-builder'); if (!b) return;
    const old = b.querySelector('.os-left');
    // Preserve the tree scroll position across the rebuild (mirrors refreshRight). Without this,
    // selecting a block near the bottom (e.g. a Footer block) snaps the tree back to the top.
    const oldSc = old.querySelector('.os-left-scroll'); const sy = oldSc ? oldSc.scrollTop : 0;
    const nw = leftPanel(); old.replaceWith(nw); wireLeft();
    const newSc = nw.querySelector('.os-left-scroll'); if (newSc) newSc.scrollTop = sy;
    applyEditorI18n();
  }
  function rightSelKey() { const s = ED.selection; if (ED.leftMode === 'settings' || s.kind === 'theme-settings') return 'settings'; return [s.kind, s.sectionId || '', s.blockId || ''].join(':'); }
  function refreshRight() {
    const b = document.getElementById('os-builder'); if (!b) return;
    const old = b.querySelector('.os-right'); if (!old) return;
    const oldSc = old.querySelector('.os-right-scroll'); const sy = oldSc ? oldSc.scrollTop : 0;
    const sameSel = ED._rightKey === rightSelKey();
    const nw = rightPanel(); old.replaceWith(nw);
    if (ED.leftMode === 'settings' || ED.selection.kind === 'theme-settings') wireSettings(); else wireRight();
    const newSc = nw.querySelector('.os-right-scroll'); if (newSc && sameSel) newSc.scrollTop = sy;
    ED._rightKey = rightSelKey();
    applyEditorI18n();
  }
  function refreshCanvas() {
    const fr = document.getElementById('os-frame'); if (!fr) return;
    let markup;
    try { markup = canvasHtml(); }
    catch (e) { if (ED.previewOnly) { renderStandalonePreview(); return; } throw e; }
    fr.className = (ED.previewOnly ? 'os-preview-frame ' : '') + 'os-frame i18n-skip ' + ED.device;
    fr.innerHTML = markup;
    wireCanvas(); applyHighlight();
    const bar = document.querySelector('[data-preview-bar-text]'); if (bar) bar.textContent = previewBarText();
  }
  // Buyer-side add-on toggles recompute the Order Summary by re-rendering the canvas.
  // Deferred so the triggering click finishes bubbling (selection) before teardown.
  OS.ckRecalc = function () { requestAnimationFrame(function () { if (isCheckout()) refreshCanvas(); }); };
  function refreshAffectedCanvas() {
    const sel = ED.selection;
    if (sel.kind === 'header' || sel.kind === 'footer' || sel.kind === 'announcement') return refreshCanvas();
    refreshCanvas(); // section/block edits: simplest correct path is a full canvas refresh
  }
  function applyHighlight() {
    const fr = document.getElementById('os-frame'); if (!fr) return;
    if (!ED.previewControls) {
      fr.querySelectorAll('.os-sec.active,.os-block-sel,[data-blabel]').forEach((x) => {
        x.classList.remove('active', 'os-block-sel');
        x.removeAttribute('data-blabel');
      });
      return;
    }
    // Section/global outlines are baked in at render time; selecting from the tree doesn't
    // re-render the canvas, so we must move the .active outline here too (not just blocks).
    fr.querySelectorAll('.os-sec.active').forEach((x) => x.classList.remove('active'));
    fr.querySelectorAll('.os-block-sel').forEach((x) => x.classList.remove('os-block-sel'));
    const sel = ED.selection;
    if (sel.kind === 'block') {
      const owner = fr.querySelector('[data-csel="' + cssesc(sel.sectionId) + '"],[data-csel-global="' + cssesc(sel.sectionId) + '"]');
      const el = owner?.querySelector('[data-block-id="' + cssesc(sel.blockId) + '"]');
      if (el) {
        el.classList.add('os-block-sel');
        const label = resolvePreviewBlockLabel(el);
        if (label) el.setAttribute('data-blabel', label);
      }
      return;
    }
    if (sel.kind === 'section') {
      const el = fr.querySelector('[data-csel="' + cssesc(sel.sectionId) + '"]'); if (el) el.classList.add('active');
      return;
    }
    if (sel.kind === 'header' || sel.kind === 'footer' || sel.kind === 'announcement') {
      const el = fr.querySelector('[data-csel-global="' + cssesc(sel.kind) + '"]'); if (el) el.classList.add('active');
    }
  }
  function cssesc(s) { return String(s).replace(/"/g, '\\"'); }
  function scrollToSelected() {
    const sc = document.getElementById('os-cscroll'); if (!sc) return; const sel = ED.selection;
    setTimeout(() => {
      if (ED.selection !== sel || !sc.isConnected) return;
      if (sel.kind === 'header' || sel.kind === 'announcement') { if (sc.scrollTop > 4) sc.scrollTo({ top: 0, behavior: 'smooth' }); return; }
      let el = null;
      if (sel.kind === 'section') el = sc.querySelector('[data-preview-id="section:' + cssesc(sel.sectionId) + '"]');
      else if (sel.kind === 'block') el = sc.querySelector('[data-csel="' + cssesc(sel.sectionId) + '"],[data-csel-global="' + cssesc(sel.sectionId) + '"]')?.querySelector('[data-block-id="' + cssesc(sel.blockId) + '"]');
      else if (sel.kind === 'footer') el = sc.querySelector('[data-csel-global="footer"]');
      if (!el) return;
      const r = el.getBoundingClientRect(); const sr = sc.getBoundingClientRect();
      // Skip auto-scroll when the element is already comfortably in view (e.g. clicked directly
      // in the preview). Only scroll when its top is above the viewport or it sits below the fold —
      // which mainly happens when selecting from the left tree.
      const topVisible = r.top >= sr.top && r.top <= sr.bottom - 24;
      const fillsView = r.top <= sr.top && r.bottom >= sr.bottom;
      if (topVisible || fillsView) return;
      sc.scrollTo({ top: sc.scrollTop + (r.top - sr.top) - 10, behavior: 'smooth' });
    }, 30);
  }
  function findSel() {
    const sel = ED.selection;
    if (sel.kind === 'section') return pageSections().some((x) => x.id === sel.sectionId);
    if (sel.kind === 'block') { const s = pageSections().find((x) => x.id === sel.sectionId) || globalBySel(sel.sectionId); return s && s.blocks.some((x) => x.id === sel.blockId); }
    return true;
  }

  // -------------------------------------------------------------- popover utils
  // Registered teardown fns for any open popovers' document-level listeners. closePops() is the
  // single close path, so it must always run these — otherwise a dismissed popover's outside/Esc
  // handlers stay bound to document, still referencing a detached node, and later fire against a
  // freshly opened popover (treating every click as "outside") — which made the selector vanish
  // on any click after an environment switch.
  let _popCleanups = [];
  function closePops() {
    _popCleanups.forEach((fn) => { try { fn(); } catch (e) {} });
    _popCleanups = [];
    document.querySelectorAll('.pop-layer').forEach((p) => p.remove());
  }
  function closeOnOutside(pop, anchor) {
    let added = false;
    function hh(e) { if (!pop.contains(e.target) && (!anchor || !anchor.contains(e.target))) closePops(); }
    function kk(e) { if (e.key === 'Escape') closePops(); }
    // Defer binding the outside-click handler so the click that opened the popover doesn't
    // immediately close it; clearTimeout guards the case where it's closed before that fires.
    const t = setTimeout(() => { document.addEventListener('mousedown', hh); added = true; }, 0);
    document.addEventListener('keydown', kk);
    _popCleanups.push(() => { clearTimeout(t); if (added) document.removeEventListener('mousedown', hh); document.removeEventListener('keydown', kk); });
  }
  function positionPop(pop, anchor) {
    const place = () => {
      if (!pop.isConnected || !anchor || !anchor.isConnected) return;
      const gap = 16;
      const pad = 12;
      const prefW = 760;
      // Same cap as the page menu (.os-pgpop): fit the viewport, do not stretch to it.
      const desiredH = Math.min(560, window.innerHeight - 72);
      const sidebar = anchor.closest('.os-left') || document.querySelector('#os-builder .os-left');
      const side = (sidebar || anchor).getBoundingClientRect();
      const btn = anchor.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const chrome = document.querySelector('#os-builder .os-top');
      const minTop = chrome ? Math.round(chrome.getBoundingClientRect().bottom) + 8 : pad;
      const maxBottom = vh - pad;
      let left = Math.round(side.right) + gap;
      const availW = Math.max(200, vw - pad - left);
      const w = Math.min(prefW, availW);
      const room = Math.max(220, maxBottom - minTop);
      const maxH = Math.min(desiredH, room);
      pop.style.width = w + 'px';
      pop.style.height = 'auto';
      pop.style.maxHeight = maxH + 'px';
      const h = Math.min(pop.offsetHeight || maxH, maxH);
      let top = Math.round(btn.top);
      if (top + h > maxBottom) top = maxBottom - h;
      if (top < minTop) top = minTop;
      pop.style.left = left + 'px';
      pop.style.top = top + 'px';
    };
    if (!pop._addPopBound) {
      pop._addPopBound = true;
      const sc = anchor && anchor.closest('.os-left-scroll');
      if (sc) sc.addEventListener('scroll', place, { passive: true });
      window.addEventListener('resize', place);
      _popCleanups.push(() => {
        if (sc) sc.removeEventListener('scroll', place);
        window.removeEventListener('resize', place);
      });
    }
    place();
  }
  function nowStr() { const d = new Date(); const p = (n) => String(n).padStart(2, '0'); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds()); }

  // ==========================================================================
  //  ROUTER / SIDEBAR
  // ==========================================================================
  let routeGeneration = 0;
  function route(rest) {
    const hashPath = (location.hash || '').replace(/^#\/?/, '').split('?')[0];
    const first = hashPath.split('/').filter(Boolean)[0] || '';
    const liveRest = hashPath.split('/').filter(Boolean).slice(1).join('/');
    const rawRest = (rest || '').split('?')[0];
    if (rawRest !== liveRest) return; // Ignore a stale shell dispatch for an older same-module hash.
    const generation = ++routeGeneration;
    closePops(); closeStandalonePreview();
    const queryAt = rawRest.indexOf('?');
    const routePath = queryAt >= 0 ? rawRest.slice(0, queryAt) : rawRest;
    const search = new URLSearchParams(location.search || '');
    const previewIdParam = search.get('preview_id') || '';
    if (previewIdParam) {
      ensureSections().then(() => {
        if (generation !== routeGeneration) return;
        renderPreviewRoute(previewIdParam);
      });
      return;
    }
    const previewMatch = first === 'online-store'
      ? routePath.match(/^preview\/([^/]+)$/) : null;
    if (previewMatch) {
      let previewId = '';
      try {
        previewId = decodeURIComponent(previewMatch[1]);
      } catch (e) {
        renderPreviewFailure('missing'); return;
      }
      ensureSections().then(() => {
        if (generation !== routeGeneration) return;
        renderPreviewRoute(previewId);
      });
      return;
    }
    if (routePath.indexOf('preview/') === 0) {
      renderPreviewFailure('missing');
      return;
    }
    // Dedicated Checkout editor route: #/checkout or #/checkout/:handle (bookmarkable —
    // opens the builder straight on the Checkout surface, no Online-store detour).
    if (first === 'checkout') {
      // #/checkout/:handle[/<checkout|upsell|downsell|thankyou>]
      const routeParts = (rest || '').split('?');
      const parts = routeParts[0].split('/').filter(Boolean);
      let page = 'checkout';
      ['thankyou', 'upsell', 'downsell', 'checkout'].forEach((pg) => { const i = parts.indexOf(pg); if (i >= 0) { page = pg; parts.splice(i, 1); } });
      const handle = parts[0] || (D.THEMES[0] && D.THEMES[0].handle) || 'aura';
      ensureSections().then(() => { if (generation === routeGeneration) renderBuilder(decodeURIComponent(handle), 'checkout', page); });
      return;
    }
    const m = routePath.match(/^edit\/([^/?]+)(?:\/([^/?]+))?$/);
    if (m) {
      const handle = decodeURIComponent(m[1]);
      let page = m[2] ? decodeURIComponent(m[2]) : '';
      if (page === 'thank-you') page = 'thankyou';
      const q = new URLSearchParams((rawRest.split('?')[1] || location.hash.split('?')[1] || ''));
      const tpl = q.get('tpl');
      const saved = q.get('saved');
      const buyerPreview = q.get('buyerPreview') === '1';
      const device = q.get('device') === 'mobile' ? 'mobile' : (q.get('device') === 'desktop' ? 'desktop' : '');
      const requestedExit = q.get('return');
      const exitTo = requestedExit && /^#\/(?:pages|flows(?:\/[^/?]+)?)$/.test(requestedExit)
        ? requestedExit
        : (q.get('from') === 'bestcheckout' ? '#/pages' : null);
      const surface = (CK_TYPES.indexOf(page) >= 0) ? 'checkout' : 'online-store';
      ensureSections().then(() => {
        if (generation !== routeGeneration) return;
        try {
          renderBuilder(handle, surface, page || (surface === 'checkout' ? 'checkout' : ''), { exitTo: exitTo, tpl: tpl, saved: saved, buyerPreview: buyerPreview, device: device });
        } catch (err) {
          console.error('[online-store] renderBuilder failed', err);
          if (root) {
            root.innerHTML = '<div class="view-wrap"><div class="placeholder">Theme editor failed to open. ' +
              esc((err && err.message) || 'Unknown error') + '</div></div>';
          }
        }
      }).catch((err) => {
        console.error('[online-store] ensureSections failed', err);
        if (root) {
          root.innerHTML = '<div class="view-wrap"><div class="placeholder">Theme sections failed to load. ' +
            esc((err && err.message) || 'Unknown error') + '</div></div>';
        }
      });
    }
    else renderList();
  }
  window.VIEWS = window.VIEWS || {};
  window.VIEWS['online-store'] = {
    render: function (el, rest) { root = el; route(rest || ''); },
    unmount: function () { routeGeneration++; closeBuilder(); closeStandalonePreview(); },
  };

  // upgrade the sidebar entry to active (mirrors the prior prototype's helper)
  function activateSidebar() {
    const aside = document.querySelector('aside.app-sidebar'); if (!aside) return false;
    const node = [...aside.querySelectorAll('.nav-item')].find((n) => { const s = n.querySelector('span:not(.nav-soon)'); return s && s.textContent.trim() === 'Online store'; });
    if (!node || (node.tagName === 'A' && node.classList.contains('active'))) return !!node;
    return true;
  }
  if (!activateSidebar()) { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', activateSidebar); else setTimeout(activateSidebar, 0); }

  // ==========================================================================
  //  STYLES
  // ==========================================================================
  const STYLE_ID = 'os-style';
  function ensureStyles() { if (document.getElementById(STYLE_ID)) return; const st = document.createElement('style'); st.id = STYLE_ID; st.textContent = CSS; document.head.appendChild(st); }
  var CSS = `
  /* theme list */
  .os-list{max-width:1100px;margin:0 auto;padding:16px 30px 40px}
  .os-theme-cards{display:flex;flex-direction:column;gap:24px}
  .os-theme-card{border:1px solid var(--hair);border-radius:12px;overflow:hidden;background:#fff}
  .os-theme-prev{display:flex;gap:18px;background:var(--panel);padding:20px;overflow:hidden}
  .os-prev-pc{flex:1 1 auto;min-width:0;aspect-ratio:16/9;border-radius:4px;overflow:hidden;background:#fff}
  .os-prev-pc img,.os-prev-h5 img{width:100%;height:100%;object-fit:cover;object-position:top;display:block}
  .os-prev-h5{width:30%;min-width:220px;aspect-ratio:16/9;border-radius:4px;overflow:hidden;background:#fff}
  @media (max-width:1023px){.os-prev-h5{display:none}}
  .os-theme-meta{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:18px 20px}
  .os-theme-name{font-size:16px;font-weight:600;color:var(--ink)}
  .os-theme-saved{font-size:13px;color:var(--ink-muted);margin-top:6px}
  .os-theme-actions{display:flex;align-items:center;gap:10px;flex:none}

  /* builder shell */
  .os-builder{position:fixed;inset:0;z-index:140;background:var(--page);display:flex;flex-direction:column;font-size:14px;color:var(--ink)}
  .os-lang-toggle{margin-right:8px;flex:none}
  .os-chrome{flex-shrink:0}
  .os-appbar{box-sizing:border-box;display:flex;align-items:center;gap:8px;height:40px;padding:12px 24px;background:#0f172a;color:#b7bbbf;font-family:Inter,ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;font-size:12px;line-height:1;white-space:nowrap}
  .os-appbar strong{color:#e2e8f0;font-size:12px;font-weight:700}
  .os-appbar span{color:#b7bbbf;font-size:12px;font-weight:400}
  /* Popovers (block-kind menu, resource pickers, add-section, page menu) must sit above the
     full-screen editor chrome (.os-builder is z-index 140); the shared .pop-layer defaults to
     80, which hid menus behind the tree / preview canvas. Keep below modal backdrops (240). */
  .pop-layer{z-index:200}
  body.os-preview-active .pop-layer{z-index:540}
  .os-top{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:10px;height:56px;padding:0 14px;border-bottom:1px solid #e0e1e3;background:#fff;color:#111827;flex-shrink:0;font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif}
  .os-top-l{display:flex;align-items:center;gap:0;min-width:0}
  .os-top-c{display:flex;align-items:center;gap:10px;justify-content:center}
  .os-top-r{display:flex;align-items:center;gap:8px;justify-self:end;min-width:0}
  .os-top-back{width:32px;height:32px;margin-right:16px;padding:0;border:1px solid #e0e1e3;border-radius:4px;background:#fff;color:#31353c;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;flex:none}
  .os-top-back:hover{background:#f3f6fb;color:#111827}
  .os-mode-tabs{display:inline-flex;gap:0;padding:2px;margin-right:24px;border:0;border-radius:4px;background:#f2f2f3;flex:none}
  .os-mode-tabs button{width:30px;height:28px;padding:0;border:0;border-radius:2px;background:transparent;color:#31353c;display:inline-flex;align-items:center;justify-content:center;cursor:pointer}
  .os-mode-tabs button.active{background:#fff;color:#111827}
  .os-mode-tabs button svg,.os-mode-tabs button img{display:block;width:24px;height:24px;max-width:24px;max-height:24px}
  .os-top-brand{display:flex;align-items:center;gap:24px;min-width:0}
  .os-top-icon{width:32px;height:32px;padding:0;border:0;border-radius:8px;background:transparent;color:#111827;display:grid;place-items:center;cursor:pointer}
  .os-top-icon:hover{background:#F3F4F6}
  .os-top-icon.on{background:#F3F4F6}
  .os-top-icon:disabled{opacity:.4;cursor:not-allowed}
  .os-top-hidden{display:none!important}
  .os-top-btn{min-width:76px;width:76px;height:32px;padding:0 12px;border:1px solid #e0e1e3;border-radius:4px;background:#fff;color:#121927;font:inherit;font-size:13px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;justify-content:center}
  .os-top-btn:hover{background:#f3f6fb;color:#111827}
  .os-top-btn.primary{background:#111827;border-color:#111827;color:#fff}
  .os-top-btn.primary:hover{background:#020617;color:#fff}
  .os-top-btn.warn{border-color:#F59E0B;background:#F59E0B;color:#fff}
  #t-pub.os-top-btn{width:max-content;white-space:nowrap;flex-shrink:0}
  .os-top-btn[disabled]{opacity:1;cursor:not-allowed;border-color:#f2f2f3;background:#f8f9f9;color:#e0e1e3}
  .os-top-btn.primary[disabled]{border-color:#b7bbbf;background:#b7bbbf;color:#fff}
  .os-preview-open{display:inline-flex;align-items:center;justify-content:center}
  .os-preview-open svg{flex:none}
  .os-tname{font-size:14px;font-weight:700;color:#31353c;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:260px}
  .os-tstatus{display:inline-flex;align-items:center;gap:5px;border-radius:999px;padding:3px 8px;font-size:11px;font-weight:700;line-height:1.3;white-space:nowrap}
  .os-tstatus::before{content:"";width:5px;height:5px;border-radius:999px;background:currentColor}
  .os-tstatus.saved{background:#d1fae5;color:#047857}
  .os-tstatus.pending-publish{background:#dbeafe;color:#1d4ed8}
  .os-tstatus.unsaved{background:#fef3c7;color:#b45309}
  .os-pagesel{display:inline-flex;align-items:center;gap:8px;height:36px;padding:0 12px;border:1px solid #D1D5DB;border-radius:8px;background:#fff;font-size:13px;font-family:inherit;color:#111827;min-width:200px;max-width:320px;cursor:pointer}
  .os-pagesel:hover{background:#F9FAFB}
  .os-pagesel:focus{outline:none;border-color:#9CA3AF;box-shadow:0 0 0 3px rgba(17,24,39,.06)}
  /* Narrow editor shell: keep Save / Publish / Theme settings clickable.
     Desktop 3-col grid overflows ~680px content into a 390 viewport. */
  @media (max-width:900px){
    .os-top{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;height:auto;min-height:48px;padding:6px 8px}
    .os-top-l{flex:0 0 auto;max-width:100%}
    .os-top-brand{display:none!important}
    .os-top-back{margin-right:8px}
    .os-mode-tabs{margin-right:0}
    .os-top-c{flex:1 1 140px;min-width:0;justify-content:flex-start}
    .os-pagesel{min-width:0;width:100%;max-width:none}
    .os-top-r{flex:1 1 100%;justify-content:flex-end;justify-self:auto;gap:4px;flex-wrap:wrap}
    .os-lang-toggle{margin-right:4px}
    .os-dev{margin-right:0}
    .os-top-btn{min-width:52px;width:auto;padding:0 8px;font-size:12px}
  }
  @media (max-width:420px){
    .os-appbar{padding:8px 12px;height:32px}
    .os-lang-toggle{display:none!important}
    .os-top-btn{min-width:48px;padding:0 6px}
  }
  .os-psb-ico{display:inline-flex;color:#6B7280;flex:none}
  .os-psb-label{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-align:left}
  .os-psb-chev{display:inline-flex;color:#6B7280;flex:none}
  /* Page / template selector popover — taller than generic .os-pkpop (340px) so Upsell’s
     10 templates (One-click…Classic) aren’t clipped behind an invisible fold. */
  .os-pgpop{min-width:260px;max-height:min(560px,calc(100vh - 72px))}
  /* Let the body take the popover's remaining height so its inner list scrolls (long
     template lists — e.g. Products / Upsell Lasso set — otherwise clip Bold Warning /
     Classic / "Create template"). */
  .os-pgpop > #os-pg-body{flex:1;min-height:0;display:flex;flex-direction:column;overflow:hidden}
  .os-pgpop .os-pkpop-list{flex:1;min-height:0;overflow:auto;padding:6px;overscroll-behavior:contain}
  .os-pg-row{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:8px;cursor:pointer;font-size:13px;color:var(--ink)}
  .os-pg-row:hover{background:var(--panel)}
  .os-pg-row.on{background:var(--brand-50)}
  .os-pg-row.on .os-pg-name{color:var(--brand);font-weight:600}
  .os-pg-ico{display:inline-flex;color:var(--ink-muted);flex:none}
  .os-pg-name{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .os-pg-arrow{display:inline-flex;color:var(--ink-muted);flex:none}
  .os-pg-tplinfo{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}
  .os-pg-tplinfo .os-pg-name{flex:none}
  .os-pg-sub{font-size:12px;color:var(--ink-muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .os-pg-sep{height:1px;background:var(--hair);margin:6px 4px}
  .os-pg-grouplbl{padding:6px 10px 4px;font-size:11px;font-weight:600;letter-spacing:.04em;text-transform:uppercase;color:var(--ink-muted)}
  .os-pg-row.tpl.nested{margin-left:18px}
  .os-pg-empty{padding:22px 14px;text-align:center}
  .os-pg-empty-t{font-size:13px;font-weight:600;color:var(--ink)}
  .os-pg-empty-s{margin-top:3px;font-size:12px;color:var(--ink-muted)}
  .os-pg-back{display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:1px solid var(--hair);font-size:13px;font-weight:600;color:var(--ink);cursor:pointer}
  .os-pg-back:hover{color:var(--brand)}
  .os-pg-back svg{width:16px;height:16px}
  .os-pg-create{display:flex;align-items:center;gap:8px;padding:9px 10px;margin-top:2px;border-top:1px solid var(--hair);color:var(--brand);font-size:13px;font-weight:500;cursor:pointer}
  .os-pg-create:hover{background:var(--brand-50)}
  .os-pg-row.tpl{position:relative}
  .os-pg-kebab{flex:none;display:none;align-items:center;justify-content:center;width:26px;height:26px;border:0;border-radius:6px;background:transparent;color:var(--ink-muted);cursor:pointer}
  .os-pg-row.tpl:hover .os-pg-kebab{display:inline-flex}
  .os-pg-kebab:hover{background:var(--hair);color:var(--ink)}
  .os-pg-menu{position:absolute;top:calc(100% - 4px);right:8px;z-index:5;min-width:150px;background:#fff;border:1px solid var(--hair);border-radius:8px;box-shadow:var(--float-shadow);padding:4px;display:flex;flex-direction:column}
  .os-pg-menu button{display:block;width:100%;text-align:left;padding:7px 10px;border:0;background:transparent;font-size:13px;font-family:inherit;color:var(--ink);border-radius:6px;cursor:pointer}
  .os-pg-menu button:hover{background:var(--panel)}
  .os-pg-menu button.danger{color:#d92d20}
  .os-pg-menu button.danger:hover{background:#fef3f2}
  /* Create-a-template modal fields */
  .os-ct-note{font-size:13px;line-height:1.55;color:var(--ink-muted);margin-bottom:16px}
  .os-ct-field{display:block;margin-bottom:14px}
  .os-ct-field:last-child{margin-bottom:0}
  .os-ct-lbl{display:block;font-size:13px;font-weight:500;color:var(--ink);margin-bottom:6px}
  .os-ct-inwrap,.os-ct-selwrap{position:relative;display:block}
  .os-ct-inwrap input,.os-ct-selwrap select{width:100%;height:36px;border:1px solid var(--ctl);border-radius:8px;font-size:13px;font-family:inherit;color:var(--ink);background:#fff;box-sizing:border-box}
  .os-ct-inwrap input{padding:0 46px 0 12px}
  .os-ct-selwrap select{padding:0 30px 0 12px;-webkit-appearance:none;-moz-appearance:none;appearance:none;cursor:pointer}
  .os-ct-inwrap input:focus,.os-ct-selwrap select:focus{outline:none;border-color:var(--brand);box-shadow:0 0 0 3px var(--brand-50)}
  .os-ct-count{position:absolute;right:10px;top:50%;transform:translateY(-50%);font-size:12px;color:var(--ink-muted)}
  .os-ct-chev{position:absolute;right:11px;top:50%;transform:translateY(-50%);color:var(--ink-muted);pointer-events:none;font-size:11px}
  .os-ct-err{margin:-6px 0 14px;font-size:12.5px;line-height:1.5;color:#d92d20}
  /* Editor-top usage-scope hint (PRD §13) */
  .os-scope-hint{display:flex;align-items:center;gap:8px;padding:8px 16px;background:#fffaeb;border-bottom:1px solid #fde28a;color:#7a5b00;font-size:12.5px;line-height:1.45}
  .os-scope-hint svg{flex:none;width:15px;height:15px;color:#dc9b00}
  /* Upsell / Downsell shared post-purchase offer canvas */
  .ckoffer-wrap{width:100%;margin:0 auto;box-sizing:border-box}
  .ckoffer-main{display:flex;flex-direction:column}
  .ckoffer-policy{width:100%;margin:0 auto;padding:24px 28px 32px;box-sizing:border-box}
  .ckoffer-page.mob .ckoffer-policy{padding:20px var(--ck-mob-pad,18px) 28px}
  .btn[disabled]{opacity:.5;cursor:not-allowed}
  .os-dev{display:inline-flex;align-items:center;gap:0;padding:2px;margin-right:4px;border:0;border-radius:4px;background:#f2f2f3}
  .os-dev button{width:30px;height:28px;border:0;background:transparent;color:#31353c;border-radius:2px;display:inline-flex;align-items:center;justify-content:center;cursor:pointer}
  .os-dev button:hover{color:#111827}
  .os-dev button.active{background:#fff;color:#111827}
  .btn-warn{background:#f59e0b;color:#fff}.btn-warn:hover{background:#e08c08}
  .btn-danger{background:var(--err);color:#fff}.btn-danger:hover{background:#b3401f}
  .os-top .btn[disabled]{opacity:.45;cursor:not-allowed}
  .os-body{flex:1;min-height:0;display:grid;grid-template-columns:300px 1fr 300px;overflow:hidden}
  .os-builder.os-full-preview .os-body{grid-template-columns:1fr}
  .os-builder.os-full-preview .os-left,.os-builder.os-full-preview .os-right{display:none}
  .os-builder.os-full-preview .os-canvas-scroll{padding:12px}
  .os-builder.os-full-preview .os-frame.desktop{max-width:none;box-shadow:none;border-radius:0}
  .os-builder.os-full-preview .os-frame.mobile{max-width:390px}
  .os-builder.os-full-preview .os-sec{cursor:default;outline-color:transparent!important}
  .os-builder.os-full-preview .os-sec-tag{display:none}
  .os-builder.os-full-preview .os-block-sel{outline:none}
  .os-builder.os-buyer-embed{background:#fff;width:100%;max-width:100%;overflow:hidden}
  .os-builder.os-buyer-embed .os-top,.os-builder.os-buyer-embed .os-chrome,.os-builder.os-buyer-embed .os-canvas-bar,.os-builder.os-buyer-embed .os-scope-hint{display:none!important}
  .os-builder.os-buyer-embed .os-body{grid-template-columns:1fr;width:100%;max-width:100%;overflow:hidden}
  .os-builder.os-buyer-embed .os-center{width:100%;max-width:100%;overflow:hidden}
  .os-builder.os-buyer-embed .os-canvas-scroll{padding:0;background:#fff;width:100%;max-width:100%;overflow-x:hidden;overflow-y:auto;display:flex;justify-content:center;align-items:flex-start}
  /* Desktop buyerPreview stays full-bleed; Mobile must keep a real phone width (not viewport 100%). */
  .os-builder.os-buyer-embed .os-frame.desktop{max-width:100%!important;width:100%!important;box-shadow:none;border-radius:0;border:0;margin:0}
  .os-builder.os-buyer-embed .os-frame.mobile{max-width:390px!important;width:100%!important;box-shadow:none;border-radius:0;border:0;margin:0 auto}
  .os-builder.os-buyer-embed .os-sec{cursor:default;outline:none!important}
  .os-builder.os-buyer-embed .os-sec-tag,.os-builder.os-buyer-embed .os-block-sel{display:none!important}
  html.bc-buyer-embed,html.bc-buyer-embed body{width:100%;max-width:100%;overflow-x:hidden;background:#fff;margin:0}
  html.bc-buyer-embed .app-sidebar,
  html.bc-buyer-embed .app-header,
  html.bc-buyer-embed .sidebar-toggle,
  html.bc-buyer-embed .app-body{display:none!important}
  html.bc-buyer-embed #os-builder{display:flex!important;width:100%;max-width:100%}

  /* left tree */
  .os-left{border-right:1px solid var(--hair);display:flex;flex-direction:column;min-height:0;background:#fff;color:#111827;font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;letter-spacing:0}
  .os-left-head{padding:12px 16px;font-size:13px;font-weight:600;color:var(--ink);border-bottom:1px solid var(--hair);flex-shrink:0}
  .os-left-scroll{flex:1;overflow:auto;padding:8px}
  .os-left-scroll.os-ck-tree{padding:0 10px 24px}
  /* Product / Collection template context + Shopify-style preview resource selector. */
  .os-rp-context{padding:4px 4px 12px;margin-bottom:4px;border-bottom:1px solid var(--hair)}
  .os-rp-template{font-size:14px;font-weight:650;color:var(--ink);padding:2px 4px}
  .os-rp-assigned{font-size:12px;color:var(--ink-muted);padding:3px 4px 8px}
  .os-rp-trigger{width:100%;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 9px;background:var(--panel);border:1px solid transparent;border-radius:8px;color:var(--ink);font-family:inherit;cursor:pointer;text-align:left}
  .os-rp-trigger:hover{border-color:var(--ctl)}
  .os-rp-copy{display:flex;flex-direction:column;min-width:0;gap:2px}
  .os-rp-label{font-size:11px;color:var(--ink-muted)}
  .os-rp-name{display:flex;align-items:center;gap:7px;min-width:0;font-size:12.5px;font-weight:550}
  .os-rp-title{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .os-rp-thumb{width:22px;height:22px;flex:none;border-radius:5px;background-size:cover;background-position:center;border:1px solid var(--hair);display:inline-flex;align-items:center;justify-content:center;color:var(--ink-muted)}
  .os-rp-thumb svg{width:14px;height:14px}
  .os-rp-chev{display:inline-flex;flex:none;color:var(--ink-muted)}
  .os-tree-note{font-size:12px;color:var(--ink-muted);line-height:1.55;background:var(--panel);border-radius:8px;padding:9px 11px;margin:4px 4px 10px}
  .os-tree-row{display:flex;align-items:center;gap:9px;padding:8px 8px;border-radius:8px;cursor:pointer;color:#111827;font-size:12px;font-weight:400;line-height:1.3}
  .os-tree-row:hover{background:var(--panel)}
  .os-grp-head{display:flex;align-items:center;gap:8px;height:39px;width:100%;border:0;border-top:.5px solid #e0e1e3;background:transparent;padding:0;color:#111827;font-family:inherit;font-size:13px;font-weight:700;letter-spacing:0;line-height:1.3;text-transform:none;text-align:left;cursor:pointer}
  .os-grp-head:first-child{border-top:0}
  .os-caret{display:inline-flex;color:var(--ink-muted);transition:transform .15s}.os-caret.open{transform:rotate(90deg)}
  .os-row{display:flex;align-items:center;column-gap:8px;row-gap:4px;min-height:39px;padding:0 8px 0 4px;border-radius:4px;cursor:pointer;font-family:inherit;font-size:12px;font-weight:400;line-height:1.3;color:#111827;position:relative;user-select:none}
  .os-row:hover{background:#f2f2f3}
  .os-row.active{background:#121927;color:#fff;font-weight:400}
  .os-row.active .os-tr-ico,.os-row.active .os-row-caret,.os-row.active .os-tr-grip{color:#fff}
  .os-row.hid .os-tr-name{text-decoration:line-through;opacity:.7}
  .os-row.blk{padding-left:28px}
  .os-row-lead{display:inline-flex;align-items:center;gap:4px;flex:0 0 36px;width:36px}
  .os-lead-spacer{width:16px;height:16px;flex:0 0 16px}
  .os-tr-ico{width:16px;height:16px;flex:0 0 16px;color:#121927;display:inline-flex;align-items:center;justify-content:center}
  .os-tr-name{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .os-row-caret{width:16px;height:32px;display:inline-flex;align-items:center;justify-content:center;color:#b7bbbf;transition:transform .15s;flex:0 0 16px}.os-row-caret.open{transform:rotate(90deg)}.os-row-caret.ghost{visibility:hidden}
  .os-tr-acts{display:inline-flex;align-items:center;gap:2px;flex:0 0 46px;justify-content:flex-end;width:46px;opacity:0;pointer-events:none}
  .os-row:hover .os-tr-acts,.os-row.hid .os-tr-acts{opacity:1;pointer-events:auto}
  .os-tr-act{width:22px;height:22px;display:inline-flex;align-items:center;justify-content:center;color:#121927;border-radius:4px;cursor:pointer;background:transparent}
  .os-tr-act:hover{background:rgba(17,24,39,.07)}
  .os-row.active .os-tr-acts .os-tr-act{color:#fff}
  .os-row.active .os-tr-act:hover{background:rgba(255,255,255,.16);color:#fff}
  .os-tr-drag-slot{position:relative;display:inline-flex;width:16px;height:16px;flex:0 0 16px;align-items:center;justify-content:center}
  .os-tr-drag-slot > .os-tr-grip{position:absolute;inset:0;z-index:1;width:16px;height:16px}
  .os-tr-drag-slot > .os-tr-ico{transition:opacity .12s ease}
  .os-row:hover .os-tr-drag-slot > .os-tr-ico{opacity:0}
  .os-tr-grip{width:16px;height:32px;display:inline-flex;align-items:center;justify-content:center;flex:0 0 16px;color:#b7bbbf;cursor:grab;opacity:0}
  .os-tr-grip svg,.os-tr-ico svg,.os-tr-act svg{pointer-events:none}
  .os-row:hover .os-tr-grip{opacity:1}
  .os-tr-lock{display:inline-flex;align-items:center;justify-content:center;flex:0 0 24px;width:24px;color:#c7ccd4}
  .os-tr-lock svg{display:block;width:16px;height:16px}
  .os-row.active .os-tr-lock{color:rgba(255,255,255,.72)}
  .os-tree-add{display:inline-flex;align-items:center;justify-content:flex-start;gap:8px;width:100%;min-height:39px;margin:0;border:0;border-radius:4px;background:transparent;color:#2563eb;padding:0 8px 0 4px;font-size:13px;font-weight:400;line-height:1;cursor:pointer}
  .os-tree-add:hover{background:#f2f3f5;color:#2563eb}
  .os-tree-add svg{width:16px;height:16px;flex:0 0 16px}
  .os-tree-add.sub{margin:0;padding:0 8px 0 48px;font-size:13px}
  .os-row.dragging{opacity:.4}
  .os-row.drop-before::before,.os-row.drop-after::before{content:'';position:absolute;left:8px;right:8px;height:2px;background:var(--brand);border-radius:2px}
  .os-row.drop-before::before{top:-1px}.os-row.drop-after::before{bottom:-1px}

  /* center canvas */
  .os-center{display:flex;flex-direction:column;min-width:0;min-height:0;background:#eef0f3}
  .os-canvas-bar{flex-shrink:0;min-height:31px;padding:6px 14px;font-size:12px;color:var(--ink-muted);background:#f7f8fa;border-bottom:1px solid var(--hair);display:flex;align-items:center;justify-content:space-between;gap:12px;box-sizing:border-box}
  .os-canvas-bar button{display:inline-flex;align-items:center;gap:7px;border:0;background:transparent;color:var(--brand);font:600 11.5px inherit;cursor:pointer;white-space:nowrap}
  .os-canvas-bar kbd{padding:1px 5px;border:1px solid var(--ctl);border-bottom-width:2px;border-radius:4px;background:#fff;color:var(--ink-muted);font:10px ui-monospace,monospace}
  .os-canvas-scroll{flex:1;overflow:auto;padding:20px;display:flex;justify-content:center;align-items:flex-start}
  .os-frame{width:100%;max-width:1080px;background:#fff;box-shadow:0 1px 6px rgba(0,0,0,.08);border-radius:4px;overflow:hidden;transition:max-width .2s}
  .os-frame.mobile{max-width:390px}
  .os-builder:not(.os-buyer-embed) .os-canvas-scroll:has(>.os-frame.desktop){padding:0}
  .os-builder:not(.os-buyer-embed) .os-canvas-scroll>.os-frame.desktop{max-width:none;min-height:100%;display:flex;flex-direction:column;box-shadow:none;border-radius:0}
  .os-builder:not(.os-buyer-embed) .os-frame.desktop>.ckpage{flex:1}
  .os-sec{position:relative;outline:2px solid transparent;outline-offset:-2px;cursor:pointer;transition:outline-color .12s}
  .os-sec:hover:not(.active):not(:has(.os-block-sel)){outline-color:#b9d2ff}
  .os-sec.active,.os-frame [data-block-id].os-block-sel[data-blabel]{outline-color:var(--brand)}
  .ckoffer-page.mob .ckoffer-main>.os-sec:has(>.ckop){margin-inline:calc(0px - var(--offer-content-inset));padding-inline:var(--offer-content-inset);box-sizing:border-box}
  .os-sec-tag,.os-frame [data-block-id][data-blabel]::before{position:absolute;top:0;left:0;z-index:4;background:var(--brand);color:#fff;font-size:10px;line-height:16px;font-weight:600;padding:2px 7px;border-bottom-right-radius:6px;opacity:0;pointer-events:none;transition:opacity .12s;letter-spacing:.02em}
  .os-sec:hover .os-sec-tag,.os-sec.active .os-sec-tag{opacity:1}
  .os-sec:has(.os-block-sel) .os-sec-tag,.os-sec:has([data-block-id][data-blabel]:hover) .os-sec-tag{opacity:0}
  .os-transhdr{position:relative}
  .os-transhdr>.os-sec-overlay{position:absolute;top:0;left:0;right:0;z-index:6}
  .os-block-sel{outline:2px solid var(--brand);outline-offset:-2px}
  .os-frame [data-block-id][data-blabel]{position:relative;overflow:visible;outline:2px solid transparent;outline-offset:-2px;cursor:pointer;transition:outline-color .12s}
  .os-frame [data-block-id][data-blabel]:hover:not(.os-block-sel){outline-color:#b9d2ff}
  .os-frame [data-block-id][data-blabel]::before{content:attr(data-blabel);box-sizing:border-box;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .os-frame [data-block-id][data-blabel]:hover::before,
  .os-frame [data-block-id][data-blabel].os-block-sel::before{opacity:1}
  .os-builder.os-controls-off .os-frame .os-sec,
  .os-builder.os-controls-off .os-frame .os-sec:hover,
  .os-builder.os-controls-off .os-frame .os-sec.active{outline-color:transparent!important;cursor:default}
  .os-builder.os-controls-off .os-frame .os-sec-tag,
  .os-builder.os-controls-off .os-frame [data-block-id][data-blabel]::before{display:none!important;opacity:0!important}
  .os-builder.os-controls-off .os-frame [data-block-id][data-blabel],
  .os-builder.os-controls-off .os-frame [data-block-id][data-blabel]:hover,
  .os-builder.os-controls-off .os-frame .os-block-sel{outline:none!important;outline-color:transparent!important;background:transparent!important;cursor:default}
  .os-top-icon.os-inspector-toggle.active{background:#F3F4F6;color:var(--brand)}
  .os-builder.os-full-preview .os-frame [data-block-id][data-blabel]{outline:none!important}
  .os-builder.os-full-preview .os-frame [data-block-id][data-blabel]::before{display:none}
  .os-empty-canvas{padding:64px 20px;text-align:center;color:#9aa3b0;font-size:13px;line-height:1.7}
  .os-render-err{margin:8px;padding:14px;background:#fff4f2;color:#b3401f;font-size:12.5px;border:1px solid #f3c9c0;border-radius:8px}

  /* right panel */
  .os-right{border-left:1px solid var(--hair);display:flex;flex-direction:column;min-height:0;background:#fff;font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;font-size:12px}
  .os-right-head{display:flex;align-items:flex-start;justify-content:space-between;gap:3px;padding:16px 0;margin:0 10px;border-bottom:1px solid #e0e1e3;background:#fff;flex-shrink:0}
  .os-rh-title{min-width:0;color:#111827;font-size:13px;font-weight:700;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .os-rh-ico{width:32px;height:32px;flex:none;border-radius:8px;background:var(--panel);display:grid;place-items:center;color:var(--ink-muted)}
  .os-rh-sub{font-size:12px;color:var(--ink-muted);margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .os-expall{margin-left:auto;font-size:12.5px;color:var(--brand);border:0;background:none;cursor:pointer}
  .os-right-scroll{flex:1;overflow:auto;padding:16px 10px 24px}
  .os-empty-right{padding:28px 22px;text-align:center;color:#9aa3b0;font-size:13px;line-height:1.7}
  .os-remove{display:flex;align-items:center;justify-content:center;gap:6px;width:100%;height:36px;margin-top:14px;border:1px solid #f3c9c0;border-radius:8px;background:#fff;color:var(--err);font-size:13px;font-weight:500;cursor:pointer}
  .os-remove:hover{background:#fef4f2}

  /* fields */
  .os-fld{margin-bottom:12px}
  .os-quad{display:grid;grid-template-columns:1fr 1fr;gap:12px 12px;margin-bottom:12px}
  .os-quad > .os-fld{margin-bottom:0}
  .os-fld-row{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;column-gap:14px;min-height:32px}
  .os-fld > .os-fld-row{margin-bottom:0}
  .os-finline{margin-left:8px;font-size:12px;font-weight:400;color:#8a93a1;line-height:1.4}
  .os-fld-stack .os-input,.os-fld-stack .bs-richtext,.os-fld-stack .os-ta{width:100%;min-width:0;box-sizing:border-box}
  .os-flabel{display:flex;align-items:center;font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;font-size:12px;font-weight:400;line-height:1.3;color:#111827;margin-bottom:6px}
  .os-fld-row .os-flabel{margin-bottom:0}
  .os-req{color:var(--err);margin-left:2px}
  .os-fval{margin-left:auto;font-size:11px;color:var(--ink-muted);font-variant-numeric:tabular-nums}
  .os-ferr{font-size:12px;color:#c02020;margin-top:4px;line-height:1.5}
  .os-fhint{font-size:12px;color:#8a93a1;margin-top:4px;line-height:1.5}
  /* Section dividers — inset hairline between groups (Upsell.com Timer rail).
     Panel head already draws the top rule; do not stack another on the first sub / after tip. */
  .os-sub{font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;font-size:11px;font-weight:700;letter-spacing:0;line-height:1.3;text-transform:uppercase;color:#9ca3af;margin:16px 0 8px;padding:12px 0 0;border:0;border-top:1px solid #e1e3e5}
  .os-right-scroll > .os-sub:first-child,
  .os-right-scroll > .os-info + .os-sub{
    margin-top:0;padding-top:0;border-top:0
  }
  .os-info{font-size:12px;color:#8a93a1;line-height:1.55;background:var(--panel);border-radius:8px;padding:9px 11px;margin:0 0 12px}
  /* Flat schemas (no section subs): inset rule between each top-level setting. */
  .os-right-scroll.os-flat-fields > .os-fld + .os-fld,
  .os-right-scroll.os-flat-fields > .os-fld + .os-quad,
  .os-right-scroll.os-flat-fields > .os-quad + .os-fld,
  .os-right-scroll.os-flat-fields > .os-fld-row + .os-fld,
  .os-right-scroll.os-flat-fields > .os-fld + .os-fld-row{
    margin-top:12px;padding-top:12px;border-top:1px solid #e1e3e5
  }
  .os-align-tag{display:inline-flex;align-items:center;justify-content:center;flex:none;height:16px;padding:0 7px;border-radius:999px;background:#22c55e;color:#fff;font-size:10px;font-weight:700;letter-spacing:.02em;line-height:1;margin-left:6px;vertical-align:middle}
  .os-align-tag.os-align-new{background:#22c55e}
  .os-align-tag.os-align-update{background:#2563eb}
  .os-flabel .os-align-tag,.os-sub .os-align-tag{margin-left:8px}
  .os-input{width:100%;height:34px;padding:0 10px;border:1px solid var(--ctl);border-radius:8px;font-size:12px;color:var(--ink);background:#fff;font-family:inherit}
  .os-num-unit{display:flex;align-items:center;width:100%;height:32px;overflow:hidden;border:1px solid var(--ctl);border-radius:4px;background:#fff;padding:0 0 0 8px;box-sizing:border-box}
  .os-num-arrows{display:grid;align-self:stretch;margin-left:6px}.os-num-arrows button{width:22px;padding:0;border:0;border-left:1px solid var(--ctl);background:#fff;font-size:11px;line-height:1;cursor:pointer}.os-num-arrows button:disabled{opacity:.4;cursor:default}
  .os-num-unit:focus-within{border-color:var(--brand)}
  .os-num-unit .os-input{flex:1;width:auto;min-width:0;height:32px;border:0;border-radius:0;padding:0;background:transparent;box-shadow:none}
  .os-num-unit .os-input:focus{outline:none;border:0;box-shadow:none}
  .os-num-unit .os-input::-webkit-outer-spin-button,.os-num-unit .os-input::-webkit-inner-spin-button{margin:0;-webkit-appearance:none}
  .os-num-unit .os-input{-moz-appearance:textfield;appearance:textfield}
  .os-num-unit-s{flex:none;padding-left:8px;font-size:12px;line-height:1;color:#9ca3af;white-space:nowrap}
  .os-text-unit .os-num-unit-s{padding-right:10px}
  .os-input:focus{outline:none;border-color:var(--brand)}
  .os-ta{height:auto;min-height:72px;padding:8px 10px;line-height:1.5;resize:vertical}.os-ta.mono{font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;font-size:13px}
  os-enum-field{display:block;position:relative;min-width:0;max-width:100%}
  .os-enum-slot{width:100%;overflow:clip}
  os-enum-field[data-mode="dropdown"]>.os-enum-slot{position:absolute;inset:0 0 auto;height:0;visibility:hidden}
  os-enum-field[data-mode="segmented"]>.os-select{display:none}
  .os-select{box-sizing:border-box;width:100%;min-width:0;height:32px;padding:0 12px;border:1px solid var(--ctl);border-radius:4px;font-size:12px;color:var(--ink);background:#fff;font-family:inherit;cursor:pointer;text-overflow:ellipsis}
  .os-select:focus{outline:none;border-color:var(--brand)}
  .os-seg2{box-sizing:border-box;display:flex;min-width:100%;width:max-content;height:32px;background:#f2f2f3;border-radius:4px;padding:2px}
  .os-seg2 button{flex:1 0 auto;height:28px;border:0;background:none;font-size:12px;font-weight:400;color:var(--ink-body);padding:2px 12px;border-radius:4px;cursor:pointer;font-family:inherit;white-space:nowrap}
  .os-seg2 button:focus-visible{outline:2px solid var(--brand);outline-offset:-2px}
  .os-seg2 button.on{background:#fff;color:var(--ink);box-shadow:0 1px 2px rgba(0,0,0,.12)}
  .os-tg{width:28px;min-height:16px;height:16px;border:0;border-radius:2px;padding:2px;background:#e0e1e3;box-shadow:none;cursor:pointer;flex:none;position:relative;box-sizing:border-box}
  input.os-tg{appearance:none;margin:0}
  .os-tg:checked{background:#121927}
  .os-tg:before{content:"";display:block;width:12px;height:12px;border-radius:2px;background:#fff;transition:transform .14s ease}
  .os-tg:checked:before{transform:translateX(12px)}
  .os-tg:focus-visible,.os-sw:focus-within{outline:2px solid #121927;outline-offset:2px}
  .os-range-row{display:grid;grid-template-columns:minmax(0,1fr) minmax(64px,64px);gap:12px;align-items:center;min-height:32px}
  .os-range{appearance:none;-webkit-appearance:none;width:100%;min-height:6px;height:6px;border:0;border-radius:10px;padding:0;background:transparent;box-shadow:none;cursor:pointer}
  .os-range::-webkit-slider-runnable-track{height:6px;border-radius:10px;background:linear-gradient(to right,#121927 0 var(--os-range-percent,0%),#f2f2f3 var(--os-range-percent,0%) 100%)}
  .os-range::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;width:16px;height:16px;margin-top:-5px;border:4px solid #121927;border-radius:8px;background:#fff}
  .os-range::-moz-range-track{height:6px;border-radius:10px;background:#f2f2f3}
  .os-range::-moz-range-progress{height:6px;border-radius:10px;background:#121927}
  .os-range::-moz-range-thumb{width:8px;height:8px;border:4px solid #121927;border-radius:8px;background:#fff}
  .os-range-num{display:flex;align-items:center;width:100%;min-height:32px;height:32px;overflow:hidden;border:1px solid #e0e1e3;border-radius:4px;background:#fff;padding:0 8px}
  .os-range-num:focus-within{border-color:#121927;box-shadow:0 0 0 2px rgba(18,25,39,.12)}
  .os-range-num-in{appearance:textfield;-moz-appearance:textfield;flex:1 1 auto;width:0;min-width:0;min-height:auto;height:30px;border:0;border-radius:0;background:transparent;padding:0;text-align:left;box-shadow:none;font:inherit;font-size:12px;color:#111827;outline:none}
  .os-range-num-in::-webkit-outer-spin-button,.os-range-num-in::-webkit-inner-spin-button{margin:0;-webkit-appearance:none}
  .os-range-num span{flex:0 0 auto;padding-left:6px;color:#9ca3af;font-size:11px;line-height:1}
  .os-color-wrap{display:flex;align-items:center;gap:8px;min-width:0;max-width:100%;width:100%}
  .os-color{display:flex;align-items:center;gap:8px;flex:1;min-width:0}
  .os-sw{width:32px;height:32px;border-radius:8px;border:1px solid var(--ctl);cursor:pointer;flex:none;position:relative;overflow:hidden}
  .os-sw input[type=color]{position:absolute;inset:0;opacity:0;cursor:pointer;border:0;padding:0}
  .os-sw.tsp{background:conic-gradient(#ccc 25%,#fff 0 50%,#ccc 0 75%,#fff 0)50%/12px 12px}
  .os-hex{flex:1 1 0;min-width:0;height:32px;border:1px solid var(--ctl);border-radius:8px;padding:0 8px;background:#fff;font-size:12px;font-family:inherit;color:var(--ink);box-sizing:border-box}
  .os-hex:focus{outline:none;border-color:var(--brand)}
  .os-tbtn{width:32px;height:32px;border:1px solid var(--ctl);border-radius:8px;background:#fff;color:var(--ink-muted);font-size:12px;font-weight:700;cursor:pointer;flex:none}
  .os-tbtn.on{border-color:var(--brand);color:var(--brand);background:var(--brand-50)}
  .os-color-wrap .os-sw,.os-color-wrap .os-hex,.os-color-wrap .os-tbtn{box-sizing:border-box;border-radius:4px}
  .os-ninh{display:flex;align-items:center;gap:8px}.os-ninh .os-input{flex:1}.os-ninh .os-tbtn{width:auto;padding:0 10px;font-size:12px;font-weight:600}
  .os-imgdrop{display:flex;align-items:center;gap:20px;width:100%;min-height:90px;border:1px dashed #e0e1e3;border-radius:4px;background:#f2f2f3;color:#9ca3af;padding:16px 20px;text-align:left;cursor:pointer;font-family:inherit}
  .os-imgdrop:hover,.os-imgdrop.drag{border-color:#121927;background:#f2f3f5}
  .os-sf-backdrop{z-index:280}
  .os-imgdrop-ico{display:inline-flex;align-items:center;justify-content:center;flex:0 0 auto;width:24px;height:24px;color:#9ca3af}
  .os-imgdrop-ico svg{display:block;width:24px;height:20px}
  .os-imgdrop span{display:grid;gap:2px;min-width:0}
  .os-imgdrop strong{color:#111827;font-size:12px;font-weight:400;line-height:1.3}
  .os-imgdrop em{color:#9ca3af;font-size:12px;font-style:normal;font-weight:400;line-height:1}
  .os-imgset{position:relative;display:flex;align-items:center;gap:12px;width:100%;min-width:0;height:90px;border-radius:4px;background:#f2f2f3;padding:8px}
  .os-imgset-pick{display:flex;align-items:center;gap:8px;flex:1 1 100%;width:100%;min-width:0;height:100%;border:0;border-radius:2px;background:transparent;padding:0;text-align:left;cursor:pointer;font-family:inherit}
  .os-imgset-prev{flex:0 0 99px;width:99px;height:74px;overflow:hidden;border-radius:2px;background:#e0e1e3;background-size:cover;background-position:center}
  .os-imgset-meta{display:flex;flex:1 1 auto;flex-direction:column;justify-content:space-between;align-self:stretch;min-width:0;padding:2px 0}
  .os-imgset-meta strong{width:100%;overflow:hidden;color:#111827;font-size:12px;font-weight:400;line-height:1.3;text-overflow:ellipsis;white-space:nowrap}
  .os-imgset-meta span{color:#111827;font-size:12px;font-weight:400;line-height:1}
  .os-imgset-pick:hover .os-imgset-meta strong,.os-imgset-pick:hover .os-imgset-meta span{color:#121927}
  .os-imglink{border:0;background:none;padding:0;font-size:12px;font-weight:400;color:var(--brand);cursor:pointer;font-family:inherit}
  .os-imglink.danger{position:absolute;right:8px;bottom:6px;color:#dc2626}
  .os-imglink.danger:hover{color:#b91c1c}
  /* inline resource picker popover */
  .pop-layer .os-pkpop{pointer-events:auto}
  .os-pkpop{position:fixed;z-index:81;display:flex;flex-direction:column;background:#fff;border:1px solid var(--hair);border-radius:10px;box-shadow:var(--float-shadow);overflow:hidden;max-height:340px}
  .os-pkpop-search{display:flex;align-items:center;gap:8px;margin:10px;padding:0 10px;height:34px;border:1px solid var(--ctl);border-radius:8px;background:#fff;flex:none}
  .os-pkpop-ico{color:var(--ink-muted);display:inline-flex;flex:none}
  .os-pkpop-search input{flex:1;border:0;outline:0;background:transparent;font-size:13px;color:var(--ink);font-family:inherit}
  .os-pkpop-list{flex:1;min-height:0;overflow:auto;padding:2px 10px 6px}
  .os-pkpop-list .os-pk-row{padding:8px 6px;border-radius:8px;border-bottom:0}
  .os-pkpop-list .os-pk-row:hover{background:var(--panel)}
  .os-pkpop-list .os-pk-row.on{background:var(--brand-50)}
  .os-pkpop-list .os-pk-row.disabled{opacity:.55;cursor:not-allowed}
  .os-vpkpop{max-height:min(520px,calc(100vh - 80px))}
  .os-vpkpop .os-pkpop-list{padding:0}
  .os-vpk-product{border-bottom:1px solid var(--hair);background:#fff}.os-vpk-product.on{background:#f7f7f8}.os-vpk-product.disabled{opacity:.6}
  .os-vpk-product-row{display:flex;align-items:center;gap:9px;min-height:56px;padding:4px 12px}
  .os-vpk-product-main{display:flex;align-items:center;gap:10px;min-width:0;flex:1;cursor:pointer}.os-vpk-product-main>input,.os-vpk-variant>input{width:16px;height:16px;accent-color:var(--brand);flex:none}
  .os-vpk-product-copy{display:flex;min-width:0;flex:1;flex-direction:column;gap:2px}.os-vpk-product-copy strong{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--ink);font-size:12.5px}.os-vpk-product-copy small{color:var(--ink-muted);font-size:10.5px}
  .os-vpk-product-price{font-size:12px;color:var(--ink);flex:none}.os-vpk-status{padding:3px 8px;border-radius:999px;background:#fde1b5;color:#77511c;font-size:10px;font-weight:700;text-transform:uppercase}
  .os-vpk-expand{display:grid;place-items:center;width:24px;height:24px;padding:0;border:0;background:transparent;color:var(--ink-muted);cursor:pointer;transition:transform .15s}.os-vpk-expand.open{transform:rotate(90deg)}
  .os-vpk-variants{margin:0 12px 0 44px;border-top:1px solid var(--hair)}
  .os-vpk-variant{display:flex;align-items:center;gap:9px;min-height:54px;padding:4px 0;border-bottom:1px solid var(--hair);cursor:pointer}.os-vpk-variant:last-child{border-bottom:0}.os-vpk-variant.disabled{opacity:.55;cursor:not-allowed}
  .os-vpk-vthumb{width:38px;height:38px;border-radius:6px;background:var(--panel) center/cover no-repeat;flex:none}.os-vpk-vname{min-width:0;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--ink);font-size:12.5px;font-weight:600}.os-vpk-vprice{color:var(--ink);font-size:12px;flex:none}
  .os-pkpop-foot{flex:none;display:flex;justify-content:flex-end;padding:8px 10px;border-top:1px solid var(--hair)}
  .os-pkpop-foot .btn{height:32px;padding:0 16px}
  /* Template preview resource picker: All / Assigned + search + paged resource list. */
  .os-rspop{max-height:min(560px,calc(100vh - 80px))}
  .os-rs-tabs{display:flex;gap:2px;margin:10px 10px 0;padding:3px;background:var(--panel);border-radius:8px;flex:none}
  .os-rs-tabs button{flex:1;height:29px;border:0;border-radius:6px;background:transparent;color:var(--ink-body);font-family:inherit;font-size:12px;font-weight:500;cursor:pointer}
  .os-rs-tabs button.on{background:#fff;color:var(--ink);box-shadow:0 1px 2px rgba(0,0,0,.12)}
  .os-rs-search{margin-top:8px}
  .os-rs-list{flex:1;min-height:0;overflow:auto;padding:0 10px 8px}
  .os-rs-row{width:100%;display:flex;align-items:center;gap:9px;padding:6px;border:0;border-radius:8px;background:#fff;color:var(--ink);font-family:inherit;text-align:left;cursor:pointer}
  .os-rs-row:hover{background:var(--panel)}
  .os-rs-row.on{background:#eceef2}
  .os-rs-thumb{width:34px;height:34px;flex:none;border-radius:7px;background-size:cover;background-position:center;border:1px solid var(--hair);display:inline-flex;align-items:center;justify-content:center;color:var(--ink-muted)}
  .os-rs-thumb svg{width:17px;height:17px}
  .os-rs-copy{display:flex;align-items:center;gap:8px;min-width:0;flex:1}
  .os-rs-name{min-width:0;font-size:13px;line-height:1.35;overflow:hidden;text-overflow:ellipsis}
  .os-resource-status{display:inline-flex;align-items:center;flex:none;padding:2px 7px;border-radius:999px;background:#e3e3e3;color:#303030;font-size:10.5px;font-weight:650;line-height:1.35}
  .os-rs-more,.os-rs-create{width:100%;display:flex;align-items:center;gap:9px;border:0;background:#fff;color:var(--brand);font-family:inherit;font-size:13px;cursor:pointer;text-align:left}
  .os-rs-more{padding:10px 8px}.os-rs-more svg{transform:rotate(0deg)}
  .os-rs-create{flex:none;padding:12px 14px;border-top:1px solid var(--hair)}
  .os-rs-empty{padding:28px 12px;text-align:center;color:var(--ink-muted);font-size:12.5px;line-height:1.45}
  .os-picker{width:100%;display:flex;align-items:center;justify-content:space-between;gap:8px;height:34px;padding:0 10px;border:1px solid var(--ctl);border-radius:8px;background:#fff;font-size:12px;color:var(--ink);cursor:pointer;font-family:inherit}
  .os-picker:hover{border-color:var(--brand)}.os-picker span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .os-oplist,.os-mappings{display:flex;flex-direction:column;gap:8px}
  .os-op-rows{display:flex;flex-direction:column;border:1px solid var(--hair);border-radius:8px;overflow:hidden;background:#fff}
  .os-op-row{display:flex;align-items:center;gap:9px;min-height:48px;padding:6px 8px;border-bottom:1px solid var(--hair);background:#fff}
  .os-op-row:last-child{border-bottom:0}.os-op-row.dragging{opacity:.45}
  .os-op-thumb{width:34px;height:34px;flex:none;border:1px solid var(--hair);border-radius:6px;background:var(--panel) center/cover no-repeat}
  .os-op-copy{display:flex;flex:1;min-width:0;flex-direction:column;gap:1px}
  .os-op-copy strong{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12.5px;font-weight:600}
  .os-op-copy small{color:var(--ink-muted);font-size:10.5px}.os-op-copy small:first-letter{text-transform:uppercase}
  .os-op-remove{width:24px;height:24px;border:0;border-radius:5px;background:transparent;color:var(--ink-muted);font-size:18px;line-height:1;cursor:pointer}
  .os-op-remove:hover{background:#f7e9e7;color:#b3261e}
  .os-op-grip,.os-map-grip{display:inline-flex;flex:none;color:var(--ink-muted);cursor:grab}
  .os-op-empty,.os-map-empty{padding:10px;border:1px dashed var(--ctl);border-radius:8px;color:var(--ink-muted);font-size:11.5px;line-height:1.4}
  .os-op-select,.os-map-action{align-self:flex-start;height:32px;padding:0 12px;border:1px solid var(--ctl);border-radius:7px;background:#fff;color:var(--ink);font-family:inherit;font-size:12px;font-weight:600;cursor:pointer}
  .os-op-select:hover,.os-map-action:hover{border-color:var(--brand);color:var(--brand)}
  .os-op-select-plus{display:inline-flex;align-items:center;gap:6px;border-color:#2563eb;color:#2563eb;background:#fff}
  .os-op-select-plus:hover{border-color:#1d4ed8;color:#1d4ed8;background:#eff6ff}
  .os-op-select-plus svg{width:14px;height:14px;flex:none}
  .os-map-card{display:flex;flex-direction:column;gap:7px;padding:10px;border:1px solid var(--hair);border-radius:9px;background:#fff}
  .os-map-head{display:flex;align-items:center;gap:7px;padding-bottom:7px;border-bottom:1px solid var(--hair);cursor:grab}
  .os-map-head strong{flex:1;font-size:12.5px}.os-map-head button{border:0;background:none;color:#b3261e;font-family:inherit;font-size:11px;cursor:pointer}
  .os-map-label{margin-top:3px;color:var(--ink-muted);font-size:10.5px;font-weight:650;text-transform:uppercase;letter-spacing:.03em}
  .os-map-purchased .os-op-row{border:1px solid var(--hair);border-radius:8px}.os-map-action{height:29px}
  .os-map-error{padding:6px 8px;border-radius:6px;background:#fff2f0;color:#9d241d;font-size:10.5px;line-height:1.35}
  .os-colsel{display:flex;flex-direction:column}
  .os-colsel-btn{align-self:flex-start;height:32px;padding:0 16px;border:1px solid var(--ctl);border-radius:8px;background:var(--panel);color:var(--ink);font-size:13px;font-weight:600;cursor:pointer;font-family:inherit}
  .os-colsel-btn:hover{background:#eceef2}
  .os-colsel-list{border:1px solid var(--ctl);border-radius:8px;overflow:hidden}
  .os-colsel-row{display:flex;align-items:center;gap:9px;padding:8px 10px;background:#fff;border-bottom:1px solid var(--hair);font-size:13px;color:var(--ink)}
  .os-colsel-row:last-child{border-bottom:0}
  .os-colsel-row.os-colsel-dragging{opacity:.45}
  .os-colsel-row.os-colsel-over{box-shadow:inset 0 2px 0 var(--brand)}
  .os-colsel-ico{color:var(--ink-muted);display:inline-flex;flex:none}
  .os-colsel-name{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-decoration:underline;text-underline-offset:2px;text-decoration-color:#cbd2db}
  .os-colsel-grip{color:#c4cad3;display:inline-flex;flex:none;cursor:grab}
  .os-colsel-change{align-self:stretch;margin-top:-1px;height:34px;border:1px solid var(--ctl);border-top:0;border-radius:0 0 8px 8px;background:var(--panel);color:var(--ink);font-size:13px;font-weight:600;cursor:pointer;font-family:inherit}
  .os-colsel-change:hover{background:#eceef2}
  .os-pk-search{display:flex;align-items:center;gap:8px;margin:10px 14px 0;padding:0 10px;height:36px;border:1px solid var(--ctl);border-radius:8px;background:#fff}
  .os-pk-search-ico{color:var(--ink-muted);display:inline-flex;flex:none}
  .os-pk-search input{flex:1;border:0;outline:0;background:transparent;font-size:13px;color:var(--ink);font-family:inherit}
  .os-pk-empty{padding:24px 8px;text-align:center;font-size:13px;color:var(--ink-muted)}

  /* settings groups */
  .os-set-grp{border:1px solid var(--hair);border-radius:8px;margin-bottom:8px;overflow:hidden}
  .os-set-head{display:flex;align-items:center;gap:8px;padding:10px;cursor:pointer}
  .os-set-grp.open .os-set-head{background:var(--panel)}
  .os-set-h-txt{flex:1;min-width:0}
  .os-set-name{font-size:13px;font-weight:600;color:var(--ink)}
  .os-set-desc{font-size:11.5px;color:var(--ink-muted);margin-top:1px}
  .os-set-n{font-size:11px;color:var(--ink-muted);flex:none}
  .os-set-body{padding:8px 10px 10px}

  /* add-section popover */
  .os-addpop{position:fixed;z-index:61;background:#fff;border:1px solid var(--hair);border-radius:12px;box-shadow:var(--float-shadow);display:flex;flex-direction:column;overflow:hidden;pointer-events:auto;max-height:min(560px,calc(100vh - 72px))}
  .os-addpop-search{padding:12px;border-bottom:1px solid var(--hair);flex:none}
  .os-addpop-body{flex:1;min-height:0;display:grid;grid-template-columns:minmax(0,42%) minmax(0,58%);overflow:hidden}
  .os-addpop-list{overflow:auto;padding:8px;border-right:1px solid var(--hair);background:#fff}
  .os-addpop-prev{padding:28px 24px 20px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;overflow:auto;background:#f1f1f1;min-width:0}
  .os-addgrp{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.04em;color:#9aa3b0;padding:10px 6px 4px}
  .os-addrow{display:flex;align-items:center;gap:10px;padding:8px;border-radius:8px;cursor:pointer}
  .os-addrow:hover,.os-addrow.hover{background:var(--panel)}.os-addrow.soon{opacity:.55;cursor:default}
  .os-add-ico{width:30px;height:30px;flex:none;border-radius:7px;background:var(--panel);display:grid;place-items:center;color:var(--ink-muted)}
  .os-add-name{font-size:13px;font-weight:600;color:var(--ink)}
  .os-add-desc{font-size:11.5px;color:var(--ink-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .os-add-zone{font-size:11px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:var(--ink-muted);padding:10px 8px 4px}
  .os-add-zone:first-child{padding-top:4px}
  .os-soon{font-size:10px;color:#9aa3b0;border:1px solid var(--hair);border-radius:4px;padding:0 4px;margin-left:4px;font-weight:500}
  .os-onpage{font-size:10px;color:#4a5d6c;border:1px solid #c8d4dc;border-radius:4px;padding:0 4px;margin-left:4px;font-weight:500;background:#f4f8fa}
  .os-addprev-art{width:100%;min-height:160px;border-radius:8px;display:grid;place-items:center;color:#c4cad3}
  .os-addprev-art svg{width:34px;height:34px}
  .os-addprev-name{font-size:15px;font-weight:600;color:var(--ink)}
  .os-addprev-desc{font-size:12.5px;color:var(--ink-body);line-height:1.5}
  .os-soon-note{font-size:12px;color:var(--ink-muted)}
  .os-addprev-hint{margin-top:auto;font-size:11px;color:var(--ink-muted);line-height:1.5;border-top:1px dashed var(--hair);padding-top:10px}
  .os-addpop-foot{display:flex;align-items:center;justify-content:space-between;padding:10px 12px;border-top:1px solid var(--hair);font-size:11.5px;color:var(--ink-muted)}

  /* resource picker rows */
  .os-pk-row{display:flex;align-items:center;gap:10px;padding:9px 4px;border-bottom:1px solid var(--hair);cursor:pointer;font-size:13.5px;color:var(--ink-body)}
  .os-pk-row input{accent-color:var(--brand);width:16px;height:16px;flex:none}
  .os-pk-thumb{width:40px;height:40px;border-radius:6px;background-size:cover;background-position:center;background-color:var(--panel);flex:none}
  .os-pk-thumb.gen{display:grid;place-items:center;color:var(--ink-muted)}
  .os-pk-name{flex:1;min-width:0}

  /* publish issues */
  .os-issues{display:flex;flex-direction:column;gap:8px;max-height:340px;overflow:auto}
  .os-issue{display:flex;gap:8px;font-size:13px;color:var(--ink-body);line-height:1.5}
  .os-issue-w{font-weight:600;color:var(--ink);flex:none}

  /* Merchant buyer preview */
  .os-preview-shell{position:fixed;inset:0;z-index:500;display:flex;flex-direction:column;background:#fff;color:var(--ink);font-family:Inter,system-ui,-apple-system,"Segoe UI",sans-serif}
  .os-preview-stage{position:relative;z-index:1;isolation:isolate;flex:1;min-height:0;overflow:auto;padding:0;background:#fff}
  .os-preview-frame,.os-preview-frame.mobile,.os-preview-frame.desktop{width:100%;max-width:none;min-height:100%;background:#fff;box-shadow:none;border-radius:0;overflow:hidden}
  .os-preview-shell .os-sec{cursor:default;outline:none!important}
  .os-preview-shell .os-sec-tag{display:none}
  .os-preview-shell .os-block-sel{outline:none}
  .os-preview-bar{position:relative;z-index:5;min-height:48px;padding:6px 8px;box-sizing:border-box;display:flex;align-items:center;justify-content:space-between;gap:18px;flex:none;background:#181818;color:#f4f4f4;border-top:1px solid #2e2e2e;box-shadow:0 -2px 12px rgba(0,0,0,.12)}
  .os-preview-bar-left,.os-preview-bar-actions{display:flex;align-items:center;min-width:0}
  .os-preview-bar-left{gap:8px;overflow:hidden}
  .os-preview-brand{width:24px;height:24px;display:grid;place-items:center;flex:none;border-radius:6px;background:#f4f4f4;color:#161616;font-size:13px;font-weight:800;line-height:1}
  .os-preview-bar-theme{max-width:min(320px,35vw);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#e9e9e9;font-size:12px;font-weight:550}
  .os-preview-bar-status{flex:none;padding:2px 6px;border-radius:5px;font-size:10px;font-weight:700;line-height:1.4}
  .os-preview-bar-status.draft{background:#173f59;color:#80cbf2}
  .os-preview-bar-status.published{background:#173f31;color:#8ed9b6}
  .os-preview-bar-actions{justify-content:flex-end;gap:5px;flex:none}
  .os-preview-bar-icon{width:32px;height:32px;padding:0;border:0;border-radius:8px;background:transparent;color:#d5d5d5;display:grid;place-items:center;cursor:pointer}
  .os-preview-bar-icon:hover,.os-preview-bar-icon[aria-expanded="true"]{background:#303030;color:#fff}
  .os-preview-bar-icon:focus-visible,.os-preview-limits-trigger:focus-visible,.os-preview-edit:focus-visible,.os-preview-menu button:focus-visible,.os-preview-bar-reveal:focus-visible{outline:2px solid #63a8ff;outline-offset:2px}
  .os-preview-bar-icon[disabled]{opacity:.4;cursor:not-allowed}
  .os-preview-limits-trigger{height:32px;padding:0 10px;border:0;border-radius:8px;background:transparent;color:#d5d5d5;display:flex;align-items:center;gap:7px;font:600 11px inherit;cursor:pointer}
  .os-preview-limits-trigger:hover,.os-preview-limits-trigger[aria-expanded="true"]{background:#303030;color:#fff}
  .os-preview-limits-panel{position:absolute;right:72px;bottom:calc(100% + 8px);width:min(390px,calc(100vw - 24px));padding:16px;background:#fff;border:1px solid #dedede;border-radius:12px;box-shadow:0 12px 36px rgba(0,0,0,.24);box-sizing:border-box;color:#242424}
  .os-preview-limits-panel[hidden]{display:none}
  .os-preview-limits-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}
  .os-preview-limits-head>div{display:flex;align-items:flex-start;gap:10px}.os-preview-limits-head>div>svg{width:18px;height:18px;margin-top:2px;color:#3f5368}
  .os-preview-limits-head strong{display:block;font-size:14px}.os-preview-limits-head span{display:block;margin-top:2px;color:#748091;font-size:11px}
  .os-preview-limits-head button{width:28px;height:28px;padding:0;border:0;border-radius:6px;background:transparent;color:#667085;display:grid;place-items:center;cursor:pointer}
  .os-preview-limits-head button:hover{background:#f0f2f5}.os-preview-limits-head button svg{width:14px;height:14px}
  .os-preview-limits-group{margin-top:14px;padding:12px;border-radius:9px;background:#f5f7f9}
  .os-preview-limits-group>strong{font-size:11px;text-transform:uppercase;letter-spacing:.05em;color:#3e4c5d}
  .os-preview-limits-group ul{margin:8px 0 0;padding:0;list-style:none;display:flex;flex-direction:column;gap:6px}
  .os-preview-limits-group li{display:flex;align-items:flex-start;gap:7px;color:#525e6c;font-size:11.5px;line-height:1.45}
  .os-preview-limits-group li span{color:#23845a;font-weight:800}.os-preview-limits-group.blocked li span{color:#a0443a}
  .os-preview-limits-panel>p{margin:12px 2px 0;color:#7a8491;font-size:10.5px;line-height:1.45}
  .os-preview-more-wrap{position:relative;display:flex}
  .os-preview-menu{position:absolute;right:0;bottom:calc(100% + 8px);width:150px;padding:5px;background:#fff;border:1px solid #e2e2e2;border-radius:9px;box-shadow:0 8px 24px rgba(0,0,0,.2);display:flex;flex-direction:column;color:#242424}
  .os-preview-menu[hidden]{display:none}
  .os-preview-menu button{width:100%;min-height:34px;padding:7px 9px;border:0;border-radius:6px;background:transparent;color:inherit;display:flex;align-items:center;gap:9px;text-align:left;font:12px inherit;cursor:pointer}
  .os-preview-menu button:hover{background:#f1f1f1}
  .os-preview-menu button svg{width:14px;height:14px;color:#5d5d5d}
  .os-preview-edit{height:32px;margin-left:2px;padding:0 12px;border:0;border-radius:8px;background:#f5f5f5;color:#181818;font:650 12px inherit;white-space:nowrap;cursor:pointer}
  .os-preview-edit:hover{background:#fff}
  .os-preview-bar-reveal{position:fixed;right:12px;bottom:12px;z-index:6;height:36px;padding:5px 8px 5px 6px;border:1px solid #383838;border-radius:10px;background:#181818;color:#f4f4f4;display:none;align-items:center;gap:7px;box-shadow:0 4px 16px rgba(0,0,0,.25);cursor:pointer}
  .os-preview-bar-reveal>svg{width:15px;height:15px}
  .os-preview-shell.bar-hidden .os-preview-bar{display:none}
  .os-preview-shell.bar-hidden .os-preview-bar-reveal{display:flex}
  .os-preview-render-fail{width:min(440px,calc(100% - 32px));margin:auto;padding:38px 32px;border:1px solid var(--hair);border-radius:14px;background:#fff;text-align:center;box-shadow:0 10px 32px rgba(15,23,42,.08)}
  .os-preview-render-fail>svg{width:34px;height:34px;color:var(--ink-muted)}
  .os-preview-render-fail h2{margin:16px 0 7px;font-size:18px;color:var(--ink)}
  .os-preview-render-fail p{margin:0 0 20px;color:var(--ink-muted);font-size:13px;line-height:1.6}
  .os-preview-failure{display:grid;place-items:center;background:linear-gradient(180deg,#f4f5f7 0%,#eef0f3 100%);padding:24px;box-sizing:border-box}
  .os-preview-empty{width:min(420px,100%);padding:8px 12px 0;text-align:center}
  .os-preview-empty-icon{width:56px;height:56px;margin:0 auto;border-radius:50%;display:grid;place-items:center;background:rgba(15,23,42,.06);color:#6b7280}
  .os-preview-empty.is-expired .os-preview-empty-icon{background:rgba(146,64,14,.08);color:#92400e}
  .os-preview-empty-icon>svg{width:26px;height:26px}
  .os-preview-empty h1{margin:22px 0 10px;font-size:24px;line-height:1.25;letter-spacing:-.02em;color:#111827;font-weight:650}
  .os-preview-empty p{margin:0 auto;max-width:34ch;color:#6b7280;font-size:14px;line-height:1.65}
  .os-preview-empty-note{margin-top:10px !important;font-size:13px !important;color:#9ca3af !important}
  .os-preview-empty .btn{margin-top:28px}
  @media(max-width:640px){
    .os-preview-bar{gap:8px;padding:6px}
    .os-preview-bar-theme{max-width:110px}
    .os-preview-limits-trigger span{display:none}
    .os-preview-limits-trigger{width:32px;padding:0;justify-content:center}
    .os-preview-limits-panel{right:6px}
    .os-preview-edit{padding:0 10px}
  }
  @media(max-width:420px){.os-preview-bar-theme{display:none}}

  /* toast */
  .os-toast{position:fixed;bottom:24px;left:50%;transform:translateX(-50%);background:#242833;color:#fff;padding:10px 16px;border-radius:8px;font-size:13px;z-index:600;box-shadow:var(--float-shadow);display:flex;align-items:center;gap:8px}
  body.os-preview-merchant:not(.os-preview-bar-hidden) .os-toast{bottom:64px}
  .os-toast i{width:8px;height:8px;border-radius:50%;background:var(--ok)}
  .os-toast.err{background:#b3261e}.os-toast.err i{background:#fff}

  /* shared storefront product card */
  .oc-card{min-width:0}
  .oc-img{position:relative;background-position:center;background-repeat:no-repeat;background-color:#f1f2f4;margin-bottom:10px;overflow:hidden}
  .oc-badge{position:absolute;top:8px;left:8px;font-size:11px;font-weight:700;padding:2px 7px;border-radius:4px;z-index:2}
  .oc-quick{position:absolute;left:10px;right:10px;bottom:10px;display:flex;align-items:center;justify-content:center;border-radius:6px;opacity:0;transition:opacity .15s}
  .oc-card:hover .oc-quick{opacity:1}
  .oc-sw{display:flex;gap:5px;margin-bottom:6px;justify-content:inherit}
  .oc-sw span{width:12px;height:12px;border-radius:50%;border:1px solid rgba(0,0,0,.12)}
  .oc-vendor{font-size:11px;letter-spacing:.04em;text-transform:uppercase;margin-bottom:3px}
  .oc-title{font-weight:500;line-height:1.35;margin-bottom:4px}
  .oc-rate{display:flex;align-items:center;gap:4px;font-size:12px;color:#444;margin-bottom:4px;justify-content:inherit}
  .oc-rate svg{width:13px;height:13px}.oc-rate i{color:#999;font-style:normal}
  .oc-price{font-size:14px;font-weight:600;display:flex;gap:8px;align-items:baseline;justify-content:inherit}
  .oc-price s{color:#9aa3b0;font-weight:400;font-size:13px}

  /* ============================ CHECKOUT preview ============================ */
  .os-row.locked .os-tr-lock{opacity:1}
  .ckpage{min-height:560px;background:var(--ck-page-bg);color:var(--ck-text);font-family:var(--ck-body-font);font-size:var(--ck-base-fs);font-weight:var(--ck-fw-b)}
  .ckwrap{margin:0 auto;display:flex;align-items:flex-start;padding:32px 20px 80px}
  .ckwrap.mob{display:block}
  .ckcol{min-width:0}
  /* the left form column is transparent: the whole left area shows Page background (.ckpage bg),
     and form components sit on top with no surface of their own */
  .ckcol.main{display:flex;flex-direction:column;gap:var(--ck-section-gap);padding:28px}
  .ckpage.mob .ckwrap.mob>.os-sec{margin-bottom:var(--ck-section-gap)}
  .ckpage.mob .ckwrap.mob>.os-sec:last-child{margin-bottom:0}
  .cksec{font-size:var(--ck-base-fs)}
  .ck-h{font-family:var(--ck-heading-font);font-size:var(--ck-heading-fs);font-weight:var(--ck-fw-h);color:var(--ck-text);margin:0 0 14px}
  /* fields */
  .ck-field{margin-bottom:12px}
  .ck-field:last-child{margin-bottom:0}
  .ck-input{height:var(--ck-input-h);border:1px solid var(--ck-input-border);border-radius:var(--ck-input-radius);background:var(--ck-input-bg);color:var(--ck-input-text);padding:0 14px;font-size:var(--ck-base-fs);font-family:inherit;width:100%;outline:none;box-sizing:border-box}
  .ck-input::placeholder{color:var(--ck-ph)}
  .ck-input:focus{border-color:var(--ck-input-focus)}
  .ck-float{position:relative;display:block;min-width:0}
  .ck-float-label{position:absolute;z-index:1;top:50%;left:14px;max-width:calc(100% - 28px);color:var(--ck-ph);font-size:var(--ck-base-fs);line-height:1;transform:translateY(-50%);transform-origin:left top;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;pointer-events:none;transition:top .12s ease,transform .12s ease,font-size .12s ease}
  .ck-float .ck-input{padding:14px 14px 0}
  .ck-float .ck-input::placeholder{color:transparent}
  .ck-float:focus-within .ck-float-label,.ck-float.has-value .ck-float-label,.ck-float:has(.ck-input:not(:placeholder-shown)) .ck-float-label{top:7px;font-size:10.5px;transform:none}
  .ck-phone .ck-float,.ck-coupon .ck-float{flex:1}
  .ck-select{-webkit-appearance:none;appearance:none;cursor:pointer;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='%23999' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 12px center}
  .ck-field-phone{margin-top:14px}
  .ck-phone{display:flex;gap:8px}
  .ck-phone-cc{flex:0 0 auto;min-width:58px;display:inline-flex;align-items:center;justify-content:center;height:var(--ck-input-h);padding:0 12px;border:1px solid var(--ck-input-border);border-radius:var(--ck-input-radius);background:#f6f6f7;color:var(--ck-input-text);font-size:var(--ck-base-fs);white-space:nowrap;box-sizing:border-box}
  .ck-phone-num{flex:1}
  .ck-row2{display:grid;grid-template-columns:1fr 1fr;gap:12px}
  .ck-row3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px}
  .ckpage.mob .ck-row3{grid-template-columns:1fr 1fr}
  .ck-link{color:var(--ck-accent);font-size:var(--ck-small-fs);cursor:pointer;text-decoration:none}
  .ck-link:hover{text-decoration:underline}
  .ck-contact .ck-top{display:flex;justify-content:space-between;align-items:baseline;gap:10px}
  .ck-check{display:flex;gap:8px;align-items:center;font-size:var(--ck-small-fs);color:var(--ck-muted);cursor:pointer}
  .ck-check input{accent-color:var(--ck-accent);width:16px;height:16px}
  /* header */
  .ck-header{width:100%;--ck-logo-display-w:var(--ck-logo-w,120px)}
  .ck-header.divline{border-bottom:1px solid var(--ck-divider)}
  .ck-header-in{margin:0 auto;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:16px;padding:0 20px;box-sizing:border-box}
  /* desktop: align the logo with the left form content (wrap 20 + main 28) and the cart with
     the summary content right edge (wrap 20 + summary 8) */
  .ckpage:not(.mob) .ck-header-in{padding:0 28px 0 48px}
  .ck-h-slot{display:flex;align-items:center;min-width:0}
  .ck-h-slot.start{justify-content:flex-start;gap:16px}
  .ck-h-slot.center{justify-content:center;flex-direction:column;text-align:center;gap:3px}
  .ck-h-slot.end{justify-content:flex-end;gap:16px}
  .ckpage.mob .ck-header{--ck-logo-display-w:var(--ck-logo-w-mob,var(--ck-logo-w,120px))}
  .ck-logo-img{display:block;height:auto;object-fit:contain;width:var(--ck-logo-display-w)}
  .ck-logo{font-weight:700;letter-spacing:.18em;line-height:1;font-size:max(14px,calc(var(--ck-logo-display-w) * .18))}
  .ck-trust{font-size:var(--ck-small-fs);letter-spacing:.14em;text-transform:uppercase}
  .ck-h-contact{display:flex;flex-direction:column;align-items:flex-end;gap:2px;font-size:var(--ck-small-fs);line-height:1.45}
  .ck-h-cc-links{display:flex;align-items:center;gap:10px}
  .ck-h-contact a{text-decoration:none}
  .ck-h-ct{font-size:11px;text-transform:uppercase;letter-spacing:.08em;opacity:.85}
  .ck-h-secure{display:inline-flex;align-items:center;gap:6px;font-size:var(--ck-small-fs);letter-spacing:.04em}
  .ck-h-secure svg{flex:none}
  .ck-h-cart{display:inline-flex;align-items:center;cursor:pointer}
  .ck-header.off{background:var(--ck-page-bg)!important;border-bottom:1px dashed var(--ck-divider)}
  /* express — 23 preview: Shop Pay / PayPal / Google Pay logos, 40px row */
  .ck-express{display:grid;gap:24px}
  .ck-exp-h{margin:0;color:#a1a5ab;text-align:center;font-family:var(--ck-heading-font);font-size:14px;font-weight:400;line-height:normal}
  .ck-exp-btns{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}
  .ck-exp-btn{height:40px;min-width:0;border:0;border-radius:var(--ck-btn-radius);padding:0;overflow:hidden;display:flex;align-items:center;justify-content:center;cursor:pointer}
  .ck-exp-btn svg{display:block}
  .ck-exp-btn.shop-pay{background:#5a2ff4}
  .ck-exp-btn.shop-pay svg{width:43.021px;height:17.391px}
  .ck-exp-btn.paypal{background:#ffc539}
  .ck-exp-btn.paypal svg{width:65.871px;height:17.553px}
  .ck-exp-btn.gpay{background:#121927;gap:5.217px}
  .ck-exp-btn.gpay svg{width:22.609px;height:22.609px}
  .ck-exp-btn.gpay span{color:#fff;font-family:var(--ck-body-font);font-size:15.652px;font-weight:600;line-height:1.3}
  .ck-or{display:flex;align-items:center;gap:16px;margin:0;color:#a1a5ab;font-family:var(--ck-body-font);font-size:14px;font-weight:400;line-height:normal;text-transform:none;letter-spacing:0}
  .ck-or::before,.ck-or::after{content:'';flex:1;height:1px;background:var(--ck-divider)}
  .ckpage.mob .ck-exp-btns{gap:8px}
  /* shipping method */
  .ck-radio-list{border:1px solid var(--ck-input-border);border-radius:var(--ck-input-radius);overflow:hidden}
  .ck-radio{display:flex;align-items:center;gap:12px;padding:14px;border-bottom:1px solid var(--ck-input-border);cursor:pointer;color:var(--ck-text)}
  .ck-radio:last-child{border-bottom:0}
  .ck-radio.sel{box-shadow:inset 0 0 0 2px var(--ck-sel-border,var(--ck-accent))}
  .ck-radio .dot{width:18px;height:18px;border-radius:50%;border:2px solid var(--ck-input-border);flex:none;position:relative}
  .ck-radio.sel .dot{border-color:var(--ck-sel-border,var(--ck-accent))}
  .ck-radio.sel .dot::after{content:'';position:absolute;inset:3px;border-radius:50%;background:var(--ck-sel-border,var(--ck-accent))}
  .ck-radio .nm{flex:1;display:flex;flex-direction:column}
  .ck-radio .eta{font-size:var(--ck-small-fs);color:var(--ck-muted)}
  .ck-radio .pr{font-weight:600}
  .ck-empty{padding:18px;border:1px dashed var(--ck-input-border);border-radius:var(--ck-input-radius);color:var(--ck-muted);font-size:var(--ck-small-fs);text-align:center;line-height:1.5}
  /* payment */
  .ck-pay-note{font-size:var(--ck-small-fs);color:var(--ck-muted);margin-bottom:10px}
  .ck-pay-list{border:1px solid var(--ck-input-border);border-radius:var(--ck-input-radius);overflow:hidden}
  .ck-pay-opt{border-bottom:1px solid var(--ck-input-border)}
  .ck-pay-opt:last-child{border-bottom:0}
  .ck-pay-head{display:flex;align-items:center;gap:12px;padding:14px;cursor:pointer}
  .ck-pay-head .dot{width:18px;height:18px;border-radius:50%;border:2px solid var(--ck-input-border);flex:none;position:relative}
  .ck-pay-opt.sel .ck-pay-head .dot{border-color:var(--ck-accent)}
  .ck-pay-opt.sel .ck-pay-head .dot::after{content:'';position:absolute;inset:3px;border-radius:50%;background:var(--ck-accent)}
  .ck-pay-head .nm{font-weight:500}
  .ck-pay-card{color:var(--ck-muted);flex:none}
  .ck-pay-body{padding:0 14px 14px;display:none;flex-direction:column;gap:12px}
  .ck-pay-opt.sel .ck-pay-body{display:flex}
  .ck-cardnum{position:relative}
  .ck-cardnum .ck-input{padding-right:150px}
  .ck-cardnum .ck-cardbrands{position:absolute;right:12px;top:50%;transform:translateY(-50%)}
  .ck-cardbrands{display:flex;gap:5px;margin-left:auto}
  .ckbrand{height:20px;padding:0 5px;border-radius:3px;font-size:9px;line-height:20px;font-weight:800;letter-spacing:.02em;color:#fff;display:inline-block}
  .ckbrand.visa{background:#1a1f71}.ckbrand.mc{background:#eb001b}.ckbrand.amex{background:#1d7fd6}.ckbrand.disc{background:#f37021}
  .ckbrand.disc span{color:#fff}
  /* cta — color/radius come from per-component CSS vars (which fall back to theme) */
  .ck-cta-btn{height:var(--ck-btn-h);border:0;text-transform:var(--ck-btn-tt);font-weight:700;font-size:15px;letter-spacing:.02em;cursor:pointer;font-family:inherit;background:var(--cta-bg,var(--ck-btn-bg));color:var(--cta-text,var(--ck-btn-text));border-radius:var(--cta-radius,var(--ck-btn-radius))}
  .ck-cta-btn:hover{background:var(--ck-btn-hover)}
  .ck-cta-btn.loading{opacity:.7;cursor:default}
  .ck-tipping{padding:0;margin:0;color:var(--ck-text);font-size:14px}
  .ck-tipping .ck-h{font-size:16px;margin:0 0 12px}
  .ck-tipping .tip-box{border:1px solid #e3e3e3;border-radius:12px;overflow:hidden;background:#fff}
  .ck-tipping .tip-toggle,.ck-tipping .tip-copy{display:flex;gap:10px;align-items:center;padding:14px 15px;line-height:19px;cursor:pointer}
  .ck-tipping .tip-copy{cursor:default}
  .ck-tipping .tip-check{flex:none;width:18px;height:18px;border:1.5px solid #c9c9c9;border-radius:4px;display:inline-flex;align-items:center;justify-content:center;color:#fff;background:#fff}
  .ck-tipping .tip-check svg{opacity:0}
  .ck-tipping .tip-check.on{background:var(--tip-sel,var(--ck-accent));border-color:var(--tip-sel,var(--ck-accent))}
  .ck-tipping .tip-check.on svg{opacity:1}
  .ck-tipping .tip-body{padding:14px;background:#f6f6f6;border-top:1px solid #ececec;color:#222}
  .ck-tipping .tip-buttons{display:flex;background:white;border-radius:16px;overflow:hidden}
  .ck-tipping button{cursor:pointer;font:inherit}
  .ck-tipping .tip-buttons button{flex:1;min-width:0;min-height:53px;padding:7px 0;line-height:17px;border:1px solid #dedede;background:white;color:#222;overflow-wrap:anywhere}
  .ck-tipping .tip-buttons button+button{margin-left:-1px}
  .ck-tipping .tip-buttons button:first-child{border-radius:16px 0 0 16px}
  .ck-tipping .tip-buttons button:last-child{border-radius:0 16px 16px 0}
  .ck-tipping button[aria-pressed=true]{position:relative;background:color-mix(in srgb,var(--tip-sel,var(--ck-accent)) 8%,white);border-color:var(--tip-sel,var(--ck-accent))}
  .ck-tipping small{display:block;font-size:12px;line-height:15px;color:#666;margin-top:2px}
  .ck-tipping .tip-custom{display:flex;align-items:center;gap:6px;padding:6px 6px 6px 10px;background:white;color:#222;border-radius:12px;border:1px solid #dedede;margin-top:10px;height:49px}
  .ck-tipping .tip-field{position:relative;flex:1;min-width:0;display:flex;align-items:center;gap:10px;height:100%;cursor:text}
  .ck-tipping .tip-label{position:absolute;left:0;top:50%;transform:translateY(-50%);line-height:16px;color:#707070;transition:all .14s;pointer-events:none}
  .ck-tipping .tip-currency{display:none}
  .ck-tipping .tip-field:is(:focus-within,:has(input:not(:placeholder-shown))){padding-top:14px}
  .ck-tipping .tip-field:is(:focus-within,:has(input:not(:placeholder-shown))) .tip-label{top:1px;transform:none;font-size:12px}
  .ck-tipping .tip-field:is(:focus-within,:has(input:not(:placeholder-shown))) .tip-currency{display:block}
  .ck-tipping .tip-custom input{flex:1;min-width:0;width:0;padding:0;border:0;outline:none;box-shadow:none;font:inherit}
  .ck-tipping .tip-custom:focus-within{border-color:var(--ck-input-focus);box-shadow:0 0 0 1px var(--ck-input-focus),0 0 0 4px color-mix(in srgb,var(--ck-input-focus) 16%,transparent)}
  .ck-tipping .tip-custom:has([aria-invalid=true]){border-color:#c02020;box-shadow:0 0 0 1px #c02020}
  .ck-tipping .tip-custom button{padding:0 10px;height:35px;background:var(--ck-btn-bg);color:var(--ck-btn-text);border:0;border-radius:8px;font-weight:600;position:relative}
  .ck-tipping .tip-custom button:disabled{cursor:not-allowed}
  .ck-tipping .tip-custom button:disabled:not([aria-busy=true]){background:#fafafa;color:#777;box-shadow:inset 0 0 0 1px #eee}
  .ck-tipping .tip-custom button[aria-busy=true]{color:transparent}
  .ck-tipping .tip-custom button[aria-busy=true]:after{content:"";position:absolute;inset:0;margin:auto;width:18px;height:18px;border-radius:50%;border:2px solid var(--ck-btn-text);border-right-color:transparent;animation:cktip-spin .65s linear infinite}
  .ckpage .tip-skeleton{display:inline-block;width:45px;height:11px;background:#eee;border-radius:6px;animation:cktip-pulse .5s alternate infinite}
  @keyframes cktip-spin{to{transform:rotate(360deg)}}
  @keyframes cktip-pulse{to{opacity:.45}}
  .ck-tipping [role=alert]{color:#b42318;margin-top:4px}
  .ck-tipping .tip-thanks{margin-top:10px}
  /* policy */
  .ck-policy{display:flex;flex-wrap:wrap;gap:8px 18px;padding-top:16px;border-top:1px solid var(--ck-divider)}
  .ck-policy a{color:var(--ck-accent);font-size:var(--ck-small-fs);text-decoration:none;cursor:pointer}
  .ck-policy.med a{font-size:var(--ck-base-fs)}
  .ck-policy a:hover{text-decoration:underline}
  .ck-policy-empty{font-size:var(--ck-small-fs);color:var(--ck-muted);padding-top:16px;border-top:1px dashed var(--ck-divider)}
  /* order summary — Shopify-style full-bleed gray right column */
  .ck-summary{background:var(--ck-sum-bg);color:var(--ck-sum-text);border-radius:10px;padding:22px}
  /* desktop: surface is the bleed band behind .ckcol.side; the panel is transparent */
  .ckpage:not(.mob){overflow:hidden}
  .ckpage:not(.mob) .ckwrap{position:relative;align-items:stretch}
  .ckpage:not(.mob) .ckcol.side{position:relative;display:flex;flex-direction:column}
  .ckpage:not(.mob) .ckcol.side::before{content:'';position:absolute;top:-32px;bottom:-80px;left:0;right:-9999px;background:var(--ck-sum-bg);border-left:1px solid var(--ck-divider);z-index:0;pointer-events:none}
  .ckpage:not(.mob) .ckcol.side>*{position:relative;z-index:1}
  /* the summary section fills the whole right column; the select/hover frame is drawn on the
     full-bleed band (not the inner column) so it covers the entire right region to the page edge */
  .ckpage:not(.mob) .ckcol.side>.os-sec{flex:none;outline:none!important}
  .ckpage:not(.mob) .ckcol.side:has(>.os-sec:hover)::before{outline:2px solid #b9d2ff;outline-offset:-2px}
  .ckpage:not(.mob) .ckcol.side:has(>.os-sec.active)::before{outline:2px solid var(--brand);outline-offset:-2px}
  .ckpage:not(.mob) .ck-summary{background:transparent;border-radius:0;padding:38px 8px 40px 32px;position:sticky;top:24px}
  /* commerce components dropped into the Order Summary zone — keep them aligned with the
     summary content and sized for the narrower gray right column (instead of inheriting the
     wide left-column layout). */
  .cksz{display:flex;flex-direction:column;gap:var(--ck-section-gap)}
  .ckpage:not(.mob) .cksz{padding:4px 8px 8px 32px}
  .ckpage:not(.mob) .cksz .ckup-track:not(.grid) .ckup-card{flex:0 0 86%}
  .ckpage:not(.mob) .cksz .ckup-card{padding:12px}
  .ckpage.mob .cksz{margin-top:var(--ck-section-gap)}
  /* full-bleed bottom band (Content PRD §5.1): Testimonials then Footer at the very end */
  .ckbottom{display:flex;flex-direction:column;width:100%}
  .ckbottom>.os-sec{width:100%}
  .ckbottom .cktm{padding:32px 24px}
  .ckpage.mob .ckbottom .cktm{padding:24px 18px}
  .ck-sum-h{font-family:var(--ck-heading-font);font-size:var(--ck-heading-fs);font-weight:var(--ck-fw-h);margin:0 0 16px}
  .ck-blk{position:relative}
  .ck-lines{margin-bottom:4px}
  .ck-line{display:flex;gap:14px;align-items:center;margin-bottom:18px}
  .ck-line:last-child{margin-bottom:2px}
  .ck-line-img{width:64px;height:64px;border-radius:8px;background-size:cover;background-position:center;position:relative;flex:none;border:1px solid var(--ck-divider)}
  .ck-line-qty{position:absolute;top:-9px;right:-9px;min-width:20px;height:20px;border-radius:50%;background:#5c5f62;color:#fff;font-size:11px;font-weight:600;display:flex;align-items:center;justify-content:center;padding:0 5px;box-shadow:0 0 0 2px var(--ck-sum-bg)}
  .ck-line-info{flex:1;min-width:0}
  .ck-line-t{font-size:var(--ck-base-fs);font-weight:500;line-height:1.35}
  .ck-line-v{font-size:var(--ck-small-fs);color:var(--ck-sum-muted);margin-top:2px}
  .ck-line-pr{font-weight:500;white-space:nowrap;display:flex;flex-direction:column;align-items:flex-end;gap:1px}
  .ck-line-cmp{color:var(--ck-sum-muted);text-decoration:line-through;font-size:var(--ck-small-fs);font-weight:400}
  .ck-line-deal{display:flex;align-items:center;gap:5px;margin-top:4px;font-size:var(--ck-small-fs);color:var(--ck-sum-muted)}
  .ck-line-deal .ck-tag-i{flex:none}
  /* Item 3 — subscription cadence tag (muted, tag icon + "Delivery every … (−$x)") */
  .ck-line-sub{display:flex;align-items:center;gap:5px;margin-top:4px;font-size:var(--ck-small-fs);color:var(--ck-sum-muted)}
  .ck-line-sub .ck-tag-i{flex:none}
  /* Bundle parent: compact badge + title + prices on one row; deal right-aligned below */
  .ck-line--bundle{display:block;align-items:unset;margin-bottom:14px}
  .ck-line-head{display:flex;align-items:center;gap:8px}
  .ck-line-bundle-badge{flex:none;height:18px;display:inline-flex;align-items:center;justify-content:center;background:#111;color:#fff;font-size:10px;font-weight:700;border-radius:4px;padding:0 6px;line-height:1;box-sizing:border-box}
  .ck-line--bundle .ck-line-t{flex:1;min-width:0}
  .ck-line--bundle .ck-line-pr{flex-direction:row;align-items:baseline;gap:6px}
  .ck-line--bundle .ck-line-deal,
  .ck-line--bundle .ck-line-sub{justify-content:flex-end}
  .ck-bundle-child{display:flex;gap:12px;align-items:center;margin:0 0 14px}
  .ck-bundle-child:last-child{margin-bottom:2px}
  .ck-line-img.sm{width:44px;height:44px;border-radius:8px}
  .ck-line-img.sm .ck-line-qty{top:-8px;right:-8px;min-width:18px;height:18px;font-size:10px}
  .ck-line-included{display:inline-block;margin-right:8px;padding:2px 8px;border-radius:6px;background:#fff2e3;color:#d9822b;font-size:11px;font-weight:700;vertical-align:middle;line-height:1.5}
  .ck-itemc{color:var(--ck-sum-muted);font-weight:400}
  .ck-savings{display:flex;align-items:center;gap:6px;margin-top:12px;font-size:var(--ck-small-fs);color:#2e7d32}
  .ck-coupon{display:flex;gap:8px;margin:0;padding:20px 0;border-top:1px solid var(--ck-divider)}
  .ck-coupon .ck-input{flex:1}
  .ck-coupon-btn{height:var(--ck-input-h);padding:0 17px;border:0;border-radius:var(--ck-input-radius);background:#e3e3e3;color:#8a8a8a;font-weight:600;cursor:pointer;font-family:inherit;white-space:nowrap;transition:background .12s,color .12s}
  .ck-coupon-btn:hover{background:#d8d8d8;color:#5b5b5b}
  .ck-totals{border-top:1px solid var(--ck-divider);padding-top:18px}
  .ck-trow{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:12px;font-size:var(--ck-base-fs)}
  .ck-trow .lbl{color:var(--ck-sum-text);display:inline-flex;align-items:center;gap:6px}
  .ck-trow .amt{color:var(--ck-sum-text)}
  .ck-trow.ck-disc .amt{color:var(--ck-sum-text)}
  /* Read-only applied discount code chip (Thank you — coupon input is hidden there). */
  .ck-trow.ck-disc-code{margin-bottom:8px}
  .ck-code-chip{display:inline-flex;align-items:center;gap:6px;background:var(--ck-divider);color:var(--ck-sum-text);border-radius:999px;padding:4px 10px;font-size:var(--ck-small-fs);font-weight:600}
  .ck-code-chip .ck-tag-i{flex:none}
  .ck-code-chip .code{letter-spacing:.02em;text-transform:uppercase}
  .ck-info{display:inline-flex;align-items:center;justify-content:center;width:15px;height:15px;border-radius:50%;border:1px solid var(--ck-sum-muted);color:var(--ck-sum-muted);font-size:10px;line-height:1;cursor:help}
  .ck-trow.grand{font-size:15px;font-weight:600;margin-top:4px;padding-top:18px;border-top:1px solid var(--ck-divider);margin-bottom:0;align-items:baseline}
  .ck-trow.grand .amt{font-size:22px;font-weight:700}
  .ck-trow.grand .cur{font-size:12px;font-weight:600;color:var(--ck-sum-muted);margin-right:5px;text-transform:uppercase;letter-spacing:.02em}
  /* mobile order recap — collapsed = Shopify "Add discount" pill + total bar; expanded = full summary */
  .ck-summary.mob{border-radius:12px;padding:16px;border:1px solid var(--ck-divider)}
  /* Thank-you mobile: the single Order Summary sits full-bleed at the very top (under the
     header), edge-to-edge with a bottom divider instead of the card border/radius. */
  .ckpage.ty.mob .ty-topsum .os-sec{margin:0}
  .ckpage.ty.mob .ty-topsum .ck-summary.mob{border:0;border-bottom:1px solid var(--ck-divider);border-radius:0;padding:14px var(--ck-mob-pad,18px)}
  .ck-msum-adddisc{display:inline-flex;align-items:center;gap:7px;background:none;border:1px solid var(--ck-divider);border-radius:9px;padding:9px 13px;margin-bottom:14px;font-size:var(--ck-small-fs);font-weight:500;color:var(--ck-text);cursor:pointer;font-family:inherit;line-height:1}
  .ck-msum-adddisc .ck-tag-i{color:var(--ck-sum-muted)}
  .ck-summary.mob:not(.collapsed) .ck-msum-adddisc{display:none}
  .ck-msum-bar{display:flex;align-items:center;gap:12px;cursor:pointer}
  .ck-msum-thumb{width:50px;height:50px;border-radius:8px;background-size:cover;background-position:center;border:1px solid var(--ck-divider);flex:none}
  .ck-summary.mob:not(.collapsed) .ck-msum-thumb{display:none}
  .ck-msum-meta{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
  .ck-msum-lbl{font-size:var(--ck-base-fs);font-weight:600;color:var(--ck-text)}
  .ck-summary.mob:not(.collapsed) .ck-msum-lbl{font-size:16px}
  .ck-msum-items{font-size:var(--ck-small-fs);color:var(--ck-muted)}
  .ck-msum-amt{display:flex;flex-direction:column;align-items:flex-end;gap:3px;text-align:right}
  .ck-summary.mob:not(.collapsed) .ck-msum-amt{display:none}
  .ck-msum-amt .amt{font-weight:700;font-size:18px;display:inline-flex;align-items:baseline;gap:6px}
  .ck-msum-amt .cur{font-size:12px;font-weight:600;color:var(--ck-sum-muted);text-transform:uppercase}
  .ck-msum-amt .ck-chev{font-size:12px;font-weight:400;color:var(--ck-sum-muted);display:inline-block}
  .ck-msum-sav{display:flex;align-items:center;gap:5px;font-size:var(--ck-small-fs);color:#2e7d32}
  .ck-chev-exp{font-size:13px;color:var(--ck-sum-muted);flex:none;display:inline-block;transform:rotate(180deg)}
  .ck-when-collapsed{display:none}
  .ck-summary.mob.collapsed .ck-when-collapsed{display:inline}
  .ck-summary.mob.collapsed .ck-when-expanded{display:none}
  .ck-summary.mob .ck-summary-body{margin-top:16px}
  .ck-summary.mob.collapsed .ck-summary-body{display:none}
  /* Thank-you Shopify-style collapsed header: "Order summary ⌄" left, total right (no
     thumbnail / item count). Only emitted on the Thank-you page (snapshot). */
  .ck-tymsum-head{display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;background:none;border:0;cursor:pointer;font-family:inherit;text-align:left;padding:0}
  .ck-tymsum-title{display:inline-flex;align-items:center;gap:8px;font-size:var(--ck-base-fs);font-weight:500;color:var(--ck-text)}
  .ck-tymsum-chev{font-size:12px;color:var(--ck-sum-muted);transition:transform .15s}
  .ck-summary.mob.tymob:not(.collapsed) .ck-tymsum-chev{transform:rotate(180deg)}
  .ck-tymsum-total{font-size:18px;font-weight:700;display:inline-flex;align-items:baseline;gap:6px}
  .ck-tymsum-total .cur{font-size:12px;font-weight:600;color:var(--ck-sum-muted);text-transform:uppercase}
  .ck-summary.mob .ck-savings{text-transform:uppercase;font-weight:600;letter-spacing:.02em}
  .ck-line-flag{display:inline-block;margin-left:8px;padding:1px 7px;border-radius:999px;background:var(--ck-divider);color:var(--ck-sum-muted);font-size:10px;font-weight:600;text-transform:uppercase;letter-spacing:.03em;vertical-align:middle}
  /* Item 1 — signed-in Contact account chip + kebab popover */
  .ck-acct{position:relative;display:flex;align-items:center;gap:12px;border:1px solid var(--ck-input-border);border-radius:var(--ck-input-radius);background:var(--ck-input-bg);padding:10px 12px;box-sizing:border-box}
  .ck-acct-av{flex:none;width:34px;height:34px;border-radius:50%;background:var(--ck-accent);color:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:15px;font-weight:600;text-transform:uppercase}
  .ck-acct-email{flex:1;min-width:0;font-size:var(--ck-base-fs);color:var(--ck-text);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .ck-acct-kebab{flex:none;display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;border:0;background:none;color:var(--ck-muted);border-radius:6px;cursor:pointer}
  .ck-acct-kebab:hover{background:rgba(0,0,0,.05);color:var(--ck-text)}
  .ck-acct-pop{position:absolute;top:calc(100% + 6px);right:8px;z-index:5;min-width:140px;background:#fff;border:1px solid var(--ck-input-border);border-radius:8px;box-shadow:0 6px 20px rgba(0,0,0,.12);padding:5px}
  .ck-acct-pop[hidden]{display:none}
  .ck-acct-pop-item{display:block;width:100%;text-align:left;background:none;border:0;padding:9px 12px;border-radius:6px;font-family:inherit;font-size:var(--ck-base-fs);color:var(--ck-text);cursor:pointer}
  .ck-acct-pop-item:hover{background:rgba(0,0,0,.05)}
  /* Item 1 — signed-in Delivery: bordered account card (Ship to + Shipping accordions) */
  .ck-addr-card{border:1px solid var(--ck-input-border);border-radius:var(--ck-input-radius);overflow:hidden}
  .ck-accord+.ck-accord{border-top:1px solid var(--ck-input-border)}
  .ck-accord-head{display:flex;align-items:flex-start;gap:16px;width:100%;padding:16px;background:none;border:0;cursor:pointer;font-family:inherit;text-align:left}
  .ck-accord-lbl{flex:0 0 auto;min-width:72px;color:var(--ck-muted);font-size:var(--ck-base-fs);padding-top:1px}
  .ck-accord-val{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
  .ck-accord-val .nm{font-weight:600;color:var(--ck-text);line-height:1.4}
  .ck-accord-val .ad{color:var(--ck-text);line-height:1.4}
  .ck-accord-chev{flex:none;color:var(--ck-muted);font-size:13px;line-height:1;padding-top:2px;transition:transform .15s}
  .ck-accord.open .ck-accord-chev{transform:rotate(180deg)}
  .ck-accord.open .ck-accord-val{display:none}
  .ck-accord-body{display:none;padding:0 16px 14px}
  .ck-accord.open .ck-accord-body{display:block}
  .ck-addr-list{display:flex;flex-direction:column;gap:2px}
  .ck-addr-row{position:relative;display:flex;align-items:flex-start;gap:12px;padding:12px;border-radius:10px;cursor:pointer}
  .ck-addr-row.sel{background:#eef4ff}
  .ck-addr-dot{flex:none;display:inline-flex;align-items:center;padding-top:1px}
  .ck-addr-dot input{width:18px;height:18px;margin:0;accent-color:#2b74ff;cursor:pointer}
  .ck-addr-info{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px;padding-right:28px}
  .ck-addr-name{font-weight:600;color:var(--ck-text);line-height:1.35}
  .ck-addr-sub{color:var(--ck-text);font-size:var(--ck-base-fs);line-height:1.35}
  .ck-addr-pill{align-self:flex-start;display:inline-block;background:#4a4d52;color:#fff;font-size:11px;font-weight:600;border-radius:6px;padding:3px 9px;margin-top:2px}
  .ck-addr-kebab{position:absolute;top:8px;right:6px;flex:none;display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border:0;background:none;color:var(--ck-muted);border-radius:6px;cursor:pointer}
  .ck-addr-kebab:hover{background:rgba(0,0,0,.06);color:var(--ck-text)}
  .ck-mini-pop{position:absolute;top:36px;right:6px;z-index:10;min-width:96px;background:#fff;border:1px solid var(--ck-input-border);border-radius:8px;box-shadow:0 6px 20px rgba(0,0,0,.14);padding:5px;display:flex;flex-direction:column}
  .ck-mini-pop button{display:block;width:100%;text-align:left;background:none;border:0;padding:8px 12px;border-radius:6px;font-family:inherit;font-size:var(--ck-base-fs);cursor:pointer}
  .ck-mini-edit{color:#2b74ff}
  .ck-mini-del{color:#e11900}
  .ck-mini-pop button:hover{background:rgba(0,0,0,.05)}
  .ck-addr-add{display:inline-flex;align-items:center;gap:8px;margin:6px 0 2px;padding:10px 12px;color:#2b74ff;font-size:var(--ck-base-fs);font-weight:500;cursor:pointer}
  .ck-addr-add .plus{font-size:17px;line-height:1;font-weight:400}
  /* Item 1 — Add / Edit address modal (centered overlay on top of the whole preview) */
  .pop-layer.ck-modal-layer{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.45);pointer-events:auto;padding:20px;box-sizing:border-box}
  .ck-modal{pointer-events:auto;width:100%;max-width:620px;max-height:92vh;overflow:auto;background:#fff;border-radius:14px;box-shadow:0 24px 70px rgba(0,0,0,.32);font-family:var(--ck-body-font);font-size:var(--ck-base-fs);color:var(--ck-text)}
  .ck-modal-head{display:flex;align-items:center;justify-content:space-between;padding:18px 20px 4px}
  .ck-modal-head h4{margin:0;font-family:var(--ck-heading-font);font-size:20px;font-weight:700;color:var(--ck-text)}
  .ck-modal-x{border:0;background:none;color:var(--ck-muted);cursor:pointer;display:inline-flex;padding:4px}
  .ck-modal-x:hover{color:var(--ck-text)}
  .ck-modal-body{display:flex;flex-direction:column;gap:12px;padding:16px 20px}
  .ck-fl{position:relative;display:flex;flex-direction:column;min-height:48px;border:1px solid var(--ck-input-border);border-radius:9px;padding:0 12px;box-sizing:border-box;background:#fff}
  .ck-fl-lbl{position:absolute;z-index:1;top:50%;left:12px;max-width:calc(100% - 24px);font-size:14px;color:var(--ck-muted);line-height:1;transform:translateY(-50%);transform-origin:left top;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;pointer-events:none;transition:top .12s ease,transform .12s ease,font-size .12s ease}
  .ck-fl:focus-within .ck-fl-lbl,.ck-fl.has-value .ck-fl-lbl{top:7px;font-size:11px;transform:none}
  .ck-fl-in{height:46px;border:0;outline:none;background:none;font-family:inherit;font-size:14px;color:var(--ck-text);padding:14px 0 0;width:100%;box-sizing:border-box}
  .ck-fl-wrap{position:relative;display:flex;align-items:center;height:46px}
  .ck-fl-wrap .ck-fl-in{-webkit-appearance:none;appearance:none;padding-right:22px}
  .ck-fl-chev{position:absolute;right:0;top:2px;color:var(--ck-muted);font-size:12px;pointer-events:none}
  .ck-fl-ricon{position:absolute;right:0;top:50%;transform:translateY(-50%);color:var(--ck-muted);display:inline-flex}
  .ck-fl-row2{display:grid;grid-template-columns:1fr 1fr;gap:12px}
  .ck-fl-row3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px}
  .ck-modal-check{display:flex;align-items:center;gap:10px;font-size:14px;color:var(--ck-text);cursor:pointer;margin-top:2px}
  .ck-modal-check input{width:18px;height:18px;accent-color:#2b74ff;cursor:pointer}
  .ck-modal-foot{display:flex;gap:12px;padding:4px 20px 20px}
  .ck-modal-cancel{flex:0 0 40%;height:48px;border:1px solid var(--ck-input-border);border-radius:9px;background:#fff;color:#2b74ff;font-weight:600;font-size:15px;font-family:inherit;cursor:pointer}
  .ck-modal-cancel:hover{background:#f6f8ff}
  .ck-modal-save{flex:1;height:48px;border:0;border-radius:9px;background:#2b74ff;color:#fff;font-weight:700;font-size:15px;font-family:inherit;cursor:pointer}
  .ck-modal-save:hover{background:#1f5fe0}
  @media(max-width:600px){.ck-fl-row3,.ck-fl-row2{grid-template-columns:1fr}.ck-modal-foot{flex-direction:column-reverse}.ck-modal-cancel{flex:1}}
  /* Item 3 — shipping method description line */
  .ck-radio .nm-t{color:var(--ck-text)}
  .ck-radio .desc{font-size:var(--ck-small-fs);color:var(--ck-muted);margin-top:2px}
  /* Item 2 — applied coupon chip + inline error */
  .ck-coupon-applied{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0;padding:20px 0;border-top:1px solid var(--ck-divider)}
  /* Fix 0 — chip rendered as a row BELOW the always-visible discount input */
  .ck-coupon-applied.below{border-top:0;padding:0 0 20px;margin-top:-8px}
  .ck-coupon-chip{display:inline-flex;align-items:center;gap:7px;background:var(--ck-divider);color:var(--ck-sum-text);border-radius:999px;padding:6px 8px 6px 12px;font-size:var(--ck-small-fs);font-weight:600}
  .ck-coupon-chip .ck-tag-i{flex:none}
  .ck-coupon-chip .code{letter-spacing:.02em;text-transform:uppercase}
  .ck-coupon-x{flex:none;display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;border:0;border-radius:50%;background:rgba(0,0,0,.12);color:var(--ck-sum-text);font-size:14px;line-height:1;cursor:pointer;font-family:inherit}
  .ck-coupon-x:hover{background:rgba(0,0,0,.22)}
  .ck-coupon-off{font-size:var(--ck-base-fs);color:var(--ck-sum-text);white-space:nowrap}
  .ck-coupon-err{margin:-8px 0 20px;font-size:var(--ck-small-fs);color:var(--ck-error)}
  .ck-coupon-err[hidden]{display:none}
  /* Thank-you page — the Continue shopping + Contact us action row (PC: Contact us
     left, Continue shopping right; mobile: button full-width then contact below). */
  .ty-actions{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap}
  .ty-actions>.os-sec{margin:0}
  .ckpage.mob .ty-actions{display:flex;flex-direction:column-reverse;align-items:stretch;gap:14px}
  /* Thank-you page — Policy links sit in a centered column aligned with the page content
     (max-width set inline to match .ckwrap; padding matches the .ckcol.main inset), so the
     divider + links line up with the content above. Padding beneath gives comfortable
     breathing room below the links before the page edge / Footer, matching Shopify. Scoped
     to .ty so the Checkout layout is unchanged; the policytop band + Footer stay full-bleed. */
  .ckpage.ty .ty-policywrap{margin:0 auto;width:100%;box-sizing:border-box;padding:0 48px 56px}
  .ckpage.ty .ty-policywrap>.os-sec{width:100%}
  .ckpage.ty.mob .ty-policywrap{padding:0 var(--ck-mob-pad,18px) 40px}
  `;
})();
