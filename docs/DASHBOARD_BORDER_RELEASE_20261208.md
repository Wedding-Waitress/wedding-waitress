# Dashboard border reference production release — 8 December 2026

Owner approved extending the reviewed QR dashboard border reference across the organiser interface and publishing the completed changes.

## 1. GitHub source

- Final deployed code commit: 6c72268edb9b94aa28375641503d3196ecae9a49
- Release branch: codex/dashboard-border-reference-20261208
- Previously published base: c7dcef782eef8a51f8d8e2bb164dd245540a0eb0
- Exactly six approved files; remote SHA verified before publication.
- Isolated indexes preserved canonical HEAD, index and unrelated pending work.

The approved border colour is #ACA4A1: the original espresso #2F1B14 mixed with 60% white. Only visible neutral interface border sides and existing thin separators use the reference. Existing widths, thicker full-table outlines, hidden boundaries, layout, typography, icons, button sizing/fills, content and handlers are preserved.

Coverage includes the 17 dashboard pages, four media dashboard workspaces, account and admin pages, profile menu, ten Guided Setup steps, Add/Edit and Share panels, and explicitly requested sign-in/sign-up dialogs. Public page styling outside those dialogs, guest QR/RSVP and media apps, artwork, print and PDF output remain excluded. Existing meaningful validation and coloured status borders and colour swatches retain their own treatment.

## 2. Checks and preview

- Focused critical regression suite: 237 passed, zero failures; app typecheck passed.
- Build from the exact final GitHub source passed; 45 public SEO pages plus noindex 404 exported.
- Local comparisons: 35 dashboard/viewport checks; 74 account/admin, menu, setup and panel checks; six final neutral-card comparisons; four media dashboard workspace comparisons.
- Local public/guest/shared isolation and responsive auth-dialog checks: 14 passed.
- Comparisons checked original border widths, hidden outlines, geometry, fonts, fills and other paint. Only requested border and separator colours changed.
- Final preview: 6b17cd4dce29a24672352e15
- Hosted preview: 35 dashboard checks, 34 account/admin/media/panel/setup checks, four auth-dialog checks and 24 public route/viewport checks passed.

The full repository suite was not rerun for this colour release. The earlier visual release documented pre-existing broad-suite failures; this release uses the focused checks and compiled browser comparisons above. Browser dashboard checks used fictional accounts/data and intercepted provider requests. No real customer email/SMS, payment, signup or data mutation was submitted.

## 3. Production publication

- Site: https://weddingwaitress.com.au
- Dashboard: https://weddingwaitress.com.au/dashboard
- Netlify deploy: 6b17cf934d211ec2833e0243
- Published: 2026-12-08T09:36:26.373Z; state ready; production lock restored and verified.
- Preserved 4392 previously published hashed assets for existing open tabs.
- Existing two edge functions remained unchanged; no database migrations or Supabase function updates.

## 4. Live verification

- 35 dashboard checks passed at desktop, tablet and mobile widths; approved neutral border paint verified on all four sides.
- 24 public route/viewport checks passed; deployed entry SHA-256 matched the local package: 316e4c13c6bc6b30436655e6b92e580c91e4f2fbb71710ee3443d70c88a4a708
- No browser page errors or unexpected public horizontal overflow.
- Country endpoint returned expected HTTP 200/no-store; invalid original-media request returned HTTP 403.
- Local development server remains available on port 8080.

## 5. Encrypted backup and T7 cleanup

- All six released source files matched remotely SHA-256-verified encrypted checkpoints, with zero pending captures/uploads and no unresolved read/capture/upload errors.
- Removed 11 identified session-generated disposable cache/archive targets, reclaiming 2227875146 bytes (2.07 GiB).
- Preserved canonical source, Git/index/history, dependencies, shared runtimes, current and previous publication packages, screenshots, QA evidence, references and encrypted recovery material.
- Backup status checked again after cleanup. This release record is saved separately to GitHub and its remote encrypted SHA-256 checkpoint is verified before handoff.

Detailed release evidence and screenshots remain on T7 under backup-review-20261111/runtime-cache/dashboard-borders-release-20261208.
