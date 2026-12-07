# Dashboard Stage 2 production release — 7 December 2026

Owner approved publication of the reviewed dashboard presentation changes. No additional application fixes were necessary after the release checks.

## 1. GitHub source saved and verified

- Code commit: c29095fe14ed5414a9dcb0f909d98e4e537f6de7
- Release branch: codex/approved-dashboard-20261207
- Base: 11aef61f9bb7db09c11dd3f801ed9d9715648e00, the previously published source.
- Exactly 23 reviewed files saved; remote branch SHA matched before build and publication.
- Canonical working tree, existing index and unrelated pending changes were preserved. No unrelated authentication, retention, pricing or backend changes were included.
- Approved dashboard palette, glossy controls, admin labels, white cards and inputs, account menu, responsive refinements and approved table display labels are included.

## 2. Verification and preview

- Exact GitHub source export built successfully; TypeScript check and data-permission check passed (123 tables, 3 sequences, 28 migrations).
- Public SEO export: 45 pages, plus noindex 404.
- Critical workflow regression suite: 117 passed, 0 failed.
- Current-contract diagnostics: 24 RSVP/account entry cases and 36 QR export/media-policy cases passed, using isolated test-only mock/selector updates outside repository source. Total: 177 focused checks passed.
- Preview deploy: 6b167c55857ca7d43c5a923e.
- Preview: 24 public route/viewport checks and 18 compiled dashboard checks passed at 1440, 820 and 390 pixels. Asset SHA-256 matched the local package.
- Prior review evidence additionally covers all dashboard, account and admin routes, protected designs/table rows, public/guest styles and print/PDF comparisons. See the four review documents included in the code commit.

### Assessment of the 81 pre-existing test failures

The complete pre-release run had 5514 passing tests and the same 81 pre-existing failures. The broad suite remains non-green; repository tests were not rewritten or suppressed for this release.

| Count | Cause and release assessment |
| --- | --- |
| 55 | Stale source-string, copy, metadata, layout or API-hook expectations. Unrelated public/backend source remains unchanged from the published base. |
| 16 | RSVP harness omitted the actual planning-owner helper and invitation renderer imports. The actual handlers and access checks pass with those real dependencies correctly injected into the test harness. Providers are mocked. |
| 5 | Signup tests omitted the required country input/profile-save mock. Current form validation and entry cases pass with the current contract. |
| 3 | Export selectors used JPG while the approved button label is JPEG. Actual export/disabled assertions pass with the correct selector. |
| 2 | Media fixtures assumed all guestbook recordings were private, superseded by the already approved shared-memory policy. Current policy tests include shared guestbook media, exclude private video wishes and preserve hidden-item filtering. Security assertions pass using the actual private category. |

No critical customer-workflow regression was found in this approved visual change. These checks do not establish real paid-provider delivery: no actual customer email/SMS, payment, signup or production data mutation was submitted. Production dashboard rendering used fictional accounts/data with intercepted provider requests against the actual published JS/CSS.

## 3. Production publication

- Site: https://weddingwaitress.com.au
- Dashboard: https://weddingwaitress.com.au/dashboard
- Netlify deploy: 6b167d96039632f803128c34
- Published: 2026-12-07T09:34:20.583Z; state ready.
- Production lock restored and confirmed true.
- Existing two edge functions deployed from unchanged source. No database migrations or Supabase function updates.
- Preserved 3715 prior hashed assets for visitors with open tabs.

## 4. Live verification

- Live entry asset SHA-256: f7b7fdee08de1532a252a352a9b5c61149ba70bfaa71f34878f3bd021d076c31
- 24 public route/viewport checks passed without page errors or horizontal overflow.
- 18 dashboard checks passed across desktop, tablet and mobile: palette/statuses, admin label, white fields/cards, yellow floor-plan selector, QR configuration, fixture controls and profile menu.
- Anonymous dashboard entry retained its authentication guard.
- Country endpoint returned its expected 200 response shape/no-store policy. Invalid original-media request correctly returned 403.
- Existing localhost development server remains available at http://localhost:8080/dashboard (HTTP 200 after cleanup).

## 5. Backup and T7 cleanup

- All 23 release files matched the SHA-256 in their remotely verified encrypted checkpoints; zero pending checkpoints and no capture/read/upload errors before cleanup.
- Removed 43 session-generated disposable browser, compile, npm and test cache directories, reclaiming 82400639 bytes (78.6 MiB).
- Preserved canonical source, Git history/index, dependencies, shared runtimes, current and previous publication packages, reference assets, screenshots, PDFs and all recovery/backup material.
- Post-cleanup backup status remained clear. The release report is also saved to GitHub and its encrypted checkpoint is checked before final handoff.

## Existing limitations preserved

Approved white text on bright green/orange (and normal-size red) remains below WCAG AA normal-text contrast; no unauthorized palette/design change was introduced. Previously recorded mobile expense-drawer scrolling and long table print clipping remain outside this visual release scope. Existing build warnings remain; the build and runtime checks pass. The public site, guest applications, customer artwork, alternating rows and approved PDF outputs were not restyled by this release.

Detailed evidence is retained on T7 in backup-review-20261111/runtime-cache/dashboard-release-20261207.
