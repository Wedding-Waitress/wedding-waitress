# Guest List & RSVP and My Events targeted visual review — 7 December 2026

Implemented locally for review. No production deployment or changes to authentication, database records, entitlements, RSVP credits, email/SMS integrations or business logic.

## Changes

- Both pages opt into the requested presentation of the existing plan-status component. The owner-only informational pill reads “Platform Admin Access Only”, with a flat #FBF907 background, espresso #2f1b14 text, fully rounded ends and no shadows or click handler.
- Owner-only accompanying text: “All features included · No guest limit. Browse customer packages. Your admin access stays unchanged.”
- Guest List places the owner information at the left edge of the existing toolbar row, with Upgrade Now at its right edge, including wrapped mobile layouts.
- My Events retains the existing inline status/action order and responsive wrapping. The longer requested copy naturally occupies more inline space; event counter, Create Event and Guided Setup geometry remain unchanged in the measured fixture views.
- Upgrade Now on these two pages, and the existing Guest List “Send RSVP & Invite” table-header action, use #FBF907 with espresso text and a restrained surface highlight/soft external shadow. Button dimensions, pill shape and handlers are preserved.
- Other uses of the shared plan-status component retain their default presentation. No other page or modal copy was changed.

## Existing access verification

Read-only source review and read-only Supabase inspection confirmed the existing owner-access path. There is exactly one platform-owner entitlement, belonging to the existing authorised owner account. The public RPC uses the authenticated user ID and checks the private owner membership table. Ordinary authenticated users cannot read, insert or update that table. No access-control issue was found in this inspected path, and no permissions, grants, migrations or security code were changed.

Browser fixtures separately exercised an authorised-owner view and ordinary event-owner/customer views. The admin label and administrator wording are absent for customers. Essential still offers the existing upgrade action; Ultimate still hides it. Loading still hides unresolved status. Real customer records were not changed.

## Verification

- 53 tests passed across 11 relevant files, covering plan status, owner package browsing, owner-access contracts, event controls/deletion, guest-list accessibility/drawer and My Events presentation.
- Application TypeScript check passed.
- Vite production compilation passed, writing only to the T7 task cache with public-asset copying disabled. Existing chunk-size warnings remain.
- Lint comparison for the four changed TS/TSX files: no additional findings; existing 47 findings unchanged.
- Chromium: 24 page/account/viewport cases across 1440, 820, 390 and 320 px. Owner/customer visibility and existing package chooser opening/closing passed; the existing desktop bulk invitation modal opens. No message, checkout or production write was submitted.
- WebKit: four final owner-view cases across 820 and 390 px passed, including the labels, colour/contrast values, responsive alignment and existing package chooser opening/closing. These are browser-engine viewport tests, not physical-device tests.
- Before/after measurements confirm Upgrade Now width/height and the RSVP header action width/height are unchanged. My Events counter/Create/Guided action-group horizontal position and width are unchanged. Guest List Upgrade Now remains at the same right edge. No document-level horizontal overflow was introduced at the four widths.
- The full pre-existing repository test suite was not rerun for this narrow change; these results do not claim every unrelated feature was exercised.
- Reviewed the task diff against a 1,971-file source snapshot: five existing source/test files changed and one stylesheet added. All other snapshotted source files remain byte-for-byte unchanged.

## Files updated

- src/components/Subscription/PlanUpgradeStatus.tsx
- src/components/Subscription/PlanUpgradeStatus.test.tsx
- src/components/Subscription/TargetedPlanStatus.css (new)
- src/components/Dashboard/GuestListTable.tsx
- src/components/Dashboard/GuestListTable.module.css
- src/components/Dashboard/MyEventsPage.tsx
- This review document.

Evidence is in E:/ChatGPT/wedding-waitress/backup-review-20261111/runtime-cache/targeted-admin-labels-20261207. The running local development server serves /dashboard?tab=guest-list and /dashboard?tab=my-events on http://localhost:8080 through the existing authentication process.
