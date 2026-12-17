import { expect, test, type Page } from "@playwright/test";

const fixture = `<!doctype html>
<html lang="zh-CN" class="skin-theme-clientpref-day"><head><meta charset="utf-8"></head>
<body class="ns-0 action-view skin-vector skin-vector-2022">
  <div class="vector-header-container">Original header</div>
  <div class="mw-page-container"><div class="mw-page-container-inner"><div class="mw-content-container">
    <main id="content"><header class="vector-page-titlebar"><h1 id="firstHeading"><span class="mw-page-title-main">测试条目</span></h1></header>
    <div id="bodyContent"><div id="mw-content-text"><div class="mw-parser-output">
      <table class="infobox" style="float:right"><tbody><tr><th>信息框</th></tr><tr><td>资料内容</td></tr></tbody></table>
      <p>正文与<a href="#cite_note-1">引用</a>保持原样。</p>
      <img class="mw-file-element" width="1000" height="100" alt="大图" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='1000' height='100'/%3E">
      <table class="wikitable"><tbody><tr><td style="min-width:1000px">宽表格内容</td></tr></tbody></table>
      <table class="wikitable succession-box" style="width:auto;margin:0.5em auto"><tbody><tr><th colspan="3" style="background:#FFFF00">纪录</th></tr><tr><td>上一纪录</td><td>世界首富</td><td>下一纪录</td></tr></tbody></table>
      <div class="navbox" style="padding:3px"><table class="navbox-inner mw-collapsible mw-collapsed"><tbody><tr><th class="navbox-title">相关条目</th></tr></tbody></table></div>
      <div style="height:900px"></div>
      <h2 id="早年">早年<span class="mw-editsection">[编辑]</span></h2><p>章节内容。</p>
      <h3><span id="研究">研究</span></h3><p>兼容旧版锚点。</p>
      <h4 id="方法">方法</h4><p>深层章节内容。</p>
      <div style="height:900px"></div><ol><li id="cite_note-1">引用来源</li></ol>
    </div></div></div></main>
  </div></div></div>
</body></html>`;

const openArticle = async (page: Page, html = fixture, url = "https://zh.wikipedia.org/wiki/测试条目"): Promise<void> => {
  await page.route("https://*.wikipedia.org/**", (route) => route.fulfill({ body: html, contentType: "text/html" }));
  // Browser-level behavior checks; the storage substitute avoids relying on extension loading flags in Chrome.
  await page.addInitScript(() => {
    Object.defineProperty(window, "chrome", {
      configurable: true,
      value: { storage: { local: {
        get: async () => ({
          theme: localStorage.getItem("test-theme"),
          developmentLocale: localStorage.getItem("test-development-locale"),
        }),
        set: async ({ theme, developmentLocale }: { theme?: string; developmentLocale?: string }) => {
          if (theme) localStorage.setItem("test-theme", theme);
          if (developmentLocale) localStorage.setItem("test-development-locale", developmentLocale);
        },
      } } },
    });
  });
  await page.goto(url);
  await page.addStyleTag({ path: "dist/styles.css" });
  await page.addScriptTag({ path: "dist/content.js" });
};

