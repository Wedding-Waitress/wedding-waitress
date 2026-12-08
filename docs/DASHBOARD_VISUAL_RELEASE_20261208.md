# Dashboard visual production release — 8 December 2026

The owner authorized publication of all reviewed dashboard visual updates. The release contains only the 18 approved application files, based on the previously published source.

## 1. GitHub source

- Code commit: 91f1afcbce74ed6a129287f249b846ea6a167c19
- Branch: codex/approved-dashboard-20261208
- Published base: c29095fe14ed5414a9dcb0f909d98e4e537f6de7
- Remote code SHA verified before building and publishing. Canonical HEAD, existing index and unrelated pending changes preserved.

The approved dashboard palette and panel refinements are included, along with the specific My Events, Budget, Tables export buttons, Guest List, QR designer, Seating Chart Signs, Name Place Cards, Individual Table Charts, Floor Plan icon and color-picker fixes. Standard green/red action buttons are 30px high with fully rounded ends; selection cards, upload tiles, tabs, swatches and close controls are excluded. The latest restricted Name Place Cards request takes precedence. No guest-app, pricing, workflow, data, database, backend, print or PDF design changes.

## 2. Checks and preview

- Exact GitHub source export: typecheck and production build passed.
- SEO export: 45 public pages plus noindex 404.
- Focused critical regression/current-contract checks: 266 passed, zero failures.
- Full suite: 5,586 passed, 72 pre-existing failed assertions; no new failed assertions against the recorded baseline.
- One additional pre-existing collection error was reproduced on the prior published source: designatedCleanupScope.test.ts requires the absent docs/designated-test-event-cleanup.sql fixture. No unrelated test or SQL changes were included.
- Earlier visual review covers 66 route views, 36 panels, 33 color pickers / 2,475 swatch checks and 12 unchanged PDF pixel comparisons.
- Compiled local dashboard: 51 page/viewport checks passed.
- Preview deploy: 6b17bafd5bc02ac1978fc6ff; 35 dashboard and 24 public route/viewport checks passed.

### Check limitations

Dashboard checks used fictional accounts/data with intercepted provider requests against the compiled release. No real customer email/SMS, payment, signup or production data mutation was submitted. The full repository suite remains non-green for the pre-existing issues above. Existing mobile expense-drawer scrolling, long-table print clipping and build warnings remain outside this visual scope.

## 3. Production publication

- Live site: https://weddingwaitress.com.au
- Dashboard: https://weddingwaitress.com.au/dashboard
- Netlify deploy: 6b17bc4b9fbef0e7ce9efdb2
- Published: 2026-12-08T08:14:09.565Z; state ready; production lock restored and verified.
- Two existing edge functions deployed from unchanged source. No migrations or Supabase function updates.
- Preserved 4,055 prior hashed assets for existing open browser tabs.

## 4. Live verification

- 35 dashboard checks passed across desktop, tablet and mobile through the active production deployment URL.
- 24 public route/viewport checks passed through the active production deployment URL; deployed entry asset SHA-256: aafde7bed4a6e0a23b59e02923b602ca95a654feaa740e125ab8c8b9e135293f
- Live package matches the approved build. No browser page errors or unexpected public horizontal overflow.
- Main-domain connections temporarily timed out during verification, then recovered. The main domain returned HTTP 200 and its live entry asset SHA-256 matched the approved production build exactly.
- Country endpoint returned expected HTTP 200 / no-store policy; invalid original-media request returned HTTP 403.
- Existing authentication guard and guest-app boundaries retained; no real customer actions performed.
- Existing localhost:8080 development server returned HTTP 200 after cleanup.

## 5. Backup and T7 cleanup

- All 18 release source files matched remotely SHA-256-verified encrypted checkpoints; pending checkpoints zero and capture/upload/read errors clear.
- Removed 15 specifically identified disposable task build/cache/archive targets, reclaiming 12028575156 bytes (11.20 GiB).
- Preserved canonical source, Git, dependencies, shared/active runtimes, current and previous publication packages, screenshots, PDFs, verification evidence and encrypted recovery material.
- Backup status checked again after cleanup. This release report is saved separately to GitHub, then its encrypted remote SHA-256 checkpoint is verified before handoff.

Detailed evidence is retained on T7 under backup-review-20261111/runtime-cache/dashboard-release-20261208.
