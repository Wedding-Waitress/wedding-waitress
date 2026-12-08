/** Cache visibility only for viewport-controlled interface branches. Other hidden
 * content keeps its existing normalization, including hover menus and exports. */
export function createRenderedInterfaceFilter() {
  const hidden = new Map<Element, boolean>();
  const branches = '.hidden,[class*="' + ':hidden"]';
  const responsive = /(?:^|\s)(?:(?:max-|min-)?(?:sm|md|lg|xl|2xl)|(?:max|min)-\[[^\]]+\]):/;
  const documents = '[data-print-mirror-document],[data-print-mirror-presentation],[data-dashboard-artwork],[data-individual-table-chart-page],[data-reception-room-canvas],[data-slideshow-preview-stage],[data-signage-fit-preview],[data-a4-preview-page],[data-dietary-a4-preview],.ww-itc-preview,.ww-placecards-preview,.ww-invitations-preview,.dietary-a4-preview,#qr-preview,[class*="previewStage"],[class*="previewCanvas"],[class*="previewSheet"],[class*="previewViewport"]';
  return (element: Element) => {
    if (element.closest(documents)) return true;
    let ancestor = element.closest(branches);
    while (ancestor) {
      let excluded = hidden.get(ancestor);
      if (excluded === undefined) {
        excluded = responsive.test(ancestor.getAttribute('class') ?? '') && window.getComputedStyle(ancestor).display === "none";
        hidden.set(ancestor, excluded);
      }
      if (excluded) return false;
      ancestor = ancestor.parentElement?.closest(branches) ?? null;
    }
    return true;
  };
}
