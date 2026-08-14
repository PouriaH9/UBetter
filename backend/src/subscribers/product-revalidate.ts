import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"

async function pingStorefront(
  storefrontUrl: string,
  secret: string,
  tags: string[]
) {
  for (const tag of tags) {
    try {
      await fetch(
        `${storefrontUrl}/api/revalidate?secret=${secret}&tags=${encodeURIComponent(tag)}`,
        { method: "POST" }
      )
    } catch {
      // Storefront may be offline during backend-only deploys
    }
  }
}

export default async function productUpdatedHandler({
  event: { data },
  container,
}: SubscriberArgs<{ id: string }>) {
  const storefrontUrl = process.env.STOREFRONT_URL
  const secret = process.env.REVALIDATE_SECRET
  if (!storefrontUrl || !secret) return

  const tags = ["products"]
  try {
    const query = container.resolve(ContainerRegistrationKeys.QUERY)
    const { data: rows } = await query.graph({
      entity: "product",
      fields: ["id", "metadata"],
      filters: { id: data.id },
    })
    const num = Number(
      (rows?.[0] as { metadata?: Record<string, unknown> } | undefined)?.metadata
        ?.legacy_product_num
    )
    if (Number.isFinite(num) && num >= 1) tags.unshift(`product-${num}`)
  } catch {
    tags.unshift(`product-${data.id}`)
  }

  await pingStorefront(storefrontUrl, secret, tags)
}

export const config: SubscriberConfig = {
  event: ["product.updated", "product.created", "product.deleted"],
}
