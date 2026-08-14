import { revalidatePath } from "next/cache"
import { NextRequest, NextResponse } from "next/server"
import { defaultLocale } from "@/i18n/config"
import { clearProductCache } from "@/lib/products"

/**
 * Same-origin cache bust used by the custom admin after product edits.
 * The Medusa subscriber still hits /api/revalidate with the shared secret.
 */
export async function POST(req: NextRequest) {
  const tags = req.nextUrl.searchParams.get("tags") ?? "products"
  clearProductCache()

  for (const tag of tags.split(",")) {
    const trimmed = tag.trim()
    if (trimmed.startsWith("product-")) {
      const productNum = trimmed.replace("product-", "")
      revalidatePath(`/products/${productNum}`)
      revalidatePath(`/${defaultLocale}/products/${productNum}`)
      revalidatePath(`/en/products/${productNum}`)
      revalidatePath(`/zh/products/${productNum}`)
      revalidatePath(`/de/products/${productNum}`)
    }
  }

  revalidatePath("/products")
  revalidatePath(`/${defaultLocale}/products`)
  revalidatePath("/en/products")
  revalidatePath("/zh/products")
  revalidatePath("/de/products")

  return NextResponse.json({ revalidated: true, tags: tags.split(",") })
}
