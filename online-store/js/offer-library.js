/* Shared single-product Upsell/Downsell template library (phase-1).
   Used by Theme Editor materialize and BestCheckout Pages › Templates. */
(function (global) {
  'use strict';

  function clone(v) {
    return JSON.parse(JSON.stringify(v));
  }

  // Local preview fixtures only. Saved media settings are never backfilled.
  const MOCK_PRODUCT_IMAGES = ['front', 'side', 'top', 'detail', 'set']
    .map(view => 'online-store/assets/mock/product-gallery.svg#' + view);

  function policy() {
    return {
      refund_policy_page: 'pg-refund',
      privacy_policy_page: 'pg-privacy',
      terms_of_service_page: 'pg-terms',
      contact_page: 'pg-contact',
    };
  }

  function countdown(prefix, downsell) {
    return {
      id: prefix + '-countdown',
      kind: 'checkout-countdown',
      zone: 'progress',
      settings: {
        start_timer: 'every_load',
        duration_days: 0, duration_hours: 0, duration_minutes: 10, duration_seconds: 0,
        timer_text: downsell ? 'Last chance — this offer ends in:' : 'We will reserve your order for',
        label_days: 'Days', label_hours: 'Hours', label_minutes: 'Minutes', label_seconds: 'Seconds',
        icon: 'warning', custom_icon: '',
        background_color: '#FEF2F2', text_color: '#7F1D1D', border_color: '#FFE7E7',
        text_position: 'left', text_alignment: 'center',
        timer_layout: 'horizontal',
        show_expired_message: true, expired_bg_color: '#D72C0D', expired_custom_fg: '#FFFFFF',
        expired_border_color: '#D72C0D', expired_message: 'Offer expired',
        preview_expired: false,
      },
    };
  }

  function header(prefix, opts) {
    opts = opts || {};
    // Lasso preview without Order confirmation → seed as added-but-hidden (tree eye-off),
    // not removed. Visible Lasso layouts keep the section shown.
    return {
      id: prefix + '-header',
      kind: 'checkout-offer-header',
      hidden: !!opts.hidden,
      settings: {
        // Live Order confirmation defaults; M1 adds show_confirmation_block; show_divider is template-seeded.
        logo_image: opts.logo_image || '',
        logo_text: opts.logo_text || '',
        logo_alignment: opts.logo_alignment || 'left',
        logo_height: opts.logo_height == null ? 0 : opts.logo_height,
        show_confirmation_block: opts.show_confirmation_block !== false,
        show_divider: opts.show_divider !== false,
        confirmation_label: opts.confirmation_label || 'Confirmation #',
        paid_message: opts.paid_message || 'You\u2019ve paid for your order.',
        show_order_link: opts.show_order_link !== false,
        order_link_text: opts.order_link_text || 'View order confirmation',
        background_color: opts.background_color || '#FFFFFF',
        text_color: opts.text_color || '#31353C',
        accent_color: opts.accent_color || '#2563EB',
        custom_css: opts.custom_css || '',
      },
    };
  }

  function progress(prefix, opts) {
    opts = opts || {};
    return {
      id: prefix + '-progress',
      kind: 'checkout-offer-progress',
      hidden: !!opts.hidden,
      settings: {
        style: opts.style || 'circles',
        step_count: String(opts.step_count || 3),
        current_step: String(opts.current_step || 2),
        markers: opts.markers || 'icons',
        order_label: opts.order_label || 'Order Approved',
        offer_label: opts.offer_label || 'Customize Order',
        complete_label: opts.complete_label || 'Final Confirmation',
        active_color: opts.active_color || '#121927',
        inactive_color: opts.inactive_color || '#B7BBBF',
        completed_color: opts.completed_color || '',
        completed_text_color: opts.completed_text_color || '',
        text_color: opts.text_color || '#121927',
        background_color: opts.background_color || '#FFFFFF',
        max_width: opts.max_width == null ? 0 : opts.max_width,
        bar_height: opts.bar_height == null ? 0 : opts.bar_height,
        track_inset: opts.track_inset || 'default',
        custom_css: opts.custom_css || '',
      },
    };
  }

  function intro(prefix, downsell, text) {
    return {
      id: prefix + '-intro',
      kind: 'checkout-static-content',
      zone: 'progress',
      settings: {
        content_style: 'plainText', icon: 'none', text_alignment: 'center',
        background_color: 'transparent', border_color: 'transparent',
        heading: text.heading || (downsell ? 'Before you go\u2026' : 'Your Product'),
        content: text.content || (downsell
          ? '<p>We don\u2019t want you to miss out — here\u2019s a smaller offer at our best one-time price.</p>'
          : '<p>No problem...</p>'),
      },
    };
  }

  /** Static content helper for offer seeds (notice / plain / chip — config only, no custom_css). */
  function staticSec(prefix, suffix, settings) {
    settings = settings || {};
    var style = settings.content_style || 'plain';
    var out = {
      id: prefix + '-' + suffix,
      kind: 'checkout-static-content',
      zone: settings.zone || 'progress',
      settings: {
        content_style: style,
        icon: settings.icon != null ? settings.icon : 'none',
        text_alignment: settings.text_alignment || 'center',
        background_color: settings.background_color != null ? settings.background_color : 'transparent',
        border_color: settings.border_color != null ? settings.border_color : 'transparent',
        border_radius: settings.border_radius != null ? settings.border_radius : (style === 'chip' ? 40 : 8),
        text_color: settings.text_color || '#1F1F1F',
        heading: settings.heading || '',
        content: settings.content || '',
        link_text: settings.link_text || '',
        link_url: settings.link_url || '',
        font_size: settings.font_size != null ? settings.font_size : 0,
        font_weight: settings.font_weight != null ? String(settings.font_weight) : '',
        heading_font_size: settings.heading_font_size ?? 0,
        heading_font_weight: settings.heading_font_weight != null ? String(settings.heading_font_weight) : '',
        heading_gap: settings.heading_gap != null ? settings.heading_gap : -1,
        section_max_width: settings.section_max_width != null ? settings.section_max_width : 0,
        padding_top: settings.padding_top != null ? settings.padding_top : -1,
        padding_right: settings.padding_right != null ? settings.padding_right : -1,
        padding_bottom: settings.padding_bottom != null ? settings.padding_bottom : -1,
        padding_left: settings.padding_left != null ? settings.padding_left : -1,
        custom_css: '',
      },
    };
    return out;
  }

  var SEED_IMG = {
    hero: 'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=1100&q=80',
    side: 'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=900&q=80',
    product: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=800&q=80',
  };

  /** Media with text helper — Upsell/Downsell mid-copy (aligned BestShopio MWT fields). */
  function mediaText(prefix, suffix, block, section) {
    block = block || {};
    section = section || {};
    return {
      id: prefix + '-' + suffix,
      kind: 'media-with-text',
      zone: section.zone || 'progress',
      settings: {
        show_block_numbers: false,
        spacing: section.spacing || 'small',
        content_gap: section.content_gap != null ? section.content_gap : 40,
        section_heading: section.section_heading || '',
        section_subheading: section.section_subheading || '',
        heading_alignment: section.heading_alignment || 'center',
        heading_size: section.heading_size || 'medium',
        full_width: !!section.full_width,
        background: section.background || 'transparent',
        text: section.text || '',
        custom_css: section.custom_css || '',
      },
      blocks: [{
        id: prefix + '-' + suffix + '-img',
        kind: 'image',
        hidden: false,
        settings: {
          image: block.image ?? SEED_IMG.side,
          ...(block.show_offer_buttons ? {show_offer_buttons:true,offer_accept_label:'Yes, Add To Order',offer_guarantee:'90 Day Money Back Guarantee',offer_decline_label:block.offer_decline_label||''} : {}),
          video: block.video || '',
          image_ratio: block.image_ratio || 'medium',
          image_width: block.image_width != null ? block.image_width : 40,
          image_position: block.image_position || 'left',
          content_position: block.content_position || 'top-left',
          subheading: block.subheading || '',
          heading: block.heading || '',
          heading_size: block.heading_size != null ? block.heading_size : 0,
          content: block.content || '',
          button_text: block.button_text || '',
          button_url: block.button_url || '',
          button_style: block.button_style || 'primary',
          button_size: block.button_size || 'medium',
          background: block.background || 'transparent',
          text: block.text || '',
          button_background: block.button_background || '',
          button_text_color: block.button_text_color || '',
          media_border_radius: block.media_border_radius != null ? block.media_border_radius : 0,
          open_new_tab: !!block.open_new_tab,
        },
      }],
    };
  }

  function productBlock(prefix, kind, hidden, settings) {
    return {
      id: prefix + '-blk-' + kind + (kind === 'collapsible' ? '-' + Math.random().toString(36).slice(2, 6) : ''),
      kind: kind,
      hidden: !!hidden,
      settings: settings || {},
    };
  }

  /**
   * Per-template Product blocks (PDP-style). Hidden + settings follow the template
   * seed — not a single global default. opts.blocks wins when a builder passes a
   * full list; otherwise flags + extra sink into block settings.
   */
  function buildProductBlocks(prefix, downsell, opts) {
    opts = opts || {};
    if (Array.isArray(opts.blocks) && opts.blocks.length) return opts.blocks;
    var x = opts.extra || {};
    var acceptText = opts.accept_text || (downsell ? 'Yes! Add This Offer · {total_amount}' : 'Yes! Upgrade My Order!');
    var declineText = opts.decline_text || (downsell ? 'No thanks, complete my order' : 'No thanks, I\'ll pass');
    var showQty = opts.show_quantity !== false;
    var showVariant = opts.show_variant !== false;
    var showRating = !!(opts.show_rating || x.show_rating);
    var showInventory = !!(opts.show_inventory || x.show_inventory);
    var imageRatio = opts.image_ratio || 'square';
    var imageSize = opts.image_size == null ? 100 : opts.image_size;
    var desktopMediaSize = x.desktop_media_size || opts.desktop_media_size || (function () {
      // Map legacy image_size % → S/M/L column width when seed has no explicit size.
      var n = +imageSize;
      if (n > 0 && n <= 40) return 'small';
      if (n > 0 && n <= 52) return 'medium';
      if (n > 52 && n < 100) return 'large';
      return 'medium';
    })();
    var btnBg = opts.button_background || x.button_background || '';
    var showPayNote = opts.show_payment_note != null ? !!opts.show_payment_note
      : (x.show_payment_note != null ? !!x.show_payment_note : true);
    var showCompare = x.show_compare_price != null ? !!x.show_compare_price : true;
    var showSaving = x.show_savings != null ? !!x.show_savings
      : (x.show_saving != null ? !!x.show_saving : true);
    var out = [
      productBlock(prefix, 'media', !!opts.hide_media, {
        media_mode: x.media_mode || 'single',
        desktop_media_size: desktopMediaSize,
        desktop_media_layout: x.desktop_media_layout || 'thumbs-bottom',
        image_ratio: imageRatio,
        image_size: imageSize,
        media_fit: x.media_fit || 'cover',
        image_style: x.image_style || 'default',
        enable_zoom: x.enable_zoom !== false,
        use_custom_image: !!x.use_custom_image,
        custom_image: x.custom_image || MOCK_PRODUCT_IMAGES[0],
        custom_image_2: x.custom_image_2 || MOCK_PRODUCT_IMAGES[1],
        custom_image_3: x.custom_image_3 || MOCK_PRODUCT_IMAGES[2],
        custom_image_4: x.custom_image_4 || MOCK_PRODUCT_IMAGES[3],
        custom_image_5: x.custom_image_5 || MOCK_PRODUCT_IMAGES[4],
        sync_variant_image: x.use_custom_image ? false : (x.sync_variant_image !== false),
        image_position: (function () {
          var raw = opts.image_position || x.image_position || 'image_left';
          if (raw === 'right' || raw === 'image_right' || raw === 'imageRight') return 'image_right';
          return 'image_left';
        })(),
        mobile_thumbnails: x.mobile_thumbnails !== false,
      }),
      productBlock(prefix, 'title', !!opts.hide_title, {
        alt_title_enabled: !!x.alt_title_enabled,
        alt_title: x.alt_title || '',
      }),
      productBlock(prefix, 'price', !!opts.hide_price, {
        discount_type: x.discount_type || 'percentage',
        discount_value: x.discount_value != null ? x.discount_value : 15,
        discount_name: x.discount_name || '',
        regular_price_layout: opts.regular_price_layout || 'inline',
        stacked_price_layout: opts.stacked_price_layout || 'inline',
        compare_label: opts.compare_label || '',
        unit_text: opts.unit_text || '',
        size: x.price_size != null ? x.price_size : 24,
        show_taxes: !!x.show_taxes,
        show_compare_price: showCompare,
        show_saving: showSaving,
        saving_type: x.saving_type || 'percentage',
        saving_style: x.saving_style || 'text',
        saving_position: opts.saving_position || x.saving_position || 'right',
        price_prefix: x.price_prefix || '',
        price_color: x.price_color || '',
        savings_color: x.savings_color || '#121927',
      }),
      productBlock(prefix, 'rating', !showRating, {}),
      ...(showInventory ? [productBlock(prefix, 'inventory', false, {})] : []),
      productBlock(prefix, 'variant', !showVariant, {
        variant_preselect: x.variant_preselect || 'default',
        show_variant_price: !!x.show_variant_price,
        combine_variants_dropdown: !!x.combine_variants_dropdown,
        variant_label: x.variant_label || 'Variant',
      }),
      productBlock(prefix, 'price_breakdown', false, {
        shipping_mode: x.shipping_mode || 'free',
        shipping_amount: x.shipping_amount != null ? x.shipping_amount : 4.99,
        shipping_line_name: x.shipping_line_name || 'Shipping',
        show_breakdown: true,
        show_extra: false,
        show_free_shipping: true,
      }),
      productBlock(prefix, 'accept', !!opts.hide_accept, {
        accept_text: acceptText,
        accept_button_type: x.accept_button_type || opts.accept_button_type || 'primary',
        show_quantity: showQty,
        show_subscription_option: opts.show_subscription_option !== false && x.show_subscription_option !== false,
        show_payment_note: showPayNote,
        payment_note: x.payment_note || 'Uses the payment method from your completed checkout',
        button_background: btnBg,
        button_size: x.button_size || 'default',
        button_radius: x.button_radius != null ? x.button_radius : -1,
      }),
      productBlock(prefix, 'decline', !!opts.hide_decline, {
        decline_text: declineText,
        decline_button_type: x.decline_button_type || opts.decline_button_type || 'plain',
        decline_color: x.decline_color || '',
        in_panel: !!x.panel_include_decline || !!opts.panel_include_decline,
        embedded: x.decline_embedded !== false,
      }),
    ];
    // Trust line is a block — open-box order mirrors former trust_line_position.
    var trustText = opts.trust_line != null ? String(opts.trust_line) : 'ONE TIME FEE - NO SUBSCRIPTION - FREE SHIPPING';
    var trustPos = opts.trust_line_position || 'after_decline';
    if (String(trustText || '').trim()) {
      var trustBlk = productBlock(prefix, 'trust', false, { text: trustText });
      var acceptIdx = -1; var declineIdx = -1; var i;
      for (i = 0; i < out.length; i++) {
        if (out[i].kind === 'accept') acceptIdx = i;
        if (out[i].kind === 'decline') declineIdx = i;
      }
      if (trustPos === 'before_accept' && acceptIdx >= 0) out.splice(acceptIdx, 0, trustBlk);
      else if (trustPos === 'between_accept_decline' && declineIdx >= 0) out.splice(declineIdx, 0, trustBlk);
      else if (declineIdx >= 0) out.splice(declineIdx + 1, 0, trustBlk);
      else out.push(trustBlk);
    }
    // Optional open-box blocks (only when the template asks — rest stay in Add block).
    if (opts.show_badges || opts.hide_badges === false) {
      out.splice(1, 0, productBlock(prefix, 'badges', false, { show_saving: showSaving }));
    }
    if (opts.show_icon_text || opts.hide_icon_text === false) {
      out.push(productBlock(prefix, 'icon_text', false, opts.icon_text_settings || {}));
    }
    return out;
  }

  function product(prefix, downsell, opts) {
    opts = opts || {};
    // Phase-1 templates share the same product intent → Best sellers from the shop
    // catalog (OFFER_MOCKS.catalog / SAMPLE.products). Use specific only when a
    // template needs a curated SKU set that bestsellers cannot express.
    // product_chrome: card1 | card2 | regular (商家名 卡片1 / 卡片2 / 常规).
    // Section settings = whole-card shell only (PDP-style). Display/CTA live on blocks.
    var chrome = opts.product_chrome || 'regular';
    var x = opts.extra || {};
    var acceptText = opts.accept_text || (downsell ? 'Yes! Add This Offer · {total_amount}' : 'Yes! Upgrade My Order!');
    var declineText = opts.decline_text || (downsell ? 'No thanks, complete my order' : 'No thanks, I\'ll pass');
    var productBlocks = buildProductBlocks(prefix, downsell, opts);
    var settings = Object.assign({
      recommendation_rule: 'best_sellers',
      specific_products: [],
      maximum_products: 1,
      fill_default_products: false,
      default_products: [],
      product_chrome: chrome,
      card_layout: opts.card_layout || (chrome === 'card2' ? 'stacked' : 'side'),
      layout: 'list',
      multi_display: 'list',
      image_position: opts.image_position || x.image_position || 'image_left',
      discount_type: x.discount_type || 'percentage',
      discount_value: x.discount_value != null ? x.discount_value : 15,
      discount_name: x.discount_name || '',
      cta_chrome: opts.cta_chrome || 'full',
      show_offer_panel: opts.show_offer_panel != null ? !!opts.show_offer_panel : (chrome === 'card1' || chrome === 'card2'),
      panel_include_decline: !!x.panel_include_decline,
      offer_pitch: opts.offer_pitch != null ? opts.offer_pitch : 'Add this exclusive upgrade to your order',
      offer_limit: opts.offer_limit != null ? opts.offer_limit : '(limited time only!)',
      trust_line: opts.trust_line != null ? opts.trust_line : 'ONE TIME FEE - NO SUBSCRIPTION - FREE SHIPPING',
      trust_line_position: opts.trust_line_position || 'after_decline',
      // Legacy payload mirrors (renderer still reads via block shim).
      accept_text: acceptText,
      decline_text: declineText,
      card_background: x.card_background || opts.card_background ||
        (chrome === 'card1' || chrome === 'card2' ? 'transparent' : '#FFFFFF'),
      text_color: x.text_color || '',
      border_radius: opts.border_radius != null ? opts.border_radius : (x.border_radius != null ? x.border_radius : 12),
      panel_background: opts.panel_background || x.panel_background || (chrome === 'card1' ? '#EFF6FF' : '#ECFDF5'),
      panel_border_color: opts.panel_border_color || x.panel_border_color || (chrome === 'card1' ? '#3B82F6' : '#A7F3D0'),
      panel_max_width: opts.panel_max_width != null ? opts.panel_max_width : (x.panel_max_width != null ? x.panel_max_width : 420),
      panel_radius: opts.panel_radius != null ? opts.panel_radius : (x.panel_radius != null ? x.panel_radius : 12),
      panel_padding_x: x.panel_padding_x != null ? x.panel_padding_x : -1,
      offer_type_scale: x.offer_type_scale || (chrome === 'card2' ? 'stacked_promo' : 'default'),
      custom_css: x.custom_css || '',
    }, x);
    // Strip display keys that now live on blocks — keep section payload as card shell.
    ['discount_type','discount_value','discount_name','use_custom_image', 'custom_image', 'custom_image_2', 'custom_image_3', 'custom_image_4',
      'custom_image_5', 'media_fit', 'image_style', 'media_mode', 'desktop_media_size',
      'desktop_media_layout', 'mobile_thumbnails', 'image_ratio', 'image_size', 'enable_zoom',
      'sync_variant_image', 'image_position',
      'show_quantity', 'show_variant', 'show_rating', 'show_savings',
      'show_compare_price', 'show_subscription_option', 'show_payment_note', 'payment_note',
      'price_prefix', 'price_color', 'savings_color', 'button_background', 'button_size',
      'button_radius', 'decline_color', 'decline_button_type', 'accept_button_type',
      'alt_title_enabled', 'alt_title', 'variant_preselect', 'show_variant_price',
      'combine_variants_dropdown', 'variant_label', 'panel_include_decline'].forEach(function (k) { delete settings[k]; });
    return {
      id: prefix + '-product',
      kind: 'checkout-offer-product',
      settings: settings,
      blocks: productBlocks,
    };
  }

  function policyLinks(prefix) {
    return { id: prefix + '-policy', kind: 'checkout-policy-links', settings: policy() };
  }

  /** Tall Product Card — config-only seed (no custom_css). Desktop targets via schema fields + stacked_promo. */
  function buildTall(prefix, downsell) {
    // Same display name for Static heading + Offer alt_title (seed constant; sections can't share runtime fields).
    var productLabel = 'Your Product Name';
    // Single Static: heading + body; heading_gap owns title↔subtitle spacing.
    var intro = {
      id: prefix + '-intro',
      kind: 'checkout-static-content',
      zone: 'progress',
      settings: {
        content_style: 'plainText',
        icon: 'none',
        text_alignment: 'center',
        background_color: 'transparent',
        border_color: 'transparent',
        // Body muted; heading uses dark ink when heading_font_size is set (Static render).
        text_color: '#6B7280',
        heading: downsell ? 'Wait — one more option' : productLabel,
        content: downsell
          ? '<p>Before you go, take this smaller offer at our best one-time price.</p>'
          : '<p>No problem...</p>',
        heading_font_size: 30,
        heading_font_weight: '700',
        // ~39px center-to-center with 30/16 type → gap ≈ 16
        heading_gap: 16,
        font_size: 16,
        section_max_width: 553,
        // Push title center ≈63px below progress bottom (30px head → half≈15; 24+~24 structure ≈63 on desktop).
        padding_top: 24,
        padding_bottom: 0,
        padding_left: 0,
        padding_right: 0,
        custom_css: '',
      },
    };
    return [
      header(prefix, {
        hidden: false,
        show_confirmation_block: false,
        show_divider: false,
        logo_alignment: 'center',
        logo_text: '',
        logo_image: '/online-store/assets/mock/store-leaf.svg',
        logo_height: 28,
      }),
      progress(prefix, {
        style: 'chevron',
        markers: 'numbers',
        step_count: 3,
        current_step: 2,
        order_label: 'Order Approved',
        offer_label: 'Customize Order',
        complete_label: 'Final Confirmation',
        active_color: '#14B8A6',
        inactive_color: '#E5E7EB',
        completed_color: '#9CA3AF',
        completed_text_color: '#FFFFFF',
        text_color: '#FFFFFF',
        background_color: '#FFFFFF',
        max_width: 553,
        bar_height: 40,
        track_inset: 'flush',
      }),
      intro,
      product(prefix, downsell, {
        product_chrome: 'card2',
        card_layout: 'stacked',
        image_size: 33,
        desktop_media_size: 'small',
        image_position: 'image_left',
        image_ratio: 'square',
        show_variant: false,
        show_quantity: false,
        show_subscription_option: false,
        show_offer_panel: true,
        panel_background: '#F4F5F0',
        panel_border_color: '#D1D5DB',
        panel_max_width: 500,
        panel_radius: 8,
        button_background: '#4A5940',
        offer_pitch: 'Add {title} For\nOnly {amount}',
        stacked_price_layout: 'compare-above',
        saving_position: 'below',
        offer_limit: '(limited time only!)',
        trust_line: 'ONE TIME FEE - NO SUBSCRIPTION',
        trust_line_position: 'before_accept',
        accept_text: downsell ? 'Yes! Add This Offer · {total_amount}' : 'Yes! Upgrade My Order!',
        decline_text: downsell ? 'No thanks, complete my order' : 'No thanks, I\'ll pass',
        extra: {
          show_payment_note: false,
          show_savings: true,
          show_compare_price: true,
          price_prefix: 'ONLY',
          price_size: 32,
          panel_include_decline: true,
          alt_title_enabled: true,
          alt_title: productLabel,
          media_mode: 'single',
          use_custom_image: true,
          custom_image: SEED_IMG.product,
          sync_variant_image: false,
          media_fit: 'contain',
          card_background: 'transparent',
          border_radius: 0,
          offer_type_scale: 'stacked_promo',
          image_style: 'soft_shadow',
          button_size: 'large',
          button_radius: 4,
          price_color: '#2E7D32',
          decline_color: '#6B7280',
          panel_padding_x: 20,
          custom_css: '',
        },
      }),
      policyLinks(prefix),
    ];
  }

  /**
   * Small Product Card — Lasso Template preview (latest) + raw/small-design.json.
   * Stack: hidden Header/Progress → "One time offer!" + sub → divider → side Offer → decline.
   * Headline has no "% OFF" in current Lasso preview (discount lives in Configure / price).
   */
  function buildSmall(prefix, downsell) {
    var sections = [
      header(prefix, {
        hidden: true,
        show_confirmation_block: false,
        show_divider: false,
        logo_alignment: 'center',
      }),
      progress(prefix, { hidden: true, style: 'chevron' }),
      staticSec(prefix, 'intro', {
        content_style: 'plainText',
        icon: 'none',
        text_alignment: 'center',
        background_color: 'transparent',
        border_color: 'transparent',
        text_color: '#333333',
        heading: 'One time offer!',
        content: '<p>Get your product on a discounted price!</p>',
        heading_font_size: 38,
        heading_font_weight: '900',
        heading_gap: 8,
        font_size: 17,
        font_weight: '700',
        section_max_width: 720,
        padding_top: 24,
        padding_bottom: 12,
        padding_left: 16,
        padding_right: 16,
      }),
      {
        id: prefix + '-rule',
        kind: 'checkout-offer-divider',
        zone: 'progress',
        settings: { color: '#E5E5E5', thickness: 1, padding_top: 0, padding_bottom: 0 },
      },
      product(prefix, downsell, {
        product_chrome: 'regular',
        card_layout: 'side',
        image_size: 100,
        desktop_media_size: 'medium',
        image_position: 'image_left',
        image_ratio: 'square',
        show_variant: false,
        show_quantity: false,
        show_subscription_option: false,
        show_payment_note: false,
        show_offer_panel: false,
        offer_pitch: '',
        offer_limit: '',
        trust_line: '• Quality Perfectionist\n• Premium Material\n• Satisfaction Guaranteed',
        regular_price_layout: 'separate-prefix',
        compare_label: 'REGULAR PRICE:',
        saving_position: 'below',
        trust_line_position: 'before_accept',
        accept_text: 'ADD TO MY ORDER',
        decline_text: 'NO, THANKS',
        button_background: '#E53E3E',
        border_radius: 0,
        extra: {
          discount_type: 'percentage',
          discount_value: 10,
          show_compare_price: true,
          show_savings: false,
          show_rating: false,
          price_prefix: 'OFFER PRICE',
          price_size: 48,
          decline_button_type: 'primary',
          decline_color: '#8B9E7D',
          accept_button_type: 'primary',
          button_radius: 24,
          button_size: 'large',
          price_color: '#1A1A1A',
          card_background: '#FFFFFF',
          media_mode: 'single',
          media_fit: 'cover',
          image_style: 'default',
          sync_variant_image: true,
          custom_css: '',
        },
      }),
      policyLinks(prefix),
    ];
    var card = sections.find(function (s) { return s.kind === 'checkout-offer-product'; });
    card.blocks.find(function (b) { return b.kind === 'price_breakdown'; }).settings.show_breakdown = false;
    return sections;
  }

  /** VSL One — M2 close: pink back-button notice + headline + Offer video + VIP/product. */
  function buildVslOne(prefix, downsell) {
    const sections = [
      header(prefix, { hidden: true, show_confirmation_block: false, show_divider: false, logo_alignment: 'center' }),
      progress(prefix, {
        style: 'circles',
        markers: 'numbers',
        step_count: 3,
        current_step: 2,
        order_label: 'Order Approved',
        offer_label: 'Customize Order',
        complete_label: 'Final Confirmation',
        active_color: '#2563EB',
        inactive_color: '#B7BBBF',
        text_color: '#2563EB',
        background_color: '#FFFFFF',
      }),
      staticSec(prefix, 'back-notice', {
        content_style: 'notice',
        icon: 'warning',
        text_alignment: 'center',
        background_color: '#FEE2E2',
        border_color: '#FECACA',
        text_color: '#991B1B',
        border_radius: 8,
        heading: '',
        content: downsell
          ? '<p>Do not hit your back button — finish this last offer first.</p>'
          : '<p>Do not hit your back button as you might accidentally place a double order.</p>',
      }),
      staticSec(prefix, 'option-pill', {
        content_style: 'chip',
        icon: 'none',
        text_alignment: 'center',
        background_color: '#F3F4F6',
        border_color: '#E5E7EB',
        text_color: '#4B5563',
        border_radius: 40,
        padding_top: 6,
        padding_right: 14,
        padding_bottom: 6,
        padding_left: 14,
        font_size: 12,
        font_weight: '600',
        heading: '',
        content: downsell
          ? '<p>Option 3 of 3 to Customize Your Order</p>'
          : '<p>Option 2 of 3 to Customize Your Order</p>',
      }),
      staticSec(prefix, 'vsl-headline', {
        content_style: 'plainText',
        icon: 'none',
        text_alignment: 'center',
        text_color: '#111827',
        font_size: 28,
        font_weight: '700',
        heading: '',
        // Accent via <mark> + Static CSS tones (no style= / no new fields).
        content: downsell
          ? '<p>One More Thing You Will <mark class="cksc-mark-pink">Love</mark> About This Offer <mark class="cksc-mark-yellow">(Watch the Video)</mark></p>'
          : '<p>There Is One Thing You Are Going to <mark class="cksc-mark-pink">Love</mark> About Your New Purchase <mark class="cksc-mark-yellow">(Watch the Video)</mark></p>',
      }),
      {
        id: prefix + '-video',
        kind: 'checkout-offer-video',
        zone: 'progress',
        settings: {
          video_url: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
          poster_image: SEED_IMG.hero,
          aspect_ratio: '16:9',
          autoplay: false,
          border_radius: 12,
          background_color: '#111827',
        },
      },
      product(prefix, downsell, {
        product_chrome: 'card2',
        card_layout: 'stacked',
        panel_background: '#F3F6FC',
        panel_border_color: '#287AFF',
        image_size: 45,
        hide_title: true,
        show_subscription_option: false,
        desktop_media_size: 'medium',
        image_position: 'image_left',
        image_ratio: 'square',
        show_variant: false,
        show_quantity: false,
        accept_text: 'ADD TO MY ORDER',
        decline_text: 'No Thank You, I\'m Happy With My Existing Order',
        button_background: '#287af8',
        offer_pitch: '<p><strong>VIP PRODUCT VERIFICATION</strong></p>',
        stacked_price_layout: 'inline',
        offer_limit: '',
        trust_line: '',
        extra: {
          media_mode: 'single',
          media_fit: 'contain',
          show_compare_price: false,
          show_savings: false,
          price_size: 38,
          panel_padding_x: 28,
          image_style: 'default',
          sync_variant_image: true,
          show_payment_note: false,
          button_size: 'large',
          button_radius: 10,
          button_background: '#287af8',
          decline_button_type: 'primary',
          decline_color: '#d9534f',
        },
      }),
      { id: prefix + '-actions-divider', kind: 'checkout-offer-divider', zone: 'offer',
        settings: { color: '#E2E5EB', thickness: 1, padding_top: 4, padding_bottom: 8 } },
      {
        id: prefix + '-trust-row',
        kind: 'checkout-trust-badges',
        zone: 'offer',
        settings: {
          content_mode: 'structured',
          heading: '',
          layout: 'horizontal',
          icon_size: 48,
          per_row_mobile: 2,
          background_color: 'transparent',
          text_color: '#3a3f4b',
          border_color: 'transparent',
          border_radius: 0,
        },
        blocks: [
          { id: prefix + '-tb-secure', kind: 'badge', hidden: false, settings: { icon_source: 'builtIn', built_in: 'lock', title: 'Secure Checkout', description: '' } },
          { id: prefix + '-tb-ship', kind: 'badge', hidden: false, settings: { icon_source: 'builtIn', built_in: 'shipping', title: 'Free Shipping', description: '' } },
          { id: prefix + '-tb-guarantee', kind: 'badge', hidden: false, settings: { icon_source: 'builtIn', built_in: 'check', title: '90 Day Guarantee', description: '' } },
          { id: prefix + '-tb-fast', kind: 'badge', hidden: false, settings: { icon_source: 'builtIn', built_in: 'bolt', title: 'Fast Delivery', description: '' } },
        ],
      },
      { id: prefix + '-footer-divider', kind: 'checkout-offer-divider', zone: 'offer',
        settings: { color: '#E2E5EB', thickness: 1, padding_top: 6, padding_bottom: 4 } },
      staticSec(prefix, 'footer-brand', { zone: 'offer', heading: 'Store Logo', heading_font_size: 16,
        heading_font_weight: '700', padding_top: 0, padding_bottom: 0 }),
      staticSec(prefix, 'legal', { zone: 'offer', font_size: 12, text_color: '#586173',
        content: '<p>&copy; 2026 All rights reserved.</p><p>DISCLAIMER: Results may vary. Product performance depends on individual usage and conditions. This product is not a guarantee of specific outcomes or returns.</p>',
        padding_top: 0, padding_bottom: 0 }),
      policyLinks(prefix),
    ];
    const card = sections.find(s => s.kind === 'checkout-offer-product');
    const before = (kind, block) => card.blocks.splice(card.blocks.findIndex(b => b.kind === kind), 0, block);
    card.blocks.find(b => b.kind === 'price_breakdown').settings.show_breakdown = false;
    before('price', productBlock(prefix + '-benefits', 'trust', false, {
      text_placement: 'inline',
      text: ['We confirm your product is authentic', 'Priority Setup (No Queue)', 'Dedicated VIP Support',
        '90 Day Guarantee'].map(t => '<p><span style="color:#12824A">&#10003;</span> ' + t + '</p>').join(''),
      text_format: 'html',
      text_style: 'body',
    }));
    before('decline', productBlock(prefix + '-guarantee', 'trust', false, {
      text_placement: 'inline',
      text: '<p><span style="color:#287AFF">&#10003;</span> 90 Day Money Back Guarantee</p>',
      text_format: 'html',
      text_style: 'body',
    }));
    return sections;
  }

  /** TSL One — M4 close: back notice + hero copy/mark + Media with text + checklist + Offer. */
  function buildTslOne(prefix, downsell) {
    const sections = [
      header(prefix, { hidden: true, show_confirmation_block: false, show_divider: false, logo_alignment: 'center' }),
      progress(prefix, {
        style: 'chevron',
        step_count: 3,
        current_step: 2,
        order_label: 'Order Approved',
        offer_label: 'Customize Order',
        complete_label: 'Final Confirmation',
        markers: 'numbers', max_width: 555, track_inset: 'flush', bar_height: 42,
        completed_color: '#eeeeee', completed_text_color: '#267536',
        active_color: '#16A34A',
        inactive_color: '#E5E7EB',
        text_color: '#FFFFFF',
        background_color: '#FFFFFF',
      }),
      staticSec(prefix, 'back-notice', {
        content_style: 'plainText',
        icon: 'none',
        text_alignment: 'center',
        text_color: '#111827',
        font_size: 19,
        font_weight: '700',
        heading: '',
        content: '<p>Do not hit your back button as you might accidentally place a double order.</p>',
      }),
      {
        id: prefix + '-hero', kind: 'checkout-offer-image', zone: 'progress',
        settings: {
          image: '', image_ratio: 'auto', image_height: 'fit', align: 'center',
          desktop_width: 'custom', desktop_width_percent: 36,
          mobile_width: 'custom', mobile_width_percent: 68,
          padding_more: true, padding_top: 16, padding_right: 24, padding_bottom: 16, padding_left: 24,
        },
      },
      staticSec(prefix, 'hero-copy', {
        content_style: 'plainText',
        icon: 'none',
        text_alignment: 'center',
        text_color: '#111827',
        font_size: 16,
        font_weight: '400',
        heading: downsell ? 'One Last Add-On Before You Go' : '{title}',
        heading_font_size: 29,
        heading_font_weight: '700',
        heading_gap: 10,
        content: downsell
          ? '<p>Add <strong>{title}</strong> to your order at <mark>this one-time price</mark>.</p>'
          : '<p>Don\'t miss this exclusive one-time offer to add <strong>{title}</strong> to your order at <mark>a special checkout price</mark>.</p>',
      }),
      mediaText(prefix, 'mid-copy', {
        image_width: 30, content_position: 'middle-center',
        image_position: 'left',
        heading: downsell ? 'Why this smaller upgrade' : '',
        content: downsell ? '<p>Pair it with your order for <mark>premium quality and lasting results</mark>.</p>' :
          '<p><strong>{title}</strong> is designed to deliver <mark>premium quality and lasting results</mark>. Pair it with your order for the best experience.</p>',
        button_text: '',
      }),
      {
        id: prefix + '-checklist', kind: 'checkout-trust-badges', zone: 'progress',
        settings: {
          content_mode: 'structured', heading: '', layout: 'vertical', per_row_mobile: 1,
          icon_size: 24, background_color: 'transparent', border_color: 'transparent', text_color: '#111827',
        },
        blocks: [
          '<b>Premium Quality</b> Materials &amp; Ingredients',
          '<b>Fast Results</b> Noticeable Improvement',
          '<b>Satisfaction</b> Guaranteed or Money Back',
          '<b>Free Shipping</b> Included With Your Order',
          '<b>Limited Time</b> Special Offer Price',
          '<b>Recommended</b> By Our Customers',
        ].map((html, i) => ({
          id: prefix + '-benefit-' + i, kind: 'badge', hidden: false,
          settings: {
            icon_source: 'customImage', custom_image: 'online-store/assets/benefit-check.svg',
            title: { html }, description: '',
          },
        })),
      },
      {
        id: prefix + '-closing-divider', kind: 'checkout-offer-divider', zone: 'progress',
        settings: { color: '#72CDAA', thickness: 2, padding_top: 24, padding_bottom: 8 },
      },
      staticSec(prefix, 'cta-hint', {
        content_style: 'plainText',
        icon: 'none',
        text_alignment: 'center',
        text_color: '#DC2626',
        font_size: 23,
        font_weight: '700',
        heading: '',
        content: '<p>Click the \'Yes, Upgrade My Order\' button below</p>',
      }),
      product(prefix, downsell, {
        product_chrome: 'regular',
        show_offer_panel: false,
        card_layout: 'stacked',
        image_size: 100,
        desktop_media_size: 'large',
        image_position: 'image_left',
        image_ratio: 'square',
        show_variant: false,
        show_quantity: false,
        offer_pitch: '<p><strong>To add {title} at the lowest price \u2014 just {amount} (regularly {compare_price}).</strong></p>',
        offer_limit: '',
        trust_line: '',
        blocks: [
          productBlock(prefix, 'media', true, {}),
          productBlock(prefix, 'title', true, {}),
          productBlock(prefix, 'price', true, { discount_type: 'percentage', discount_value: 15 }),
          ...['price_breakdown','trust','rating','variant'].map(kind=>productBlock(prefix,kind,true,{})),
          productBlock(prefix, 'accept', true, {
            show_add: false, show_quantity: false, show_subscription_option: false, show_payment_note: false,
          }),
          productBlock(prefix, 'decline', true, {}),
        ],
        accept_text: 'YES! UPGRADE MY ORDER!',
        decline_text: 'No thank you… I\'m declining this offer. I fully understand this may be my only chance at securing this offer at this price.',
        extra: {
          media_mode: 'single',
          media_fit: 'cover',
          image_style: 'default',
          sync_variant_image: true,
          show_payment_note: false,
        },
      }),
      {
        id: prefix + '-closing-accept', kind: 'checkout-offer-accept', zone: 'offer',
        settings: {
          label: 'YES! UPGRADE MY ORDER!', color: '#000000', background: '#FFDD00',
          radius: 6, accept_width: 60, atc_icon:'none', guarantee: '90 DAY MONEY BACK GUARANTEE', position: 'center',
        },
      },
      {
        id: prefix + '-closing-decline', kind: 'checkout-offer-decline', zone: 'offer',
        settings: {
          label: "No thank you... I'm declining this offer. I fully understand this may be my only chance at securing this offer at this unheard of, and downright crazy, low price again...",
          color: '#3854BD', decline_width: 100, position: 'center',
        },
      },
      policyLinks(prefix),
    ];
    sections.forEach(s => {
      const role = s.id.slice(prefix.length + 1);
      // Only older saved sections need the legacy hero and checklist styling.
      if (role !== 'hero' && role !== 'checklist') s.settings.tsl_one_role = role;
    });
    sections.find(s=>s.kind==='media-with-text').blocks[0].settings.image='';
    return sections;
  }

  /** TSL Two — Lasso block order. Card 1 rows stay on the Product; the visible button is the existing Accept section so the guarantee can sit under it. */
  function buildTslTwo(prefix, downsell) {
    const decline = 'No thank you... I understand this may be my only chance to get this price.';
    const sections = [
      header(prefix, { hidden: true, show_confirmation_block: false, show_divider: false, logo_alignment: 'center' }),
      progress(prefix, {
        style: 'bar',
        step_count: 3,
        current_step: 2,
        order_label: 'Order Approved',
        offer_label: 'Customize Order',
        complete_label: 'Final Confirmation',
        active_color: '#22C55E',
        inactive_color: 'rgba(255,255,255,.18)',
        text_color: '#FFFFFF',
        background_color: '#0B1B33',
      }),
      staticSec(prefix, 'congrats', {
        content_style: 'plainText',
        icon: 'none',
        text_alignment: 'center',
        text_color: '#111827',
        heading: 'Congratulations on your purchase! 🎉',
        heading_font_size: 28,
        heading_font_weight: '800',
        font_size: 16,
        content: '<p>You\'re about to experience amazing results. But before we finish processing your order, there\'s something most people miss...</p>',
      }),
      staticSec(prefix, 'results', {
        content_style: 'plainText',
        icon: 'none',
        text_alignment: 'left',
        text_color: '#111827',
        font_size: 28,
        font_weight: '800',
        heading: '',
        content: '<p>Why Customers Who Add {title} See <mark class="cksc-mark-red">Significantly Better Results</mark></p>',
      }),
      staticSec(prefix, 'warning-box', {
        content_style: 'notice',
        icon: 'none',
        text_alignment: 'left',
        background_color: '#FEF2F2',
        border_color: '#FECACA',
        text_color: '#7F1D1D',
        border_radius: 10,
        heading: '',
        content: '<p>❗ Without it, you may not get the full benefit of your purchase — leaving results on the table.</p><p>❗ This exclusive price disappears when you leave this page. You will pay full price later.</p><p>❗ Limited stock available at this discounted price.</p>',
      }),
      staticSec(prefix, 'benefits-box', {
        content_style: 'notice',
        icon: 'none',
        text_alignment: 'left',
        background_color: '#F0FDF4',
        border_color: '#86EFAC',
        text_color: '#166534',
        border_radius: 10,
        heading: '',
        content: '<p>✓ Enhances and protects your results long-term</p><p>✓ Premium quality ingredients and materials</p><p>✓ Pairs perfectly with your original purchase</p><p>✓ Backed by our satisfaction guarantee</p>',
      }),
      product(prefix, downsell, {
        product_chrome: 'card1',
        show_variant: false,
        show_quantity: false,
        show_subscription_option: false,
        offer_pitch: '<p style="text-align:center"><strong>Claim Your 0% Discount</strong></p>',
        offer_limit: '',
        unit_text: 'per unit',
        trust_line: 'Discount: 0% OFF\nShipping: FREE\n60-Day Guarantee: INCLUDED',
        trust_line_position: 'before_accept',
        panel_background: '#EAF3FB',
        panel_border_color: '#3B82F6',
        panel_max_width: 560,
        panel_radius: 16,
        accept_text: 'Yes! Add to Order!',
        decline_text: decline,
        extra: {
          desktop_media_size: 'small',
          image_ratio: 'square',
          media_fit: 'contain',
          image_style: 'default',
          sync_variant_image: true,
          show_compare_price: false,
          show_savings: false,
          discount_type: 'percentage',
          discount_value: 0,
          unit_text: 'per unit',
          price_size: 48,
          price_color: '#E11D48',
          show_payment_note: false,
          show_subscription_option: false,
        },
      }),
      {
        id: prefix + '-accept', kind: 'checkout-offer-accept', zone: 'offer',
        settings: {
          label: 'Yes! Add to Order!', color: '#FFFFFF', background: '#17222E',
          atc_shape: 'pill', accept_width: 74, button_size: 'large', position: 'center',
          guarantee: '60-Day Money Back Guarantee', show_payment_note: false,
        },
      },
      {
        id: prefix + '-decline', kind: 'checkout-offer-decline', zone: 'offer',
        settings: { label: decline, decline_button_type: 'plain', position: 'center', color: '#4B5563' },
      },
    ];
    const card = sections.find(function (s) { return s.kind === 'checkout-offer-product'; });
    card.blocks.find(function (b) { return b.kind === 'price_breakdown'; }).settings.show_breakdown = false;
    const accept = card.blocks.find(function (b) { return b.kind === 'accept'; });
    accept.settings.show_add = false;
    accept.settings.show_payment_note = false;
    accept.settings.show_subscription_option = false;
    card.blocks.find(function (b) { return b.kind === 'decline'; }).hidden = true;
    return sections;
  }

  /** Bold Warning — Lasso block order. Benefit rows use Card 1; the button and guarantee use the existing Accept section. */
  function buildBoldWarning(prefix, downsell) {
    const decline = 'No thank you... I understand this may be my only chance to get this price.';
    const sections = [
      header(prefix, { hidden: true, show_confirmation_block: false, show_divider: false, logo_alignment: 'center' }),
      progress(prefix, {
        style: 'bar',
        step_count: 3,
        current_step: 2,
        order_label: 'Order Approved',
        offer_label: 'Customize Order',
        complete_label: 'Final Confirmation',
        active_color: '#22C55E',
        inactive_color: 'rgba(255,255,255,.18)',
        text_color: '#FFFFFF',
        background_color: '#0F172A',
      }),
      staticSec(prefix, 'warn-title', {
        content_style: 'plainText',
        icon: 'none',
        text_alignment: 'center',
        text_color: '#DC2626',
        font_size: 22,
        font_weight: '800',
        heading: '',
        content: downsell
          ? '<p>WARNING: Last Chance - Protect Your Order</p>'
          : '<p>WARNING: Don\'t Skip <u>This Step</u> - Protect Your Investment</p>',
      }),
      staticSec(prefix, 'wait-pill', {
        content_style: 'chip',
        icon: 'none',
        text_alignment: 'center',
        background_color: '#E8EEF8',
        border_color: '#D7E3F4',
        text_color: '#1E3A8A',
        border_radius: 40,
        padding_top: 8,
        padding_right: 18,
        padding_bottom: 8,
        padding_left: 18,
        font_size: 14,
        font_weight: '700',
        heading: '',
        content: '<p>WAIT! Your Order Is Not Complete Yet</p>',
      }),
      staticSec(prefix, 'warn-sub', {
        content_style: 'plainText',
        icon: 'none',
        text_alignment: 'center',
        text_color: '#111827',
        font_size: 15,
        heading: '',
        content: '<p>Here\'s Why Customers Who Add {title} See Better Results</p>',
      }),
      {
        id: prefix + '-hero', kind: 'checkout-offer-image', zone: 'progress',
        settings: {
          image: '', width_auto: false, width: 100, align: 'center',
          padding_more: true, padding_top: 8, padding_right: 15, padding_bottom: 0, padding_left: 15,
        },
      },
      staticSec(prefix, 'congrats', {
        content_style: 'plainText',
        icon: 'none',
        text_alignment: 'center',
        text_color: '#111827',
        heading: 'Congratulations on Your Purchase!',
        heading_font_size: 26,
        heading_font_weight: '800',
        font_size: 16,
        content: '<p>You just made a great decision. Now let\'s make sure you get the absolute best results possible.</p>',
      }),
      staticSec(prefix, 'congrats-list', {
        content_style: 'notice',
        icon: 'none',
        text_alignment: 'left',
        background_color: '#F0FDF4',
        border_color: '#86EFAC',
        text_color: '#166534',
        border_radius: 10,
        heading: '',
        content: '<p>✓ Maximize your results with continued use</p><p>✓ Premium quality you can trust</p><p>✓ Satisfaction guaranteed or your money back</p>',
      }),
      staticSec(prefix, 'scarcity-title', {
        content_style: 'plainText',
        icon: 'none',
        text_alignment: 'center',
        text_color: '#DC2626',
        font_size: 26,
        font_weight: '800',
        heading: '',
        content: '<p>Don\'t Miss This One-Time Offer</p>',
      }),
      staticSec(prefix, 'scarcity-copy', {
        content_style: 'plainText',
        icon: 'none',
        text_alignment: 'left',
        text_color: '#111827',
        font_size: 16,
        heading: '',
        content: '<p><strong>This special price is only available right now.</strong> Once you leave this page, this offer expires and you\'ll pay full price later.</p>',
      }),
      staticSec(prefix, 'scarcity-list', {
        content_style: 'notice',
        icon: 'none',
        text_alignment: 'left',
        background_color: '#FEF2F2',
        border_color: '#FECACA',
        text_color: '#991B1B',
        border_radius: 10,
        heading: '',
        content: '<p>✕ You will pay full price if you order later</p><p>✕ This exclusive discount will not be available again</p><p>✕ Stock is limited at this price point</p>',
      }),
      staticSec(prefix, 'add-title', {
        content_style: 'plainText',
        icon: 'none',
        text_alignment: 'center',
        text_color: '#111827',
        heading: 'Add {title} To Your Order',
        heading_font_size: 28,
        heading_font_weight: '800',
        font_size: 16,
        content: '<p>Customers who add {title} report significantly better outcomes. Save 0% when you add it now.</p>',
      }),
      product(prefix, downsell, {
        product_chrome: 'card1',
        show_variant: false,
        show_quantity: false,
        show_subscription_option: false,
        offer_pitch: '',
        offer_limit: '',
        unit_text: 'per unit',
        trust_line: 'Discount: 0% OFF\nShipping: FREE\n90-Day Guarantee: INCLUDED',
        trust_line_position: 'before_accept',
        panel_background: '#EAF3FB',
        panel_border_color: '#3B82F6',
        panel_max_width: 560,
        panel_radius: 16,
        accept_text: 'Yes! Add to Order!',
        decline_text: decline,
        extra: {
          desktop_media_size: 'small',
          image_ratio: 'square',
          media_fit: 'contain',
          image_style: 'default',
          sync_variant_image: true,
          show_compare_price: false,
          show_savings: false,
          discount_type: 'percentage',
          discount_value: 0,
          unit_text: 'per unit',
          price_size: 48,
          price_color: '#E11D48',
          show_payment_note: false,
          show_subscription_option: false,
        },
      }),
      {
        id: prefix + '-accept', kind: 'checkout-offer-accept', zone: 'offer',
        settings: {
          label: 'Yes! Add to Order!', color: '#FFFFFF', background: '#17222E',
          atc_shape: 'pill', accept_width: 74, button_size: 'large', position: 'center',
          guarantee: '90-Day Money Back Guarantee', show_payment_note: false,
        },
      },
      {
        id: prefix + '-decline', kind: 'checkout-offer-decline', zone: 'offer',
        settings: { label: decline, decline_button_type: 'plain', position: 'center', color: '#4B5563' },
      },
    ];
    const card = sections.find(function (s) { return s.kind === 'checkout-offer-product'; });
    card.blocks.find(function (b) { return b.kind === 'price_breakdown'; }).settings.show_breakdown = false;
    const accept = card.blocks.find(function (b) { return b.kind === 'accept'; });
    accept.settings.show_add = false;
    accept.settings.show_payment_note = false;
    accept.settings.show_subscription_option = false;
    card.blocks.find(function (b) { return b.kind === 'decline'; }).hidden = true;
    return sections;
  }

  /**
   * Classic — Lasso block order using Header, Progress, Static, Product,
   * Media with text, Trustpilot, and the existing Accept / Decline sections.
   */
  function buildClassic(prefix, downsell) {
    const no = "No, I don't like this offer. I'll pay full price later.";
    const yes = 'Yes, Add To Order';
    const pair = (location) => ['accept', 'decline'].map(function (action) {
      return {
        id: prefix + '-' + location + '-' + action,
        kind: 'checkout-offer-' + action,
        zone: 'offer',
        settings: action === 'accept'
          ? { label: yes, position: 'center', background: '#0F8A72', color: '#FFFFFF', radius: 8, accept_width: 70, button_size: 'large', guarantee: '90 Day Money Back Guarantee', show_payment_note: false }
          : { label: no, position: 'center', decline_button_type: 'plain', color: '#111827' },
      };
    });
    const sections = [
      header(prefix, {
        hidden: false,
        show_confirmation_block: false,
        show_divider: true,
        logo_alignment: 'center',
        logo_text: 'Store Logo',
      }),
      progress(prefix, {
        style: 'chevron',
        step_count: 2,
        current_step: 2,
        order_label: 'STEP 1: ORDER RECEIVED',
        offer_label: 'STEP 2: CUSTOMIZE ORDER',
        complete_label: 'Final Confirmation',
        active_color: '#55603A',
        inactive_color: '#E5E7EB',
        text_color: '#FFFFFF',
        background_color: '#FFFFFF',
      }),
      staticSec(prefix, 'qualified', {
        content_style: 'plainText',
        icon: 'none',
        text_alignment: 'center',
        text_color: '#111827',
        font_size: 13,
        font_weight: '700',
        heading: '',
        content: '<p>Congratulations! YOU HAVE QUALIFIED FOR A SPECIAL OFFER! Get 3 more units of our {title} For {amount} each!</p>',
      }),
      staticSec(prefix, 'wait-head', {
        content_style: 'plainText',
        icon: 'none',
        text_alignment: 'center',
        text_color: '#DC2626',
        font_size: 30,
        font_weight: '800',
        heading: '',
        content: '<p>Wait... Your Order is Not Complete!</p>',
      }),
      product(prefix, downsell, {
        product_chrome: 'regular',
        card_layout: 'side',
        hide_title: true,
        image_size: 100,
        desktop_media_size: 'medium',
        image_position: 'image_left',
        image_ratio: 'square',
        show_variant: false,
        show_quantity: false,
        show_subscription_option: false,
        offer_pitch: '<p>Complete your order with this One-Time-Only Special Offer and more of our {title} for a 0% discount</p>',
        regular_price_layout: 'compare-above',
        compare_label: 'Regular price:',
        unit_text: 'each',
        offer_limit: '',
        trust_line: '90 Day Money Back Guarantee',
        trust_line_position: 'between_accept_decline',
        accept_text: yes,
        decline_text: no,
        extra: {
          button_background: '#0F8A72',
          button_radius: 8,
          decline_color: '#111827',
          decline_button_type: 'plain',
          price_size: 42,
          price_prefix: 'Your price',
          show_compare_price: true,
          show_savings: false,
          discount_type: 'percentage',
          discount_value: 0,
          media_mode: 'single',
          media_fit: 'contain',
          image_style: 'default',
          sync_variant_image: true,
          show_payment_note: false,
          show_subscription_option: false,
        },
      }),
      staticSec(prefix, 'same-package', {
        zone: 'offer',
        content_style: 'plainText',
        icon: 'truck',
        text_alignment: 'center',
        text_color: '#111827',
        font_size: 13,
        font_weight: '700',
        heading: '',
        content: '<p>FREE SHIPPING INCLUDED IN THE SAME PACKAGE</p>',
      }),
      staticSec(prefix, 'shipping-boost', {
        zone: 'offer',
        content_style: 'notice',
        icon: 'none',
        text_alignment: 'center',
        background_color: '#E7F6E4',
        border_color: '#C9E7C4',
        text_color: '#14532D',
        border_radius: 8,
        font_size: 14,
        font_weight: '700',
        heading: '',
        content: '<p>This is your ONLY CHANCE to get the {title} RISK-FREE at an all-time low price!</p><p>ADDITIONAL 0% OFF PLUS FREE SHIPPING!</p>',
      }),
      mediaText(prefix, 'why-more', {
        image: '',
        show_offer_buttons: true,
        offer_accept_label: yes,
        offer_guarantee: '90 Day Money Back Guarantee',
        offer_decline_label: '',
        image_width: 42,
        image_position: 'left',
        heading: 'Why Buy More?',
        content: '<p>Due to the amazing effectiveness of {title}, raving customers are stocking up - and supplies will soon sell out at this price!</p>',
      }, { zone: 'offer' }),
      staticSec(prefix, 'special', {
        zone: 'offer',
        content_style: 'plainText',
        icon: 'none',
        text_alignment: 'left',
        text_color: '#111827',
        heading: 'What Makes {title} So Special?',
        content: '<p>✓ Strengthens Bones &amp; Supports Immunity by up to 80%</p><p>✓ Simple To Use (Just take 2 capsules daily for powerful results)</p><p>✓ Clinically dosed D3 + K2 formula, no fillers</p><p>✓ Elevates Mood &amp; Energy</p><p>✓ 100% Satisfaction Guarantee</p>',
      }),
      {
        id: prefix + '-social',
        kind: 'checkout-trustpilot',
        zone: 'offer',
        settings: {
          layout: 'histogram',
          rating_label: 'More Than 200,000+ Happy Customers',
          overall_rating: 4.9,
          rating_distribution: '82,12,4,1,1',
          show_review_cards: false,
          show_trustpilot: false,
          trustpilot_text: '',
          background_color: '#FFFFFF',
          border_color: 'transparent',
          border_radius: 0,
        },
        blocks: [
          {
            id: prefix + '-social-r1',
            kind: 'review',
            hidden: false,
            settings: {
              star_rating: 5,
              review_title: 'Exactly as described',
              review_content: 'Ordering was effortless and the quality blew me away. Shipping was quick too - will definitely buy again.',
              reviewer_name: 'Hannah W.',
              review_date: 'May 18, 2026',
              verified_text: 'Verified customer',
            },
          },
        ],
      },
      ...pair('rating'),
      mediaText(prefix, 'bottom-oto', {
        image: '',
        show_offer_buttons: true,
        offer_accept_label: yes,
        offer_guarantee: '90 Day Money Back Guarantee',
        offer_decline_label: no,
        image_ratio: 'large',
        image_width: 38,
        image_position: 'left',
        background: '#F4F7F2',
        heading: 'One-Time-Only Special Offer',
        content: '<p>Regular price: <s>{compare_price}</s></p><p><strong>Your price {amount}</strong> each</p><p>Only Available For a Limited Time!</p>',
      }, { zone: 'offer' }),
    ];
    const card = sections.find(function (s) { return s.kind === 'checkout-offer-product'; });
    card.blocks.find(function (b) { return b.kind === 'price_breakdown'; }).settings.show_breakdown = false;
    card.blocks.find(function (b) { return b.kind === 'accept'; }).settings.show_subscription_option = false;
    return sections;
  }

  // Online Default Offer (lidj): Header → Progress → Static → Offer → Policy.
  // No Countdown. Upsell/Downsell share the tree; copy/discount differ by page type.
  function buildLiveDefaultOffer(prefix, downsell) {
    return [
      header(prefix, {
        hidden: false,
        show_confirmation_block: true,
        show_divider: true,
        logo_alignment: 'left',
      }),
      progress(prefix, {
        style: 'circles',
        order_label: 'Order confirmed',
        offer_label: 'Special offer',
        complete_label: 'Complete',
      }),
      {
        id: prefix + '-intro',
        kind: 'checkout-static-content',
        zone: 'progress',
        settings: {
          content_style: 'notice',
          icon: 'warning',
          text_alignment: 'center',
          background_color: '#FEF2F2',
          border_color: '#FFE7E7',
          heading: downsell ? 'Prefer something smaller?' : 'A little something for your first order',
          content: downsell
            ? '<p>Your order is confirmed. Add this lower-priced pick before you continue.</p>'
            : '<p>Add this exclusive offer without re-entering your payment or delivery details.</p>',
        },
      },
      product(prefix, downsell, {
        product_chrome: 'regular',
        card_layout: 'side',
        image_position: 'image_left',
        image_ratio: 'square',
        show_quantity: true,
        show_variant: true,
        show_rating: true,
        show_offer_panel: false,
        offer_pitch: '',
        offer_limit: '',
        trust_line: '',
        accept_text: 'Add to my order · {total_amount}',
        decline_text: downsell ? 'No thanks, complete my order' : 'No thanks, continue',
        button_background: '#282828',
        border_radius: 12,
        extra: {
          discount_type: 'percentage',
          discount_value: downsell ? 20 : 15,
          show_savings: true,
          show_compare_price: true,
          show_payment_note: true,
          card_background: '#FFFFFF',
        },
      }),
      policyLinks(prefix),
    ];
  }

  // Online Default Checkout: cores + optional Static/Trust present but hidden
  // (matches Variant A / Returning pattern; no experiment dynamic components).
  function buildLiveDefaultCheckout(prefix) {
    return [
      { id: prefix + '-header', kind: 'checkout-header' },
      { id: prefix + '-summary-bar', kind: 'checkout-order-summary-bar' },
      { id: prefix + '-express', kind: 'checkout-express' },
      { id: prefix + '-contact', kind: 'checkout-contact', settings: {
        email_placeholder: 'Email or mobile phone number',
      } },
      { id: prefix + '-shipinfo', kind: 'checkout-shipping-info' },
      { id: prefix + '-shipmethod', kind: 'checkout-shipping-method' },
      { id: prefix + '-payment', kind: 'checkout-payment' },
      { id: prefix + '-cta', kind: 'checkout-cta' },
      { id: prefix + '-summary', kind: 'checkout-order-summary', blocks: [
        { id: prefix + '-blk-lines', kind: 'cart-lines' },
        { id: prefix + '-blk-coupon', kind: 'coupon' },
        { id: prefix + '-blk-subtotal', kind: 'subtotal' },
        { id: prefix + '-blk-discount', kind: 'discount' },
        { id: prefix + '-blk-shipping', kind: 'shipping' },
        { id: prefix + '-blk-tax', kind: 'tax' },
        { id: prefix + '-blk-total', kind: 'total' },
      ] },
      { id: prefix + '-policy', kind: 'checkout-policy-links', settings: policy() },
      { id: prefix + '-static', kind: 'checkout-static-content', zone: 'contact', hidden: true, settings: {
        content_style: 'notice', icon: 'none', text_alignment: 'left',
        heading: 'Store notice', content: '<p>Optional checkout notice.</p>',
      } },
      { id: prefix + '-trust', kind: 'checkout-trust-badges', zone: 'payment', hidden: true },
    ];
  }

  function buildLiveDefaultThankYou(prefix) {
    return [
      { id: prefix + '-header', kind: 'checkout-header' },
      { id: prefix + '-status', kind: 'thankyou-order-status' },
      { id: prefix + '-details', kind: 'thankyou-order-details' },
      { id: prefix + '-continue', kind: 'thankyou-continue-shopping' },
      { id: prefix + '-contact', kind: 'thankyou-contact-us' },
      { id: prefix + '-summary', kind: 'checkout-order-summary', blocks: [
        { id: prefix + '-blk-lines', kind: 'cart-lines' },
        { id: prefix + '-blk-subtotal', kind: 'subtotal' },
        { id: prefix + '-blk-discount', kind: 'discount' },
        { id: prefix + '-blk-shipping', kind: 'shipping' },
        { id: prefix + '-blk-total', kind: 'total' },
      ] },
      { id: prefix + '-policy', kind: 'checkout-policy-links', settings: policy() },
    ];
  }

  // Online Defaults first; advanced Offer variants after (not presented as live Default).
  var LIBRARY = [
    {
      id: 'live-default-checkout',
      name: 'Default Checkout',
      listName: 'Default Checkout',
      tag: 'Online Default',
      family: 'default',
      pageTypes: ['checkout'],
      previewType: 'checkout',
      accent: '#2b62d6',
      layout: '2col',
      fidelity: 'live',
      cover: 'checkout-1',
      ord: 10,
      build: function (prefix) { return buildLiveDefaultCheckout(prefix); },
    },
    {
      id: 'live-default-offer',
      name: 'Default Offer',
      listName: 'Default Offer',
      tag: 'Online Default · Upsell & Downsell',
      family: 'default',
      pageTypes: ['upsell', 'downsell'],
      previewType: 'upsell',
      accent: '#704fc2',
      layout: 'solo',
      fidelity: 'live',
      cover: 'upsell-1',
      ord: 20,
      build: buildLiveDefaultOffer,
    },
    {
      id: 'live-default-thankyou',
      name: 'Default Thank You',
      listName: 'Default Thank You',
      tag: 'Online Default',
      family: 'default',
      pageTypes: ['thankyou'],
      previewType: 'thankyou',
      accent: '#16864f',
      layout: '2col',
      fidelity: 'live',
      cover: 'checkout-1',
      ord: 30,
      build: function (prefix) { return buildLiveDefaultThankYou(prefix); },
    },
    {
      id: 'lasso-tall',
      name: 'Tall Product Card',
      listName: 'Tall Product Card',
      tag: 'Advanced variant',
      family: 'advanced',
      pageTypes: ['upsell', 'downsell'],
      previewType: 'upsell',
      accent: '#2f6fed',
      layout: 'solo',
      fidelity: 'm5',
      cover: 'upsell-1',
      /* Lasso Unlayer body.contentWidth — measured 2026-03-30 (editor getDesign + design JSON) */
      contentWidth: 600,
      ord: 110,
      build: buildTall,
    },
    {
      id: 'lasso-small',
      name: 'Small Product Card',
      listName: 'Small Product Card',
      tag: 'Advanced variant',
      family: 'advanced',
      pageTypes: ['upsell', 'downsell'],
      previewType: 'upsell',
      accent: '#246b8e',
      layout: 'solo',
      fidelity: 'm1',
      cover: 'upsell-2',
      contentWidth: 960,
      ord: 120,
      build: buildSmall,
    },
    {
      id: 'lasso-vsl-one',
      name: 'VSL One',
      listName: 'VSL One',
      tag: 'Advanced variant',
      family: 'advanced',
      pageTypes: ['upsell', 'downsell'],
      previewType: 'upsell',
      accent: '#111827',
      layout: 'solo',
      fidelity: 'm2',
      cover: 'upsell-1',
      contentWidth: 760,
      ord: 130,
      build: buildVslOne,
    },
    {
      id: 'lasso-tsl-one',
      name: 'TSL One',
      listName: 'TSL One',
      tag: 'Advanced variant',
      family: 'advanced',
      pageTypes: ['upsell', 'downsell'],
      previewType: 'upsell',
      accent: '#704fc2',
      layout: 'solo',
      fidelity: 'm4',
      cover: 'upsell-2',
      contentWidth: 880,
      ord: 140,
      build: buildTslOne,
    },
    {
      id: 'lasso-tsl-two',
      name: 'TSL Two',
      listName: 'TSL Two',
      tag: 'Advanced variant',
      family: 'advanced',
      pageTypes: ['upsell', 'downsell'],
      previewType: 'upsell',
      accent: '#7b4bd0',
      layout: 'solo',
      fidelity: 'm4',
      cover: 'downsell-1',
      contentWidth: 760,
      ord: 150,
      build: buildTslTwo,
    },
    {
      id: 'lasso-bold-warning',
      name: 'Bold Warning',
      listName: 'Bold Warning',
      tag: 'Advanced variant',
      family: 'advanced',
      pageTypes: ['upsell', 'downsell'],
      previewType: 'upsell',
      accent: '#B91C1C',
      layout: 'solo',
      fidelity: 'm3',
      cover: 'downsell-2',
      contentWidth: 760,
      ord: 160,
      build: buildBoldWarning,
    },
    {
      id: 'lasso-classic',
      name: 'Classic',
      listName: 'Classic',
      tag: 'Advanced variant',
      family: 'advanced',
      pageTypes: ['upsell', 'downsell'],
      previewType: 'upsell',
      accent: '#047857',
      layout: 'solo',
      fidelity: 'm5',
      cover: 'upsell-1',
      contentWidth: 760,
      ord: 170,
      build: buildClassic,
    },
  ];

  function find(id) {
    for (var i = 0; i < LIBRARY.length; i++) if (LIBRARY[i].id === id) return LIBRARY[i];
    return null;
  }

  function matchesPageType(item, pageType) {
    var types = item.pageTypes || ['upsell', 'downsell'];
    return !pageType || pageType === 'all' || types.indexOf(pageType) >= 0;
  }

  function sectionsFor(id, pageType) {
    var item = find(id);
    if (!item) return null;
    var downsell = pageType === 'downsell';
    var prefix;
    if (item.id === 'live-default-checkout') prefix = 'ck-live';
    else if (item.id === 'live-default-thankyou') prefix = 'ty-live';
    else if (item.id === 'live-default-offer') prefix = downsell ? 'dn-live' : 'up-live';
    else prefix = (downsell ? 'dn-' : 'up-') + id.replace(/^lasso-/, '');
    if (item.family === 'default' && (item.id === 'live-default-checkout' || item.id === 'live-default-thankyou')) {
      return clone(item.build(prefix));
    }
    return clone(item.build(prefix, downsell));
  }

  function contentWidthFor(id) {
    var item = find(id);
    if (!item || item.contentWidth == null) return null;
    var n = Number(item.contentWidth);
    return (n > 0 && isFinite(n)) ? n : null;
  }

  function templateSetEntries(pageType) {
    return LIBRARY.filter(function (item) { return matchesPageType(item, pageType); }).map(function (item) {
      return {
        id: item.id,
        name: item.name,
        isDefault: item.family === 'default',
        library: true,
        fidelity: item.fidelity,
        family: item.family,
        contentWidth: item.contentWidth || null,
        sections: sectionsFor(item.id, pageType),
      };
    });
  }

  function metaList() {
    return LIBRARY.slice().sort(function (a, b) { return (a.ord || 999) - (b.ord || 999); }).map(function (item) {
      return {
        id: item.id,
        name: item.name,
        listName: item.listName || item.name,
        tag: item.tag,
        accent: item.accent,
        layout: item.layout,
        fidelity: item.fidelity,
        family: item.family || 'advanced',
        pageTypes: (item.pageTypes || ['upsell', 'downsell']).slice(),
        previewType: item.previewType || ((item.pageTypes || [])[0]) || 'upsell',
        cover: item.cover,
        status: 'Live',
        library: true,
        system: true,
        ord: item.ord == null ? 200 : item.ord,
      };
    });
  }

  global.BC_OFFER_LIBRARY = {
    // Review metadata is consumed by merchant surfaces only.
    prdLink: function (id, anchor) {
      return '<a class="bc-prd-ref i18n-skip" target="_blank" rel="noopener noreferrer" href="https://bestfulfill.feishu.cn/wiki/Qe5XwkD1XiCXA1k74DmcfBhTnOd#' +
        anchor + '" style="font:500 11px/1.4 sans-serif;margin-inline-start:6px">UD-' + id + '</a>';
    },
    items: LIBRARY,
    find: find,
    sectionsFor: sectionsFor,
    contentWidthFor: contentWidthFor,
    templateSetEntries: templateSetEntries,
    metaList: metaList,
    matchesPageType: matchesPageType,
    clone: clone,
  };
})(typeof window !== 'undefined' ? window : globalThis);
