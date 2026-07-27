"use client"

import { motion } from "framer-motion"
import { useState } from "react"
import { UbetterLogo } from "@/components/brand-logo"
import { useAdminI18n } from "@/lib/admin/admin-i18n"
import { adminLogin } from "@/lib/admin/admin-sdk"
import { IconBolt } from "@/lib/admin/admin-icons"
import { AC, ADMIN_EASE, ErrorNote, Spinner } from "@/lib/admin/admin-ui"

export default function AdminLoginPage() {
  const { t, locale, setLocale } = useAdminI18n()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    if (submitting) return

    setError(null)
    setSubmitting(true)

    try {
      await adminLogin(email.trim(), password)
      window.location.assign("/admin/dashboard")
    } catch {
      setError(t("login.error"))
      setSubmitting(false)
    }
  }

  return (
    <div
      className="relative flex min-h-dvh items-center justify-center overflow-hidden px-4"
      style={{ background: AC.pageBg }}
    >
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 55% 45% at 50% 108%, rgba(124,255,0,0.13) 0%, transparent 65%), radial-gradient(ellipse 40% 30% at 85% -5%, rgba(124,255,0,0.05) 0%, transparent 60%)",
        }}
      />

      <div
        className="absolute end-4 top-4 z-20 flex gap-0.5 rounded-lg p-0.5"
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

      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: ADMIN_EASE }}
        className="relative z-10 w-full max-w-[380px]"
      >
        <div className="mb-10 flex flex-col items-center gap-4 text-center">
          <UbetterLogo size="md" priority />
          <div
            className="flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-[0.24em]"
            style={{ color: AC.accent }}
          >
            <IconBolt size={12} />
            {t("login.title")}
          </div>
          <p className="text-[13.5px] leading-relaxed" style={{ color: AC.text2 }}>
            {t("login.sub")}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
          <label className="flex flex-col gap-1.5">
            <span
              className="text-[11px] font-medium uppercase tracking-[0.14em]"
              style={{ color: AC.text3 }}
            >
              {t("login.email")}
            </span>
            <input
              type="email"
              className="admin-input"
              placeholder="admin@ubetterenergy.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="username"
              required
              dir="ltr"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span
              className="text-[11px] font-medium uppercase tracking-[0.14em]"
              style={{ color: AC.text3 }}
            >
              {t("login.password")}
            </span>
            <input
              type="password"
              className="admin-input"
              placeholder="••••••••"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              required
              dir="ltr"
            />
          </label>

          {error ? <ErrorNote message={error} /> : null}

          <button type="submit" className="admin-btn-accent mt-2" disabled={submitting}>
            {submitting ? <Spinner size={15} /> : <IconBolt size={15} />}
            {submitting ? t("login.submitting") : t("login.submit")}
          </button>
        </form>

        <p className="mt-8 text-center text-[11.5px]" style={{ color: AC.text4 }}>
          {t("login.footer")}
        </p>
      </motion.div>
    </div>
  )
}
