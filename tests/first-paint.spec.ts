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
  await expect(page.locator("body")).toHaveClass(/wm-active/);
  await expect(page.locator("html")).not.toHaveClass(/wm-pending/);
  await expect(page.locator("body")).toHaveCSS("visibility", "visible");
  await expect(page.locator(".wm-header")).toBeVisible();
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
});
