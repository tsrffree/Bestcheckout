/* Checkout · Countdown — Checkout keeps Text / Clock / Progress blocks.
   Upsell / Downsell: flat Upsell.com Timer checklist (no block tree). */
(function () {
  if (!window.OS) return;
  const { esc } = OS;

  const BG = {
    subdued: '#F6F6F7', base: '#FFFFFF', transparent: 'transparent',
    critical: '#FEF2F2', success: '#F1F8F5',
    blue: '#2C6ECB', red: '#D72C0D', green: '#008060', yellow: '#B98900', gray: '#6D7175', white: '#FFFFFF',
  };
  const FG = {
    base: '#202223', subdued: '#6D7175', critical: '#D72C0D', success: '#008060',
    on_solid: '#FFFFFF',
  };
  const BORDER = { base: '#E3E3E3', subdued: '#EBEBEB', transparent: 'transparent' };
  const RADIUS = { none: 0, small: 4, base: 8, large: 12 };

  /* Live BestCheckout alert-bar look (开箱默认). Direct hex pickers — no named color cards. */
  const LIVE_ALERT = { bg: '#FEF2F2', fg: '#7F1D1D', border: '#FFE7E7', radius: 12 };

  const ICONS = {
    warning: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
    clock: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    fire: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" stroke="none"><path d="M12 2s5 4 5 9a5 5 0 0 1-10 0c0-1.3.5-2.4 1-3 .2 1 .8 1.7 1.6 1.7.9 0 1.4-.7 1.4-1.7 0-2-1.5-3.5-1.5-3.5S12 4 12 2z"/></svg>',
    check: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>',
    truck: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="1" y="3" width="15" height="13"/><path d="M16 8h4l3 3v5h-7z"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>',
    none: '',
  };

  function isOfferCtx(ctx) {
    return !!(ctx && (ctx.isOffer || ctx.checkoutPage === 'upsell' || ctx.checkoutPage === 'downsell'));
  }
  function isCheckoutCtx(ctx) {
    return !!(ctx && ctx.checkoutPage === 'checkout');
  }

  function durationSeconds(s) {
    const d = Math.max(0, +s.duration_days || 0);
    const h = Math.max(0, +s.duration_hours || 0);
    const m = Math.max(0, +(s.duration_minutes != null ? s.duration_minutes : s.duration) || 0);
    const sec = Math.max(0, +s.duration_seconds || 0);
    return Math.max(1, d * 86400 + h * 3600 + m * 60 + sec);
  }

  function partsFromSec(total) {
    total = Math.max(0, total | 0);
    const days = Math.floor(total / 86400);
    const hours = Math.floor((total % 86400) / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    const seconds = total % 60;
    return { days, hours, minutes, seconds };
  }

  function pad(n) { return String(n).padStart(2, '0'); }

  function findBlock(blocks, kind) {
    return (blocks || []).find((b) => b.kind === kind && !b.hidden) || null;
  }

  function blockSettings(blocks, kind, fallback) {
    const b = findBlock(blocks, kind);
    return Object.assign({}, fallback || {}, (b && b.settings) || {});
  }

  function unitsFor(total) {
    const p = partsFromSec(total);
    const units = [];
    if (p.days > 0) units.push('days');
    if (p.days > 0 || p.hours > 0) units.push('hours');
    units.push('minutes', 'seconds');
    return units;
  }

  function formatSimpleRemain(remain, total) {
    const p = partsFromSec(remain);
    const u = unitsFor(total);
    if (u.indexOf('days') >= 0) return pad(p.days) + ':' + pad(p.hours) + ':' + pad(p.minutes) + ':' + pad(p.seconds);
    if (u.indexOf('hours') >= 0) return pad(p.hours) + ':' + pad(p.minutes) + ':' + pad(p.seconds);
    return pad(p.minutes) + ':' + pad(p.seconds);
  }

  /* Upsell/Downsell banner: `2 Days 03:04:05` / `1 Day 03:04:05`; under 1 day drop the day unit. */
  const offerLabelDefaults = { days: 'Days', hours: 'Hours', minutes: 'Minutes', seconds: 'Seconds' };
  function offerLabel(unit, value) {
    return value == null || !String(value).trim() ? offerLabelDefaults[unit] : String(value);
  }

  const previewDeadlines = new WeakMap();
  const offerLabelsVisible = (s, ctx) => !isOfferCtx(ctx) || !!s.offer_unit_labels;

  function offerUnitGroups(s, remain) {
    const parts = partsFromSec(remain);
    return '<span class="ckcd-offer-time ckcd-offer-groups">' + ['days', 'hours', 'minutes', 'seconds'].map(unit =>
      '<span class="ckcd-offer-group" data-offer-unit="' + unit + '"' + (unit === 'days' && !parts.days ? ' hidden' : '') + '>' +
      '<b>' + pad(parts[unit]) + '</b><small>' + esc(offerLabel(unit, s['label_' + unit])) + '</small></span>'
    ).join('') + '</span>';
  }

  function formatOfferBannerRemain(remain, total, dayLabel) {
    const p = partsFromSec(remain);
    const u = unitsFor(total);
    const clock = (u.indexOf('days') >= 0 || u.indexOf('hours') >= 0)
      ? pad(p.hours) + ':' + pad(p.minutes) + ':' + pad(p.seconds)
      : pad(p.minutes) + ':' + pad(p.seconds);
    if (u.indexOf('days') >= 0 && p.days > 0) {
      return p.days + ' ' + (p.days === 1 && dayLabel === 'Days' ? 'Day' : dayLabel) + ' ' + clock;
    }
    return clock;
  }

  function resolveHex(val, fallback) {
    if (val == null || val === '') return fallback;
    if (typeof val === 'string' && (val.charAt(0) === '#' || val === 'transparent')) return val;
    if (val === 'alert' || val === 'critical') return LIVE_ALERT.bg;
    if (val === 'custom') return fallback;
    if (BG[val] != null) return BG[val];
    return fallback;
  }

  function offerColors(s, kind) {
    const settings = s || {};
    if (kind === 'expired') {
      /* Prefer direct pickers; map legacy named cards (red/blue/…) via BG. */
      let bg = settings.expired_bg_color;
      if (bg === 'custom') bg = settings.expired_custom_bg;
      bg = resolveHex(bg, settings.expired_custom_bg || '#D72C0D');
      const fg = settings.expired_custom_fg || settings.expired_text_color || '#FFFFFF';
      const border = resolveHex(
        settings.expired_border_color,
        bg === 'transparent' ? 'transparent' : bg
      );
      return { bg: bg, fg: fg, border: border };
    }
    return {
      bg: resolveHex(settings.background_color, LIVE_ALERT.bg),
      fg: settings.text_color || LIVE_ALERT.fg,
      border: resolveHex(settings.border_color, LIVE_ALERT.border),
    };
  }

  function normalizeTextPos(layout, pos) {
    if (layout === 'vertical') {
      return (pos === 'below' || pos === 'right') ? 'below' : 'above';
    }
    return (pos === 'right' || pos === 'below') ? 'right' : 'left';
  }

  function textPosOptions(layout) {
    if (layout === 'vertical') {
      return [
        { value: 'above', label: 'Above timer' },
        { value: 'below', label: 'Below timer' },
      ];
    }
    return [
      { value: 'left', label: 'Left to timer' },
      { value: 'right', label: 'Right to timer' },
    ];
  }

  OS.register('checkout-countdown', {
    name: 'Countdown', icon: 'layers', align: 'update',
    offerFlat: true,
    schema: [
      /* Offer: no tip card — panel head border is the first divider (Upsell.com Timer). */
      {
        info: 'Text, clock frames, and an optional progress bar. Preview only; does not change offer validity.',
        visibleWhen: (_s, ctx) => isCheckoutCtx(ctx),
      },

      { sub: 'Timer settings', align: 'update' },
      {
        key: 'start_timer', label: 'Reset timer', control: 'select', default: 'every_load', align: 'update',
        options: [
          { value: 'once_per_session', label: 'Once per session' },
          { value: 'every_load', label: 'On every page load' },
        ],
      },
      /* When timer runs out (next page / remove discount) ties to purchase flows — out of scope this version. */
      {
        key: 'timer_scope', label: 'Timer applies to', control: 'select', default: 'all_widgets', align: 'update',
        visibleWhen: (_s, ctx) => isCheckoutCtx(ctx),
        options: [
          { value: 'all_widgets', label: 'All widgets on this page' },
          { value: 'this_widget', label: 'This widget only' },
        ],
      },
      /* Live BestCheckout: Icon sits near the top (not only under Design). */
      {
        key: 'icon', label: 'Icon', control: 'select', default: 'warning', align: 'update', refreshPanel: true,
        visibleWhen: (_s, ctx) => isOfferCtx(ctx),
        options: [
          { value: 'warning', label: 'Warning' },
          { value: 'clock', label: 'Clock' },
          { value: 'fire', label: 'High demand' },
          { value: 'truck', label: 'Truck' },
          { value: 'check', label: 'Check' },
          { value: 'custom', label: 'Custom image' },
          { value: 'none', label: 'None' },
        ],
      },
      {
        key: 'custom_icon', label: 'Custom icon', control: 'image', default: '', align: 'update',
        visibleWhen: (s, ctx) => isOfferCtx(ctx) && s.icon === 'custom',
      },

      { sub: 'Duration', align: 'new' },
      {
        key: 'count_mode', label: 'Count', control: 'select', default: 'remaining', align: 'update',
        visibleWhen: (_s, ctx) => isCheckoutCtx(ctx),
        options: [
          { value: 'remaining', label: 'Time remaining' },
          { value: 'elapsed', label: 'Time elapsed' },
        ],
      },
      { key: 'duration_days', label: 'Days', control: 'number', default: 0, min: 0, max: 30, align: 'new', layout: 'grid2', grid: 'duration' },
      { key: 'duration_hours', label: 'Hours', control: 'number', default: 0, min: 0, max: 23, align: 'new', layout: 'grid2', grid: 'duration' },
      { key: 'duration_minutes', label: 'Minutes', control: 'number', default: 10, min: 0, max: 59, align: 'new', layout: 'grid2', grid: 'duration' },
      { key: 'duration_seconds', label: 'Seconds', control: 'number', default: 0, min: 0, max: 59, align: 'new', layout: 'grid2', grid: 'duration' },

      { sub: 'Text', align: 'new' },
      { key: 'timer_text', label: 'Timer text', control: 'text', default: 'Offer expires in:', align: 'new' },

      { sub: 'Timer labels', align: 'new' },
      { info: 'A blank label uses its preset text.', visibleWhen: (_s, ctx) => isOfferCtx(ctx) },
      { key: 'offer_unit_labels', label: 'Show time unit labels', control: 'toggle', default: false, refreshPanel: true, visibleWhen: (_s, ctx) => isOfferCtx(ctx) },
      { key: 'label_days', label: 'Days label', control: 'text', default: 'Days', placeholder: 'Days', hidePlaceholder: (_s, ctx) => isOfferCtx(ctx), align: 'new', layout: 'grid2', grid: 'labels' },
      { key: 'label_hours', label: 'Hours label', control: 'text', default: 'Hours', placeholder: 'Hours', hidePlaceholder: (_s, ctx) => isOfferCtx(ctx), align: 'new', layout: 'grid2', grid: 'labels', visibleWhen: offerLabelsVisible },
      { key: 'label_minutes', label: 'Minutes label', control: 'text', default: 'Minutes', placeholder: 'Minutes', hidePlaceholder: (_s, ctx) => isOfferCtx(ctx), align: 'new', layout: 'grid2', grid: 'labels', visibleWhen: offerLabelsVisible },
      { key: 'label_seconds', label: 'Seconds label', control: 'text', default: 'Seconds', placeholder: 'Seconds', hidePlaceholder: (_s, ctx) => isOfferCtx(ctx), align: 'new', layout: 'grid2', grid: 'labels', visibleWhen: offerLabelsVisible },

      { sub: 'Design', align: 'update', visibleWhen: (_s, ctx) => isOfferCtx(ctx) },
      {
        key: 'background_color', label: 'Background', control: 'color', default: '#FEF2F2', allowTransparent: true, align: 'update',
        visibleWhen: (_s, ctx) => isOfferCtx(ctx),
      },
      {
        key: 'text_color', label: 'Text color', control: 'color', default: '#7F1D1D', align: 'update',
        visibleWhen: (_s, ctx) => isOfferCtx(ctx),
      },
      {
        key: 'border_color', label: 'Border color', control: 'color', default: '#FFE7E7', allowTransparent: true, align: 'update',
        visibleWhen: (_s, ctx) => isOfferCtx(ctx),
      },
      {
        key: 'timer_layout', label: 'Layout', control: 'select', default: 'horizontal', align: 'update', refreshPanel: true,
        visibleWhen: (_s, ctx) => isOfferCtx(ctx),
        syncWhen: (layout, s) => ['left', 'right', 'above', 'below'].includes(s.text_position)
          ? { text_position: normalizeTextPos(layout, s.text_position) } : {},
        options: [
          { value: 'horizontal', label: 'Horizontal' },
          { value: 'vertical', label: 'Vertical' },
        ],
      },
      {
        key: 'text_position', label: 'Text position', control: 'select', default: 'left', align: 'update',
        visibleWhen: (_s, ctx) => isOfferCtx(ctx),
        coerce: (value, s) => ['left', 'right', 'above', 'below'].includes(value)
          ? normalizeTextPos(s.timer_layout, value) : value,
        options: (s) => textPosOptions(s.timer_layout),
      },
      {
        key: 'text_alignment', label: 'Text alignment', control: 'select', default: 'center', align: 'update',
        visibleWhen: (_s, ctx) => isOfferCtx(ctx),
        options: [
          { value: 'left', label: 'Left' },
          { value: 'center', label: 'Center' },
        ],
      },

      { sub: 'Design', align: 'update', visibleWhen: (_s, ctx) => isCheckoutCtx(ctx) },
      {
        key: 'timer_style', label: 'Timer style', control: 'select', default: 'promotional', align: 'update',
        visibleWhen: (_s, ctx) => isCheckoutCtx(ctx),
        options: [
          { value: 'promotional', label: 'Promotional timer' },
          { value: 'minimal', label: 'Minimal' },
        ],
      },
      {
        key: 'timer_layout', label: 'Layout', control: 'segmented', default: 'horizontal', align: 'update',
        visibleWhen: (_s, ctx) => isCheckoutCtx(ctx),
        options: [
          { value: 'horizontal', label: 'Horizontal' },
          { value: 'vertical', label: 'Vertical' },
        ],
      },
      {
        key: 'timer_background', label: 'Timer background', control: 'select', default: 'subdued', align: 'update',
        visibleWhen: (_s, ctx) => isCheckoutCtx(ctx),
        options: [
          { value: 'subdued', label: 'Subdued' }, { value: 'base', label: 'Base' },
          { value: 'transparent', label: 'Transparent' }, { value: 'critical', label: 'Critical' },
        ],
      },
      {
        key: 'timer_border', label: 'Timer border', control: 'select', default: 'base', align: 'update',
        visibleWhen: (_s, ctx) => isCheckoutCtx(ctx),
        options: [
          { value: 'base', label: 'Base' }, { value: 'subdued', label: 'Subdued' },
          { value: 'transparent', label: 'Transparent' },
        ],
      },
      {
        key: 'timer_radius', label: 'Timer border radius', control: 'select', default: 'large', align: 'update',
        visibleWhen: (_s, ctx) => isCheckoutCtx(ctx),
        options: [
          { value: 'none', label: 'None' }, { value: 'small', label: 'Small' },
          { value: 'base', label: 'Base' }, { value: 'large', label: 'Large' },
        ],
      },

      { sub: 'Timer expired message', align: 'update', visibleWhen: (_s, ctx) => isOfferCtx(ctx) },
      {
        key: 'show_expired_message', label: 'Display message when the timer runs out', control: 'toggle',
        default: true, align: 'update', refreshPanel: true,
        visibleWhen: (_s, ctx) => isOfferCtx(ctx),
      },
      {
        key: 'expired_bg_color', label: 'Background', control: 'color', default: '#D72C0D', allowTransparent: true, align: 'update',
        visibleWhen: (s, ctx) => isOfferCtx(ctx) && s.show_expired_message !== false,
      },
      {
        key: 'expired_custom_fg', label: 'Text color', control: 'color', default: '#FFFFFF', align: 'update',
        visibleWhen: (s, ctx) => isOfferCtx(ctx) && s.show_expired_message !== false,
      },
      {
        key: 'expired_border_color', label: 'Border color', control: 'color', default: '#D72C0D', allowTransparent: true, align: 'update',
        visibleWhen: (s, ctx) => isOfferCtx(ctx) && s.show_expired_message !== false,
      },
      {
        key: 'expired_message', label: 'Timer expired message', control: 'textarea', default: 'Offer expired', align: 'update',
        visibleWhen: (s, ctx) => isOfferCtx(ctx) && s.show_expired_message !== false,
      },
      {
        key: 'preview_expired', label: 'Preview expired offer', control: 'toggle', default: false, align: 'new', refreshPanel: true,
        visibleWhen: (_s, ctx) => isOfferCtx(ctx),
      },

      { sub: 'Timer expired settings', align: 'update', visibleWhen: (_s, ctx) => isCheckoutCtx(ctx) },
      {
        key: 'preview_expired', label: 'Preview expired offer', control: 'toggle', default: false, align: 'new', refreshPanel: true,
        visibleWhen: (_s, ctx) => isCheckoutCtx(ctx),
        info: 'Editor-only: show the expired text / clock / progress colors without waiting for zero.',
      },
      {
        key: 'custom_css', label: 'Custom CSS', control: 'custom_css', default: '',
        visibleWhen: (_s, ctx) => isCheckoutCtx(ctx),
      },
    ],
    blocks: {
      max: 3,
      kinds: {
        text: {
          name: 'Text',
          fields: [
            { info: 'Timer copy is edited on the Countdown section (Timer text).' },
            { key: 'text_background', label: 'Text background', control: 'select', default: 'subdued', align: 'update', options: [
              { value: 'subdued', label: 'Subdued' }, { value: 'base', label: 'Base' },
              { value: 'transparent', label: 'Transparent' } ] },
            { key: 'text_in_frame', label: 'Text in frame', control: 'toggle', default: false, align: 'update' },
            { sub: 'Timer expired settings', align: 'update' },
            { key: 'replace_on_expire', label: 'Replace text when timer runs out', control: 'toggle', default: true, align: 'update', refreshPanel: true },
            { key: 'expired_text', label: 'Timer expired text', control: 'textarea', default: 'Offer expired', align: 'update',
              visibleWhen: (s) => s.replace_on_expire !== false },
          ],
        },
        clock: {
          name: 'Clock',
          fields: [
            { key: 'clock_background', label: 'Clock background', control: 'select', default: 'base', align: 'update', options: [
              { value: 'base', label: 'Base' }, { value: 'subdued', label: 'Subdued' },
              { value: 'transparent', label: 'Transparent' } ] },
            { key: 'digits_color', label: 'Clock digits color', control: 'select', default: 'critical', align: 'update', options: [
              { value: 'critical', label: 'Critical' }, { value: 'base', label: 'Base' },
              { value: 'success', label: 'Success' } ] },
            { key: 'clock_frame', label: 'Clock frame', control: 'select', default: 'individual', align: 'update', options: [
              { value: 'individual', label: 'Individual frames' },
              { value: 'grouped', label: 'Grouped frame' },
              { value: 'none', label: 'No frame' } ] },
            { key: 'frame_border', label: 'Frame border', control: 'select', default: 'base', align: 'update', options: [
              { value: 'base', label: 'Base' }, { value: 'subdued', label: 'Subdued' },
              { value: 'transparent', label: 'Transparent' } ] },
            { key: 'frame_radius', label: 'Frame border radius', control: 'select', default: 'base', align: 'update', options: [
              { value: 'none', label: 'None' }, { value: 'small', label: 'Small' },
              { value: 'base', label: 'Base' }, { value: 'large', label: 'Large' } ] },
            { key: 'show_separator', label: 'Show time separator (:)', control: 'toggle', default: true, align: 'update' },
            { key: 'show_unit_labels', label: 'Show time unit labels', control: 'toggle', default: true, align: 'update', refreshPanel: true },
            { key: 'labels_position', label: 'Unit labels position', control: 'select', default: 'below', align: 'update', options: [
              { value: 'below', label: 'Below digits' }, { value: 'above', label: 'Above digits' } ],
              visibleWhen: (s) => s.show_unit_labels !== false },
            { key: 'labels_inside_frame', label: 'Show unit labels inside the frame', control: 'toggle', default: false, align: 'update',
              visibleWhen: (s) => s.show_unit_labels !== false },
            { info: 'Unit label copy is edited on the Countdown section (Timer labels).' },
            { sub: 'Timer expired settings', align: 'update' },
            { key: 'expire_action', label: 'When the timer runs out', control: 'select', default: 'replace_text', align: 'update', refreshPanel: true, options: [
              { value: 'replace_text', label: 'Replace clock with text' },
              { value: 'hide', label: 'Hide clock' },
              { value: 'keep', label: 'Keep showing 00' } ] },
            { key: 'expired_text', label: 'Timer expired text', control: 'textarea', default: 'Offer expired', align: 'update',
              visibleWhen: (s) => s.expire_action === 'replace_text' },
          ],
        },
        progress: {
          name: 'Progress bar',
          fields: [
            { key: 'show_progress', label: 'Show progress bar', control: 'toggle', default: true, align: 'update', refreshPanel: true },
            { key: 'progress_color', label: 'Progress bar color', control: 'select', default: 'auto', align: 'update', options: [
              { value: 'auto', label: 'Auto' }, { value: 'base', label: 'Base' },
              { value: 'success', label: 'Success' }, { value: 'critical', label: 'Critical' } ],
              visibleWhen: (s) => s.show_progress !== false },
            { sub: 'Timer expired settings', align: 'update' },
            { key: 'expire_action', label: 'When timer runs out', control: 'select', default: 'change_color', align: 'update', refreshPanel: true, options: [
              { value: 'change_color', label: 'Change progress bar color' },
              { value: 'hide', label: 'Hide progress bar' },
              { value: 'keep', label: 'Keep current color' } ],
              visibleWhen: (s) => s.show_progress !== false },
            { key: 'expired_color', label: 'Progress bar color', control: 'select', default: 'critical', align: 'update', options: [
              { value: 'critical', label: 'Critical' }, { value: 'base', label: 'Base' },
              { value: 'success', label: 'Success' } ],
              visibleWhen: (s) => s.show_progress !== false && s.expire_action === 'change_color' },
          ],
        },
      },
    },
    defaultBlocks: () => ([
      { id: OS.uid('cd'), kind: 'text', hidden: false, settings: { text_background: 'subdued', replace_on_expire: true, expired_text: 'Offer expired' } },
      { id: OS.uid('cd'), kind: 'clock', hidden: false, settings: {
        clock_background: 'base', digits_color: 'critical', clock_frame: 'individual',
        frame_border: 'base', frame_radius: 'base', show_separator: true, show_unit_labels: true,
        labels_position: 'below', expire_action: 'replace_text', expired_text: 'Offer expired',
      } },
      { id: OS.uid('cd'), kind: 'progress', hidden: false, settings: {
        show_progress: true, progress_color: 'auto', expire_action: 'change_color', expired_color: 'critical',
      } },
    ]),
    defaults() {
      return {
        start_timer: 'every_load', timer_scope: 'all_widgets', expired_behavior: 'do_nothing',
        count_mode: 'remaining', duration_days: 0, duration_hours: 0, duration_minutes: 10, duration_seconds: 0,
        timer_text: 'We will reserve your order for',
        label_days: 'Days', label_hours: 'Hours', label_minutes: 'Minutes', label_seconds: 'Seconds',
        icon: 'warning', custom_icon: '',
        background_color: '#FEF2F2', text_color: '#7F1D1D', border_color: '#FFE7E7',
        text_position: 'left', text_alignment: 'center',
        show_expired_message: true, expired_bg_color: '#D72C0D',
        expired_custom_fg: '#FFFFFF', expired_border_color: '#D72C0D',
        expired_message: 'Offer expired',
        timer_style: 'promotional', timer_layout: 'horizontal', timer_background: 'subdued',
        timer_border: 'base', timer_radius: 'large', preview_expired: false,
      };
    },

    render(s, blocks, ctx) {
      if (isOfferCtx(ctx)) return renderOfferBanner(s, ctx);
      return renderCheckoutPromo(s, blocks, ctx);
    },

    hydrate(el, settings, blocks, ctx) {
      const bar = el.querySelector('[data-ckcd]'); if (!bar) return;
      if (bar.getAttribute('data-preview') === '1') return;
      const total = parseInt(bar.getAttribute('data-dur'), 10) || 600;
      let remain = parseInt(bar.getAttribute('data-remain'), 10);
      if (!Number.isFinite(remain)) remain = total;
      const behavior = bar.getAttribute('data-exp') || 'do_nothing';
      const start = bar.getAttribute('data-start') || 'every_load';
      const page = bar.getAttribute('data-page') || ((ctx && ctx.checkoutPage) || '');
      const isOffer = bar.getAttribute('data-offer') === '1';
      const storageKey = 'ckcd-remain:' + ((ctx && ctx.checkoutPage) || 'page');

      const inEditor = !!(document.querySelector('.os-builder') || location.hash.indexOf('/online-store/edit/') >= 0);
      let deadline;
      if (isOffer && inEditor && settings) {
        const now = Date.now();
        const previous = previewDeadlines.get(settings);
        deadline = previous && previous.total === total ? previous.end : now + remain * 1000;
        previewDeadlines.set(settings, { total, end: deadline });
        remain = Math.max(0, Math.ceil((deadline - now) / 1000));
      }
      if (start === 'once_per_session' && !inEditor) {
        try {
          const saved = sessionStorage.getItem(storageKey);
          if (saved != null) {
            const n = parseInt(saved, 10);
            if (Number.isFinite(n) && n >= 0) remain = Math.min(remain, n);
          }
        } catch (e) {}
      }

      if (el._ckcdT) clearInterval(el._ckcdT);
      const tickUi = () => {
        const expired = remain <= 0;
        if (isOffer) {
          updateOfferDom(bar, remain, total, expired);
        } else {
          const clock = el.querySelector('[data-ckcd-clock]');
          const progress = el.querySelector('[data-ckcd-progress]');
          const textEl = el.querySelector('[data-ckcd-text]');
          if (clock) updateClockDom(clock, remain, total, expired);
          if (progress) updateProgressDom(progress, remain, total, expired);
          if (textEl) updateTextDom(textEl, expired);
        }
        try { if (start === 'once_per_session' && !inEditor) sessionStorage.setItem(storageKey, String(Math.max(0, remain))); } catch (e) {}
      };
      tickUi();

      const onExpire = () => {
        tickUi();
        if (behavior === 'next_page' && typeof OS.goCheckoutPage === 'function') {
          OS.goCheckoutPage(page === 'upsell' ? 'downsell' : 'thankyou');
        }
        if (behavior === 'remove_discount') {
          const root = el.closest('.ckpage') || document;
          root.querySelectorAll('[data-offer-card]').forEach((card) => card.setAttribute('data-offer-discount-cleared', '1'));
          if (OS.ckSet) OS.ckSet('countdown-remove-discount', true);
        }
      };

      el._ckcdT = setInterval(() => {
        if (!document.body.contains(el)) { clearInterval(el._ckcdT); return; }
        if (remain <= 0) { clearInterval(el._ckcdT); onExpire(); return; }
        remain = deadline == null ? remain - 1 : Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
        tickUi();
        if (remain <= 0) { clearInterval(el._ckcdT); onExpire(); }
      }, 1000);
    },
  });

  function renderOfferBanner(s, ctx) {
    const total = durationSeconds(s);
    const previewExpired = !!s.preview_expired;
    const remain = previewExpired ? 0 : total;
    const expired = remain <= 0;
    const showMsg = s.show_expired_message !== false;
    const layout = s.timer_layout === 'vertical' ? 'vertical' : 'horizontal';
    const textPos = normalizeTextPos(layout, s.text_position || 'left');
    const align = s.text_alignment === 'left' ? 'left' : 'center';
    const live = offerColors(s, 'live');
    const exp = offerColors(s, 'expired');
    const colors = (expired && showMsg) ? exp : live;
    const page = (ctx && ctx.checkoutPage) || '';
    const timerCopy = s.timer_text || 'We will reserve your order for';
    const expMsg = s.expired_message || 'Offer expired';
    const radius = LIVE_ALERT.radius;
    const border = colors.border || 'transparent';
    const icoKey = s.icon || 'warning';
    let ico = '';
    if (icoKey === 'custom' && (s.custom_icon || s.customIcon)) {
      ico = '<span class="ckcd-offer-ico"><img src="' + esc(s.custom_icon || s.customIcon) + '" alt=""></span>';
    } else if (icoKey !== 'none' && ICONS[icoKey]) {
      ico = '<span class="ckcd-offer-ico">' + ICONS[icoKey] + '</span>';
    }

    const dayLabel = offerLabel('days', s.label_days);
    let body;
    if (expired && showMsg) {
      body = '<div class="ckcd-offer-expired">' + ico + '<span>' + esc(expMsg) + '</span></div>';
    } else {
      const time = s.offer_unit_labels ? offerUnitGroups(s, remain) :
        '<span class="ckcd-offer-time" data-ckcd-simple>' + esc(formatOfferBannerRemain(remain, total, dayLabel)) + '</span>';
      const label = '<span class="ckcd-offer-label">' + esc(timerCopy) + '</span>';
      let pair;
      if (layout === 'vertical') {
        pair = '<div class="ckcd-offer-stack">' + (textPos === 'below' ? time + label : label + time) + '</div>';
      } else if (textPos === 'right') {
        pair = '<div class="ckcd-offer-row">' + time + label + '</div>';
      } else {
        pair = '<div class="ckcd-offer-row">' + label + time + '</div>';
      }
      body = '<div class="ckcd-offer-content ckcd-align-' + align + '">' + ico + pair + '</div>';
    }

    return '<div class="cksec ckcd ckcd-offer" style="background:' + colors.bg + ';color:' + colors.fg +
      ';border:1px solid ' + border + ';border-radius:' + radius + 'px">' +
      '<div class="ckcd-inner" data-ckcd data-offer="1" data-dur="' + total + '" data-remain="' + remain +
        '" data-exp="' + esc(s.expired_behavior || 'do_nothing') +
        '" data-start="' + esc(s.start_timer || 'every_load') +
        '" data-page="' + esc(page) + '" data-preview="' + (previewExpired ? '1' : '0') +
        '" data-show-exp="' + (showMsg ? '1' : '0') +
        '" data-exp-msg="' + esc(expMsg) +
        '" data-ldays="' + esc(dayLabel) +
        '" data-live-bg="' + esc(live.bg) + '" data-live-fg="' + esc(live.fg) + '" data-live-bd="' + esc(live.border) +
        '" data-exp-bg="' + esc(exp.bg) + '" data-exp-fg="' + esc(exp.fg) + '" data-exp-bd="' + esc(exp.border) + '">' +
        body +
      '</div></div>';
  }

  function renderCheckoutPromo(s, blocks, ctx) {
    const total = durationSeconds(s);
    const previewExpired = !!s.preview_expired;
    const remain = previewExpired ? 0 : total;
    const layout = s.timer_layout === 'vertical' ? 'vertical' : 'horizontal';
    const bg = BG[s.timer_background] || BG.subdued;
    const border = BORDER[s.timer_border] || BORDER.base;
    const radius = RADIUS[s.timer_radius] != null ? RADIUS[s.timer_radius] : RADIUS.large;
    const page = (ctx && ctx.checkoutPage) || '';
    const css = s.custom_css || '';

    const textB = findBlock(blocks, 'text');
    const clockB = findBlock(blocks, 'clock');
    const progressB = findBlock(blocks, 'progress');
    const textS = blockSettings(blocks, 'text', { replace_on_expire: true, expired_text: 'Offer expired' });
    const clockS = blockSettings(blocks, 'clock', {});
    const progressS = blockSettings(blocks, 'progress', { show_progress: true });
    const timerCopy = s.timer_text || textS.content || 'Offer expires in:';
    const unitLabels = {
      days: s.label_days || clockS.label_days || 'Days',
      hours: s.label_hours || clockS.label_hours || 'Hours',
      minutes: s.label_minutes || clockS.label_minutes || 'Minutes',
      seconds: s.label_seconds || clockS.label_seconds || 'Seconds',
    };

    const textHtml = textB ? renderText(textS, textB.id, previewExpired, ctx, timerCopy) : '';
    const clockHtml = clockB ? renderClock(clockS, clockB.id, remain, total, previewExpired, ctx, unitLabels) : '';
    const progressHtml = progressB ? renderProgress(progressS, progressB.id, remain, total, previewExpired) : '';

    const row = '<div class="ckcd-row ckcd-' + layout + '">' + textHtml + clockHtml + '</div>';
    return '<div class="cksec ckcd ckcd-promo" style="background:' + bg + ';border:1px solid ' + border +
      ';border-radius:' + radius + 'px">' +
      '<div class="ckcd-inner" data-ckcd data-dur="' + total + '" data-remain="' + remain +
        '" data-exp="' + esc(s.expired_behavior || 'do_nothing') +
        '" data-start="' + esc(s.start_timer || 'every_load') +
        '" data-page="' + esc(page) + '" data-preview="' + (previewExpired ? '1' : '0') + '">' +
        row + progressHtml +
      '</div>' +
      (css ? '<style>' + css + '</style>' : '') +
    '</div>';
  }

  function renderText(s, id, expired, ctx, timerCopy) {
    const sel = ctx && ctx.selectedBlockId === id ? ' is-sel' : '';
    const showExpired = expired && s.replace_on_expire !== false;
    const live = timerCopy || s.content || '';
    const copy = showExpired ? (s.expired_text || 'Offer expired') : live;
    const frame = s.text_in_frame ? ' ckcd-text-frame' : '';
    const bg = BG[s.text_background] || 'transparent';
    return '<div class="ckcd-text' + frame + sel + '" data-block-id="' + esc(id) + '" data-ckcd-text' +
      ' data-replace="' + (s.replace_on_expire !== false ? '1' : '0') +
      '" data-live="' + esc(live) + '" data-exp="' + esc(s.expired_text || 'Offer expired') +
      '" style="background:' + bg + '">' + esc(copy) + '</div>';
  }

  function renderClock(s, id, remain, total, expired, ctx, unitLabels) {
    const sel = ctx && ctx.selectedBlockId === id ? ' is-sel' : '';
    if (expired && s.expire_action === 'hide') {
      return '<div class="ckcd-clock' + sel + '" data-block-id="' + esc(id) + '" data-ckcd-clock data-expire="hide" style="display:none"></div>';
    }
    if (expired && s.expire_action === 'replace_text') {
      return '<div class="ckcd-clock ckcd-clock-expired' + sel + '" data-block-id="' + esc(id) + '" data-ckcd-clock' +
        ' data-expire="replace_text" data-exptext="' + esc(s.expired_text || 'Offer expired') + '">' +
        '<span class="ckcd-clock-exp">' + esc(s.expired_text || 'Offer expired') + '</span></div>';
    }
    const digitColor = FG[s.digits_color] || FG.critical;
    const frameBg = BG[s.clock_background] || BG.base;
    const frameBorder = BORDER[s.frame_border] || BORDER.base;
    const frameRadius = RADIUS[s.frame_radius] != null ? RADIUS[s.frame_radius] : RADIUS.base;
    const frameMode = s.clock_frame || 'individual';
    const showSep = s.show_separator !== false;
    const showLabels = s.show_unit_labels !== false;
    const labelsPos = s.labels_position === 'above' ? 'above' : 'below';
    const labelsInside = !!s.labels_inside_frame;
    const labels = {
      days: (unitLabels && unitLabels.days) || s.label_days || 'Days',
      hours: (unitLabels && unitLabels.hours) || s.label_hours || 'Hours',
      minutes: (unitLabels && unitLabels.minutes) || s.label_minutes || 'Minutes',
      seconds: (unitLabels && unitLabels.seconds) || s.label_seconds || 'Seconds',
    };
    const parts = partsFromSec(remain);
    const units = unitsFor(total);
    const cells = units.map((u, i) => {
      const val = pad(parts[u]);
      const label = showLabels ? '<span class="ckcd-unit">' + esc(labels[u]) + '</span>' : '';
      const inner = labelsInside
        ? (labelsPos === 'above' ? label + '<span class="ckcd-digit">' + val + '</span>' : '<span class="ckcd-digit">' + val + '</span>' + label)
        : '<span class="ckcd-digit">' + val + '</span>';
      const cell = '<div class="ckcd-cell" data-unit="' + u + '" style="background:' + frameBg +
        ';border:1px solid ' + (frameMode === 'none' ? 'transparent' : frameBorder) +
        ';border-radius:' + frameRadius + 'px;color:' + digitColor + '">' + inner + '</div>';
      const outside = (!labelsInside && showLabels)
        ? (labelsPos === 'above'
          ? '<div class="ckcd-cellwrap">' + label + cell + '</div>'
          : '<div class="ckcd-cellwrap">' + cell + label + '</div>')
        : cell;
      const sep = (showSep && i < units.length - 1)
        ? '<span class="ckcd-sep" style="color:' + digitColor + '">:</span>' : '';
      return outside + sep;
    }).join('');
    const grouped = frameMode === 'grouped'
      ? '<div class="ckcd-grouped" style="background:' + frameBg + ';border:1px solid ' + frameBorder +
        ';border-radius:' + frameRadius + 'px">' + cells + '</div>'
      : cells;
    return '<div class="ckcd-clock' + sel + '" data-block-id="' + esc(id) + '" data-ckcd-clock' +
      ' data-expire="' + esc(s.expire_action || 'replace_text') +
      '" data-exptext="' + esc(s.expired_text || 'Offer expired') +
      '" data-units="' + esc(units.join(',')) +
      '" data-showsep="' + (showSep ? '1' : '0') +
      '" data-showlabels="' + (showLabels ? '1' : '0') +
      '" data-labpos="' + labelsPos +
      '" data-labin="' + (labelsInside ? '1' : '0') +
      '" data-frame="' + esc(frameMode) +
      '" data-ldays="' + esc(labels.days) + '" data-lhours="' + esc(labels.hours) +
      '" data-lmins="' + esc(labels.minutes) + '" data-lsecs="' + esc(labels.seconds) +
      '" data-digit="' + esc(digitColor) + '" data-fbg="' + esc(frameBg) +
      '" data-fborder="' + esc(frameBorder) + '" data-fradius="' + frameRadius + '">' +
      grouped + '</div>';
  }

  function progressTone(name) {
    if (name === 'critical') return FG.critical;
    if (name === 'success') return FG.success;
    if (name === 'base') return '#202223';
    return '#2C6ECB';
  }

  function renderProgress(s, id, remain, total, expired) {
    if (s.show_progress === false) return '';
    if (expired && s.expire_action === 'hide') {
      return '<div class="ckcd-progress" data-block-id="' + esc(id) + '" data-ckcd-progress data-expire="hide" style="display:none"></div>';
    }
    const color = (expired && s.expire_action === 'change_color')
      ? progressTone(s.expired_color || 'critical')
      : progressTone(s.progress_color || 'auto');
    const pct = total > 0 ? Math.max(0, Math.min(100, (remain / total) * 100)) : 0;
    return '<div class="ckcd-progress" data-block-id="' + esc(id) + '" data-ckcd-progress' +
      ' data-expire="' + esc(s.expire_action || 'change_color') +
      '" data-color="' + esc(progressTone(s.progress_color || 'auto')) +
      '" data-expcolor="' + esc(progressTone(s.expired_color || 'critical')) + '">' +
      '<div class="ckcd-progress-track"><div class="ckcd-progress-fill" style="width:' + pct + '%;background:' + color + '"></div></div>' +
    '</div>';
  }

  function updateTextDom(el, expired) {
    if (el.getAttribute('data-replace') === '0') return;
    el.textContent = expired ? (el.getAttribute('data-exp') || 'Offer expired') : (el.getAttribute('data-live') || '');
  }

  function updateClockDom(el, remain, total, expired) {
    const action = el.getAttribute('data-expire') || 'replace_text';
    if (expired && action === 'hide') { el.style.display = 'none'; return; }
    if (expired && action === 'replace_text') {
      el.innerHTML = '<span class="ckcd-clock-exp">' + esc(el.getAttribute('data-exptext') || 'Offer expired') + '</span>';
      return;
    }
    const units = (el.getAttribute('data-units') || 'minutes,seconds').split(',');
    const parts = partsFromSec(remain);
    units.forEach((u) => {
      const digit = el.querySelector('[data-unit="' + u + '"] .ckcd-digit');
      if (digit) digit.textContent = pad(parts[u] || 0);
    });
  }

  function updateProgressDom(el, remain, total, expired) {
    const action = el.getAttribute('data-expire') || 'change_color';
    if (expired && action === 'hide') { el.style.display = 'none'; return; }
    const fill = el.querySelector('.ckcd-progress-fill');
    if (!fill) return;
    const pct = total > 0 ? Math.max(0, Math.min(100, (remain / total) * 100)) : 0;
    fill.style.width = pct + '%';
    if (expired && action === 'change_color') fill.style.background = el.getAttribute('data-expcolor') || FG.critical;
    else fill.style.background = el.getAttribute('data-color') || '#2C6ECB';
  }

  function updateOfferDom(root, remain, total, expired) {
    const showMsg = root.getAttribute('data-show-exp') !== '0';
    if (expired && showMsg) {
      const wrap = root.closest('.ckcd-offer');
      if (wrap) {
        wrap.style.background = root.getAttribute('data-exp-bg') || BG.red;
        wrap.style.color = root.getAttribute('data-exp-fg') || FG.on_solid;
        wrap.style.borderColor = root.getAttribute('data-exp-bd') || root.getAttribute('data-exp-bg') || BG.red;
      }
      root.innerHTML = '<div class="ckcd-offer-expired">' +
        (root.getAttribute('data-exp-msg') || 'Offer expired') + '</div>';
      return;
    }
    const simple = root.querySelector('[data-ckcd-simple]');
    if (simple) {
      simple.textContent = formatOfferBannerRemain(remain, total, root.getAttribute('data-ldays') || 'Days');
    } else {
      const parts = partsFromSec(remain);
      root.querySelectorAll('[data-offer-unit]').forEach(group => {
        const unit = group.dataset.offerUnit;
        group.hidden = unit === 'days' && !parts.days;
        group.firstElementChild.textContent = pad(parts[unit]);
      });
    }
  }

  OS.css('ckcd', `
  .ckcd-promo{padding:14px 16px;box-sizing:border-box}
  .ckcd-inner{display:flex;flex-direction:column;gap:10px}
  .ckcd-row{display:flex;align-items:center;justify-content:space-between;gap:16px;width:100%}
  .ckcd-row.ckcd-vertical{flex-direction:column;align-items:flex-start}
  .ckcd-text{font-size:14px;font-weight:500;color:#202223;line-height:1.4;min-width:0}
  .ckcd-text-frame{padding:6px 10px;border-radius:8px}
  .ckcd-clock{display:flex;align-items:center;gap:6px;flex:none}
  .ckcd-grouped{display:flex;align-items:center;gap:6px;padding:6px 8px}
  .ckcd-cellwrap{display:flex;flex-direction:column;align-items:center;gap:4px}
  .ckcd-cell{min-width:44px;min-height:40px;padding:6px 8px;display:flex;flex-direction:column;align-items:center;justify-content:center;box-sizing:border-box}
  .ckcd-digit{font-size:20px;font-weight:700;font-variant-numeric:tabular-nums;line-height:1.1}
  .ckcd-unit{font-size:11px;font-weight:400;color:#6D7175;line-height:1.2}
  .ckcd-sep{font-size:20px;font-weight:700;line-height:1;padding-bottom:14px}
  .ckcd-clock-exp{font-size:14px;font-weight:600;color:#D72C0D}
  .ckcd-progress{width:100%}
  .ckcd-progress-track{height:4px;border-radius:999px;background:#E3E3E3;overflow:hidden}
  .ckcd-progress-fill{height:100%;border-radius:999px;transition:width .2s linear}
  .ckcd-text.is-sel,.ckcd-clock.is-sel,.ckcd-progress.is-sel{outline:2px solid #2C6ECB;outline-offset:2px;border-radius:6px}
  .ckcd-offer{margin:0 0 12px;padding:12px 16px;border-radius:12px;box-sizing:border-box;font-size:14px;font-weight:600;line-height:1.4}
  .ckcd-offer .ckcd-inner{gap:0}
  .ckcd-offer-content{display:flex;align-items:center;gap:8px}
  .ckcd-offer-content.ckcd-align-center{justify-content:center}
  .ckcd-offer-content.ckcd-align-left{justify-content:flex-start}
  .ckcd-offer-ico{display:inline-flex;align-items:center;flex:none}
  .ckcd-offer-ico img{width:18px;height:18px;object-fit:contain;display:block}
  .ckcd-offer-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
  .ckcd-offer-stack{display:flex;flex-direction:column;gap:4px}
  .ckcd-align-center .ckcd-offer-stack{align-items:center;text-align:center}
  .ckcd-align-left .ckcd-offer-stack{align-items:flex-start;text-align:left}
  .ckcd-offer-label{font-weight:600}
  .ckcd-offer-time{font-variant-numeric:tabular-nums;font-weight:700;letter-spacing:.02em}
  .ckcd-offer-groups{display:inline-flex;min-width:0;gap:.85em}
  .ckcd-offer-group{position:relative;min-width:0;text-align:center;display:grid}
  .ckcd-offer-group[hidden]{display:none}
  .ckcd-offer-group:not(:last-child)::after{content:':';position:absolute;left:100%;width:.85em;top:0}
  .ckcd-offer-group small{font-size:.8em;font-weight:400;overflow-wrap:anywhere}
  .ckcd-offer-expired{display:flex;align-items:center;justify-content:center;gap:8px;font-weight:600}
  `);
})();
