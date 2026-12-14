/* Checkout Theme · Post-purchase offers.
   The template owns recommendation-rule configuration and editor preview. Production
   availability, Session locking, quote calculation and one-click charge remain service-owned. */
(function () {
  if (!window.OS) return;
  const { esc, money } = OS;

  const RULE_LABELS = {
    best_sellers: 'Best sellers',
    product_type: 'Product type',
    specific: 'Specific products',
    mapping: 'Order product mapping',
    most_expensive: 'Most expensive purchased product',
    least_expensive: 'Least expensive purchased product',
  };
  const productTypeOf = (product) => String((product && (product.productType || product.product_type || product.type)) || '').trim();
  const productTypeOptions = (_values, ctx) => {
    let catalog = catalogOf(((ctx || {}).offer) || {});
    if (!catalog.some(productTypeOf) && ctx && ctx.sample && Array.isArray(ctx.sample.products)) {
      catalog = ctx.sample.products;
    }
    const seen = new Set();
    const types = [];
    catalog.forEach((product) => {
      const type = productTypeOf(product);
      if (!type || seen.has(type)) return;
      seen.add(type);
      types.push(type);
    });
    types.sort((a, b) => a.localeCompare(b, 'en'));
    const opts = [{ value: '', label: 'Select product type' }].concat(types.map((type) => ({ value: type, label: type })));
    if (!types.length) opts[0] = { value: '', label: 'No product types found.' };
    return opts;
  };
  const currencyDigits = (currency) => {
    try {
      return new Intl.NumberFormat('en-US', {
        style: 'currency', currency: String(currency || 'USD').toUpperCase(),
      }).resolvedOptions().maximumFractionDigits;
    } catch (_) {
      return 2;
    }
  };
  const roundCurrency = (value, currency) => {
    const factor = Math.pow(10, currencyDigits(currency));
    return Math.round((+value + Number.EPSILON) * factor) / factor;
  };
  const formatMoney = (value, currency) => {
    const code = String(currency || 'USD').toUpperCase();
    try {
      return new Intl.NumberFormat('en-US', {
        style: 'currency', currency: code,
        minimumFractionDigits: currencyDigits(code), maximumFractionDigits: currencyDigits(code),
      }).format(+value || 0);
    } catch (_) {
      return money(value);
    }
  };
  const discountValue = (settings) => {
    const value = settings.discount_value == null || settings.discount_value === '' ? 0 : +settings.discount_value;
    return Number.isFinite(value) ? value : 0;
  };
  const discountEnabled = (settings) => {
    // Legacy apply_discount=false still honored if present in saved settings; no UI toggle (live uses empty/0).
    if (settings && settings.apply_discount === false) return false;
    if (normalizeDiscountType(settings.discount_type) === 'none') return false;
    if (!(discountValue(settings) > 0)) return false;
    if (OS.ckState && OS.ckState['countdown-remove-discount']) return false;
    return true;
  };
  const normalizeDiscountType = (type) => {
    // Live: % Off / Currency off. Legacy fixed_order maps to per-unit fixed.
    if (type === 'fixed' || type === 'fixed_unit' || type === 'fixed_order') return 'fixed_unit';
    if (type === 'none') return 'none';
    return 'percentage';
  };
  const qtyBounds = (settings) => {
    const selectable = !(settings && settings.show_quantity === false);
    const min = selectable && settings && settings.set_min_quantity ? Math.max(1, +settings.min_quantity || 1) : 1;
    const max = selectable && settings && settings.set_max_quantity ? Math.max(min, +settings.max_quantity || 10) : 99;
    const def = Math.max(min, Math.min(max, +(settings && settings.default_quantity) || 1));
    return { min, max, def };
  };
  const quotePrice = (basePrice, quantity, settings, currency, ctx) => {
    const base = Math.max(0, +basePrice || 0);
    const qty = Math.max(1, +quantity || 1);
    const type = discountEnabled(settings) ? normalizeDiscountType(settings.discount_type) : 'none';
    const value = discountValue(settings);
    let finalUnit = base;
    let discountAmount = 0;
    let subtotal = roundCurrency(base * qty, currency);
    if (type === 'percentage') {
      finalUnit = roundCurrency(Math.max(base * (1 - value / 100), 0), currency);
      discountAmount = roundCurrency(Math.max(base - finalUnit, 0), currency);
      subtotal = roundCurrency(finalUnit * qty, currency);
    } else if (type === 'fixed_unit') {
      finalUnit = roundCurrency(Math.max(base - value, 0), currency);
      discountAmount = roundCurrency(Math.max(base - finalUnit, 0), currency);
      subtotal = roundCurrency(finalUnit * qty, currency);
    }
    const amountText = formatMoney(discountAmount, currency) +
      ' ' + String(currency || 'USD').toUpperCase();
    return {
      basePrice: roundCurrency(base, currency), finalUnit, discountAmount, subtotal, quantity: qty,
      savingsText: discountAmount > 0 ? ('Save ' + amountText) : '',
    };
  };
  const activeSubscription = (product) => {
    const plan = product && product.subscription;
    if (!plan || plan.status === 'draft' || plan.status === 'inactive' || plan.status === 'disabled') return null;
    return plan;
  };
  const previewInstrument = () => {
    try {
      const query = String(location.hash || '').split('?')[1] || '';
      return new URLSearchParams(query).get('instrument') === 'one-shot' ? 'one_shot' : '';
    } catch (_) {
      return '';
    }
  };
  const paymentSupportsSubscription = (ctx) => {
    if (previewInstrument() === 'one_shot') return false;
    const payment = ((ctx || {}).checkout || {}).payment || {};
    return payment.supports_subscription !== false;
  };
  const offerableSubscription = (product, ctx) =>
    paymentSupportsSubscription(ctx) ? activeSubscription(product) : null;
  const intervalLabel = (interval) => {
    const every = Math.max(1, +((interval && interval.every) || 1));
    const unit = String((interval && interval.unit) || 'month');
    const plural = every === 1 ? unit : (unit.endsWith('s') ? unit : unit + 's');
    return 'Delivery every ' + every + ' ' + plural;
  };
  const planRecurringUnit = (basePrice, plan, currency) => {
    const base = Math.max(0, +basePrice || 0);
    const discount = (plan && plan.discount) || {};
    const value = +discount.value || 0;
    const raw = discount.type === 'fixed' ? Math.max(base - value, 0) : Math.max(base * (1 - value / 100), 0);
    return roundCurrency(raw, currency);
  };
  const recurringCopy = (amount, currency, interval) =>
    'Then ' + formatMoney(amount, currency) + ' · ' + intervalLabel(interval);
  const SUBSCRIBE_ACCEPT = 'Subscribe and pay {total_amount} now';
  const OFFER_COPY_VARIABLES = [
    { value: '{title}', label: 'Product title' },
    { value: '{amount}', label: 'Offer price' },
    { value: '{compare_price}', label: 'Reference price' },
    { value: '{total_amount}', label: 'Total amount' },
    { value: '{discount}', label: 'Discount' },
    { value: '{savings}', label: 'Savings' },
  ];
  const OFFER_TOKEN_RE = /(\{(?:title|amount|compare_price|total_amount|discount|savings)\})/g;
  const OFFER_TOKEN_EXACT = /^\{(?:title|amount|compare_price|total_amount|discount|savings)\}$/;
  function offerTokenValues(title, quote, compareAt, settings, cur) {
    const money = (v) => formatMoney(v, cur) + ' ' + cur;
    const refVal = quote.discountAmount > 0 ? quote.basePrice : (Number(compareAt) || quote.basePrice);
    const saveVal = roundCurrency(refVal - quote.finalUnit, cur);
    const discVal = discountValue(settings);
    const discount = discountEnabled(settings) && quote.discountAmount > 0
      ? (normalizeDiscountType(settings.discount_type) === 'fixed_unit' ? money(quote.discountAmount) : (Math.min(100, discVal) + '%')) : '';
    return {
      title: title || '',
      amount: money(quote.finalUnit),
      compare_price: money(refVal),
      total_amount: money(roundCurrency(quote.subtotal + feeFor(settings, cur), cur)),
      discount,
      savings: saveVal > 0 ? money(saveVal) : '',
    };
  }
  const CONSENT_TEXT = 'I agree to the recurring charge of {recurring}. {interval}.';
  // This payment stays the offer quote unless the plan already carries an explicit first price.
  // Recurring price and cadence stay separate. Do not invent a gap between the two modes.
  const dueQuote = (base, qty, settings, currency, purchase, plan) => {
    const oneTime = quotePrice(base, qty, settings, currency);
    if (purchase !== 'subscribe' || !plan || plan.first_price == null || plan.first_price === '') return oneTime;
    const unit = roundCurrency(Math.max(0, +plan.first_price || 0), currency);
    const discountAmount = roundCurrency(Math.max(oneTime.basePrice - unit, 0), currency);
    return Object.assign({}, oneTime, {
      finalUnit: unit,
      subtotal: roundCurrency(unit * Math.max(1, +qty || 1), currency),
      discountAmount,
      savingsText: discountAmount > 0
        ? ('Save ' + formatMoney(discountAmount, currency) + ' ' + String(currency || 'USD').toUpperCase())
        : '',
    });
  };
  // First-batch Product: always display 1 SKU. maximum_products stays in settings for
  // live/legacy payloads but the panel hides it; rules + default pool still run, then clamp.
  const maxProducts = (/* settings */) => 1;
  const PRODUCT_CHROMES = { card1: 'card1', card2: 'card2', regular: 'regular' };
  function resolveProductChrome(s) {
    const raw = String((s && s.product_chrome) || '').trim();
    if (raw === 'card1' || raw === 'card2' || raw === 'regular') return raw;
    // Legacy inference (seeds before product_chrome).
    if ((s && s.offer_type_scale) === 'stacked_promo') return 'card2';
    if ((s && s.card_layout) === 'stacked' && (s && s.show_offer_panel)) return 'card2';
    if ((s && s.card_layout) === 'stacked') return 'card2';
    return 'regular';
  }
  /** Sync legacy layout flags from product_chrome without deleting old keys. */
  OS.productPriceChrome = resolveProductChrome;
  OS.productMediaSide = s => resolveProductChrome(s) !== 'card2';
  function applyProductChrome(s) {
    const chrome = resolveProductChrome(s);
    s.product_chrome = chrome;
    if (chrome === 'card1') {
      s.card_layout = 'side';
      s.cta_chrome = 'full';
      s.offer_type_scale = 'default';
      s.show_offer_panel = true;
      s.panel_include_decline = false;
      // Trust placement comes from Trust line block order — do not rewrite here.
    } else if (chrome === 'card2') {
      s.card_layout = 'stacked';
      s.cta_chrome = 'full';
      s.offer_type_scale = 'stacked_promo';
      s.show_offer_panel = true;
    } else {
      s.card_layout = 'side';
      s.cta_chrome = 'full';
      s.offer_type_scale = 'default';
      s.show_offer_panel = false;
    }
    return chrome;
  }
  const availableVariant = (variant) => variant && variant.available !== false && +variant.price > 0 &&
    (variant.inventory == null || variant.inventory > 0 || variant.allowOversell);
  // One renderer is shared by the initial preview and interactive variant updates.
  const variantPickerMarkup = (s, product, selectedId, alreadyAdded, cur) => {
    const variants = product.variants || [];
    const selected = variants.find(v => v.id === selectedId);
    const parts = v => String(v.title || '').split(/\s*\/\s*/);
    const selectedParts = selected ? parts(selected) : [];
    const axes = Array.isArray(product.optionAxes) && product.optionAxes.length
      ? product.optionAxes : Array.from({ length: Math.max(1, ...variants.map(v => parts(v).length)) }, (_, i) => ({
        name: i === 0 && variants.some(v => parts(v).length > 1) ? 'Color' : i === 1 ? 'Size' : (s.variant_label || product.variantLabel || 'Variant'),
        values: [...new Set(variants.map(v => parts(v)[i]).filter(Boolean))].map(value => ({ value })),
      }));
    const priceLabel = v => s.show_variant_price ? ' · ' + formatMoney(+v.price || +product.price || 0, cur) : '';
    const options = variants.filter(v => !s.hide_sold_out || availableVariant(v)).map(v =>
      '<option value="' + esc(v.id) + '" data-base-price="' + (+v.price || +product.price || 0) +
      '" data-compare="' + (+v.compareAt || 0) + '" data-inventory="' + (stockCount(product, v) ?? '') +
      '" data-sku="' + esc(skuFor(product, v)) +
      '" data-image="' + esc(v.image || product.image || '') + '"' +
      (!availableVariant(v) ? ' disabled' : '') + (v.id === selectedId ? ' selected' : '') +
      '>' + esc(v.title) + priceLabel(v) + '</option>').join('');
    const combined = s.combine_variants_dropdown && s.picker_type === undefined;
    const select = '<select data-offer-variant aria-label="' + esc(s.variant_label || 'Variant') + '"' +
      (combined ? '' : ' class="cko-variant-hidden" hidden') + (alreadyAdded ? ' disabled' : '') + '>' +
      (!selected ? '<option value="" selected>Select</option>' : '') + options + '</select>';
    if (combined) return '<label class="cko-choice cko-variant-choice">' +
      (s.show_group_title === false ? '' : '<span>' + esc(s.variant_label || 'Variant') + '</span>') + select + '</label>';
    const groups = axes.map((axis, i) => {
      const colorAxis = /colou?r/i.test(axis.name || '') || (i === 0 && axes.length > 1);
      const swatches = colorAxis && s.swatches !== false;
      const dropdown = s.picker_type === 'dropdown' && !swatches;
      const shape = swatches ? (s.shape || 'normal') : 'normal';
      const style = swatches ? (s.swatch_style || 'color') : 'text';
      const values = (axis.values || []).map((opt, index) => {
        const value = String(opt.value || opt);
        const candidates = variants.filter(v => parts(v)[i] === value);
        const compatible = candidates.filter(v => parts(v).every((part, j) => j >= i || !selectedParts[j] || part === selectedParts[j]));
        const available = compatible.some(availableVariant);
        if (s.hide_sold_out && !available) return '';
        const on = selectedParts[i] === value;
        const match = compatible.find(availableVariant) || candidates.find(availableVariant) || candidates[0];
        const label = value + (match ? priceLabel(match) : '');
        if (dropdown) return '<option value="' + esc(value) + '"' + (on ? ' selected' : '') +
          (!available ? ' disabled' : '') + '>' + esc(label) + '</option>';
        const color = opt.color || (product.swatches || [])[index] ||
          ({ sand: '#c8b6a6', sage: '#9fb0a0', indigo: '#4b0082' }[value.toLowerCase()]) ||
          (window.CSS?.supports('color', value) ? value : '');
        const image = opt.image || match?.image || product.image || '';
        const visual = style === 'image' && image
          ? '<img src="' + esc(image) + '" alt="' + esc(value) + '">'
          : style === 'color' && color ? '<span style="background:' + esc(color) + '"></span>' : esc(label);
        return '<button type="button" class="cko-variant-option' + (on ? ' on' : '') +
          '" data-offer-axis="' + i + '" data-axis-value="' + esc(value) + '" aria-pressed="' + on +
          '" aria-label="' + esc(axis.name + ': ' + value) + '" title="' + esc(value) + '"' +
          (alreadyAdded || !available ? ' disabled' : '') + '>' + visual + '</button>';
      }).join('');
      return '<div class="cko-axis">' + (s.show_group_title === false ? '' :
        '<div class="cko-axis-label">' + esc(axis.name) + ': <strong>' + esc(selectedParts[i] || '') + '</strong></div>') +
        (dropdown ? '<select class="cko-axis-select" data-offer-axis-select="' + i + '" aria-label="' + esc(axis.name) + '"' +
          (alreadyAdded ? ' disabled' : '') + '>' + (!selected ? '<option value="" selected>Select</option>' : '') + values + '</select>' :
          '<div class="cko-variant-options" data-swatch-style="' + style + '" data-swatch-shape="' + shape +
          '" data-swatch-ring="' + (swatches && !!s.swatch_ring) + '" data-size-style="' +
          (!swatches && s.picker_type !== 'dropdown' ? s.size_style || 'default' : 'default') + '">' + values + '</div>') + '</div>';
    }).join('');
    return '<div class="cko-axes" data-variant-picker>' + groups + select + '</div>';
  };
  const stockCount = (product, variant) => {
    if (variant && variant.inventory != null && variant.inventory !== '') return Math.max(0, +variant.inventory || 0);
    if (product && product.inventory != null && product.inventory !== '') return Math.max(0, +product.inventory || 0);
    return null;
  };
  const stockView = (settings, count, available) => {
    const st = settings || {};
    const threshold = st.low_stock_threshold == null || st.low_stock_threshold === '' ? 5 : Math.max(0, +st.low_stock_threshold || 0);
    const showCount = st.show_count !== false;
    const tidy = (text) => String(text || '').replace(/\{n\}/g, showCount ? String(count) : '').replace(/\s{2,}/g, ' ').replace(/\s+([,·-])/g, '$1').trim();
    let state = 'in';
    if (available === false || count <= 0) state = 'out';
    else if (count <= threshold) state = 'low';
    let text;
    if (state === 'out') text = st.sold_out_text || 'Sold out';
    else if (state === 'low') text = tidy(st.low_stock_text || 'Low stock - {n} items left');
    else {
      const custom = String(st.custom_text || '').trim();
      text = custom ? tidy(custom) : (showCount ? ('In stock · ' + count + ' left') : 'In stock');
    }
    const color = state === 'out' ? '#D72C2C' : (state === 'low' ? (st.status_color || '#f59e0b') : (st.in_stock_color || '#10a443'));
    return {
      state: state,
      text: text,
      color: color,
      style: st.status_style || 'dot',
      size: Math.max(10, Math.min(50, +st.font_size || 14)),
    };
  };
  const stockMarkup = (settings, product, variant) => {
    const count = stockCount(product, variant && variant.id ? variant : null);
    const available = variant && variant.id ? availableVariant(variant) : !(product && product.available === false);
    const view = stockView(settings, count, available);
    const st = settings || {};
    const mark = view.style === 'text-only' ? ''
      : '<i class="cko-stock-mark' + (view.style === 'badge' ? ' is-badge' : '') + '" style="background:' + esc(view.color) + '"></i>';
    return '<p class="cko-stock' + (view.style === 'badge' ? ' is-badge' : '') + '" data-offer-stock' +
      (count == null ? ' hidden' : '') + ' data-fallback="' + (count ?? '') + '"' +
      ' data-show-count="' + (st.show_count === false ? '0' : '1') + '"' +
      ' data-custom="' + esc(st.custom_text || '') + '"' +
      ' data-threshold="' + esc(String(st.low_stock_threshold == null || st.low_stock_threshold === '' ? 5 : st.low_stock_threshold)) + '"' +
      ' data-low="' + esc(st.low_stock_text || 'Low stock - {n} items left') + '"' +
      ' data-sold="' + esc(st.sold_out_text || 'Sold out') + '"' +
      ' data-style="' + esc(view.style) + '"' +
      ' data-in-color="' + esc(st.in_stock_color || '#10a443') + '"' +
      ' data-low-color="' + esc(st.status_color || '#f59e0b') + '"' +
      ' data-size="' + view.size + '"' +
      ' style="color:' + esc(view.color) + ';font-size:' + view.size + 'px">' +
      mark + '<span data-offer-stock-text>' + esc(view.text) + '</span></p>';
  };
  const upsellPreviewKey = (ctx) => 'offer-preview-upsell:' +
    String((ctx || {}).checkoutPage === 'upsell'
      ? ((ctx || {}).checkoutTemplateId || 'default')
      : ((ctx || {}).precedingUpsellTemplateId || 'default'));
  const catalogOf = (offer) => {
    const products = Array.isArray(offer && offer.catalog) ? offer.catalog
      : Array.isArray(offer && offer.products) ? offer.products : [offer || {}];
    return products.filter(Boolean);
  };
  const productRef = (value) => {
    if (value && typeof value === 'object') {
      return { productId: String(value.productId || ''), variantId: String(value.variantId || '') };
    }
    const parts = String(value || '').split('::');
    return { productId: parts[0] || '', variantId: parts[1] && parts[1] !== 'default' ? parts[1] : '' };
  };
  const mappingPurchasedVariantRefs = (mapping) => {
    if (mapping && Array.isArray(mapping.purchasedVariantIds)) return mapping.purchasedVariantIds;
    return mapping && mapping.purchasedProductId ? [mapping.purchasedProductId] : [];
  };
  const canonicalVariantRef = (value) => {
    const ref = productRef(value);
    return ref.productId ? ref.productId + '::' + (ref.variantId || 'default') : '';
  };
  const productsForRefs = (values, catalog) => {
    const groups = [];
    (values || []).forEach((value) => {
      const ref = productRef(value);
      let group = groups.find((item) => item.productId === ref.productId);
      if (!group) { group = { productId: ref.productId, variantIds: [], allVariants: false }; groups.push(group); }
      if (ref.variantId) {
        if (group.variantIds.indexOf(ref.variantId) < 0) group.variantIds.push(ref.variantId);
      } else {
        group.allVariants = true;
      }
    });
    return groups.map((group) => {
      const source = catalog.find((product) => product.id === group.productId);
      if (!source) return null;
      const product = Object.assign({}, source);
      if (!group.allVariants && group.variantIds.length) {
        const byId = new Map((source.variants || []).map(v => [String(v.id), v]));
        product.variants = group.variantIds.map(id => byId.get(id)).filter(Boolean);
        const firstAvailable = product.variants.find(availableVariant);
        if (!firstAvailable) return null;
        product.selectedVariantId = firstAvailable.id;
      }
      return product;
    }).filter(Boolean);
  };
  const effectivePrice = (product, settings, currency, ctx) => {
    if (!product) return 0;
    const variants = Array.isArray(product.variants) ? product.variants : [];
    const selected = variants.find((variant) => variant.id === product.selectedVariantId && availableVariant(variant)) ||
      variants.find(availableVariant);
    const value = +(selected ? selected.price : product.price);
    if (!Number.isFinite(value) || value <= 0) return 0;
    return quotePrice(value, 1, settings, currency, ctx).finalUnit;
  };
  const availableProduct = (product) => {
    if (!product || product.deleted || product.status === 'draft' || product.status === 'inactive' ||
        product.published === false || product.marketSupported === false || product.available === false ||
        (product.inventory != null && product.inventory <= 0 && !product.allowOversell)) return false;
    const variants = Array.isArray(product.variants) ? product.variants : [];
    if (variants.length) {
      if (product.selectedVariantId) {
        return availableVariant(variants.find((variant) => variant.id === product.selectedVariantId));
      }
      return variants.some(availableVariant);
    }
    return +product.price > 0;
  };
  const acceptedIds = () => Object.keys((OS.ckState && OS.ckState['post-purchase-accepted']) || {});
  function orderLines(ctx) {
    const offer = ctx.offer || {};
    const mock = Array.isArray(offer.mockOrderProducts) ? offer.mockOrderProducts : [];
    return { lines: mock.map((line, index) => Object.assign({ orderIndex: index }, line)), usingMock: true };
  }
  function resolveRecommendation(settings, ctx) {
    const offer = ctx.offer || {};
    const catalog = catalogOf(offer);
    const order = orderLines(ctx);
    const orderIds = new Set(order.lines.map((line) => line.productId));
    const liveUpsellState = (OS.ckState || {})[upsellPreviewKey(ctx)] || {};
    const liveUpsell = liveUpsellState.products;
    const livePriorIds = ctx.checkoutPage === 'downsell' && Array.isArray(liveUpsell)
      ? liveUpsell.map((item) => item.productId) : [];
    const priorIds = new Set((offer.previouslyDisplayedProductIds || []).concat(livePriorIds));
    const purchased = new Set(acceptedIds().concat(offer.acceptedProductIds || []));
    const max = maxProducts(settings);
    const rule = settings.recommendation_rule || 'best_sellers';
    const buyerRule = rule === 'best_sellers' || rule === 'product_type';
    let candidateRefs = [], matchedMapping = null;
    let upsellThreshold = null;
    const selectedType = String(settings.recommended_product_type || '').trim();

    const applyDownsellPriceGate = (pool) => {
      let refs = pool.map((product) => product.id);
      if (ctx.checkoutPage !== 'downsell') return refs;
      const preceding = liveUpsellState.generated && Array.isArray(liveUpsell)
        ? liveUpsell : (offer.precedingUpsellOfferProducts || []);
      const prices = preceding.map((item) => +item.effectivePrice)
        .filter((price) => Number.isFinite(price) && price >= 0);
      upsellThreshold = prices.length ? Math.min.apply(null, prices) : null;
      // No prior upsell price: skip the threshold (keep other filters). Do not empty the pool.
      if (upsellThreshold == null) return refs;
      return pool.filter((product) => effectivePrice(product, settings, offer.currency, ctx) < upsellThreshold)
        .map((product) => product.id);
    };

    if (rule === 'best_sellers') {
      const ranked = catalog.slice().sort((a, b) =>
        ((a.bestSellerRank == null ? 9999 : a.bestSellerRank) - (b.bestSellerRank == null ? 9999 : b.bestSellerRank))
      ).slice(0, 20);
      candidateRefs = applyDownsellPriceGate(ranked);
    } else if (rule === 'product_type') {
      // Candidates keep Shopify catalog order among the selected product.type; no bestseller re-rank.
      const typed = selectedType
        ? catalog.filter((product) => productTypeOf(product) === selectedType)
        : [];
      candidateRefs = applyDownsellPriceGate(typed);
    } else if (rule === 'mapping') {
      const mappings = Array.isArray(settings.product_mappings) ? settings.product_mappings : [];
      matchedMapping = mappings.find((mapping) => mappingPurchasedVariantRefs(mapping).some((value) => {
        const ref = productRef(value);
        return order.lines.some((line) => line.productId === ref.productId &&
          (!ref.variantId || ref.variantId === String(line.variantId || 'default')));
      }) && Array.isArray(mapping.recommendedProductIds) && mapping.recommendedProductIds.length) || null;
      candidateRefs = matchedMapping ? matchedMapping.recommendedProductIds.slice() : [];
    } else if (rule === 'most_expensive' || rule === 'least_expensive') {
      const ranked = order.lines.filter((line) => +line.quantity > 0 && (+line.paidAmount / +line.quantity) > 0).sort((a, b) => {
        const delta = (+a.paidAmount / +a.quantity) - (+b.paidAmount / +b.quantity);
        return (rule === 'most_expensive' ? -delta : delta) || ((a.orderIndex || 0) - (b.orderIndex || 0));
      });
      candidateRefs = ranked.map((line) => line.variantId ? line.productId + '::' + line.variantId : line.productId);
    } else {
      candidateRefs = Array.isArray(settings.specific_products) ? settings.specific_products.slice() : [];
    }

    const seen = new Set();
    const filtered = [];
    const allowOriginalPrimary = rule === 'most_expensive' || rule === 'least_expensive';
    const append = (refs, isDefault) => {
      productsForRefs(refs, catalog).forEach((product) => {
        const id = product.id;
        if (allowOriginalPrimary && !isDefault && filtered.length >= 1) return;
        if (filtered.length >= max || seen.has(id)) return;
        seen.add(id);
        if (!availableProduct(product) || purchased.has(id)) return;
        if (rule !== 'specific' && priorIds.has(id)) return;
        if (buyerRule && ctx.checkoutPage === 'downsell' &&
            upsellThreshold != null &&
            effectivePrice(product, settings, offer.currency, ctx) >= upsellThreshold) return;
        // Merchant-picked Specific / Mapping may still preview ordered lines. Buyer rules
        // (Best sellers / Product type) always skip original-order products, including defaults.
        const allowOrdered = rule === 'specific' || rule === 'mapping' ||
          (allowOriginalPrimary && !isDefault);
        if (orderIds.has(id) && !allowOrdered) return;
        // Product type primary pool stays in-type. Cross-type only via explicit default fill.
        if (!isDefault && rule === 'product_type' && selectedType && productTypeOf(product) !== selectedType) return;
        filtered.push(product);
      });
    };
    append(candidateRefs, false);
    const primaryCount = filtered.length;
    const defaults = Array.isArray(settings.default_products) ? settings.default_products : [];
    // Live: defaults only fill when the merchant explicitly turns the toggle on.
    // When ON, defaults may cross type after the primary filter (Product type rule).
    const shouldUseDefaults = settings.fill_default_products === true && (primaryCount === 0 || primaryCount < max);
    if (shouldUseDefaults) append(defaults, true);

    return {
      products: filtered.slice(0, max),
      rule,
      ruleLabel: RULE_LABELS[rule] || RULE_LABELS.specific,
      matchedMapping,
      order,
      primaryCount,
      defaultProductsUsed: filtered.length > primaryCount,
      noMappingMatched: rule === 'mapping' && !matchedMapping,
      upsellThreshold,
      selectedProductType: selectedType,
      candidatePoolSize: rule === 'product_type'
        ? (selectedType ? catalog.filter((product) => productTypeOf(product) === selectedType).length : 0)
        : Math.min(20, catalog.length),
    };
  }
  function discountIssues(settings) {
    if (settings.apply_discount === false) return [];
    const raw = settings.discount_value;
    if (raw == null || raw === '') return [];
    const value = +raw;
    if (!Number.isFinite(value)) return ['Enter a valid discount value.'];
    if (value < 0) return ['Discount value must be 0 or greater.'];
    if (value === 0) return [];
    if (normalizeDiscountType(settings.discount_type) === 'percentage' && value > 100) {
      return ['Percentage discount must be between 0 and 100.'];
    }
    if (Math.abs(value * 100 - Math.round(value * 100)) > 1e-8) {
      return ['Discount value supports up to 2 decimal places.'];
    }
    return [];
  }
  // Live: layout=list|grid; imagePosition=imageLeft|imageRight.
  // Legacy seeds used multiple_layout + layout=image_left|image_right.
  // When Maximum products > 1, multi_display (List/Grid/Slider) owns arrangement;
  // layout is kept for live parity / legacy seeds only.
  function desktopLayout(s) {
    if (Math.max(1, +s.maximum_products || 4) > 1) {
      const multi = s.multi_display || 'list';
      if (multi === 'grid') return 'grid';
      return 'list';
    }
    const v = s.layout || s.multiple_layout || 'list';
    return (v === 'grid' || v === 'list') ? v : 'list';
  }
  function imagePosition(s) {
    const v = s.image_position || ((s.layout === 'image_right' || s.layout === 'image_left') ? s.layout : '') || 'image_left';
    if (v === 'image_right' || v === 'imageRight' || v === 'right') return 'image_right';
    return 'image_left';
  }
  function normalizeImagePosition(raw) {
    const v = String(raw || '').trim();
    if (v === 'image_right' || v === 'imageRight' || v === 'right') return 'image_right';
    if (v === 'image_left' || v === 'imageLeft' || v === 'left') return 'image_left';
    return '';
  }
  function isSingleOfferCap(/* s */) {
    // Product first batch is always single-SKU display.
    return true;
  }
  function previewBasePrice(settings, ctx) {
    try {
      const rec = resolveRecommendation(settings || {}, ctx || {});
      const product = rec.products && rec.products[0];
      if (!product) return null;
      const variants = Array.isArray(product.variants) ? product.variants : [];
      const selected = variants.find((v) => v.id === product.selectedVariantId && availableVariant(v))
        || variants.find(availableVariant);
      const value = +(selected ? selected.price : product.price);
      return Number.isFinite(value) && value > 0 ? value : null;
    } catch (_) {
      return null;
    }
  }
  function discountPreviewHtml(settings, ctx, variantBase) {
    // Live Offer Discount: Price preview under Discount value, using the current offer product.
    const currency = String((((ctx || {}).offer || {}).currency) || 'USD').toUpperCase();
    const qty = Math.max(1, +(settings && settings.default_quantity) || 1);
    const base = variantBase == null ? previewBasePrice(settings, ctx) : variantBase;
    const quote = quotePrice(base ?? 0, qty, settings, currency, ctx);
    const issues = discountIssues(settings);
    const saved = quote.discountAmount;
    const payLabel = formatMoney(quote.finalUnit, currency);
    const note = 'Calculated from the current selling price.\nShopify discounts and compare-at price are not applied.';
    const body = issues.length
      ? '<div class="cko-disc-error">' + esc(issues[0]) + '</div>'
      : base == null ? '<p>No eligible offer products</p>'
      : '<p>If your product is ' + formatMoney(base, currency) + ', customer pays <strong>' +
          payLabel + '</strong> (saves ' + formatMoney(saved, currency) + ').</p>';
    return '<div class="cko-disc-preview" data-discount-preview data-discount-section="' + esc(ctx?.sectionId || '') + '">' +
      '<div class="cko-disc-preview-head"><strong>Price preview</strong><span>' + esc(currency) + '</span></div>' +
      body +
      '<p class="cko-disc-note">' + esc(window.I18N?.t?.(note) || note) + '</p>' +
    '</div>';
  }
  function updateDiscountPreview(settings, ctx) {
    const node = document.querySelector('[data-discount-preview]');
    if (!node) return;
    const html = discountPreviewHtml(settings, ctx);
    if (!html) { node.remove(); return; }
    const wrap = document.createElement('div');
    wrap.innerHTML = html;
    const next = wrap.firstElementChild;
    if (next) node.replaceWith(next);
  }
  OS.updateOfferDiscountPreview = updateDiscountPreview;
  OS.productDiscountPreview = (values, ctx) => discountPreviewHtml(Object.assign({}, ctx?.sectionSettings, values), ctx);

  function discountSettings(settings, blocks) {
    const owner = findProductBlock(blocks, 'price', true)?.settings || {};
    const result = {...settings};
    for (const key of ['apply_discount','discount_type','discount_value','discount_name']) {
      if (Object.hasOwn(owner,key)) result[key] = owner[key];
    }
    return result;
  }

  // Display savings are per unit. Only quote.discountAmount is an actual order discount.
  function displayQuote(q, catalogCompare, currency) {
    const ref = q.discountAmount > 0 ? q.basePrice : Number(catalogCompare) || 0;
    const gap = roundCurrency(Math.max(0,ref - q.finalUnit),currency);
    return {ref,gap};
  }
  function secondaryQuote(q, catalogCompare, currency, valid) {
    if (!valid) return '';
    const {ref,gap} = displayQuote(q,catalogCompare,currency);
    const money = n => esc(formatMoney(n,currency) + ' ' + currency);
    return (gap > 0 ? '<s>' + money(ref) + '</s> ' : '') +
      '<strong>' + money(q.finalUnit) + '</strong> each' +
      (gap > 0 ? ' (Save ' + Math.round(100 * gap / ref) + '%, ' + money(gap) + ' each)' : '') +
      (q.quantity > 1 ? ' / Subtotal: ' + money(q.subtotal) : '');
  }
  function priceMarkup(p, chrome, q, catalogCompare, fee, currency, ctx, valid = true) {
    const money = n => esc(formatMoney(n,currency) + ' ' + currency);
    const {ref,gap} = displayQuote(q,catalogCompare,currency);
    const hasCompare = valid && gap > 0 && p.show_compare_price !== false;
    const layout = chrome === 'card1' ? 'total' : chrome === 'card2' ? p.stacked_price_layout || 'compare-above' : p.regular_price_layout || 'inline';
    const line = parts => parts.some(Boolean) ? '<div class="cko-price-row">' + parts.join('') + '</div>' : '';
    const label = (cls, txt) => txt ? '<span class="' + cls + '">' + esc(String(txt)) + '</span>' : '';
    const compare = hasCompare ? '<span class="cko-ref">' + label('cko-ref-label',p.compare_label) +
      '<s class="cko-compare" data-offer-base>' + money(ref) + '</s></span>' : '';
    const color = (raw, fb) => /^(?:#[\da-f]{3,8}|transparent)$/i.test(raw || '') ? raw : fb;
    const size = Math.min(120,Math.max(10,Number(p.size) || 24));
    const current = '<strong data-offer-price style="font-size:' + size + 'px;color:' + color(p.price_color,'var(--ck-text,#1f1f1f)') + '">' +
      (valid ? money(q.finalUnit) : 'Unavailable') + '</strong>';
    const prefix = label('cko-price-prefix',p.price_prefix);
    const unit = label('cko-price-unit',p.unit_text);
    let badge = '';
    if (p.show_saving !== false && valid && gap > 0) {
      const txt = ({text:'Sale',label:String(p.saving_label || '').trim() || 'Save',fixed:'Save ' + formatMoney(gap,currency) + ' ' + currency,
        percentage:'Save ' + Math.round(100 * gap / ref) + '%'})[p.saving_type || 'percentage'];
      const bg = color(p.saving_bg,'var(--cko-sale-color,#D92D20)');
      const style = p.saving_style === 'filled' ? 'background:' + bg + ';color:' + color(p.saving_text_color,'#fff')
        : p.saving_style === 'outline' ? 'border:1px solid ' + bg + ';color:' + bg : 'color:' + color(p.savings_color,'#121927');
      if (txt) badge = '<span class="cko-save' + (['filled','outline'].includes(p.saving_style) ? ' badge' : '') + '" data-offer-savings style="' + style + '">' +
        (p.saving_icon ? '<span aria-hidden="true">&#9733; </span>' : '') + esc(txt) + '</span>';
    }
    let pos = p.saving_position || 'right';
    if (pos === 'compare' && !hasCompare) pos = 'right';
    const withCompare = [compare,pos === 'compare' ? badge : ''];
    const withPrice = [pos === 'left' ? badge : '',layout === 'separate-prefix' ? '' : prefix,current,layout === 'total' ? '' : unit,pos === 'right' ? badge : ''];
    let html;
    if (layout === 'inline') html = line([...withCompare,...withPrice]);
    else if (layout === 'total') html = line(withPrice) + line([unit]) + line([label('cko-price-total','Total: ' + formatMoney(roundCurrency(q.subtotal + fee,currency),currency) + ' ' + currency),...withCompare]);
    else if (layout === 'compare-below') html = line(withPrice) + line(withCompare);
    else html = line(withCompare) + (layout === 'separate-prefix' ? line([prefix]) : '') + line(withPrice);
    if (pos === 'below') html += line([badge]);
    if (p.show_taxes) {
      const page = ctx?.sample?.pages?.find(x => x.id === ctx.shippingPolicyId);
      html += '<small class="cko-price-note">Taxes calculated at checkout.' + (page ? ' <button type="button" data-price-policy>' + esc(page.title) + '</button>' : '') + '</small>';
    }
    return html;
  }

  const blkUid = (p) => (p || 'blk') + '-' + Math.random().toString(36).slice(2, 7);
  function productBlockKinds() {
    return window.OS_OFFER_PRODUCT_BLOCKS || {};
  }
  function findProductBlock(blocks, kind, includeHidden) {
    const list = Array.isArray(blocks) ? blocks : [];
    return list.find((b) => b && b.kind === kind && (includeHidden || !b.hidden)) || null;
  }
  function isInlineProductText(block) {
    return block.kind === 'text' || (block.kind === 'trust' && block.settings?.text_placement === 'inline');
  }
  function legacyTrustBlock(blocks, includeHidden) {
    return (blocks || []).find(b => b && b.kind === 'trust' && !isInlineProductText(b) && (includeHidden || !b.hidden));
  }
  function productRating(product, b) {
    const score = Number(product.rating);
    if (!Number.isFinite(score) || score <= 0) return '';
    const single = b.layout === 'single-icon';
    const boxed = !single && (b.star_style || 'boxed') === 'boxed';
    const color = esc(b.color || (boxed ? '#0f3636' : '#f5b301'));
    const stars = Array.from({ length: single ? 1 : 5 }, (_, i) => {
      const filled = score >= i + 0.75;
      const fill = boxed ? '#fff' : filled ? color : '#d8dce3';
      return '<span class="cko-rating-star' + (boxed ? ' boxed" style="background-color:' + (filled ? color : '#dcdce6') : '') +
        '"><svg viewBox="0 0 24 24" aria-hidden="true" fill="' + fill + '" stroke="none"><path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/></svg></span>';
    }).join('');
    const style = single && b.style === 'stars-and-count' ? 'stars-and-reviews' : (b.style || 'stars-rating-custom');
    const reviews = Number(product.reviewCount || 0).toLocaleString() + ' ' + (b.review_label || 'reviews');
    const custom = b.custom_text == null ? 'Trusted by 2000+' : b.custom_text;
    const rating = score.toFixed(1);
    const text = style === 'stars-and-count' ? reviews : style === 'stars-and-reviews' ? rating + ' (' + reviews + ')' :
      style === 'stars-custom' ? custom : rating + '/5 ' + custom;
    const size = Math.max(8, Math.min(48, Number(b.size) || 14));
    return '<div class="cko-rating" style="font-size:' + size + 'px"><span class="cko-rating-stars">' + stars + '</span>' +
      (text ? '<span class="cko-rating-text" style="color:' + esc(b.text_color || 'var(--ck-text,#000)') +
        (b.underline_text && (style === 'stars-custom' || style === 'stars-rating-custom')
          ? ';text-decoration:underline;text-underline-offset:3px' : '') + '">' + esc(text) + '</span>' : '') + '</div>';
  }
  function richFieldMarkup(settings, key, fallback) {
    const RT = window.BSRichText;
    if (RT && typeof RT.textMarkup === 'function') return RT.textMarkup(settings, key, fallback);
    return esc(String((settings && settings[key]) || fallback || ''));
  }
  function inlineHeadingHtml(value) {
    const RT = window.BSRichText;
    if (!value) return '';
    if (RT && typeof value === 'object') return RT.titleHtml(value);
    if (RT && typeof RT.cleanTitle === 'function') return RT.cleanTitle(String(value));
    return esc(String(value));
  }
  function copyBlockStyles(bs) {
    const styles = [];
    if (bs.width === 'fill') styles.push('width:100%');
    if (bs.alignment) styles.push('text-align:' + bs.alignment);
    if (bs.background) {
      styles.push('background:' + esc(bs.background_color || '#ffffff'));
      styles.push('border-radius:' + (Number(bs.corner_radius) || 0) + 'px');
    }
    [['padding_top', 'padding-top'], ['padding_bottom', 'padding-bottom'], ['padding_left', 'padding-left'], ['padding_right', 'padding-right']]
      .forEach(([k, css]) => { if (bs[k] != null && bs[k] !== '') styles.push(css + ':' + Number(bs[k]) + 'px'); });
    return styles.join(';');
  }
  const productBlockPaths = {
    box: 'M3 7l9-5 9 5v10l-9 5-9-5z M3 7l9 5 9-5 M12 12v10',
    return: 'M3 4v6h6 M3 10a9 9 0 1 1 1 7',
    fire: 'M12 2c1 6-5 6-4 11-2-1-2-3-2-4C0 18 9 22 12 22c7 0 13-9 0-20z',
    heart: 'M12 21 3 12C-2 4 7 0 12 7 17 0 26 4 21 12z',
    truck: 'M2 17V5h13v12H8 M15 9h4l3 4v4h-1 M4 18a2 2 0 1 0 4 0 2 2 0 1 0-4 0 M17 18a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
    star: 'm12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z',
  };
  function productBlockIcon(name, size, image) {
    if (image) return '<img class="cko-icon-img" style="width:' + size + 'px;height:' + size + 'px" src="' + esc(image) + '" alt="">';
    if (!name || name === 'none') return '';
    const svg = window.OS_THEME_ICONS?.svg?.(name, size);
    if (svg || !Object.hasOwn(productBlockPaths, name)) return svg || '';
    return '<svg aria-hidden="true" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="' + productBlockPaths[name] + '"/></svg>';
  }
  function productBadgesHtml(product, shown, currency, bs) {
    bs = bs || {};
    const tags = [];
    (Array.isArray(product.tags) ? product.tags : []).forEach((raw) => {
      const text = String(raw || '');
      let m = text.match(/^tag__hot_(.+)$/i);
      if (m) { tags.push({ kind: 'hot', label: m[1] }); return; }
      m = text.match(/^tag__new_(.+)$/i);
      if (m) tags.push({ kind: 'new', label: m[1] });
    });
    if (!tags.length && product.productType) tags.push({ kind: 'hot', label: product.productType });
    const badgeIcon = productBlockIcon(bs.badge_icon, 14, bs.badge_icon_image);
    const chip = (label, bg, color, extra, outline, icon = '') =>
      '<span class="pdp-tag' + (outline ? ' outline' : '') + (extra || '') + '" style="' +
      (outline ? 'color:' + esc(bg) + ';background:transparent;border:1px solid currentColor' :
        'background:' + esc(bg) + ';color:' + esc(color)) + '">' + icon + esc(label) + '</span>';
    let html = tags.map((t) => {
      const bg = t.kind === 'new' ? (bs.new_badge_bg || '#FFC439') : (bs.hot_badge_bg || '#103635');
      const color = t.kind === 'new' ? (bs.new_badge_text_color || '#ffffff') : (bs.hot_badge_text_color || '#ffffff');
      return chip(t.label, bg, color, t.kind === 'new' ? '' : ' sale', bs.custom_tag_style === 'outline', badgeIcon);
    }).join('');
    const compare = Number(shown.compareAt || product.compareAt || 0);
    const price = Number(shown.price || product.price || 0);
    if (bs.show_sold_out && shown && shown.available === false) html += chip('Sold out', '#6b7280', '#ffffff');
    if (bs.show_saving !== false && compare > price) {
      const pct = Math.round((1 - price / compare) * 100);
      const label = bs.saving_type === 'fixed' ? '-' + formatMoney(compare - price, currency)
        : bs.saving_type === 'text' ? 'Sale' : bs.saving_type === 'label' ? String(bs.saving_label || '').trim() || 'Save' : '-' + pct + '%';
      const saving = chip(label, bs.saving_bg || OS.themeColor('sale_color', '#D92D20'), bs.saving_text_color || '#ffffff',
        ' sale', bs.saving_style === 'outline', bs.saving_icon ? productBlockIcon('star', 14) : '');
      html = bs.saving_position === 'left' ? saving + html : html + saving;
    }
    if (!html && !bs.show_saving) return '';
    const gap = Number(bs.badge_gap ?? 8);
    const justify = bs.badge_position === 'right' ? 'flex-end' : 'flex-start';
    return '<div class="cko-badges" style="display:' + (html ? 'flex' : 'none') + ';flex-wrap:wrap;gap:' + gap + 'px;justify-content:' + justify + '">' + html + '</div>';
  }
  function richContentHtml(raw) {
    if (raw == null || raw === '') return '';
    const RT = window.BSRichText;
    if (typeof raw === 'object' && RT) return RT.textMarkup(raw, 'html', '');
    if (RT && typeof RT.bodyMarkup === 'function') return RT.bodyMarkup(String(raw));
    return esc(String(raw));
  }
  function productDescriptionBlockHtml(b, product) {
    const bs = b.settings || {};
    const connected = bs.text_dynamic_source ?? !bs.text;
    const inner = connected ? esc(product.description || '') : richFieldMarkup(bs, 'text', '');
    if (!inner.replace(/<[^>]+>/g, '').trim()) return '';
    const style = copyBlockStyles(bs);
    return '<div class="cko-copy cko-desc-block"' + (style ? ' style="' + style + '"' : '') + '>' + inner + '</div>';
  }
  function productTextBlockHtml(b, product) {
    const bs = b.settings || {};
    const source = bs.text_dynamic_source;
    const inner = source === true || source === 'resource.text'
      ? esc(product?.description || '') : richFieldMarkup(bs, 'text', '');
    if (!inner.replace(/<[^>]+>/g, '').trim()) return '';
    const styleClass = ' cko-text-' + esc(bs.text_style || 'body');
    return '<div class="cko-copy cko-text-block' + styleClass + '">' + inner + '</div>';
  }
  function skuFor(product, shown) {
    return String(shown.sku ?? product.sku ?? '').replace(/^SKU:\s*/i, '').trim();
  }
  function productSkuHtml(product, shown, b) {
    const bs = b.settings || {};
    const raw = skuFor(product, shown);
    const styleClass = ' cko-sku-' + esc(bs.text_style || 'body');
    return '<p class="cko-sku' + styleClass + '" data-offer-sku' + (raw ? '' : ' hidden') + '>' +
      (raw ? 'SKU: ' + esc(raw) : '') + '</p>';
  }
  function productIconTextHtml(b) {
    const bs = b.settings || {};
    const slots = [
      { icon: bs.icon_1, image: bs.image_1, heading: bs.first_heading, content: bs.first_content },
      { icon: bs.icon_2, image: bs.image_2, heading: bs.second_heading, content: bs.second_content },
      { icon: bs.icon_3, image: bs.image_3, heading: bs.third_heading, content: bs.third_content },
    ];
    const items = slots.map((slot) => {
      const heading = inlineHeadingHtml(slot.heading);
      const content = richContentHtml(slot.content);
      if (!heading.replace(/<[^>]+>/g, '').trim() && !content.replace(/<[^>]+>/g, '').trim()) return '';
      const icon = productBlockIcon(slot.icon, Number(bs.icon_size) || 20, slot.image);
      return '<div class="cko-icon-item item-' + esc(bs.item_layout || 'icon-left') + '">' +
        (icon ? '<span class="cko-icon-mark" style="color:' + esc(bs.icon_color || 'var(--ck-text)') + '">' + icon + '</span>' : '') +
        '<div class="cko-icon-copy">' + (heading ? '<div class="cko-icon-title" style="font-size:' + (Number(bs.size) || 16) + 'px;color:' +
          esc(bs.text_color || 'var(--ck-text)') + '">' + heading + '</div>' : '') +
        (content ? '<div class="cko-icon-body">' + content + '</div>' : '') + '</div></div>';
    }).filter(Boolean);
    if (!items.length) return '';
    const layout = bs.layout === 'vertical' ? 'vertical' : 'horizontal';
    const wrapStyle = [
      'display:flex', 'flex-direction:' + (layout === 'vertical' ? 'column' : 'row'), 'flex-wrap:wrap',
      'gap:' + (Number(bs.item_gap) || 24) + 'px', 'justify-content:' + ({ left: 'flex-start', center: 'center', right: 'flex-end' }[bs.alignment] || 'flex-start'),
      '--cko-icon-gap:' + Number(bs.icon_text_gap ?? 8) + 'px',
      '--cko-icon-font:var(' + (bs.font === 'heading' ? '--ck-heading-font' : '--ck-body-font') + ')',
      bs.background ? 'background:' + esc(bs.background_color || '#f6f6f6') + ';border-radius:' + Number(bs.corner_radius ?? 10) + 'px;padding:12px' : '',
      bs.text_color ? 'color:' + esc(bs.text_color) : '',
    ].filter(Boolean).join(';');
    return '<div class="cko-icon-text" data-card-style="' + esc(bs.card_style || 'none') + '" style="' + wrapStyle + '">' + items.join('') + '</div>';
  }
  function productCollapsibleHtml(b) {
    const bs = b.settings || {};
    const heading = inlineHeadingHtml(bs.heading) || esc('Overview');
    const content = richFieldMarkup(bs, 'content', 'Add product details such as fit, materials, care, or shipping notes.');
    if (!content.replace(/<[^>]+>/g, '').trim() && !heading.replace(/<[^>]+>/g, '').trim()) return '';
    const icon = productBlockIcon(bs.icon, 14);
    const iconPos = bs.icon_position === 'left' ? 'left' : 'right';
    return '<details class="cko-collapse icon-' + iconPos + '"' + (bs.open ? ' open' : '') +
      (bs.accordion_mode ? ' data-cko-accordion="1"' : '') + '>' +
      '<summary><span class="cko-collapse-sum">' +
      (iconPos === 'left' && icon ? '<span class="cko-collapse-ico">' + icon + '</span>' : '') +
      '<span class="cko-collapse-title">' + heading + '</span>' +
      '<span class="cko-collapse-mark" aria-hidden="true">+</span>' +
      (iconPos === 'right' && icon ? '<span class="cko-collapse-ico">' + icon + '</span>' : '') +
      '</span></summary><div class="cko-collapse-body">' + content + '</div></details>';
  }
  function feeFor(settings, currency) {
    return settings.shipping_mode === 'specific' ? roundCurrency(Math.max(0, Number(settings.shipping_amount) || 0), currency) : 0;
  }
  function breakdownRows(b, quote, fee, currency) {
    const money = n => formatMoney(n, currency) + ' ' + currency;
    const row = (name, value, total) => '<div class="cko-bd-row' + (total ? ' sum' : '') + '"><span>' + esc(name) + '</span><strong>' + esc(value) + '</strong></div>';
    const extra = b.show_extra !== false;
    const base = roundCurrency(quote.basePrice * quote.quantity, currency);
    const discount = roundCurrency(base - quote.subtotal, currency);
    return (extra ? row('Subtotal', money(base)) + (discount > 0 ? row('Discount', '-' + money(discount)) : '') : '') +
      (fee || !extra || b.show_free_shipping !== false ? row(b.shipping_line_name || 'Shipping', fee ? money(fee) : 'Free') : '') +
      (extra ? row('Total', money(roundCurrency(quote.subtotal + fee, currency)), true) : '');
  }
  /** Merge Product blocks into section settings for the existing card renderer (compat shim). */
  function applyBlocksToSettings(s, blocks) {
    const list = Array.isArray(blocks) ? blocks : [];
    // Accept old raw seeds too. Materialized Product data carries its own
    // quotation, regardless of the display block's existence or visibility.
    const fees = s.offer_shipping || findProductBlock(list,'price_breakdown',true)?.settings;
    if (fees) for (const k of ['shipping_mode','shipping_amount','shipping_line_name']) {
      if (s.offer_shipping || fees[k] != null) s[k]=fees[k];
    }
    if (!list.length) return s;
    const vis = (kind) => findProductBlock(list, kind, false);

    const media = vis('media');
    if (media) {
      const ms = media.settings || {};
      ['media_mode', 'use_custom_image', 'custom_image', 'custom_image_2', 'custom_image_3',
        'custom_image_4', 'custom_image_5', 'sync_variant_image', 'media_fit',
        'image_size', 'image_ratio', 'image_style', 'enable_zoom', 'desktop_media_size',
        'desktop_media_layout', 'mobile_thumbnails', 'video_player'].forEach((k) => {
        if (ms[k] !== undefined) s[k] = ms[k];
      });
      const pos = normalizeImagePosition(ms.image_position);
      if (pos) s.image_position = pos;
      if (ms.desktop_media_size) s.desktop_media_size = ms.desktop_media_size;
      s._block_hide_media = false;
    } else {
      s._block_hide_media = true;
    }

    const title = vis('title');
    if (title) {
      const ts = title.settings || {};
      if (ts.alt_title_enabled != null) s.alt_title_enabled = !!ts.alt_title_enabled;
      if (ts.alt_title != null) s.alt_title = ts.alt_title;
      s._block_hide_title = false;
    } else {
      s._block_hide_title = true;
    }

    const price = vis('price');
    if (price) {
      const ps = price.settings || {};
      if (ps.show_compare_price != null) s.show_compare_price = !!ps.show_compare_price;
      if (ps.show_saving != null) s.show_savings = !!ps.show_saving;
      else if (ps.show_savings != null) s.show_savings = !!ps.show_savings;
      if (ps.price_prefix != null) s.price_prefix = ps.price_prefix;
      if (ps.price_color != null) s.price_color = ps.price_color;
      if (ps.savings_color != null) s.savings_color = ps.savings_color;
      s._block_hide_price = false;
    } else {
      s._block_hide_price = true;
    }

    s.show_rating = !!vis('rating');

    const variant = vis('variant');
    s.show_variant = !!variant;
    if (variant) {
      const vs = variant.settings || {};
      ['variant_preselect', 'show_variant_price', 'combine_variants_dropdown', 'variant_label',
        'hide_sold_out', 'picker_type', 'swatches', 'swatch_style', 'shape', 'size_style',
        'swatch_ring', 'show_group_title'].forEach((k) => {
        if (vs[k] !== undefined) s[k] = vs[k];
      });
    }

    const accept = vis('accept');
    if (accept) {
      const as = accept.settings || {};
      ['accept_text', 'subscribe_accept_text', 'show_subscription_consent', 'subscription_consent_text',
        'accept_button_type', 'require_second_click_accept', 'accept_confirm_text',
        'show_quantity', 'quantity_label', 'default_quantity', 'set_min_quantity', 'min_quantity',
        'set_max_quantity', 'max_quantity', 'show_subscription_option', 'button_background',
        'button_size', 'button_radius', 'show_payment_note', 'payment_note'].forEach((k) => {
        if (as[k] !== undefined) s[k] = as[k];
      });
      s._acceptAppearance = window.OS_OFFER_PRODUCT_BLOCKS.accept.appearance(as,s);
      s._acceptWidth = as.accept_width;
      s._block_hide_accept = as.show_add === false;
    } else {
      s._block_hide_accept = true;
      // The quantity, purchase options and reassurance belong to the inner block.
      // Its absence must not resurrect section defaults beside a standalone CTA.
      s.show_quantity = s.show_subscription_option = s.show_payment_note = false;
    }

    const decline = vis('decline');
    if (decline) {
      const ds = decline.settings || {};
      s._declineWidth = ds.decline_width;
      ['decline_text', 'decline_button_type', 'require_second_click_decline', 'decline_confirm_text', 'decline_color'].forEach((k) => {
        if (ds[k] !== undefined) s[k] = ds[k];
      });
      if (ds.in_panel != null) s.panel_include_decline = !!ds.in_panel;
      else if (ds.panel_include_decline != null) s.panel_include_decline = !!ds.panel_include_decline;
      // 卡片1 keeps Decline outside the panel shell.
      if (resolveProductChrome(s) === 'card1') s.panel_include_decline = false;
      s._block_hide_decline = ds.embedded === false;
    } else {
      s._block_hide_decline = true;
    }

    // Trust line is a draggable block: placement = order relative to Accept / Decline.
    const visible = list.filter(b => b && !b.hidden);
    const trust = legacyTrustBlock(list, false);
    if (trust) {
      const values = trust.settings || {};
      const raw = String((values.text_format === 'html' ? values.text : values.text || values.trust_line) || '').trim();
      s.trust_line = raw;
      const ti = visible.indexOf(trust);
      const ai = visible.findIndex(b => b.kind === 'accept');
      const di = visible.findIndex(b => b.kind === 'decline');
      if (ti >= 0 && ai >= 0 && ti < ai) s.trust_line_position = 'before_accept';
      else if (ti >= 0 && di >= 0 && ti < di) s.trust_line_position = 'between_accept_decline';
      else s.trust_line_position = 'after_decline';
    } else if (list.some(b => b && b.kind === 'trust')) {
      s.trust_line = '';
    }

    return s;
  }
  function defaultProductBlocks() {
    // Fallback when a seed has no blocks — mirrors a basic 常规 card. Templates
    // should pass their own open-box / hidden map via offer-library product().
    const pair = (kind, settings, hidden) => ({ kind: kind, hidden: !!hidden, settings: settings || {} });
    return [
      pair('media', {
        media_mode: 'single', desktop_media_size: 'medium', desktop_media_layout: 'thumbs-bottom',
        image_ratio: 'square', image_size: 100, media_fit: 'cover', image_style: 'default', enable_zoom: true,
        image_position: 'image_left', sync_variant_image: true,
      }),
      pair('title', { alt_title_enabled: false, alt_title: '' }),
      pair('price', { show_compare_price: true, show_saving: true }),
      pair('rating', {}, true),
      pair('variant', { variant_preselect: 'default' }),
      pair('price_breakdown', Object.fromEntries(productBlockKinds().price_breakdown.fields
        .filter((field) => field.key).map((field) => [field.key, field.default]))),
      pair('accept', {
        accept_text: 'Add to my order · {total_amount}',
        accept_width: 100,
        accept_button_type: 'primary',
        show_quantity: true,
        show_subscription_option: true,
        show_payment_note: true,
      }),
      pair('trust', { text: '' }, true),
      pair('decline', {
        decline_text: 'No thanks, continue',
        decline_width: 33,
        decline_button_type: 'plain',
        in_panel: false,
        embedded: true,
      }),
    ];
  }

  OS.register('checkout-offer-product', {
    name: 'Product', icon: 'cart', align: 'update',
    schema: [
      // Live lidj fields + Upsell.com-verified decoration/config (align tags). Flow conditions / subscription out of scope.
      { sub: 'Product recommendation' },
      { info: 'This page shows one product from the selected rule.' },
      { key: 'recommendation_rule', label: 'Recommendation rule', control: 'select', default: 'best_sellers', options: [
        { value: 'best_sellers', label: 'Best sellers' },
        { value: 'product_type', label: 'Product type' },
        { value: 'specific', label: 'Specific products' },
        { value: 'mapping', label: 'Order product mapping' },
        { value: 'most_expensive', label: 'Most expensive purchased product' },
        { value: 'least_expensive', label: 'Least expensive purchased product' },
      ] },
      { key: 'recommended_product_type', label: 'Product type', control: 'select', default: '',
        options: productTypeOptions, refreshPanel: true, selectorPresentation: 'dropdown', searchPlaceholder: 'Search product types',
        info: 'Uses products of this type, in catalog order.',
        visibleWhen: (s) => s.recommendation_rule === 'product_type' },
      { key: 'specific_products',
        label: 'Specific product variants',
        control: 'ordered_variants', default: [], max: 10, countMax: 10,
        visibleWhen: (s) => (s.recommendation_rule || 'best_sellers') === 'specific' },
      { key: 'product_mappings', label: 'Product mappings', control: 'product_mappings', default: [], max: 50,
        visibleWhen: (s) => s.recommendation_rule === 'mapping' },
      { sub: 'Default products' },
      { key: 'fill_default_products', label: 'Fill with default products', control: 'toggle', default: false, refreshPanel: true,
        info: 'Uses a default product when the rule has no match.' },
      { key: 'default_products',
        label: 'Default product variants',
        control: 'ordered_variants', default: [], max: 10, countMax: 10,
        visibleWhen: (s) => s.fill_default_products === true },
      // Hidden in Product first batch (multi entry removed). Kept for live/legacy payloads.
      { key: 'maximum_products', label: 'Maximum products', control: 'number', default: 1, min: 1, max: 10, step: 1, refreshPanel: true, visibleWhen: () => false },
      { sub: 'Layout', visibleWhen: (_, ctx) => !!ctx?.editingTemplate },
      { key: 'product_chrome', label: 'Product layout', control: 'segmented', default: 'regular', align: 'new', refreshPanel: true,
        visibleWhen: (_, ctx) => !!ctx?.editingTemplate, options: [
        { value: 'card1', label: 'Side panel' },
        { value: 'card2', label: 'Stacked card' },
        { value: 'regular', label: 'Standard' },
      ], info: 'Choose the product structure for this template.' },
      // Legacy layout keys — kept for payloads; driven by product_chrome in render.
      { key: 'card_layout', label: 'Single product layout', control: 'segmented', default: 'side', align: 'new', refreshPanel: true, options: [
        { value: 'side', label: 'Side by side' },
        { value: 'stacked', label: 'Stacked' },
      ], visibleWhen: () => false },
      { key: 'image_position', label: 'Image position', control: 'segmented', default: 'image_left', options: [
        { value: 'image_left', label: 'Left' }, { value: 'image_right', label: 'Right' } ],
        visibleWhen: () => false },
      { key: 'multi_display', label: 'Desktop layout', control: 'segmented', default: 'list', align: 'update',
        refreshPanel: true,
        options: [
          { value: 'list', label: 'List' }, { value: 'grid', label: 'Grid' }, { value: 'slider', label: 'Slider' },
        ], visibleWhen: () => false },
      { key: 'slider_size', label: 'Slider size', control: 'range', default: 3, min: 1, max: 4, step: 1, align: 'new', visibleWhen: () => false },
      { key: 'layout', label: 'Desktop layout', control: 'segmented', default: 'list', options: [
        { value: 'list', label: 'List' }, { value: 'grid', label: 'Grid' } ], visibleWhen: () => false },
      { key: 'image_ratio', label: 'Image ratio', control: 'segmented', default: 'square', options: [
        { value: 'square', label: 'Square' }, { value: 'portrait', label: 'Portrait' } ], visibleWhen: () => false },
      { sub: 'Media', visibleWhen: () => false, align: 'new' },
      { key: 'media_mode', label: 'Image display', control: 'select', default: 'single', align: 'new', options: [
        { value: 'single', label: 'One image' },
        { value: 'carousel', label: 'Image carousel' },
        { value: 'thumbnails', label: 'Thumbnails' },
        { value: 'numbers', label: 'Numbers' },
      ], visibleWhen: () => false },
      { key: 'use_custom_image', label: 'Custom image', control: 'toggle', default: false, align: 'new', refreshPanel: true, visibleWhen: () => false },
      { key: 'custom_image', label: 'Upload custom image', control: 'image', default: '', align: 'new', visibleWhen: () => false },
      { key: 'sync_variant_image', label: 'Change image with variant', control: 'toggle', default: true, align: 'new', visibleWhen: () => false },
      { key: 'media_fit', label: 'Image fit', control: 'segmented', default: 'cover', align: 'new', options: [
        { value: 'cover', label: 'Cover' }, { value: 'contain', label: 'Contain' } ], visibleWhen: () => false },
      { key: 'image_size', label: 'Max size', control: 'range', default: 100, min: 20, max: 100, step: 5, unit: '%', align: 'new', visibleWhen: () => false },
      { sub: 'Variants', visibleWhen: () => false },
      { key: 'show_variant', label: 'Show variant picker', control: 'toggle', default: true, refreshPanel: true, visibleWhen: () => false },
      { key: 'variant_preselect', label: 'Preselected variant', control: 'select', default: 'default', align: 'new', options: [
        { value: 'default', label: 'Default product variant' },
        { value: 'first', label: 'First available' },
        { value: 'none', label: 'No preselected variant' },
      ], visibleWhen: () => false },
      { key: 'show_variant_price', label: 'Display price next to variant', control: 'toggle', default: false, align: 'new', visibleWhen: () => false },
      { key: 'combine_variants_dropdown', label: 'Combine options into one dropdown', control: 'toggle', default: false, align: 'new', refreshPanel: true, visibleWhen: () => false },
      { key: 'variant_label', label: 'Variant picker label', control: 'text', default: 'Variant', align: 'new', visibleWhen: () => false },
      { sub: 'Display', visibleWhen: () => false },
      { key: 'show_compare_price', label: 'Show compare-at price', control: 'toggle', default: true, visibleWhen: () => false },
      { key: 'show_savings', label: 'Show savings', control: 'toggle', default: true, visibleWhen: () => false },
      { key: 'price_prefix', label: 'Price prefix', control: 'text', default: '', align: 'new',
        info: 'Optional label before the offer price, e.g. ONLY.', visibleWhen: () => false },
      { key: 'show_rating', label: 'Show rating', control: 'toggle', default: true, visibleWhen: () => false },
      { key: 'show_quantity', label: 'Show quantity', control: 'toggle', default: true, refreshPanel: true, visibleWhen: () => false },
      { key: 'quantity_label', label: 'Quantity label', control: 'text', default: 'Quantity', visibleWhen: () => false },
      { key: 'default_quantity', label: 'Default quantity', control: 'number', default: 1, min: 1, max: 99, align: 'new', visibleWhen: () => false },
      { key: 'set_min_quantity', label: 'Set min quantity', control: 'toggle', default: false, align: 'new', refreshPanel: true, visibleWhen: () => false },
      { key: 'min_quantity', label: 'Min quantity', control: 'number', default: 1, min: 1, max: 99, align: 'new', visibleWhen: () => false },
      { key: 'set_max_quantity', label: 'Set max quantity', control: 'toggle', default: false, align: 'new', refreshPanel: true, visibleWhen: () => false },
      { key: 'max_quantity', label: 'Max quantity', control: 'number', default: 10, min: 1, max: 99, align: 'new', visibleWhen: () => false },
      { key: 'shipping_mode', label: 'Shipping option', control: 'select', default: 'free', align: 'update',
        options: [
          { value: 'free', label: 'Free shipping' },
          { value: 'specific', label: 'Specific rate' },
        ], visibleWhen: () => false },
      { key: 'shipping_amount', label: 'Shipping rate', control: 'number', default: 4.99, min: 0, step: 0.01, align: 'update', visibleWhen: () => false },
      { key: 'shipping_line_name', label: 'Shipping line name', control: 'text', default: 'Shipping', align: 'update', visibleWhen: () => false },
      { key: 'show_subscription_option', label: 'Show subscription option', control: 'toggle', default: true, align: 'new', refreshPanel: true,
        info: 'When off, hides One-time / Subscribe even if the product has a subscription plan.', visibleWhen: () => false },
      { key: 'alt_title_enabled', label: 'Display alternative product title', control: 'toggle', default: false, align: 'new', refreshPanel: true, visibleWhen: () => false },
      { key: 'alt_title', label: 'Alternative product title', control: 'text', default: '', align: 'new', visibleWhen: () => false },
      { sub: 'Offer copy', align: 'new' },
      // Legacy — Product layout (product_chrome) owns chrome; keep keys for payloads.
      { key: 'cta_chrome', label: 'Offer chrome', control: 'segmented', default: 'full', align: 'new', refreshPanel: true, options: [
        { value: 'full', label: 'Full card' },
        { value: 'lite', label: 'CTA only' },
      ], visibleWhen: () => false },
      { key: 'show_offer_panel', label: 'Offer panel shell', control: 'toggle', default: false, align: 'new', refreshPanel: true, visibleWhen: () => false },
      { key: 'panel_include_decline', label: 'Include decline in panel', control: 'toggle', default: false, align: 'new',
        info: 'When the panel is on (卡片2), place Decline under Accept inside the panel.',
        visibleWhen: () => false },
      { key: 'offer_pitch', label: 'Offer pitch', control: 'richtext', default: '', align: 'new', autoHeight: true,
        variables: OFFER_COPY_VARIABLES,
        placeholder: 'Add offer pitch...',
        info: 'Inserted variables use the current product and price.' },
      { key: 'offer_limit', label: 'Urgency / limit line', control: 'richtext', default: '', align: 'new', autoHeight: true,
        variables: OFFER_COPY_VARIABLES,
      },
      { key: 'trust_line', label: 'Trust line', control: 'text', default: '', align: 'new',
        info: 'Optional reassurance near Yes/No, e.g. “100% Money-Back Guarantee”.', visibleWhen: () => false },
      { key: 'trust_line_position', label: 'Trust line position', control: 'segmented', default: 'after_decline', align: 'new', options: [
        { value: 'before_accept', label: 'Before Yes' },
        { value: 'between_accept_decline', label: 'Between Yes & No' },
        { value: 'after_decline', label: 'After No' },
      ], info: 'Before Yes sits under the price. Between places it between Accept and Decline. After No keeps it under Decline.', visibleWhen: () => false },
      { sub: 'Actions', visibleWhen: () => false },
      { key: 'accept_text', label: 'Accept button text', control: 'text', default: 'Add to my order · {total_amount}',
        info: 'Use {total_amount} for the amount due now.', visibleWhen: () => false },
      { key: 'subscribe_accept_text', label: 'Subscribe button text', control: 'text', default: 'Subscribe and pay {total_amount} now', visibleWhen: () => false },
      { key: 'show_subscription_consent', label: 'Show subscription consent checkbox', control: 'toggle', default: false, visibleWhen: () => false },
      { key: 'subscription_consent_text', label: 'Subscription consent text', control: 'text',
        default: 'I agree to the recurring charge of {recurring}. {interval}.', visibleWhen: () => false },
      { key: 'accept_button_type', label: 'Accept button type', control: 'segmented', default: 'primary', align: 'new', options: [
        { value: 'primary', label: 'Primary' }, { value: 'secondary', label: 'Secondary' }, { value: 'plain', label: 'Plain' } ], visibleWhen: () => false },
      { key: 'require_second_click_accept', label: 'Require second click to accept', control: 'toggle', default: false, align: 'new', refreshPanel: true, visibleWhen: () => false },
      { key: 'accept_confirm_text', label: 'Accept confirmation text', control: 'text', default: 'Click again to confirm', align: 'new', visibleWhen: () => false },
      { key: 'decline_text', label: 'Decline button text', control: 'text', default: 'No thanks, continue', visibleWhen: () => false },
      { key: 'decline_button_type', label: 'Decline button type', control: 'segmented', default: 'plain', align: 'new', options: [
        { value: 'primary', label: 'Primary' }, { value: 'secondary', label: 'Secondary' }, { value: 'plain', label: 'Plain' } ], visibleWhen: () => false },
      { key: 'require_second_click_decline', label: 'Require second click to decline', control: 'toggle', default: false, align: 'new', refreshPanel: true, visibleWhen: () => false },
      { key: 'decline_confirm_text', label: 'Decline confirmation text', control: 'text', default: 'Click again to decline', align: 'new', visibleWhen: () => false },
      { key: 'show_payment_note', label: 'Show payment reassurance', control: 'toggle', default: true, visibleWhen: () => false },
      { key: 'payment_note', label: 'Payment reassurance', control: 'text',
        default: 'Uses the payment method from your completed checkout', visibleWhen: () => false },
      { sub: 'Style' },
      { key: 'offer_type_scale', label: 'Offer type scale', control: 'segmented', default: 'default', align: 'new', refreshPanel: true, options: [
        { value: 'default', label: 'Default' },
        { value: 'stacked_promo', label: 'Stacked promo' },
      ], visibleWhen: () => false },
      { key: 'image_style', label: 'Image style', control: 'segmented', default: 'default', align: 'new', options: [
        { value: 'default', label: 'Default' },
        { value: 'soft_shadow', label: 'Soft shadow' },
      ], info: 'Soft shadow removes the gray media frame and adds a soft drop shadow.', visibleWhen: () => false },
      { key: 'card_background', label: 'Card color', control: 'color', default: '#FFFFFF', allowTransparent: true },
      { key: 'button_background', label: 'Button color', control: 'color', default: '', allowTransparent: true, visibleWhen: () => false },
      { key: 'button_size', label: 'Button size', control: 'segmented', default: 'default', align: 'new', options: [
        { value: 'default', label: 'Default' },
        { value: 'large', label: 'Large' },
      ], info: 'Large = 52px tall, 16px label. Button stays full width of its container.', visibleWhen: () => false },
      { key: 'button_radius', label: 'Button radius', control: 'range', default: -1, min: -1, max: 24, step: 1, unit: 'px', align: 'new',
        info: '−1 = style default (current Accept button radius). Card radius / Panel radius do not control the button.', visibleWhen: () => false },
      { key: 'text_color', label: 'Text color', control: 'color', default: '', allowTransparent: true },
      { key: 'price_color', label: 'Price color', control: 'color', default: '', allowTransparent: true, align: 'new',
        info: 'Offer price and Only highlight. Empty keeps the current price color. Separate from Savings color.', visibleWhen: () => false },
      { key: 'savings_color', label: 'Savings color', control: 'color', default: '#121927', allowTransparent: true, visibleWhen: () => false },
      { key: 'decline_color', label: 'Decline color', control: 'color', default: '', allowTransparent: true, align: 'new',
        info: 'Empty keeps the current Decline link color.', visibleWhen: () => false },
      { key: 'border_radius', label: 'Card radius', control: 'range', default: 12, min: 0, max: 24, unit: 'px' },
      { key: 'panel_background', label: 'Panel background', control: 'color', default: '#ECFDF5', allowTransparent: true, align: 'new',
        visibleWhen: (s) => resolveProductChrome(s) === 'card1' || resolveProductChrome(s) === 'card2' },
      { key: 'panel_border_color', label: 'Panel border', control: 'color', default: '#A7F3D0', allowTransparent: true, align: 'new',
        info: 'For side panels, this color also applies to the title bar.',
        visibleWhen: (s) => resolveProductChrome(s) === 'card1' || resolveProductChrome(s) === 'card2' },
      { key: 'panel_max_width', label: 'Panel max width', control: 'range', default: 420, min: 280, max: 720, step: 10, unit: 'px', align: 'new',
        visibleWhen: (s) => resolveProductChrome(s) === 'card1' || resolveProductChrome(s) === 'card2' },
      { key: 'panel_radius', label: 'Panel radius', control: 'range', default: 12, min: 0, max: 24, unit: 'px', align: 'new',
        visibleWhen: (s) => resolveProductChrome(s) === 'card1' || resolveProductChrome(s) === 'card2' },
      { key: 'panel_padding_x', label: 'Panel side padding', control: 'range', default: -1, min: -1, max: 48, step: 1, unit: 'px', align: 'new',
        info: '-1 uses the preset padding.',
        visibleWhen: (s) => resolveProductChrome(s) === 'card1' || resolveProductChrome(s) === 'card2' },
      { sub: 'Advanced' },
      { key: 'custom_css', label: 'Custom CSS', control: 'custom_css', default: '' },
    ],
    blocks: {
      get kinds() { return productBlockKinds(); },
      max: 24,
    },
    defaultBlocks: () => defaultProductBlocks().map((b) => ({
      id: blkUid(b.kind), kind: b.kind, hidden: !!b.hidden, settings: Object.assign({}, b.settings || {}),
    })),
    defaults() {
      return {
        recommended_product_type: '',
        fill_default_products: false,
        specific_products: ['p3::p3-blk-m', 'p5::default', 'p6::default', 'p7::default'],
        product_mappings: [
          { id: 'map-p1', purchasedVariantIds: ['p1::default'], recommendedProductIds: ['p3::p3-blk-m', 'p6::default'] },
          { id: 'map-p5', purchasedVariantIds: ['p5::default'], recommendedProductIds: ['p7::default', 'p8::default'] },
        ],
        default_products: [],
      };
    },
    validate(settings, blocks) {
      settings = discountSettings(settings, blocks);
      const issues = [];
      const defaults = Array.isArray(settings.default_products) ? settings.default_products : [];
      const rule = settings.recommendation_rule || 'best_sellers';
      if (rule === 'product_type' && !String(settings.recommended_product_type || '').trim()) {
        issues.push('Select a product type.');
      }
      if (rule === 'specific' && !(settings.specific_products || []).length && !defaults.length) {
        issues.push('Select at least one product or configure default products.');
      }
      if (rule === 'mapping') {
        const mappings = Array.isArray(settings.product_mappings) ? settings.product_mappings : [];
        if (mappings.length > 50) issues.push('You can create up to 50 product mappings.');
        const seen = new Set();
        mappings.forEach((mapping, index) => {
          const purchasedRefs = mappingPurchasedVariantRefs(mapping).map(canonicalVariantRef).filter(Boolean);
          if (!purchasedRefs.length) {
            issues.push('Mapping ' + (index + 1) + ': Select at least one purchased product variant.');
          } else {
            const duplicate = purchasedRefs.some((ref) => seen.has(ref));
            if (duplicate) issues.push('Mapping ' + (index + 1) + ': A purchased product variant is already used in another mapping.');
            purchasedRefs.forEach((ref) => seen.add(ref));
          }
          if (!Array.isArray(mapping.recommendedProductIds) || !mapping.recommendedProductIds.length) {
            issues.push('Mapping ' + (index + 1) + ': Select at least one recommended product variant.');
          }
        });
      }
      discountIssues(settings).forEach((issue) => issues.push(issue));
      return issues;
    },
    render(s, blocks, ctx) {
      s = discountSettings(s, blocks);
      // Chrome first, then blocks — Trust / Accept / Decline order wins over chrome trust defaults.
      const chrome = applyProductChrome(s);
      applyBlocksToSettings(s, blocks);
      const o = ctx.offer || {};
      const cur = o.currency || 'USD';
      const acceptTemplate = String(s.accept_text || 'Add to my order · {total_amount}');
      const ratio = { portrait: '3/4', landscape: '4/3', square: '1/1' }[s.image_ratio] || '1/1';
      // Preview selection: wrap each visible piece with the matching block id (PDP-style).
      const wrapBlk = (kind, html, blk = findProductBlock(blocks, kind, true)) => {
        if (!html) return '';
        if (!blk || !blk.id) return html;
        return '<div class="cko-blk" data-block-id="' + esc(blk.id) + '">' + html + '</div>';
      };
      const legacyTrust = legacyTrustBlock(blocks, false);
      const trustSettings = legacyTrust?.settings;
      const trustHasRichText = trustSettings?.text_format === 'html' || trustSettings?.text_dynamic_source || ['subtitle', 'uppercase'].includes(trustSettings?.text_style);
      const legacyTrustMarkup = product => productTextBlockHtml(legacyTrust, product);
      const shield = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/></svg>';
      const paymentNote = s.show_payment_note === false ? '' : '<p class="cko-payment-note">' +
        shield + '<span>' + esc(s.payment_note || 'Uses the payment method from your completed checkout') + '</span></p>';
      const moneyLabel = (value) => formatMoney(value, cur) + ' ' + cur;
      const benefitRowsHtml = (raw) => {
        const lines = String(raw || '').split(/\n+/).map((line) => line.replace(/^[•\-\*]\s*/, '').trim()).filter(Boolean);
        if (!lines.length) return '';
        return '<ul class="cko-benefit-rows">' + lines.map((line) => {
          const parts = line.split(/\s*[|：:]\s*/);
          const left = (parts[0] || '').trim();
          const right = parts.length > 1 ? parts.slice(1).join(': ').trim() : '';
          return '<li class="cko-benefit-row">' +
            '<span class="cko-benefit-check" aria-hidden="true">✓</span>' +
            '<span class="cko-benefit-label">' + esc(left) + '</span>' +
            (right ? '<span class="cko-benefit-value">' + esc(right) + '</span>' : '') +
          '</li>';
        }).join('') + '</ul>';
      };
      const variantAxes = (product, variants) => {
        if (Array.isArray(product.optionAxes) && product.optionAxes.length) return product.optionAxes;
        const colors = []; const sizes = [];
        variants.forEach((v) => {
          const parts = String(v.title || '').split(/\s*\/\s*/);
          if (parts.length < 2) return;
          if (colors.indexOf(parts[0]) < 0) colors.push(parts[0]);
          if (sizes.indexOf(parts[1]) < 0) sizes.push(parts[1]);
        });
        if (!colors.length || !sizes.length) return null;
        return [
          { name: 'Color', values: colors.map((value) => ({ value })) },
          { name: 'Size', values: sizes.map((value) => ({ value })) },
        ];
      };
      const findVariant = (variants, color, size) =>
        variants.find((v) => {
          const parts = String(v.title || '').split(/\s*\/\s*/);
          return parts[0] === color && parts[1] === size;
        });
      const recommendation = resolveRecommendation(s, ctx);
      const products = recommendation.products;
      if (!products.length) {
        if (ctx.checkoutPage === 'upsell') OS.ckSet(upsellPreviewKey(ctx), { products: [], generated: true });
        // Live empty copy in theme editor preview.
        return '<div class="cksec cko-rec-empty" data-offer-count="0" data-offer-skip>' +
          '<strong>No eligible offer products</strong>' +
        '</div>';
      }
      const multi = products.length > 1;
      if (ctx.checkoutPage === 'upsell') {
        OS.ckSet(upsellPreviewKey(ctx), {
          generated: true,
          products: products.map((product) => ({
            productId: product.id,
            effectivePrice: effectivePrice(product, s, cur, ctx),
          })),
        });
      }
      const bounds = qtyBounds(s);
      const mediaFit = s.media_fit === 'contain' ? 'contain' : 'cover';
      // Max size is always a percentage of the media column. Column width is a separate side-by-side setting.
      const imageSize = Math.max(20, Math.min(100, +s.image_size || 100));
      const mediaColPct = ({ small: 38, medium: 48, large: 58 }[s.desktop_media_size] || 48);
      const collectCustomImages = () => {
        if (!s.use_custom_image) return [];
        return [s.custom_image, s.custom_image_2, s.custom_image_3, s.custom_image_4, s.custom_image_5]
          .slice(0, (s.media_mode || 'single') === 'single' ? 1 : 5)
          .map((u) => String(u || '').trim()).filter(Boolean);
      };
      const acceptType = s.accept_button_type || 'primary';
      const declineType = s.decline_button_type || 'plain';
      const widthPercent = value => value == null || value === '' || !Number.isFinite(Number(value))
        ? '' : Math.max(20, Math.min(100, Math.round(Number(value)))) + '%';
      const acceptWidth = widthPercent(s._acceptWidth);
      const declineWidth = widthPercent(s._declineWidth);
      // Empty decline_color must not become CSS transparent (bgOrTransparent('') === 'transparent'
      // wrote style="color:transparent" and --cko-decline-color:transparent → invisible decline).
      const declineRaw = String(s.decline_color || '').trim();
      const declineColor = (declineRaw && declineRaw !== 'transparent') ? declineRaw : '';
      const decline = '<button class="cko-decline cko-btn-' + esc(declineType) + '" type="button" data-offer-decline' +
        (s.require_second_click_decline ? ' data-second-click="1" data-confirm-text="' + esc(s.decline_confirm_text || 'Click again to decline') + '"' : '') +
        ((declineColor || declineWidth) ? ' style="' + (declineColor ? 'color:' + declineColor + ';' : '') +
          (declineWidth ? 'width:' + declineWidth + ';box-sizing:border-box;min-width:0;max-width:100%;overflow-wrap:anywhere' : '') + '"' : '') +
        '>' + esc(s.decline_text || 'No thanks, continue') + '</button>';
      const declineHtml = s._block_hide_decline ? '' : wrapBlk('decline', declineWidth
        ? '<div class="cko-decline-width">' + decline + '</div>' : decline);
      const acceptOutsideParts = [];
      const pb = findProductBlock(blocks, 'price_breakdown', false);
      const bd = pb && {...pb.settings,shipping_line_name:s.shipping_line_name};
      const titleBlk = findProductBlock(blocks, 'title', false);
      const titleDescSettings = (titleBlk && titleBlk.settings) || {};
      const titlePx = Number(titleDescSettings.title_size);
      const titleFont = titlePx > 0 && Number.isFinite(titlePx)
        ? 'font-size:' + Math.min(50, Math.max(10, titlePx)) + 'px' : '';
      const formattedTitle = !!(s.alt_title_enabled && s.alt_title && typeof s.alt_title === 'object' && window.BSRichText);
      const alternativeTitle = window.BSRichText ? window.BSRichText.titleText(s.alt_title) : String(s.alt_title || '');
      const titleMarkup = (fallback) => formattedTitle && alternativeTitle.trim()
        ? window.BSRichText.titleHtml(s.alt_title) : esc(s.alt_title_enabled && alternativeTitle.trim() ? alternativeTitle : fallback);
      const titleStyle = titleFont + (formattedTitle && alternativeTitle.trim() ? ';font-style:normal;font-weight:400' : '') +
        (titleDescSettings.title_color ? ';color:' + esc(titleDescSettings.title_color) : '');
      const cardBackground = s.card_background || (s.show_offer_panel ? 'transparent' : '#fff');
      let card1Description = '';
      let breakdownMarkup = '';
      const cardHtml = products.map((product, index) => {
        const variants = Array.isArray(product.variants) ? product.variants : [];
        const pre = s.variant_preselect || 'default';
        let selectedVariant = pre === 'none' ? null
          : (pre === 'first'
            ? variants.find(availableVariant)
            : (variants.find((v) => v.id === product.selectedVariantId && availableVariant(v)) || variants.find(availableVariant)));
        if (!selectedVariant) selectedVariant = {};
        const needsVariant = pre === 'none' && s.show_variant !== false && variants.length > 0 && !selectedVariant.id;
        const shown = Object.assign({}, product, selectedVariant);
        const initialQty = bounds.def;
        const quote = quotePrice(+shown.price || +product.price || 0, initialQty, s, cur, ctx);
        if (index === 0 && ctx.onPrimaryQuote) ctx.onPrimaryQuote(secondaryQuote(quote, shown.compareAt, cur,
          quote.basePrice > 0 && !needsVariant && (!variants.length || !!selectedVariant.id || s.show_variant === false && variants.some(availableVariant))));
        const fee = feeFor(s, cur);
        const tokens = offerTokenValues(product.title, quote, shown.compareAt, s, cur);
        if (index === 0 && ctx.onPrimaryProduct) ctx.onPrimaryProduct(Object.assign({ image: product.image }, tokens));
        const alreadyAdded = acceptedIds().indexOf(product.id) >= 0;
        const accept = alreadyAdded ? 'Added to order' : acceptTemplate.replace(/\{total_amount\}/g, tokens.total_amount).replace(/\{amount\}/g, tokens.amount);
        let variant = '';
        if (s.show_variant !== false && variants.length) {
          variant = variantPickerMarkup(s, product, selectedVariant.id, alreadyAdded, cur);
        }
        const maxQty = bounds.max;
        const minQty = bounds.min;
        const qty = s.show_quantity !== false
          ? '<div class="cko-qty">' +
              '<div class="cko-axis-label">' + esc(s.quantity_label || 'Quantity') + '</div>' +
              '<div class="cko-stepper">' +
                '<button type="button" class="cko-step" data-offer-qty-dec aria-label="Decrease quantity"' + (alreadyAdded || initialQty <= minQty ? ' disabled' : '') + '>\u2212</button>' +
                '<input class="cko-step-val" data-offer-qty type="number" min="' + minQty + '" max="' + maxQty + '" value="' + initialQty + '"' + (alreadyAdded ? ' disabled' : '') + ' readonly>' +
                '<button type="button" class="cko-step" data-offer-qty-inc aria-label="Increase quantity"' + (alreadyAdded || initialQty >= maxQty ? ' disabled' : '') + '>+</button>' +
              '</div>' +
            '</div>'
          : '<input type="hidden" data-offer-qty value="' + initialQty + '">';
        const liteChrome = (s.cta_chrome || 'full') === 'lite';
        const allowSubscribe = s.show_subscription_option !== false;
        const plan = (liteChrome || !allowSubscribe) ? null : offerableSubscription(product, ctx);
        const recurringUnit = plan ? planRecurringUnit(+shown.price || +product.price || 0, plan, cur) : 0;
        const purchase = plan
          ? '<div class="cko-purchase" data-offer-purchase-wrap>' +
              '<span>Purchase option</span>' +
              '<div class="cko-purchase-opts" role="radiogroup" aria-label="Purchase option">' +
                '<button type="button" class="cko-purchase-opt on" data-offer-purchase="one_time" aria-pressed="true"' +
                  (alreadyAdded ? ' disabled' : '') + '>One-time</button>' +
                '<button type="button" class="cko-purchase-opt" data-offer-purchase="subscribe" aria-pressed="false"' +
                  (alreadyAdded ? ' disabled' : '') + '>Subscribe</button>' +
              '</div></div>' +
              '<div class="cko-recurring" data-offer-recurring hidden>' +
                esc(recurringCopy(roundCurrency(recurringUnit * initialQty, cur), cur, plan.interval)) +
              '</div>'
          : '';
        // Custom uploads replace catalog images. One-image mode renders slot 1 only; other slots stay saved.
        const customGallery = collectCustomImages();
        const usingCustom = customGallery.length > 0;
        const syncVariant = !s.use_custom_image && s.sync_variant_image !== false;
        const mediaSrc = usingCustom
          ? customGallery[0]
          : ((syncVariant && selectedVariant && selectedVariant.image) || product.image || '');
        const mode = s.media_mode || 'single';
        const mob = !!(ctx && ctx.mob);
        const thumbsOn = mode === 'thumbnails' && (!mob || s.mobile_thumbnails !== false);
        const thumbsLeft = thumbsOn && !mob && (s.desktop_media_layout || 'thumbs-bottom') === 'thumbs-left';
        const gallery = (() => {
          if (usingCustom) return customGallery.slice(0, mode === 'single' ? 1 : 5);
          const seen = {};
          const push = (src, list) => { if (src && !seen[src]) { seen[src] = true; list.push(src); } };
          const list = [];
          push(mediaSrc, list);
          if (!s.use_custom_image && (mode === 'carousel' || mode === 'thumbnails' || mode === 'numbers')) {
            (product.images || []).forEach((src) => push(src, list));
            variants.forEach((v) => push(v.image, list));
            push(product.imageAlt, list);
            push(product.imageHover, list);
          }
          return list.slice(0, mode === 'single' ? 1 : 5);
        })();
        const hasRealMedia = gallery.length > 0;
        const showLayoutChrome = mode !== 'single' && gallery.length > 1 && (mode !== 'thumbnails' || thumbsOn);
        const mediaSlides = hasRealMedia
          ? gallery.map((src, gi) =>
              '<div class="cko-media-slide' + (gi === 0 ? ' on' : '') + '" data-fit="' + esc(mediaFit) + '">' +
                '<img class="cko-media-img" src="' + esc(src) + '" alt="' + esc(product.title || '') +
                  '" loading="lazy" decoding="async" data-offer-media-img>' +
              '</div>').join('')
          : '<div class="cko-media-slide on is-skeleton" aria-hidden="true"></div>';
        let mediaNav = '';
        if (showLayoutChrome && mode === 'carousel' && !thumbsLeft) {
          mediaNav = '<div class="cko-media-dots">' + gallery.map((_, gi) =>
            '<button type="button" class="cko-media-dot' + (gi === 0 ? ' on' : '') + '" data-offer-media="' + gi + '" aria-label="Image ' + (gi + 1) + '"></button>'
          ).join('') + '</div>';
        } else if (showLayoutChrome && mode === 'thumbnails') {
          mediaNav = '<div class="cko-media-thumbs' + (thumbsLeft ? ' cko-media-thumbs-left' : '') + '">' + gallery.map((src, gi) =>
            '<button type="button" class="cko-media-thumb' + (gi === 0 ? ' on' : '') + '" data-offer-media="' + gi +
              '" style="background-image:url(' + esc(src) + ')" aria-label="Image ' + (gi + 1) + '"></button>'
          ).join('') + '</div>';
        } else if (showLayoutChrome && mode === 'numbers') {
          mediaNav = '<div class="cko-media-nums">' + gallery.map((_, gi) =>
            '<button type="button" class="cko-media-num' + (gi === 0 ? ' on' : '') + '" data-offer-media="' + gi + '">' + (gi + 1) + '</button>'
          ).join('') + '</div>';
        }
        const media = (liteChrome || s._block_hide_media) ? '' : wrapBlk('media',
          '<div class="cko-media-wrap' + (thumbsLeft ? ' cko-media-layout-left' : '') +
          '" style="width:' + imageSize + '%">' +
          (thumbsLeft ? mediaNav : '') +
          '<div class="cko-media' + (s.image_ratio === 'portrait' && mediaFit === 'contain' ? ' cko-natural-height' : '') + (hasRealMedia ? '' : ' is-skeleton') + '"' +
          (s.enable_zoom !== false ? ' data-product-image-zoom role="button" tabindex="0" aria-pressed="false" aria-label="Zoom: ' : ' role="img" aria-label="') +
          esc(product.title || 'Offer product') + '" style="--cko-frame-ratio:' + ratio + '">' + mediaSlides + '</div>' +
          (thumbsLeft ? '' : mediaNav) + '</div>');
        const titleText = (s.alt_title_enabled && alternativeTitle.trim()) ? alternativeTitle : (product.title || 'Preview offer product');
        const titleDescRaw = String(titleDescSettings.description || '').trim();
        const titleDescHtml = (() => {
          if (!titleDescRaw) return '';
          const doc = new DOMParser().parseFromString(titleDescRaw, 'text/html');
          doc.querySelectorAll('script,iframe,object,embed').forEach(n => n.remove());
          doc.querySelectorAll('*').forEach(n => Array.from(n.attributes).forEach(a => {
            if (/^on/i.test(a.name)) n.removeAttribute(a.name);
          }));
          const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
          const nodes = [];
          while (walker.nextNode()) nodes.push(walker.currentNode);
          for (const n of nodes) {
            const parts = n.data.split(OFFER_TOKEN_RE);
            if (parts.length === 1) continue;
            n.replaceWith(...parts.map(part => {
              if (!OFFER_TOKEN_EXACT.test(part)) return doc.createTextNode(part);
              const key = part.slice(1, -1);
              if (key === 'title') return doc.createTextNode(titleText);
              const span = doc.createElement('span');
              span.dataset.priceToken = key;
              span.textContent = tokens[key] || '';
              return span;
            }));
          }
          const html = !/<[a-z]/i.test(titleDescRaw) ? doc.body.innerHTML.replace(/\n/g, '<br>') : doc.body.innerHTML;
          const styles = [];
          if (titleDescSettings.description_color) styles.push('color:' + titleDescSettings.description_color);
          if (titleDescSettings.description_size != null && titleDescSettings.description_size !== '') {
            styles.push('font-size:' + titleDescSettings.description_size + 'px');
          }
          if (titleDescSettings.description_top != null && +titleDescSettings.description_top > 0) {
            styles.push('padding-top:' + titleDescSettings.description_top + 'px');
          }
          if (titleDescSettings.description_bottom != null && +titleDescSettings.description_bottom > 0) {
            styles.push('padding-bottom:' + titleDescSettings.description_bottom + 'px');
          }
          return '<div class="cko-desc"' + (styles.length ? ' style="' + styles.join(';') + '"' : '') + '>' + html + '</div>';
        })();
        if (chrome === 'card1' && index === 0) card1Description = titleDescHtml;
        const a = s._acceptAppearance || window.OS_OFFER_PRODUCT_BLOCKS.accept.appearance({},s);
        const paths = {'bag-plus':'M5 8h14l1 13H4L5 8z M9 8V6a3 3 0 0 1 6 0v2 M9 14h6 M12 11v6',
          gift:'M3 8h18v4H3z M5 12v9h14v-9 M12 8v13 M12 8C2 9 5 0 9 4z M12 8c10 1 7-8 3-4z',
          heart:'M12 21 3 12C-2 4 7 0 12 7 17 0 26 4 21 12z',star:'m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z'};
        const glyph = a.icon && a.icon !== 'none' && (window.OS_THEME_ICONS?.svg?.(a.icon,18) ||
          (Object.hasOwn(paths,a.icon) && '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="' + paths[a.icon] + '"/></svg>'));
        const acceptBtn = '<button class="cko-accept cko-btn-' + esc(acceptType) + '" type="button" data-offer-accept data-accept-template="' + esc(acceptTemplate) +
          '" data-subscribe-template="' + esc(s.subscribe_accept_text || SUBSCRIBE_ACCEPT) +
          '" data-offer-id="' + esc(product.id || String(index + 1)) +
          '"' + (alreadyAdded ? ' disabled data-offer-added="1"' : (needsVariant ? ' disabled data-offer-need-variant="1"' : '')) +
          (s.require_second_click_accept ? ' data-second-click="1" data-confirm-text="' + esc(s.accept_confirm_text || 'Click again to confirm') + '"' : '') +
          ' aria-live="polite"' +
          ' style="' + esc('background:' + a.bg + ';color:' + a.color + ';border:' +
            (a.border === 'transparent' ? '0' : '1px solid ' + a.border) +
            ';width:' + (acceptWidth || (a.layout === 'with-quantity' ? 'fit-content' : '100%')) +
            (acceptWidth ? ';flex:0 0 auto;overflow-wrap:anywhere' : '') +
            (a.radius != null ? ';border-radius:' + a.radius + 'px' : ';border-radius:var(--ck-btn-radius,12px)')) +
          '">' + (glyph ? '<span class="cko-accept-icon" aria-hidden="true">' + glyph + '</span>' : '') +
          '<span data-accept-label>' + esc(accept) + '</span></button>';
        // 卡片1: Accept sits outside the panel (Feishu). Other chromes keep Accept in-card.
        const acceptOutside = chrome === 'card1';
        if (index === 0 && bd && bd.show_breakdown !== false) {
          breakdownMarkup = wrapBlk('price_breakdown', '<div class="cko-bd' +
            (bd.alignment === 'full_width' ? ' full-width' : '') +
            '" data-offer-breakdown>' + breakdownRows(bd, quote, fee, cur) + '</div>');
        }
        const inlineQty = a.layout === 'with-quantity' && !s._block_hide_accept && s.show_quantity !== false && !liteChrome;
        const acceptContent = (inlineQty ? '<div class="cko-accept-row"' + (acceptWidth ? ' style="flex-wrap:wrap"' : '') + ' data-qty-owner="' +
          esc(product.id || String(index + 1)) + '">' + qty + acceptBtn + '</div>' : acceptBtn);
        const acceptWrap = (acceptOutside || s._block_hide_accept) ? '' : wrapBlk('accept',
          '<div class="cko-accept-wrap">' + acceptContent + '</div>');
        if (acceptOutside && !s._block_hide_accept) {
          acceptOutsideParts.push(wrapBlk('accept', '<div class="cko-accept-wrap cko-accept-outside">' + acceptContent + '</div>'));
        }
        const priceBlock = findProductBlock(blocks, 'price', false);
        const priceHtml = priceBlock ? wrapBlk('price','<div class="cko-price cko-price-group" data-catalog-compare="' +
          Number(shown.compareAt || 0) + '">' + priceMarkup(priceBlock.settings || {},chrome,quote,shown.compareAt,fee,cur,ctx,!needsVariant && quote.basePrice > 0) + '</div>') : '';
        // 卡片1: title moves to panel header bar.
        const titleBlock = (liteChrome || chrome === 'card1' || s._block_hide_title) ? '' : wrapBlk('title',
          '<div class="cko-titleline"><h2' + (titleStyle ? ' style="' + titleStyle + '"' : '') + '>' + titleMarkup(titleText) + '</h2></div>' + titleDescHtml);
        const inventoryBlk = liteChrome ? null : findProductBlock(blocks, 'inventory', false);
        const inventoryBlock = inventoryBlk
          ? wrapBlk('inventory', stockMarkup(inventoryBlk.settings || {}, product, selectedVariant))
          : '';
        const variantBlock = variant ? wrapBlk('variant', variant) : '';
        const qtyHasUi = !inlineQty && !!(qty && qty.indexOf('cko-qty') >= 0);
        const choicesWrapped = (!liteChrome && (variantBlock || qtyHasUi))
          ? '<div class="cko-choices">' + variantBlock + (qtyHasUi ? wrapBlk('accept', qty) : '') + '</div>'
          : (liteChrome ? '<input type="hidden" data-offer-qty value="' + initialQty + '">' : '');
        const purchaseBlock = purchase ? wrapBlk('accept', purchase) : '';
        const trustInRaw = String(s.trust_line || '').trim();
        const trustInCard = (trustInRaw || trustSettings?.text_dynamic_source) && (s.trust_line_position || 'after_decline') === 'before_accept'
          ? wrapBlk('trust', (trustHasRichText ? legacyTrustMarkup(product) : chrome === 'card1'
            ? benefitRowsHtml(trustInRaw)
            : (() => {
                const multi = /[\n•]/.test(trustInRaw);
                return '<p class="cko-trust cko-trust-in-card' + (multi ? ' cko-trust-bullets' : '') + '">' +
                  esc(trustInRaw).replace(/\n/g, '<br>') + '</p>';
              })()), legacyTrust)
          : '';
        // Anchor repeatable info blocks after their nearest rendered tree neighbor.
        // Preserve the existing placement of media, CTA and other card chrome.
        const parts = { title: titleBlock, price: priceHtml, inventory: inventoryBlock, variant: choicesWrapped,
          purchase: purchaseBlock, trust: trustInCard, accept: acceptWrap };
        const following = {};
        {
          let anchor = '';
          for (const b of blocks || []) {
            if (!b || b.hidden) continue;
            if (b.kind === 'divider') {
              const separator = OS_SECTIONS['checkout-offer-divider'];
              following[anchor] = (following[anchor] || '') + wrapBlk('divider', separator.render(b.settings || {}), b);
            } else if (b.kind === 'rating' && !liteChrome && s.show_rating !== false) {
              following[anchor] = (following[anchor] || '') + wrapBlk('rating', productRating(product, b.settings || {}), b);
            } else if (b.kind === 'badges' && !liteChrome) {
              following[anchor] = (following[anchor] || '') + wrapBlk('badges', productBadgesHtml(product, shown, cur, b.settings || {}), b);
            } else if (b.kind === 'description' && !liteChrome) {
              following[anchor] = (following[anchor] || '') + wrapBlk('description', productDescriptionBlockHtml(b, product), b);
            } else if (isInlineProductText(b) && !liteChrome) {
              following[anchor] = (following[anchor] || '') + wrapBlk(b.kind, productTextBlockHtml(b, product), b);
            } else if (b.kind === 'sku' && !liteChrome) {
              following[anchor] = (following[anchor] || '') + wrapBlk('sku', productSkuHtml(product, shown, b), b);
            } else if (b.kind === 'icon_text' && !liteChrome) {
              following[anchor] = (following[anchor] || '') + wrapBlk('icon_text', productIconTextHtml(b), b);
            } else if (b.kind === 'collapsible' && !liteChrome) {
              following[anchor] = (following[anchor] || '') + wrapBlk('collapsible', productCollapsibleHtml(b), b);
            } else if (Object.hasOwn(parts, b.kind) && parts[b.kind]) anchor = b.kind;
          }
          if ((!blocks || !blocks.length) && !liteChrome && s.show_rating !== false) following.title = productRating(product, {});
        }
        const info = '<div class="cko-info">' + (following[''] || '') +
          Object.entries(parts).map(([kind, html]) => html + (following[kind] || '')).join('') +
          (s.success_banner ? '<div class="cko-banner cko-banner-ok">' + esc(s.success_banner) + '</div>' : '') +
          (s.error_banner ? '<div class="cko-banner cko-banner-err">' + esc(s.error_banner) + '</div>' : '') +
        '</div>';
        const cardStacked = s.card_layout === 'stacked' || liteChrome;
        const imgRight = !cardStacked && imagePosition(s) === 'image_right';
        const reversed = imgRight ? ' reverse' : '';
        const colStyle = cardStacked ? ''
          : (imgRight
            ? ('grid-template-columns:minmax(0,1fr) minmax(0,' + mediaColPct + '%)')
            : ('grid-template-columns:minmax(0,' + mediaColPct + '%) minmax(0,1fr)'));
        return '<article class="cko-card' + (cardStacked ? ' card-stacked' : '') + (liteChrome ? ' cta-lite' : '') +
          (chrome === 'card1' ? ' chrome-card1' : '') + reversed + '" data-offer-card style="background:' +
          cardBackground + ';border-radius:' + (s.border_radius == null ? 12 : s.border_radius) +
          'px' + (colStyle ? ';' + colStyle : '') + '" data-offer-id="' + esc(product.id || String(index + 1)) +
          '" data-offer-title="' + esc(titleText) +
          '" data-offer-image="' + esc(product.image || '') +
          '" data-base-price="' + quote.basePrice + '"' +
          ' data-default-variant="' + esc(selectedVariant.id || '') + '"' +
          ' data-default-qty="' + initialQty + '" data-primary-compare="' + Number(shown.compareAt || 0) + '"' +
          ' data-eligible-variant="' + (!variants.length || variants.some(availableVariant) ? '1' : '0') + '"' +
          ' data-subscribe-template="' + esc(s.subscribe_accept_text || SUBSCRIBE_ACCEPT) +
          '" data-consent-required="' + (s.show_subscription_consent ? '1' : '0') +
          '" data-consent-template="' + esc(s.subscription_consent_text || CONSENT_TEXT) + '"' +
          (plan && plan.first_price != null && plan.first_price !== ''
            ? ' data-plan-first-price="' + esc(String(plan.first_price)) + '"' : '') +
          (plan ? ' data-has-subscription="1" data-purchase="one_time"' +
            ' data-plan-every="' + esc(String((plan.interval && plan.interval.every) || 1)) +
            '" data-plan-unit="' + esc(String((plan.interval && plan.interval.unit) || 'month')) +
            '" data-plan-discount-type="' + esc(String((plan.discount && plan.discount.type) || 'percent')) +
            '" data-plan-discount-value="' + esc(String((plan.discount && plan.discount.value) || 0)) + '"' : '') +
          '>' + media + info + '</article>';
      }).join('');
      const acceptOutsideBlock = acceptOutsideParts.length
        ? '<div class="cko-accept-outside-block">' + acceptOutsideParts.join('') + '</div>'
        : '';
      const multiMode = s.multi_display || 'list';
      // Keep live `layout` in sync when multi_display owns the Desktop layout control.
      if (!isSingleOfferCap(s) && (multiMode === 'list' || multiMode === 'grid')) s.layout = multiMode;
      const sliderSize = Math.max(1, Math.min(4, +s.slider_size || 3));
      const slidePages = Math.max(1, Math.ceil(products.length / sliderSize));
      const layout = multi && multiMode === 'slider' ? ' carousel'
        : (multi && (multiMode === 'grid' || desktopLayout(s) === 'grid') ? ' grid' : ' stacked');
      const primary = products[0] || {};
      const primaryVariants = Array.isArray(primary.variants) ? primary.variants : [];
      const primaryShown = primaryVariants.find((v) => v.id === primary.selectedVariantId) || primaryVariants[0] || primary;
      const primaryQuote = quotePrice(+primaryShown.price || +primary.price || 0, qtyBounds(s).def, s, cur, ctx);
      const primaryTitle = (s.alt_title_enabled && alternativeTitle.trim()) ? alternativeTitle : (primary.title || 'Preview offer product');
      const pitchTokens = offerTokenValues(primaryTitle, primaryQuote, primaryShown.compareAt, s, cur);
      const pitchRaw = String(s.offer_pitch || '');
      const limitRaw = String(s.offer_limit || '').trim();
      const trustText = String(s.trust_line || '').trim();
      const trustPos = s.trust_line_position || 'after_decline';
      const renderOfferCopy = (raw) => {
        if (!raw) return '';
        // The editor stores HTML, including entity-only content. Parse once, then
        // rebuild allowed markup. Resolve variables only in escaped text nodes.
        const doc = new DOMParser().parseFromString(raw, 'text/html');
        const walk = (node) => {
          if (node.nodeType === 3) {
            return node.textContent.split(OFFER_TOKEN_RE).map(part => {
              if (!OFFER_TOKEN_EXACT.test(part)) return esc(part);
              const key = part.slice(1, -1);
              const text = esc(pitchTokens[key] || '');
              return key === 'title' ? text : '<span data-price-token="' + key + '">' + text + '</span>';
            }).join('');
          }
          if (node.nodeType !== 1 || /^(SCRIPT|STYLE|IFRAME|OBJECT|EMBED|SVG|MATH|TEMPLATE)$/.test(node.tagName)) return '';
          if (node.classList.contains('bs-rt-inline-icon') && window.OS_THEME_ICONS) {
            const icon = window.OS_THEME_ICONS.svg(node.getAttribute('data-icon'), 18);
            return icon ? '<span class="bs-rt-inline-icon">' + icon + '</span>' : '';
          }
          const body = Array.from(node.childNodes).map(walk).join('');
          if (!/^(P|DIV|BR|B|STRONG|I|EM|U|S|STRIKE|UL|OL|LI|H[1-6]|SPAN|FONT|A|BLOCKQUOTE)$/.test(node.tagName)) return body;
          const tag = node.tagName.toLowerCase();
          let attrs = '';
          if (tag === 'a') {
            const href = (node.getAttribute('href') || '').trim();
            if (href && !/[\u0000-\u0020\u007f\\]/.test(href) &&
                /^(https?:\/\/[^/]+|mailto:[^@]+@|\/(?!\/)|#)/i.test(href)) attrs += ' href="' + esc(href) + '"';
          }
          const style = doc.createElement('span').style;
          for (const prop of ['color', 'background-color', 'font-weight', 'font-style', 'text-decoration', 'text-align', 'font-size', 'font-family', 'white-space']) {
            const value = node.style.getPropertyValue(prop);
            if (value && !/url\s*\(|var\s*\(/i.test(value)) style.setProperty(prop, value);
          }
          if (tag === 'font' && node.hasAttribute('color')) style.color = node.getAttribute('color');
          if (style.cssText) attrs += ' style="' + esc(style.cssText) + '"';
          return '<' + tag + attrs + '>' + (tag === 'br' ? '' : body + '</' + tag + '>');
        };
        return Array.from(doc.body.childNodes).map(walk).join('');
      };
      const limitHtml = renderOfferCopy(limitRaw);
      const hasLimit = /class="bs-rt-inline-icon"/.test(limitHtml) || !!limitHtml.replace(/<[^>]*>/g, '').replace(/&nbsp;|\u00a0/g, ' ').trim();
      const pitchBlock = (pitchRaw || hasLimit)
        ? '<div class="cko-pitch">' +
            (pitchRaw ? '<div class="cko-pitch-body">' + renderOfferCopy(pitchRaw) + '</div>' : '') +
            (hasLimit ? '<div class="cko-pitch-limit">' + limitHtml + '</div>' : '') +
          '</div>'
        : '';
      const trustBlock = ((trustText || trustSettings?.text_dynamic_source) && trustPos !== 'before_accept')
        ? wrapBlk('trust', trustHasRichText ? legacyTrustMarkup(products[0]) : '<p class="cko-trust">' + esc(trustText) + '</p>', legacyTrust) : '';
      const trustBetween = trustPos === 'between_accept_decline';
      const usePanel = !!s.show_offer_panel;
      const declineInPanel = usePanel && !!s.panel_include_decline && chrome !== 'card1';
      // 卡片1: pitch stays outside panel; Accept is outside too; Decline stays in flow actions.
      const pageActionsInner = declineInPanel
        ? (paymentNote + (trustBetween ? '' : trustBlock))
        : (trustBetween ? trustBlock + declineHtml + paymentNote : declineHtml + paymentNote + trustBlock);
      const pageActions = String(pageActionsInner || '').trim()
        ? '<div class="cko-flow-actions">' + pageActionsInner + '</div>'
        : '';
      const track = multi && multiMode === 'slider'
        ? '<div class="cko-carousel" style="--cko-slider-size:' + sliderSize + '"><div class="cko-carousel-track">' + cardHtml + '</div>' +
            (slidePages > 1
              ? '<div class="cko-carousel-dots">' + Array.from({ length: slidePages }).map((_, i) =>
                  '<button type="button" class="cko-carousel-dot' + (i === 0 ? ' on' : '') + '" data-offer-slide="' + i + '"></button>'
                ).join('') + '</div>'
              : '') + '</div>'
        : cardHtml;
      const panelMax = Math.max(280, Math.min(720, +s.panel_max_width || 420));
      const padXRaw = s.panel_padding_x;
      const padX = (padXRaw == null || padXRaw === '' || Number(padXRaw) < 0) ? null : Math.max(0, Number(padXRaw));
      // Empty panel colors must use schema defaults — bgOrTransparent('') === 'transparent' is truthy
      // and skipped `|| '#ECFDF5'` / `|| '#A7F3D0'`. Explicit "transparent" still allowed.
      const panelBgRaw = String(s.panel_background == null ? '' : s.panel_background).trim();
      const panelBg = !panelBgRaw ? (chrome === 'card1' ? '#EFF6FF' : '#ECFDF5') : panelBgRaw;
      const panelBorderRaw = String(s.panel_border_color == null ? '' : s.panel_border_color).trim();
      const panelBorder = !panelBorderRaw ? (chrome === 'card1' ? '#3B82F6' : '#A7F3D0') : panelBorderRaw;
      const panelStyle = usePanel
        ? ('background:' + panelBg +
            ';border:1px solid ' + panelBorder +
            ';border-radius:' + (s.panel_radius == null ? 12 : s.panel_radius) + 'px' +
            ';max-width:' + panelMax + 'px;width:100%;box-sizing:border-box' +
            (chrome === 'card1' ? ';overflow:hidden;padding-left:0;padding-right:0' :
              (padX != null ? ';padding-left:' + padX + 'px;padding-right:' + padX + 'px' : '')))
        : '';
      const panelDecline = declineInPanel
        ? '<div class="cko-panel-decline">' + (trustBetween ? trustBlock : '') + declineHtml + '</div>'
        : '';
      const card1Head = chrome === 'card1' && titleBlk
        ? wrapBlk('title', '<div class="cko-card1-head" style="background:' + panelBorder + ';' + titleStyle + '">' +
            titleMarkup(pitchTokens.title) + '</div>' + card1Description, titleBlk)
        : '';
      const panelInner = chrome === 'card1'
        ? (card1Head + '<div class="cko-card1-body"' +
            (padX != null ? ' style="padding-left:' + padX + 'px;padding-right:' + padX + 'px"' : '') +
            '>' + track + '</div>')
        : (pitchBlock + track + panelDecline);
      // 卡片1 / 卡片2: pitch for card1 is outside; card2 keeps pitch inside panel.
      const shelled = usePanel
        ? ((chrome === 'card1' && pitchBlock ? pitchBlock : '') +
            '<div class="cko-panel" style="' + panelStyle + '">' + panelInner + '</div>')
        : (pitchBlock + track + panelDecline);
      const typeScale = s.offer_type_scale === 'stacked_promo' ? 'stacked_promo' : 'default';
      const imageStyle = s.image_style === 'soft_shadow' ? 'soft_shadow' : 'default';
      const buttonSize = s.button_size === 'large' ? 'large' : 'default';
      // Empty price_color must not become CSS transparent (bgOrTransparent('') === 'transparent'
      // + has-price-color made the current price invisible while compare/save still showed).
      const priceColorRaw = String(s.price_color || '').trim();
      const priceColor = (priceColorRaw && priceColorRaw !== 'transparent') ? priceColorRaw : '';
      const rootClass = 'cksec cko-offers' + (multi ? ' multi' : ' single') + layout +
        (s.card_layout === 'stacked' || (s.cta_chrome || 'full') === 'lite' ? ' card-stacked' : '') +
        ((s.cta_chrome || 'full') === 'lite' ? ' cta-lite' : '') +
        (usePanel ? ' has-panel' : '') +
        (declineInPanel ? ' decline-in-panel' : '') +
        (typeScale === 'stacked_promo' ? ' scale-stacked-promo' : '') +
        (imageStyle === 'soft_shadow' ? ' img-soft-shadow' : '') +
        (buttonSize === 'large' ? ' btn-size-large' : '') +
        (priceColor ? ' has-price-color' : '') +
        ' chrome-' + chrome;
      const rootStyle = 'color:' + (s.text_color || '') +
        (usePanel ? ';--cko-panel-max:' + panelMax + 'px' : '') +
        (priceColor ? ';--cko-price-color:' + priceColor : '') +
        (declineColor ? ';--cko-decline-color:' + declineColor : '') +
        ';--cko-panel-accent:' + panelBorder;
      let body = shelled + acceptOutsideBlock + pageActions;
      if (breakdownMarkup) {
        // Card chrome may put Accept or Decline outside the card. Use the
        // actual first product's rendered neighbor, not a fixed footer slot.
        const t = document.createElement('template');
        t.innerHTML = body;
        const wrappers = Array.from(t.content.querySelectorAll('[data-block-id]'));
        const neighbor = b => b && !b.hidden && wrappers.find(n => n.dataset.blockId === b.id &&
          (b.kind !== 'accept' || n.querySelector('[data-offer-accept]')));
        const i = blocks.indexOf(pb);
        const next = blocks.slice(i + 1).map(neighbor).find(Boolean);
        const prev = blocks.slice(0, i).reverse().map(neighbor).find(Boolean);
        const prior = blocks.slice(0,i).filter(b=>!b.hidden).at(-1);
        const following = blocks.slice(i+1).find(b=>!b.hidden);
        const adjacent = prior?.kind==='accept' ? neighbor(prior) :
          following?.kind==='accept' ? neighbor(following) : null;
        const afterAction = ['accept','decline'].includes(prior?.kind) && neighbor(prior);
        const slot = afterAction || next || prev;
        if (adjacent) {
          const group = document.createElement('div');
          group.className = 'cko-accept-breakdown';
          adjacent.replaceWith(group); group.appendChild(adjacent);
          group.insertAdjacentHTML(prior?.kind==='accept'?'beforeend':'afterbegin',breakdownMarkup);
        } else if (slot) slot.insertAdjacentHTML(next && !afterAction ? 'beforebegin' : 'afterend', breakdownMarkup);
        else t.content.querySelector('.cko-info')?.insertAdjacentHTML('beforeend', breakdownMarkup);
        body = t.innerHTML;
      }
      return '<div class="' + rootClass + '" data-offer-count="' + products.length + '" data-product-chrome="' + esc(chrome) + '" style="' + rootStyle + '">' +
        body +
        (s.custom_css ? '<style>' + s.custom_css + '</style>' : '') +
      '</div>';
    },
    hydrate(el, settings, blocks, ctx) {
      for (const group of el.querySelectorAll('.cko-accept-breakdown')) {
        const button=group.querySelector('[data-offer-accept]'), bd=group.querySelector('.cko-bd:not(.full-width)');
        if (!button || !bd) continue;
        const box = bd.parentElement.matches('.cko-blk') ? bd.parentElement : bd;
        const sync=()=>{
          const b=button.getBoundingClientRect(), g=group.getBoundingClientRect();
          if(b.width && g.width) {
            box.style.width=b.width+'px';
            box.style.marginLeft=(b.left-g.left)+'px';
          }
        };
        sync();
        if(typeof ResizeObserver!=='undefined'){
          const observer=new ResizeObserver(()=>{if(group.isConnected)sync();else observer.disconnect()});
          observer.observe(button);observer.observe(group);
        }
      }
      for (const bd of el.querySelectorAll('.cko-bd.full-width')) {
        const card = bd.closest('.cko-card');
        if (!card) continue;
        const block = bd.parentElement.matches('.cko-blk') ? bd.parentElement : bd;
        const sync = () => {
          block.style.marginLeft = '0px';
          block.style.width = '100%';
          const box = card.getBoundingClientRect();
          const current = block.getBoundingClientRect();
          const pad = getComputedStyle(card);
          const left = box.left + parseFloat(pad.paddingLeft);
          const right = box.right - parseFloat(pad.paddingRight);
          block.style.width = Math.max(0, right - left) + 'px';
          block.style.marginLeft = (left - current.left) + 'px';
        };
        sync();
        if (typeof ResizeObserver !== 'undefined') {
          const observer = new ResizeObserver(() => { if (bd.isConnected) sync(); else observer.disconnect(); });
          observer.observe(card);
          if (block.parentElement !== card) observer.observe(block.parentElement);
        }
      }
      settings = applyBlocksToSettings(discountSettings(settings, blocks), blocks);
      el.addEventListener('click',event => {
        if (!event.target.closest('[data-price-policy]')) return;
        const page = ctx?.sample?.pages?.find(p => p.id === ctx.shippingPolicyId);
        if (page) OS.openCheckoutPolicyPage?.(page);
      });
      const priceSettings = findProductBlock(blocks,'price',false)?.settings || {};
      const badgeBlock = findProductBlock(blocks, 'badges', false);
      const bdBlock = findProductBlock(blocks, 'price_breakdown', false);
      const bdRows = el.querySelector('[data-offer-breakdown]');
      const skip = el.querySelector('[data-offer-skip-continue]');
      if (skip) {
        skip.addEventListener('click', (e) => {
          e.preventDefault();
          OS.goCheckoutPage(ctx && ctx.checkoutPage === 'upsell' ? 'downsell' : 'thankyou');
        });
      }
      // Real image when URL loads; broken/missing URL falls back to skeleton (no fake product photo).
      const wireOfferMediaImg = (img) => {
        if (!img || img.getAttribute('data-offer-media-wired') === '1') return;
        img.setAttribute('data-offer-media-wired', '1');
        const markBroken = () => {
          img.setAttribute('data-offer-broken', '1');
          const slide = img.closest('.cko-media-slide');
          if (slide) slide.classList.add('is-skeleton');
          if (slide) slide.classList.remove('is-loaded');
        };
        img.addEventListener('error', markBroken);
        const loaded = () => {
          img.removeAttribute('data-offer-broken');
          img.parentElement.classList.remove('is-skeleton');
          img.parentElement.classList.add('is-loaded');
        };
        img.addEventListener('load', loaded);
        if (img.complete) img.naturalWidth ? loaded() : markBroken();
      };
      el.querySelectorAll('[data-offer-media-img]').forEach(wireOfferMediaImg);
      el.querySelectorAll('[data-product-image-zoom]').forEach(media => {
        const toggle = event => {
          const img = media.querySelector('.cko-media-slide.on img');
          if (!img?.naturalWidth) return;
          const box = media.getBoundingClientRect();
          const origin = event.detail && box.width && box.height
            ? (100 * (event.clientX - box.left) / box.width) + '% ' + (100 * (event.clientY - box.top) / box.height) + '%' : '50% 50%';
          media.style.setProperty('--cko-zoom-origin', origin);
          media.setAttribute('aria-pressed', String(media.getAttribute('aria-pressed') !== 'true'));
        };
        media.addEventListener('click', toggle);
        media.addEventListener('keydown', event => {
          if (event.key === 'Escape') media.setAttribute('aria-pressed', 'false');
          if (event.key !== 'Enter' && event.key !== ' ') return;
          event.preventDefault();
          if (!event.repeat) toggle(event);
        });
      });
      el.querySelectorAll('details[data-cko-accordion]').forEach((d) => {
        d.addEventListener('toggle', () => {
          if (!d.open) return;
          el.querySelectorAll('details[data-cko-accordion]').forEach((other) => { if (other !== d) other.open = false; });
        });
      });
      const declines = Array.from(el.querySelectorAll('[data-offer-decline]'));
      const accepts = Array.from(el.querySelectorAll('[data-offer-accept]'));
      const page = el.closest('.ckoffer-page');
      const card = el.querySelector('[data-offer-card]');
      const qtyHost = c => Array.from(el.querySelectorAll('[data-qty-owner]')).find(n =>
        n.dataset.qtyOwner === c.dataset.offerId) || c;
      const external = Array.from(page?.querySelectorAll('[data-repeat-action]') || []);
      const buttons = [...accepts, ...declines, ...external];
      const actionOf = b => b.dataset.repeatAction || (b.hasAttribute('data-offer-accept') ? 'accept' : 'decline');
      const labels = new Map(buttons.map(b => [b, b.dataset.label || b.dataset.acceptTemplate || b.textContent]));
      const config = action => findProductBlock(blocks, action, true)?.settings || {};
      let confirmed = '', confirmationKey = '', done = false;
      const currentSelection = () => {
        if (!card || !el.isConnected || !page?.contains(card) || !card.dataset.offerId) return null;
        const id = card.dataset.offerId, variant = card.querySelector('[data-offer-variant]');
        const variantId = variant ? variant.value : card.dataset.defaultVariant || '';
        const product = resolveRecommendation(settings, ctx).products.find(p => p.id === id);
        if (!product || !availableProduct(product)) return null;
        const v = (product.variants || []).find(item => item.id === variantId);
        if ((product.variants?.length && !availableVariant(v)) || (variant && (!variant.value || variant.selectedOptions[0]?.disabled))) return null;
        const qtyEl = qtyHost(card).querySelector('[data-offer-qty]');
        const qty = Number(qtyEl ? qtyEl.value : card.dataset.defaultQty);
        const bounds = qtyBounds(settings);
        if (!Number.isInteger(qty) || qty < bounds.min || qty > bounds.max) return null;
        const base = Number(v?.price ?? product.price);
        const shownBase = Number(variant ? variant.selectedOptions[0]?.dataset.basePrice : card.dataset.basePrice);
        const purchase = cardPurchase(card);
        if (!Number.isFinite(base) || base <= 0 || base !== shownBase || (purchase === 'subscribe' && !activeSubscription(product))) return null;
        return {id, variantId, variantTitle: v?.title || '', qty, purchase, base};
      };
      const consentOn = () => !!page?.querySelector('[data-offer-consent-check]:checked');
      const unitLabel = () => formatMoney(Number(card?.dataset.finalUnit || 0), currency) + ' ' + currency;
      const amountDue = () => formatMoney(roundCurrency(Number(card?.dataset.subtotal || 0) + feeFor(settings, currency), currency), currency) + ' ' + currency;
      function syncActions() {
        const state = currentSelection();
        const key = JSON.stringify(state);
        if (confirmed && key !== confirmationKey) confirmed = '';
        const purchase = cardPurchase(card);
        const amount = amountDue();
        const subscribeText = card?.dataset.subscribeTemplate || SUBSCRIBE_ACCEPT;
        buttons.forEach(b => {
          const action = actionOf(b), conf = config(action);
          b.disabled = !state || adding || done;
          const template = action === 'accept' && purchase === 'subscribe'
            ? subscribeText
            : labels.get(b);
          const label = (b.querySelector('[data-accept-label]') || b);
          label.textContent = done && action === 'accept' ? 'Added to order' :
            adding && action === 'accept' ? 'Adding...' :
            confirmed === action ? b.dataset.confirmText || conf[action + '_confirm_text'] || (action === 'accept' ? 'Click again to confirm' : 'Click again to decline') :
            !state && action === 'accept' && !done ? (card?.querySelector('[data-offer-variant]')?.value === '' ? 'Select a variant' : 'Product unavailable') :
            String(template || '').replace(/\{total_amount\}/g, amount).replace(/\{amount\}/g, unitLabel());
        });
      }
      const currency = ((ctx || {}).offer && ctx.offer.currency) || 'USD';
      const quoteSlots = el.closest('.ckoffer-page')?.querySelectorAll('[data-secondary-quote]');
      let adding = false;
      const disableCardChoices = (card, disabled) => {
        if (!card) return;
        card.querySelectorAll('[data-offer-variant],[data-offer-axis],[data-offer-axis-select],[data-offer-qty],[data-offer-purchase],[data-offer-color],[data-offer-size],[data-offer-qty-dec],[data-offer-qty-inc]').forEach((control) => {
          if (disabled && !control.hasAttribute('data-before-accept-disabled')) control.dataset.beforeAcceptDisabled = String(control.disabled);
          control.disabled = disabled || control.dataset.beforeAcceptDisabled === 'true';
          if (!disabled) delete control.dataset.beforeAcceptDisabled;
        });
        if (qtyHost(card) !== card) qtyHost(card).querySelectorAll('[data-offer-qty],[data-offer-qty-dec],[data-offer-qty-inc]').forEach(control => { control.disabled = !!disabled; });
      };
      const cardPurchase = (card) => {
        if (!card || card.getAttribute('data-has-subscription') !== '1') return 'one_time';
        const selected = card.querySelector('[data-offer-purchase].on');
        return (selected && selected.getAttribute('data-offer-purchase')) || card.getAttribute('data-purchase') || 'one_time';
      };
      const syncAxisVariant = (card) => {
        const select = card.querySelector('[data-offer-variant]');
        if (!select) return;
        const colorBtn = card.querySelector('[data-offer-color].on');
        const sizeBtn = card.querySelector('[data-offer-size].on');
        const color = colorBtn ? colorBtn.getAttribute('data-offer-color') : '';
        const size = sizeBtn ? sizeBtn.getAttribute('data-offer-size') : '';
        const colorLabel = card.querySelector('[data-offer-color-label]');
        const sizeLabel = card.querySelector('[data-offer-size-label]');
        if (colorLabel && color) colorLabel.textContent = color;
        if (sizeLabel && size) sizeLabel.textContent = size;
        const options = Array.from(select.options);
        let match = options.find((opt) => opt.dataset.color === color && opt.dataset.size === size && !opt.disabled);
        if (!match) match = options.find((opt) => opt.dataset.color === color && !opt.disabled);
        if (!match) match = options.find((opt) => !opt.disabled);
        if (match) {
          select.value = match.value;
          card.querySelectorAll('[data-offer-size]').forEach((btn) => {
            const opt = options.find((item) => item.dataset.color === (color || '') && item.dataset.size === btn.getAttribute('data-offer-size'));
            const unavailable = !opt || opt.disabled;
            btn.disabled = unavailable;
            btn.classList.toggle('off', unavailable && !btn.classList.contains('on'));
          });
        }
      };
      const cardPlan = (card) => ({
        interval: {
          every: card.getAttribute('data-plan-every') || 1,
          unit: card.getAttribute('data-plan-unit') || 'month',
        },
        discount: {
          type: card.getAttribute('data-plan-discount-type') || 'percent',
          value: +card.getAttribute('data-plan-discount-value') || 0,
        },
        first_price: card.hasAttribute('data-plan-first-price') ? card.getAttribute('data-plan-first-price') : null,
      });
      const updateUpsellThreshold = (card, quote) => {
        if (!ctx || ctx.checkoutPage !== 'upsell') return;
        const stateKey = upsellPreviewKey(ctx);
        const state = Object.assign({ products: [] }, (OS.ckState || {})[stateKey] || {});
        const id = card.getAttribute('data-offer-id');
        const products = Array.isArray(state.products) ? state.products.slice() : [];
        const index = products.findIndex((item) => item.productId === id);
        const next = { productId: id, effectivePrice: quote.finalUnit };
        if (index >= 0) products[index] = next; else products.push(next);
        OS.ckSet(stateKey, { products });
      };
      const updateCard = (card) => {
        const variant = card.querySelector('[data-offer-variant]');
        const option = variant && variant.selectedOptions[0];
        const qtyEl = qtyHost(card).querySelector('[data-offer-qty]');
        const usableVariant = !variant || !!option?.value && !option.disabled;
        const base = !usableVariant ? 0 : option ? (+option.dataset.basePrice || 0) : (+card.dataset.basePrice || 0);
        const qty = qtyEl ? (+qtyEl.value || 1) : (+card.dataset.defaultQty || 1);
        const purchase = cardPurchase(card);
        const plan = cardPlan(card);
        const quote = dueQuote(base, qty, settings, currency, purchase, plan);
        const validPrice = Number.isFinite(base) && base > 0;
        const recurringUnit = card.getAttribute('data-has-subscription') === '1'
          ? planRecurringUnit(base, plan, currency) : 0;
        const recurringSubtotal = roundCurrency(recurringUnit * qty, currency);
        card.dataset.basePrice = String(quote.basePrice);
        card.dataset.finalUnit = String(quote.finalUnit);
        card.dataset.subtotal = String(quote.subtotal);
        card.dataset.purchase = purchase;
        card.dataset.recurringUnit = String(recurringUnit);
        const price = card.querySelector('.cko-price-group');
        const badges = badgeBlock && card.querySelector('.cko-badges');
        if (badges && variant) {
          const product = catalogOf(ctx.offer).find(item => item.id === card.dataset.offerId);
          const selected = product?.variants?.find(item => item.id === option?.value);
          if (product) {
            const shown = selected || { price: 0, compareAt: 0 };
            const badgeSettings = selected ? badgeBlock.settings : { ...badgeBlock.settings, show_saving: false };
            const html = productBadgesHtml(product, shown, currency, badgeSettings);
            if (html) badges.outerHTML = html;
            else badges.style.display = 'none';
          }
        }
        const recurring = card.querySelector('[data-offer-recurring]');
        if (price) {
          price.innerHTML = priceMarkup(priceSettings,resolveProductChrome(settings),quote,option?.dataset.compare ?? price.dataset.catalogCompare,feeFor(settings,currency),currency,ctx,validPrice);
        }
        if (card === el.querySelector('[data-offer-card]')) {
          quoteSlots?.forEach(slot => {
            slot.innerHTML = secondaryQuote(quote, option?.dataset.compare ?? card.dataset.primaryCompare, currency,
              validPrice && card.dataset.eligibleVariant !== '0' && usableVariant);
          });
          const liveTokens = offerTokenValues('', quote, option?.dataset.compare ?? price?.dataset.catalogCompare, settings, currency);
          page?.querySelectorAll('[data-offer-copy-token]').forEach(n => {
            const k = n.dataset.offerCopyToken;
            if (k === 'title' || !(k in liveTokens)) return;
            n.textContent = liveTokens[k];
          });
          el.querySelectorAll('[data-price-token]').forEach(token => {
            const k = token.dataset.priceToken === 'compare' ? 'compare_price' : token.dataset.priceToken;
            if (k in liveTokens) token.textContent = liveTokens[k];
          });
          const preview = document.querySelector('[data-discount-preview]');
          if (preview && preview.dataset.discountSection === ctx.sectionId) preview.outerHTML = discountPreviewHtml(settings,ctx,base);
        }
        const subtotalEl = card.querySelector('[data-offer-subtotal]');
        card.querySelectorAll('[data-title-description-amount]').forEach(n => {
          n.textContent = formatMoney(quote.subtotal, currency) + ' ' + currency;
        });
        const totalEl = card.querySelector('[data-offer-total]');
        if (subtotalEl) subtotalEl.textContent = formatMoney(quote.subtotal, currency) + ' ' + currency;
        if (totalEl) totalEl.textContent = formatMoney(roundCurrency(quote.subtotal + feeFor(settings,currency),currency), currency) + ' ' + currency;
        if (variant) {
          const sku = usableVariant ? option.dataset.sku : '';
          card.querySelectorAll('[data-offer-sku]').forEach(node => {
            node.hidden = !sku;
            node.textContent = sku ? 'SKU: ' + sku : '';
          });
        }
        const stockEl = card.querySelector('[data-offer-stock]');
        if (stockEl) {
          const inventory = variant ? option?.dataset.inventory : stockEl.dataset.fallback;
          stockEl.hidden = inventory == null || inventory === '';
          const counted = Math.max(0, Number(inventory) || 0);
          const view = stockView({
            show_count: stockEl.dataset.showCount !== '0',
            custom_text: stockEl.dataset.custom || '',
            low_stock_threshold: stockEl.dataset.threshold,
            low_stock_text: stockEl.dataset.low || '',
            sold_out_text: stockEl.dataset.sold || '',
            status_style: stockEl.dataset.style || 'dot',
            in_stock_color: stockEl.dataset.inColor || '',
            status_color: stockEl.dataset.lowColor || '',
            font_size: stockEl.dataset.size,
          }, counted, !(option && option.disabled));
          stockEl.style.color = view.color;
          stockEl.style.fontSize = view.size + 'px';
          stockEl.classList.toggle('is-badge', view.style === 'badge');
          const textEl = stockEl.querySelector('[data-offer-stock-text]');
          if (textEl) textEl.textContent = view.text;
          let mark = stockEl.querySelector('.cko-stock-mark');
          if (view.style === 'text-only') {
            if (mark) mark.remove();
          } else if (!mark) {
            mark = document.createElement('i');
            mark.className = 'cko-stock-mark' + (view.style === 'badge' ? ' is-badge' : '');
            stockEl.insertBefore(mark, stockEl.firstChild);
          }
          if (mark) {
            mark.className = 'cko-stock-mark' + (view.style === 'badge' ? ' is-badge' : '');
            mark.style.background = view.color;
          }
        }
        const fee = feeFor(settings, currency);
        if (bdRows && bdBlock && card === el.querySelector('[data-offer-card]')) bdRows.innerHTML = breakdownRows({...bdBlock.settings,shipping_line_name:settings.shipping_line_name}, quote, fee, currency);
        if (recurring) {
          recurring.textContent = recurringCopy(recurringSubtotal, currency, plan.interval);
          recurring.hidden = purchase !== 'subscribe';
        }
        const terms = [purchase, quote.subtotal, recurringSubtotal, plan.interval.every, plan.interval.unit].join('|');
        if (card.dataset.consentTerms && card.dataset.consentTerms !== terms) {
          page?.querySelectorAll('[data-offer-consent-check]').forEach((box) => { box.checked = false; });
          page?.querySelectorAll('[data-offer-consent-hint]').forEach((hint) => { hint.hidden = true; });
        }
        card.dataset.consentTerms = terms;
        const showConsent = purchase === 'subscribe' && card.dataset.consentRequired === '1';
        const consentLabel = String(card.dataset.consentTemplate || CONSENT_TEXT)
          .replace(/\{total_amount\}/g, amountDue())
          .replace(/\{amount\}/g, unitLabel())
          .replace(/\{recurring\}/g, formatMoney(recurringSubtotal, currency) + ' ' + currency)
          .replace(/\{interval\}/g, intervalLabel(plan.interval));
        page?.querySelectorAll('[data-offer-consent]').forEach((node) => {
          node.hidden = !showConsent;
          const span = node.querySelector('[data-offer-consent-label]');
          if (span) span.textContent = consentLabel;
        });
        if (settings.sync_variant_image !== false && !settings.use_custom_image && card.dataset.mediaVariant !== variant?.value) {
          card.dataset.mediaVariant = variant?.value || '';
          const img = option && option.getAttribute('data-image');
          if (img) {
            const slides = Array.from(card.querySelectorAll('.cko-media-slide'));
            const existing = slides.findIndex(sl => sl.querySelector('img')?.getAttribute('src') === img);
            const index = Math.max(0, existing);
            slides.forEach((sl,i) => sl.classList.toggle('on',i === index));
            card.querySelectorAll('[data-offer-media]').forEach((btn,i) => btn.classList.toggle('on',i === index));
            const slide = slides[index];
            const media = card.querySelector('.cko-media');
            const photo = slide && slide.querySelector('[data-offer-media-img]');
            if (photo && existing < 0) {
              photo.removeAttribute('data-offer-broken');
              slide.classList.remove('is-loaded');
              photo.src = img;
              if (slide) slide.classList.remove('is-skeleton');
              if (media) media.classList.remove('is-skeleton');
            } else if (!photo && slide) {
              slide.classList.remove('is-skeleton');
              slide.innerHTML = '<img class="cko-media-img" src="' + img + '" alt="" loading="lazy" decoding="async" data-offer-media-img>';
              wireOfferMediaImg(slide.querySelector('[data-offer-media-img]'));
              if (media) media.classList.remove('is-skeleton');
            }
            card.setAttribute('data-offer-image', img);
          }
        }
        const qtyDec = qtyHost(card).querySelector('[data-offer-qty-dec]');
        const qtyInc = qtyHost(card).querySelector('[data-offer-qty-inc]');
        const minQty = qtyEl ? (+qtyEl.getAttribute('min') || 1) : 1;
        const maxQty = qtyEl ? (+qtyEl.getAttribute('max') || 10) : 10;
        if (qtyDec) qtyDec.disabled = adding || done || qty <= minQty;
        if (qtyInc) qtyInc.disabled = adding || done || qty >= maxQty;
        syncActions();
        if (validPrice && usableVariant) updateUpsellThreshold(card, quote);
        return Object.assign(quote, { purchase, recurringUnit, recurringSubtotal, plan });
      };
      const mountConsent = (spot, before) => {
        if (!spot || spot.querySelector(':scope > [data-offer-consent]')) return;
        const label = document.createElement('label');
        label.className = 'cko-consent';
        label.hidden = true;
        label.setAttribute('data-offer-consent', '');
        label.innerHTML = '<input type="checkbox" data-offer-consent-check><span data-offer-consent-label></span>';
        const hint = document.createElement('p');
        hint.className = 'cko-consent-hint';
        hint.hidden = true;
        hint.setAttribute('data-offer-consent-hint', '');
        hint.textContent = 'Check the box to subscribe.';
        spot.insertBefore(label, before || null);
        spot.insertBefore(hint, before || null);
      };
      el.querySelectorAll('.cko-accept-wrap').forEach((wrap) => {
        mountConsent(wrap, wrap.querySelector(':scope > .cko-accept-row, :scope > [data-offer-accept]'));
      });
      page?.querySelectorAll('[data-repeat-action="accept"]').forEach((button) => {
        if (button.closest('.cko-accept-wrap')) return;
        mountConsent(button.parentElement, button);
      });
      if (page && page.dataset.consentWired !== '1') {
        page.dataset.consentWired = '1';
        page.addEventListener('change', (event) => {
          const box = event.target && event.target.closest && event.target.closest('[data-offer-consent-check]');
          if (!box || !page.contains(box)) return;
          page.querySelectorAll('[data-offer-consent-check]').forEach((other) => { other.checked = box.checked; });
          page.querySelectorAll('[data-offer-consent-hint]').forEach((hint) => { hint.hidden = true; });
          if (typeof page._offerSync === 'function') page._offerSync();
        });
      }
      if (page) page._offerSync = syncActions;
      el.querySelectorAll('[data-offer-card]').forEach((card) => {
        const variant = card.querySelector('[data-offer-variant]');
        const qty = qtyHost(card).querySelector('[data-offer-qty]');
        const chooseAxis = (axis, value) => {
          if (done || adding || !value) return;
          const product = resolveRecommendation(settings, ctx).products.find(p => p.id === card.dataset.offerId);
          if (!product) return;
          const variants = product.variants || [];
          const select = card.querySelector('[data-offer-variant]');
          const current = variants.find(v => v.id === select?.value);
          const parts = String(current?.title || '').split(/\s*\/\s*/);
          const candidates = variants.filter(v => availableVariant(v) && String(v.title).split(/\s*\/\s*/)[axis] === value);
          const match = candidates.find(v => String(v.title).split(/\s*\/\s*/).every((p, i) => i === axis || !parts[i] || p === parts[i])) ||
            candidates.find(v => String(v.title).split(/\s*\/\s*/).every((p, i) => i >= axis || !parts[i] || p === parts[i]));
          if (!match) return;
          const picker = card.querySelector('[data-variant-picker]');
          if (picker) picker.outerHTML = variantPickerMarkup(settings, product, match.id, false, currency);
          updateCard(card);
        };
        card.addEventListener('click', event => {
          const button = event.target.closest('[data-offer-axis]');
          if (button && !button.disabled) chooseAxis(+button.dataset.offerAxis, button.dataset.axisValue);
        });
        card.addEventListener('change', event => {
          if (event.target.matches('[data-offer-axis-select]')) chooseAxis(+event.target.dataset.offerAxisSelect, event.target.value);
          else if (event.target.matches('[data-offer-variant]')) updateCard(card);
        });
        if (qty) qty.addEventListener('change', () => updateCard(card));
        card.querySelectorAll('[data-offer-media]').forEach((dot) => {
          dot.addEventListener('click', () => {
            const idx = +dot.getAttribute('data-offer-media') || 0;
            const wrap = card.querySelector('.cko-media-wrap') || card;
            wrap.querySelectorAll('.cko-media-slide').forEach((slide, i) => slide.classList.toggle('on', i === idx));
            wrap.querySelectorAll('[data-offer-media]').forEach((item, i) => item.classList.toggle('on', i === idx));
          });
        });
        card.querySelectorAll('[data-offer-color]').forEach((button) => {
          button.addEventListener('click', () => {
            if (button.disabled) return;
            card.querySelectorAll('[data-offer-color]').forEach((item) => {
              const on = item === button;
              item.classList.toggle('on', on);
              item.setAttribute('aria-pressed', on ? 'true' : 'false');
            });
            const sizeOn = card.querySelector('[data-offer-size].on');
            syncAxisVariant(card);
            if (sizeOn && sizeOn.disabled) {
              const first = card.querySelector('[data-offer-size]:not([disabled])');
              card.querySelectorAll('[data-offer-size]').forEach((item) => item.classList.toggle('on', item === first));
              syncAxisVariant(card);
            }
            updateCard(card);
          });
        });
        card.querySelectorAll('[data-offer-size]').forEach((button) => {
          button.addEventListener('click', () => {
            if (button.disabled) return;
            card.querySelectorAll('[data-offer-size]').forEach((item) => item.classList.toggle('on', item === button));
            syncAxisVariant(card);
            updateCard(card);
          });
        });
        const qtyDec = qtyHost(card).querySelector('[data-offer-qty-dec]');
        const qtyInc = qtyHost(card).querySelector('[data-offer-qty-inc]');
        if (qtyDec) qtyDec.addEventListener('click', () => {
          if (!qty || qtyDec.disabled) return;
          const minQty = +qty.getAttribute('min') || 1;
          qty.value = String(Math.max(minQty, (+qty.value || 1) - 1));
          updateCard(card);
        });
        if (qtyInc) qtyInc.addEventListener('click', () => {
          if (!qty || qtyInc.disabled) return;
          const maxQty = +qty.getAttribute('max') || 10;
          qty.value = String(Math.min(maxQty, (+qty.value || 1) + 1));
          updateCard(card);
        });
        card.querySelectorAll('[data-offer-purchase]').forEach((button) => {
          button.addEventListener('click', () => {
            if (button.disabled) return;
            card.querySelectorAll('[data-offer-purchase]').forEach((item) => {
              const on = item === button;
              item.classList.toggle('on', on);
              item.setAttribute('aria-pressed', on ? 'true' : 'false');
            });
            updateCard(card);
          });
        });
        syncAxisVariant(card);
        updateCard(card);
      });
      syncActions();
      buttons.forEach((button) => {
        button.addEventListener('click', (e) => {
          e.preventDefault();
          if (button.closest('.os-builder:not(.os-controls-off,.os-full-preview,.os-buyer-embed)')) return;
          const selection = currentSelection(), action = actionOf(button);
          if (!selection || adding || done || button.disabled) { syncActions(); return; }
          if (action === 'accept' && selection.purchase === 'subscribe' && card && card.dataset.consentRequired === '1' && !consentOn()) {
            page?.querySelectorAll('[data-offer-consent-hint]').forEach((hint) => { hint.hidden = false; });
            return;
          }
          const key = JSON.stringify(selection);
          const secondClick = button.hasAttribute('data-action-second-click')
            ? button.dataset.actionSecondClick === '1'
            : config(action)['require_second_click_'+action] ?? settings['require_second_click_'+action];
          if (secondClick &&
              (confirmed !== action || confirmationKey !== key)) {
            confirmed = action; confirmationKey = key; syncActions();
            return;
          }
          confirmed = '';
          adding = true;
          syncActions();
          if (action === 'decline') {
            OS.goCheckoutPage(ctx.checkoutPage === 'upsell' ? 'downsell' : 'thankyou');
            return;
          }
          disableCardChoices(card, true);
          setTimeout(() => {
            if (key !== JSON.stringify(currentSelection())) {
              adding = false; disableCardChoices(card,false); if (el.isConnected) updateCard(card); return;
            }
            const {id,variantId,variantTitle,qty} = selection;
            const quote = updateCard(card);
            const current = Object.assign({}, OS.ckState['post-purchase-accepted'] || {});
            if (id) current[id] = true;
            OS.ckSet('post-purchase-accepted', current);
            const locked = Array.isArray(OS.ckState['post-purchase-accepted-lines'])
              ? OS.ckState['post-purchase-accepted-lines'].slice() : [];
            const subscribe = quote.purchase === 'subscribe';
            const dtype = normalizeDiscountType(settings.discount_type);
            const line = {
              id: 'offer-' + ((ctx && ctx.checkoutPage) || 'upsell') + '-' + (id || locked.length + 1),
              productId: id,
              title: (card && card.getAttribute('data-offer-title')) || 'Offer product',
              variant: variantTitle,
              variantId,
              variant_id: variantId,
              qty,
              offerShipping: feeFor(settings,currency),
              price: quote.finalUnit,
              compareAt: quote.discountAmount > 0 ? quote.basePrice : 0,
              base_price: quote.basePrice,
              image: (card && card.getAttribute('data-offer-image')) || '',
              discountType: dtype,
              discountValue: discountValue(settings),
              discountAmount: quote.discountAmount,
              discount_type: dtype,
              discount_value: discountValue(settings),
              discount_amount: quote.discountAmount,
              offerFinalPrice: quote.finalUnit,
              offer_final_price: quote.finalUnit,
              purchaseOption: quote.purchase || 'one_time',
              is_subscribe: subscribe,
              subscriptionConsent: subscribe ? (card && card.dataset.consentRequired === '1' ? 'checked' : 'not_required') : undefined,
              recurringPrice: subscribe ? quote.recurringUnit : 0,
              subscription: subscribe ? {
                label: intervalLabel((quote.plan && quote.plan.interval) || {}),
                save: Math.max(0, roundCurrency(quote.basePrice - (quote.recurringUnit || 0), currency)),
              } : undefined,
              currency,
              lineSource: (ctx && ctx.checkoutPage) === 'downsell' ? 'DOWNSELL' : 'UPSELL',
              orderRole: (((OS.ckState || {})['post-purchase-offer-flow'] || {}).mergeWindowClosed)
                ? 'LATE_UPSELL' : 'BASE',
            };
            line[(ctx && ctx.checkoutPage) === 'downsell' ? 'downsell' : 'upsell'] = true;
            const existingLine = locked.findIndex((item) => item.id === line.id);
            if (existingLine >= 0) locked[existingLine] = line; else locked.push(line);
            OS.ckState['post-purchase-accepted-lines'] = locked;
            accepts.forEach(b => b.setAttribute('data-offer-added','1'));
            disableCardChoices(card, true);
            done = true; adding = false; syncActions();
            setTimeout(() => { if (el.isConnected) OS.goCheckoutPage('thankyou'); },350);
          }, 500);
        });
      });
      const carousel = el.querySelector('.cko-carousel');
      if (carousel) {
        const cards = Array.from(carousel.querySelectorAll('[data-offer-card]'));
        const dots = Array.from(carousel.querySelectorAll('[data-offer-slide]'));
        const size = Math.max(1, Math.min(4, +settings.slider_size || 3));
        const pages = Math.max(1, Math.ceil(cards.length / size));
        const show = (idx) => {
          const page = Math.max(0, Math.min(pages - 1, idx));
          const start = page * size;
          cards.forEach((card, i) => { card.style.display = (i >= start && i < start + size) ? '' : 'none'; });
          dots.forEach((dot, i) => dot.classList.toggle('on', i === page));
        };
        show(0);
        dots.forEach((dot) => dot.addEventListener('click', () => show(+dot.getAttribute('data-offer-slide') || 0)));
      }
    },
  });

  OS.css('ck-offer-product', `
  .cko-offers{display:flex;flex-direction:column;gap:0;width:100%;max-width:var(--ck-offer-max,980px);margin:0 auto;box-sizing:border-box}
  .cko-pitch{padding:8px 16px 4px;text-align:center;box-sizing:border-box}
  [data-tsl-one=hero] .ckimg img{max-height:420px;height:420px!important;max-width:100%;object-fit:contain;border:0;box-shadow:none}
  [data-tsl-one=mid-copy] .mwtx .mwt-media{height:212px;width:100%;background-size:contain;background-repeat:no-repeat;aspect-ratio:auto}
  [data-tsl-one=mid-copy] .mwt-copy{justify-content:center;align-items:center;text-align:center}
  [data-tsl-one=hero-copy] .cksc-text mark,[data-tsl-one=mid-copy] .mwt-rich mark{background:#fff099;color:inherit;font-weight:700}
  [data-tsl-one=checklist] ul{display:grid;gap:12px;padding:0;margin:0;list-style:none}
  [data-tsl-one=checklist] li::before{content:'\\2713';display:inline-grid;place-items:center;background:#4ca95a;color:white;width:18px;height:18px;border-radius:50%;margin-inline-end:10px;font-weight:700}
  [data-tsl-one=product]:not(:has(.cko-card [data-block-id])) .cko-card{display:none}
  [data-tsl-one=product] .cko-flow-actions:empty{display:none}
  [data-tsl-one=product] .cko-pitch,[data-tsl-one=product] .cko-pitch-body{padding:0;margin:0;font-size:16px;color:#171717}
  [data-tsl-one=closing-accept] .ck-repeat-action,[data-tsl-one=closing-decline] .ck-repeat-action{padding:0}
  [data-tsl-one=closing-accept] [data-repeat-action]{min-height:54px}
  .ckpage.mob [data-tsl-one=closing-accept] [data-repeat-action]{padding:6px 8px;line-height:1.2}
  [data-tsl-one=progress] .ckop-chev.done .ckop-chev-mark{background:#4ca95a;color:white}
  [data-tsl-one=progress] .ckop-chev.done .ckop-chev-mark svg{stroke:white}
  [data-tsl-one=closing-accept] small{font-size:12px;color:#888}
  .ckpage.mob [data-tsl-one=hero] .ckimg img{height:min(420px,80vw)!important}
  .ckpage.mob [data-tsl-one=mid-copy] .mwt-copy{grid-row:2}
  .cko-pitch-body{font-size:18px;font-weight:700;line-height:1.35;margin:0 0 8px}
  .cko-pitch-only{display:block;margin-top:6px;font-size:28px;font-weight:800;line-height:1.15;color:#047857}
  .cko-pitch-amount{color:#047857;font-weight:800}
  .cko-pitch-only .cko-pitch-amount{color:inherit;font-weight:inherit}
  .cko-pitch-limit{margin:0;font-size:13px;font-weight:600;color:#B45309}
  .cko-trust{margin:0;font-size:12px;font-weight:600;color:#059669;letter-spacing:.02em}
  .cko-trust-in-card{text-align:center;color:#6B7280;font-size:11px;font-weight:600;letter-spacing:.04em;text-transform:uppercase}
  .cko-trust-in-card.cko-trust-bullets{text-align:left;color:#333;font-size:14px;font-weight:400;letter-spacing:0;text-transform:none;line-height:1.55}
  .cko-panel{width:100%;margin:0 auto;padding:16px 16px 20px;box-sizing:border-box}
  .cko-offers.has-panel{display:flex;flex-direction:column;align-items:center}
  .cko-offers.has-panel .cko-panel .cko-card,
  .cko-offers.has-panel .cko-panel .cko-card.card-stacked{max-width:100%;box-shadow:none;padding:8px 0 0}
  .cko-offers.has-panel .cko-pitch{padding-top:4px}
  .cko-offers.has-panel .cko-info{align-items:center;text-align:center;gap:14px}
  .cko-offers.has-panel .cko-titleline{justify-content:center}
  .cko-offers.has-panel .cko-price{flex-direction:column;align-items:center;gap:4px}
  .cko-offers.has-panel .cko-price strong{font-size:22px;color:#047857}
  .cko-offers.has-panel .cko-price-prefix{font-weight:800}
  .cko-offers.has-panel .cko-accept-wrap{width:100%}
  .cko-offers.has-panel .cko-accept{width:100%}
  /* info often uses align-items:center — accept blk must stretch or button shrinks to text width (≠ Lasso 100%) */
  .cko-info > .cko-blk:has(.cko-accept-wrap){width:100%;align-self:stretch;max-width:100%;box-sizing:border-box}
  .cko-offers.has-panel .cko-media-wrap{margin:0 auto}
  .cko-offers.has-panel .cko-flow-actions{padding-top:16px;max-width:var(--cko-panel-max,420px)}
  .cko-offers.has-panel .cko-flow-actions:has(.cko-btn-primary.cko-decline){max-width:100%;align-items:stretch}
  .cko-flow-actions .cko-blk:has(.cko-btn-primary.cko-decline){width:100%;align-self:stretch;max-width:100%}
  .cko-btn-primary.cko-decline{width:100%;min-height:52px;height:52px;padding:0 16px;border-radius:8px;font-size:16px;font-weight:700;background:var(--cko-decline-color,#d9534f)!important;color:#fff!important;text-decoration:none}
  .cko-panel-decline{display:flex;flex-direction:column;align-items:center;gap:12px;padding:12px 0 4px;box-sizing:border-box}
  .cko-offers.decline-in-panel .cko-panel-decline .cko-decline{color:var(--cko-decline-color,#6B7280)}
  /* Offer type scale: stacked_promo — desktop type ladder; colors prefer theme text/muted unless price_color set.
     Lasso desktop used grass green ~#2E7D32 for prices (set via price_color). Limit/trust/compare use --ck-text / --ck-muted. */
  /* stacked_promo: type ladder + Tall card rhythm (centers from panel top). */
  .cko-offers.scale-stacked-promo.has-panel .cko-panel{padding-top:18px;padding-bottom:32px;overflow:visible}
  /* Pitch top pad ~7 → 首行 center ≈36 (panel pad 18 + 7 + half 16px line). */
  .cko-offers.scale-stacked-promo .cko-pitch,
  .cko-offers.scale-stacked-promo.has-panel .cko-pitch{margin:0 0 10px;padding:7px 0 0;display:flex;flex-direction:column;align-items:center;gap:0}
  .cko-offers.scale-stacked-promo .cko-pitch-body{font-size:16px;font-weight:400;line-height:1.35;margin:0;text-align:center}
  .cko-offers.scale-stacked-promo .cko-pitch-only{display:block;margin-top:10px;font-size:22px;font-weight:700;line-height:1.2;color:var(--cko-price-color,var(--ck-text,#1F1F1F))}
  .cko-offers.scale-stacked-promo .cko-pitch-amount{font-weight:700;color:var(--cko-price-color,var(--ck-text,#1F1F1F))}
  .cko-offers.scale-stacked-promo .cko-pitch-only .cko-pitch-amount{color:inherit;font-weight:inherit}
  .cko-offers.scale-stacked-promo .cko-pitch-limit{font-size:13px;font-weight:700;font-style:italic;color:var(--ck-text,#1F2937);margin:12px 0 0}
  .cko-offers.scale-stacked-promo.card-stacked .cko-card,
  .cko-offers.scale-stacked-promo .cko-card.card-stacked{gap:18px;padding:0}
  .cko-offers.scale-stacked-promo .cko-titleline h2{font-size:18px;font-weight:700;font-style:italic}
  .cko-offers.scale-stacked-promo .cko-compare{font-size:22px;color:var(--ck-muted,#6B7280)}
  .cko-offers.scale-stacked-promo .cko-price{flex-direction:column;align-items:center;gap:5px;margin-top:6px}
  .cko-offers.scale-stacked-promo .cko-price strong{font-size:32px;font-weight:700;color:var(--cko-price-color,var(--ck-text,#1F1F1F))}
  .cko-offers.scale-stacked-promo .cko-trust,
  .cko-offers.scale-stacked-promo .cko-trust-in-card{
    font-size:12px;font-weight:400;letter-spacing:.01em;text-transform:uppercase;
    color:var(--ck-muted,#6B7280);max-width:100%;width:100%;margin:-10px auto 0;text-align:center;line-height:1.35;
    white-space:nowrap;overflow:visible;text-overflow:clip
  }
  .cko-offers.scale-stacked-promo .cko-info{gap:8px;align-items:center}
  .cko-offers.scale-stacked-promo .cko-accept-wrap{margin-top:0;width:100%}
  .cko-offers.scale-stacked-promo .cko-panel-decline{padding-top:24px;gap:12px}
  .cko-offers.scale-stacked-promo .cko-decline{font-size:14px}
  .cko-offers.has-price-color .cko-price strong,
  .cko-offers.has-price-color .cko-pitch-only,
  .cko-offers.has-price-color .cko-pitch-amount{color:var(--cko-price-color)}
  .cko-offers.img-soft-shadow .cko-media{background:transparent;border:0;box-shadow:0 6px 18px rgba(17,24,39,.12);overflow:visible;border-radius:8px}
  .cko-offers.img-soft-shadow .cko-media-slide{background:transparent;border-radius:8px;overflow:hidden}
  .cko-offers.btn-size-large .cko-accept{min-height:52px;font-size:16px}
  /* Mobile stacked_promo: size relative to the media block; soft shadow not clipped. */
  .ckpage.mob .cko-offers.scale-stacked-promo{max-width:100%;box-sizing:border-box;overflow:visible}
  .ckpage.mob .cko-offers.scale-stacked-promo .cko-panel{max-width:100%;width:100%;box-sizing:border-box;overflow:visible}
  .ckpage.mob .cko-offers.scale-stacked-promo .cko-price strong{font-size:26px}
  .ckpage.mob .cko-offers.scale-stacked-promo .cko-pitch-only{font-size:18px}
  .ckpage.mob .cko-offers.scale-stacked-promo .cko-compare{font-size:18px}
  .ckpage.mob .cko-offers.scale-stacked-promo .cko-titleline h2{font-size:16px}
  .ckpage.mob .cko-offers.scale-stacked-promo .cko-trust,
  .ckpage.mob .cko-offers.scale-stacked-promo .cko-trust-in-card{max-width:100%;white-space:normal;overflow:visible;text-overflow:clip}
  .cko-offers.cta-lite .cko-card.cta-lite{box-shadow:none;border:0;padding:0}
  .cko-offers.cta-lite .cko-info{padding:0 16px;gap:12px}
  .cko-offers.cta-lite .cko-accept-wrap{margin-top:0}
  .cko-card{display:grid;grid-template-columns:minmax(0,48%) minmax(0,1fr);gap:32px;align-items:start;padding:16px;overflow:hidden;box-sizing:border-box}
  .cko-card > .cko-blk,
  .cko-card > .cko-info,
  .cko-card > .cko-media-wrap{min-width:0}
  .cko-card.reverse > .cko-info{order:1}
  .cko-card.reverse > .cko-blk{order:2}
  .cko-card.reverse > .cko-media-wrap{order:2}
  .cko-card.card-stacked,.cko-offers.card-stacked .cko-card{display:flex;flex-direction:column;gap:16px;max-width:560px;margin:0 auto;width:100%}
  .cko-card.card-stacked .cko-media-wrap,.cko-offers.card-stacked .cko-media-wrap{max-width:100%;margin-left:auto;margin-right:auto}
  .cko-card.card-stacked .cko-info,.cko-offers.card-stacked .cko-info{width:100%}

  .cko-offers.multi.stacked{gap:24px}
  .cko-offers.multi.stacked .cko-card{padding:18px;border:1px solid var(--ck-divider)}
  .cko-offers.multi.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px}
  .cko-offers.multi.grid .cko-card{display:flex;flex-direction:column;gap:0;border:1px solid var(--ck-divider)}
  .cko-offers.multi.grid .cko-card.reverse .cko-media,.cko-offers.multi.grid .cko-card.reverse .cko-info{order:initial}
  .cko-offers.multi.grid .cko-info{width:100%;padding:18px}
  .cko-offers.multi.grid .cko-media{width:100%}
  .cko-flow-actions{display:flex;flex-direction:column;align-items:center;gap:16px;width:100%;padding:24px 0 40px;margin:0;box-sizing:border-box;text-align:center}
  .cko-media{position:relative;width:100%;aspect-ratio:var(--cko-frame-ratio,1);background:#eef0f3;overflow:hidden}
  .cko-natural-height:has(>.on.is-loaded){aspect-ratio:auto}
  .cko-natural-height>.on.is-loaded{position:relative}
  .cko-natural-height>.on.is-loaded img{height:auto}
  .cko-media-slide{position:absolute;inset:0;opacity:0;transition:opacity .2s;background:#eef0f3}
  .cko-media-slide.on{opacity:1}
  [data-product-image-zoom]:has(.on.is-loaded){cursor:zoom-in}
  [data-product-image-zoom][aria-pressed="true"]{cursor:zoom-out}
  [data-product-image-zoom][aria-pressed="true"] .cko-media-slide.on{overflow:hidden}
  [data-product-image-zoom][aria-pressed="true"] .cko-media-slide.on img{transform:scale(2);transform-origin:var(--cko-zoom-origin,center)}
  .cko-media-img{display:block;width:100%;height:100%;object-fit:cover;object-position:center}
  .cko-media-slide[data-fit="contain"] .cko-media-img{object-fit:contain}
  .cko-media.is-skeleton,.cko-media-slide.is-skeleton{background:linear-gradient(90deg,#eef0f3 0%,#e4e7ec 45%,#eef0f3 100%);background-size:200% 100%;animation:cko-skel 1.2s ease-in-out infinite}
  .cko-media.is-skeleton .cko-media-img,.cko-media-slide.is-skeleton .cko-media-img,[data-offer-broken]{opacity:0}
  @keyframes cko-skel{0%{background-position:100% 0}100%{background-position:-100% 0}}
  .cko-media-wrap{display:flex;flex-direction:column;gap:10px;width:100%;max-width:100%;box-sizing:border-box}
  .cko-card > .cko-blk{width:100%}
  .cko-media-wrap.cko-media-layout-left{flex-direction:row;align-items:flex-start}
  .cko-media-wrap.cko-media-layout-left .cko-media{flex:1;min-width:0}
  .cko-media-thumbs-left{flex-direction:column;flex:0 0 auto;max-width:56px}
  .cko-media-dots{display:flex;justify-content:center;gap:6px}
  .cko-media-dot{width:7px;height:7px;border:0;border-radius:999px;background:#d1d5db;cursor:pointer;padding:0}
  .cko-media-dot.on{background:#121927}
  .cko-media-thumbs{display:flex;gap:8px;flex-wrap:wrap}
  .cko-media-thumb{width:48px;height:48px;border:1px solid #e5e7eb;border-radius:6px;background:#f4f4f4 center/cover no-repeat;cursor:pointer;padding:0}
  .cko-media-thumb.on{border-color:#121927;box-shadow:inset 0 0 0 1px #121927}
  .cko-media-nums{display:flex;gap:6px}
  .cko-media-num{min-width:28px;height:28px;border:1px solid #e5e7eb;border-radius:6px;background:#fff;cursor:pointer;font:inherit;font-size:12px;font-weight:650}
  .cko-media-num.on{border-color:#121927;background:#121927;color:#fff}
  .cko-btn-plain.cko-accept{text-decoration:underline;box-shadow:none}
  .cko-btn-plain.cko-decline{background:transparent !important;border:0;text-decoration:underline;height:auto;box-shadow:none}
  .cko-btn-plain.cko-decline{color:var(--cko-decline-color,#121927) !important}
  .cko-btn-secondary.cko-decline{display:inline-flex;align-items:center;justify-content:center;min-height:40px;padding:0 16px;border:1px solid #d1d5db;border-radius:12px;background:#fff;text-decoration:none}
  .cko-btn-primary.cko-decline{display:inline-flex;align-items:center;justify-content:center;min-height:40px;padding:0 16px;border:0;border-radius:12px;background:var(--ck-btn-bg);color:var(--ck-btn-text);text-decoration:none}
  .cko-offers.multi.carousel .cko-carousel{width:100%}
  .cko-offers.multi.carousel .cko-carousel-track{display:grid;grid-template-columns:repeat(var(--cko-slider-size,3),minmax(0,1fr));gap:16px;width:100%;align-items:stretch}
  .cko-offers.multi.carousel .cko-card{display:flex;flex-direction:column;gap:0;min-width:0;border:1px solid var(--ck-divider);padding:16px}
  .cko-offers.multi.carousel .cko-info{width:100%;padding:12px 0 0}
  .cko-carousel-dots{display:flex;justify-content:center;gap:8px;padding:12px 0 0}
  .cko-carousel-dot{width:8px;height:8px;border:0;border-radius:999px;background:#d1d5db;cursor:pointer;padding:0}
  .cko-carousel-dot.on{background:#121927}
  .cko-info{display:flex;flex-direction:column;gap:24px;min-width:0;padding:0}
  .cko-titleline,.cko-card1-head,.cko-desc,.cko-pitch{overflow-wrap:anywhere}
  .cko-titleline{display:flex;align-items:center;gap:9px;flex-wrap:wrap}
  .cko-titleline h2{margin:0;font-family:var(--ck-heading-font);font-size:calc(var(--ck-heading-fs) + 3px);font-weight:var(--ck-fw-h);line-height:1.25}
  .cko-price{display:flex;align-items:baseline;gap:6px;flex-wrap:wrap;margin:0}
  .cko-compare{color:var(--ck-muted);font-size:var(--ck-small-fs)}
  .cko-price strong{font-size:17px}.cko-price-prefix{font-weight:800}
  .cko-save{font-weight:700}
  .cko-info>.cko-blk:has(>.cko-price-group){width:100%;min-width:0;max-width:100%}
  .cko-offers .cko-price.cko-price-group{display:flex;flex-direction:column;align-items:stretch;width:100%;min-width:0;gap:4px}
  .cko-price-row,.cko-ref{display:flex;align-items:baseline;flex-wrap:wrap;gap:4px 7px;min-width:0;max-width:100%}
  .cko-offers.chrome-card2 .cko-price-row{justify-content:center}
  .cko-price-row [data-offer-price],.cko-ref s{white-space:nowrap}
  .cko-price-row .cko-save,.cko-price-prefix,.cko-price-unit,.cko-ref-label{max-width:100%;overflow-wrap:anywhere}
  .cko-price-row .cko-save.badge{padding:.12em .45em;border-radius:.3em;box-sizing:border-box}
  .cko-price-note button{background:none;color:inherit;border:0;text-decoration:underline;cursor:pointer}
  .cko-rating{display:flex;align-items:center;gap:6px;margin:0;line-height:1}
  .cko-rating-stars{display:inline-flex;align-items:center;gap:2px;flex:none}
  .cko-rating-star{display:inline-grid;place-items:center;width:1.15em;height:1.15em;flex:none}
  .cko-rating-star svg{display:block;width:100%;height:100%}
  .cko-rating-star.boxed{border-radius:2px}
  .cko-rating-star.boxed svg{width:72%;height:72%}
  .cko-rating-text{display:inline-flex;align-items:center;line-height:1;overflow-wrap:anywhere;min-width:0}
  .cko-desc{margin:0;color:var(--ck-text);font-size:var(--ck-base-fs);line-height:1.45}
  .cko-badges .pdp-tag{display:inline-flex;align-items:center;gap:4px;min-height:24px;max-width:100%;overflow-wrap:anywhere;padding:2px 8px;border-radius:5px;font-size:11px;font-weight:700;line-height:1;letter-spacing:.01em}
  .cko-copy{margin:0;color:var(--ck-text);font-size:var(--ck-base-fs);line-height:1.55}
  .cko-copy p{margin:0 0 8px}.cko-copy p:last-child{margin-bottom:0}
  .cko-text-subtitle{font-size:13px;opacity:.82}.cko-text-uppercase{font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase}
  .cko-sku{margin:0;color:var(--ck-muted);font-size:12px;line-height:1.4}
  .cko-sku-subtitle{font-size:13px}.cko-sku-uppercase{font-size:11px;letter-spacing:.08em;text-transform:uppercase}
  .cko-icon-text .cko-icon-item{display:flex;gap:var(--cko-icon-gap,8px);align-items:flex-start;min-width:0;max-width:100%;box-sizing:border-box}
  .cko-icon-text[data-card-style="outline"] .cko-icon-item{padding:12px;border-radius:8px;border:1px solid var(--ck-divider,#e5e7eb)}
  .cko-icon-text[data-card-style="filled"] .cko-icon-item{padding:12px;border-radius:8px;background:color-mix(in srgb,currentColor 6%,transparent)}
  .cko-icon-copy{min-width:0;overflow-wrap:anywhere}
  .cko-icon-text .cko-icon-item.item-icon-top{flex-direction:column;align-items:flex-start}
  .cko-icon-mark{display:inline-flex;flex:none;align-items:center;justify-content:center;line-height:0}
  .cko-icon-img{width:1em;height:1em;object-fit:contain}
  .cko-icon-title{font-family:var(--cko-icon-font);font-weight:650;line-height:1.35;margin:0 0 4px}
  .cko-icon-body{font-size:13px;line-height:1.45;color:var(--ck-muted)}
  .cko-collapse{border-top:1px solid var(--ck-divider,#e5e7eb);border-bottom:1px solid var(--ck-divider,#e5e7eb)}
  .cko-collapse+details.cko-collapse{border-top:0;margin-top:-1px}
  .cko-collapse summary{list-style:none;cursor:pointer;padding:12px 0}
  .cko-collapse summary::-webkit-details-marker{display:none}
  .cko-collapse-sum{display:flex;align-items:center;gap:8px;font-weight:650;line-height:1.35}
  .cko-collapse.icon-right .cko-collapse-sum{justify-content:space-between}
  .cko-collapse-mark{margin-left:auto;font-size:18px;line-height:1;opacity:.7}
  .cko-collapse[open] .cko-collapse-mark{transform:rotate(45deg)}
  .cko-collapse-body{padding:0 0 12px;color:var(--ck-text);font-size:var(--ck-base-fs);line-height:1.55}
  .cko-choices{display:flex;flex-direction:column;gap:14px;margin:0}
  .cko-axes{display:flex;flex-direction:column;gap:14px}
  .cko-axis{display:flex;flex-direction:column;gap:8px}
  .cko-axis-label{font-size:13px;color:var(--ck-text);line-height:1.3}
  .cko-axis-label strong{font-weight:650}
  .cko-variant-options{display:flex;flex-wrap:wrap;gap:8px;min-width:0}
  .cko-variant-option{box-sizing:border-box;max-width:100%;overflow-wrap:anywhere;min-width:38px;min-height:38px;padding:7px 10px;border:1px solid #ddd;border-radius:5px;background:#fff;color:var(--ck-text);font:inherit;cursor:pointer;overflow:hidden}
  .cko-variant-option.on{border-color:var(--ck-text);background:var(--ck-text);color:var(--ck-bg,#fff)}
  .cko-variant-option:disabled{opacity:.4;cursor:default;text-decoration:line-through}
  .cko-variant-option img,.cko-variant-option>span{display:block;width:100%;height:100%;object-fit:cover;border-radius:inherit}
  .cko-variant-options[data-swatch-style="image"] .cko-variant-option,.cko-variant-options[data-swatch-style="color"] .cko-variant-option{width:40px;height:40px;flex-shrink:0;padding:3px;background:#fff;color:var(--ck-text)}
  .cko-variant-options[data-swatch-shape="circle"] .cko-variant-option{border-radius:50%}
  .cko-variant-options[data-swatch-shape="square"] .cko-variant-option{border-radius:0}
  .cko-variant-options[data-swatch-ring="true"] .cko-variant-option.on{box-shadow:0 0 0 2px var(--ck-text)}
  .cko-variant-options[data-size-style="outline"] .cko-variant-option.on{background:transparent;color:var(--ck-text);border-width:2px}
  .cko-axis-select{max-width:100%;min-width:0;padding:9px;border:1px solid #ddd;background:#fff;color:var(--ck-text);font:inherit}
  .cko-swatches{display:flex;flex-wrap:wrap;gap:10px}
  .cko-swatch{width:32px;height:32px;padding:0;border:1px solid rgba(221,221,221,.8);border-radius:50%;background:#fff;display:inline-flex;align-items:center;justify-content:center;cursor:pointer}
  .cko-swatch span{width:24px;height:24px;border-radius:50%;background:var(--cko-swatch,#c8c8c8);color:transparent;font-size:0;line-height:0;display:flex;align-items:center;justify-content:center}
  .cko-swatch.on{border-color:#121212}
  .cko-swatch:disabled{opacity:.45;cursor:default}
  .cko-sizes{display:flex;flex-wrap:wrap;gap:8px}
  .cko-size{min-width:52px;height:37px;padding:7px 8px;border:1px solid #e0e1e3;border-radius:0;background:#fff;color:var(--ck-text);font:inherit;font-size:14px;font-weight:400;cursor:pointer}
  .cko-size.on{border-color:#222;background:#222;color:#fff}
  .cko-size.off,.cko-size:disabled{opacity:1;cursor:default;background:#f2f2f3;border-style:dashed;color:#9a9a9a;text-decoration:none}
  .cko-qty{display:flex;flex-direction:column;gap:8px}
  .cko-stepper{display:grid;grid-template-columns:32px 1fr 32px;align-items:center;width:124px;height:32px;border:1px solid #e0e1e3;border-radius:0;overflow:hidden;background:#fff}
  .cko-step{width:32px;height:30px;border:0;background:#fff;color:#a1a5ab;font:inherit;font-size:16px;line-height:1;cursor:pointer;display:inline-flex;align-items:center;justify-content:center}
  .cko-step:disabled{background:#f2f2f3;opacity:1;cursor:default}
  .cko-step-val{width:100%;height:30px;border:0;border-left:1px solid #e0e1e3;border-right:1px solid #e0e1e3;text-align:center;font:inherit;font-size:14px;font-weight:600;color:var(--ck-text);background:#fff;-moz-appearance:textfield}
  .cko-step-val::-webkit-outer-spin-button,.cko-step-val::-webkit-inner-spin-button{-webkit-appearance:none;margin:0}
  .cko-variant-hidden{display:none}
  .cko-purchase{display:flex;flex-direction:column;gap:8px;margin:0}
  .cko-purchase>span{font-size:10px;color:var(--ck-muted);letter-spacing:.02em;text-transform:uppercase}
  .cko-purchase-opts{display:grid;grid-template-columns:1fr 1fr;gap:8px}
  .cko-purchase-opt{height:44px;border:1px solid #e5e7eb;border-radius:8px;background:#fff;color:var(--ck-text);font:inherit;font-size:13px;font-weight:650;cursor:pointer}
  .cko-purchase-opt.on{border-color:#9ca3af;background:#f3f4f6}
  .cko-purchase-opt:disabled{opacity:.6;cursor:default}
  .cko-recurring{margin-top:8px;color:var(--ck-muted);font-size:12px;line-height:1.4}
  .cko-consent{display:flex;align-items:flex-start;gap:8px;margin:0 0 8px;font-size:13px;line-height:1.4;text-align:left}
  .cko-consent[hidden]{display:none}
  .cko-consent input{margin:2px 0 0;flex:none}
  .cko-consent-hint{margin:0 0 8px;color:#b42318;font-size:12px;line-height:1.4;text-align:left}
  .cko-consent-hint[hidden]{display:none}
  .cko-choice{display:flex;min-width:0;flex-direction:column;border:1px solid var(--ck-input-border);border-radius:var(--ck-input-radius);padding:6px 10px;box-sizing:border-box}
  .cko-variant-choice{width:100%}
  .cko-qty-choice{width:175px;margin-top:12px}
  .cko-choice span{font-size:10px;color:var(--ck-muted)}
  .cko-choice select{width:100%;border:0;outline:0;background:transparent;font:inherit;color:var(--ck-text);padding:1px 0}
  .cko-stock[hidden],.cko-sku[hidden]{display:none}
  .cko-stock{display:flex;align-items:center;gap:6px;margin:0;font-weight:500;line-height:1.4}
  .cko-stock-mark{width:8px;height:8px;border-radius:50%;flex:0 0 8px}
  .cko-stock.is-badge{display:inline-flex;padding:2px 8px;border-radius:999px;background:color-mix(in srgb, currentColor 14%, transparent)}
  .cko-stock-mark.is-badge{border-radius:2px}
  .cko-bd{width:100%;box-sizing:border-box;border-top:1px solid var(--ck-divider,#ddd);padding:8px 0;font-size:13px}
  .cko-accept-breakdown{display:flex;flex-direction:column;align-self:stretch;width:100%;min-width:0;gap:8px}
  .cko-bd-row{display:flex;justify-content:space-between;gap:12px;padding:3px 0}
  .cko-bd-row.sum{border-top:1px solid var(--ck-divider,#ddd);margin-top:6px;padding-top:8px}
  .cko-blk:has(> .cko-bd.full-width){width:100%;align-self:stretch;box-sizing:border-box}
  .cko-disc-preview{margin:12px 0 4px;padding:12px;border:1px solid #d8dde6;border-radius:9px;background:#f8f9fb;color:#2c3440;font-size:11.5px;line-height:1.45}
  .cko-disc-preview-head{display:flex;align-items:center;justify-content:space-between;gap:8px}.cko-disc-preview-head strong{font-size:12.5px}.cko-disc-preview-head span{color:#6a7482;font-size:10.5px}
  .cko-disc-preview p{margin:7px 0 0}.cko-disc-note{color:#6a7482}.cko-disc-error{margin-top:8px;color:#a63b32}
  .cko-accept-wrap{display:flex;flex-direction:column;width:100%;margin:0}
  .cko-accept{width:100%;max-width:100%;min-width:0;min-height:50px;align-self:flex-start;margin:0;padding:0 12px;border:0;border-radius:12px;font:inherit;font-size:14px;font-weight:700;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px;box-sizing:border-box}
  .cko-accept-icon{display:inline-flex;flex:none}
  .cko-accept-row{display:flex;align-items:end;gap:8px;width:100%;min-width:0}
  .cko-accept-row .cko-qty{flex:0 0 auto;max-width:45%}
  .cko-accept-row .cko-accept{flex:1;align-self:end}
  .cko-accept [data-accept-label]{min-width:0;overflow-wrap:anywhere;white-space:normal}
  .cko-banner{margin-top:8px;padding:8px 10px;border-radius:8px;font-size:var(--ck-small-fs);line-height:1.4}
  .cko-banner-ok{background:#e8f7ee;color:#18713d}
  .cko-banner-err{background:#fdecec;color:#b42318}
  .cko-accept:disabled{opacity:.72;cursor:default}
  .cko-decline{align-self:center;margin:0;border:0;background:none;color:#121927;font:inherit;font-size:14px;font-weight:400;text-decoration:underline;cursor:pointer;padding:0}
  .cko-decline-width{display:flex;justify-content:center;width:100%;min-width:0}
  .cko-offers .cko-blk:has(> .cko-decline-width){width:100%;max-width:100%;align-self:stretch}
  .cko-offers .cko-flow-actions:has(.cko-decline-width){max-width:100%}
  .cko-decline:disabled{opacity:.5;cursor:wait}
  .cko-payment-note{display:flex;align-items:center;justify-content:center;gap:6px;margin:0;color:#121927;font-size:16px;font-weight:400;line-height:1.4;text-align:center}
  .cko-payment-note svg{flex:none;color:currentColor}
  .cko-rec-empty{padding:28px;border:1px dashed var(--ck-divider);border-radius:10px;background:color-mix(in srgb,var(--ck-page-bg) 88%,#fff);text-align:center}
  .cko-rec-empty strong{display:block;font-family:var(--ck-heading-font);font-size:17px}.cko-rec-empty p{max-width:520px;margin:7px auto 0;color:var(--ck-muted);font-size:12px;line-height:1.5}
  .cko-rec-empty button{min-height:40px;margin-top:14px;padding:0 18px;border:1px solid var(--ck-divider);border-radius:var(--ck-btn-radius);background:#fff;color:var(--ck-text);font:inherit;font-size:12px;font-weight:650;cursor:pointer}
  .ckpage.mob .cko-offers{max-width:100%;width:100%}
  .ckpage.mob .cko-offers.multi,.ckpage.mob .cko-offers.multi.grid{display:flex;flex-direction:column;gap:18px}
  .ckpage.mob .cko-card,
  .ckpage.mob .cko-card.card-stacked,
  .ckpage.mob .cko-offers.card-stacked .cko-card{
    display:flex!important;flex-direction:column!important;grid-template-columns:none!important;
    gap:16px;max-width:100%!important;width:100%;margin:0;padding:0;box-sizing:border-box
  }
  .ckpage.mob .cko-card.reverse > .cko-blk,.ckpage.mob .cko-card.reverse > .cko-media-wrap,.ckpage.mob .cko-card.reverse > .cko-info{order:initial}
  .ckpage.mob .cko-media,.ckpage.mob .cko-info{width:100%;max-width:100%}
  .ckpage.mob .cko-media-wrap{max-width:100%}
  .ckpage.mob .cko-offers.scale-stacked-promo .cko-media{
    width:100%;margin:0 auto;overflow:visible
  }
  .ckpage.mob .cko-offers.scale-stacked-promo.img-soft-shadow .cko-media{overflow:visible}
  .ckpage.mob .cko-offers.scale-stacked-promo.img-soft-shadow .cko-media-slide{overflow:hidden;border-radius:8px}
  .ckpage.mob .cko-offers.multi .cko-info{width:100%;padding:16px}
  .ckpage.mob .cko-offers.single .cko-info{width:100%;padding:0}
  .ckpage.mob .cko-qty-choice{width:130px}
  .ckpage.mob .cko-purchase-opts{grid-template-columns:1fr}

  /* Product chrome · 卡片1 — panel header bar + benefit rows + Accept outside */
  .cko-offers.chrome-card1{display:flex;flex-direction:column;align-items:center;gap:14px}
  .cko-offers.chrome-card1 .cko-pitch{max-width:var(--cko-panel-max,420px);width:100%;text-align:center;margin:0}
  .cko-offers.chrome-card1 .cko-pitch-body{font-size:28px;font-weight:800;line-height:1.2;color:#111827}
  .cko-offers.chrome-card1 .cko-panel{padding-top:0;padding-bottom:16px;border-width:2px}
  .cko-card1-head{margin:0;padding:10px 16px;color:#fff;font-size:18px;font-weight:600;line-height:1.3;text-align:center}
  .cko-offers.chrome-card1 .cko-price strong{font-size:40px}
  .cko-card1-total{display:block;margin-top:8px;font-size:16px;font-weight:600;color:#17222e;line-height:1.4}
  .cko-card1-total .cko-compare{margin-left:6px;color:#919ba4;font-weight:400}
  .cko-card1-body{padding:16px 16px 4px;box-sizing:border-box;container:card1-body / inline-size}
  /* A narrow desktop panel can leave less than 140px for the price and controls. */
  @container card1-body (max-width: 300px){
    .cko-offers.chrome-card1 .cko-card{display:flex;flex-direction:column}
    .cko-offers.chrome-card1 .cko-card > .cko-blk{width:100%;max-width:220px;margin:0 auto;order:initial}
    .cko-offers.chrome-card1 .cko-card > .cko-info{width:100%;order:initial}
  }
  .cko-offers.chrome-card1 .cko-card{gap:16px;align-items:flex-start;border:0;padding:0;background:transparent}
  .cko-offers.chrome-card1 .cko-info{gap:10px;padding:0;flex:1;min-width:0}
  .cko-offers.chrome-card1 .cko-price{flex-direction:column;align-items:flex-start;gap:2px}
  .cko-offers.chrome-card1 .cko-price strong{font-size:28px;font-weight:800;color:var(--cko-price-color,#DC2626);line-height:1.1}
  .cko-benefit-rows{list-style:none;margin:8px 0 0;padding:0;width:100%;border-top:1px solid rgba(0,0,0,.08)}
  .cko-benefit-row{display:grid;grid-template-columns:18px 1fr auto;align-items:center;gap:8px;padding:10px 0;border-bottom:1px solid rgba(0,0,0,.08);font-size:14px;line-height:1.3}
  .cko-benefit-check{color:#16A34A;font-weight:800}
  .cko-benefit-label{color:#111827;font-weight:600}
  .cko-benefit-value{color:#16A34A;font-weight:800;justify-self:end}
  .cko-accept-outside-block{max-width:var(--cko-panel-max,420px);width:100%;display:flex;flex-direction:column;gap:10px}
  .cko-offers.chrome-card1 .cko-accept-outside .cko-accept,
  .cko-offers.chrome-card1 .cko-accept-outside-block .cko-accept{width:100%;border-radius:999px}
  .cko-offers.chrome-card1 .cko-flow-actions{max-width:var(--cko-panel-max,420px);width:100%}

  .ckpage.mob .cko-offers.chrome-card1 .cko-card{flex-direction:column}
  .ckpage.mob .cko-offers.chrome-card1 .cko-card > .cko-blk:has(> .cko-media-wrap){max-width:220px;margin:0 auto}
  .ckpage.mob .cko-benefit-row{grid-template-columns:18px 1fr;gap:6px 8px}
  .ckpage.mob .cko-benefit-value{grid-column:2;justify-self:start}
  `);

  OS.offerPriceLines = function (section, ctx) {
    const s = discountSettings(section?.settings || {},section?.blocks);
    applyBlocksToSettings(s, (section && section.blocks) || []);
    const rec = resolveRecommendation(s, ctx || {});
    const products = rec.products || [];
    const cur = (ctx && ctx.offer && ctx.offer.currency) || 'USD';
    const qty = qtyBounds(s).def;
    const lines = products.map((product) => {
      const variants = Array.isArray(product.variants) ? product.variants : [];
      const selected = variants.find((v) => v.id === product.selectedVariantId && availableVariant(v))
        || variants.find(availableVariant) || {};
      const shown = Object.assign({}, product, selected);
      const quote = quotePrice(+shown.price || +product.price || 0, qty, s, cur, ctx);
      const merchandise = roundCurrency(quote.basePrice * qty, cur);
      const discount = roundCurrency(Math.max(merchandise - quote.subtotal, 0), cur);
      return {
        title: product.title || 'Offer',
        subtotal: quote.subtotal,
        merchandise: merchandise,
        discount: discount,
      };
    });
    const merchandise = roundCurrency(lines.reduce((sum, line) => sum + line.merchandise, 0), cur);
    const discount = roundCurrency(lines.reduce((sum, line) => sum + line.discount, 0), cur);
    const goods = roundCurrency(lines.reduce((sum, line) => sum + line.subtotal, 0), cur);
    const shipping = feeFor(s,cur);
    const shippingFree = shipping === 0;
    const showShipping = s.show_shipping !== false;
    const shippingLabel = s.shipping_line_name || 'Shipping';
    return {
      lines: lines,
      merchandise: merchandise,
      discount: discount,
      shipping: shipping,
      shippingFree: shippingFree,
      shippingLabel: shippingLabel,
      showShipping: showShipping,
      total: roundCurrency(goods + shipping, cur),
      format: (value) => formatMoney(value, cur) + ' ' + cur,
    };
  };
})();
