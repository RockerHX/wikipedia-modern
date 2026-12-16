import { en, enDevelopment, type DevelopmentMessages, type Messages } from "./en";
import { zhCN, zhCNDevelopment } from "./zh-CN";
import { zhTW, zhTWDevelopment } from "./zh-TW";

export type { DevelopmentMessages, Messages } from "./en";

export const previewLanguages = [
  ["zh-CN", "简体中文"],
  ["zh-TW", "繁體中文"],
  ["en", "English"],
] as const;
export type Locale = typeof previewLanguages[number][0];
export type LanguagePreference = "auto" | Locale;

const dictionaries: Record<Locale, Messages> = { en, "zh-CN": zhCN, "zh-TW": zhTW };
const developmentDictionaries: Record<Locale, DevelopmentMessages> = {
  en: enDevelopment, "zh-CN": zhCNDevelopment, "zh-TW": zhTWDevelopment,
};

export const resolveLocale = (language: string, preference: LanguagePreference = "auto"): Locale => {
  if (preference !== "auto") return preference;
  const [base, ...subtags] = language.trim().toLowerCase().replaceAll("_", "-").split("-");
  if (base !== "zh") return "en";
  if (subtags.includes("hant")) return "zh-TW";
  if (subtags.includes("hans")) return "zh-CN";
  return subtags.some((tag) => ["tw", "hk", "mo"].includes(tag)) ? "zh-TW" : "zh-CN";
};

export const languagePreferenceFrom = (value: unknown): LanguagePreference =>
  previewLanguages.find(([locale]) => locale === value)?.[0] ?? "auto";

export const messagesForLanguage = (language: string, preference: LanguagePreference = "auto"): Messages =>
  dictionaries[resolveLocale(language, preference)];

export const developmentMessagesForLanguage = (language: string, preference: LanguagePreference): DevelopmentMessages =>
  developmentDictionaries[resolveLocale(language, preference)];
