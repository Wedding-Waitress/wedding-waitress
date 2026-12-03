# Media app final corrections, 3 December 2026

Status: verified source and preview candidate; production publication requires the physical iPhone saving check below.

## Scope and corrections

- Restored the approved circular header-logo dimensions on Upload, Gallery, Guestbook and Photo Booth, compared against Git baseline `74adbdc16` in both browser engines.
- Retained original camera height, full container width, natural image proportions, four original preview-card dimensions and the existing four-photo/eight-second capture flow.
- Enlarged opted-in white media footer logos and brown RSVP/QR footer logos by 50%. The RSVP/QR change is confined to the footer image sizing; object-contain preserves artwork proportions on narrow screens.
- Replaced the media footer's 17,412-pixel-wide display source with a 1,000-pixel screen derivative of the same owned artwork. The original asset remains intact. Potential decoded RGBA size falls from about 279 MiB to 0.92 MiB; total browser-memory usage and every reported Chrome crash are not proven by this calculation.
- Applied the requested date placement, scoped heading typography, action-icon sizing, attribution size and matching 56px previous/next buttons.
- Removed the optional Upload album selector, retaining historical album data and the existing default upload category.
- Shared remembered guest names across Upload, Guestbook and Photo Booth, isolated by event. Missing-name validation preserves selected files and drafts. Fixed an observed first-tap loss caused by hiding the name field before the clicked action received its click.
- Updated Guestbook introductory copy in all 13 offered languages. Existing privacy notices remain unchanged.
- Added same-site original-media streaming with existing private access grants, inline names for native image saving and HTTP attachment fallbacks. No new storage permissions, redirects, buffering of large video bodies or original-media transformations are involved.
- Removed the photo Blob-anchor download fallback. Native file sharing stays directly attached to the tap when prepared; cancellation preserves the current item. No code claims that opening or closing an OS share sheet proves a Photos-library write.
- Added older-browser fallbacks for missing AbortSignal.throwIfAborted and Intl.Segmenter. Existing preview/PDF renderer and output design remain shared and unchanged.

## Verified checks

- 254 relevant regression assertions across 38 suites; no failures. Reports are merged by suite filename so parameterized cases remain counted individually.
- Application and affected test/edge TypeScript checks, translation structural checks (101 catalogues/13 languages), scoped lint comparison against the released baseline, and whitespace/diff checks passed. Existing unrelated baseline lint findings were not rewritten.
- Chrome and Windows WebKit layouts at 320, 390, 768 and 1280px, compared with the original approved deployment; repeated tab navigation, reloads and orientation changes; no recorded page errors in the passing runs.
- Both engines: all three first-name entry points, reuse across sections, refresh persistence, event isolation and missing-name draft retention.
- Both engines: RSVP and QR footer dimensions/proportions at all four widths, preserving the existing brown logo and colour treatment.
- Synthetic 500-item mixed gallery, 180 fullscreen navigation transitions, photo/video slideshow, native-share payload byte identity and cancellation, and bounded mounted previews.
- Synthetic 2.8 MB JPEG and interrupted 14 MB upload, retry after a lost final-save response and no duplicate storage objects.
- Written/audio/video Guestbook recording, preview, save and playback with Chrome's synthetic camera/microphone.
- Four distinct live Photo Booth captures; the final strip and four individual photos save once even after simulated native-share cancellation.
- Eight simultaneous guests across four synthetic 500-item events; two simultaneous uploads while six guests browse under modeled mobile latency/bandwidth.
- Photo/video/audio/written-PDF download payload checks in both engines. Windows WebKit saved all four fixture downloads to disk. Installed headless Chrome also cancelled an independent plain-text control download, so successful Chrome filesystem saving is not claimed.
- Written-message rendered-PDF and preview pixel comparison passed in both engines with Intl.Segmenter absent; zero differing pixels. The actual rendered PDF and mobile controls screenshots were inspected.
- Existing Cloudflare playback preparation, private thumbnails/grants, renewal, encrypted signing, 2GB/300-second limits, TUS infrastructure and original storage were preserved. Previously verified migrations and full uploads were not repeated.

## Limits and release gate

Windows WebKit is not a physical iPhone. Its camera was stubbed only for layout review; Chrome used synthetic media. Real iPhone/Android camera, OS Photos writes, Wi-Fi/mobile-data behavior, a full 2GB device transfer, and a 100-active-event load benchmark are not certified by these tests.

Before production publication, test the preview on the owner's physical iPhone 13 Pro Max (reported iOS 27.2.1), primarily Chrome and the Google app:

1. Choose a photograph that is not already saved on that phone. Tap Download, then Save Image. Confirm the actual original in Photos, using Recently Saved/Recently Added where available rather than relying only on the original capture date.
2. Repeat using touch-and-hold on the displayed photograph and the native saving option.
3. Confirm that both methods preserve the gallery and do not open a blank page. Test Safari and an Android device if available; identify unavailable device coverage explicitly.
4. Check original video/audio/PDF downloads and the live preview through all four Photo Booth photographs.

The preview is a test of these corrections, not evidence that physical saving has passed. Keep production on the locked baseline `6b0ffacffe38acfa29078e09` until the necessary physical checks pass. After that, follow the authorised GitHub/backup/publication/live-verification sequence and record the deploy and integrity results. Retain baseline source and deployment artifacts for fix-forward recovery. No customer originals or event records are deleted or modified by this release.

Detailed logs and byte/hash evidence are on the T7 at `E:/ChatGPT/wedding-waitress/media-final-20261203`; private access links remain in the excluded runtime cache and must not be committed or printed.
