"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { useEffect, useState } from "react";

import { IconChevronLeft, IconTrash } from "@/components/admin/icons";
import {
  AC,
  ADMIN_EASE,
  AdminCard,
  EnquiryStatusBadge,
  ErrorNote,
  FieldRow,
  PageLoader,
  SectionLabel,
  Spinner,
} from "@/components/admin/ui";
import { useAdminI18n } from "@/lib/admin-i18n";
import {
  ENQUIRY_STATUSES,
  deleteEnquiry,
  formatDate,
  getEnquiry,
  updateEnquiry,
  type Enquiry,
  type EnquiryStatus,
} from "@/lib/medusa-admin";

export default function AdminEnquiryDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { t, locale } = useAdminI18n();

  const [enquiry, setEnquiry] = useState<Enquiry | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedFlash, setSavedFlash] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getEnquiry(id)
      .then((e) => {
        if (cancelled) return;
        setEnquiry(e);
        setNote(e.admin_note ?? "");
      })
      .catch((e) => {
        if (!cancelled) setError(e?.message ?? t("enq.notFound"));
      });
    return () => {
      cancelled = true;
    };
  }, [id, t]);

  async function handleStatus(status: EnquiryStatus) {
    if (!enquiry || saving || status === enquiry.status) return;
    setSaving(true);
    try {
      const updated = await updateEnquiry(enquiry.id, { status });
      setEnquiry(updated);
    } catch (e) {
      setError((e as Error)?.message ?? t("enq.updateFail"));
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveNote() {
    if (!enquiry || saving) return;
    setSaving(true);
    try {
      const updated = await updateEnquiry(enquiry.id, { admin_note: note });
      setEnquiry(updated);
      setSavedFlash(true);
      setTimeout(() => setSavedFlash(false), 1800);
    } catch (e) {
      setError((e as Error)?.message ?? t("enq.noteFail"));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!enquiry || deleting) return;
    if (!window.confirm(t("enq.deleteConfirm", { name: enquiry.fullName }))) return;
    setDeleting(true);
    try {
      await deleteEnquiry(enquiry.id);
      router.push("/admin/enquiries");
    } catch (e) {
      setError((e as Error)?.message ?? t("enq.deleteFail"));
      setDeleting(false);
    }
  }

  if (error && !enquiry) return <ErrorNote message={error} />;
  if (!enquiry) return <PageLoader label={t("enq.loadingDetail")} />;

  return (
    <div>
      <Link
        href="/admin/enquiries"
        className="mb-4 inline-flex items-center gap-1 text-[12.5px] font-medium"
        style={{ color: AC.text3 }}
      >
        <IconChevronLeft size={13} className="rtl:rotate-180" /> {t("enq.back")}
      </Link>

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: ADMIN_EASE }}
        className="mb-6 flex flex-wrap items-center gap-3"
      >
        <h1 className="text-xl font-semibold tracking-tight" style={{ color: AC.text1 }} dir="auto">
          {enquiry.fullName}
        </h1>
        <EnquiryStatusBadge status={enquiry.status} label={t(`status.${enquiry.status}`)} />
        <button onClick={handleDelete} className="admin-btn-danger ms-auto" disabled={deleting}>
          {deleting ? <Spinner size={13} /> : <IconTrash size={14} />}
          {t("common.delete")}
        </button>
      </motion.div>

      {error && (
        <div className="mb-4">
          <ErrorNote message={error} />
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        <div className="flex min-w-0 flex-col gap-4">
          <AdminCard>
            <SectionLabel>{t("enq.contact")}</SectionLabel>
            <div className="mt-2">
              <FieldRow label={t("enq.fullName")} value={<span dir="auto">{enquiry.fullName}</span>} />
              <FieldRow
                label={t("enq.phone")}
                value={
                  <a href={`tel:${enquiry.phone}`} className="tabular-nums" style={{ color: AC.accent }} dir="ltr">
                    {enquiry.phone}
                  </a>
                }
              />
              <FieldRow
                label={t("enq.email")}
                value={
                  enquiry.email ? (
                    <a href={`mailto:${enquiry.email}`} style={{ color: AC.accent }} dir="ltr">
                      {enquiry.email}
                    </a>
                  ) : (
                    "—"
                  )
                }
              />
              <FieldRow label={t("enq.company")} value={<span dir="auto">{enquiry.company || "—"}</span>} />
              <FieldRow
                label={t("enq.location")}
                value={
                  <span dir="auto">
                    {enquiry.province}
                    {enquiry.city ? ` · ${enquiry.city}` : ""}
                  </span>
                }
              />
            </div>
          </AdminCard>

          <AdminCard>
            <SectionLabel>{t("enq.project")}</SectionLabel>
            <div className="mt-2">
              <FieldRow label={t("enq.buildingType")} value={<span dir="auto">{enquiry.buildingType}</span>} />
              <FieldRow label={t("enq.capacity")} value={<span dir="auto">{enquiry.capacity || "—"}</span>} />
              <FieldRow label={t("enq.timeline")} value={<span dir="auto">{enquiry.timeline || "—"}</span>} />
              <FieldRow label={t("enq.budget")} value={<span dir="auto">{enquiry.budget || "—"}</span>} />
            </div>
            {enquiry.notes && (
              <div className="mt-4">
                <SectionLabel>{t("enq.customerNotes")}</SectionLabel>
                <p
                  className="mt-2 whitespace-pre-wrap rounded-xl p-3.5 text-[13px] leading-relaxed"
                  style={{ color: AC.text2, background: AC.statBg, border: `1px solid ${AC.statBorder}` }}
                  dir="auto"
                >
                  {enquiry.notes}
                </p>
              </div>
            )}
          </AdminCard>

          <AdminCard pad={false}>
            <div className="px-5 pt-5">
              <SectionLabel>
                {t("enq.items")} ({enquiry.items?.length ?? 0})
              </SectionLabel>
            </div>
            {!enquiry.items?.length ? (
              <p className="px-5 py-6 text-[13px]" style={{ color: AC.text3 }}>
                {t("enq.noItems")}
              </p>
            ) : (
              <table className="mt-3 w-full text-start text-[13px]">
                <thead>
                  <tr style={{ borderBottom: `1px solid ${AC.divider}` }}>
                    <th className="px-5 py-2 text-[10px] font-semibold uppercase tracking-[0.16em]" style={{ color: AC.text3 }}>
                      {t("enq.col.product")}
                    </th>
                    <th className="px-5 py-2 text-[10px] font-semibold uppercase tracking-[0.16em]" style={{ color: AC.text3 }}>
                      {t("enq.col.category")}
                    </th>
                    <th className="px-5 py-2 text-end text-[10px] font-semibold uppercase tracking-[0.16em]" style={{ color: AC.text3 }}>
                      {t("enq.col.qty")}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {enquiry.items.map((item, i) => (
                    <tr key={i} style={{ borderTop: i > 0 ? `1px solid ${AC.divider}` : undefined }}>
                      <td className="px-5 py-3">
                        <span className="me-2 text-[11px] tabular-nums" style={{ color: AC.text4 }} dir="ltr">
                          #{item.productNum}
                        </span>
                        <span style={{ color: AC.text1 }} dir="auto">
                          {item.name}
                        </span>
                      </td>
                      <td className="px-5 py-3" style={{ color: AC.text3 }}>
                        {item.category}
                      </td>
                      <td className="px-5 py-3 text-end tabular-nums" style={{ color: AC.text2 }}>
                        {item.qty}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </AdminCard>
        </div>

        <div className="flex flex-col gap-4">
          <AdminCard>
            <SectionLabel>{t("enq.status")}</SectionLabel>
            <div className="mt-3 flex flex-col gap-2">
              {ENQUIRY_STATUSES.map((s) => {
                const active = enquiry.status === s;
                return (
                  <button
                    key={s}
                    onClick={() => handleStatus(s)}
                    disabled={saving}
                    className="flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-start text-[13px] font-medium transition-colors"
                    style={{
                      color: active ? AC.accent : AC.text2,
                      background: active ? AC.accentBg : AC.statBg,
                      border: `1px solid ${active ? AC.accentBorder : AC.cardBorder}`,
                    }}
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ background: active ? AC.accent : AC.text4 }}
                    />
                    {t(`status.${s}`)}
                  </button>
                );
              })}
            </div>
          </AdminCard>

          <AdminCard>
            <SectionLabel>{t("enq.note")}</SectionLabel>
            <textarea
              className="admin-input mt-3 min-h-[110px] resize-y text-[13px]"
              placeholder={t("enq.notePh")}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
            <button onClick={handleSaveNote} className="admin-btn-ghost mt-3 w-full" disabled={saving}>
              {saving ? <Spinner size={13} /> : null}
              {savedFlash ? t("common.saved") : t("enq.saveNote")}
            </button>
          </AdminCard>

          <AdminCard>
            <SectionLabel>{t("enq.meta")}</SectionLabel>
            <div className="mt-2">
              <FieldRow label={t("enq.col.submitted")} value={formatDate(enquiry.submitted_at, locale)} />
              <FieldRow label={t("enq.updated")} value={formatDate(enquiry.updated_at, locale)} />
              <FieldRow label={t("enq.locale")} value={(enquiry.locale || "—").toUpperCase()} />
              <FieldRow
                label={t("enq.id")}
                value={<span className="text-[11px] tabular-nums" dir="ltr">{enquiry.id.slice(0, 8)}…</span>}
              />
            </div>
          </AdminCard>
        </div>
      </div>
    </div>
  );
}
