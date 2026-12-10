# Reviewed dashboard and memories release — 10 December 2026

Published to https://weddingwaitress.com.au following explicit owner authorization.

- Application source commit: 891677bcc6f578b5d70d8887860d43a1cf625092
- GitHub branch: codex/reviewed-dashboard-memories-20261210
- Netlify production deploy: 6b1a3d24c42ce06e27bb3ba7; ready and publication locked.
- Release scope: 137 paths (134 saved files and 3 obsolete-file deletions). Canonical working branch and index preserved.

## Changes

Approved account layouts, action text/icon contrast, cream navigation finishes, unified gallery viewer and written-message PDF downloads, event dates, guestbook/photo-booth guides, slideshow layout and clear proportional media rendering. Dashboard rendering work was batched; speculative page loading yields between tasks; file validation uses two bounded workers. Shared application code applies to existing accounts and future sign-ups.

## Verification

- Application type checks passed.
- 1,107 focused release tests passed with no failures.
- Production build and 45 public SEO pages passed.
- Six compiled browser suites passed locally, on the hosted preview and on production: dashboard navigation/interactions, preview-button styling, gallery/viewer/PDF downloads, slideshow, file preparation, reception navigation. Desktop and mobile included. Authenticated scenarios used fictional records; no real customer messages, payments or uploads were submitted.
- Hosted preview and live each passed 24 public route/viewport checks, deployed entry SHA-256 verification and four authentication-dialog/viewport checks.
- Live country-only endpoint and invalid-original-media rejection passed.
- Previous hashed assets preserved for existing browser tabs.
- All 134 saved application file hashes matched remotely SHA-256-verified encrypted backup checkpoints, with zero pending checkpoints and no capture/upload/read errors. Deleted files remain recoverable in Git history.
- Guarded release cache cleanup reclaimed 7620704 bytes; source, dependencies, publication packages, evidence and backups preserved.

## Scope boundaries

No database migrations, backend changes, pricing/access-policy changes or protected Individual Table Charts output changes were deployed. Existing upload progress, retry, authentication and quota behavior remain in place. Internet transfer and rendering still take time; these checks do not imply zero latency or that every possible account state was exercised.
