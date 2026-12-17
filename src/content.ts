import "../public/styles.css";
import { developmentMessagesForLanguage, languagePreferenceFrom, messagesForLanguage, type LanguagePreference } from "./i18n";
import { createInspector } from "./inspector";
import { connectThemeControls } from "./theme";
import { createDevelopmentControls, createLoadingScreen, mountReadingView, type PageKind } from "./ui";

declare const __WIKIPEDIA_MODERN_DEV__: boolean;

const root = document.documentElement;
const supportsMainPage = /^(en|zh)\.wikipedia\.org$/.test(location.hostname);
if (supportsMainPage) root.dataset.wmHomeSupported = "true";

const pageKind = (): PageKind | null => {
  const { body } = document;
  if (!body?.matches(".action-view.skin-vector")) return null;
  if (body.matches(".mw-mainpage, .page-Main_Page")) return supportsMainPage ? "mainpage" : null;
  return body.classList.contains("ns-0") ? "article" : null;
};

const isReadingPath = (path: string): boolean => /^\/(wiki|zh-[^/]+)\/[^/]+/.test(path);

const showLoading = (): HTMLElement | null => {
  const kind = pageKind();
  if (!kind || root.querySelector(".wm-loading-screen:not(.is-ready)")) return null;
  const screen = createLoadingScreen(kind, __WIKIPEDIA_MODERN_DEV__);
  root.append(screen);
  return screen;
};

const previewNavigation = (event: MouseEvent): void => {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  if (!(event.target instanceof Element)) return;
  const link = event.target.closest<HTMLAnchorElement>("a[href]");
  if (!link || link.download || (link.target && link.target !== "_self")) return;

  const destination = new URL(link.href, location.href);
  if (destination.origin !== location.origin || destination.pathname === location.pathname) return;
  if (!isReadingPath(destination.pathname)) return;

  const screen = showLoading();
  if (screen) window.setTimeout(() => {
    if (event.defaultPrevented) screen.remove();
  }, 0);
};

const beginFirstPaint = (): (() => void) => {
  let screen: HTMLElement | null = null;
  const observer = new MutationObserver(() => {
    if (!document.body) return;
    observer.disconnect();
    screen = showLoading();
  });

  if (isReadingPath(location.pathname)) {
    root.classList.add("wm-pending");
    // Fragment jumps and history restoration need the original document height.
    const [navigation] = performance.getEntriesByType("navigation");
    if (!location.hash && navigation instanceof PerformanceNavigationTiming && navigation.type === "navigate") {
      root.dataset.wmDeferLayout = "true";
    }
    if (document.body) screen = showLoading();
    else observer.observe(root, { childList: true });

    document.addEventListener("click", previewNavigation, true);
    window.addEventListener("beforeunload", showLoading);
    window.addEventListener("pageshow", (event) => {
      if (event.persisted) root.querySelectorAll(".wm-loading-screen").forEach((node) => node.remove());
    });
  }

  return () => {
    observer.disconnect();
    root.dataset.wmReady = "true";
    delete root.dataset.wmDeferLayout;
    root.classList.remove("wm-pending");
    screen?.classList.add("is-ready");
    if (screen) window.setTimeout(() => screen?.remove(), 600);
  };
};

const initialize = async (): Promise<void> => {
  // Streamed responses can deliver the article container before the last headings.
  if (document.readyState === "loading") {
    await new Promise<Event>((resolve) => document.addEventListener("DOMContentLoaded", resolve, { once: true }));
  }
  const kind = pageKind();
  const title = document.getElementById("firstHeading");
  const article = document.getElementById("mw-content-text");
  if (!kind || !title || !article) return;

  const inspector = __WIKIPEDIA_MODERN_DEV__ && kind === "article" ? createInspector(article) : null;
  const saved = await chrome.storage.local.get(__WIKIPEDIA_MODERN_DEV__ ? ["theme", "developmentLocale"] : "theme");
  const preference = __WIKIPEDIA_MODERN_DEV__ ? languagePreferenceFrom(saved.developmentLocale) : "auto";
  const development = __WIKIPEDIA_MODERN_DEV__ ? createDevelopmentControls(preference, inspector?.button) : null;
  const view = mountReadingView(kind === "article" ? title : null, article, development);
  connectThemeControls(view, saved.theme);

  const updateLanguage = (locale: LanguagePreference): void => {
    view.updateLanguage(messagesForLanguage(root.lang, locale));
    if (!development) return;
    const labels = developmentMessagesForLanguage(root.lang, locale);
    development.updateLanguage(labels);
    inspector?.updateLanguage(labels.inspector);
  };
  updateLanguage(preference);

  if (inspector) {
    document.body.append(inspector.panel);
    view.originalButton.addEventListener("click", inspector.hide);
  }
  if (development) {
    const { languageSelect } = development;
    languageSelect.addEventListener("change", () => {
      const developmentLocale = languagePreferenceFrom(languageSelect.value);
      updateLanguage(developmentLocale);
      void chrome.storage.local.set({ developmentLocale });
    });
  }

  document.body.classList.add("wm-active", "wm-entering");
  window.setTimeout(() => document.body.classList.remove("wm-entering"), 900);
};

const releaseFirstPaint = beginFirstPaint();
void initialize().then(releaseFirstPaint, releaseFirstPaint);
