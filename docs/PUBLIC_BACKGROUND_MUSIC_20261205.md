# Persistent public background music, 5 December 2026

## Behaviour and scope
The site uses React Router client-side navigation. PublicMusicProvider is mounted in App under the existing language boundary and above route Suspense, so public page and Header remounts do not recreate the audio element. PublicMusicToggle is shown by the shared desktop and mobile/tablet header. It starts muted, uses the existing translated sound labels and 44px controls, and highlights confirmed playback with subtle gold.

The background soundtrack is independent of the homepage hero. Its original autoplay, muted, loop, playsInline, poster, reduced-motion preference and ready/error behaviour remain. The speaker never manipulates the video. Obsolete homepage video sound context/control/tests were replaced with the persistent audio implementation and regression suite.

Music is confined to the public marketing website, including the venue directory. It pauses and mutes on dashboard, account, admin and guest/shared application routes. Sign In and Start Planning Free keep their existing authentication flows; once navigation enters the backend, the audio stops. A late play promise cannot restart music after that transition. Returning to the public website honours the remembered public preference where browser policies permit.

Session storage remembers choice and position for the visit; storage denial leaves the in-memory control usable. Page exit saves position and stops the old document's audio. Full reloads necessarily interrupt playback; the new document attempts to restore choice and position. If autoplay is denied, the icon remains muted and the next speaker gesture retries. Back/forward cached documents resume only if previously enabled and on a public route. Browser guidance: https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Autoplay

## Asset provenance
public/audio/wedding-waitress-background.m4a is an AAC stream copy from public/videos/wedding-waitress-home-hero.mp4, with no re-encoding, recolouring or video changes. Approximately 3 minutes 55 seconds; 5,166,963 bytes. FFmpeg verified identical encoded audio packet SHA-256 on source and extraction: 1b30fafcd5d8f3901b97471f5ced183b346104489da4eb657c2759abf05ecd3c. The utility and all runtime material are on T7.

## Verification
- 64 focused tests passed across music, shared header, hero animation, homepage order and accessibility copy. The new music suite covers 33 cases: mute/play, stable audio across public navigation, private/guest route stops, remembered choice/position, rejected play, unavailable storage, errors/retry, late promises, cleanup and cached-document return.
- Application types, focused music-test types, public translation structure and production build passed. Existing source labels were reused for all 13 languages; browser labels were checked in all 13.
- Real Chromium media playback verified the extracted soundtrack advances, icon state follows actual playback, mute/unmute leaves the hero playing muted, and the same audio node/time survive 16 public route changes without additional play requests.
- Control is present on all 45 sitemap pages. Header geometry passed at widths 320, 390, 640, 820, 1024, 1319, 1320, 1366, 1440 and 1920. Tablet/mobile touch playback works without a homepage video present.
- Strict autoplay browser policy tested: remembered playback denied in a fresh browser remains muted; speaker click resumes at the saved position. Enabled and muted preferences persist through full reloads.
- Actual App navigation to /dashboard emitted an audio pause with both muted=true and paused=true at that pathname, without accessing account data. Unit tests additionally cover guest/private route entry and pending-request races.
- Focused lint: zero errors, three context-module warnings (Fast Refresh export grouping and ref cleanup heuristic). Diff checked for unrelated changes. No database, auth or backend behaviour was changed.

## Broader checks and limitations
The broader PublicHeroCopy test has an existing stale assertion expecting 16 products; the unchanged catalogue has 17. Neither file changed in this task. The broader test TypeScript project has 53 diagnostics across 16 existing files; none involve the new music files. The focused new tests have zero type diagnostics. These unrelated failures were preserved rather than changed in this task. Existing build CSS minifier, Browserslist and large-chunk warnings remain.

Browser checks used desktop Chrome and tablet/mobile emulation. No physical iPhone/Android or Safari test, listening-quality review, or complete authenticated sign-in/signup journey was performed. Dashboard stop was verified at the actual route boundary and independently of authentication state. Local preview only; not deployed.

Evidence is in E:/ChatGPT/wedding-waitress/backup-review-20261111/runtime-cache/public-audio-20261205: browser-results.json, extended-results.json, regressions.log, build.log, broader-test-types.json and header/control screenshots.
