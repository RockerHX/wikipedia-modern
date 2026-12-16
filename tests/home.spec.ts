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
<html lang="zh-CN" class="skin-theme-clientpref-day"><head><meta charset="utf-8"><style>#mp-2012-links > table { border: 1px solid #eaecf0; background: white; width: 100%; } #mp-2012-column-right-block-b { box-shadow:0 1px 3px #dde6ed; } #column-participate, #column-tips { margin-left:25px; } #mp-2012-sisters { margin-top:50px; } #mp-2012-sisters > div { margin:-40px auto 0; width:45px; } figure { margin: 16px 40px; }</style></head>
<body class="action-view skin-vector skin-vector-2022 ns-4 page-Wikipedia_首页 page-Main_Page">
  <div class="vector-header-container">维基百科原站顶栏</div>
  <div class="mw-page-container"><div class="mw-page-container-inner"><div class="mw-content-container">
    <main id="content"><header class="vector-page-titlebar"><h1 id="firstHeading">维基百科:首页</h1></header>
      <div id="bodyContent"><div id="mw-content-text"><div id="mp-2012"><div id="mp-2012-banner" class="nomobile"><h2>维基百科</h2><p>海纳百川，有容乃大</p></div>
        <div id="mp-2012-body"><div id="mp-2012-column-left"><div><h2>典范条目</h2><p>认识 <a href="#featured-cn">沃尔夫冈·克洛尔</a>。</p><details id="mp-details-cn"><summary>更多内容</summary><p id="featured-cn">原有区块和交互保持可用。</p></details></div></div>
        <div id="mp-2012-column-right"><div><div id="mp-2012-column-right-block-a" class="mp-2012-column-right-block"><h2>新闻动态</h2><p>中文维基百科新闻内容。</p></div>
        <div id="mp-2012-column-right-block-b" class="mp-2012-column-right-block"><div id="mp-2012-column-participate-block"><h2>参与维基百科</h2><div id="column-participate"><figure><img width="70" height="70" alt="参与"></figure><p>中文维基百科的成长依靠您的参与。</p><div id="column-participate-button"><a href="/wiki/Wikipedia:参与贡献">开始参与维基百科</a></div></div></div></div>
        <div id="mp-2012-column-right-block-c" class="mp-2012-column-right-block"><div id="mp-2012-column-tips-block"><h2>维基百科提醒您</h2><div id="column-tips"><figure><img width="70" height="70" alt="提示"></figure><p>回退不过三原则：这项原则适用于所有维基人。</p></div></div></div></div></div>
        <div id="mp-2012-links"><table><tbody><tr><td><h3>站点链接</h3><a href="/wiki/Wikipedia:联络我们">联络我们</a></td><td><h3>认识维基百科</h3><a href="/wiki/Wikipedia:五大支柱">五大支柱</a></td><td><h3>常用工具</h3><a href="/wiki/Wikipedia:术语表">术语表</a></td></tr></tbody></table></div>
        <div id="mp-2012-sisters"><div><figure><span><img width="45" height="45" alt="维基媒体"></span></figure></div><p style="text-align:center">维基百科由非营利组织维基媒体基金会运作。基金会旗下还有其他维基计划：</p><table style="width:90%"><tbody><tr><td><img width="35" height="35" alt="维基词典"></td><td><a href="https://zh.wiktionary.org/">维基词典</a><br>多语言字词典</td><td><img width="35" height="35" alt="维基文库"></td><td><a href="https://zh.wikisource.org/">维基文库</a><br>自由内容的图书馆</td></tr></tbody></table></div></div></div>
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
    await expect(page.locator('.wm-header .wm-search input[type="search"]')).toBeVisible();
    const development = await page.locator(".wm-dev-toolbar").count() > 0;
    const original = page.locator(development ? ".wm-dev-original" : ".wm-original-button");
    const modern = page.locator(development ? ".wm-dev-modern" : ".wm-restore-button");
    await expect(original).toHaveText(home.originalLabel);
    await expect(page.locator("#mw-content-text")).toContainText(home.name === "英语首页" ? "Welcome to Wikipedia" : "维基百科");
    const surface = page.locator(home.name === "英语首页" ? "#mp-left" : "#mp-2012-column-left > div");
    await expect(surface).toHaveCSS("background-color", "rgb(28, 31, 36)");

    if (development) {
      const text = await page.locator("#mw-content-text").textContent();
      await page.locator(".wm-language-select").selectOption("en");
      await expect(page.locator('.wm-header .wm-search input[type="search"]')).toHaveAttribute("placeholder", "Search Wikipedia");
      expect(await page.locator("#mw-content-text").textContent()).toBe(text);
    }

    const details = page.locator(home.name === "英语首页" ? "#mp-details" : "#mp-details-cn");
    await details.locator("summary").click();
    await expect(details.locator("p")).toBeVisible();

    await page.getByRole("button", { name: development ? "Toggle color theme" : home.themeLabel }).click();
    await expect(body).toHaveAttribute("data-wm-theme", "light");
    await expect(surface).toHaveCSS("background-color", "rgb(255, 255, 255)");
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

