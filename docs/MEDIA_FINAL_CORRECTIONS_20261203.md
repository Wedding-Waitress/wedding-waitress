# Media app final corrections, 3 December 2026

Status: production on hold. Native iPhone Photos saving failed physical verification. The original-file recovery change has passed available automated and desktop-browser checks only.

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

## Preview deployment verification

- GitHub source commit: `d00a155811908affc86a5b4639ddb62e6f93c556` on `codex/media-final-corrections-20261203`.
- Deployed preview: https://6b110ac03ddfc8a633c6f386--weddingwaitress.netlify.app (preview only; private gallery paths are deliberately omitted).
- Deployed entry SHA-256 matches the reviewed local artifact: `10250d260d9516dc0cd4e74939e432467f3cbf353deadbfad4ac17a09b4c8247`.
- Deployment checks passed at 390/768/1280px: gallery decoding, full-screen previous/next controls at 56px, section persistence after refresh, no page errors.
- Three existing galleries passed read-only original JPEG delivery checks: same-origin HTTP 200 for GET and HEAD, no redirect, inline filename, private/no-store, byte-identical originals. The native-share payload decoded at original dimensions. All three existing prepared Cloudflare videos played, with no recorded crash or page error.
- Four invalid/expired/external original-source cases were denied by the deployed route with HTTP 403, no redirect and private/no-store responses.
- Before/after full-row fingerprints and counts matched for all 396 media records, 12 Guestbook records, six events and 473 event-media storage objects.
- Production remains locked on `6b0ffacffe38acfa29078e09`; its JavaScript SHA-256 remained `9c0b31b66dff295ae0be06644523c417a125d863df27a6987655e2c2e0c6d0ce`.
- Scoped lint review introduced zero findings; 79 errors and 24 warnings already present in the checked baseline files remain outside this correction scope. This is not a globally clean-lint claim.
- All 48 source files were matched against remotely SHA-256-verified encrypted backup checkpoints before the code commit; the backup queue was clear with no capture/upload errors.
- Physical iPhone saving assistance has been requested. A private QR was prepared separately at the owner's request; no gallery access token is included in Git or this report. Production publication and subsequent cleanup remain pending that physical test.

## Follow-up: confirmed physical saving failure

The owner confirmed Chrome is the default browser and that both the wedding original and a simple green JPEG control could not be found after saving. The owner initially checked Google Photos and then also checked Apple Photos, where nothing was found. The earlier Google Photos uncertainty is therefore resolved; it does not explain the failed physical save. The owner declined further Safari/device diagnostics and requested that guests can use their normal browser. No more owner troubleshooting has been requested.

The temporary diagnostic has no gallery viewer and uses a static standard JPEG control, but its failure does not establish a specific Chrome/OS permission or browser defect. The root cause of the physical Photos write remains unresolved. File-byte checks or a share-sheet promise do not establish a Photos-library write.

A narrowly scoped original-file recovery link is restored after Download using the existing translated Save to Files label and existing HTTP attachment route. It remains available when native sharing returns silently or never settles. It does not re-encode originals, redirect away from the viewer, require a browser switch, or claim a successful Photos save. This recovery path is not a substitute for the outstanding direct-Photos requirement.

Verification: 20 focused regression tests passed, including three new silent/unresolved-share and late-failure cases; the final Save Original suite has 10 passing cases. Combined historical and updated reports contain 257 passing assertions across 38 suites, without rerunning unrelated completed work. Application and affected-test/edge types passed, build passed, and the lint comparison introduced no findings. All 13 languages already contain the reused fallback label.

The photo-only browser checks passed in Chrome and Windows WebKit: native File payload retains identical bytes, the explicit original-file fallback uses the attachment response, and the gallery document remains open without a new tab. Windows WebKit saved the fixture to disk. Installed headless Chrome cancelled the independent control and app filesystem downloads, so its filesystem success is not claimed. Physical iPhone recovery-file saving is not verified.

The follow-up recovery source is saved for review, not published to production or included in the earlier phone-test app preview. The production gate is failed, publication remains prohibited, and no universal phone/browser compatibility claim is made. Existing source, media records, original files and all other working app functionality are preserved.

## Implemented download-time correction

The owner's later discovery confirmed that the photograph had saved but appeared under its original capture date. The requested correction is now implemented for exported copies: JPEG/PNG photo dates and MP4/MOV/M4A/WebM recording dates are updated to the download time. Native sharing refreshes dates synchronously on the tap, including cached originals. Viewer long-press saving and normal file downloads use the date-copy response. The untouched-original response remains available and all permanent storage is unchanged.

The implementation patches only metadata bytes. It does not re-encode image pixels or video/audio samples, change image dimensions, alter orientation/colour profiles, or strip HDR data. PNG metadata checksums are regenerated; MP4/MOV header lengths, sample offsets and byte ranges remain unchanged. Video metadata is read with bounded range probes rather than buffering large videos. The existing private access grant remains required for every original or copied response.

Verified so far: 51 focused tests pass, application and affected-test/edge type checks pass, and lint introduces no findings against the release baseline. The exact 8.1 MB wedding original changes from its 1 December capture date to the current date in the exported copy, while decoded pixels, encoded image/HDR data, ICC profile, resolution and orientation remain identical. A real 106 MB QuickTime original passes a one-byte date-copy range test with 27 date fields and no large-media buffering. A 2 GB sparse video fixture validates tail metadata seeking without reading the video payload.

Chrome and Windows WebKit browser checks passed photo/video native-share payloads and dated HTTP downloads. Windows WebKit wrote fixtures to disk. Installed headless Chrome continues to cancel its independent control download, so Chrome filesystem saving is not claimed. These are desktop engine checks, not physical Safari or Android certification. The final rebuilt candidate and deployed-copy checks remain required before publication.

The owner has explicitly authorised publication after the correction is implemented and verified, using the established GitHub, encrypted T7 backup, deployment, production verification and cleanup sequence. No production publication has occurred at the time of this note. A date-sorted library should place these copies with recent items; a website cannot override a phone app's independent sort/filter settings. Copies intentionally carry the download date; archival originals retain their original metadata.

## Final candidate review and authorisation clarification

The historical failure and production-hold notes above are superseded by the owner's physical confirmation that native Save Image succeeded, with the item filed under its original capture date. There is no confirmed phone test of the green control. The owner subsequently explicitly authorised implementing the download-date correction and publishing after technical verification, with physical-device coverage accurately reported. The new date ordering itself remains unverified on a physical phone; it must not be described as passed.

The final combined evidence contains 273 passing assertions across 39 suites, zero failures. The latest production build, application/scoped type checks, scoped lint comparison, Chrome and Windows WebKit photo/video date-copy browser checks, real HDR JPEG preservation check and bounded real QuickTime metadata check all pass. A separate immutable draft and deployed delivery/security checks are the next release gates. Stored originals and all event/Guestbook data remain unchanged.
