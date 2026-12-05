import { en, type Messages } from "./en";
import { zhCN } from "./zh-CN";
import { zhTW } from "./zh-TW";

export type { Messages } from "./en";
export type Locale = "en" | "zh-CN" | "zh-TW";

const dictionaries: Record<Locale, Messages> = { en, "zh-CN": zhCN, "zh-TW": zhTW };

export const resolveLocale = (language: string): Locale => {
  const [base, ...subtags] = language.trim().toLowerCase().replaceAll("_", "-").split("-");
  if (base !== "zh") return "en";
  if (subtags.includes("hant")) return "zh-TW";
  if (subtags.includes("hans")) return "zh-CN";
  return subtags.some((tag) => ["tw", "hk", "mo"].includes(tag)) ? "zh-TW" : "zh-CN";
};

export const messagesForLanguage = (language: string): Messages => dictionaries[resolveLocale(language)];
