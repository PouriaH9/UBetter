"use client";

import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";

import { IconEnquiries, IconSearch } from "@/components/admin/icons";
import {
  AC,
  ADMIN_EASE,
  AdminTable,
  EmptyState,
  EnquiryStatusBadge,
  ErrorNote,
  PageHeader,
  PageLoader,
} from "@/components/admin/ui";
import { useAdminI18n } from "@/lib/admin-i18n";
import {
  ENQUIRY_STATUSES,
  formatDate,
  listEnquiries,
  type Enquiry,
  type EnquiryStatus,
} from "@/lib/medusa-admin";

export default function AdminEnquiriesPage() {
  const router = useRouter();
  const { t, locale } = useAdminI18n();
  const [enquiries, setEnquiries] = useState<Enquiry[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<EnquiryStatus | "all">("all");
  const [query, setQuery] = useState("");

  const filters: { value: EnquiryStatus | "all"; label: string }[] = [
    { value: "all", label: t("common.all") },
    { value: "new", label: t("status.new") },
    { value: "in_progress", label: t("status.in_progress") },
    { value: "done", label: t("status.done") },
  ];

  useEffect(() => {
    let cancelled = false;
    listEnquiries()
      .then((res) => {
        if (!cancelled) setEnquiries(res.enquiries);
      })
      .catch((e) => {
        if (!cancelled) setError(e?.message ?? t("enq.loadError"));
      });
    return () => {
      cancelled = true;
    };
  }, [t]);

  const filtered = useMemo(() => {
    if (!enquiries) return [];
    let list = enquiries;
    if (filter !== "all") list = list.filter((e) => e.status === filter);
    const q = query.trim().toLowerCase();
    if (q) {
      list = list.filter((e) =>
        [e.fullName, e.phone, e.email, e.company, e.province, e.city, e.buildingType]
          .filter(Boolean)
          .some((v) => String(v).toLowerCase().includes(q))
      );
    }
    return list;
  }, [enquiries, filter, query]);

  const counts = useMemo(() => {
    const map: Record<string, number> = { all: enquiries?.length ?? 0 };
    for (const s of ENQUIRY_STATUSES) {
      map[s] = enquiries?.filter((e) => e.status === s).length ?? 0;
    }
    return map;
  }, [enquiries]);

  if (error) return <ErrorNote message={error} />;

  return (
    <div>
      <PageHeader title={t("enq.title")} sub={t("enq.sub")} />

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.05, ease: ADMIN_EASE }}
        className="mb-4 flex flex-wrap items-center gap-2"
      >
        <div
          className="flex items-center gap-1 rounded-xl p-1"
          style={{ background: AC.s3, border: `1px solid ${AC.cardBorder}` }}
        >
          {filters.map((f) => {
            const active = filter === f.value;
            return (
              <button
                key={f.value}
                onClick={() => setFilter(f.value)}
                className="rounded-lg px-3 py-1.5 text-[12.5px] font-medium transition-colors"
                style={{
                  color: active ? AC.accentFg : AC.text2,
                  background: active ? AC.accent : "transparent",
                }}
              >
                {f.label}
                <span className="ms-1.5 tabular-nums" style={{ opacity: 0.65 }}>
                  {counts[f.value] ?? 0}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative ms-auto w-full sm:w-64">
          <IconSearch
            size={14}
            className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2"
            style={{ color: AC.text3 }}
          />
          <input
            className="admin-input !py-2 !ps-9 text-[13px]"
            placeholder={t("enq.searchPh")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </motion.div>

      {!enquiries ? (
        <PageLoader label={t("enq.loading")} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<IconEnquiries size={28} />}
          title={query || filter !== "all" ? t("enq.emptyFilter") : t("enq.empty")}
          sub={query || filter !== "all" ? t("enq.emptyFilterSub") : t("enq.emptySub")}
        />
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.1, ease: ADMIN_EASE }}
        >
          <AdminTable
            head={[
              t("enq.col.contact"),
              t("enq.col.location"),
              t("enq.col.project"),
              t("enq.col.items"),
              t("enq.col.submitted"),
              t("enq.col.status"),
            ]}
            minWidth={760}
          >
            {filtered.map((e) => (
              <tr
                key={e.id}
                className="admin-row cursor-pointer"
                style={{ borderTop: `1px solid ${AC.divider}` }}
                onClick={() => router.push(`/admin/enquiries/${e.id}`)}
              >
                <td className="px-4 py-3.5">
                  <div className="font-medium" style={{ color: AC.text1 }} dir="auto">
                    {e.fullName}
                  </div>
                  <div className="mt-0.5 text-[12px] tabular-nums" style={{ color: AC.text3 }} dir="ltr">
                    {e.phone}
                  </div>
                </td>
                <td className="px-4 py-3.5" style={{ color: AC.text2 }} dir="auto">
                  {e.province}
                  {e.city ? ` · ${e.city}` : ""}
                </td>
                <td className="px-4 py-3.5" style={{ color: AC.text2 }} dir="auto">
                  {e.buildingType}
                  {e.capacity ? (
                    <span style={{ color: AC.text3 }}> · {e.capacity}</span>
                  ) : null}
                </td>
                <td className="px-4 py-3.5 tabular-nums" style={{ color: AC.text2 }}>
                  {e.items?.length ?? 0}
                </td>
                <td className="px-4 py-3.5 text-[12.5px]" style={{ color: AC.text3 }}>
                  {formatDate(e.submitted_at, locale)}
                </td>
                <td className="px-4 py-3.5">
                  <EnquiryStatusBadge status={e.status} label={t(`status.${e.status}`)} />
                </td>
              </tr>
            ))}
          </AdminTable>
          <p className="mt-3 text-[12px]" style={{ color: AC.text4 }}>
            {t(filtered.length === 1 ? "enq.count_one" : "enq.count_other", { n: filtered.length })}
          </p>
        </motion.div>
      )}
    </div>
  );
}
