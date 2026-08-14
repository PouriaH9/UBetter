"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { useCallback, useEffect, useMemo, useState } from "react";

import { IconProducts, IconSearch } from "@/components/admin/icons";
import {
  AC,
  ADMIN_EASE,
  AdminTable,
  Badge,
  EmptyState,
  ErrorNote,
  PageHeader,
  PageLoader,
  Spinner,
  titleCase,
  type BadgeTone,
} from "@/components/admin/ui";
import { useAdminI18n } from "@/lib/admin-i18n";
import { adminSdk, deleteAdminProduct, formatIRR } from "@/lib/medusa-admin";

type ProductRow = {
  id: string;
  title?: string;
  handle?: string;
  status?: string;
  thumbnail?: string | null;
  metadata?: Record<string, unknown> | null;
  variants?: {
    id: string;
    prices?: { currency_code?: string; amount?: number }[];
  }[];
};

function statusTone(status?: string): BadgeTone {
  if (status === "published") return "lime";
  if (status === "draft") return "amber";
  if (status === "rejected") return "red";
  return "neutral";
}

function firstIrrPrice(p: ProductRow): number | undefined {
  for (const v of p.variants ?? []) {
    const price = v.prices?.find((pr) => pr.currency_code === "irr");
    if (price?.amount != null) return price.amount;
  }
  return undefined;
}

export default function AdminProductsPage() {
  const router = useRouter();
  const { t, locale } = useAdminI18n();
  const [products, setProducts] = useState<ProductRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadProducts = useCallback(() => {
    return adminSdk.admin.product
      .list({
        limit: 100,
        order: "title",
        fields: "id,title,handle,status,thumbnail,metadata,*variants,*variants.prices",
      })
      .then((res) => setProducts(res.products as unknown as ProductRow[]))
      .catch((e) => setError(e?.message ?? t("prod.loadError")));
  }, [t]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  async function handleDelete(e: React.MouseEvent, p: ProductRow) {
    e.stopPropagation();
    if (deletingId) return;
    if (!window.confirm(t("prod.deleteConfirm"))) return;
    setDeletingId(p.id);
    setError(null);
    try {
      await deleteAdminProduct(p.id, p.metadata?.legacy_product_num as number | undefined);
      await loadProducts();
    } catch (err) {
      setError((err as Error)?.message ?? t("prod.deleteFail"));
    } finally {
      setDeletingId(null);
    }
  }

  const filtered = useMemo(() => {
    if (!products) return [];
    const q = query.trim().toLowerCase();
    if (!q) return products;
    return products.filter((p) =>
      [p.title, p.handle, String(p.metadata?.legacy_product_num ?? "")]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q))
    );
  }, [products, query]);

  if (error) return <ErrorNote message={error} />;

  return (
    <div>
      <PageHeader
        title={t("prod.title")}
        sub={t("prod.sub")}
        actions={
          <Link href="/admin/products/new" className="admin-btn-accent !px-4 !py-2 text-[13px]">
            + {t("prod.add")}
          </Link>
        }
      />

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.05, ease: ADMIN_EASE }}
        className="mb-4 flex items-center"
      >
        <div className="relative w-full sm:w-72">
          <IconSearch
            size={14}
            className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2"
            style={{ color: AC.text3 }}
          />
          <input
            className="admin-input !py-2 !ps-9 text-[13px]"
            placeholder={t("prod.searchPh")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </motion.div>

      {!products ? (
        <PageLoader label={t("prod.loading")} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<IconProducts size={28} />}
          title={query ? t("prod.emptyFilter") : t("prod.empty")}
          sub={query ? t("prod.emptyFilterSub") : t("prod.emptySub")}
        />
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.1, ease: ADMIN_EASE }}
        >
          <AdminTable
            head={[
              t("prod.col.product"),
              t("prod.col.num"),
              t("prod.col.variants"),
              t("prod.col.price"),
              t("prod.col.status"),
              "",
            ]}
            minWidth={760}
          >
            {filtered.map((p) => (
              <tr
                key={p.id}
                className="admin-row cursor-pointer"
                style={{ borderTop: `1px solid ${AC.divider}` }}
                onClick={() => router.push(`/admin/products/${p.id}`)}
              >
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div
                      className="h-10 w-10 shrink-0 overflow-hidden rounded-lg"
                      style={{ background: AC.imgAreaBg, border: `1px solid ${AC.cardBorder}` }}
                    >
                      {p.thumbnail && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={p.thumbnail} alt="" className="h-full w-full object-contain" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="truncate font-medium" style={{ color: AC.text1 }}>
                        {p.title}
                      </div>
                      <div className="mt-0.5 truncate text-[11.5px]" style={{ color: AC.text4 }} dir="ltr">
                        /{p.handle}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 tabular-nums" style={{ color: AC.text3 }} dir="ltr">
                  {p.metadata?.legacy_product_num != null ? `#${p.metadata.legacy_product_num}` : "—"}
                </td>
                <td className="px-4 py-3 tabular-nums" style={{ color: AC.text2 }}>
                  {p.variants?.length ?? 0}
                </td>
                <td className="px-4 py-3 font-medium tabular-nums" style={{ color: AC.text1 }} dir="ltr">
                  {firstIrrPrice(p) ? formatIRR(firstIrrPrice(p), locale) : t("prod.callForOrder")}
                </td>
                <td className="px-4 py-3">
                  <Badge tone={statusTone(p.status)}>
                    {p.status === "published" || p.status === "draft"
                      ? t(`status.${p.status}`)
                      : titleCase(p.status)}
                  </Badge>
                </td>
                <td className="px-4 py-3 text-end">
                  <div className="flex items-center justify-end gap-2">
                    <button
                      className="rounded-lg px-2.5 py-1.5 text-[12px] font-medium"
                      style={{ color: AC.text2, border: `1px solid ${AC.cardBorder}` }}
                      onClick={(e) => {
                        e.stopPropagation();
                        router.push(`/admin/products/${p.id}`);
                      }}
                    >
                      {t("prod.edit")}
                    </button>
                    <button
                    className="rounded-lg px-2.5 py-1.5 text-[12px] font-medium transition-colors"
                    style={{ color: "#f87171", border: "1px solid rgba(248,113,113,0.25)" }}
                    disabled={deletingId === p.id}
                    onClick={(e) => handleDelete(e, p)}
                    aria-label={t("prod.delete")}
                  >
                    {deletingId === p.id ? <Spinner size={12} /> : t("common.delete")}
                  </button>
                  </div>
                </td>
              </tr>
            ))}
          </AdminTable>
          <p className="mt-3 text-[12px]" style={{ color: AC.text4 }}>
            {t(filtered.length === 1 ? "prod.count_one" : "prod.count_other", { n: filtered.length })}
          </p>
        </motion.div>
      )}
    </div>
  );
}
