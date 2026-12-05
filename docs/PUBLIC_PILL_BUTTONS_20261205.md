# Public button corners

Only button border radii changed in PublicSite.css and AuthModal.module.css. Cards, fields, panels and dashboard action styling remain unchanged. Forty-three responsive states passed, with 712 pill button instances verified across desktop, tablet and mobile. Geometry, wording, colours, spacing, actions and non-button corners were compared. Existing asynchronous soft-border recolouring was excluded from computed border-colour equality; the source diff contains only radius declarations. Existing authentication and header regressions passed.
