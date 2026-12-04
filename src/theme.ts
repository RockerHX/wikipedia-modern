import type { InspectorControls } from "./inspector";
import type { DevelopmentControls } from "./ui";

type Theme = "dark" | "light";

type ThemeControlOptions = {
  body: HTMLElement;
  root: HTMLElement;
  themeButton: HTMLButtonElement;
  originalButton: HTMLButtonElement;
  restoreButton: HTMLButtonElement;
  originalTheme: readonly string[];
  development: DevelopmentControls | null;
  inspector: InspectorControls | null;
  savedTheme: unknown;
};

export const connectThemeControls = ({
  body,
  root,
  themeButton,
  originalButton,
  restoreButton,
  originalTheme,
  development,
  inspector,
  savedTheme,
}: ThemeControlOptions): void => {
  const applyTheme = (theme: Theme): void => {
    root.classList.remove("skin-theme-clientpref-day", "skin-theme-clientpref-night", "skin-theme-clientpref-os");
    root.classList.add(`skin-theme-clientpref-${theme === "dark" ? "night" : "day"}`);
    body.dataset.wmTheme = theme;
    themeButton.textContent = theme === "dark" ? "☀" : "☾";
  };

  applyTheme(savedTheme === "light" ? "light" : "dark");
  themeButton.addEventListener("click", () => {
    const theme = body.dataset.wmTheme === "dark" ? "light" : "dark";
    applyTheme(theme);
    void chrome.storage.local.set({ theme });
  });

  const showOriginal = (keepSwitcher: boolean): void => {
    const scroll = { x: window.scrollX, y: window.scrollY };
    if (inspector) inspector.panel.hidden = true;
    inspector?.button.setAttribute("aria-expanded", "false");
    body.classList.remove("wm-active");
    root.classList.remove("skin-theme-clientpref-day", "skin-theme-clientpref-night", "skin-theme-clientpref-os");
    root.classList.add(...originalTheme);
    restoreButton.hidden = keepSwitcher;
    if (!keepSwitcher) restoreButton.focus();
    if (development) {
      development.originalButton.disabled = true;
      development.modernButton.disabled = false;
    }
    requestAnimationFrame(() => window.scrollTo(scroll.x, scroll.y));
  };

  const showModern = (): void => {
    const scroll = { x: window.scrollX, y: window.scrollY };
    applyTheme(body.dataset.wmTheme === "light" ? "light" : "dark");
    body.classList.add("wm-active");
    restoreButton.hidden = true;
    if (development) {
      development.originalButton.disabled = false;
      development.modernButton.disabled = true;
    }
    requestAnimationFrame(() => window.scrollTo(scroll.x, scroll.y));
  };

  originalButton.addEventListener("click", () => showOriginal(false));
  restoreButton.addEventListener("click", showModern);
  development?.originalButton.addEventListener("click", () => showOriginal(true));
  development?.modernButton.addEventListener("click", showModern);
};
