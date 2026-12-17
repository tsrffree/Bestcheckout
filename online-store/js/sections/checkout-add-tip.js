/* Checkout · Add tip — optional buyer tip on the Checkout page only.
   Presence on the page is the only switch. Hidden or absent sections do not
   show or collect a tip. Catalog order is not page-tree order. */
(function () {
  if (!window.OS) return;

  const LIMIT_HELP = 'Tips can\'t exceed the selected limits. If both are on, the lower limit applies. Off means no cap.';

  function plainCopy(value) {
    if (window.BSRichText && typeof window.BSRichText.titleText === 'function') {
      return String(window.BSRichText.titleText(value) || '').replace(/\u00a0/g, ' ').trim();
    }
    return String(value || '').replace(/<[^>]+>/g, '').replace(/\u00a0/g, ' ').trim();
  }

  function copyIssue(text, emptyMessage) {
    if (!text) return emptyMessage;
    const tokens = text.match(/\{[^{}]*\}/g) || [];
    if (tokens.some((token) => token !== '{shop_name}')) return 'Use only the Store name variable.';
    if (/[{}]/.test(text.replace(/\{shop_name\}/g, ''))) return 'Use only the Store name variable.';
    return '';
  }

  function clampPresetOverMax(value) {
    const text = String(value == null ? '' : value).trim();
    if (!/^\d+(\.\d{1,2})?$/.test(text)) return value;
    return Number(text) > 100 ? '100' : value;
  }

  function presetFieldIssue(value) {
    const clamped = clampPresetOverMax(value);
    const text = String(clamped == null ? '' : clamped).trim();
    if (!text) return '';
    if (!/^\d+(\.\d+)?$/.test(text) || !(Number(text) > 0)) return 'Enter a percentage greater than 0 and up to 100.';
    if (/\.\d{3,}$/.test(text)) return 'Use at most 2 decimal places.';
    return '';
  }

  function presetIssue(values) {
    const presets = [values.preset_1, values.preset_2, values.preset_3].map((value) => String(value == null ? '' : value).trim());
    if (!presets.some(Boolean)) return 'Enter at least one percentage.';
    const seen = new Set();
    for (let i = 0; i < presets.length; i++) {
      const fieldIssue = presetFieldIssue(presets[i]);
      if (fieldIssue) return fieldIssue;
      if (!presets[i]) continue;
      const amount = Number(presets[i]);
      if (seen.has(amount)) return 'Enter different percentages.';
      seen.add(amount);
    }
    return '';
  }

  OS.register('checkout-add-tip', {
    name: 'Add tip',
    icon: 'badgePercent',
    singleton: true,
    defaultZone: 'payment',
    schema: [
      { sub: 'Settings' },
      { key: 'collapsed', label: 'Hide tipping options until customers choose to add a tip', control: 'toggle', default: true, refreshPanel: false,
        info: 'When on, tip options stay hidden until the customer chooses to add a tip.' },
      { key: 'preset_1', label: 'Preset 1', control: 'text', default: '10', unit: '%', placeholder: '10',
        clampMax: 100, coerce: clampPresetOverMax,
        error: (values) => presetFieldIssue(values && values.preset_1) },
      { key: 'preset_2', label: 'Preset 2', control: 'text', default: '15', unit: '%', placeholder: '15',
        clampMax: 100, coerce: clampPresetOverMax,
        error: (values) => presetFieldIssue(values && values.preset_2) },
      { key: 'preset_3', label: 'Preset 3', control: 'text', default: '20', unit: '%', placeholder: '20',
        clampMax: 100, coerce: clampPresetOverMax,
        error: (values) => presetFieldIssue(values && values.preset_3) },
      { sub: 'Content' },
      { key: 'heading', label: 'Heading', control: 'text', default: 'Add tip', placeholder: 'Add tip',
        coerce: (value) => (value == null ? 'Add tip' : value) },
      { key: 'checkbox_label', label: 'Content', control: 'richtext', textFormat: 'inline', autoHeight: true,
        default: 'Show your support for the team at {shop_name}', placeholder: 'Show your support for the team at {shop_name}',
        variables: [{ value: '{shop_name}', label: 'Store name' }] },
      { key: 'thank_you_message', label: 'Thank-you message', control: 'text', default: 'Thank you, we appreciate it.', placeholder: 'Thank you, we appreciate it.' },
      { sub: 'Tip limits' },
      { render: () => '<div class="os-fhint" style="margin:0 0 12px">' + LIMIT_HELP + '</div>' },
      { key: 'limits_enabled', label: 'Set tip limits', control: 'toggle', default: true, refreshPanel: true },
      { key: 'limit_subtotal', label: 'Product total after discounts', control: 'toggle', default: true, refreshPanel: true,
        visibleWhen: (values) => values.limits_enabled !== false },
      { key: 'limit_custom', label: 'Custom amount', control: 'toggle', default: true, refreshPanel: true,
        visibleWhen: (values) => values.limits_enabled !== false },
      { key: 'custom_limit_amount', label: 'Maximum amount', control: 'text', default: '1000', placeholder: '1000',
        info: 'USD. Converted with the store exchange rate when checkout is not in USD.',
        visibleWhen: (values) => values.limits_enabled !== false && values.limit_custom !== false },
      { sub: 'Style' },
      { key: 'selected_color', label: 'Selected color', control: 'color', default: '',
        blankValue: () => ((window.OS && OS.ckAccentColor) ? OS.ckAccentColor() : '#121212'),
        info: 'Leave empty to use the Theme color.' },
    ],
    validate(settings) {
      const issues = [];
      const preset = presetIssue(settings || {});
      if (preset) issues.push(preset);
      const labelIssue = copyIssue(plainCopy(settings && settings.checkbox_label), 'Checkbox label is required.');
      if (labelIssue) issues.push(labelIssue);
      const thanks = String((settings && settings.thank_you_message) || '').trim();
      const thanksIssue = copyIssue(thanks, 'Thank-you message is required.');
      if (thanksIssue) issues.push(thanksIssue);
      if (settings && settings.limits_enabled !== false) {
        if (settings.limit_subtotal === false && settings.limit_custom === false) issues.push('Select at least one tip limit.');
        if (settings.limit_custom !== false) {
          const amount = String(settings.custom_limit_amount == null ? '' : settings.custom_limit_amount).trim();
          if (!/^\d+(\.\d{1,2})?$/.test(amount) || !(Number(amount) > 0)) issues.push('Enter a custom amount greater than 0.');
          else if (/\.\d{3,}$/.test(amount)) issues.push('Use at most 2 decimal places.');
        }
      }
      return issues;
    },
    render(settings, blocks, ctx) {
      if (window.OS && typeof OS.ckTipMarkup === 'function') return OS.ckTipMarkup(settings, ctx);
      return '<div class="cksec ck-tipping"><h2 class="ck-h">Add tip</h2></div>';
    },
  });
})();
