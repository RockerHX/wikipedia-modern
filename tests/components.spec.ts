import { expect, test, type Page } from "@playwright/test";

const fixture = `<!doctype html>
<html lang="zh-CN" class="skin-theme-clientpref-day"><head><meta charset="utf-8">
<style>
  .infobox { float: right; border-collapse: collapse; background: #f8f9fa; border: 1px solid #a2a9b1; }
  .infobox-subheader { background: #cddeff; }
  .infobox-subbox { width: 100%; }
  .tright { float: right; }
  .tleft { float: left; }
</style></head>
<body class="ns-0 action-view skin-vector skin-vector-2022">
<div class="mw-page-container"><div class="mw-content-container"><main id="content">
<h1 id="firstHeading">成都市</h1><div id="mw-content-text"><div class="mw-parser-output">
<table class="infobox ib-settlement"><tbody>
  <tr><th colspan="2" class="infobox-above">成都市</th></tr>
  <tr><td colspan="2" class="infobox-subheader">地级市</td></tr>
  <tr><th class="infobox-label">人口</th><td>2140.3 万</td></tr>
  <tr><td colspan="2" class="infobox-subheader" style="background-color:#cddeff">市象征</td></tr>
  <tr><td colspan="2"><span class="notheme" style="background:#00c400;color:#fff">极高</span></td></tr>
  <tr><td colspan="2"><table class="infobox" style="width:22em;font-size:small;line-height:1.5em"><tbody>
    <tr><td colspan="2" class="infobox-subheader" style="background:#b0c4de">汉语名称</td></tr>
    <tr><td colspan="2"><table class="infobox-subbox mw-collapsible"><tbody>
      <tr><th class="infobox-above" style="background:#f9ffbc;font-size:100%"><button aria-expanded="false" onclick="this.setAttribute('aria-expanded',this.getAttribute('aria-expanded')==='false'?'true':'false');document.getElementById('pronunciation').hidden=!document.getElementById('pronunciation').hidden">展开标音</button></th></tr>
      <tr id="pronunciation" hidden><td class="infobox-header" style="background:#dcffc9;color:inherit">Chéngdū</td></tr>
    </tbody></table></td></tr>
  </tbody></table></td></tr>
</tbody></table>
<p>正文、<a href="#source">引用</a>与信息框保持原样。</p><h2 id="history">历史</h2>
<p id="source">参考来源</p>
</div></div></main></div></div></body></html>`;

const openComponents = async (page: Page, html = fixture): Promise<void> => {
  await page.route("https://zh.wikipedia.org/**", (route) => route.fulfill({ body: html, contentType: "text/html" }));
  await page.addInitScript(() => {
    Object.defineProperty(window, "chrome", {
      configurable: true,
      value: { storage: { local: { get: async () => ({ theme: "dark" }), set: async () => {} } } },
    });
  });
  await page.goto("https://zh.wikipedia.org/wiki/成都市");
  await page.addStyleTag({ path: "dist/styles.css" });
  await page.addScriptTag({ path: "dist/content.js" });
  await expect(page.locator("body")).toHaveClass(/wm-active/);
};

const showOriginal = async (page: Page): Promise<void> => {
  const development = page.locator(".wm-dev-original");
  await (await development.count() ? development : page.locator(".wm-original-button")).click();
};

test("城市信息框和嵌套子表跟随主题，保留状态色、折叠与原版样式", async ({ page }) => {
  await openComponents(page);
  const outer = page.locator(".ib-settlement");
  const nested = page.locator(".infobox .infobox");
  const subbox = page.locator(".infobox-subbox");
  const originalMarkup = await outer.innerHTML();
  await expect(outer).toHaveCSS("background-color", "rgb(28, 31, 36)");
  await expect(outer).toHaveCSS("border-collapse", "separate");
  await expect(page.locator(".infobox-subheader").first()).toHaveCSS("background-color", "rgb(37, 42, 49)");
  await expect(page.getByText("市象征", { exact: true })).toHaveCSS("background-color", "rgb(37, 42, 49)");
  for (const table of [nested, subbox]) {
    await expect(table).toHaveCSS("float", "none");
    await expect(table).toHaveCSS("margin-left", "0px");
    await expect(table).toHaveCSS("padding", "0px");
    await expect(table).toHaveCSS("border-top-width", "0px");
  }
  const expand = page.getByRole("button", { name: "展开标音" });
  await expand.click();
  await expect(page.locator("#pronunciation")).toBeVisible();
  await expect(expand).toHaveAttribute("aria-expanded", "true");
  await expand.click();
  await expect(page.locator("#pronunciation")).toBeHidden();
  await page.locator(".wm-theme-button").click();
  await expect(outer).toHaveCSS("background-color", "rgb(255, 255, 255)");
  await expect(page.locator(".infobox-subheader").first()).toHaveCSS("background-color", "rgb(237, 241, 245)");
  await expect(page.locator(".notheme")).toHaveCSS("background-color", "rgb(0, 196, 0)");
  await expect(outer).toHaveJSProperty("innerHTML", originalMarkup);
  await page.setViewportSize({ width: 390, height: 844 });
  const fits = await nested.evaluate((table) => table.getBoundingClientRect().width <= (table.parentElement?.getBoundingClientRect().width ?? 0));
  expect(fits).toBe(true);
  await showOriginal(page);
  await expect(outer).toHaveCSS("border-collapse", "collapse");
  await expect(outer).toHaveCSS("background-color", "rgb(248, 249, 250)");
  await expect(page.getByText("市象征", { exact: true })).toHaveCSS("background-color", "rgb(205, 222, 255)");
  await expect(nested).toHaveAttribute("style", "width:22em;font-size:small;line-height:1.5em");
});

