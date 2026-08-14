"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { useEffect, useState } from "react";

import {
  IconChevronRight,
  IconEnquiries,
  IconOrders,
  IconProducts,
} from "@/components/admin/icons";
import {
  AC,
  ADMIN_EASE,
  AdminCard,
  Badge,
  EmptyState,
  EnquiryStatusBadge,
  ErrorNote,
  KpiCard,
  PageHeader,
  PageLoader,
  SectionLabel,
  paymentTone,
  titleCase,
} from "@/components/admin/ui";
import { useAdminI18n } from "@/lib/admin-i18n";
import {
  adminSdk,
  formatDate,
  formatIRR,
  listEnquiries,
  type Enquiry,
} from "@/lib/medusa-admin";

type OrderRow = {
  id: string;
  display_id?: number;
  created_at?: string;
  email?: string | null;
  payment_status?: string;
  total?: number;
  currency_code?: string;
};

type DashboardData = {
  enquiries: Enquiry[];
  enquiryCount: number;
  newEnquiryCount: number;
  orders: OrderRow[];
  orderCount: number;
  productCount: number;
};

export default function AdminDashboardPage() {
  const { t, locale } = useAdminI18n();
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      listEnquiries(),
      adminSdk.admin.order
        .list({ limit: 5, order: "-created_at" })
        .catch(() => ({ orders: [], count: 0 })),
      adminSdk.admin.product.list({ limit: 1 }).catch(() => ({ count: 0 })),
    ])
      .then(([enq, ord, prod]) => {
        if (cancelled) return;
        setData({
          enquiries: enq.enquiries.slice(0, 5),
          enquiryCount: enq.count,
          newEnquiryCount: enq.enquiries.filter((e: Enquiry) => e.status === "new").length,
          orders: (ord.orders ?? []) as OrderRow[],
          orderCount: ord.count ?? 0,
          productCount: prod.count ?? 0,
        });
      })
      .catch((e) => {
        if (!cancelled) setError(e?.message ?? t("dash.loadError"));
      });
    return () => {
      cancelled = true;
    };
  }, [t]);

  if (error) return <ErrorNote message={error} />;
  if (!data) return <PageLoader label={t("dash.loading")} />;

  return (
    <div>
      <PageHeader title={t("dash.title")} sub={t("dash.sub")} />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <KpiCard
          label={t("dash.newEnquiries")}
          value={data.newEnquiryCount}
          hint={t("dash.newEnquiriesHint")}
          icon={<IconEnquiries size={16} />}
          accent
          index={0}
        />
        <KpiCard
          label={t("dash.totalEnquiries")}
          value={data.enquiryCount}
          hint={t("dash.totalEnquiriesHint")}
          icon={<IconEnquiries size={16} />}
          index={1}
        />
        <KpiCard
          label={t("dash.orders")}
          value={data.orderCount}
          hint={t("dash.ordersHint")}
          icon={<IconOrders size={16} />}
          index={2}
        />
        <KpiCard
          label={t("dash.products")}
          value={data.productCount}
          hint={t("dash.productsHint")}
          icon={<IconProducts size={16} />}
          index={3}
        />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.2, ease: ADMIN_EASE }}
        >
          <AdminCard pad={false}>
            <div className="flex items-center justify-between px-5 pt-5">
              <SectionLabel>{t("dash.recentEnquiries")}</SectionLabel>
              <Link
                href="/admin/enquiries"
                className="flex items-center gap-1 text-[12px] font-medium"
                style={{ color: AC.accent }}
              >
                {t("common.viewAll")} <IconChevronRight size={12} />
              </Link>
            </div>
            {data.enquiries.length === 0 ? (
              <EmptyState title={t("dash.noEnquiries")} sub={t("dash.noEnquiriesSub")} />
            ) : (
              <div className="mt-3 pb-2">
                {data.enquiries.map((e) => (
                  <Link
                    key={e.id}
                    href={`/admin/enquiries/${e.id}`}
                    className="admin-row flex items-center gap-3 px-5 py-3"
                    style={{ borderTop: `1px solid ${AC.divider}` }}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[13.5px] font-medium" style={{ color: AC.text1 }} dir="auto">
                        {e.fullName}
                      </div>
                      <div className="mt-0.5 truncate text-[12px]" style={{ color: AC.text3 }} dir="auto">
                        {e.province}
                        {e.buildingType ? ` · ${e.buildingType}` : ""}
                      </div>
                    </div>
                    <EnquiryStatusBadge status={e.status} label={t(`status.${e.status}`)} />
                    <span className="hidden text-[11.5px] sm:block" style={{ color: AC.text4 }}>
                      {formatDate(e.submitted_at, locale)}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </AdminCard>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.28, ease: ADMIN_EASE }}
        >
          <AdminCard pad={false}>
            <div className="flex items-center justify-between px-5 pt-5">
              <SectionLabel>{t("dash.recentOrders")}</SectionLabel>
              <Link
                href="/admin/orders"
                className="flex items-center gap-1 text-[12px] font-medium"
                style={{ color: AC.accent }}
              >
                {t("common.viewAll")} <IconChevronRight size={12} />
              </Link>
            </div>
            {data.orders.length === 0 ? (
              <EmptyState title={t("dash.noOrders")} sub={t("dash.noOrdersSub")} />
            ) : (
              <div className="mt-3 pb-2">
                {data.orders.map((o) => (
                  <Link
                    key={o.id}
                    href={`/admin/orders/${o.id}`}
                    className="admin-row flex items-center gap-3 px-5 py-3"
                    style={{ borderTop: `1px solid ${AC.divider}` }}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-[13.5px] font-medium tabular-nums" style={{ color: AC.text1 }} dir="ltr">
                        #{o.display_id ?? "—"}
                      </div>
                      <div className="mt-0.5 truncate text-[12px]" style={{ color: AC.text3 }}>
                        {o.email ?? "—"}
                      </div>
                    </div>
                    <Badge tone={paymentTone(o.payment_status)}>{titleCase(o.payment_status)}</Badge>
                    <span className="text-[12.5px] font-medium tabular-nums" style={{ color: AC.text2 }} dir="ltr">
                      {formatIRR(o.total, locale)}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </AdminCard>
        </motion.div>
      </div>
    </div>
  );
}
