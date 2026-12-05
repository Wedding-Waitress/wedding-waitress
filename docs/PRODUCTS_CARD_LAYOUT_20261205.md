# Products page cards — 5 December 2026

Local preview: http://127.0.0.1:8080/products. No deployment.

## Files changed

- src/pages/Products.tsx: apply homepage-style image/body/title/link classes to the existing seventeen full-card links in Plan & Organise, Guest Experience, Print & Export and Event-Day Planning; remove only the decorative brown icon badges. Data, images, alt text, descriptions and destinations are unchanged.
- src/styles/ProductsCards.css: Products-only presentation using the homepage feature-card declarations: 3:2 photography, Playfair Display titles at the same responsive sizes, matching body typography, padding, colours and focus/arrow treatment. Three fixed grid columns on desktop, two on tablet and one on mobile. Desktop card widths match the homepage where the existing Products container allows. Incomplete rows stay left-aligned with matching column widths and equal row heights on desktop/tablet.
- src/pages/Products.photoVideoCard.test.ts: update the existing image geometry expectation from the old 16:10 layout to the requested homepage 3:2 presentation, retaining its original image-source assertions.
- docs/PRODUCTS_CARD_LAYOUT_20261205.md: this verification record.

## Checks

- All seventeen card headings, descriptions, image URLs, alt text and Learn More destinations/text compared to the pre-edit local-browser snapshot, unchanged.
- Seven Chromium widths: 1920, 1440, 1024, 820, 640, 390 and 320. Three/two/one columns at the applicable breakpoints, no horizontal overflow or clipped card text, same-width incomplete rows aligned left, images above headings, cover crops and preserved typography.
- All seventeen links were navigated successfully, including keyboard and touch activation. Visible keyboard focus confirmed.
- Thirteen supported languages checked at tablet and mobile widths (26 layouts). No copy was added or translated by this change.
- Protected source outside the four-group rendering loop compared exactly, including hero, header/navigation, SEO and footer. Homepage stylesheet compared byte-for-byte unchanged. No product data, routes, CTA components or shared public styles changed.
- Three relevant test files passed: 47 tests. App TypeScript check passed. Production build passed with existing tooling/bundle warnings. Diff whitespace check passed.
- Desktop, tablet and mobile screenshots saved in the T7 runtime products-cards-20261205 review folder.

## Constraints

Products retain their longer existing descriptions, so cards may be taller than short-description homepage cards. Height is content-driven rather than clipped; desktop/tablet rows within each section are equal-height. Browser device emulation was used; physical phones and Safari were not tested. No new image assets were added.
