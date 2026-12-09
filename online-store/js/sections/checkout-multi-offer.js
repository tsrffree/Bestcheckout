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
  // Live: empty/0 discount value = no discount. Optional min order gate is new.
  const orderPreviewValue = (ctx) => {
    const lines = ((ctx || {}).offer || {}).mockOrderProducts || [];
    return lines.reduce((sum, line) => sum + Math.max(0, +line.paidAmount || 0), 0);
  };
  const discountEnabled = (settings, ctx) => {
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
    const type = discountEnabled(settings, ctx) ? normalizeDiscountType(settings.discount_type) : 'none';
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
  const maxProducts = (settings) => Math.max(1, Math.min(10, +settings.maximum_products || 4));
  const availableVariant = (variant) => variant && variant.available !== false && +variant.price > 0 &&
    (variant.inventory == null || variant.inventory > 0 || variant.allowOversell);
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
      if (!group.allVariants && group.variantIds.length && Array.isArray(source.variants) && source.variants.length) {
        product.variants = source.variants.filter((variant) => group.variantIds.indexOf(variant.id) >= 0);
        product.selectedVariantId = group.variantIds[0];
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
        const allowOrdered = rule === 'specific' || rule === 'mapping' ||
          (allowOriginalPrimary && !isDefault);
        if (orderIds.has(id) && !allowOrdered) return;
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
    const multi = s.layout || 'list';
    const v = multi === 'grid' ? 'grid' : 'list';
    return v;
  }
  function imagePosition(s) {
    const v = s.image_position || ((s.layout === 'image_right' || s.layout === 'image_left') ? s.layout : '') || 'image_left';
    return (v === 'image_right' || v === 'imageRight') ? 'image_right' : 'image_left';
  }
  function isSingleOfferCap(s) {
    return Math.max(1, +s.maximum_products || 4) <= 1;
  }
  function previewBasePrice(settings, ctx) {
    try {
      const rec = resolveRecommendation(settings || {}, ctx || {});
      const product = rec.products && rec.products[0];
      if (!product) return 44;
      const variants = Array.isArray(product.variants) ? product.variants : [];
      const selected = variants.find((v) => v.id === product.selectedVariantId && availableVariant(v))
        || variants.find(availableVariant);
      const value = +(selected ? selected.price : product.price);
      return Number.isFinite(value) && value > 0 ? value : 44;
    } catch (_) {
      return 44;
    }
  }
  function discountPreviewHtml(settings, ctx) {
    // Live Offer Discount: Price preview under Discount value, using the current offer product.
    settings = liveSettings(settings);
    const currency = String((((ctx || {}).offer || {}).currency) || 'USD').toUpperCase();
    const qty = Math.max(1, +(settings && settings.default_quantity) || 1);
    const base = 50;
    const type = normalizeDiscountType(settings.discount_type);
    const quote = quotePrice(base, qty, settings, currency, ctx);
    const issues = discountIssues(settings);
    const saved = quote.discountAmount;
    const payLabel = formatMoney(quote.finalUnit, currency);
    const body = issues.length
      ? '<div class="ckmo-disc-error">' + esc(issues[0]) + '</div>'
        : '<p>If your product is ' + formatMoney(base, currency) + ', customer pays <strong>' +
          payLabel + '</strong> (saves ' + formatMoney(saved, currency) + ').</p>';
    return '<div class="ckmo-disc-preview" data-multi-discount-preview>' +
      '<div class="ckmo-disc-preview-head"><strong>Price preview</strong><span>' + esc(currency) + '</span></div>' +
      body +
      '<p class="ckmo-disc-note">Calculated from the current selling price. Shopify discounts and compare-at price are not applied.</p>' +
    '</div>';
  }
  // Project only live Offer settings. Never mutate the merchant's saved record.
  function liveSettings(raw) {
    const result = {};
    for (const field of offerComponent.schema) {
      if (field.key) result[field.key] = raw?.[field.key] ?? field.default;
      if (Array.isArray(field.options) && !field.options.some(o => o.value === result[field.key])) result[field.key] = field.default;
    }
    return result;
  }
  const offerComponent = {
    name: 'Offer', icon: 'cart',
    schema: [
      { sub: 'Product recommendation' },
      { info: 'Choose which products this template recommends. Live storefront eligibility and Session locking are validated by the Offer service.' },
      { key: 'recommendation_rule', label: 'Recommendation rule', control: 'select', default: 'best_sellers', options: [
        { value: 'best_sellers', label: 'Best sellers' },
        { value: 'specific', label: 'Specific products' },
        { value: 'mapping', label: 'Order product mapping' },
        { value: 'most_expensive', label: 'Most expensive purchased product' },
        { value: 'least_expensive', label: 'Least expensive purchased product' },
      ] },
      { key: 'specific_products',
        label: 'Specific product variants',
        control: 'ordered_variants', default: [], max: 10, countMax: 10,
        visibleWhen: (s) => (s.recommendation_rule || 'best_sellers') === 'specific' },
      { key: 'product_mappings', label: 'Product mappings', control: 'product_mappings', default: [], max: 50,
        visibleWhen: (s) => s.recommendation_rule === 'mapping' },
      { sub: 'Default products' },
      { key: 'fill_default_products', label: 'Fill with default products', control: 'toggle', default: false, refreshPanel: true },
      { key: 'default_products',
        label: 'Default product variants',
        control: 'ordered_variants', default: [], max: 10, countMax: 10,
        visibleWhen: (s) => s.fill_default_products === true },
      { sub: 'Product filters' },
      { key: 'maximum_products', label: 'Maximum products', control: 'number', default: 4, min: 1, max: 10, step: 1,
        info: 'Enter a value from 1 to 10. The storefront displays no more than this number.' },
      { sub: 'Discount' },
      { key: 'discount_type', label: 'Discount type', control: 'segmented', default: 'percentage',
        refreshPanel: true, options: [
          { value: 'percentage', label: '% Off' },
          { value: 'fixed', label: 'Currency off' },
        ] },
      { key: 'discount_value',
        label: 'Discount value',
        control: 'number', default: 15, min: 0, max: 100, step: 0.01, refreshPanel: true,
        unit: '%',
        info: 'Applied to each item\u2019s current selling price. Empty or 0 means no discount.',
        visibleWhen: (s) => normalizeDiscountType(s.discount_type) === 'percentage' },
      { key: 'discount_value',
        label: 'Discount amount',
        control: 'number', default: 15, min: 0, step: 0.01, refreshPanel: true,
        unit: (s, ctx) => String((((ctx || {}).offer || {}).currency) || 'USD'),
        info: 'Applied to each item\u2019s current selling price. Empty or 0 means no discount.',
        visibleWhen: (s) => normalizeDiscountType(s.discount_type) !== 'percentage' },
      { control: 'discount_preview', render: discountPreviewHtml },
      { sub: 'Layout' },
      { key: 'layout', label: 'Desktop layout', control: 'segmented', default: 'list', refreshPanel: true, options: [
        { value: 'list', label: 'List' }, { value: 'grid', label: 'Grid' } ] },
      { key: 'image_position', label: 'Image position', control: 'segmented', default: 'image_left', options: [
        { value: 'image_left', label: 'Left' }, { value: 'image_right', label: 'Right' } ],
        visibleWhen: (s) => desktopLayout(s) === 'list' },
      { key: 'image_ratio', label: 'Image ratio', control: 'segmented', default: 'square', options: [
        { value: 'square', label: 'Square' }, { value: 'portrait', label: 'Portrait' } ] },
      { sub: 'Display' },
      { key: 'show_compare_price', label: 'Show compare-at price', control: 'toggle', default: false },
      { key: 'show_savings', label: 'Show savings', control: 'toggle', default: true },
      { key: 'show_rating', label: 'Show rating', control: 'toggle', default: true },
      { key: 'show_quantity', label: 'Show quantity', control: 'toggle', default: true, refreshPanel: true },
      { key: 'quantity_label', label: 'Quantity label', control: 'text', default: 'Quantity',
        visibleWhen: (s) => s.show_quantity !== false },
      { key: 'show_shipping', label: 'Show shipping', control: 'toggle', default: true },
      { sub: 'Actions' },
      { key: 'accept_text', label: 'Accept button text', control: 'text', default: 'Add to my order · {total_amount}',
        info: 'Use {total_amount} to insert the selected offer total.' },
      { key: 'decline_text', label: 'Decline button text', control: 'text', default: 'No thanks, continue' },
      { key: 'show_payment_note', label: 'Show payment reassurance', control: 'toggle', default: true },
      { key: 'payment_note', label: 'Payment reassurance', control: 'text',
        default: 'Uses the payment method from your completed checkout',
        visibleWhen: (s) => s.show_payment_note !== false },
      { sub: 'Style' },
      { key: 'card_background', label: 'Card color', control: 'color', default: '#FFFFFF', allowTransparent: true },
      { key: 'button_background', label: 'Button color', control: 'color', default: '#2B2B2B', allowTransparent: true },
      { key: 'text_color', label: 'Text color', control: 'color', default: '#433134', allowTransparent: true },
      { key: 'savings_color', label: 'Savings color', control: 'color', default: '#121927', allowTransparent: true },
      { key: 'border_radius', label: 'Card radius', control: 'range', default: 0, min: 0, max: 24, step: 1, unit: 'px' },
      { sub: 'Advanced' },
      { key: 'custom_css', label: 'Custom CSS', control: 'custom_css', default: '' },
    ],
    defaults() {
      return {
        fill_default_products: false,
        specific_products: ['p3::p3-blk-m', 'p5::default', 'p6::default', 'p7::default'],
        product_mappings: [
          { id: 'map-p1', purchasedVariantIds: ['p1::default'], recommendedProductIds: ['p3::p3-blk-m', 'p6::default'] },
          { id: 'map-p5', purchasedVariantIds: ['p5::default'], recommendedProductIds: ['p7::default', 'p8::default'] },
        ],
        default_products: [],
      };
    },
    validate(settings) {
      settings = liveSettings(settings);
      const issues = [];
      const defaults = Array.isArray(settings.default_products) ? settings.default_products : [];
      const rule = settings.recommendation_rule || 'best_sellers';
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
      s = liveSettings(s);
      const o = ctx.offer || {};
      const cur = o.currency || 'USD';
      const acceptTemplate = String(s.accept_text || 'Add to my order · {total_amount}');
      const ratio = { portrait: '3/4', landscape: '4/3', square: '1/1' }[s.image_ratio] || '1/1';
      const shield = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/></svg>';
      const paymentNote = s.show_payment_note === false ? '' : '<p class="ckmo-payment-note">' +
        shield + '<span>' + esc(s.payment_note || 'Uses the payment method from your completed checkout') + '</span></p>';
      const moneyLabel = (value) => formatMoney(value, cur) + ' ' + cur;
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
        return '<div class="cksec ckmo-rec-empty" data-offer-count="0" data-offer-skip>' +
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
      const imageSize = Math.max(20, Math.min(100, +s.image_size || 100));
      const acceptType = s.accept_button_type || 'primary';
      const declineType = s.decline_button_type || 'plain';
      // Empty decline_color must not become CSS transparent (bgOrTransparent('') === 'transparent'
      // wrote style="color:transparent" and --ckmo-decline-color:transparent → invisible decline).
      const declineRaw = String(s.decline_color || '').trim();
      const declineColor = (declineRaw && declineRaw !== 'transparent') ? declineRaw : '';
      const decline = '<button class="ckmo-decline ckmo-btn-' + esc(declineType) + '" type="button" data-offer-decline' +
        (s.require_second_click_decline ? ' data-second-click="1" data-confirm-text="' + esc(s.decline_confirm_text || 'Click again to decline') + '"' : '') +
        (declineColor ? ' style="color:' + declineColor + '"' : '') +
        '>' + esc(s.decline_text || 'No thanks, continue') + '</button>';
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
        const amount = moneyLabel(quote.subtotal);
        const alreadyAdded = acceptedIds().indexOf(product.id) >= 0;
        const accept = alreadyAdded ? 'Added to order' : acceptTemplate.replace(/\{total_amount\}/g, amount).replace(/\{amount\}/g, moneyLabel(quote.finalUnit));
        const compareValue = quote.discountAmount > 0 ? quote.basePrice
          : (+shown.compareAt > quote.basePrice ? +shown.compareAt : 0);
        // Live Display: Show compare-at price only (no Prices to display modes).
        const showCompare = s.show_compare_price === true && compareValue > quote.finalUnit;
        const compare = showCompare
          ? '<s class="ckmo-compare" data-offer-base>' + moneyLabel(compareValue) + '</s>' : '';
        const savings = s.show_savings !== false && quote.discountAmount > 0
          ? '<span class="ckmo-save" data-offer-savings style="color:' + (s.savings_color || '#121927') + '">' + esc(quote.savingsText) + '</span>' : '';
        const rating = s.show_rating === false || product.rating == null ? '' :
          '<div class="ckmo-rating"><span class="stars">\u2605\u2605\u2605\u2605\u2605</span><span>(' +
          esc(String(product.reviewCount || 0)) + ' ratings)</span></div>';
        const axes = variantAxes(product, variants);
        const selectedParts = String(selectedVariant.title || '').split(/\s*\/\s*/);
        const selectedColor = selectedParts[0] || '';
        const selectedSize = selectedParts[1] || '';
        let variant = '';
        if (s.show_variant !== false && variants.length) {
          const withPrice = (title, price) => s.show_variant_price
            ? (esc(title) + ' · ' + formatMoney(price, cur)) : esc(title);
          if (s.combine_variants_dropdown || !(axes && axes.length >= 2)) {
            const emptyOpt = needsVariant
              ? '<option value="" data-base-price="' + (+product.price || 0) + '" selected>Select</option>' : '';
            const variantOptions = variants.map((v) => '<option value="' + esc(v.id) + '"' +
              ' data-base-price="' + (+v.price || +product.price || 0) + '" data-compare="' + (+v.compareAt || 0) + '"' +
              ' data-image="' + esc(v.image || product.image || '') + '"' +
              (!availableVariant(v) ? ' disabled' : '') +
              (!needsVariant && v.id === selectedVariant.id ? ' selected' : '') + '>' +
              withPrice(v.title, +v.price || +product.price || 0) + '</option>').join('');
            variant = '<label class="ckmo-choice ckmo-variant-choice"><span>' +
              esc(s.variant_label || product.variantLabel || 'Variant') + '</span>' +
              '<select data-offer-variant' + (alreadyAdded ? ' disabled' : '') + '>' + emptyOpt + variantOptions + '</select></label>';
          } else {
            const colorAxis = axes[0]; const sizeAxis = axes[1];
            const colorBtns = (colorAxis.values || []).map((opt) => {
              const value = opt.value || opt;
              const color = opt.color || '';
              const on = !needsVariant && value === selectedColor;
              return '<button type="button" class="ckmo-swatch' + (on ? ' on' : '') + '" data-offer-color="' + esc(value) + '"' +
                ' aria-label="Color: ' + esc(value) + '" title="' + esc(value) + '" aria-pressed="' + (on ? 'true' : 'false') + '"' +
                (alreadyAdded ? ' disabled' : '') +
                (color ? ' style="--ckmo-swatch:' + esc(color) + '"' : '') +
                '><span>' + esc(String(value).charAt(0)) + '</span></button>';
            }).join('');
            const sizeBtns = (sizeAxis.values || []).map((opt) => {
              const value = opt.value || opt;
              const match = findVariant(variants, selectedColor || ((colorAxis.values || [])[0] || {}).value || (colorAxis.values || [])[0], value);
              const disabled = alreadyAdded || !match || !availableVariant(match);
              const on = !needsVariant && value === selectedSize;
              const priceBit = (s.show_variant_price && match) ? (' · ' + formatMoney(+match.price || 0, cur)) : '';
              return '<button type="button" class="ckmo-size' + (on ? ' on' : '') + (disabled && !on ? ' off' : '') + '" data-offer-size="' + esc(value) + '"' +
                (disabled ? ' disabled' : '') + '>' + esc(value) + priceBit + '</button>';
            }).join('');
            const hidden = variants.map((v) => '<option value="' + esc(v.id) + '"' +
              ' data-base-price="' + (+v.price || +product.price || 0) + '" data-compare="' + (+v.compareAt || 0) + '"' +
              ' data-image="' + esc(v.image || product.image || '') + '"' +
              ' data-color="' + esc(String(v.title || '').split(/\s*\/\s*/)[0] || '') + '"' +
              ' data-size="' + esc(String(v.title || '').split(/\s*\/\s*/)[1] || '') + '"' +
              (!availableVariant(v) ? ' disabled' : '') +
              (!needsVariant && v.id === selectedVariant.id ? ' selected' : '') + '>' + esc(v.title) + '</option>').join('');
            variant =
              '<div class="ckmo-axes">' +
                '<div class="ckmo-axis"><div class="ckmo-axis-label">Color: <strong data-offer-color-label>' + esc(selectedColor) + '</strong></div>' +
                  '<div class="ckmo-swatches">' + colorBtns + '</div></div>' +
                '<div class="ckmo-axis"><div class="ckmo-axis-label">Size: <strong data-offer-size-label>' + esc(selectedSize) + '</strong></div>' +
                  '<div class="ckmo-sizes">' + sizeBtns + '</div></div>' +
                '<select class="ckmo-variant-hidden" data-offer-variant hidden>' + hidden + '</select>' +
              '</div>';
          }
        }
        const maxQty = bounds.max;
        const minQty = bounds.min;
        const qty = s.show_quantity !== false
          ? '<div class="ckmo-qty">' +
              '<div class="ckmo-axis-label">' + esc(s.quantity_label || 'Quantity') + '</div>' +
              '<div class="ckmo-stepper">' +
                '<button type="button" class="ckmo-step" data-offer-qty-dec aria-label="Decrease quantity"' + (alreadyAdded || initialQty <= minQty ? ' disabled' : '') + '>\u2212</button>' +
                '<input class="ckmo-step-val" data-offer-qty type="number" min="' + minQty + '" max="' + maxQty + '" value="' + initialQty + '"' + (alreadyAdded ? ' disabled' : '') + ' readonly>' +
                '<button type="button" class="ckmo-step" data-offer-qty-inc aria-label="Increase quantity"' + (alreadyAdded || initialQty >= maxQty ? ' disabled' : '') + '>+</button>' +
              '</div>' +
            '</div>'
          : '<input type="hidden" data-offer-qty value="' + initialQty + '">';
        const liteChrome = (s.cta_chrome || 'full') === 'lite';
        const choices = (!liteChrome && (variant || qty)) ? '<div class="ckmo-choices">' + variant + qty + '</div>' : (liteChrome ? '<input type="hidden" data-offer-qty value="' + initialQty + '">' : '');
        const allowSubscribe = s.show_subscription_option !== false;
        const plan = (liteChrome || !allowSubscribe) ? null : offerableSubscription(product, ctx);
        const recurringUnit = plan ? planRecurringUnit(+shown.price || +product.price || 0, plan, cur) : 0;
        const purchase = plan
          ? '<div class="ckmo-purchase" data-offer-purchase-wrap>' +
              '<span>Purchase option</span>' +
              '<div class="ckmo-purchase-opts" role="radiogroup" aria-label="Purchase option">' +
                '<button type="button" class="ckmo-purchase-opt on" data-offer-purchase="one_time" aria-pressed="true"' +
                  (alreadyAdded ? ' disabled' : '') + '>One-time</button>' +
                '<button type="button" class="ckmo-purchase-opt" data-offer-purchase="subscribe" aria-pressed="false"' +
                  (alreadyAdded ? ' disabled' : '') + '>Subscribe</button>' +
              '</div></div>' +
              '<div class="ckmo-recurring" data-offer-recurring hidden>' +
                esc(recurringCopy(roundCurrency(recurringUnit * initialQty, cur), cur, plan.interval)) +
              '</div>'
          : '';
        let shipping = '';
        if (!liteChrome && s.show_shipping !== false) {
          const line = s.shipping_line_name || 'Shipping';
          if ((s.shipping_mode || 'free') === 'specific') {
            const shipAmt = roundCurrency(Math.max(0, +s.shipping_amount || 0), cur);
            shipping = '<div class="ckmo-shipping"><span>' + esc(line) + ':</span><strong data-offer-shipping>' +
              moneyLabel(shipAmt) + '</strong></div>';
          } else {
            shipping = '<div class="ckmo-shipping"><span>' + esc(line) + ':</span><strong>' +
              esc(product.shippingLabel || 'Free') + '</strong></div>';
          }
        }
        // Prefer real product/variant/custom image when available; otherwise skeleton only
        // (no fake product photo). Title/price below still come from the resolved product.
        const mediaSrc = s.use_custom_image && s.custom_image
          ? s.custom_image
          : ((selectedVariant && selectedVariant.image) || product.image || '');
        const mode = s.media_mode || 'single';
        const gallery = (() => {
          if (s.use_custom_image && s.custom_image) return [s.custom_image];
          const seen = {};
          const push = (src, list) => { if (src && !seen[src]) { seen[src] = true; list.push(src); } };
          const list = [];
          push(mediaSrc, list);
          if (mode === 'carousel' || mode === 'thumbnails' || mode === 'numbers') {
            variants.forEach((v) => push(v.image, list));
            push(product.imageAlt, list);
            push(product.imageHover, list);
          }
          return list.slice(0, mode === 'single' ? 1 : 5);
        })();
        const hasRealMedia = gallery.length > 0;
        const mediaSlides = hasRealMedia
          ? gallery.map((src, gi) =>
              '<div class="ckmo-media-slide' + (gi === 0 ? ' on' : '') + '" data-fit="' + esc(mediaFit) + '">' +
                '<img class="ckmo-media-img" src="' + esc(src) + '" alt="' + esc(product.title || '') +
                  '" loading="lazy" decoding="async" data-offer-media-img>' +
              '</div>').join('')
          : '<div class="ckmo-media-slide on is-skeleton" aria-hidden="true"></div>';
        let mediaNav = '';
        if (hasRealMedia && gallery.length > 1 && mode === 'carousel') {
          mediaNav = '<div class="ckmo-media-dots">' + gallery.map((_, gi) =>
            '<button type="button" class="ckmo-media-dot' + (gi === 0 ? ' on' : '') + '" data-offer-media="' + gi + '" aria-label="Image ' + (gi + 1) + '"></button>'
          ).join('') + '</div>';
        } else if (hasRealMedia && gallery.length > 1 && mode === 'thumbnails') {
          mediaNav = '<div class="ckmo-media-thumbs">' + gallery.map((src, gi) =>
            '<button type="button" class="ckmo-media-thumb' + (gi === 0 ? ' on' : '') + '" data-offer-media="' + gi +
              '" style="background-image:url(' + esc(src) + ')" aria-label="Image ' + (gi + 1) + '"></button>'
          ).join('') + '</div>';
        } else if (hasRealMedia && gallery.length > 1 && mode === 'numbers') {
          mediaNav = '<div class="ckmo-media-nums">' + gallery.map((_, gi) =>
            '<button type="button" class="ckmo-media-num' + (gi === 0 ? ' on' : '') + '" data-offer-media="' + gi + '">' + (gi + 1) + '</button>'
          ).join('') + '</div>';
        }
        const media = liteChrome ? '' : ('<div class="ckmo-media-wrap" style="width:' + imageSize + '%;max-width:100%;--ckmo-img-pct:' + imageSize + '%">' +
          '<div class="ckmo-media' + (hasRealMedia ? '' : ' is-skeleton') + '" role="img" aria-label="' +
          esc(product.title || 'Offer product') + '" style="aspect-ratio:' + ratio + '">' + mediaSlides + '</div>' +
          mediaNav + '</div>');
        const titleText = (s.alt_title_enabled && s.alt_title) ? s.alt_title : (product.title || 'Preview offer product');
        const btnRadiusRaw = s.button_radius;
        const btnRadius = (btnRadiusRaw == null || btnRadiusRaw === '' || Number(btnRadiusRaw) < 0)
          ? null : Math.max(0, Math.min(24, Number(btnRadiusRaw)));
        const acceptBtn = '<button class="ckmo-accept ckmo-btn-' + esc(acceptType) + '" type="button" data-offer-accept data-accept-template="' + esc(acceptTemplate) +
          '" data-offer-id="' + esc(product.id || String(index + 1)) +
          '"' + (alreadyAdded ? ' disabled data-offer-added="1"' : (needsVariant ? ' disabled data-offer-need-variant="1"' : '')) +
          (s.require_second_click_accept ? ' data-second-click="1" data-confirm-text="' + esc(s.accept_confirm_text || 'Click again to confirm') + '"' : '') +
          ' aria-live="polite"' +
          ' style="background:' + (s.button_background || 'var(--ck-btn-bg)') +
          ';color:' + (s.button_text_color || 'var(--ck-btn-text)') +
          (btnRadius != null ? ';border-radius:' + btnRadius + 'px' : '') +
          '">' + esc(accept) + '</button>';
        const acceptWrap = '<div class="ckmo-accept-wrap">' + acceptBtn + '</div>';
        const pricePrefix = String(s.price_prefix || '').trim();
        const priceHtml = liteChrome ? '' : ('<div class="ckmo-price">' +
          '<strong data-offer-price>' + (pricePrefix ? '<span class="ckmo-price-prefix">' + esc(pricePrefix) + ' </span>' : '') +
          moneyLabel(quote.finalUnit) + '</strong><span class="ckmo-price-meta">' + compare + savings + '</span></div>');
        const titleBlock = liteChrome ? '' : ('<div class="ckmo-titleline"><h2>' + esc(titleText) + '</h2></div>');
        const trustInCard = String(s.trust_line || '').trim() && (s.trust_line_position || 'after_decline') === 'before_accept'
          ? '<p class="ckmo-trust ckmo-trust-in-card">' + esc(String(s.trust_line).trim()) + '</p>'
          : '';
        const info = '<div class="ckmo-info">' +
          '<header class="ckmo-heading">' + titleBlock +
          (liteChrome ? '' : rating) + priceHtml + '</header><div class="ckmo-details">' + choices + purchase + shipping + trustInCard + acceptWrap + '</div>' +
          (s.success_banner ? '<div class="ckmo-banner ckmo-banner-ok">' + esc(s.success_banner) + '</div>' : '') +
          (s.error_banner ? '<div class="ckmo-banner ckmo-banner-err">' + esc(s.error_banner) + '</div>' : '') +
        '</div>';
        const cardStacked = s.card_layout === 'stacked' || liteChrome;
        const reversed = !cardStacked && imagePosition(s) === 'image_right' ? ' reverse' : '';
        return '<article class="ckmo-card' + (cardStacked ? ' card-stacked' : '') + (liteChrome ? ' cta-lite' : '') + reversed + '" data-offer-card style="background:' +
          (s.card_background || '#fff') + ';border-radius:' + (s.border_radius == null ? 12 : s.border_radius) +
          'px" data-offer-id="' + esc(product.id || String(index + 1)) +
          '" data-offer-title="' + esc(titleText) +
          '" data-offer-image="' + esc(product.image || '') +
          '" data-base-price="' + quote.basePrice + '"' +
          (plan ? ' data-has-subscription="1" data-purchase="one_time"' +
            ' data-plan-every="' + esc(String((plan.interval && plan.interval.every) || 1)) +
            '" data-plan-unit="' + esc(String((plan.interval && plan.interval.unit) || 'month')) +
            '" data-plan-discount-type="' + esc(String((plan.discount && plan.discount.type) || 'percent')) +
            '" data-plan-discount-value="' + esc(String((plan.discount && plan.discount.value) || 0)) + '"' : '') +
          '>' + media + info + '</article>';
      }).join('');
      const multiMode = desktopLayout(s);
      const sliderSize = Math.max(1, Math.min(4, +s.slider_size || 3));
      const slidePages = Math.max(1, Math.ceil(products.length / sliderSize));
      const layout = multi && multiMode === 'slider' ? ' carousel'
        : (multi && (multiMode === 'grid' || desktopLayout(s) === 'grid') ? ' grid' : ' stacked');
      const primary = products[0] || {};
      const primaryVariants = Array.isArray(primary.variants) ? primary.variants : [];
      const primaryShown = primaryVariants.find((v) => v.id === primary.selectedVariantId) || primaryVariants[0] || primary;
      const primaryQuote = quotePrice(+primaryShown.price || +primary.price || 0, qtyBounds(s).def, s, cur, ctx);
      const pitchTokens = {
        title: (s.alt_title_enabled && s.alt_title) ? s.alt_title : (primary.title || 'Preview offer product'),
        amount: moneyLabel(primaryQuote.subtotal),
      };
      const applyPitchTokens = (text) => String(text || '')
        .replace(/\{title\}/g, pitchTokens.title)
        .replace(/\{amount\}/g, pitchTokens.amount);
      const pitchText = applyPitchTokens(String(s.offer_pitch || '').trim()).trim();
      const limitText = applyPitchTokens(String(s.offer_limit || '').trim()).trim();
      const trustText = String(s.trust_line || '').trim();
      const trustPos = s.trust_line_position || 'after_decline';
      const pitchBodyHtml = (() => {
        if (!pitchText) return '';
        let html = esc(pitchText).replace(/\n/g, '<br>');
        const am = esc(pitchTokens.amount || '');
        if (am) {
          const safe = am.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          html = html.replace(new RegExp('(?:Only\\s+)?' + safe, 'g'), (m) => {
            if (/^Only\s+/i.test(m)) {
              return '<span class="ckmo-pitch-only">Only <span class="ckmo-pitch-amount">' + am + '</span></span>';
            }
            return '<span class="ckmo-pitch-amount">' + am + '</span>';
          });
        }
        return html;
      })();
      const pitchBlock = (pitchText || limitText)
        ? '<div class="ckmo-pitch">' +
            (pitchText ? '<div class="ckmo-pitch-body">' + pitchBodyHtml + '</div>' : '') +
            (limitText ? '<p class="ckmo-pitch-limit">' + esc(limitText) + '</p>' : '') +
          '</div>'
        : '';
      const trustBlock = (trustText && trustPos !== 'before_accept')
        ? '<p class="ckmo-trust">' + esc(trustText) + '</p>' : '';
      const trustBetween = trustPos === 'between_accept_decline';
      const usePanel = !!s.show_offer_panel;
      const declineInPanel = usePanel && !!s.panel_include_decline;
      const pageActionsInner = declineInPanel
        ? (paymentNote + (trustBetween ? '' : trustBlock))
        : (trustBetween ? trustBlock + decline + paymentNote : decline + paymentNote + trustBlock);
      const pageActions = String(pageActionsInner || '').trim()
        ? '<div class="ckmo-flow-actions">' + pageActionsInner + '</div>'
        : '';
      const track = multi && multiMode === 'slider'
        ? '<div class="ckmo-carousel" style="--ckmo-slider-size:' + sliderSize + '"><div class="ckmo-carousel-track">' + cardHtml + '</div>' +
            (slidePages > 1
              ? '<div class="ckmo-carousel-dots">' + Array.from({ length: slidePages }).map((_, i) =>
                  '<button type="button" class="ckmo-carousel-dot' + (i === 0 ? ' on' : '') + '" data-offer-slide="' + i + '"></button>'
                ).join('') + '</div>'
              : '') + '</div>'
        : '<div class="ckmo-products">' + cardHtml + '</div>';
      const panelMax = Math.max(280, Math.min(720, +s.panel_max_width || 420));
      const padXRaw = s.panel_padding_x;
      const padX = (padXRaw == null || padXRaw === '' || Number(padXRaw) < 0) ? null : Math.max(0, Number(padXRaw));
      // Empty panel colors must use schema defaults — bgOrTransparent('') === 'transparent' is truthy
      // and skipped `|| '#ECFDF5'` / `|| '#A7F3D0'`. Explicit "transparent" still allowed.
      const panelBgRaw = String(s.panel_background == null ? '' : s.panel_background).trim();
      const panelBg = !panelBgRaw ? '#ECFDF5' : panelBgRaw;
      const panelBorderRaw = String(s.panel_border_color == null ? '' : s.panel_border_color).trim();
      const panelBorder = !panelBorderRaw ? '#A7F3D0' : panelBorderRaw;
      const panelStyle = usePanel
        ? ('background:' + panelBg +
            ';border:1px solid ' + panelBorder +
            ';border-radius:' + (s.panel_radius == null ? 12 : s.panel_radius) + 'px' +
            ';max-width:' + panelMax + 'px;width:100%;box-sizing:border-box' +
            (padX != null ? ';padding-left:' + padX + 'px;padding-right:' + padX + 'px' : ''))
        : '';
      const panelDecline = declineInPanel
        ? '<div class="ckmo-panel-decline">' + (trustBetween ? trustBlock : '') + decline + '</div>'
        : '';
      const mainBody = pitchBlock + track + panelDecline;
      const shelled = usePanel
        ? '<div class="ckmo-panel" style="' + panelStyle + '">' + mainBody + '</div>'
        : mainBody;
      const typeScale = s.offer_type_scale === 'stacked_promo' ? 'stacked_promo' : 'default';
      const imageStyle = s.image_style === 'soft_shadow' ? 'soft_shadow' : 'default';
      const buttonSize = s.button_size === 'large' ? 'large' : 'default';
      // Empty price_color must not become CSS transparent (bgOrTransparent('') === 'transparent'
      // + has-price-color made the current price invisible while compare/save still showed).
      const priceColorRaw = String(s.price_color || '').trim();
      const priceColor = (priceColorRaw && priceColorRaw !== 'transparent') ? priceColorRaw : '';
      const rootClass = 'cksec ckmo-offers' + (multi ? ' multi' : ' single') + layout +
        (s.card_layout === 'stacked' || (s.cta_chrome || 'full') === 'lite' ? ' card-stacked' : '') +
        ((s.cta_chrome || 'full') === 'lite' ? ' cta-lite' : '') +
        (usePanel ? ' has-panel' : '') +
        (declineInPanel ? ' decline-in-panel' : '') +
        (typeScale === 'stacked_promo' ? ' scale-stacked-promo' : '') +
        (imageStyle === 'soft_shadow' ? ' img-soft-shadow' : '') +
        (buttonSize === 'large' ? ' btn-size-large' : '') +
        (priceColor ? ' has-price-color' : '');
      const rootStyle = 'color:' + (s.text_color || '') +
        (usePanel ? ';--ckmo-panel-max:' + panelMax + 'px' : '') +
        (priceColor ? ';--ckmo-price-color:' + priceColor : '') +
        (declineColor ? ';--ckmo-decline-color:' + declineColor : '');
      return '<div class="' + rootClass + '" data-offer-count="' + products.length + '" style="' + rootStyle + '">' +
        shelled + pageActions +
        (s.custom_css ? '<style>' + String(s.custom_css).replace(/([.-])cko-/g, '$1ckmo-') + '</style>' : '') +
      '</div>';
    },
    hydrate(el, settings, blocks, ctx) {
      settings = liveSettings(settings);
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
          const slide = img.closest('.ckmo-media-slide');
          const media = img.closest('.ckmo-media');
          if (slide) slide.classList.add('is-skeleton');
          if (media) media.classList.add('is-skeleton');
        };
        img.addEventListener('error', markBroken);
        if (img.complete && img.naturalWidth === 0) markBroken();
      };
      el.querySelectorAll('[data-offer-media-img]').forEach(wireOfferMediaImg);
      const declines = Array.from(el.querySelectorAll('[data-offer-decline]'));
      const decline = declines[0] || null;
      const accepts = Array.from(el.querySelectorAll('[data-offer-accept]'));
      const currency = ((ctx || {}).offer && ctx.offer.currency) || 'USD';
      let adding = false;
      const disableCardChoices = (card, disabled) => {
        if (!card) return;
        card.querySelectorAll('[data-offer-variant],[data-offer-qty],[data-offer-purchase],[data-offer-color],[data-offer-size],[data-offer-qty-dec],[data-offer-qty-inc]').forEach((control) => {
          control.disabled = !!disabled;
        });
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
      });
      const allPurchasableProductsAdded = () => accepts.every((button) =>
        button.hasAttribute('data-offer-added') || button.hasAttribute('data-offer-unavailable'));
      const refreshAcceptAvailability = () => {
        accepts.forEach((button) => {
          if (button.hasAttribute('data-offer-added')) {
            button.disabled = true;
            disableCardChoices(button.closest('[data-offer-card]'), true);
            return;
          }
          const card = button.closest('[data-offer-card]');
          if (card) updateCard(card);
        });
      };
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
        const qtyEl = card.querySelector('[data-offer-qty]');
        const base = option ? (+option.dataset.basePrice || 0) : (+card.dataset.basePrice || 0);
        const qty = qtyEl ? (+qtyEl.value || 1) : 1;
        const quote = quotePrice(base, qty, settings, currency, ctx);
        const validPrice = Number.isFinite(base) && base > 0;
        const purchase = cardPurchase(card);
        const plan = cardPlan(card);
        const recurringUnit = card.getAttribute('data-has-subscription') === '1'
          ? planRecurringUnit(base, plan, currency) : 0;
        const recurringSubtotal = roundCurrency(recurringUnit * qty, currency);
        card.dataset.basePrice = String(quote.basePrice);
        card.dataset.finalUnit = String(quote.finalUnit);
        card.dataset.subtotal = String(quote.subtotal);
        card.dataset.purchase = purchase;
        card.dataset.recurringUnit = String(recurringUnit);
        const price = card.querySelector('[data-offer-price]');
        const compare = card.querySelector('[data-offer-base]');
        const savings = card.querySelector('[data-offer-savings]');
        const recurring = card.querySelector('[data-offer-recurring]');
        const accept = card.querySelector('[data-offer-accept]');
        if (price) {
          const money = validPrice ? (formatMoney(quote.finalUnit, currency) + ' ' + currency) : 'Unavailable';
          const prefix = String(settings.price_prefix || '').trim();
          if (prefix && validPrice) {
            price.innerHTML = '<span class="ckmo-price-prefix">' + esc(prefix) + ' </span>' + money;
          } else {
            price.textContent = money;
          }
        }
        if (compare) {
          const compareValue = quote.discountAmount > 0 ? quote.basePrice : (+((option || {}).dataset || {}).compare || 0);
          compare.textContent = formatMoney(compareValue, currency) + ' ' + currency;
          compare.hidden = compareValue <= quote.finalUnit;
        }
        if (savings) {
          savings.textContent = quote.savingsText;
          savings.hidden = quote.discountAmount <= 0;
        }
        const subtotalEl = card.querySelector('[data-offer-subtotal]');
        const totalEl = card.querySelector('[data-offer-total]');
        if (subtotalEl) subtotalEl.textContent = formatMoney(quote.subtotal, currency) + ' ' + currency;
        if (totalEl) totalEl.textContent = formatMoney(quote.subtotal, currency) + ' ' + currency;
        const shipEl = card.querySelector('[data-offer-shipping]');
        if (shipEl && (settings.shipping_mode || 'free') === 'specific') {
          const shipAmt = roundCurrency(Math.max(0, +settings.shipping_amount || 0), currency);
          shipEl.textContent = formatMoney(shipAmt, currency) + ' ' + currency;
        }
        if (recurring) {
          recurring.textContent = recurringCopy(recurringSubtotal, currency, plan.interval);
          recurring.hidden = purchase !== 'subscribe';
        }
        if (settings.sync_variant_image !== false && !(settings.use_custom_image && settings.custom_image)) {
          const img = option && option.getAttribute('data-image');
          if (img) {
            const slide = card.querySelector('.ckmo-media-slide.on') || card.querySelector('.ckmo-media-slide');
            const media = card.querySelector('.ckmo-media');
            const photo = slide && slide.querySelector('[data-offer-media-img]');
            if (photo) {
              photo.removeAttribute('data-offer-broken');
              photo.src = img;
              if (slide) slide.classList.remove('is-skeleton');
              if (media) media.classList.remove('is-skeleton');
            } else if (slide) {
              slide.classList.remove('is-skeleton');
              slide.innerHTML = '<img class="ckmo-media-img" src="' + img + '" alt="" loading="lazy" decoding="async" data-offer-media-img>';
              wireOfferMediaImg(slide.querySelector('[data-offer-media-img]'));
              if (media) media.classList.remove('is-skeleton');
            }
            card.setAttribute('data-offer-image', img);
          }
        }
        if (accept && !accept.hasAttribute('data-offer-added')) {
          const needVariant = accept.hasAttribute('data-offer-need-variant') && !(variant && variant.value);
          if (!validPrice) {
            accept.disabled = true;
            accept.setAttribute('data-offer-unavailable', '1');
            accept.textContent = 'Product unavailable';
          } else if (needVariant) {
            accept.disabled = true;
            accept.textContent = 'Select a variant';
          } else {
            accept.removeAttribute('data-offer-unavailable');
            accept.disabled = adding;
            const amount = formatMoney(quote.subtotal, currency) + ' ' + currency;
            accept.textContent = String(accept.dataset.acceptTemplate || 'Add to my order · {total_amount}').replace(/\{total_amount\}/g, amount).replace(/\{amount\}/g, formatMoney(quote.finalUnit, currency) + ' ' + currency);
          }
        }
        const qtyDec = card.querySelector('[data-offer-qty-dec]');
        const qtyInc = card.querySelector('[data-offer-qty-inc]');
        const minQty = qtyEl ? (+qtyEl.getAttribute('min') || 1) : 1;
        const maxQty = qtyEl ? (+qtyEl.getAttribute('max') || 10) : 10;
        if (qtyDec) qtyDec.disabled = qty <= minQty || !!card.querySelector('[data-offer-accept][data-offer-added]');
        if (qtyInc) qtyInc.disabled = qty >= maxQty || !!card.querySelector('[data-offer-accept][data-offer-added]');
        updateUpsellThreshold(card, quote);
        return Object.assign(quote, { purchase, recurringUnit, recurringSubtotal, plan });
      };
      el.querySelectorAll('[data-offer-card]').forEach((card) => {
        const variant = card.querySelector('[data-offer-variant]');
        const qty = card.querySelector('[data-offer-qty]');
        if (variant) variant.addEventListener('change', () => updateCard(card));
        if (qty) qty.addEventListener('change', () => updateCard(card));
        card.querySelectorAll('[data-offer-media]').forEach((dot) => {
          dot.addEventListener('click', () => {
            const idx = +dot.getAttribute('data-offer-media') || 0;
            const wrap = card.querySelector('.ckmo-media-wrap') || card;
            wrap.querySelectorAll('.ckmo-media-slide').forEach((slide, i) => slide.classList.toggle('on', i === idx));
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
        const qtyDec = card.querySelector('[data-offer-qty-dec]');
        const qtyInc = card.querySelector('[data-offer-qty-inc]');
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
      accepts.forEach((accept) => {
        accept.addEventListener('click', (e) => {
          e.preventDefault();
          if (accept.disabled || adding) return;
          if (accept.getAttribute('data-second-click') === '1' && accept.getAttribute('data-confirmed') !== '1') {
            accept.setAttribute('data-confirmed', '1');
            accept.textContent = accept.getAttribute('data-confirm-text') || 'Click again to confirm';
            return;
          }
          adding = true;
          accepts.forEach((button) => { button.disabled = true; });
          declines.forEach((button) => { button.disabled = true; });
          accept.textContent = 'Adding\u2026';
          setTimeout(() => {
            const id = accept.getAttribute('data-offer-id');
            const card = accept.closest('[data-offer-card]');
            const quote = card ? updateCard(card) : quotePrice(0, 1, settings, currency, ctx);
            const variant = card && card.querySelector('[data-offer-variant]');
            const qty = card && card.querySelector('[data-offer-qty]');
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
              variant: variant && variant.selectedOptions[0] ? variant.selectedOptions[0].textContent : '',
              variantId: variant ? variant.value : '',
              variant_id: variant ? variant.value : '',
              qty: qty ? (+qty.value || 1) : 1,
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
            accept.setAttribute('data-offer-added', '1');
            accept.removeAttribute('data-offer-unavailable');
            disableCardChoices(card, true);
            accept.textContent = 'Added to order';
            adding = false;
            if (allPurchasableProductsAdded()) {
              setTimeout(() => OS.goCheckoutPage('thankyou'), 350);
              return;
            }
            refreshAcceptAvailability();
            declines.forEach((button) => { button.disabled = false; });
          }, 500);
        });
      });
      declines.forEach((btn) => btn.addEventListener('click', (e) => {
        e.preventDefault();
        if (adding) return;
        if (btn.getAttribute('data-second-click') === '1' && btn.getAttribute('data-confirmed') !== '1') {
          btn.setAttribute('data-confirmed', '1');
          btn.textContent = btn.getAttribute('data-confirm-text') || 'Click again to decline';
          return;
        }
        OS.goCheckoutPage(ctx && ctx.checkoutPage === 'upsell' ? 'downsell' : 'thankyou');
      }));
      const carousel = el.querySelector('.ckmo-carousel');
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
  };
  OS.register('checkout-multi-offer', offerComponent);

  OS.css('ck-multi-offer', `
  .ckmo-offers{display:flex;flex-direction:column;gap:0;width:100%;max-width:980px;margin:0 auto;box-sizing:border-box}
  .ckmo-pitch{padding:8px 16px 4px;text-align:center;box-sizing:border-box}
  .ckmo-pitch-body{font-size:18px;font-weight:700;line-height:1.35;margin:0 0 8px}
  .ckmo-pitch-only{display:block;margin-top:6px;font-size:28px;font-weight:800;line-height:1.15;color:#047857}
  .ckmo-pitch-amount{color:#047857;font-weight:800}
  .ckmo-pitch-only .ckmo-pitch-amount{color:inherit;font-weight:inherit}
  .ckmo-pitch-limit{margin:0;font-size:13px;font-weight:600;color:#B45309}
  .ckmo-trust{margin:0;font-size:12px;font-weight:600;color:#059669;letter-spacing:.02em}
  .ckmo-trust-in-card{text-align:center;color:#6B7280;font-size:11px;font-weight:600;letter-spacing:.04em;text-transform:uppercase}
  .ckmo-panel{width:100%;margin:0 auto;padding:16px 16px 20px;box-sizing:border-box}
  .ckmo-offers.has-panel{display:flex;flex-direction:column;align-items:center}
  .ckmo-offers.has-panel .ckmo-panel .ckmo-card,
  .ckmo-offers.has-panel .ckmo-panel .ckmo-card.card-stacked{max-width:100%;background:transparent!important;box-shadow:none;padding:8px 0 0}
  .ckmo-offers.has-panel .ckmo-pitch{padding-top:4px}
  .ckmo-offers.has-panel .ckmo-info{align-items:center;text-align:center;gap:14px}
  .ckmo-offers.has-panel .ckmo-titleline{justify-content:center}
  .ckmo-offers.has-panel .ckmo-price{flex-direction:column;align-items:center;gap:4px}
  .ckmo-offers.has-panel .ckmo-price strong{font-size:22px;color:#047857}
  .ckmo-offers.has-panel .ckmo-price-prefix{font-weight:800}
  .ckmo-offers.has-panel .ckmo-accept-wrap{width:100%}
  .ckmo-offers.has-panel .ckmo-accept{width:100%}
  .ckmo-offers.has-panel .ckmo-media-wrap{margin:0 auto}
  .ckmo-offers.has-panel .ckmo-flow-actions{padding-top:16px;max-width:var(--ckmo-panel-max,420px)}
  .ckmo-panel-decline{display:flex;flex-direction:column;align-items:center;gap:12px;padding:12px 0 4px;box-sizing:border-box}
  .ckmo-offers.decline-in-panel .ckmo-panel-decline .ckmo-decline{color:var(--ckmo-decline-color,#6B7280)}
  /* Offer type scale: stacked_promo — desktop type ladder; colors prefer theme text/muted unless price_color set.
     Lasso desktop used grass green ~#2E7D32 for prices (set via price_color). Limit/trust/compare use --ck-text / --ck-muted. */
  /* stacked_promo: type ladder + Tall card rhythm (centers from panel top). */
  .ckmo-offers.scale-stacked-promo.has-panel .ckmo-panel{padding-top:18px;padding-bottom:32px;overflow:visible}
  /* Pitch top pad ~7 → 首行 center ≈36 (panel pad 18 + 7 + half 16px line). */
  .ckmo-offers.scale-stacked-promo .ckmo-pitch,
  .ckmo-offers.scale-stacked-promo.has-panel .ckmo-pitch{margin:0 0 10px;padding:7px 0 0;display:flex;flex-direction:column;align-items:center;gap:0}
  .ckmo-offers.scale-stacked-promo .ckmo-pitch-body{font-size:16px;font-weight:400;line-height:1.35;margin:0;text-align:center}
  .ckmo-offers.scale-stacked-promo .ckmo-pitch-only{display:block;margin-top:10px;font-size:22px;font-weight:700;line-height:1.2;color:var(--ckmo-price-color,var(--ck-text,#1F1F1F))}
  .ckmo-offers.scale-stacked-promo .ckmo-pitch-amount{font-weight:700;color:var(--ckmo-price-color,var(--ck-text,#1F1F1F))}
  .ckmo-offers.scale-stacked-promo .ckmo-pitch-only .ckmo-pitch-amount{color:inherit;font-weight:inherit}
  .ckmo-offers.scale-stacked-promo .ckmo-pitch-limit{font-size:13px;font-weight:700;font-style:italic;color:var(--ck-text,#1F2937);margin:12px 0 0}
  .ckmo-offers.scale-stacked-promo.card-stacked .ckmo-card,
  .ckmo-offers.scale-stacked-promo .ckmo-card.card-stacked{gap:18px;padding:0}
  .ckmo-offers.scale-stacked-promo .ckmo-titleline h2{font-size:18px;font-weight:700;font-style:italic}
  .ckmo-offers.scale-stacked-promo .ckmo-compare{font-size:22px;color:var(--ck-muted,#6B7280)}
  .ckmo-offers.scale-stacked-promo .ckmo-price{flex-direction:column;align-items:center;gap:5px;margin-top:6px}
  .ckmo-offers.scale-stacked-promo .ckmo-price strong{font-size:32px;font-weight:700;color:var(--ckmo-price-color,var(--ck-text,#1F1F1F))}
  .ckmo-offers.scale-stacked-promo .ckmo-trust,
  .ckmo-offers.scale-stacked-promo .ckmo-trust-in-card{
    font-size:12px;font-weight:400;letter-spacing:.01em;text-transform:uppercase;
    color:var(--ck-muted,#6B7280);max-width:100%;width:100%;margin:-10px auto 0;text-align:center;line-height:1.35;
    white-space:nowrap;overflow:visible;text-overflow:clip
  }
  .ckmo-offers.scale-stacked-promo .ckmo-info{gap:8px;align-items:center}
  .ckmo-offers.scale-stacked-promo .ckmo-accept-wrap{margin-top:0;width:100%}
  .ckmo-offers.scale-stacked-promo .ckmo-panel-decline{padding-top:24px;gap:12px}
  .ckmo-offers.scale-stacked-promo .ckmo-decline{font-size:14px}
  .ckmo-offers.has-price-color .ckmo-price strong,
  .ckmo-offers.has-price-color .ckmo-pitch-only,
  .ckmo-offers.has-price-color .ckmo-pitch-amount{color:var(--ckmo-price-color)}
  .ckmo-offers.img-soft-shadow .ckmo-media{background:transparent;border:0;box-shadow:0 6px 18px rgba(17,24,39,.12);overflow:visible;border-radius:8px}
  .ckmo-offers.img-soft-shadow .ckmo-media-slide{background:transparent;border-radius:8px;overflow:hidden}
  .ckmo-offers.btn-size-large .ckmo-accept{height:52px;min-height:52px;font-size:16px}
  /* Mobile stacked_promo: keep image_size %, cap ≤150px centered; soft shadow not clipped. */
  .ckpage.mob .ckmo-offers.scale-stacked-promo{max-width:100%;box-sizing:border-box;overflow:visible}
  .ckpage.mob .ckmo-offers.scale-stacked-promo .ckmo-panel{max-width:100%;width:100%;box-sizing:border-box;overflow:visible}
  .ckpage.mob .ckmo-offers.scale-stacked-promo .ckmo-price strong{font-size:26px}
  .ckpage.mob .ckmo-offers.scale-stacked-promo .ckmo-pitch-only{font-size:18px}
  .ckpage.mob .ckmo-offers.scale-stacked-promo .ckmo-compare{font-size:18px}
  .ckpage.mob .ckmo-offers.scale-stacked-promo .ckmo-titleline h2{font-size:16px}
  .ckpage.mob .ckmo-offers.scale-stacked-promo .ckmo-trust,
  .ckpage.mob .ckmo-offers.scale-stacked-promo .ckmo-trust-in-card{max-width:100%;white-space:normal;overflow:visible;text-overflow:clip}
  .ckmo-offers.cta-lite .ckmo-card.cta-lite{box-shadow:none;border:0;padding:0}
  .ckmo-offers.cta-lite .ckmo-info{padding:0 16px;gap:12px}
  .ckmo-offers.cta-lite .ckmo-accept-wrap{margin-top:0}
  .ckmo-card{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:32px;align-items:start;padding:16px;overflow:hidden;box-sizing:border-box}
  .ckmo-card.reverse{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}
  .ckmo-card.reverse .ckmo-media-wrap{order:2}.ckmo-card.reverse .ckmo-info{order:1}
  .ckmo-card.card-stacked,.ckmo-offers.card-stacked .ckmo-card{display:flex;flex-direction:column;gap:16px;max-width:560px;margin:0 auto;width:100%}
  .ckmo-card.card-stacked .ckmo-media-wrap,.ckmo-offers.card-stacked .ckmo-media-wrap{max-width:100%;margin-left:auto;margin-right:auto}
  .ckmo-card.card-stacked .ckmo-info,.ckmo-offers.card-stacked .ckmo-info{width:100%}

  .ckmo-offers.multi.stacked{gap:24px}
  .ckmo-offers.multi.stacked .ckmo-card{padding:16px;border:0}
  .ckmo-offers.multi.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px}
  .ckmo-offers.multi.grid .ckmo-card{display:flex;flex-direction:column;gap:0;border:1px solid var(--ck-divider)}
  .ckmo-offers.multi.grid .ckmo-card.reverse .ckmo-media,.ckmo-offers.multi.grid .ckmo-card.reverse .ckmo-info{order:initial}
  .ckmo-offers.multi.grid .ckmo-info{width:100%;padding:18px}
  .ckmo-offers.multi.grid .ckmo-media{width:100%}
  .ckmo-flow-actions{display:flex;flex-direction:column;align-items:center;gap:16px;width:100%;padding:24px 0 40px;margin:0;box-sizing:border-box;text-align:center}
  .ckmo-media{position:relative;width:100%;background:#eef0f3;overflow:hidden}
  .ckmo-media-slide{position:absolute;inset:0;opacity:0;transition:opacity .2s;background:#eef0f3}
  .ckmo-media-slide.on{opacity:1}
  .ckmo-media-img{display:block;width:100%;height:100%;object-fit:cover;object-position:center}
  .ckmo-media-slide[data-fit="contain"] .ckmo-media-img{object-fit:contain}
  .ckmo-media.is-skeleton,.ckmo-media-slide.is-skeleton{background:linear-gradient(90deg,#eef0f3 0%,#e4e7ec 45%,#eef0f3 100%);background-size:200% 100%;animation:ckmo-skel 1.2s ease-in-out infinite}
  .ckmo-media.is-skeleton .ckmo-media-img,.ckmo-media-slide.is-skeleton .ckmo-media-img,.ckmo-offers [data-offer-broken]{opacity:0}
  @keyframes ckmo-skel{0%{background-position:100% 0}100%{background-position:-100% 0}}
  .ckmo-media-wrap{display:flex;flex-direction:column;gap:10px}
  .ckmo-media-dots{display:flex;justify-content:center;gap:6px}
  .ckmo-media-dot{width:7px;height:7px;border:0;border-radius:999px;background:#d1d5db;cursor:pointer;padding:0}
  .ckmo-media-dot.on{background:#121927}
  .ckmo-media-thumbs{display:flex;gap:8px;flex-wrap:wrap}
  .ckmo-media-thumb{width:48px;height:48px;border:1px solid #e5e7eb;border-radius:6px;background:#f4f4f4 center/cover no-repeat;cursor:pointer;padding:0}
  .ckmo-media-thumb.on{border-color:#121927;box-shadow:inset 0 0 0 1px #121927}
  .ckmo-media-nums{display:flex;gap:6px}
  .ckmo-media-num{min-width:28px;height:28px;border:1px solid #e5e7eb;border-radius:6px;background:#fff;cursor:pointer;font:inherit;font-size:12px;font-weight:650}
  .ckmo-media-num.on{border-color:#121927;background:#121927;color:#fff}
  .ckmo-btn-secondary.ckmo-accept{background:#fff !important;color:#121927 !important;border:1px solid #d1d5db}
  .ckmo-btn-plain.ckmo-accept,.ckmo-btn-plain.ckmo-decline{background:transparent !important;border:0;text-decoration:underline;height:auto;box-shadow:none}
  .ckmo-btn-plain.ckmo-accept{color:#121927 !important}
  .ckmo-btn-plain.ckmo-decline{color:var(--ckmo-decline-color,#121927) !important}
  .ckmo-btn-secondary.ckmo-decline{display:inline-flex;align-items:center;justify-content:center;min-height:40px;padding:0 16px;border:1px solid #d1d5db;border-radius:12px;background:#fff;text-decoration:none}
  .ckmo-btn-primary.ckmo-decline{display:inline-flex;align-items:center;justify-content:center;min-height:40px;padding:0 16px;border:0;border-radius:12px;background:var(--ck-btn-bg);color:var(--ck-btn-text);text-decoration:none}
  .ckmo-offers.multi.carousel .ckmo-carousel{width:100%}
  .ckmo-offers.multi.carousel .ckmo-carousel-track{display:grid;grid-template-columns:repeat(var(--ckmo-slider-size,3),minmax(0,1fr));gap:16px;width:100%;align-items:stretch}
  .ckmo-offers.multi.carousel .ckmo-card{display:flex;flex-direction:column;gap:0;min-width:0;border:1px solid var(--ck-divider);padding:16px}
  .ckmo-offers.multi.carousel .ckmo-info{width:100%;padding:12px 0 0}
  .ckmo-carousel-dots{display:flex;justify-content:center;gap:8px;padding:12px 0 0}
  .ckmo-carousel-dot{width:8px;height:8px;border:0;border-radius:999px;background:#d1d5db;cursor:pointer;padding:0}
  .ckmo-carousel-dot.on{background:#121927}
  .ckmo-info{display:flex;flex-direction:column;gap:24px;min-width:0;padding:0}
  .ckmo-titleline{display:flex;align-items:center;gap:9px;flex-wrap:wrap}
  .ckmo-titleline h2{margin:0;font-family:var(--ck-heading-font);font-size:calc(var(--ck-heading-fs) + 3px);font-weight:var(--ck-fw-h);line-height:1.25}
  .ckmo-price{display:flex;align-items:baseline;gap:6px;flex-wrap:wrap;margin:0}
  .ckmo-compare{color:var(--ck-muted);font-size:var(--ck-small-fs)}
  .ckmo-price strong{font-size:17px}.ckmo-price-prefix{font-weight:800}
  .ckmo-save{font-weight:700}
  .ckmo-rating{display:flex;align-items:center;gap:7px;margin:0;color:var(--ck-muted);font-size:var(--ck-small-fs)}
  .ckmo-rating .stars{color:#f5b301;letter-spacing:1px}
  .ckmo-desc{margin:0;color:var(--ck-text);font-size:var(--ck-base-fs);line-height:1.45}
  .ckmo-choices{display:flex;flex-direction:column;gap:14px;margin:0}
  .ckmo-axes{display:flex;flex-direction:column;gap:14px}
  .ckmo-axis{display:flex;flex-direction:column;gap:8px}
  .ckmo-axis-label{font-size:13px;color:var(--ck-text);line-height:1.3}
  .ckmo-axis-label strong{font-weight:650}
  .ckmo-swatches{display:flex;flex-wrap:wrap;gap:10px}
  .ckmo-swatch{width:32px;height:32px;padding:0;border:1px solid rgba(221,221,221,.8);border-radius:50%;background:#fff;display:inline-flex;align-items:center;justify-content:center;cursor:pointer}
  .ckmo-swatch span{width:24px;height:24px;border-radius:50%;background:var(--ckmo-swatch,#c8c8c8);color:transparent;font-size:0;line-height:0;display:flex;align-items:center;justify-content:center}
  .ckmo-swatch.on{border-color:#121212}
  .ckmo-swatch:disabled{opacity:.45;cursor:default}
  .ckmo-sizes{display:flex;flex-wrap:wrap;gap:8px}
  .ckmo-size{min-width:52px;height:37px;padding:7px 8px;border:1px solid #e0e1e3;border-radius:0;background:#fff;color:var(--ck-text);font:inherit;font-size:14px;font-weight:400;cursor:pointer}
  .ckmo-size.on{border-color:#222;background:#222;color:#fff}
  .ckmo-size.off,.ckmo-size:disabled{opacity:1;cursor:default;background:#f2f2f3;border-style:dashed;color:#9a9a9a;text-decoration:none}
  .ckmo-qty{display:flex;flex-direction:column;gap:8px}
  .ckmo-stepper{display:grid;grid-template-columns:32px 1fr 32px;align-items:center;width:124px;height:32px;border:1px solid #e0e1e3;border-radius:0;overflow:hidden;background:#fff}
  .ckmo-step{width:32px;height:30px;border:0;background:#fff;color:#a1a5ab;font:inherit;font-size:16px;line-height:1;cursor:pointer;display:inline-flex;align-items:center;justify-content:center}
  .ckmo-step:disabled{background:#f2f2f3;opacity:1;cursor:default}
  .ckmo-step-val{width:100%;height:30px;border:0;border-left:1px solid #e0e1e3;border-right:1px solid #e0e1e3;text-align:center;font:inherit;font-size:14px;font-weight:600;color:var(--ck-text);background:#fff;-moz-appearance:textfield}
  .ckmo-step-val::-webkit-outer-spin-button,.ckmo-step-val::-webkit-inner-spin-button{-webkit-appearance:none;margin:0}
  .ckmo-variant-hidden{display:none}
  .ckmo-purchase{display:flex;flex-direction:column;gap:8px;margin:0}
  .ckmo-purchase>span{font-size:10px;color:var(--ck-muted);letter-spacing:.02em;text-transform:uppercase}
  .ckmo-purchase-opts{display:grid;grid-template-columns:1fr 1fr;gap:12px}
  .ckmo-purchase-opt{height:44px;border:1px solid #e5e7eb;border-radius:8px;background:#fff;color:var(--ck-text);font:inherit;font-size:13px;font-weight:650;cursor:pointer}
  .ckmo-purchase-opt.on{border-color:#9ca3af;background:#f3f4f6}
  .ckmo-purchase-opt:disabled{opacity:.6;cursor:default}
  .ckmo-recurring{margin-top:8px;color:var(--ck-muted);font-size:12px;line-height:1.4}
  .ckmo-choice{display:flex;min-width:0;flex-direction:column;border:1px solid var(--ck-input-border);border-radius:var(--ck-input-radius);padding:6px 10px;box-sizing:border-box}
  .ckmo-variant-choice{width:100%}
  .ckmo-qty-choice{width:175px;margin-top:12px}
  .ckmo-choice span{font-size:10px;color:var(--ck-muted)}
  .ckmo-choice select{width:100%;border:0;outline:0;background:transparent;font:inherit;color:var(--ck-text);padding:1px 0}
  .ckmo-shipping{display:flex;align-items:center;justify-content:flex-start;gap:4px;padding:0;margin:0;border:0;font-size:16px;line-height:1.5;color:#000}
  .ckmo-shipping strong{font-weight:700}
  .ckmo-disc-preview{margin:12px 0 4px;padding:12px;border:1px solid #d8dde6;border-radius:9px;background:#f8f9fb;color:#2c3440;font-size:11.5px;line-height:1.45}
  .ckmo-disc-preview-head{display:flex;align-items:center;justify-content:space-between;gap:8px}.ckmo-disc-preview-head strong{font-size:12.5px}.ckmo-disc-preview-head span{color:#6a7482;font-size:10.5px}
  .ckmo-disc-preview p{margin:7px 0 0}.ckmo-disc-note{color:#6a7482}.ckmo-disc-error{margin-top:8px;color:#a63b32}
  .ckmo-accept-wrap{display:flex;flex-direction:column;width:100%;margin:0}
  .ckmo-accept{width:100%;height:50px;margin:0;padding:8px 12px;border:0;border-radius:12px;font:inherit;font-size:14px;font-weight:700;cursor:pointer;display:flex;align-items:center;justify-content:center;box-sizing:border-box}
  .ckmo-banner{margin-top:8px;padding:8px 10px;border-radius:8px;font-size:var(--ck-small-fs);line-height:1.4}
  .ckmo-banner-ok{background:#e8f7ee;color:#18713d}
  .ckmo-banner-err{background:#fdecec;color:#b42318}
  .ckmo-accept:disabled{opacity:.72;cursor:default}
  .ckmo-decline{align-self:center;margin:0;border:0;background:none;color:#121927;font:inherit;font-size:14px;font-weight:400;text-decoration:underline;cursor:pointer;padding:0}
  .ckmo-decline:disabled{opacity:.5;cursor:wait}
  .ckmo-payment-note{display:flex;align-items:center;justify-content:center;gap:6px;margin:0;color:#121927;font-size:16px;font-weight:400;line-height:1.4;text-align:center}
  .ckmo-payment-note svg{flex:none;color:currentColor}
  .ckmo-rec-empty{padding:28px;border:1px dashed var(--ck-divider);border-radius:10px;background:color-mix(in srgb,var(--ck-page-bg) 88%,#fff);text-align:center}
  .ckmo-rec-empty strong{display:block;font-family:var(--ck-heading-font);font-size:17px}.ckmo-rec-empty p{max-width:520px;margin:7px auto 0;color:var(--ck-muted);font-size:12px;line-height:1.5}
  .ckmo-rec-empty button{min-height:40px;margin-top:14px;padding:0 18px;border:1px solid var(--ck-divider);border-radius:var(--ck-btn-radius);background:#fff;color:var(--ck-text);font:inherit;font-size:12px;font-weight:650;cursor:pointer}
  .ckpage.mob .ckmo-offers{max-width:100%;width:100%}
  .ckpage.mob .ckmo-offers.multi,.ckpage.mob .ckmo-offers.multi.grid{display:flex;flex-direction:column;gap:18px}
  .ckpage.mob .ckmo-card,
  .ckpage.mob .ckmo-card.card-stacked,
  .ckpage.mob .ckmo-offers.card-stacked .ckmo-card{
    display:flex!important;flex-direction:column!important;grid-template-columns:none!important;
    gap:16px;max-width:100%!important;width:100%;margin:0;padding:0;box-sizing:border-box
  }
  .ckpage.mob .ckmo-card.reverse .ckmo-media-wrap,.ckpage.mob .ckmo-card.reverse .ckmo-info{order:initial}
  .ckpage.mob .ckmo-media-wrap,.ckpage.mob .ckmo-media,.ckpage.mob .ckmo-info{width:100%!important;max-width:100%!important}
  /* stacked_promo must win over the generic mob 100% media rule (else wrap collapses to 0×0). */
  .ckpage.mob .ckmo-offers.scale-stacked-promo .ckmo-media-wrap{
    width:var(--ckmo-img-pct,100%)!important;max-width:150px!important;margin-left:auto!important;margin-right:auto!important
  }
  .ckpage.mob .ckmo-offers.scale-stacked-promo .ckmo-media{
    width:100%!important;max-width:150px!important;margin:0 auto;overflow:visible
  }
  .ckpage.mob .ckmo-offers.scale-stacked-promo.img-soft-shadow .ckmo-media{overflow:visible}
  .ckpage.mob .ckmo-offers.scale-stacked-promo.img-soft-shadow .ckmo-media-slide{overflow:hidden;border-radius:8px}
  .ckpage.mob .ckmo-offers.multi .ckmo-info{width:100%;padding:16px}
  .ckpage.mob .ckmo-offers.single .ckmo-info{width:100%;padding:0}
  .ckpage.mob .ckmo-qty-choice{width:130px}
  .ckmo-accept{gap:4px}
  .ckmo-payment-note,.ckmo-decline{line-height:21px}
  .ckmo-axes,.ckmo-choices{gap:24px}
  .ckmo-sizes,.ckmo-swatches{gap:12px}
  .ckpage.mob .ckmo-offers .ckmo-card{padding:16px}
  .ckpage.mob .ckmo-offers.multi .ckmo-info{padding:0}
  .ckpage.mob .ckmo-choices,.ckpage.mob .ckmo-axes{gap:16px}
  .ckpage.mob .ckmo-stepper{height:40px;grid-template-columns:36px 1fr 36px}
  .ckpage.mob .ckmo-step,.ckpage.mob .ckmo-step-val{height:38px}
  .ckpage.mob .ckmo-step{width:36px}
  .ckpage.mob .ckmo-shipping{font-size:14px;line-height:18px}
  .ckpage.mob .ckmo-flow-actions{gap:24px;padding:24px 0}
  .ckpage.mob .ckmo-payment-note{flex-direction:column;gap:4px;font-size:14px;line-height:22px}
  .ckmo-heading,.ckmo-details{display:flex;flex-direction:column;gap:6px}
  .ckmo-details{gap:24px}
  .ckmo-titleline h2{font-size:24px;line-height:1.3}
  .ckmo-rating{gap:2px;font-size:14px;line-height:1.3;min-height:18px}
  .ckmo-price{gap:10px;font-size:14px;line-height:1.3}
  .ckmo-price strong{font-size:18px}
  .ckmo-price-meta{display:inline-flex;align-items:baseline;gap:4px}
  .ckmo-compare{font-size:14px}
  .ckmo-axis{gap:12px}
  .ckmo-axis-label{font-size:16px;line-height:normal}
  .ckmo-qty .ckmo-axis-label{line-height:1.3}
  .ckmo-purchase{gap:16px}
  .ckmo-purchase>span{font-size:12px;line-height:1.2}
  .ckmo-purchase-opt{font-size:14px;padding:10px 16px}
  .ckpage.mob .ckmo-details{gap:16px}
  .ckpage.mob .ckmo-axis .ckmo-axis-label{font-size:14px;line-height:1.3}
  .ckpage.mob .ckmo-rating{font-size:12px}
  .ckmo-products{display:grid;grid-template-columns:minmax(0,1fr);gap:24px}
  .ckmo-offers.multi.grid,.ckmo-offers.multi.stacked,.ckpage.mob .ckmo-offers.multi{display:flex;flex-direction:column;gap:0}
  .ckmo-offers.multi.grid .ckmo-products{grid-template-columns:repeat(2,minmax(0,1fr))}
  .ckpage.mob .ckmo-offers.multi.grid .ckmo-products{grid-template-columns:minmax(0,1fr)}
  `);
})();
