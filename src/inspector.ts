import type { DevelopmentMessages } from "./i18n";
import { createButton, element } from "./ui";

type InspectorText = DevelopmentMessages["inspector"];
type ContentMetrics = {
  text: string;
  counts: Record<keyof InspectorText["metrics"], number>;
  documentWidth: number;
  viewportWidth: number;
};

type OriginalSnapshot = ContentMetrics & {
  visibleElements: Element[];
  visibleUiElements: Set<Element>;
};

type InspectorControls = {
  button: HTMLButtonElement;
  panel: HTMLElement;
  hide: () => void;
  updateLanguage: (labels: InspectorText) => void;
};

const hiddenUi = [
  ["header", ".vector-header-container"],
  ["menu", ".vector-column-start"],
  ["sidePanel", ".vector-column-end"],
  ["pageTools", ".vector-page-toolbar"],
  ["notices", ".vector-sitenotice-container, #siteNotice"],
  ["language", "#p-lang-btn"],
  ["contents", "#toc"],
  ["subtitle", "#siteSub, #contentSub, #contentSub2"],
  ["badges", ".mw-indicators"],
  ["titleTools", ".vector-page-titlebar > :not(#firstHeading)"],
] as const;

const metricKeys = ["headings", "paragraphs", "images", "tables", "citations", "links"] as const;

const isVisible = (node: Element): boolean => node.checkVisibility({
  checkVisibilityCSS: true,
  checkOpacity: !node.closest("body.wm-entering #mw-content-text"),
});

const collectContentMetrics = (article: HTMLElement): ContentMetrics => {
  const count = (selector: string) => article.querySelectorAll(selector).length;
  return {
    text: article.textContent.replace(/\s+/g, " ").trim(),
    counts: {
      headings: count("h2, h3, h4"),
      paragraphs: count("p"),
      images: count("img"),
      tables: count("table"),
      citations: count(".reference") || count("a[href^='#cite_note']"),
      links: count("a[href]"),
    },
    documentWidth: document.documentElement.scrollWidth,
    viewportWidth: window.innerWidth,
  };
};

const captureOriginal = (article: HTMLElement): OriginalSnapshot => {
  // Measure with the original visibility, then restore the loading mask before the next paint.
  const { dataset } = document.documentElement;
  const ready = dataset.wmReady;
  dataset.wmReady = "true";
  try {
    const targets = article.querySelectorAll("h2, h3, h4, p, li, img, table, figure, pre, blockquote, .mwe-math-element, .reference, .infobox, .ambox, .thumb");
    const controls = document.querySelectorAll(hiddenUi.map(([, selector]) => selector).join(", "));
    return {
      ...collectContentMetrics(article),
      visibleElements: [...targets].filter(isVisible),
      visibleUiElements: new Set([...controls].filter(isVisible)),
    };
  } finally {
    if (ready === undefined) delete dataset.wmReady;
    else dataset.wmReady = ready;
  }
};

const row = (label: string, detail: string, warning = false): HTMLElement =>
  element("div", warning ? "wm-inspector-warning" : "wm-inspector-row",
    element("span", "", label), element("strong", "", detail),
  );

const locatorRow = (node: Element, article: HTMLElement, noText: string): HTMLElement => {
  const id = node.id ? `#${node.id}` : "";
  const classes = [...node.classList].map((name) => `.${name}`).join("");
  const detail = `${node.tagName.toLowerCase()}${id}${classes}`;
  const locator = createButton("wm-inspector-warning wm-inspector-locator", `${detail}: ${node.textContent?.trim().slice(0, 72) || noText}`);
  locator.addEventListener("click", () => {
    let target: Element | null = node;
    while (target && !isVisible(target)) target = target.parentElement;
    const highlighted = target || article;
    highlighted.scrollIntoView({ behavior: "smooth", block: "center" });
    highlighted.classList.add("wm-inspector-highlight");
    window.setTimeout(() => highlighted.classList.remove("wm-inspector-highlight"), 1800);
  });
  return element("div", "", locator);
};

const createReport = (article: HTMLElement, original: OriginalSnapshot, text: InspectorText): HTMLElement[] => {
  const current = collectContentMetrics(article);
  const warnings: HTMLElement[] = [];
  if (original.text !== current.text) warnings.push(row(text.articleText, text.textChanged, true));
  const metrics = metricKeys.map((key) => {
    const before = original.counts[key];
    const after = current.counts[key];
    if (before !== after) warnings.push(row(text.metrics[key], `${before} → ${after}`, true));
    return row(text.metrics[key], `${before} / ${after}`);
  });
  original.visibleElements.forEach((node) => {
    if (!isVisible(node)) warnings.push(locatorRow(node, article, text.noText));
  });
  article.querySelectorAll("img").forEach((image) => {
    if (image.complete && !image.naturalWidth) warnings.push(row(text.image, image.alt || image.currentSrc || text.imageFailed, true));
  });
  if (current.documentWidth > current.viewportWidth && original.documentWidth <= original.viewportWidth) {
    warnings.push(row(text.pageWidth, `${current.documentWidth}px > ${current.viewportWidth}px`, true));
  }
  const expected = hiddenUi.flatMap(([label, selector]) => {
    const count = [...document.querySelectorAll(selector)].filter((node) => original.visibleUiElements.has(node) && !isVisible(node)).length;
    return count ? [row(text.hiddenUi[label], String(count))] : [];
  });

  const summary = element("p", "wm-inspector-summary", warnings.length ? text.reviewCount(warnings.length) : text.intact);
  if (warnings.length) summary.classList.add("is-warning");
  const section = (title: string, rows: HTMLElement[]) => rows.length
    ? [element("section", "", element("h3", "", title), ...rows)] : [];
  return [summary, ...section(text.review, warnings), ...section(text.hiddenControls, expected), ...section(text.comparison, metrics)];
};

export const createInspector = (article: HTMLElement): InspectorControls => {
  const original = captureOriginal(article);
  const button = createButton("wm-inspector-toggle");
  const title = element("h2");
  const close = createButton("wm-inspector-close");
  const header = element("header", "", title, close);
  const panel = element("aside", "wm-inspector", header);
  panel.id = "wm-inspector";
  button.setAttribute("aria-controls", panel.id);

  const hide = (): void => {
    panel.hidden = true;
    button.ariaExpanded = "false";
  };
  const updateLanguage = (text: InspectorText): void => {
    button.textContent = text.button;
    panel.ariaLabel = text.panel;
    title.textContent = text.title;
    close.textContent = text.close;
    const show = (): void => {
      panel.hidden = false;
      button.ariaExpanded = "true";
      panel.replaceChildren(header, ...createReport(article, original, text));
    };
    button.onclick = () => panel.hidden ? show() : hide();
    if (!panel.hidden) show();
  };

  hide();
  close.addEventListener("click", () => {
    hide();
    button.focus();
  });
  return { button, panel, hide, updateLanguage };
};
