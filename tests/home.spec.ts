import { expect, test, type Page } from "@playwright/test";

const englishHome = `<!doctype html>
<html lang="en" class="skin-theme-clientpref-day"><head><meta charset="utf-8"></head>
<body class="action-view skin-vector skin-vector-2022 ns-0 page-Main_Page">
  <div class="vector-header-container">Original Wikipedia header</div>
  <div class="mw-page-container"><div class="mw-page-container-inner"><div class="mw-content-container">
    <main id="content"><header class="vector-page-titlebar"><h1 id="firstHeading">Main Page</h1></header>
      <div id="bodyContent"><div id="mw-content-text"><div id="mp-topbanner" class="mp-box">Welcome to Wikipedia</div>
        <div id="mp-upper"><div id="mp-left" class="MainPageBG mp-box"><h2 class="mp-h2">Featured article</h2><p>Read about <a href="#featured">Alan Turing</a>.</p><details id="mp-details"><summary>More details</summary><p id="featured">This section stays available.</p></details></div>
        <div id="mp-right" class="MainPageBG mp-box"><h2 class="mp-h2">In the news</h2><p>Wikipedia news content.</p></div></div>
      </div></div>
    </main>
  </div></div></div>
</body></html>`;

const chineseHome = `<!doctype html>
<html lang="zh-CN" class="skin-theme-clientpref-day"><head><meta charset="utf-8"></head>
<body class="action-view skin-vector skin-vector-2022 ns-4 page-Wikipedia_首页 page-Main_Page">
  <div class="vector-header-container">维基百科原站顶栏</div>
  <div class="mw-page-container"><div class="mw-page-container-inner"><div class="mw-content-container">
    <main id="content"><header class="vector-page-titlebar"><h1 id="firstHeading">维基百科:首页</h1></header>
      <div id="bodyContent"><div id="mw-content-text"><div id="mp-2012"><div id="mp-2012-banner" class="nomobile"><h2>维基百科</h2><p>海纳百川，有容乃大</p></div>
        <div id="mp-2012-body"><div id="mp-2012-column-left"><div><h2>典范条目</h2><p>认识 <a href="#featured-cn">沃尔夫冈·克洛尔</a>。</p><details id="mp-details-cn"><summary>更多内容</summary><p id="featured-cn">原有区块和交互保持可用。</p></details></div></div>
        <div id="mp-2012-column-right"><div><h2>新闻动态</h2><p>中文维基百科新闻内容。</p></div></div>
        <div id="mp-2012-links">站点链接</div><div id="mp-2012-sisters">维基媒体计划</div></div></div>
      </div></div>
    </main>
  </div></div></div>
</body></html>`;

const homePages = [
  { name: "英语首页", url: "https://en.wikipedia.org/wiki/Main_Page", fixture: englishHome, originalLabel: "Original view", restoreLabel: "Modern view", themeLabel: "Toggle color theme" },
  { name: "中文首页", url: "https://zh.wikipedia.org/wiki/Wikipedia:首页", fixture: chineseHome, originalLabel: "查看原版", restoreLabel: "现代阅读", themeLabel: "切换明暗主题" },
] as const;

const openHomePage = async (page: Page, url: string, fixture: string): Promise<void> => {
  await page.route("https://*.wikipedia.org/**", (route) => route.fulfill({ body: fixture, contentType: "text/html" }));
  await page.addInitScript(() => {
    Object.defineProperty(window, "chrome", {
      configurable: true,
      value: { storage: { local: { get: async () => ({}), set: async () => {} } } },
    });
  });
  await page.goto(url);
  await page.addStyleTag({ path: "dist/styles.css" });
  await page.addScriptTag({ path: "dist/content.js" });
};

for (const home of homePages) {
  test(`${home.name}使用首页界面并保留原站内容`, async ({ page }) => {
    await openHomePage(page, home.url, home.fixture);
    const body = page.locator("body");
    await expect(body).toHaveClass(/wm-active/);
    await expect(body).toHaveClass(/wm-mainpage/);
    await expect(page.locator(".wm-header")).toBeVisible();
    await expect(page.locator(".wm-breadcrumb")).toHaveCount(0);
    await expect(page.locator(".wm-sidebar")).toHaveCount(0);
    await expect(page.locator(".wm-header .wm-search input")).toBeVisible();
    await expect(page.locator(".wm-dev-original")).toHaveText(home.originalLabel);
    await expect(page.locator("#mw-content-text")).toContainText(home.name === "英语首页" ? "Welcome to Wikipedia" : "维基百科");
    const surface = page.locator(home.name === "英语首页" ? "#mp-left" : "#mp-2012-column-left > div");
    await expect(surface).toHaveCSS("background-color", "rgb(22, 23, 27)");

    await page.locator(".wm-language-select").selectOption("en");
    await expect(page.locator(".wm-header .wm-search input")).toHaveAttribute("placeholder", "Search Wikipedia");

    const details = page.locator(home.name === "英语首页" ? "#mp-details" : "#mp-details-cn");
    await details.locator("summary").click();
    await expect(details.locator("p")).toBeVisible();

    await page.getByRole("button", { name: "Toggle color theme" }).click();
    await expect(body).toHaveAttribute("data-wm-theme", "light");
    await expect(surface).toHaveCSS("background-color", "rgb(245, 245, 247)");
    await page.locator(".wm-dev-original").click();
    await expect(body).not.toHaveClass(/wm-active/);
    await expect(page.locator(".vector-header-container")).toBeVisible();
    await page.locator(".wm-dev-modern").click();
    await expect(body).toHaveClass(/wm-active/);
    await expect(body).toHaveAttribute("data-wm-theme", "light");
    await expect(details.locator("p")).toBeVisible();
  });
}

for (const home of homePages) {
  test(`${home.name}在宽窄窗口都不会横向溢出`, async ({ page }) => {
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 900 });
      await openHomePage(page, home.url, home.fixture);
      await expect(page.locator("body")).toHaveClass(/wm-mainpage/);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await page.unrouteAll();
    }
  });
}
