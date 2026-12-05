import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { languagePreferenceFrom, messagesForLanguage, resolveLocale } from "../src/i18n";

test("页面语言区分简繁体，脚本标记优先，其他语言回退英文", () => {
  const cases = [
    ["zh", "zh-CN"],
    ["zh-CN", "zh-CN"],
    ["zh-SG", "zh-CN"],
    ["zh-MY", "zh-CN"],
    ["zh-Hans", "zh-CN"],
    ["zh-Hans-CN", "zh-CN"],
    ["zh-Hans-TW", "zh-CN"],
    ["zh-TW", "zh-TW"],
    ["zh-HK", "zh-TW"],
    ["zh-MO", "zh-TW"],
    ["zh-Hant", "zh-TW"],
    ["zh-Hant-CN", "zh-TW"],
    ["zh-Hant-HK", "zh-TW"],
    [" ZH_tw ", "zh-TW"],
    ["en-US", "en"],
    ["fr-FR", "en"],
    ["ja", "en"],
    ["", "en"],
  ] as const;
  cases.forEach(([language, expected]) => expect(resolveLocale(language), language).toBe(expected));
});

test("有效手动选择覆盖页面语言，无效存储值回退自动", () => {
  expect(messagesForLanguage("zh-CN", languagePreferenceFrom("en")).search).toBe("Search Wikipedia");
  expect(messagesForLanguage("en", languagePreferenceFrom("zh-TW")).search).toBe("搜尋維基百科");
  expect(messagesForLanguage("zh-Hant", languagePreferenceFrom("zh-CN")).search).toBe("搜索维基百科");
  [undefined, null, "", "fr", 1, {}, "auto"].forEach((value) => {
    expect(languagePreferenceFrom(value)).toBe("auto");
    expect(messagesForLanguage("zh-Hant", languagePreferenceFrom(value)).search).toBe("搜尋維基百科");
  });
});

test("构建后的扩展包含默认及中英文名称和描述", () => {
  const manifest: { name: string; description: string; default_locale: string } = JSON.parse(readFileSync("dist/manifest.json", "utf8"));
  expect(manifest.default_locale).toBe("en");
  const expectedNames = {
    en: "Wikipedia Modern",
    zh_CN: "Wikipedia Modern - 现代维基百科",
    zh_TW: "Wikipedia Modern - 現代維基百科",
  };
  Object.entries(expectedNames).forEach(([locale, name]) => {
    const messages: Record<string, { message: string }> = JSON.parse(readFileSync(`dist/_locales/${locale}/messages.json`, "utf8"));
    expect(messages.extensionName.message).toBe(name);
    [manifest.name, manifest.description].forEach((value) => {
      const key = value.match(/^__MSG_(\w+)__$/)?.[1];
      expect(key).toBeDefined();
      expect(messages[key || ""]?.message.length).toBeGreaterThan(0);
    });
  });
});

test("内容脚本在 document_start 运行并声明匹配资源", () => {
  const manifest: { content_scripts: Array<{ run_at?: string; css: string[]; js: string[] }> } = JSON.parse(readFileSync("dist/manifest.json", "utf8"));
  const [contentScript] = manifest.content_scripts;
  expect(contentScript.run_at).toBe("document_start");
  expect(contentScript.js).toContain("content.js");
  expect(contentScript.css).toContain("styles.css");
});
