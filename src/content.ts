import { collectContentMetrics, createInspector } from "./inspector";
import { connectThemeControls } from "./theme";
import {
  createButton,
  createContents,
  createDevelopmentControls,
  createHeader,
  labelsForLanguage,
} from "./ui";

declare const __WIKIPEDIA_MODERN_DEV__: boolean;

const initialize = async (): Promise<void> => {
  const body = document.body;
  const title = document.getElementById("firstHeading");
  const article = document.getElementById("mw-content-text");
  // shortcut: only desktop Vector article views; add other skins after the reading layout is validated.
  if (!body.matches(".ns-0.action-view.skin-vector:not(.mw-mainpage)") || !title || !article) return;

  const saved = await chrome.storage.local.get("theme");
  const originalMetrics = __WIKIPEDIA_MODERN_DEV__ ? collectContentMetrics(article) : null;
  const labels = labelsForLanguage(document.documentElement.lang);
  const root = document.documentElement;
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
    ? createDevelopmentControls(labels, inspector?.button || null)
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
  if (development) body.prepend(development.toolbar);
  if (inspector) body.append(inspector.panel);
  body.classList.add("wm-active");
};

void initialize();
