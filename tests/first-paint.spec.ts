import { expect, test } from "@playwright/test";

const fixture = `<!doctype html><html lang="en"><head><meta charset="utf-8"></head><body class="ns-0 action-view skin-vector skin-vector-2022"><main id="content"><h1 id="firstHeading">Test article</h1><div id="mw-content-text"><p>Article content</p></div></main></body></html>`;

test("初始化期间遮住原始页面，准备完成后同一页面显示新版", async ({ page }) => {
  await page.route("https://en.wikipedia.org/**", (route) => route.fulfill({ body: fixture, contentType: "text/html" }));
  await page.addInitScript(() => {
    Object.defineProperty(window, "chrome", {
      configurable: true,
      value: { storage: { local: { get: async () => new Promise(resolve => setTimeout(() => resolve({}), 80)), set: async () => {} } } },
    });
  });
  await page.goto("https://en.wikipedia.org/wiki/test");
  await page.addStyleTag({ path: "dist/styles.css" });
  await expect(page.locator("html")).not.toHaveAttribute("data-wm-ready");
  await expect(page.locator("body")).toHaveCSS("visibility", "hidden");
  await page.evaluate(() => document.documentElement.classList.add("wm-pending"));
  await expect(page.locator("body")).toHaveCSS("visibility", "hidden");
  await page.addScriptTag({ path: "dist/content.js" });
  await expect(page.locator(".wm-loading-screen")).toBeVisible();
  await expect(page.locator(".wm-loading-brand")).toContainText("Wikipedia");
  await expect(page.locator(".wm-loading-search")).toHaveText("Search Wikipedia");
  await expect(page.locator(".wm-loading-theme")).toHaveText("☀");
  await expect(page.locator(".wm-loading-progress")).toBeVisible();
  await expect(page.locator(".wm-loading-screen .wm-skeleton-line")).toHaveCount(24);
  await expect(page.locator(".wm-loading-header .wm-skeleton-line")).toHaveCount(0);
  const skeletonLayout = await page.evaluate(() => {
    const infobox = document.querySelector(".wm-skeleton-infobox")?.getBoundingClientRect();
    const section = document.querySelector(".wm-skeleton-section")?.getBoundingClientRect();
    const introLines = [...document.querySelectorAll(".wm-skeleton-introduction .wm-skeleton-line")]
      .map((line) => line.getBoundingClientRect());
    return {
      introClearsInfobox: Boolean(infobox && introLines.every((line) => line.right <= infobox.left + 1)),
      sectionClearsInfobox: Boolean(infobox && section && section.top >= infobox.bottom),
    };
  });
  expect(skeletonLayout).toEqual({ introClearsInfobox: true, sectionClearsInfobox: true });
  await expect(page.locator("body")).toHaveClass(/wm-active/);
  await expect(page.locator("body")).toHaveClass(/wm-entering/);
  await expect(page.locator("html")).not.toHaveClass(/wm-pending/);
  await expect(page.locator("body")).toHaveCSS("visibility", "visible");
  await expect(page.locator(".wm-header")).toBeVisible();
  await expect(page.locator(".wm-loading-screen")).toHaveClass(/is-ready/);
  await expect(page.locator(".wm-breadcrumb")).toHaveCSS("animation-duration", "0.56s");
  const headerGeometry = await page.evaluate(() => {
    const loadingSearch = document.querySelector(".wm-loading-search")?.getBoundingClientRect();
    const activeSearch = document.querySelector(".wm-search input")?.getBoundingClientRect();
    const loadingTheme = document.querySelector(".wm-loading-theme")?.getBoundingClientRect();
    const activeTheme = document.querySelector(".wm-theme-button")?.getBoundingClientRect();
    return {
      search: loadingSearch && activeSearch && [loadingSearch.x - activeSearch.x, loadingSearch.y - activeSearch.y, loadingSearch.width - activeSearch.width, loadingSearch.height - activeSearch.height],
      theme: loadingTheme && activeTheme && [loadingTheme.x - activeTheme.x, loadingTheme.y - activeTheme.y, loadingTheme.width - activeTheme.width, loadingTheme.height - activeTheme.height],
    };
  });
  expect(headerGeometry.search).toEqual([0, 0, 0, 0]);
  expect(headerGeometry.theme).toEqual([0, 0, 0, 0]);
});

