import type { Locale } from "@/i18n/config";
import type { T } from "@/data/product-categories";

/** Storefront languages that can have their own product copy. */
export const STORE_LOCALES = ["fa", "en", "zh", "de"] as const;
export type StoreLocale = (typeof STORE_LOCALES)[number];

export const STORE_LOCALE_META: Record<
  StoreLocale,
  { label: string; short: string; dir: "rtl" | "ltr" }
> = {
  fa: { label: "فارسی", short: "FA", dir: "rtl" },
  en: { label: "English", short: "EN", dir: "ltr" },
  zh: { label: "中文", short: "ZH", dir: "ltr" },
  de: { label: "Deutsch", short: "DE", dir: "ltr" },
};

export type LocaleCopy = {
  title: string;
  description: string;
  category: string;
  features: string;
  applications: string;
};

export type CopyByLocale = Record<StoreLocale, LocaleCopy>;

export const COPY_META_KEYS = STORE_LOCALES.flatMap((l) => [
  `title_${l}`,
  `description_${l}`,
  `category_${l}`,
  `features_${l}`,
  `applications_${l}`,
]);

const DEFAULT_CATEGORY: Record<StoreLocale, string> = {
  fa: "سایر محصولات",
  en: "Other Products",
  zh: "其他产品",
  de: "Weitere Produkte",
};

export function emptyLocaleCopy(locale: StoreLocale): LocaleCopy {
  return {
    title: "",
    description: "",
    category: DEFAULT_CATEGORY[locale],
    features: "",
    applications: "",
  };
}

export function emptyCopyByLocale(): CopyByLocale {
  return {
    fa: emptyLocaleCopy("fa"),
    en: emptyLocaleCopy("en"),
    zh: emptyLocaleCopy("zh"),
    de: emptyLocaleCopy("de"),
  };
}

function metaStr(meta: Record<string, unknown> | null | undefined, key: string): string {
  const v = meta?.[key];
  return typeof v === "string" ? v : "";
}

function linesFromMeta(value: unknown): string {
  if (Array.isArray(value)) return value.map(String).join("\n");
  if (typeof value !== "string") return "";
  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) return parsed.map(String).join("\n");
  } catch {
    return value;
  }
  return value;
}

export function splitLines(value: string): string[] {
  return value.split("\n").map((s) => s.trim()).filter(Boolean);
}

export function copyFromMetadata(
  meta: Record<string, unknown> | null | undefined,
  fallback?: { title?: string; description?: string | null }
): CopyByLocale {
  const copy = emptyCopyByLocale();
  for (const locale of STORE_LOCALES) {
    copy[locale] = {
      title: metaStr(meta, `title_${locale}`),
      description: metaStr(meta, `description_${locale}`),
      category: metaStr(meta, `category_${locale}`) || DEFAULT_CATEGORY[locale],
      features: linesFromMeta(meta?.[`features_${locale}`]),
      applications: linesFromMeta(meta?.[`applications_${locale}`]),
    };
  }
  if (!copy.fa.title && fallback?.title) copy.fa.title = fallback.title;
  if (!copy.fa.description && fallback?.description) copy.fa.description = fallback.description;
  return copy;
}

export function copyToMetadata(copy: CopyByLocale): Record<string, string> {
  const out: Record<string, string> = {};
  for (const locale of STORE_LOCALES) {
    const c = copy[locale];
    out[`title_${locale}`] = c.title.trim();
    out[`description_${locale}`] = c.description.trim();
    out[`category_${locale}`] = c.category.trim() || DEFAULT_CATEGORY[locale];
    out[`features_${locale}`] = JSON.stringify(splitLines(c.features));
    out[`applications_${locale}`] = JSON.stringify(splitLines(c.applications));
  }
  return out;
}

export function firstFilledTitle(copy: CopyByLocale): string {
  return (
    copy.fa.title.trim() ||
    copy.en.title.trim() ||
    copy.zh.title.trim() ||
    copy.de.title.trim()
  );
}

export function firstFilledDescription(copy: CopyByLocale): string {
  return (
    copy.fa.description.trim() ||
    copy.en.description.trim() ||
    copy.zh.description.trim() ||
    copy.de.description.trim()
  );
}

export function parseList(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(String).filter(Boolean);
  if (typeof value !== "string" || !value.trim()) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.map(String).filter(Boolean) : [];
  } catch {
    return value.split("\n").map((s) => s.trim()).filter(Boolean);
  }
}

export function zipLocalized(lists: Record<StoreLocale, string[]>): T[] {
  const len = Math.max(...STORE_LOCALES.map((l) => lists[l].length), 0);
  const out: T[] = [];
  for (let i = 0; i < len; i++) {
    const fa = lists.fa[i] || lists.en[i] || "";
    const en = lists.en[i] || lists.fa[i] || "";
    const zh = lists.zh[i] || undefined;
    const de = lists.de[i] || undefined;
    if (!fa && !en && !zh && !de) continue;
    out.push({ fa, en, zh, de });
  }
  return out;
}

export function localizedFromMeta(
  meta: Record<string, unknown> | undefined,
  key: "title" | "description" | "category",
  fallback: T
): T {
  const fa = metaStr(meta, `${key}_fa`) || fallback.fa;
  const en = metaStr(meta, `${key}_en`) || fallback.en;
  const zh = metaStr(meta, `${key}_zh`) || fallback.zh;
  const de = metaStr(meta, `${key}_de`) || fallback.de;
  return { fa, en, zh, de };
}

/** Pick the best string for a storefront locale. */
export function pickLocaleText(text: T, locale: Locale): string {
  if (locale === "fa") return text.fa || text.en || text.de || text.zh || "";
  if (locale === "zh") return text.zh || text.en || text.fa || "";
  if (locale === "de") return text.de || text.en || text.fa || "";
  return text.en || text.fa || text.de || text.zh || "";
}
