# Public My Events visual updates — 5 December 2026

Local preview: http://127.0.0.1:8080/my-events. No deployment.

## Approved scope completed

- Make this part of planning feel simpler: original selectable-HTML My Events illustration, using only fictional Alex & Jamie, Willowglass Gardens, 18 September 2027, 120 guests and a static sample countdown. Existing heading and description retained. Bright warm ivory background, soft vignette and the existing homepage lower-right floral artwork. No dashboard screenshot or customer data is embedded.
- Practical tools for a real wedding workflow: three unique photographic backgrounds showing venue/planning details, coordinated paperwork/tablet and a calendar/planner with pen and colour swatches. Blush, coral, sage, lilac and warm gold; no people or flowers. Responsive WebP variants and gentle image masks keep the unchanged headings/descriptions readable.
- Continue your planning flow: three realistic photographic crops now replace the temporary illustrations. Guest list papers, printed coordinated stationery and planning/timeline pages with pens. Existing card dimensions/layout, titles, descriptions and full-card destinations retained. Photos fade to white; no people or flowers remain in these crops.
- See this product in an event workflow: reuse the existing homepage Weddings, Engagements and Memorials & Celebrations of Life images. Original text/order/destinations retained, Weddings first. Equal card width/height at each breakpoint, with homepage-style photo/body typography and a champagne/blush-tinted warm white surface.
- Start planning my events in one connected place: center the heading, existing trial wording and original signup button as one group. The unchanged complete translated trial copy is split into two displayed sentences, putting No credit card required on its own line. Existing AuthGatedCtaLink component, classes and signup behavior retained.
- Public decorative badges: one narrow CSS rule hides only non-interactive div/span ww-icon-orb decorations inside ww-public. Functional links, buttons, role/tabindex-bearing elements and backend pages are excluded. This public-wide decorative change was explicitly requested.

## Files changed

- src/components/Layout/ProductPageLayout.tsx: My Events-only branches; all original shared page markup retained as the other-product branches.
- src/components/Layout/MyEventsProductDemo.tsx and MyEventsProductDemo.test.tsx.
- src/components/Layout/MyEventsBenefits.tsx, MyEventsRelatedCards.tsx, MyEventsWorkflowCards.tsx and MyEventsFinalCta.tsx.
- src/styles/MyEventsProductDemo.css, MyEventsBenefits.css, MyEventsRelatedCards.css and MyEventsWorkflowCards.css: scoped to the named My Events sections.
- src/styles/PublicSite.css: append only the requested decorative badge rule.
- src/i18n/publicMyEventsPreviewCopy.ts: eight illustration labels in all thirteen supported languages, used only by this component.
- public/images/my-events-benefits/: six responsive photographic WebP assets.
- public/images/my-events-related/: six responsive photographic WebP assets; temporary SVG illustrations were removed.
- docs/MY_EVENTS_VISUAL_UPDATES_20261205.md: this record.

## Verification

- Four focused test files passed: 26 tests. TypeScript app check and focused ESLint passed. Public translation structure validation passed: 105 catalogues, thirteen languages. Production build passed with existing tooling/chunk-size warnings.
- Browser checks at 1920, 1440, 1024, 820, 768, 640, 390 and 320 pixels: no horizontal overflow/clipped text; responsive image delivery; white fades; equal workflow-card dimensions; centered final CTA.
- Real persisted language preferences were selected and document language asserted for thirteen languages at tablet/mobile widths, including Arabic. Preview labels translated and the trial copy remained two displayed lines/blocks in all thirteen languages.
- All original section copy retained, apart from the newly authorized fictional illustration labels. Workflow/related destinations compared to the original snapshot. All six card destinations navigated, including keyboard and touch. Hero See it in action anchor still reaches product-demo. Final signup button opened the existing dialog; no signup/payment/form submission occurred.
- The original ProductPageLayout source is recovered exactly by removing only the five My Events conditional wrappers and their imports. Hero, header/navigation, footer, connects section, original CTA markup and other product branches remain unchanged. Tables and Photo & Video Sharing page section text, links and image sources matched the pre-edit snapshots.
- Decorative badge visibility checked on ten representative public routes: homepage, Products, How It Works, Events, Weddings, Engagements, QR Code Seating Chart, Tables, Contact and Pricing. Functional header controls remain present.
- Products layout verification also passed with actual persisted preferences for all thirteen languages; its earlier card changes remain saved separately in ed6b2b52d.
- Desktop, tablet and mobile previews of all five My Events sections are saved in the T7 runtime my-events-preview-20261205 review folder.

## Known limitations

Physical iPhone/Android devices and Safari were not tested; Chromium device emulation was used. Translation coverage is not an independent native-speaker review. The broader PublicSite.brand.test.ts suite has nine old homepage source/layout expectations that fail against the earlier homepage redesign; this change does not modify the homepage source or those tests. Its eleven remaining checks passed; the focused My Events checks pass.

The image tool initially wrote three generated originals to its C: default. Their T7 copies were SHA-256 verified. With the owner's separate approval, exactly those three generated C: files were removed. Final project assets and working material remain on the T7. Downloaded user references were left untouched.