test("参与与提示使用独立卡片，边框和图文间距随主题保持一致", async ({ page }) => {
  await openHomePage(page, homePages[1].url, chineseHome);
  for (const color of ["rgb(52, 58, 67)", "rgb(220, 226, 233)"]) {
    for (const id of ["b", "c"]) {
      const card = page.locator(`#mp-2012-column-right-block-${id}`);
      await expect(card).toHaveCSS("border-top-color", color);
      await expect(card).toHaveCSS("border-radius", "12px");
      await expect(card).toHaveCSS("box-shadow", "none");
    }
    await expect(page.locator("#mp-2012-column-right > div")).toHaveCSS("border-top-width", "0px");
    for (const id of ["column-participate", "column-tips"]) {
      await expect(page.locator(`#${id}`)).toHaveCSS("margin-left", "0px");
      await expect(page.locator(`#${id} > figure`)).toHaveCSS("width", "56px");
    }
    await page.locator(".wm-theme-button").click();
  }
  const development = await page.locator(".wm-dev-toolbar").count() > 0;
  await page.locator(development ? ".wm-dev-original" : ".wm-original-button").click();
  await expect(page.locator("#mp-2012-column-right-block-b")).not.toHaveCSS("box-shadow", "none");
  await expect(page.locator("#column-tips")).toHaveCSS("margin-left", "25px");
});

test("站点链接居中排列，姊妹项目 logo 与说明分开且保留原版布局", async ({ page }) => {
  await openHomePage(page, homePages[1].url, chineseHome);
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 1000 });
    for (const cell of await page.locator("#mp-2012-links td").all()) await expect(cell).toHaveCSS("text-align", "center");
    const geometry = await page.evaluate(() => {
      const card = document.getElementById("mp-2012-sisters")!.getBoundingClientRect();
      const logo = document.querySelector("#mp-2012-sisters > div img")!.getBoundingClientRect();
      const text = document.querySelector("#mp-2012-sisters > p")!.getBoundingClientRect();
      return { topGap: logo.top - card.top, textGap: text.top - logo.bottom, centered: Math.abs((logo.left + logo.right) / 2 - (card.left + card.right) / 2) < 1 };
    });
    expect(geometry.topGap).toBeGreaterThanOrEqual(28);
    expect(geometry.textGap).toBeGreaterThanOrEqual(16);
    expect(geometry.centered).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  const development = await page.locator(".wm-dev-toolbar").count() > 0;
  await page.locator(development ? ".wm-dev-original" : ".wm-original-button").click();
  await expect(page.locator("#mp-2012-sisters > div")).toHaveCSS("margin-top", "-40px");
});

test("中文站点链接只显示一层卡片，切回原版恢复表格边框", async ({ page }) => {
  await openHomePage(page, homePages[1].url, chineseHome);
  const card = page.locator("#mp-2012-links");
  const table = card.locator(":scope > table");
  const originalText = await table.textContent();
  await expect(card).toHaveCSS("border-top-width", "1px");
  await expect(table).toHaveCSS("border-top-width", "0px");
  await expect(table).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await page.locator(".wm-theme-button").click();
  await expect(table).toHaveCSS("border-top-width", "0px");
  const development = await page.locator(".wm-dev-toolbar").count() > 0;
  await page.locator(development ? ".wm-dev-original" : ".wm-original-button").click();
  await expect(table).toHaveCSS("border-top-width", "1px");
  expect(await table.textContent()).toBe(originalText);
  await expect(card.getByRole("link")).toHaveCount(3);
});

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
