import type { Messages } from "./i18n";
import { createButton } from "./ui";

type MetricCounts = {
  headings: number;
  paragraphs: number;
  images: number;
  tables: number;
  citations: number;
  links: number;
};

export type ContentMetrics = {
  text: string;
  counts: MetricCounts;
  visibleElements: Element[];
  visibleUiElements: Element[];
  documentWidth: number;
  viewportWidth: number;
};

export type InspectorControls = {
  button: HTMLButtonElement;
  panel: HTMLElement;
  updateLanguage: (labels: Messages) => void;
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

const isVisible = (element: Element): boolean => {
  if (element.closest("body.wm-entering") && element.closest("#mw-content-text")) {
    return element.checkVisibility({ checkVisibilityCSS: true });
  }
  return element.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
};

export const collectContentMetrics = (article: HTMLElement): ContentMetrics => {
  const targets = [...article.querySelectorAll("h2, h3, h4, p, li, img, table, figure, pre, blockquote, .mwe-math-element, .reference, .infobox, .ambox, .thumb")];
  return {
    text: article.textContent?.replace(/\s+/g, " ").trim() || "",
    counts: {
      headings: article.querySelectorAll("h2, h3, h4").length,
      paragraphs: article.querySelectorAll("p").length,
      images: article.querySelectorAll("img").length,
      tables: article.querySelectorAll("table").length,
      citations: article.querySelectorAll(".reference").length || article.querySelectorAll("a[href^='#cite_note']").length,
      links: article.querySelectorAll("a[href]").length,
    },
    visibleElements: targets.filter(isVisible),
    visibleUiElements: [...new Set(hiddenUi.flatMap(([, selector]) => [...document.querySelectorAll(selector)]))].filter(isVisible),
    documentWidth: document.documentElement.scrollWidth,
    viewportWidth: window.innerWidth,
  };
};

const createInspectorRow = (label: string, detail: string, warning = false): HTMLElement => {
  const row = document.createElement("div");
  row.className = warning ? "wm-inspector-warning" : "wm-inspector-row";
  const name = document.createElement("span");
  name.textContent = label;
  const value = document.createElement("strong");
  value.textContent = detail;
  row.append(name, value);
  return row;
};

const createInspectorSection = (title: string, rows: readonly HTMLElement[]): HTMLElement | null => {
  if (!rows.length) return null;
  const section = document.createElement("section");
  const heading = document.createElement("h3");
  heading.textContent = title;
  section.append(heading, ...rows);
  return section;
};

export const createInspector = (
  article: HTMLElement,
  originalMetrics: ContentMetrics,
  labels: Messages,
): InspectorControls => {
  let text = labels.inspector;
  const button = createButton(text.button, "wm-inspector-toggle");
  const panel = document.createElement("aside");
  panel.className = "wm-inspector";
  panel.hidden = true;
  panel.setAttribute("aria-label", text.panel);
  button.setAttribute("aria-expanded", "false");
  button.setAttribute("aria-controls", "wm-inspector");
  panel.id = "wm-inspector";

  const panelHeader = document.createElement("header");
  const panelTitle = document.createElement("h2");
  panelTitle.textContent = text.title;
  const close = createButton(text.close, "wm-inspector-close");
  close.addEventListener("click", () => {
    panel.hidden = true;
    button.setAttribute("aria-expanded", "false");
    button.focus();
  });
  panelHeader.append(panelTitle, close);

  const renderReport = (): void => {
    const current = collectContentMetrics(article);
    const warnings: HTMLElement[] = [];
    const expected: HTMLElement[] = [];
    if (originalMetrics.text !== current.text) {
      warnings.push(createInspectorRow(text.articleText, text.textChanged, true));
    }
    metricKeys.forEach((key) => {
      const before = originalMetrics.counts[key];
      const after = current.counts[key];
      if (before !== after) warnings.push(createInspectorRow(text.metrics[key], `${before} → ${after}`, true));
    });
    originalMetrics.visibleElements.forEach((element) => {
      if (!isVisible(element)) {
        const detail = `${element.tagName.toLowerCase()}${element.id ? `#${element.id}` : ""}${element.className && typeof element.className === "string" ? `.${element.className.trim().replace(/\s+/g, ".")}` : ""}`;
        const row = document.createElement("div");
        const locator = createButton(`${detail}: ${element.textContent?.trim().slice(0, 72) || text.noText}`, "wm-inspector-warning wm-inspector-locator");
        locator.addEventListener("click", () => {
          let target: Element | null = element;
          while (target && !isVisible(target)) target = target.parentElement;
          const highlighted = target || article;
          highlighted.scrollIntoView({ behavior: "smooth", block: "center" });
          highlighted.classList.add("wm-inspector-highlight");
          window.setTimeout(() => highlighted.classList.remove("wm-inspector-highlight"), 1800);
        });
        row.append(locator);
        warnings.push(row);
      }
    });
    [...article.querySelectorAll<HTMLImageElement>("img")]
      .filter((image) => image.complete && image.naturalWidth === 0)
      .forEach((image) => warnings.push(createInspectorRow(text.image, image.alt || image.currentSrc || text.imageFailed, true)));
    if (current.documentWidth > current.viewportWidth && originalMetrics.documentWidth <= originalMetrics.viewportWidth) {
      warnings.push(createInspectorRow(text.pageWidth, `${current.documentWidth}px > ${current.viewportWidth}px`, true));
    }
    hiddenUi.forEach(([label, selector]) => {
      const count = [...document.querySelectorAll(selector)].filter((element) => originalMetrics.visibleUiElements.includes(element) && !isVisible(element)).length;
      if (count) expected.push(createInspectorRow(text.hiddenUi[label], `${count}`));
    });

    const summary = document.createElement("p");
    summary.className = warnings.length ? "wm-inspector-summary is-warning" : "wm-inspector-summary";
    summary.textContent = warnings.length
      ? text.reviewCount(warnings.length)
      : text.intact;
    const metrics = metricKeys.map((key) =>
      createInspectorRow(text.metrics[key], `${originalMetrics.counts[key]} / ${current.counts[key]}`));
    const warningSection = createInspectorSection(text.review, warnings);
    const hiddenSection = createInspectorSection(text.hiddenControls, expected);
    const metricsSection = createInspectorSection(text.comparison, metrics);
    panel.replaceChildren(panelHeader, summary, ...[warningSection, hiddenSection, metricsSection].filter((node): node is HTMLElement => node !== null));
  };

  button.addEventListener("click", () => {
    panel.hidden = !panel.hidden;
    button.setAttribute("aria-expanded", String(!panel.hidden));
    if (!panel.hidden) renderReport();
  });
  panel.append(panelHeader);
  const updateLanguage = (messages: Messages): void => {
    text = messages.inspector;
    button.textContent = text.button;
    panel.setAttribute("aria-label", text.panel);
    panelTitle.textContent = text.title;
    close.textContent = text.close;
    if (!panel.hidden) renderReport();
  };
  return { button, panel, updateLanguage };
};
