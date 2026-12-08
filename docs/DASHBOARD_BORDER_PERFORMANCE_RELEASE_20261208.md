# Dashboard rendering hotfix — 8 December 2026

The owner reported Guest List loading stalls, delayed sidebar hover/clicks and Chrome RESULT_CODE_HUNG after the lighter-border publication. This fix supersedes the affected production build.

## Cause and correction

The border normalizer interleaved DOM writes and computed-style reads, repeatedly scanned the full page on head/stylesheet and pointer events, and used expensive universal scoped selectors. Larger paginated guest tables exposed the issue. A 150-guest fixture reproduced the prior build timing out on Sort after ten seconds.

The hotfix batches border reads and writes, scopes work to affected nodes, removes redundant head/font/pointer rescans, ignores layout-only style mutations, and replaces the border stylesheet scope rules with guarded marker selectors. Typography observation now updates added popup nodes and ignores scroll-lock/position changes. Final measurement flags affect only the measured element, rather than invalidating all descendants. Changed sibling nodes share a read/write batch without rereading unchanged neighbours. Cached responsive-branch visibility avoids resolving the hidden desktop/mobile view, while protected document and hover content retain their existing normalization. Guest List’s fixed typography contract and borderless wrappers avoid redundant style queries; explicit font overrides and outlined controls remain supported. Only its two toolbar menus use nonmodal behavior to avoid locking navigation; their items, handlers and keyboard focus were verified. Dedicated regression tests cover these observer guards.

Approved #ACA4A1 borders, existing thicknesses, layouts, typography, button sizing, swatches, previews, print/export and protected public/guest styling are preserved. No database, guest records, authentication, payment, notification or backend code was changed.

## 1. GitHub

- Code commit: 05a985c13fd4171d3b06839ecb8d00c6f0560cce
- Branch: codex/dashboard-border-performance-20261208
- Eight reviewed source/test/style/component files only; canonical working tree, HEAD and index preserved.

## 2. Verification and preview

- 257 focused regression tests passed; application typecheck passed.
- Exact GitHub-source production build passed, including 45 public SEO pages and noindex 404.
- Local: 51 dashboard page/viewport checks, account/admin/media pages, seven Add/Edit/Share panels and all ten Guided Setup steps.
- Preview deploy: 6b18043f92c42bb349eeb8c8
- Hosted preview: 51 dashboard, 34 extra, four auth-dialog and 24 public route/viewport checks passed.
- Strict appearance comparison: 6931 visible elements matched the preceding live release across desktop, tablet and mobile; zero differences in geometry, typography, fills, shadows and visible border paint.
- Same-session responsive view changes and search passed without residual measurement flags or session changes.
- Larger-list checks used 150 and 500 fictional guests, with the existing 50-row pagination. Real mouse hover/click input was exercised; SPA navigation preserved the fixture session.

## 3. Publication

- Site: https://weddingwaitress.com.au
- Production deploy: 6b1805cc12e82b46c8eec1bc
- Published: 2026-12-08T13:27:48.377Z; ready and locked.
- 5066 old hashed assets retained for existing tabs.

## 4. Live verification

- 51 dashboard page/viewport checks and 34 account/admin/media/panel/setup checks passed.
- Public checks passed on the main domain and the immutable currently published production deploy; entry asset SHA-256 matched the built package: 5ba190df8f215d7d9210447e5b3bf85c122312a8bc6998f9169d9d1d1e091e53
- Auth dialogs and public responsive checks passed; country endpoint HTTP 200/no-store and invalid media HTTP 403 verified.
- Main-domain dashboard checks passed all 51 page/viewport cases and large-list interactions. Later fresh main-domain connections intermittently stalled during TLS before application code loaded. The immutable published deploy remained responsive; account/setup/auth/public checks passed there. Hosting logs showed successful main-domain responses during the same period. No DNS or TLS configuration was changed. The secure connection subsequently recovered without configuration changes. All 34 account/admin/media/panel/setup, four auth-dialog and 24 public route/viewport checks were then repeated successfully on the main domain.
- Larger guest-list measured results: [{"guestCount":150,"loadedMs":4321,"frameMs":60,"sortMs":1072,"csvMs":929,"nextPageMs":944,"searchMs":64,"sortSelectionVerified":true,"keyboardFocusVerified":true,"domNodes":5724,"passed":true},{"guestCount":500,"loadedMs":4271,"frameMs":33,"sortMs":1141,"csvMs":921,"nextPageMs":943,"searchMs":175,"sortSelectionVerified":true,"keyboardFocusVerified":true,"domNodes":5725,"passed":true}]
- Times include fixture/browser/network overhead and deliberate settling waits. They are measured results, not a promise of zero latency on all devices or connections. Browser checks intercepted provider data with fictional records; no real customer data was changed and no messages, payments or signups were submitted.

## 5. Encrypted backup and cleanup

All eight canonical changed files match remotely SHA-256-verified encrypted checkpoints, with zero pending checkpoints and no unresolved capture/upload/read errors. Identified task caches were removed only after live verification and backup verification. Source, Git, dependencies, shared runtimes, QA evidence, screenshots, current/previous deploy packages and recovery material were retained. This report is separately saved to GitHub and its remote encrypted checkpoint is verified before handoff.

Evidence remains on T7 under runtime-cache/dashboard-border-performance-20261208.