test("目录跳转保留中文锚点和引用，返回原版保留正文", async ({ page }) => {
  await openArticle(page);
  const article = page.locator("#mw-content-text");
  const text = await article.textContent();
  await expect(page.locator("body")).toHaveClass(/wm-active/);
  await expect(page.locator(".wm-sidebar")).not.toContainText("编辑");
  await page.getByRole("link", { name: "早年", exact: true }).click();
  await expect(page).toHaveURL(/#%E6%97%A9%E5%B9%B4$/);
  await expect(page.getByRole("link", { name: "早年", exact: true })).toHaveAttribute("aria-current", "location");
  await page.getByRole("link", { name: "研究", exact: true }).click();
  await expect(page).toHaveURL(/#%E7%A0%94%E7%A9%B6$/);
  await page.getByRole("link", { name: "方法", exact: true }).click();
  await expect(page).toHaveURL(/#%E6%96%B9%E6%B3%95$/);
  await expect(page.getByRole("link", { name: "方法", exact: true })).toHaveAttribute("data-level", "h4");
  await page.getByRole("button", { name: "查看原版" }).click();
  await expect(page.locator(".vector-header-container")).toBeVisible();
  await expect(page.locator("html")).toHaveClass("skin-theme-clientpref-day");
  if (!(await page.locator(".wm-dev-toolbar").count())) {
    await expect(page.locator(".wm-restore-button")).toBeFocused();
  }
  expect(await article.textContent()).toBe(text);
  await page.getByRole("button", { name: "现代阅读" }).click();
  await expect(page.locator(".wm-header")).toBeVisible();
  await expect(page.locator("html")).toHaveClass("skin-theme-clientpref-night");
  await expect(page.locator('a[href="#cite_note-1"]')).toHaveText("引用");
});

test("跨章节往返时只高亮当前目录项，跳过无锚点标题", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openArticle(page, fixture.replace("<h3>", '<h3>无锚点</h3><div style="height:600px"></div><h3>'));
  const current = page.locator('.wm-toc-link[aria-current="location"]');
  await expect(current).toHaveAttribute("href", "#firstHeading");
  await page.locator("#方法").evaluate(heading => heading.scrollIntoView());
  await expect(current).toHaveText("方法");
  await page.locator("#研究").evaluate(heading => window.scrollBy(0, heading.getBoundingClientRect().top - 95));
  await expect(current).toHaveText("研究");
  await page.getByText("无锚点", { exact: true }).evaluate(heading => heading.scrollIntoView());
  await expect(current).toHaveText("早年");
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(current).toHaveAttribute("href", "#firstHeading");
});

test("顶栏搜索提交到 Wikipedia 搜索结果页并保留查询词", async ({ page }) => {
  await openArticle(page);
  const requestPromise = page.waitForRequest((request) => request.url().includes("/w/index.php"));
  const search = page.getByRole("searchbox");
  await search.fill("测试搜索词");
  await search.press("Enter");
  const request = await requestPromise;
  const url = new URL(request.url());
  expect(url.searchParams.get("title")).toBe("Special:Search");
  expect(url.searchParams.get("search")).toBe("测试搜索词");
  expect(url.searchParams.get("fulltext")).toBe("1");
});

test("主题设置在刷新后保留", async ({ page }) => {
  await openArticle(page);
  await expect(page.locator("body")).toHaveAttribute("data-wm-theme", "dark");
  await page.getByRole("button", { name: "切换明暗主题" }).click();
  await expect(page.locator("body")).toHaveAttribute("data-wm-theme", "light");
  await page.reload();
  await page.addStyleTag({ path: "dist/styles.css" });
  await page.addScriptTag({ path: "dist/content.js" });
  await expect(page.locator("body")).toHaveAttribute("data-wm-theme", "light");
});

test("顶栏英文与中文标题使用相同行高", async ({ page }) => {
  await openArticle(page, fixture);
  const breadcrumb = page.locator(".wm-breadcrumb");
  await breadcrumb.evaluate(element => { element.textContent = "Encyclopedia / Warren Buffett"; });
  const english = await breadcrumb.evaluate(element => ({ lineHeight: getComputedStyle(element).lineHeight, height: element.getBoundingClientRect().height }));
  await breadcrumb.evaluate(element => { element.textContent = "百科条目 / 沃伦·巴菲特"; });
  const chinese = await breadcrumb.evaluate(element => ({ lineHeight: getComputedStyle(element).lineHeight, height: element.getBoundingClientRect().height }));
  expect(english).toEqual({ lineHeight: "19.5px", height: 19.5 });
  expect(chinese).toEqual(english);
});

test("不同 Wikipedia 页脚样式不会改变新版的版权和隐私链接字号", async ({ page }) => {
  await openArticle(page, fixture.replace("zh-CN", "gpe"));
  await page.evaluate(() => {
    const footer = document.createElement("footer");
    footer.id = "footer";
    footer.innerHTML = '<ul id="footer-info"><li id="footer-info-copyright">Copyright information</li></ul><ul id="footer-places"><li id="footer-places-privacy">Privacy policy</li></ul>';
    document.body.append(footer);
  });
  await page.addStyleTag({ content: "#footer ul li { font-size: 9px; } #footer-places li { font-size: 13px; line-height: 2; }" });

  await expect(page.locator("#footer-info-copyright")).toHaveCSS("font-size", "12px");
  await expect(page.locator("#footer-places-privacy")).toHaveCSS("font-size", "12px");
  await expect(page.locator("#footer-places-privacy")).toHaveCSS("line-height", "20.4px");
});

test("窄窗口可操作且正文不会超出视口", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openArticle(page);
  await expect(page.locator(".wm-sidebar")).toBeHidden();
  await expect(page.getByRole("searchbox")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const bounds = await page.locator("#firstHeading").boundingBox();
  expect(bounds?.x).toBeGreaterThanOrEqual(20);
});

test("记录表与展开导航适配阅读主题", async ({ page }) => {
  await openArticle(page);
  const record = page.locator(".succession-box");
  const header = record.locator("th");
  const navbox = page.locator(".navbox");
  await navbox.locator(".navbox-inner").evaluate((table) => {
    const row = document.createElement("tr");
    const group = document.createElement("th");
    group.className = "navbox-group";
    group.textContent = "Category";
    group.style.cssText = "border: 2px solid rgb(84, 89, 93); background-color: rgb(221, 221, 255);";
    const list = document.createElement("td");
    list.className = "navbox-list navbox-odd";
    list.textContent = "Related article";
    list.style.cssText = "border: 2px solid rgb(253, 253, 253); padding: 0";
    row.append(group, list);
    table.querySelector("tbody")?.append(row);
    const aboveBelow = document.createElement("td");
    aboveBelow.className = "navbox-abovebelow";
    aboveBelow.style.backgroundColor = "rgb(221, 221, 255)";
    aboveBelow.textContent = "Related categories";
    const finalRow = document.createElement("tr");
    finalRow.append(aboveBelow);
    table.querySelector("tbody")?.append(finalRow);
  });
  await expect(record).toHaveCSS("display", "table");
  expect((await record.boundingBox())?.width).toBeLessThan((await page.locator("#mw-content-text").boundingBox())!.width);
  await expect(record).toHaveCSS("border-radius", "8px");
  await expect(header).toHaveCSS("background-color", "rgb(37, 42, 49)");
  await expect(header).toHaveCSS("border-top-left-radius", "7px");
  await expect(header).toHaveCSS("border-top-right-radius", "7px");
  await expect(navbox).toHaveCSS("border-radius", "8px");
  await expect(navbox).toHaveCSS("overflow", "hidden");
  await expect(navbox).toHaveCSS("background-color", "rgb(28, 31, 36)");
  await expect(navbox.locator(".navbox-title")).toHaveCSS("background-color", "rgb(37, 42, 49)");
  await expect(navbox.locator(".navbox-title")).toHaveCSS("border-top-left-radius", "7px");
  await expect(page.locator(".navbox-group").last()).toHaveCSS("border-top-color", "rgb(52, 58, 67)");
  await expect(page.locator(".navbox-group").last()).toHaveCSS("background-color", "rgb(37, 42, 49)");
  await expect(page.locator(".navbox-group").last()).toHaveCSS("padding", "4px 12px");
  await expect(page.locator(".navbox-list").last()).toHaveCSS("border-left-color", "rgb(52, 58, 67)");
  await expect(page.locator(".navbox-list").last()).toHaveCSS("padding", "4px 12px");
  await expect(page.locator(".navbox-abovebelow").last()).toHaveCSS("background-color", "rgb(37, 42, 49)");
  await page.getByRole("button", { name: "切换明暗主题" }).click();
  await expect(header).toHaveCSS("background-color", "rgb(237, 241, 245)");
  await expect(record).toHaveCSS("border-radius", "8px");
  await expect(navbox).toHaveCSS("background-color", "rgb(255, 255, 255)");
  await expect(navbox.locator(".navbox-title")).toHaveCSS("background-color", "rgb(237, 241, 245)");
  await expect(page.locator(".navbox-group").last()).toHaveCSS("border-top-color", "rgb(220, 226, 233)");
  await expect(page.locator(".navbox-group").last()).toHaveCSS("background-color", "rgb(237, 241, 245)");
  await expect(page.locator(".navbox-list").last()).toHaveCSS("border-left-color", "rgb(220, 226, 233)");
  await expect(page.locator(".navbox-abovebelow").last()).toHaveCSS("background-color", "rgb(237, 241, 245)");
});

test("相邻维护提示之间保留清晰间距", async ({ page }) => {
  await openArticle(page);
  const notices = await page.locator(".mw-parser-output").evaluate((article) => {
    const createNotice = (text: string): HTMLTableElement => {
      const notice = document.createElement("table");
      notice.className = "ambox";
      notice.innerHTML = `<tbody><tr><td>${text}</td></tr></tbody>`;
      return notice;
    };
    const first = createNotice("Sources needed");
    const second = createNotice("Recent event");
    article.prepend(first, second);
    const firstBounds = first.getBoundingClientRect();
    const secondBounds = second.getBoundingClientRect();
    return { gap: secondBounds.top - firstBounds.bottom };
  });
  expect(notices.gap).toBe(12);
});

test("编辑页面不应用阅读布局", async ({ page }) => {
  await openArticle(page, fixture.replace("action-view", "action-edit"));
  await expect(page.locator("body")).not.toHaveClass(/wm-active/);
  await expect(page.locator(".wm-header")).toHaveCount(0);
});

test("开发工具条往返切换时保留阅读位置", async ({ page }) => {
  await openArticle(page);
  const toolbar = page.locator(".wm-dev-toolbar");
  test.skip(!(await toolbar.count()), "requires a development-mode bundle");
  await page.evaluate(() => window.scrollTo(0, 450));
  const initialScroll = await page.evaluate(() => window.scrollY);
  await page.getByRole("button", { name: "查看原版" }).click();
  await expect(page.locator(".vector-header-container")).toBeVisible();
  await page.waitForTimeout(50);
  expect(Math.abs(await page.evaluate(() => window.scrollY) - initialScroll)).toBeLessThanOrEqual(1);
  await expect(page.getByRole("button", { name: "现代阅读" })).toBeEnabled();
  await page.getByRole("button", { name: "现代阅读" }).click();
  await expect(page.locator(".wm-header")).toBeVisible();
  await page.waitForTimeout(50);
  expect(Math.abs(await page.evaluate(() => window.scrollY) - initialScroll)).toBeLessThanOrEqual(1);
  await expect(page.getByRole("button", { name: "查看原版" })).toBeEnabled();
});

test("仅开发构建包含页面视觉工具", async ({ page }) => {
  await openArticle(page);
  const toolbar = page.locator(".wm-dev-toolbar");
  if (await toolbar.count()) {
    await expect(page.getByRole("button", { name: "查看原版" })).toBeVisible();
    await expect(page.getByRole("button", { name: "检查页面" })).toBeVisible();
  } else {
    await expect(toolbar).toHaveCount(0);
    await expect(page.locator(".wm-inspector")).toHaveCount(0);
  }
});

test("内容检查列出新版隐藏的条目元素并支持定位", async ({ page }) => {
  await openArticle(page);
  const toggle = page.getByRole("button", { name: "检查页面" });
  test.skip(!(await toggle.count()), "requires a development-mode bundle");
  await toggle.click();
  await expect(page.locator(".wm-inspector-summary")).toContainText("正文结构检查通过");
  await expect(page.locator(".wm-inspector")).toContainText("原站顶部栏");
  await toggle.click();
  await page.addStyleTag({ content: ".mw-parser-output > p:first-of-type { display: none !important; }" });
  await toggle.click();
  await expect(page.locator(".wm-inspector-summary")).toContainText("1 项需要复核");
  const hidden = page.locator(".wm-inspector-warning.wm-inspector-locator");
  await expect(hidden).toContainText("正文与引用保持原样");
  await hidden.click();
  await expect(page.locator(".mw-parser-output")).toHaveClass(/wm-inspector-highlight/);
});

const localizedPages = [
  {
    language: "zh-CN", search: "搜索维基百科", contents: "本页目录", inspect: "检查页面", header: "原站顶部栏",
    warnings: ["正文文本", "与原版不同", "段落", "页面宽度", "无文本", "加载失败", "需要复核", "原版 / 当前"],
  },
  {
    language: "zh-Hant-HK", search: "搜尋維基百科", contents: "本頁目錄", inspect: "檢查頁面", header: "原站頂部列",
    warnings: ["正文文字", "與原版不同", "段落", "頁面寬度", "無文字", "載入失敗", "需要複核", "原版 / 目前"],
  },
  {
    language: "en-US", search: "Search Wikipedia", contents: "On this page", inspect: "Inspect page", header: "Original header",
    warnings: ["Article text", "Different from original", "Paragraphs", "Page width", "No text", "Failed to load", "Review", "Original / current"],
  },
  {
    language: "fr-FR", search: "Search Wikipedia", contents: "On this page", inspect: "Inspect page", header: "Original header",
    warnings: ["Article text", "Different from original", "Paragraphs", "Page width", "No text", "Failed to load", "Review", "Original / current"],
  },
] as const;

for (const locale of localizedPages) {
  test(`${locale.language} 的插件界面与检查警告使用同一种语言`, async ({ page }) => {
    await openArticle(page, fixture.replace("zh-CN", locale.language));
    await expect(page.getByRole("searchbox")).toHaveAttribute("aria-label", locale.search);
    await expect(page.locator(".wm-sidebar")).toHaveAttribute("aria-label", locale.contents);
    await expect(page.locator("#firstHeading")).toHaveText("测试条目");
    const inspect = page.getByRole("button", { name: locale.inspect });
    if (!(await inspect.count())) return;
    await inspect.click();
    await expect(page.locator(".wm-inspector")).toContainText(locale.header);
    await inspect.click();
    await page.evaluate(() => {
      const article = document.getElementById("mw-content-text");
      if (!article) throw new Error("Missing article fixture");
      const paragraph = document.createElement("p");
      paragraph.textContent = "添加的正文内容不应该被翻译";
      article.append(paragraph);
      const image = article.querySelector("img");
      if (!(image instanceof HTMLImageElement)) throw new Error("Missing image fixture");
      image.hidden = true;
      image.alt = "";
      image.removeAttribute("src");
    });
    await page.addStyleTag({ content: "#mw-content-text::after { content: ''; display: block; width: 2000px; height: 1px; }" });
    await inspect.click();
    const panel = page.locator(".wm-inspector");
    for (const warning of locale.warnings) await expect(panel).toContainText(warning);
    await expect(page.locator("#mw-content-text > p").last()).toHaveText("添加的正文内容不应该被翻译");
  });
}

test("英文检查报告使用正确的单数和复数提示", async ({ page }) => {
  await openArticle(page, fixture.replace("zh-CN", "en"));
  const inspect = page.getByRole("button", { name: "Inspect page" });
  test.skip(!(await inspect.count()), "requires a development-mode bundle");
  await page.addStyleTag({ content: ".mw-parser-output > p:first-of-type { display: none; }" });
  await inspect.click();
  await expect(page.locator(".wm-inspector-summary")).toHaveText("1 item to review");
  await inspect.click();
  await page.addStyleTag({ content: ".infobox { display: none; }" });
  await inspect.click();
  await expect(page.locator(".wm-inspector-summary")).toHaveText("2 items to review");
});

test("开发语言预览即时更新界面和打开的报告，保持文章和阅读状态", async ({ page }) => {
  await openArticle(page);
  const select = page.locator(".wm-language-select");
  test.skip(!(await select.count()), "requires a development-mode bundle");
  const originalArticle = await page.locator("#mw-content-text").innerHTML();
  const search = page.getByRole("searchbox");
  await search.fill("保留输入");
  await page.getByRole("button", { name: "检查页面" }).click();
  await select.selectOption("en");
  await expect(search).toHaveValue("保留输入");
  await expect(page.locator(".wm-breadcrumb")).toHaveText("Encyclopedia / 测试条目");
  await expect(page.locator(".wm-toc-link").first()).toHaveText("Overview");
  await expect(page.getByRole("searchbox")).toHaveAttribute("aria-label", "Search Wikipedia");
  await expect(page.locator(".wm-sidebar")).toHaveAttribute("aria-label", "On this page");
  await expect(page.locator(".wm-inspector-summary")).toHaveText("Article structure looks intact");
  await expect(page.locator(".wm-inspector")).toContainText("Original header");
  await expect(select).toHaveAttribute("aria-label", "Preview language");
  await select.selectOption("zh-TW");
  await expect(page.getByRole("searchbox")).toHaveAttribute("aria-label", "搜尋維基百科");
  await expect(page.locator(".wm-sidebar h2")).toHaveText("本頁目錄");
  await expect(page.locator(".wm-inspector-summary")).toHaveText("正文結構檢查通過");
  await expect(page.locator(".wm-inspector")).toContainText("原站頂部列");
  await page.getByRole("button", { name: "檢視原版" }).click();
  await select.selectOption("en");
  await expect(page.locator("body")).not.toHaveClass(/wm-active/);
  await expect(page.locator(".wm-inspector")).toBeHidden();
  await expect(page.locator(".wm-inspector-toggle")).toHaveAttribute("aria-expanded", "false");
  await expect(page.getByRole("button", { name: "Original view" })).toBeDisabled();
  await page.getByRole("button", { name: "Modern view" }).click();
  await page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())));
  await page.evaluate(() => window.scrollTo(0, 450));
  await select.selectOption("auto");
  await expect(page.getByRole("searchbox")).toHaveAttribute("aria-label", "搜索维基百科");
  await expect(select).toHaveValue("auto");
  await expect(page.locator("body")).toHaveAttribute("data-wm-theme", "dark");
  expect(await page.evaluate(() => window.scrollY)).toBe(450);
  expect(await page.locator("#mw-content-text").innerHTML()).toBe(originalArticle);
});

