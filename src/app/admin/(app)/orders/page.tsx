"use client";

import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { useEffect, useState } from "react";

import { IconChevronLeft, IconChevronRight, IconOrders } from "@/components/admin/icons";
import {
  AC,
  ADMIN_EASE,
  AdminTable,
  Badge,
  EmptyState,
  ErrorNote,
  PageHeader,
  PageLoader,
  paymentTone,
  titleCase,
} from "@/components/admin/ui";
import { useAdminI18n } from "@/lib/admin-i18n";
import { adminSdk, formatDate, formatIRR } from "@/lib/medusa-admin";

const PAGE_SIZE = 25;

type OrderRow = {
  id: string;
  display_id?: number;
  created_at?: string;
  email?: string | null;
  payment_status?: string;
  fulfillment_status?: string;
  total?: number;
  currency_code?: string;
};

export default function AdminOrdersPage() {
  const router = useRouter();
  const { t, locale } = useAdminI18n();
  const [orders, setOrders] = useState<OrderRow[] | null>(null);
  const [count, setCount] = useState(0);
  const [offset, setOffset] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setOrders(null);
    adminSdk.admin.order
      .list({ limit: PAGE_SIZE, offset, order: "-created_at" })
      .then((res) => {
        if (cancelled) return;
        setOrders((res.orders ?? []) as OrderRow[]);
        setCount(res.count ?? 0);
      })
      .catch((e) => {
        if (!cancelled) setError(e?.message ?? t("ord.loadError"));
      });
    return () => {
      cancelled = true;
    };
  }, [offset, t]);

  if (error) return <ErrorNote message={error} />;

  const page = Math.floor(offset / PAGE_SIZE) + 1;
  const pages = Math.max(1, Math.ceil(count / PAGE_SIZE));

  return (
    <div>
      <PageHeader title={t("ord.title")} sub={t("ord.sub")} />

      {!orders ? (
        <PageLoader label={t("ord.loading")} />
      ) : orders.length === 0 ? (
        <EmptyState
          icon={<IconOrders size={28} />}
          title={t("ord.empty")}
          sub={t("ord.emptySub")}
        />
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: ADMIN_EASE }}
        >
          <AdminTable
            head={[
              t("ord.col.order"),
              t("ord.col.date"),
              t("ord.col.customer"),
              t("ord.col.payment"),
              t("ord.col.fulfillment"),
              t("ord.col.total"),
            ]}
            minWidth={780}
          >
            {orders.map((o) => (
              <tr
                key={o.id}
                className="admin-row cursor-pointer"
                style={{ borderTop: `1px solid ${AC.divider}` }}
                onClick={() => router.push(`/admin/orders/${o.id}`)}
              >
                <td className="px-4 py-3.5 font-medium tabular-nums" style={{ color: AC.text1 }} dir="ltr">
                  #{o.display_id ?? "—"}
                </td>
                <td className="px-4 py-3.5 text-[12.5px]" style={{ color: AC.text3 }}>
                  {formatDate(o.created_at, locale)}
                </td>
                <td className="px-4 py-3.5" style={{ color: AC.text2 }} dir="ltr">
                  {o.email ?? "—"}
                </td>
                <td className="px-4 py-3.5">
                  <Badge tone={paymentTone(o.payment_status)}>{titleCase(o.payment_status)}</Badge>
                </td>
                <td className="px-4 py-3.5">
                  <Badge tone={o.fulfillment_status === "delivered" ? "lime" : "neutral"}>
                    {titleCase(o.fulfillment_status)}
                  </Badge>
                </td>
                <td className="px-4 py-3.5 font-medium tabular-nums" style={{ color: AC.text1 }} dir="ltr">
                  {formatIRR(o.total, locale)}
                </td>
              </tr>
            ))}
          </AdminTable>

          <div className="mt-4 flex items-center justify-between">
            <span className="text-[12px] tabular-nums" style={{ color: AC.text4 }}>
              {t("ord.count", { n: count, page, pages })}
            </span>
            <div className="flex gap-2">
              <button
                className="admin-btn-ghost !px-3"
                disabled={offset === 0}
                onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}
              >
                <IconChevronLeft size={14} /> {t("common.prev")}
              </button>
              <button
                className="admin-btn-ghost !px-3"
                disabled={offset + PAGE_SIZE >= count}
                onClick={() => setOffset(offset + PAGE_SIZE)}
              >
                {t("common.next")} <IconChevronRight size={14} />
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}
