"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useEffect, useState, type ReactNode } from "react"
import { UbetterLogo } from "@/components/brand-logo"
import { adminLogout } from "./admin-sdk"
import { useAdminI18n } from "./admin-i18n"
import {
  IconDashboard,
  IconExternal,
  IconInbox,
  IconMenu,
  IconPackage,
  IconReceipt,
  IconSignOut,
} from "./admin-icons"
import { AC } from "./admin-ui"
import { MEDUSA_ADMIN_APP_URL } from "./admin-sdk"

const navItems = [
  { href: "/admin/dashboard", labelKey: "nav.dashboard", icon: IconDashboard },
  { href: "/admin/enquiries", labelKey: "nav.enquiries", icon: IconInbox },
  { href: "/admin/orders", labelKey: "nav.orders", icon: IconReceipt },
  { href: "/admin/products", labelKey: "nav.products", icon: IconPackage },
] as const

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const { t, locale, setLocale } = useAdminI18n()
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    setMenuOpen(false)
  }, [pathname])

  async function handleSignOut() {
    await adminLogout()
    router.replace("/admin/login")
  }

  return (
    <div className="min-h-dvh" style={{ background: AC.pageBg, color: AC.text1 }}>
      <header
        className="sticky top-0 z-30 border-b backdrop-blur-xl"
        style={{ background: "rgba(7,7,7,0.82)", borderColor: AC.cardBorder }}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="rounded-lg p-2 lg:hidden"
              style={{ color: AC.text2, border: `1px solid ${AC.cardBorder}` }}
              onClick={() => setMenuOpen((open) => !open)}
              aria-label={t("nav.openMenu")}
            >
              <IconMenu size={18} />
            </button>
            <Link href="/admin/dashboard" className="flex items-center gap-3">
              <UbetterLogo size="sm" priority />
              <div className="hidden sm:block">
                <div className="text-[10px] font-semibold uppercase tracking-[0.22em]" style={{ color: AC.accent }}>
                  {t("shell.ops")}
                </div>
                <div className="text-[12px]" style={{ color: AC.text3 }}>
                  {t("shell.adminBadge")}
                </div>
              </div>
            </Link>
          </div>

          <div className="flex items-center gap-2">
            <div
              className="flex gap-0.5 rounded-lg p-0.5"
              style={{ background: "rgba(255,255,255,0.04)", border: `1px solid ${AC.cardBorder}` }}
            >
              {(["fa", "en"] as const).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLocale(code)}
                  className="rounded-md px-2.5 py-1 text-[11px] font-semibold"
                  style={{
                    color: locale === code ? "#060606" : AC.text3,
                    background: locale === code ? AC.accent : "transparent",
                  }}
                >
                  {t(`lang.${code}`)}
                </button>
              ))}
            </div>
            <a
              href="/"
              className="hidden rounded-lg px-3 py-2 text-[12px] font-medium sm:inline-flex"
              style={{ color: AC.text2, border: `1px solid ${AC.cardBorder}` }}
            >
              {t("nav.viewStore")}
            </a>
            <a
              href={MEDUSA_ADMIN_APP_URL}
              target="_blank"
              rel="noreferrer"
              className="hidden items-center gap-1.5 rounded-lg px-3 py-2 text-[12px] font-medium md:inline-flex"
              style={{ color: AC.text2, border: `1px solid ${AC.cardBorder}` }}
            >
              {t("nav.medusaAdmin")}
              <IconExternal size={14} />
            </a>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-[12px] font-medium"
              style={{ color: AC.text2, border: `1px solid ${AC.cardBorder}` }}
            >
              <IconSignOut size={14} />
              <span className="hidden sm:inline">{t("nav.signOut")}</span>
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 lg:grid-cols-[220px_minmax(0,1fr)]">
        <aside
          className={`${menuOpen ? "block" : "hidden"} lg:block`}
        >
          <nav className="flex flex-col gap-1 rounded-2xl p-2" style={{ background: AC.card, border: `1px solid ${AC.cardBorder}` }}>
            {navItems.map(({ href, labelKey, icon: Icon }) => {
              const active = pathname === href || pathname.startsWith(`${href}/`)
              return (
                <Link
                  key={href}
                  href={href}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] font-medium transition"
                  style={{
                    color: active ? AC.accent : AC.text2,
                    background: active ? AC.accentBg : "transparent",
                    border: `1px solid ${active ? AC.accentBorder : "transparent"}`,
                  }}
                >
                  <Icon size={16} />
                  {t(labelKey)}
                </Link>
              )
            })}
          </nav>
        </aside>

        <main>{children}</main>
      </div>
    </div>
  )
}
