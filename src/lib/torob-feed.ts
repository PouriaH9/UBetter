import { PRODUCT_TRANSLATIONS } from "@/data/product-translations"
import { PRODUCT_IMAGES, DETAIL_IMAGES } from "@/assets/productImages"
import { medusa, MEDUSA_ENABLED } from "@/lib/medusa"
import FALLBACK_PRICES_IRR from "../../backend/data/product-prices.json"

/**
 * Torob extractor-API product shape.
 * Spec: https://seller.torob.com (JSON feed for custom, non-WooCommerce shops).
 * Prices must be in Toman.
 */
export interface TorobProduct {
  page_unique: string
  title: string
  subtitle: string
  current_price: string
  old_price: string
  availability: "instock" | "outofstock"
  category_name: string
  image_link: string
  image_links: string[]
  page_url: string
  short_desc: string
  spec: Record<string, string>
  guarantee: string
}

export const TOROB_PAGE_SIZE = 100

type CommerceInfo = { priceIrr?: number; inStock: boolean }

async function fetchMedusaCommerce(): Promise<Map<number, CommerceInfo>> {
  const map = new Map<number, CommerceInfo>()
  if (!MEDUSA_ENABLED) return map

  try {
    const { regions } = await medusa.store.region.list()
    const iran = regions?.find(
      (r: { id: string; name?: string; countries?: Array<{ iso_2?: string }> }) =>
        r.countries?.some((c) => c.iso_2 === "ir") || r.name === "Iran"
    )
    const regionId = iran?.id ?? regions?.[0]?.id

    const { products } = await medusa.store.product.list({
      limit: 100,
      fields: "+variants.calculated_price,+variants.inventory_quantity,+metadata",
      region_id: regionId ?? undefined,
    })

    for (const p of products ?? []) {
      const num = Number(
        (p as { metadata?: Record<string, unknown> }).metadata?.legacy_product_num
      )
      if (!Number.isFinite(num) || num < 1) continue
      const variant = (p as {
        variants?: Array<{
          calculated_price?: { calculated_amount?: number | null }
          inventory_quantity?: number
        }>
      }).variants?.[0]
      const priceIrr = variant?.calculated_price?.calculated_amount ?? undefined
      const inStock =
        variant?.inventory_quantity === undefined
          ? true
          : variant.inventory_quantity > 0
      map.set(num, { priceIrr: priceIrr ?? undefined, inStock })
    }
  } catch {
    // Feed falls back to the static price file below.
  }
  return map
}

function irrToTomanString(amountIrr: number): string {
  return String(Math.round(amountIrr / 10))
}

function absoluteUrl(baseUrl: string, path: string): string {
  return `${baseUrl.replace(/\/$/, "")}${path}`
}

/**
 * Builds the full Torob product list (all catalog products, newest-first is
 * irrelevant for a fixed catalog so we keep 1..N order).
 */
export async function buildTorobProducts(baseUrl: string): Promise<TorobProduct[]> {
  const commerce = await fetchMedusaCommerce()
  const fallbackPrices = FALLBACK_PRICES_IRR as Record<string, number>

  const products: TorobProduct[] = []

  for (const t of PRODUCT_TRANSLATIONS) {
    const num = t.productNum
    const live = commerce.get(num)
    const priceIrr = live?.priceIrr ?? fallbackPrices[String(num)]
    // Torob rejects products without a numeric price — skip quote-only items
    // that have no price anywhere.
    if (priceIrr === undefined || priceIrr <= 0) continue

    const mainImage = PRODUCT_IMAGES[num] ?? null
    const detailImage = DETAIL_IMAGES[num] ?? null
    const imageLinks = [mainImage, detailImage]
      .filter((p): p is string => Boolean(p))
      .map((p) => absoluteUrl(baseUrl, p))

    const spec: Record<string, string> = {
      "دسته‌بندی": t.category.fa,
    }
    t.features.forEach((f, i) => {
      spec[`ویژگی ${i + 1}`] = f.fa
    })

    products.push({
      page_unique: String(num),
      title: t.name.fa,
      subtitle: t.name.en,
      current_price: irrToTomanString(priceIrr),
      old_price: "",
      availability: (live?.inStock ?? true) ? "instock" : "outofstock",
      category_name: t.category.fa,
      image_link: imageLinks[0] ?? "",
      image_links: imageLinks,
      // fa is the default locale and has no URL prefix.
      page_url: absoluteUrl(baseUrl, `/products/${num}`),
      short_desc: t.description.fa,
      spec,
      guarantee: "گارانتی اصالت و خدمات پس از فروش یوبتر انرژی",
    })
  }

  return products
}

export function resolveSiteBaseUrl(requestOrigin: string): string {
  return (
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || requestOrigin
  )
}
