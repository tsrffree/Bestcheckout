/* Checkout · Countdown — static urgency timer.
   Live BestCheckout fields kept. Competitor (Upsell.com PP Timer) adds:
   reset mode, expire → next page / remove discount / do nothing, layout/text position,
   timer color presets, expired message. */
(function () {
  if (!window.OS) return;
  const { esc } = OS;

  const ICONS = {
    warning: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
    clock: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    fire: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" stroke="none"><path d="M12 2s5 4 5 9a5 5 0 0 1-10 0c0-1.3.5-2.4 1-3 .2 1 .8 1.7 1.6 1.7.9 0 1.4-.7 1.4-1.7 0-2-1.5-3.5-1.5-3.5S12 4 12 2z"/></svg>',
    check: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>',
    truck: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="1" y="3" width="15" height="13"/><path d="M16 8h4l3 3v5h-7z"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>',
  };

  const PRESET_BG = {
    blue: '#DBEAFE', green: '#DCFCE7', red: '#FEF2F2', yellow: '#FEF9C3', transparent: 'transparent',
  };
  const PRESET_TEXT = {
    blue: '#1E3A8A', green: '#166534', red: '#7F1D1D', yellow: '#854D0E', transparent: '#121927',
  };

  const normalizeStyle = (value) => {
    if (value === 'alertBar' || value === 'alert') return 'alert';
    return 'inline';
  };

  OS.register('checkout-countdown', {
    name: 'Countdown', icon: 'layers', align: 'update',
    schema: [
      { info: 'Static urgency timer. The countdown does not reflect real stock — avoid misleading scarcity claims.' },
      { key: 'style', label: 'Countdown style', control: 'select', default: 'alertBar', options: [
        { value: 'inline', label: 'Inline' }, { value: 'alertBar', label: 'Alert bar' } ] },
      { key: 'icon', label: 'Icon', control: 'select', default: 'warning', options: [
        { value: 'warning', label: 'Warning' }, { value: 'clock', label: 'Clock' },
        { value: 'fire', label: 'High demand' }, { value: 'truck', label: 'Truck' },
        { value: 'check', label: 'Check' }, { value: 'custom', label: 'Custom image' },
        { value: 'none', label: 'None' } ] },
      { key: 'custom_icon', label: 'Custom icon', control: 'image', default: '', visibleWhen: (s) => s.icon === 'custom' },
      { key: 'prefix_text', label: 'Timer text', control: 'textarea', default: 'We will reserve your order for', placeholder: 'Offer expires in:' },
      { key: 'duration', label: 'Countdown duration', control: 'number', default: 10, min: 1, max: 1440, unit: 'minutes' },
      { key: 'time_format', label: 'Time format', control: 'select', default: 'mmss', options: [
        { value: 'mmss', label: 'MM:SS' }, { value: 'hhmmss', label: 'HH:MM:SS' } ] },
      { sub: 'Timer behavior', align: 'update' },
      { key: 'reset_timer', label: 'Reset timer', control: 'select', default: 'every_load', align: 'update', options: [
        { value: 'every_load', label: 'On every page load' },
        { value: 'never', label: 'Never' },
      ] },
      { key: 'expired_behavior', label: 'When timer runs out', control: 'select', default: 'stop', align: 'update', refreshPanel: true, options: [
        { value: 'stop', label: 'Stop at 0' },
        { value: 'restart', label: 'Restart' },
        { value: 'hide', label: 'Hide section' },
        { value: 'next_page', label: 'Move to next page' },
        { value: 'remove_discount', label: 'Remove discount' },
        { value: 'do_nothing', label: 'Do nothing' },
      ], info: 'Upsell.com post-purchase: Move to next page / Remove discount / Do nothing.' },
      { key: 'show_expired_message', label: 'Display message when expired', control: 'toggle', default: true, align: 'update',
        visibleWhen: (s) => ['stop', 'do_nothing', 'remove_discount', 'next_page'].indexOf(s.expired_behavior || 'stop') >= 0 },
      { key: 'expired_text', label: 'Timer expired message', control: 'text', default: 'Offer expired', placeholder: 'Offer expired', align: 'update',
        visibleWhen: (s) => s.show_expired_message !== false },
      { sub: 'Layout', align: 'update' },
      { key: 'timer_layout', label: 'Layout', control: 'segmented', default: 'horizontal', align: 'update', options: [
        { value: 'horizontal', label: 'Horizontal' }, { value: 'vertical', label: 'Vertical' } ] },
      { key: 'text_position', label: 'Text position', control: 'segmented', default: 'left', align: 'update', options: [
        { value: 'left', label: 'Left of timer' }, { value: 'right', label: 'Right of timer' } ],
        visibleWhen: (s) => (s.timer_layout || 'horizontal') === 'horizontal' },
      { key: 'timer_color_preset', label: 'Timer background', control: 'select', default: 'custom', align: 'update', refreshPanel: true, options: [
        { value: 'blue', label: 'Blue' }, { value: 'green', label: 'Green' },
        { value: 'red', label: 'Red' }, { value: 'yellow', label: 'Yellow' },
        { value: 'transparent', label: 'Transparent' }, { value: 'custom', label: 'Custom colors' },
      ] },
      { key: 'background_color', label: 'Background', control: 'color', default: '#FEF2F2', allowTransparent: true,
        visibleWhen: (s) => (s.timer_color_preset || 'custom') === 'custom' },
      { key: 'text_color', label: 'Text color', control: 'color', default: '#7F1D1D',
        visibleWhen: (s) => (s.timer_color_preset || 'custom') === 'custom' },
      { key: 'border_color', label: 'Border color', control: 'color', default: '#FFE7E7', allowTransparent: true,
        visibleWhen: (s) => (s.timer_color_preset || 'custom') === 'custom' },
      { key: 'border_radius', label: 'Border radius', control: 'range', default: 12, min: 0, max: 24, unit: 'px' },
      { key: 'text_alignment', label: 'Text alignment', control: 'select', default: 'left', options: [
        { value: 'left', label: 'Left' }, { value: 'center', label: 'Center' } ] },
      { key: 'custom_css', label: 'Custom CSS', control: 'custom_css', default: '', info: 'Applies to this component only.' },
    ],
    defaults() { return {}; },

    render(s, blocks, ctx) {
      const style = normalizeStyle(s.style);
      const inline = style === 'inline';
      const align = (s.text_alignment || s.alignment) === 'center' ? 'center' : 'left';
      const dur = Math.max(1, Number(s.duration != null ? s.duration : s.durationMinutes) || 10) * 60;
      let ico = '';
      if (s.icon === 'custom' && (s.custom_icon || s.customIcon)) {
        ico = '<span class="ckcd-ico"><img src="' + esc(s.custom_icon || s.customIcon) + '" alt=""></span>';
      } else if (s.icon && s.icon !== 'none') {
        ico = '<span class="ckcd-ico">' + (ICONS[s.icon] || ICONS.warning) + '</span>';
      }
      const prefix = s.prefix_text || s.prefixText
        ? '<span class="ckcd-pre">' + esc(s.prefix_text || s.prefixText) + '</span>' : '';
      const fmt = s.time_format || s.timeFormat || 'mmss';
      const preset = s.timer_color_preset || 'custom';
      const bg = preset !== 'custom'
        ? PRESET_BG[preset]
        : OS.bgOrTransparent(s.background_color || s.background);
      const border = preset !== 'custom'
        ? (preset === 'transparent' ? 'transparent' : bg)
        : OS.bgOrTransparent(s.border_color || s.borderColor);
      const textColor = preset !== 'custom'
        ? PRESET_TEXT[preset]
        : (s.text_color || s.textColor || '#7F1D1D');
      const radius = s.border_radius != null ? s.border_radius : (s.borderRadius != null ? s.borderRadius : 12);
      const box = inline ? '' : ('background:' + (bg || '#FEF2F2') + ';border:1px solid ' + (border || '#FFE7E7') + ';border-radius:' + radius + 'px;padding:12px 16px;');
      const exp = s.expired_behavior || s.expiredBehavior || 'stop';
      const expText = s.expired_text || s.expiredText || 'Offer expired';
      const showExp = s.show_expired_message !== false;
      const layout = s.timer_layout === 'vertical' ? 'vertical' : 'horizontal';
      const textPos = s.text_position === 'right' ? 'right' : 'left';
      const css = s.custom_css || s.customCss || '';
      const page = (ctx && ctx.checkoutPage) || '';
      const timerBits = ico + (textPos === 'left' || layout === 'vertical' ? prefix : '') +
        '<span class="ckcd-timer" data-ckcd-timer>' + fmtTime(dur, fmt) + '</span>' +
        (textPos === 'right' && layout === 'horizontal' ? prefix : '');
      return '<div class="cksec ckcd ckcd-' + style + ' ckcd-' + layout + ' ckcd-text-' + textPos +
        '" style="color:' + textColor + ';text-align:' + align + '">' +
        '<div class="ckcd-bar" style="justify-content:' + (align === 'center' ? 'center' : 'flex-start') + ';' + box + '" ' +
          'data-ckcd data-dur="' + dur + '" data-fmt="' + fmt + '" data-exp="' + esc(exp) +
          '" data-exptext="' + esc(expText) + '" data-showexp="' + (showExp ? '1' : '0') +
          '" data-page="' + esc(page) + '" data-reset="' + esc(s.reset_timer || 'every_load') + '">' +
          timerBits +
        '</div>' +
        (css ? '<style>' + css + '</style>' : '') +
      '</div>';
    },

    hydrate(el, settings, blocks, ctx) {
      const bar = el.querySelector('[data-ckcd]'); if (!bar) return;
      const timer = bar.querySelector('[data-ckcd-timer]');
      const fmt = bar.getAttribute('data-fmt') || 'mmss';
      const behavior = bar.getAttribute('data-exp') || 'stop';
      const expText = bar.getAttribute('data-exptext') || 'Offer expired';
      const showExp = bar.getAttribute('data-showexp') !== '0';
      const page = bar.getAttribute('data-page') || ((ctx && ctx.checkoutPage) || '');
      let remain = parseInt(bar.getAttribute('data-dur'), 10) || 600;
      if (el._ckcdT) clearInterval(el._ckcdT);
      const onExpire = () => {
        if (showExp && timer) timer.textContent = expText;
        if (behavior === 'next_page') {
          if (typeof OS.goCheckoutPage === 'function') {
            OS.goCheckoutPage(page === 'upsell' ? 'downsell' : 'thankyou');
          }
          return;
        }
        if (behavior === 'remove_discount') {
          const offer = el.closest('.ckpage') || document;
          offer.querySelectorAll('[data-offer-card]').forEach((card) => {
            card.setAttribute('data-offer-discount-cleared', '1');
          });
          if (OS.ckSet) OS.ckSet('countdown-remove-discount', true);
          return;
        }
        // stop / do_nothing / hide handled by caller
      };
      const tick = () => {
        if (!document.body.contains(el)) { clearInterval(el._ckcdT); return; }
        remain--;
        if (remain <= 0) {
          if (behavior === 'restart') { remain = parseInt(bar.getAttribute('data-dur'), 10) || 600; }
          else if (behavior === 'hide') { clearInterval(el._ckcdT); el.style.display = 'none'; return; }
          else {
            remain = 0;
            clearInterval(el._ckcdT);
            onExpire();
            return;
          }
        }
        if (timer) timer.textContent = fmtTime(remain, fmt);
      };
      el._ckcdT = setInterval(tick, 1000);
    },
  });

  function fmtTime(sec, fmt) {
    sec = Math.max(0, sec | 0);
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    const p = (n) => String(n).padStart(2, '0');
    return fmt === 'hhmmss' ? (p(h) + ':' + p(m) + ':' + p(s)) : (p(Math.floor(sec / 60)) + ':' + p(s));
  }

  OS.css('ckcd', `
  .ckcd-bar{display:flex;align-items:center;gap:8px;font-size:var(--ck-base-fs);font-weight:600;line-height:1.4}
  .ckcd-vertical .ckcd-bar{flex-direction:column;align-items:flex-start}
  .ckcd-text-right.ckcd-horizontal .ckcd-bar{flex-direction:row-reverse;justify-content:flex-end}
  .ckcd-ico{display:inline-flex;align-items:center}
  .ckcd-ico img{width:18px;height:18px;object-fit:contain;display:block}
  .ckcd-timer{font-variant-numeric:tabular-nums;font-weight:700}
  .ckcd-inline .ckcd-bar{padding:0}
  `);
})();