test("开发语言选择在刷新后保留，自动模式重新跟随页面", async ({ page }) => {
  await openArticle(page);
  const select = page.locator(".wm-language-select");
  test.skip(!(await select.count()), "requires a development-mode bundle");
  await select.selectOption("en");
  await page.getByRole("button", { name: "Toggle color theme" }).click();
  await page.reload();
  await page.addStyleTag({ path: "dist/styles.css" });
  await page.addScriptTag({ path: "dist/content.js" });
  await expect(select).toHaveValue("en");
  await expect(page.getByRole("searchbox")).toHaveAttribute("aria-label", "Search Wikipedia");
  await expect(page.locator("body")).toHaveAttribute("data-wm-theme", "light");
  await page.evaluate(() => document.documentElement.lang = "zh-Hant");
  await select.selectOption("auto");
  await expect(page.getByRole("searchbox")).toHaveAttribute("aria-label", "搜尋維基百科");
});

test("无效预览设置回退自动模式，正式版忽略开发语言设置", async ({ page }) => {
  await openArticle(page);
  const development = await page.locator(".wm-dev-toolbar").count() > 0;
  await page.evaluate((value) => localStorage.setItem("test-development-locale", value), development ? "invalid" : "en");
  await page.reload();
  await page.addStyleTag({ path: "dist/styles.css" });
  await page.addScriptTag({ path: "dist/content.js" });
  await expect(page.getByRole("searchbox")).toHaveAttribute("aria-label", "搜索维基百科");
  if (development) await expect(page.locator(".wm-language-select")).toHaveValue("auto");
  else await expect(page.locator(".wm-language-select")).toHaveCount(0);
});

