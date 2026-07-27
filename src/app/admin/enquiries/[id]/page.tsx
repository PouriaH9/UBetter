"use client"

import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { useAdminI18n } from "@/lib/admin/admin-i18n"
import {
  deleteEnquiry,
  ENQUIRY_STATUSES,
  formatDate,
  getEnquiry,
  updateEnquiry,
  type EnquiryRecord,
  type EnquiryStatus,
} from "@/lib/admin/admin-sdk"
import {
  AC,
  AdminCard,
  EmptyState,
  ErrorNote,
  FieldRow,
  PageHeader,
  PageLoader,
} from "@/lib/admin/admin-ui"

export default function AdminEnquiryDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const { t, locale } = useAdminI18n()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [enquiry, setEnquiry] = useState<EnquiryRecord | null>(null)
  const [status, setStatus] = useState<EnquiryStatus>("new")
  const [note, setNote] = useState("")

  useEffect(() => {
    let cancelled = false

    async function load() {
      setLoading(true)
      setError(null)

      try {
        const record = await getEnquiry(id)
        if (cancelled) return
        setEnquiry(record)
        setStatus((record.status as EnquiryStatus) ?? "new")
        setNote(record.internal_note ?? "")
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
  }, [id, t])

  async function handleSave() {
    if (!enquiry) return
    setSaving(true)
    setError(null)

    try {
      const updated = await updateEnquiry(enquiry.id, {
        status,
        internal_note: note,
      })
      setEnquiry(updated)
    } catch {
      setError(t("enq.loadError"))
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    if (!enquiry) return
    if (!window.confirm(t("common.delete"))) return

    try {
      await deleteEnquiry(enquiry.id)
      router.push("/admin/enquiries")
    } catch {
      setError(t("enq.loadError"))
    }
  }

  if (loading) {
    return <PageLoader label={t("enq.loading")} />
  }

  if (!enquiry) {
    return <ErrorNote message={t("enq.loadError")} />
  }

  return (
    <div>
      <PageHeader
        title={enquiry.fullName}
        sub={t("enq.back")}
        actions={
          <Link href="/admin/enquiries" className="text-[12px] font-medium" style={{ color: AC.accent }}>
            {t("common.back")}
          </Link>
        }
      />

      {error ? <div className="mb-4"><ErrorNote message={error} /></div> : null}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <AdminCard>
          <h2 className="mb-3 text-[15px] font-semibold" style={{ color: AC.text1 }}>
            {t("enq.contact")}
          </h2>
          <FieldRow label={t("enq.fullName")} value={enquiry.fullName} />
          <FieldRow label={t("enq.phone")} value={enquiry.phone} />
          <FieldRow label={t("enq.email")} value={enquiry.email} />
          <FieldRow label={t("enq.company")} value={enquiry.company} />
          <FieldRow
            label={t("enq.location")}
            value={`${enquiry.province}${enquiry.city ? ` · ${enquiry.city}` : ""}`}
          />
          <FieldRow label={t("enq.buildingType")} value={enquiry.buildingType} />
          <FieldRow label={t("enq.capacity")} value={enquiry.capacity} />
          <FieldRow label={t("enq.timeline")} value={enquiry.timeline} />
          <FieldRow label={t("enq.budget")} value={enquiry.budget} />
          <FieldRow label={t("enq.customerNotes")} value={enquiry.notes} />
        </AdminCard>

        <div className="flex flex-col gap-4">
          <AdminCard>
            <h2 className="mb-3 text-[15px] font-semibold" style={{ color: AC.text1 }}>
              {t("enq.status")}
            </h2>
            <select
              className="admin-input"
              value={status}
              onChange={(event) => setStatus(event.target.value as EnquiryStatus)}
            >
              {ENQUIRY_STATUSES.map((value) => (
                <option key={value} value={value}>
                  {t(`status.${value}`)}
                </option>
              ))}
            </select>

            <label className="mt-4 flex flex-col gap-2">
              <span className="text-[12px]" style={{ color: AC.text3 }}>
                {t("enq.note")}
              </span>
              <textarea
                className="admin-input min-h-[120px] resize-y"
                placeholder={t("enq.notePh")}
                value={note}
                onChange={(event) => setNote(event.target.value)}
              />
            </label>

            <button type="button" className="admin-btn-accent mt-4" disabled={saving} onClick={handleSave}>
              {saving ? t("common.loading") : t("enq.saveNote")}
            </button>
          </AdminCard>

          <AdminCard>
            <FieldRow label={t("enq.col.submitted")} value={formatDate(enquiry.submitted_at, locale)} />
            <FieldRow label={t("enq.updated")} value={formatDate(enquiry.updated_at, locale)} />
            <button
              type="button"
              className="mt-4 w-full rounded-xl px-4 py-3 text-[13px] font-medium"
              style={{ color: AC.red, border: `1px solid ${AC.redBorder}`, background: AC.redBg }}
              onClick={handleDelete}
            >
              {t("common.delete")}
            </button>
          </AdminCard>
        </div>
      </div>

      <AdminCard className="mt-4">
        <h2 className="mb-3 text-[15px] font-semibold" style={{ color: AC.text1 }}>
          {t("enq.items")}
        </h2>
        {!enquiry.items?.length ? (
          <EmptyState title={t("enq.noItems")} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-start text-[13px]">
              <thead>
                <tr style={{ borderBottom: `1px solid ${AC.divider}` }}>
                  {[t("enq.col.product"), t("enq.col.category"), t("enq.col.qty")].map((label) => (
                    <th
                      key={label}
                      className="px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.16em]"
                      style={{ color: AC.text3 }}
                    >
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {enquiry.items.map((item) => (
                  <tr key={`${item.productNum}-${item.name}`} style={{ borderBottom: `1px solid ${AC.divider}` }}>
                    <td className="px-3 py-2" style={{ color: AC.text1 }}>
                      {item.name}
                    </td>
                    <td className="px-3 py-2" style={{ color: AC.text2 }}>
                      {item.category}
                    </td>
                    <td className="px-3 py-2" style={{ color: AC.text2 }}>
                      {item.qty}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AdminCard>
    </div>
  )
}
