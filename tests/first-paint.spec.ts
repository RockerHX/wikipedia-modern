import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { chromium, expect, test } from "@playwright/test";

const fixture = `<!doctype html><html lang="en"><head><meta charset="utf-8"></head><body class="ns-0 action-view skin-vector skin-vector-2022"><main id="content"><h1 id="firstHeading">Test article</h1><div id="mw-content-text"><p>Article content</p></div></main></body></html>`;

test("首帧样式在构建时合并，开发样式随工具条一起打包", () => {
  const styles = readFileSync("dist/styles.css", "utf8");
  const content = readFileSync("dist/content.js", "utf8");
  expect(styles).not.toContain("@import");
  expect(styles).toContain(".wm-loading-screen");
  expect(styles.includes(".wm-dev-toolbar")).toBe(content.includes("wm-dev-toolbar"));
  expect(styles.includes(".wm-inspector")).toBe(content.includes("wm-inspector"));
});

test("正文分段解析时保留加载层，目录包含后续章节", async ({ page }) => {
  const content = readFileSync("dist/content.js", "utf8");
  const styles = readFileSync("dist/styles.css", "utf8");
  let resumeParser: () => void = () => {};
  const parserPaused = new Promise<void>((resolve) => { resumeParser = resolve; });
  await page.route("https://en.wikipedia.org/parser-pause.js", async (route) => {
    await parserPaused;
    await route.fulfill({ body: "", contentType: "text/javascript" });
  });
  await page.route("https://en.wikipedia.org/wiki/streamed", (route) => route.fulfill({
    contentType: "text/html",
    body: `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>${styles}</style></head>
      <body class="ns-0 action-view skin-vector"><main><h1 id="firstHeading">Streamed article</h1>
      <div id="mw-content-text"><p>First chunk</p>
      <script>Object.defineProperty(window, "chrome", { value: { storage: { local: { get: async () => ({}), set: async () => {} } } } });</script>
      <script>${content}</script><script src="/parser-pause.js"></script>
      <h2 id="later">Later section</h2><p>Second chunk</p></div></main></body></html>`,
  }));

  try {
    await page.goto("https://en.wikipedia.org/wiki/streamed", { waitUntil: "commit" });
    await expect(page.locator(".wm-loading-screen:not(.is-ready)")).toHaveCount(1);
    await expect(page.locator("#mw-content-text")).toHaveCSS("content-visibility", "hidden");
    await expect(page.locator("body")).not.toHaveClass(/wm-active/);
    resumeParser();
    await expect(page.locator("body")).toHaveClass(/wm-active/);
    await expect(page.locator("#mw-content-text")).toHaveCSS("content-visibility", "visible");
    await expect(page.locator(".wm-toc-link")).toHaveCount(2);
    await page.locator('.wm-toc-link[href="#later"]').click();
    await expect(page).toHaveURL(/#later$/);
    await expect(page.locator(".wm-loading-screen")).toHaveCount(0);
  } finally {
    resumeParser();
  }
});

test("带锚点打开和刷新时保留浏览器定位所需的正文高度", async ({ page }) => {
  const content = readFileSync("dist/content.js", "utf8");
  const styles = readFileSync("dist/styles.css", "utf8");
  const html = fixture
    .replace("<p>", '<div style="height:3000px"></div><p id="target">')
    .replace("</head>", () => `<style>${styles}</style><script>${content}</script></head>`);
  await page.addInitScript(() => Object.defineProperty(window, "chrome", {
    configurable: true,
    value: { storage: { local: {
      get: () => new Promise(resolve => window.addEventListener("resume", () => resolve({}), { once: true })),
    } } },
  }));
  await page.route("https://en.wikipedia.org/wiki/test", route => route.fulfill({ body: html, contentType: "text/html" }));
  await page.goto("https://en.wikipedia.org/wiki/test#target");
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(1000);
  await page.evaluate(() => {
    history.replaceState(null, "", location.pathname);
    window.scrollTo(0, 800);
  });
  await page.reload();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(800);
  await page.evaluate(() => window.dispatchEvent(new Event("resume")));
  await expect(page.locator("body")).toHaveClass(/wm-active/);
});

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
  await expect(page.locator(".wm-loading-screen")).toHaveAttribute("aria-hidden", "true");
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
    const activeSearch = document.querySelector('.wm-search input[type="search"]')?.getBoundingClientRect();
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
  await expect(page.locator(".wm-loading-screen:not(.is-ready)")).toHaveCount(0);
  await page.evaluate(() => window.dispatchEvent(new Event("beforeunload")));
  await expect(page.locator(".wm-loading-screen:not(.is-ready)")).toBeVisible();
});

