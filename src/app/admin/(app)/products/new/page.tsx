"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { motion } from "framer-motion";

import { IconChevronLeft } from "@/components/admin/icons";
import { ProductLocaleCopyEditor } from "@/components/admin/product-locale-copy";
import {
  AC,
  ADMIN_EASE,
  AdminCard,
  ErrorNote,
  PageHeader,
  SectionLabel,
  Spinner,
} from "@/components/admin/ui";
import { useAdminI18n } from "@/lib/admin-i18n";
import { createAdminProduct, uploadAdminFile } from "@/lib/medusa-admin";
import { emptyCopyByLocale, firstFilledTitle, type CopyByLocale } from "@/lib/product-i18n";

export default function AdminNewProductPage() {
  const router = useRouter();
  const { t } = useAdminI18n();

  const [copy, setCopy] = useState<CopyByLocale>(emptyCopyByLocale);
  const [price, setPrice] = useState("0");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  function handlePickImage(file: File | null) {
    setImageFile(file);
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImagePreview(file ? URL.createObjectURL(file) : null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;

    if (!firstFilledTitle(copy)) {
      setError(t("prod.new.nameRequired"));
      return;
    }
    const amount = Number(price.replace(/[,\s]/g, "") || "0");
    if (!Number.isFinite(amount) || amount < 0) {
      setError(t("prod.invalidPrice"));
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      let imageUrl: string | undefined;
      if (imageFile) {
        imageUrl = await uploadAdminFile(imageFile);
      }
      const { id } = await createAdminProduct({
        copy,
        priceIrr: amount,
        imageUrl,
      });
      router.push(`/admin/products/${id}`);
    } catch (err) {
      setError((err as Error)?.message ?? t("prod.new.fail"));
      setSubmitting(false);
    }
  }

  return (
    <div>
      <Link
        href="/admin/products"
        className="mb-4 inline-flex items-center gap-1 text-[12.5px] font-medium"
        style={{ color: AC.text3 }}
      >
        <IconChevronLeft size={13} className="rtl:rotate-180" /> {t("prod.back")}
      </Link>

      <PageHeader title={t("prod.new.title")} sub={t("prod.new.sub")} />

      {error && (
        <div className="mb-4">
          <ErrorNote message={error} />
        </div>
      )}

      <motion.form
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: ADMIN_EASE }}
        onSubmit={handleSubmit}
        className="grid max-w-3xl gap-4"
      >
        <AdminCard>
          <ProductLocaleCopyEditor value={copy} onChange={setCopy} />

          <div className="mt-4">
            <SectionLabel>{t("prod.new.price")}</SectionLabel>
            <input
              className="admin-input mt-2 !w-56 text-end tabular-nums"
              inputMode="numeric"
              value={price}
              dir="ltr"
              onChange={(e) => setPrice(e.target.value)}
            />
            <p className="mt-1.5 text-[11.5px]" style={{ color: AC.text4 }}>
              {t("prod.new.priceHint")}
            </p>
          </div>
        </AdminCard>

        <AdminCard>
          <SectionLabel>{t("prod.new.image")}</SectionLabel>
          <div className="mt-3 flex items-center gap-4">
            <div
              className="h-24 w-24 shrink-0 overflow-hidden rounded-xl"
              style={{ background: AC.imgAreaBg, border: `1px solid ${AC.cardBorder}` }}
            >
              {imagePreview && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={imagePreview} alt="" className="h-full w-full object-contain" />
              )}
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => handlePickImage(e.target.files?.[0] ?? null)}
            />
            <button
              type="button"
              className="admin-btn-ghost"
              onClick={() => fileRef.current?.click()}
            >
              {t("prod.new.imagePick")}
            </button>
          </div>
        </AdminCard>

        <div>
          <button type="submit" className="admin-btn-accent" disabled={submitting}>
            {submitting ? <Spinner size={14} /> : null}
            {submitting ? t("prod.new.creating") : t("prod.new.create")}
          </button>
        </div>
      </motion.form>
    </div>
  );
}
