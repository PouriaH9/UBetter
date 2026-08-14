import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import {
  ENQUIRY_STATUSES,
  listEnquiries,
  type EnquiryStatus,
} from "../../../utils/enquiries"

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  let enquiries = listEnquiries()

  const status = req.query.status as string | undefined
  if (status && ENQUIRY_STATUSES.includes(status as EnquiryStatus)) {
    enquiries = enquiries.filter((e) => e.status === status)
  }

  return res.json({ enquiries, count: enquiries.length })
}
