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
  { name: "繁体中文首页", url: "https://zh.wikipedia.org/zh-tw/Wikipedia:首頁", fixture: chineseHome.replace('lang="zh-CN"', 'lang="zh-Hant"'), originalLabel: "檢視原版", restoreLabel: "現代閱讀", themeLabel: "切換明暗主題" },
] as const;

const openHomePage = async (page: Page, url: string, fixture: string): Promise<void> => {
  await page.route("https://*.wikipedia.org/**", (route) => route.fulfill({ body: fixture, contentType: "text/html" }));
  await page.addInitScript(() => {
    Object.defineProperty(window, "chrome", {
      configurable: true,
      value: { storage: { local: {
        get: async () => ({ theme: localStorage.getItem("test-theme"), developmentLocale: localStorage.getItem("test-locale") }),
        set: async ({ theme, developmentLocale }: { theme?: string; developmentLocale?: string }) => {
          if (theme) localStorage.setItem("test-theme", theme);
          if (developmentLocale) localStorage.setItem("test-locale", developmentLocale);
        },
      } } },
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
    const development = await page.locator(".wm-dev-toolbar").count() > 0;
    const original = page.locator(development ? ".wm-dev-original" : ".wm-original-button");
    const modern = page.locator(development ? ".wm-dev-modern" : ".wm-restore-button");
    await expect(original).toHaveText(home.originalLabel);
    await expect(page.locator("#mw-content-text")).toContainText(home.name === "英语首页" ? "Welcome to Wikipedia" : "维基百科");
    const surface = page.locator(home.name === "英语首页" ? "#mp-left" : "#mp-2012-column-left > div");
    await expect(surface).toHaveCSS("background-color", "rgb(22, 23, 27)");

    if (development) {
      const text = await page.locator("#mw-content-text").textContent();
      await page.locator(".wm-language-select").selectOption("en");
      await expect(page.locator(".wm-header .wm-search input")).toHaveAttribute("placeholder", "Search Wikipedia");
      expect(await page.locator("#mw-content-text").textContent()).toBe(text);
    }

    const details = page.locator(home.name === "英语首页" ? "#mp-details" : "#mp-details-cn");
    await details.locator("summary").click();
    await expect(details.locator("p")).toBeVisible();

    await page.getByRole("button", { name: development ? "Toggle color theme" : home.themeLabel }).click();
    await expect(body).toHaveAttribute("data-wm-theme", "light");
    await expect(surface).toHaveCSS("background-color", "rgb(245, 245, 247)");
    const originalContent = await page.locator("#mw-content-text").textContent();
    await original.click();
    await expect(body).not.toHaveClass(/wm-active/);
    await expect(page.locator(".vector-header-container")).toBeVisible();
    expect(await page.locator("#mw-content-text").textContent()).toBe(originalContent);
    await modern.click();
    await expect(body).toHaveClass(/wm-active/);
    await expect(body).toHaveAttribute("data-wm-theme", "light");
    await expect(details.locator("p")).toBeVisible();
  });
}

for (const home of homePages) {
  test(`${home.name}刷新后记住主题`, async ({ page }) => {
    await openHomePage(page, home.url, home.fixture);
    await page.getByRole("button", { name: home.themeLabel }).click();
    await expect(page.locator("body")).toHaveAttribute("data-wm-theme", "light");
    await page.reload();
    await page.addStyleTag({ path: "dist/styles.css" });
    await page.addScriptTag({ path: "dist/content.js" });
    await expect(page.locator("body")).toHaveClass(/wm-mainpage/);
    await expect(page.locator("body")).toHaveAttribute("data-wm-theme", "light");
  });
}

const unsupportedPages = [
  { name: "其他语言首页", url: "https://fr.wikipedia.org/wiki/Main_Page", classes: "action-view skin-vector ns-0 page-Main_Page" },
  { name: "首页编辑页", url: "https://en.wikipedia.org/wiki/Main_Page?action=edit", classes: "action-edit skin-vector ns-0 page-Main_Page" },
  { name: "首页讨论页", url: "https://en.wikipedia.org/wiki/Talk:Main_Page", classes: "action-view skin-vector ns-1" },
  { name: "其他皮肤首页", url: "https://en.wikipedia.org/wiki/Main_Page?useskin=timeless", classes: "action-view skin-timeless ns-0 page-Main_Page" },
] as const;

for (const unsupported of unsupportedPages) {
  test(`${unsupported.name}保留原站界面`, async ({ page }) => {
    const fixture = englishHome.replace("action-view skin-vector skin-vector-2022 ns-0 page-Main_Page", unsupported.classes);
    await openHomePage(page, unsupported.url, fixture);
    await expect(page.locator("html")).toHaveAttribute("data-wm-ready", "true");
    await expect(page.locator("body")).not.toHaveClass(/wm-active/);
    await expect(page.locator(".vector-header-container")).toBeVisible();
    await expect(page.locator(".wm-header, .wm-loading-screen")).toHaveCount(0);
  });
}

for (const home of homePages) {
  test(`${home.name}在宽窄窗口都不会横向溢出`, async ({ page }) => {
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 900 });
      await openHomePage(page, home.url, home.fixture);
      await expect(page.locator("body")).toHaveClass(/wm-mainpage/);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      const layout = await page.evaluate((english) => {
        const banner = document.querySelector(english ? "#mp-topbanner" : "#mp-2012-banner")?.getBoundingClientRect();
        const left = document.querySelector(english ? "#mp-left" : "#mp-2012-column-left")?.getBoundingClientRect();
        const right = document.querySelector(english ? "#mp-right" : "#mp-2012-column-right")?.getBoundingClientRect();
        if (!banner || !left || !right) throw new Error("Missing home page columns");
        return { bannerGap: left.top - banner.bottom, columnGap: right.left - left.right, rowGap: right.top - left.bottom, sameRow: left.top === right.top };
      }, home.name === "英语首页");
      expect(layout.bannerGap).toBeGreaterThanOrEqual(16);
      if (width === 1440) {
        expect(layout.sameRow).toBe(true);
        expect(layout.columnGap).toBeGreaterThanOrEqual(16);
      } else {
        expect(layout.rowGap).toBeGreaterThanOrEqual(16);
      }
      await page.unrouteAll();
    }
  });
}
