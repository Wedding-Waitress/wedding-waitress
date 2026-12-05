# Public Budget and Tables refresh — 5 December 2026

Local previews: http://127.0.0.1:8080/event-budget-planner and http://127.0.0.1:8080/tables. No deployment.

## Completed changes

- Both approved pages now use a shared, opt-in photographic presentation with warm white/ivory backgrounds, espresso and Playfair Display typography, generous spacing and equal-sized cards. All original copy, card order, destinations and signup behavior are retained.
- Budget hero: only its displayed heading changes to Budget. Tables hero remains unchanged. Both retain their exact existing hero asset, lead, breadcrumbs, buttons and note; hero styles and the manifest are untouched.
- Products dropdown: only the desktop and mobile budget entry changes from Event Budget Planner to Budget Planner. Catalogue names, dashboard tool title, footer wording, SEO titles and routes stay unchanged.
- Demonstration: each original photo source and its alt text are retained. The image renders larger on desktop via a wider, page-only demonstration container and fades into the ivory section. Text stays to the right on desktop and stacks below on mobile.
- Benefits: original three titles and descriptions on each page, now with unique relevant photos and equal dimensions. Budget uses calculator/budget notes, an expense consultation and a couple reviewing budget paperwork. Tables uses reception-table capacity, seating-planning paperwork and a printed seating-chart display.
- Related planning flow: Budget keeps My Events, Run Sheet and Tables. Tables keeps Guest List & RSVP, Individual Table Charts, Full Seating Chart and Name Place Cards. All use relevant realistic photos and retain their full-card links. The fourth Tables card stays left-aligned at the same size.
- Event workflow: original Weddings, Corporate Events and Birthdays & Parties remain in order with their existing text and links; reuse varied existing event photography and warm champagne/blush surfaces.
- The existing dark espresso connects section is preserved exactly. Both final CTAs reuse the approved centered signup presentation, with the unchanged no-credit-card sentence displayed beneath the trial sentence.

## Files changed

- src/components/Layout/RefreshedPlanningProductPage.tsx: shared presentation, restricted by type and route opt-in to Budget and Tables; reads existing product/event data and reuses existing header, footer, hero and signup components.
- src/styles/RefreshedPlanningProducts.css: scoped styles for these page sections; excludes hero images.
- src/components/Layout/RefreshedPlanningProductPage.test.tsx: copy, card order, destinations, original demo images and thirteen-language Budget title regression checks.
- src/pages/products/PublicProductRoutes.tsx: swap only the two requested page component bindings.
- src/components/Layout/Header.tsx: two budget dropdown label expressions only.
- src/i18n/publicBudgetRefreshCopy.ts and src/i18n/usePublicCopy.ts: short Budget title in thirteen languages. Budget Planner reuses the existing translated wording.
- public/images/planning-products/: 32 responsive WebP derivatives of sixteen existing photographs. No generated substitute imagery or modified original assets.
- docs/BUDGET_TABLES_PUBLIC_REFRESH_20261205.md: this report.

## Verification

- Six focused test files passed: 45 tests, including product catalogue, header active navigation, preserved My Events behavior, new page preservation checks and existing CheckoutPromotion behavior.
- Public translation structure passed: 106 catalogues, thirteen languages. App TypeScript and focused ESLint passed. Production build passed with existing tooling/chunk-size warnings; whitespace diff check passed.
- Browser review at seven widths per page: 1920, 1440, 1024, 820, 640, 390 and 320. No horizontal overflow or clipped text. Three/two/one card columns, equal card widths/heights, left-aligned incomplete row, enlarged demo images and centered final CTA confirmed.
- All original section text compared against pre-edit browser snapshots, except the approved single Budget hero-heading change. Hero image URLs, original demonstration sources/alt text, footer text and every card href/text match their baselines. Dark connects sections match completely.
- Existing My Events and Photo & Video Sharing sections match their pre-edit content/image/link snapshots. Header source restores byte-for-byte (normalizing line endings) after reverting only the two approved label expressions. Product route module likewise differs only by two bindings and their import.
- Thirteen actual persisted language preferences were selected, document language asserted, and both pages reviewed at tablet/mobile widths: 52 layouts. Both final trial sentences remain separate blocks. All thirteen desktop Products-dropdown labels match existing translations. Mobile Products dropdown navigates to Budget correctly.
- All thirteen related/event card destinations navigated, including keyboard and touch activation. Hero See it in action anchors still reach product-demo. Each final signup button opens the unchanged existing dialog; no signup, email, payment or form submission was made.
- Thirty section screenshots are in the T7 budget-public-refresh-20261205 runtime review folder, covering desktop/tablet/mobile for each updated section.

## Promo and testing limits

This visual change seeds no promo code and changes no promotion input, checkout handler or saved-code logic. The existing checkout starts empty for visitors without a saved code; it can restore a code previously entered and saved in authenticated account metadata. That existing behavior remains intact pending the owner's clarification about whether saved-code restoration should also be removed. A logged-in purchase flow was not exercised.

Chromium device emulation was used; physical iPhone/Android and Safari were not tested. Translation coverage is not independent native-speaker review. Existing unrelated stale homepage brand-test expectations were not changed or rerun for this scope.

## Tables demonstration refinement

The Tables-only demonstration photograph now fills the desktop section from its left edge through the complete section height, with no top/bottom/corner masking. A horizontal right-edge fade reaches white before the existing text. The original text-column placement and section flow are retained. Below 1024px the photograph stacks edge to edge above the copy without masking. Only a Tables-specific CSS block was appended to RefreshedPlanningProducts.css; Budget, hero assets, other sections, links and CTA behavior remain unchanged. Geometry checks passed at 1920, 1440, 1024, 820, 640, 390 and 320 pixels, including exact left/top/bottom image coverage on desktop, no horizontal overflow, and the unchanged Budget radial mask/photo source. Desktop/tablet/mobile previews are in the T7 tables-demo-edge-20261205 runtime review folder. Production build verification completed separately; physical-device/Safari limits above still apply.
