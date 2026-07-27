import type { Metadata } from "next"
import { AdminProviders } from "@/lib/admin/admin-providers"

export const metadata: Metadata = {
  title: "UBETTER Admin — Operations Console",
  robots: { index: false, follow: false },
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <AdminProviders>{children}</AdminProviders>
}