test("词条链接或刷新开始时提前显示进度条和骨架", async ({ page }) => {
  const navigableFixture = fixture.replace(
    "</div></main>",
    '<a href="/wiki/next">Next article</a></div></main>',
  );
  await page.route("https://en.wikipedia.org/wiki/test", (route) => route.fulfill({ body: navigableFixture, contentType: "text/html" }));
  await page.addInitScript(() => Object.defineProperty(window, "chrome", {
    configurable: true,
    value: { storage: { local: { get: async () => ({}), set: async () => {} } } },
  }));
  await page.goto("https://en.wikipedia.org/wiki/test");
  await page.addStyleTag({ path: "dist/styles.css" });
  await page.addScriptTag({ path: "dist/content.js" });
  await expect(page.locator("body")).toHaveClass(/wm-active/);
  const navigationPreview = await page.evaluate(() => {
    const link = document.querySelector<HTMLAnchorElement>('a[href="/wiki/next"]');
    if (!link) throw new Error("Missing article link fixture");
    let state = { loading: false, progress: false, skeletonLines: 0 };
    document.addEventListener("click", (event) => {
      const screen = document.querySelector(".wm-loading-screen:not(.is-ready)");
      const progress = screen?.querySelector(".wm-loading-progress");
      state = {
        loading: Boolean(screen),
        progress: progress ? getComputedStyle(progress).display === "block" : false,
        skeletonLines: screen?.querySelectorAll(".wm-skeleton-line").length || 0,
      };
      event.preventDefault();
    }, { once: true });
    link.click();
    return state;
  });
  expect(navigationPreview).toEqual({ loading: true, progress: true, skeletonLines: 24 });
  await page.evaluate(() => window.dispatchEvent(new Event("beforeunload")));
  await expect(page.locator(".wm-loading-screen:not(.is-ready)")).toBeVisible();
});

test("不支持的页面不会永久停留在初始化遮罩", async ({ page }) => {
  const fixture = "<!doctype html><html lang=\"en\"><body class=\"mw-mainpage ns-0 action-view skin-vector\"><main id=\"content\"><h1 id=\"firstHeading\">Wikipedia</h1></main></body></html>";
  await page.route("https://en.wikipedia.org/**", (route) => route.fulfill({ body: fixture, contentType: "text/html" }));
  await page.addInitScript(() => Object.defineProperty(window, "chrome", {
    configurable: true,
    value: { storage: { local: { get: async () => ({}), set: async () => {} } } },
  }));
  await page.goto("https://en.wikipedia.org/wiki/Wikipedia");
  await page.addStyleTag({ path: "dist/styles.css" });
  await page.addScriptTag({ path: "dist/content.js" });
  await expect(page.locator("html")).toHaveAttribute("data-wm-ready", "true");
  await expect(page.locator("html")).not.toHaveClass(/wm-pending/);
  await expect(page.locator("body")).toHaveCSS("visibility", "visible");
  await expect(page.locator(".wm-header")).toHaveCount(0);
  await expect(page.locator(".wm-loading-screen")).toHaveCount(0);
});

test("初始化异常时会解除首帧遮罩", async ({ page }) => {
  await page.route("https://en.wikipedia.org/**", (route) => route.fulfill({ body: fixture, contentType: "text/html" }));
  await page.addInitScript(() => Object.defineProperty(window, "chrome", {
    configurable: true,
    value: { storage: { local: {
      get: async () => { throw new Error("storage unavailable"); },
      set: async () => {},
    } } },
  }));
  await page.goto("https://en.wikipedia.org/wiki/test");
  await page.addStyleTag({ path: "dist/styles.css" });
  await page.addScriptTag({ path: "dist/content.js" });
  await expect(page.locator("html")).toHaveAttribute("data-wm-ready", "true");
  await expect(page.locator("html")).not.toHaveClass(/wm-pending/);
  await expect(page.locator("body")).toHaveCSS("visibility", "visible");
  await expect(page.locator(".wm-header")).toHaveCount(0);
  await expect(page.locator(".wm-loading-screen")).toHaveCount(0);
});
