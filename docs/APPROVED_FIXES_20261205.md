# Approved Wedding Waitress fixes, 5 December 2026

The requested code is published at https://weddingwaitress.com.au. Physical phone keyboard testing and a final signed-in campaign creation remain unverified; this report does not certify those checks.

## Release and preservation

- Implementation commits: 1e30d47d2 and c65ae4a64, pushed to codex/approved-fixes-20261205 on GitHub.
- Production deployment: 6b137072840d8987ef4f98da, ready and locked against automatic replacement.
- Live entry: /assets/index-DCwaojmJ.js, SHA-256 e41d61a6dc92b86cf9476d1d19aa2991cd4e65d29833c3f17b33e9e2987931e1. The live bytes match the verified preview and local publication package.
- The release uses the last published source as its baseline. Unrelated local retention, package-summary and other changes were excluded. Canonical source and unrelated working files remain preserved.
- Previous production files and old hashed assets remain available for recovery and existing open tabs. No diagnostic page was published.

## Admin and promotions

Campaigns load automatically under Campaigns Created. Successful saves update the list, and loading, empty and error states remain distinct. Forms retain entered values after validation errors, token refresh and recoverable admin verification errors; confirmed denial, logout and expiry still remove access.

Price previews show full price, selected discount, GST and checkout total using the existing approved Essential AU$199, Premium AU$249 and Ultimate AU$299 prices before GST. The footer displays the current year only.

The hosted database and all three promo entry points now accept ampersands. Admin validation returns field-specific errors. Existing authentication, eligibility, allocations, campaigns and redemption history were preserved. A disposable hosted campaign with an ampersand, 50 percent discount and allocation of 100 was inserted successfully and rolled back. The existing campaign list remains saved. W&BEXPO27 itself has not been created: its final signed-in create-and-refresh flow still needs a retry. Browser control could not start, so no successful signed-in save is claimed.

## Homepage, Events and dashboard label

The approved introduction replaces the five workflow cards. The Complete Product Ecosystem follows it directly. Its 22 image cards and two non-interactive Coming Soon cards use the requested order, frosted title strips, light interaction backgrounds and 8px corners. The two Coming Soon cards occupy the last two desktop positions and have no links, buttons or feature reveal.

Desktop uses four columns, tablet two and mobile one. All 22 live images decode successfully. All 20 distinct product destinations resolve; shared features use existing product-page sections. No missing destination was identified. Digital Guestbook describes written messages; Digital Audio & Video Guestbook describes recorded messages.

Budget Planner is used on the homepage and matching dashboard navigation label. Event Budget Planner inside the tool remains unchanged. The English gathering heading fits one line at desktop widths of 1024, 1280, 1440 and 1920 pixels. A French overflow discovered in preview was corrected by permitting long translations to wrap. The six gathering cards, main How it Works link and destination remain preserved.

Only the requested Events heading changed. All six existing Events destinations return their correct pages on the live site.

New public copy has coverage in all 13 supported languages. Translation structure and browser layout checks do not constitute professional native-language review.

## Photo and video deletion permissions

The existing general endpoint already used a caller-scoped database operation and removed storage only for confirmed deleted rows. Those safeguards and existing deletion confirmations were retained.

The public viewer previously showed Delete to any authenticated user, and the database rule included team access. A server-side permission check now grants controls only to the authenticated primary owner of the event or the trusted, recently verified platform administrator. It uses verified user IDs and authoritative ownership records, not an entered name, email string, QR token or upload ownership. Guests remain able to browse and upload without signing in.

Controls start hidden and are revoked on logout, event changes, verification expiry, failed permission checks and periodic revalidation. Database deletion RPCs, restrictive row policies, legacy guestbook deletion routes and event-media storage deletion enforce the same rule. Cross-event batches, identity/path relocation, forged storage references and event-cascade deletion bypasses are guarded. Trusted service-role cleanup remains available.

Testing used disposable local records and synthetic browser media. All 43 SQL authorization checks passed. The local fixture substitutes the existing trusted-admin verification helper; it does not claim to authenticate real production accounts. Browser tests covered administrator, owner, team, staff, collaborator, guest, original uploader, unrelated account and logged-out states at three viewport sizes, for 27 role/device combinations. Live anonymous permission and deletion requests were verified to deny deletion. A full signed-in production role matrix has not been exercised.

Before/after fingerprints match for all 420 media rows, 12 guestbook messages, six events and 497 event-media storage records. No customer memories were deleted or changed by testing or publication.

## Upload name and keyboard

The upload-only name section is rechecked after focus and while the visual viewport resizes or pans. It reveals the heading and complete input while preserving focus. Existing section order, validation styling and animation, selected files and upload logic were retained. Other guest-name hook consumers were not changed.

Unit and browser viewport simulations passed, including focus preservation and successful upload regressions. A physical iPhone with its actual software keyboard, physical Android keyboard behavior and native tablet keyboards were not available to test. Those checks remain outstanding.

## Verification

- 184 distinct automated tests passed across the focused and broader suites.
- Application and backend type checks passed; production build and 45 public HTML exports passed.
- Public translation structure passed for 102 catalogues and 13 languages. Source browser review covered 12 non-English languages; deployed heading checks included English, Arabic, German, French and Greek.
- Preview and live Chrome checks passed at desktop, tablet and mobile sizes, with keyboard/touch emulation, card order, all product destinations, Events heading and How it Works. No page errors were observed.
- Lint has 17 existing errors, matching the published baseline. No new lint errors were introduced; full lint is not clean.
- Earlier Stripe sandbox evidence records the discounted AU$109.45 payment and a separate app-linked AU$218.90 Essential payment activating 12 months and 150 credits with duplicate prevention. No additional live charge was made for this release.

## Backup and cleanup

The relevant encrypted checkpoint was remotely SHA-256 verified with zero pending checkpoints and no capture/upload errors before cleanup. The final status must be rechecked after saving this report.

Only this session's disposable build, superseded publication package and closed browser caches were removed. The observed free-space increase was 3.52 GiB. The two disposable media-permission fixture databases were removed from the verified local Postgres runtime. Canonical source, release worktree, Git history, dependencies, current publication package, previous production package, retained screenshots and backup/recovery runtime remain preserved. Exact cleanup targets are recorded in artifacts/approved-fixes-20261205/cleanup.json.
