/* Product (post-purchase) blocks — re-aligned to BestShopio product-main BLOCKS (2026-12-01 re-read).
   Migrated: badges/title/price/rating/description/inventory/variant/icon_text/sku/text/liquid/collapsible/divider
   + Media (PDP section gallery → block, U10) + Accept (from buy, no dynamic checkout) + Decline.
   Excluded: sticky/actions/line_property/popup/video_column/featured_reviews/recommendations. */
(function () {
  const OS = window.OS || {};
  const STAR_SVG = '<svg viewBox="0 0 24 24" width="16" height="16" fill="#fff" stroke="none" aria-hidden="true"><path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/></svg>';
  const ICO_PKG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M21 8l-9-5-9 5v8l9 5 9-5V8z"/><path d="M3.3 7.7L12 12.5l8.7-4.8M12 22V12.5"/></svg>';
  const ICO_RET = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/></svg>';
function savingFields(defaults) {
    const d = defaults || {};
    return [
      { key: 'show_saving', control: 'toggle', label: 'Show saving amount', default: d.show_saving == null ? false : d.show_saving, info: 'Only shows when the product has a compare-at price higher than the selling price.' },
      { key: 'saving_type', control: 'select', label: 'Type', default: d.saving_type || 'percentage', options: [
        { value: 'percentage', label: 'Percentage' }, { value: 'fixed', label: 'Fixed amount' },
        { value: 'text', label: 'Sale' }, { value: 'label', label: 'Saving text' },
      ], visibleWhen: (v) => !!v.show_saving },
      { key: 'saving_label', control: 'text', label: 'Saving text', default: d.saving_label || '', placeholder: 'e.g. Price after 34% Off', visibleWhen: (v) => !!v.show_saving && v.saving_type === 'label' },
      { key: 'saving_style', control: 'segmented', label: 'Saving style', default: d.saving_style || 'filled', options: [
        { value: 'filled', label: 'Filled' }, { value: 'outline', label: 'Outline' },
      ], visibleWhen: (v) => !!v.show_saving },
      { key: 'saving_position', control: 'segmented', label: 'Saving position', default: d.saving_position || 'right', options: [
        { value: 'left', label: 'Left' }, { value: 'right', label: 'Right' },
      ], visibleWhen: (v) => !!v.show_saving },
      { key: 'saving_bg', control: 'color', label: 'Saving background', default: d.saving_bg || '', allowTransparent: true, blankValue: () => ((window.OS && OS.themeColor) ? OS.themeColor('sale_color', '#D92D20') : '#D92D20'), info: 'Blank inherits the theme sale price color. Outline style uses this as border/text tint. T = transparent.', visibleWhen: (v) => !!v.show_saving },
      { key: 'saving_text_color', control: 'color', label: 'Saving text color', default: d.saving_text_color || '#ffffff', allowTransparent: true, blankValue: () => '#ffffff', visibleWhen: (v) => !!v.show_saving && v.saving_style !== 'outline' },
      { key: 'saving_icon', control: 'toggle', label: 'Show saving icon', default: d.saving_icon == null ? false : d.saving_icon, visibleWhen: (v) => !!v.show_saving },
    ];
  }

  function mediaSideCard(ctx) {
    const st = (ctx && ctx.sectionSettings) || {};
    return OS.productMediaSide(st);
  }
  function mediaThumbs(v) { return (v.media_mode || 'single') === 'thumbnails'; }

  const priceChrome = ctx => OS.productPriceChrome((ctx && ctx.sectionSettings) || {});
  const hasSave = v => v.show_saving !== false;
  const inlinePrice = { value: 'inline', label: 'Compact inline' };
  const compareAbove = { value: 'compare-above', label: 'Compare-at price above' };
  const priceSavingFields = savingFields({show_saving:true}).map(f => {
    switch (f.key) {
      case 'show_saving': return {...f, refreshPanel:true, info:'Show savings only when the reference price exceeds the selling price.'};
      case 'saving_type': return {...f, label:'Savings format', visibleWhen:hasSave};
      case 'saving_style': return {...f, default:'text', options:[{value:'text',label:'Text only'}, ...f.options], visibleWhen:hasSave};
      case 'saving_position': return {...f, control:'select', options:[
        {value:'left',label:'Before current price'}, {value:'right',label:'After current price'},
        {value:'below',label:'Below price group'}, {value:'compare',label:'Follow compare-at price'},
      ], visibleWhen:hasSave};
      case 'saving_bg': return {...f, label:v => v.saving_style === 'outline' ? 'Outline color' : 'Saving background',
        visibleWhen:v => hasSave(v) && ['filled','outline'].includes(v.saving_style)};
      case 'saving_text_color': return {...f, visibleWhen:v => hasSave(v) && v.saving_style === 'filled'};
      default: return f;
    }
  });

  const BLOCKS = {
    media: { name: 'Media', icon: 'image', unique: true, preview: '<div class="os-blkprev-media" style="width:72px;height:72px;border-radius:8px;background:#eef0f3"></div>', fields: [
      { key: 'use_custom_image', label: 'Custom image', control: 'toggle', default: false, refreshPanel: true,
        info: 'Empty uploads fall back to the product image. One image uses slot 1 only.' },
      { key: 'custom_image', label: 'Custom image 1', control: 'image', default: '',
        visibleWhen: (v) => !!v.use_custom_image },
      { key: 'custom_image_2', label: 'Custom image 2', control: 'image', default: '',
        visibleWhen: (v) => !!v.use_custom_image && (v.media_mode || 'single') !== 'single' },
      { key: 'custom_image_3', label: 'Custom image 3', control: 'image', default: '',
        visibleWhen: (v) => !!v.use_custom_image && (v.media_mode || 'single') !== 'single' },
      { key: 'custom_image_4', label: 'Custom image 4', control: 'image', default: '',
        visibleWhen: (v) => !!v.use_custom_image && (v.media_mode || 'single') !== 'single' },
      { key: 'custom_image_5', label: 'Custom image 5', control: 'image', default: '',
        visibleWhen: (v) => !!v.use_custom_image && (v.media_mode || 'single') !== 'single' },
      { key: 'sync_variant_image', label: 'Change image with variant', control: 'toggle', default: true,
        info: 'Only when reading product catalog images.',
        visibleWhen: (v) => !v.use_custom_image },
      { key: 'media_mode', label: 'Image display', control: 'select', default: 'single', refreshPanel: true, options: [
        { value: 'single', label: 'One image' },
        { value: 'carousel', label: 'Image carousel' },
        { value: 'thumbnails', label: 'Thumbnails' },
        { value: 'numbers', label: 'Numbers' },
      ] },
      { key: 'desktop_media_layout', control: 'select', label: 'Desktop layout', default: 'thumbs-bottom', options: [
        { value: 'thumbs-bottom', label: 'Horizontal thumbnail carousel' },
        { value: 'thumbs-left', label: 'Vertical thumbnail carousel' },
      ], visibleWhen: mediaThumbs },
      { key: 'mobile_thumbnails', control: 'toggle', label: 'Show mobile thumbnails', default: true, visibleWhen: mediaThumbs },
      { key: 'desktop_media_size', control: 'select', label: 'Media column width', default: 'medium', refreshPanel: true, options: [
        { value: 'small', label: 'Small' }, { value: 'medium', label: 'Medium' }, { value: 'large', label: 'Large' },
      ], info: 'Side-by-side cards only, including one image. Stacked cards keep this value and do not use it.',
        visibleWhen: (v, ctx) => mediaSideCard(ctx) },
      { key: 'image_position', label: 'Image position', control: 'segmented', default: 'image_left', options: [
        { value: 'image_left', label: 'Left' }, { value: 'image_right', label: 'Right' },
      ], info: 'Side-by-side cards only. Stacked cards keep this value and do not use it.',
        visibleWhen: (v, ctx) => mediaSideCard(ctx) },
      { key: 'image_ratio', label: 'Image ratio', control: 'segmented', default: 'square', options: [
        { value: 'square', label: 'Square' }, { value: 'portrait', label: 'Portrait' },
        { value: 'landscape', label: 'Landscape' },
      ] },
      { key: 'media_fit', label: 'Image fit', control: 'segmented', default: 'cover', options: [
        { value: 'cover', label: 'Cover' }, { value: 'contain', label: 'Contain' },
      ], info: 'Portrait with Contain fills the image width and keeps its original proportions.' },
      { key: 'image_size', label: 'Max size', control: 'range', default: 100, min: 20, max: 100, step: 1, unit: '%',
        info: 'Percentage of the media column. It does not set the column width.' },
      { key: 'image_style', label: 'Image style', control: 'segmented', default: 'default', options: [
        { value: 'default', label: 'Default' }, { value: 'soft_shadow', label: 'Soft shadow' },
      ] },
      { key: 'enable_zoom', control: 'toggle', label: 'Enable image zoom', default: true },
    ] },
    accept: { name: 'Accept', icon: 'cart', unique: true, preview: '<div class="os-blkprev-btns"><div class="b b1">Yes! Upgrade My Order!</div></div>', fields: [
      { sub: 'Add to cart' },
      { key: 'show_quantity', control: 'toggle', label: 'Show quantity selector', default: true },
      { key: 'show_add', control: 'toggle', label: 'Show button', default: true },
      { key: 'atc_layout', control: 'segmented', label: 'Style', default: 'with-quantity', options: [
        { value: 'with-quantity', label: 'Normal' }, { value: 'full-width', label: 'Full width' },
      ], visibleWhen: (v) => !!v.show_add },
      { key: 'atc_icon', control: 'select', label: 'Icon', default: 'bag-plus', options: ((window.OS_THEME_ICONS && window.OS_THEME_ICONS.options) ? window.OS_THEME_ICONS.options(true) : [{ value: 'none', label: 'None' }, { value: 'bag-plus', label: 'Bag plus' }, { value: 'gift', label: 'Gift' }, { value: 'heart', label: 'Heart' }, { value: 'star', label: 'Star' }]), visibleWhen: (v) => !!v.show_add },
      { key: 'atc_background', control: 'color', label: 'Background', default: '#FFC439', allowTransparent: true, blankValue: () => '#FFC439', visibleWhen: (v) => !!v.show_add, refreshPanel: true },
      { key: 'atc_border', control: 'color', label: 'Button border', default: '', allowTransparent: true, blankValue: (v) => {
        const bg = v && v.atc_background;
        if (bg && bg !== 'transparent') return bg;
        return '#FFC439';
      }, visibleWhen: (v) => !!v.show_add },
      { key: 'atc_text_color', control: 'color', label: 'Text', default: '#FFFFFF', allowTransparent: true, blankValue: () => '#FFFFFF', visibleWhen: (v) => !!v.show_add },
      { key: 'atc_shape', control: 'segmented', label: 'Button shape', default: 'pill', options: [
        { value: 'normal', label: 'Normal' }, { value: 'pill', label: 'Pill' }, { value: 'square', label: 'Square' }, { value: 'custom', label: 'Custom' },
      ] },
      { key: 'atc_custom_radius', control: 'range', label: 'Custom radius', min: 0, max: 40, step: 1, unit: 'px', default: 8, visibleWhen: (v) => (v.atc_shape || v.button_shape) === 'custom' },
      { key: 'accept_text', control: 'text', label: 'Accept button text', default: 'Add to my order · {total_amount}', info: 'Use {total_amount} for the amount due now.' },
      { key: 'subscribe_accept_text', control: 'text', label: 'Subscribe button text', default: 'Subscribe and pay {total_amount} now',
        info: 'Used when Subscribe is selected. {total_amount} is the amount due now, not later renewals. Every Accept on this page shares this text.',
        visibleWhen: (v) => v.show_subscription_option !== false },
      { key: 'show_subscription_consent', control: 'toggle', label: 'Show subscription consent checkbox', default: false, refreshPanel: true,
        info: 'Off: visitors can subscribe without an extra checkbox. On: they must check it before any Accept on this page can subscribe.',
        visibleWhen: (v) => v.show_subscription_option !== false },
      { key: 'subscription_consent_text', control: 'text', label: 'Subscription consent text',
        default: 'I agree to the recurring charge of {recurring}. {interval}.',
        info: '{total_amount} is due now. {recurring} is the later charge. {interval} is the delivery cadence.',
        visibleWhen: (v) => v.show_subscription_option !== false && !!v.show_subscription_consent },
      { key: 'accept_button_type', control: 'segmented', label: 'Accept button type', default: 'primary', options: [
        { value: 'primary', label: 'Primary' }, { value: 'secondary', label: 'Secondary' }, { value: 'plain', label: 'Plain' },
      ] },
      { key: 'accept_width', control: 'range', label: 'Width', default: 100, min: 1, max: 100, step: 1, unit: '%', preserveUnset: true,
        info: 'Percentage of the content container. Auto preserves the existing width until you adjust it.' },
      { key: 'require_second_click_accept', control: 'toggle', label: 'Require second click to accept', default: false, refreshPanel: true },
      { key: 'accept_confirm_text', control: 'text', label: 'Accept confirmation text', default: 'Click again to confirm', visibleWhen: (v) => !!v.require_second_click_accept },
      { key: 'quantity_label', control: 'text', label: 'Quantity label', default: 'Quantity', visibleWhen: (v) => v.show_quantity !== false },
      { key: 'default_quantity', control: 'number', label: 'Default quantity', default: 1, min: 1, max: 99, visibleWhen: (v) => v.show_quantity !== false },
      { key: 'set_min_quantity', control: 'toggle', label: 'Set min quantity', default: false, refreshPanel: true, visibleWhen: (v) => v.show_quantity !== false },
      { key: 'min_quantity', control: 'number', label: 'Min quantity', default: 1, min: 1, max: 99, visibleWhen: (v) => v.show_quantity !== false && !!v.set_min_quantity },
      { key: 'set_max_quantity', control: 'toggle', label: 'Set max quantity', default: false, refreshPanel: true, visibleWhen: (v) => v.show_quantity !== false },
      { key: 'max_quantity', control: 'number', label: 'Max quantity', default: 10, min: 1, max: 99, visibleWhen: (v) => v.show_quantity !== false && !!v.set_max_quantity },
      { key: 'show_subscription_option', control: 'toggle', label: 'Show subscription option', default: true },
      { key: 'button_background', control: 'color', label: 'Button color', default: '', allowTransparent: true, visibleWhen: () => false },
      { key: 'button_size', control: 'segmented', label: 'Button size', default: 'default', options: [
        { value: 'default', label: 'Default' }, { value: 'large', label: 'Large' },
      ] },
      { key: 'button_radius', control: 'range', label: 'Button radius', default: -1, min: -1, max: 24, step: 1, unit: 'px', visibleWhen: () => false },
      { key: 'show_payment_note', control: 'toggle', label: 'Show payment reassurance', default: true, refreshPanel: true },
      { key: 'payment_note', control: 'text', label: 'Payment reassurance', default: 'Uses the payment method from your completed checkout', visibleWhen: (v) => v.show_payment_note !== false },

    ]
  },
    decline: { name: 'Decline', icon: 'close', unique: true, preview: '<div style="text-decoration:underline;font-size:13px;color:#6B7280">No thanks, I\'ll pass</div>', fields: [
      { key: 'decline_text', control: 'text', label: 'Decline button text', default: 'No thanks, continue' },
      { key: 'decline_button_type', control: 'segmented', label: 'Decline button type', default: 'plain', options: [
        { value: 'primary', label: 'Primary' }, { value: 'secondary', label: 'Secondary' }, { value: 'plain', label: 'Plain' },
      ] },
      { key: 'decline_width', control: 'range', label: 'Width', default: 33, min: 1, max: 100, step: 1, unit: '%', preserveUnset: true,
        info: 'Percentage of the content container. Auto preserves the existing width until you adjust it.' },
      { key: 'require_second_click_decline', control: 'toggle', label: 'Require second click to decline', default: false, refreshPanel: true },
      { key: 'decline_confirm_text', control: 'text', label: 'Decline confirmation text', default: 'Click again to decline', visibleWhen: (v) => !!v.require_second_click_decline },
      { key: 'decline_color', control: 'color', label: 'Decline color', default: '', allowTransparent: true },
      { key: 'in_panel', control: 'toggle', label: 'Include decline in panel', default: false,
        info: 'When Product layout is 卡片2, place Decline under Accept inside the panel.' },
      { key: 'embedded', control: 'toggle', label: 'Show inside Product', default: true, info: 'Off hides this Decline block; use a bound standalone Decline section instead (next batch).' },
    ] },
    trust: { name: 'Trust line', icon: 'shield', unique: true, preview: '<div style="font-size:12px;color:#6B7280">ONE TIME FEE · FREE SHIPPING</div>', fields: [
      { key: 'text', control: 'textarea', label: 'Trust line', default: '',
        info: 'Optional reassurance near Yes/No, e.g. “100% Money-Back Guarantee”. Drag this block above/below Accept or Decline to change placement.' },
    ] },
    badges: { name: 'Badges and tags', icon: 'label', unique: true, preview:
      '<span class="pdp-tag" style="background:#103635">Best seller</span>' +
      '<span class="pdp-tag" style="background:#ffc439;color:#fff">Black Friday Sale</span>' +
      '<span class="pdp-tag sale outline" style="color:#d63a2f;background:#f9fafb;border:0;box-shadow:inset 0 0 0 1px rgba(214,58,47,.22);border-radius:5px;font-weight:700;height:24px;padding:2px 8px">Sale</span>',
      fields: [
      { sub: 'Valid custom tags' },
      { info: 'Use tag__hot_[DISPLAY_TEXT] or tag__new_[DISPLAY_TEXT]. Example: tag__hot_HOT, tag__new_NEW ARRIVAL' },
      { key: 'custom_tag_style', control: 'segmented', label: 'Tag style', default: 'filled', options: [
        { value: 'filled', label: 'Filled' }, { value: 'outline', label: 'Outline' },
      ] },
      { key: 'hot_badge_bg', control: 'color', label: 'Hot tag background', default: '', allowTransparent: true, blankValue: () => ((window.OS && OS.themeColor) ? OS.themeColor : function (_k, d) { return d; })('primary_color', '#000000') },
      { key: 'hot_badge_text_color', control: 'color', label: 'Hot tag text', default: '#ffffff', allowTransparent: true, blankValue: () => '#ffffff', visibleWhen: (v) => v.custom_tag_style !== 'outline' },
      { key: 'new_badge_bg', control: 'color', label: 'New tag background', default: '#FFC439', allowTransparent: true, blankValue: () => '#FFC439' },
      { key: 'new_badge_text_color', control: 'color', label: 'New tag text', default: '#ffffff', allowTransparent: true, blankValue: () => '#ffffff', visibleWhen: (v) => v.custom_tag_style !== 'outline' },
      { key: 'badge_icon', control: 'select', label: 'Badge icon', default: 'none', options: ((window.OS_THEME_ICONS && window.OS_THEME_ICONS.options) ? window.OS_THEME_ICONS.options(true) : [{ value: 'none', label: 'None' }, { value: 'fire', label: 'Fire' }, { value: 'heart', label: 'Heart' }, { value: 'truck', label: 'Truck' }, { value: 'star', label: 'Star' }]) },
      { key: 'badge_icon_image', control: 'image', label: 'Custom badge icon', default: '' },
      { sub: 'Product badges' },
      { key: 'show_sold_out', control: 'toggle', label: 'Show sold out badge', default: false },
      ...savingFields({ show_saving: false, saving_position: 'right' }),
      { key: 'badge_position', control: 'segmented', label: 'Badge position', default: 'left', options: [
        { value: 'left', label: 'Left' }, { value: 'right', label: 'Right' },
      ] },
      { key: 'badge_gap', control: 'range', label: 'Badge gap', min: 0, max: 24, step: 1, unit: 'px', default: 8 },
    ] },
    title: { name: 'Title', icon: 'heading', unique: true, preview: '<div class="os-blkprev-title">Knitted Santa Wine Bottle Cover</div>', fields: [
      { key: 'alt_title_enabled', control: 'toggle', label: 'Display alternative product title', default: false, refreshPanel: true },
      { key: 'alt_title', control: 'richtext', inlineTitle: true, autoHeight: true, label: 'Alternative product title', default: '', visibleWhen: (v) => !!v.alt_title_enabled },
      { key: 'title_size', control: 'range', label: 'Title font size', min: 10, max: 50, step: 1, unit: 'px', default: 18,
        info: 'Defaults to Theme › Typography › Heading font size. Templates may set an explicit size.' },
      { key: 'title_color', control: 'color', label: 'Title color', default: '', allowTransparent: true,
        info: 'Applies only to the title. Blank inherits the product text color.' },
      // Title description is freeform or metafield-backed — never product.description.
      { key: 'description', control: 'richtext', label: 'Description', default: '', maxlength: 1000, placeholder: 'Add description...', autoHeight: true,
        variables: [
          { value: '{title}', label: 'Product title' },
          { value: '{amount}', label: 'Offer price' },
          { value: '{compare_price}', label: 'Reference price' },
          { value: '{total_amount}', label: 'Total amount' },
          { value: '{discount}', label: 'Discount' },
          { value: '{savings}', label: 'Savings' },
        ],
        dynamicSource: { mode: 'metafields', includeProductFields: true } },
      { key: 'description_color', control: 'color', label: 'Description color', default: '#000000', allowTransparent: true, blankValue: () => ((window.OS && OS.themeColor) ? OS.themeColor : function (_k, d) { return d; })('text_color', '#000000') },
      { key: 'description_size', control: 'range', label: 'Description font size', min: 10, max: 50, step: 1, unit: 'px', default: 14 },
      { key: 'description_top', control: 'range', label: 'Description top padding', min: 0, max: 100, step: 1, unit: 'px', default: 0 },
      { key: 'description_bottom', control: 'range', label: 'Description bottom padding', min: 0, max: 100, step: 1, unit: 'px', default: 0 },
    ] },
    price: { name: 'Price', icon: 'priceTag', unique: true, preview: '<div class="os-blkprev-price"><span>$24.00</span><s>$32.00</s><span class="save">-25%</span></div>', fields: [
      { sub:'Discount' },
      { key:'discount_type', label:'Discount type', control:'segmented', default:'percentage', refreshPanel:true,
        coerce:value => ['fixed','fixed_unit','fixed_order'].includes(value) ? 'fixed_unit'
          : (value == null || value === '' || value === 'none' ? 'percentage' : value),
        options:[{value:'percentage',label:'% Off'}, {value:'fixed_unit',label:'Currency off'}],
        info:'Applied to each item’s current selling price.' },
      { key:'discount_value', label:'Discount value', control:'number', default:15, min:0, step:0.01, refreshPanel:true,
        unit:(v,ctx) => ['fixed','fixed_unit','fixed_order'].includes(v.discount_type) ? (ctx?.offer?.currency || 'USD') : '%',
        info:'Applied to each item’s current selling price. Empty or 0 means no discount.' },
      { key:'discount_name', label:'Discount name', control:'text', default:'', placeholder:'Optional internal name' },
      { render:(v,ctx) => OS.productDiscountPreview(v,ctx) },
      { sub:'Price display' },
      { key:'regular_price_layout', label:'Price layout', control:'select', default:'inline', visibleWhen:(_,ctx) => priceChrome(ctx) === 'regular',
        options:[inlinePrice, compareAbove, {value:'separate-prefix',label:'Separate price lines'}] },
      { key:'stacked_price_layout', label:'Price layout', control:'select', default:'compare-above', visibleWhen:(_,ctx) => priceChrome(ctx) === 'card2',
        options:[inlinePrice, compareAbove, {value:'compare-below',label:'Compare-at price below'}] },
      { key: 'size', control: 'range', label: 'Size', min: 10, max: 120, step: 1, unit: 'px', default: 24 },
      { key: 'show_taxes', control: 'toggle', label: 'Show tax status and shipping policy link', default: false },
      { key: 'show_compare_price', control: 'toggle', label: 'Show compare-at price', default: true },
      { key:'compare_label', control:'text', label:'Compare-at label', default:'', visibleWhen:v => v.show_compare_price !== false },
      { key:'unit_text', control:'text', label:'Unit text', default:'' },
      { key: 'price_prefix', control: 'text', label: 'Price prefix', default: '', info: 'Optional label before the product price, e.g. ONLY.' },
      { key: 'price_color', control: 'color', label: 'Price color', default: '', allowTransparent: true },
      { sub:'Savings display' },
      ...priceSavingFields,
      { key: 'savings_color', control: 'color', label: 'Savings color', default: '#121927', allowTransparent: true,
        visibleWhen:v => hasSave(v) && (!v.saving_style || v.saving_style === 'text') },
    ] },
    rating: { name: 'Rating', icon: 'starLine', preview:
      '<div class="os-blkprev-rate">' +
        '<span class="st">' + STAR_SVG + '</span><span class="st">' + STAR_SVG + '</span><span class="st">' + STAR_SVG + '</span><span class="st">' + STAR_SVG + '</span><span class="st">' + STAR_SVG + '</span>' +
      '</div>',
      fields: [
      { key: 'layout', control: 'segmented', label: 'Layout', default: 'default', options: [
        { value: 'default', label: 'Default' },
        { value: 'single-icon', label: 'Single' },
      ] },
      { key: 'star_style', control: 'select', label: 'Star style', default: 'boxed', options: [
        { value: 'regular', label: 'Regular' },
        { value: 'boxed', label: 'Boxed' },
      ], visibleWhen: (v) => (v.layout || 'default') === 'default' },
      { key: 'style', control: 'select', label: 'Content', default: 'stars-rating-custom',
        coerce: (value, v) => v.layout === 'single-icon' && value === 'stars-and-count' ? 'stars-and-reviews' : value || 'stars-rating-custom',
        options: (v) => {
        const opts = [
          { value: 'stars-and-reviews', label: 'Stars + rating + reviews' },
          { value: 'stars-rating-custom', label: 'Stars + rating + custom text' },
          { value: 'stars-custom', label: 'Stars + custom text' },
        ];
        if ((v.layout || 'default') === 'default') {
          opts.unshift({ value: 'stars-and-count', label: 'Stars + review count' });
        }
        return opts;
      } },
      { key: 'custom_text', control: 'text', label: 'Custom text', default: 'Trusted by 2000+', placeholder: 'e.g. Trusted by 2000+', reinjectWhenVisible: true, visibleWhen: (v) => v.style === 'stars-rating-custom' || v.style === 'stars-custom' },
      { key: 'underline_text', control: 'toggle', label: 'Underline text', default: false, visibleWhen: (v) => v.style === 'stars-rating-custom' || v.style === 'stars-custom' },
      { key: 'review_label', control: 'text', label: 'Review label', default: 'reviews', reinjectWhenVisible: true, visibleWhen: (v) => v.style === 'stars-and-count' || v.style === 'stars-and-reviews' },
      { key: 'size', control: 'range', label: 'Size', min: 8, max: 48, step: 1, unit: 'px', default: 14 },
      { key: 'color', control: 'color', label: 'Star color', default: '#0f3636', allowTransparent: true, blankValue: () => '#0f3636' },
      { key: 'text_color', control: 'color', label: 'Text color', default: '', allowTransparent: true, blankValue: () => ((window.OS && OS.themeColor) ? OS.themeColor : function (_k, d) { return d; })('text_color', '#000000') },
    ] },
    description: { name: 'Description', icon: 'text', unique: true, preview: '<div class="os-blkprev-copy">Soft knit bottle cover with festive trim. Perfect for holiday gifting.</div>', fields: [
      { key: 'text', control: 'richtext', label: 'Text', default: '', placeholder: 'Add product description...', dynamicSource: { label: 'Description', path: 'resource.description', defaultConnected: true } },
      { sub: 'Layout' },
      { key: 'width', control: 'segmented', label: 'Width', default: 'fit', options: [
        { value: 'fit', label: 'Fit' }, { value: 'fill', label: 'Fill' },
      ] },
      { key: 'alignment', control: 'segmented', label: 'Alignment', default: 'left', options: [
        { value: 'left', label: 'Left' }, { value: 'center', label: 'Center' }, { value: 'right', label: 'Right' },
      ], visibleWhen: (v) => v.width === 'fill' },
      { sub: 'Appearance' },
      { key: 'background', control: 'toggle', label: 'Background', default: false },
      { key: 'background_color', control: 'color', label: 'Background color', default: '#FFFFFF', allowTransparent: true, blankValue: () => '#FFFFFF', visibleWhen: (v) => !!v.background },
      { key: 'corner_radius', control: 'range', label: 'Corner radius', min: 0, max: 40, step: 1, unit: 'px', default: 0, visibleWhen: (v) => !!v.background },
      { sub: 'Padding' },
      { key: 'padding_top', control: 'range', label: 'Top', min: 0, max: 100, step: 1, unit: 'px', default: 0 },
      { key: 'padding_bottom', control: 'range', label: 'Bottom', min: 0, max: 100, step: 1, unit: 'px', default: 0 },
      { key: 'padding_left', control: 'range', label: 'Left', min: 0, max: 100, step: 1, unit: 'px', default: 0 },
      { key: 'padding_right', control: 'range', label: 'Right', min: 0, max: 100, step: 1, unit: 'px', default: 0 },
    ] },
    inventory: { name: 'Inventory', unique: true, preview: '<div class="os-blkprev-stock"><i></i><span>In stock · 24 left</span></div>', fields: [
      { key: 'show_count', control: 'toggle', label: 'Show inventory count', default: true },
      { key: 'custom_text', control: 'text', label: 'Custom text', default: '', placeholder: '' },
      { key: 'low_stock_threshold', control: 'number', label: 'Low stock threshold', default: 5, min: 0, max: 999 },
      { key: 'low_stock_text', control: 'text', label: 'Low stock text', default: 'Low stock - {n} items left', info: 'Use {n} for the remaining count.' },
      { key: 'sold_out_text', control: 'text', label: 'Sold out text', default: 'Sold out' },
      { key: 'status_style', control: 'segmented', label: 'Status style', default: 'dot', options: [
        { value: 'dot', label: 'Dot' }, { value: 'badge', label: 'Badge' }, { value: 'text-only', label: 'Text only' },
      ] },
      { key: 'in_stock_color', control: 'color', label: 'In stock color', default: '#10a443', allowTransparent: true, blankValue: () => '#10a443', info: 'Shown when inventory is above the low stock threshold. T = transparent.' },
      { key: 'status_color', control: 'color', label: 'Low stock color', default: '#f59e0b', allowTransparent: true, blankValue: () => '#f59e0b', info: 'Shown when inventory is at or below the low stock threshold. T = transparent.' },
      { key: 'font_size', control: 'range', label: 'Font size', min: 10, max: 50, step: 1, unit: 'px', default: 14 },
    ] },
    variant: { name: 'Variant picker', icon: 'variant', unique: true, preview:
      '<div class="os-blkprev-var">' +
        '<div class="os-blkprev-sw"><span style="background:#c4a484;box-shadow:0 0 0 1px #111,inset 0 0 0 3px #fff"></span><span style="background:#6b7280;box-shadow:0 0 0 1px rgba(0,0,0,.12)"></span><span style="background:#1f2937;box-shadow:0 0 0 1px rgba(0,0,0,.12)"></span></div>' +
        '<div class="os-blkprev-sz"><span class="on">S</span><span>M</span><span>L</span></div>' +
      '</div>',
      fields: [
      { key: 'hide_sold_out', control: 'toggle', label: 'Hide sold out variants', default: false },
      { key: 'picker_type', control: 'segmented', label: 'Selector style', default: 'buttons', options: [
        { value: 'dropdown', label: 'Dropdown' }, { value: 'buttons', label: 'Buttons' },
      ] },
      // Swatches: independent color-board control (default on). Cascades style + shape for both Buttons and Dropdown.
      { key: 'swatches', control: 'toggle', label: 'Swatches', default: true },
      { key: 'swatch_style', control: 'select', label: 'Style', default: 'color', options: [
        { value: 'color', label: 'Color swatches' },
        { value: 'image', label: 'Variant image' },
        { value: 'text', label: 'Text' },
      ], visibleWhen: (v) => v.swatches !== false },
      { key: 'shape', control: 'segmented', label: 'Shape', default: 'normal', options: [
        { value: 'normal', label: 'Normal' }, { value: 'circle', label: 'Circle' }, { value: 'square', label: 'Square' },
      ], visibleWhen: (v) => v.swatches !== false },
      { key: 'size_style', control: 'segmented', label: 'Size button style', default: 'default', options: [
        { value: 'default', label: 'Default' }, { value: 'outline', label: 'Outline' },
      ], visibleWhen: (v) => (v.picker_type || 'buttons') === 'buttons' },
      { key: 'swatch_ring', control: 'toggle', label: 'Swatch ring', default: false, info: 'Highlights the selected color swatch with a ring.', visibleWhen: (v) => v.swatches !== false },
      { key: 'show_group_title', control: 'toggle', label: 'Show group title', default: true, info: 'Shows Color / Size labels with the selected option name, and updates the name when the shopper switches variants.' },
      // nested_dropdown / show_sku_in_option / sku_display_name: 已下线, 旧数据仍静默读取渲染
    ] },
    icon_text: { name: 'Icon with text', preview:
      '<div class="os-blkprev-icons">' +
        '<div class="cell"><span class="ico">' + ICO_PKG + '</span><span>Orders over $50 ship free</span></div>' +
        '<div class="cell"><span class="ico">' + ICO_RET + '</span><span>30 day returns</span></div>' +
      '</div>',
      fields: [
      { key: 'layout', control: 'segmented', label: 'Layout', default: 'horizontal', options: [
        { value: 'horizontal', label: 'Horizontal' }, { value: 'vertical', label: 'Vertical' },
      ], info: 'How the three items are arranged as a group.' },
      { key: 'item_layout', control: 'segmented', label: 'Item layout', default: 'icon-left', options: [
        { value: 'icon-left', label: 'Icon left' }, { value: 'icon-top', label: 'Icon top' },
      ] },
      { key: 'alignment', control: 'segmented', label: 'Alignment', default: 'left', options: [
        { value: 'left', label: 'Left' }, { value: 'center', label: 'Center' }, { value: 'right', label: 'Right' },
      ] },
      { key: 'font', control: 'select', label: 'Title font family', default: 'body', options: [
        { value: 'body', label: 'Body font' }, { value: 'heading', label: 'Heading font' },
      ] },
      { key: 'size', control: 'range', label: 'Title size', min: 10, max: 48, step: 1, unit: 'px', default: 16 },
      { key: 'icon_size', control: 'range', label: 'Icon size', min: 16, max: 96, step: 1, unit: 'px', default: 20 },
      { key: 'item_gap', control: 'range', label: 'Item gap', min: 4, max: 48, step: 1, unit: 'px', default: 24 },
      { key: 'icon_text_gap', control: 'range', label: 'Icon / text gap', min: 0, max: 32, step: 1, unit: 'px', default: 8 },
      { key: 'background', control: 'toggle', label: 'Show background', default: false },
      { key: 'background_color', control: 'color', label: 'Background color', default: '#f6f6f6', allowTransparent: true, blankValue: () => '#f6f6f6', visibleWhen: (v) => !!v.background },
      { key: 'corner_radius', control: 'range', label: 'Corner radius', min: 0, max: 40, step: 1, unit: 'px', default: 10, visibleWhen: (v) => !!v.background },
      { key: 'text_color', control: 'color', label: 'Text color', default: '', allowTransparent: true, blankValue: () => ((window.OS && OS.themeColor) ? OS.themeColor : function (_k, d) { return d; })('text_color', '#000000') },
      { key: 'icon_color', control: 'color', label: 'Icon color', default: '', allowTransparent: true, blankValue: () => ((window.OS && OS.themeColor) ? OS.themeColor : function (_k, d) { return d; })('primary_color', '#000000') },
      { key: 'card_style', control: 'segmented', label: 'Card style', default: 'none', options: [
        { value: 'none', label: 'None' }, { value: 'outline', label: 'Outline' }, { value: 'filled', label: 'Filled' },
      ] },
      { sub: 'Content' },
      { tip: 'Choose an icon or add an image for each column or row.' },
      { key: 'icon_1', control: 'select', label: 'First icon', default: 'box', options: ((window.OS_THEME_ICONS && window.OS_THEME_ICONS.options) ? window.OS_THEME_ICONS.options(true) : [{ value: 'none', label: 'None' }, { value: 'fire', label: 'Fire' }, { value: 'heart', label: 'Heart' }, { value: 'truck', label: 'Truck' }, { value: 'star', label: 'Star' }]) },
      { key: 'image_1', control: 'image', label: 'First image / logo', default: '', info: 'Custom image replaces the built-in icon. Use for trust logos such as BBC / Forbes.' },
      { key: 'first_heading', control: 'richtext', inlineHtml: true, label: 'First heading', default: 'Orders over $50 ship free', autoHeight: true, info: 'Leave the heading label blank to hide the icon column.' },
      { key: 'first_content', control: 'richtext', label: 'First content', default: '', autoHeight: true, placeholder: 'Add description...' },
      { key: 'icon_2', control: 'select', label: 'Second icon', default: 'return', options: ((window.OS_THEME_ICONS && window.OS_THEME_ICONS.options) ? window.OS_THEME_ICONS.options(true) : [{ value: 'none', label: 'None' }, { value: 'fire', label: 'Fire' }, { value: 'heart', label: 'Heart' }, { value: 'truck', label: 'Truck' }, { value: 'star', label: 'Star' }]) },
      { key: 'image_2', control: 'image', label: 'Second image / logo', default: '' },
      { key: 'second_heading', control: 'richtext', inlineHtml: true, label: 'Second heading', default: '30 day returns', autoHeight: true, info: 'Leave the heading label blank to hide the icon column.' },
      { key: 'second_content', control: 'richtext', label: 'Second content', default: '', autoHeight: true, placeholder: 'Add description...' },
      { key: 'icon_3', control: 'select', label: 'Third icon', default: 'star', options: ((window.OS_THEME_ICONS && window.OS_THEME_ICONS.options) ? window.OS_THEME_ICONS.options(true) : [{ value: 'none', label: 'None' }, { value: 'fire', label: 'Fire' }, { value: 'heart', label: 'Heart' }, { value: 'truck', label: 'Truck' }, { value: 'star', label: 'Star' }]) },
      { key: 'image_3', control: 'image', label: 'Third image / logo', default: '' },
      { key: 'third_heading', control: 'richtext', inlineHtml: true, label: 'Third heading', default: '', autoHeight: true, info: 'Leave the heading label blank to hide the icon column.' },
      { key: 'third_content', control: 'richtext', label: 'Third content', default: '', autoHeight: true, placeholder: 'Add description...' },
    ] },
    sku: { name: 'SKU', unique: true, preview: '<div class="os-blkprev-sku">SKU: AURA-KNIT-01</div>', fields: [
      { key: 'text_style', control: 'select', label: 'Text style', default: 'body', options: [
        { value: 'body', label: 'Body' }, { value: 'subtitle', label: 'Subtitle' }, { value: 'uppercase', label: 'Uppercase' },
      ] },
    ] },
    text: { name: 'Text', icon: 'text', preview: '<div class="os-blkprev-copy">Add supporting product information.</div>', fields: [
      { key: 'text', control: 'richtext', label: 'Text', default: 'Add supporting product information.', dynamicSource: { label: 'Text', path: 'resource.text' } },
      { key: 'text_style', control: 'select', label: 'Text style', default: 'body', options: [
        { value: 'body', label: 'Body' }, { value: 'subtitle', label: 'Subtitle' }, { value: 'uppercase', label: 'Uppercase' },
      ] },
    ] },
    collapsible: { name: 'Collapsible row', preview: '<div class="os-blkprev-row"><span>Overview</span><span>+</span></div>', fields: [
      { key: 'heading', control: 'richtext', textFormat: 'inline', autoHeight: true, label: 'Heading', default: 'Overview' },
      { key: 'icon', control: 'select', label: 'Icon', default: 'none', options: ((window.OS_THEME_ICONS && window.OS_THEME_ICONS.options) ? window.OS_THEME_ICONS.options(true) : [{ value: 'none', label: 'None' }, { value: 'fire', label: 'Fire' }, { value: 'heart', label: 'Heart' }, { value: 'truck', label: 'Truck' }, { value: 'star', label: 'Star' }]) },
      { key: 'content', control: 'richtext', label: 'Content', default: 'Add product details such as fit, materials, care, or shipping notes.', autoHeight: true, dynamicSource: { mode: 'metafields', includeProductFields: true } },
      { key: 'open', control: 'toggle', label: 'Open by default', default: false },
      { key: 'accordion_mode', control: 'toggle', label: 'Accordion mode', default: false, info: 'When on, only one row stays open at a time.' },
      { key: 'icon_position', control: 'segmented', label: 'Icon position', default: 'right', options: [
        { value: 'left', label: 'Left' }, { value: 'right', label: 'Right' },
      ] },
      { info: 'Mobile order reuses the desktop block order.' },
    ] },
    price_breakdown: { name: 'Price breakdown', icon: 'layers', align: 'new', unique: true, preview: '<div class="os-blkprev-copy" style="font-size:11px;line-height:1.5;text-align:right">Shipping Free</div>', fields: [
      { key: 'shipping_mode', label: 'Shipping option', control: 'select', default: 'free', refreshPanel: true, options: [
        { value: 'free', label: 'Free shipping' },
        { value: 'specific', label: 'Specific rate' },
      ] },
      { key: 'shipping_amount', label: 'Shipping rate', control: 'number', default: 4.99, min: 0, step: 0.01,
        visibleWhen: (v) => v.shipping_mode === 'specific' },
      { key: 'shipping_line_name', label: 'Shipping line name', control: 'text', default: 'Shipping' },
      { key: 'show_breakdown', control: 'toggle', label: 'Show shipping and tax breakdown', default: true, refreshPanel: true,
        info: 'Turning this off, hiding the block, or removing it keeps the shipping charge. Re-add the block to edit the saved rate.' },
      { info: 'Taxes are calculated at checkout based on your shipping address. A $0 tax line is hidden.',
        visibleWhen: (v) => !v || v.show_breakdown !== false },
      { key: 'show_extra', control: 'toggle', label: 'Show extra details in breakdown (subtotal, discount, etc.)', default: false, refreshPanel: true,
        visibleWhen: (v) => !v || v.show_breakdown !== false },
      { key: 'show_free_shipping', control: 'toggle', label: 'Show free shipping in breakdown', default: true, refreshPanel: true,
        visibleWhen: (v) => !v || (v.show_breakdown !== false && v.show_extra !== false),
        info: 'Only applies when shipping is $0.' },
      { key: 'alignment', control: 'select', label: 'Alignment', default: 'stack_right', refreshPanel: true,
        options: [{ value: 'stack_right', label: 'Match block width' }, { value: 'full_width', label: 'Full width' }],
        info: 'Width does not change the block order.',
        visibleWhen: (v) => !v || v.show_breakdown !== false },
    ] },
    divider: { name: 'Separator', preview: '<div class="os-blkprev-line"></div>', fields: [
      { key: 'color', control: 'color', label: 'Color', default: '#E5E5E5', allowTransparent: true, blankValue: () => ((window.OS && OS.themeColor) ? OS.themeColor : function (_k, d) { return d; })('border_color', '#E5E5E5'), info: 'Blank inherits Theme › Colors › Border. T = transparent.' },
      { key: 'thickness', control: 'range', label: 'Thickness', min: 1, max: 6, step: 1, unit: 'px', default: 1 },
      { key: 'padding_top', control: 'range', label: 'Padding Top', min: 0, max: 100, step: 1, unit: 'px', default: 0 },
      { key: 'padding_bottom', control: 'range', label: 'Padding Bottom', min: 0, max: 100, step: 1, unit: 'px', default: 0 },
    ] }
  };

  // Old drafts eagerly materialized PDP defaults, even if nobody edited the
  // controls. Preserve their rendered preset until an ambiguous default is
  // explicitly chosen. Raw legacy values are never deleted or overwritten.
  BLOCKS.accept.appearance = (v, section = {}) => {
    const changed = v.accept_appearance_edits || {};
    const legacyBg = v.button_background || section.button_background;
    const legacyR = v.button_radius ?? section.button_radius;
    const type = v.accept_button_type || section.accept_button_type || 'primary';
    const typed = type === 'secondary' || type === 'plain';
    const paint = value => typeof value === 'string' && /^(?:transparent|#[\da-f]{3,4}|#[\da-f]{6}|#[\da-f]{8})$/i.test(value) ? value : '';
    const storedBg = paint(v.atc_background), storedText = paint(v.atc_text_color);
    const explicitBg = storedBg && (changed.atc_background || storedBg.toLowerCase() !== '#ffc439');
    const bg = explicitBg ? storedBg : typed ? (type === 'plain' ? 'transparent' : '#ffffff') : paint(legacyBg) || storedBg || 'var(--ck-btn-bg)';
    const color = storedText && (changed.atc_text_color || storedText.toLowerCase() !== '#ffffff')
      ? storedText : typed ? '#121927' : paint(section.button_text_color) || 'var(--ck-btn-text)';
    const legacyPx = Number(legacyR) >= 0 && legacyR != null && legacyR !== '' ? Math.min(24, Number(legacyR)) : v.atc_custom_radius;
    const shape = changed.atc_shape || (v.atc_shape && v.atc_shape !== 'pill') ? v.atc_shape : legacyPx != null ? 'custom' : 'normal';
    const radius = shape === 'custom' ? Math.max(0,Math.min(40,Number(changed.atc_shape || v.atc_shape === 'custom' ? v.atc_custom_radius ?? 8 : legacyPx))) : shape === 'square' ? 0 : shape === 'pill' ? 999 : null;
    const layout = changed.atc_layout || v.atc_layout === 'full-width' ? v.atc_layout : 'full-width';
    const icon = changed.atc_icon || (v.atc_icon && v.atc_icon !== 'bag-plus') ? v.atc_icon : 'none';
    const border = paint(v.atc_border) || (explicitBg ? bg : type === 'secondary' ? '#d1d5db' : 'transparent');
    return {bg,color,radius,shape,layout,icon,border};
  };
  window.OS_OFFER_PRODUCT_BLOCKS = BLOCKS;
})();
