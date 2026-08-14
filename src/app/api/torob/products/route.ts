import { NextRequest, NextResponse } from "next/server"
import {
  buildTorobProducts,
  resolveSiteBaseUrl,
  TOROB_PAGE_SIZE,
} from "@/lib/torob-feed"

export const dynamic = "force-dynamic"

/**
 * Torob product extractor API (JSON feed).
 * Torob crawls this endpoint every few hours; both GET and POST are accepted
 * because Torob's crawler has used both over time.
 *
 * Query/body param: page (1-based, 100 products per page).
 */
async function handle(req: NextRequest): Promise<NextResponse> {
  let page = Number(req.nextUrl.searchParams.get("page") ?? "1")

  if (req.method === "POST") {
    // Torob sends the page as form-data on POST.
    try {
      const form = await req.formData()
      const formPage = form.get("page")
      if (formPage !== null) page = Number(formPage)
    } catch {
      // No/invalid body — keep the query-string page.
    }
  }

  if (!Number.isFinite(page) || page < 1) page = 1

  const baseUrl = resolveSiteBaseUrl(req.nextUrl.origin)
  const all = await buildTorobProducts(baseUrl)

  const maxPages = Math.max(1, Math.ceil(all.length / TOROB_PAGE_SIZE))
  const start = (page - 1) * TOROB_PAGE_SIZE
  const products = all.slice(start, start + TOROB_PAGE_SIZE)

  return NextResponse.json(
    {
      count: all.length,
      max_pages: maxPages,
      products,
    },
    {
      headers: {
        "Cache-Control": "public, max-age=0, s-maxage=600",
      },
    }
  )
}

export async function GET(req: NextRequest) {
  return handle(req)
}

export async function POST(req: NextRequest) {
  return handle(req)
}
