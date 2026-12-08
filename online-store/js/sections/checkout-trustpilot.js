/* Checkout · Trustpilot Review (Content PRD §10) — Section + Review blocks.
   Static configuration only — not connected to the Trustpilot API. Make sure you have
   the right to display these reviews and ratings (PRD §19.2).
   layout=reviews keeps Excellent + cards; layout=histogram adds equal boxes + distribution bars. */
(function () {
  if (!window.OS) return;
  const { esc } = OS;

  const GREEN = '#00B67A';
  const EMPTY = '#DCDCE6';
  const STAR = (color, size) => '<svg viewBox="0 0 24 24" width="' + (size || 18) + '" height="' + (size || 18) + '" fill="' + color + '" stroke="none"><path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/></svg>';

  // Official Trustpilot rating style: green squares with a white star. Fractional ratings
  // (e.g. 4.4) split the last square green/grey via a green row clipped to the % width,
  // overlaid on a grey base row — the white star stays continuous across the seam.
  function stars(n) {
    n = Math.max(0, Math.min(5, Number(n) || 0));
    const pct = (n / 5) * 100;
    const row = (bg) => { let h = ''; for (let i = 0; i < 5; i++) h += '<span class="cktp-star" style="background:' + bg + '">' + STAR('#fff', 14) + '</span>'; return h; };
    return '<span class="cktp-stars">' +
      '<span class="cktp-stars-row">' + row(EMPTY) + '</span>' +
      '<span class="cktp-stars-row cktp-stars-fill" style="width:' + pct + '%">' + row(GREEN) + '</span>' +
    '</span>';
  }

  function parseDistribution(s) {
    const raw = String(s.rating_distribution || '82,12,4,1,1').split(/[,\s]+/).map((v) => Math.max(0, Number(v) || 0));
    while (raw.length < 5) raw.push(0);
    const five = raw.slice(0, 5);
    const sum = five.reduce((a, b) => a + b, 0) || 1;
    return five.map((v) => Math.round((v / sum) * 1000) / 10);
  }

  function equalBoxes() {
    let h = '';
    for (let i = 0; i < 5; i++) {
      h += '<span class="cktp-box" style="background:' + GREEN + '">' + STAR('#fff', 18) + '</span>';
    }
    return '<div class="cktp-boxes" aria-hidden="true">' + h + '</div>';
  }

  function histogramBars(pcts) {
    let rows = '';
    for (let star = 5; star >= 1; star--) {
      const pct = pcts[5 - star] || 0;
      rows += '<div class="cktp-hist-row">' +
        '<span class="cktp-hist-label">' + star + '★</span>' +
        '<span class="cktp-hist-track"><span class="cktp-hist-fill" style="width:' + pct + '%;background:' + GREEN + '"></span></span>' +
        '<span class="cktp-hist-pct">' + pct + '%</span>' +
      '</div>';
    }
    return '<div class="cktp-hist">' + rows + '</div>';
  }

  OS.register('checkout-trustpilot', {
    name: 'Trustpilot Review', icon: 'star',
    defaultZone: 'summary',
    schema: [
      { info: 'Static reviews only. Make sure you have the right to display this review and rating.' },
      { key: 'layout', label: 'Review layout', control: 'segmented', default: 'reviews', refreshPanel: true, options: [
        { value: 'reviews', label: 'Reviews' },
        { value: 'histogram', label: 'Histogram' },
      ], info: 'Histogram shows equal Trustpilot boxes plus a star distribution. Reviews keeps the Excellent + cards layout.' },
      { key: 'rating_label', label: 'Rating label', control: 'text', default: 'Excellent' },
      { key: 'overall_rating', label: 'Overall rating', control: 'number', default: 5, min: 0, max: 5, step: 0.1 },
      { key: 'rating_distribution', label: 'Star distribution %', control: 'text', default: '82,12,4,1,1',
        info: 'Five numbers for 5★→1★, comma-separated. Used when layout is Histogram.',
        visibleWhen: (s) => (s.layout || 'reviews') === 'histogram' },
      { key: 'show_review_cards', label: 'Show review cards', control: 'toggle', default: true, refreshPanel: true,
        info: 'Turn off to keep only the summary / histogram.',
        visibleWhen: (s) => (s.layout || 'reviews') === 'histogram' },
      { key: 'show_trustpilot', label: 'Show Trustpilot text', control: 'toggle', default: true },
      { key: 'trustpilot_text', label: 'Trustpilot logo / text', control: 'text', default: 'Trustpilot', visibleWhen: (s) => s.show_trustpilot },
      { sub: 'Style' },
      { key: 'background_color', label: 'Background color', control: 'color', default: '#FFFFFF', allowTransparent: true },
      { key: 'border_color', label: 'Border color', control: 'color', default: '#E5E5E5', allowTransparent: true },
      { key: 'border_radius', label: 'Border radius', control: 'number', default: 8, min: 0, max: 24 },
      { sub: 'Advanced' },
      { key: 'custom_css', label: 'Custom CSS', control: 'custom_css', default: '' },
    ],
    defaults() { return {}; },
    blocks: {
      name: 'Review', kind: 'review', max: 20,
      fields: [
        { key: 'star_rating', label: 'Star rating', control: 'range', default: 5, min: 1, max: 5, step: 1 },
        { key: 'review_title', label: 'Review title', control: 'richtext', textFormat: 'inline', autoHeight: true, default: '' },
        { key: 'review_content', label: 'Review content', control: 'textarea', default: '' },
        { key: 'reviewer_name', label: 'Reviewer name', control: 'text', default: '' },
        { key: 'review_date', label: 'Review date', control: 'date', default: '' },
        { key: 'verified_text', label: 'Verified text', control: 'text', default: '', placeholder: 'Verified customer' },
      ],
      defaults: () => ({ star_rating: 5 }),
    },
    defaultBlocks: () => ([
      { id: OS.uid('tp'), kind: 'review', hidden: false, settings: { star_rating: 5, review_title: 'Exactly as described', review_content: 'Ordering was effortless and the quality blew me away. Shipping was quick too — will definitely buy again.', reviewer_name: 'Hannah W.', review_date: 'May 18, 2026', verified_text: 'Verified customer' } },
      { id: OS.uid('tp'), kind: 'review', hidden: false, settings: { star_rating: 5, review_title: 'Great experience', review_content: 'Customer service answered all my questions fast and the product is fantastic value.', reviewer_name: 'Marco D.', review_date: 'May 9, 2026', verified_text: 'Verified customer' } },
    ]),

    render(s, blocks) {
      const rating = s.overall_rating == null ? 5 : Number(s.overall_rating);
      const isHist = (s.layout || 'reviews') === 'histogram';
      const summary = isHist
        ? '<div class="cktp-summary cktp-summary-hist">' +
            (s.rating_label ? '<div class="cktp-hist-title">' + esc(s.rating_label) + '</div>' : '') +
            equalBoxes() +
            '<div class="cktp-hist-score">' +
              '<span class="cktp-score-num">' + esc(String(rating)) + '</span>' +
              stars(rating) +
              (s.show_trustpilot && s.trustpilot_text ? '<span class="cktp-brand"><span class="cktp-brand-star">' + STAR(GREEN, 16) + '</span>' + esc(s.trustpilot_text) + '</span>' : '') +
            '</div>' +
            histogramBars(parseDistribution(s)) +
          '</div>'
        : '<div class="cktp-summary">' +
            (s.rating_label ? '<span class="cktp-label">' + esc(s.rating_label) + '</span>' : '') +
            stars(rating) +
            (s.show_trustpilot && s.trustpilot_text ? '<span class="cktp-brand"><span class="cktp-brand-star">' + STAR(GREEN, 16) + '</span>' + esc(s.trustpilot_text) + '</span>' : '') +
          '</div>';
      // Reviews layout: always show cards. Histogram: honor toggle (default on when unset).
      const showCards = isHist ? s.show_review_cards !== false : true;
      const vis = showCards ? (blocks || []).filter((b) => !b.hidden && b.settings && String(b.settings.review_content || '').trim()) : [];
      const cards = vis.map((b0) => {
        const b = b0.settings;
        const date = /^\d{4}-\d{2}-\d{2}$/.test(b.review_date) ? new Date(b.review_date + 'T00:00:00Z') : null;
        const dateLabel = date && Number.isFinite(+date) ? date.toLocaleDateString('en-US', { month:'short', day:'numeric', year:'numeric', timeZone:'UTC' }) : b.review_date;
        const borderRaw = String(s.border_color == null ? '' : s.border_color).trim();
        const borderCol = !borderRaw ? '#E5E5E5' : borderRaw;
        return '<div class="cktp-card" data-block-id="' + esc(b0.id) + '" style="border-color:' + borderCol + ';border-radius:' + (s.border_radius == null ? 8 : s.border_radius) + 'px">' +
          stars(Number(b.star_rating) || 5) +
          (b.review_title ? '<div class="cktp-rt">' + BSRichText.textMarkup(b, 'review_title') + '</div>' : '') +
          '<div class="cktp-rc">' + esc(b.review_content) + '</div>' +
          '<div class="cktp-rmeta">' +
            (b.reviewer_name ? '<span class="cktp-rn">' + esc(b.reviewer_name) + '</span>' : '') +
            (b.verified_text ? '<span class="cktp-verified">✓ ' + esc(b.verified_text) + '</span>' : '') +
            (dateLabel ? '<span class="cktp-rd">' + esc(dateLabel) + '</span>' : '') +
          '</div>' +
        '</div>';
      }).join('');
      if (!vis.length && !s.rating_label && !s.overall_rating && !isHist) return '<div class="cksec" style="display:none"></div>';
      const bgRaw = String(s.background_color == null ? '' : s.background_color).trim();
      const bg = !bgRaw ? '#fff' : bgRaw;
      return '<div class="cksec cktp' + (isHist ? ' cktp-hist-layout' : '') + '" style="background:' + bg + ';border-radius:' + (s.border_radius == null ? 8 : s.border_radius) + 'px">' +
        summary +
        (cards ? '<div class="cktp-list">' + cards + '</div>' : '') +
        (s.custom_css ? '<style>' + s.custom_css + '</style>' : '') +
      '</div>';
    },
  });

  OS.css('cktp', `
  .cktp{padding:18px}
  .cktp-summary{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:14px}
  .cktp-summary-hist{flex-direction:column;align-items:stretch;gap:14px;margin-bottom:0}
  .cktp-hist-title{font-weight:800;font-size:calc(var(--ck-base-fs) + 4px);color:var(--ck-text);text-align:center;line-height:1.25}
  .cktp-boxes{display:flex;justify-content:center;gap:6px}
  .cktp-box{width:36px;height:36px;border-radius:4px;display:inline-flex;align-items:center;justify-content:center}
  .cktp-hist-score{display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap}
  .cktp-score-num{font-weight:800;font-size:22px;color:var(--ck-text);line-height:1}
  .cktp-hist{display:flex;flex-direction:column;gap:6px;max-width:420px;margin:0 auto;width:100%}
  .cktp-hist-row{display:grid;grid-template-columns:36px minmax(0,1fr) 42px;align-items:center;gap:8px}
  .cktp-hist-label{font-size:12px;font-weight:600;color:var(--ck-muted);text-align:right}
  .cktp-hist-track{display:block;height:10px;border-radius:999px;background:#E8E8EE;overflow:hidden}
  .cktp-hist-fill{display:block;height:100%;border-radius:999px;min-width:0}
  .cktp-hist-pct{font-size:12px;font-weight:600;color:var(--ck-text);font-variant-numeric:tabular-nums}
  .cktp-hist-layout .cktp-list{margin-top:14px}
  .cktp-label{font-weight:800;font-size:calc(var(--ck-base-fs) + 1px);color:var(--ck-text)}
  .cktp-stars{position:relative;display:inline-flex;line-height:0;vertical-align:middle}
  .cktp-stars-row{display:inline-flex;gap:3px}
  .cktp-stars-fill{position:absolute;top:0;left:0;overflow:hidden;white-space:nowrap;pointer-events:none}
  .cktp-star{width:20px;height:20px;border-radius:3px;display:inline-flex;align-items:center;justify-content:center}
  .cktp-brand{display:inline-flex;align-items:center;gap:5px;font-weight:700;font-size:var(--ck-small-fs);color:var(--ck-text)}
  .cktp-brand-star{display:inline-flex;align-items:center}
  .cktp-list{display:flex;flex-direction:column;gap:12px}
  .cktp-card{border:1px solid #E5E5E5;padding:14px;background:#fff}
  .cktp-card .cktp-stars{margin-bottom:8px}
  .cktp-rt{font-weight:700;font-size:var(--ck-base-fs);color:var(--ck-text);margin-bottom:4px}
  .cktp-rc{font-size:var(--ck-small-fs);line-height:1.6;color:var(--ck-text)}
  .cktp-rmeta{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:10px;font-size:var(--ck-small-fs);color:var(--ck-muted)}
  .cktp-rn{font-weight:600;color:var(--ck-text)}
  .cktp-verified{color:#00B67A;font-weight:600}
  `);
})();
