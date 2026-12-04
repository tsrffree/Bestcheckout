/* Upsell / Downsell · Separator. Same controls as the Product Separator block. */
(function () {
  if (!window.OS) return;
  const { esc } = OS;

  function num(v, fb) {
    const n = Number(v);
    return (v == null || v === '' || !isFinite(n)) ? fb : n;
  }

  function lineColor(s) {
    const v = s.color;
    if (v === 'transparent') return 'transparent';
    if (v) return v;
    return 'var(--ck-divider, #E5E5E5)';
  }

  OS.register('checkout-offer-divider', {
    name: 'Separator', icon: 'layers', align: 'new',
    defaultZone: 'progress',
    schema: [
      { key: 'color', control: 'color', label: 'Color', default: '#E5E5E5', allowTransparent: true,
        blankValue: () => (window.OS && typeof OS.themeColor === 'function' ? OS.themeColor('border_color', '#E5E5E5') : '#E5E5E5'),
        info: 'Blank inherits Theme › Colors › Border. T = transparent.' },
      { key: 'thickness', control: 'range', label: 'Thickness', min: 1, max: 6, step: 1, unit: 'px', default: 1 },
      { key: 'padding_top', control: 'range', label: 'Padding Top', min: 0, max: 100, step: 1, unit: 'px', default: 0 },
      { key: 'padding_bottom', control: 'range', label: 'Padding Bottom', min: 0, max: 100, step: 1, unit: 'px', default: 0 },
    ],
    render(s) {
      const thick = Math.max(1, Math.min(6, num(s.thickness, 1)));
      const top = Math.max(0, Math.min(100, num(s.padding_top, 0)));
      const bottom = Math.max(0, Math.min(100, num(s.padding_bottom, 0)));
      return '<section class="cksec ckdiv" style="padding:' + top + 'px 0 ' + bottom + 'px">' +
        '<div class="ckdiv-line" style="border-top:' + thick + 'px solid ' + esc(lineColor(s)) + '"></div></section>';
    },
  });

  OS.css('ckdiv', `
  .ckdiv{width:100%;box-sizing:border-box}
  .ckdiv-line{width:100%;height:0}
  .os-builder:not(.os-controls-off,.os-full-preview,.os-buyer-embed) .os-frame .ckdiv{
    display:grid;align-items:center;min-height:24px
  }
  .os-builder:not(.os-controls-off,.os-full-preview,.os-buyer-embed) .os-frame :is(.os-sec,.cko-blk):has(> .ckdiv){
    anchor-scope:--ckdiv-line
  }
  .os-builder:not(.os-controls-off,.os-full-preview,.os-buyer-embed) .os-frame .ckdiv-line{anchor-name:--ckdiv-line}
  .os-builder:not(.os-controls-off,.os-full-preview,.os-buyer-embed) .os-frame .os-sec:has(> .ckdiv) > .os-sec-tag,
  .os-builder:not(.os-controls-off,.os-full-preview,.os-buyer-embed) .os-frame .cko-blk:has(> .ckdiv)[data-blabel]::before{
    top:50%;top:anchor(--ckdiv-line center,50%);transform:translateY(-50%);padding:2px 7px;font-size:10px;line-height:16px;border-radius:0 3px 3px 0
  }
  .os-builder:not(.os-controls-off,.os-full-preview,.os-buyer-embed) .os-frame .cko-blk.os-block-sel:has(> .ckdiv){outline-color:var(--brand)}
  `);
})();
