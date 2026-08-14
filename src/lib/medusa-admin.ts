import Medusa from "@medusajs/js-sdk";
import { ADMIN_AUTH_COOKIE } from "./admin-constants";
import {
  copyToMetadata,
  firstFilledDescription,
  firstFilledTitle,
  type CopyByLocale,
} from "./product-i18n";

const baseUrl =
  typeof window !== "undefined"
    ? "/api/medusa"
    : process.env.NEXT_PUBLIC_MEDUSA_URL || "http://localhost:9000";

/**
 * Admin SDK — JWT auth, token persisted in localStorage under its own key so
 * it never collides with the storefront client. Only ever used from client
 * components (the whole /admin surface is client-rendered).
 */
export const adminSdk = new Medusa({
  baseUrl,
  auth: {
    type: "jwt",
    jwtTokenStorageKey: "ube_admin_jwt",
  },
});

export const MEDUSA_ADMIN_APP_URL = `${baseUrl}/app`;

// ── Auth ─────────────────────────────────────────────────────────────────────

function setAuthFlagCookie(on: boolean) {
  const secure =
    typeof window !== "undefined" && window.location.protocol === "https:"
      ? "; secure"
      : "";
  document.cookie = on
    ? `${ADMIN_AUTH_COOKIE}=1; path=/; max-age=${60 * 60 * 24 * 7}; samesite=lax${secure}`
    : `${ADMIN_AUTH_COOKIE}=; path=/; max-age=0; samesite=lax${secure}`;
}

export async function adminLogin(email: string, password: string): Promise<void> {
  let result: unknown;
  try {
    result = await adminSdk.auth.login("user", "emailpass", { email, password });
  } catch (e: unknown) {
    const err = e as { status?: number; message?: string; cause?: { code?: string } };
    if (
      err?.cause?.code === "ECONNREFUSED" ||
      err?.message?.includes("Failed to fetch") ||
      err?.message?.includes("NetworkError")
    ) {
      throw new Error("BACKEND_UNAVAILABLE");
    }
    throw new Error("INVALID_CREDENTIALS");
  }

  if (typeof result === "string") {
    setAuthFlagCookie(true);
    return;
  }

  if (result && typeof result === "object" && "location" in result) {
    throw new Error("OAUTH_REQUIRED");
  }

  if (result && typeof result === "object" && ("mfa_required" in result || "verification_required" in result)) {
    throw new Error("MFA_REQUIRED");
  }

  throw new Error("INVALID_CREDENTIALS");
}

export async function adminLogout(): Promise<void> {
  try {
    await adminSdk.auth.logout();
  } catch {
    // token may already be invalid — still clear local state
  }
  setAuthFlagCookie(false);
}

export type AdminUser = {
  id: string;
  email: string;
  first_name?: string | null;
  last_name?: string | null;
};

export async function fetchAdminMe(): Promise<AdminUser> {
  const { user } = await adminSdk.admin.user.me();
  return user as AdminUser;
}

// ── Enquiries (custom backend routes) ───────────────────────────────────────

export const ENQUIRY_STATUSES = ["new", "in_progress", "done"] as const;
export type EnquiryStatus = (typeof ENQUIRY_STATUSES)[number];

export type EnquiryItem = {
  productNum: number;
  name: string;
  category: string;
  qty: number;
};

export type Enquiry = {
  id: string;
  status: EnquiryStatus;
  submitted_at: string;
  updated_at?: string;
  admin_note?: string;
  fullName: string;
  phone: string;
  email?: string;
  company?: string;
  province: string;
  city?: string;
  buildingType: string;
  capacity?: string;
  timeline?: string;
  budget?: string;
  notes?: string;
  items: EnquiryItem[];
  locale?: string;
};

export async function listEnquiries(status?: EnquiryStatus): Promise<{
  enquiries: Enquiry[];
  count: number;
}> {
  return adminSdk.client.fetch("/admin/enquiries", {
    query: status ? { status } : undefined,
  });
}

export async function getEnquiry(id: string): Promise<Enquiry> {
  const { enquiry } = await adminSdk.client.fetch<{ enquiry: Enquiry }>(
    `/admin/enquiries/${id}`
  );
  return enquiry;
}

export async function updateEnquiry(
  id: string,
  body: { status?: EnquiryStatus; admin_note?: string }
): Promise<Enquiry> {
  const { enquiry } = await adminSdk.client.fetch<{ enquiry: Enquiry }>(
    `/admin/enquiries/${id}`,
    { method: "PATCH", body }
  );
  return enquiry;
}

export async function deleteEnquiry(id: string): Promise<void> {
  await adminSdk.client.fetch(`/admin/enquiries/${id}`, { method: "DELETE" });
}

// ── Products (create / delete / images) ─────────────────────────────────────

const PRODUCT_DETAIL_FIELDS =
  "*variants,*variants.prices,metadata,title,handle,status,description,thumbnail,*images";

async function storefrontSalesChannelIds(): Promise<string[]> {
  const { sales_channels } = await adminSdk.admin.salesChannel.list({ limit: 50 });
  return (sales_channels ?? []).filter((c) => !c.is_disabled).map((c) => c.id);
}

async function defaultShippingProfileId(): Promise<string | undefined> {
  const { shipping_profiles } = await adminSdk.admin.shippingProfile.list({ limit: 1 });
  return shipping_profiles?.[0]?.id;
}

