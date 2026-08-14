import { NextRequest, NextResponse } from "next/server"
import {
  buildTorobProducts,
  resolveSiteBaseUrl,
  type TorobProduct,
} from "@/lib/torob-feed"

export const dynamic = "force-dynamic"

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;")
}

function itemXml(p: TorobProduct): string {
  const availability = p.availability === "instock" ? "in stock" : "out of stock"
  return `    <item>
      <g:id>${escapeXml(p.page_unique)}</g:id>
      <g:title>${escapeXml(p.title)}</g:title>
      <g:description>${escapeXml(p.short_desc)}</g:description>
      <g:link>${escapeXml(p.page_url)}</g:link>
      <g:image_link>${escapeXml(p.image_link)}</g:image_link>
      <g:price>${escapeXml(p.current_price)} IRT</g:price>
      <g:availability>${availability}</g:availability>
      <g:condition>new</g:condition>
      <g:product_type>${escapeXml(p.category_name)}</g:product_type>
    </item>`
}

/**
 * Google Shopping–style XML feed (Torob's secondary supported format).
 * Prices are in Toman (IRT).
 */
export async function GET(req: NextRequest) {
  const baseUrl = resolveSiteBaseUrl(req.nextUrl.origin)
  const products = await buildTorobProducts(baseUrl)

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>UBetter Energy</title>
    <link>${escapeXml(baseUrl)}</link>
    <description>UBetter Energy LiFePO4 product feed for Torob</description>
${products.map(itemXml).join("\n")}
  </channel>
</rss>
`

  return new NextResponse(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=0, s-maxage=600",
    },
  })
}
