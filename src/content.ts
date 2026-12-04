type Theme = "dark" | "light";
type ContentMetrics = {
  text: string;
  counts: Record<string, number>;
  visibleElements: Element[];
  visibleUiElements: Element[];
  documentWidth: number;
  viewportWidth: number;
};

declare const __WIKIPEDIA_MODERN_DEV__: boolean;

const chinese = document.documentElement.lang.startsWith("zh");
const labels = chinese
  ? { contents: "本页目录", search: "搜索维基百科", theme: "切换明暗主题", original: "查看原版", restore: "现代阅读", article: "百科条目", top: "概览" }
  : { contents: "On this page", search: "Search Wikipedia", theme: "Toggle color theme", original: "Original view", restore: "Modern view", article: "Encyclopedia", top: "Overview" };
const metricLabels: Record<string, string> = chinese
  ? { headings: "章节标题", paragraphs: "段落", images: "图片", tables: "表格", citations: "引用", links: "链接" }
  : { headings: "Headings", paragraphs: "Paragraphs", images: "Images", tables: "Tables", citations: "Citations", links: "Links" };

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

const isVisible = (element: Element): boolean => element.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });

const collectContentMetrics = (article: HTMLElement): ContentMetrics => {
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

const createButton = (label: string, className: string): HTMLButtonElement => {
  const button = document.createElement("button");
  button.type = "button";
  button.className = className;
  button.textContent = label;
  return button;
};

const createHeader = (title: string): HTMLElement => {
  const header = document.createElement("header");
  header.className = "wm-header";
  const brand = document.createElement("a");
  brand.className = "wm-brand";
  brand.href = "/";
  brand.textContent = "Wikipedia";
  const breadcrumb = document.createElement("span");
  breadcrumb.className = "wm-breadcrumb";
  breadcrumb.textContent = `${labels.article} / ${title}`;
  const search = document.createElement("form");
  search.className = "wm-search";
  search.action = "/w/index.php";
  search.role = "search";
  const input = document.createElement("input");
  input.type = "search";
  input.name = "search";
  input.placeholder = labels.search;
  input.setAttribute("aria-label", labels.search);
  search.append(input);
  header.append(brand, breadcrumb, search);
  return header;
};

const createContents = (headings: readonly HTMLHeadingElement[]): HTMLElement => {
  const nav = document.createElement("nav");
  nav.className = "wm-sidebar";
  nav.setAttribute("aria-label", labels.contents);
  const label = document.createElement("h2");
  label.textContent = labels.contents;
  const list = document.createElement("ul");
  const overview = document.createElement("a");
  overview.href = "#firstHeading";
  overview.textContent = labels.top;
  overview.className = "wm-toc-link";
  const first = document.createElement("li");
  first.append(overview);
  list.append(first);
  headings.forEach((heading) => {
    const id = heading.id || heading.querySelector("[id]")?.id;
    if (!id) return;
    const copy = heading.cloneNode(true);
    if (!(copy instanceof HTMLElement)) return;
    copy.querySelectorAll(".mw-editsection").forEach((node) => node.remove());
    const item = document.createElement("li");
    const link = document.createElement("a");
    link.className = "wm-toc-link";
    link.href = `#${encodeURIComponent(id)}`;
    link.textContent = copy.textContent?.trim() || id;
    link.dataset.level = heading.tagName.toLowerCase();
    item.append(link);
    list.append(item);
  });
  nav.append(label, list);
  return nav;
};

const initialize = async (): Promise<void> => {
  const body = document.body;
  const title = document.getElementById("firstHeading");
  const article = document.getElementById("mw-content-text");
  // shortcut: only desktop Vector article views; add other skins after the reading layout is validated.
  if (!body.matches(".ns-0.action-view.skin-vector:not(.mw-mainpage)") || !title || !article) return;
  const saved = await chrome.storage.local.get("theme");
  const originalMetrics = __WIKIPEDIA_MODERN_DEV__ ? collectContentMetrics(article) : null;
  const root = document.documentElement;
  const originalTheme = [...root.classList].filter((name) => name.startsWith("skin-theme-clientpref-"));
  const header = createHeader(title.querySelector(".mw-page-title-main")?.textContent?.trim() || title.textContent?.trim() || "Wikipedia");
  const headings = [...article.querySelectorAll<HTMLHeadingElement>("h2, h3")];
  const sidebar = createContents(headings);
  const themeButton = createButton("", "wm-theme-button");
  themeButton.setAttribute("aria-label", labels.theme);
  themeButton.title = labels.theme;
  const originalButton = createButton(labels.original, "wm-original-button");
  const restoreButton = createButton(labels.restore, "wm-restore-button");
  restoreButton.hidden = true;
  header.append(themeButton, originalButton);
  const developmentToolbar = __WIKIPEDIA_MODERN_DEV__ ? document.createElement("div") : null;
  const developmentOriginalButton = developmentToolbar ? createButton(labels.original, "wm-dev-original") : null;
  const developmentModernButton = developmentToolbar ? createButton(labels.restore, "wm-dev-modern") : null;
  const inspectorButton = developmentToolbar ? createButton(chinese ? "检查页面" : "Inspect page", "wm-inspector-toggle") : null;
  const inspectorPanel = developmentToolbar ? document.createElement("aside") : null;
  if (developmentToolbar && developmentOriginalButton && developmentModernButton) {
    body.classList.add("wm-development");
    developmentToolbar.className = "wm-dev-toolbar";
    developmentToolbar.setAttribute("aria-label", chinese ? "开发视觉切换" : "Development view switcher");
    const label = document.createElement("span");
    label.className = "wm-dev-label";
    label.textContent = chinese ? "开发模式" : "Development";
    if (inspectorPanel && inspectorButton) {
      inspectorPanel.className = "wm-inspector";
      inspectorPanel.hidden = true;
      inspectorPanel.setAttribute("aria-label", chinese ? "页面内容检查" : "Page content inspection");
      inspectorButton.setAttribute("aria-expanded", "false");
      inspectorButton.setAttribute("aria-controls", "wm-inspector");
      inspectorPanel.id = "wm-inspector";
      developmentToolbar.append(label, developmentOriginalButton, developmentModernButton, inspectorButton);
    } else {
      developmentToolbar.append(label, developmentOriginalButton, developmentModernButton);
    }
    developmentModernButton.disabled = true;
  }
  const applyTheme = (theme: Theme): void => {
    root.classList.remove("skin-theme-clientpref-day", "skin-theme-clientpref-night", "skin-theme-clientpref-os");
    root.classList.add(`skin-theme-clientpref-${theme === "dark" ? "night" : "day"}`);
    body.dataset.wmTheme = theme;
    themeButton.textContent = theme === "dark" ? "☀" : "☾";
  };
  applyTheme(saved.theme === "light" ? "light" : "dark");
  themeButton.addEventListener("click", () => {
    const theme = body.dataset.wmTheme === "dark" ? "light" : "dark";
    applyTheme(theme);
    void chrome.storage.local.set({ theme });
  });
  const showOriginal = (keepSwitcher: boolean): void => {
    const scroll = { x: window.scrollX, y: window.scrollY };
    if (inspectorPanel) inspectorPanel.hidden = true;
    inspectorButton?.setAttribute("aria-expanded", "false");
    body.classList.remove("wm-active");
    root.classList.remove("skin-theme-clientpref-day", "skin-theme-clientpref-night", "skin-theme-clientpref-os");
    root.classList.add(...originalTheme);
    restoreButton.hidden = keepSwitcher;
    if (!keepSwitcher) restoreButton.focus();
    if (developmentOriginalButton && developmentModernButton) {
      developmentOriginalButton.disabled = true;
      developmentModernButton.disabled = false;
    }
    requestAnimationFrame(() => window.scrollTo(scroll.x, scroll.y));
  };
  const showModern = (): void => {
    const scroll = { x: window.scrollX, y: window.scrollY };
    applyTheme(body.dataset.wmTheme === "light" ? "light" : "dark");
    body.classList.add("wm-active");
    restoreButton.hidden = true;
    if (developmentOriginalButton && developmentModernButton) {
      developmentOriginalButton.disabled = false;
      developmentModernButton.disabled = true;
    }
    requestAnimationFrame(() => window.scrollTo(scroll.x, scroll.y));
  };
  originalButton.addEventListener("click", () => showOriginal(false));
  restoreButton.addEventListener("click", showModern);
  developmentOriginalButton?.addEventListener("click", () => showOriginal(true));
  developmentModernButton?.addEventListener("click", showModern);
  if (inspectorButton && inspectorPanel && originalMetrics) {
    const panelHeader = document.createElement("header");
    const panelTitle = document.createElement("h2");
    panelTitle.textContent = chinese ? "视觉检查" : "Visual inspection";
    const close = createButton(chinese ? "关闭检查面板" : "Close inspection panel", "wm-inspector-close");
    close.addEventListener("click", () => {
      inspectorPanel.hidden = true;
      inspectorButton.setAttribute("aria-expanded", "false");
      inspectorButton.focus();
    });
    panelHeader.append(panelTitle, close);
    const renderReport = (): void => {
      const current = collectContentMetrics(article);
      const warnings: HTMLElement[] = [];
      const expected: HTMLElement[] = [];
      if (originalMetrics.text !== current.text) {
        warnings.push(createInspectorRow("正文文本", "与原版不同", true));
      }
      Object.entries(originalMetrics.counts).forEach(([key, count]) => {
        const now = current.counts[key];
        if (count !== now) warnings.push(createInspectorRow(metricLabels[key] || key, `${count} → ${now}`, true));
      });
      originalMetrics.visibleElements.forEach((element) => {
        if (!isVisible(element)) {
          const detail = `${element.tagName.toLowerCase()}${element.id ? `#${element.id}` : ""}${element.className && typeof element.className === "string" ? `.${element.className.trim().replace(/\s+/g, ".")}` : ""}`;
          const row = document.createElement("div");
          const button = createButton(`${detail}: ${element.textContent?.trim().slice(0, 72) || "无文本"}`, "wm-inspector-warning wm-inspector-locator");
          button.addEventListener("click", () => {
            let target: Element | null = element;
            while (target && !isVisible(target)) target = target.parentElement;
            const highlighted = target || article;
            highlighted.scrollIntoView({ behavior: "smooth", block: "center" });
            highlighted.classList.add("wm-inspector-highlight");
            window.setTimeout(() => highlighted.classList.remove("wm-inspector-highlight"), 1800);
          });
          row.append(button);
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
        if (count) expected.push(createInspectorRow(chinese ? label : hiddenUiTranslations[label], `${count}`));
      });
      const summary = document.createElement("p");
      summary.className = warnings.length ? "wm-inspector-summary is-warning" : "wm-inspector-summary";
      summary.textContent = warnings.length
        ? `${warnings.length} 项需要复核`
        : (chinese ? "正文结构检查通过" : "Article structure looks intact");
      const metrics = Object.entries(originalMetrics.counts).map(([key, count]) =>
        createInspectorRow(metricLabels[key] || key, `${count} / ${current.counts[key]}`));
      const warningSection = createInspectorSection(chinese ? "需要复核" : "Review", warnings);
      const hiddenSection = createInspectorSection(chinese ? "为新版布局隐藏的原站控件" : "Original controls hidden by this layout", expected);
      const metricsSection = createInspectorSection(chinese ? "原版 / 当前" : "Original / current", metrics);
      inspectorPanel.replaceChildren(panelHeader, summary, ...[warningSection, hiddenSection, metricsSection].filter((node): node is HTMLElement => node !== null));
    };
    inspectorButton.addEventListener("click", () => {
      inspectorPanel.hidden = !inspectorPanel.hidden;
      inspectorButton.setAttribute("aria-expanded", String(!inspectorPanel.hidden));
      if (!inspectorPanel.hidden) renderReport();
    });
    inspectorPanel.append(panelHeader);
  }
  const links = [...sidebar.querySelectorAll<HTMLAnchorElement>(".wm-toc-link")];
  const sections = [title, ...headings];
  const observer = new IntersectionObserver(() => {
    const current = sections.filter((heading) => heading.getBoundingClientRect().top <= 150).at(-1) || title;
    const id = current.id || current.querySelector("[id]")?.id;
    links.forEach((link) => {
      if (decodeURIComponent(link.hash.slice(1)) === id) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  }, { rootMargin: "-64px 0px -70% 0px" });
  sections.forEach((heading) => observer.observe(heading));
  body.prepend(header, sidebar, restoreButton);
  if (developmentToolbar) body.prepend(developmentToolbar);
  if (inspectorPanel) body.append(inspectorPanel);
  body.classList.add("wm-active");
};

void initialize();
