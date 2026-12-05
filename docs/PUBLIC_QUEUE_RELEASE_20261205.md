# Public site and dashboard queue release, 5 December 2026

Owner authorised finishing the queue, GitHub push, live publication, verification and final T7 cleanup. Code release: 0189eff61. Production deployment: 6b1403e8c814eac23962ef7b, ready and locked. Live site: https://weddingwaitress.com.au. Preview: 6b14032167b01c0a879f3e27.

## Completed scope

Shared footer Budget Planner label; public product samples and event pages; FAQ serif heading and understated homepage floral; Contact Us heading, event-inclusive wording, existing free-text event type and FAQ link; smooth green authentication buttons and inline trial wording; public pill button corners; mobile white navigation backdrop; Budget Planner headings, solid demo background and related-section floral; Run Sheet introduction and responsive photo layout; removal of dashboard Seating Chart Signs inspiration gallery only.

The final two updates changed PublicSite.css and AuthModal.module.css for button radii, and removed exactly the gallery import and mount in SignagePage.tsx. Existing editor, QR identity and PDF/export code were preserved.

See the individual dated reports for precise file lists and capability checks. FAQ reuses /images/homepage-wendy/florals-left-340.webp; Budget related products reuse /images/homepage-wendy/florals-right-328.webp. Event photography is self-hosted licensed Pexels photography documented in public/images/events/PROVENANCE.md, including supportive gatherings, church and remembrance/reception references. No generated memorial imagery, deceased people or open caskets were added.

## Verification

Final build and 45 public SEO exports passed. Seventeen authentication/signage tests and fourteen header tests passed, in addition to the earlier focused public-copy, translation, route and responsive suites documented per change. Button-only browser comparison passed 43 states and 712 visible instances. The existing asynchronous soft-border colour normaliser was excluded from border-colour snapshot equality; radius-only source diff was reviewed.

Preview and live each passed 24 route-width checks at desktop, tablet and mobile widths. JavaScript entry SHA-256 matches the tested package: 3c9c1bb582c5048f6fba03af90fedbbab7cb733d35c8239602a9873d16e37d79. The reachable live dashboard Signage module also matches the package by SHA-256. No page errors occurred. Intermittent automated HTTP 403 responses cleared with fresh/paced requests; final paced live checks passed. Authenticated production customer sessions were not exercised and no forms, sign-ins, signups or private record mutations were submitted.

All 102 files changed since the preceding pushed queue snapshot matched the canonical T7 copy byte for byte before publication. Unrelated canonical changes were excluded. Existing hashed assets were retained for open tabs; the production lock was restored after publication.

## Remaining approved deferrals and review limits

The owner explicitly chose genuine Run Sheet photography only and allowed the image to remain pending. A licensed genuine photograph of a printed wedding run sheet on a clipboard or desk is still required; the existing real planning notebook photograph remains. Private Word documents were not published or converted into pretend photographs.

The additional Full Seating style-options section remains gated by the earlier bug-verification request. Physical mobile keyboard checks and the final signed-in campaign creation remain unverified, as recorded in APPROVED_FIXES_20261205.md. No claim of those checks or native professional translation review is made. These deferred items were not silently introduced in this release.

## Backup and cleanup

Encrypted remote backup was clear before publication. After saving this release report, require the latest captured checkpoint to be remotely SHA-256 verified, zero pending checkpoints and no capture/upload errors before cleanup. Cleanup is limited to the explicitly resolved session-generated build/browser-cache paths in runtime-cache/public-release-20261205/cleanup-plan.json. Preserve source, history, dependencies, shared/active runtimes, approved photo references, current and previous publication packages, screenshots and recovery/backup material. Record actual removed bytes in cleanup-result.json and recheck backup afterward.
