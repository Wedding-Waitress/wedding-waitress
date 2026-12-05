# Guest List and Floor Plans visual refresh — 5 December 2026

Local previews: /guest-list and /floor-plan at http://127.0.0.1:8080. No deployment.

## Changes

Both pages opt into the existing refreshed planning-product presentation. The existing demonstration photos fill the left side through the complete desktop section height, with a right-only white fade and no corner vignette. Tablet/mobile photos stack edge to edge without masking. Original hero images, headings, leads, buttons, section text, dark espresso breaks, links and footer are preserved.

Guest List retains three benefit cards (guest-list planning, RSVP records and phone/messaging photographs), four related-product cards and three event cards. Floor Plans retains three benefit cards (reception layout, ceremony seating and venue-ready planning photographs), three related-product cards and two event cards. All use equal dimensions and existing real photographic assets; incomplete rows stay left-aligned. Existing CTA wording and signup component are reused, centered with the no-credit-card sentence on its own line.

## Files changed

- src/components/Layout/RefreshedPlanningProductPage.tsx: two additional approved product IDs and their photo mappings.
- src/pages/products/PublicProductRoutes.tsx: only the Guest List and Floor Plans component bindings.
- src/styles/RefreshedPlanningProducts.css: extend the existing edge-filled image selector to only those two pages; existing Tables declarations are unchanged.
- src/components/Layout/RefreshedPlanningProductPage.test.tsx: add the two pages to existing copy/photo/card-order/destination preservation checks.
- public/images/planning-products/: eighteen WebP derivatives of nine existing project photographs, at 480px and 960px. Original sources remain unchanged.
- docs/GUEST_LIST_FLOOR_PLANS_REFRESH_20261205.md: this report.

## Verification

- Six focused test files: 47 passing tests. App TypeScript, focused ESLint and public translation structure check passed (106 catalogues, thirteen languages). Final production build passed with existing tooling/chunk warnings. Diff whitespace check passed.
- Browser review at 1920, 1440, 1024, 820, 640, 390 and 320 pixels on both pages: fourteen viewport checks, equal card dimensions, responsive columns, readable text, no horizontal overflow, full desktop left/top/bottom photo coverage, centered CTA and two trial sentence blocks.
- Thirteen actual persisted language preferences at tablet/mobile widths on both pages: 52 layouts. Existing translations and English source wording preserved.
- All twelve related/event card destinations navigated, including keyboard and touch. Existing hero anchors and signup dialogs work; no form/account/payment submission made.
- All section text, original hero/demo photo sources, card destinations and footer text matched pre-edit snapshots. Espresso sections matched completely. Existing My Events, Photo & Video Sharing, Tables and Budget page snapshots also matched.
- Desktop/tablet/mobile images of all changed sections are in the T7 guest-list-refresh-20261205 runtime review folder. Floor Plans' ceremony photo is paired with Practical ceremony detail.

## Limits

Chromium device emulation was used; physical iPhone/Android and Safari were not tested. Coverage checks do not replace native-speaker review. Promo and checkout handlers were not changed. Existing unrelated stale homepage brand expectations were outside this scope.
