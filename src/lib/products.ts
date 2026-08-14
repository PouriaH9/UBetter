import type { Locale } from "@/i18n/config"
import { tx, type T } from "@/data/product-categories"
import { getProductTranslation } from "@/data/product-translations"
import { medusa, MEDUSA_ENABLED } from "@/lib/medusa"
import {
  parseList,
  STORE_LOCALES,
  zipLocalized,
} from "@/lib/product-i18n"

export type MergedProduct = {
  productNum: number
  medusaProductId?: string
  variantId?: string
  handle?: string
  name: T
  category: T
  description: T
  features: T[]
  applications: T[]
  priceIrr?: number
  priceLabel?: string
  inStock: boolean
  imageUrl?: string
  imageUrls: string[]
  purchaseMode: "online" | "quote"
}

/** Products with no price (or price 0) are sold via "call to order". */
export function isCallForOrder(p: { priceIrr?: number }): boolean {
  return p.priceIrr === undefined || p.priceIrr <= 0
}

export const STATIC_PRODUCT_COUNT = 23

type MedusaProductData = {
  id: string
  title?: string
  description?: string | null
  handle?: string
  thumbnail?: string | null
  images?: Array<{ url?: string | null }>
  variants?: Array<{
    id: string
    calculated_price?: { calculated_amount?: number | null }
    inventory_quantity?: number
  }>
  metadata?: Record<string, unknown>
}

const productCache = new Map<number, MergedProduct>()
let regionIdCache: string | null = null
let listCache: Promise<MedusaProductData[]> | null = null
let listCacheAt = 0
const LIST_TTL_MS = 0

export function formatPrice(amountIrr: number, locale: Locale): string {
  const toman = Math.round(amountIrr / 10)
  if (locale === "fa") {
    return `${toman.toLocaleString("fa-IR")} تومان`
  }
  return `${toman.toLocaleString("en-US")} Toman`
}

function legacyNum(p: MedusaProductData): number | null {
  const n = Number(p.metadata?.legacy_product_num)
  if (Number.isFinite(n) && n >= 1) return n
  const handleMatch = p.handle?.match(/(?:ubetter-product-|ess-)(\d+)/i)
  if (handleMatch) {
    const fromHandle = Number(handleMatch[1])
    if (Number.isFinite(fromHandle) && fromHandle >= 1) return fromHandle
  }
  return null
}

function metaStr(meta: Record<string, unknown> | undefined, key: string): string {
  const v = meta?.[key]
  return typeof v === "string" ? v : ""
}

function mergeProduct(productNum: number, medusaData?: MedusaProductData): MergedProduct {
  const translation = getProductTranslation(productNum)
  const meta = medusaData?.metadata

  const titleFa = metaStr(meta, "title_fa")
  const titleEn = metaStr(meta, "title_en")
  const titleZh = metaStr(meta, "title_zh")
  const titleDe = metaStr(meta, "title_de")
  const descFa = metaStr(meta, "description_fa")
  const descEn = metaStr(meta, "description_en")
  const descZh = metaStr(meta, "description_zh")
  const descDe = metaStr(meta, "description_de")
  const catFa = metaStr(meta, "category_fa")
  const catEn = metaStr(meta, "category_en")
  const catZh = metaStr(meta, "category_zh")
  const catDe = metaStr(meta, "category_de")

  const fallbackTitle = medusaData?.title ?? `Product ${productNum}`
  const fallbackDesc = medusaData?.description ?? ""

  const name: T = {
    fa: titleFa || translation?.name.fa || fallbackTitle,
    en: titleEn || translation?.name.en || fallbackTitle,
    zh: titleZh || translation?.name.zh,
    de: titleDe || translation?.name.de,
  }
  const category: T = {
    fa: catFa || translation?.category.fa || "سایر محصولات",
    en: catEn || translation?.category.en || "Other Products",
    zh: catZh || translation?.category.zh,
    de: catDe || translation?.category.de,
  }
  const description: T = {
    fa: descFa || translation?.description.fa || fallbackDesc,
    en: descEn || translation?.description.en || fallbackDesc,
    zh: descZh || translation?.description.zh,
    de: descDe || translation?.description.de,
  }

  const featureLists = {
    fa: parseList(meta?.features_fa),
    en: parseList(meta?.features_en),
    zh: parseList(meta?.features_zh),
    de: parseList(meta?.features_de),
  }
  const applicationLists = {
    fa: parseList(meta?.applications_fa),
    en: parseList(meta?.applications_en),
    zh: parseList(meta?.applications_zh),
    de: parseList(meta?.applications_de),
  }

  const features = STORE_LOCALES.some((l) => featureLists[l].length)
    ? zipLocalized(featureLists)
    : translation?.features ?? []
  const applications = STORE_LOCALES.some((l) => applicationLists[l].length)
    ? zipLocalized(applicationLists)
    : translation?.applications ?? []

  const variant = medusaData?.variants?.[0]
  const priceIrr = variant?.calculated_price?.calculated_amount ?? undefined
  const inStock =
    variant?.inventory_quantity === undefined
      ? true
      : variant.inventory_quantity > 0

  const imageUrls = [
    medusaData?.thumbnail,
    ...(medusaData?.images ?? []).map((img) => img.url),
  ].filter((u): u is string => Boolean(u))
  const uniqueImages = [...new Set(imageUrls)]

  return {
    productNum,
    medusaProductId: medusaData?.id,
    variantId: variant?.id,
    handle: medusaData?.handle,
    name,
    category,
    description,
    features,
    applications,
    priceIrr: priceIrr ?? undefined,
    priceLabel: undefined,
    inStock,
    imageUrl: uniqueImages[0],
    imageUrls: uniqueImages,
    purchaseMode:
      (medusaData?.metadata?.purchase_mode as "online" | "quote") ||
      (priceIrr && priceIrr > 0 ? "online" : "quote"),
  }
}

