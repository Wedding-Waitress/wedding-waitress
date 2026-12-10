import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  MANROPE_14_MEDIUM_MARKER,
  isManrope14Regular,
  normalizeAppOwnedTypography,
  startAppOwnedTypographyNormalization,
} from "./appOwnedTypography";

const renderText = (style: string, text = "Rendered text") => {
  const element = document.createElement("p");
  element.setAttribute("style", style);
  element.textContent = text;
  document.getElementById("root")?.append(element);
  return element;
};

describe("app-owned typography normalization", () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="root"></div>';
    const style = document.createElement("style");
    style.textContent = `[${MANROPE_14_MEDIUM_MARKER}] { font-weight: 500 !important; }`;
    document.head.append(style);
  });

  afterEach(() => {
    document.head.querySelectorAll("style").forEach((style) => style.remove());
    document.body.removeAttribute("data-ww-dashboard-stage-two");
  });

  it("changes only normal Manrope text at exactly 14px and 400", () => {
    const eligible = renderText(
      "font-family: Manrope, sans-serif; font-style: normal; font-size: 14px; font-weight: 400; line-height: 24px; color: rgb(65, 36, 25); letter-spacing: 0px;",
    );
    const alreadyMedium = renderText(
      "font-family: Manrope; font-style: normal; font-size: 14px; font-weight: 500;",
    );
    const semibold = renderText(
      "font-family: Manrope; font-style: normal; font-size: 14px; font-weight: 600;",
    );
    const italic = renderText(
      "font-family: Manrope; font-style: italic; font-size: 14px; font-weight: 400;",
    );
    const smaller = renderText(
      "font-family: Manrope; font-style: normal; font-size: 13px; font-weight: 400;",
    );
    const larger = renderText(
      "font-family: Manrope; font-style: normal; font-size: 16px; font-weight: 400;",
    );
    const otherFamily = renderText(
      "font-family: Arial; font-style: normal; font-size: 14px; font-weight: 400;",
    );

    expect(normalizeAppOwnedTypography()).toBe(1);
    expect(window.getComputedStyle(eligible).fontWeight).toBe("500");
    expect(eligible).toHaveAttribute(MANROPE_14_MEDIUM_MARKER);
    expect(alreadyMedium).not.toHaveAttribute(MANROPE_14_MEDIUM_MARKER);
    expect(semibold).not.toHaveAttribute(MANROPE_14_MEDIUM_MARKER);
    expect(italic).not.toHaveAttribute(MANROPE_14_MEDIUM_MARKER);
    expect(smaller).not.toHaveAttribute(MANROPE_14_MEDIUM_MARKER);
    expect(larger).not.toHaveAttribute(MANROPE_14_MEDIUM_MARKER);
    expect(otherFamily).not.toHaveAttribute(MANROPE_14_MEDIUM_MARKER);
  });

  it("preserves every computed property except the qualifying weight", () => {
    const eligible = renderText(
      "font-family: Manrope; font-style: normal; font-size: 0.875rem; font-weight: 400; line-height: 24px; color: rgb(65, 36, 25); letter-spacing: 0px; text-decoration: underline; transition: color 200ms ease;",
    );
    const before = window.getComputedStyle(eligible);
    const preserved = {
      fontFamily: before.fontFamily,
      fontStyle: before.fontStyle,
      fontSize: before.fontSize,
      lineHeight: before.lineHeight,
      color: before.color,
      letterSpacing: before.letterSpacing,
      textDecoration: before.textDecoration,
      transition: before.transition,
    };

    normalizeAppOwnedTypography();
    const after = window.getComputedStyle(eligible);

    expect(after.fontWeight).toBe("500");
    Object.entries(preserved).forEach(([property, value]) => {
      expect(after[property as keyof CSSStyleDeclaration]).toBe(value);
    });
  });

  it("normalizes app portals while leaving unrelated document content alone", () => {
    const portal = document.createElement("div");
    portal.setAttribute("role", "dialog");
    portal.setAttribute("data-state", "open");
    portal.innerHTML =
      '<p style="font-family: Manrope; font-style: normal; font-size: 14px; font-weight: 400">Dialog copy</p>';
    document.body.append(portal);

    const external = document.createElement("p");
    external.setAttribute(
      "style",
      "font-family: Manrope; font-style: normal; font-size: 14px; font-weight: 400",
    );
    external.textContent = "Third-party copy";
    document.body.append(external);

    normalizeAppOwnedTypography();

    expect(portal.querySelector("p")).toHaveAttribute(MANROPE_14_MEDIUM_MARKER);
    expect(external).not.toHaveAttribute(MANROPE_14_MEDIUM_MARKER);
  });

  it("records nested qualifying text from the unmodified computed state", () => {
    const parent = renderText(
      "font-family: Manrope; font-style: normal; font-size: 14px; font-weight: 400;",
      "Parent copy",
    );
    const child = document.createElement("span");
    child.textContent = "Child copy";
    parent.append(child);

    expect(normalizeAppOwnedTypography()).toBe(2);
    expect(parent).toHaveAttribute(MANROPE_14_MEDIUM_MARKER);
    expect(child).toHaveAttribute(MANROPE_14_MEDIUM_MARKER);
  });

  it("recognises only the exact authoritative computed tuple", () => {
    expect(
      isManrope14Regular({
        fontFamily: '"Manrope", sans-serif',
        fontStyle: "normal",
        fontSize: "14px",
        fontWeight: "400",
      } as CSSStyleDeclaration),
    ).toBe(true);
    expect(
      isManrope14Regular({
        fontFamily: '"Manrope", sans-serif',
        fontStyle: "normal",
        fontSize: "14px",
        fontWeight: "normal",
      } as CSSStyleDeclaration),
    ).toBe(false);
  });

  it("re-evaluates text added or restyled during client-side navigation", async () => {
    const stop = startAppOwnedTypographyNormalization();
    const text = renderText(
      "font-family: Manrope; font-style: normal; font-size: 16px; font-weight: 400;",
    );
    const nextFrame = () =>
      new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve()));

    await nextFrame();
    expect(text).not.toHaveAttribute(MANROPE_14_MEDIUM_MARKER);

    text.style.fontSize = "14px";
    await nextFrame();
    expect(text).toHaveAttribute(MANROPE_14_MEDIUM_MARKER);

    text.style.fontStyle = "italic";
    await nextFrame();
    expect(text).not.toHaveAttribute(MANROPE_14_MEDIUM_MARKER);
    stop();
  });
  it("ignores popup scroll-lock styles while preserving font updates", async () => {
    document.body.setAttribute("data-ww-dashboard-stage-two", "true");
    const text = renderText("font-family: Manrope; font-style: normal; font-size: 14px; font-weight: 400;");
    const stop = startAppOwnedTypographyNormalization();
    const frame = () => new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve()));
    await frame(); await frame();
    const computed = vi.spyOn(window, "getComputedStyle");
    document.body.style.pointerEvents = "none";
    document.body.style.overflow = "hidden";
    document.body.style.setProperty("--removed-body-scroll-bar-size", "15px");
    await frame(); await frame();
    expect(computed).not.toHaveBeenCalled();
    document.body.style.removeProperty("--removed-body-scroll-bar-size");
    await frame(); await frame();
    expect(computed).not.toHaveBeenCalled();
    document.body.style.setProperty("--app-font-size", "14px");
    await frame(); await frame();
    expect(computed).toHaveBeenCalled();
    expect(text).toHaveAttribute(MANROPE_14_MEDIUM_MARKER);
    text.style.fontSize = "16px";
    await frame(); await frame();
    expect(text).not.toHaveAttribute(MANROPE_14_MEDIUM_MARKER);
    computed.mockRestore(); stop();
    document.body.removeAttribute("style");
    document.body.removeAttribute("data-ww-dashboard-stage-two");
  });

  it("normalizes an added portal without rescanning existing page text", async () => {
    const existing = renderText("font-family: Manrope; font-style: normal; font-size: 14px; font-weight: 400;");
    const stop = startAppOwnedTypographyNormalization();
    const frame = () => new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve()));
    await frame(); await frame();
    const computed = vi.spyOn(window, "getComputedStyle");
    const portal = document.createElement("div");
    portal.setAttribute("role", "menu"); portal.setAttribute("data-state", "open");
    portal.innerHTML = '<button style="font-family: Manrope; font-style: normal; font-size: 14px; font-weight: 400">Sort name</button>';
    document.body.append(portal);
    await frame(); await frame();
    expect(computed.mock.calls.some(([element]) => element === existing)).toBe(false);
    expect(portal.querySelector("button")).toHaveAttribute(MANROPE_14_MEDIUM_MARKER);
    computed.mockRestore(); stop(); portal.remove();
  });

  it("reads sibling text styles before painting either new font marker", async () => {
    const stop = startAppOwnedTypographyNormalization();
    const frame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
    await frame(); await frame();
    const section = document.createElement("section"); document.getElementById("root")!.append(section);
    const log: string[] = [], originalStyle = window.getComputedStyle.bind(window), originalSet = Element.prototype.setAttribute;
    const styles = vi.spyOn(window, "getComputedStyle").mockImplementation((element, pseudo) => {
      log.push("read:" + element.id); return originalStyle(element, pseudo);
    });
    const attributes = vi.spyOn(Element.prototype, "setAttribute").mockImplementation(function(this: Element, name, value) {
      if (name === MANROPE_14_MEDIUM_MARKER) log.push("paint:" + this.id);
      return originalSet.call(this, name, value);
    });
    const left = renderText("font-family: Manrope; font-style: normal; font-size: 14px; font-weight: 400;"); left.id = "left"; section.append(left);
    const right = renderText("font-family: Manrope; font-style: normal; font-size: 14px; font-weight: 400;"); right.id = "right"; section.append(right);
    await frame(); await frame();
    expect(log.indexOf("read:right")).toBeLessThan(log.indexOf("paint:left"));
    expect(left).toHaveAttribute(MANROPE_14_MEDIUM_MARKER); expect(right).toHaveAttribute(MANROPE_14_MEDIUM_MARKER);
    styles.mockRestore(); attributes.mockRestore(); stop();
  });

  it("normalizes a responsive branch when it becomes displayed", async () => {
    document.body.setAttribute("data-ww-dashboard-stage-two", "");
    const branch = document.createElement("section"); branch.className = "hidden lg:block"; branch.style.display = "none";
    document.getElementById("root")!.append(branch);
    const text = renderText("font-family: Manrope; font-style: normal; font-size: 14px; font-weight: 400;"); branch.append(text);
    const stop = startAppOwnedTypographyNormalization();
    const frame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
    await frame(); await frame(); expect(text).not.toHaveAttribute(MANROPE_14_MEDIUM_MARKER);
    branch.style.display = "block";
    await frame(); await frame(); expect(text).toHaveAttribute(MANROPE_14_MEDIUM_MARKER);
    stop();
  });

  it("retains the Guest List font contract while honoring explicit font overrides", () => {
    const root = document.getElementById("root")!;
    root.innerHTML = '<div class="ww-guest-list-page"><span id="fixed">Guest</span><span id="override" style="font-family:Manrope;font-style:normal;font-size:14px;font-weight:400">Custom</span></div>';
    const styles = vi.spyOn(window,"getComputedStyle"); normalizeAppOwnedTypography();
    expect(styles.mock.calls.some(([element])=>element.id==='fixed')).toBe(false);
    expect(document.getElementById("override")).toHaveAttribute(MANROPE_14_MEDIUM_MARKER);
    styles.mockRestore();
  });

});


describe("dirty typography branch batching", () => {
  it("does not measure unchanged sibling text when separate branches update", () => {
    document.body.innerHTML = '<div id="root"><p id="unchanged">Existing</p><section id="left"><span>Left</span></section><section id="right"><span>Right</span></section></div>';
    const read = vi.spyOn(window, "getComputedStyle");
    normalizeAppOwnedTypography(document.body, [document.getElementById("left")!, document.getElementById("right")!]);
    expect(read.mock.calls.some(([element]) => element.id === "unchanged")).toBe(false);
    expect(read.mock.calls.some(([element]) => element.parentElement?.id === "left")).toBe(true);
    expect(read.mock.calls.some(([element]) => element.parentElement?.id === "right")).toBe(true);
    read.mockRestore();
  });
});