test("从前进后退缓存恢复时移除离开前的加载层", async () => {
  const styles = readFileSync("dist/styles.css", "utf8");
  const content = readFileSync("dist/content.js", "utf8");
  const server = createServer((request, response) => {
    const title = request.url?.endsWith("/B") ? "Article B" : "Article A";
    const next = title === "Article A" ? "B" : "A";
    response.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=300" });
    response.end(`<!doctype html><html lang="en"><head><style>${styles}</style><script>
      Object.defineProperty(window, "chrome", { value: { storage: { local: { get: async () => ({}), set: async () => {} } } } });
      window.addEventListener("pageshow", (event) => { if (event.persisted) document.documentElement.dataset.wmBackForwardRestored = "true"; });
    </script></head><body class="ns-0 action-view skin-vector"><main class="mw-page-container"><div class="mw-content-container"><h1 id="firstHeading">${title}</h1><div id="mw-content-text"><p>Article text</p><a href="/wiki/${next}">Other article</a></div></div></main><script>${content}</script></body></html>`);
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const browser = await chromium.launch({ channel: "chrome", ignoreDefaultArgs: ["--disable-back-forward-cache"] });
  const page = await browser.newPage();

  try {
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("Missing local test server address");
    const origin = `http://127.0.0.1:${address.port}`;
    await page.goto(`${origin}/wiki/A`);
    await expect(page.locator("body")).toHaveClass(/wm-active/);
    const originalTitle = await page.locator("#firstHeading").textContent();

    await page.getByRole("link", { name: "Other article" }).click({ force: true, noWaitAfter: true });
    await page.waitForURL(`${origin}/wiki/B`);
    await expect(page.locator("body")).toHaveClass(/wm-active/);

    await page.goBack({ waitUntil: "commit" });
    await expect(page.locator("html")).toHaveAttribute("data-wm-back-forward-restored", "true");
    await expect(page.locator("#firstHeading")).toHaveText(originalTitle || "");
    await expect(page.locator("body")).toHaveClass(/wm-active/);
    await expect(page.locator(".wm-loading-screen")).toHaveCount(0);
  } finally {
    await browser.close();
    await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
});

for (const home of [
  { url: "https://en.wikipedia.org/wiki/Main_Page", classes: "ns-0 page-Main_Page", language: "en" },
  { url: "https://zh.wikipedia.org/wiki/Wikipedia:首页", classes: "ns-4 page-Main_Page", language: "zh-CN" },
]) {
test(`${home.language} 首页加载时显示专用骨架并遮住原站白色页面`, async ({ page }) => {
  const content = readFileSync("dist/content.js", "utf8");
  const styles = readFileSync("dist/styles.css", "utf8");
  let resumeParser: () => void = () => {};
  const parserPaused = new Promise<void>((resolve) => { resumeParser = resolve; });
  const pauseUrl = new URL("/parser-pause.js", home.url).href;
  await page.route(pauseUrl, async (route) => {
    await parserPaused;
    await route.fulfill({ body: "", contentType: "text/javascript" });
  });
  await page.route(home.url, (route) => route.fulfill({
    contentType: "text/html",
    body: `<!doctype html><html lang="${home.language}"><head><meta charset="utf-8"><style>html, body { background: white; }</style><style>${styles}</style>
      <script>Object.defineProperty(window, "chrome", { value: { storage: { local: { get: async () => ({}), set: async () => {} } } } });</script>
      <script>${content}</script></head><body class="action-view skin-vector skin-vector-2022 ${home.classes}">
      <main id="content"><h1 id="firstHeading">Main Page</h1><div id="mw-content-text"><div id="mp-topbanner">Welcome to Wikipedia</div>
      <p>Original home page content.</p></div></main><script src="/parser-pause.js"></script></body></html>`,
  }));

  try {
    const pauseRequest = page.waitForRequest(pauseUrl);
    await page.goto(home.url, { waitUntil: "commit" });
    await pauseRequest;
    await expect(page.locator("body")).toHaveCSS("visibility", "hidden");
    await expect(page.locator("html")).toHaveCSS("background-color", "rgb(16, 17, 20)");
    await expect(page.locator(".wm-loading-home")).toBeVisible();
    await expect(page.locator(".wm-loading-home-card")).toHaveCount(2);
    await expect(page.locator(".wm-loading-sidebar, .wm-skeleton-infobox")).toHaveCount(0);
    await page.setViewportSize({ width: 390, height: 844 });
    expect(await page.locator(".wm-loading-home").evaluate(el => el.scrollWidth <= innerWidth)).toBe(true);
  } finally {
    resumeParser();
  }

  await expect(page.locator("html")).toHaveAttribute("data-wm-ready", "true");
  await expect(page.locator("body")).toHaveClass(/wm-active/);
  await expect(page.locator("body")).toHaveClass(/wm-mainpage/);
  await expect(page.locator(".wm-header")).toBeVisible();
  await expect(page.locator(".wm-sidebar")).toHaveCount(0);
  await expect(page.locator(".wm-breadcrumb")).toHaveCount(0);
  await expect(page.locator(".wm-loading-screen")).toHaveCount(0);
  await expect(page.locator("body")).toHaveCSS("visibility", "visible");
});
}

test("编辑页保持原样并解除初始化状态", async ({ page }) => {
  const fixture = "<!doctype html><html lang=\"en\"><body class=\"ns-0 action-edit skin-vector\"><main id=\"content\"><h1 id=\"firstHeading\">Editing Test</h1><div id=\"mw-content-text\"><p>Original edit page</p></div></main></body></html>";
  await page.route("https://en.wikipedia.org/**", (route) => route.fulfill({ body: fixture, contentType: "text/html" }));
  await page.addInitScript(() => Object.defineProperty(window, "chrome", {
    configurable: true,
    value: { storage: { local: { get: async () => ({}), set: async () => {} } } },
  }));
  await page.goto("https://en.wikipedia.org/wiki/Test?action=edit");
  await page.addStyleTag({ path: "dist/styles.css" });
  await page.addScriptTag({ path: "dist/content.js" });
  await expect(page.locator("html")).toHaveAttribute("data-wm-ready", "true");
  await expect(page.locator("html")).not.toHaveClass(/wm-pending/);
  await expect(page.locator("body")).toHaveCSS("visibility", "visible");
  await expect(page.locator(".wm-header")).toHaveCount(0);
  await expect(page.locator(".wm-loading-screen")).toHaveCount(0);
  await expect(page.locator("#mw-content-text")).toContainText("Original edit page");
});

for (const mainpage of [false, true]) {
test(`${mainpage ? "首页" : "词条"}初始化异常时会解除首帧遮罩`, async ({ page }) => {
  const html = mainpage ? fixture.replace("ns-0 action-view", "ns-0 page-Main_Page action-view") : fixture;
  await page.route("https://en.wikipedia.org/**", (route) => route.fulfill({ body: html, contentType: "text/html" }));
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
  await expect(page.locator("#mw-content-text")).toHaveCSS("content-visibility", "visible");
  await expect(page.locator(".wm-header")).toHaveCount(0);
  await expect(page.locator(".wm-loading-screen")).toHaveCount(0);
});
}
