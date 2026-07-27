import { existsSync, readFileSync, unlinkSync, writeFileSync } from "fs"
import { join } from "path"
import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"

const ENQUIRY_STATUSES = new Set(["new", "in_progress", "done"])

type EnquiryRecord = Record<string, unknown> & {
  id: string
  status?: string
  internal_note?: string
  updated_at?: string
}

function enquiryPath(id: string) {
  return join(process.cwd(), "uploads", "enquiries", `${id}.json`)
}

function readEnquiry(id: string): EnquiryRecord | null {
  const filePath = enquiryPath(id)
  if (!existsSync(filePath)) return null

  try {
    const data = JSON.parse(readFileSync(filePath, "utf8")) as EnquiryRecord
    if (!data.status) data.status = "new"
    return data
  } catch {
    return null
  }
}

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const id = req.params.id as string
  const enquiry = readEnquiry(id)

  if (!enquiry) {
    return res.status(404).json({ message: "Enquiry not found" })
  }

  return res.json({ enquiry })
}

export async function PATCH(req: MedusaRequest, res: MedusaResponse) {
  const id = req.params.id as string
  const body = (req.body ?? {}) as { status?: string; internal_note?: string }
  const current = readEnquiry(id)

  if (!current) {
    return res.status(404).json({ message: "Enquiry not found" })
  }

  if (body.status && !ENQUIRY_STATUSES.has(body.status)) {
    return res.status(400).json({ message: "Invalid status" })
  }

  const enquiry = {
    ...current,
    ...(body.status ? { status: body.status } : {}),
    ...(body.internal_note !== undefined ? { internal_note: body.internal_note } : {}),
    updated_at: new Date().toISOString(),
  }

  writeFileSync(enquiryPath(id), JSON.stringify(enquiry, null, 2))
  return res.json({ enquiry })
}

export async function DELETE(req: MedusaRequest, res: MedusaResponse) {
  const id = req.params.id as string
  const filePath = enquiryPath(id)

  if (!existsSync(filePath)) {
    return res.status(404).json({ message: "Enquiry not found" })
  }

  unlinkSync(filePath)
  return res.status(204).send()
}
