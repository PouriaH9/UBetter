"use client";

import { useState } from "react";

import { useAdminI18n } from "@/lib/admin-i18n";
import {
  STORE_LOCALE_META,
  STORE_LOCALES,
  type CopyByLocale,
  type LocaleCopy,
  type StoreLocale,
} from "@/lib/product-i18n";
import { AC, SectionLabel } from "./ui";

function localeHasCopy(copy: LocaleCopy): boolean {
  return Boolean(
    copy.title.trim() ||
      copy.description.trim() ||
      copy.features.trim() ||
      copy.applications.trim()
  );
}

export function ProductLocaleCopyEditor({
  value,
  onChange,
}: {
  value: CopyByLocale;
  onChange: (next: CopyByLocale) => void;
}) {
  const { t } = useAdminI18n();
  const [active, setActive] = useState<StoreLocale>("fa");
  const copy = value[active];
  const meta = STORE_LOCALE_META[active];

  function patch(partial: Partial<LocaleCopy>) {
    onChange({ ...value, [active]: { ...copy, ...partial } });
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <SectionLabel>{t("prod.i18n.copy")}</SectionLabel>
        <div
          className="flex flex-wrap items-center gap-0.5 rounded-lg p-0.5"
          style={{ background: AC.chipBg, border: `1px solid ${AC.cardBorder}` }}
        >
          {STORE_LOCALES.map((locale) => {
            const selected = active === locale;
            const filled = localeHasCopy(value[locale]);
            return (
              <button
                key={locale}
                type="button"
                onClick={() => setActive(locale)}
                className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors"
                style={{
                  color: selected ? AC.accentFg : AC.text3,
                  background: selected ? AC.accent : "transparent",
                }}
              >
                {STORE_LOCALE_META[locale].short}
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{
                    background: filled ? (selected ? AC.accentFg : AC.accent) : selected ? "rgba(255,255,255,0.35)" : AC.text4,
                  }}
                />
              </button>
            );
          })}
        </div>
      </div>
      <p className="mt-2 text-[11.5px] leading-relaxed" style={{ color: AC.text4 }}>
        {t("prod.i18n.hint")}
      </p>

      <div className="mt-4 flex flex-col gap-4" dir={meta.dir} lang={active}>
        <label className="flex flex-col gap-1">
          <SectionLabel>
            {t("prod.basics.name")} · {meta.label}
          </SectionLabel>
          <input
            className="admin-input mt-1"
            placeholder={t("prod.new.namePh")}
            value={copy.title}
            onChange={(e) => patch({ title: e.target.value })}
            dir={meta.dir}
          />
        </label>

        <label className="flex flex-col gap-1">
          <SectionLabel>
            {t("prod.basics.desc")} · {meta.label}
          </SectionLabel>
          <textarea
            className="admin-input mt-1 min-h-[110px]"
            placeholder={t("prod.new.descPh")}
            value={copy.description}
            onChange={(e) => patch({ description: e.target.value })}
            dir={meta.dir}
          />
        </label>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1 sm:col-span-2">
            <SectionLabel>{t("enq.col.category")}</SectionLabel>
            <input
              className="admin-input mt-1"
              value={copy.category}
              onChange={(e) => patch({ category: e.target.value })}
              dir={meta.dir}
            />
          </label>
          <label className="flex flex-col gap-1">
            <SectionLabel>{t("prod.features")}</SectionLabel>
            <textarea
              className="admin-input mt-1 min-h-[90px]"
              placeholder={t("prod.listHint")}
              value={copy.features}
              onChange={(e) => patch({ features: e.target.value })}
              dir={meta.dir}
            />
          </label>
          <label className="flex flex-col gap-1">
            <SectionLabel>{t("prod.applications")}</SectionLabel>
            <textarea
              className="admin-input mt-1 min-h-[90px]"
              placeholder={t("prod.listHint")}
              value={copy.applications}
              onChange={(e) => patch({ applications: e.target.value })}
              dir={meta.dir}
            />
          </label>
        </div>
      </div>
    </div>
  );
}
