# Selector v2 / 2026-12-07

Source: https://shopify.dev/docs/storefronts/themes/architecture/settings/input-settings#selector-fields

Approved rule: 2-5 options, no group, all labels fit -> segmented. More than 5, grouped, or overflow -> dropdown.
No character threshold or cross-template 3-option rule.

## Implementation
- Shared interactive selector with 2/3/4/5/6 options, short/long labels, Chinese/English, meaningful horizontal/vertical grouping and panel width.
- Actual DOM button measurement including padding; ResizeObserver and document.fonts ready/loadingdone recalculate.
- Width cannot exceed actual containing panel. Hidden measurement uses clipped zero-width container to avoid page overflow.
- Value and focused option survive appearance changes. Removed option value is retained with explicit re-selection notice.
- Existing confirmed segmented/select reviews migrate to pending with visible version notice; notes and previous status retained. Other category reviews untouched.
- Old discount demo moved beside the existing numeric discount example, calculation unchanged.
- Keyboard is this demo's implementation, not claimed as Shopify runtime behavior. Segment supports button Tab/Enter. Dropdown ArrowUp/Down/Home/End update selection directly.

## Browser results
- Chinese and English short labels, 600px: 2/3/4/5 segmented; 6 dropdown.
- English five options required 275.8px. Chinese five required 184px.
- English two long options required 455.5px; narrow 180px dropdown, wide 900px segmented.
- Meaningful group forces dropdown.
- Selected option-2 and focus survive narrow dropdown -> wide segmented; no lost value.
- Segment Enter selected option-2. Dropdown ArrowDown selected option-2 and retained SELECT focus.
- Old confirmed review became pending, visible needs-review notice, migration-test-note preserved after reload. Unchanged toggle review remained confirmed. Test records restored to pre-test empty state.
- 1440 viewport no horizontal overflow. 390 viewport scrollWidth exactly 390, long labels dropdown with 324px available.
- Script syntax checks passed; local service HTTP 200.

Screenshots:
- /var/folders/h2/r568lvx56mx5ljp_kx9zw16w0000gn/T/cursor/screenshots/selector-v2-desktop.png
- /var/folders/h2/r568lvx56mx5ljp_kx9zw16w0000gn/T/cursor/screenshots/selector-v2-mobile.png

## Panel width references / 2026-12-07
- [Shopify official help](https://help.shopify.com/en/manual/online-store/themes/customizing-themes/theme-editor/features-overview): double-sidebar mode starts at a browser width of 1600px. This is a viewport threshold. The help page does not specify a panel or field width. Shopify editor dimensions remain unverified (login CAPTCHA).
- [BC public editor build](https://shop-theme.bestfulfill.top/assets/CheckoutThemeEditor-CEJoG-9L.js): verified `leftPanelWidth:300` and `rightPanelWidth:300`.
- Live editor (2026-12-07, 1920 viewport, Upsell New customer offer): outer `.ve-config` **300px**, `.ve-panel-stack` 288px with 10px side padding, field content **268px**. Evidence: [live-panel-width-20261207.md](../../docs/test-evidence/four-authorized-20261207/live-panel-width-20261207.md).
- [BC local prototype geometry](../../docs/test-evidence/four-authorized-20261207/geometry.json): at a 1440px viewport the right panel measured 340px, its scroll container 339px, and the discount field and segmented control each 319px.
- Review lab default simulates **268px** (live field). Presets: 268 / 300 / 319 / 340.

 Boundary: isolated review page only. No business editor / PRD / push. Other category logic preserved. No claim of Shopify engine or full accessibility parity.

## Follow-up: actual grouping
- Reproduced on 1440px and 390px: enabling groups with Left and Center previously rendered a dropdown with just one horizontal group. Both labels fit.
- The demo now counts distinct groups in the displayed options. Left/Center/Right alone do not force a dropdown. Top/Bottom introduce a vertical group. Auto belongs to a separate automatic group.
- Isolated Chrome regression: 40 short-label cases (2 viewport widths x 2 languages x 2 group settings x 5 option counts), all passed. Neither viewport overflowed.
- Two long English options switched from dropdown at 180px to segments at 900px. Option values survived appearance changes, Home/Enter worked, and a removed selection was restored when its option returned.
- Discount example: fixed 123.456 committed as 123.46; switching to percent clamped it to 100.00. Alternative title retained exactly three visible toolbar buttons.
- Migration in a fresh browser context kept the previous note, changed the old selector confirmation to pending, left the toggle confirmation alone, and retained an edited note after reload. No merchant review records were changed by this test.
