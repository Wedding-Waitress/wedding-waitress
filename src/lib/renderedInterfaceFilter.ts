/** Do not force style resolution inside a responsive branch that is not rendered.
 * A fresh filter per pass handles breakpoint and display changes; each candidate
 * ancestor is measured once, rather than once for every hidden guest/card cell. */
export function createRenderedInterfaceFilter() {
  const hidden = new Map<Element, boolean>();
  const branches = '[hidden],.hidden,[class*="' + ':hidden"],[style*="display: none"],[style*="display:none"]';
  return (element: Element) => {
    let ancestor = element.closest(branches);
    while (ancestor) {
      let excluded = hidden.get(ancestor);
      if (excluded === undefined) {
        excluded = window.getComputedStyle(ancestor).display === "none";
        hidden.set(ancestor, excluded);
      }
      if (excluded) return false;
      ancestor = ancestor.parentElement?.closest(branches) ?? null;
    }
    return true;
  };
}
