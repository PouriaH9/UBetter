"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { motion } from "framer-motion";
import { useEffect, useState } from "react";

import { IconChevronLeft } from "@/components/admin/icons";
import {
  AC,
  ADMIN_EASE,
  AdminCard,
  Badge,
  ErrorNote,
  FieldRow,
  PageLoader,
  SectionLabel,
  paymentTone,
  titleCase,
} from "@/components/admin/ui";
import { useAdminI18n } from "@/lib/admin-i18n";
import { adminSdk, formatDate, formatIRR } from "@/lib/medusa-admin";

type OrderItem = {
  id: string;
  title?: string;
  product_title?: string;
  variant_title?: string;
  thumbnail?: string | null;
  quantity?: number;
  unit_price?: number;
  total?: number;
};

type OrderPayment = {
  id: string;
  amount?: number;
  provider_id?: string;
  created_at?: string;
  captured_at?: string | null;
  canceled_at?: string | null;
  data?: Record<string, unknown> | null;
};

type OrderDetail = {
  id: string;
  display_id?: number;
  created_at?: string;
  email?: string | null;
  status?: string;
  payment_status?: string;
  fulfillment_status?: string;
  currency_code?: string;
  total?: number;
  item_total?: number;
  shipping_total?: number;
  tax_total?: number;
  items?: OrderItem[];
  customer?: { first_name?: string | null; last_name?: string | null; phone?: string | null } | null;
  shipping_address?: {
    first_name?: string | null;
    last_name?: string | null;
    address_1?: string | null;
    city?: string | null;
    province?: string | null;
    phone?: string | null;
  } | null;
  payment_collections?: { id: string; payments?: OrderPayment[] }[];
};

const PAYMENT_DATA_KEYS = ["authority", "ref_id", "url", "status"];

