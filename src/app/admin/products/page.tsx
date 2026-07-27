"use client"

import Link from "next/link"
import { useEffect, useMemo, useState } from "react"
import { useAdminI18n } from "@/lib/admin/admin-i18n"
import { adminSdk, formatIRR, MEDUSA_ADMIN_APP_URL } from "@/lib/admin/admin-sdk"
import { IconExternal, IconPackage } from "@/lib/admin/admin-icons"
import { AC, EmptyState, ErrorNote, PageHeader, PageLoader } from "@/lib/admin/admin-ui"

type ProductRow = {
  id: string
  title: string
  status: string
  handle?: string
  amount?: number | null
}

export default function AdminProductsPage() {
  const { t, locale } = useAdminI18n()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [products, setProducts] = useState<ProductRow[]>([])
  const [query, setQuery] = useState("")

  useEffect(() => {
    let cancelled = false

    async function load() {
      setLoading(true)
      setError(null)

      try {
        const result = await adminSdk.admin.product.list({ limit: 100 })
        if (cancelled) return

        const rows = (result.products ?? []).map((product: {
          id: string
          title: string
          status: string
          handle?: string
          variants?: Array<{ prices?: Array<{ amount?: number }> }>
        }) => {
          const variant = product.variants?.[0]
          const price = variant?.prices?.[0]?.amount
          return {
            id: product.id,
            title: product.title,
            status: product.status,
            handle: product.handle,
            amount: typeof price === "number" ? price : null,
          }
        })

        setProducts(rows)
      } catch {
        if (!cancelled) setError(t("prod.loadError"))
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [t])

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (!needle) return products
    return products.filter((product) =>
      [product.title, product.handle, product.status].some((value) =>
        String(value ?? "").toLowerCase().includes(needle)
      )
    )
  }, [products, query])

  if (loading) {
    return <PageLoader label={t("common.loading")} />
  }

  return (
    <div>
      <PageHeader
        title={t("prod.title")}
        sub={t("prod.sub")}
        actions={
          <a
            href={MEDUSA_ADMIN_APP_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-[12px] font-medium"
            style={{ color: AC.text2, border: `1px solid ${AC.cardBorder}` }}
          >
            {t("prod.medusa")}
            <IconExternal size={14} />
          </a>
        }
      />

      <div className="mb-5">
        <input
          className="admin-input max-w-xl"
          placeholder={t("common.search")}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>

      {error ? <ErrorNote message={error} /> : null}

      {filtered.length === 0 ? (
        <EmptyState
          title={query ? t("prod.emptyFilter") : t("prod.empty")}
          sub={query ? t("prod.emptyFilterSub") : t("prod.emptySub")}
          icon={<IconPackage size={28} />}
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl" style={{ background: AC.card, border: `1px solid ${AC.cardBorder}` }}>
          <table className="w-full min-w-[680px] text-start text-[13px]">
            <thead>
              <tr style={{ borderBottom: `1px solid ${AC.divider}` }}>
                {[t("prod.col.product"), t("prod.col.price"), t("prod.col.status")].map((label) => (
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
              {filtered.map((product) => (
                <tr key={product.id} style={{ borderBottom: `1px solid ${AC.divider}` }}>
                  <td className="px-4 py-3">
                    <div className="font-medium" style={{ color: AC.text1 }}>
                      {product.title}
                    </div>
                    {product.handle ? (
                      <div className="text-[12px]" style={{ color: AC.text3 }}>
                        {product.handle}
                      </div>
                    ) : null}
                  </td>
                  <td className="px-4 py-3" style={{ color: AC.text2 }}>
                    {formatIRR(product.amount, locale)}
                  </td>
                  <td className="px-4 py-3" style={{ color: AC.text2 }}>
                    {product.status}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="mt-4 text-[12px]" style={{ color: AC.text3 }}>
        <Link href={MEDUSA_ADMIN_APP_URL} target="_blank" style={{ color: AC.accent }}>
          {t("nav.medusaAdmin")}
        </Link>
      </p>
    </div>
  )
}
