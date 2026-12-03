# Wedding Waitress media corrections — production release, 3 December 2026

## Published result

The Photo & Video Sharing corrections, including the download-time metadata correction, are published at https://weddingwaitress.com.au. Existing production event QR codes open the updated application. Earlier immutable preview QR codes continue to open their older preview.

- Application source commit: `75b67b1e587fd898ad6c9a526b78921fcdde3f48`, pushed to `codex/media-final-corrections-20261203` on GitHub.
- Production deployment: `6b113888c5ec9218f71f4037`, ready and locked against automatic replacement.
- Live entry SHA-256: `8725c18ae5f5fe98c44c197dd914db7483283c15bc724037741e181cd4b6e52b`, matching the reviewed local and preview artifacts.
- The preceding production deployment and source remain retained for fix-forward recovery. The release package retains old hashed assets for existing open tabs and preserves the 47 public/SEO HTML pages apart from app entry references. No diagnostic page was published.

## Download correction

The owner's physical iPhone test established that Save Image had saved the photo; its original capture date placed it among wedding-day photos. That finding supersedes the earlier suspected native-save failure. There was no confirmed physical test of the separate green control image.

Downloaded/shared copies now use the download time in supported photo/video date metadata. Native sharing refreshes the copy dates synchronously on the download tap. Viewer long-press delivery and the Save to Files fallback use the dated-copy response. Copies remain full quality: metadata bytes change without re-encoding image pixels or video/audio samples. Stored originals, original capture metadata and the untouched-original delivery route remain unchanged.

The route retains private signed access grants, same-site filenames, no-store responses, byte-range support and external-source/MIME restrictions. Large video metadata is read with bounded range probes rather than buffering the full video. A website cannot force a Photos app's independent sort/filter settings; the new dates address capture-date sorting. Physical ordering of the new copies has not yet been verified.

## Other scoped corrections included

- Restored the round top-logo dimensions from the previous approved version across Upload, Gallery, Guestbook and Photo Booth. Restored Photo Booth preview height, natural full-width camera presentation and the four captured-photo card sizes.
- Preserved four photographs with eight-second countdowns, name field, Flip/Start/Cancel controls, branding and colours. Enlarged the approved footer logos while retaining white in media and brown in RSVP/QR seating views.
- Restored the approved date/title presentation, scoped typography, action-icon and previous/next button sizes. No Apple-inspired redesign was introduced.
- Guest names persist within their event. Validation focuses the missing name without losing selected files or message drafts; the first action tap remains effective when the name field disappears.
- Removed only the optional upload album selector as requested; existing album data and stored records remain intact. Existing multilingual labels and Guestbook privacy remain.
- Simplified native original-photo sharing and retained an explicit Save to Files recovery link if the native share sheet returns silently or does not settle. The viewer stays open.
- Added compatibility fallbacks for missing AbortSignal.throwIfAborted and Intl.Segmenter. The written-message PDF retains its rendered appearance.
- Replaced the oversized white footer screen asset with a suitable derivative, reducing decoded memory from roughly 279 MiB to 0.92 MiB while retaining the source asset. This removes one identified memory pressure source; it is not a guarantee against every device/browser crash.
- Successful private Cloudflare processing, video thumbnails, secure playback, link renewal and encrypted-backup improvements were preserved. The existing 2 GB / five-minute video configuration was not reverted or remigrated.

## Verification completed

- Combined relevant regression evidence: **273 passing assertions across 39 suites; zero failures**. Already completed unrelated work was not repeated.
- Application and affected-test/edge type checks, configured production build and scoped lint comparison passed. No new lint findings were introduced; the checked baseline retains 79 errors and 24 warnings outside this correction scope.
- Download-copy browser checks passed in installed Chrome and Windows WebKit for JPEG and MP4 native File payloads, current copy dates, HTTP fallback payloads, retained gallery document and no extra tab. Windows WebKit saved fixtures to disk. Installed headless Chrome also cancels an independent text-download control, so its filesystem-saving success is not claimed.
- A real 8,071,300-byte wedding JPEG changed its copy date while preserving decoded pixels, encoded image/HDR data, ICC profile, resolution and orientation. Its archival response remains byte-identical.
- A real 106,637,643-byte QuickTime video passed date metadata checks for 27 fields, metadata range comparison and a one-byte response without buffering the full video. A sparse 2 GB fixture verified tail-metadata seeking with bounded reads; this is not a full 2 GB phone transfer.
- Separate preview and production checks passed: exact entry hash, gallery decoding, full-screen previous/next controls and section persistence at 390, 768 and 1280 pixels, with no page errors.
- Three real galleries passed read-only production original-photo sharing and prepared Cloudflare video playback with no recorded browser crash, page error or unintended gallery exit.
- Production original/copy delivery, HEAD, video byte ranges and four invalid/expired/external access-denial cases passed.
- Earlier relevant coverage remains valid: a 500-item mixed gallery, 180 full-screen transitions, mixed-media slideshow, interrupted/resumed 2.8 MB and 14 MB TUS fixtures without duplicates, Guestbook text/audio/video flows, four Photo Booth captures, eight simulated guests across four events, and simultaneous upload/browser scenarios. Camera/recorder browser checks used fixtures or synthetic devices.

## Data protection, GitHub and backup

Read-only before/after release counts and ordered full-row fingerprints match for **420 media records, 12 Guestbook messages, six events and 497 event-media storage objects**. The earlier preview snapshot had 396 media records; the final release comparison uses the current 420-record baseline. This release did not modify or delete customer media, messages or event records.

All 52 scoped source files have remotely SHA-256-verified encrypted backup checkpoints on the existing T7 backup system. Source and this final report are saved to GitHub. The final completion check also requires an empty backup queue with no capture/upload errors. Retain the current release artifact, baseline recovery material, source, dependencies and backup runtime. Cleanup is limited to disposable task browser caches and synthetic downloads.

## Physical testing still required

The owner can now use the existing live event QR code in their normal browser. Save a photo/video and confirm its placement among recent items, quality and continued gallery navigation. Also check touch-and-hold saving, audio/written-message downloads and all four live Photo Booth captures.

New date ordering, native Photos writes for the changed copies, physical Safari/Android behavior, real cameras/microphones, Wi-Fi/mobile-data interruptions, full 2 GB device transfers and a 100-active-event load benchmark are **not certified** by desktop automated tests. Windows WebKit is not a physical iPhone. Edge and Firefox were not separately certified for this release. Normal phone-library sorting settings remain outside website control.

Detailed verification evidence is retained privately on the T7 at `E:/ChatGPT/wedding-waitress/media-final-20261203`. Private gallery grants, original customer media and access links are excluded from Git and this report.
