# Config controls review / 2026-12-07

## Delivery
- Local page: http://127.0.0.1:18979/reviews/config-controls/index.html
- Only added isolated review assets. No existing business source edits, commits, pushes or PRD changes.
- Reuses assets/richtext-editor.js read-only. No new dependencies.
- Nine categories, bilingual field names, evidence boundaries, differences, review status and notes.
- Local storage key: bc-control-review-v1. Only review decisions and notes persist; demo inputs reset on reload.

## Browser verification
- Segmented click Currency off updated label to Discount amount and removed max.
- Range typing 7 yielded draft 7 / committed 0 / slider 0; Enter yielded committed 7.
- Select ArrowDown yielded draft Plain text / committed Notice bar; Escape cancelled.
- Checkbox click and Space restored checked true and dependent field visibility.
- Percentage 123.456 then blur yielded 100.00, increase disabled.
- T clicked twice yielded Transparent.
- Shared richtext input updated readout; title selected text + B yielded `<b>Your product title</b>`.
- Local PNG File was generated in browser and delivered through DataTransfer to the file input change handler. Blob preview loaded at 160px natural width; Remove cleared it. Native OS picker and video decoding were not exercised.
- CSS textarea recorded draft text without injecting styles.
- Review status adjust and note survived reload.
- Export downloaded bestcheckout-control-review.json; file was read and contained review status, note and demo values.
- Reset cancel preserved note; reset confirm cleared only test review records. Final persisted reviews is `{}`; no categories were accepted on the user's behalf.
- Desktop viewport 1440: no horizontal page overflow. Segmented 32px / child 28px / radius 4px; switch 28x16 / radius 2px; text 32px / radius 4px / font 12px.
- Mobile viewport 390: document scrollWidth 390; no main descendants exceeded viewport.
- JavaScript syntax check passed; local page HTTP 200.

## Boundaries
- Existing evidence report ebe887ba-e570-40f7-aef9-c9a80542e179, full baseline and follow-up findings, used without re-crawling live pages.
- Live evidence from New customer offer / Upsell, displayed shop brand plus. Not asserted to be lidj.
- This is an interactive spec adapter, not Ant Design / TinyMCE engine parity or global replacement.
- Resource picker, ordered variants and product mappings are not implemented. Date is described from build evidence only, no fake date field.
- CSS is explicitly a text draft, not the live code editor.
- Shared richtext maxlength / toolbar differences remain disclosed. Missing icon library entry is hidden in this isolated page.
- Full disabled / error / keyboard matrix, media upload / cancellation / failures, live Enter select behavior remain unverified.
- Difference descriptions are the evidence snapshot, not a guarantee that concurrent prototype changes have not superseded them.

## Screenshots
- Desktop: /var/folders/h2/r568lvx56mx5ljp_kx9zw16w0000gn/T/cursor/screenshots/desktop.png
- Mobile: /var/folders/h2/r568lvx56mx5ljp_kx9zw16w0000gn/T/cursor/screenshots/config-controls-mobile.png
