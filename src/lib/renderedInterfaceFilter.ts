/** Cache visibility only for viewport-controlled interface branches. Other hidden
 * content keeps its existing normalization, including hover menus and exports. */
export function createRenderedInterfaceFilter() {
  if (!document.body.hasAttribute("data-ww-dashboard-stage-two") && document.body.getAttribute("data-ww-tables-reference") !== "guided-setup") return (_element: Element) => true;
  const hidden = new Map<Element, boolean>();
  const branches = '.hidden,[class*="' + ':hidden"]';
  const responsive = /^(?:(?:max-|min-)?(?:sm|md|lg|xl|2xl)|(?:max|min)-\[[^\]]+\]):!?(?:hidden|block|inline|inline-block|flex|inline-flex|grid|inline-grid|table|table-row|table-cell|contents)$/;
  const displayVariant = /:!?(?:hidden|block|inline|inline-block|flex|inline-flex|grid|inline-grid|table|table-row|table-cell|contents)$/;
  const documents = '[data-print-mirror-document],[data-print-mirror-presentation],[data-dashboard-artwork],[data-individual-table-chart-page],[data-reception-room-canvas],[data-slideshow-preview-stage],[data-signage-fit-preview],[data-a4-preview-page],[data-dietary-a4-preview],.ww-itc-preview,.ww-placecards-preview,.ww-invitations-preview,.dietary-a4-preview,#qr-preview,[class*="previewStage"],[class*="previewCanvas"],[class*="previewSheet"],[class*="previewViewport"]';
  return (element: Element) => {
    if (element.closest(documents)) return true;
    let ancestor = element.closest(branches);
    while (ancestor) {
      let excluded = hidden.get(ancestor);
      if (excluded === undefined) {
        const tokens = (ancestor.getAttribute('class') ?? '').split(/\s+/);
        const viewportOnly = !ancestor.hasAttribute('hidden') && tokens.some(token => responsive.test(token)) &&
          tokens.every(token => !displayVariant.test(token) || responsive.test(token));
        excluded = viewportOnly && window.getComputedStyle(ancestor).display === "none";
        hidden.set(ancestor, excluded);
      }
      if (excluded) return false;
      ancestor = ancestor.parentElement?.closest(branches) ?? null;
    }
    return true;
  };
}
