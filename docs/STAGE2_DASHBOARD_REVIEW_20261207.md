# Wedding Waitress — Stage 2 local review

Date: 7 December 2026 (Australia/Sydney).

## Delivery state

Stage 2 is implemented in the canonical T7 checkout at `E:/Website Projects/wedding-waitress`. Review through http://localhost:8080/dashboard using the existing sign-in process. This work has not been deployed to production. No release commit or push of the pre-existing dirty checkout was made. Production publication requires fresh explicit approval for Stage 2.

The implementation is a scoped presentation layer for `/dashboard`, `/account` and `/admin`, including their portal dialogs. Existing navigation, handlers, APIs, permissions, pricing, calculations, persistence and guest applications have not been edited. The only display logic addition is the expressly authorised two-line table label and create/edit guidance.

## Presentation delivered

- Warm-white main surfaces, white larger panels, light cream nested panels, thin champagne border colours and gentle shadows. Existing geometry and responsive breakpoints remain component-owned.
- Existing headings use the public site's Playfair Display serif. Body typography and font sizes are retained.
- Pill action buttons with restrained green, red, yellow and espresso gradients. Existing green export/edit actions retain their green meaning; gold actions become espresso. Icons follow button foregrounds. Yellow uses dark espresso text. Hover shading remains subtle and text contrast is checked.
- Inputs, search fields, select triggers, tabs, switches, artwork/template selectors and larger statistical cards retain their existing control shapes. Colour chips in Individual Table Charts, Dietary Requirements and Full Seating Chart are circles with unchanged dimensions, colours and selection behaviour.
- Compact statistical pills are flat cream with champagne outlines and dark text. Group Photo List's four indicators retain the same values, dimensions and calculations.
- Dark sidebar, logo, navigation order, spacing, step badges and instructional text are preserved. Only the first four guided rows get the requested pill treatment.
- Photo & Video Sharing's five Manage actions are espresso pills. The same scoped interface styling reaches all five management workspaces, including the combined written/audio/video guestbook.
- No decorative images or dependencies were added. Functional imagery, customer artwork, print documents, floor-plan canvases and slideshow output are excluded from the styling scope.

## Authorised table labels

Tables and Individual Table Charts display TABLE followed by the assigned custom name or number on a centred second line. Repeated standalone leading TABLE words are stripped for display regardless of case. Names such as Tabletop, Stable friends, The Table, Head Table and Table-talk remain meaningful. Empty or TABLE-only names fall back to the assigned number. Stored names and assignments are untouched.

The instruction in the existing create/edit table form is: “Enter a table number or name only. The word TABLE is added automatically.” It is linked to the input with `aria-describedby`.

Round, square, long and head-table preview/PDF renderers use the same display helper. The long table retains its existing rotated label orientation and fixed table geometry.

The legacy interface stylesheet was also bounded away from the Individual Table Chart document markers. Testing exposed an existing style leak that made the on-screen diagram differ from its PDF (including circle shape and content colours). The renderer/export engine was not rewritten; the interface rules now stop at the document boundary.

## Pages covered

All 17 dashboard destinations were exercised at 1440px desktop, 820px tablet portrait, 1180px tablet landscape and 390px mobile widths:

My Events; Budget Planner; Tables; Guest List & RSVP; QR Code Seating Chart; Seating Chart Signs; Invitations & Cards; Name Place Cards; Individual Table Charts; Floor Plan; Dietary Requirements; Full Seating Chart; Live Slideshow; DJ & MC Questionnaire; Run Sheet; Group Photo List; Photo & Video Sharing.

All four Account pages were exercised at the same widths: Account Info, Team Access, Plan & Billing, Help & Support.

All nine Admin pages were exercised at the same widths: Overview, Customers, Subscriptions & Payments, Promotions & Codes, Account Lifecycle, Support, Messages & Credits, System Health, Admin Activity.

Additional 19-scene checks at each width covered event create/edit, budget expense drawer, table create/edit, add guest, personal details/security/account closure, Team Access, promotional campaigns and their delete confirmation (opened only), the five media management workspaces, and populated Individual Table Chart/Name Place Card selectors. No destructive confirmation was submitted.

Live Slideshow configuration is additionally checked with enabled fictional modules, covering invitation, welcome video, reception floor plan, menu and hero background panels. Earlier empty fixture responses produced a configuration-unavailable state; the fixture was corrected rather than treating this as an application defect.

## Verification and results