export default function AdminOrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { t, locale } = useAdminI18n();
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    adminSdk.admin.order
      .retrieve(id, {
        fields: "*items,*customer,*shipping_address,*payment_collections.payments",
      })
      .then((res) => {
        if (!cancelled) setOrder(res.order as unknown as OrderDetail);
      })
      .catch((e) => {
        if (!cancelled) setError(e?.message ?? t("ord.notFound"));
      });
    return () => {
      cancelled = true;
    };
  }, [id, t]);

  if (error) return <ErrorNote message={error} />;
  if (!order) return <PageLoader label={t("ord.loadingDetail")} />;

  const payments = (order.payment_collections ?? []).flatMap((pc) => pc.payments ?? []);
  const addr = order.shipping_address;

  return (
    <div>
      <Link
        href="/admin/orders"
        className="mb-4 inline-flex items-center gap-1 text-[12.5px] font-medium"
        style={{ color: AC.text3 }}
      >
        <IconChevronLeft size={13} className="rtl:rotate-180" /> {t("ord.back")}
      </Link>

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: ADMIN_EASE }}
        className="mb-6 flex flex-wrap items-center gap-3"
      >
        <h1 className="text-xl font-semibold tracking-tight tabular-nums" style={{ color: AC.text1 }} dir="ltr">
          {t("ord.col.order")} #{order.display_id ?? "—"}
        </h1>
        <Badge tone={paymentTone(order.payment_status)}>{titleCase(order.payment_status)}</Badge>
        <span className="text-[12.5px]" style={{ color: AC.text3 }}>
          {formatDate(order.created_at, locale)}
        </span>
      </motion.div>

      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        <div className="flex min-w-0 flex-col gap-4">
          <AdminCard pad={false}>
            <div className="px-5 pt-5">
              <SectionLabel>
                {t("ord.items")} ({order.items?.length ?? 0})
              </SectionLabel>
            </div>
            <div className="mt-3 pb-2">
              {(order.items ?? []).map((item, i) => (
                <div
                  key={item.id}
                  className="flex items-center gap-3.5 px-5 py-3.5"
                  style={{ borderTop: i > 0 ? `1px solid ${AC.divider}` : undefined }}
                >
                  <div
                    className="h-11 w-11 shrink-0 overflow-hidden rounded-lg"
                    style={{ background: AC.imgAreaBg, border: `1px solid ${AC.cardBorder}` }}
                  >
                    {item.thumbnail && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={item.thumbnail} alt="" className="h-full w-full object-contain" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[13.5px] font-medium" style={{ color: AC.text1 }}>
                      {item.product_title ?? item.title ?? "—"}
                    </div>
                    <div className="mt-0.5 text-[12px] tabular-nums" style={{ color: AC.text3 }} dir="ltr">
                      {item.quantity ?? 0} × {formatIRR(item.unit_price, locale)}
                    </div>
                  </div>
                  <div className="text-[13px] font-medium tabular-nums" style={{ color: AC.text1 }} dir="ltr">
                    {formatIRR(item.total, locale)}
                  </div>
                </div>
              ))}
            </div>
            <div className="px-5 pb-5">
              <div className="mt-1 rounded-xl p-4" style={{ background: AC.statBg, border: `1px solid ${AC.statBorder}` }}>
                <FieldRow label={t("ord.itemTotal")} value={<span dir="ltr">{formatIRR(order.item_total, locale)}</span>} />
                <FieldRow label={t("ord.shippingTotal")} value={<span dir="ltr">{formatIRR(order.shipping_total, locale)}</span>} />
                <FieldRow label={t("ord.tax")} value={<span dir="ltr">{formatIRR(order.tax_total, locale)}</span>} />
                <div className="flex items-center justify-between pt-3">
                  <span className="text-[13px] font-semibold" style={{ color: AC.text1 }}>
                    {t("ord.total")}
                  </span>
                  <span className="text-[16px] font-semibold tabular-nums" style={{ color: AC.accent }} dir="ltr">
                    {formatIRR(order.total, locale)}
                  </span>
                </div>
              </div>
            </div>
          </AdminCard>

          <AdminCard>
            <SectionLabel>{t("ord.payments")}</SectionLabel>
            {payments.length === 0 ? (
              <p className="mt-3 text-[13px]" style={{ color: AC.text3 }}>
                {t("ord.noPayments")}
              </p>
            ) : (
              <div className="mt-2 flex flex-col">
                {payments.map((p) => {
                  const data = p.data ?? {};
                  const dataEntries = PAYMENT_DATA_KEYS.filter(
                    (k) => data[k] != null && typeof data[k] !== "object"
                  );
                  const payLabel = p.captured_at
                    ? t("payment.captured")
                    : p.canceled_at
                      ? t("payment.canceled")
                      : t("payment.pending");
                  return (
                    <div key={p.id} className="py-2" style={{ borderBottom: `1px solid ${AC.divider}` }}>
                      <div className="flex items-center justify-between gap-3 py-1.5">
                        <span className="text-[13px] font-medium" style={{ color: AC.text1 }}>
                          {titleCase(p.provider_id?.replace(/^pp_/, "") ?? "Payment")}
                        </span>
                        <Badge tone={p.captured_at ? "lime" : p.canceled_at ? "red" : "amber"}>
                          {payLabel}
                        </Badge>
                        <span className="ms-auto text-[13px] font-medium tabular-nums" style={{ color: AC.text2 }} dir="ltr">
                          {formatIRR(p.amount, locale)}
                        </span>
                      </div>
                      {dataEntries.map((k) => (
                        <FieldRow
                          key={k}
                          label={titleCase(k)}
                          value={<span className="break-all text-[12px] tabular-nums" dir="ltr">{String(data[k])}</span>}
                        />
                      ))}
                    </div>
                  );
                })}
              </div>
            )}
          </AdminCard>
        </div>

        <div className="flex flex-col gap-4">
          <AdminCard>
            <SectionLabel>{t("ord.customer")}</SectionLabel>
            <div className="mt-2">
              <FieldRow
                label={t("ord.name")}
                value={
                  <span dir="auto">
                    {[order.customer?.first_name, order.customer?.last_name].filter(Boolean).join(" ") ||
                      [addr?.first_name, addr?.last_name].filter(Boolean).join(" ") ||
                      "—"}
                  </span>
                }
              />
              <FieldRow
                label={t("ord.email")}
                value={
                  order.email ? (
                    <a href={`mailto:${order.email}`} style={{ color: AC.accent }} dir="ltr">
                      {order.email}
                    </a>
                  ) : (
                    "—"
                  )
                }
              />
              <FieldRow
                label={t("ord.phone")}
                value={
                  order.customer?.phone || addr?.phone ? (
                    <a
                      href={`tel:${order.customer?.phone ?? addr?.phone}`}
                      className="tabular-nums"
                      style={{ color: AC.accent }}
                      dir="ltr"
                    >
                      {order.customer?.phone ?? addr?.phone}
                    </a>
                  ) : (
                    "—"
                  )
                }
              />
            </div>
          </AdminCard>

          <AdminCard>
            <SectionLabel>{t("ord.shipping")}</SectionLabel>
            {addr ? (
              <div className="mt-2">
                <FieldRow label={t("ord.address")} value={<span dir="auto">{addr.address_1 || "—"}</span>} />
                <FieldRow label={t("ord.city")} value={<span dir="auto">{addr.city || "—"}</span>} />
                <FieldRow label={t("ord.province")} value={<span dir="auto">{addr.province || "—"}</span>} />
              </div>
            ) : (
              <p className="mt-3 text-[13px]" style={{ color: AC.text3 }}>
                {t("ord.noShipping")}
              </p>
            )}
          </AdminCard>

          <AdminCard>
            <SectionLabel>{t("ord.meta")}</SectionLabel>
            <div className="mt-2">
              <FieldRow label={t("ord.status")} value={titleCase(order.status)} />
              <FieldRow label={t("ord.col.fulfillment")} value={titleCase(order.fulfillment_status)} />
              <FieldRow label={t("ord.currency")} value={(order.currency_code ?? "—").toUpperCase()} />
              <FieldRow
                label={t("ord.id")}
                value={<span className="break-all text-[11px] tabular-nums" dir="ltr">{order.id}</span>}
              />
            </div>
          </AdminCard>
        </div>
      </div>
    </div>
  );
}
