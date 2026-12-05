# Public authentication modal visual polish

Only the initial Sign In and Create Account submit buttons receive the smoother green glass finish. Their original green base, labels, widths, minimum heights, form placement, handlers and disabled/loading states remain. Raised solid shadow ledges and vertical hover/press motion are removed for those two buttons only. Other primary buttons and embedded forms retain their existing styles.

Signup trial details now read inline: “No credit card required · 7-day free trial · Up to 20 guests”, without a badge. The existing language notice fits one desktop line. On narrow screens the existing signup title wraps to avoid overlapping Close, while trial details and notice remain readable. Existing translated phrases are reused.

Files: src/components/auth/AuthModal.module.css, AuthModalParts.tsx, SignInModal.tsx, SignUpModal.tsx, PublicAuthModals.test.tsx.

Validation: existing auth and signup country tests pass; 10 modal checks across 1440, 820, 540, 390 and 320px confirm unchanged fields, original desktop button dimensions, no overflow and unchanged close behaviour; 26 signup language layouts passed across desktop/mobile. No codes requested or accounts created. Unpublished.