- Before editing, a SHA-256 manifest and snapshots of 1,969 text source files were saved, alongside the initial Git status. Final comparison finds 10 existing source files changed, plus one new stylesheet; 1,959 baseline source files are unchanged. Pre-existing uncommitted work was preserved.
- Initial targeted baseline: 107 passing and six failing tests. The six existing failures involved outdated workflow/sidebar and statistics expectations.
- Full regression after changes: **5,510 passing, 81 failing tests across 749 files**. A full comparison run using the saved pre-change source returned **5,490 passing and the exact same 81 failing test names**. No new failure names; 20 added tests pass. Baseline-transform configuration and logs are retained for review.
- Final focused regression: **87 tests passed in six files**, covering route isolation, table-name normalisation, table create/edit, read-only/drag controls and A4 table-chart constraints.
- Application type checking passed. Tooling and 148 backend sources completed without reported errors. Test type checking reports **54 existing errors**, in unchanged test files; this prevents the aggregate type-check command from being green.
- Repository-wide lint ran and reported **6,884 findings** (5,908 errors and 976 warnings), including review/archived material because the existing command scans the repository. A before/after lint comparison of every edited TypeScript file found **no additional findings**: GuestListTable retains 41 and the table-chart renderer retains six; the other edited files have zero.
- Production build passed, including its existing prebuild checks. A final CSS-only bundle compilation also uses the same Vite configuration with already-tested public assets not recopied; its output is in the T7 review runtime directory. Cream icon badges retain dark icons for readable contrast without geometry changes. Existing large-chunk and outdated Browserslist warnings are retained; no dependency upgrades were attempted.
- Core dashboard plus Account/Admin route matrices recorded no JavaScript page errors or document-level horizontal overflow at the four widths. Additional dialog/workspace scenes likewise recorded no page errors or horizontal overflow. Screenshots are retained.
- A 20-layout control harness checked button/field widths, heights, padding and font sizes before/after at 1440, 1024, 820, 390 and 320px. Geometry matched. Export containers remain rectangular, fields retain 8px corners, action buttons are pills, and all three colour-chip sets remain circular and clickable.
- Protected artwork's computed styles and opaque pixels matched before/after in the controlled fixture. Rounded transparent corners were excluded because they reveal the intentionally changed surrounding background.
- **12 real preview-to-generated-PDF comparisons passed**, covering round, square, long and head tables at desktop, tablet and mobile. A4 dimensions were retained. PDF.js rendered the generated PDF back to pixels; mismatch was approximately 0.0004%, below the existing 0.25% contract threshold. Actual PDFs and both sets of PNGs are retained and representative outputs were visually inspected.
- WebKit additionally exercised five mobile dashboard pages, confirming the Stage 2 warm-white surface and no horizontal overflow. This supplements Chrome testing; it is not a physical iPhone keyboard/touch test.
- Public FAQ, Contact and Budget Planner computed styles were identical with the new stylesheet present or absent. Public/guest route-flag tests pass. Guest invalid-token states were also checked for style isolation; a valid guest journey was not simulated in those checks.

## Existing issues and limits

1. **Long-table print clipping:** with end seats enabled, the top end-seat guest name can be clipped near the header/safe-zone boundary. Reproduced in both the saved original and updated renderer with the same fictional data. It is outside the authorised label correction and remains unchanged. See `long-label-before.png` and `long-label-after.png` in the review artifacts.
2. **Mobile budget expense drawer scrolling:** a 390px browser wheel test leaves the form at scrollTop 0 despite 1,101px of content in a 761px area. The original form computes `overflow-y: hidden`. Repeating the same test with Stage 2 disabled gives identical dimensions and behaviour. No source change to the drawer or its overflow rules was made. This existing interaction issue is outside the visual-only scope and requires a separate approved fix. Evidence: `mobile-drawer-scroll.json`.
3. **Existing test/lint debt:** the full suite, test typing and repository lint are not all green. The baseline comparison establishes that the Stage 2 source changes introduced no new regression-test failure names or lint findings in edited files; it does not resolve those existing failures.
4. Browser review used the actual local React application with invented accounts/events/guests and intercepted Supabase responses. It does not prove live administrator permissions, authentication, customer data, real payments, SMS/email delivery, upload/recording or every data-dependent dialog state. No real customer messages, payments or destructive production actions were performed.
5. Existing regression suites exercise business behaviours with mocks. Real customer creation/saving/sharing/media-transfer workflows and physical desktop/tablet/mobile devices still need owner acceptance review before production approval. No claim of exhaustive end-to-end functional verification is made.
6. The native computer-use helper was unavailable because it referenced the removed C-drive working directory. No C-drive project copy or junction was created. Browser fixtures and outputs stayed on T7.

## Files updated

- `src/styles/DashboardStageTwo.css` — new scoped presentation layer.
- `src/styles/DashboardInterface.css` — layer ordering and Individual Table Chart document boundaries.
- `src/components/Dashboard/DashboardInterfaceStyleScope.tsx` — route-owned Stage 2 body flag.
- `src/components/Dashboard/DashboardInterfaceStyleScope.test.tsx` — isolation tests.
- `src/lib/tableDisplayName.ts` and `src/lib/tableDisplayName.test.ts` — display-only normalisation and cases.
- `src/components/Dashboard/TableCard.tsx` — two-line table heading.
- `src/components/Dashboard/CreateTableModal.tsx` — accessible name guidance.
- `src/components/Dashboard/IndividualTableChart/IndividualTableChartPrintPage.tsx` — shared label display in the existing renderer.
- `src/components/Dashboard/GuestListTable.tsx` and `src/components/Dashboard/GuestMobileCard.tsx` — presentation attributes for existing RSVP labels.
- This review document.

## Evidence and backup

Review artifacts, logs, screenshots, actual PDFs, source snapshots, lint comparison and the reviewed source patch are retained at:

`E:/ChatGPT/wedding-waitress/backup-review-20261111/runtime-cache/stage2-dashboard-20261207`

The isolated browser fixtures live under the existing ignored `artifacts/stage2-dashboard-20261207` directory and are not imported into the application build.

The existing encrypted automatic backup watcher was restarted after finding its stored status stale and its processes stopped. It subsequently captured and remotely SHA-256 verified fresh checkpoints. At handoff, the current `automatic-backup/STATUS.json` must show the latest capture verified, zero pending checkpoints and no capture/upload/read errors. Retain the source baseline and review artifacts until acceptance; no broad T7 cleanup was performed during this unapproved local release.
