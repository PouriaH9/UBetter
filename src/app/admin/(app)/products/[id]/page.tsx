"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";

import { IconChevronLeft, IconExternal } from "@/components/admin/icons";
import {
  AC,
  ADMIN_EASE,
  AdminCard,
  Badge,
  ErrorNote,
  FieldRow,
  PageLoader,
  SectionLabel,
  Spinner,
  titleCase,
  type BadgeTone,
} from "@/components/admin/ui";
import {
  MEDUSA_ADMIN_APP_URL,
  adminSdk,
  deleteAdminProduct,
  formatIRR,
  pingStorefrontRevalidate,
  updateAdminProductBasics,
  updateAdminProductImages,
  updateAdminVariantPrice,
  uploadAdminFile,
} from "@/lib/medusa-admin";
import { useAdminI18n } from "@/lib/admin-i18n";
import { ProductLocaleCopyEditor } from "@/components/admin/product-locale-copy";
import {
  COPY_META_KEYS,
  copyFromMetadata,
  copyToMetadata,
  emptyCopyByLocale,
  firstFilledDescription,
  firstFilledTitle,
  type CopyByLocale,
} from "@/lib/product-i18n";

type VariantPrice = { id?: string; currency_code?: string; amount?: number };

type Variant = {
  id: string;
  title?: string;
  sku?: string | null;
  prices?: VariantPrice[];
};

type ProductImage = { id?: string; url: string };

type ProductDetail = {
  id: string;
  title?: string;
  handle?: string;
  status?: string;
  description?: string | null;
  thumbnail?: string | null;
  metadata?: Record<string, unknown> | null;
  variants?: Variant[];
  images?: ProductImage[];
};

const DETAIL_FIELDS =
  "*variants,*variants.prices,metadata,title,handle,status,description,thumbnail,*images";

function statusTone(status?: string): BadgeTone {
  if (status === "published") return "lime";
  if (status === "draft") return "amber";
  return "neutral";
}

function irrAmount(v: Variant): number | undefined {
  return v.prices?.find((p) => p.currency_code === "irr")?.amount;
}

const COPY_META_KEY_SET = new Set(COPY_META_KEYS);

