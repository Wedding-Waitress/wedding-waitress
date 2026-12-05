# Contact page refinements

Added one “Contact Us” heading aligned with the existing form column, wedding-or-event enquiry wording, a “Planning an event?” card heading and a nearby /faq link. No second form heading. New wording is included in all 13 public languages.

Files: src/pages/Contact.tsx, src/i18n/publicContactCopy.ts, src/components/ContactForm.routing.test.tsx.

ContactForm.tsx is unchanged. Its event type is already free text with a 100-character limit; “Memorials & Celebrations of Life” is accepted without changing validation, field order, schema, submission or backend routing. The public routing test now confirms that exact value reaches both supportContext.category and templateData.eventType using a mocked service. No real message was sent.

Validation: existing contact validation/routing tests pass; original form markup preserved after normalizing runtime-only styling annotations. Combined FAQ/Contact checks passed at four widths and all 13 selected languages (34 checks). Hero photograph and footer unchanged; only the requested hero support wording changed. Unpublished.
