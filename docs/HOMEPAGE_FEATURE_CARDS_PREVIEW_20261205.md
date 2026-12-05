# Homepage feature cards local preview, 5 December 2026

## Scope and files
Only the public homepage ecosystem section was changed. The hero, Wendy introduction, gathering section, public product routes, dashboard and guest applications were not changed.

- src/components/Layout/HomepageProductCards.tsx and its focused test: 24 separate photographic cards; titles below images; unchanged description and Explore rendering; no Coming Soon actions.
- src/styles/HomepageProducts.css: scoped warm ivory treatment, wider container, consistent landscape crops, compact card spacing, gold heart/rules and 4/2/1 grid. Existing gathering selectors are unchanged.
- src/pages/Landing.tsx: only the ecosystem section class and decorative heart were added.
- src/content/homepageProducts.ts: all 22 descriptions and hrefs preserved; requested title renamed to Save the Date and Cards; obsolete shared hero-image lookup removed from this homepage-only data.
- src/content/homepageFeatureImages.ts: numbered photography manifest, one image per card.
- src/i18n/publicHomepageFeatureCopy.ts, publicHomepageUpdateCopy.ts and usePublicCopy.ts: descriptive alt text and renamed title synchronized across 13 public languages.
- public/images/homepage-features/: 24 byte-identical supplied PNG originals and 48 responsive WebP variants at 480/960 pixels. Originals total 59,453,477 bytes; 960px variants total 2,775,894 bytes, approximately 95% smaller. No images regenerated or recoloured.

## Verification
- 38 focused component/copy/navigation regression tests passed, including the existing Wendy introduction regression.
- Application TypeScript checks passed.
- Public translation structure passed: 103 catalogues, 13 header languages. Source-based copy assertions and browser checks covered all 13 languages, including Arabic RTL. No independent native-speaker review was performed.
- Production build and its browser-configuration, sitemap and database-ACL preflight checks passed. Existing CSS minifier warnings, outdated Browserslist metadata and large-chunk warnings remain outside this scope.
- Browser checks: desktop 1920px, tablet 820px, mobile 390px; extra breakpoints 320, 640, 1024 and 1440px. Correct 4/2/1 columns, 24 unique image URLs, correct reading order, titles below photography, no horizontal overflow or clipped card text.
- Compared rendered IDs, descriptions and hrefs against a pre-edit browser snapshot: all 22 descriptions and destinations match verbatim. Only the requested card title differs.
- All 22 Explore actions passed router navigation tests. Keyboard Enter and touch activation were also exercised in Chromium. Visible focus and minimum 44px link targets checked. Coming Soon cards contain no links, buttons or tab stops. Card background remains light during interaction.
- SHA-256 comparison confirmed all 24 imported originals match the extracted supplied assets. All images decoded successfully; zero browser page errors.
- Git diff reviewed for scope and whitespace. No database, authentication, dashboard, guest app or product-route changes.

## Preview and limitations
Local preview: http://127.0.0.1:8080/#homepage-products-title
Screenshots: E:/ChatGPT/wedding-waitress/backup-review-20261111/runtime-cache/feature-cards-20261205/{desktop,tablet,mobile}-full.png
The corresponding shorter desktop.png, tablet.png and mobile.png show the heading and first cards. Functional checks used normal device viewport heights; full-section screenshots used taller viewports at the same widths to avoid clipping by the site's body scroll container and sticky header.
Browser device emulation was used; physical iPhone/iPad/Android hardware and Safari were not tested. This preview is saved for review and is not published to production.
