export function getAdminMedusaBaseUrl(): string {
  if (typeof window !== "undefined") {
    return "/api/medusa"
  }

  return (
    process.env.MEDUSA_BACKEND_URL ||
    process.env.NEXT_PUBLIC_MEDUSA_URL ||
    "http://localhost:9000"
  )
}

export function getMedusaAdminAppUrl(): string {
  const backend =
    process.env.MEDUSA_BACKEND_URL ||
    process.env.NEXT_PUBLIC_MEDUSA_URL ||
    "http://localhost:9000"

  return `${backend.replace(/\/$/, "")}/app`
}
