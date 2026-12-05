# Mobile navigation white backdrop

Added an opaque #fff backdrop beneath the existing header only while the mobile navigation is open. It covers the visible area below the header. It is decorative and pointer-events:none, preserving existing click/scroll behaviour. It is hidden at the existing 1320px desktop-navigation breakpoint. No panel markup, dimensions, spacing, font sizes, colours, corners, shadows or expand/collapse handlers changed.

Files: src/components/Layout/Header.tsx and src/styles/MobileMenuBackdrop.css.

Validation: exact before/after panel geometry, scrollHeight, max-height, overflow, item fonts/padding/corners/heights and destinations compared across collapsed, Products-open and Events-open states at 320, 390, 820 and 1280px. Opaque white backdrop coverage and neutral shadow pixels checked. Existing panel shadow retained. Desktop menu receives no visible backdrop. Existing header regressions pass. Unpublished.
