type Theme = "dark" | "light";

declare const __WIKIPEDIA_MODERN_DEV__: boolean;

const chinese = document.documentElement.lang.startsWith("zh");
const labels = chinese
  ? { contents: "本页目录", search: "搜索维基百科", theme: "切换明暗主题", original: "查看原版", restore: "现代阅读", article: "百科条目", top: "概览" }
  : { contents: "On this page", search: "Search Wikipedia", theme: "Toggle color theme", original: "Original view", restore: "Modern view", article: "Encyclopedia", top: "Overview" };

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
  if (developmentToolbar && developmentOriginalButton && developmentModernButton) {
    body.classList.add("wm-development");
    developmentToolbar.className = "wm-dev-toolbar";
    developmentToolbar.setAttribute("aria-label", chinese ? "开发视觉切换" : "Development view switcher");
    const label = document.createElement("span");
    label.className = "wm-dev-label";
    label.textContent = chinese ? "开发模式" : "Development";
    developmentToolbar.append(label, developmentOriginalButton, developmentModernButton);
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
  body.classList.add("wm-active");
};

void initialize();
