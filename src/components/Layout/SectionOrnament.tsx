import '@/styles/SectionOrnament.css';

/** Decorative, opt-in ornament for selected public section headings. */
export function SectionOrnament() {
  return <div className="ww-section-ornament" aria-hidden="true">
    <span className="ww-section-ornament-rule" />
    <svg viewBox="0 0 52 42" width="40" height="32" fill="none" focusable="false">
      <path className="ww-section-ornament-heart-light" d="M26 8C20-1 5 1 4 12C2 23 18 32 26 39C34 32 29 28 23 21C18 15 21 10 26 8Z" />
      <path className="ww-section-ornament-heart-dark" d="M26 8C32-1 47 1 48 12C50 23 34 32 26 39C18 32 23 28 29 21C34 15 31 10 26 8Z" />
    </svg>
    <span className="ww-section-ornament-rule" />
  </div>;
}
