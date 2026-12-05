# Budget Planner focused page changes

Only /event-budget-planner receives the two new headings: “Budget Planner” in the hero and “Plan your event budget in one connected place” in the closing CTA. All 13 public language rows are supplied. The existing shared final-CTA component accepts an optional heading; its default rendering is unchanged for other callers.

The demo image mask and section radial gradient are removed for Budget only, leaving the same image dimensions, grid, text and spacing on solid white. No flowers are added to that section. A small decorative floral accent reuses /images/homepage-wendy/florals-right-328.webp at the bottom-right of the related-products section, wholly within its existing empty padding. It scales from 40px to 76px wide, with no layout or pointer interaction.

Files: src/components/Layout/RefreshedPlanningProductPage.tsx and its existing test, src/components/Layout/MyEventsFinalCta.tsx, src/i18n/publicBudgetPageCopy.ts, src/i18n/useBudgetPageCopy.ts, src/styles/BudgetPagePolish.css.

Validation: 54 focused public-product and budget-showcase tests pass; translation structure passes for 117 catalogues and 13 languages; 34 browser checks pass across Budget and an unchanged Tables control, 1440/820/390/320px, and 13 desktop/mobile language layouts. All original images, links, footer content, demo image dimensions and related-card dimensions are preserved. Floral bounding-box checks confirm no intersection with cards, headings or links. App type check, scoped lint and production build pass. Desktop/mobile screenshots reviewed. No dashboard budget calculations or functionality changed. Unpublished.
