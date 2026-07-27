import Medusa from "@medusajs/js-sdk"
import { getAdminMedusaBaseUrl, getMedusaAdminAppUrl } from "./medusa-base-url"

export const AUTH_COOKIE = "ube_admin_auth"
export const JWT_STORAGE_KEY = "ube_admin_jwt"
export const ENQUIRY_STATUSES = ["new", "in_progress", "done"] as const

export type EnquiryStatus = (typeof ENQUIRY_STATUSES)[number]

export type EnquiryRecord = {
  id: string
  fullName: string
  phone: string
  email?: string
  company?: string
  province: string
  city?: string
  buildingType: string
  capacity?: string
  timeline?: string
  budget?: string
  notes?: string
  items?: Array<{
    productNum: number
    name: string
    category: string
    qty: number
  }>
  locale?: string
  submitted_at: string
  status?: EnquiryStatus
  internal_note?: string
  updated_at?: string
}

export const adminSdk = new Medusa({
  baseUrl: getAdminMedusaBaseUrl(),
  auth: {
    type: "jwt",
    jwtTokenStorageKey: JWT_STORAGE_KEY,
  },
})

export const MEDUSA_ADMIN_APP_URL = getMedusaAdminAppUrl()

function setAuthCookie(active: boolean) {
  if (typeof document === "undefined") return
  const secure = window.location.protocol === "https:" ? "; secure" : ""
  document.cookie = active
    ? `${AUTH_COOKIE}=1; path=/; max-age=604800; samesite=lax${secure}`
    : `${AUTH_COOKIE}=; path=/; max-age=0; samesite=lax${secure}`
}

export async function adminLogin(email: string, password: string) {
  const token = await adminSdk.auth.login("user", "emailpass", { email, password })
  if (typeof token !== "string") {
    throw new Error("Unexpected authentication response")
  }
  setAuthCookie(true)
}

export async function adminLogout() {
  try {
    await adminSdk.auth.logout()
  } catch {
    // ignore network errors during logout
  }
  setAuthCookie(false)
}

export async function fetchAdminMe() {
  const { user } = await adminSdk.admin.user.me()
  return user
}

export async function listEnquiries(status?: EnquiryStatus) {
  return adminSdk.client.fetch<{ enquiries: EnquiryRecord[] }>("/admin/enquiries", {
    query: status ? { status } : undefined,
  })
}

export async function getEnquiry(id: string) {
  const { enquiry } = await adminSdk.client.fetch<{ enquiry: EnquiryRecord }>(
    `/admin/enquiries/${id}`
  )
  return enquiry
}

export async function updateEnquiry(
  id: string,
  body: { status?: EnquiryStatus; internal_note?: string }
) {
  const { enquiry } = await adminSdk.client.fetch<{ enquiry: EnquiryRecord }>(
    `/admin/enquiries/${id}`,
    { method: "PATCH", body }
  )
  return enquiry
}

export async function deleteEnquiry(id: string) {
  await adminSdk.client.fetch(`/admin/enquiries/${id}`, { method: "DELETE" })
}

export function formatDate(value?: string | Date, locale: "fa" | "en" = "en") {
  if (!value) return "—"
  const date = typeof value === "string" ? new Date(value) : value
  if (Number.isNaN(date.getTime())) return "—"
  return date.toLocaleString(locale === "fa" ? "fa-IR" : "en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}

export function formatIRR(value?: number | null, locale: "fa" | "en" = "en") {
  if (value == null) return "—"
  const formatted = new Intl.NumberFormat(locale === "fa" ? "fa-IR" : "en-US").format(value)
  return locale === "fa" ? `${formatted} ریال` : `${formatted} IRR`
}
