# How It Works stage cards — 5 December 2026

Local implementation only; no deployment.

## Changes

Only the six-stage section is restyled: white cards, supplied photographs replacing circular markers, desktop photography at 30% width with a white edge fade, separate text and tools columns, and stacked mobile photographs with a bottom fade. Existing fonts, stage numbering, headings and descriptions remain unchanged.

Stage 5 adds Name Place Cards and Dietary Requirements. Stage 6 adds Digital Guestbook, Live Slideshow and DJ & MC Questionnaire, using existing public routes and the guestbook anchor.

Files: src/pages/HowItWorks.tsx; src/components/Layout/HowItWorksStagePhoto.tsx; src/styles/HowItWorksStages.css; src/i18n/publicHowStageImageCopy.ts; src/i18n/usePublicCopy.ts; src/components/Layout/HowItWorksStagePhoto.test.tsx; public/images/how-it-works-stages/ (six supplied original PNGs plus twelve responsive WebP derivatives). This report records verification.

## Verification

- Protected JSX before and after the stage section is identical to the original snapshot. Header, hero, footer and CTA markup, classes and parent placement are unchanged. CTA dimensions also match at desktop width.
- All six stage texts and all eleven original tool links match the original snapshot; original link classes remain unchanged.
- Chromium layout checks passed at 1920, 1440, 1024, 820, 768, 640, 390 and 320 pixels: no horizontal overflow or clipped content; desktop photos occupy 30%; mobile content stacks correctly; all six markers and the old connector are removed.
- Additional tablet/mobile checks passed for all thirteen supported languages, including RTL and translated photograph alt text.
- All sixteen tool links navigated successfully, including keyboard activation, touch activation and the Digital Guestbook anchor.
- Six source PNGs are byte-identical to the supplied assets. Combined 960px WebP delivery is 411,878 bytes versus 12,571,129 bytes for the original PNGs; PNG fallback remains available.
- Five focused test files passed: 22 tests. Public translation validation passed for 104 catalogues and thirteen languages. Production build passed in 33.05 seconds with existing bundle-size warnings.
- Desktop, tablet and mobile screenshots are saved in the T7 runtime review folder.

## Constraints

Browser/device emulation was used; physical iPhone, Android and Safari were not tested. Existing CTA elements retain their sections and styling; their overall scroll coordinates naturally follow the changed stage-section height. Stage 4 retains its existing heading, Guest List, to preserve copy. No new routes or substitute imagery were introduced.
