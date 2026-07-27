"use client"

import { useEffect, useState } from "react"
import { useAdminI18n } from "@/lib/admin/admin-i18n"
import { adminSdk, formatDate, formatIRR, MEDUSA_ADMIN_APP_URL } from "@/lib/admin/admin-sdk"
import { IconExternal, IconReceipt } from "@/lib/admin/admin-icons"
import { AC, EmptyState, ErrorNote, PageHeader, PageLoader } from "@/lib/admin/admin-ui"

type OrderRow = {
  id: string
  display_id?: number
  email?: string
  total?: number | null
  status?: string
  created_at?: string
}

export default function AdminOrdersPage() {
  const { t, locale } = useAdminI18n()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [orders, setOrders] = useState<OrderRow[]>([])

  useEffect(() => {
    let cancelled = false

    async function load() {
      setLoading(true)
      setError(null)

      try {
        const result = await adminSdk.admin.order.list({ limit: 50 })
        if (cancelled) return

        const rows = (result.orders ?? []).map((order: {
          id: string
          display_id?: number
          email?: string
          total?: number
          status?: string
          created_at?: string
        }) => ({
          id: order.id,
          display_id: order.display_id,
          email: order.email,
          total: order.total,
          status: order.status,
          created_at: order.created_at,
        }))

        setOrders(rows)
      } catch {
        if (!cancelled) setError(t("ord.loadError"))
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [t])

  if (loading) {
    return <PageLoader label={t("common.loading")} />
  }

  return (
    <div>
      <PageHeader
        title={t("ord.title")}
        sub={t("ord.sub")}
        actions={
          <a
            href={MEDUSA_ADMIN_APP_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-[12px] font-medium"
            style={{ color: AC.text2, border: `1px solid ${AC.cardBorder}` }}
          >
            {t("nav.medusaAdmin")}
            <IconExternal size={14} />
          </a>
        }
      />

      {error ? <ErrorNote message={error} /> : null}

      {orders.length === 0 ? (
        <EmptyState title={t("ord.empty")} sub={t("ord.emptySub")} icon={<IconReceipt size={28} />} />
      ) : (
        <div className="overflow-x-auto rounded-2xl" style={{ background: AC.card, border: `1px solid ${AC.cardBorder}` }}>
          <table className="w-full min-w-[680px] text-start text-[13px]">
            <thead>
              <tr style={{ borderBottom: `1px solid ${AC.divider}` }}>
                {[t("ord.col.order"), t("ord.col.customer"), t("ord.col.total"), t("ord.status"), t("ord.col.date")].map((label) => (
                  <th
                    key={label}
                    className="px-4 py-3 text-[10px] font-semibold uppercase tracking-[0.16em]"
                    style={{ color: AC.text3 }}
                  >
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id} style={{ borderBottom: `1px solid ${AC.divider}` }}>
                  <td className="px-4 py-3 font-medium" style={{ color: AC.text1 }}>
                    #{order.display_id ?? order.id.slice(0, 8)}
                  </td>
                  <td className="px-4 py-3" style={{ color: AC.text2 }}>
                    {order.email ?? "—"}
                  </td>
                  <td className="px-4 py-3" style={{ color: AC.text2 }}>
                    {formatIRR(order.total, locale)}
                  </td>
                  <td className="px-4 py-3" style={{ color: AC.text2 }}>
                    {order.status ?? "—"}
                  </td>
                  <td className="px-4 py-3" style={{ color: AC.text3 }}>
                    {formatDate(order.created_at, locale)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