export default function AdminProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { t, locale } = useAdminI18n();

  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Editable state
  const [priceDrafts, setPriceDrafts] = useState<Record<string, string>>({});
  const [savingVariant, setSavingVariant] = useState<string | null>(null);
  const [metaDrafts, setMetaDrafts] = useState<Record<string, string>>({});
  const [savingMeta, setSavingMeta] = useState(false);
  const [savingStatus, setSavingStatus] = useState(false);
  const [flash, setFlash] = useState<string | null>(null);
  const [copy, setCopy] = useState<CopyByLocale>(emptyCopyByLocale);
  const [savingBasics, setSavingBasics] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [updatingImages, setUpdatingImages] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  function applyProduct(p: ProductDetail) {
    setProduct(p);
    setCopy(
      copyFromMetadata(p.metadata, {
        title: p.title,
        description: p.description,
      })
    );
    const prices: Record<string, string> = {};
    for (const v of p.variants ?? []) {
      const amt = irrAmount(v);
      prices[v.id] = amt != null ? String(amt) : "";
    }
    setPriceDrafts(prices);
    const meta: Record<string, string> = {};
    for (const [k, val] of Object.entries(p.metadata ?? {})) {
      if (COPY_META_KEY_SET.has(k)) continue;
      if (typeof val === "string" || typeof val === "number") meta[k] = String(val);
    }
    setMetaDrafts(meta);
  }

  useEffect(() => {
    let cancelled = false;
    adminSdk.admin.product
      .retrieve(id, { fields: DETAIL_FIELDS })
      .then((res) => {
        if (!cancelled) applyProduct(res.product as unknown as ProductDetail);
      })
      .catch((e) => {
        if (!cancelled) setError(e?.message ?? t("prod.notFound"));
      });
    return () => {
      cancelled = true;
    };
  }, [id, t]);

  function showFlash(msg: string) {
    setFlash(msg);
    setTimeout(() => setFlash(null), 2200);
  }

  async function handleSavePrice(variant: Variant, amountOverride?: number) {
    const raw = amountOverride != null
      ? String(amountOverride)
      : priceDrafts[variant.id]?.replace(/[,\s]/g, "");
    const amount = raw === "" || raw == null ? 0 : Number(raw);
    if (!Number.isFinite(amount) || amount < 0) {
      setError(t("prod.invalidPrice"));
      return;
    }
    setError(null);
    setSavingVariant(variant.id);
    try {
      const p = (await updateAdminVariantPrice(id, variant, amount)) as ProductDetail;
      const mergedMeta = {
        ...(p.metadata ?? {}),
        purchase_mode: amount > 0 ? "online" : "quote",
      };
      const withMeta = (await updateAdminProductBasics(id, { metadata: mergedMeta })) as ProductDetail;
      applyProduct(withMeta);
      await pingStorefrontRevalidate(withMeta.metadata?.legacy_product_num as number | undefined);
      showFlash(amount > 0 ? t("prod.priceOk") : t("prod.callForOrder"));
    } catch (e) {
      setError((e as Error)?.message ?? t("prod.priceFail"));
    } finally {
      setSavingVariant(null);
    }
  }

  async function handleStatusChange(status: string) {
    if (!product || savingStatus || status === product.status) return;
    setSavingStatus(true);
    setError(null);
    try {
      const res = await adminSdk.admin.product.update(
        id,
        { status } as never,
        { fields: DETAIL_FIELDS }
      );
      applyProduct(res.product as unknown as ProductDetail);
      await pingStorefrontRevalidate(product.metadata?.legacy_product_num as number | undefined);
      showFlash(status === "published" ? t("prod.statusOk.published") : t("prod.statusOk.draft"));
    } catch (e) {
      setError((e as Error)?.message ?? t("prod.statusFail"));
    } finally {
      setSavingStatus(false);
    }
  }

  async function handleSaveMetadata() {
    if (!product || savingMeta) return;
    setSavingMeta(true);
    setError(null);
    try {
      const merged: Record<string, unknown> = { ...(product.metadata ?? {}) };
      for (const [k, val] of Object.entries(metaDrafts)) {
        const original = product.metadata?.[k];
        merged[k] = typeof original === "number" && val.trim() !== "" && !Number.isNaN(Number(val)) ? Number(val) : val;
      }
      const res = await adminSdk.admin.product.update(
        id,
        { metadata: merged } as never,
        { fields: DETAIL_FIELDS }
      );
      applyProduct(res.product as unknown as ProductDetail);
      await pingStorefrontRevalidate(product.metadata?.legacy_product_num as number | undefined);
      showFlash(t("prod.metaOk"));
    } catch (e) {
      setError((e as Error)?.message ?? t("prod.metaFail"));
    } finally {
      setSavingMeta(false);
    }
  }

  async function handleSaveBasics() {
    if (!product || savingBasics) return;
    setSavingBasics(true);
    setError(null);
    try {
      const p = await updateAdminProductBasics(id, {
        title: firstFilledTitle(copy) || product.title,
        description: firstFilledDescription(copy),
        metadata: {
          ...(product.metadata ?? {}),
          ...copyToMetadata(copy),
        },
      });
      applyProduct(p as ProductDetail);
      await pingStorefrontRevalidate((p as ProductDetail).metadata?.legacy_product_num as number | undefined);
      showFlash(t("prod.basicsOk"));
    } catch (e) {
      setError((e as Error)?.message ?? t("prod.basicsFail"));
    } finally {
      setSavingBasics(false);
    }
  }

  async function handleUploadImage(file: File | null) {
    if (!file || !product || uploadingImage) return;
    setUploadingImage(true);
    setError(null);
    try {
      const url = await uploadAdminFile(file);
      const images = [...(product.images ?? []), { url }];
      // First image automatically becomes the cover.
      const thumbnail = product.thumbnail ?? url;
      const p = await updateAdminProductImages(id, images, thumbnail);
      applyProduct(p as ProductDetail);
      await pingStorefrontRevalidate(product.metadata?.legacy_product_num as number | undefined);
      showFlash(t("prod.images.ok"));
    } catch (e) {
      setError((e as Error)?.message ?? t("prod.images.fail"));
    } finally {
      setUploadingImage(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function handleSetThumbnail(url: string) {
    if (!product || updatingImages) return;
    setUpdatingImages(true);
    setError(null);
    try {
      const p = await updateAdminProductImages(id, product.images ?? [], url);
      applyProduct(p as ProductDetail);
      await pingStorefrontRevalidate(product.metadata?.legacy_product_num as number | undefined);
      showFlash(t("prod.images.ok"));
    } catch (e) {
      setError((e as Error)?.message ?? t("prod.images.fail"));
    } finally {
      setUpdatingImages(false);
    }
  }

  async function handleRemoveImage(url: string) {
    if (!product || updatingImages) return;
    setUpdatingImages(true);
    setError(null);
    try {
      const images = (product.images ?? []).filter((img) => img.url !== url);
      const thumbnail =
        product.thumbnail === url ? images[0]?.url ?? null : product.thumbnail ?? null;
      const p = await updateAdminProductImages(id, images, thumbnail);
      applyProduct(p as ProductDetail);
      await pingStorefrontRevalidate(product.metadata?.legacy_product_num as number | undefined);
      showFlash(t("prod.images.ok"));
    } catch (e) {
      setError((e as Error)?.message ?? t("prod.images.fail"));
    } finally {
      setUpdatingImages(false);
    }
  }

  async function handleDelete() {
    if (!product || deleting) return;
    if (!window.confirm(t("prod.deleteConfirm"))) return;
    setDeleting(true);
    setError(null);
    try {
      await deleteAdminProduct(id, product.metadata?.legacy_product_num as number | undefined);
      router.push("/admin/products");
    } catch (e) {
      setError((e as Error)?.message ?? t("prod.deleteFail"));
      setDeleting(false);
    }
  }

  if (error && !product) return <ErrorNote message={error} />;
  if (!product) return <PageLoader label={t("prod.loadingDetail")} />;

  const complexMeta = Object.entries(product.metadata ?? {}).filter(
    ([k, v]) => !COPY_META_KEY_SET.has(k) && typeof v !== "string" && typeof v !== "number"
  );
  const legacyNum = product.metadata?.legacy_product_num;

  return (
    <div>
      <Link
        href="/admin/products"
        className="mb-4 inline-flex items-center gap-1 text-[12.5px] font-medium"
        style={{ color: AC.text3 }}
      >
        <IconChevronLeft size={13} className="rtl:rotate-180" /> {t("prod.back")}
      </Link>

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: ADMIN_EASE }}
        className="mb-6 flex flex-wrap items-center gap-4"
      >
        <div
          className="h-14 w-14 shrink-0 overflow-hidden rounded-xl"
          style={{ background: AC.imgAreaBg, border: `1px solid ${AC.cardBorder}` }}
        >
          {product.thumbnail && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={product.thumbnail} alt="" className="h-full w-full object-contain" />
          )}
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-xl font-semibold tracking-tight" style={{ color: AC.text1 }}>
              {product.title}
            </h1>
            <Badge tone={statusTone(product.status)}>
              {product.status === "published" || product.status === "draft"
                ? t(`status.${product.status}`)
                : titleCase(product.status)}
            </Badge>
          </div>
          <div className="mt-1 text-[12px]" style={{ color: AC.text4 }} dir="ltr">
            /{product.handle}
            {legacyNum != null ? ` · catalog #${legacyNum}` : ""}
          </div>
        </div>
        <div className="ms-auto flex items-center gap-2">
          {legacyNum != null && (
            <a href={`/products/${legacyNum}`} target="_blank" rel="noreferrer" className="admin-btn-ghost">
              {t("prod.viewStore")} <IconExternal size={12} />
            </a>
          )}
          <a
            href={`${MEDUSA_ADMIN_APP_URL}/products/${product.id}`}
            target="_blank"
            rel="noreferrer"
            className="admin-btn-ghost"
          >
            {t("prod.medusa")} <IconExternal size={12} />
          </a>
        </div>
      </motion.div>

      {error && (
        <div className="mb-4">
          <ErrorNote message={error} />
        </div>
      )}
      {flash && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-4 rounded-xl px-4 py-3 text-[13px]"
          style={{ color: AC.accent, background: AC.accentBg, border: `1px solid ${AC.accentBorder}` }}
        >
          {flash}
        </motion.div>
      )}

      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        {/* Left column */}
        <div className="flex min-w-0 flex-col gap-4">
          <AdminCard>
            <div className="flex items-center justify-between gap-3">
              <SectionLabel>{t("prod.images")}</SectionLabel>
              <div>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleUploadImage(e.target.files?.[0] ?? null)}
                />
                <button
                  type="button"
                  className="admin-btn-ghost !px-3 !py-1.5 text-[12px]"
                  disabled={uploadingImage}
                  onClick={() => fileRef.current?.click()}
                >
                  {uploadingImage ? <Spinner size={12} /> : null}
                  {uploadingImage ? t("prod.images.uploading") : t("prod.images.upload")}
                </button>
              </div>
            </div>
            {(product.images ?? []).length === 0 && !product.thumbnail ? (
              <p className="mt-3 text-[13px]" style={{ color: AC.text3 }}>
                {t("prod.images.empty")}
              </p>
            ) : (
              <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4">
                {(product.images?.length ? product.images : product.thumbnail ? [{ url: product.thumbnail }] : []).map((img) => {
                  const isCover = product.thumbnail === img.url;
                  return (
                    <div
                      key={img.url}
                      className="overflow-hidden rounded-xl"
                      style={{ border: `1px solid ${isCover ? AC.accentBorder : AC.cardBorder}` }}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={img.url} alt="" className="h-24 w-full object-contain" style={{ background: AC.imgAreaBg }} />
                      <div className="flex gap-1 p-1.5">
                        <button
                          type="button"
                          className="flex-1 rounded-md px-1 py-1 text-[10px]"
                          style={{ color: isCover ? AC.accent : AC.text3 }}
                          disabled={updatingImages || isCover}
                          onClick={() => handleSetThumbnail(img.url)}
                        >
                          {t("prod.images.setThumb")}
                        </button>
                        <button
                          type="button"
                          className="rounded-md px-1.5 py-1 text-[10px]"
                          style={{ color: "#f87171" }}
                          disabled={updatingImages}
                          onClick={() => handleRemoveImage(img.url)}
                        >
                          {t("prod.images.remove")}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </AdminCard>

          <AdminCard>
            <div className="flex items-center justify-between">
              <SectionLabel>{t("prod.basics")}</SectionLabel>
              <button
                className="admin-btn-ghost !px-3 !py-1.5 text-[12px]"
                onClick={handleSaveBasics}
                disabled={savingBasics}
              >
                {savingBasics ? <Spinner size={12} /> : null}
                {t("common.save")}
              </button>
            </div>
            <div className="mt-3">
              <ProductLocaleCopyEditor value={copy} onChange={setCopy} />
            </div>
          </AdminCard>

          <AdminCard pad={false}>
            <div className="px-5 pt-5">
              <SectionLabel>{t("prod.variantsPricing")}</SectionLabel>
            </div>
            <div className="mt-3 pb-3">
              {(product.variants ?? []).map((v, i) => {
                const current = irrAmount(v);
                const draft = priceDrafts[v.id] ?? "";
                const dirty = draft.replace(/[,\s]/g, "") !== (current != null ? String(current) : "");
                return (
                  <div
                    key={v.id}
                    className="flex flex-wrap items-center gap-3 px-5 py-3.5"
                    style={{ borderTop: i > 0 ? `1px solid ${AC.divider}` : undefined }}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[13.5px] font-medium" style={{ color: AC.text1 }}>
                        {v.title ?? t("prod.defaultVariant")}
                      </div>
                      <div className="mt-0.5 text-[11.5px] tabular-nums" style={{ color: AC.text4 }} dir="ltr">
                        {v.sku ?? t("prod.noSku")} · {t("prod.current")} {formatIRR(current, locale)}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        className="admin-input !w-36 !py-2 text-end text-[13px] tabular-nums"
                        inputMode="numeric"
                        placeholder={t("prod.amountPh")}
                        value={draft}
                        dir="ltr"
                        onChange={(e) =>
                          setPriceDrafts((prev) => ({ ...prev, [v.id]: e.target.value }))
                        }
                      />
                      <button
                        className="admin-btn-accent !px-4 !py-2 text-[13px]"
                        disabled={!dirty || savingVariant === v.id}
                        onClick={() => handleSavePrice(v)}
                      >
                        {savingVariant === v.id ? <Spinner size={13} /> : null}
                        {t("common.save")}
                      </button>
                      <button
                        className="admin-btn-ghost !px-3 !py-2 text-[12px]"
                        disabled={savingVariant === v.id || current === 0}
                        onClick={() => handleSavePrice(v, 0)}
                      >
                        {t("prod.callForOrder")}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </AdminCard>

          <AdminCard>
            <div className="flex items-center justify-between">
              <SectionLabel>{t("prod.metadata")}</SectionLabel>
              <button
                className="admin-btn-ghost !px-3 !py-1.5 text-[12px]"
                onClick={handleSaveMetadata}
                disabled={savingMeta || Object.keys(metaDrafts).length === 0}
              >
                {savingMeta ? <Spinner size={12} /> : null}
                {t("prod.saveMeta")}
              </button>
            </div>
            {Object.keys(metaDrafts).length === 0 && complexMeta.length === 0 ? (
              <p className="mt-3 text-[13px]" style={{ color: AC.text3 }}>
                {t("prod.noMeta")}
              </p>
            ) : (
              <div className="mt-3 flex flex-col gap-2.5">
                {Object.entries(metaDrafts).map(([k, val]) => (
                  <label key={k} className="flex flex-col gap-1">
                    <span className="text-[10.5px] font-semibold uppercase tracking-[0.14em]" style={{ color: AC.text3 }}>
                      {k}
                    </span>
                    <input
                      className="admin-input !py-2 text-[13px]"
                      value={val}
                      dir="auto"
                      onChange={(e) => setMetaDrafts((prev) => ({ ...prev, [k]: e.target.value }))}
                    />
                  </label>
                ))}
                {complexMeta.map(([k]) => (
                  <div key={k} className="flex items-center justify-between gap-3 py-1">
                    <span className="text-[10.5px] font-semibold uppercase tracking-[0.14em]" style={{ color: AC.text3 }}>
                      {k}
                    </span>
                    <span className="text-[12px]" style={{ color: AC.text4 }}>
                      {t("prod.structured")}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </AdminCard>
        </div>

        {/* Right column */}
        <div className="flex flex-col gap-4">
          <AdminCard>
            <SectionLabel>{t("prod.visibility")}</SectionLabel>
            <div className="mt-3 flex flex-col gap-2">
              {["published", "draft"].map((s) => {
                const active = product.status === s;
                return (
                  <button
                    key={s}
                    onClick={() => handleStatusChange(s)}
                    disabled={savingStatus}
                    className="flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-start text-[13px] font-medium transition-colors"
                    style={{
                      color: active ? AC.accent : AC.text2,
                      background: active ? AC.accentBg : AC.statBg,
                      border: `1px solid ${active ? AC.accentBorder : AC.cardBorder}`,
                    }}
                  >
                    <span className="h-2 w-2 rounded-full" style={{ background: active ? AC.accent : AC.text4 }} />
                    {t(`status.${s}`)}
                  </button>
                );
              })}
            </div>
            <p className="mt-3 text-[11.5px] leading-relaxed" style={{ color: AC.text4 }}>
              {t("prod.visibilityHint")}
            </p>
          </AdminCard>

          <AdminCard>
            <SectionLabel>{t("prod.details")}</SectionLabel>
            <div className="mt-2">
              <FieldRow label={t("prod.handle")} value={<span className="text-[12px]" dir="ltr">/{product.handle}</span>} />
              <FieldRow label={t("prod.variants")} value={product.variants?.length ?? 0} />
              <FieldRow
                label={t("prod.id")}
                value={<span className="break-all text-[11px] tabular-nums" dir="ltr">{product.id}</span>}
              />
            </div>
            {product.description && (
              <div className="mt-4">
                <SectionLabel>{t("prod.description")}</SectionLabel>
                <p
                  className="mt-2 max-h-48 overflow-y-auto whitespace-pre-wrap rounded-xl p-3.5 text-[12.5px] leading-relaxed"
                  style={{ color: AC.text2, background: AC.statBg, border: `1px solid ${AC.statBorder}` }}
                  dir="auto"
                >
                  {product.description}
                </p>
              </div>
            )}
          </AdminCard>

          <AdminCard>
            <SectionLabel>{t("prod.delete")}</SectionLabel>
            <p className="mt-2 text-[12px] leading-relaxed" style={{ color: AC.text4 }}>
              {t("prod.deleteConfirm")}
            </p>
            <button
              type="button"
              className="mt-3 w-full rounded-xl px-3 py-2.5 text-[13px] font-medium"
              style={{ color: "#f87171", border: "1px solid rgba(248,113,113,0.3)" }}
              disabled={deleting}
              onClick={handleDelete}
            >
              {deleting ? <Spinner size={13} /> : t("prod.delete")}
            </button>
          </AdminCard>
        </div>
      </div>
    </div>
  );
}
