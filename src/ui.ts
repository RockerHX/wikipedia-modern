export type Labels = {
  chinese: boolean;
  contents: string;
  search: string;
  theme: string;
  original: string;
  restore: string;
  article: string;
  top: string;
  development: string;
  developmentSwitcher: string;
  inspect: string;
  inspectorPanel: string;
  visualInspection: string;
  closeInspection: string;
};

export type DevelopmentControls = {
  toolbar: HTMLElement;
  originalButton: HTMLButtonElement;
  modernButton: HTMLButtonElement;
};

export const labelsForLanguage = (language: string): Labels => {
  const chinese = language.startsWith("zh");
  return chinese
    ? {
      chinese: true,
      contents: "本页目录",
      search: "搜索维基百科",
      theme: "切换明暗主题",
      original: "查看原版",
      restore: "现代阅读",
      article: "百科条目",
      top: "概览",
      development: "开发模式",
      developmentSwitcher: "开发视觉切换",
      inspect: "检查页面",
      inspectorPanel: "页面内容检查",
      visualInspection: "视觉检查",
      closeInspection: "关闭检查面板",
    }
    : {
      chinese: false,
      contents: "On this page",
      search: "Search Wikipedia",
      theme: "Toggle color theme",
      original: "Original view",
      restore: "Modern view",
      article: "Encyclopedia",
      top: "Overview",
      development: "Development",
      developmentSwitcher: "Development view switcher",
      inspect: "Inspect page",
      inspectorPanel: "Page content inspection",
      visualInspection: "Visual inspection",
      closeInspection: "Close inspection panel",
    };
};

export const createButton = (label: string, className: string): HTMLButtonElement => {
  const button = document.createElement("button");
  button.type = "button";
  button.className = className;
  button.textContent = label;
  return button;
};

export const createHeader = (
  title: string,
  labels: Labels,
  themeButton: HTMLButtonElement,
  originalButton: HTMLButtonElement,
): HTMLElement => {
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
  header.append(brand, breadcrumb, search, themeButton, originalButton);
  return header;
};

export const createContents = (headings: readonly HTMLHeadingElement[], labels: Labels): HTMLElement => {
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

export const trackCurrentSection = (
  sidebar: HTMLElement,
  title: HTMLElement,
  headings: readonly HTMLHeadingElement[],
): void => {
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
};

export const createDevelopmentControls = (labels: Labels, inspectorButton: HTMLButtonElement | null): DevelopmentControls => {
  const toolbar = document.createElement("div");
  toolbar.className = "wm-dev-toolbar";
  toolbar.setAttribute("aria-label", labels.developmentSwitcher);
  const label = document.createElement("span");
  label.className = "wm-dev-label";
  label.textContent = labels.development;
  const originalButton = createButton(labels.original, "wm-dev-original");
  const modernButton = createButton(labels.restore, "wm-dev-modern");
  modernButton.disabled = true;
  toolbar.append(label, originalButton, modernButton);
  if (inspectorButton) toolbar.append(inspectorButton);
  return { toolbar, originalButton, modernButton };
};
