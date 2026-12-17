import { messagesForLanguage, previewLanguages, type DevelopmentMessages, type LanguagePreference, type Messages } from "./i18n";

export type PageKind = "article" | "mainpage";

export const element = <Tag extends keyof HTMLElementTagNameMap>(
  tag: Tag, className = "", ...children: (Node | string)[]
): HTMLElementTagNameMap[Tag] => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.append(...children);
  return node;
};

export const createButton = (className: string, label = ""): HTMLButtonElement => {
  const button = element("button", className, label);
  button.type = "button";
  return button;
};

const skeletonLines = (widths: readonly number[], firstClass = ""): HTMLSpanElement[] =>
  widths.map((width, index) => {
    const line = element("span", "wm-skeleton-line");
    if (index === 0 && firstClass) line.classList.add(firstClass);
    line.style.width = `${width}%`;
    return line;
  });

export const createLoadingScreen = (kind: PageKind, development: boolean): HTMLElement => {
  const labels = messagesForLanguage(document.documentElement.lang);
  const header = element("div", "wm-loading-header",
    element("div", "wm-loading-brand", element("span", "", "W"), element("strong", "", "Wikipedia")),
    element("div", "wm-loading-search", labels.search),
    element("span", "wm-loading-theme", "☀"),
  );
  if (!development) header.append(element("span", "wm-loading-original", labels.original));
  const screen = element("div", "wm-loading-screen", element("div", "wm-loading-progress"), header);
  screen.ariaHidden = "true";

  if (kind === "mainpage") {
    const block = (name: string) => element("div", `wm-loading-home-${name}`, ...skeletonLines([40, 92, 85, 96, 70], "is-heading"));
    screen.classList.add("wm-loading-home");
    screen.append(element("div", "wm-loading-home-content",
      block("banner"), element("div", "wm-loading-home-columns", block("card"), block("card")),
    ));
    return screen;
  }

  const section = (widths: number[]) => element("div", "wm-skeleton-section",
    element("span", "wm-skeleton-line is-heading"), ...skeletonLines(widths),
  );
  screen.append(
    element("div", "wm-loading-sidebar", ...skeletonLines([46, 78, 64, 84, 70, 57, 73, 52, 68], "is-label")),
    element("div", "wm-loading-content",
      element("span", "wm-skeleton-line wm-skeleton-title"),
      element("div", "wm-skeleton-infobox", element("span", "wm-skeleton-infobox-image")),
      element("div", "wm-skeleton-introduction", ...skeletonLines([88, 98, 82, 95, 68])),
      section([97, 93, 86, 66]), section([92, 98, 82]),
    ),
  );
  return screen;
};

const searchField = (type: "hidden" | "search", name: string, value = ""): HTMLInputElement => {
  const field = element("input");
  field.type = type;
  field.name = name;
  field.value = value;
  return field;
};

const headingText = (heading: HTMLElement): string => {
  if (!heading.querySelector(".mw-editsection")) return heading.textContent.trim();
  const copy = heading.cloneNode(true);
  if (!(copy instanceof HTMLElement)) return "";
  copy.querySelectorAll(".mw-editsection").forEach((node) => node.remove());
  return copy.textContent.trim();
};

const createContents = (title: HTMLElement, article: HTMLElement) => {
  const label = element("h2");
  const list = element("ul");
  const nav = element("nav", "wm-sidebar", label, list);
  const addLink = (id: string, text: string): HTMLAnchorElement => {
    const link = element("a", "wm-toc-link", text);
    link.href = `#${encodeURIComponent(id)}`;
    list.append(element("li", "", link));
    return link;
  };
  const overview = addLink(title.id, "");
  const sections = [{ heading: title, link: overview }];
  const headings = article.querySelectorAll<HTMLHeadingElement>("h2, h3, h4, h5, h6");
  headings.forEach((heading) => {
    const id = heading.id || heading.querySelector("[id]")?.id;
    if (!id) return;
    const link = addLink(id, headingText(heading) || id);
    link.dataset.level = heading.tagName.toLowerCase();
    sections.push({ heading, link });
  });

  let current = 0;
  overview.ariaCurrent = "location";
  const observer = new IntersectionObserver(() => {
    let next = current;
    while (next > 0 && sections[next].heading.getBoundingClientRect().top > 150) next--;
    while (next + 1 < sections.length && sections[next + 1].heading.getBoundingClientRect().top <= 150) next++;
    if (next === current) return;
    sections[current].link.ariaCurrent = null;
    sections[next].link.ariaCurrent = "location";
    current = next;
  }, { rootMargin: "-64px 0px -70% 0px" });
  sections.forEach(({ heading }) => observer.observe(heading));
  return { nav, label, overview };
};

