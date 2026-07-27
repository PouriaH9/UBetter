import { existsSync, readdirSync, readFileSync } from "fs"
import { join } from "path"
import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"

type EnquiryRecord = Record<string, unknown> & {
  id: string
  submitted_at?: string
  status?: string
}

function enquiriesDir() {
  return join(process.cwd(), "uploads", "enquiries")
}

function readEnquiryFile(filePath: string): EnquiryRecord | null {
  try {
    const raw = readFileSync(filePath, "utf8")
    const data = JSON.parse(raw) as EnquiryRecord
    if (!data.status) data.status = "new"
    return data
  } catch {
    return null
  }
}

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const status = typeof req.query.status === "string" ? req.query.status : undefined
  const dir = enquiriesDir()

  const enquiries = existsSync(dir)
    ? readdirSync(dir)
        .filter((name) => name.endsWith(".json"))
        .map((name) => readEnquiryFile(join(dir, name)))
        .filter((item): item is EnquiryRecord => Boolean(item))
        .filter((item) => (status ? item.status === status : true))
        .sort((a, b) => {
          const aTime = Date.parse(String(a.submitted_at ?? "")) || 0
          const bTime = Date.parse(String(b.submitted_at ?? "")) || 0
          return bTime - aTime
        })
    : []

  return res.json({ enquiries })
}
