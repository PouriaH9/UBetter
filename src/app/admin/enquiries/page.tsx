"use client"

import Link from "next/link"
import { useEffect, useMemo, useState } from "react"
import { useAdminI18n } from "@/lib/admin/admin-i18n"
import { ENQUIRY_STATUSES, formatDate, listEnquiries, type EnquiryRecord } from "@/lib/admin/admin-sdk"
import { IconInbox } from "@/lib/admin/admin-icons"
import {
  AC,
  EmptyState,
  EnquiryStatusBadge,
  ErrorNote,
  PageHeader,
  PageLoader,
} from "@/lib/admin/admin-ui"

export default function AdminEnquiriesPage() {
  const { t, locale } = useAdminI18n()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [enquiries, setEnquiries] = useState<EnquiryRecord[]>([])
  const [status, setStatus] = useState<string>("all")
  const [query, setQuery] = useState("")

  useEffect(() => {
    let cancelled = false

    async function load() {
      setLoading(true)
      setError(null)

      try {
        const result = await listEnquiries(
          status === "all" ? undefined : (status as "new" | "in_progress" | "done")
        )
        if (!cancelled) setEnquiries(result.enquiries ?? [])
      } catch {
        if (!cancelled) setError(t("enq.loadError"))
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [status, t])

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (!needle) return enquiries
    return enquiries.filter((item) =>
      [item.fullName, item.phone, item.email, item.province, item.city, item.company]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(needle))
    )
  }, [enquiries, query])

  if (loading) {
    return <PageLoader label={t("enq.loading")} />
  }

  return (
    <div>
      <PageHeader title={t("enq.title")} sub={t("enq.sub")} />

      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <input
          className="admin-input max-w-xl"
          placeholder={t("enq.searchPh")}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="rounded-lg px-3 py-2 text-[12px] font-medium"
            style={{
              color: status === "all" ? "#060606" : AC.text2,
              background: status === "all" ? AC.accent : "transparent",
              border: `1px solid ${status === "all" ? AC.accentBorder : AC.cardBorder}`,
            }}
            onClick={() => setStatus("all")}
          >
            {t("common.all")}
          </button>
          {ENQUIRY_STATUSES.map((value) => (
            <button
              key={value}
              type="button"
              className="rounded-lg px-3 py-2 text-[12px] font-medium"
              style={{
                color: status === value ? "#060606" : AC.text2,
                background: status === value ? AC.accent : "transparent",
                border: `1px solid ${status === value ? AC.accentBorder : AC.cardBorder}`,
              }}
              onClick={() => setStatus(value)}
            >
              {t(`status.${value}`)}
            </button>
          ))}
        </div>
      </div>

      {error ? <ErrorNote message={error} /> : null}

      {filtered.length === 0 ? (
        <EmptyState
          title={query || status !== "all" ? t("enq.emptyFilter") : t("enq.empty")}
          sub={query || status !== "all" ? t("enq.emptyFilterSub") : t("enq.emptySub")}
          icon={<IconInbox size={28} />}
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl" style={{ background: AC.card, border: `1px solid ${AC.cardBorder}` }}>
          <table className="w-full min-w-[760px] text-start text-[13px]">
            <thead>
              <tr style={{ borderBottom: `1px solid ${AC.divider}` }}>
                {[t("enq.col.contact"), t("enq.col.location"), t("enq.col.project"), t("enq.col.submitted"), t("enq.col.status")].map((label) => (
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
              {filtered.map((enquiry) => (
                <tr key={enquiry.id} style={{ borderBottom: `1px solid ${AC.divider}` }}>
                  <td className="px-4 py-3">
                    <Link href={`/admin/enquiries/${enquiry.id}`} className="font-medium" style={{ color: AC.text1 }}>
                      {enquiry.fullName}
                    </Link>
                    <div style={{ color: AC.text3 }}>{enquiry.phone}</div>
                  </td>
                  <td className="px-4 py-3" style={{ color: AC.text2 }}>
                    {enquiry.province}
                    {enquiry.city ? ` · ${enquiry.city}` : ""}
                  </td>
                  <td className="px-4 py-3" style={{ color: AC.text2 }}>
                    {enquiry.buildingType}
                  </td>
                  <td className="px-4 py-3" style={{ color: AC.text3 }}>
                    {formatDate(enquiry.submitted_at, locale)}
                  </td>
                  <td className="px-4 py-3">
                    <EnquiryStatusBadge
                      status={enquiry.status ?? "new"}
                      label={t(`status.${enquiry.status ?? "new"}` as "status.new")}
                    />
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
