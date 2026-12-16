import type { ReadingView } from "./ui";

type Theme = "dark" | "light";

export const connectThemeControls = (view: ReadingView, savedTheme: unknown): void => {
  const { body, documentElement: root } = document;
  const { themeButton, originalButton, restoreButton, inToolbar } = view;
  const originalTheme = [...root.classList].filter((name) => name.startsWith("skin-theme-clientpref-"));

  const setSiteTheme = (...classes: string[]): void => {
    root.classList.remove("skin-theme-clientpref-day", "skin-theme-clientpref-night", "skin-theme-clientpref-os");
    root.classList.add(...classes);
  };

  const applyTheme = (theme: Theme): void => {
    setSiteTheme(`skin-theme-clientpref-${theme === "dark" ? "night" : "day"}`);
    body.dataset.wmTheme = theme;
    themeButton.textContent = theme === "dark" ? "☀" : "☾";
  };

  applyTheme(savedTheme === "light" ? "light" : "dark");
  themeButton.addEventListener("click", () => {
    const theme = body.dataset.wmTheme === "dark" ? "light" : "dark";
    applyTheme(theme);
    void chrome.storage.local.set({ theme });
  });

  const switchView = (modern: boolean): void => {
    const { scrollX, scrollY } = window;
    if (modern) applyTheme(body.dataset.wmTheme === "light" ? "light" : "dark");
    else setSiteTheme(...originalTheme);
    body.classList.toggle("wm-active", modern);
    if (inToolbar) {
      originalButton.disabled = !modern;
      restoreButton.disabled = modern;
    } else {
      restoreButton.hidden = modern;
      if (!modern) restoreButton.focus();
    }
    requestAnimationFrame(() => window.scrollTo(scrollX, scrollY));
  };

  originalButton.addEventListener("click", () => switchView(false));
  restoreButton.addEventListener("click", () => switchView(true));
};