const articleVariants = [
  { name: "中文人物与信息框", url: "https://zh.wikipedia.org/wiki/测试条目", html: fixture, inspectLabel: "检查页面" },
  {
    name: "英文人物与信息框",
    url: "https://en.wikipedia.org/wiki/Alan_Turing",
    html: fixture.replace("zh-CN", "en").replaceAll("测试条目", "Alan Turing").replaceAll("信息框", "Infobox"),
    inspectLabel: "Inspect page",
  },
  {
    name: "数学公式与引用",
    url: "https://en.wikipedia.org/wiki/Pythagorean_theorem",
    html: fixture.replace("zh-CN", "en").replace("测试条目", "Pythagorean theorem").replace("<p>正文与", "<p><span class=\"mwe-math-element\"><math><mi>a</mi><mo>+</mo><mi>b</mi></math></span> 正文与"),
    inspectLabel: "Inspect page",
  },
  {
    name: "宽表格与大图",
    url: "https://en.wikipedia.org/wiki/List_of_countries_and_dependencies_by_population",
    html: fixture.replace("zh-CN", "en").replace("测试条目", "Population table").replace("min-width:1000px", "min-width:1200px"),
    inspectLabel: "Inspect page",
  },
] as const;

for (const variant of articleVariants) {
  test(`${variant.name} 在不同窗口和主题下保持可读`, async ({ page }) => {
    await openArticle(page, variant.html, variant.url);
    test.skip(!(await page.locator(".wm-dev-toolbar").count()), "requires a development-mode bundle");
    const themeButton = page.getByRole("button", { name: /切换明暗主题|Toggle color theme/ });
    const inspectorButton = page.getByRole("button", { name: variant.inspectLabel });
    for (const viewport of [1440, 900, 390]) {
      await page.setViewportSize({ width: viewport, height: 1000 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      expect(await page.evaluate(() => Math.max(...[...document.querySelectorAll("#mw-content-text img")].map((image) => image.getBoundingClientRect().width), 0) <= document.querySelector("#mw-content-text")!.getBoundingClientRect().width)).toBe(true);
      if (viewport <= 800) await expect(page.locator(".wm-sidebar")).toBeHidden();
      else await expect(page.locator(".wm-sidebar")).toBeVisible();
      if (viewport <= 560) await expect(page.locator(".infobox").first()).toHaveCSS("float", "none");
      if (variant.name === "宽表格与大图" && viewport <= 800) {
        expect(await page.locator(".wikitable").first().evaluate((table) => table.scrollWidth > table.clientWidth)).toBe(true);
      }
      for (const theme of ["dark", "light"] as const) {
        if (await page.locator("body").getAttribute("data-wm-theme") !== theme) await themeButton.click();
        await expect(page.locator("body")).toHaveAttribute("data-wm-theme", theme);
        await inspectorButton.click();
        await expect(page.locator(".wm-inspector-summary")).toContainText(/正文结构检查通过|Article structure looks intact/);
        await expect(page.locator(".wm-inspector-summary")).not.toHaveClass(/is-warning/);
        await expect(page.locator(".wm-inspector-row").filter({ hasText: variant.inspectLabel === "检查页面" ? "章节标题" : "Headings" })).toHaveCount(1);
        await inspectorButton.click();
      }
    }
  });
}
