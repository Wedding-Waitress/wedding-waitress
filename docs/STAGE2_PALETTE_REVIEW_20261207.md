# Wedding Waitress — Stage 2 palette review

Date: 7 December 2026 (Australia/Sydney). Local review only; no production deployment or release commit/push.

## Applied palette

| Interface colour | Exact base |
| --- | --- |
| Red | #E33C1B |
| Green | #6BD633 |
| Orange | #FD7430 |
| Yellow | #FBF907 |

The existing dashboard presentation now uses these bases for coloured actions, status badges, indicators, applicable icons, borders/rings, checked switches and existing red-off switch variants. Existing subtle action shading is derived from the exact bases with a small white highlight. Pale semantic surfaces use tints derived from the same bases. Button sizes, pill shapes, spacing, shadows, state attributes and handlers are retained.

Dark ink is used on the bright coloured controls and badges for legibility; yellow actions retain their existing espresso foreground where applicable. Base text contrast is approximately 4.93:1 for black on red, 11.29:1 on green, 7.72:1 on orange and 15.13:1 for espresso on yellow. Supporting status icons use the palette alongside readable labels. Cream icon badges retain dark icons. This is not a claim that every decorative standalone icon passes a text-contrast standard.

The espresso, champagne, cream and white palette remains in place. Ordinary input/select surfaces and their champagne borders are excluded from semantic utility overrides. Compact cream statistics remain cream. Existing neutral/off switch colours remain unchanged; only the existing red-off variants use the new red.

## Isolation and files

Only three application files changed:

- `src/styles/DashboardStageTwo.css`: existing coloured action and RSVP base colours/foreground contrast.
- `src/styles/DashboardPalette.css`: new scoped interface-colour rules and protected boundaries.
- `src/components/Dashboard/DashboardInterfaceStyleScope.tsx`: imports the colour stylesheet; route flags and all logic are unchanged.

This report is the fourth project file added/updated for the palette task.

A baseline SHA-256 snapshot covered 1,970 existing text source files. Only the two existing application files listed above changed; 1,968 baseline files are byte-identical. The new stylesheet contains colour properties and colour variables only. The complete task diff is saved as `reviewed-palette.patch` in the evidence directory.

No event handlers, calculations, requests, authentication, integrations, pricing, workflows or database files changed. No customer records were edited. No public-page or guest-app source files changed. No dependency versions changed. Pre-existing uncommitted work was preserved.

The route-owned CSS flag limits the palette to Dashboard, Account and Admin, including portal dialogs and menus. Print documents, chart previews, design canvases, functional images, customer colour swatches/pickers and customer-selected red-row formatting are explicitly excluded. No customer-selected colour values were replaced.

## Verification

- **120 route/layout comparisons passed**: all 17 dashboard destinations, four Account pages and nine Admin pages at 1440px desktop, 820px tablet portrait, 1180px tablet landscape and 390px mobile. Compared element rectangles, padding, fonts, radii, border widths, opacity, pointer behaviour and state/disabled attributes against the pre-palette stylesheet. No geometry/state changes, page errors or document-level horizontal overflow were found. Shadow colour differences were permitted while retaining shadow geometry.
- **20 control/colour-selector layouts passed** at 320, 390, 820, 1180 and 1440px. Checked all four exact action bases, readable foregrounds, preserved neutral field colours, default off-switch colours, switch state transitions, protected artwork computed styles, and unchanged customer colour-chip values/selection behaviour in Individual Table Charts, Dietary Requirements and Full Seating Chart.
- A separate red-off switch check passed: unchecked red is #E33C1B and checked green is #6BD633; state transitions remain intact.
- **38 additional dialog/workspace scenes passed** across mobile and desktop: event create/edit, expense drawer, table create/edit, add guest, Account detail/security/closure, Team Access, promotional delete confirmation (opened only), five media workspaces and populated chart/place-card selectors. No destructive confirmation was submitted.
- **WebKit mobile checks passed on four pages**: Budget Planner, Guest List, Seating Chart Signs and Photo & Video Sharing, confirming exact green bases and no horizontal overflow.
- **12 real generated Individual Table Chart PDFs** passed the preview/PDF mirror contract. The PDF-rendered pixels are also **identical to the pre-palette outputs** for round, square, long and head tables at desktop, tablet and mobile widths.
- Public FAQ, Contact, Budget Planner and invalid-token guest routes had identical computed styling with the palette active in the bundle versus the saved baseline. Route-boundary unit tests also passed.
- **Build passed** with the existing Vite configuration. The verification bundle was written to T7 runtime storage with unchanged public assets not recopied. Existing large-chunk/Browserslist warnings were retained.
- **Application type checking passed.** Lint passed for the changed TypeScript scope/import file. The new stylesheet was parsed and checked for non-colour declarations; none were found.
- Targeted regression: **84 tests passed, one existing Admin promotions assertion failed**. That exact failure was already present before this task.
- Full regression: **5,510 passed, 81 failed across 749 files**. The 81 failure names exactly match the saved pre-palette full-suite results. No new failure names were introduced; existing test debt was left untouched.

## Review limits and saved evidence

Browser checks used the actual local React application with fictional accounts/events/guests and intercepted backend responses. They do not establish live authentication, payments, customer messaging, media transfers or every data-dependent workflow. No real messages, payments or destructive production actions were performed. Physical device testing remains an owner acceptance step.

The previously reported expense-drawer scrolling and long-table print clipping issues were not changed or fixed by this task.

Review at http://localhost:8080/dashboard using the existing sign-in process. Evidence, baseline sources, screenshots, PDF output, complete diff and logs are retained at:

`E:/ChatGPT/wedding-waitress/backup-review-20261111/runtime-cache/stage2-palette-20261207`

Test-only UI fixtures are in the existing ignored `artifacts/stage2-palette-20261207` directory and are not imported into the application bundle.

The existing encrypted automatic backup remains enabled. Final handoff requires the latest captured checkpoint to be remotely SHA-256 verified, zero pending checkpoints and no capture/upload/read errors. A per-file attestation is retained with the evidence. Production publication requires fresh explicit approval.
