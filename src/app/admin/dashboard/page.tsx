"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { useAdminI18n } from "@/lib/admin/admin-i18n"
import {
  adminSdk,
  formatDate,
  listEnquiries,
  type EnquiryRecord,
} from "@/lib/admin/admin-sdk"
import { IconInbox, IconPackage, IconReceipt } from "@/lib/admin/admin-icons"
import {
  AC,
  AdminCard,
  EmptyState,
  EnquiryStatusBadge,
  ErrorNote,
  KpiCard,
  PageHeader,
  PageLoader,
} from "@/lib/admin/admin-ui"

export default function AdminDashboardPage() {
  const { t, locale } = useAdminI18n()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [enquiries, setEnquiries] = useState<EnquiryRecord[]>([])
  const [orderCount, setOrderCount] = useState(0)
  const [productCount, setProductCount] = useState(0)

  useEffect(() => {
    let cancelled = false

    async function load() {
      setLoading(true)
      setError(null)

      try {
        const [enquiryResult, ordersResult, productsResult] = await Promise.all([
          listEnquiries(),
          adminSdk.admin.order.list({ limit: 1 }),
          adminSdk.admin.product.list({ limit: 1 }),
        ])

        if (cancelled) return

        setEnquiries(enquiryResult.enquiries ?? [])
        setOrderCount(ordersResult.count ?? 0)
        setProductCount(productsResult.count ?? 0)
      } catch {
        if (!cancelled) setError(t("dash.loadError"))
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [t])

  const newEnquiries = enquiries.filter((item) => (item.status ?? "new") === "new").length

  if (loading) {
    return <PageLoader label={t("dash.loading")} />
  }

  if (error) {
    return <ErrorNote message={error} />
  }

  return (
    <div>
      <PageHeader title={t("dash.title")} sub={t("dash.sub")} />

      <div className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label={t("dash.newEnquiries")}
          value={newEnquiries}
          hint={t("dash.newEnquiriesHint")}
          icon={<IconInbox size={16} />}
          accent
          index={0}
        />
        <KpiCard
          label={t("dash.totalEnquiries")}
          value={enquiries.length}
          hint={t("dash.totalEnquiriesHint")}
          icon={<IconInbox size={16} />}
          index={1}
        />
        <KpiCard
          label={t("dash.orders")}
          value={orderCount}
          hint={t("dash.ordersHint")}
          icon={<IconReceipt size={16} />}
          index={2}
        />
        <KpiCard
          label={t("dash.products")}
          value={productCount}
          hint={t("dash.productsHint")}
          icon={<IconPackage size={16} />}
          index={3}
        />
      </div>

      <AdminCard>
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-[15px] font-semibold" style={{ color: AC.text1 }}>
            {t("dash.recentEnquiries")}
          </h2>
          <Link href="/admin/enquiries" className="text-[12px] font-medium" style={{ color: AC.accent }}>
            {t("common.viewAll")}
          </Link>
        </div>

        {enquiries.length === 0 ? (
          <EmptyState title={t("dash.noEnquiries")} sub={t("dash.noEnquiriesSub")} icon={<IconInbox size={28} />} />
        ) : (
          <div className="flex flex-col gap-2">
            {enquiries.slice(0, 6).map((enquiry) => (
              <Link
                key={enquiry.id}
                href={`/admin/enquiries/${enquiry.id}`}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl px-3 py-3 transition"
                style={{ border: `1px solid ${AC.cardBorder}` }}
              >
                <div>
                  <div className="text-[13px] font-medium" style={{ color: AC.text1 }}>
                    {enquiry.fullName}
                  </div>
                  <div className="text-[12px]" style={{ color: AC.text3 }}>
                    {enquiry.province}
                    {enquiry.city ? ` · ${enquiry.city}` : ""}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-[12px]" style={{ color: AC.text3 }}>
                    {formatDate(enquiry.submitted_at, locale)}
                  </span>
                  <EnquiryStatusBadge
                    status={enquiry.status ?? "new"}
                    label={t(`status.${enquiry.status ?? "new"}` as "status.new")}
                  />
                </div>
              </Link>
            ))}
          </div>
        )}
      </AdminCard>
    </div>
  )
}
