# Signs Studio QR design gallery

Exactly four fictional samples: burgundy autumn florals, purple/gold, ivory botanicals, modern evergreen. Every artwork date is 5 December 2026. Existing blank gallery art and local script font used. Copy covers customisation, image/template galleries, Canva, uploads, A3/A2/A1/A0 300 DPI output, time and design costs.

Gallery sits outside the authoritative editor/print document, does not modify settings and reuses the editor QR when it targets the selected event; otherwise uses the existing generateInvitationQR helper for that event. Event identity guards prevent stale QR display, including late asynchronous results. Fictional display names never replace event data. No changes to editor, event selection, print/export controls or PDF renderer.

Checks: six existing Signs Studio identity/export regressions and three gallery isolation tests pass; typecheck and scoped lint pass. Eight responsive component-harness layouts under actual dashboard styles, 32 rendered QR decodes, and the public invitation QR decode pass. Runtime fixture uses a fictional event; no private records loaded or changed. Build passed with existing warnings. Runtime evidence: E:/ChatGPT/wedding-waitress/backup-review-20261111/runtime-cache/signs-gallery-20261205. No deployment.
