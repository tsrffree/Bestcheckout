/* Shared single-product Upsell/Downsell template library (phase-1).
   Used by Theme Editor materialize and BestCheckout Pages › Templates. */
(function (global) {
  'use strict';

  function clone(v) {
    return JSON.parse(JSON.stringify(v));
  }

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
        // Live Order confirmation defaults; M1 only adds show_confirmation_block.
        logo_image: opts.logo_image || '',
        logo_text: opts.logo_text || '',
        logo_alignment: opts.logo_alignment || 'left',
        show_confirmation_block: opts.show_confirmation_block !== false,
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
        text_color: opts.text_color || '#121927',
        background_color: opts.background_color || '#FFFFFF',
      },
    };
  }

  function intro(prefix, downsell, text) {
    return {
      id: prefix + '-intro',
      kind: 'checkout-static-content',
      zone: 'progress',
      settings: {
        content_style: 'plain', icon: 'none', text_alignment: 'center',
        background_color: 'transparent', border_color: 'transparent',
        heading: text.heading || (downsell ? 'Before you go\u2026' : 'Your Product'),
        content: text.content || (downsell
          ? '<p>We don\u2019t want you to miss out — here\u2019s a smaller offer at our best one-time price.</p>'
          : '<p>No problem...</p>'),
      },
    };
  }

  /** Static content helper for offer seeds (reuse — no new section kind). */
  function staticSec(prefix, suffix, settings) {
    settings = settings || {};
    return {
      id: prefix + '-' + suffix,
      kind: 'checkout-static-content',
      zone: settings.zone || 'progress',
      settings: {
        content_style: settings.content_style || 'plain',
        icon: settings.icon != null ? settings.icon : 'none',
        text_alignment: settings.text_alignment || 'center',
        background_color: settings.background_color != null ? settings.background_color : 'transparent',
        border_color: settings.border_color != null ? settings.border_color : 'transparent',
        border_radius: settings.border_radius != null ? settings.border_radius : 8,
        text_color: settings.text_color || '#1F1F1F',
        heading: settings.heading || '',
        content: settings.content || '',
        link_text: settings.link_text || '',
        link_url: settings.link_url || '',
        custom_css: settings.custom_css || '',
      },
    };
  }

  var SEED_IMG = {
    hero: 'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=1100&q=80',
    side: 'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=900&q=80',
    product: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=800&q=80',
  };

  /** Media with text helper — Upsell/Downsell mid-copy (Left/Right + richtext/mark). */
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
        section_heading: section.section_heading || '',
        section_subheading: section.section_subheading || '',
        full_width: !!section.full_width,
        background: section.background || 'transparent',
      },
      blocks: [{
        id: prefix + '-' + suffix + '-img',
        kind: 'image',
        hidden: false,
        settings: {
          image: block.image || SEED_IMG.side,
          image_width: block.image_width != null ? block.image_width : 40,
          image_position: block.image_position || 'left',
          subheading: block.subheading || '',
          heading: block.heading || '',
          content: block.content || '',
          button_text: block.button_text || '',
          button_url: block.button_url || '',
          button_style: block.button_style || 'primary',
        },
      }],
    };
  }

  function product(prefix, downsell, opts) {
    opts = opts || {};
    // Phase-1 templates share the same product intent → Best sellers from the shop
    // catalog (OFFER_MOCKS.catalog / SAMPLE.products). Use specific only when a
    // template needs a curated SKU set that bestsellers cannot express.
    return {
      id: prefix + '-product',
      kind: 'checkout-offer-product',
      settings: Object.assign({
        recommendation_rule: 'best_sellers',
        specific_products: [],
        maximum_products: 1,
        fill_default_products: false,
        default_products: [],
        card_layout: opts.card_layout || 'stacked',
        layout: 'list',
        multi_display: 'list',
        image_ratio: opts.image_ratio || 'square',
        image_size: opts.image_size == null ? 100 : opts.image_size,
        show_quantity: opts.show_quantity !== false,
        show_variant: opts.show_variant !== false,
        show_rating: false,
        show_shipping: opts.show_shipping !== false,
        discount_type: 'percentage',
        discount_value: 15,
        show_compare_price: true,
        // Pitch stays generic — title/price/media come from the resolved catalog product.
        offer_pitch: opts.offer_pitch || 'Add this exclusive upgrade to your order',
        offer_limit: opts.offer_limit || '(limited time only!)',
        trust_line: opts.trust_line || 'ONE TIME FEE - NO SUBSCRIPTION - FREE SHIPPING',
        accept_text: opts.accept_text || (downsell ? 'Yes! Add This Offer · {amount}' : 'Yes! Upgrade My Order!'),
        decline_text: opts.decline_text || (downsell ? 'No thanks, complete my order' : 'No thanks, I\'ll pass'),
        decline_button_type: 'plain',
        show_payment_note: opts.show_payment_note !== false,
        card_background: '#FFFFFF',
        border_radius: opts.border_radius == null ? 12 : opts.border_radius,
      }, opts.extra || {}),
    };
  }

  function policyLinks(prefix) {
    return { id: prefix + '-policy', kind: 'checkout-policy-links', settings: policy() };
  }

  /** Tall Product Card — M5 refine (reuse only; leaf logo asset still placeholder). */
  function buildTall(prefix, downsell) {
    return [
      header(prefix, {
        hidden: false,
        show_confirmation_block: false,
        logo_alignment: 'center',
        logo_text: 'Store',
      }),
      progress(prefix, {
        style: 'chevron',
        step_count: 3,
        current_step: 2,
        order_label: 'Order Approved',
        offer_label: 'Customize Order',
        complete_label: 'Final Confirmation',
        active_color: '#14B8A6',
        inactive_color: '#E5E7EB',
        text_color: '#FFFFFF',
        background_color: '#FFFFFF',
      }),
      intro(prefix, downsell, {
        heading: downsell ? 'Wait — one more option' : 'Your Product',
        content: downsell
          ? '<p>Before you go, take this smaller offer at our best one-time price.</p>'
          : '<p>No problem...</p>',
      }),
      product(prefix, downsell, {
        card_layout: 'stacked',
        image_size: 100,
        image_ratio: 'portrait',
        show_variant: false,
        show_quantity: true,
        offer_pitch: downsell ? 'Add this exclusive upgrade to your order' : 'Add this exclusive upgrade to your order',
        offer_limit: '(limited time only!)',
        trust_line: 'ONE TIME FEE - NO SUBSCRIPTION - FREE SHIPPING',
        accept_text: downsell ? 'Yes! Add This Offer · {amount}' : 'Yes! Upgrade My Order!',
        decline_text: downsell ? 'No thanks, complete my order' : 'No thanks, I\'ll pass',
      }),
      policyLinks(prefix),
    ];
  }

  /** Small Product Card — M1 T2. */
  function buildSmall(prefix, downsell) {
    return [
      header(prefix, { hidden: true, show_confirmation_block: false, logo_alignment: 'center' }),
      progress(prefix, { hidden: true, style: 'chevron' }),
      intro(prefix, downsell, {
        heading: downsell ? 'One time offer!' : 'One time offer!',
        content: '<p>Get your product on a discounted price!</p>',
      }),
      product(prefix, downsell, {
        card_layout: 'side',
        image_size: 70,
        image_ratio: 'square',
        offer_pitch: 'Upgrade your order with this add-on',
        offer_limit: 'Limited to 1 per customer',
        trust_line: '100% Money-Back Guarantee',
        accept_text: downsell ? 'ADD TO MY ORDER' : 'ADD TO MY ORDER',
        decline_text: downsell ? 'NO, THANKS' : 'NO, THANKS',
      }),
      policyLinks(prefix),
    ];
  }

  /** VSL One — M2 close: pink back-button notice + headline + Offer video + VIP/product. */
  function buildVslOne(prefix, downsell) {
    return [
      header(prefix, { hidden: true, show_confirmation_block: false, logo_alignment: 'center' }),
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
        content_style: 'notice',
        icon: 'none',
        text_alignment: 'center',
        background_color: '#F3F4F6',
        border_color: '#E5E7EB',
        text_color: '#4B5563',
        border_radius: 999,
        heading: '',
        content: downsell
          ? '<p style="font-weight:600;margin:0;font-size:12px">Option 3 of 3 to Customize Your Order</p>'
          : '<p style="font-weight:600;margin:0;font-size:12px">Option 2 of 3 to Customize Your Order</p>',
        custom_css: '.cksc-box{justify-content:center;padding:6px 14px;display:inline-flex}.cksc{text-align:center}.cksc-text{opacity:1}',
      }),
      staticSec(prefix, 'vsl-headline', {
        content_style: 'plain',
        icon: 'none',
        text_alignment: 'center',
        text_color: '#111827',
        heading: '',
        content: downsell
          ? '<p style="font-size:28px;line-height:1.25;font-weight:700;margin:0">One More Thing You Will <mark style="background:transparent;color:#E11D48;padding:0">Love</mark> About This Offer <span style="font-weight:600">(Watch the Video)</span></p>'
          : '<p style="font-size:28px;line-height:1.25;font-weight:700;margin:0">There Is One Thing You Are Going to <mark style="background:transparent;color:#E11D48;padding:0">Love</mark> About Your New Purchase <span style="font-weight:600">(Watch the Video)</span></p>',
        custom_css: '.cksc-plain .cksc-text{font-size:inherit;line-height:inherit;opacity:1}',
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
      staticSec(prefix, 'vip-label', {
        content_style: 'notice',
        icon: 'none',
        text_alignment: 'center',
        background_color: '#EFF6FF',
        border_color: '#93C5FD',
        text_color: '#1E3A8A',
        border_radius: 10,
        heading: downsell ? 'VIP LAST-CHANCE CHECK' : 'VIP PRODUCT VERIFICATION',
        content: downsell
          ? '<p>Confirm this smaller add-on before your order is finalized.</p>'
          : '<p>Verify the exclusive add-on below before continuing to final confirmation.</p>',
      }),
      product(prefix, downsell, {
        card_layout: 'stacked',
        offer_pitch: downsell ? 'Add this smaller upgrade while it is still available' : 'Add this exclusive upgrade to your order',
        offer_limit: '(limited time only!)',
        trust_line: 'ONE TIME FEE - NO SUBSCRIPTION - FREE SHIPPING',
      }),
      policyLinks(prefix),
    ];
  }

  /** TSL One — M4 close: back notice + hero copy/mark + Media with text + checklist + Offer. */
  function buildTslOne(prefix, downsell) {
    return [
      header(prefix, { hidden: true, show_confirmation_block: false, logo_alignment: 'center' }),
      progress(prefix, {
        style: 'chevron',
        step_count: 3,
        current_step: 2,
        order_label: 'Order Approved',
        offer_label: 'Customize Order',
        complete_label: 'Final Confirmation',
        active_color: '#16A34A',
        inactive_color: '#E5E7EB',
        text_color: '#FFFFFF',
        background_color: '#FFFFFF',
      }),
      staticSec(prefix, 'back-notice', {
        content_style: 'plain',
        icon: 'none',
        text_alignment: 'center',
        text_color: '#111827',
        heading: '',
        content: '<p style="font-weight:700;margin:0">Do not hit your back button as you might accidentally place a double order.</p>',
        custom_css: '.cksc-plain .cksc-text{font-size:14px;line-height:1.4;opacity:1}',
      }),
      mediaText(prefix, 'hero', {
        image: SEED_IMG.hero,
        image_width: 55,
        image_position: 'left',
        heading: '',
        content: '',
        button_text: '',
      }, { spacing: 'none' }),
      staticSec(prefix, 'hero-copy', {
        content_style: 'plain',
        icon: 'none',
        text_alignment: 'center',
        text_color: '#111827',
        heading: downsell ? 'One Last Add-On Before You Go' : 'The Collection Snowboard: Oxygen',
        content: downsell
          ? '<p>Customers who take this smaller add-on still report <mark style="background:#FFE566;padding:0 2px">noticeably better results</mark>.</p>'
          : '<p>This exclusive one-time upgrade is for customers who want <mark style="background:#FFE566;padding:0 2px">noticeably better results</mark> with their new purchase.</p>',
        custom_css: '.cksc-plain .cksc-head{font-size:28px;font-weight:700;text-align:center}.cksc-plain .cksc-text{font-size:15px;line-height:1.55;opacity:1;text-align:center}',
      }),
      mediaText(prefix, 'mid-copy', {
        image: SEED_IMG.product,
        image_width: 38,
        image_position: 'left',
        heading: downsell ? 'Why this smaller upgrade' : 'The Collection Snowboard: Oxygen',
        content: '<p>Pair it with your order for <mark style="background:#FFE566;padding:0 2px">premium quality and lasting results</mark>.</p>',
        button_text: '',
      }),
      staticSec(prefix, 'checklist', {
        content_style: 'plain',
        icon: 'none',
        text_alignment: 'left',
        text_color: '#111827',
        heading: '',
        content: '<p>✓ <strong>Premium Quality</strong> Materials &amp; Ingredients<br>✓ <strong>Fast Results</strong> Noticeable Improvement<br>✓ <strong>Satisfaction</strong> Guaranteed or Money Back<br>✓ <strong>Free Shipping</strong> Included With Your Order<br>✓ <strong>Limited Time</strong> Special Offer Price<br>✓ <strong>Recommended</strong> By Our Customers</p>',
        custom_css: '.cksc-plain .cksc-text{font-size:15px;line-height:1.7;opacity:1}',
      }),
      staticSec(prefix, 'cta-hint', {
        content_style: 'plain',
        icon: 'none',
        text_alignment: 'center',
        text_color: '#DC2626',
        heading: '',
        content: '<p style="font-weight:700;margin:0">Click the “Yes, Upgrade My Order” button below</p>',
        custom_css: '.cksc-plain .cksc-text{font-size:15px;opacity:1}',
      }),
      product(prefix, downsell, {
        card_layout: 'stacked',
        image_size: 100,
        show_variant: false,
        show_quantity: false,
        offer_pitch: '',
        offer_limit: '',
        trust_line: '90 DAY MONEY BACK GUARANTEE',
        accept_text: 'YES! UPGRADE MY ORDER!',
        decline_text: 'No thank you… I\'m declining this offer. I fully understand this may be my only chance at securing this offer at this price.',
        extra: { show_payment_note: false },
      }),
      policyLinks(prefix),
    ];
  }

  /** TSL Two — M4 close: WAIT pill + red-accent headline + hero + copy + Offer. */
  function buildTslTwo(prefix, downsell) {
    return [
      header(prefix, { hidden: true, show_confirmation_block: false, logo_alignment: 'center' }),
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
      staticSec(prefix, 'wait-pill', {
        content_style: 'notice',
        icon: 'none',
        text_alignment: 'center',
        background_color: '#DBEAFE',
        border_color: '#93C5FD',
        text_color: '#1E3A8A',
        border_radius: 24,
        heading: '',
        content: '<p style="font-weight:700;margin:0">WAIT! You\'re Not Done Yet...</p>',
        custom_css: '.cksc-box{justify-content:center;padding:8px 16px}.cksc-text{opacity:1}',
      }),
      staticSec(prefix, 'almost', {
        content_style: 'plain',
        icon: 'none',
        text_alignment: 'center',
        text_color: '#111827',
        heading: '',
        content: downsell
          ? '<p style="font-size:26px;line-height:1.25;font-weight:700;margin:0">Your Order Is Almost Complete — <mark style="background:transparent;color:#DC2626;padding:0">Don\'t Miss This</mark> ⚠️</p>'
          : '<p style="font-size:26px;line-height:1.25;font-weight:700;margin:0">Your Order Is Almost Complete — <mark style="background:transparent;color:#DC2626;padding:0">Don\'t Miss This</mark> ⚠️</p>',
        custom_css: '.cksc-plain .cksc-text{font-size:inherit;line-height:inherit;opacity:1}',
      }),
      mediaText(prefix, 'hero', {
        image: SEED_IMG.hero,
        image_width: 58,
        image_position: 'left',
        heading: '',
        content: '',
        button_text: '',
      }, { spacing: 'none' }),
      staticSec(prefix, 'congrats', {
        content_style: 'plain',
        icon: 'none',
        text_alignment: 'left',
        text_color: '#111827',
        heading: 'Congratulations on your purchase! 🎉',
        content: downsell
          ? '<p>You’re about to experience amazing results. Before we finish, there’s one smaller upgrade worth adding.</p>'
          : '<p>You’re about to experience amazing results. But before we finish processing your order, there’s one upgrade customers swear by.</p>',
      }),
      product(prefix, downsell, {
        card_layout: 'stacked',
        offer_pitch: 'Complete your order with this exclusive add-on',
        offer_limit: '',
        trust_line: 'Secure one-click upgrade',
      }),
      policyLinks(prefix),
    ];
  }

  /** Bold Warning — M3 close: urgency banner (WARNING + WAIT) + proof/scarcity Static + Offer. */
  function buildBoldWarning(prefix, downsell) {
    return [
      header(prefix, { hidden: true, show_confirmation_block: false, logo_alignment: 'center' }),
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
        content_style: 'plain',
        icon: 'none',
        text_alignment: 'center',
        text_color: '#DC2626',
        heading: '',
        content: downsell
          ? '<p style="font-size:22px;font-weight:800;margin:0;letter-spacing:.02em">WARNING: Last Chance — Protect Your Order ⚠️</p>'
          : '<p style="font-size:22px;font-weight:800;margin:0;letter-spacing:.02em">WARNING: Don’t Skip This Step — Protect Your Investment ⚠️</p>',
        custom_css: '.cksc-plain .cksc-text{font-size:inherit;line-height:inherit;opacity:1}',
      }),
      staticSec(prefix, 'wait-pill', {
        content_style: 'notice',
        icon: 'none',
        text_alignment: 'center',
        background_color: '#2563EB',
        border_color: '#1D4ED8',
        text_color: '#FFFFFF',
        border_radius: 24,
        heading: '',
        content: downsell
          ? '<p style="font-weight:700;margin:0">WAIT! Your Order Is Still Incomplete</p>'
          : '<p style="font-weight:700;margin:0">WAIT! Your Order Is Not Complete Yet</p>',
        custom_css: '.cksc-box{justify-content:center;padding:10px 18px}.cksc-text{opacity:1;font-size:14px}',
      }),
      staticSec(prefix, 'warn-sub', {
        content_style: 'plain',
        icon: 'none',
        text_alignment: 'center',
        text_color: '#111827',
        heading: '',
        content: downsell
          ? '<p>Here’s why customers who take this smaller add-on see better results</p>'
          : '<p>Here’s Why Customers Who Add This Upgrade See Better Results</p>',
      }),
      mediaText(prefix, 'hero', {
        image: SEED_IMG.hero,
        image_width: 55,
        image_position: 'left',
        heading: '',
        content: '',
        button_text: '',
      }, { spacing: 'none' }),
      staticSec(prefix, 'congrats', {
        content_style: 'notice',
        icon: 'check',
        text_alignment: 'left',
        background_color: '#ECFDF5',
        border_color: '#86EFAC',
        text_color: '#14532D',
        border_radius: 10,
        heading: '🎉 Congratulations on Your Purchase! 🎉',
        content: '<p>✓ Maximize results with this add-on<br>✓ Premium quality you can trust<br>✓ Satisfaction guaranteed</p>',
      }),
      staticSec(prefix, 'scarcity', {
        content_style: 'notice',
        icon: 'warning',
        text_alignment: 'left',
        background_color: '#FEF2F2',
        border_color: '#FCA5A5',
        text_color: '#7F1D1D',
        border_radius: 10,
        heading: 'Don’t Miss This One-Time Offer',
        content: downsell
          ? '<p>× This smaller price may not return<br>× Stock is limited for this checkout window<br>× Leaving now forfeits the discount</p>'
          : '<p>× Paying full price later<br>× This exclusive discount will not be available again<br>× Limited stock for this offer window</p>',
      }),
      product(prefix, downsell, {
        card_layout: 'side',
        image_size: 42,
        offer_pitch: downsell ? 'Add this final offer to your order' : 'Add this upgrade to your order',
        offer_limit: 'One-time checkout price',
        trust_line: '90-Day Guarantee · Free shipping',
        accept_text: 'Yes! Add to Order!',
        decline_text: 'No thank you, I understand this may be my only chance to get this price.',
      }),
      policyLinks(prefix),
    ];
  }

  /**
   * Classic — M5 structure close via reuse (Static / Media with text / Trustpilot / one Offer).
   * Blocked without NEW shared config (recorded for PM): Trustpilot histogram layout,
   * Offer CTA-lite chrome, pitch {title}/{amount} tokens, trust_line between Yes/No,
   * second Offer section (offer-product is singleton core).
   */
  function buildClassic(prefix, downsell) {
    return [
      header(prefix, {
        hidden: false,
        show_confirmation_block: false,
        logo_alignment: 'center',
        logo_text: 'Store Logo',
      }),
      progress(prefix, {
        style: 'chevron',
        step_count: 2,
        current_step: 2,
        order_label: 'ORDER RECEIVED',
        offer_label: 'CUSTOMIZE ORDER',
        complete_label: 'Final Confirmation',
        active_color: '#047857',
        inactive_color: '#E5E7EB',
        text_color: '#FFFFFF',
        background_color: '#FFFFFF',
      }),
      staticSec(prefix, 'qualified', {
        content_style: 'notice',
        icon: 'none',
        text_alignment: 'center',
        background_color: '#ECFDF5',
        border_color: '#A7F3D0',
        text_color: '#065F46',
        border_radius: 6,
        heading: '',
        content: '<p style="font-weight:700;margin:0">Congratulations! YOU HAVE QUALIFIED FOR A SPECIAL OFFER!</p>',
        custom_css: '.cksc-text{opacity:1;font-size:13px}',
      }),
      staticSec(prefix, 'wait-head', {
        content_style: 'plain',
        icon: 'none',
        text_alignment: 'center',
        text_color: '#DC2626',
        heading: '',
        content: '<p style="font-size:30px;line-height:1.2;font-weight:800;margin:0">Wait... Your Order Is Not Complete!</p>',
        custom_css: '.cksc-plain .cksc-text{font-size:inherit;line-height:inherit;opacity:1}',
      }),
      product(prefix, downsell, {
        card_layout: 'side',
        image_size: 46,
        show_variant: false,
        show_quantity: false,
        offer_pitch: 'One-Time-Only Special Offer',
        offer_limit: 'Regular price struck through in the card · your price shown live',
        trust_line: '90 Day Money Back Guarantee',
        accept_text: 'Yes, Add To Order',
        decline_text: 'No, I don\'t like this offer',
        extra: { show_payment_note: false },
      }),
      // Below Offer: must use zone "offer" (progress zone always paints above the product card).
      staticSec(prefix, 'shipping-boost', {
        zone: 'offer',
        content_style: 'notice',
        icon: 'truck',
        text_alignment: 'center',
        background_color: '#ECFDF5',
        border_color: '#6EE7B7',
        text_color: '#065F46',
        border_radius: 8,
        heading: '',
        content: '<p style="font-weight:700;margin:0">ADDITIONAL 0% OFF PLUS FREE SHIPPING!</p>',
        custom_css: '.cksc-box{justify-content:center}.cksc-text{opacity:1}',
      }),
      mediaText(prefix, 'why-more', {
        image: SEED_IMG.product,
        image_width: 42,
        image_position: 'left',
        heading: 'Why Buy More?',
        content: '<p>Stock up while this checkout-only price is unlocked. Customers who add a second unit keep results consistent longer.</p>',
        button_text: 'Yes, Add To Order',
        button_url: '#',
        button_style: 'primary',
      }, { zone: 'offer' }),
      staticSec(prefix, 'special', {
        zone: 'offer',
        content_style: 'plain',
        icon: 'none',
        text_alignment: 'left',
        text_color: '#111827',
        heading: 'What Makes This Offer So Special?',
        content: '<p>✓ Strengthens everyday performance<br>✓ Simple to use with your order<br>✓ Premium materials<br>✓ Easy to keep on hand<br>✓ Backed by our guarantee</p>',
      }),
      {
        id: prefix + '-social',
        kind: 'checkout-trustpilot',
        zone: 'offer',
        settings: {
          rating_label: '4.9 Average · 200,000+ Happy Customers',
          overall_rating: 4.9,
          show_trustpilot: true,
          trustpilot_text: 'Trustpilot',
          background_color: '#FFFFFF',
          border_color: '#E5E7EB',
          border_radius: 10,
        },
        blocks: [
          { id: prefix + '-social-r1', kind: 'review', hidden: false, settings: { star_rating: 5, review_title: 'Worth adding', review_content: 'Took the offer during checkout and it arrived with my order. Quality is excellent.', reviewer_name: 'Alex P.', review_date: 'May 2026', verified_text: 'Verified customer' } },
          { id: prefix + '-social-r2', kind: 'review', hidden: false, settings: { star_rating: 5, review_title: 'Fast and easy', review_content: 'One-click upgrade, no re-entering payment. Would do it again.', reviewer_name: 'Jordan K.', review_date: 'Apr 2026', verified_text: 'Verified customer' } },
        ],
      },
      mediaText(prefix, 'bottom-oto', {
        image: SEED_IMG.side,
        image_width: 40,
        image_position: 'left',
        heading: 'One-Time-Only Special Offer',
        content: '<p>Lock this price before you leave — it will not appear on the storefront later.</p>',
        button_text: 'Yes, Add To Order',
        button_url: '#',
        button_style: 'primary',
      }, { zone: 'offer' }),
      policyLinks(prefix),
    ];
  }

  // Online Default Offer (lidj): Header → Progress → Static → Offer → Policy.
  // No Countdown. Upsell/Downsell share the tree; copy/discount differ by page type.
  function buildLiveDefaultOffer(prefix, downsell) {
    return [
      header(prefix, {
        hidden: false,
        show_confirmation_block: true,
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
      {
        id: prefix + '-product',
        kind: 'checkout-offer-product',
        settings: {
          recommendation_rule: 'best_sellers',
          specific_products: [],
          maximum_products: 4,
          fill_default_products: false,
          default_products: [],
          card_layout: 'side',
          layout: 'list',
          multi_display: 'list',
          image_position: 'image_left',
          image_ratio: 'square',
          show_quantity: true,
          show_variant: true,
          show_rating: true,
          show_savings: true,
          show_compare_price: true,
          show_shipping: true,
          discount_type: 'percentage',
          discount_value: downsell ? 20 : 15,
          offer_pitch: '',
          offer_limit: '',
          trust_line: '',
          accept_text: 'Add to my order · {amount}',
          decline_text: downsell ? 'No thanks, complete my order' : 'No thanks, continue',
          show_payment_note: true,
          payment_note: 'Uses the payment method from your completed checkout',
          card_background: '#FFFFFF',
          border_radius: 12,
          button_background: '#282828',
        },
      },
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

  function templateSetEntries(pageType) {
    return LIBRARY.filter(function (item) { return matchesPageType(item, pageType); }).map(function (item) {
      return {
        id: item.id,
        name: item.name,
        isDefault: item.family === 'default',
        library: true,
        fidelity: item.fidelity,
        family: item.family,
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
    items: LIBRARY,
    find: find,
    sectionsFor: sectionsFor,
    templateSetEntries: templateSetEntries,
    metaList: metaList,
    matchesPageType: matchesPageType,
    clone: clone,
  };
})(typeof window !== 'undefined' ? window : globalThis);
