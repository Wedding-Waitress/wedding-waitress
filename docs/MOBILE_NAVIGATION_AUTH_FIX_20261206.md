# Mobile public navigation and account forms, 6 December 2026

Owner reported the iPhone public header disappearing after scrolling/refresh, and sign-in/signup cards remaining behind browser controls or keyboard with inaccessible first fields. Owner authorised investigation, fixes, GitHub push and production publication while away.

## Changes

PublicSite.css now gives public mobile routes a natural-height document rather than a viewport-height, overflow-hidden body that creates a second vertical scroller. Sticky header remains in its existing position and appearance; desktop and dashboard shells are unchanged. The existing dropdown panel, expand/collapse controls and white backdrop remain intact.

AuthModal.module.css scopes account cards to a smaller mobile width and maximum height, with native vertical touch scrolling and a block layout. useAuthDialogViewport.ts tracks visualViewport height and panning, sizes/repositions only the account card and reveals a focused field if the keyboard would cover it. SignInModal.tsx and SignUpModal.tsx use this shared hook. Mobile opening waits for a deliberate field tap before summoning the keyboard. Desktop autofocus remains with preventScroll. Fields, validation, requests, loading/disabled states, verification, prices and destinations are unchanged.

The wider mobile audit found translated sign-in headings could overflow at narrow widths, including Vietnamese. Account headings now wrap on mobile. No copy or translations changed.

## Verification

- Sixteen tests passed: eleven existing authentication tests plus five viewport/keyboard regressions. Fourteen existing header tests passed.
- Application type checking passed. Scoped lint has zero errors and two pre-existing signup effect warnings.
- Final production build and 45 public SEO exports passed.
- Chromium and WebKit each passed 30 route/form layouts at 320, 390, 540, 820 and 1440 pixels, including deep scrolling, reload, expanded Products, navigation, signup/sign-in and dismissal.
- Actual Chromium touch-input swipes scrolled signup forward and back, with the first field reachable above a simulated keyboard. Sign-in scrolled in a keyboard-sized visible viewport.
- Both mobile account forms passed overflow checks in all 13 public languages, including Arabic RTL (26 checks).
- No account, email, contact message or customer-data mutation was submitted during browser checks. Authentication tests use mocks.

Windows WebKit and emulated visual viewport/keyboard checks are not a physical iPhone Safari test. Actual phone hardware was unavailable while the owner slept; no physical-device certification is claimed.

## Release procedure

Push this scoped source to GitHub, retain existing hashed assets, deploy a preview, verify preview and matching bundle SHA-256, verify encrypted backup, publish the same package, restore the production lock, then verify live. Deployment and check evidence is retained in E:/ChatGPT/wedding-waitress/backup-review-20261111/runtime-cache/mobile-navigation-auth-20261206. Finish with identified temporary-cache cleanup and recheck remote encrypted backup.
