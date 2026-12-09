# Lasso integration, 2026-12-09

Runtime baseline: `origin/main` at `e3d3248`. Tested runtime: `5aaf58c`. The server serves a Git archive under `/Bestcheckout/`, without a second copy at the domain root.

- `smoke.json`: 7 named template seeds x Upsell/Downsell x 1440/390, measured in the editor's buyer preview. Checks the page width, horizontal overflow, decoded image elements, local image path, visible Accept controls, HTTP errors and uncaught browser errors. TSL One intentionally uses an external Accept. This is not a pixel comparison, video playback test or payment test.
- `styles.json`: On a saved Small draft in each direction, change to Notice bar, Chip / capsule, then Plain text in the editor. Save and reload after each selection. Compare the rendered class, computed color, radius and padding before and after reopening, and compare the restored Plain text with the initial saved draft.
- `tokens.json`: Six tokens in Static content and Media with text, Product copy, a single Accept label containing both historical `{amount}` and new `{total_amount}`, and the price breakdown. Compare the active quote with the text for percentage discount, buyer quantity increment, and a changed fixed discount and shipping charge. The fixture intentionally changes discount and shipping together in the third case. Tests do not contact any merchant or process any payment.
- `../multi-offer-legacy.cjs` also passed against this server: 4 initial cards, sparse save/reopen, snapshot migration, mobile and local simulated acceptance.

Reproduce with Chrome and Playwright Core already installed, using `BC_BASE` for the app URL and optionally `PLAYWRIGHT_CORE` for the module location. `curl` is used to fetch actual public CDN assets for the browser; no replacement placeholder images are supplied.

```sh
for mode in styles tokens smoke; do
  BC_RESULTS=/tmp/bc-review-results node docs/test-evidence/lasso-integration-20261209/check.cjs "$mode" || exit 1
done
node docs/test-evidence/multi-offer-legacy.cjs
```
