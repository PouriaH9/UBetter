"use client"

import { useEffect, useState, type ReactNode } from "react"
import { usePathname, useRouter } from "next/navigation"
import { AdminI18nProvider } from "./admin-i18n"
import { AdminShell } from "./admin-shell"
import { AUTH_COOKIE, fetchAdminMe } from "./admin-sdk"
import { PageLoader } from "./admin-ui"

function hasAuthCookie() {
  if (typeof document === "undefined") return false
  return document.cookie.split(";").some((part) => part.trim().startsWith(`${AUTH_COOKIE}=`))
}

function AdminGate({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const [ready, setReady] = useState(false)
  const isLogin = pathname === "/admin/login"

  useEffect(() => {
    let cancelled = false

    async function check() {
      if (isLogin) {
        if (!cancelled) setReady(true)
        return
      }

      if (!hasAuthCookie()) {
        router.replace("/admin/login")
        return
      }

      try {
        await fetchAdminMe()
        if (!cancelled) setReady(true)
      } catch {
        router.replace("/admin/login")
      }
    }

    void check()
    return () => {
      cancelled = true
    }
  }, [isLogin, router])

  if (!ready) {
    return <PageLoader />
  }

  if (isLogin) {
    return <>{children}</>
  }

  return <AdminShell>{children}</AdminShell>
}

export function AdminProviders({ children }: { children: ReactNode }) {
  return (
    <AdminI18nProvider>
      <AdminGate>{children}</AdminGate>
    </AdminI18nProvider>
  )
}
