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

const releaseFirstPaint = (): void => {
  const root = document.documentElement;
  root.dataset.wmReady = "true";
  root.classList.remove("wm-pending");
};

const shouldClaimFirstPaint = (): boolean => {
  const path = window.location.pathname;
  return /^\/wiki\/[^/]+/.test(path) || /^\/zh-[^/]+\/[^/]+/.test(path);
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

if (shouldClaimFirstPaint()) document.documentElement.classList.add("wm-pending");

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
  releaseFirstPaint();
};

void initialize().catch(releaseFirstPaint);
