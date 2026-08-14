import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import {
  ENQUIRY_STATUSES,
  isValidEnquiryId,
  readEnquiry,
  removeEnquiry,
  writeEnquiry,
  type EnquiryStatus,
} from "../../../../utils/enquiries"

type UpdateBody = {
  status?: EnquiryStatus
  admin_note?: string
}

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const id = req.params.id
  if (!isValidEnquiryId(id)) {
    return res.status(400).json({ message: "Invalid enquiry id" })
  }

  const enquiry = readEnquiry(id)
  if (!enquiry) {
    return res.status(404).json({ message: "Enquiry not found" })
  }

  return res.json({ enquiry })
}

export async function PATCH(req: MedusaRequest, res: MedusaResponse) {
  const id = req.params.id
  if (!isValidEnquiryId(id)) {
    return res.status(400).json({ message: "Invalid enquiry id" })
  }

  const enquiry = readEnquiry(id)
  if (!enquiry) {
    return res.status(404).json({ message: "Enquiry not found" })
  }

  const body = (req.body ?? {}) as UpdateBody

  if (body.status !== undefined) {
    if (!ENQUIRY_STATUSES.includes(body.status)) {
      return res.status(400).json({
        message: `Invalid status. Allowed: ${ENQUIRY_STATUSES.join(", ")}`,
      })
    }
    enquiry.status = body.status
  }

  if (body.admin_note !== undefined) {
    enquiry.admin_note = String(body.admin_note)
  }

  enquiry.updated_at = new Date().toISOString()
  writeEnquiry(enquiry)

  return res.json({ enquiry })
}

export async function DELETE(req: MedusaRequest, res: MedusaResponse) {
  const id = req.params.id
  if (!isValidEnquiryId(id)) {
    return res.status(400).json({ message: "Invalid enquiry id" })
  }

  if (!readEnquiry(id)) {
    return res.status(404).json({ message: "Enquiry not found" })
  }

  removeEnquiry(id)
  return res.json({ id, deleted: true })
}
