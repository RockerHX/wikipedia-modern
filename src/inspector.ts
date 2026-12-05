import { createButton, type Labels } from "./ui";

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
};

const hiddenUi = [
  ["原站顶部栏", ".vector-header-container"],
  ["原站左侧菜单", ".vector-column-start"],
  ["原站右侧栏", ".vector-column-end"],
  ["原站页面工具", ".vector-page-toolbar"],
  ["原站通知", ".vector-sitenotice-container, #siteNotice"],
  ["语言选择", "#p-lang-btn"],
  ["原站目录", "#toc"],
  ["页面副标题", "#siteSub, #contentSub, #contentSub2"],
  ["页面徽标", ".mw-indicators"],
  ["标题栏工具", ".vector-page-titlebar > :not(#firstHeading)"],
] as const;

const hiddenUiTranslations: Record<string, string> = {
  "原站顶部栏": "Original header",
  "原站左侧菜单": "Original menu",
  "原站右侧栏": "Original side panel",
  "原站页面工具": "Page tools",
  "原站通知": "Site notices",
  "语言选择": "Language selector",
  "原站目录": "Original contents",
  "页面副标题": "Page subtitle",
  "页面徽标": "Page badges",
  "标题栏工具": "Title bar tools",
};

const metricKeys = ["headings", "paragraphs", "images", "tables", "citations", "links"] as const;

const isVisible = (element: Element): boolean => element.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });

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
  labels: Labels,
): InspectorControls => {
  const metricLabels: Record<keyof MetricCounts, string> = labels.chinese
    ? { headings: "章节标题", paragraphs: "段落", images: "图片", tables: "表格", citations: "引用", links: "链接" }
    : { headings: "Headings", paragraphs: "Paragraphs", images: "Images", tables: "Tables", citations: "Citations", links: "Links" };
  const button = createButton(labels.inspect, "wm-inspector-toggle");
  const panel = document.createElement("aside");
  panel.className = "wm-inspector";
  panel.hidden = true;
  panel.setAttribute("aria-label", labels.inspectorPanel);
  button.setAttribute("aria-expanded", "false");
  button.setAttribute("aria-controls", "wm-inspector");
  panel.id = "wm-inspector";

  const panelHeader = document.createElement("header");
  const panelTitle = document.createElement("h2");
  panelTitle.textContent = labels.visualInspection;
  const close = createButton(labels.closeInspection, "wm-inspector-close");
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
      warnings.push(createInspectorRow("正文文本", "与原版不同", true));
    }
    metricKeys.forEach((key) => {
      const before = originalMetrics.counts[key];
      const after = current.counts[key];
      if (before !== after) warnings.push(createInspectorRow(metricLabels[key], `${before} → ${after}`, true));
    });
    originalMetrics.visibleElements.forEach((element) => {
      if (!isVisible(element)) {
        const detail = `${element.tagName.toLowerCase()}${element.id ? `#${element.id}` : ""}${element.className && typeof element.className === "string" ? `.${element.className.trim().replace(/\s+/g, ".")}` : ""}`;
        const row = document.createElement("div");
        const locator = createButton(`${detail}: ${element.textContent?.trim().slice(0, 72) || "无文本"}`, "wm-inspector-warning wm-inspector-locator");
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
      .forEach((image) => warnings.push(createInspectorRow("图片", image.alt || image.currentSrc || "加载失败", true)));
    if (current.documentWidth > current.viewportWidth && originalMetrics.documentWidth <= originalMetrics.viewportWidth) {
      warnings.push(createInspectorRow("页面宽度", `${current.documentWidth}px > ${current.viewportWidth}px`, true));
    }
    hiddenUi.forEach(([label, selector]) => {
      const count = [...document.querySelectorAll(selector)].filter((element) => originalMetrics.visibleUiElements.includes(element) && !isVisible(element)).length;
      if (count) expected.push(createInspectorRow(labels.chinese ? label : hiddenUiTranslations[label], `${count}`));
    });

    const summary = document.createElement("p");
    summary.className = warnings.length ? "wm-inspector-summary is-warning" : "wm-inspector-summary";
    summary.textContent = warnings.length
      ? `${warnings.length} 项需要复核`
      : (labels.chinese ? "正文结构检查通过" : "Article structure looks intact");
    const metrics = metricKeys.map((key) =>
      createInspectorRow(metricLabels[key], `${originalMetrics.counts[key]} / ${current.counts[key]}`));
    const warningSection = createInspectorSection(labels.chinese ? "需要复核" : "Review", warnings);
    const hiddenSection = createInspectorSection(labels.chinese ? "为新版布局隐藏的原站控件" : "Original controls hidden by this layout", expected);
    const metricsSection = createInspectorSection(labels.chinese ? "原版 / 当前" : "Original / current", metrics);
    panel.replaceChildren(panelHeader, summary, ...[warningSection, hiddenSection, metricsSection].filter((node): node is HTMLElement => node !== null));
  };

  button.addEventListener("click", () => {
    panel.hidden = !panel.hidden;
    button.setAttribute("aria-expanded", String(!panel.hidden));
    if (!panel.hidden) renderReport();
  });
  panel.append(panelHeader);
  return { button, panel };
};
