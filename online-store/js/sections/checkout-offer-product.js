/* Checkout Theme · Post-purchase offers.
   The template owns recommendation-rule configuration and editor preview. Production
   availability, Session locking, quote calculation and one-click charge remain service-owned. */
(function () {
  if (!window.OS) return;
  const { esc, money } = OS;

  const RULE_LABELS = {
    best_sellers: 'Best sellers',
    specific: 'Specific products',
    mapping: 'Order product mapping',
    most_expensive: 'Most expensive purchased product',
    least_expensive: 'Least expensive purchased product',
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
    if (settings.min_order_value_enabled) {
      const min = Math.max(0, +settings.min_order_value || 0);
      if (orderPreviewValue(ctx) < min) return false;
    }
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
    let candidateRefs = [], matchedMapping = null;
    let upsellThreshold = null;

    if (rule === 'best_sellers') {
      const ranked = catalog.slice().sort((a, b) =>
        ((a.bestSellerRank == null ? 9999 : a.bestSellerRank) - (b.bestSellerRank == null ? 9999 : b.bestSellerRank))
      ).slice(0, 20);
      if (ctx.checkoutPage === 'downsell') {
        const preceding = liveUpsellState.generated && Array.isArray(liveUpsell)
          ? liveUpsell : (offer.precedingUpsellOfferProducts || []);
        const prices = preceding.map((item) => +item.effectivePrice)
          .filter((price) => Number.isFinite(price) && price >= 0);
        upsellThreshold = prices.length ? Math.min.apply(null, prices) : null;
        candidateRefs = upsellThreshold != null
          ? ranked.filter((product) => effectivePrice(product, settings, offer.currency, ctx) < upsellThreshold).map((product) => product.id)
          : [];
      } else {
        candidateRefs = ranked.map((product) => product.id);
      }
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
        if (rule === 'best_sellers' && ctx.checkoutPage === 'downsell' &&
            (upsellThreshold == null || effectivePrice(product, settings, offer.currency, ctx) >= upsellThreshold)) return;
        // Theme editor WYSIWYG: merchant-picked Specific / Mapping / Default rows must still
        // render when the mock order already contains that product. Best sellers keep skipping
        // purchased lines; most/least expensive intentionally reuse the ordered line itself.
        const allowOrdered = rule === 'specific' || rule === 'mapping' || isDefault ||
          (allowOriginalPrimary && !isDefault);
        if (orderIds.has(id) && !allowOrdered) return;
        filtered.push(product);
      });
    };
    append(candidateRefs, false);
    const primaryCount = filtered.length;
    const defaults = Array.isArray(settings.default_products) ? settings.default_products : [];
    // Live: defaults only fill when the merchant explicitly turns the toggle on.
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
      candidatePoolSize: Math.min(20, catalog.length),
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
    if (settings.apply_discount === false) return '';
    const currency = String((((ctx || {}).offer || {}).currency) || 'USD').toUpperCase();
    const qty = Math.max(1, +(settings && settings.default_quantity) || 1);
    const base = previewBasePrice(settings, ctx);
    const type = normalizeDiscountType(settings.discount_type);
    const quote = quotePrice(base, qty, settings, currency, ctx);
    const issues = discountIssues(settings);
    const min = Math.max(0, +settings.min_order_value || 0);
    const orderVal = orderPreviewValue(ctx);
    const minBlocked = !!settings.min_order_value_enabled && orderVal < min;
    const saved = quote.discountAmount;
    const payLabel = formatMoney(quote.finalUnit, currency);
    const body = issues.length
      ? '<div class="cko-disc-error">' + esc(issues[0]) + '</div>'
      : minBlocked
        ? '<p>Discount not applied — current order is ' + formatMoney(orderVal, currency) +
          ', below the ' + formatMoney(min, currency) + ' minimum. Customer pays <strong>' +
          formatMoney(base * qty, currency) + '</strong>.</p>'
        : '<p>If your product is ' + formatMoney(base, currency) + ', customer pays <strong>' +
          payLabel + '</strong> (saves ' + formatMoney(saved, currency) + ').</p>';
    return '<div class="cko-disc-preview" data-discount-preview>' +
      '<div class="cko-disc-preview-head"><strong>Price preview</strong><span>' + esc(currency) + '</span></div>' +
      body +
      '<p class="cko-disc-note">Shopify discounts and compare-at price are not applied.</p>' +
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
  OS.register('checkout-offer-product', {
    name: 'Offer', icon: 'cart', align: 'update',
    schema: [
      // Live lidj fields + Upsell.com-verified decoration/config (align tags). Flow conditions / subscription out of scope.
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
      { key: 'maximum_products', label: 'Maximum products', control: 'number', default: 4, min: 1, max: 10, step: 1, refreshPanel: true,
        info: 'Enter a value from 1 to 10. The storefront displays no more than this number.' },
      // Live Offer inspector (verified): Discount type/value + preview; Layout list/grid + image position/ratio;
      // Display: compare-at / savings / rating / quantity(+label) / shipping; Actions / Style / Advanced.
      // Rule: live fields keep parity (no duplicate block); only true expansions get update/new.
      { sub: 'Discount' },
      { key: 'discount_type', label: 'Discount type', control: 'select', default: 'percentage',
        refreshPanel: true, options: [
          { value: 'percentage', label: 'Percentage' },
          { value: 'fixed_unit', label: 'Fixed amount per unit' },
        ],
        info: 'Applied to each item’s current selling price.' },
      { key: 'discount_value',
        label: 'Discount value',
        control: 'number', default: 15, min: 0, step: 0.01, refreshPanel: true,
        unit: (s, ctx) => normalizeDiscountType(s.discount_type) === 'percentage'
          ? '%' : String((((ctx || {}).offer || {}).currency) || 'USD'),
        info: 'Applied to each item’s current selling price. Empty or 0 means no discount.' },
      { key: 'discount_name', label: 'Discount name', control: 'text', default: '', placeholder: 'Optional internal name', align: 'new' },
      { key: 'min_order_value_enabled', label: 'Apply only above order value', control: 'toggle', default: false, align: 'new', refreshPanel: true },
      { key: 'min_order_value', label: 'Minimum order value', control: 'number', default: 0, min: 0, step: 0.01, align: 'new',
        visibleWhen: (s) => !!s.min_order_value_enabled },
      { control: 'discount_preview', render: discountPreviewHtml },
      // Layout MECE by Maximum products:
      // · max ≤ 1 → Single product layout (side/stacked) + Image position — Desktop list/grid N/A
      // · max > 1 → Multi-product layout (live Desktop List/Grid + Slider); optional card layout in List mode
      { sub: 'Layout' },
      { key: 'card_layout', label: 'Single product layout', control: 'segmented', default: 'side', align: 'new', refreshPanel: true, options: [
        { value: 'side', label: 'Side by side' },
        { value: 'stacked', label: 'Stacked' },
      ], info: 'How image and offer copy sit inside each card. Stacked places the image above the copy.',
        visibleWhen: (s) => isSingleOfferCap(s) || (s.multi_display || 'list') === 'list' },
      { key: 'image_position', label: 'Image position', control: 'segmented', default: 'image_left', options: [
        { value: 'image_left', label: 'Left' }, { value: 'image_right', label: 'Right' } ],
        visibleWhen: (s) => s.card_layout !== 'stacked' && (isSingleOfferCap(s) || (s.multi_display || 'list') === 'list') },
      { key: 'multi_display', label: 'Desktop layout', control: 'segmented', default: 'list', align: 'update',
        refreshPanel: true,
        options: [
          { value: 'list', label: 'List' }, { value: 'grid', label: 'Grid' }, { value: 'slider', label: 'Slider' },
        ],
        info: 'Live Desktop layout is List / Grid. Slider is an upgrade when Maximum products is more than 1.',
        visibleWhen: (s) => !isSingleOfferCap(s) },
      { key: 'slider_size', label: 'Slider size', control: 'range', default: 3, min: 1, max: 4, step: 1, align: 'new',
        visibleWhen: (s) => !isSingleOfferCap(s) && s.multi_display === 'slider' },
      // Kept in settings for live/legacy payloads; UI uses multi_display when max > 1.
      { key: 'layout', label: 'Desktop layout', control: 'segmented', default: 'list', options: [
        { value: 'list', label: 'List' }, { value: 'grid', label: 'Grid' } ],
        visibleWhen: () => false },
      { key: 'image_ratio', label: 'Image ratio', control: 'segmented', default: 'square', options: [
        { value: 'square', label: 'Square' }, { value: 'portrait', label: 'Portrait' } ] },
      { sub: 'Media', align: 'new' },
      { key: 'media_mode', label: 'Image display', control: 'select', default: 'single', align: 'new', options: [
        { value: 'single', label: 'One image' },
        { value: 'carousel', label: 'Image carousel' },
        { value: 'thumbnails', label: 'Thumbnails' },
        { value: 'numbers', label: 'Numbers' },
      ] },
      { key: 'use_custom_image', label: 'Custom image', control: 'toggle', default: false, align: 'new', refreshPanel: true },
      { key: 'custom_image', label: 'Upload custom image', control: 'image', default: '', align: 'new',
        visibleWhen: (s) => !!s.use_custom_image },
      { key: 'sync_variant_image', label: 'Change image with variant', control: 'toggle', default: true, align: 'new',
        visibleWhen: (s) => !s.use_custom_image },
      { key: 'media_fit', label: 'Image fit', control: 'segmented', default: 'cover', align: 'new', options: [
        { value: 'cover', label: 'Cover' }, { value: 'contain', label: 'Contain' } ] },
      { key: 'image_size', label: 'Max size', control: 'range', default: 100, min: 20, max: 100, step: 5, unit: '%', align: 'new' },
      { sub: 'Variants' },
      { key: 'show_variant', label: 'Show variant picker', control: 'toggle', default: true, refreshPanel: true },
      { key: 'variant_preselect', label: 'Preselected variant', control: 'select', default: 'default', align: 'new', options: [
        { value: 'default', label: 'Default product variant' },
        { value: 'first', label: 'First available' },
        { value: 'none', label: 'No preselected variant' },
      ], visibleWhen: (s) => s.show_variant !== false },
      { key: 'show_variant_price', label: 'Display price next to variant', control: 'toggle', default: false, align: 'new',
        visibleWhen: (s) => s.show_variant !== false },
      { key: 'combine_variants_dropdown', label: 'Combine options into one dropdown', control: 'toggle', default: false, align: 'new', refreshPanel: true,
        visibleWhen: (s) => s.show_variant !== false },
      { key: 'variant_label', label: 'Variant picker label', control: 'text', default: 'Variant', align: 'new',
        visibleWhen: (s) => s.show_variant !== false && !!s.combine_variants_dropdown },
      { sub: 'Display' },
      { key: 'show_compare_price', label: 'Show compare-at price', control: 'toggle', default: true },
      { key: 'show_savings', label: 'Show savings', control: 'toggle', default: true },
      { key: 'price_prefix', label: 'Price prefix', control: 'text', default: '', align: 'new',
        info: 'Optional label before the offer price, e.g. ONLY.' },
      { key: 'show_rating', label: 'Show rating', control: 'toggle', default: true },
      { key: 'show_quantity', label: 'Show quantity', control: 'toggle', default: true, refreshPanel: true },
      { key: 'quantity_label', label: 'Quantity label', control: 'text', default: 'Quantity',
        visibleWhen: (s) => s.show_quantity !== false },
      { key: 'default_quantity', label: 'Default quantity', control: 'number', default: 1, min: 1, max: 99, align: 'new',
        visibleWhen: (s) => s.show_quantity !== false },
      { key: 'set_min_quantity', label: 'Set min quantity', control: 'toggle', default: false, align: 'new', refreshPanel: true,
        visibleWhen: (s) => s.show_quantity !== false },
      { key: 'min_quantity', label: 'Min quantity', control: 'number', default: 1, min: 1, max: 99, align: 'new',
        visibleWhen: (s) => s.show_quantity !== false && !!s.set_min_quantity },
      { key: 'set_max_quantity', label: 'Set max quantity', control: 'toggle', default: false, align: 'new', refreshPanel: true,
        visibleWhen: (s) => s.show_quantity !== false },
      { key: 'max_quantity', label: 'Max quantity', control: 'number', default: 10, min: 1, max: 99, align: 'new',
        visibleWhen: (s) => s.show_quantity !== false && !!s.set_max_quantity },
      { key: 'show_shipping', label: 'Show shipping', control: 'toggle', default: true, refreshPanel: true },
      { key: 'shipping_mode', label: 'Shipping option', control: 'select', default: 'free', align: 'update',
        options: [
          { value: 'free', label: 'Free shipping' },
          { value: 'specific', label: 'Specific rate' },
        ],
        visibleWhen: (s) => s.show_shipping !== false },
      { key: 'shipping_amount', label: 'Shipping rate', control: 'number', default: 4.99, min: 0, step: 0.01, align: 'update',
        visibleWhen: (s) => s.show_shipping !== false && s.shipping_mode === 'specific' },
      { key: 'shipping_line_name', label: 'Shipping line name', control: 'text', default: 'Shipping', align: 'update',
        visibleWhen: (s) => s.show_shipping !== false },
      { key: 'show_subscription_option', label: 'Show subscription option', control: 'toggle', default: true, align: 'new', refreshPanel: true,
        info: 'When off, hides One-time / Subscribe even if the product has a subscription plan.' },
      { key: 'alt_title_enabled', label: 'Display alternative product title', control: 'toggle', default: false, align: 'new', refreshPanel: true },
      { key: 'alt_title', label: 'Alternative product title', control: 'text', default: '', align: 'new',
        visibleWhen: (s) => !!s.alt_title_enabled },
      { sub: 'Offer copy', align: 'new' },
      { key: 'cta_chrome', label: 'Offer chrome', control: 'segmented', default: 'full', align: 'new', refreshPanel: true, options: [
        { value: 'full', label: 'Full card' },
        { value: 'lite', label: 'CTA only' },
      ], info: 'CTA only hides image, price, variants, quantity, shipping, and purchase options — keeps pitch, Yes/No, and trust line.' },
      { key: 'show_offer_panel', label: 'Offer panel shell', control: 'toggle', default: false, align: 'new', refreshPanel: true,
        info: 'Wraps pitch, product card, and Accept in one bordered panel (Tall-style). Decline stays below unless Include decline is on.' },
      { key: 'panel_include_decline', label: 'Include decline in panel', control: 'toggle', default: false, align: 'new',
        info: 'When the offer panel is on, place Decline under Accept inside the panel.',
        visibleWhen: (s) => !!s.show_offer_panel },
      { key: 'offer_pitch', label: 'Offer pitch', control: 'textarea', default: '', align: 'new',
        info: 'Headline / body above the product card. Use {title} and {amount}; line breaks kept.' },
      { key: 'offer_limit', label: 'Urgency / limit line', control: 'text', default: '', align: 'new',
        info: 'Shown under the pitch when set, e.g. “Limited to 1 per customer”. Supports {title} and {amount}.' },
      { key: 'trust_line', label: 'Trust line', control: 'text', default: '', align: 'new',
        info: 'Optional reassurance near Yes/No, e.g. “100% Money-Back Guarantee”.' },
      { key: 'trust_line_position', label: 'Trust line position', control: 'segmented', default: 'after_decline', align: 'new', options: [
        { value: 'before_accept', label: 'Before Yes' },
        { value: 'between_accept_decline', label: 'Between Yes & No' },
        { value: 'after_decline', label: 'After No' },
      ], info: 'Before Yes sits under the price. Between places it between Accept and Decline. After No keeps it under Decline.',
        visibleWhen: (s) => !!String(s.trust_line || '').trim() },
      { sub: 'Actions' },
      { key: 'accept_text', label: 'Accept button text', control: 'text', default: 'Add to my order · {amount}',
        info: 'Use {amount} to insert the selected offer total.' },
      { key: 'accept_button_type', label: 'Accept button type', control: 'segmented', default: 'primary', align: 'new', options: [
        { value: 'primary', label: 'Primary' }, { value: 'secondary', label: 'Secondary' }, { value: 'plain', label: 'Plain' } ] },
      { key: 'require_second_click_accept', label: 'Require second click to accept', control: 'toggle', default: false, align: 'new', refreshPanel: true },
      { key: 'accept_confirm_text', label: 'Accept confirmation text', control: 'text', default: 'Click again to confirm', align: 'new',
        visibleWhen: (s) => !!s.require_second_click_accept },
      { key: 'decline_text', label: 'Decline button text', control: 'text', default: 'No thanks, continue' },
      { key: 'decline_button_type', label: 'Decline button type', control: 'segmented', default: 'plain', align: 'new', options: [
        { value: 'primary', label: 'Primary' }, { value: 'secondary', label: 'Secondary' }, { value: 'plain', label: 'Plain' } ] },
      { key: 'require_second_click_decline', label: 'Require second click to decline', control: 'toggle', default: false, align: 'new', refreshPanel: true },
      { key: 'decline_confirm_text', label: 'Decline confirmation text', control: 'text', default: 'Click again to decline', align: 'new',
        visibleWhen: (s) => !!s.require_second_click_decline },
      { key: 'show_payment_note', label: 'Show payment reassurance', control: 'toggle', default: true },
      { key: 'payment_note', label: 'Payment reassurance', control: 'text',
        default: 'Uses the payment method from your completed checkout',
        visibleWhen: (s) => s.show_payment_note !== false },
      { sub: 'Style' },
      { key: 'offer_type_scale', label: 'Offer type scale', control: 'segmented', default: 'default', align: 'new', refreshPanel: true, options: [
        { value: 'default', label: 'Default' },
        { value: 'stacked_promo', label: 'Stacked promo' },
      ], info: 'Stacked promo is a centered price-emphasis type scale (pitch / Only / limit / title / compare / price / trust / decline). Mobile keeps full width; exact mobile sizes follow the mobile baseline later.' },
      { key: 'image_style', label: 'Image style', control: 'segmented', default: 'default', align: 'new', options: [
        { value: 'default', label: 'Default' },
        { value: 'soft_shadow', label: 'Soft shadow' },
      ], info: 'Soft shadow removes the gray media frame and adds a soft drop shadow.' },
      { key: 'card_background', label: 'Card color', control: 'color', default: '#FFFFFF', allowTransparent: true },
      { key: 'button_background', label: 'Button color', control: 'color', default: '', allowTransparent: true },
      { key: 'button_size', label: 'Button size', control: 'segmented', default: 'default', align: 'new', options: [
        { value: 'default', label: 'Default' },
        { value: 'large', label: 'Large' },
      ], info: 'Large = 52px tall, 16px label. Button stays full width of its container.' },
      { key: 'button_radius', label: 'Button radius', control: 'range', default: -1, min: -1, max: 24, step: 1, unit: 'px', align: 'new',
        info: '−1 = style default (current Accept button radius). Card radius / Panel radius do not control the button.' },
      { key: 'text_color', label: 'Text color', control: 'color', default: '', allowTransparent: true },
      { key: 'price_color', label: 'Price color', control: 'color', default: '', allowTransparent: true, align: 'new',
        info: 'Offer price and Only highlight. Empty keeps the current price color. Separate from Savings color.' },
      { key: 'savings_color', label: 'Savings color', control: 'color', default: '#121927', allowTransparent: true },
      { key: 'decline_color', label: 'Decline color', control: 'color', default: '', allowTransparent: true, align: 'new',
        info: 'Empty keeps the current Decline link color.' },
      { key: 'border_radius', label: 'Card radius', control: 'range', default: 12, min: 0, max: 24, unit: 'px' },
      { key: 'panel_background', label: 'Panel background', control: 'color', default: '#ECFDF5', allowTransparent: true, align: 'new',
        visibleWhen: (s) => !!s.show_offer_panel },
      { key: 'panel_border_color', label: 'Panel border', control: 'color', default: '#A7F3D0', allowTransparent: true, align: 'new',
        visibleWhen: (s) => !!s.show_offer_panel },
      { key: 'panel_max_width', label: 'Panel max width', control: 'range', default: 420, min: 280, max: 720, step: 10, unit: 'px', align: 'new',
        visibleWhen: (s) => !!s.show_offer_panel },
      { key: 'panel_radius', label: 'Panel radius', control: 'range', default: 12, min: 0, max: 24, unit: 'px', align: 'new',
        visibleWhen: (s) => !!s.show_offer_panel },
      { key: 'panel_padding_x', label: 'Panel side padding', control: 'range', default: -1, min: -1, max: 48, step: 1, unit: 'px', align: 'new',
        info: '−1 = style default. 0 = no side padding.',
        visibleWhen: (s) => !!s.show_offer_panel },
      { sub: 'Advanced' },
      { key: 'custom_css', label: 'Custom CSS', control: 'custom_css', default: '' },
    ],
    defaults() {
      return {
        specific_products: ['p3::p3-blk-m', 'p5::default', 'p6::default', 'p7::default'],
        product_mappings: [
          { id: 'map-p1', purchasedVariantIds: ['p1::default'], recommendedProductIds: ['p3::p3-blk-m', 'p6::default'] },
          { id: 'map-p5', purchasedVariantIds: ['p5::default'], recommendedProductIds: ['p7::default', 'p8::default'] },
        ],
        default_products: [],
      };
    },
    validate(settings) {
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
      const o = ctx.offer || {};
      const cur = o.currency || 'USD';
      const acceptTemplate = String(s.accept_text || 'Add to my order · {amount}');
      const ratio = { portrait: '3/4', landscape: '4/3', square: '1/1' }[s.image_ratio] || '1/1';
      const shield = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/></svg>';
      const paymentNote = s.show_payment_note === false ? '' : '<p class="cko-payment-note">' +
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
      const imageSize = Math.max(20, Math.min(100, +s.image_size || 100));
      const acceptType = s.accept_button_type || 'primary';
      const declineType = s.decline_button_type || 'plain';
      // Empty decline_color must not become CSS transparent (bgOrTransparent('') === 'transparent'
      // wrote style="color:transparent" and --cko-decline-color:transparent → invisible decline).
      const declineRaw = String(s.decline_color || '').trim();
      const declineColor = (declineRaw && declineRaw !== 'transparent') ? declineRaw : '';
      const decline = '<button class="cko-decline cko-btn-' + esc(declineType) + '" type="button" data-offer-decline' +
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
        const accept = alreadyAdded ? 'Added to order' : acceptTemplate.replace(/\{amount\}/g, amount);
        const compareValue = quote.discountAmount > 0 ? quote.basePrice
          : (+shown.compareAt > quote.basePrice ? +shown.compareAt : 0);
        // Live Display: Show compare-at price only (no Prices to display modes).
        const showCompare = s.show_compare_price !== false && compareValue > quote.finalUnit;
        const compare = showCompare
          ? '<s class="cko-compare" data-offer-base>' + moneyLabel(compareValue) + '</s>' : '';
        const savings = s.show_savings !== false && quote.discountAmount > 0
          ? '<span class="cko-save" data-offer-savings style="color:' + (s.savings_color || '#121927') + '">' + esc(quote.savingsText) + '</span>' : '';
        const rating = s.show_rating === false || product.rating == null ? '' :
          '<div class="cko-rating"><span class="stars">\u2605\u2605\u2605\u2605\u2605</span><span>(' +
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
            variant = '<label class="cko-choice cko-variant-choice"><span>' +
              esc(s.variant_label || product.variantLabel || 'Variant') + '</span>' +
              '<select data-offer-variant' + (alreadyAdded ? ' disabled' : '') + '>' + emptyOpt + variantOptions + '</select></label>';
          } else {
            const colorAxis = axes[0]; const sizeAxis = axes[1];
            const colorBtns = (colorAxis.values || []).map((opt) => {
              const value = opt.value || opt;
              const color = opt.color || '';
              const on = !needsVariant && value === selectedColor;
              return '<button type="button" class="cko-swatch' + (on ? ' on' : '') + '" data-offer-color="' + esc(value) + '"' +
                ' aria-label="Color: ' + esc(value) + '" title="' + esc(value) + '" aria-pressed="' + (on ? 'true' : 'false') + '"' +
                (alreadyAdded ? ' disabled' : '') +
                (color ? ' style="--cko-swatch:' + esc(color) + '"' : '') +
                '><span>' + esc(String(value).charAt(0)) + '</span></button>';
            }).join('');
            const sizeBtns = (sizeAxis.values || []).map((opt) => {
              const value = opt.value || opt;
              const match = findVariant(variants, selectedColor || ((colorAxis.values || [])[0] || {}).value || (colorAxis.values || [])[0], value);
              const disabled = alreadyAdded || !match || !availableVariant(match);
              const on = !needsVariant && value === selectedSize;
              const priceBit = (s.show_variant_price && match) ? (' · ' + formatMoney(+match.price || 0, cur)) : '';
              return '<button type="button" class="cko-size' + (on ? ' on' : '') + (disabled && !on ? ' off' : '') + '" data-offer-size="' + esc(value) + '"' +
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
              '<div class="cko-axes">' +
                '<div class="cko-axis"><div class="cko-axis-label">Color: <strong data-offer-color-label>' + esc(selectedColor) + '</strong></div>' +
                  '<div class="cko-swatches">' + colorBtns + '</div></div>' +
                '<div class="cko-axis"><div class="cko-axis-label">Size: <strong data-offer-size-label>' + esc(selectedSize) + '</strong></div>' +
                  '<div class="cko-sizes">' + sizeBtns + '</div></div>' +
                '<select class="cko-variant-hidden" data-offer-variant hidden>' + hidden + '</select>' +
              '</div>';
          }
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
        const choices = (!liteChrome && (variant || qty)) ? '<div class="cko-choices">' + variant + qty + '</div>' : (liteChrome ? '<input type="hidden" data-offer-qty value="' + initialQty + '">' : '');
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
        let shipping = '';
        if (!liteChrome && s.show_shipping !== false) {
          const line = s.shipping_line_name || 'Shipping';
          if ((s.shipping_mode || 'free') === 'specific') {
            const shipAmt = roundCurrency(Math.max(0, +s.shipping_amount || 0), cur);
            shipping = '<div class="cko-shipping"><span>' + esc(line) + ':</span><strong data-offer-shipping>' +
              moneyLabel(shipAmt) + '</strong></div>';
          } else {
            shipping = '<div class="cko-shipping"><span>' + esc(line) + ':</span><strong>' +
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
              '<div class="cko-media-slide' + (gi === 0 ? ' on' : '') + '" data-fit="' + esc(mediaFit) + '">' +
                '<img class="cko-media-img" src="' + esc(src) + '" alt="' + esc(product.title || '') +
                  '" loading="lazy" decoding="async" data-offer-media-img>' +
              '</div>').join('')
          : '<div class="cko-media-slide on is-skeleton" aria-hidden="true"></div>';
        let mediaNav = '';
        if (hasRealMedia && gallery.length > 1 && mode === 'carousel') {
          mediaNav = '<div class="cko-media-dots">' + gallery.map((_, gi) =>
            '<button type="button" class="cko-media-dot' + (gi === 0 ? ' on' : '') + '" data-offer-media="' + gi + '" aria-label="Image ' + (gi + 1) + '"></button>'
          ).join('') + '</div>';
        } else if (hasRealMedia && gallery.length > 1 && mode === 'thumbnails') {
          mediaNav = '<div class="cko-media-thumbs">' + gallery.map((src, gi) =>
            '<button type="button" class="cko-media-thumb' + (gi === 0 ? ' on' : '') + '" data-offer-media="' + gi +
              '" style="background-image:url(' + esc(src) + ')" aria-label="Image ' + (gi + 1) + '"></button>'
          ).join('') + '</div>';
        } else if (hasRealMedia && gallery.length > 1 && mode === 'numbers') {
          mediaNav = '<div class="cko-media-nums">' + gallery.map((_, gi) =>
            '<button type="button" class="cko-media-num' + (gi === 0 ? ' on' : '') + '" data-offer-media="' + gi + '">' + (gi + 1) + '</button>'
          ).join('') + '</div>';
        }
        const media = liteChrome ? '' : ('<div class="cko-media-wrap" style="width:' + imageSize + '%;max-width:100%;--cko-img-pct:' + imageSize + '%">' +
          '<div class="cko-media' + (hasRealMedia ? '' : ' is-skeleton') + '" role="img" aria-label="' +
          esc(product.title || 'Offer product') + '" style="aspect-ratio:' + ratio + '">' + mediaSlides + '</div>' +
          mediaNav + '</div>');
        const titleText = (s.alt_title_enabled && s.alt_title) ? s.alt_title : (product.title || 'Preview offer product');
        const btnRadiusRaw = s.button_radius;
        const btnRadius = (btnRadiusRaw == null || btnRadiusRaw === '' || Number(btnRadiusRaw) < 0)
          ? null : Math.max(0, Math.min(24, Number(btnRadiusRaw)));
        const acceptBtn = '<button class="cko-accept cko-btn-' + esc(acceptType) + '" type="button" data-offer-accept data-accept-template="' + esc(acceptTemplate) +
          '" data-offer-id="' + esc(product.id || String(index + 1)) +
          '"' + (alreadyAdded ? ' disabled data-offer-added="1"' : (needsVariant ? ' disabled data-offer-need-variant="1"' : '')) +
          (s.require_second_click_accept ? ' data-second-click="1" data-confirm-text="' + esc(s.accept_confirm_text || 'Click again to confirm') + '"' : '') +
          ' aria-live="polite"' +
          ' style="background:' + (s.button_background || 'var(--ck-btn-bg)') +
          ';color:' + (s.button_text_color || 'var(--ck-btn-text)') +
          (btnRadius != null ? ';border-radius:' + btnRadius + 'px' : '') +
          '">' + esc(accept) + '</button>';
        const acceptWrap = '<div class="cko-accept-wrap">' + acceptBtn + '</div>';
        const pricePrefix = String(s.price_prefix || '').trim();
        const priceHtml = liteChrome ? '' : ('<div class="cko-price">' +
          compare +
          '<strong data-offer-price>' + (pricePrefix ? '<span class="cko-price-prefix">' + esc(pricePrefix) + ' </span>' : '') +
          moneyLabel(quote.finalUnit) + '</strong>' + savings + '</div>');
        const titleBlock = liteChrome ? '' : ('<div class="cko-titleline"><h2>' + esc(titleText) + '</h2></div>');
        const trustInCard = String(s.trust_line || '').trim() && (s.trust_line_position || 'after_decline') === 'before_accept'
          ? '<p class="cko-trust cko-trust-in-card">' + esc(String(s.trust_line).trim()) + '</p>'
          : '';
        const info = '<div class="cko-info">' +
          titleBlock +
          (liteChrome ? '' : rating) + priceHtml + choices + purchase + shipping + trustInCard + acceptWrap +
          (s.success_banner ? '<div class="cko-banner cko-banner-ok">' + esc(s.success_banner) + '</div>' : '') +
          (s.error_banner ? '<div class="cko-banner cko-banner-err">' + esc(s.error_banner) + '</div>' : '') +
        '</div>';
        const cardStacked = s.card_layout === 'stacked' || liteChrome;
        const reversed = !cardStacked && imagePosition(s) === 'image_right' ? ' reverse' : '';
        return '<article class="cko-card' + (cardStacked ? ' card-stacked' : '') + (liteChrome ? ' cta-lite' : '') + reversed + '" data-offer-card style="background:' +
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
              return '<span class="cko-pitch-only">Only <span class="cko-pitch-amount">' + am + '</span></span>';
            }
            return '<span class="cko-pitch-amount">' + am + '</span>';
          });
        }
        return html;
      })();
      const pitchBlock = (pitchText || limitText)
        ? '<div class="cko-pitch">' +
            (pitchText ? '<div class="cko-pitch-body">' + pitchBodyHtml + '</div>' : '') +
            (limitText ? '<p class="cko-pitch-limit">' + esc(limitText) + '</p>' : '') +
          '</div>'
        : '';
      const trustBlock = (trustText && trustPos !== 'before_accept')
        ? '<p class="cko-trust">' + esc(trustText) + '</p>' : '';
      const trustBetween = trustPos === 'between_accept_decline';
      const usePanel = !!s.show_offer_panel;
      const declineInPanel = usePanel && !!s.panel_include_decline;
      const pageActionsInner = declineInPanel
        ? (paymentNote + (trustBetween ? '' : trustBlock))
        : (trustBetween ? trustBlock + decline + paymentNote : decline + paymentNote + trustBlock);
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
        ? '<div class="cko-panel-decline">' + (trustBetween ? trustBlock : '') + decline + '</div>'
        : '';
      const mainBody = pitchBlock + track + panelDecline;
      const shelled = usePanel
        ? '<div class="cko-panel" style="' + panelStyle + '">' + mainBody + '</div>'
        : mainBody;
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
        (priceColor ? ' has-price-color' : '');
      const rootStyle = 'color:' + (s.text_color || '') +
        (usePanel ? ';--cko-panel-max:' + panelMax + 'px' : '') +
        (priceColor ? ';--cko-price-color:' + priceColor : '') +
        (declineColor ? ';--cko-decline-color:' + declineColor : '');
      return '<div class="' + rootClass + '" data-offer-count="' + products.length + '" style="' + rootStyle + '">' +
        shelled + pageActions +
        (s.custom_css ? '<style>' + s.custom_css + '</style>' : '') +
      '</div>';
    },
    hydrate(el, settings, blocks, ctx) {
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
          const media = img.closest('.cko-media');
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
            price.innerHTML = '<span class="cko-price-prefix">' + esc(prefix) + ' </span>' + money;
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
            const slide = card.querySelector('.cko-media-slide.on') || card.querySelector('.cko-media-slide');
            const media = card.querySelector('.cko-media');
            const photo = slide && slide.querySelector('[data-offer-media-img]');
            if (photo) {
              photo.removeAttribute('data-offer-broken');
              photo.src = img;
              if (slide) slide.classList.remove('is-skeleton');
              if (media) media.classList.remove('is-skeleton');
            } else if (slide) {
              slide.classList.remove('is-skeleton');
              slide.innerHTML = '<img class="cko-media-img" src="' + img + '" alt="" loading="lazy" decoding="async" data-offer-media-img>';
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
            accept.textContent = String(accept.dataset.acceptTemplate || 'Add to my order · {amount}').replace(/\{amount\}/g, amount);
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
  .cko-offers{display:flex;flex-direction:column;gap:0;width:100%;max-width:980px;margin:0 auto;box-sizing:border-box}
  .cko-pitch{padding:8px 16px 4px;text-align:center;box-sizing:border-box}
  .cko-pitch-body{font-size:18px;font-weight:700;line-height:1.35;margin:0 0 8px}
  .cko-pitch-only{display:block;margin-top:6px;font-size:28px;font-weight:800;line-height:1.15;color:#047857}
  .cko-pitch-amount{color:#047857;font-weight:800}
  .cko-pitch-only .cko-pitch-amount{color:inherit;font-weight:inherit}
  .cko-pitch-limit{margin:0;font-size:13px;font-weight:600;color:#B45309}
  .cko-trust{margin:0;font-size:12px;font-weight:600;color:#059669;letter-spacing:.02em}
  .cko-trust-in-card{text-align:center;color:#6B7280;font-size:11px;font-weight:600;letter-spacing:.04em;text-transform:uppercase}
  .cko-panel{width:100%;margin:0 auto;padding:16px 16px 20px;box-sizing:border-box}
  .cko-offers.has-panel{display:flex;flex-direction:column;align-items:center}
  .cko-offers.has-panel .cko-panel .cko-card,
  .cko-offers.has-panel .cko-panel .cko-card.card-stacked{max-width:100%;background:transparent!important;box-shadow:none;padding:8px 0 0}
  .cko-offers.has-panel .cko-pitch{padding-top:4px}
  .cko-offers.has-panel .cko-info{align-items:center;text-align:center;gap:14px}
  .cko-offers.has-panel .cko-titleline{justify-content:center}
  .cko-offers.has-panel .cko-price{flex-direction:column;align-items:center;gap:4px}
  .cko-offers.has-panel .cko-price strong{font-size:22px;color:#047857}
  .cko-offers.has-panel .cko-price-prefix{font-weight:800}
  .cko-offers.has-panel .cko-accept-wrap{width:100%}
  .cko-offers.has-panel .cko-accept{width:100%}
  .cko-offers.has-panel .cko-media-wrap{margin:0 auto}
  .cko-offers.has-panel .cko-flow-actions{padding-top:16px;max-width:var(--cko-panel-max,420px)}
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
  .cko-offers.btn-size-large .cko-accept{height:52px;min-height:52px;font-size:16px}
  /* Mobile stacked_promo: keep image_size %, cap ≤150px centered; soft shadow not clipped. */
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
  .cko-card{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:32px;align-items:start;padding:16px;overflow:hidden;box-sizing:border-box}
  .cko-card.reverse{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}
  .cko-card.reverse .cko-media{order:2}.cko-card.reverse .cko-info{order:1}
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
  .cko-media{position:relative;width:100%;background:#eef0f3;overflow:hidden}
  .cko-media-slide{position:absolute;inset:0;opacity:0;transition:opacity .2s;background:#eef0f3}
  .cko-media-slide.on{opacity:1}
  .cko-media-img{display:block;width:100%;height:100%;object-fit:cover;object-position:center}
  .cko-media-slide[data-fit="contain"] .cko-media-img{object-fit:contain}
  .cko-media.is-skeleton,.cko-media-slide.is-skeleton{background:linear-gradient(90deg,#eef0f3 0%,#e4e7ec 45%,#eef0f3 100%);background-size:200% 100%;animation:cko-skel 1.2s ease-in-out infinite}
  .cko-media.is-skeleton .cko-media-img,.cko-media-slide.is-skeleton .cko-media-img,[data-offer-broken]{opacity:0}
  @keyframes cko-skel{0%{background-position:100% 0}100%{background-position:-100% 0}}
  .cko-media-wrap{display:flex;flex-direction:column;gap:10px}
  .cko-media-dots{display:flex;justify-content:center;gap:6px}
  .cko-media-dot{width:7px;height:7px;border:0;border-radius:999px;background:#d1d5db;cursor:pointer;padding:0}
  .cko-media-dot.on{background:#121927}
  .cko-media-thumbs{display:flex;gap:8px;flex-wrap:wrap}
  .cko-media-thumb{width:48px;height:48px;border:1px solid #e5e7eb;border-radius:6px;background:#f4f4f4 center/cover no-repeat;cursor:pointer;padding:0}
  .cko-media-thumb.on{border-color:#121927;box-shadow:inset 0 0 0 1px #121927}
  .cko-media-nums{display:flex;gap:6px}
  .cko-media-num{min-width:28px;height:28px;border:1px solid #e5e7eb;border-radius:6px;background:#fff;cursor:pointer;font:inherit;font-size:12px;font-weight:650}
  .cko-media-num.on{border-color:#121927;background:#121927;color:#fff}
  .cko-btn-secondary.cko-accept{background:#fff !important;color:#121927 !important;border:1px solid #d1d5db}
  .cko-btn-plain.cko-accept,.cko-btn-plain.cko-decline{background:transparent !important;border:0;text-decoration:underline;height:auto;box-shadow:none}
  .cko-btn-plain.cko-accept{color:#121927 !important}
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
  .cko-titleline{display:flex;align-items:center;gap:9px;flex-wrap:wrap}
  .cko-titleline h2{margin:0;font-family:var(--ck-heading-font);font-size:calc(var(--ck-heading-fs) + 3px);font-weight:var(--ck-fw-h);line-height:1.25}
  .cko-price{display:flex;align-items:baseline;gap:6px;flex-wrap:wrap;margin:0}
  .cko-compare{color:var(--ck-muted);font-size:var(--ck-small-fs)}
  .cko-price strong{font-size:17px}.cko-price-prefix{font-weight:800}
  .cko-save{font-weight:700}
  .cko-rating{display:flex;align-items:center;gap:7px;margin:0;color:var(--ck-muted);font-size:var(--ck-small-fs)}
  .cko-rating .stars{color:#f5b301;letter-spacing:1px}
  .cko-desc{margin:0;color:var(--ck-text);font-size:var(--ck-base-fs);line-height:1.45}
  .cko-choices{display:flex;flex-direction:column;gap:14px;margin:0}
  .cko-axes{display:flex;flex-direction:column;gap:14px}
  .cko-axis{display:flex;flex-direction:column;gap:8px}
  .cko-axis-label{font-size:13px;color:var(--ck-text);line-height:1.3}
  .cko-axis-label strong{font-weight:650}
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
  .cko-choice{display:flex;min-width:0;flex-direction:column;border:1px solid var(--ck-input-border);border-radius:var(--ck-input-radius);padding:6px 10px;box-sizing:border-box}
  .cko-variant-choice{width:100%}
  .cko-qty-choice{width:175px;margin-top:12px}
  .cko-choice span{font-size:10px;color:var(--ck-muted)}
  .cko-choice select{width:100%;border:0;outline:0;background:transparent;font:inherit;color:var(--ck-text);padding:1px 0}
  .cko-shipping{display:flex;align-items:center;justify-content:flex-start;gap:4px;padding:0;margin:0;border:0;font-size:16px;line-height:1.5;color:#000}
  .cko-shipping strong{font-weight:700}
  .cko-disc-preview{margin:12px 0 4px;padding:12px;border:1px solid #d8dde6;border-radius:9px;background:#f8f9fb;color:#2c3440;font-size:11.5px;line-height:1.45}
  .cko-disc-preview-head{display:flex;align-items:center;justify-content:space-between;gap:8px}.cko-disc-preview-head strong{font-size:12.5px}.cko-disc-preview-head span{color:#6a7482;font-size:10.5px}
  .cko-disc-preview p{margin:7px 0 0}.cko-disc-note{color:#6a7482}.cko-disc-error{margin-top:8px;color:#a63b32}
  .cko-accept-wrap{display:flex;flex-direction:column;width:100%;margin:0}
  .cko-accept{width:100%;height:50px;margin:0;padding:8px 12px;border:0;border-radius:12px;font:inherit;font-size:14px;font-weight:700;cursor:pointer;display:flex;align-items:center;justify-content:center;box-sizing:border-box}
  .cko-banner{margin-top:8px;padding:8px 10px;border-radius:8px;font-size:var(--ck-small-fs);line-height:1.4}
  .cko-banner-ok{background:#e8f7ee;color:#18713d}
  .cko-banner-err{background:#fdecec;color:#b42318}
  .cko-accept:disabled{opacity:.72;cursor:default}
  .cko-decline{align-self:center;margin:0;border:0;background:none;color:#121927;font:inherit;font-size:14px;font-weight:400;text-decoration:underline;cursor:pointer;padding:0}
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
  .ckpage.mob .cko-card.reverse .cko-media,.ckpage.mob .cko-card.reverse .cko-info{order:initial}
  .ckpage.mob .cko-media-wrap,.ckpage.mob .cko-media,.ckpage.mob .cko-info{width:100%!important;max-width:100%!important}
  /* stacked_promo must win over the generic mob 100% media rule (else wrap collapses to 0×0). */
  .ckpage.mob .cko-offers.scale-stacked-promo .cko-media-wrap{
    width:var(--cko-img-pct,100%)!important;max-width:150px!important;margin-left:auto!important;margin-right:auto!important
  }
  .ckpage.mob .cko-offers.scale-stacked-promo .cko-media{
    width:100%!important;max-width:150px!important;margin:0 auto;overflow:visible
  }
  .ckpage.mob .cko-offers.scale-stacked-promo.img-soft-shadow .cko-media{overflow:visible}
  .ckpage.mob .cko-offers.scale-stacked-promo.img-soft-shadow .cko-media-slide{overflow:hidden;border-radius:8px}
  .ckpage.mob .cko-offers.multi .cko-info{width:100%;padding:16px}
  .ckpage.mob .cko-offers.single .cko-info{width:100%;padding:0}
  .ckpage.mob .cko-qty-choice{width:130px}
  .ckpage.mob .cko-purchase-opts{grid-template-columns:1fr}
  `);
})();
