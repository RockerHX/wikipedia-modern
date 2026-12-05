import { languagePreferenceFrom, messagesForLanguage } from "./i18n";
import { collectContentMetrics, createInspector } from "./inspector";
import { connectThemeControls } from "./theme";
import {
  createButton,
  createContents,
  createDevelopmentControls,
  createHeader,
  trackCurrentSection,
  updateReadingLanguage,
} from "./ui";

declare const __WIKIPEDIA_MODERN_DEV__: boolean;

type PageElements = {
  body: HTMLElement;
  title: HTMLElement;
  article: HTMLElement;
};

const shouldClaimFirstPaintPath = (path: string): boolean =>
  /^\/wiki\/[^/]+/.test(path) || /^\/zh-[^/]+\/[^/]+/.test(path);

const shouldClaimFirstPaint = (): boolean => shouldClaimFirstPaintPath(window.location.pathname);

const createLoadingScreen = (): HTMLElement => {
  const screen = document.createElement("div");
  screen.className = "wm-loading-screen";
  screen.setAttribute("aria-hidden", "true");

  const progress = document.createElement("div");
  progress.className = "wm-loading-progress";
  const header = document.createElement("div");
  header.className = "wm-loading-header";
  const brand = document.createElement("div");
  brand.className = "wm-loading-brand";
  const mark = document.createElement("span");
  mark.textContent = "W";
  const name = document.createElement("strong");
  name.textContent = "Wikipedia";
  brand.append(mark, name);
  const search = document.createElement("div");
  search.className = "wm-loading-search";
  search.textContent = messagesForLanguage(document.documentElement.lang, "auto").search;
  const theme = document.createElement("span");
  theme.className = "wm-loading-theme";
  theme.textContent = "☀";
  header.append(brand, search, theme);

  const sidebar = document.createElement("div");
  sidebar.className = "wm-loading-sidebar";
  [46, 78, 64, 84, 70, 57, 73, 52, 68].forEach((width, index) => {
    const line = document.createElement("span");
    line.className = index === 0 ? "wm-skeleton-line is-label" : "wm-skeleton-line";
    line.style.width = `${width}%`;
    sidebar.append(line);
  });

  const content = document.createElement("div");
  content.className = "wm-loading-content";
  const title = document.createElement("span");
  title.className = "wm-skeleton-line wm-skeleton-title";
  const infobox = document.createElement("div");
  infobox.className = "wm-skeleton-infobox";
  const infoboxImage = document.createElement("span");
  infoboxImage.className = "wm-skeleton-infobox-image";
  infobox.append(infoboxImage);
  const introduction = document.createElement("div");
  introduction.className = "wm-skeleton-introduction";
  [88, 98, 82, 95, 68].forEach((width) => {
    const line = document.createElement("span");
    line.className = "wm-skeleton-line";
    line.style.width = `${width}%`;
    introduction.append(line);
  });

  const sections = [
    [97, 93, 86, 66],
    [92, 98, 82],
  ].map((widths) => {
    const section = document.createElement("div");
    section.className = "wm-skeleton-section";
    const heading = document.createElement("span");
    heading.className = "wm-skeleton-line is-heading";
    section.append(heading);
    widths.forEach((width) => {
      const line = document.createElement("span");
      line.className = "wm-skeleton-line";
      line.style.width = `${width}%`;
      section.append(line);
    });
    return section;
  });
  content.append(title, infobox, introduction, ...sections);
  screen.append(progress, header, sidebar, content);
  return screen;
};

const loadingScreen = shouldClaimFirstPaint() ? createLoadingScreen() : null;
const showNavigationLoading = (): void => {
  if (document.querySelector(".wm-loading-screen:not(.is-ready)")) return;
  document.documentElement.append(createLoadingScreen());
};

const releaseRestoredPage = (event: PageTransitionEvent): void => {
  if (!event.persisted) return;
  document.querySelectorAll(".wm-loading-screen").forEach((screen) => screen.remove());
};

const releaseFirstPaint = (): void => {
  const root = document.documentElement;
  root.dataset.wmReady = "true";
  root.classList.remove("wm-pending");
  loadingScreen?.classList.add("is-ready");
  if (loadingScreen) window.setTimeout(() => loadingScreen.remove(), 600);
};

const findPageElements = (): PageElements | null => {
  const body = document.body;
  const title = document.getElementById("firstHeading");
  const article = document.getElementById("mw-content-text");
  if (!body || !title || !article) return null;
  return { body, title, article };
};

