# Events index and event guides

Refreshed the Events index and all six guides: Weddings, Engagements, Birthdays & Parties, Corporate Events, Christmas & Seasonal Events, and Memorials & Celebrations of Life.

The existing hero sections, navigation, footer, guide headings, descriptions, product destinations, FAQ questions/answers and signup actions remain. The separately requested shared footer label change is retained. The index espresso CTA now immediately precedes the workflow section and says “Bring the details together before the big day.” Its supporting text and signup action remain.

Cards use the homepage’s 3:2 photo ratio, serif headings, 22px body padding, ivory/white backgrounds and 8px corners. Espresso steps now have photographs and readable light text. Benefits, examples and native details/summary FAQs are restyled locally. No other route uses the new event styles.

## Files

- src/pages/events/PublicEventRoutes.tsx
- src/pages/events/EventPhotography.tsx
- src/pages/events/eventPhotoData.ts
- src/styles/RefreshedEventPages.css
- src/i18n/publicEventIndexCopy.ts
- public/images/events/ (27 photograph pairs and PROVENANCE.md)

## Photography and memorial review

Source/photographer/licence records are in public/images/events/PROVENANCE.md. Photos cover proposals and celebrations, registration and conference preparation, table settings, labelled meals, Christmas gatherings, New Year celebrations, church interiors, remembrance flowers, supportive people and albums. All are self-hosted. No deceased person, open casket or distressing body imagery is shown. The existing memorial hero is retained.

The memorial copy was reviewed against My Events, Guest List & RSVP, invitation, seating, Run Sheet and photo/video sharing implementations. Its optional wording and supplier-reference sharing are retained. It does not promise shared editing, automatic service planning, or a dedicated memorial product. No new product capabilities are claimed. Some tool photographs illustrate the subject rather than the application interface; the blurred chalkboard names are a real seating reference, not a product screenshot.

## Validation

- 35 browser route/width checks across 1440, 1024, 820, 390 and 320px passed: original hero markup (runtime IDs/annotations normalized), footer links, guide headings, FAQ content and destinations preserved; accordions open/close; no overflow or broken images.
- 91 selected-language mobile layouts passed, covering seven routes in all 13 public languages and Arabic RTL.
- Product, espresso-step and benefit screenshots reviewed at desktop/mobile widths.
- Existing source-based event-copy and translation tests pass. App type check and production build pass.

Unpublished review changes. Translations were checked in source and rendered layouts; no claim of independent native-language review.