/** Next free catalog number so new products render on the storefront. */
export async function nextLegacyProductNum(): Promise<number> {
  const { products } = await adminSdk.admin.product.list({
    limit: 200,
    fields: "id,metadata",
  });
  let max = 23;
  for (const p of products ?? []) {
    const n = Number((p.metadata as Record<string, unknown> | null)?.legacy_product_num);
    if (Number.isFinite(n) && n > max) max = n;
  }
  return max + 1;
}

export async function uploadAdminFile(file: File): Promise<string> {
  const { files } = await adminSdk.admin.upload.create({ files: [file] });
  const url = files?.[0]?.url;
  if (!url) throw new Error("Upload failed");
  return url;
}

export type AdminProductCopy = {
  copy: CopyByLocale;
};

function productMetadata(copy: CopyByLocale, extra: Record<string, unknown> = {}) {
  return {
    ...extra,
    ...copyToMetadata(copy),
  };
}

export async function createAdminProduct(input: AdminProductCopy & {
  priceIrr: number;
  imageUrl?: string;
}): Promise<{ id: string }> {
  const [channelIds, shippingProfileId, legacyNum] = await Promise.all([
    storefrontSalesChannelIds(),
    defaultShippingProfileId(),
    nextLegacyProductNum(),
  ]);

  const handleBase = `ubetter-product-${legacyNum}`;
  const priceIrr = Number.isFinite(input.priceIrr) && input.priceIrr > 0 ? input.priceIrr : 0;
  const title = firstFilledTitle(input.copy) || "Untitled product";
  const description = firstFilledDescription(input.copy) || undefined;

  const { product } = await adminSdk.admin.product.create({
    title,
    handle: handleBase,
    description,
    status: "published",
    options: [{ title: "Default", values: ["Default"] }],
    variants: [
      {
        title: "Default",
        options: { Default: "Default" },
        manage_inventory: false,
        prices: [{ currency_code: "irr", amount: priceIrr }],
      },
    ],
    images: input.imageUrl ? [{ url: input.imageUrl }] : undefined,
    thumbnail: input.imageUrl,
    metadata: productMetadata(input.copy, {
      legacy_product_num: legacyNum,
      purchase_mode: priceIrr > 0 ? "online" : "quote",
    }),
    sales_channels: channelIds.length ? channelIds.map((id) => ({ id })) : undefined,
    shipping_profile_id: shippingProfileId,
  } as never);

  await pingStorefrontRevalidate(legacyNum);
  return { id: (product as { id: string }).id };
}

/** Best-effort: tell the Next.js storefront to drop ISR/cache for this product. */
export async function pingStorefrontRevalidate(productNum?: number | string): Promise<void> {
  try {
    if (typeof window === "undefined") return;
    const tags = productNum != null ? `product-${productNum},products` : "products";
    await fetch(`/api/storefront-revalidate?tags=${encodeURIComponent(tags)}`, {
      method: "POST",
    });
    window.dispatchEvent(new Event("ubetter-catalog-changed"));
  } catch {
    // Storefront revalidation is best-effort; Medusa subscriber also fires.
  }
}

export async function deleteAdminProduct(id: string, productNum?: number | string): Promise<void> {
  await adminSdk.admin.product.delete(id);
  await pingStorefrontRevalidate(productNum);
}

export type AdminProductImage = { id?: string; url: string };

export async function updateAdminProductImages(
  id: string,
  images: AdminProductImage[],
  thumbnail: string | null
): Promise<unknown> {
  const res = await adminSdk.admin.product.update(
    id,
    {
      images: images.map((i) => ({ url: i.url })),
      thumbnail: thumbnail ?? "",
    } as never,
    { fields: PRODUCT_DETAIL_FIELDS }
  );
  return res.product;
}

export async function updateAdminProductBasics(
  id: string,
  input: {
    title?: string;
    description?: string;
    metadata?: Record<string, unknown>;
  }
): Promise<unknown> {
  const res = await adminSdk.admin.product.update(id, input as never, {
    fields: PRODUCT_DETAIL_FIELDS,
  });
  return res.product;
}

export async function updateAdminVariantPrice(
  productId: string,
  variant: { id: string; prices?: { id?: string; currency_code?: string; amount?: number }[] },
  amountIrr: number
): Promise<unknown> {
  const existing = (variant.prices ?? []).map((p) => ({
    id: p.id,
    currency_code: p.currency_code,
    amount: p.currency_code === "irr" ? amountIrr : p.amount,
  }));
  const hasIrr = existing.some((p) => p.currency_code === "irr");
  const prices = hasIrr ? existing : [...existing, { currency_code: "irr", amount: amountIrr }];
  const res = await adminSdk.admin.product.updateVariant(
    productId,
    variant.id,
    { prices } as never,
    { fields: PRODUCT_DETAIL_FIELDS }
  );
  return res.product;
}

// ── Formatters ───────────────────────────────────────────────────────────────

export function formatIRR(
  amount: number | null | undefined,
  locale: "fa" | "en" = "en"
): string {
  if (amount == null) return "—";
  const formatted = new Intl.NumberFormat(locale === "fa" ? "fa-IR" : "en-US").format(amount);
  return locale === "fa" ? `${formatted} ریال` : `${formatted} IRR`;
}

export function formatDate(
  value: string | Date | null | undefined,
  locale: "fa" | "en" = "en"
): string {
  if (!value) return "—";
  const d = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString(locale === "fa" ? "fa-IR" : "en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatDateShort(
  value: string | Date | null | undefined,
  locale: "fa" | "en" = "en"
): string {
  if (!value) return "—";
  const d = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString(locale === "fa" ? "fa-IR" : "en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}