const waitForPageElements = (): Promise<PageElements | null> => {
  const immediate = findPageElements();
  if (immediate) return Promise.resolve(immediate);
  if (document.readyState !== "loading") return Promise.resolve(null);

  return new Promise((resolve) => {
    let settled = false;
    const observer = new MutationObserver(() => {
      const elements = findPageElements();
      if (!elements) return;
      settled = true;
      observer.disconnect();
      resolve(elements);
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });
    document.addEventListener("DOMContentLoaded", () => {
      if (settled) return;
      settled = true;
      observer.disconnect();
      resolve(findPageElements());
    }, { once: true });
  });
};

if (shouldClaimFirstPaint()) {
  document.documentElement.classList.add("wm-pending");
  if (loadingScreen) document.documentElement.append(loadingScreen);

  document.addEventListener("click", (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (!(event.target instanceof Element)) return;
    const link = event.target.closest<HTMLAnchorElement>("a[href]");
    if (!link || link.download || (link.target && link.target !== "_self")) return;

    const destination = new URL(link.href, window.location.href);
    if (destination.origin !== window.location.origin || destination.pathname === window.location.pathname) return;
    if (!shouldClaimFirstPaintPath(destination.pathname)) return;

    showNavigationLoading();
    window.setTimeout(() => {
      if (event.defaultPrevented) {
        document.querySelectorAll(".wm-loading-screen:not(.is-ready)").forEach((screen) => screen.remove());
      }
    }, 0);
  }, true);
  window.addEventListener("beforeunload", showNavigationLoading);
  window.addEventListener("pageshow", releaseRestoredPage);
}

const initialize = async (): Promise<void> => {
  const elements = await waitForPageElements();
  if (!elements) {
    releaseFirstPaint();
    return;
  }
  const { body, title, article } = elements;
  // shortcut: only desktop Vector article views; add other skins after the reading layout is validated.
  if (!body.matches(".ns-0.action-view.skin-vector:not(.mw-mainpage)")) {
    releaseFirstPaint();
    return;
  }

  const root = document.documentElement;
  const originalMetrics = __WIKIPEDIA_MODERN_DEV__
    ? (() => {
      const pending = root.classList.contains("wm-pending");
      const ready = root.dataset.wmReady;
      root.dataset.wmReady = "true";
      root.classList.remove("wm-pending");
      const metrics = collectContentMetrics(article);
      if (ready === undefined) delete root.dataset.wmReady;
      else root.dataset.wmReady = ready;
      if (pending) root.classList.add("wm-pending");
      return metrics;
    })()
    : null;
  const saved = await chrome.storage.local.get(__WIKIPEDIA_MODERN_DEV__ ? ["theme", "developmentLocale"] : "theme");
  const preference = __WIKIPEDIA_MODERN_DEV__ ? languagePreferenceFrom(saved.developmentLocale) : "auto";
  const labels = messagesForLanguage(document.documentElement.lang, preference);
  const originalTheme = [...root.classList].filter((name) => name.startsWith("skin-theme-clientpref-"));
  const titleText = title.querySelector(".mw-page-title-main")?.textContent?.trim() || title.textContent?.trim() || "Wikipedia";
  const themeButton = createButton("", "wm-theme-button");
  themeButton.setAttribute("aria-label", labels.theme);
  themeButton.title = labels.theme;
  const originalButton = createButton(labels.original, "wm-original-button");
  const restoreButton = createButton(labels.restore, "wm-restore-button");
  restoreButton.hidden = true;
  const header = createHeader(titleText, labels, themeButton, originalButton);
  const headings = [...article.querySelectorAll<HTMLHeadingElement>("h2, h3")];
  const sidebar = createContents(headings, labels);
  const inspector = originalMetrics ? createInspector(article, originalMetrics, labels) : null;
  const development = __WIKIPEDIA_MODERN_DEV__
    ? createDevelopmentControls(labels, inspector?.button || null, preference)
    : null;

  if (development) body.classList.add("wm-development");
  connectThemeControls({
    body,
    root,
    themeButton,
    originalButton,
    restoreButton,
    originalTheme,
    development,
    inspector,
    savedTheme: saved.theme,
  });

  if (development) {
    development.languageSelect.addEventListener("change", () => {
      const preference = languagePreferenceFrom(development.languageSelect.value);
      const messages = messagesForLanguage(document.documentElement.lang, preference);
      updateReadingLanguage({ title: titleText, header, sidebar, themeButton, originalButton, restoreButton, development }, messages);
      inspector?.updateLanguage(messages);
      void chrome.storage.local.set({ developmentLocale: preference });
    });
  }

  trackCurrentSection(sidebar, title, headings);
  body.prepend(header, sidebar, restoreButton);
  if (development) body.prepend(development.toolbar);
  if (inspector) body.append(inspector.panel);
  body.classList.add("wm-active");
  body.classList.add("wm-entering");
  releaseFirstPaint();
  window.setTimeout(() => body.classList.remove("wm-entering"), 900);
};

void initialize().catch(releaseFirstPaint);