type ViewButtons = {
  originalButton: HTMLButtonElement;
  restoreButton: HTMLButtonElement;
};

type DevelopmentControls = ViewButtons & {
  toolbar: HTMLElement;
  languageSelect: HTMLSelectElement;
  updateLanguage: (labels: DevelopmentMessages) => void;
};

export const createDevelopmentControls = (
  preference: LanguagePreference, inspectorButton?: HTMLButtonElement,
): DevelopmentControls => {
  const label = element("span", "wm-dev-label");
  const originalButton = createButton("wm-dev-original");
  const restoreButton = createButton("wm-dev-modern");
  restoreButton.disabled = true;
  const toolbar = element("div", "wm-dev-toolbar", label, originalButton, restoreButton);
  if (inspectorButton) toolbar.append(inspectorButton);

  const automatic = new Option("", "auto");
  const languageSelect = element("select", "wm-language-select", automatic,
    ...previewLanguages.map(([value, text]) => new Option(text, value)),
  );
  languageSelect.value = preference;
  toolbar.append(languageSelect);
  const updateLanguage = (messages: DevelopmentMessages): void => {
    toolbar.ariaLabel = messages.developmentSwitcher;
    label.textContent = messages.development;
    languageSelect.ariaLabel = messages.language.label;
    languageSelect.title = messages.language.label;
    automatic.textContent = messages.language.automatic;
  };
  return { toolbar, originalButton, restoreButton, languageSelect, updateLanguage };
};

export type ReadingView = ViewButtons & {
  themeButton: HTMLButtonElement;
  inToolbar: boolean;
  updateLanguage: (labels: Messages) => void;
};

export const mountReadingView = (
  title: HTMLElement | null, article: HTMLElement, development: DevelopmentControls | null,
): ReadingView => {
  const brand = element("a", "wm-brand", "Wikipedia");
  brand.href = "/";
  const header = element("header", "wm-header", brand);
  const breadcrumb = title && element("span", "wm-breadcrumb");
  const titleText = title?.querySelector(".mw-page-title-main")?.textContent?.trim() || title?.textContent?.trim() || "Wikipedia";
  if (breadcrumb) header.append(breadcrumb);

  const input = searchField("search", "search");
  const search = element("form", "wm-search",
    searchField("hidden", "title", "Special:Search"), searchField("hidden", "fulltext", "1"), input,
  );
  search.action = "/w/index.php";
  search.method = "get";
  search.role = "search";
  const themeButton = createButton("wm-theme-button");
  header.append(search, themeButton);

  const contents = title && createContents(title, article);
  const originalButton = development?.originalButton ?? createButton("wm-original-button");
  const restoreButton = development?.restoreButton ?? createButton("wm-restore-button");
  const nodes = [header];
  if (contents) nodes.push(contents.nav);
  else document.body.classList.add("wm-mainpage");
  if (development) {
    nodes.unshift(development.toolbar);
  } else {
    header.append(originalButton);
    restoreButton.hidden = true;
    nodes.push(restoreButton);
  }
  document.body.prepend(...nodes);

  const updateLanguage = (labels: Messages): void => {
    if (breadcrumb) breadcrumb.textContent = `${labels.article} / ${titleText}`;
    input.placeholder = labels.search;
    input.ariaLabel = labels.search;
    themeButton.ariaLabel = labels.theme;
    themeButton.title = labels.theme;
    originalButton.textContent = labels.original;
    restoreButton.textContent = labels.restore;
    if (contents) {
      contents.nav.ariaLabel = labels.contents;
      contents.label.textContent = labels.contents;
      contents.overview.textContent = labels.top;
    }
  };
  return { themeButton, originalButton, restoreButton, inToolbar: !!development, updateLanguage };
};