export async function getRegionId(): Promise<string | null> {
  if (regionIdCache) return regionIdCache
  if (!MEDUSA_ENABLED) return null

  try {
    const { regions } = await medusa.store.region.list()
    const iran = regions?.find(
      (r: { id: string; name?: string; countries?: Array<{ iso_2?: string }> }) =>
        r.countries?.some((c) => c.iso_2 === "ir") || r.name === "Iran"
    )
    regionIdCache = iran?.id ?? regions?.[0]?.id ?? null
    return regionIdCache
  } catch {
    return null
  }
}

/** One Medusa list call, shared by all product lookups. Short TTL so admin edits show up. */
async function fetchMedusaProductList(): Promise<MedusaProductData[]> {
  if (!MEDUSA_ENABLED) return []
  if (listCache && Date.now() - listCacheAt < LIST_TTL_MS) return listCache

  listCacheAt = Date.now()
  listCache = (async () => {
    try {
      const regionId = await getRegionId()
      // calculated_price requires a region; without it Medusa 400s the whole list.
      const { products } = await medusa.store.product.list({
        limit: 100,
        fields: regionId
          ? "+variants.calculated_price,+variants.inventory_quantity,+metadata,*images"
          : "+variants.inventory_quantity,+metadata,*images",
        region_id: regionId ?? undefined,
      })
      return (products ?? []) as MedusaProductData[]
    } catch (err) {
      console.error("[catalog] Medusa store product list failed", err)
      listCache = null
      return []
    }
  })()
  return listCache
}

export async function fetchMedusaProductByNum(
  productNum: number
): Promise<MergedProduct> {
  const list = await fetchMedusaProductList()
  const match = list.find((p) => legacyNum(p) === productNum)
  const translation = getProductTranslation(productNum)

  if (!match && !translation) {
    throw new Error(`Product ${productNum} not found`)
  }
  // When Medusa is live, a missing published product is treated as deleted.
  if (MEDUSA_ENABLED && list.length > 0 && !match) {
    throw new Error(`Product ${productNum} not found`)
  }

  const merged = mergeProduct(productNum, match)
  if (merged.priceIrr !== undefined && merged.priceIrr > 0) {
    merged.priceLabel = formatPrice(merged.priceIrr, "en")
  }
  productCache.set(productNum, merged)
  return merged
}

/**
 * Storefront catalog: Medusa published products when the backend is up,
 * otherwise the static 1..23 catalog.
 */
export async function fetchAllMergedProducts(
  locale: Locale
): Promise<MergedProduct[]> {
  const list = await fetchMedusaProductList()

  const byNum = new Map<number, MedusaProductData>()
  let fallbackNum = 10000
  for (const p of list) {
    const n = legacyNum(p)
    if (n !== null && !byNum.has(n)) byNum.set(n, p)
    else if (n === null) {
      fallbackNum += 1
      byNum.set(fallbackNum, p)
    }
  }

  const nums = new Set<number>()
  if (MEDUSA_ENABLED && byNum.size > 0) {
    for (const n of byNum.keys()) nums.add(n)
  } else {
    for (let i = 1; i <= STATIC_PRODUCT_COUNT; i++) nums.add(i)
    for (const n of byNum.keys()) nums.add(n)
  }

  const products = Array.from(nums)
    .sort((a, b) => a - b)
    .map((n) => mergeProduct(n, byNum.get(n)))

  return products.map((p) => ({
    ...p,
    priceLabel:
      p.priceIrr !== undefined && p.priceIrr > 0
        ? formatPrice(p.priceIrr, locale)
        : undefined,
  }))
}

export function getLocalizedProductName(
  product: MergedProduct,
  locale: Locale
): string {
  return tx(product.name, locale)
}

export function clearProductCache() {
  productCache.clear()
  regionIdCache = null
  listCache = null
  listCacheAt = 0
}