test("城市信息框保留原版方形图片与紧密拼图间距", async ({ page }) => {
  const picture = (index: number, width: number, height: number): string => `<div class="tsingle" style="width:${width + 2}px;max-width:${width + 2}px"><div class="thumbimage" style="height:${height}px;overflow:hidden"><a href="#source"><img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='${width}' height='${height}'/%3E" width="${width}" height="${height}" alt="风光${index}"></a></div></div>`;
  const gallery = `<style>
    .ib-settlement { width:22em; padding:0.2em; }
    .ib-settlement > tbody > tr > :is(th,td) { padding:0.4em 0.6em; }
    .ib-settlement .infobox-above { padding:0.4em 0.6em; text-align:center; }
    .ib-settlement .infobox-full-data { text-align:center; }
    .ib-settlement .thumbinner { margin:auto; padding:3px; background:#f8f9fa; }
    .tmulti .thumbinner { display:flex; flex-direction:column; }
    .tmulti .trow { display:flex; flex-wrap:wrap; width:100%; box-sizing:border-box; }
    .tmulti .tsingle { margin:1px; }
    .tmulti .thumbimage { border:1px solid #c8ccd1; }
    @media (max-width:720px) { .tmulti .thumbinner { width:100%!important; box-sizing:border-box; max-width:none!important; align-items:center; } .tmulti .trow { justify-content:center; } }
  </style><tr><td colspan="2" class="infobox-full-data">
    <div class="thumb tmulti tnone center"><div class="thumbinner" style="width:292px;max-width:292px;border:none">
      <div class="trow">${picture(1, 288, 162)}</div>
      <div class="trow">${picture(2, 142, 94)}${picture(3, 142, 94)}</div>
      <div class="trow">${picture(4, 142, 94)}${picture(5, 142, 94)}</div>
      <div class="trow">${picture(6, 288, 192)}</div>
    </div></div><div class="ib-settlement-caption">成都市风光</div>
  </td></tr>`;
  await openComponents(page, fixture.replace('  <tr><th class="infobox-label">人口</th>', `${gallery}<tr><th class="infobox-label">人口</th>`));
  const outer = page.locator(".ib-settlement");
  const markup = await outer.innerHTML();
  for (const width of [1440, 1024, 390]) {
    await page.setViewportSize({ width, height: 1000 });
    for (const theme of ["dark", "light"]) {
      if (await page.locator("body").getAttribute("data-wm-theme") !== theme) await page.locator(".wm-theme-button").click();
      await expect(outer).toHaveCSS("border-radius", "0px");
      await expect(outer.locator(".infobox-above").first()).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
      for (const img of await outer.locator(".tmulti img").all()) await expect(img).toHaveCSS("border-radius", "0px");
      const geometry = await outer.evaluate(table => {
        const rows = [...table.querySelectorAll(".tmulti .trow")].map(row => [...row.querySelectorAll("img")].map(img => img.getBoundingClientRect()));
        const first = rows[0]![0]!;
        const pair = rows[1]!;
        const last = rows[3]![0]!;
        return {
          counts: rows.map(row => row.length),
          columnGap: pair[1]!.left - pair[0]!.right,
          rowGap: pair[0]!.top - first.bottom,
          pairedTopDifference: Math.abs(pair[0]!.top - pair[1]!.top),
          imageGroupHeight: last.bottom - first.top,
          contained: rows.flat().every(rect => rect.left >= table.getBoundingClientRect().left && rect.right <= table.getBoundingClientRect().right),
        };
      });
      expect(geometry).toMatchObject({ counts: [1, 2, 2, 1], columnGap: 4, rowGap: 4, pairedTopDifference: 0, contained: true });
      expect(geometry.imageGroupHeight).toBeCloseTo(554, 2);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
  }
  await expect(outer).toHaveJSProperty("innerHTML", markup);
  await outer.getByRole("link", { name: "风光1" }).click();
  await expect(page).toHaveURL(/#source$/);
  await showOriginal(page);
  await expect(outer.locator(".thumbimage").first()).toHaveCSS("border-color", "rgb(200, 204, 209)");
});

test("手写数据表跟随主题并局部滚动，保留布局表、状态色和原始属性", async ({ page }) => {
  const tables = `<table id="parks" border="1" cellpadding="2" style="margin:0 0 1em 1em;background:#fff;border:1px #aaa solid;border-collapse:collapse;font-size:90%">
    <tbody><tr><th style="width:200px;background:#f9f9f9">名称</th><th style="background:#f9f9f9">级别</th></tr>
    <tr><td style="min-width:700px"><a href="#source">都江堰森林公园</a></td><td class="notheme" style="background:#ffff00;color:#000">国家级</td></tr></tbody></table>
    <table id="media-layout"><tbody><tr><td><table id="media" border="1" style="background:#fff"><tbody><tr><th style="background:#f9f9f9">报纸</th></tr><tr><td style="min-width:500px">成都日报</td></tr></tbody></table></td><td>原有并排内容</td></tr></tbody></table>
    <table id="layout"><tbody><tr><td>普通布局容器</td></tr></tbody></table>
    <table class="wikitable" id="climate"><tbody><tr><th>气候</th></tr><tr><td class="notheme" style="background:#ff4200;color:#000">31.8</td></tr></tbody></table>
    <table id="excluded-infobox" class="infobox" border="1"><tbody><tr><td><table id="excluded" border="1"><tbody><tr><th>信息框内部表</th></tr></tbody></table></td></tr></tbody></table>`;
  await openComponents(page, fixture.replace('<h2 id="history">', `${tables}<h2 id="history">`));
  const parks = page.locator("#parks");
  const originalMarkup = await parks.evaluate((el) => el.outerHTML);
  await expect(parks).toHaveCSS("background-color", "rgb(28, 31, 36)");
  await expect(parks.locator("th").first()).toHaveCSS("background-color", "rgb(37, 42, 49)");
  await expect(page.locator("#media")).toHaveCSS("display", "block");
  await expect(page.locator("#layout")).toHaveCSS("display", "table");
  await expect(page.locator("#excluded")).toHaveCSS("display", "table");
  await expect(page.locator("#excluded-infobox")).toHaveCSS("display", "table");
  await expect(parks.locator(".notheme")).toHaveCSS("background-color", "rgb(255, 255, 0)");
  await expect(page.locator("#climate .notheme")).toHaveCSS("background-color", "rgb(255, 66, 0)");
  await page.setViewportSize({ width: 390, height: 844 });
  for (const selector of ["#parks", "#media-layout"]) {
    const scrolls = await page.locator(selector).evaluate((table) => {
      table.scrollLeft = 100;
      return table.scrollWidth > table.clientWidth && table.scrollLeft > 0;
    });
    expect(scrolls).toBe(true);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.locator(".wm-theme-button").click();
  await expect(parks).toHaveCSS("background-color", "rgb(255, 255, 255)");
  await expect(parks.locator("th").first()).toHaveCSS("background-color", "rgb(237, 241, 245)");
  await expect(parks).toHaveJSProperty("outerHTML", originalMarkup);
  await showOriginal(page);
  await expect(parks).toHaveCSS("display", "table");
  await expect(parks).toHaveCSS("background-color", "rgb(255, 255, 255)");
  await expect(parks.locator("th").first()).toHaveCSS("background-color", "rgb(249, 249, 249)");
  await expect(page.locator("#media-layout")).toHaveCSS("display", "table");
});

test("传统四列表的表头与内容对齐，夜间名称不受原站白底保护规则压黑", async ({ page }) => {
  const table = `<style>
    html.skin-theme-clientpref-night body.ns-0 .mw-parser-output table[style*="background"] a:not(.mw-selflink) { color: var(--color-base-fixed, #202122); }
  </style><table id="four-columns" border="1" style="background:#fff;border-collapse:collapse"><tbody>
    <tr><th style="width:200px;background:#f9f9f9">名称</th><th style="width:65px;background:#f9f9f9">级别</th><th style="width:200px;background:#f9f9f9">名称</th><th style="width:65px;background:#f9f9f9">级别</th></tr>
    <tr><td><a class="new" href="#source">都江堰森林公园</a></td><td>国家级</td><td><a href="#source">白水河自然保护区</a></td><td>省级</td></tr>
    <tr><td><a href="#source">西岭雪山森林公园</a></td><td>国家级</td><td>数据状态</td><td class="notheme" style="background:#ffff00;color:#000"><a style="color:#000" href="#source">极高</a></td></tr>
  </tbody></table>`;
  await openComponents(page, fixture.replace('<h2 id="history">', `${table}<h2 id="history">`));
  const target = page.locator("#four-columns");
  const markup = await target.evaluate(element => element.outerHTML);
  for (const [theme, normal, missing] of [["dark", "rgb(134, 183, 242)", "rgb(207, 122, 122)"], ["light", "rgb(40, 94, 170)", "rgb(207, 122, 122)"]] as const) {
    if (await page.locator("body").getAttribute("data-wm-theme") !== theme) await page.locator(".wm-theme-button").click();
    await expect(target.locator("a.new")).toHaveCSS("color", missing);
    await expect(target.getByRole("link", { name: "白水河自然保护区" })).toHaveCSS("color", normal);
    await expect(target.locator(".notheme a")).toHaveCSS("color", "rgb(0, 0, 0)");
    for (const cell of await target.locator("tr:first-child th").all()) await expect(cell).toHaveCSS("text-align", "start");
    const offsets = await target.evaluate(element => {
      const rows = [...element.querySelectorAll("tr")];
      return [...rows[0]!.children].map((header, index) => {
        const textLeft = (cell: Element): number => {
          const range = document.createRange();
          range.selectNodeContents(cell);
          return range.getBoundingClientRect().left;
        };
        return Math.abs(textLeft(header) - textLeft(rows[1]!.children[index]!));
      });
    });
    expect(offsets.every(offset => offset <= 1)).toBe(true);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await expect(target).toHaveJSProperty("outerHTML", markup);
  await showOriginal(page);
  await expect(target.locator("th").first()).toHaveCSS("text-align", "center");
});

test("领事机构的银灰状态行适配主题并保留原版状态标记", async ({ page }) => {
  const table = `<style>
    [bgcolor] { color:#333; }
    html.skin-theme-clientpref-night body.ns-0 .mw-parser-output table[style*="background"] a:not(.mw-selflink) { color:#202122; }
  </style><table id="consulates" border="1" style="background:#fff;border-collapse:collapse"><tbody>
    <tr><th>领事机构</th><th>开馆日期</th><th>领区</th><th>办公处</th><th>备注</th></tr>
    <tr><td><a href="#source">阿根廷共和国</a>驻成都总领事馆</td><td>待开馆</td><td>四川、重庆</td><td></td><td>达成协议</td></tr>
    <tr bgcolor="silver"><td><a href="#source">斯里兰卡</a>驻成都领事馆</td><td>2009年12月15日</td><td>四川、重庆</td><td style="min-width:400px">青羊区顺城大街308号冠城广场25楼D座</td><td>暂闭馆<sup class="reference"><a href="#source">[j]</a></sup></td></tr>
    <tr bgcolor="silver"><td><a href="#source">美国</a>驻成都总领事馆</td><td>1985年10月16日</td><td>四川、重庆</td><td>武侯区领事馆路4号</td><td>已闭馆</td></tr>
    <tr class="notheme" bgcolor="silver"><td colspan="5">保留原始配色</td></tr>
    <tr bgcolor="yellow"><td colspan="5">其他状态颜色</td></tr>
  </tbody></table>`;
  await openComponents(page, fixture.replace('<h2 id="history">', `${table}<h2 id="history">`));
  const target = page.locator("#consulates");
  const markup = await target.evaluate(element => element.outerHTML);
  const inactive = target.locator('tr[bgcolor="silver"]:not(.notheme)');
  for (const [theme, background, text, link] of [
    ["dark", "rgb(37, 42, 49)", "rgb(200, 205, 213)", "rgb(134, 183, 242)"],
    ["light", "rgb(237, 241, 245)", "rgb(63, 70, 80)", "rgb(40, 94, 170)"],
  ] as const) {
    if (await page.locator("body").getAttribute("data-wm-theme") !== theme) await page.locator(".wm-theme-button").click();
    for (const row of await inactive.all()) {
      await expect(row).toHaveCSS("background-color", background);
      for (const cell of await row.locator("td").all()) await expect(cell).toHaveCSS("color", text);
      for (const anchor of await row.locator("a").all()) await expect(anchor).toHaveCSS("color", link);
    }
    await expect(target.locator(".notheme")).toHaveCSS("background-color", "rgb(192, 192, 192)");
    await expect(target.locator('[bgcolor="yellow"]')).toHaveCSS("background-color", "rgb(255, 255, 0)");
  }
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await target.evaluate(element => element.scrollWidth > element.clientWidth)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await expect(target).toHaveJSProperty("outerHTML", markup);
  await showOriginal(page);
  for (const row of await inactive.all()) {
    await expect(row).toHaveCSS("background-color", "rgb(192, 192, 192)");
    await expect(row.locator("td").first()).toHaveCSS("color", "rgb(51, 51, 51)");
  }
});

test("传统强调色在所有条目表格中适配日夜主题并保留原色标记", async ({ page }) => {
  const table = `<table class="wikitable" id="techniques"><tbody>
    <tr style="background:#FFEBCD"><td>普通强调</td></tr>
    <tr style="background:#FFFF99"><td>重点强调</td></tr>
    <tr bgcolor="#ff0000"><td>状态色</td></tr>
    <tr><td class="notheme" style="background:#00c400;color:#fff">保留原色</td></tr>
  </tbody></table>`;
  await openComponents(page, fixture.replace('<h2 id="history">', `${table}<h2 id="history">`));
  const ordinary = page.locator("#techniques tr").nth(0).locator("td");
  const highlight = page.locator("#techniques tr").nth(1).locator("td");
  const status = page.locator("#techniques tr").nth(2).locator("td");
  const originalColor = page.locator("#techniques .notheme");
  const colors = [
    ["dark", "linear-gradient(rgba(0, 0, 0, 0.72), rgba(0, 0, 0, 0.72))", "rgb(200, 205, 213)"],
    ["light", "linear-gradient(rgba(255, 255, 255, 0.65), rgba(255, 255, 255, 0.65))", "rgb(63, 70, 80)"],
  ] as const;
  for (const [theme, tint, foreground] of colors) {
    if (await page.locator("body").getAttribute("data-wm-theme") !== theme) await page.locator(".wm-theme-button").click();
    await expect(ordinary).toHaveCSS("background-image", tint);
    await expect(highlight).toHaveCSS("background-image", tint);
    await expect(status).toHaveCSS("background-image", tint);
    await expect(ordinary).toHaveCSS("color", foreground);
    await expect(highlight).toHaveCSS("color", foreground);
    await expect(status).toHaveCSS("color", foreground);
    await expect(originalColor).toHaveCSS("background-color", "rgb(0, 196, 0)");
  }
});

test("真实结构的图片容器保留排列和链接，在窄屏内收缩并恢复原版", async ({ page }) => {
  const image = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='440' height='220'/%3E";
  const img = (label: string, width: number): string => `<a href="#source"><img class="mw-file-element" width="${width}" height="${width / 2}" src="${image}" alt="${label}"></a>`;
  const pictures = `<style>
      figure[typeof~="mw:File/Thumb"] { display: table; float: right; margin: 0.5em 0 1.3em 1.4em; }
      figure.mw-halign-left { float: left; }
      figure > figcaption { display: table-caption; caption-side: bottom; }
      .thumbinner { padding: 3px; border: 1px solid #c8ccd1; background: #f8f9fa; }
      .tmulti .thumbinner { display: flex; flex-direction: column; }
      .tmulti .trow { display: flex; flex-wrap: wrap; width: 100%; box-sizing: border-box; }
      .tmulti .tsingle { margin: 1px; }
      .gallerybox { display: inline-block; vertical-align: top; }
    </style>
    <figure id="modern-thumb" class="mw-halign-left" typeof="mw:File/Thumb">${img("现代图片", 360)}<figcaption>现代图片说明</figcaption></figure>
    <div id="legacy-thumb" class="thumb tright"><div class="thumbinner" style="width:440px">${img("旧式图片", 432)}<div class="thumbcaption">旧式图片说明</div></div></div>
    <div id="tmulti" class="thumb tmulti tnone center"><div class="thumbinner" style="width:292px;max-width:292px;border:none">
      <div class="trow"><div class="tsingle" style="width:290px">${img("组合一", 288)}</div></div>
      <div class="trow"><div class="tsingle" style="width:144px">${img("组合二", 142)}</div><div class="tsingle" style="width:144px">${img("组合三", 142)}</div></div>
      <div class="thumbcaption">组合图片说明</div>
    </div></div>
    <ul id="packed" class="gallery mw-gallery-packed"><li class="gallerybox" style="width:162px"><div class="thumb" style="width:160px">${img("图片集一", 160)}</div><div class="gallerytext">图片集一</div></li><li class="gallerybox" style="width:162px"><div class="thumb" style="width:160px">${img("图片集二", 160)}</div><div class="gallerytext">图片集二</div></li></ul>`;
  await openComponents(page, fixture.replace('<h2 id="history">', `${pictures}<h2 id="history">`));
  const modern = page.locator("#modern-thumb");
  const legacy = page.locator("#legacy-thumb");
  const tmulti = page.locator("#tmulti");
  const packed = page.locator("#packed");
  const originalMarkup = await page.locator(".mw-parser-output").innerHTML();
  await expect(modern).toHaveCSS("float", "left");
  await expect(modern).toHaveCSS("margin-left", "0px");
  await expect(legacy).toHaveCSS("float", "right");
  await expect(modern).toHaveCSS("background-color", "rgb(28, 31, 36)");
  await expect(packed.locator(".thumb").first()).toHaveCSS("background-color", "rgb(28, 31, 36)");
  await expect(tmulti.locator(".trow").nth(1)).toHaveCSS("margin-top", "8px");
  await expect(tmulti.locator(".thumbinner")).toHaveCSS("border-radius", "8px");
  await expect(tmulti.locator(".tsingle img").first()).toHaveCSS("border-radius", "6px");
  const pairedImages = tmulti.locator(".trow").nth(1).locator("img");
  const first = await pairedImages.nth(0).boundingBox();
  const second = await pairedImages.nth(1).boundingBox();
  expect(Math.abs((second?.y ?? 0) - (first?.y ?? 0))).toBeLessThanOrEqual(1);
  expect(second!.x).toBeGreaterThanOrEqual(first!.x + first!.width);
  await expect(packed.locator(".gallerybox").first()).toHaveCSS("display", "inline-block");
  for (const width of [1440, 1024, 390]) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
    for (const [theme, background, caption] of [
      ["dark", "rgb(28, 31, 36)", "rgb(150, 158, 170)"],
      ["light", "rgb(255, 255, 255)", "rgb(112, 121, 133)"],
    ] as const) {
      if (await page.locator("body").getAttribute("data-wm-theme") !== theme) await page.locator(".wm-theme-button").click();
      await expect(modern).toHaveCSS("background-color", background);
      for (const selector of ["#modern-thumb figcaption", "#legacy-thumb .thumbcaption", "#packed .gallerytext"]) {
        await expect(page.locator(selector).first()).toHaveCSS("color", caption);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
  }
  await expect(modern).toHaveCSS("float", "none");
  await expect(legacy).toHaveCSS("float", "none");
  await expect(modern.locator("img")).toHaveJSProperty("naturalWidth", 440);
  await modern.getByRole("link").click();
  await expect(page).toHaveURL(/#source$/);
  await expect(page.locator(".mw-parser-output")).toHaveJSProperty("innerHTML", originalMarkup);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await showOriginal(page);
  await expect(modern).toHaveCSS("float", "left");
  await expect(packed.locator(".thumb").first()).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect(legacy.locator(".thumbinner")).toHaveCSS("width", "440px");
});

test("辅助模板保留维护状态、引用与嵌套导航交互并恢复原版", async ({ page }) => {
  const auxiliaries = `<style>
    .ambox { border: 1px solid #a2a9b1; border-left: 10px solid #36c; background: #fbfbfb; }
    .ambox-content { border-inline-start-color: #f28500; }
    .ambox-style { border-inline-start-color: #fc3; }
    html.skin-theme-clientpref-night .ambox { background: transparent !important; border-inline-start-color: #54595d; }
    html.skin-theme-clientpref-night :is(.ambox-content, .ambox-style) { border-inline-start-color: #54595d; }
    .tmbox { border: 1px solid #a2a9b1; border-left: 10px solid #b32424; background: #f8f9fa; }
    .navbox-inner, .navbox-subgroup { width: 100%; border-spacing: 0; }
    .navbox-title { background: #ccf; }
    .navbox-group { background: #ddf; }
    .catlinks { background: #f8f9fa; }
    .mw-parser-output .hatnote { margin: 0.8em 0; background: #eee !important; color: #202122; padding: 0 0.5em; font-size: 0.8em; }
    </style>
    <div class="hatnote">主条目：<a href="#source">成都平原</a></div>
    <div class="dablink">关于其他用法，请见<a href="#source">成都 (消歧义)</a>。</div>
    <table id="maintenance" class="metadata ambox ambox-content"><tbody><tr><td><span role="img" aria-label="需要来源">⚠</span></td><td>本条目需要更多<a href="#source">可靠来源</a>。</td></tr></tbody></table>
    <table id="warning" class="tmbox"><tbody><tr><td>争议内容提示</td></tr></tbody></table>
    <table id="style-notice" class="ambox ambox-style"><tbody><tr><td>格式需要改善</td></tr></tbody></table>
    <p>参考内容<sup class="reference" id="cite_ref-test"><a href="#cite_note-test">[1]</a></sup></p>
    <div class="reflist"><ol class="references"><li id="cite_note-test"><span class="mw-cite-backlink"><a href="#cite_ref-test">↑</a></span>来源说明</li></ol></div>
    <div id="nested-navigation" class="navbox"><table class="navbox-inner mw-collapsible"><tbody>
      <tr><th class="navbox-title"><button aria-expanded="false" onclick="this.setAttribute('aria-expanded',this.getAttribute('aria-expanded')==='false'?'true':'false');document.getElementById('nav-details').hidden=!document.getElementById('nav-details').hidden">展开相关条目</button></th></tr>
      <tr id="nav-details" hidden><td class="navbox-list"><table class="navbox-subgroup"><tbody><tr><th class="navbox-group">城市</th><td class="navbox-list"><a href="#source">重庆</a></td></tr></tbody></table></td></tr>
    </tbody></table></div>
    <div class="catlinks"><a href="#source">分类</a>：<a href="#source">四川城市</a></div>`;
  await openComponents(page, fixture.replace('<h2 id="history">', `${auxiliaries}<h2 id="history">`));
  const article = page.locator(".mw-parser-output");
  const originalMarkup = await article.innerHTML();
  for (const [theme, background] of [["dark", "rgb(28, 31, 36)"], ["light", "rgb(255, 255, 255)"]] as const) {
    if (await page.locator("body").getAttribute("data-wm-theme") !== theme) await page.locator(".wm-theme-button").click();
    await expect(page.locator("#maintenance")).toHaveCSS("border-left-width", "4px");
    await expect(page.locator("#maintenance")).toHaveCSS("border-collapse", "separate");
    await expect(page.locator("#maintenance td").last()).toHaveCSS("padding", "10px 12px");
    await expect(page.locator("#maintenance")).toHaveCSS("border-left-color", "rgb(242, 133, 0)");
    await expect(page.locator("#warning")).toHaveCSS("border-left-color", "rgb(179, 36, 36)");
    await expect(page.locator("#style-notice")).toHaveCSS("border-left-color", "rgb(255, 204, 51)");
    await expect(page.getByRole("img", { name: "需要来源" })).toBeVisible();
    for (const selector of ["#maintenance", "#warning", ".catlinks"]) await expect(page.locator(selector)).toHaveCSS("background-color", background);
    for (const selector of [".hatnote", ".dablink"]) {
      await expect(page.locator(selector)).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
      await expect(page.locator(selector)).toHaveCSS("padding", "0px");
      await expect(page.locator(selector)).toHaveCSS("border-width", "0px");
      await expect(page.locator(selector)).toHaveCSS("border-radius", "0px");
      await expect(page.locator(selector)).toHaveCSS("font-size", "13px");
      await expect(page.locator(selector)).toHaveCSS("line-height", "22.1px");
    }
    await page.locator(".reference a").click();
    await expect(page).toHaveURL(/#cite_note-test$/);
    await page.locator(".mw-cite-backlink a").click();
    await expect(page).toHaveURL(/#cite_ref-test$/);
    const expand = page.getByRole("button", { name: "展开相关条目" });
    await expand.click();
    await expect(page.locator("#nav-details")).toBeVisible();
    await expect(page.locator(".navbox-subgroup")).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    await page.locator("#nav-details a").click();
    await expect(page).toHaveURL(/#source$/);
    await expand.click();
  }
  await expect(article).toHaveJSProperty("innerHTML", originalMarkup);
  await showOriginal(page);
  await expect(page.locator("#maintenance")).toHaveCSS("background-color", "rgb(251, 251, 251)");
  await expect(page.locator("#maintenance")).toHaveCSS("border-left-color", "rgb(242, 133, 0)");
  await expect(page.locator("#maintenance")).toHaveCSS("border-left-width", "10px");
  await expect(page.locator(".hatnote")).toHaveCSS("background-color", "rgb(238, 238, 238)");
  await expect(page.locator(".catlinks")).toHaveCSS("background-color", "rgb(248, 249, 250)");
});

test("真实章节标题只显示一条分隔线，主条目在深浅主题下无底色和边框", async ({ page }) => {
  const section = `<style>
    .mw-heading2 { display: flow-root; padding: 0.5em 0 0.17em; border-bottom: 1px solid #a2a9b1; }
    .mw-heading2 h2 { display: inline; }
    .mw-parser-output .hatnote { padding-left: 2em; margin: 0.8em 0; }
    html.skin-theme-clientpref-night .mw-parser-output .hatnote { background: #202127 !important; }
  </style>
  <div class="mw-heading mw-heading2"><h2 id="history">历史</h2><span class="mw-editsection">[编辑]</span></div>
  <link rel="mw-deduplicated-inline-style" href="mw-data:TemplateStyles:test">
  <div role="note" class="hatnote navigation-not-searchable" id="main-article">主条目：<a href="#source">成都历史</a></div>`;
  const html = fixture.replace('<h2 id="history">历史</h2>', section).replace(
    '<table class="infobox ib-settlement">', '<table hidden class="infobox ib-settlement">',
  );
  await openComponents(page, html);
  const article = page.locator(".mw-parser-output");
  const original = await article.innerHTML();
  const heading = page.locator(".mw-heading2");
  const note = page.locator("#main-article");
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 1000 });
    for (const theme of ["dark", "light"] as const) {
      if (await page.locator("body").getAttribute("data-wm-theme") !== theme) await page.locator(".wm-theme-button").click();
      await expect(heading).toHaveCSS("border-bottom-width", "1px");
      await expect(page.locator("#history")).toHaveCSS("border-bottom-width", "0px");
      await expect(note).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
      await expect(note).toHaveCSS("border-width", "0px");
      await expect(note).toHaveCSS("padding", "0px");
      const geometry = await note.evaluate(element => {
        const heading = document.querySelector(".mw-heading2")!.getBoundingClientRect();
        const note = element.getBoundingClientRect();
        return { gap: note.top - heading.bottom, offset: note.left - heading.left, height: note.height };
      });
      expect(geometry.gap).toBeCloseTo(16, 0);
      expect(geometry.offset).toBe(0);
      expect(geometry.height).toBeLessThan(26);
      await note.locator("a").click();
      await expect(page).toHaveURL(/#source$/);
    }
  }
  await expect(article).toHaveJSProperty("innerHTML", original);
  await showOriginal(page);
  await expect(page.locator("#history")).toHaveCSS("display", "inline");
  await expect(heading).toHaveCSS("padding", "8px 0px 2.72px");
});

test("消歧义提示条图标垂直居中，主标题与正文保留原有层级", async ({ page }) => {
  const titleAndNote = `<style>
    html.skin-theme-clientpref-night .hatnote { background: #202127 !important; }
  </style>
  <header class="vector-page-titlebar"><h1 id="firstHeading">成都市</h1></header>`;
  const note = `<div role="note" class="hatnote"><span class="hatnote-notice-img"><img alt="" width="25" height="19" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='25' height='19'%3E%3Crect width='25' height='19' fill='%23515bc4'/%3E%3C/svg%3E"></span>“蓉”重定向至此。关于一种植物，请见<a href="#source">芙蓉</a>。补充文字用于检查窄屏下提示内容的自然换行。</div>`;
  const html = fixture
    .replace('<h1 id="firstHeading">成都市</h1>', titleAndNote)
    .replace('<div class="mw-parser-output">', `<div class="mw-parser-output">${note}`);
  await openComponents(page, html);
  const titlebar = page.locator(".vector-page-titlebar");
  const title = page.locator("#firstHeading");
  const noteElement = page.locator(".hatnote");
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 1000 });
    for (const theme of ["dark", "light"] as const) {
      if (await page.locator("body").getAttribute("data-wm-theme") !== theme) await page.locator(".wm-theme-button").click();
      await expect(title).toHaveCSS("font-size", width < 800 ? "29px" : "40px");
      await expect(titlebar).toHaveCSS("border-bottom-width", "1px");
      await expect(titlebar).toHaveCSS("padding-bottom", "10px");
      await expect(noteElement).not.toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
      await expect(noteElement).toHaveCSS("padding", "9px 14px 9px 54px");
      await expect(noteElement).toHaveCSS("border-left-width", "4px");
      await expect(noteElement).toHaveCSS("border-radius", "0px");
      await expect(noteElement.locator("img")).toBeVisible();
      const geometry = await noteElement.evaluate(element => {
        const titlebar = document.querySelector(".vector-page-titlebar")!.getBoundingClientRect();
        const note = element.getBoundingClientRect();
        const icon = element.querySelector(".hatnote-notice-img")!.getBoundingClientRect();
        return {
          titleGap: note.top - titlebar.bottom,
          noteHeight: note.height,
          iconCenterOffset: Math.abs((icon.top + icon.height / 2) - (note.top + note.height / 2)),
          right: note.right,
          viewportWidth: window.innerWidth,
        };
      });
      expect(geometry.titleGap).toBeGreaterThanOrEqual(26);
      expect(geometry.titleGap).toBeLessThanOrEqual(34);
      expect(geometry.noteHeight).toBeGreaterThan(42);
      expect(geometry.iconCenterOffset).toBeLessThanOrEqual(1);
      expect(geometry.right).toBeLessThanOrEqual(geometry.viewportWidth);
    }
  }
});

test("RTL 阅读界面将侧栏、目录缩进和提示卡片强调线置于阅读方向", async ({ page }) => {
  const rtlHtml = fixture.replace('<html lang="zh-CN"', '<html lang="ar" dir="rtl"');
  const html = rtlHtml.replace('<h2 id="history">历史</h2>', '<div role="note" class="hatnote"><span class="hatnote-notice-img"></span>تنبيه</div><h2 id="history">历史</h2><h3 id="subsection">فرع</h3>');
  await openComponents(page, html);
  const sidebar = page.locator(".wm-sidebar");
  const headingLink = sidebar.locator('.wm-toc-link[data-level="h3"]');
  const note = page.locator(".hatnote");
  await expect(sidebar).toHaveCSS("right", "0px");
  await expect(headingLink).toHaveCSS("padding-right", "24px");
  await expect(headingLink).toHaveCSS("padding-left", "12px");
  await expect(note).toHaveCSS("padding-right", "54px");
  await expect(note).toHaveCSS("padding-left", "14px");
  await expect(note).toHaveCSS("border-right-width", "4px");
  await expect(note).toHaveCSS("border-left-width", "1px");
  await expect(page.locator(".mw-page-container")).toHaveCSS("margin-right", "232px");
  await showOriginal(page);
  await expect(page.locator(".wm-header")).toBeHidden();
  await expect(page.locator(".mw-page-container")).toHaveCSS("margin", "0px");
});
